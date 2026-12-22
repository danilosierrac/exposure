// The app. What you type stays in this browser, see store.js
import { T, LATE, full, lateWords, num, cur, money, iso, plus, say, date, payTo, tidy as tidyAs, invoice, esc } from '/core.js';
import { $, calm, wait, dots, write, enter, rain, toast, edit, fill, end, nope, inApp, install } from '/view.js';
import { db, read, load, save } from '/store.js';

const KA = Object.keys(T), K = KA.slice(0, 5), today = () => iso(new Date());
const L={who:'Who owes me',amt:'Amount',what:'Work',when:'Date',time:'How long'},P={who:'“client”',amt:'€ amount',what:'the work',when:'date',time:'how long',me:'my name',dest:'PayPal or IBAN',mail:'their email',addr:'Your address',tax:'Your tax number',caddr:'Their address'};
const EX={owes:['Hotel Miragem','1600','a lobby mural','14'],half:['Verlag Lindgrün','2400','twelve book covers'],quote:['Kollektiv Nord','1500','a portrait day','friday'],late:['Studio Quarz','950','a logo animation','14'],expo:['Festival Halbinsel','800','a poster'],more:['Studio Quarz','350','the logo animation','14'],kill:['Festival Halbinsel','600','the poster'],use:['Hotel Miragem','400','the lobby mural','','one year'],rush:['Radio Umlaut','900','a jingle','tomorrow'],idea:['Verlag Lindgrün','500','a book cover']};
const ex=k=>{const[who,amt,what,when='',time='']=EX[k];return{who,amt,what,when,time}};

// s is what is on screen, db is what is saved. mode: '' writing, 'send' looking at a new message, 'rem' at a reminder
const radio = { n: 0, on: 0, f: null, bad: 0 };
const s = { late: 14, st: {}, k: 'owes', x: { me: db.me.me, dest: db.me.dest }, mode: '', cur: null, ex: 0, pk: 'owes', white: 0, shape: 'post', pf: { amt: '€950', what: 'a logo animation', when: 'March' }, a: { mail: '', mine: db.me.mail || '' }, row: null };
const tidy = (k, v, q = s.k) => tidyAs(k, v, q);
const words=(t,blank)=>t.trim().split(' ').map(w=>{if(w==='|')return'<br>';const m=w.match(/^\{(\w+)\}(.*)$/);if(m)return`<span class="nb">${blank(m[1])}${m[2]?`<span class="w">${m[2]}</span>`:''}</span>`;return`<span class="w">${esc(w)}</span>`}).join(' ');

const chip = k => `<span class="c" data-k="${k}" data-p="${k === 'when' && s.k === 'late' ? 'date' : P[k]}"></span>`;
// ---------- writing ----------
const blanks = () => [...$('say').querySelectorAll('.c')];
const draw = () => {
  write($('say'), s.k, full(s.k), chip, `<button class="ok" id="go" ><span class="t">Next</span>${dots}</button>`, `<button class="v w" id="verb" aria-haspopup="menu" aria-expanded="false">${T[s.k].v}</button>`);
  blanks().forEach(e => { edit(e, L[e.dataset.k] || P[e.dataset.k]); fill(e, s.x[e.dataset.k]); }); state(); enter($('say'));
};
const good = e => { const k = e.dataset.k, v = e.textContent.trim(); return k === 'amt' ? num(v) > 0 : k === 'dest' ? !!payTo(tidy('dest', v)) && (s.ex || !/\/yourname$/i.test(tidy('dest', v))) : !!v; };
const missing = () => blanks().find(e => !good(e));
let told = 0;
const state = () => { $('go').setAttribute('aria-disabled', !!missing()); $('fresh').hidden = !['who', 'amt', 'what', 'when', 'time'].some(k => s.x[k]); if (told) retell(); };
const clear = () => { s.x = { me: db.me.me, dest: db.me.dest }; s.cur = null; s.ex = 0; };
const took = e => { const v = e.textContent.replace(/\s+/g, ' ').trim(); if (!v && e.innerHTML) e.innerHTML = ''; s.x[e.dataset.k] = v; e.classList.toggle('on', !!v); state(); };
const neat = e => { const v = tidy(e.dataset.k, e.textContent); if (v !== e.textContent) { e.textContent = v; took(e); } };
$('say').addEventListener('input', e => { if (e.target.dataset.k) { if (e.isTrusted) s.ex = 0; took(e.target); } });
$('say').addEventListener('focusout', e => e.target.dataset.k && neat(e.target));
document.addEventListener('keydown', e => {
  const t = e.target; if (e.key === 'Escape') { if ($('menu')) shut(1); else if (s.mode) home(); }
  if (e.key === 'Enter' && t.isContentEditable && !t.getAttribute('aria-multiline') && !e.isComposing) { e.preventDefault(); if (!$('say').contains(t)) return t.blur(); t.blur(); const m = missing(); m ? (m === t ? nope(m, why(m)) : end(m)) : send(); }
  if ($('menu') && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); const a = [...$('menu').children], i = a.indexOf(document.activeElement); a[(i + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length].focus(); }
});
const why = e => e.dataset.k === 'dest' && e.textContent.trim() ? (/yourname$/i.test(e.textContent) ? 'That is the example. Put your own PayPal name here.' : /^[a-z]{2}\d\d/i.test(e.textContent.trim()) ? 'That IBAN has a typo in it.' : 'Use your paypal.me name or your IBAN.') : e.dataset.k === 'amt' && e.textContent.trim() ? 'Put an amount here, like €500.' : '';

// Verb menu
const shut=f=>{$('menu')?.remove();$('verb')?.setAttribute('aria-expanded',false);if(f)$('verb').focus()};
const menu=()=>{const v=$('verb'),m=document.createElement('div');m.className='menu';m.id='menu';m.setAttribute('role','menu');m.innerHTML=K.map(k=>`<button role="menuitem" data-v="${k}">${T[k].v}</button>`).join('')+'<button role="menuitem" data-more>something else</button>';$('say').append(m);
 m.style.top=v.offsetTop+v.offsetHeight+10+'px';m.style.left=Math.max(4,Math.min(v.offsetLeft,$('say').clientWidth-m.offsetWidth-12))+'px';v.setAttribute('aria-expanded',true);m.children[Math.max(0,K.indexOf(s.k))].focus({preventScroll:true});m.onpointermove=e=>e.target.closest('button')?.focus({preventScroll:true})};
document.addEventListener('click',e=>{const v=e.target.closest('#verb'),i=e.target.closest('[data-v]');if(e.target.closest('[data-more]')){shut();return go2('all')}if(i){s.k=i.dataset.v;shut();draw();const m=missing();m?end(m):$('verb').focus()}else if(v&&!$('menu'))menu();else shut();if(e.target.closest('#go'))send()});


// ---------- one invoice ----------
// The day it was or will be due. Messages without a date are due when they are sent
const dueDay = x => date(x.due || (['owes', 'more', 'late'].includes(x.k) && x.when) || x.made || today(), x.k === 'late') || new Date();
const daysLate = x => Math.floor((plus(0) - plus(0, dueDay(x))) / 864e5 + .01);
const totalOf = x => invoice(x).due_;
const amtOf = x => money(totalOf(x), cur(x.amt));
const reminder = x => ({ ...x, k: 'late', was: x.was || x.k, amt: amtOf(x), when: say(dueDay(x)), due: iso(dueDay(x)) });


// The button floods the page and shows what they get
let busy = 0;
const flood = b => { const r = b.getBoundingClientRect(), at = (v, m) => Math.max(0, Math.min(m, v)) + 'px'; $('them').style.setProperty('--x', at(r.x + r.width / 2, innerWidth)); $('them').style.setProperty('--y', at(r.y + r.height / 2, innerHeight)); };
const send = async () => {
  if (busy) return; blanks().forEach(neat); const m = missing(); if (m) return nope(m, why(m));
  busy = 1; const b = $('go'); b.classList.add('busy'); await wait(calm ? 0 : 600); b.classList.remove('busy'); busy = 0;
  if (!s.ex) { db.draft = { k: s.k, who: s.x.who, me: s.x.me, raw: s.x.amt, what: s.x.what, dest: s.x.dest, when: s.x.when || '', time: s.x.time || '', step: '1' }; if (!save()) return toast('This browser is not saving anything, so the invoice would get lost.'); location.href = '/app/#/next'; return; }
  const x = { k: s.k, who: s.x.who, me: s.x.me, amt: s.x.amt, what: s.x.what, dest: s.x.dest }; for (const f of ['when', 'time']) if (full(s.k).includes(`{${f}}`)) x[f] = s.x[f]; if (['owes', 'more', 'late'].includes(s.k)) { const d = date(x.when, s.k === 'late'); if (d) x.due = iso(d); } s.cur = { id: 'example', x };
  flood(b); open('send');
};
const shown = () => s.mode === 'rem' ? reminder(s.cur.x) : s.cur.x;
const open = mode => { document.querySelector('.toast')?.remove(); s.mode = mode; s.done = 0; show(); $('them').scrollTop = 0; enter($('you')); $('back').focus({ preventScroll: true }); };
const show = () => {
  document.body.classList.toggle('sent', !!s.mode); $('them').inert = !s.mode; $('mine').inert = !!s.mode; if (!s.mode) return;
  const x = shown(), to = payTo(x.dest), quote = x.k === 'quote', val = k => `<span class="c${k === 'amt' ? '' : ' bare'}">${esc(x[k] || '')}</span>`;
  write($('you'), x.k, full(x.k).replace(/Send it to.*/, ''), val, `<button class="ok" id="pay"><span class="t">${T[x.k].go || 'Pay me'}</span>${dots}</button>${quote ? '' : `<span class="w">${to.id ? 'via PayPal.' : 'by transfer.'}</span>`}`);
  $('note').textContent = 'An example.';
};
$('you').onclick = async e => {
  const b = e.target.closest('#pay'); if (!b || busy) return; const x = shown(), to = payTo(x.dest);
  busy = 1; const r = b.getBoundingClientRect(); b.classList.add('busy'); await wait(calm ? 0 : 850); busy = 0; s.done = 1;
  write($('you'), x.k, x.k === 'quote' ? 'Hey {who}, | thank you for saying yes. | I start now. | Love, {me}' : `Hey {who}, | thank you for ${x.k === 'half' ? 'half of ' : ''}{amt}. | That wasn’t so hard. | Love, {me}`, k => `<span class="c${k === 'amt' ? ' on' : ' bare'}">${esc(x[k])}</span>`, '<span class="w">🤑</span>'); enter($('you')); if (x.k !== 'quote') rain(r); $('back').focus({ preventScroll: true });
};
const home = () => { const rem = s.mode === 'rem', ex = s.ex; s.mode = ''; if (rem || ex) { clear(); s.k = 'owes'; draw(); } show(); if (rem) return $('list').scrollIntoView(); const m = missing() || blanks()[0]; if (m) end(m); };
$('back').onclick = home;
$('fresh').onclick = () => { clear(); draw(); end(missing() || blanks()[0]); };

// ---------- the list ----------
const M = (id, k, who, amt, what, due, paid = '') => ({ id, x: { k, who, me: 'Noor', amt, what, due: iso(plus(due)), when: say(plus(due)), dest: 'paypal.me/yourname', made: iso(plus(due - 14)) }, paid });
const MADE_UP = [M('sample1', 'owes', 'Hotel Miragem', '€1,600', 'a lobby mural', -14), M('sample2', 'owes', 'Kollektiv Nord', '€1,500', 'a portrait day', 12), M('sample3', 'owes', 'Studio Quarz', '€950', 'a logo animation', -20, today())]; s.row = 'sample1';
const items = () => MADE_UP;
const status = i => { const d = daysLate(i.x), q = i.x.k === 'quote'; return i.paid ? `Paid on ${say(date(i.paid))}.` : q ? 'A quote, so nothing is owed yet.' : (d > 0 ? `${d} day${d > 1 ? 's' : ''} late.` : d === 0 ? 'Due today.' : `Due ${say(dueDay(i.x))}.`); };
const rows = () => {
  const t = {}; items().filter(i => !i.paid && i.x.k !== 'quote').forEach(i => { const c = cur(i.x.amt); t[c] = (t[c] || 0) + totalOf(i.x); });
  const o = Object.entries(t).map(([c, v]) => money(v, c)).join(' and ');
  $('sum').innerHTML = o ? `They owe you <span class="c" style="cursor:default">${o}</span>.` : 'Everyone has paid you. Suspicious.';
  $('rows').innerHTML = items().map(i => { const q = i.x.k === 'quote', on = s.row === i.id; return `<div class="item" data-id="${i.id}"><button class="row" aria-expanded="${on}"><span>${esc(i.x.who)}</span><span class="what">${esc(i.x.what)}</span><span class="c${i.paid ? ' on' : ''}">${esc(amtOf(i.x))}</span></button>${on ? `<div class="do"><span class="lk" style="display:inline-flex;align-items:center;font-weight:500">${status(i)}</span>${q ? '<button class="lk" data-do="bill"><u>They said yes</u></button>' : `<button class="lk" data-do="paid"><u>${i.paid ? 'Not paid after all' : 'They paid'}</u></button>`}${i.paid && i.x.k === 'half' ? '<button class="lk" data-do="rest"><u>Bill the other half</u></button>' : ''}${i.paid || q ? '' : '<button class="lk" data-do="rem"><u>Remind them</u></button>'}<button class="lk" data-do="open"><u>Open it</u></button></div>` : ''}</div>`; }).join('');
};
$('rows').onclick = e => {
  const el = e.target.closest('.item'); if (!el) return; const id = el.dataset.id, i = items().find(i => i.id === id), act = e.target.closest('[data-do]')?.dataset.do, back = q => $('rows').querySelector(`[data-id="${id}"] ${q}`)?.focus();
  if (!act) { if (e.target.closest('.row')) { s.row = s.row === id ? null : id; rows(); back('.row'); } return; }
  if (act === 'paid') { const r = e.target.getBoundingClientRect(); i.paid = i.paid ? '' : today(); if (i.paid) rain(r); rows(); back('[data-do=paid]'); }
  if (act === 'open' || act === 'rem') { run++; s.cur = i; s.ex = 1; flood(e.target); if (act === 'open') { s.k = i.x.k; s.x = { ...i.x }; draw(); } open(act === 'open' ? 'send' : 'rem'); }
};
addEventListener('storage', e => { if (e.key === 'exposure') { load(read()); mineToo(); } });
// People who already have invoices get a way in
const mineToo = () => { const has = db.list.length > 0; $('mineapp').hidden = !has; $('getapp').hidden = has || inApp(); if (has) $('how').hidden = true; for (const e of document.querySelectorAll('[data-app]')) e.hidden = !db.list.length; };

const toTool = () => scrollTo({ top: $('hero').offsetHeight - innerHeight, behavior: calm ? 'auto' : 'smooth' });
$('cover').onclick = e => { if (e.target.closest('a')) return; toTool(); setTimeout(() => end(missing() || blanks()[0]), calm ? 0 : 750); };
const go2 = i => $(i).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
$('up').onclick = () => { toTool(); end(missing() || blanks()[0]); };

// The ten sentences, from both sides
const flat=(t,v,on,vb)=>words(t.replace('#v#','{v}'),k=>k==='v'?`<span class="w" style="white-space:normal">${vb}</span>`:on(k)?`<span class="c${on(k)>1?' on':''}" >${esc(v[k])}</span>`:`<span class="w" style="white-space:normal">${esc(v[k])}</span>`);
// One story: what you typed runs through every section, and until then it is Noor and the hotel
const story = () => { const typed = s.ex ? {} : s.x, last = owed()[0]?.x || {}, e = ex('owes'); return Object.fromEntries(['who', 'amt', 'what'].map(k => [k, typed[k] || last[k] || e[k]]).map(([k, v]) => [k, tidy(k, v, 'owes')])); };
const USE = { idea: 'to pitch.', quote: 'what you quoted.', half: 'before you start.', rush: 'for the rush.', more: 'for one more round.', kill: 'for a cancelled job.', use: 'when they use it again.', expo: 'in money.' }, UK = Object.keys(USE); s.pk = UK[0];
$('show').innerHTML = UK.map(k => `<button data-pk="${k}">${USE[k]}</button>`).join('');
$('stack').innerHTML = UK.map(k => `<div class="panel fp" data-pk="${k}"><p class="bigm"></p></div>`).join('');
const book = () => { const w = story().who; for (const p of $('stack').children) { const k = p.dataset.pk, t = T[k], v = {}, e = { ...ex(k), who: w }; for (const i in e) v[i] = e[i] && tidy(i, e[i], k); p.firstElementChild.innerHTML = flat('Hey {who}, | ' + t.a.replace(/^You/, 'you'), v, () => 2, t.v); } mark(); };
const mark = () => { for (const b of $('show').children) b.setAttribute('aria-pressed', b.dataset.pk === s.pk); };
const step = () => { const mid = innerHeight * .5; let k = UK[0]; for (const p of $('stack').children) if (p.getBoundingClientRect().top < mid) k = p.dataset.pk; if (k !== s.pk) { s.pk = k; mark(); } };
const reach = k => { const r = $('stack').querySelector(`[data-pk=${k}]`).getBoundingClientRect(); scrollTo({ top: scrollY + r.y + r.height / 2 - innerHeight / 2, behavior: calm ? 'auto' : 'smooth' }); };
$('show').onclick = e => { const b = e.target.closest('[data-pk]'); if (b) reach(b.dataset.pk); };
const useIt=k=>{s.k=k;s.cur=null;if(s.ex)clear();draw();$('up').onclick()};$('use').onclick=()=>useIt(s.pk);


// How late is it. The words and the weight follow the days
// The axis: one mark a day, a longer one every ten, starting where the circle can reach
$('ax').innerHTML = Array.from({ length: 91 }, (_, d) => `<s class="${d % 10 ? d % 5 ? '' : 'five' : 'ten'}" style="left:${d / .9}%">${d % 10 ? '' : `<em>${d ? d : 'Due'}</em>`}</s>`).join('');
const lateness = () => {
  const d = s.late, w = lateWords(d), e = $('sl'), o = story();
  $('lt').innerHTML = flat(`Hey {who}, | ${w.replace(/ /g, ' ')} | You #v# {amt} | for {what}, | ${d ? 'since' : 'due'} {when}.`, { ...o, when: d ? say(plus(-d)) : 'today' }, () => 2, 'still owe me').replace(/<br>/, '<br><span class="cry">').replace(/(<span class="cry">.*?)<br>/, '$1</span><br>');
  e.style.setProperty('--v', d / 90); e.querySelector('b').textContent = d ? `${d} day${d > 1 ? 's' : ''} late` : 'Due today'; [...$('ax').children].forEach((t, n) => t.classList.toggle('on', n <= d)); e.setAttribute('aria-valuenow', d); e.setAttribute('aria-valuetext', d + ' days late, ' + w);
};
{const e=$('sl');let on=0;const set=v=>{const r=e.getBoundingClientRect();s.late=Math.round(Math.max(0,Math.min(1,(v.clientX-r.x-e.querySelector('b').offsetWidth/2)/(r.width-e.querySelector('b').offsetWidth)))*90);lateness()};
 e.onpointerdown=v=>{on=1;e.setPointerCapture(v.pointerId);set(v)};e.onpointermove=v=>on&&set(v);e.onpointerup=e.onpointercancel=()=>on=0;
 e.onkeydown=v=>{const d={ArrowRight:3,ArrowUp:3,ArrowLeft:-3,ArrowDown:-3,Home:-90,End:90}[v.key];if(d){v.preventDefault();s.late=Math.max(0,Math.min(90,s.late+d));lateness()}}}

$('rem').onclick = () => { if (s.ex) clear(); s.cur = null; s.x.when = say(plus(-Math.max(1, s.late))); s.k = 'late'; draw(); $('up').onclick(); };

// ---------- emails that chase for you. Shown here, switched on in the app ----------
const owed = () => db.list.filter(i => !i.paid && !i.void && !i.x.c && i.x.k !== 'quote');
const auto = () => { $('whom').textContent = story().who; };
fetch('/api/ok').then(r => { if (r.ok && r.headers.get('content-type')?.includes('json')) $('auto').hidden = false; }).catch(() => {});
$('autogo').onclick = () => { if (db.list.length) location.href = '/app/'; else { $('up').onclick(); toast('Write the invoice first. The reminders start from there.'); } };

// The poster in three shapes. A story keeps its top and bottom free, because Instagram puts its own buttons there
// so the stickers move into the free middle as well
const lift = y => s.shape === 'story' ? .12 + y * .74 : y, drop = y => s.shape === 'story' ? (y - .12) / .74 : y;
const SHAPE = { post: [1080, 1350, 0, 0], square: [1080, 1080, 0, 0], story: [1080, 1920, 230, 300] };
const FF='-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif';
const poster=()=>{const [W,H,A,B]=SHAPE[s.shape],M=74,F=H-B,c=document.createElement('canvas'),x=c.getContext('2d');c.width=W;c.height=H;const w=s.white,ink=w?'#000':'#fff';x.fillStyle=w?'#fff':'#ff2d55';x.fillRect(0,0,W,H);x.textBaseline='alphabetic';
 const f=s.pf,it=[['Hey'],['you know who',1,',']];'you still owe me'.split(' ').forEach(i=>it.push([i]));it.push([f.amt||'Amount',f.amt?2:1],['for']);if(f.what)f.what.split(' ').forEach(i=>it.push([i]));else it.push(['Work',1]);it.push(['since'],[f.when||'Date',f.when?0:1,'.']);
 let z=250,lay;const fit=()=>{x.font=`700 ${z}px ${FF}`;x.letterSpacing=-.035*z+'px';let X=M,Y=M+A,p=z*.28,o=[];for(const[t,k=0,e='']of it){const tw=x.measureText(t).width,ww=tw+(k?2*p:0),all=ww+(e?x.measureText(e).width:0);if(all>W-2*M)return 0;if(X>M&&X+all>W-M){X=M;Y+=z*1.3}o.push([t,k,e,X,Y,ww]);X+=all+z*.23}lay=o;return Y+z*1.3<(Object.keys(s.st).length?H*.57:F-190)};
 while(!fit()&&z>60)z-=4;
 for(const[t,k,e,X,Y,ww]of lay){const p=k?z*.28:0;if(k){x.fillStyle=w?(k>1?'#ff2d55':'#ffe3e9'):(k>1?'#fff':'#ff6c88');x.beginPath();x.roundRect(X,Y+z*.03,ww,z*1.19,z*.595);x.fill()}x.fillStyle=k?(w?(k>1?'#fff':'#ff2d55'):(k>1?'#ff2d55':'#fff')):ink;x.fillText(t,X+p,Y+z*.97);if(e){x.fillStyle=ink;x.fillText(e,X+ww,Y+z*.97)}}
 x.font=`700 66px ${FF}`;x.letterSpacing='-2.4px';x.fillStyle=w?'#ff2d55':'#fff';x.fillText('Exposure',M,F-M-8);x.fillRect(M,F-M+3,x.measureText('Exposure').width,8);
 x.font=`700 31px ${FF}`;x.letterSpacing='-1px';x.fillStyle=ink;x.textAlign='right';x.fillText('exposure.money',W-M,F-M-8);
 {const cw=$('poster').clientWidth||540,k=W/cw;for(const i in s.st){const[px,py,a]=s.st[i],e=sk[i],fz=parseFloat(getComputedStyle(e).fontSize)*k,w2=e.offsetWidth*k,h2=e.offsetHeight*k,wh=SK[i][1];x.save();x.translate(px*W,lift(py)*H);x.rotate(a*Math.PI/180);x.beginPath();x.roundRect(-w2/2,-h2/2,w2,h2,h2/2);x.fillStyle=wh?'#fff':'#000';x.fill();if(wh){x.lineWidth=4*k;x.strokeStyle='#000';x.save();x.clip();x.stroke();x.restore()}x.fillStyle=wh?'#000':'#fff';x.font=`700 ${fz}px ${FF}`;x.letterSpacing=-.03*fz+'px';x.textAlign='center';x.textBaseline='middle';x.fillText(SK[i][0],0,fz*.05);x.restore()}}
 $('poster').src=c.toDataURL('image/png');$('poster').alt=`Poster: Hey you know who, you still owe me ${f.amt} for ${f.what} since ${f.when}.`;$('flip').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.w===(w?1:0)));$('shape').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===s.shape))};
$('shape').onclick=e=>{const b=e.target.closest('button');if(b){s.shape=b.dataset.s;poster();stick()}};
$('flip').onclick=e=>{const b=e.target.closest('button');if(b){s.white=+b.dataset.w;poster()}};
$('saveposter').onclick = () => { const a = document.createElement('a'); a.href = $('poster').src; a.download = `exposure-${s.shape}.png`; document.body.append(a); a.click(); a.remove(); };
// Stickers go on the poster by drag or by a press, and are printed into the picture
const SK=[['Hi, me again',''],['Per my last invoice','w'],['Seen 14:02',''],['Net 30 means 30','w'],['Lovely to be considered','']],SP=[[.4,.66,-5],[.55,.75,4],[.76,.64,7],[.34,.8,-3],[.6,.7,-6]];
$('tray').innerHTML=SK.map(([t,c],i)=>`<button class="stk ${c}" data-i="${i}">${t}</button>`).join('');const sk=[...$('tray').children];
const stick=()=>{const P=$('poster').getBoundingClientRect();sk.forEach((e,i)=>{if(e.classList.contains('up'))return;const p=s.st[i];e.style.transform='';e.classList.toggle('in',!!p);e.setAttribute('aria-pressed',!!p);if(p){const r=e.getBoundingClientRect();e.style.transform=`translate(${P.x+p[0]*P.width-r.x-r.width/2}px,${P.y+lift(p[1])*P.height-r.y-r.height/2}px) rotate(${p[2]}deg)`}})};
sk.forEach((e,i)=>{let q=null,far=0;e.onpointerdown=v=>{if(v.button)return;const m=new DOMMatrix(getComputedStyle(e).transform);q={x:v.clientX,y:v.clientY,m:[m.e,m.f],far:0,a:s.st[i]?.[2]??SP[i][2]};e.setPointerCapture(v.pointerId)};
 e.onpointermove=v=>{if(!q)return;const dx=v.clientX-q.x,dy=v.clientY-q.y;q.far=Math.max(q.far,Math.hypot(dx,dy));if(q.far<5)return;if(!e.classList.contains('up')){e.classList.add('up');if(s.st[i]){q.old=1;delete s.st[i];poster()}}e.style.transform=`translate(${q.m[0]+dx}px,${q.m[1]+dy}px) rotate(${q.a}deg)`};
 e.onpointerup=e.onpointercancel=()=>{if(!q)return;const d=q;q=null;far=d.far;if(d.far<5)return;const P=$('poster').getBoundingClientRect(),r=e.getBoundingClientRect(),x=(r.x+r.width/2-P.x)/P.width,y=(r.y+r.height/2-P.y)/P.height;e.classList.remove('up');if(x>0&&x<1&&y>0&&y<1)s.st[i]=[x,drop(y),d.a];else delete s.st[i];stick();poster()};
 e.onclick=v=>{if(v.detail&&far>=5)return;if(s.st[i])delete s.st[i];else s.st[i]=SP[i];const a=e.getBoundingClientRect();stick();poster();if(!calm&&s.st[i]){const b=e.getBoundingClientRect(),t=e.style.transform;e.classList.add('up');e.animate([{transform:`translate(${a.x-b.x}px,${a.y-b.y}px) ${t}`},{transform:t}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'}).onfinish=()=>e.classList.remove('up')}}});


// ---------- the example. It types into the blanks, stops when you touch anything and is never saved ----------
let run = 0; for (const n of ['keydown', 'pointerdown']) addEventListener(n, e => { if (e.isTrusted) run++; }, true);
$('demo').onclick = async () => {
  const me = ++run, v = ex(s.k); v.me = 'Noor'; v.dest = 'yourname'; s.x = {}; s.cur = null; s.ex = 1; draw();
  for (const e of blanks()) { if (me !== run) return; end(e); for (const ch of v[e.dataset.k]) { if (me !== run) return; e.textContent += ch; took(e); getSelection().selectAllChildren(e); getSelection().collapseToEnd(); await wait(calm ? 0 : 52); } neat(e); await wait(calm ? 0 : 160); if (me !== run) return; }
  document.activeElement.blur();
};
// The pink screen shrinks into the first blank, and at the end the amount grows back into the screen
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const through = e => { const r = e.getBoundingClientRect(); return clamp(-r.y / (r.height - innerHeight)); };
const shape = (e, box, t, W, H) => { e.style.clipPath = `inset(${mix(0, box.y, t)}px ${mix(0, W - box.x - box.w, t)}px ${mix(0, H - box.y - box.h, t)}px ${mix(0, box.x, t)}px round ${mix(0, box.h / 2, Math.min(1, t * 1.6))}px)`; };
const follow = (e, box, t, W, H, k) => { const w = e.offsetWidth, h = e.offsetHeight, x = e.offsetLeft, y = e.offsetTop, z = mix(1, k, t); e.style.transform = `translate(${mix(0, box.x + box.w / 2 - x - w / 2, t)}px,${mix(0, box.y + box.h / 2 - y - h / 2, t)}px) scale(${z})`; };
const curtain = () => {
  const W = document.documentElement.clientWidth, H = $('cover').offsetHeight, top = $('cover').getBoundingClientRect().y;
  const p = clamp(through($('hero')) / .86), t = soft(p), c = $('cover'), r = $('say').querySelector('.c').getBoundingClientRect(), box = { x: r.x, y: r.y - top, w: r.width, h: r.height };
  c.style.visibility = p >= 1 ? 'hidden' : ''; c.inert = p > .3; document.body.classList.toggle('open', p < 1);
  shape(c, box, t, W, H); follow($('huge'), box, t, W, H, box.h / $('huge').offsetHeight); $('huge').style.opacity = 1 - clamp((t - .72) / .2);
  const q = clamp((t - .8) / .2); c.style.backgroundColor = `rgb(255 ${mix(45, 227, q)} ${mix(85, 233, q)})`;
  const f = clamp((through($('fin')) - .08) / .7), g = soft(f), a = $('due2'), k = W < 901 ? .62 : .3, h = a.offsetHeight * k * 1.3, w = a.offsetWidth * k + h * .62, b2 = { x: (W - w) / 2, y: (H - h) / 2, w, h };
  shape($('grow'), b2, 1 - g, W, H); a.style.transform = `translate(-50%,-50%) scale(${mix(k, 1, g)})`; const on = f > .82; a.style.opacity = on ? 0 : 1; $('fin').classList.toggle('done', on);
  if (on && !rained) { rained = 1; rain({ x: W / 2, y: H * .6, width: 0 }); } if (f < .4) rained = 0;
};
let rained = 1, tick = 0; const onScroll = () => { tick = 0; curtain(); step(); };
addEventListener('scroll', () => { tick ||= requestAnimationFrame(onScroll); }, { passive: true });
let drawn; const retell = () => { const o = story(); book(); lateness(); auto(); $('due2').textContent = o.amt; clearTimeout(drawn); drawn = setTimeout(() => { Object.assign(s.pf, { amt: o.amt, what: o.what, when: say(plus(-30)).split(' ').pop() }); poster(); }, 250); curtain(); };
$('plan').innerHTML = LATE.slice(1).map(([d, t]) => `<li><span>Day ${d}</span>${t}</li>`).join('');
// The still side is centred on the screen and travels from the top edge of its block to the bottom edge
{ const o = new ResizeObserver(l => l.forEach(({ target: t }) => t.style.setProperty('--h', t.offsetHeight + 'px'))); document.querySelectorAll('.hold').forEach(e => o.observe(e)); }
// One sticker lands by itself, so it is clear they move
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); setTimeout(() => { if (!Object.keys(s.st).length) sk[1].click(); }, 500); } }, { threshold: .6 }).observe($('poster'));
addEventListener('resize', () => { stick(); step(); curtain(); });
// ---------- get the app ----------
const how = open => { $('how').hidden = !open; $('getapp').setAttribute('aria-expanded', !!open); };
$('getapp').onclick = async () => { if (!$('how').hidden) return how(0); const t = await install(); if (t) { $('how').firstChild.textContent = t; how(1); } };
document.addEventListener('click', e => { if (!e.target.closest('#get')) how(0); }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('how').hidden) { how(0); $('getapp').focus(); } });

// ---------- the money radio. YouTube is only loaded once you press play ----------
const SONGS = [['KIhaSBYVRNM', 'Bitch Better Have My Money', 'Rihanna'], ['4yNQ7_7I5aE', 'C.R.E.A.M.', 'Wu-Tang Clan'], ['0R8ous7j13o', 'Fuck You Pay Me', 'Killer Mike']], YT = 'https://www.youtube-nocookie.com';
document.querySelector('.wave').innerHTML = [38, 64, 100, 52, 82, 44, 92, 60, 34].map((v, i) => `<i style="--v:${v / 100};--t:${(.62 + i * 37 % 50 / 100).toFixed(2)}s;--d:-${(i * 53 % 90 / 100).toFixed(2)}s"></i>`).join('');
// all three names lie on top of each other, so the pill keeps its width
$('now').innerHTML = SONGS.map(([, t, a]) => `<span><b>${t}</b><small>${a}</small></span>`).join('');
const tell = (func, ...args) => radio.f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 1, channel: 'widget' }), YT);
const dial = () => { $('radio').classList.toggle('on', !!radio.on); [...$('now').children].forEach((e, i) => e.classList.toggle('is', i === radio.n)); const [, t, a] = SONGS[radio.n]; $('play').setAttribute('aria-label', `${radio.on ? 'Pause' : 'Play'} ${t} by ${a}`); };
const tune = n => {
  radio.n = n; radio.on = 1; const id = SONGS[n][0];
  if (radio.f) tell('loadVideoById', id); else { const f = radio.f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'Money radio'; f.tabIndex = -1; f.src = `${YT}/embed/${id}?enablejsapi=1&autoplay=1&playsinline=1&controls=0&rel=0&origin=${encodeURIComponent(location.origin)}`; f.onload = () => f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT); $('tube').append(f); }
  dial();
};
const hush = () => { radio.on = 0; tell('pauseVideo'); dial(); };
const other = () => (radio.n + 1 + Math.floor(Math.random() * (SONGS.length - 1))) % SONGS.length;
addEventListener('message', e => {
  if (e.origin !== YT || e.source !== radio.f?.contentWindow) return; let d; try { d = JSON.parse(e.data); } catch { return; }
  const st = d.event === 'onStateChange' ? d.info : d.info?.playerState;
  if (st === 1) { radio.on = 1; radio.bad = 0; dial(); } else if (st === 2 && radio.on && radio.last === 1) { radio.on = 0; dial(); } else if (st === 0 && radio.on && radio.last !== 0) tune(other());
  if (st !== undefined) radio.last = st;
  if (d.event === 'onError' && radio.on) { if (++radio.bad < SONGS.length) tune((radio.n + 1) % SONGS.length); else { hush(); toast('YouTube will not play here right now.'); } }
});
$('play').onclick = () => { if (radio.on) hush(); else if (radio.f) { radio.on = 1; tell('playVideo'); dial(); } else tune(radio.n); };
$('mix').onclick = () => tune(other());
dial(); draw(); rows(); show(); mineToo(); $('poster').onload = () => stick(); told = 1; retell(); stick(); step(); curtain();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
