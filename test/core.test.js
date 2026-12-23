import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
import * as c from '../core.js'; import { pdf, canPdf, fileName, load } from '../pdf.js'; import { xml, split } from '../cii.js'; import { zip } from '../zip.js'; import os from 'node:os'; import path from 'node:path';
load.file = async f => new Uint8Array(fs.readFileSync(new URL('../fonts/' + f, import.meta.url)));
const now = new Date(2026, 11, 22, 12), d = (t, b) => { const r = c.date(t, b, now); return r && c.iso(r); };
test('amounts', () => { for (const [t, n] of [['1600', 1600], ['1.600', 1600], ['1,600.50', 1600.5], ['1.600,50 €', 1600.5], ['€12,000', 12000], ['99,9', 99.9], ['1 200', 1200], ['abc', 0]]) assert.equal(c.num(t), n, t); assert.equal(c.tidy('amt', '$20'), '$20'); assert.equal(c.tidy('amt', '1600'), '€1,600'); });
test('dates', () => { for (const [t, b, r] of [['14', 0, '2027-01-05'], ['14', 1, '2026-12-08'], ['5 jan', 0, '2027-01-05'], ['5 January', 1, '2026-01-05'], ['8 December', 1, '2026-12-08'], ['8 December', 0, '2026-12-08'], ['friday', 0, '2026-12-25'], ['5.1.2027', 0, '2027-01-05'], ['31 feb', 0, null], ['soon', 0, null], ['2027-02-03', 0, '2027-02-03']]) assert.equal(d(t, !!b), r, t); });
test('where the money goes', () => { assert.ok(c.ibanOk('DE89 3704 0044 0532 0130 00')); assert.ok(!c.ibanOk('DE89 3704 0044 0532 0130 01')); assert.equal(c.payTo('https://paypal.me/Noor/').id, 'Noor'); for (const bad of ['paypal.me/a/b', 'https://evil.com/paypal.me/x', 'javascript:alert(1)', 'paypal.me/x?y', '']) assert.equal(c.payTo(bad), null, bad); assert.equal(c.payUrl('Noor', 1600.5, 'EUR'), 'https://www.paypal.com/paypalme/Noor/1600.50EUR'); assert.equal(c.tidy('dest', 'noor'), 'paypal.me/noor'); });
const X = { k: 'owes', who: 'Hotel Miragem & Söhne', me: 'Noor <b>', amt: '€1,600', what: 'a lobby mural 🎨', when: '5 January 2027', dest: 'paypal.me/yourname' };
test('links survive the trip and reject nonsense', () => { assert.deepEqual(c.unpack(c.pack(X)), X); assert.equal(c.unpack('nope'), null); assert.equal(c.unpack(c.pack({ ...X, dest: 'https://evil.com' })), null); assert.equal(c.unpack(c.pack({ ...X, k: 'constructor' })), null); assert.deepEqual(c.unpackOld(Buffer.from('noor:250').toString('base64')), { id: 'noor', amt: 250 }); assert.equal(c.unpackOld('%%'), null); });
const I = { ...X, me: 'Noor Müller', what: 'a lobby mural, painted on site over three days with all materials included', no: '2026-001', made: '2026-12-22', done: '2026-12-20', addr: 'Sonnenallee 1\n12045 Berlin', tax: '12/345/67890', caddr: 'Kurfürstendamm 2\n10719 Berlin', vat: '19', lang: 'de' };
test('invoice sums', () => { const v = c.invoice(I); assert.equal(v.net.replace(/\s/g, ' '), '1.344,54 €'); assert.equal(v.tax_.replace(/\s/g, ' '), '255,46 €'); assert.equal(c.invoice({ ...I, k: 'half', amt: '€2,401' }).due_, 1200.5); assert.match(c.invoice({ ...I, vat: 'small' }).note, /19 UStG/); assert.deepEqual(c.missing(I), []); assert.equal(c.invoice(X).note, ''); const r = c.invoice({ ...I, k: 'late', was: 'half', amt: '€800', due: '2027-01-05', when: '5 January' }); assert.equal(r.due_, 800); assert.match(r.what, /^Anzahlung/); assert.equal(c.missing(X).length, 5); });
const out = process.env.OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'exposure-')), text = f => execFileSync('pdftotext', ['-layout', f, '-']).toString();
test('pdf', async () => {
  assert.ok(await canPdf(I)); assert.ok(await canPdf({ ...I, who: 'Łukasz' })); assert.ok(!await canPdf({ ...I, who: '株式会社' }));
  for (const [n, x] of [['de', I], ['en', { ...I, lang: 'en', vat: 'small', dest: 'DE89370400440532013000', k: 'half' }], ['quote', { ...I, k: 'quote', no: '', lang: 'en' }]]) {
    const f = `${out}/${n}.pdf`; fs.writeFileSync(f, await pdf(x)); const t = text(f); assert.match(t, /Noor Müller/); if (n === 'de') assert.match(t, /1\.600,00 €/); if (n === 'en') assert.match(t, /DE89 3704 0044/);
    assert.equal(/factur-x\.xml/.test(execFileSync('pdfdetach', ['-list', f]).toString()), n !== 'quote', n + ' carries the data');
  }
  assert.match(fileName(I, 'Hotel / Miragem'), /^Rechnung 2026-001 Hotel Miragem\.pdf$/);
});
test('the data inside adds up', () => {
  const g = (x, t) => [...x.matchAll(new RegExp(`<ram:${t}[^>]*>([^<]*)<`, 'g'))].map(m => m[1]);
  for (const x of [I, { ...I, vat: '7' }, { ...I, vat: 'small' }, { ...I, amt: '€0.05' }, { ...I, amt: '€99,999.99' }]) { const d = xml(x), n = t => +g(d, t)[0]; assert.equal((n('TaxBasisTotalAmount') + n('TaxTotalAmount')).toFixed(2), n('GrandTotalAmount').toFixed(2)); assert.equal(n('GrandTotalAmount'), c.num(x.amt)); assert.match(d, /urn:cen\.eu:en16931:2017/); assert.doesNotMatch(d, /undefined|NaN|<ram:\w+><\/ram:/); }
  assert.doesNotMatch(xml({ ...I, who: 'A & <B>' }), /A & <B>/); assert.deepEqual(['zip', 'city'].map(k => Object.values(split(I.addr)).includes({ zip: '12045', city: 'Berlin' }[k])), [true, true]);
});
test('zip opens', async () => { const f = out + '/year.zip'; fs.writeFileSync(f, Buffer.from(await zip([['ä.txt', new TextEncoder().encode('hallo')], ['b.txt', new Uint8Array(3000)]]).arrayBuffer())); assert.match(execFileSync('unzip', ['-t', f]).toString(), /No errors/); });
test('every message reads', () => { for (const k in c.T) assert.doesNotMatch(c.plain(k, { ...X, time: 'one year' }), /[{}#|…]/); });
test('the reminder email and the calendar', () => {
  const x = { ...X, no: '2026-001', amt: '€1,904', when: '5 January' }; const m = c.nudge(x, 30, 'https://a.b/c'); assert.equal(m.subject, 'Per my last invoice (2026-001)'); assert.match(m.body, /^Hey Hotel Miragem & Söhne,\n\nPer my last invoice\. You still owe me €1,904 for a lobby mural 🎨, since 5 January\.\n\nPay me here:\nhttps:\/\/a\.b\/c\n\nNoor <b>$/); assert.match(c.nudge(x, -3, '').body, /due 5 January\./); assert.match(c.nudge(x, 0, '').body, /due today\./);
  const k = c.ics('abc', x, new Date(2027, 0, 5), 'https://a.b/' + 'ü'.repeat(200), now); assert.equal(k.n, 6); assert.match(k.text, /DTSTART;VALUE=DATE:20270112\r\n/); assert.equal(k.text.split('BEGIN:VEVENT').length, 7); for (const l of k.text.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l); assert.match(k.text.replace(/\r\n /g, ''), /Pay me here:\\nhttps/); assert.doesNotMatch(k.text.replace(/\r\n/g, ''), /\n/);
  assert.equal(c.ics('abc', x, new Date(2026, 10, 22), '', now).n, 3); assert.equal(c.ics('abc', x, new Date(2026, 5, 1), '', now), null);
});
test('every script and style carries the current version', async () => { const { stamp } = await import('./stamp.js'); assert.deepEqual(stamp(false).old, [], 'run `npm run stamp`'); });
test('everything the pages need works offline', () => {
  const pub = new URL('../', import.meta.url), sw = fs.readFileSync(new URL('sw.js', pub), 'utf8'), miss = fs.readdirSync(pub).filter(f => /\.(js|css)$/.test(f) && !['sw.js', 'old.js'].includes(f) && !sw.includes(`'/${f}?v=`)); assert.deepEqual(miss, []);
});
