// The money radio, on every page except the one a client pays on. YouTube is only loaded once you press play
import { $, toast } from '/view.js?v=fd4070672a';
const SONGS = [['ukW82Ico4U0', 'Bitch Better Have My Money', 'Rihanna'], ['4yNQ7_7I5aE', 'C.R.E.A.M.', 'Wu-Tang Clan'], ['0R8ous7j13o', 'Fuck You Pay Me', 'Killer Mike'], ['ETxmCCsMoD0', 'Money, Money, Money', 'ABBA'], ['d_vPJjqWxZM', '9 to 5', 'Dolly Parton'], ['N8EkGUm9q_A', 'She Works Hard for the Money', 'Donna Summer'], ['WwHz8l68xo8', 'Bills, Bills, Bills', 'Destiny’s Child'], ['ewRjZoRtu0Y', 'Paper Planes', 'M.I.A.'], ['di60NYGu03Y', 'Opportunities', 'Pet Shop Boys'], ['GvQmDIcd4SU', 'Money (That’s What I Want)', 'Barrett Strong'], ['zUOh09GoQgk', 'Money', 'Cardi B'], ['7KlxInHeH5Q', 'For the Love of Money', 'The O’Jays'], ['pt8VYOfr8To', 'Work Bitch', 'Britney Spears'], ['-0kcet4aPpQ', 'Money', 'Pink Floyd']], YT = 'https://www.youtube-nocookie.com', KEY = 'exposure-radio';
// Where the music was, so it goes on from page to page. Gone when the tab closes
const saved = () => { try { const o = JSON.parse(sessionStorage.getItem(KEY)); return SONGS[o?.n] ? o : {}; } catch { return {}; } }, last = saved();
// A visit opens on a different song every time. Inside a visit the song stays, playing or not
const inside = document.referrer.startsWith(location.origin + '/') && performance.getEntriesByType('navigation')[0]?.type !== 'reload', stays = last.on || (inside && 'n' in last);
const fresh = () => { const l = SONGS.map((_, i) => i).filter(i => i !== last.n); return l[Math.floor(Math.random() * l.length)]; };
const radio = { n: stays ? last.n : fresh(), on: 0, f: null, bad: 0, t: stays ? last.t || 0 : 0 }, keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ n: radio.n, on: radio.on, t: Math.floor(radio.t) })); } catch {} };
document.body.insertAdjacentHTML('beforeend', `<div class="radio" id="radio"><button id="play"><span class="wave" aria-hidden="true">${[38, 64, 100, 52, 82, 44, 92, 60, 34].map((v, i) => `<i style="--v:${v / 100};--t:${(.62 + i * 37 % 50 / 100).toFixed(2)}s;--d:-${(i * 53 % 90 / 100).toFixed(2)}s"></i>`).join('')}</span><span class="now" id="now">${SONGS.map(([, t, a]) => `<span><b>${t}</b><small>${a}</small></span>`).join('')}</span></button><button id="mix" aria-label="Shuffle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.500h3.200c1.700 0 3.200.9 4.100 2.300l3.400 6.400a4.700 4.700 0 0 0 4.100 2.300H21M3 17.500h3.200c1.700 0 3.200-.9 4.100-2.300M13.700 8.800a4.700 4.700 0 0 1 4.100-2.300H21M18.200 3.500l3 3-3 3M18.200 14.500l3 3-3 3"/></svg></button></div><div class="tube" id="tube" aria-hidden="true"></div>`);
// all names lie on top of each other, so the pill keeps its width
const tell = (func, ...args) => radio.f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 1, channel: 'widget' }), YT);
const dial = () => { $('radio').classList.toggle('on', !!radio.on); [...$('now').children].forEach((e, i) => e.classList.toggle('is', i === radio.n)); const [, t, a] = SONGS[radio.n]; $('play').setAttribute('aria-label', `${radio.on ? 'Pause' : 'Play'} ${t} by ${a}`); };
const tune = (n, from = 0) => {
  radio.n = n; radio.on = 1; radio.t = from; const id = SONGS[n][0];
  if (radio.f) tell('loadVideoById', id); else { const f = radio.f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'Money radio'; f.tabIndex = -1; f.src = `${YT}/embed/${id}?enablejsapi=1&autoplay=1&playsinline=1&controls=0&rel=0${from ? `&start=${from}` : ''}&origin=${encodeURIComponent(location.origin)}`; f.onload = () => f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT); $('tube').append(f); }
  dial(); keep();
};
const hush = () => { radio.on = 0; tell('pauseVideo'); dial(); keep(); };
// Shuffled, and every song comes round before one repeats
let bag = []; const other = () => { if (!bag.length) { bag = SONGS.map((_, i) => i).filter(i => i !== radio.n); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); };
addEventListener('message', e => {
  if (e.origin !== YT || e.source !== radio.f?.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
  if (d.info?.currentTime) radio.t = d.info.currentTime; const st = d.event === 'onStateChange' ? d.info : d.info?.playerState;
  if (st === 1) { radio.on = 1; radio.bad = 0; dial(); } else if (st === 2 && radio.on && radio.last === 1) { radio.on = 0; dial(); } else if (st === 0 && radio.on && radio.last !== 0) tune(other());
  if (st !== undefined) radio.last = st;
  if (d.event === 'onError' && radio.on) { if (++radio.bad < 4) tune(other()); else { hush(); toast('YouTube will not play here right now.'); } }
});
$('play').onclick = () => { if (radio.on) hush(); else if (radio.f) { radio.on = 1; tell('playVideo'); dial(); } else tune(radio.n, Math.floor(radio.t)); };
$('mix').onclick = () => tune(other());
// A browser may not let a new page start with sound. Then the song waits where it was
const resume = () => { tune(radio.n, Math.floor(radio.t)); setTimeout(() => { if (radio.on && radio.last !== 1 && radio.last !== 3) { radio.on = 0; dial(); keep(); } }, 8000); };
addEventListener('pagehide', keep);
// Going back can bring up an old copy of a page, so it catches up first
addEventListener('pageshow', e => { if (!e.persisted) return; const o = saved(); radio.f?.remove(); Object.assign(radio, { f: null, last: undefined, on: 0, n: o.n ?? radio.n, t: o.t || 0 }); dial(); if (o.on) resume(); });
dial(); if (last.on) resume(); else keep();
