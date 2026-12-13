const CACHE='intellinav-v3-campusfix-1';
const FILES=['./','index.html','style.css','core.js','importers.js','tracker.js','map-view.js','storage.js','app.js','interactions.js','routing-worker.js','phone.html','phone.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','maps/rnsit-campus.navmap.json'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==location.origin||url.pathname.includes('/api/'))return;event.respondWith(caches.open(CACHE).then(async cache=>{const saved=await cache.match(event.request);if(saved)return saved;try{return await fetch(event.request);}catch(error){if(event.request.mode==='navigate')return cache.match('index.html');throw error;}}));});
