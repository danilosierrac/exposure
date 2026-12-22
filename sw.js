// Keeps the app working offline. Fresh files when online, saved ones when not. It never touches the reminder server.
const V = 'exposure-12', FILES = ['/', '/app/', '/about/', '/impressum/', '/privacy/', '/pay/', '/paper/', '/site.css', '/home.css', '/core.js', '/cii.js', '/pdf.js', '/zip.js', '/fonts/r.ttf', '/fonts/b.ttf', '/tool.js', '/tool.css', '/view.js', '/app.js', '/pay.js', '/paper.js', '/about.js', '/manifest.webmanifest', '/icons/logo.svg', '/icons/icon-192.png'];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== V).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api|r)\//.test(u.pathname)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && FILES.includes(u.pathname)) { const k = r.clone(); e.waitUntil(caches.open(V).then(c => c.put(u.pathname, k))); } return r; }).catch(async () => await caches.match(u.pathname) || (e.request.mode === 'navigate' ? caches.match('/') : Response.error())));
});
