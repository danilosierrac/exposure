import test from 'node:test'; import assert from 'node:assert/strict'; import worker, { daily } from '../server/worker.js'; import { make } from './local.js'; import { pack, unpack, LATE } from '../core.js';
const DAY = 864e5, T0 = Date.parse('2027-01-10T09:00:00Z'), U = 'http://localhost:8788';
const X = { k: 'late', who: 'Hotel evil.com', me: 'Noor', amt: '€1,600', what: 'a mural <b>', when: '5 January', due: '2027-01-05', dest: 'paypal.me/noor1', no: '2027-001', addr: 'secret street', tax: '99' };
const setup = () => { const env = make(); env.clock = T0; const call = async (m, p, body, h = {}) => { const r = await worker.fetch(new Request(U + p, { method: m, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...h }, body: body && JSON.stringify(body) }), env); const t = await r.text(); return { status: r.status, t, r, ...(t[0] === '{' ? JSON.parse(t) : {}) }; };
  return { env, call, start: (o = {}, x = {}) => call('POST', '/api/reminders', { owner: 'noor@example.org', client: 'pay@example.com', message: pack({ ...X, ...x }), ...o }), n: () => env.db.prepare('SELECT count(*) n FROM reminders').get().n, days: async k => { for (let i = 0; i < k; i++) { env.clock += DAY; await daily(env, env.clock); } } }; };
const path = (m, k) => m.text.match(new RegExp(`${U}(/r/${k}/[\\w-]+)`))[1];

test('nothing goes to the client before the owner confirms, and opening the link is not confirming', async () => {
  const { env, call, start, n, days } = setup(), r = await start(); assert.equal(r.status, 201); assert.equal(env.out.length, 1); assert.deepEqual(env.out[0].to, ['noor@example.org']);
  const g = await call('GET', path(env.out[0], 'yes')); assert.equal(g.status, 200); assert.equal((await call('GET', '/api/reminders/' + r.id, null, { authorization: 'Bearer ' + r.key })).on, false);
  await days(1); assert.equal(env.out.length, 1); await days(2); assert.equal(n(), 0); assert.equal(env.out.length, 1);
});
test('six emails on the right days, a warning before each, then everything is deleted', async () => {
  const { env, call, start, n } = setup(), r = await start(); await call('POST', path(env.out[0], 'yes')); const log = [];
  for (let i = 0; i < 90; i++) { env.clock += DAY; const b = env.out.length; await daily(env, env.clock); await daily(env, env.clock); for (const m of env.out.slice(b)) log.push([Math.round((env.clock - Date.parse('2027-01-05T09:00:00Z')) / DAY), m.to[0], m.subject]); }
  assert.deepEqual(log.filter(l => l[1] === 'pay@example.com').map(l => l[0]), [7, 14, 28, 45, 62, 82]); assert.deepEqual(log.filter(l => l[1] === 'noor@example.org').map(l => l[0]), [6, 13, 27, 44, 61, 81]);
  assert.equal(log.at(-1)[2], 'Pay me (2027-001)'); assert.equal(n(), 0); assert.equal((await call('GET', '/api/reminders/' + r.id, null, { authorization: 'Bearer ' + r.key })).status, 404);
});
test('the email itself', async () => {
  const { env, call, start, days } = setup(); await start(); await call('POST', path(env.out[0], 'yes')); await days(2); const m = env.out.find(m => m.to[0] === 'pay@example.com');
  assert.equal(m.from, 'Noor via Exposure <reminders@exposure.money>'); assert.equal(m.reply_to, 'noor@example.org'); assert.match(m.text, /You still owe me €1,600 for a mural/); assert.match(m.text, /since 5 January/); assert.ok(!m.html.includes('<b>')); assert.ok(!/evil\.com/.test(m.text)); assert.match(m.headers['List-Unsubscribe'], /\/r\/no\//);
  const x = unpack(m.text.match(/\/pay\/#([\w-]+)/)[1]); assert.equal(x.amt, '€1,600'); assert.equal(x.addr, undefined); assert.equal(x.tax, undefined); assert.ok(!JSON.stringify(env.db.prepare('SELECT * FROM reminders').all()).includes('secret'));
});
test('switched on late it starts at the right tone, once, after a warning', async () => {
  const { env, call, start, days } = setup(); await start({}, { due: '2026-12-01' }); await call('POST', path(env.out[0], 'yes')); await days(1); assert.equal(env.out.length, 2); assert.equal(env.out[1].to[0], 'noor@example.org'); await days(1); assert.equal(env.out[2].subject, LATE[3][1].replace('.', '') + ' (2027-001)'); await days(1); assert.equal(env.out.length, 3);
});
test('paid stops it, from the app and from the email', async () => {
  const { env, call, start, n, days } = setup(), r = await start(); await call('POST', path(env.out[0], 'yes')); assert.equal((await call('DELETE', '/api/reminders/' + r.id, null, { authorization: 'Bearer wrong' })).status, 404); assert.equal(n(), 1); assert.equal((await call('DELETE', '/api/reminders/' + r.id, null, { authorization: 'Bearer ' + r.key })).status, 200); assert.equal(n(), 0);
  await start({}, { no: '2' }); await call('POST', path(env.out.at(-1), 'yes')); await days(1); const w = env.out.at(-1); await call('GET', path(w, 'paid')); assert.equal(n(), 1); await call('POST', path(w, 'paid')); assert.equal(n(), 0); const c = env.out.length; await days(100); assert.equal(env.out.length, c);
});
test('the client can stop all of it, and stays stopped', async () => {
  const { env, call, start, n, days } = setup(); await start(); await call('POST', path(env.out[0], 'yes')); await start({ owner: 'other@example.org' }); await days(2); const m = env.out.find(m => m.to[0] === 'pay@example.com'); await call('GET', path(m, 'no')); assert.ok(n() > 0); assert.equal((await call('POST', path(m, 'no'))).status, 200); assert.equal(n(), 0);
  assert.equal((await start()).status, 409); assert.ok(!JSON.stringify(env.db.prepare('SELECT * FROM blocked').all()).includes('pay@'));
});
test('bad input and abuse', async () => {
  const { env, call, start } = setup(); for (const o of [{ client: 'x' }, { client: 'a@b.com\nBcc: c@d.com' }, { client: 'noor@example.org' }, { message: 'junk' }]) assert.equal((await start(o)).status, 400); for (const x of [{ what: 'https://evil.com' }, { k: 'owes' }, { due: 'soon' }, { due: '2019-01-01' }]) assert.equal((await start({}, x)).status, 400);
  assert.equal((await call('POST', '/api/reminders', { a: 1 }, { origin: 'https://evil.com' })).status, 403); assert.equal(env.out.length, 0);
  let last; for (let i = 0; i < 12; i++) last = await start({ client: `c${i}@example.com` }); assert.equal(last.status, 429);
});
test('when sending fails nothing is lost and nothing doubles', async () => {
  const { env, call, start, n, days } = setup(); env.fail = true; assert.equal((await start()).status, 502); assert.equal(n(), 0); env.fail = false; await start(); await call('POST', path(env.out[0], 'yes')); await days(1); env.fail = true; await days(1); env.fail = false; await days(1); assert.equal(env.out.filter(m => m.to[0] === 'pay@example.com').length, 1);
});
test('old links from 2017 still lead somewhere', async () => { const { call } = setup(), r = await call('GET', '/pay/bm9vcjoyNTA='); assert.equal(r.status, 302); assert.equal(r.r.headers.get('location'), '/pay/#old=bm9vcjoyNTA='); assert.equal((await call('GET', '/pay/')).status, 200); assert.equal((await call('GET', '/nope')).status, 404); });
