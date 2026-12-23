import { unpack, invoice, esc } from './core.js?v=24fa61926a';
const x = unpack(location.hash.slice(1)), p = document.getElementById('p');
if (!x) p.textContent = 'This invoice link is broken.';
else {
  const v = invoice(x), w = v.w, d = (l, t) => t ? `<div><small>${l}</small>${t}</div>` : '';
  document.documentElement.lang = x.lang || 'en'; document.title = `${v.title} ${v.no}`;
  p.innerHTML = `<h1>${v.title}<span>${esc(v.no)}</span></h1><section>${d(w.from, `<b>${esc(v.me)}</b>\n${esc(v.addr)}${v.tax ? `\n${w.tax} ${esc(v.tax)}` : ''}`)}${d(w.to, `<b>${esc(v.who)}</b>\n${esc(v.caddr)}${v.ctax ? `\n${w.ctax} ${esc(v.ctax)}` : ''}`)}</section><section>${d(w.made, esc(v.made))}${d(w.done, esc(v.done))}${d(w.due, esc(v.due))}${d(w.cref, esc(v.cref))}</section><section>${d(w.what, `<b>${esc(v.what)}</b>`)}</section>${v.rate ? `<section>${d(w.net, v.net)}${d(`${w.vat} ${v.rate}%`, v.tax_)}</section>` : ''}<section class="t"><b>${w.total}</b><i>${v.total}</i></section><p>${v.note}</p>${v.quote || x.c ? '' : `<section>${d(w.pay, `<b>${esc(v.me)}</b>\n${esc(v.pay)}`)}${d(w.ref, esc(v.no))}</section>`}`;
}
document.getElementById('b').onclick = () => print();
