// The reminder server. It only knows people who switched reminders on, and forgets them when the money arrives.
import { unpack, pack, plain, LATE, esc, iso } from '../core.js';

const STEPS = LATE.slice(1), DAY = 864e5;                        // day 7, 14, 28, 45, 62, 82
const token = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_');
const hash = async (env, t) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join(''); };
const mailOk = v => typeof v === 'string' && v.length < 121 && /^[^\s@<>",;:()\\]+@[^\s@<>",;:()\\]+\.[a-z]{2,}$/i.test(v);
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const one = (env, q, ...a) => env.DB.prepare(q).bind(...a).first();
const run = (env, q, ...a) => env.DB.prepare(q).bind(...a).run();
const drop = (env, id) => run(env, 'DELETE FROM reminders WHERE id = ?', id);
const dayNo = t => Math.floor(Date.parse(t + 'T00:00:00Z') / DAY);
const nice = n => new Date(n * DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
// Names and work are typed by strangers, so nothing in them may turn into a link
const inert = t => String(t || '').replace(/[\r\n\t]+/g, ' ').replace(/([\p{L}\d])\.(?=[\p{L}\d])/gu, '$1.\u2060').replace(/@/g, '@\u2060');
const amount = x => String(x.amt);

// true while there is room left today
const room = async (env, key, max, now) => { const k = await hash(env, key), day = iso(new Date(now)); const r = await one(env, 'INSERT INTO hits (key, n, day) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET n = CASE WHEN day = excluded.day THEN n + 1 ELSE 1 END, day = excluded.day RETURNING n', k, day); return r.n <= max; };

// ---------- emails ----------
const html = (lines, button, small) => `<!doctype html><html><body style="margin:0;background:#fff;color:#000;font:500 19px/1.45 -apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"><div style="max-width:560px;padding:28px 22px">${lines.map((l, i) => `<p style="margin:0 0 18px;${i === 1 ? 'font-size:32px;line-height:1.15;font-weight:700;letter-spacing:-1px;color:#ff2d55' : ''}">${esc(l)}</p>`).join('')}<p style="margin:26px 0"><a href="${esc(button[1])}" style="display:inline-block;background:#ff2d55;color:#fff;text-decoration:none;font-weight:700;font-size:20px;padding:12px 24px;border-radius:99px">${esc(button[0])}</a></p>${small.map(([t, u]) => `<p style="margin:0 0 8px;font-size:14px;color:#555">${esc(t)}${u ? ` <a href="${esc(u[1])}" style="color:#555">${esc(u[0])}</a>` : ''}</p>`).join('')}</div></body></html>`;
const text = (lines, button, small) => [...lines, `${button[0]}:\n${button[1]}`, '--', ...small.map(([t, u]) => t + (u ? ` ${u[0]}: ${u[1]}` : ''))].join('\n\n');
const post = async (env, { to, from, reply, subject, lines, button, small, headers, once }) => {
  const r = await (env.fetch || fetch)('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env.RESEND_KEY}`, 'content-type': 'application/json', 'idempotency-key': once }, body: JSON.stringify({ from: `${from.replace(/[^\p{L}\p{N} .'’&-]/gu, '').replace(/\u2060/g, '').slice(0, 60).trim() || 'Exposure'} <${env.FROM}>`, to: [to], ...(reply ? { reply_to: reply } : {}), subject: subject.slice(0, 150), html: html(lines, button, small), text: text(lines, button, small), ...(headers ? { headers } : {}) }) });
  if (!r.ok) console.log('email failed', r.status); return r.ok;
};
const confirmMail = (env, w, x) => post(env, { to: w.owner, from: 'Exposure', subject: `Turn on reminders for ${inert(x.who)}?`, once: w.id + '-confirm',
  lines: [`Hey ${inert(x.me)},`, `Remind ${inert(x.who)} about ${amount(x)}?`, `You asked Exposure to email ${w.client} about ${inert(x.what)} until they pay. Nothing goes out before you confirm.`], button: ['Yes, start', `${env.SITE}/r/yes/${w.okey}`], small: [['Not you? Ignore this email and everything is deleted in two days.']] });
const warnMail = (env, w, x, when) => post(env, { to: w.owner, from: 'Exposure', subject: `${inert(x.who)} gets a reminder tomorrow`, once: `${w.id}-warn-${w.step}`,
  lines: [`Hey ${inert(x.me)},`, `Has ${inert(x.who)} paid you?`, `If not, they get the next reminder on ${when}. It is about ${amount(x)} for ${inert(x.what)}, and it opens with “${STEPS[w.step][1]}”`], button: ['They paid, stop it', `${env.SITE}/r/paid/${w.okey}`], small: [['No need to do anything if they still owe you.']] });
const chaseMail = (env, w, x) => { const stop = `${env.SITE}/r/no/${w.ckey}`; return post(env, { to: w.client, from: `${x.me} via Exposure`, reply: w.owner, subject: `${STEPS[w.step][1].replace(/\.$/, '')}${x.no ? ` (${inert(x.no)})` : ''}`, once: `${w.id}-chase-${w.step}`,
  lines: [`Hey ${inert(x.who)},`, STEPS[w.step][1], `It is ${inert(x.me)}. You still owe me ${amount(x)} for ${inert(x.what)}, since ${nice(dayNo(w.due))}.`], button: ['Pay me', `${env.SITE}/pay/#${w.message}`], small: [[`${inert(x.me)} asked Exposure to send this. Reply and it goes straight to them.`], ['Do not want these emails?', ['Stop them', stop]]], headers: { 'List-Unsubscribe': `<${stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }); };

// ---------- the day ----------
const firstStep = (due, today) => { const i = STEPS.findLastIndex(s => dayNo(due) + s[0] <= today); return Math.max(0, i); };
const nextDay = (w, today) => Math.max(dayNo(w.due) + STEPS[w.step][0], w.warned ? dayNo(w.warned) + 1 : today + 1);
export const daily = async (env, now = Date.now()) => {
  const today = Math.floor(now / DAY), day = new Date(now).toISOString().slice(0, 10);
  await run(env, 'DELETE FROM reminders WHERE confirmed = 0 AND made < ?', now - 2 * DAY);
  await run(env, 'DELETE FROM hits WHERE day < ?', new Date(now - 2 * DAY).toISOString().slice(0, 10));
  const { results } = await env.DB.prepare('SELECT * FROM reminders WHERE confirmed > 0').all();
  for (const w of results) try {
    const x = unpack(w.message); if (!x || await one(env, 'SELECT 1 AS y FROM blocked WHERE hash = ?', await hash(env, 'mail ' + w.client))) { await drop(env, w.id); continue; }
    const at = dayNo(w.due) + STEPS[w.step][0];
    if (!w.warned) { if (today >= at - 1) { if (await warnMail(env, w, x, nice(Math.max(at, today + 1)))) await run(env, 'UPDATE reminders SET warned = ?, fails = 0 WHERE id = ? AND step = ?', day, w.id, w.step); else await failed(env, w); } continue; }
    if (w.warned >= day || today < at) continue;                 // always a full day between the warning and the email
    if (!await one(env, 'SELECT 1 AS y FROM reminders WHERE id = ?', w.id)) continue; // they paid a second ago
    if (!await chaseMail(env, w, x)) { await failed(env, w); continue; }
    if (w.step + 1 >= STEPS.length) await drop(env, w.id); else await run(env, "UPDATE reminders SET step = step + 1, warned = '', fails = 0 WHERE id = ? AND step = ?", w.id, w.step);
  } catch (e) { console.log('row failed', e?.message); }
};
const failed = (env, w) => w.fails >= 6 ? drop(env, w.id) : run(env, 'UPDATE reminders SET fails = fails + 1 WHERE id = ?', w.id);

// ---------- pages behind the links in the emails. Opening one changes nothing, because mail scanners open every link ----------
const page = (title, body, button, status = 200) => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><link rel="icon" href="/icons/logo.svg"><link rel="stylesheet" href="/site.css"></head><body><main class="them pad page" style="min-height:100svh"><div class="bar"><a class="logo" href="/">Exposure</a></div><p class="say" style="--n:5">${esc(title)}</p><div class="foot"><span class="note">${esc(body)}</span>${button ? `<form method="post"><button class="btn">${esc(button)}</button></form>` : ''}</div></main></body></html>`,
  { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" } });
const links = async (req, env, what, key, now) => {
  const w = await one(env, `SELECT * FROM reminders WHERE ${what === 'no' ? 'ckey' : 'okey'} = ?`, key), x = w && unpack(w.message), go = req.method === 'POST';
  if (!w || !x) return what === 'yes' ? page('This link has run out.', 'Turn the emails on again from your list.', '', 404) : page('These emails have already stopped.', 'There is nothing left to do.', '', go ? 200 : 404);
  if (what === 'yes') {
    if (w.confirmed) return page('It is on.', `${x.who} gets reminders until you say they paid.`);
    if (!go) return page(`Remind ${x.who} about ${amount(x)}?`, `Up to six reminders go to ${w.client}. You get a warning the day before each one.`, 'Yes, start');
    await run(env, 'UPDATE reminders SET confirmed = ?, step = ? WHERE id = ?', now, firstStep(w.due, Math.floor(now / DAY)), w.id); return page('It is on.', `${x.who} gets reminders until you say they paid.`);
  }
  if (what === 'paid') { if (!go) return page(`Did ${x.who} pay you?`, 'Then the reminders stop and everything about them is deleted.', 'They paid, stop it'); await drop(env, w.id); return page('Good. The reminders stopped.', 'Everything about them is deleted here. Mark it as paid in your list too.'); }
  if (!go) return page('Stop these emails?', `Exposure will not email ${w.client} again. This does not settle what you owe ${x.me}.`, 'Stop them');
  await run(env, 'INSERT OR IGNORE INTO blocked (hash) VALUES (?)', await hash(env, 'mail ' + w.client)); await run(env, 'DELETE FROM reminders WHERE client = ?', w.client);
  return page('Stopped.', 'Exposure will not email you again.');
};

// ---------- what the app asks ----------
const api = async (req, env, id, now) => {
  if (id) {
    const key = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), w = await one(env, 'SELECT * FROM reminders WHERE id = ? AND okey = ?', id, key); if (!w) return json({ error: 'gone' }, 404);
    if (req.method === 'DELETE') { await drop(env, w.id); return json({}); }
    if (req.method !== 'GET') return json({ error: 'no' }, 405);
    return json({ on: w.confirmed > 0, next: w.confirmed ? new Date(nextDay(w, Math.floor(now / DAY)) * DAY).toISOString().slice(0, 10) : '' });
  }
  if (req.method !== 'POST') return json({ error: 'no' }, 405);
  const origin = req.headers.get('origin'); if (origin && origin !== new URL(req.url).origin) return json({ error: 'no' }, 403);
  if (!/^application\/json/.test(req.headers.get('content-type') || '')) return json({ error: 'no' }, 415);
  const raw = await req.text(); if (raw.length > 8000) return json({ error: 'That is too long.' }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ error: 'no' }, 400); }
  const owner = String(b?.owner || '').trim().toLowerCase(), client = String(b?.client || '').trim().toLowerCase(), x = unpack(String(b?.message || ''));
  if (!mailOk(owner) || !mailOk(client)) return json({ error: 'One of the emails has a typo in it.' }, 400);
  if (owner === client) return json({ error: 'Those two emails are the same.' }, 400);
  if (!x || x.k !== 'late' || !/^\d{4}-\d\d-\d\d$/.test(x.due || '') || !Number.isFinite(dayNo(x.due))) return json({ error: 'Add the date they should have paid by.' }, 400);
  if ([x.who, x.me, x.what, x.no].some(t => /:\/\/|www\./i.test(t || ''))) return json({ error: 'Leave web addresses out of it, or the email looks like spam.' }, 400);
  const today = Math.floor(now / DAY), gap = today - dayNo(x.due); if (gap < -366 || gap > 1100) return json({ error: 'That date is too far away.' }, 400);
  const ip = req.headers.get('cf-connecting-ip') || 'local';
  if (!await room(env, 'ip ' + ip, 20, now) || !await room(env, 'owner ' + owner, 10, now)) return json({ error: 'That is enough for today. Try again tomorrow.' }, 429);
  if (await one(env, 'SELECT 1 AS y FROM blocked WHERE hash = ?', await hash(env, 'mail ' + client))) return json({ error: 'They asked not to be emailed by Exposure. You can still send the reminder yourself.' }, 409);
  if ((await one(env, 'SELECT count(*) AS n FROM reminders WHERE client = ?', client)).n >= 5 || (await one(env, 'SELECT count(*) AS n FROM reminders WHERE owner = ?', owner)).n >= 50) return json({ error: 'There are already a lot of reminders running here.' }, 429);
  const { k, who, me, amt, what, when, dest, no, due, was } = x, w = { id: token(), okey: token(), ckey: token(), owner, client, due, message: pack({ k, who, me, amt, what, when, dest, no, due, was }) }; // no addresses, no tax number
  await run(env, 'INSERT INTO reminders (id, okey, ckey, owner, client, message, due, made) VALUES (?,?,?,?,?,?,?,?)', w.id, w.okey, w.ckey, owner, client, w.message, due, now);
  if (!await confirmMail(env, w, x)) { await drop(env, w.id); return json({ error: 'The email did not go out. Try again in a bit.' }, 502); }
  return json({ id: w.id, key: w.okey }, 201);
};

export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname, now = env.now ? env.now() : Date.now(); let m;
    try {
      if (p === '/api/ok') return env.DB && env.RESEND_KEY && env.SECRET ? json({ ok: true }) : json({ error: 'not set up' }, 503);
      if ((m = p.match(/^\/api\/reminders(?:\/([\w-]{20,64}))?$/))) return await api(req, env, m[1], now);
      if ((m = p.match(/^\/r\/(yes|paid|no)\/([\w-]{20,64})$/)) && /^(GET|HEAD|POST)$/.test(req.method)) return await links(req, env, m[1], m[2], now);
      if (/^\/(api|r)\//.test(p)) return json({ error: 'not found' }, 404);
      // links made from 2017 to 2026 were /pay/abc
      if ((m = p.match(/^\/pay\/(.+?)\/?$/)) && m[1] !== 'index.html') return new Response(null, { status: 302, headers: { location: '/pay/#old=' + m[1] } });
    } catch (e) { console.log('error', e?.message); return json({ error: 'That did not work. Try again in a bit.' }, 500); }
    return env.ASSETS.fetch(req);
  },
  async scheduled(_e, env) { await daily(env); },
};
