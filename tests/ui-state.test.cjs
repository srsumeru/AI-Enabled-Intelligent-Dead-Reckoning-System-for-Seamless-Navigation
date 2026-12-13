/* DOM-stub integration regression checks. No browser or hardware pass is claimed. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const C=require('../web/core.js');
const campus=process.env.INTELLINAV_TEST_CAMPUS==='1';
const web=path.resolve(__dirname,'../web'),map=JSON.parse(fs.readFileSync(path.join(web,campus?'maps/rnsit-campus.navmap.json':'maps/malleshwaram.navmap.json'))),html=fs.readFileSync(path.join(web,'index.html'),'utf8');
let now=Date.now(),gpsCallback=null,watches=0,intervalId=0;const intervals=new Map(),ratings=[],elements=[],ids=new Map(),maps=new Map([['bundled-rnsit-campus',{id:'bundled-rnsit-campus',data:map}]]);
class Element{
 constructor(tag='div',attrs={}){this.tagName=tag;this.children=[];this.handlers={};this.dataset={};this.style={};this.value=attrs.value||'';this.textContent='';this.className=attrs.class||'';this.disabled='disabled'in attrs;this.hidden='hidden'in attrs;this.id=attrs.id;this.attrs=attrs;this.deleted=false;this.classList={toggle:(name,on)=>{const classes=new Set(this.className.split(' ').filter(Boolean));if(on??!classes.has(name))classes.add(name);else classes.delete(name);this.className=[...classes].join(' ');},add:name=>this.className+=' '+name,remove:name=>this.className=this.className.split(' ').filter(s=>s!==name).join(' ')};for(const [k,v]of Object.entries(attrs))if(k.startsWith('data-'))this.dataset[k.slice(5)]=v;elements.push(this);if(this.id)ids.set(this.id,this);}
 addEventListener(event,callback){(this.handlers[event]||=[]).push(callback);}
 fire(event){if(event==='click'&&this.disabled)return;for(const callback of this.handlers[event]||[])callback({target:this,preventDefault(){}});}
 click(){this.fire('click');}focus(){this.fire('focus');}append(...items){for(const item of items){item.parent=this;this.children.push(item);}}appendChild(item){this.append(item);return item;}replaceChildren(...items){for(const child of this.children)child.remove();this.children=[];this.append(...items);}remove(){this.deleted=true;for(const child of this.children)child.remove();if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}setAttribute(k,v){this.attrs[k]=v;}showModal(){this.open=true;}close(){this.open=false;}select(){}getBoundingClientRect(){return {width:800,height:450};}
}
for(const match of html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*)>/g)){const attrs=Object.fromEntries([...match[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(a=>[a[1],a[2]??'']));if(attrs.id||attrs['data-mode']||attrs['data-rating'])new Element(match[1],attrs);}
function query(selector){return elements.filter(e=>!e.deleted&&(selector.startsWith('.')?e.className.split(' ').includes(selector.slice(1)):selector==='[data-mode]'?e.dataset.mode:selector==='[data-rating]'?e.dataset.rating:false));}
const document={getElementById:id=>{assert.ok(ids.has(id),'Missing DOM element '+id);return ids.get(id);},querySelectorAll:query,querySelector:selector=>query(selector)[0]||null,createElement:tag=>new Element(tag),contains:element=>!element.deleted};
class Worker{
 postMessage(request){if(request.type==='map'){this.map=request.data;return;}setImmediate(()=>{if(this.dead)return;const results={},errors={};for(const mode of ['walk','car','bike'])try{results[mode]=C.shortest(new C.Graph(this.map,mode,{campusAccess:request.campusAccess,campusId:request.campusId}),request.points);}catch(e){errors[mode]=e.message;}this.onmessage({data:{id:request.id,results,errors}});});}
 terminate(){this.dead=true;}
}
class MapView{constructor(){this.pins=[];this.position=null;MapView.instance=this;}setData(data){this.data=data;}draw(){}fit(){}zoom(){}}
class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
const context=vm.createContext({document,NavCore:C,MapView,Worker,Date:Clock,crypto:{randomUUID:crypto.randomUUID},URL,Blob,console,setTimeout,clearTimeout,setInterval:callback=>{const id=++intervalId;intervals.set(id,callback);return id;},clearInterval:id=>intervals.delete(id),isSecureContext:true,
 navigator:{onLine:false,geolocation:{watchPosition(callback){gpsCallback=callback;watches++;return watches;},clearWatch(){gpsCallback=null;}},clipboard:{writeText:async()=>{}}},
 location:{origin:'http://localhost:8084',href:'http://localhost:8084/'},addEventListener(){},removeEventListener(){},
 OfflineStore:{map:async id=>maps.get(id),maps:async()=>[...maps.values()],saveMap:async(id,data)=>maps.set(id,{id,data}),rate:async record=>ratings.push(record)},
 fetch:async()=>({ok:true,json:async()=>({token:'12345678-1234-1234-1234-123456789012'}),text:async()=>''})});context.window=context;
vm.runInContext(fs.readFileSync(path.join(web,'tracker.js'),'utf8'),context);context.MapImport={parse:()=>map};
const get=id=>ids.get(id),flush=async()=>{for(let i=0;i<5;i++)await new Promise(setImmediate);};
(async()=>{
 vm.runInContext(fs.readFileSync(path.join(web,'app.js'),'utf8'),context);await flush();assert.equal(watches,0,'No location request on opening');assert.equal(get('start').disabled,true);
 if(campus){assert.equal(get('campusControls').hidden,false);assert.equal(get('campusAccess').checked,false);get('campusAccess').checked=true;get('campusAccess').fire('change');get('from').value='12.902723,77.519221';query('[data-mode]').find(b=>b.dataset.mode==='car').click();get('toParking').click();await flush();assert.equal(get('start').disabled,false,get('message').textContent);assert.match(get('to').value,/parking/);assert.ok(MapView.instance.route.usesPrivateCampusRoads);get('from').value=get('to').value;get('toExit').click();await flush();assert.equal(get('start').disabled,false,get('message').textContent);assert.match(get('to').value,/Road exit/);assert.ok(MapView.instance.route.distance>100);query('[data-mode]').find(b=>b.dataset.mode==='walk').click();await flush();}
 const start=campus?'12.902723,77.519221':'13.0000,77.5720',end=campus?{lat:12.902115,lon:77.518577}:{lat:13.0025,lon:77.5745};get('from').value=start;get('to').value=end.lat+','+end.lon;get('routeForm').fire('submit');await flush();assert.equal(get('start').disabled,false,get('message').textContent);assert.ok(MapView.instance.route.distance>(campus?100:500));assert.equal(MapView.instance.position,null);
 const middle=MapView.instance.route.geometry[Math.floor(MapView.instance.route.geometry.length/2)];get('addStop').click();query('.stop-input')[0].value=middle.lat+','+middle.lon;get('routeForm').fire('submit');await flush();assert.equal(MapView.instance.route.snaps.length,3);
 get('start').click();assert.equal(watches,1);assert.ok(gpsCallback);assert.equal(MapView.instance.position,null,'Starting cannot invent movement');
 function fix(point,delta){now+=delta;gpsCallback({coords:{latitude:point.lat,longitude:point.lon,accuracy:4,speed:1,heading:90},timestamp:now});}
 fix(middle,0);fix(middle,1100);fix(end,60000);assert.ok(!get('arrival').open);fix(end,1100);assert.equal(get('arrival').open,true);assert.equal(get('navState').textContent,'Reached destination');
 query('[data-rating]').find(b=>b.dataset.rating==='5').click();get('saveRating').click();await flush();assert.equal(ratings.length,1);assert.equal(ratings[0].rating,5);assert.match(get('ratingMessage').textContent,/saved/);
 get('closeArrival').click();assert.equal(get('arrival').open,false);
 get('locationSource').value='phone';get('locationSource').fire('change');assert.equal(get('phonePanel').hidden,false);get('createPair').click();await flush();assert.match(get('pairUrl').value,/phone\.html#/);
 console.log('PASS: real-map bootstrap, no automatic GPS requests or marker movement, shortest-route UI, extra stop, measured-fix arrival, five-star save and phone pairing UI (DOM stub).');
})().catch(error=>{console.error(error);process.exitCode=1;});
