/* IntelliNav V3: real-data graph routing. No generated trajectories. */
(function(root){'use strict';
 const R=6371000,rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI;
 function valid(p){return !!p&&[p.lat,p.lon].every(value=>(typeof value==='number'||typeof value==='string'&&value.trim()!=='')&&Number.isFinite(Number(value)))&&Math.abs(+p.lat)<=90&&Math.abs(+p.lon)<=180;}
 function distance(a,b){const x=rad(b.lat-a.lat),y=rad(b.lon-a.lon),v=Math.sin(x/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(Math.min(1,Math.max(0,v))));}
 function bearing(a,b){const d=rad(b.lon-a.lon);return (deg(Math.atan2(Math.sin(d)*Math.cos(rad(b.lat)),Math.cos(rad(a.lat))*Math.sin(rad(b.lat))-Math.sin(rad(a.lat))*Math.cos(rad(b.lat))*Math.cos(d)))+360)%360;}
 function advance(p,metres,heading){const d=metres/R,a=rad(p.lat),b=rad(p.lon),h=rad(heading),lat=Math.asin(Math.sin(a)*Math.cos(d)+Math.cos(a)*Math.sin(d)*Math.cos(h)),lon=b+Math.atan2(Math.sin(h)*Math.sin(d)*Math.cos(a),Math.cos(d)-Math.sin(a)*Math.sin(lat));return {lat:deg(lat),lon:((deg(lon)+540)%360)-180};}
 function cleanTags(tags){if(!tags||typeof tags!=='object'||Array.isArray(tags))return {};return Object.fromEntries(Object.entries(tags).filter(([k,v])=>k.length<150&&['string','number','boolean'].includes(typeof v)).map(([k,v])=>[k,String(v).slice(0,1000)]));}
 function normalize(input){
  if(!input||input.format!=='intellinav-map-v3'||!Array.isArray(input.nodes)||!Array.isArray(input.ways))throw Error('Use OSM XML, a road GeoJSON, or an IntelliNav V3 map bundle.');
  if(input.nodes.length>300000||input.ways.length>100000)throw Error('Split this map into smaller regional extracts (maximum 300,000 nodes).');
  const seen=new Set();const nodes=input.nodes.map(n=>{if(!valid(n)||n.id===undefined)throw Error('The map contains an invalid coordinate or node ID.');const id=String(n.id);if(seen.has(id))throw Error('Duplicate map node ID: '+id);seen.add(id);return {id,lat:+n.lat,lon:+n.lon,tags:cleanTags(n.tags)};});
  const wayIds=new Set();const ways=input.ways.map(w=>{if(w.id===undefined||!Array.isArray(w.nodes))throw Error('Invalid road geometry.');const id=String(w.id);if(wayIds.has(id))throw Error('Duplicate road ID: '+id);wayIds.add(id);return {id,nodes:w.nodes.map(String),tags:cleanTags(w.tags)};});
  if(!nodes.length||!ways.some(w=>w.tags.highway))throw Error('No routable highway-tagged roads or paths were found. A picture alone does not contain a routing network.');
  return {format:'intellinav-map-v3',name:String(input.name||'Imported regional map').slice(0,120),attribution:String(input.attribution||'User-supplied map — verify its licence'),source:String(input.source||''),downloaded:input.downloaded||null,nodes,ways,relations:Array.isArray(input.relations)?input.relations:[]};
 }
 const accepted=v=>['yes','designated','official','permissive','destination'].includes(v);
 function campusAreas(data){const nodes=new Map(data.nodes.map(n=>[n.id,n]));return data.ways.filter(w=>['college','university'].includes(w.tags.amenity)&&w.nodes.length>=4&&w.nodes[0]===w.nodes.at(-1)).map(w=>({id:w.id,name:w.tags.name||'Mapped campus '+w.id,polygon:w.nodes.map(id=>nodes.get(id)).filter(Boolean)})).filter(c=>c.polygon.length>=4);}
 function inPolygon(point,polygon){let inside=false;const reference=polygon[0].lon,longitude=lon=>((lon-reference+540)%360)-180,px=longitude(point.lon);for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[j],b=polygon[i];if(projection(point,a,b).distance<1.5)return true;
  if((a.lat>point.lat)!==(b.lat>point.lat)&&px<(longitude(b.lon)-longitude(a.lon))*(point.lat-a.lat)/(b.lat-a.lat)+longitude(a.lon))inside=!inside;
 }return inside;}
 function makeScope(campus){if(!campus)return null;const insideCache=new Map(),nearCache=new Map();const inside=p=>{if(p.id&&insideCache.has(p.id))return insideCache.get(p.id);const result=inPolygon(p,campus.polygon);if(p.id)insideCache.set(p.id,result);return result;};const within=p=>{if(p.id&&nearCache.has(p.id))return nearCache.get(p.id);const result=inside(p)||campus.polygon.some((a,i)=>i&&projection(p,campus.polygon[i-1],a).distance<=40);if(p.id)nearCache.set(p.id,result);return result;};return {id:campus.id,name:campus.name,inside,within};}
 function access(tags,mode,allowPrivate=false){
  const h=tags.highway;if(!h||['construction','proposed','raceway','platform'].includes(h)||tags.area==='yes')return false;
  const keys=mode==='walk'?['foot','access']:mode==='bike'?['bicycle','vehicle','access']:['motorcar','motor_vehicle','vehicle','access'];
  if(keys.some(k=>tags[k+':conditional'])||mode!=='walk'&&tags['oneway:conditional'])return false;
  let permission;for(const k of keys)if(tags[k]!==undefined){permission=String(tags[k]).toLowerCase();break;}
  // Destination-only access is excluded conservatively rather than used as a shortcut.
  if(permission==='private'&&!allowPrivate)return false;
  if(['no','customers','delivery','destination','agricultural','forestry'].includes(permission))return false;
  if(mode==='walk')return !['motorway','motorway_link'].includes(h)||accepted(tags.foot);
  if(mode==='bike')return !['motorway','motorway_link','steps','footway','pedestrian','corridor'].includes(h)||accepted(tags.bicycle);
  return ['motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','unclassified','residential','living_street','service','road'].includes(h)||(accepted(tags.motorcar)||accepted(tags.motor_vehicle));
 }
 function nodeAllowed(node,mode,allowPrivate=false){const t=node.tags||{};let permission;for(const k of mode==='walk'?['foot','access']:mode==='bike'?['bicycle','vehicle','access']:['motorcar','motor_vehicle','vehicle','access'])if(t[k]!==undefined){permission=t[k];break;}
  if(permission==='no'||permission==='private'&&!allowPrivate)return false;
  if(mode==='car'&&['bollard','block','cycle_barrier','stile','kissing_gate'].includes(t.barrier)&&!accepted(t.motorcar)&&!accepted(t.motor_vehicle))return false;return true;
 }
 function speed(tags,mode){if(mode==='walk')return tags.highway==='steps'?.8:1.35;if(mode==='bike')return 4.2;const raw=String(tags.maxspeed||'').toLowerCase();let limit=parseFloat(raw);if(Number.isFinite(limit)&&limit>0){if(raw.includes('mph'))limit*=1.609344;return Math.min(130,limit)/3.6;}return ({motorway:80,trunk:60,primary:45,secondary:35,tertiary:30,residential:25,living_street:10,service:15}[tags.highway]||25)/3.6;}
 class Heap{constructor(){this.a=[];}push(item){let i=this.a.push(item)-1;while(i){const p=(i-1)>>1;if(this.a[p].score<=item.score)break;this.a[i]=this.a[p];i=p;}this.a[i]=item;}pop(){if(!this.a.length)return null;const first=this.a[0],last=this.a.pop();if(this.a.length){let i=0;while(i*2+1<this.a.length){let c=i*2+1;if(c+1<this.a.length&&this.a[c+1].score<this.a[c].score)c++;if(this.a[c].score>=last.score)break;this.a[i]=this.a[c];i=c;}this.a[i]=last;}return first;}get size(){return this.a.length;}}
 class Graph{
  constructor(data,mode,options={}){if(!['walk','bike','car'].includes(mode))throw Error('Unknown travel mode.');this.mode=mode;this.data=data;this.nodes=new Map(data.nodes.map(n=>[n.id,n]));this.adj=new Map();this.edges=[];this.restrictions=new Map();const blocked=new Set();
   this.campusScope=options.campusAccess===true?makeScope(campusAreas(data).find(c=>c.id===String(options.campusId))):null;
   for(const rel of data.relations||[]){const t=rel.tags||{};if(t.type!=='restriction')continue;const except=String(t.except||'').split(';');if(except.includes(mode==='car'?'motorcar':mode==='bike'?'bicycle':'foot')||mode==='car'&&except.includes('motor_vehicle'))continue;
    const conditional=Object.keys(t).some(k=>k.startsWith('restriction')&&k.endsWith(':conditional')&&(mode!=='walk'||k.includes(':foot:')));
    if(conditional){for(const member of rel.members||[])if(member.role==='from'&&member.type==='way')blocked.add(String(member.ref));continue;}
    const type=t[mode==='car'?'restriction:motorcar':mode==='bike'?'restriction:bicycle':'restriction:foot']||(mode==='walk'?null:t.restriction);if(!type)continue;
    const members=rel.members||[],from=members.find(m=>m.role==='from'),to=members.find(m=>m.role==='to'),vias=members.filter(m=>m.role==='via');if(!from||!to)continue;
    for(const via of vias)if(via.type==='way')blocked.add(String(via.ref));
    if(vias.length===1&&vias[0].type==='node'){const id=String(vias[0].ref);if(!this.restrictions.has(id))this.restrictions.set(id,[]);this.restrictions.get(id).push({from:String(from.ref),to:String(to.ref),type});}
   }
   const add=e=>{if(!this.adj.has(e.from))this.adj.set(e.from,[]);this.adj.get(e.from).push(e);this.edges.push(e);};
   for(const way of data.ways){const normalAccess=access(way.tags,mode);const campusWay=!!this.campusScope&&way.nodes.some(id=>{const node=this.nodes.get(id);return node&&this.campusScope.inside(node);});if((!normalAccess&&!(campusWay&&access(way.tags,mode,true)))||blocked.has(way.id))continue;const t=way.tags;let direction=mode==='walk'?t['oneway:foot']:mode==='bike'?(t['oneway:bicycle']??t.oneway):t.oneway;
    if(mode!=='walk'&&direction===undefined&&t.junction==='roundabout')direction='yes';if(mode==='bike'&&String(t.cycleway||'').startsWith('opposite'))direction='no';
    for(let i=1;i<way.nodes.length;i++){const a=this.nodes.get(way.nodes[i-1]),b=this.nodes.get(way.nodes[i]);if(!a||!b||a.id===b.id)continue;const scoped=campusWay&&this.campusScope.within(a)&&this.campusScope.within(b);if(!normalAccess&&!scoped)continue;if(!nodeAllowed(a,mode,scoped)||!nodeAllowed(b,mode,scoped))continue;const d=distance(a,b);if(d<.01)continue;const edge={way:way.id,name:t.name||t.ref||t.highway,highway:t.highway,length:d,speed:speed(t,mode),campusAccess:!!scoped&&(!normalAccess||a.tags.access==='private'||b.tags.access==='private')};
     if(direction!=='-1')add({...edge,from:a.id,to:b.id});if(!['yes','1','true'].includes(direction))add({...edge,from:b.id,to:a.id});
    }
   }
   if(!this.edges.length)throw Error('No roads in this map support '+mode+'.');
   const parents=new Map();function find(id){if(!parents.has(id))parents.set(id,id);let root=id;while(parents.get(root)!==root)root=parents.get(root);while(parents.get(id)!==id){const next=parents.get(id);parents.set(id,root);id=next;}return root;}
   for(const edge of this.edges)parents.set(find(edge.from),find(edge.to));this.components=new Map();for(const id of parents.keys())this.components.set(id,find(id));
  }
  blocked(via,previous,edge){if(!previous)return false;for(const r of this.restrictions.get(via)||[]){if(r.from!==previous.way)continue;const target=r.to===edge.way;const uturn=edge.to===previous.from;
    if(r.type==='no_u_turn'){if(target&&uturn)return true;}else if(r.type.startsWith('only_')){if(!target||r.type==='only_straight_on'&&uturn)return true;}else if(r.type.startsWith('no_')&&target)return true;
   }return false;}
 }
 function projection(point,a,b){const lat=rad((a.lat+b.lat+point.lat)/3),x=p=>rad(((p.lon-a.lon+540)%360)-180)*Math.cos(lat)*R,y=p=>rad(p.lat-a.lat)*R;
  const bx=x(b),by=y(b),px=x(point),py=y(point),f=Math.max(0,Math.min(1,(px*bx+py*by)/(bx*bx+by*by||1)));return {fraction:f,lat:a.lat+(b.lat-a.lat)*f,lon:a.lon+(((b.lon-a.lon+540)%360)-180)*f,distance:Math.hypot(px-bx*f,py-by*f)};}
 function snapGraph(base,points,maxSnap=180,component=null){
  const nodes=new Map(base.nodes),adj=new Map([...base.adj].map(([k,v])=>[k,v.slice()])),groups=new Map(),snaps=[];
  for(let i=0;i<points.length;i++){const point=points[i];if(!valid(point))throw Error('Invalid start, stop or destination coordinate.');let best=null;
   for(const edge of base.edges){if(component!==null&&base.components.get(edge.from)!==component)continue;const a=nodes.get(edge.from),b=nodes.get(edge.to),p=projection(point,a,b);if(!best||p.distance<best.distance)best={...p,edge};}
   if(!best||best.distance>maxSnap)throw Error('Point '+(i+1)+' is more than '+maxSnap+' m from a usable '+base.mode+' road. Select a point closer to the mapped network or import more map data.');
   const edge=best.edge,a=base.nodes.get(edge.from),b=base.nodes.get(edge.to);let id;
   if(best.fraction<1e-7)id=a.id;else if(best.fraction>1-1e-7)id=b.id;else{
    const lo=[a.id,b.id].sort()[0],hi=lo===a.id?b.id:a.id,key=JSON.stringify([edge.way,lo,hi]),f=edge.from===lo?best.fraction:1-best.fraction;
    if(!groups.has(key))groups.set(key,{way:edge.way,lo,hi,cuts:[]});const group=groups.get(key),existing=group.cuts.find(c=>Math.abs(c.f-f)<1e-8);id=existing?existing.id:'@point-'+i;
    if(!existing){nodes.set(id,{id,lat:best.lat,lon:((best.lon+540)%360)-180,tags:{}});group.cuts.push({f,id});}
   }
   snaps.push({id,distance:best.distance,original:{lat:+point.lat,lon:+point.lon},point:nodes.get(id)});
  }
  for(const group of groups.values()){
   const list=[{id:group.lo,f:0},...group.cuts.sort((a,b)=>a.f-b.f),{id:group.hi,f:1}];
   for(const from of [group.lo,group.hi]){
    const originals=(adj.get(from)||[]).filter(e=>e.way===group.way&&e.to===(from===group.lo?group.hi:group.lo));if(!originals.length)continue;
    adj.set(from,(adj.get(from)||[]).filter(e=>!originals.includes(e)));
    for(const original of originals){const sequence=from===group.lo?list:list.slice().reverse();for(let i=1;i<sequence.length;i++){const a=sequence[i-1],b=sequence[i];if(!adj.has(a.id))adj.set(a.id,[]);adj.get(a.id).push({...original,from:a.id,to:b.id,length:distance(nodes.get(a.id),nodes.get(b.id))});}}
   }
  }
  return {nodes,adj,snaps,blocked:base.blocked.bind(base)};
 }
 function searchRoute(base,points,maxSnap=180,component=null){
  if(points.length<2||points.length>10)throw Error('Choose a start and destination, with at most eight extra stops.');
  const graph=snapGraph(base,points,maxSnap,component),targets=graph.snaps.slice(1).map(s=>s.id),start=graph.snaps[0].id;
  let initialStage=0;while(initialStage<targets.length&&targets[initialStage]===start)initialStage++;
  if(initialStage===targets.length)throw Error('Start and destination are on the same road position.');
  const lower=new Array(targets.length).fill(0);for(let i=targets.length-2;i>=0;i--)lower[i]=lower[i+1]+distance(graph.nodes.get(targets[i]),graph.nodes.get(targets[i+1]));
  const key=(node,edge,stage)=>JSON.stringify([node,edge?.way||'',edge?.from||'',stage]);
  const heuristic=(node,stage)=>stage>=targets.length?0:distance(graph.nodes.get(node),graph.nodes.get(targets[stage]))+lower[stage];
  const queue=new Heap(),best=new Map(),parents=new Map();const initial={node:start,stage:initialStage,edge:null,cost:0};initial.key=key(start,null,initial.stage);best.set(initial.key,0);queue.push({...initial,score:heuristic(start,initial.stage)});let goal=null,expanded=0;
  while(queue.size){const current=queue.pop();if(current.cost>best.get(current.key)+1e-7)continue;if(current.stage===targets.length){goal=current;break;}if(++expanded>1500000)throw Error('This route is too large for this device. Load a smaller region or fewer stops.');
   for(const edge of graph.adj.get(current.node)||[]){if(graph.blocked(current.node,current.edge,edge))continue;let stage=current.stage;while(stage<targets.length&&edge.to===targets[stage])stage++;
    const cost=current.cost+edge.length,k=key(edge.to,edge,stage);if(cost+1e-7<(best.get(k)??Infinity)){best.set(k,cost);const next={node:edge.to,edge,stage,cost,key:k};parents.set(k,{previous:current.key,state:next});queue.push({...next,score:cost+heuristic(edge.to,stage)});}
   }
  }
  if(!goal)throw Error('No connected '+base.mode+' route visits these stops in the selected order. Try a different mode, points, or map coverage.');
  const edges=[],states=[];let cursor=goal.key;while(cursor!==initial.key){const p=parents.get(cursor);edges.push(p.state.edge);states.push(p.state);cursor=p.previous;}edges.reverse();states.reverse();
  const geometry=[graph.nodes.get(start),...edges.map(e=>graph.nodes.get(e.to))],cumulative=[0];for(const edge of edges)cumulative.push(cumulative.at(-1)+edge.length);
  const stopDistances=[];let stage=initial.stage;for(let i=0;i<initial.stage;i++)stopDistances.push(0);states.forEach((state,i)=>{while(stage<state.stage){stopDistances.push(cumulative[i+1]);stage++;}});
  return {mode:base.mode,distance:goal.cost,seconds:edges.reduce((s,e)=>s+e.length/e.speed,0),geometry,edges,cumulative,stopDistances,snaps:graph.snaps,expanded,campus:base.campusScope?.name||null,usesPrivateCampusRoads:edges.some(e=>e.campusAccess)};
 }
 function shortest(base,points,maxSnap=180){
  if(!Array.isArray(points)||points.length<2||points.length>10||points.some(p=>!valid(p)))throw Error('Choose a valid start and destination, with at most eight extra stops.');
  const choices=points.map(point=>{const nearest=new Map();for(const edge of base.edges){const component=base.components.get(edge.from),p=projection(point,base.nodes.get(edge.from),base.nodes.get(edge.to));if(p.distance<=maxSnap&&p.distance<(nearest.get(component)??Infinity))nearest.set(component,p.distance);}return nearest;});
  const common=[...choices[0].keys()].filter(component=>choices.every(choice=>choice.has(component))).map(component=>({component,gap:choices.reduce((total,choice)=>total+choice.get(component),0)})).sort((a,b)=>a.gap-b.gap);
  if(!common.length)throw Error('No shared connected '+base.mode+' road network is close to every point. For permitted campus roads, enable campus access; otherwise choose nearer mapped roads or upload missing paths.');
  let failure;for(const choice of common){try{const route=searchRoute(base,points,maxSnap,choice.component);route.connectedSnap=true;return route;}catch(error){failure=error;}}
  throw failure||Error('No connected route is available.');
 }
 function campusTargets(data,campusId){const campus=campusAreas(data).find(c=>c.id===String(campusId));if(!campus)return [];const scope=makeScope(campus),nodes=new Map(data.nodes.map(n=>[n.id,n])),targets=[],junctions=new Map();
  for(const way of data.ways){if(way.tags.highway)for(const id of way.nodes){if(!junctions.has(id))junctions.set(id,[]);junctions.get(id).push(way);}
   if(way.tags.amenity==='parking'){const points=[...new Set(way.nodes)].map(id=>nodes.get(id)).filter(Boolean);if(!points.length)continue;const point={lat:points.reduce((s,p)=>s+p.lat,0)/points.length,lon:points.reduce((s,p)=>s+p.lon,0)/points.length};if(scope.inside(point))targets.push({id:'parking:'+way.id,type:'parking',name:way.tags.name||'Mapped campus parking '+(targets.filter(t=>t.type==='parking').length+1),...point,source:'OSM way '+way.id});}}
  for(const node of data.nodes)if(node.tags.amenity==='parking'&&scope.inside(node))targets.push({id:'parking:'+node.id,type:'parking',name:node.tags.name||'Mapped parking '+node.id,lat:node.lat,lon:node.lon,source:'OSM node '+node.id});
  for(const node of data.nodes){if(!scope.within(node))continue;const roads=junctions.get(node.id)||[];if(node.tags.barrier==='gate'&&roads.some(w=>w.nodes.some(id=>nodes.has(id)&&scope.inside(nodes.get(id)))))targets.push({id:'gate:'+node.id,type:'gate',name:node.tags.name||'Mapped campus gate '+(targets.filter(t=>t.type==='gate').length+1),lat:node.lat,lon:node.lon,source:'OSM node '+node.id});
   if(scope.inside(node))continue;const privateRoad=roads.some(w=>w.tags.access==='private'&&w.nodes.some(id=>nodes.has(id)&&scope.inside(nodes.get(id))));const publicRoad=roads.filter(w=>['secondary','tertiary','primary','residential','unclassified'].includes(w.tags.highway)&&w.tags.access!=='private'&&w.tags.access!=='no').sort((a,b)=>Number(!!b.tags.name)-Number(!!a.tags.name))[0];if(privateRoad&&publicRoad)targets.push({id:'exit:'+node.id,type:'exit',name:'Road exit to '+(publicRoad.tags.name||'mapped '+publicRoad.tags.highway+' road'),lat:node.lat,lon:node.lon,source:'OSM road junction '+node.id});
  }return targets;
 }
 function locate(route,p){let best=null;for(let i=1;i<route.geometry.length;i++){const projectionResult=projection(p,route.geometry[i-1],route.geometry[i]);if(!best||projectionResult.distance<best.offRoute)best={offRoute:projectionResult.distance,along:route.cumulative[i-1]+projectionResult.fraction*route.edges[i-1].length,index:i-1,point:{lat:projectionResult.lat,lon:projectionResult.lon}};}return best;}
 function parseCoordinates(text){const parts=text.trim().split(',');if(parts.length!==2||parts.some(p=>p.trim()===''||!Number.isFinite(Number(p))))return null;const p={lat:Number(parts[0]),lon:Number(parts[1])};return valid(p)?p:null;}
 root.NavCore={R,rad,deg,valid,distance,bearing,advance,projection,normalize,access,Graph,shortest,locate,parseCoordinates,campusAreas,campusTargets};if(typeof module!=='undefined')module.exports=root.NavCore;
})(typeof window!=='undefined'?window:globalThis);
