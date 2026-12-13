'use strict';
const phoneToken=location.hash.slice(1),phoneStatus=document.getElementById('phoneStatus');let sharing=false,sending=false,lastSent=0;
const phoneTracker=new NavTracker.Tracker({mode:'walk',onStatus:message=>phoneStatus.textContent=message,onPoint:async point=>{
 document.getElementById('phonePosition').textContent=point.lat.toFixed(6)+', '+point.lon.toFixed(6)+' · '+point.source+' · ±'+Math.round(point.accuracy)+' m';
 if(!sharing||sending||Date.now()-lastSent<450)return;sending=true;lastSent=Date.now();
 try{const csv=[point.lat,point.lon,point.accuracy,point.speed??-1,point.heading??-1,point.timestamp,point.source].join(',');const response=await fetch('/api/bridge/point',{method:'POST',headers:{'Content-Type':'text/plain','X-Pairing-Token':phoneToken},body:csv});if(!response.ok)throw Error('Pairing expired, revoked or server unavailable. Create a new session on the laptop.');}catch(error){phoneStatus.textContent=error.message;}finally{sending=false;}
}});
phoneStatus.textContent=/^[0-9a-f-]{36}$/.test(phoneToken)?'Pairing address loaded. Press Start sharing to request location.':'Open the complete pairing address from the laptop first.';
document.getElementById('share').disabled=!/^[0-9a-f-]{36}$/.test(phoneToken);
document.getElementById('share').addEventListener('click',()=>{try{sharing=true;phoneTracker.start();document.getElementById('endShare').disabled=false;document.getElementById('share').disabled=true;}catch(error){sharing=false;phoneStatus.textContent=error.message;}});
document.getElementById('endShare').addEventListener('click',()=>{sharing=false;phoneTracker.stop();document.getElementById('endShare').disabled=true;document.getElementById('share').disabled=false;phoneStatus.textContent='Location sharing stopped.';});
document.getElementById('phoneMotion').addEventListener('click',async()=>{try{await phoneTracker.enableMotion();}catch(error){phoneStatus.textContent=error.message;}});
document.getElementById('phoneOffset').addEventListener('change',()=>phoneTracker.headingOffset=Math.max(-180,Math.min(180,Number(document.getElementById('phoneOffset').value)||0)));
document.getElementById('phoneMode').addEventListener('change',()=>phoneTracker.mode=document.getElementById('phoneMode').value);
window.addEventListener('beforeunload',()=>phoneTracker.stop());
