(function(root){'use strict';
 function parseOSM(text){
  const doc=new DOMParser().parseFromString(text,'application/xml');if(doc.querySelector('parsererror')||doc.documentElement.tagName!=='osm')throw Error('This is not a valid OSM XML map.');
  const tags=element=>Object.fromEntries([...element.children].filter(n=>n.tagName==='tag').map(n=>[n.getAttribute('k'),n.getAttribute('v')]));
  const nodes=[...doc.querySelectorAll('osm > node')].map(n=>({id:n.getAttribute('id'),lat:Number(n.getAttribute('lat')),lon:Number(n.getAttribute('lon')),tags:tags(n)}));
  const ways=[...doc.querySelectorAll('osm > way')].map(w=>({id:w.getAttribute('id'),nodes:[...w.children].filter(n=>n.tagName==='nd').map(n=>n.getAttribute('ref')),tags:tags(w)}));
  const relations=[...doc.querySelectorAll('osm > relation')].map(r=>({id:r.getAttribute('id'),tags:tags(r),members:[...r.children].filter(n=>n.tagName==='member').map(n=>({type:n.getAttribute('type'),role:n.getAttribute('role'),ref:n.getAttribute('ref')}))}));
  return root.NavCore.normalize({format:'intellinav-map-v3',name:'Imported OSM region',attribution:'© OpenStreetMap contributors · ODbL 1.0',source:'https://www.openstreetmap.org/copyright',nodes,ways,relations});
 }
 function parseGeoJSON(input){
  if(input.type!=='FeatureCollection'||!Array.isArray(input.features))throw Error('Use a GeoJSON FeatureCollection with highway-tagged LineStrings.');
  const nodes=new Map(),ways=[];let id=0;
  function node(coordinate){if(!Array.isArray(coordinate)||coordinate.length<2)throw Error('Invalid GeoJSON coordinate.');const key=coordinate[0]+','+coordinate[1];if(!nodes.has(key))nodes.set(key,{id:'g:'+key,lat:Number(coordinate[1]),lon:Number(coordinate[0]),tags:{}});return nodes.get(key).id;}
  for(const feature of input.features){const geometry=feature.geometry,tags=feature.properties||{};if(!geometry||!tags.highway)continue;const lines=geometry.type==='LineString'?[geometry.coordinates]:geometry.type==='MultiLineString'?geometry.coordinates:[];for(const line of lines)ways.push({id:'geo-way-'+(++id),nodes:line.map(node),tags});}
  return root.NavCore.normalize({format:'intellinav-map-v3',name:input.name||'Custom road GeoJSON',attribution:input.attribution||'User-supplied GeoJSON',nodes:[...nodes.values()],ways,relations:[]});
 }
 function parse(text,name){if(text.trimStart().startsWith('<'))return parseOSM(text);const data=JSON.parse(text);const result=data.type==='FeatureCollection'?parseGeoJSON(data):root.NavCore.normalize(data);if(name)result.name=name.replace(/\.(osm|json|geojson)$/i,'');return result;}
 root.MapImport={parse,parseOSM,parseGeoJSON};if(typeof module!=='undefined')module.exports=root.MapImport;
})(typeof window!=='undefined'?window:globalThis);
