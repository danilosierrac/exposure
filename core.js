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
export const pack = o => {
  const x = clean(o);
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
export const unpack = t => {
  try {
    if (t.length > 6000) return null;
    const x = clean(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))));
    return valid(x) ? x : null;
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
