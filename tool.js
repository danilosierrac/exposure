// The app: what they owe you, writing an invoice, and one invoice. Everything is saved in this browser, see store.js
import { T, full, plain, lateWords, num, cur, money, iso, plus, say, date, payTo, tidy, pack, invoice, missing as lacks, rate, RATES, EU, place, usual, isVatId, esc } from '/core.js';
import { $, write, enter, rain, toast, copy, download, edit, fill, end, nope, mailOk, inApp, install, apart } from '/view.js';
import { db, read, parse, load, save, client, newId, number } from '/store.js';
import { pdf, canPdf, fileName } from '/pdf.js'; import { ready } from '/cii.js';

const today = () => iso(new Date()), year = () => today().slice(0, 4), find = id => db.list.find(i => i.id === id), M = $('m');
const keep = () => { if (!save()) toast('This browser is not saving your list. Make a backup.'); };
const go = h => { if (location.hash === h) route(); else location.hash = h; };
const btn = (id, t, c = 'btn') => `<button class="${c}" id="${id}">${c === 'lk' ? `<u>${t}</u>` : t}</button>`;
const act = (a, t, c = 'lk') => `<button class="${c}" data-a="${a}">${c === 'lk' ? `<u>${t}</u>` : t}</button>`;

// ---------- one invoice, in numbers ----------
const isQuote = x => x.k === 'quote', dueDay = x => date(x.due || (['owes', 'more', 'late'].includes(x.k) && x.when) || x.made || today(), x.k === 'late') || new Date();
const daysLate = x => Math.floor((plus(0) - plus(0, dueDay(x))) / 864e5 + .01), totalOf = x => invoice(x).due_, amtOf = x => money(totalOf(x), cur(x.amt));
const days = n => `${n} day${n === 1 ? '' : 's'}`, link = x => location.origin + '/pay/#' + pack(x);
const reminder = x => ({ ...x, k: 'late', was: x.was || x.k, amt: amtOf(x), when: say(dueDay(x)), due: iso(dueDay(x)) });
const open = i => !i.paid && !i.void && !i.x.c && !i.ok, sums = l => { const t = {}; l.forEach(i => { const c = cur(i.x.amt); t[c] = (t[c] || 0) + totalOf(i.x); }); return Object.entries(t).map(([c, v]) => money(v, c)); };
const word = i => { const d = daysLate(i.x); return i.void ? 'Cancelled' : i.paid ? `Paid ${say(date(i.paid, true))}` : i.ok ? 'They said yes' : isQuote(i.x) ? 'Waiting for a yes' : d > 0 ? `${days(d)} late` : d === 0 ? 'Due today' : `Due ${say(dueDay(i.x))}`; };

// ---------- home ----------
const row = i => { const q = isQuote(i.x), needs = open(i) && !q && daysLate(i.x) >= 0; return `<li class="it${needs ? ' hot' : ''}" data-id="${i.id}"><a href="#/i/${i.id}"><b>${esc(i.x.who)}</b><span>${word(i)}${i.rem ? i.rem.on ? ', reminders on' : ', confirm the reminders' : ''}</span><em class="${i.paid || i.void || i.ok ? 'q' : ''}">${esc(amtOf(i.x))}</em></a>${needs ? act('rem', 'Remind them', 'pill') : open(i) && q ? act('bill', 'They said yes', 'pill') : ''}</li>`; };
const home = () => {
  const l = db.list.filter(i => !i.x.c), o = l.filter(open), owed = o.filter(i => !isQuote(i.x)).sort((a, b) => dueDay(a.x) - dueDay(b.x)), hot = owed.filter(i => daysLate(i.x) >= 0), cold = [...owed.filter(i => daysLate(i.x) < 0), ...o.filter(i => isQuote(i.x))], done = l.filter(i => !open(i)).sort((a, b) => (b.paid || b.x.made || '').localeCompare(a.paid || a.x.made || '')), t = sums(owed), got = sums(done.filter(i => i.paid.startsWith(year())));
  if (!l.length && !db.draft) return go('#/new');
  const part = (h, l) => l.length ? `<section><h2>${h}</h2><ul class="its">${l.map(row).join('')}</ul></section>` : '', dr = db.draft;
  M.innerHTML = `<div class="top"><p class="owe">${t.length ? 'They owe you' : o.length || !l.length ? 'Nothing is owed yet' : 'Everyone has paid you'}</p><p class="huge2${t.length > 1 ? ' two2' : ''}" style="--l:${Math.max(5, ...t.map(s => s.length))}">${t.length ? t.map(esc).join('<br>') : money(0, 'EUR')}</p><a class="btn" href="#/new" id="new">New invoice</a></div>
    ${dr ? `<section><h2>Not sent yet</h2><ul class="its"><li class="it"><a href="#/new"><b>${esc(dr.who || 'Someone')}</b><span>${esc(dr.what || '')}</span><em>${esc(dr.raw || '€0')}</em></a>${act('finish', 'Finish it', 'pill')}</li></ul></section>` : ''}
    ${part('Late', hot)}${part('Waiting', cold)}${part(got.length ? `Paid in ${year()} <em>${esc(got.join(' and '))}</em>` : 'Done', all ? done : done.slice(0, 4))}
    <p class="low">${done.length > 4 && !all ? act('all', `Show all ${done.length}`) : ''}${act('year', `Download ${year()}`)}${act('save', 'Save a backup')}${act('load', 'Open a backup')}${inApp() ? '' : act('app', 'Use it as an app')}</p>`;
  navigator.setAppBadge?.(hot.length).catch(() => {});
};
let all = 0;

// ---------- blanks inside a sentence ----------
const PH = { who: '“client”', amt: '€ amount', what: 'the work', when: 'date', time: 'how long', me: 'my name', dest: 'PayPal or IBAN', street: 'street', city: 'postcode and city', tax: 'tax number', ctax: 'VAT ID', mail: 'my email', cmail: 'their email', mine: 'my email' };
const box = k => `<span class="c" data-k="${k}" data-p="${PH[k]}"></span>`;
const pick = (k, o, v, l) => `<span class="pk"><select data-k="${k}" aria-label="${l}">${o.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select><span class="sz">${esc((o.find(q => q[0] === v) || o[0])[1])}</span></span>`;
const grow = e => { e.nextElementSibling.textContent = e.selectedOptions[0].textContent; };
let form = null; // the sentence on screen: { v: values, ok: check, next: what the button does }
const blanks = () => [...M.querySelectorAll('.say .c')];
const good = e => { const k = e.dataset.k, v = e.textContent.trim(); return k === 'amt' ? num(v) > 0 : k === 'dest' ? !!payTo(tidy('dest', v)) && !/\/yourname$/i.test(tidy('dest', v)) : k === 'mail' ? mailOk(v) : k === 'when' ? !!date(v, form.k === 'late') : k === 'ctax' ? isVatId(v) : k === 'city' ? v.length > 1 : k === 'tax' ? v.replace(/\D/g, '').length > 6 : !!v; };
const why = e => { const v = e.textContent.trim(); return !v ? '' : { amt: 'Put an amount here, like €500.', dest: /^[a-z]{2}\d\d/i.test(v) ? 'That IBAN has a typo in it.' : 'Use your paypal.me name or your IBAN.', mail: 'That email has a typo in it.', when: 'Put a day here, like 14 January, or 14 for two weeks.', ctax: 'A VAT ID starts with two letters, like FR12345678901.', tax: 'That tax number looks too short.' }[e.dataset.k] || ''; };
const missing = () => blanks().find(e => !good(e)), state = () => $('next')?.setAttribute('aria-disabled', !!missing());
const took = e => { const v = e.textContent.replace(/\s+/g, ' ').trim(); if (!v && e.innerHTML) e.innerHTML = ''; form.v[e.dataset.k] = v; e.classList.toggle('on', !!v); form.took?.(e.dataset.k); state(); };
const neat = e => { const k = e.dataset.k, v = k === 'ctax' || (k === 'tax' && isVatId(e.textContent)) ? e.textContent.trim().toUpperCase() : tidy(k, e.textContent, form.k); if (v !== e.textContent) { e.textContent = v; took(e); } };
const next = async () => { blanks().forEach(neat); const m = missing(); if (m) return nope(m, why(m)); document.activeElement?.blur?.(); form.next(); };
const sentence = (text, f, b, back = '') => {
  form = f; const lines = text.split(' | ');
  M.innerHTML = `<div class="wr"><div class="say" style="--n:${lines.length}">${lines.map(l => `<div class="ln">${l.split(/(\{\w+\})/).map(p => { const q = p.match(/^\{(\w+)\}$/); return q ? f.pick?.[q[1]] || (q[1] === 'verb' ? `<button class="v" id="verb" aria-haspopup="menu" aria-expanded="false">${T[f.k].v}</button>` : box(q[1])) : p ? `<span class="w">${esc(p)}</span>` : ''; }).join('')}</div>`).join('')}</div><div class="low">${back}${btn('next', b)}</div></div>`;
  blanks().forEach(e => { edit(e, PH[e.dataset.k].replace(/[“”]/g, '')); if (/mail/.test(e.dataset.k)) { e.inputMode = 'email'; e.autocapitalize = 'off'; } fill(e, f.v[e.dataset.k]); }); $('next').onclick = next; state(); enter(M); const m = missing(); if (m && innerWidth > 700) end(m);
};
M.addEventListener('input', e => { if (e.target.isContentEditable) { took(e.target); if (e.target.dataset.k === 'who') known(e.target); } });
M.addEventListener('focusout', e => { if (e.target.isContentEditable && form) neat(e.target); });
M.addEventListener('focusin', e => { if (e.target.dataset?.k === 'who' && e.target.isContentEditable) known(e.target); else if (!e.target.closest('.menu')) shut(); });
M.addEventListener('change', e => { const t = e.target; if (t.tagName !== 'SELECT' && t.type !== 'date') return; if (t.tagName === 'SELECT') grow(t); form?.picked?.(t.dataset.k, t.value); });
document.addEventListener('keydown', e => {
  const t = e.target; if (e.key === 'Escape') { if ($('menu')) { shut(); $('verb')?.focus(); } else if (!$('them').inert) hide(); }
  if ($('menu') && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const a = [...$('menu').children], i = a.indexOf(document.activeElement); return a[(i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length].focus(); }
  if (e.key === 'Enter' && t.isContentEditable && !e.isComposing) { e.preventDefault(); if ($('them').contains(t)) return t.blur(); neat(t); if (!good(t)) return nope(t, why(t)); const l = blanks(), n = l.slice(l.indexOf(t) + 1).find(q => !good(q)) || missing(); n ? end(n) : next(); }
});
const drop = (at, l) => { shut(); if (!l.length) return; const m = document.createElement('div'); m.className = 'menu'; m.id = 'menu'; m.setAttribute('role', 'menu'); m.innerHTML = l.map(([k, t]) => `<button role="menuitem" data-m="${esc(k)}">${esc(t)}</button>`).join(''); const s = M.querySelector('.say'), a = at.getBoundingClientRect(), b = s.getBoundingClientRect(); s.append(m); m.style.top = a.bottom - b.top + 10 + 'px'; m.style.left = Math.max(0, Math.min(a.x - b.x, b.width - m.offsetWidth)) + 'px'; };
const shut = () => { $('menu')?.remove(); $('verb')?.setAttribute('aria-expanded', false); };
// People who owed you before come up as you type
const names = () => [...new Map(db.list.filter(i => !i.x.c).map(i => [i.x.who.toLowerCase(), i.x.who])).values()];
const known = e => { const v = e.textContent.trim().toLowerCase(), l = names().filter(n => n.toLowerCase().includes(v) && n.toLowerCase() !== v).slice(0, 4); drop(e, l.map(n => ['who:' + n, n])); };
document.addEventListener('click', e => {
  const m = e.target.closest('[data-m]'); if (m) { const v = m.dataset.m; shut(); if (v.startsWith('who:')) { const b = blanks().find(b => b.dataset.k === 'who'); fill(b, v.slice(4)); took(b); shut(); const n = missing(); n ? end(n) : $('next').focus(); } else { db.draft.k = v; keep(); compose(); } return; }
  if (e.target.closest('#verb')) { if ($('verb').getAttribute('aria-expanded') === 'true') return shut(); drop($('verb'), Object.keys(T).map(k => [k, T[k].v])); $('verb').setAttribute('aria-expanded', true); $('menu').children[0].focus({ preventScroll: true }); return; }
  if (!e.target.closest('.c')) shut();
});

// ---------- writing. The draft is saved with every letter ----------
const draft = () => db.draft ||= { k: 'owes' };
const compose = () => {
  const d = draft(), v = { ...d, amt: d.raw }; const text = `Hey {who}, | ${T[d.k].a}`.replace('#v#', '{verb}').replace(/ \| /g, ' | ');
  sentence(text, { v, k: d.k, took: k => { d[k === 'amt' ? 'raw' : k] = v[k]; keep(); }, next: () => { d.step = '1'; keep(); onward(); } }, 'Next', act('scrap', 'Start again'));
};
// What is still unknown decides the next screen, and nothing is asked twice
const meShort = k => ['quote', 'late'].includes(k), meDone = k => !!(db.me.me && payTo(db.me.dest)) && (k === 'quote' ? mailOk(db.me.mail) : k === 'late' || !!(db.me.addr && db.me.tax && db.me.vat));
const themDone = d => { if (meShort(d.k)) return true; const c = client(d.who); return !!(c.caddr || (c.cc && total(d) <= 250)) && (vatOf(d) !== 'rc' || isVatId(c.ctax)); };
const vatOf = d => d.vat || usual(db.me.vat, db.me.mc || 'DE', client(d.who).cc || db.me.mc || 'DE'), topOf = d => (d.top || db.me.top || '1') === '1';
const total = d => { const n = num(d.raw), r = rate(vatOf(d)); return topOf(d) && r ? Math.round(n * (100 + r)) / 100 : n; };
const onward = () => { const d = draft(); if (!full(d.k).includes('{when}')) delete d.when; if (!meDone(d.k)) return go('#/you'); if (!themDone(d)) return go('#/them'); if (d.k === 'late') return make(); go('#/check'); };
const lands = () => Object.keys(RATES).concat(EU, ['US']).filter((c, i, a) => a.indexOf(c) === i).map(c => [c, place(c)]).sort((a, b) => a[1].localeCompare(b[1]));
const addr = v => [v.street, v.city].filter(Boolean).join('\n'), cut = a => { const l = String(a || '').split('\n'); return { city: l.length > 1 ? l.pop() : '', street: l.join(', ') }; };
const vats = mc => [...(RATES[mc] || RATES.DE).map(r => [String(r), `charge ${r}% VAT`]), ['small', 'don’t charge VAT']];
const you = () => {
  const d = db.draft, k = d?.step ? d.k : 'owes', short = meShort(k) && d?.step, m = db.me, v = { me: d?.me || m.me || '', dest: d?.dest || m.dest || '', tax: m.tax || '', mail: m.mail || '', ...cut(m.addr) }; let mc = m.mc || 'DE', vat = m.vat || String((RATES[mc] || [19])[0]);
  const f = { v, k, pick: { land: pick('land', lands(), mc, 'Country'), vat: pick('vat', vats(mc), vat, 'VAT') }, picked: (n, q) => { if (n === 'vat') vat = q; if (n === 'land') { mc = q; vat = vats(mc)[0][0]; Object.assign(m, { mc }); you2(); } },
    next: () => { Object.assign(m, { me: v.me, dest: tidy('dest', v.dest) }, short ? {} : { addr: addr(v), tax: v.tax, mc, vat }, v.mail ? { mail: v.mail } : {}); if (d) { delete d.me; delete d.dest; } keep(); d?.step ? onward() : go('#/'); } };
  const you2 = () => { Object.assign(m, { me: v.me, dest: v.dest, addr: addr(v), tax: v.tax }); you(); };
  sentence(short ? `I am {me}. | Pay me at {dest}.${k === 'quote' ? ' | Say yes to {mail}.' : ''}` : 'I am {me}, | at {street}, | {city}, | {land}. | My tax number is {tax} | and I {vat}. | Pay me at {dest}.', f, d?.step ? 'Next' : 'Save');
};
const them = () => {
  const d = draft(), c = client(d.who), v = { ...cut(c.caddr), ctax: c.ctax || '' }; let cc = c.cc || db.me.mc || 'DE'; c.cc ||= cc; const rc = vatOf(d) === 'rc';
  const f = { v, k: d.k, pick: { land: pick('land', lands(), cc, 'Country') }, picked: (_, q) => { Object.assign(c, { cc: q, caddr: addr(v) }); delete d.vat; keep(); them(); }, next: () => { Object.assign(c, { caddr: addr(v), cc }, rc ? { ctax: v.ctax } : {}); keep(); onward(); } };
  sentence(`${d.who.replace(/[{}|]/g, '')} | is at {street}, | {city}, | {land}.${rc ? ' | Their VAT ID is {ctax}.' : ''}`, f, 'Next', act('words', 'Back'));
};

// ---------- check it, then send it ----------
const build = (d, no = '') => {
  const c = client(d.who), m = db.me, x = { k: d.k, who: d.who, me: m.me, what: d.what, dest: m.dest, amt: money(meShort(d.k) && d.k === 'late' ? num(d.raw) : total(d), cur(d.raw)), made: today(), mc: m.mc || 'DE', cc: c.cc || m.mc || 'DE' }, l = d.lang ?? c.lang ?? m.lang; if (l) x.lang = l;
  for (const f of ['when', 'time']) if (full(d.k).includes(`{${f}}`) && d[f]) x[f] = d[f]; if (['owes', 'more', 'late'].includes(d.k)) x.due = iso(date(d.when, d.k === 'late'));
  if (d.k === 'late') return x; Object.assign(x, { vat: vatOf(d), addr: m.addr || '', tax: m.tax || '', caddr: c.caddr || '' }); if (c.ctax && x.vat === 'rc') x.ctax = c.ctax;
  if (isQuote(x)) x.mail = m.mail; else { if (no) x.no = no; if (d.done || !['half', 'idea', 'rush'].includes(d.k)) x.done = d.done || today(); } return x;
};
const sheet = x => {
  const v = invoice(x), w = v.w, b = (l, t, h) => t ? `<div><small>${l}</small>${h ? `<b>${esc(h)}</b>` : ''}${esc(t === true ? '' : t)}</div>` : '';
  return `<div class="sheet" lang="${x.lang || 'en'}"><h3>${v.title}<span>${esc(v.no || (v.quote ? '' : 'Number comes when you send it'))}</span></h3><div class="r">${b(w.from, [v.addr, v.tax && w.tax + ' ' + v.tax].filter(Boolean).join('\n') || true, v.me)}${b(w.to, [v.caddr, v.ctax && w.ctax + ' ' + v.ctax].filter(Boolean).join('\n') || true, v.who)}</div><div class="r t">${b(w.made, true, v.made)}${v.done ? b(w.done, true, v.done) : ''}${v.due ? b(w.due, true, v.due) : ''}${v.cref ? b(w.cref, true, v.cref) : ''}</div><div class="r w1">${b(w.what, true, v.what)}</div><div class="sm">${v.rate ? `<p><span>${w.net}</span>${v.net}</p><p><span>${w.vat} ${v.rate}%</span>${v.tax_}</p>` : ''}<p class="tot"><b>${w.total}</b><i>${v.total}</i></p>${v.note ? `<p>${v.note}</p>` : ''}</div>${v.quote || x.c ? '' : `<div class="r">${b(w.pay, v.pay, v.me)}${v.no ? b(w.ref, true, v.no) : ''}</div>`}</div>`;
};
const check = () => {
  const d = draft(); if (!d.step || !d.who || !d.what || !num(d.raw)) return go('#/new'); if (!meDone(d.k)) return go('#/you'); const x = build(d), q = isQuote(x), r = String(rate(db.me.vat) ? db.me.vat : (RATES[x.mc] || [19])[0]), vat = vatOf(d), key = rate(vat) ? vat + (topOf(d) ? '+' : '-') : vat;
  const V = [...(RATES[x.mc] || RATES.DE).flatMap(p => [[p + '+', `plus ${p}%`], [p + '-', `${p}% included`]]), ['small', 'none, small business'], ['rc', 'reverse charge'], ['out', 'none, abroad']]; void r;
  form = { v: {}, picked: (k, v) => { if (k === 'vat') { d.vat = v.replace(/[+-]$/, ''); if (/[+-]$/.test(v)) { d.top = db.me.top = v.endsWith('+') ? '1' : '0'; } keep(); if (!themDone(d)) return go('#/them'); } if (k === 'done') { if (!v) return; d.done = v; } if (k === 'lang') { d.lang = v; client(d.who).lang = v; } keep(); check(); M.querySelector(`[data-k=${k}]`)?.focus({ preventScroll: true }); } };
  M.innerHTML = `<div class="one"><div class="side"><div class="hold"><h2><span>${q ? 'Your quote.' : 'Your invoice.'}</span> All correct?</h2><dl class="set">${q ? '' : x.done || d.done ? `<div><dt>Work done</dt><dd><input type="date" data-k="done" value="${x.done}" aria-label="Work done"></dd></div>` : ''}<div><dt>VAT</dt><dd>${pick('vat', V, key, 'VAT')}</dd></div><div><dt>Language</dt><dd>${pick('lang', [['', 'English'], ['de', 'German']], x.lang || '', 'Language')}</dd></div></dl>${btn('send', 'Send it')}<p class="more">${act('words', 'Change the words')}${act('who', 'Their details')}${act('me', 'My details')}</p>${!q && ready({ ...x, no: '1' }) ? '<p class="note">A valid e-invoice.</p>' : ''}</div></div><div class="panel pale">${sheet(x)}</div></div>`;
  $('send').onclick = make; hold();
};
// Sending gives it a number and locks it. After that only a cancellation can change it
let busy = 0;
const make = () => {
  if (busy) return; const d = draft(), late = d.k === 'late', x = build(d, late || isQuote(d) ? '' : number()), i = { id: newId(), x, paid: '', ev: [] };
  const from = d.from && find(d.from); if (from) from.ok = today();
  db.list.unshift(i); db.draft = null; keep(); navigator.storage?.persist?.(); history.replaceState(null, '', '#/i/' + i.id); route(); show(i, late ? 'late' : 'send', $('send'));
};

// ---------- what they get, on pink ----------
let cur_ = null;
const show = (i, mode, from) => {
  const x = mode === 'late' && i.x.k !== 'late' ? reminder(i.x) : i.x, to = payTo(x.dest), q = isQuote(x), r = (from || M).getBoundingClientRect(), t = $('them'), late = mode === 'late'; cur_ = { i, mode, x };
  t.style.setProperty('--x', Math.min(innerWidth, r.x + r.width / 2) + 'px'); t.style.setProperty('--y', Math.min(innerHeight, Math.max(0, r.y + r.height / 2)) + 'px'); t.classList.remove('win');
  const val = k => `<span class="c${k === 'amt' ? '' : ' bare'}">${esc(x[k] || '')}</span>`;
  if (mode === 'chase') { chase(i); } else {
    const text = x.c ? `Hey {who}, | please forget invoice ${esc(x.ref).replace(/[{}|]/g, '')}. | It is cancelled.` : late ? full('late').replace(/ Send it to.*/, '').replace(/It is me again, \{me\}\./, lateWords(Math.max(0, daysLate(x)))) : full(x.k).replace(/Send it to.*/, '');
    write($('you'), x.c ? 'owes' : x.k, text, val, x.c ? '' : `<span class="ok"><span class="t">${T[x.k].go || 'Pay me'}</span></span>`);
    $('acts').innerHTML = act('copy', 'Copy the link', 'btn') + act('email', 'Email it', 'btn') + (navigator.canShare && i.x.no && shareable() ? act('share', 'Share it', 'btn') : '') + `<span class="low">${i.x.no && ready(i.x) ? act('file', 'Save the invoice') : ''}${!q && !x.c && server && !i.rem && x.k ? act('chase', 'Let Exposure chase them') : ''}</span>`;
  }
  up();
};
const shareable = () => { try { return navigator.canShare({ files: [new File([''], 'a.pdf', { type: 'application/pdf' })] }); } catch { return false; } };
const up = () => { document.body.classList.add('sent'); $('them').inert = false; $('mine').inert = true; $('them').scrollTop = 0; enter($('you')); $('back').focus({ preventScroll: true }); };
const hide = () => { document.body.classList.remove('sent'); $('them').inert = true; $('mine').inert = false; const w = cur_?.mode === 'win'; cur_ = null; w ? go('#/') : route(); scrollTo(0, 0); M.focus({ preventScroll: true }); }; $('back').onclick = hide;
const letter = (x, late) => ({ subject: x.c ? `Cancelled: invoice ${x.ref}` : late ? `${lateWords(Math.max(0, daysLate(x))).replace(/\.$/, '')}${x.no ? ` (${x.no})` : ''}` : isQuote(x) ? `Quote: ${x.what}` : `Invoice${x.no ? ' ' + x.no : ''}: ${x.what}`,
  body: x.c ? `Hey ${x.who},\n\nplease forget invoice ${x.ref}. It is cancelled, and this is the paper for it:\n${link(x)}\n\n${x.me}` : `${plain(x.k, x).replace(/ Send it to.*/, '').replace(/^(Hey .*?,) (I am|It is me again,)/, '$1\n\n$2')}\n\n${isQuote(x) ? 'Say yes here:' : 'Pay me here:'}\n${link(x)}\n\n${x.me}` });
const happened = (i, t) => { i.ev ||= []; if (!i.ev.some(e => e.t === t && e.d === today())) { i.ev.push({ t, d: today() }); keep(); } };
const bytes = async i => { if (!await canPdf(i.x)) { window.open('/paper/#' + pack(i.x), '_blank'); return null; } return pdf(i.x); };
const file = async i => { try { const b = await bytes(i); if (b) download(fileName(i.x, i.x.who), b, 'application/pdf'); return !!b; } catch { toast('That did not work. Try again when you are online.'); } };
$('acts').onclick = async e => {
  const a = e.target.closest('[data-a]')?.dataset.a; if (!a || !cur_) return; const { i, x, mode } = cur_, kind = mode === 'late' ? 'rem' : 'sent';
  if (a === 'copy' && await copy(link(x))) { happened(i, kind); toast('Copied. Now send it.'); }
  if (a === 'email') { const l = letter(x, mode === 'late'), has = i.x.no && ready(i.x) && mode !== 'late' && await file(i); happened(i, kind); if (has) toast('The invoice is in your downloads. Drop it into the email.'); location.href = `mailto:${encodeURIComponent(client(x.who).mail || '')}?subject=${encodeURIComponent(l.subject)}&body=${encodeURIComponent(l.body)}`; }
  if (a === 'share') { const l = letter(x, mode === 'late'), b = await bytes(i); if (b) navigator.share({ title: l.subject, text: l.body, files: [new File([b], fileName(i.x, i.x.who), { type: 'application/pdf' })] }).then(() => happened(i, kind)).catch(() => {}); }
  if (a === 'file') file(i); if (a === 'chase') show(i, 'chase', e.target); if (a === 'start') start(i);
};
const win = (i, from) => { const r = from.getBoundingClientRect(), t = $('them'); cur_ = { i, mode: 'win' }; t.style.setProperty('--x', r.x + r.width / 2 + 'px'); t.style.setProperty('--y', r.y + r.height / 2 + 'px'); t.classList.add('win'); $('you').innerHTML = `<p class="paidw">Paid.</p>`; $('acts').innerHTML = `<p>${esc(amtOf(i.x))} from ${esc(i.x.who)}.</p>`; up(); rain({ x: innerWidth / 2, y: innerHeight * .6, width: 0 }); };

// ---------- one invoice ----------
const one = id => {
  const i = find(id); if (!i) return go('#/'); const x = i.x, q = isQuote(x), late = daysLate(x), o = open(i), cx = i.void && find(i.void), step = (t, d, c = '') => `<li class="${c}"><b>${t}</b><span>${d}</span></li>`;
  const ev = [...(x.k === 'late' ? [] : [['Written', x.made]]), ...(i.ev || []).map(e => [e.t === 'rem' ? 'Reminded' : 'Sent', e.d])], line = [...ev.map(([t, d]) => [d, t, say(date(d, true)), 'on']), ...(q || i.void ? [] : [[iso(dueDay(x)), 'Due', say(dueDay(x)), late >= 0 || i.paid ? 'on' : '']])].sort((a, b) => a[0].localeCompare(b[0])); if (i.paid) line.push(['', 'Paid', say(date(i.paid, true)), 'on']); else if (o && !q) line.push(late > 0 ? ['', `${days(late)} late`, 'today', 'now'] : ['', 'Paid', '', '']); if (i.void) line.push(['', 'Cancelled', say(date(cx?.x.made || today(), true)), 'on']); if (q && o) line.push(['', 'They say yes', '', '']);
  const h = i.void ? `<span>${esc(x.who)}</span> owes you nothing. This one is cancelled.` : i.paid ? `<span>${esc(x.who)}</span> paid you ${esc(amtOf(x))}.` : q ? `<span>${esc(x.who)}</span> would owe you ${esc(amtOf(x))}.` : `<span>${esc(x.who)}</span> owes you ${esc(amtOf(x))}.`;
  const first = i.void ? act('cfile', 'Send the cancellation', 'btn') : i.paid ? (x.k === 'half' && !db.list.some(j => j.x.who === x.who && j.x.what === 'the rest of ' + x.what) ? act('rest', 'Bill the other half', 'btn') : act('again', 'Bill them again', 'btn')) : i.ok ? act('again', 'Bill them again', 'btn') : q ? act('bill', 'They said yes', 'btn') : act('paid', 'They paid', 'btn');
  const more = [o && !q && act('rem', late < 0 ? 'Remind them early' : 'Remind them'), o && x.k !== 'late' && act('send', 'Send it again'), x.no && ready(x) && act('file', 'Save the invoice'), o && !q && server && !i.rem && act('chase', 'Let Exposure chase them'), i.rem && act('stop', 'Stop the reminders'), i.paid && act('unpaid', 'Not paid after all'), !i.void && !i.paid && x.no && act('fix', 'Fix a mistake'), !x.no && act('del', 'Delete it')].filter(Boolean).join('');
  form = null; M.innerHTML = `<div class="one"><div class="side"><div class="hold"><h2>${h}</h2>${first}<p class="more">${more}</p>${i.rem ? `<p class="note">${i.rem.on ? `Next reminder ${i.rem.next ? 'on ' + say(date(i.rem.next)) : 'soon'}.` : `Confirm the reminders from ${esc(db.me.mail || 'your inbox')} first.`}</p>` : ''}</div></div><div class="panel pale"><ol class="line">${line.map(l => step(l[1], l[2], l[3])).join('')}</ol>${x.addr ? sheet(x) : `<p class="bigm">${esc(plain(x.k, x).replace(/ Send it to.*/, ''))}</p>`}</div></div>`; hold();
};
const hold = () => { const h = M.querySelector('.hold'); h && h.style.setProperty('--h', h.offsetHeight + 'px'); };
const again = (x, o = {}) => { db.draft = { k: x.k === 'late' ? 'owes' : x.k, who: x.who, what: x.what, raw: x.amt, top: '0', ...(x.time ? { time: x.time } : {}), ...o }; keep(); };
const doing = {
  rem: (i, b) => show(i, 'late', b), send: (i, b) => show(i, 'send', b), file: i => file(i), chase: (i, b) => show(i, 'chase', b), cfile: (i, b) => { const c = find(i.void); c && show(c, 'send', b); },
  paid: (i, b) => { i.paid = today(); if (i.rem) stopRem(i); keep(); win(i, b); }, unpaid: i => { i.paid = ''; keep(); one(i.id); },
  bill: i => { again(i.x, { k: 'owes', when: '14', vat: i.x.vat || '', from: i.id }); go('#/new'); }, rest: i => { again(i.x, { k: 'owes', raw: amtOf(i.x), what: 'the rest of ' + i.x.what, when: '14' }); go('#/new'); }, again: i => { db.draft = { k: 'owes', who: i.x.who }; keep(); go('#/new'); },
  stop: i => { stopRem(i); keep(); one(i.id); },
  fix: i => { if (!confirm(`An invoice you have sent cannot be changed. This cancels ${i.x.no} with its own paper and opens a new invoice with the same words. Go ahead?`)) return; if (i.rem) stopRem(i); const x = { ...i.x, c: '1', ref: i.x.no, rd: i.x.made, no: number(), made: today() }, c = { id: newId(), x, paid: '', ev: [] }; i.void = c.id; db.list.unshift(c); again(i.x, { when: i.x.when || '', done: i.x.done || '', vat: i.x.vat || '' }); go('#/new'); toast(`${i.x.no} is cancelled. Send them the cancellation from its page.`); },
  del: i => { if (!confirm(`Delete this one for ${i.x.who}? This cannot be undone.`)) return; if (i.rem) stopRem(i); db.list.splice(db.list.indexOf(i), 1); keep(); go('#/'); },
  finish: () => go(db.draft.step ? '#/check' : '#/new'), words: () => go('#/new'), who: () => go('#/them'), me: () => go('#/you'), scrap: () => { db.draft = { k: 'owes' }; keep(); compose(); }, all: () => { all = 1; home(); },
  save: () => download(`exposure-backup-${today()}.json`, JSON.stringify(db, null, 1), 'application/json'), load: () => $('file').click(), year: () => pack_(),
  app: async () => { const how = await install(); if (how) toast(apart && db.list.length ? 'Save a backup first, the app starts empty. ' + how : how); },
};
M.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault(); const id = b.closest('[data-id]')?.dataset.id || location.hash.split('/i/')[1]; doing[b.dataset.a]?.(find(id), b); });
$('file').onchange = async () => { const f = $('file').files[0]; $('file').value = ''; if (!f) return; let o; try { o = parse(await f.text()); } catch { return toast('That is not an Exposure backup.'); } if (db.list.length && !confirm(`Replace the ${db.list.length} saved here with the ${o.list.length} in this backup?`)) return; load(o); keep(); go('#/'); toast('Your backup is open.'); };

// The year for your tax adviser: one table and every invoice
const pack_ = async () => {
  const l = db.list.filter(i => i.x.no && i.x.made?.startsWith(year())).sort((a, b) => a.x.no.localeCompare(b.x.no)); if (!l.length) return toast(`There are no invoices from ${year()} yet.`);
  const cell = v => { v = String(v ?? ''); if (/^[=+@\t-]/.test(v) && !/^-?\d[\d,]*$/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"`; }, n = v => v.toFixed(2).replace('.', ',');
  const rows = [['Number', 'Date', 'Work done', 'Client', 'For', 'Before VAT', 'VAT %', 'VAT', 'Total', 'Currency', 'Paid on', 'Cancels'], ...l.map(({ x, paid }) => { const v = invoice(x), s = x.c ? -1 : 1; return [x.no, x.made, x.done, x.who, v.what, n(s * v.n.net), v.rate, n(s * v.n.tax), n(s * v.n.total), v.cur, paid, x.c ? x.ref : '']; })];
  try { const files = [[`Exposure ${year()}.csv`, '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n')]]; let miss = 0; for (const { x } of l) if (await canPdf(x)) files.push([fileName(x, x.who), await pdf(x)]); else miss++; const { zip } = await import('/zip.js'); download(`Exposure ${year()}.zip`, zip(files), 'application/zip'); if (miss) toast(`${miss} could not be saved as a PDF. Open and print them instead.`); } catch { toast('That did not work. Try again when you are online.'); }
};

// ---------- emails that chase for you. The only part that needs the server, and only once you turn it on ----------
let server = 0; const STOP = 'exposure-stop', stops = () => JSON.parse(localStorage.getItem(STOP) || '[]');
const api = async (path, method, body, key) => { const r = await fetch('/api/reminders' + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: body && JSON.stringify(body) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
const stopRem = i => { const { id, key } = i.rem; delete i.rem; localStorage.setItem(STOP, JSON.stringify([...stops(), [id, key]])); flush(); };
// Stops are kept until the server has heard them, so going offline never leaves an email running
const flush = async () => { for (const [id, key] of stops()) try { const r = await api('/' + id, 'DELETE', null, key); if (r.status < 500 && r.status !== 429) localStorage.setItem(STOP, JSON.stringify(stops().filter(q => q[0] !== id))); } catch { return; } };
const chase = i => {
  $('you').innerHTML = `<p>Email ${box('cmail')}</p><p>until ${esc(i.x.who)} pays.</p><p>Warn me at ${box('mine')}.</p>`; $('acts').innerHTML = act('start', 'Start the reminders', 'btn') + '<p class="note">Up to six emails, on day 7, 14, 28, 45, 62 and 82. You can stop them any time.</p>';
  $('you').querySelectorAll('.c').forEach(e => { edit(e, PH[e.dataset.k]); e.inputMode = 'email'; e.autocapitalize = 'off'; fill(e, e.dataset.k === 'mine' ? db.me.mail : client(i.x.who).mail); e.oninput = () => { if (!e.textContent.trim() && e.innerHTML) e.innerHTML = ''; e.classList.toggle('on', !!e.textContent.trim()); }; });
};
const start = async i => {
  if (busy) return; const [a, b] = $('you').querySelectorAll('.c'), va = a.textContent.trim(), vb = b.textContent.trim(); if (!mailOk(va)) return nope(a, va && 'That email has a typo in it.'); if (!mailOk(vb)) return nope(b, vb && 'That email has a typo in it.');
  busy = 1; try { const { k, who, me, amt, what, when, dest, no, due, was } = reminder(i.x), r = await api('', 'POST', { client: va, owner: vb, message: pack({ k, who, me, amt, what, when, dest, no, due, was }) }); if (!r.id) toast(r.error || 'That did not work. Try again in a bit.'); else { i.rem = { id: r.id, key: r.key, on: false, next: '' }; client(i.x.who).mail = va; db.me.mail = vb; keep(); cur_ = { i, mode: 'x' }; hide(); go('#/i/' + i.id); setTimeout(() => toast('Almost. Confirm it from your inbox.'), 60); } } catch { toast('You are offline. Try again when you are back.'); } busy = 0;
};
const sync = async () => { await flush(); let n = 0; for (const i of db.list.filter(i => i.rem)) try { const r = await api('/' + i.rem.id, 'GET', null, i.rem.key), was = JSON.stringify(i.rem); if (r.status === 404) delete i.rem; else if (r.status === 200) Object.assign(i.rem, { on: r.on, next: r.next || '' }); if (JSON.stringify(i.rem) !== was) n++; } catch { return; } if (n) { keep(); calmly(); } };
fetch('/api/ok').then(r => { if (r.ok && r.headers.get('content-type')?.includes('json')) { server = 1; calmly(); sync(); } }).catch(() => {});
addEventListener('online', sync); addEventListener('visibilitychange', () => { if (!document.hidden) { sync(); calmly(); } });

// ---------- which screen ----------
let at = null; const calmly = () => { if (!cur_ && (at === '' || at?.startsWith('i/'))) route(1); };
const route = quiet => {
  const h = location.hash.replace(/^#\/?/, ''), moved = h !== at; at = h; shut(); if (moved) { document.querySelector('.toast')?.remove(); all = 0; } $('details').hidden = !db.me.addr; form = null; document.body.dataset.at = h.split('/')[0] || 'home';
  if (h === 'new') compose(); else if (h === 'you') you(); else if (h === 'them') them(); else if (h === 'check') check(); else if (h === 'next') { history.replaceState(null, '', '#/new'); at = 'new'; if (db.draft?.who) { db.draft.step = '1'; onward(); } else compose(); } else if (h.startsWith('i/')) one(h.slice(2)); else home();
  if (moved && !quiet) { scrollTo(0, 0); if (!M.contains(document.activeElement)) M.focus({ preventScroll: true }); }
};
addEventListener('hashchange', () => { if (cur_) { document.body.classList.remove('sent'); $('them').inert = true; $('mine').inert = false; cur_ = null; } route(); });
addEventListener('storage', e => { if (e.key === 'exposure') { load(read()); calmly(); } });
addEventListener('resize', hold);
route(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

