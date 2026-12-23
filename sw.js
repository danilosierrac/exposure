// Keeps the app working offline. Fresh files when online, saved ones when not.
const V = 'exposure-28a6e27a9b', FILES = ['/', '/app/', '/about/', '/impressum/', '/privacy/', '/pay/', '/paper/', '/site.css?v=28a6e27a9b', '/home.css?v=28a6e27a9b', '/core.js?v=28a6e27a9b', '/cii.js?v=28a6e27a9b', '/pdf.js?v=28a6e27a9b', '/zip.js?v=28a6e27a9b', '/fonts/r.ttf', '/fonts/b.ttf', '/tool.js?v=28a6e27a9b', '/tool.css?v=28a6e27a9b', '/view.js?v=28a6e27a9b', '/store.js?v=28a6e27a9b', '/radio.js?v=28a6e27a9b', '/app.js?v=28a6e27a9b', '/pay.js?v=28a6e27a9b', '/paper.js?v=28a6e27a9b', '/about.js?v=28a6e27a9b', '/manifest.webmanifest', '/icons/logo.svg', '/icons/icon-192.png'];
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
