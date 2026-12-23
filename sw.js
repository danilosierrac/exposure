// Keeps the app working offline. Fresh files when online, saved ones when not.
const V = 'exposure-f87816a3c6', FILES = ['/', '/app/', '/about/', '/impressum/', '/privacy/', '/pay/', '/paper/', '/site.css?v=f87816a3c6', '/home.css?v=f87816a3c6', '/core.js?v=f87816a3c6', '/cii.js?v=f87816a3c6', '/pdf.js?v=f87816a3c6', '/zip.js?v=f87816a3c6', '/fonts/r.ttf', '/fonts/b.ttf', '/tool.js?v=f87816a3c6', '/tool.css?v=f87816a3c6', '/view.js?v=f87816a3c6', '/store.js?v=f87816a3c6', '/app.js?v=f87816a3c6', '/pay.js?v=f87816a3c6', '/paper.js?v=f87816a3c6', '/about.js?v=f87816a3c6', '/manifest.webmanifest', '/icons/logo.svg', '/icons/icon-192.png'];
// no-cache asks the server every time. Without it a reload can bring a new page with an old style
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url), full = u.pathname + u.search, key = FILES.includes(full) ? full : u.pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // A stamped file never changes, so the saved one is right and quicker
  const net = () => fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok && FILES.includes(key)) { const k = r.clone(); e.waitUntil(caches.open(V).then(c => c.put(key, k))); } return r; }).catch(async () => await caches.match(key) || (e.request.mode === 'navigate' ? caches.match('/') : Response.error()));
  e.respondWith(key.includes('?v=') ? caches.match(key).then(r => r || net()) : net());
});
