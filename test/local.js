// The real worker with a database in memory and an outbox instead of email. Used by the tests and by `npm run try`
import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import worker, { daily } from '../server/worker.js';
const root = path.join(import.meta.dirname, '..'), pub = root;
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', ttf: 'font/ttf', webmanifest: 'application/manifest+json' };
export const make = () => {
  const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(path.join(root, 'server/schema.sql'), 'utf8')); const out = [];
  const env = { out, db, fail: false, clock: null, now: () => env.clock ?? Date.now(), SITE: 'http://localhost:8788', FROM: 'reminders@exposure.money', RESEND_KEY: 'none', SECRET: 'local only',
    DB: { prepare: q => { const st = db.prepare(q); let a = []; const o = { bind: (...v) => (a = v, o), first: async () => st.get(...a) ?? null, run: async () => st.run(...a), all: async () => ({ results: st.all(...a) }) }; return o; } },
    fetch: async (_u, o) => { if (env.fail) return new Response('', { status: 500 }); const k = o.headers['idempotency-key']; if (!out.some(m => m.once === k)) out.push({ once: k, ...JSON.parse(o.body) }); return new Response('{}'); },
    ASSETS: { fetch: async req => {
      let p = decodeURIComponent(new URL(req.url).pathname); if (p.endsWith('/')) p += 'index.html'; let f = path.join(pub, p), status = 200; if (!f.startsWith(pub)) f = '';
      if (f && fs.existsSync(f) && fs.statSync(f).isDirectory()) return new Response(null, { status: 307, headers: { location: p + '/' } });
      if (!f || !fs.existsSync(f) || path.basename(f) === '_headers') { f = path.join(pub, '404.html'); status = 404; }
      const h = Object.fromEntries(fs.readFileSync(path.join(pub, '_headers'), 'utf8').split('\n').slice(1).filter(l => l.includes(': ')).map(l => { const i = l.indexOf(': '); return [l.slice(0, i).trim(), l.slice(i + 2)]; }));
      return new Response(fs.readFileSync(f), { status, headers: { ...h, 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' } });
    } } };
  return env;
};
export const serve = (port, env = make()) => new Promise(ok => { const s = http.createServer(async (q, r) => {
  const c = []; for await (const b of q) c.push(b); const u = `http://localhost:${port}${q.url}`; if (q.url === '/__out') return r.end(JSON.stringify(env.out)); if (q.url === '/__day') { env.clock = (env.clock ?? Date.now()) + 864e5; await daily(env, env.clock); return r.end('ok'); }
  const a = await worker.fetch(new Request(u, { method: q.method, headers: q.headers, ...(c.length ? { body: Buffer.concat(c) } : {}) }), env); r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(Buffer.from(await a.arrayBuffer()));
}).listen(port, '127.0.0.1', () => ok(s)); });
if (process.argv[1] === import.meta.filename) { await serve(8788); console.log('Exposure runs at http://localhost:8788\nEmails are not sent. Read them at http://localhost:8788/__out'); }
