"""Optional standalone phone host: use an existing Python 3 environment on Android."""
import http.server,os,pathlib
os.chdir(pathlib.Path(__file__).resolve().parents[1]/'web')
print('Open http://localhost:8084 on this phone. Use uploaded or bundled maps; Java-only pairing/download APIs are not provided by this optional static host.',flush=True)
http.server.ThreadingHTTPServer(('127.0.0.1',8084),http.server.SimpleHTTPRequestHandler).serve_forever()
