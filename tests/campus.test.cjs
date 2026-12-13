const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const C=require('../web/core.js'),map=C.normalize(require('../web/maps/rnsit-campus.navmap.json')),before=JSON.stringify(map),id='1120154292',options={campusAccess:true,campusId:id};
const start={lat:12.902723,lon:77.519221},end={lat:12.902115,lon:77.518577};
const targets=C.campusTargets(map,id),parking=targets.filter(p=>p.type==='parking'),exit=targets.find(p=>p.type==='exit');assert.equal(parking.length,2);assert.ok(exit);assert.match(exit.name,/Vishnuvardhan/);
const output={};
for(const mode of ['walk','car','bike']){
 const graph=new C.Graph(map,mode,options),ordinary=new C.Graph(map,mode);assert.ok(!ordinary.edges.some(e=>e.campusAccess));
 const screenshot=C.shortest(graph,[start,end]);assert.ok(screenshot.distance>90&&screenshot.distance<150);assert.ok(screenshot.usesPrivateCampusRoads);assert.ok(screenshot.snaps.at(-1).distance<40);assert.ok(screenshot.connectedSnap);
 assert.ok(!screenshot.edges.some(e=>['204638944','204638945'].includes(e.way)),'Isolated stairs must not trap the destination');
 for(const p of parking)for(const pair of [[exit,p],[p,exit]]){const route=C.shortest(graph,pair);assert.ok(route.distance>100&&route.distance<180);assert.ok(route.snaps.every(s=>s.distance<10));assert.ok(route.usesPrivateCampusRoads);if(mode==='car')assert.ok(!route.edges.some(e=>['footway','steps','path'].includes(e.highway)));}
 const ece=map.nodes.find(n=>n.tags.name==='ECE Department'),library=map.nodes.find(n=>n.tags.name==='Library');const internal=C.shortest(graph,[ece,library]);assert.ok(internal.distance>100);assert.ok(internal.snaps.every(s=>s.distance<100));
 const stops=C.shortest(graph,[exit,parking[0],ece,parking[1]]);assert.equal(stops.snaps.length,4);
 output[mode]={screenshotDistanceMetres:screenshot.distance,screenshotGapsMetres:screenshot.snaps.map(s=>s.distance),internalDistanceMetres:internal.distance,roads:[...new Set(screenshot.edges.map(e=>e.way))]};
}
assert.equal(JSON.stringify(map),before,'Routing must not modify source geometry or access tags');
// A separate campus fixture checks that permission is geographically scoped.
const nodes=[['a',0,0],['b',0,.01],['c',.01,.01],['d',.01,0],['u',.003,.003],['v',.003,.004],['w',.003,.005],['outside1',.02,.02],['outside2',.02,.021]].map(([id,lat,lon])=>({id,lat,lon,tags:{}}));
const ways=[{id:'campus',nodes:['a','b','c','d','a'],tags:{amenity:'college',name:'Test campus'}},{id:'inside',nodes:['u','v'],tags:{highway:'service',access:'private',oneway:'yes'}},{id:'outside',nodes:['outside1','outside2'],tags:{highway:'service',access:'private'}},{id:'blocked',nodes:['v','w'],tags:{highway:'service',access:'private',motorcar:'no'}},{id:'stairs',nodes:['v','w'],tags:{highway:'steps',access:'private'}}];
const fixture=C.normalize({format:'intellinav-map-v3',nodes,ways}),car=new C.Graph(fixture,'car',{campusAccess:true,campusId:'campus'});assert.deepEqual(car.edges.map(e=>[e.way,e.from,e.to]),[['inside','u','v']]);
const walk=new C.Graph(fixture,'walk',{campusAccess:true,campusId:'campus'});assert.ok(walk.edges.some(e=>e.way==='stairs'));assert.ok(!walk.edges.some(e=>e.way==='outside'));
assert.throws(()=>new C.Graph(fixture,'car',{campusAccess:true,campusId:'wrong'}),/No roads/);
const barred=structuredClone(fixture);barred.nodes.find(n=>n.id==='v').tags.barrier='bollard';assert.throws(()=>new C.Graph(barred,'car',{campusAccess:true,campusId:'campus'}),/No roads/);
// Actual worker and graph cache must use both mode and permission scope.
let response;const context=vm.createContext({NavCore:C,importScripts(){},postMessage:r=>response=r});vm.runInContext(fs.readFileSync(require('node:path').resolve(__dirname,'../web/routing-worker.js'),'utf8'),context);context.onmessage({data:{type:'map',data:map}});
for(const enabled of [false,true,false,true]){context.onmessage({data:{type:'route',id:7,points:[start,end],campusAccess:enabled,campusId:id}});for(const r of Object.values(response.results))assert.equal(r.usesPrivateCampusRoads,enabled);if(enabled)assert.ok(response.results.walk&&response.results.car);}
fs.writeFileSync(require('node:path').resolve(__dirname,'../docs/campus-route-check.json'),JSON.stringify(output,null,2));console.log('PASS: RNSIT screenshot routes, two parking areas in both directions, campus interior and ordered stops, source immutability, scoped permission, car/foot restrictions, barriers, one-way edges and actual worker cache.');
