// Draws a message. Every blank ends its line, so typing never moves another word.
import { T, esc } from './core.js?v=fd4070672a';
export const $ = i => document.getElementById(i);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const wait = t => new Promise(r => setTimeout(r, t));
export const dots = '<svg class="d" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><circle cx="2.5" cy="10" r="2.5"/><circle cx="10" cy="10" r="2.5"/><circle cx="17.5" cy="10" r="2.5"/></svg>';
const word = t => `<span class="w">${esc(t)}</span>`;
const blankEnd = (t, blank) => { const m = t.match(/^\{(\w+)\}(.*)$/); return `<span class="nb">${blank(m[1])}${m[2] ? word(m[2]) : ''}</span>`; };
export const write = (e, k, text, blank, tail = '', verb = word(T[k].v)) => {
  const L = text.split(' | ').map(l => l.split(' ').filter(Boolean)); e.style.setProperty('--n', L.length);
  e.innerHTML = L.map((l, i) => {
    const end = i === L.length - 1, b = l.at(-1)?.[0] === '{' ? l.pop() : '', long = l.join(' ').replace('#v#', T[k].v).length > 5, o = []; let t = [];
    const flush = () => { if (t.length) o.push(word(t.join(' '))); t = []; };
    for (const w of l) if (w === '#v#') { flush(); o.push(verb); } else t.push(w); flush();
    return `<div class="ln${b && long ? ' far' : ''}${end ? ' last' : ''}">${o.length ? `<span class="lead">${o.join(' ')}</span> ` : ''}${b ? blankEnd(b, blank) : ''}${end ? ' ' + tail : ''}</div>`;
  }).join('');
};
export const flow = (text, k, x) => text.replace('#v#', T[k].v).split(' ').map(w => { const m = w.match(/^\{(\w+)\}(.*)$/); return m ? `<span class="nb"><span class="c on">${esc(x[m[1]])}</span>${m[2]}</span>` : esc(w); }).join(' ');
export const enter = root => { if (!calm) root.querySelectorAll('.w,.c,.ok').forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(.28em)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 16, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })); };
export const rain = r => {
  if (calm) return;
  for (let i = 0; i < 16; i++) {
    const e = document.createElement('span'); e.className = 'fly'; e.textContent = ['🤑', '💸', '💰', '👍'][i % 4]; document.body.append(e);
    const x = r.x + r.width / 2 - 30, y = r.y, dx = (Math.random() - .5) * innerWidth * .9, up = innerHeight * (.25 + Math.random() * .5);
    e.animate([{ transform: `translate(${x}px,${y}px) scale(.3)` }, { transform: `translate(${x + dx * .6}px,${y - up}px) rotate(${dx / 12}deg)`, offset: .45, easing: 'ease-in' }, { transform: `translate(${x + dx}px,${innerHeight + 90}px) rotate(${dx / 5}deg)` }], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => e.remove();
  }
};
export const toast = t => { document.querySelector('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 3200); };
export const copy = async (t, html) => { try { if (html && navigator.clipboard.write && window.ClipboardItem) try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([t], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]); return true; } catch {} await navigator.clipboard.writeText(t); return true; } catch { prompt('Copy this', t); return false; } };
export const download = (name, data, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };

// ---------- blanks you can type in ----------
export const edit = (e, label, many) => { e.setAttribute('contenteditable', 'plaintext-only'); if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true'; e.setAttribute('role', 'textbox'); if (many) e.setAttribute('aria-multiline', 'true'); e.setAttribute('aria-label', label); e.spellcheck = false; e.setAttribute('enterkeyhint', many ? 'enter' : 'next'); };
export const fill = (e, v) => { e.textContent = v || ''; e.classList.toggle('on', !!v); };
export const end = e => { e.focus({ preventScroll: true }); const r = getSelection(); r.selectAllChildren(e); if (e.textContent) r.collapseToEnd(); };
export const nope = (e, why) => { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); if (why) toast(why); end(e); };
export const mailOk = v => /^[^\s@<>",;:]+@[^\s@<>",;:]+\.[a-z]{2,}$/i.test(v || '');
document.addEventListener('paste', e => { const t = e.target; if (t.isContentEditable) { e.preventDefault(); const v = e.clipboardData.getData('text'); document.execCommand('insertText', false, t.getAttribute?.('aria-multiline') ? v : v.replace(/\s+/g, ' ')); } });

// What to put in "PayPal or IBAN". Shows beside the blank while it is hovered or in use, and goes once it is right
export const payHint = (root, done) => {
  let h = null, e = null, t = 0; const drop = () => { clearTimeout(t); h?.remove(); e?.removeAttribute('aria-describedby'); h = e = null; }, later = () => { clearTimeout(t); t = setTimeout(() => { if (e && document.activeElement !== e && !h?.contains(document.activeElement)) drop(); }, 260); };
  const open = b => {
    clearTimeout(t); if (done(b)) return drop(); if (e === b && h?.isConnected) return; drop(); e = b; h = document.createElement('div'); h.className = 'hint'; h.id = 'hint';
    h.innerHTML = '<p><b>PayPal</b>paypal.me/yourname<a href="https://www.paypal.com/paypalme/" target="_blank" rel="noopener noreferrer"><u>Get your PayPal link</u></a></p><p><b>IBAN</b>DE12 3456 7890 1234 5678 90<small>It’s in your banking app.</small></p>';
    b.closest('.say').append(h); b.setAttribute('aria-describedby', 'hint'); h.onmousedown = v => v.preventDefault(); h.onclick = v => v.stopPropagation(); h.onpointerenter = () => clearTimeout(t); h.onpointerleave = later; place();
  };
  const place = () => {
    if (!h) return; const r = e.getBoundingClientRect(), o = h.offsetParent.getBoundingClientRect(), w = h.offsetWidth, k = h.offsetHeight, W = document.documentElement.clientWidth, floor = Math.min(innerHeight - 8, ($('radio')?.getBoundingClientRect().top || innerHeight) - 10), edge = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--g')) || 0, gap = 14;
    const side = r.right + r.height * .4 + w <= W - Math.max(16, edge), low = r.bottom + gap + k <= floor, x = side ? r.right + r.height * .4 : Math.max(16, Math.min(r.left, W - w - 16)), y = side ? Math.min(r.top + r.height / 2 - k / 2, floor - k) : low ? r.bottom + gap : r.top - gap - k; h.style.left = x - o.left + 'px'; h.style.top = y - o.top + 'px';
  };
  const mine = v => { const b = v.target.closest?.('[data-k=dest]'); return b?.isContentEditable ? b : null; };
  root.addEventListener('focusin', v => { const b = mine(v); if (b) open(b); else if (!h?.contains(v.target)) drop(); }); root.addEventListener('focusout', later);
  root.addEventListener('pointerover', v => { const b = v.pointerType === 'mouse' && mine(v); if (b) open(b); }); root.addEventListener('pointerout', v => { if (mine(v)) later(); });
  root.addEventListener('input', v => { const b = mine(v); if (b) open(b); }); addEventListener('keydown', v => { if (v.key === 'Escape') drop(); }); addEventListener('resize', place);
};

// ---------- getting it as an app ----------
let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => { ask = null; toast(`It is on your ${phone ? 'phone' : 'computer'} now.`); });
const UA = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(UA) || (/macintosh/i.test(UA) && navigator.maxTouchPoints > 1), phone = ios || /android/i.test(UA), safari = /^((?!chrome|chromium|android|crios|fxios|edg).)*safari/i.test(UA);
export const inApp = () => matchMedia('(display-mode:standalone)').matches || !!navigator.standalone;
// Safari keeps an installed app apart from the browser, so invoices do not come along by themselves
export const apart = ios || safari;
// Returns how to do it by hand when the browser does not let a button do it
export const install = async () => { if (ask) { const a = ask; ask = null; a.prompt(); await a.userChoice; return ''; } return ios ? 'Tap Share, then Add to Home Screen.' : phone ? 'Open the browser menu, then Add to Home screen.' : safari ? 'In the menu bar, choose File, then Add to Dock.' : /firefox/i.test(UA) ? 'Open this page in Chrome, Edge or Safari to install it.' : 'Press the install icon in the address bar.'; };
