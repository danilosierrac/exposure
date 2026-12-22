// Everything you save lives here, in this browser only. Nothing in this file talks to a server.
import { clean, valid, iso } from './core.js';
const KEY = 'exposure', DAY = /^\d{4}-\d\d-\d\d$/, MINE = { me: 90, dest: 60, addr: 240, tax: 40, vat: 5, lang: 2, mail: 120, mc: 2, top: 1 }, DRAFT = { k: 8, who: 90, me: 90, raw: 30, what: 160, when: 40, time: 60, dest: 60, done: 10, vat: 5, top: 1, lang: 2, step: 1, from: 40 }, txt = (o, spec) => { const r = {}; for (const f in spec) if (typeof o?.[f] === 'string') r[f] = o[f].slice(0, spec[f]); return r; };
export const parse = raw => {
  const o = typeof raw === 'string' ? JSON.parse(raw) : raw; if (!o || o.app !== 'exposure' || !Array.isArray(o.list)) throw Error('not a backup');
  const seen = new Set(), list = o.list.map(i => ({ id: String(i?.id || ''), x: clean(i?.x), paid: DAY.test(i?.paid) ? i.paid : '', ...(/^[\w-]{6,40}$/.test(i?.void) ? { void: i.void } : {}), ...(DAY.test(i?.ok) ? { ok: i.ok } : {}), ev: (Array.isArray(i?.ev) ? i.ev : []).filter(e => DAY.test(e?.d) && /^(sent|rem)$/.test(e?.t)).slice(-60).map(e => ({ t: e.t, d: e.d })), ...(/^[\w-]{20,64}$/.test(i?.rem?.id) && /^[\w-]{20,64}$/.test(i?.rem?.key) ? { rem: { id: i.rem.id, key: i.rem.key, on: !!i.rem.on, next: String(i.rem.next || '').slice(0, 10) } } : {}) })).filter(i => /^[\w-]{6,40}$/.test(i.id) && valid(i.x) && !seen.has(i.id) && seen.add(i.id));
  const clients = {}; for (const [k, v] of Object.entries(o.clients || {}).slice(0, 5000)) if (k !== '__proto__') clients[k.slice(0, 90)] = txt(v, { caddr: 240, ctax: 40, mail: 120, cc: 2, lang: 2 });
  const last = {}; for (const [y, n] of Object.entries(o.last || {})) if (/^\d{4}$/.test(y) && n > 0) last[y] = Math.floor(n);
  return { app: 'exposure', v: 1, me: txt(o.me, MINE), clients, last, list, draft: o.draft && typeof o.draft === 'object' ? txt(o.draft, DRAFT) : null };
};
const blank = () => ({ app: 'exposure', v: 1, me: {}, clients: {}, last: {}, list: [], draft: null });
export const read = () => { try { const t = localStorage.getItem(KEY); return t ? parse(t) : blank(); } catch { return blank(); } };
export const db = read();
export const load = o => { for (const k in db) db[k] = o[k]; };
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { return false; } };
export const client = who => (db.clients[who.trim().toLowerCase()] ||= {});
export const newId = () => crypto.randomUUID();
// Invoice numbers run 2026-001, 2026-002. A number you typed yourself moves the count along
export const number = () => { const y = iso(new Date()).slice(0, 4), n = Math.max(db.last[y] || 0, ...db.list.map(i => +(i.x.no?.match(`^${y}-(\\d{1,6})$`)?.[1] || 0))) + 1; db.last[y] = n; return `${y}-${String(n).padStart(3, '0')}`; };
