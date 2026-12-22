// Serves the site the way GitHub Pages does. Used by the tests and by `npm run try`
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const root = path.join(import.meta.dirname, '..'), pub = root;
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', ttf: 'font/ttf', webmanifest: 'application/manifest+json' };
export const serve = port => new Promise(ok => { const s = http.createServer((q, r) => {
  let p; try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { p = '/404.html'; } if (p.endsWith('/')) p += 'index.html'; let f = path.join(pub, p), status = 200;
  if (f.startsWith(pub + path.sep) && fs.existsSync(f) && fs.statSync(f).isDirectory()) { r.writeHead(301, { location: p + '/' }); return r.end(); }
  if (!f.startsWith(pub + path.sep) || !fs.existsSync(f)) { f = path.join(pub, '404.html'); status = 404; }
  r.writeHead(status, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(fs.readFileSync(f));
}).listen(port, '127.0.0.1', () => ok(s)); });
if (process.argv[1] === import.meta.filename) { await serve(8788); console.log('Exposure runs at http://localhost:8788'); }
