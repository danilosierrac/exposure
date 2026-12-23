// Keeps the app working offline. Fresh files when online, saved ones when not.
const V = 'exposure-24fa61926a', FILES = ['/', '/app/', '/about/', '/impressum/', '/privacy/', '/pay/', '/paper/', '/site.css?v=24fa61926a', '/home.css?v=24fa61926a', '/core.js?v=24fa61926a', '/cii.js?v=24fa61926a', '/pdf.js?v=24fa61926a', '/zip.js?v=24fa61926a', '/fonts/r.ttf', '/fonts/b.ttf', '/tool.js?v=24fa61926a', '/tool.css?v=24fa61926a', '/view.js?v=24fa61926a', '/store.js?v=24fa61926a', '/app.js?v=24fa61926a', '/pay.js?v=24fa61926a', '/paper.js?v=24fa61926a', '/about.js?v=24fa61926a', '/manifest.webmanifest', '/icons/logo.svg', '/icons/icon-192.png'];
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
