// Önce internet, olmazsa son kaydedilen: çevrimdışıyken de son veriler görünür.
const AD = 'rade-piyasa-3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith('rade-piyasa-') && x !== AD).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const anahtar = u.origin + u.pathname;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(AD).then(c => c.put(anahtar, k))); }
    return r;
  }).catch(async () => (await caches.match(anahtar)) || Response.error()));
});
