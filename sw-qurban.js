// Service worker layar Hari Penyembelihan (v239): jaringan dulu, cadangan dari simpanan bila tanpa sinyal. Hanya menyimpan halaman, tanpa data pekurban.
const C='qurban-lap-v1',HAL=['qurban-lapangan.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(HAL.map(h=>c.add(h).catch(()=>null)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.indexOf('qurban-lap')===0).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!/\/qurban-lapangan\.html$/.test(u.pathname))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put('qurban-lapangan.html',k));}return r;}).catch(()=>caches.match('qurban-lapangan.html')));
});
