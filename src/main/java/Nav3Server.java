import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;

/** Local offline-app host; optional small OSM download and USB phone relay. */
public class Nav3Server {
    static final Path WEB=Path.of("web").toAbsolutePath().normalize();
    static final ConcurrentHashMap<String,Session> SESSIONS=new ConcurrentHashMap<>();
    static long lastDownload=0;
    static class Session {final long expires=System.currentTimeMillis()+30*60*1000;volatile String point="null";}
    public static void main(String[] args)throws Exception{
        int port=args.length>0?Integer.parseInt(args[0]):8084;
        HttpServer server=HttpServer.create(new InetSocketAddress("127.0.0.1",port),0);
        server.createContext("/api/health",e->send(e,200,"application/json","{\"status\":\"ok\",\"version\":3,\"simulation\":false}"));
        server.createContext("/api/bridge/create",e->{
            if(!method(e,"POST"))return;
            SESSIONS.entrySet().removeIf(entry->entry.getValue().expires<System.currentTimeMillis());
            if(SESSIONS.size()>=20){send(e,429,"application/json","{\"error\":\"Too many active sessions\"}");return;}
            String token=UUID.randomUUID().toString();Session session=new Session();SESSIONS.put(token,session);
            send(e,200,"application/json","{\"token\":\""+token+"\",\"expires\":"+session.expires+"}");
        });
        server.createContext("/api/bridge/point",e->{
            String token=e.getRequestHeaders().getFirst("X-Pairing-Token");Session session=token==null?null:SESSIONS.get(token);
            if(session==null||session.expires<System.currentTimeMillis()){send(e,401,"application/json","{\"error\":\"Pair again; session invalid or expired\"}");return;}
            if(e.getRequestMethod().equals("GET")){send(e,200,"application/json","{\"point\":"+session.point+"}");return;}
            if(e.getRequestMethod().equals("DELETE")){SESSIONS.remove(token);send(e,200,"application/json","{\"revoked\":true}");return;}
            if(!method(e,"POST"))return;
            try{
                byte[] body=e.getRequestBody().readNBytes(513);if(body.length>512)throw new IllegalArgumentException();
                String[] parts=new String(body,StandardCharsets.UTF_8).trim().split(",",-1);if(parts.length!=7)throw new IllegalArgumentException();
                double lat=number(parts[0],-90,90),lon=number(parts[1],-180,180),accuracy=number(parts[2],.1,10000),speed=number(parts[3],-1,85),heading=number(parts[4],-1,360),time=number(parts[5],0,Double.MAX_VALUE);
                if(Math.abs(time-System.currentTimeMillis())>20000||!Set.of("GPS","DR").contains(parts[6]))throw new IllegalArgumentException();
                session.point=String.format(Locale.ROOT,"{\"lat\":%.8f,\"lon\":%.8f,\"accuracy\":%.3f,\"speed\":%s,\"heading\":%s,\"timestamp\":%.0f,\"source\":\"%s\"}",lat,lon,accuracy,speed<0?"null":Double.toString(speed),heading<0?"null":Double.toString(heading),time,parts[6]);
                send(e,200,"application/json","{\"accepted\":true}");
            }catch(IllegalArgumentException ex){send(e,400,"application/json","{\"error\":\"Invalid or stale location measurement\"}");}
        });
        server.createContext("/api/maps/download",e->{
            if(!method(e,"POST"))return;
            try{
                Map<String,String> q=query(e.getRequestURI().getRawQuery());String[] b=q.getOrDefault("bbox","").split(",");if(b.length!=4)throw new IllegalArgumentException();
                double west=number(b[0],-180,180),south=number(b[1],-85,85),east=number(b[2],-180,180),north=number(b[3],-85,85);
                if(east<=west||north<=south||(east-west)>.03||(north-south)>.03||(east-west)*(north-south)>.0005)throw new IllegalArgumentException();
                String bbox=String.format(Locale.ROOT,"%.6f,%.6f,%.6f,%.6f",west,south,east,north);
                Path cache=Path.of("map-downloads").resolve(bbox.replace(',','_')+".osm");
                if(Files.isRegularFile(cache)){bytes(e,200,"application/xml",Files.readAllBytes(cache));return;}
                synchronized(Nav3Server.class){if(System.currentTimeMillis()-lastDownload<10000){send(e,429,"application/json","{\"error\":\"Wait 10 seconds between new regional downloads\"}");return;}lastDownload=System.currentTimeMillis();}
                HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).followRedirects(HttpClient.Redirect.NORMAL).build();
                HttpRequest request=HttpRequest.newBuilder(URI.create("https://api.openstreetmap.org/api/0.6/map?bbox="+bbox)).timeout(Duration.ofSeconds(40)).header("User-Agent","IntelliNavV3-NobugakiLabs/3.0 (user-requested small offline map download)").GET().build();
                HttpResponse<InputStream> response=client.send(request,HttpResponse.BodyHandlers.ofInputStream());
                byte[] data;try(InputStream stream=response.body()){data=stream.readNBytes(16000001);}
                if(response.statusCode()!=200||data.length>16000000||!new String(data,0,Math.min(300,data.length),StandardCharsets.UTF_8).contains("<osm")){send(e,502,"application/json","{\"error\":\"Map service unavailable or region too large; upload a regional OSM extract instead\"}");return;}
                Files.createDirectories(cache.getParent());Files.write(cache,data);bytes(e,200,"application/xml",data);
            }catch(IllegalArgumentException ex){send(e,400,"application/json","{\"error\":\"Use west,south,east,north; limit each span to 0.03 degrees and area to 0.0005 square degrees\"}");}
            catch(Exception ex){send(e,502,"application/json","{\"error\":\"Internet download failed; already saved maps still work offline\"}");}
        });
        server.createContext("/",e->{
            if(!method(e,"GET"))return;
            String request=e.getRequestURI().getPath();Path file=WEB.resolve(request.equals("/")?"index.html":request.substring(1)).normalize();
            if(!file.startsWith(WEB)||!Files.isRegularFile(file)){send(e,404,"text/plain","Not found");return;}
            String name=file.getFileName().toString(),type=name.endsWith(".js")?"text/javascript":name.endsWith(".css")?"text/css":name.endsWith(".json")||name.endsWith(".webmanifest")?"application/json":name.endsWith(".svg")?"image/svg+xml":name.endsWith(".png")?"image/png":name.endsWith(".osm")?"application/xml":name.endsWith(".txt")?"text/plain":"text/html";
            bytes(e,200,type,Files.readAllBytes(file));
        });
        server.setExecutor(Executors.newFixedThreadPool(6));server.start();
        System.out.println("IntelliNav Version 3: http://localhost:"+server.getAddress().getPort()+" — Ctrl+C to stop.");
    }
    static boolean method(HttpExchange e,String method)throws IOException{if(e.getRequestMethod().equals(method))return true;send(e,405,"application/json","{\"error\":\""+method+" required\"}");return false;}
    static double number(String text,double min,double max){double n=Double.parseDouble(text);if(!Double.isFinite(n)||n<min||n>max)throw new IllegalArgumentException();return n;}
    static Map<String,String> query(String raw){Map<String,String> result=new HashMap<>();if(raw!=null)for(String item:raw.split("&")){String[] pair=item.split("=",2);result.put(URLDecoder.decode(pair[0],StandardCharsets.UTF_8),pair.length>1?URLDecoder.decode(pair[1],StandardCharsets.UTF_8):"");}return result;}
    static void send(HttpExchange e,int code,String type,String text)throws IOException{bytes(e,code,type,text.getBytes(StandardCharsets.UTF_8));}
    static void bytes(HttpExchange e,int code,String type,byte[] data)throws IOException{
        e.getResponseHeaders().set("Content-Type",type.equals("image/png")?type:type+"; charset=utf-8");e.getResponseHeaders().set("X-Content-Type-Options","nosniff");e.getResponseHeaders().set("Cache-Control","no-cache");
        e.sendResponseHeaders(code,data.length);try(OutputStream out=e.getResponseBody()){out.write(data);}
    }
}
