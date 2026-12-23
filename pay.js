// What the person who owes money sees. The whole message comes out of the link.
import { full, unpack, unpackOld, payTo, payUrl, invoice, money, esc, T, pack } from './core.js?v=28a6e27a9b';
import { pdf, canPdf, fileName } from './pdf.js?v=28a6e27a9b';
import { $, write, enter, rain, dots, copy, toast, download } from './view.js?v=28a6e27a9b';

const line = (text, val, tail) => write($('you'), 'owes', text, val, tail);
const broken = () => { line('This link is broken. | Ask for a new one.', () => ''); $('note').textContent = 'Part of it probably got lost on the way.'; };

const start = () => {
  const h = location.hash.slice(1); $('bank').hidden = $('pdf').hidden = true;
  if (h.startsWith('old=')) {
    const o = unpackOld(h.slice(4)); if (!o) return broken();
    const url = `https://www.paypal.com/paypalme/${encodeURIComponent(o.id)}/${o.amt}`;
    line('Hey, | you owe me {amt} | in Exposure.', () => `<span class="c">${o.amt.toLocaleString('en-GB')}</span>`, `<a class="ok" id="pay" href="${url}" rel="noopener noreferrer" style="text-decoration:none"><span class="t">Pay me</span></a>`);
    $('note').textContent = `The money goes to paypal.me/${o.id}. Only pay people you know.`; return;
  }
  const x = unpack(h); if (!x) return broken();
  const v = invoice(x), to = payTo(x.dest), amt = money(v.due_, v.cur), quote = x.k === 'quote', val = k => `<span class="c${k === 'amt' ? '' : ' bare'}">${esc(x[k])}</span>`;
  document.title = quote ? `A quote from ${x.me}` : `${x.me} asks for ${amt}`;
  write($('you'), x.k, full(x.k).replace(/Send it to.*/, ''), val, `<button class="ok" id="pay"><span class="t">${T[x.k].go || 'Pay me'}</span>${dots}</button>${quote ? '' : `<span class="w">${to.id ? 'via PayPal.' : 'by transfer.'}</span>`}`);
  $('note').textContent = quote ? `Pressing yes opens an email to ${x.me}.` : `${amt} goes to ${to.text}. Only pay people you know.`;
  if (x.addr) { $('pdf').hidden = false; $('pdf').onclick = async () => { try { await canPdf(x) ? download(fileName(x, x.me), await pdf(x), 'application/pdf') : (location.href = '/paper/#' + pack(x)); } catch { toast('That did not work. Try again in a bit.'); } }; }
  if (x.c) { document.title = `Cancelled: invoice ${x.ref}`; write($('you'), 'owes', 'Hey {who}, | please forget invoice {ref}. | It is cancelled. | {me}', val, ''); $('note').textContent = ''; return enter($('you')); }
  $('pay').onclick = e => {
    const r = e.currentTarget.getBoundingClientRect(), thanks = mid => { write($('you'), x.k, `Hey {who}, | ${mid} | Thank you, | {me}`, k => k === 'amt' ? `<span class="c on">${esc(amt)}</span>` : val(k), '<span class="w">🤑</span>'); enter($('you')); };
    if (quote) { location.href = `mailto:${encodeURIComponent(x.mail || '')}?subject=${encodeURIComponent('Yes to ' + x.what)}&body=${encodeURIComponent(`Hey ${x.me},\n\nyes to ${x.amt} for ${x.what}. Please start.\n\n${x.who}`)}`; thanks('that is a yes to {amt}.'); $('note').textContent = 'Your yes is ready in your email app. Press send there.'; return; }
    if (to.id) {
      const url = payUrl(to.id, v.due_, v.cur); open(url, '_blank', 'noopener,noreferrer'); thanks('PayPal has {amt} | ready for you.'); rain(r);
      $('note').innerHTML = `Nothing opened? <a href="${esc(url)}" rel="noopener noreferrer" style="color:inherit;font-weight:700">Go to PayPal</a>`; return;
    }
    thanks('here is where | to send {amt}.');
    const rows = [['Name', x.me], ['IBAN', to.text, to.iban], ['Amount', amt, String(v.due_)], ['Reference', x.no || x.what]];
    $('bank').innerHTML = rows.map(([l, t], i) => `<div><dt>${l}</dt><dd>${esc(t)}</dd><button class="lk" data-i="${i}"><u>Copy</u></button></div>`).join(''); $('bank').hidden = false;
    $('bank').onclick = async b => { const i = b.target.closest('[data-i]')?.dataset.i; if (i && await copy(rows[i][2] || rows[i][1])) toast('Copied'); };
    $('note').textContent = 'Copy these into your banking app.'; $('bank').scrollIntoView({ block: 'nearest' });
  };
  enter($('you'));
};
addEventListener('hashchange', start);
const old = location.pathname.match(/\/pay\/(.+?)\/?$/);
if (old && old[1] !== 'index.html') history.replaceState(null, '', '/pay/#old=' + old[1]);
start();
