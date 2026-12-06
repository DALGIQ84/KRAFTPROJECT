// KRAFTPROJECT — офлайн само за обвивката (табовете). Всяка програма има свой офлайн кеш в своята папка.
const C='kraftproject-v5';
const FILES=['./','index.html','manifest.webmanifest','icons/kraftproject.svg','icons/kraftproject-192.png','icons/kraftproject-512.png','icons/apps/kraftspace.png','icons/apps/kraftplan.png','icons/apps/kraftcut.png','icons/apps/kraftoffer.png','icons/apps/kraftbalance.png','libs/three.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))))});
