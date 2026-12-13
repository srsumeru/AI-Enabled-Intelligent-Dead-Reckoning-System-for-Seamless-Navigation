importScripts('core.js');
let data=null,graphs=new Map();
onmessage=function(event){const request=event.data;if(request.type==='map'){data=NavCore.normalize(request.data);graphs=new Map();return;}
 const results={},errors={};for(const mode of ['walk','car','bike']){try{const key=JSON.stringify([mode,request.campusAccess===true,request.campusId||'']);if(!graphs.has(key))graphs.set(key,new NavCore.Graph(data,mode,{campusAccess:request.campusAccess===true,campusId:request.campusId}));results[mode]=NavCore.shortest(graphs.get(key),request.points,180);}catch(error){errors[mode]=error.message;}}
 postMessage({id:request.id,results,errors});
};
