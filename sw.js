// Keeps the app working offline. Fresh files when online, saved ones when not.
const V = 'exposure-fd4070672a', FILES = ['/', '/app/', '/about/', '/impressum/', '/privacy/', '/pay/', '/paper/', '/site.css?v=fd4070672a', '/home.css?v=fd4070672a', '/core.js?v=fd4070672a', '/cii.js?v=fd4070672a', '/pdf.js?v=fd4070672a', '/zip.js?v=fd4070672a', '/fonts/r.ttf', '/fonts/b.ttf', '/tool.js?v=fd4070672a', '/tool.css?v=fd4070672a', '/view.js?v=fd4070672a', '/store.js?v=fd4070672a', '/radio.js?v=fd4070672a', '/app.js?v=fd4070672a', '/pay.js?v=fd4070672a', '/paper.js?v=fd4070672a', '/about.js?v=fd4070672a', '/manifest.webmanifest', '/icons/logo.svg', '/icons/icon-192.png'];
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
