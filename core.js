// Everything the app, the client's page and the server agree on. No page code in here.

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---------- the messages. {blank}, #verb#, | is a new line ----------
export const T = {
  owes: { v: 'owe me', p: 'send an invoice', a: 'You #v# {amt} | for {what}, | due {when}.' },
  half: { v: 'owe me half of', p: 'get half up front', a: 'You #v# {amt} | for {what} | before I start.' },
  quote: { v: 'would owe me', p: 'quote a job', a: 'You #v# {amt} | for {what} | if you say yes by {when}.', go: 'Say yes' },
  late: { v: 'still owe me', p: 'chase a late payment', hi: 'It is me again, {me}.', a: 'You #v# {amt} | for {what} | since {when}.' },
  expo: { v: 'offered me exposure', p: 'answer an exposure offer', a: 'You #v# | for {what}. | At today’s rate, that is {amt}.' },
  more: { v: 'owe me an extra', p: 'charge for one more round', a: 'You #v# {amt} | for another round of {what}, | due {when}.' },
  kill: { v: 'still owe me', p: 'bill a cancelled job', a: 'You cancelled {what} | and #v# {amt} | for the work so far.' },
  use: { v: 'pay me', p: 'license your work', a: 'You can use {what} | for {time} | if you #v# {amt}.' },
  rush: { v: 'so it costs', p: 'charge for the rush', a: 'You need {what} | by {when}, | #v# {amt}.' },
  idea: { v: 'want ideas', p: 'get paid to pitch', a: 'You #v# for {what} | before you decide. | That costs {amt}.' },
};
export const full = k => `Hey {who}, | ${T[k].hi || 'I am {me}.'} | ${T[k].a} | Send it to {dest}.`;
export const plain = (k, x) => full(k).replace(/ \| /g, ' ').replace('#v#', T[k].v).replace(/\{(\w+)\}/g, (_, b) => x[b] || '…');

export const LATE = [[0, 'No rush.'], [7, 'Just checking this arrived.'], [14, 'Hi, me again.'], [28, 'Per my last invoice.'], [45, 'I can see that you’ve seen this.'], [62, 'My rent is also circling back.'], [82, 'Pay me.']];
export const lateWords = d => LATE.filter(i => i[0] <= d).pop()[1];

// ---------- money and dates ----------
export const num = t => {
  let m = String(t).match(/\d[\d.,\s]*/); if (!m) return 0;
  m = m[0].replace(/\s/g, '').replace(/[.,]$/, '');
  // the last separator is a decimal one, unless exactly three digits follow it
  return Math.round((parseFloat(m.replace(/[.,](?=\d{3}(?:\D|$))/g, '').replace(',', '.')) || 0) * 100) / 100;
};
export const cur = t => /\$|dollar|usd/i.test(t) ? 'USD' : /£|pound|gbp/i.test(t) ? 'GBP' : /chf|franc|franken/i.test(t) ? 'CHF' : 'EUR';
export const money = (n, c, loc = 'en-GB') => n.toLocaleString(loc, { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
export const plus = (n, from = new Date()) => { const t = new Date(from); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + n); return t; };
export const say = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// "14", "tomorrow", "friday", "5 jan", "5.1.", "2027-01-05" become a day. A reminder looks backwards.
export const date = (text, back = false, now = new Date()) => {
  const l = String(text).toLowerCase().trim(); let m;
  if ((m = l.match(/^(\d{4})-(\d\d)-(\d\d)$/))) return new Date(+m[1], m[2] - 1, +m[3], 12);
  if ((m = l.match(/^(?:in )?(\d{1,3})(?: days?)?$/))) return plus(back ? -m[1] : +m[1], now);
  if (l === 'today') return plus(0, now); if (l === 'tomorrow') return plus(1, now); if (l === 'yesterday') return plus(-1, now);
  const w = l.length > 2 ? DAYS.findIndex(x => x.startsWith(l)) : -1;
  if (w >= 0) { const n = (w - now.getDay() + 7) % 7 || 7; return plus(back ? n - 7 || -7 : n, now); }
  let day, mon, year;
  if ((m = l.match(/^(\d{1,2})[./](\d{1,2})[./]?(\d{4})?$/))) { day = +m[1]; mon = m[2] - 1; year = m[3]; }
  else if ((m = l.match(/^(\d{1,2})(?:st|nd|rd|th|\.)? ?([a-z]{3,})\.?,? ?(\d{4})?$/))) { day = +m[1]; mon = MON.findIndex(x => x.toLowerCase().startsWith(m[2])); year = m[3]; }
  else if ((m = l.match(/^([a-z]{3,})\.? (\d{1,2})(?:,? (\d{4}))?$/))) { day = +m[2]; mon = MON.findIndex(x => x.toLowerCase().startsWith(m[1])); year = m[3]; }
  if (!(day >= 1 && mon >= 0 && mon < 12)) return null;
  const at = y => { const d = new Date(y, mon, day, 12); return d.getMonth() === mon ? d : null; };
  if (year) return at(+year);
  let d = at(now.getFullYear()); if (!d) return null;
  const gap = (d - now) / 864e5;                       // no year given: take the nearest one that makes sense
  if (back && gap > 1) d = at(now.getFullYear() - 1); if (!back && gap < -120) d = at(now.getFullYear() + 1);
  return d;
};

// ---------- where the money goes ----------
export const ibanOk = v => {
  const s = v.replace(/\s/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false;
  let r = 0; for (const c of s.slice(4) + s.slice(0, 4)) for (const d of String(parseInt(c, 36))) r = (r * 10 + +d) % 97;
  return r === 1;
};
export const payTo = dest => {
  const v = String(dest || '').trim(), flat = v.replace(/\s/g, '').toUpperCase();
  if (ibanOk(flat)) return { iban: flat, text: flat.replace(/(.{4})(?=.)/g, '$1 ') };
  const m = v.match(/^(?:https?:\/\/)?(?:www\.)?(?:paypal\.me|paypal\.com\/paypalme)\/@?([a-z0-9]{1,20})\/?$/i);
  return m ? { id: m[1], text: 'paypal.me/' + m[1] } : null;
};
export const payUrl = (id, n, c) => `https://www.paypal.com/paypalme/${encodeURIComponent(id)}/${n % 1 ? n.toFixed(2) : n}${c}`;

// Tidy a blank when you leave it: 1600 becomes €1,600 and 14 becomes a date
export const tidy = (k, v, kind) => {
  v = v.trim();
  if (k === 'amt' && num(v)) return money(num(v), cur(v));
  if (k === 'what') return v.replace(/^(An?|The|One|Two|Three|Four|Five|Six|Some|My|Your|Our)(?= )/, x => x.toLowerCase());
  if (k === 'dest') { const p = payTo(v) || (/^@?[a-z0-9]{1,20}$/i.test(v) && !/^[a-z]{2}\d{2}/i.test(v) ? payTo('paypal.me/' + v) : null); return p ? p.text : v; }
  if (k === 'when') { const d = date(v, kind === 'late'); if (d) return say(d) + (Math.abs(d - new Date()) > 300 * 864e5 ? ' ' + d.getFullYear() : ''); }
  return v;
};

// ---------- the link. Everything sits after the #, which browsers never send to a server ----------
const FIELDS = { k: 8, who: 90, me: 90, amt: 30, what: 160, when: 40, time: 60, dest: 60, no: 30, made: 10, done: 40, addr: 240, tax: 40, caddr: 240, ctax: 40, due: 10, was: 8, vat: 5, lang: 2, mail: 120, mc: 2, cc: 2, c: 1, ref: 30, rd: 10 };
export const clean = o => { const x = {}; for (const f in FIELDS) if (typeof o?.[f] === 'string' && o[f]) x[f] = o[f].slice(0, FIELDS[f]); return x; };
export const valid = x => Object.hasOwn(T, x.k || '') && !!(x.who && x.me && x.what) && num(x.amt) > 0 && !!payTo(x.dest);
// The short form: values in a fixed order without their names, what can be worked out left out, then a letter code
// (common letters take fewer bits). ORDER and FREQ are part of every link already sent, so they can only ever grow at the end of ORDER
const ORDER = 'k who me amt what due dest when time vat no made done addr tax caddr ctax mc cc lang mail was c ref rd'.split(' '), KS = 'owes half quote late expo more kill use rush idea'.split(' ');
const FREQ = [['\x00', 100], ['\x01', 8], ['\x02', 2], [' ', 60], ['\n', 12], ...[...'0123456789'].map(c => [c, 55]), ...[...'enirstaholdugmcbfkwpzvyjxq'].map((c, i) => [c, Math.round(75 * .88 ** i) + 3]), ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => [c, 6]), ...[...'.,-/&@'].map(c => [c, 6]), ...[...'äöüßéè’+:()_#€$£\''].map(c => [c, 2])];
const CODES = (() => { let q = FREQ.map(([c, w], i) => ({ c, w, i })), n = q.length; while (q.length > 1) { q.sort((a, b) => a.w - b.w || a.i - b.i); const [a, b] = q.splice(0, 2); q.push({ a, b, w: a.w + b.w, i: n++ }); } const m = new Map(), go = (t, s) => t.c === undefined ? (go(t.a, s + '0'), go(t.b, s + '1')) : m.set(t.c, s); go(q[0], ''); return m; })(), BACK = new Map([...CODES].map(([c, b]) => [b, c]));
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', sum = t => { let n = 2166136261; for (const c of t) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0; n ^= n >>> 15; return A64[n & 63] + A64[n >>> 6 & 63] + A64[n >>> 12 & 61]; };
const EPOCH = Date.UTC(2026, 0, 1), dn = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''), n = m && (Date.UTC(m[1], m[2] - 1, m[3]) - EPOCH) / 864e5; return n >= 0 ? String(n) : '-' + (v || ''); }, nd = v => v[0] === '-' ? v.slice(1) : v ? new Date(EPOCH + v * 864e5).toISOString().slice(0, 10) : '';
const CUR = { EUR: '', USD: 'U', GBP: 'G', CHF: 'C' }, flat = v => v.replace(/ /g, ''), dayOf = v => date(v)?.getDate() ? say(date(v)) : '';
const squash = x => { const y = { ...x };
  y.k = String(KS.indexOf(x.k)); if (x.was) y.was = String(KS.indexOf(x.was)); y.amt = money(num(x.amt), cur(x.amt)) === x.amt ? CUR[cur(x.amt)] + num(x.amt) : '-' + x.amt;
  const p = payTo(x.dest); y.dest = p?.text === x.dest ? p.iban || '.' + p.id : '-' + x.dest;
  if (x.due) y.when = !x.when ? '-' : x.when === dayOf(x.due) ? '' : x.when; for (const f of ['due', 'rd']) y[f] = x[f] ? dn(x[f]) : ''; y.done = !x.done ? '' : x.done === x.made ? '+' : dn(x.done);
  if (x.no && x.made && x.no === `${x.made.slice(0, 4)}-${String(+x.no.slice(5)).padStart(3, '0')}`) y.no = '+' + +x.no.slice(5); y.made = x.made ? dn(x.made) : ''; y.vat = x.vat === 'small' ? 's' : x.vat || '';
  if (x.mc === 'DE') y.mc = ''; else y.mc = x.mc || '-'; y.cc = x.cc === x.mc ? '' : x.cc || '-'; return y; };
const expand = y => { const x = { ...y };
  x.k = KS[y.k]; x.was = y.was && KS[y.was]; x.amt = y.amt[0] === '-' ? y.amt.slice(1) : money(+y.amt.replace(/^\D/, ''), { U: 'USD', G: 'GBP', C: 'CHF' }[y.amt[0]] || 'EUR');
  x.dest = y.dest[0] === '-' ? y.dest.slice(1) : payTo(y.dest[0] === '.' ? 'paypal.me/' + y.dest.slice(1) : y.dest).text;
  for (const f of ['due', 'rd', 'made']) x[f] = nd(y[f]); x.done = y.done === '+' ? x.made : nd(y.done); if (x.due) x.when = y.when === '-' ? '' : y.when || dayOf(x.due);
  if (y.no[0] === '+') x.no = `${x.made.slice(0, 4)}-${y.no.slice(1).padStart(3, '0')}`; x.vat = y.vat === 's' ? 'small' : y.vat; x.mc = y.mc === '-' ? '' : y.mc || 'DE'; x.cc = y.cc === '-' ? '' : y.cc || x.mc; return clean(x); };
const shrink = x => { const y = squash(x), t = ORDER.map(f => y[f] || '').join('\x00').replace(/\x00+$/, '') + '\x01'; let b = '', o = ''; for (const c of t) b += CODES.get(c) ?? CODES.get('\x02') + c.codePointAt(0).toString(2).padStart(21, '0');
  for (let i = 0; i < b.length; i += 6) o += A64[parseInt(b.slice(i, i + 6).padEnd(6, '0'), 2)]; if (/[-_]$/.test(o)) o += 'A'; return '1' + sum(o) + o; };
const grow = t => { const o = t.slice(4); if (sum(o) !== t.slice(1, 4)) return null; const b = [...o].map(c => A64.indexOf(c).toString(2).padStart(6, '0')).join(''); let s = '', r = '';
  for (let i = 0; i < b.length; i++) { r += b[i]; const c = BACK.get(r); if (c === undefined) continue; r = ''; if (c === '\x01') { const v = s.split('\x00'); return expand(Object.fromEntries(ORDER.map((f, n) => [f, v[n] || '']))); } if (c === '\x02') { s += String.fromCodePoint(parseInt(b.slice(i + 1, i + 22), 2)); i += 21; } else s += c; } return null; };
const same = (a, b) => Object.keys({ ...a, ...b }).every(f => a[f] === b[f]);
const long = x => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
// Only short if it comes back exactly as it went in
export const pack = o => { const x = clean(o); try { const t = shrink(x); if (same(grow(t), x)) return t; } catch {} return long(x); };
export const unpack = t => {
  try {
    if (t.length > 6000) return null;
    const x = t[0] === '1' ? grow(t) : clean(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))));
    return x && valid(x) ? x : null;
  } catch { return null; }
};
// Links made between 2017 and 2026 were /pay/base64(user:amount)
export const unpackOld = t => {
  try { const [id, amt] = decodeURIComponent(escape(atob(decodeURIComponent(t)))).split(':'); return payTo('paypal.me/' + id) && num(amt) > 0 ? { id, amt: num(amt) } : null; } catch { return null; }
};

// ---------- the invoice ----------
// small: no VAT as a small business, rc: reverse charge, out: the work is taxed in their country
export const rate = v => Number(v) > 0 && Number(v) < 30 ? Number(v) : 0;
export const EU = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' ');
export const RATES = { DE: [19, 7], AT: [20, 13, 10], BE: [21, 12, 6], CH: [8.1, 2.6], CZ: [21, 12], DK: [25], ES: [21, 10], FI: [25.5, 10], FR: [20, 10, 5.5], GB: [20], GR: [24, 13], HU: [27], IE: [23, 13.5], IT: [22, 10], LU: [17, 8], NL: [21, 9], NO: [25], PL: [23, 8], PT: [23, 13, 6], RO: [21, 11], SE: [25, 12, 6] };
export const place = (c, l = 'en') => { try { return new Intl.DisplayNames([l], { type: 'region' }).of(c); } catch { return c; } };
export const isVatId = t => /^(?!\d)[A-Z]{2}[A-Z0-9]{7,13}$/.test(String(t || '').replace(/[\s.-]/g, '').toUpperCase());
// What usually applies: your own VAT at home, reverse charge for a business elsewhere in the EU, none outside it
export const usual = (mine, mc = 'DE', cc = mc) => mine === 'small' || mc === cc ? mine : EU.includes(mc) && EU.includes(cc) ? 'rc' : 'out';
const WORDS = {
  en: { title: 'Invoice', quote: 'Quote', no: 'Number', made: 'Date', done: 'Work done', due: 'Pay by', from: 'From', to: 'To', tax: 'Tax number', ctax: 'VAT ID', what: 'For', net: 'Before VAT', vat: 'VAT', total: 'Total', pay: 'Pay to', ref: 'Reference', small: 'No VAT is charged under the small business rule.', smallDE: 'No VAT is charged under the small business rule (§ 19 UStG).', out: 'Not subject to VAT in the country of the supplier.', cancel: 'Cancellation', cref: 'Cancels invoice', rc: 'Reverse charge: the customer accounts for the VAT.', half: 'First half of', more: 'Another round of', kill: 'Work so far on', use: 'Licence for', idea: 'Ideas for', ask: 'on receipt' },
  de: { title: 'Rechnung', quote: 'Angebot', no: 'Nummer', made: 'Datum', done: 'Leistungsdatum', due: 'Zahlbar bis', from: 'Von', to: 'An', tax: 'Steuernummer', ctax: 'USt-IdNr.', what: 'Leistung', net: 'Netto', vat: 'USt.', total: 'Gesamtbetrag', pay: 'Zahlbar an', ref: 'Verwendungszweck', small: 'Umsatzsteuerfrei aufgrund der Kleinunternehmerregelung.', smallDE: 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.', out: 'Nicht im Inland steuerbare Leistung.', cancel: 'Stornorechnung', cref: 'Storniert Rechnung', rc: 'Steuerschuldnerschaft des Leistungsempfängers.', half: 'Anzahlung, erste Hälfte:', more: 'Weitere Korrekturrunde:', kill: 'Bisherige Arbeit:', use: 'Nutzungsrechte:', idea: 'Ideen:', ask: 'sofort' },
};
const up = t => t.charAt(0).toUpperCase() + t.slice(1);
export const invoice = x => {
  const w = WORDS[x.lang] || WORDS.en, loc = x.lang === 'de' ? 'de-DE' : 'en-GB', c = cur(x.amt), asked = num(x.amt), kind = Object.hasOwn(T, x.was || '') ? x.was : x.k; // a reminder keeps the invoice it is about
  const total = x.k === 'half' ? Math.round(asked * 50) / 100 : asked, pc = rate(x.vat), net = Math.round(total / (1 + pc / 100) * 100) / 100, tax = Math.round((total - net) * 100) / 100, mc = x.mc || 'DE', cc = x.cc || mc;
  const f = n => n.toLocaleString(loc, { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' });
  const day = v => { const d = v && date(v); return d ? d.toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }) : v || ''; };
  const due = ['owes', 'more'].includes(kind) && (x.due || x.when) ? day(x.due || x.when) : w.ask, quote = x.k === 'quote', land = (a, c) => mc === cc || !a ? a : a + '\n' + place(c, x.lang || 'en');
  return { w, quote, n: { net, tax, total }, mc, cc, title: x.c ? w.cancel : quote ? w.quote : w.title, cref: x.c ? `${x.ref}, ${day(x.rd)}` : '', no: x.no || '', made: day(x.made), done: quote ? '' : day(x.done), due: quote || x.c ? '' : due, me: x.me, addr: land(x.addr || '', mc), tax: x.tax || '', who: x.who, caddr: land(x.caddr || '', cc), ctax: x.ctax || '',
    what: up((['half', 'more', 'kill', 'use', 'idea'].includes(kind) ? w[kind] + ' ' : '') + x.what) + (kind === 'use' && x.time ? ', ' + x.time : ''), rate: pc, net: f(net), tax_: f(tax), total: f(total), due_: total, cur: c, note: x.vat === 'rc' ? w.rc : x.vat === 'small' ? (mc === 'DE' ? w.smallDE : w.small) : x.vat === 'out' ? w.out : '', pay: payTo(x.dest)?.text || '' };
};
// What an invoice needs and this one still misses. Up to 250 euros the law asks for less
const ahead = x => ['half', 'idea', 'rush'].includes(x.was || x.k);
export const missing = x => x.k === 'quote' ? [] : [!x.addr && 'your address', !x.tax && 'your tax number', !x.caddr && num(x.amt) > 250 && 'their address', !x.vat && 'the VAT', !x.done && !ahead(x) && 'the day the work was done', x.vat === 'rc' && !x.ctax && 'their VAT ID'].filter(Boolean);
// The reminder as an email to paste or send yourself. d = days late, when = the day it was due, pay = where to pay
export const nudge = ({ who, me, amt, what, when, no }, d, pay) => ({ subject: `${lateWords(Math.max(0, d)).replace(/\.$/, '')}${no ? ` (${no})` : ''}`,
  body: `Hey ${who},\n\n${lateWords(Math.max(0, d))} You still owe me ${amt} for ${what}, ${d > 0 ? `since ${when}` : `due ${d ? when : 'today'}`}.\n\nPay me here:\n${pay}\n\n${me}` });
// Six dates for their own calendar, each with the words for that day. Nothing here is sent anywhere
const line = (k, v) => { const t = `${k}:${v}`, out = []; let l = '', n = 0; for (const c of t) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out.push(l); l = ' '; n = 1; } l += c; n += b; } return [...out, l].join('\r\n'); }, safe = v => v.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
export const ics = (id, x, due, pay, now = new Date()) => {
  const day = t => iso(t).replace(/-/g, ''), today = iso(now), at = LATE.slice(1).map(([d]) => [d, new Date(due.getFullYear(), due.getMonth(), due.getDate() + d)]).filter(([, t]) => iso(t) >= today); if (!at.length) return null;
  const ev = at.flatMap(([d, t]) => { const m = nudge(x, d, pay), next = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1); return ['BEGIN:VEVENT', line('UID', `${id}-${d}@exposure.money`), `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART;VALUE=DATE:${day(t)}`, `DTEND;VALUE=DATE:${day(next)}`, 'TRANSP:TRANSPARENT', line('SUMMARY', safe(`Has ${x.who} paid ${x.amt}?`)), line('DESCRIPTION', safe(`If not, send this.\n\n${m.subject}\n\n${m.body}`)), 'BEGIN:VALARM', 'ACTION:DISPLAY', line('DESCRIPTION', safe(`Has ${x.who} paid ${x.amt}?`)), 'TRIGGER:PT10H', 'END:VALARM', 'END:VEVENT']; });
  return { n: at.length, text: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Exposure//exposure.money//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR', ''].join('\r\n') };
};

// The same email with the link behind the words, for mail apps that take it
export const rich = (body, url) => { const t = esc(body).replace(/\n/g, '<br>'), u = esc(url), a = w => `<a href="${u}">${w}</a>`, k = t.replace(new RegExp('(Pay me here|Say yes here):<br>' + u.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), (_, w) => a(w)); return `<div>${k === t ? t.replace(u, () => a('Open it')) : k}</div>`; };
// A pasted address or email signature: finds the street, the town, the country and a VAT ID
export const address = text => {
  const L = String(text).split(/\r?\n/).flatMap(l => l.split(/,|\s[|·•]\s/)).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean), town = /^\d{2}-\d{3} \p{L}{2}|^(?:[A-Z]{1,2}-)?\d{4,5}(?: ?[A-Z]{2})? \p{L}{2}|^\d{3} \d{2} \p{L}{2}|\b[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/u;
  const n = L.findIndex((l, i) => i && town.test(l)); if (n < 1) return null; const all = [...new Set([...Object.keys(RATES), ...EU, 'US'])], gb = n > 1 && /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/.test(L[n]), r = gb ? { street: L[n - 2], city: `${L[n - 1]} ${L[n]}` } : { street: L[n - 1], city: L[n].replace(/^[A-Z]{1,2}-(?=\d)/, '') };
  const land = L.slice(n + 1).map(l => all.find(c => ['en', 'de'].some(g => place(c, g).toLowerCase() === l.toLowerCase()))).find(Boolean); if (land) r.land = land;
  for (const l of L) { const m = l.match(/\b[A-Z]{2} ?(?=[A-Z0-9]*\d)[A-Z0-9][A-Z0-9 .]{6,14}\b/), v = m && m[0].replace(/[ .]/g, ''); if (v && isVatId(v) && (EU.includes(v.slice(0, 2)) || v.startsWith('EL'))) r.ctax = v; } return r;
};
