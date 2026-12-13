(function(root){'use strict';const Core=root.NavCore||(typeof require==='function'?require('./core.js'):null);
 class Tracker{
  constructor({mode='walk',onPoint=()=>{},onStatus=()=>{}}={}){this.mode=mode;this.onPoint=onPoint;this.onStatus=onStatus;this.stride=.72;this.calibrations=0;this.steps=0;this.gravity=9.81;this.high=false;this.lastStep=0;this.headingOffset=0;this.watch=null;this.clock=null;this.lastGood=null;this.point=null;this.compass=null;this.sensorHandler=e=>this.motion(e);this.orientationHandler=e=>this.orientation(e);}
  ingestGPS(sample,now=Date.now()){
   const p={lat:Number(sample.lat),lon:Number(sample.lon),accuracy:Number(sample.accuracy),timestamp:Number(sample.timestamp),speed:sample.speed==null?null:Number(sample.speed),heading:sample.heading==null?null:Number(sample.heading),source:'GPS'};
   if(!Core.valid(p)||!Number.isFinite(p.accuracy)||p.accuracy<=0||!Number.isFinite(p.timestamp)||p.timestamp<now-15000||p.timestamp>now+5000)return false;
   if(this.lastSeen&&p.timestamp<=this.lastSeen)return false;this.lastSeen=p.timestamp;
   const previous=this.lastGood;
   if(previous){const elapsed=(p.timestamp-previous.timestamp)/1000,travel=Core.distance(previous,p);if(elapsed>0&&travel>(this.mode==='walk'?12:this.mode==='bike'?25:75)*elapsed+p.accuracy+previous.accuracy){this.onStatus('GPS jump rejected — waiting for a consistent fix');return false;}}
   if(p.speed!==null&&(!Number.isFinite(p.speed)||p.speed<0||p.speed>85))p.speed=null;
   if(p.heading!==null&&(!Number.isFinite(p.heading)||p.heading<0||p.heading>=360))p.heading=null;
   if(p.accuracy<=50){
    if(p.speed===null&&previous&&p.accuracy<=15&&previous.accuracy<=15){const dt=(p.timestamp-previous.timestamp)/1000;if(dt>=1&&dt<=10)p.speed=Math.min(this.mode==='walk'?3:60,Core.distance(previous,p)/dt);}
    if(p.heading===null&&previous&&Core.distance(previous,p)>Math.max(5,p.accuracy))p.heading=Core.bearing(previous,p);
    this.lastGood=p;this.drPoint={...p};this.lastPropagation=p.timestamp;
    if(this.mode==='walk'&&p.accuracy<=12){
     if(!this.calibrationAnchor)this.calibrationAnchor={...p,steps:this.steps};
     const count=this.steps-this.calibrationAnchor.steps;
     if(count>=10){const stride=Core.distance(this.calibrationAnchor,p)/count;if(stride>=.35&&stride<=1.15){this.stride=.8*this.stride+.2*stride;this.calibrations++;}this.calibrationAnchor={...p,steps:this.steps};}
    }
   }
   this.point={...p};this.onPoint(this.point);this.onStatus(p.accuracy<=25?'GPS fix received':'Weak GPS accuracy — arrival confirmation is paused');return true;
  }
  orientation(e,now=Date.now()){
   let heading=null;
   if(Number.isFinite(e.webkitCompassHeading)&&(!Number.isFinite(e.webkitCompassAccuracy)||e.webkitCompassAccuracy>=0&&e.webkitCompassAccuracy<=30))heading=e.webkitCompassHeading;
   else if((e.absolute===true||e.type==='deviceorientationabsolute')&&Number.isFinite(e.alpha))heading=(360-e.alpha)%360;
   if(heading!==null)this.compass={heading:(heading+this.headingOffset+360)%360,timestamp:now};
  }
  motion(e,now=Date.now()){
   const a=e.accelerationIncludingGravity;if(!a||![a.x,a.y,a.z].every(Number.isFinite))return;
   const magnitude=Math.hypot(a.x,a.y,a.z);this.gravity=.92*this.gravity+.08*magnitude;const high=magnitude-this.gravity;
   if(high<.25)this.high=false;
   if(high>1.2&&!this.high&&now-this.lastStep>=350){this.high=true;this.lastStep=now;this.steps++;this.step(now);}
  }
  step(now){
   if(this.mode!=='walk'||!this.lastGood||now-this.lastGood.timestamp<=2500||now-this.lastGood.timestamp>60000)return;
   if(!this.compass||now-this.compass.timestamp>5000){this.onStatus('Motion detected; an absolute compass heading is required for dead reckoning');return;}
   const prior=this.drPoint||this.lastGood,pos=Core.advance(prior,this.stride,this.compass.heading);
   this.point={...pos,accuracy:prior.accuracy+Math.max(.5,this.stride*.35),timestamp:now,speed:null,heading:this.compass.heading,source:'DR'};
   this.drPoint=this.point;this.onPoint(this.point);this.onStatus('Dead reckoning · real step and compass measurements');
  }
  tick(now=Date.now()){
   if(!this.lastGood)return;
   const age=now-this.lastGood.timestamp;
   if(this.mode==='walk'){if(age>60000)this.onStatus('GPS anchor expired — waiting for location');else if(age>2500&&now-this.lastStep>1500)this.onStatus('GPS gap — waiting for measured steps and an absolute compass');return;}
   if(age<=2500)return;
   if(age>8000||!Number.isFinite(this.lastGood.speed)||this.lastGood.speed<.5){this.onStatus('GPS unavailable — movement estimate paused');return;}
   const heading=this.compass&&now-this.compass.timestamp<3000?this.compass.heading:this.lastGood.heading;
   if(!Number.isFinite(heading))return;
   const elapsed=Math.min(3,(now-this.lastPropagation)/1000);if(elapsed<=0)return;this.lastPropagation=now;
   const previous=this.drPoint||this.lastGood,pos=Core.advance(previous,this.lastGood.speed*elapsed,heading);
   this.point={...pos,accuracy:previous.accuracy+3*elapsed,timestamp:now,speed:this.lastGood.speed,heading,source:'DR'};
   this.drPoint=this.point;this.onPoint(this.point);this.onStatus('Short GPS-gap estimate · last measured velocity (maximum 8 seconds)');
  }
  async enableMotion(){
   const permissions=[];for(const type of [root.DeviceMotionEvent,root.DeviceOrientationEvent])if(type&&typeof type.requestPermission==='function')permissions.push(type.requestPermission());
   const result=await Promise.all(permissions);if(result.some(v=>v!=='granted'))throw Error('Motion permission was not granted. GPS navigation remains available.');
   if(!root.addEventListener||!root.DeviceMotionEvent&&!root.DeviceOrientationEvent)throw Error('Motion sensors are not exposed by this browser/device.');
   root.addEventListener('devicemotion',this.sensorHandler);root.addEventListener('deviceorientationabsolute',this.orientationHandler);root.addEventListener('deviceorientation',this.orientationHandler);this.onStatus('Motion access enabled; waiting for real sensor data. Hold the phone flat, top edge facing travel.');
  }
  start(){
   if(!root.navigator?.geolocation)throw Error('Location is unavailable. Use Android over USB or a location-enabled device.');
   if(root.isSecureContext===false)throw Error('Location and motion require HTTPS or localhost. See the phone setup instructions.');
   this.stopWatch();this.watch=root.navigator.geolocation.watchPosition(position=>{const p=position.coords;this.ingestGPS({lat:p.latitude,lon:p.longitude,accuracy:p.accuracy,speed:p.speed,heading:p.heading,timestamp:position.timestamp});},error=>this.onStatus('Location: '+error.message),{enableHighAccuracy:true,maximumAge:0,timeout:15000});
   this.clock=setInterval(()=>this.tick(),500);this.onStatus('Waiting for a real location fix');
  }
  stopWatch(){if(this.watch!==null&&root.navigator?.geolocation)root.navigator.geolocation.clearWatch(this.watch);clearInterval(this.clock);this.watch=null;this.clock=null;}
  stop(){this.stopWatch();if(root.removeEventListener){root.removeEventListener('devicemotion',this.sensorHandler);root.removeEventListener('deviceorientationabsolute',this.orientationHandler);root.removeEventListener('deviceorientation',this.orientationHandler);}this.lastGood=null;this.point=null;this.drPoint=null;this.lastSeen=null;this.compass=null;this.calibrationAnchor=null;}
 }
 class Journey{
  constructor(route){this.route=route;this.next=1;this.confirmations=0;this.lastConfirm=0;this.arrived=false;}
  update(point,now=Date.now()){
   const progress=Core.locate(this.route,point),target=this.route.snaps[this.next]?.original||this.route.snaps[this.next]?.point;
   if(!target)return {arrived:this.arrived,next:this.next,progress};
   const threshold=this.route.mode==='walk'?20:30;
   if(point.source==='GPS'&&point.accuracy<=20&&now-point.timestamp<=10000&&point.timestamp<=now+5000&&Core.distance(point,target)<=threshold){
    if(!this.lastConfirm||point.timestamp-this.lastConfirm>=1000){this.confirmations++;this.lastConfirm=point.timestamp;}
    if(this.confirmations>=2){this.next++;this.confirmations=0;this.lastConfirm=0;if(this.next>=this.route.snaps.length)this.arrived=true;}
   }else{this.confirmations=0;this.lastConfirm=0;}
   return {arrived:this.arrived,next:this.next,progress,near:Core.distance(point,target)<=threshold};
  }
 }
 root.NavTracker={Tracker,Journey};if(typeof module!=='undefined')module.exports=root.NavTracker;
})(typeof window!=='undefined'?window:globalThis);
