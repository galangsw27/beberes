// Menyimpan game supaya tetap bisa dibuka tanpa internet. Versi terbaru selalu didahulukan kalau ada internet.
const SIMPAN = 'beberes-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SIMPAN).then(c => c.addAll(['/', '/manifest.webmanifest', '/ikon-192.png', '/logo.svg']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('beberes-') && n !== SIMPAN).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const kunci = e.request.mode === 'navigate' ? '/' : e.request;
  if (kunci === '/' && u.pathname !== '/' && u.pathname !== '/index.html') return;
  const baru = fetch(e.request).then(r => { if (r.ok) { const s = r.clone(); e.waitUntil(caches.open(SIMPAN).then(c => c.put(kunci, s)).catch(() => {})); } return r; });
  const lama = () => caches.match(kunci);
  // Sinyal lemot: setelah 5 detik pakai simpanan, kalau ada.
  e.respondWith(Promise.race([baru, new Promise((_, tolak) => setTimeout(tolak, 5000))]).catch(async () => (await lama()) || baru));
});
