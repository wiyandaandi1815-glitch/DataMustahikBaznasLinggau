// Halaman RTLH tetap bisa dibuka saat sinyal putus. Hanya menyimpan berkas halaman, tidak pernah data warga.
const NAMA = 'rtlh-r1.0', BERKAS = ['rtlh.html', 'rtlh.css', 'rtlh-konfig.js', 'rtlh-api.js', 'rtlh.js', 'logo-baznas.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(NAMA).then(c => Promise.all(BERKAS.map(b => c.add(b).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(L => Promise.all(L.filter(k => k.startsWith('rtlh-') && k !== NAMA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !BERKAS.includes(u.pathname.slice(1))) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); caches.open(NAMA).then(c => c.put(u.pathname, s)); } return r; }).catch(() => caches.match(u.pathname)));
});
