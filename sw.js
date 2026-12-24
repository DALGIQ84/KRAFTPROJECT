// KRAFTPROJECT — офлайн само за обвивката (табовете). Всяка програма има свой офлайн кеш в своята папка.
const C='kraftproject-v17';
const FILES=['./','index.html','manifest.webmanifest','icons/kraftproject.svg','icons/kraftproject-192.png','icons/kraftproject-512.png','icons/apps/kraftspace.png','icons/apps/kraftplan.png','icons/apps/kraftcut.png','icons/apps/kraftoffer.png','icons/apps/kraftbalance.png','libs/three.min.js','meet.js','meet.css','icons/apps/sreshti.svg','icons/files/kraftplan.png','icons/files/kraftspace.png','icons/files/kraftcut.png','icons/files/kraftcut-2.png','icons/files/kraftplan-2.png','icons/files/kraftspace-2.png','icons/files/kraftcnc-2.png','icons/apps/kraftcnc.png','icons/files/kraftcnc.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
// Кешовете са общи за целия dalgiq84.github.io — трием само старите на KRAFTPROJECT, не тези на другите програми.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('kraftproject-')&&k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r&&r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))))});
// Натискане на известие за среща — отваря/вдига KRAFTPROJECT на таба СРЕЩИ.
self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'./?app=meet';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c){try{c.postMessage({kraft:'meet'})}catch(x){}return c.focus()}}return self.clients.openWindow(u)}))});
