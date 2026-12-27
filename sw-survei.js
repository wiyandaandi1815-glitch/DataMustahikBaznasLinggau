// Service worker halaman survei: jaringan dulu, cadangan dari simpanan bila tanpa sinyal. Menyimpan survei.html + data wilayah (v102), tanpa data mustahik.
const C='survei-v2',HAL=['survei.html','wilayah/p.json','wilayah/16.json','wilayah/pos-16.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(HAL.map(h=>c.add(h).catch(()=>null)))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.indexOf('survei-')===0).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const hal=/\/survei\.html$/.test(u.pathname),wil=/\/wilayah\/[\w.-]+\.json$/.test(u.pathname);
  if(!hal&&!wil)return;
  const kunci=hal?'survei.html':'wilayah/'+u.pathname.split('/').pop();
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(kunci,k));}return r;}).catch(()=>caches.match(kunci)));
});
