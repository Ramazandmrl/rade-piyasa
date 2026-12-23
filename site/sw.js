// Önce internet, olmazsa son kaydedilen: çevrimdışıyken de son veriler görünür.
const AD = 'rade-piyasa-5';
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

// Telefon bildirimleri
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch {}
  e.waitUntil(caches.match('secili-ikon').then(r => r ? r.text() : 'ikon/02-mavi-192.png').catch(() => 'ikon/02-mavi-192.png').then(ikon => self.registration.showNotification('Rade Piyasa: ' + (m.baslik || 'yeni bilgi'), { body: m.metin || '', icon: ikon, badge: ikon, lang: 'tr', data: { git: /^#[\w/-]*$/.test(m.git || '') ? m.git : '#piyasa' } })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL('./' + e.notification.data.git, self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus().then(() => c.navigate(u)).catch(() => clients.openWindow(u)) : clients.openWindow(u); }));
});
