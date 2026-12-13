const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const C=require('../web/core.js');global.NavCore=C;const Import=require('../web/importers.js');const {Tracker,Journey}=require('../web/tracker.js');
const nodes=[{id:'A',lat:13,lon:77},{id:'B',lat:13,lon:77.001},{id:'C',lat:13.001,lon:77.001},{id:'D',lat:13.001,lon:77}];
const map=(ways,relations=[])=>C.normalize({format:'intellinav-map-v3',name:'Test fixture — not included as a user map',nodes,ways,relations});
const way=(id,refs,tags={})=>({id,nodes:refs,tags:{highway:'residential',...tags}});
const byId=Object.fromEntries(nodes.map(n=>[n.id,n]));
const basic=map([way('ab',['A','B']),way('bc',['B','C']),way('cd',['C','D']),way('da',['D','A']),way('diagonal',['A','C'],{highway:'footway'})]);
const walk=C.shortest(new C.Graph(basic,'walk'),[byId.A,byId.C]),car=C.shortest(new C.Graph(basic,'car'),[byId.A,byId.C]);
assert.ok(walk.distance<car.distance);assert.ok(walk.edges.some(e=>e.way==='diagonal'));assert.ok(car.edges.every(e=>e.way!=='diagonal'));
const one=map([way('ab',['A','B'],{oneway:'yes'}),way('bc',['B','C']),way('cd',['C','D']),way('da',['D','A'])]);
const reverse=C.shortest(new C.Graph(one,'car'),[byId.B,byId.A]);assert.ok(reverse.distance>C.distance(byId.B,byId.A)*2);assert.equal(reverse.edges.some(e=>e.from==='B'&&e.to==='A'),false);
const footReverse=C.shortest(new C.Graph(one,'walk'),[byId.B,byId.A]);assert.ok(footReverse.distance<reverse.distance);
const noTurn={id:'restriction',tags:{type:'restriction',restriction:'no_right_turn'},members:[{role:'from',type:'way',ref:'ab'},{role:'to',type:'way',ref:'bc'},{role:'via',type:'node',ref:'B'}]};
const restricted=map(one.ways,[noTurn]);const restrictedRoute=C.shortest(new C.Graph(restricted,'car'),[byId.A,byId.B,byId.C]);
for(let i=1;i<restrictedRoute.edges.length;i++)assert.ok(!(restrictedRoute.edges[i-1].way==='ab'&&restrictedRoute.edges[i].way==='bc'&&restrictedRoute.edges[i].from==='B'));
assert.equal(restrictedRoute.stopDistances.length,2);assert.ok(restrictedRoute.distance>car.distance);
const only=map(one.ways,[{...noTurn,tags:{type:'restriction',restriction:'only_straight_on'}}]);
const onlyRoute=C.shortest(new C.Graph(only,'car'),[byId.A,byId.B,byId.C]);assert.ok(onlyRoute.edges.some(e=>e.way==='bc'));
assert.equal(C.access({highway:'residential',access:'private'},'car'),false);assert.equal(C.access({highway:'residential',access:'no',foot:'yes'},'walk'),true);assert.equal(C.access({highway:'motorway'},'walk'),false);assert.equal(C.access({highway:'steps'},'car'),false);
const middle=C.shortest(new C.Graph(map([way('ab',['A','B'])]),'walk'),[{lat:13,lon:77.0002},{lat:13,lon:77.0008}]);assert.ok(Math.abs(middle.distance-C.distance({lat:13,lon:77.0002},{lat:13,lon:77.0008}))<.01);assert.equal(middle.geometry.length,2);
assert.throws(()=>C.shortest(new C.Graph(basic,'walk'),[{lat:40,lon:10},byId.A]));
assert.throws(()=>C.normalize({format:'intellinav-map-v3',nodes:[...nodes,nodes[0]],ways:basic.ways}));
const geo=Import.parseGeoJSON({type:'FeatureCollection',features:[{type:'Feature',properties:{highway:'footway'},geometry:{type:'LineString',coordinates:[[77,13],[77.001,13]]}}]});assert.equal(geo.nodes.length,2);assert.equal(new C.Graph(geo,'walk').edges.length,2);
// Verify ordered stops and GPS-only arrival with independent measurement fixtures.
const itinerary=C.shortest(new C.Graph(basic,'walk'),[byId.A,byId.B,byId.C]);const j=new Journey(itinerary),now=Date.now();
const fix=(n,t,source='GPS',accuracy=4)=>({...n,timestamp:now+t,source,accuracy});
j.update(fix(byId.C,0),now);j.update(fix(byId.C,1100),now+1100);assert.equal(j.arrived,false);assert.equal(j.next,1);
j.update(fix(byId.B,2000,'DR'),now+2000);j.update(fix(byId.B,3100,'DR'),now+3100);assert.equal(j.next,1);
j.update(fix(byId.B,4000),now+4000);j.update(fix(byId.B,5100),now+5100);assert.equal(j.next,2);
j.update(fix(byId.C,6000),now+6000);assert.equal(j.arrived,false);j.update(fix(byId.C,6000),now+6000);assert.equal(j.arrived,false);j.update(fix(byId.C,7100),now+7100);assert.equal(j.arrived,true);
const poor=new Journey(walk);poor.update(fix(byId.C,0,'GPS',90),now);poor.update(fix(byId.C,2000,'GPS',90),now+2000);assert.equal(poor.arrived,false);
let points=[];const tracker=new Tracker({onPoint:p=>points.push(p)});assert.equal(tracker.ingestGPS({...byId.A,accuracy:5,timestamp:now,speed:1,heading:90},now),true);
tracker.step(now+3000);assert.equal(points.length,1);tracker.orientation({absolute:true,alpha:270},now+3000);tracker.step(now+3500);assert.equal(points.at(-1).source,'DR');assert.ok(C.distance(points.at(-1),byId.A)>.5);
tracker.step(now+70000);assert.equal(points.length,2);assert.equal(tracker.ingestGPS({...byId.A,accuracy:4,timestamp:now-30000},now),false);
const drive=new Tracker({mode:'car',onPoint:p=>points.push(p)});drive.ingestGPS({...byId.A,accuracy:5,timestamp:now,speed:10,heading:90},now);drive.tick(now+3000);assert.equal(points.at(-1).source,'DR');const count=points.length;drive.tick(now+10000);assert.equal(points.length,count);
// Independent Dijkstra reference for an unrestricted graph, not the A* implementation.
const graph=new C.Graph(map(one.ways),'walk'),target='C',queue=[['A',0]],dist=new Map([['A',0]]);
while(queue.length){queue.sort((a,b)=>a[1]-b[1]);const [id,cost]=queue.shift();if(cost>dist.get(id))continue;for(const e of graph.adj.get(id)||[]){const next=cost+e.length;if(next<(dist.get(e.to)??Infinity)){dist.set(e.to,next);queue.push([e.to,next]);}}}
const optimal=C.shortest(graph,[byId.A,byId[target]]);assert.ok(Math.abs(optimal.distance-dist.get(target))<.001);
const actual=C.normalize(JSON.parse(fs.readFileSync(path.join(__dirname,'../web/maps/malleshwaram.navmap.json'),'utf8')));
const results={};for(const mode of ['walk','car','bike']){const g=new C.Graph(actual,mode);assert.ok(g.edges.length>100);const e=g.edges[Math.floor(g.edges.length/2)],a=g.nodes.get(e.from),b=g.nodes.get(e.to),r=C.shortest(g,[a,b]);assert.ok(r.distance>0);assert.ok(Math.abs(r.distance-C.distance(a,b))<.1);results[mode]={edges:g.edges.length,distance:r.distance};}
console.log('PASS: real OSM graph, A* vs independent Dijkstra, accessibility, one-way rules, turn restrictions, ordered stops, edge snapping, imports, GPS-only arrival, measured DR and GPS-gap limits.');console.log(JSON.stringify(results));
