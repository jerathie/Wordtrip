(function(){
'use strict';
const KEY='wordtrip-v1';
const $=s=>document.querySelector(s);
const app=$('#app');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- content ---------- */
const CARDS={};           // id -> card
const STOPS=BASECAMP.map(s=>{s.ids=s.cards.map(c=>{c.id=s.id+':'+slug(c.w);c.stop=s.id;CARDS[c.id]=c;return c.id});return s});
const STOPMAP={};STOPS.forEach(s=>STOPMAP[s.id]=s);

/* ---------- state ---------- */
let S;
function fresh(){return{v:1,c:{},day:'',newToday:0,steps:0,last:{},placed:false,fast:{},packs:[],route:'base',buddyName:'Robin'}}
let mem=null;
function load(){try{const r=localStorage.getItem(KEY);S=r?Object.assign(fresh(),JSON.parse(r)):fresh()}catch(e){S=mem||fresh()}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){mem=S}}
load();
function rollDay(){const t=today();if(S.day!==t){S.day=t;S.newToday=0;S.steps=0}}
rollDay();
// packs into CARDS
function registerPacks(){S.packs.forEach(p=>{p.ids=p.cards.map((c,i)=>{const id='p'+p.id+':'+i;CARDS[id]=Object.assign({},c,{id,stop:'pack:'+p.id,i:c.i||p.icon||'📌',t:c.t||''});return id})})}
registerPacks();

/* ---------- scoring ---------- */
const TIERS=[{n:'New',c:'var(--t0)'},{n:'Spotted',c:'var(--t1)'},{n:'Getting there',c:'var(--t2)'},{n:'Almost there',c:'var(--t3)'},{n:'Mastered',c:'var(--t4)'}];
const st=id=>S.c[id];
const seen=id=>!!S.c[id];
function tier(id){const c=S.c[id];if(!c)return 0;const s=c.s;if(s>=85&&c.p)return 4;if(s>=60)return 3;if(s>=40)return 2;if(s>=20)return 1;return 0}
function collect(id,s){if(!S.c[id]){S.c[id]={s:s||0,d:'',g:0,p:false,w:0,l:today()};S.newToday++}}
const dots=t=>`<span class="dots" aria-label="${TIERS[t].n}">${[1,2,3,4].map(i=>`<i class="${t>=i?'on':''}" style="${t>=i?'background:'+(t===4?'#E39A00':'#F2B233'):''}"></i>`).join('')}</span>`;
const pctOf=id=>S.c[id]?Math.round(S.c[id].s):0;
function daysSince(d){if(!d)return 99;const a=new Date(d+'T12:00:00'),b=new Date(today()+'T12:00:00');return Math.round((b-a)/864e5)}
const GAP=[1,1,2,4,10];
function isDue(id){const c=S.c[id];if(!c||!CARDS[id])return false;return daysSince(c.l||c.d)>=GAP[tier(id)]}
function dueIds(){return Object.keys(S.c).filter(isDue).sort((a,b)=>S.c[a].s-S.c[b].s)}
function tierCounts(ids){const n=[0,0,0,0,0];ids.forEach(id=>n[tier(id)]++);return n}
function tierBar(ids,h){const n=tierCounts(ids),tot=ids.length||1;return `<div class="tbar" style="height:${h||12}px">${[4,3,2,1,0].map(t=>n[t]?`<i style="width:${n[t]/tot*100}%;background:${TIERS[t].c}" title="${TIERS[t].n}: ${n[t]}"></i>`:'').join('')}</div>`}
function tierLegend(ids){const n=tierCounts(ids);return `<div class="legend">${[4,3,2,1,0].map(t=>`<span><i style="background:${TIERS[t].c}"></i>${TIERS[t].n} <b>${n[t]}</b></span>`).join('')}</div>`}
function award(id,kind,ok){
  collect(id,0);const c=S.c[id];const t=today();c.l=t;if(c.d!==t){c.d=t;c.g=0}
  const before=c.s;
  if(ok){let g=kind==='prod'?15:8;g=Math.max(0,Math.min(g,25-c.g));c.s=Math.min(100,c.s+g);c.g+=g;if(kind==='prod')c.p=true}
  else{c.s=Math.max(0,c.s-6);c.w++}
  return c.s-before;
}

/* ---------- routes ---------- */
function routeStops(){ if(S.route==='base')return STOPS; const p=S.packs.find(p=>p.id===S.route); if(!p){S.route='base';return STOPS} return [{id:'pack:'+p.id,name:p.name,icon:p.icon,ids:p.ids,place:'Teacher list',intro:'A list from your teacher.',buddy:"New list from your teacher! Let's get through it together."}]}
function stopOf(id){if(STOPMAP[id])return STOPMAP[id];if(id.startsWith('pack:')){const p=S.packs.find(p=>'pack:'+p.id===id);if(p)return{id,name:p.name,icon:p.icon,ids:p.ids,place:'Teacher list',intro:'A list from your teacher.',buddy:"New list from your teacher! Let's get through it together."}}return null}
function status(stop){
  const n=stop.ids.length, col=stop.ids.filter(seen).length;
  const good=stop.ids.filter(id=>seen(id)&&S.c[id].s>=50).length;
  const mast=stop.ids.filter(id=>tier(id)===4).length;
  let state='none';
  if(col===n)state='arrived';
  if(S.fast[stop.id]||good>=Math.ceil(n*.7))state='explored';
  if(mast>=Math.ceil(n*.8))state='mastered';
  if(col>0&&state==='none')state='started';
  return{n,col,good,mast,state};
}
function currentStop(stops){stops=stops||routeStops();return stops.find(s=>{const x=status(s).state;return x!=='explored'&&x!=='mastered'})||null}

const GAMES={
  discover:{name:'New words',icon:'🃏',sub:n=>`Flip ${n} new cards and add them to your journal.`},
  baggage:{name:'Baggage claim',icon:'🧳',sub:n=>`Grab the right suitcase for each meaning. ${n} words.`},
  gate:{name:'Gate change',icon:'🚪',sub:n=>`Pick the word that fits the sentence. ${n} questions.`},
  postcard:{name:'Postcard home',icon:'✉️',sub:n=>`Type the missing word on each postcard. ${n} cards.`},
  check:{name:'Boarding check',icon:'🎫',sub:n=>`A quick mixed test of ${n} words.`}
};
const ORDER=['baggage','gate','postcard'];

function weakest(ids,n){return ids.filter(seen).sort((a,b)=>(S.c[a].s-S.c[b].s)||(Math.random()-.5)).slice(0,n)}
function reviewPool(excludeStop,n){
  const ids=Object.keys(S.c).filter(id=>CARDS[id]&&CARDS[id].stop!==excludeStop&&tier(id)<4);
  return weakest(ids,n);
}
function planGame(kind,stop){
  const size={baggage:6,gate:8,postcard:6,check:10}[kind];
  let ids=weakest(stop.ids,size);
  if(kind!=='check'&&ids.length>=4){const rev=reviewPool(stop.id,2);ids=ids.slice(0,size-rev.length).concat(rev)}
  return ids.length>=3?{k:kind,stop:stop.id,ids:shuffle(ids)}:null;
}
function nextNew(){
  const stops=routeStops();const cur=currentStop(stops);const from=cur?stops.indexOf(cur):0;
  for(let i=0;i<stops.length;i++){const s=stops[(from+i)%stops.length];const un=s.ids.filter(id=>!seen(id));if(un.length)return{k:'discover',stop:s.id,ids:un.slice(0,5)}}
  return null;
}
function nextPractice(){
  const stops=routeStops();const cur=currentStop(stops)||stops[stops.length-1];
  const lg=(S.lastG||{})[S.route];const k=ORDER.includes(lg)?ORDER[(ORDER.indexOf(lg)+1)%ORDER.length]:'baggage';
  if(cur.ids.filter(seen).length>=4){const p=planGame(k,cur);if(p)return p}
  const all=Object.keys(S.c).filter(id=>CARDS[id]);if(all.length<3)return null;
  const size={baggage:6,gate:8,postcard:6}[k];const ids=shuffle(weakest(all,size));return{k,stop:CARDS[ids[0]].stop,ids};
}
function nextStep(){
  const stops=routeStops();
  const stop=currentStop(stops);
  if(!stop){ // route done: review
    const all=[].concat(...stops.map(s=>s.ids));
    const lg=(S.lastG||{})[S.route];const k=ORDER[(ORDER.indexOf(lg)+1)%ORDER.length];
    const ids=weakest(all,8);
    return{k,stop:stops[stops.length-1].id,ids:shuffle(ids),review:true};
  }
  const unseen=stop.ids.filter(id=>!seen(id));
  const lastk=S.last[S.route]||'';
  if(unseen.length&&S.newToday<20&&(lastk!=='discover'||stop.ids.filter(seen).length<4)){
    return{k:'discover',stop:stop.id,ids:unseen.slice(0,5)};
  }
  const lg=(S.lastG||{})[S.route];const k=ORDER.includes(lg)?ORDER[(ORDER.indexOf(lg)+1)%ORDER.length]:'baggage';
  const p=planGame(k,stop);
  if(p)return p;
  return{k:'discover',stop:stop.id,ids:unseen.slice(0,5)};
}

/* ---------- speech ---------- */
let VOICES=[];
function voiceScore(v){let s=0;const n=v.name||'';
  if(/^en[-_]GB/i.test(v.lang))s+=40;else if(/^en[-_](IE|AU|NZ)/i.test(v.lang))s+=30;else if(/^en[-_]US/i.test(v.lang))s+=25;else if(/^en/i.test(v.lang))s+=15;else return -1;
  if(/natural|neural|online|premium|enhanced/i.test(n))s+=30;if(/google/i.test(n))s+=20;if(/microsoft (hazel|george|susan|libby|sonia|ryan)/i.test(n))s+=8;
  return s}
function loadVoices(){try{VOICES=speechSynthesis.getVoices().filter(v=>voiceScore(v)>=0).sort((a,b)=>voiceScore(b)-voiceScore(a))}catch(e){VOICES=[]}return VOICES}
function curVoice(){if(!VOICES.length)loadVoices();return (S.voice&&VOICES.find(v=>v.name===S.voice))||VOICES[0]||null}
try{loadVoices();speechSynthesis.onvoiceschanged=()=>{loadVoices();if(tab==='more'&&S.placed&&!G)renderMore()}}catch(e){}
function autoOn(){return S.autoSay===undefined?!!curVoice():!!S.autoSay}
function autoSay(t){if(autoOn())say(t)}
function say(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);const v=curVoice();if(v){u.voice=v;u.lang=v.lang}else u.lang='en-GB';u.rate=S.rate||.92;speechSynthesis.speak(u)}catch(e){}}

/* ---------- fx ---------- */
function buzz(p){try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}}
function sparks(el){if(reduce||!el)return;const r=el.getBoundingClientRect();const cols=['#FFC94A','#FF7A59','#4BA3E3','#2BB3A3','#EF6F9C'];for(let i=0;i<16;i++){const s=document.createElement('i');s.className='spark';s.style.left=(r.left+r.width/2)+'px';s.style.top=(r.top+r.height/2)+'px';s.style.background=cols[i%5];const a=Math.random()*Math.PI*2,d=50+Math.random()*70;s.style.setProperty('--dx',Math.cos(a)*d+'px');s.style.setProperty('--dy',Math.sin(a)*d+'px');document.body.appendChild(s);setTimeout(()=>s.remove(),900)}}
function shake(el){if(!el)return;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake')}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2200)}

/* ---------- buddy ---------- */
function avatar(mood){
  const mouth={happy:'M40 66 Q50 76 60 66',wow:'M46 68 a4 5 0 1 0 8 0 a4 5 0 1 0 -8 0',oops:'M41 70 Q50 64 59 70',wink:'M40 66 Q50 76 60 66'}[mood||'happy'];
  const eyeR=mood==='wink'?'<path d="M58 52 q5 -4 10 0" stroke="#26304A" stroke-width="3" fill="none" stroke-linecap="round"/>':'<circle cx="63" cy="52" r="4" fill="#26304A"/>';
  return `<svg class="avatar" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#8FD3F5"/><path d="M14 100 Q16 78 50 76 Q84 78 86 100Z" fill="#FF7A59"/><path d="M28 80 L34 100 M72 80 L66 100" stroke="#FFC94A" stroke-width="6"/><circle cx="50" cy="52" r="24" fill="#F3C9A0"/><path d="M25 46 Q26 22 50 22 Q76 22 76 46 Q66 34 50 36 Q36 34 25 46Z" fill="#5B3A29"/><path d="M24 40 Q50 18 77 40 L80 44 Q50 30 21 44Z" fill="#2BB3A3"/><circle cx="37" cy="52" r="4" fill="#26304A"/>${eyeR}<circle cx="32" cy="60" r="4" fill="#F7A99A" opacity=".6"/><circle cx="68" cy="60" r="4" fill="#F7A99A" opacity=".6"/><path d="${mouth}" stroke="#26304A" stroke-width="3" fill="${mood==='wow'?'#26304A':'none'}" stroke-linecap="round"/></svg>`;
}
const CHEERS=["Nice one!","You're on fire!","Easy, right?","Look at you go!","Brilliant!","That's the one!"];
const OOPS=["Close – look again.","Not quite. Next time!","Tricky one.","Happens to everyone."];

/* ---------- navigation ---------- */
let tab='trip';
const nav=$('#nav');
nav.addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(!b)return;tab=b.dataset.tab;render()});
function showNav(on){nav.hidden=!on;nav.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab))}
function render(){rollDay();save();window.scrollTo(0,0);
  if(!S.placed)return renderWelcome();
  if(needClass())return renderClass();
  showNav(true);if(tab!=='trip')showChip(false);
  ({trip:renderTrip,journal:renderJournal,passport:renderPassport,more:renderMore})[tab]();
}

/* ---------- welcome + placement ---------- */
function renderWelcome(){
  showNav(false);
  app.innerHTML=`<div class="welcome">${avatar('happy')}<h1>Hi, I'm Robin!</h1>
  <p>I'm your travel buddy. We're going on a trip together, and on the way you'll collect words for your English.</p>
  <p style="margin-bottom:16px"><b style="color:var(--ink)">Our first stop is Base Camp:</b> packing, the airport, the city, a host family, school, friends, free time – and what to do when things go wrong.<br>Already know some of it? Take the quick check and skip what you know.</p>
  <div style="display:grid;gap:12px;max-width:360px;margin:0 auto">
  <button class="btn wide" id="qc">Quick check (4 minutes)</button>
  <button class="btn ghost wide" id="start">Start at the beginning</button></div></div>`;
  $('#qc').onclick=()=>placement();
  $('#start').onclick=()=>{S.placed=true;save();render()};
}
function placement(){
  const qs=[];STOPS.forEach(s=>shuffle(s.ids).slice(0,2).forEach(id=>qs.push(id)));
  // stop by stop in route order; the check ends after the second mistake, so struggling students are not kept long
  const right={};let i=0,miss=0;const MAXMISS=2;
  function q(){
    if(i>=qs.length||miss>=MAXMISS)return finish();
    const id=qs[i],c=CARDS[id],stop=STOPMAP[c.stop];
    const opts=shuffle([id].concat(shuffle(stop.ids.filter(x=>x!==id)).slice(0,3)));
    app.innerHTML=`<div class="gtop"><button class="x" id="qx" aria-label="Stop">✕</button><div class="bar"><i style="width:${i/qs.length*100}%"></i></div></div>
    <div class="gname">🎒 Quick check · ${stop.icon} ${esc(stop.name)}</div>
    <div class="prompt">Which word means: <br><span style="color:#1F6FA8">${esc(c.d)}</span>?</div>
    <div class="opts">${opts.map(o=>`<button class="opt" data-id="${o}">${esc(CARDS[o].w)}</button>`).join('')}
    <button class="opt" data-id="" style="color:var(--soft);font-weight:700">I don't know</button></div>`;
    $('#qx').onclick=()=>{S.placed=true;save();render()};
    app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{if(b.dataset.id===id){right[c.stop]=(right[c.stop]||0)+1}else miss++;i++;q()});
  }
  function finish(){
    const skip=STOPS.filter(s=>right[s.id]===2);const early=i<qs.length;
    skip.forEach(s=>{S.fast[s.id]=true;s.ids.forEach(id=>{collect(id,50)})});
    S.newToday=0;S.placed=true;save();
    const start=currentStop(STOPS);
    app.innerHTML=`<div class="welcome">${avatar(skip.length?'wow':'happy')}<h1>${skip.length?'Nice – you know your stuff!':'Perfect, we start together.'}</h1>
    <p>${skip.length?`You can skip <b style="color:var(--ink)">${skip.map(s=>s.name).join(', ')}</b>. Those words are already in your journal, and they'll pop up now and then so you don't forget them.`:"No problem – that's exactly what Base Camp is for. We'll take it step by step."}${early?' That was enough to know where to start.':''}</p>
    ${start?`<p>Your first stop: <b style="color:var(--ink)">${start.icon} ${start.name}</b></p>`:''}
    <button class="btn" id="go">Let's go</button></div>`;
    $('#go').onclick=()=>{tab='trip';render()};
  }
  q();
}

/* ---------- trip (home) ---------- */
function stopRow(s,cur,idx,curIdx){
  const x=status(s);
  const fog=curIdx>=0&&idx>curIdx+1;
  const pct=n=>x.n?n/x.n*100:0;
  const badge={mastered:'<span class="badge gold">Mastered</span>',explored:'<span class="badge">Explored</span>',arrived:'<span class="badge">Arrived</span>'}[x.state]||(cur?'<span class="badge here">You are here</span>':'');
  return `<button class="stop ${cur?'current':''} ${fog?'fog':''}" data-stop="${esc(s.id)}">
    <span class="pin" style="${x.state==='mastered'?'border-color:var(--t4)':x.state==='explored'?'border-color:var(--teal)':''}">${s.icon}</span>
    <span class="meta"><b>${esc(s.name)}</b><small>${x.col?`${x.col}/${x.n} words · ${x.good} good · ${x.mast} mastered`:`${esc(s.place||'')} · ${x.n} words`}</small>
    ${tierBarFull(s.ids,7)}</span>${badge}</button>`;
}
function tierBarFull(ids,h){const n=tierCounts(ids.filter(seen)),tot=ids.length||1;return `<span class="tbar" style="height:${h}px;display:flex">${[4,3,2,1,0].map(t=>n[t]?`<i style="width:${n[t]/tot*100}%;background:${TIERS[t].c}"></i>`:'').join('')}</span>`}
function progressCard(){
  const ids=Object.keys(S.c).filter(id=>CARDS[id]);if(!ids.length)return '';
  const due=dueIds();const n=tierCounts(ids);
  return `<div class="card prog-card" style="margin-top:14px"><div class="pc-head"><div><b class="pc-big">${ids.length}</b> words collected</div><div class="pc-m"><b>${n[4]}</b> mastered</div></div>
   ${tierBar(ids,14)}${tierLegend(ids)}
   <div class="row" style="margin-top:12px"><button class="btn ghost small" id="toJ">📖 Open journal</button>${due.length>=3?`<button class="btn sky small" id="rev">🔁 Review ${Math.min(due.length,10)} words</button>`:`<button class="btn sky small" id="pr8">🎯 Practise weakest</button>`}</div>
   ${due.length>=3?`<p class="muted" style="margin:8px 2px 0;font-size:13px">${due.length} word${due.length===1?' is':'s are'} starting to fade – a quick review keeps them.</p>`:''}</div>`;
}
function renderTrip(){
  const step=nextStep();const stop=stopOf(step.stop)||STOPS[0];
  const stops=routeStops();const cur=currentStop(stops);const curIdx=cur?stops.indexOf(cur):-1;
  const done=S.steps>=3;
  const line=step.review?"We've seen everything here! Let's keep the words fresh so they stick.":done&&S.steps===3?"Three steps today – that's the goal! Anything extra is a bonus.":(step.k==='discover'&&!stop.ids.some(seen))?stop.buddy:pickLine(step.k);
  const route=S.route==='base';
  app.innerHTML=`<div class="top"><div class="logo"><span class="dot">✈</span><div>Wordtrip<small>${route?'Base Camp':'Teacher list'}</small></div></div>
  <div class="goal" title="Daily goal: 3 steps">${[0,1,2].map(i=>`<i class="${S.steps>i?'on':''}"></i>`).join('')} today</div></div>
  <div class="card hero"><div class="sky">${stop.icon}</div>
   <div class="buddy">${avatar(step.k==='discover'?'happy':'wink')}<div class="bubble"><b>Robin</b>${esc(line)}</div></div>
   <span class="chip">${stop.icon} ${esc(stop.name)}${step.review?' · review':''}</span>
   <h2 class="step-title">${GAMES[step.k].icon} ${GAMES[step.k].name}</h2>
   <p class="step-sub">${GAMES[step.k].sub(step.ids.length)}</p>
   <button class="btn wide" id="go">Let's go</button>
   ${(()=>{const alt=step.k==='discover'?nextPractice():nextNew();return alt?`<button class="altbtn" id="alt">${step.k==='discover'?'or practise the words you have':'or learn 5 new words'} →</button>`:''})()}</div>
  ${progressCard()}
  ${route?`<div class="sec"><h2>Base Camp</h2><span>${STOPS.filter(s=>['explored','mastered'].includes(status(s).state)).length} of ${STOPS.length} stops explored</span></div>
  <div class="route">${stops.map((s,i)=>stopRow(s,s===cur,i,curIdx)).join('')}</div>
  <div class="region"><span class="big">🇬🇧</span><div><b style="color:var(--ink)">Next region: United Kingdom</b><br><span class="muted">England, Scotland, Wales, Northern Ireland – coming soon</span></div></div>`
  :`<div style="margin-top:16px"><button class="btn ghost wide" id="toBase">⛺ Back to Base Camp</button></div>`}
  ${S.packs.length?`<div class="sec"><h2>Lists from your teacher</h2><span>${S.packs.length}</span></div>${S.packs.map(p=>{const x=status(stopOf('pack:'+p.id));return `<button class="pack" data-pack="${esc(p.id)}"><span class="e">${p.icon}</span><span class="meta"><b>${esc(p.name)}</b><small class="muted">${x.col}/${x.n} words${S.route===p.id?' · active':''}</small></span><span class="badge ${S.route===p.id?'here':''}">${S.route===p.id?'Travelling':'Open'}</span></button>`}).join('')}`:''}
  <p class="muted" style="text-align:center;margin-top:26px">Nothing is locked – tap any stop to practise it.</p>
  <a class="sister" href="${esc(ggLink())}" target="_blank" rel="noopener"><span class="e">🏋️</span><span><b>Grammar Gym</b><small>Practise grammar, spelling and tricky words – same class, separate app.</small></span><span class="arr">↗</span></a>`;
  showChip(true);
  $('#go').onclick=()=>startGame(step);
  const al=$('#alt');if(al)al.onclick=()=>{const st2=step.k==='discover'?nextPractice():nextNew();if(st2)startGame(st2)};
  const tj=$('#toJ');if(tj)tj.onclick=()=>{tab='journal';render()};
  const rv=$('#rev');if(rv)rv.onclick=()=>practiceSheet(dueIds().slice(0,10),'Review','Words that are starting to fade','home');
  const p8=$('#pr8');if(p8)p8.onclick=()=>practiceSheet(weakest(Object.keys(S.c).filter(id=>CARDS[id]),10),'Practise','Your weakest words','home');
  const tb=$('#toBase');if(tb)tb.onclick=()=>{S.route='base';render()};
  app.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>stopSheet(stopOf(b.dataset.stop)));
  app.querySelectorAll('[data-pack]').forEach(b=>b.onclick=()=>packSheet(b.dataset.pack));
}
function pickLine(k){
  const L={baggage:["Our bags are on the belt! Grab the right ones.","Quick, the suitcases are coming!"],gate:["Gate change! Let's check we know where we're going.","Sentences with gaps – you're good at these."],postcard:["Let's write a postcard home. Spelling counts!","Time to type. This is where words really stick."],discover:["New words incoming!","Ready for some new ones?"],check:["Quick check before we board."]};
  const a=L[k]||L.discover;return a[Math.floor(Math.random()*a.length)];
}
function sheet(html){
  const v=document.createElement('div');v.className='veil';v.innerHTML=`<div class="sheet">${html}</div>`;
  v.onclick=e=>{if(e.target===v)v.remove()};document.body.appendChild(v);return v;
}
function stopSheet(s){
  if(!s)return;const x=status(s);const unseen=s.ids.filter(id=>!seen(id));
  const v=sheet(`<div class="buddy">${avatar('happy')}<div class="bubble"><b>${esc(s.place||'')}</b>${esc(s.intro)}</div></div>
  <h2>${s.icon} ${esc(s.name)}</h2><p class="muted" style="margin-bottom:8px">${x.col} of ${x.n} words collected · ${x.good} practised well · ${x.mast} mastered</p>${tierBarFull(s.ids,12)}${x.col?tierLegend(s.ids.filter(seen)):''}
  <div class="list">
   <button class="lbtn" data-k="discover" ${unseen.length?'':'disabled style="opacity:.5"'}><span class="e">🃏</span><span>New words<small>${unseen.length?`${Math.min(5,unseen.length)} of ${unseen.length} still to discover`:'All discovered'}</small></span></button>
   ${['baggage','gate','postcard','check'].map(k=>`<button class="lbtn" data-k="${k}" ${x.col>=3?'':'disabled style="opacity:.5"'}><span class="e">${GAMES[k].icon}</span><span>${GAMES[k].name}<small>${x.col>=3?GAMES[k].sub({baggage:6,gate:8,postcard:6,check:10}[k]).replace(/\d+/,Math.min(x.col,{baggage:6,gate:8,postcard:6,check:10}[k])):'Discover a few words first'}</small></span></button>`).join('')}
  </div><button class="btn ghost wide" id="close">Close</button>`);
  v.querySelector('#close').onclick=()=>v.remove();
  v.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(b.disabled)return;v.remove();const k=b.dataset.k;
    if(k==='discover')startGame({k,stop:s.id,ids:unseen.slice(0,5)},true);
    else{const size={baggage:6,gate:8,postcard:6,check:10}[k];startGame({k,stop:s.id,ids:shuffle(weakest(s.ids,size))},true)}});
}
function packSheet(pid){
  const p=S.packs.find(p=>p.id===pid);if(!p)return;
  const v=sheet(`<h2>${p.icon} ${esc(p.name)}</h2><p class="muted">${p.cards.length} words from your teacher</p>
   <div class="list"><button class="lbtn" id="travel"><span class="e">🧭</span><span>${S.route===p.id?'This is your active route':'Travel here now'}<small>Robin suggests the next step for this list</small></span></button></div>
   <button class="btn ghost wide" id="close">Close</button>`);
  v.querySelector('#close').onclick=()=>v.remove();
  v.querySelector('#travel').onclick=()=>{S.route=p.id;v.remove();render()};
}

/* ---------- games ---------- */
let G=null;
function startGame(step,free,origin){
  showNav(false);
  G={k:step.k,stop:step.stop,ids:step.ids.filter(id=>CARDS[id]),i:0,res:{},before:{},free:!!free,route:S.route,combo:0,origin:origin||(free?'trip':'path'),title:step.title||''};
  G.bt={};G.review=!!step.review;G.ids.forEach(id=>{G.before[id]=S.c[id]?S.c[id].s:null;G.bt[id]=tier(id)});
  if(!G.ids.length){toast('Nothing to practise here yet.');return render()}
  ({discover:gDiscover,baggage:gBaggage,gate:gChoice,postcard:gType,check:gCheck})[G.k]();
}
function gtop(){
  return `<div class="gtop"><button class="x" id="quit" aria-label="Back to the map">✕</button><div class="bar"><i style="width:${G.i/G.ids.length*100}%"></i></div><button class="x" id="snd" aria-label="Read words aloud: ${autoOn()?'on':'off'}" title="Read words aloud: ${autoOn()?'on':'off'}">${autoOn()?'🔊':'🔇'}</button></div>
  <div class="gname">${GAMES[G.k].icon} ${GAMES[G.k].name}${G.combo>=2?` <span class="badge gold">${G.combo} in a row</span>`:''}</div>`;
}
function wireQuit(){const sd=$('#snd');if(sd)sd.onclick=()=>{S.autoSay=!autoOn();save();sd.textContent=autoOn()?'🔊':'🔇';sd.title=sd.ariaLabel='Read words aloud: '+(autoOn()?'on':'off');if(!autoOn())try{speechSynthesis.cancel()}catch(e){};toast(autoOn()?'Words are read aloud':'Sound off – tap 🔊 on a card to hear a word')};$('#quit').onclick=()=>{if(Object.keys(G.res).length)finish();else{const o=G.origin;G=null;if(o==='journal')tab='journal';render()}}}
function distractors(id,n){
  const c=CARDS[id];const st=stopOf(c.stop);
  let pool=(st?st.ids:[]).filter(x=>x!==id);
  const same=pool.filter(x=>CARDS[x].t===c.t);
  let pick=shuffle(same).slice(0,n);
  if(pick.length<n)pick=pick.concat(shuffle(pool.filter(x=>!pick.includes(x))).slice(0,n-pick.length));
  if(pick.length<n)pick=pick.concat(shuffle(Object.keys(S.c).filter(x=>x!==id&&!pick.includes(x)&&CARDS[x])).slice(0,n-pick.length));
  return pick;
}
function gapOf(c){
  if(!c.e)return null;const form=c.g||c.w;
  const re=new RegExp('(^|[^A-Za-z])('+form.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')(?![A-Za-z])','i');
  const m=c.e.match(re);if(!m)return null;
  const at=m.index+m[1].length;return{before:c.e.slice(0,at),after:c.e.slice(at+m[2].length),form:c.e.substr(at,m[2].length)};
}
function mark(id,kind,ok){const d=award(id,kind,ok);G.res[id]=G.res[id]===false?false:ok;if(ok){G.combo++;buzz(30)}else{G.combo=0;buzz([40,60,40])}save();return d}

// Discover (flip & sort)
function gDiscover(){
  if(G.i>=G.ids.length)return finish();
  const id=G.ids[G.i],c=CARDS[id];const gp=gapOf(c);
  const ex=gp?`${esc(gp.before)}<mark>${esc(gp.form)}</mark>${esc(gp.after)}`:esc(c.e||'');
  app.innerHTML=gtop()+`<div class="flip" id="flip"><div class="inner">
   <div class="face front"><div class="emo">${c.i||'📌'}</div><div class="word">${esc(c.w)}</div><div class="type">${esc(c.t||'')}</div><button class="speak" id="sp" aria-label="Listen">🔊</button><div class="tap">Tap the card to turn it over</div></div>
   <div class="face back"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-family:var(--head);font-size:24px">${c.i||''} ${esc(c.w)}</b><button class="speak" id="sp2" aria-label="Listen">🔊</button></div>
    <div class="def">${esc(c.d)}</div>${c.e?`<div class="ex">${ex}</div>`:''}
    ${c.x?`<div class="note">💡 ${esc(c.x)}</div>`:''}${c.h?`<div class="note">🇩🇪 ${esc(c.h)}</div>`:''}</div></div></div>
  <div class="row" id="acts" style="visibility:hidden"><button class="btn ghost" data-a="0">${G.review?'Still tricky':'New to me'}</button><button class="btn teal" data-a="1">${G.review?'I know it':'I knew it'}</button></div>`;
  wireQuit();
  const f=$('#flip');
  const flip=()=>{f.classList.toggle('on');$('#acts').style.visibility='visible'};
  f.onclick=e=>{if(e.target.closest('.speak'))return;flip()};
  $('#sp').onclick=()=>say(c.w);$('#sp2').onclick=()=>say(c.w+'. '+(c.e||''));
  app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{
    const knew=b.dataset.a==='1';const isNew=!seen(id);collect(id,knew?20:5);
    if(!isNew&&knew)award(id,'rec',true);
    G.res[id]=G.review?knew:true;G.i++;save();gDiscover();
  });
}

// Baggage claim (match meanings to suitcases)
function gBaggage(){
  const order=shuffle(G.ids);let k=0;const wrongOnce={};
  function draw(){
    if(k>=order.length){G.i=G.ids.length;return finish()}
    G.i=k;const id=order[k],c=CARDS[id];
    app.innerHTML=gtop()+`<div class="tag"><small>Find the word for</small>${esc(c.d)}</div>
    <div class="belt"><div class="bags">${G.ids.map(b=>`<button class="bag ${order.indexOf(b)<k?'gone':''}" data-id="${b}">${esc(CARDS[b].w)}</button>`).join('')}</div></div>
    <div class="feedback" id="fb"></div>`;
    wireQuit();
    app.querySelectorAll('.bag').forEach(b=>b.onclick=()=>{
      if(b.dataset.id===id){
        if(!wrongOnce[id])mark(id,'rec',true);
        sparks(b);b.classList.add('gone');autoSay(c.w);k++;setTimeout(draw,reduce?150:550);
      }else{
        shake(b);if(!wrongOnce[id]){wrongOnce[id]=1;mark(id,'rec',false)}
        const fb=$('#fb');fb.className='feedback show no';fb.innerHTML=`That's <b>${esc(CARDS[b.dataset.id].w)}</b>: ${esc(CARDS[b.dataset.id].d)}`;
      }
    });
  }
  draw();
}

// Gate change (multiple choice, gap sentence or definition)
function gChoice(mixed){
  if(G.i>=G.ids.length)return finish();
  const id=G.ids[G.i],c=CARDS[id];const gp=gapOf(c);
  const opts=shuffle([id].concat(distractors(id,3)));
  const prompt=gp?`${esc(gp.before)}<span class="blank">&nbsp;</span>${esc(gp.after)}`:`Which word means: <span style="color:#1F6FA8">${esc(c.d)}</span>?`;
  const label=o=>o===id&&gp?gp.form:CARDS[o].w;
  app.innerHTML=gtop()+`<div class="prompt" id="pr">${prompt}</div><div class="opts">${opts.map(o=>`<button class="opt" data-id="${o}">${esc(label(o))}</button>`).join('')}</div>
  <div class="feedback" id="fb"></div><div id="nx" style="margin-top:14px"></div>`;
  wireQuit();
  let done=false;
  app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
    if(done)return;done=true;const ok=b.dataset.id===id;mark(id,'rec',ok);
    app.querySelectorAll('.opt').forEach(o=>{if(o.dataset.id===id)o.classList.add('ok');else if(o===b)o.classList.add('no');else o.classList.add('dim')});
    const fb=$('#fb');fb.className='feedback show '+(ok?'ok':'no');
    fb.innerHTML=(ok?CHEERS[Math.floor(Math.random()*CHEERS.length)]:`The answer is <b>${esc(gp?gp.form:c.w)}</b>.`)+`<small>${c.i||''} ${esc(c.w)} – ${esc(c.d)}</small>`;
    if(ok){sparks(b);$('#pr').classList.add('pop')}else shake(b);
    autoSay(c.w);
    $('#nx').innerHTML=`<button class="btn wide sky" id="next">Next</button>`;$('#next').onclick=()=>{G.i++;mixed?gCheck():gChoice()};$('#next').focus();
  });
}

// Postcard home (typing)
function lev(a,b){const m=[];for(let i=0;i<=b.length;i++)m[i]=[i];for(let j=0;j<=a.length;j++)m[0][j]=j;for(let i=1;i<=b.length;i++)for(let j=1;j<=a.length;j++)m[i][j]=Math.min(m[i-1][j-1]+(b[i-1]===a[j-1]?0:1),m[i][j-1]+1,m[i-1][j]+1);return m[b.length][a.length]}
const norm=s=>s.toLowerCase().replace(/[’']/g,"'").replace(/[^a-z' -]/g,'').replace(/\s+/g,' ').trim();
function gType(mixed){
  if(G.i>=G.ids.length)return finish();
  const id=G.ids[G.i],c=CARDS[id];const gp=gapOf(c);const ans=gp?gp.form:c.w;
  let hints=0;
  const pattern=()=>ans.split('').map((ch,i)=>ch===' '?'  ':(i<hints||i===0)?ch:'_').join(' ');
  app.innerHTML=gtop()+`<div class="postcard"><div class="stamp">${c.i||'✉️'}</div>
   <p>${gp?`${esc(gp.before)}<span class="blank">&nbsp;</span>${esc(gp.after)}`:`<span class="muted" style="font-size:14px">Write the word for:</span><br>${esc(c.d)}`}</p></div>
   <input class="typein" id="in" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type the missing word">
   <div class="hintline" id="hl">${pattern()}</div>
   <div class="row"><button class="btn ghost" id="hint">Hint</button><button class="btn sky" id="chk">Check</button></div>
   <div class="feedback" id="fb"></div><div id="nx" style="margin-top:14px"></div>`;
  wireQuit();
  const inp=$('#in');setTimeout(()=>inp.focus(),50);
  let done=false;
  $('#hint').onclick=()=>{if(done)return;hints++;if(hints===1&&gp){const fb=$('#fb');fb.className='feedback show ok';fb.style.background='var(--sun2)';fb.style.color='#7A5A00';fb.innerHTML=`Meaning: ${esc(c.d)}`}else{$('#hl').textContent=pattern()}};
  const check=()=>{
    if(done)return;const v=norm(inp.value);if(!v){shake(inp);return}
    done=true;const target=norm(ans);const d=lev(v,target);
    const exact=v===target, close=!exact&&target.length>=5&&d===1;
    const ok=exact||close;
    mark(id,exact&&hints<2?'prod':'rec',ok);
    const fb=$('#fb');fb.style.background='';fb.style.color='';fb.className='feedback show '+(ok?'ok':'no');
    fb.innerHTML=exact?`${CHEERS[Math.floor(Math.random()*CHEERS.length)]}<small>${esc(c.e||c.d)}</small>`:close?`Almost! Watch the spelling: <b>${esc(ans)}</b><small>${esc(c.e||c.d)}</small>`:`It's <b>${esc(ans)}</b>.<small>${esc(c.e||c.d)}</small>`;
    if(ok){sparks(inp)}else shake(inp);
    inp.disabled=true;autoSay(ans);
    $('#nx').innerHTML=`<button class="btn wide sky" id="next">Next</button>`;$('#next').onclick=()=>{G.i++;mixed?gCheck():gType()};$('#next').focus();
  };
  $('#chk').onclick=check;inp.onkeydown=e=>{if(e.key==='Enter')check()};
}
// Boarding check: mixed
function gCheck(){if(G.i>=G.ids.length)return finish();(G.i%2?gType:gChoice)(true)}

/* ---------- results ---------- */
function finish(){
  const g=G;G=null;
  if(g.origin==='path'){S.last[g.route]=g.k;if(ORDER.includes(g.k)){S.lastG=S.lastG||{};S.lastG[g.route]=g.k}}
  S.steps++;save();
  const ids=Object.keys(g.res);
  const right=ids.filter(id=>g.res[id]).length;
  const isDisc=g.k==='discover'&&!g.review;
  const stop=stopOf(g.stop);
  const x=stop?status(stop):null;
  const wrong=ids.filter(id=>!g.res[id]);
  const ups=isDisc?[]:ids.filter(id=>tier(id)>(g.bt[id]||0));
  const pct=ids.length?Math.round(right/ids.length*100):0;
  const head=isDisc?{e:'📖',t:`${ids.length} new word${ids.length===1?'':'s'} in your journal`}
    :g.k==='check'?{e:pct>=90?'🏅':pct>=60?'🎫':'💪',t:`Test: ${right} of ${ids.length} (${pct}%)`}
    :g.k==='discover'?{e:'🔁',t:`${ids.length} cards reviewed`}
    :right===ids.length?{e:'🌟',t:'Perfect trip!'}:right>=ids.length*.6?{e:'🎉',t:`${right} of ${ids.length} – great!`}:{e:'💪',t:`${right} of ${ids.length} – keep going`};
  const order=isDisc?ids:wrong.concat(ids.filter(id=>g.res[id]));
  logStep(g,ids.length,isDisc?ids.length:right);const askFb=wantFeedback();
  app.innerHTML=`<div class="res-head"><div class="big">${head.e}</div><h1>${head.t}</h1>
   ${ups.length?`<p class="chip" style="background:var(--teal2);color:#167A6E">⬆ ${ups.length} word${ups.length===1?'':'s'} moved up a level</p> `:''}
   ${S.steps===3?'<p class="chip" style="background:var(--sun2);color:#8A6500">⭐ Daily goal reached!</p>':`<p class="muted">${Math.min(S.steps,3)} of 3 steps today</p>`}</div>
   ${askFb?feedbackHTML():''}
   ${wrong.length&&!isDisc?`<p style="font-weight:800;margin:14px 4px 0">${g.k==='discover'?'Still tricky':'Practise these again'}</p>`:''}
   <div class="words">${order.map(id=>{const c=CARDS[id];const sc=pctOf(id);const b=g.before[id]==null?0:g.before[id];const d=sc-b;const t=tier(id);const up=ups.includes(id);
     return `<div class="wline ${g.res[id]===false?'miss':''}"><span class="e">${c.i||'📌'}</span><span class="wl"><b>${esc(c.w)}</b><small class="${up?'upl':''}">${up?'⬆ ':''}${TIERS[t].n}</small></span>${isDisc?'':`<span class="mark ${d>0?'up':d<0?'down':''}">${d>0?'+'+d:d<0?d:''}</span>`}<span class="sc"><span class="meter"><i style="width:${b}%;background:${TIERS[t].c}" data-to="${sc}"></i></span>${dots(t)}</span></div>`}).join('')}</div>
   ${x&&['explored','mastered'].includes(x.state)&&g.origin==='path'?`<div class="card" style="text-align:center;margin-bottom:14px">🛂 <b>${esc(stop.name)}</b> is stamped in your passport: <b>${x.state}</b>!</div>`:''}
   <div style="display:grid;gap:10px">${
     g.origin==='path'&&isDisc?`<div class="row"><button class="btn sky" id="more5" ${nextNew()?'':'disabled'}>🃏 5 more new words</button><button class="btn" id="prac">🧳 Practise them</button></div><button class="btn ghost wide" id="home">Back to the map</button>`
     :g.origin==='path'?`<button class="btn wide" id="cont">Continue your trip</button><button class="btn ghost wide" id="home">Back to the map</button>`
     :`${wrong.length&&!isDisc?`<button class="btn wide" id="again">Practise the ${wrong.length} tricky word${wrong.length===1?'':'s'}</button>`:''}<button class="btn ${wrong.length&&!isDisc?'ghost':''} wide" id="back">${g.origin==='journal'?'Back to the journal':'Back to the map'}</button>`}</div>`;
  requestAnimationFrame(()=>setTimeout(()=>app.querySelectorAll('[data-to]').forEach(i=>i.style.width=i.dataset.to+'%'),60));
  const on=(sel,fn)=>{const el=$(sel);if(el)el.onclick=fn};
  if(askFb){const box=$('#fbbox');wireFeedback(box,sent=>{box.innerHTML=sent?'<b>Thank you!</b> Your feedback helps to make Wordtrip better.':'';if(!sent)box.remove()})}
  on('#cont',()=>{tab='trip';rollDay();startGame(nextStep())});
  on('#more5',()=>{const n=nextNew();if(n)startGame(n)});
  on('#prac',()=>{const p=planGame(ORDER.includes((S.lastG||{})[g.route])?ORDER[(ORDER.indexOf(S.lastG[g.route])+1)%ORDER.length]:'baggage',stopOf(g.stop)||STOPS[0]);startGame(p&&p.ids.length>=3?p:(nextPractice()||nextStep()))});
  on('#home',()=>{tab='trip';render()});
  on('#back',()=>{tab=g.origin==='journal'?'journal':'trip';render()});
  on('#again',()=>{
    if(wrong.length<3)startGame({k:'discover',stop:g.stop,ids:wrong,review:true},true,g.origin);
    else{const k=g.k==='baggage'?'gate':g.k==='check'||g.k==='discover'?'gate':g.k;startGame({k,stop:g.stop,ids:shuffle(wrong)},true,g.origin)}});
}

/* ---------- practice from anywhere ---------- */
const PSIZE={discover:12,baggage:6,gate:10,postcard:8,check:10};
function practiceSheet(ids,title,sub,origin){
  ids=ids.filter(id=>seen(id)&&CARDS[id]);
  if(!ids.length){toast('No words here yet.');return}
  const modes=[['discover','🃏','Look through the cards','Flip them and check what you remember'],['baggage','🧳','Baggage claim','Match words and meanings'],['gate','🚪','Gate change','Pick the word for the gap'],['postcard','✉️','Postcard home','Type the missing word'],['check','🎫','Test yourself','A mixed test with a score']];
  const v=sheet(`<h2>${esc(title)}</h2><p class="muted" style="margin-bottom:8px">${esc(sub)} · ${ids.length} word${ids.length===1?'':'s'}</p>${tierBar(ids,10)}
   <div class="list">${modes.map(([k,e,n,d])=>{const ok=k==='discover'||ids.length>=3;const m=Math.min(ids.length,PSIZE[k]);return `<button class="lbtn" data-k="${k}" ${ok?'':'disabled style="opacity:.5"'}><span class="e">${e}</span><span>${n}<small>${ok?`${d} · ${m} word${m===1?'':'s'}`:'Choose at least 3 words'}</small></span></button>`}).join('')}</div>
   ${ids.length>PSIZE.check?`<p class="muted" style="font-size:13px;margin:0 2px 12px">The words you know least well come first.</p>`:''}
   <button class="btn ghost wide" id="close">Close</button>`);
  v.querySelector('#close').onclick=()=>v.remove();
  v.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(b.disabled)return;v.remove();const k=b.dataset.k;
    const pick=shuffle(weakest(ids,PSIZE[k]));
    startGame({k,stop:CARDS[pick[0]].stop,ids:pick,review:k==='discover'},true,origin)});
}

/* ---------- journal ---------- */
let jf={q:'',f:'all',sel:null};
function renderJournal(){
  const groups=STOPS.map(s=>({name:s.name,icon:s.icon,ids:s.ids})).concat(S.packs.map(p=>({name:p.name,icon:p.icon,ids:p.ids})));
  const all=Object.keys(S.c).filter(id=>CARDS[id]);const due=dueIds();
  app.innerHTML=`<div class="top"><div class="logo"><span class="dot">📖</span><div>Journal<small>${all.length} words collected</small></div></div></div>
  ${all.length?`<div class="card" style="margin-bottom:14px"><div class="pc-head"><div><b class="pc-big">${tierCounts(all)[4]}</b> of ${all.length} mastered</div><div class="pc-m">${due.length?`<b>${due.length}</b> to review`:'All fresh ✨'}</div></div>${tierBar(all,14)}${tierLegend(all)}
   <div class="row" style="margin-top:12px"><button class="btn sky small" id="pAll">🎯 Practise</button><button class="btn small" id="pTest">🎫 Test me</button></div>
   <p class="muted" id="scope" style="font-size:13px;margin:8px 2px 0"></p></div>`:''}
  <input class="search" id="q" placeholder="Search your words" value="${esc(jf.q)}">
  <div class="chips">${[['all','All'],['practice','Needs practice'],['due','To review'],['mastered','Mastered']].map(([k,n])=>`<button data-f="${k}" class="${jf.f===k?'on':''}">${n}</button>`).join('')}<button id="selBtn" class="${jf.sel?'on':''}">${jf.sel?'✓ Selecting':'☐ Select words'}</button></div>
  <div id="jl"></div><div id="selbar"></div>`;
  let visible=[];
  const draw=()=>{
    const q=jf.q.toLowerCase().trim();let html='';visible=[];
    groups.forEach((gr,gi)=>{
      let ids=gr.ids.filter(seen);const got=ids.length;
      if(q)ids=ids.filter(id=>CARDS[id].w.toLowerCase().includes(q)||(CARDS[id].d||'').toLowerCase().includes(q));
      if(jf.f==='practice')ids=ids.filter(id=>tier(id)<3);
      if(jf.f==='due')ids=ids.filter(isDue);
      if(jf.f==='mastered')ids=ids.filter(id=>tier(id)===4);
      if(!ids.length)return;visible=visible.concat(ids);
      const mast=gr.ids.filter(id=>tier(id)===4).length;
      html+=`<div class="sec jsec"><h2>${gr.icon} ${esc(gr.name)}</h2>${jf.sel?`<button class="btn ghost small" data-all="${gi}">Select all</button>`:`<button class="btn ghost small" data-g="${gi}">Practise</button>`}</div>
      <div class="jmeta">${got}/${gr.ids.length} collected · ${mast} mastered</div>${tierBarFull(gr.ids,6)}
      <div class="grid" style="margin-top:10px">${ids.map(id=>{const c=CARDS[id];const t=tier(id);const on=jf.sel&&jf.sel.has(id);return `<button class="tile ${on?'picked':''}" data-id="${id}" style="border-bottom-color:${TIERS[t].c}">${jf.sel?`<span class="tick">${on?'✓':''}</span>`:''}<span class="e">${c.i||'📌'}</span><b>${esc(c.w)}</b><span class="tl">${dots(t)}<small>${TIERS[t].n}</small></span></button>`}).join('')}</div>`;
    });
    $('#jl').innerHTML=html||`<div class="empty"><div class="big">🧳</div>${all.length?'No words match.':'Your journal is still empty. Start your trip to collect words!'}</div>`;
    const sc=$('#scope');if(sc)sc.textContent=visible.length&&visible.length<all.length?`Practise and Test use the ${visible.length} word${visible.length===1?'':'s'} shown below.`:'';
    $('#jl').querySelectorAll('.tile').forEach(b=>b.onclick=()=>{const id=b.dataset.id;if(jf.sel){jf.sel.has(id)?jf.sel.delete(id):jf.sel.add(id);draw()}else cardSheet(id)});
    $('#jl').querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const gr=groups[+b.dataset.g];practiceSheet(gr.ids.filter(seen),gr.icon+' '+gr.name,'Practise this stop','journal')});
    $('#jl').querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{const gr=groups[+b.dataset.all];const ids=gr.ids.filter(seen);const allOn=ids.every(id=>jf.sel.has(id));ids.forEach(id=>allOn?jf.sel.delete(id):jf.sel.add(id));draw()});
    $('#selbar').innerHTML=jf.sel?`<div class="selbar"><span><b>${jf.sel.size}</b> selected</span><button class="btn ghost small" id="selX">Cancel</button><button class="btn small" id="selGo" ${jf.sel.size?'':'disabled'}>Practise these</button></div>`:'';
    if(jf.sel){$('#selX').onclick=()=>{jf.sel=null;renderJournal()};$('#selGo').onclick=()=>{if(jf.sel.size){const picked=[...jf.sel];jf.sel=null;renderJournal();practiceSheet(picked,'Your selection','Words you picked','journal')}}}
  };
  $('#q').oninput=e=>{jf.q=e.target.value;draw()};
  app.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{jf.f=b.dataset.f;app.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));draw()});
  $('#selBtn').onclick=()=>{jf.sel=jf.sel?null:new Set();renderJournal()};
  const pa=$('#pAll');if(pa)pa.onclick=()=>{const label={all:'All your words',practice:'Words that need practice',due:'Words to review',mastered:'Your mastered words'}[jf.f];practiceSheet(visible.length?visible:all,'Practise',jf.q?`Search: ${jf.q}`:label,'journal')};
  const pt=$('#pTest');if(pt)pt.onclick=()=>{const pool=visible.length?visible:all;if(pool.length<3){toast('Collect at least 3 words first.');return}startGame({k:'check',stop:CARDS[pool[0]].stop,ids:shuffle(pool).slice(0,10)},true,'journal')};
  draw();
}
function cardSheet(id){
  const c=CARDS[id];const sc=pctOf(id);const t=tier(id);const gp=gapOf(c);const stp=stopOf(c.stop);const cs=S.c[id]||{};
  const next=t===4?'Mastered! It will come back now and then so you keep it.':t===3&&!cs.p?'Type it correctly once (Postcard home) to master it.':t===3?'Get it right on another day to master it.':t===0?'Practise it a few times to move it up.':'Keep practising on different days – that is what makes words stick.';
  const ago=cs.l?(daysSince(cs.l)===0?'today':daysSince(cs.l)===1?'yesterday':daysSince(cs.l)+' days ago'):'';
  const v=sheet(`<div style="display:flex;align-items:center;gap:14px"><span style="font-size:52px">${c.i||'📌'}</span><div style="flex:1"><h2 style="font-size:28px">${esc(c.w)}</h2><span class="muted">${esc(c.t||'')}${stp?' · '+esc(stp.name):''}</span></div><button class="speak" id="sp">🔊</button></div>
   <p style="font-size:18px;font-weight:700">${esc(c.d)}</p>
   ${c.e?`<div class="card" style="background:var(--sky2);box-shadow:none">${gp?`${esc(gp.before)}<b style="color:#1F6FA8">${esc(gp.form)}</b>${esc(gp.after)}`:esc(c.e)}</div>`:''}
   ${c.x?`<p>💡 ${esc(c.x)}</p>`:''}${c.h?`<p>🇩🇪 ${esc(c.h)}</p>`:''}
   <div class="card" style="margin-top:12px"><div style="display:flex;align-items:center;justify-content:space-between"><b>${TIERS[t].n}</b>${dots(t)}</div>
   <div class="meter" style="height:12px;margin:8px 0"><i style="width:${sc}%;background:${TIERS[t].c}"></i></div>
   <p class="muted" style="margin:0">${next}${ago?` Last practised ${ago}.`:''}</p></div>
   <button class="btn ghost wide" id="close" style="margin-top:14px">Close</button>`);
  v.querySelector('#sp').onclick=()=>say(c.w+'. '+(c.e||''));v.querySelector('#close').onclick=()=>v.remove();
}

/* ---------- passport ---------- */
function renderPassport(){
  const ids=Object.keys(S.c).filter(id=>CARDS[id]);
  const mast=ids.filter(id=>tier(id)===4).length;
  const stamped=STOPS.filter(s=>['explored','mastered'].includes(status(s).state)).length;
  const stamp=s=>{const x=status(s);const cls=['arrived','explored','mastered'].includes(x.state)?x.state:'';const lab={arrived:'Arrived',explored:'Explored',mastered:'Mastered',started:`${x.col}/${x.n} words`,none:'Not visited yet'}[x.state];
    return `<div class="stamp2 ${cls}"><div class="ring">${s.icon}</div><b>${esc(s.name)}</b><small>${lab}</small></div>`};
  app.innerHTML=`<div class="top"><div class="logo"><span class="dot">🛂</span><div>Passport<small>Your stamps</small></div></div></div>
  <div class="passport"><div class="crest">🌍</div><h1>Passport</h1><div style="opacity:.8;font-weight:700">Wordtrip · Traveller</div>
   <div class="stats"><div><b>${ids.length}</b><span>Words</span></div><div><b>${mast}</b><span>Mastered</span></div><div><b>${stamped}/${STOPS.length}</b><span>Stops</span></div></div></div>
  <div class="pages"><h3 style="margin-bottom:14px">Base Camp</h3><div class="stamps">${STOPS.map(stamp).join('')}</div>
  ${S.packs.length?`<h3 style="margin:22px 0 14px">Teacher lists</h3><div class="stamps">${S.packs.map(p=>stamp(stopOf('pack:'+p.id))).join('')}</div>`:''}</div>
  <div class="card" style="margin-top:14px"><b>How stamps work</b><p class="muted" style="margin:6px 0 0">🔵 <b>Arrived</b>: all words discovered · 🟢 <b>Explored</b>: most words practised well · 🟡 <b>Mastered</b>: most words known on different days and typed correctly at least once.</p></div>`;
}

/* ---------- more: import, settings ---------- */
function parseList(txt){
  const lines=txt.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  let sep='\t';
  if(!lines.some(l=>l.includes('\t'))){sep=lines.some(l=>/ [-–] /.test(l))?/ [-–] /:lines.some(l=>l.includes(';'))?';':','}
  const out=[],bad=[];
  lines.forEach(l=>{const parts=typeof sep==='string'?l.split(sep):l.split(sep);const w=(parts.shift()||'').trim();const d=parts.join(typeof sep==='string'?sep:' – ').trim();if(w&&d)out.push({w,d});else bad.push(l)});
  return{cards:out,bad};
}
function renderMore(){
  app.innerHTML=`<div class="top"><div class="logo"><span class="dot">⚙️</span><div>More<small>Lists & settings</small></div></div></div>
  
  <div class="list">
   ${ONLINE&&!standalone()?`<button class="lbtn" id="inst"><span class="e">📲</span><span>Install Wordtrip on your phone<small>Opens like an app and also works offline</small></span></button>`:''}
   ${API?`<button class="lbtn" id="cls"><span class="e">🏫</span><span>Class: ${esc(S.cls||'not chosen')}<small>Tap to change · only used for anonymous class totals</small></span></button>`:''}
   ${API?`<button class="lbtn" id="fb"><span class="e">💬</span><span>Send feedback<small>Tell your teacher what works and what doesn't – anonymously</small></span></button>`:''}
   <a class="lbtn" href="${esc(ggLink())}" target="_blank" rel="noopener"><span class="e">🏋️</span><span>Grammar Gym ↗<small>The sister app for grammar, spelling and style</small></span></a>
  </div>
  <div class="sec"><h2>Your own word lists</h2></div>
  <div class="card" style="margin-top:4px"><h2 style="font-size:20px">📥 Add a word list</h2>
   <p class="muted" style="margin:6px 0 0">For teachers: paste a Quizlet export (word, tab, definition – one card per line). It becomes a new stop on the map.</p>
   <label class="label" for="pn">Name of the list</label><input class="field" id="pn" placeholder="e.g. Aims & ambitions">
   <label class="label" for="pt">Cards</label><textarea id="pt" placeholder="ambition&#9;a strong wish to achieve something&#10;goal&#9;something you want to achieve"></textarea>
   <div id="pv"></div>
   <button class="btn wide teal" id="add" style="margin-top:10px">Create the stop</button></div>
  ${S.packs.length?`<div class="sec"><h2>Your lists</h2></div>${S.packs.map(p=>`<div class="pack"><span class="e">${p.icon}</span><span class="meta"><b>${esc(p.name)}</b><small class="muted">${p.cards.length} words</small></span><button class="btn ghost small" data-del="${esc(p.id)}">Remove</button></div>`).join('')}`:''}
  <div class="sec"><h2>Voice</h2></div>
  <div class="card"><label class="tog"><input type="checkbox" id="auto" ${autoOn()?'checked':''}><span>Read words aloud automatically in games<small>You can still tap 🔊 on a card to hear a word.</small></span></label></div>
  <div class="card" style="margin-top:10px">${(()=>{const vs=loadVoices();const cur=curVoice();
    if(!vs.length)return `<p style="margin:0"><b>No English voice found on this device.</b></p><p class="muted">The words are read by a German voice, which is why it sounds funny. Add an English voice in your device settings (Windows: Settings › Time &amp; language › Speech › Manage voices; iPhone/iPad: Settings › Accessibility › Spoken Content › Voices), then reload. In Chrome or Edge, English voices are usually already there.</p>`;
    return `<label class="label" for="vsel" style="margin-top:0">English voice</label><select class="field" id="vsel">${vs.map(v=>`<option value="${esc(v.name)}" ${cur&&v.name===cur.name?'selected':''}>${esc(v.name.replace(/^(Microsoft|Google)\s*/,''))} (${esc(v.lang)})</option>`).join('')}</select>
    <label class="label" for="vrate">Speed</label><input type="range" id="vrate" min="0.6" max="1.2" step="0.05" value="${S.rate||.92}" style="width:100%;margin:6px 0 12px">
    <button class="btn ghost small" id="vtest">🔊 Test: "Have a lovely trip!"</button>
    <p class="muted" style="font-size:13px;margin:10px 0 0">Voices come from your device and browser, so the list is different on every computer and phone. Names with "Natural" or "Online" usually sound best.</p>`})()}</div>
  <div class="sec"><h2>Your trip</h2></div>
  <div class="list">
   <button class="lbtn" id="redo"><span class="e">🎒</span><span>Take the quick check again<small>Skip Base Camp stops you already know</small></span></button>
   <button class="lbtn" id="reset"><span class="e">🧹</span><span>Start a new trip<small>Deletes all progress on this device</small></span></button>
  </div>
  <p class="muted" style="text-align:center;margin-top:20px">Your progress is saved only on this device. No account, no names. Only anonymous class totals are counted.<br>Wordtrip · Base Camp</p>
  ${API?`<p style="text-align:center"><button class="link" id="tch">For teachers</button></p>`:''}`;
  const pv=()=>{const r=parseList($('#pt').value);$('#pv').innerHTML=$('#pt').value.trim()?`<div class="prev"><b>${r.cards.length} cards found</b>${r.bad.length?` · <span style="color:var(--bad)">${r.bad.length} line(s) skipped</span>`:''}<table>${r.cards.slice(0,4).map(c=>`<tr><td>${esc(c.w)}</td><td>${esc(c.d)}</td></tr>`).join('')}</table>${r.cards.length>4?`<span class="muted">… and ${r.cards.length-4} more</span>`:''}</div>`:''};
  $('#pt').oninput=pv;
  $('#add').onclick=()=>{
    const r=parseList($('#pt').value);const name=$('#pn').value.trim()||'My list';
    if(r.cards.length<4){toast('Please paste at least 4 cards.');return}
    const icons=['🗽','🏙️','🎓','🌐','🎬','📚','🌱','🚀'];
    const p={id:Date.now().toString(36),name,icon:icons[S.packs.length%icons.length],cards:r.cards};
    S.packs.push(p);registerPacks();S.route=p.id;save();toast('New stop created – Robin is on it!');tab='trip';render();
  };
  app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>confirmBox('Remove this list?','The words from this list and their progress will disappear from this device.','Remove',()=>{const id=b.dataset.del;const p=S.packs.find(p=>p.id===id);if(p)p.ids.forEach(x=>{delete S.c[x];delete CARDS[x]});S.packs=S.packs.filter(p=>p.id!==id);if(S.route===id)S.route='base';save();render()}));
  $('#auto').onchange=e=>{S.autoSay=e.target.checked;save()};
  const vsel=$('#vsel');if(vsel){vsel.onchange=()=>{S.voice=vsel.value;save();say('Hello! This is how I sound.')};$('#vrate').onchange=e=>{S.rate=+e.target.value;save();say('Have a lovely trip!')};$('#vtest').onclick=()=>say('Have a lovely trip!')}
  const on=(sel,fn)=>{const el=$(sel);if(el)el.onclick=fn};
  on('#inst',doInstall);on('#cls',()=>{delete S.cls;save();render()});on('#fb',feedbackSheet);on('#tch',teacherPage);
  $('#redo').onclick=()=>placement();
  $('#reset').onclick=()=>confirmBox('Start a new trip?','All your words, stamps and lists on this device will be deleted. This cannot be undone.','Delete everything',()=>{S=fresh();save();tab='trip';render()});
}
function confirmBox(t,txt,ok,fn){
  const v=sheet(`<h2>${esc(t)}</h2><p class="muted">${esc(txt)}</p><div class="row"><button class="btn ghost" id="no">Cancel</button><button class="btn" id="yes">${esc(ok)}</button></div>`);
  v.querySelector('#no').onclick=()=>v.remove();v.querySelector('#yes').onclick=()=>{v.remove();fn()};
}

/* ---------- online: class, anonymous stats, feedback, install, Grammar Gym ---------- */
const ONLINE=/^https?:$/.test(location.protocol)&&window.top===window;
let API=false,CLASSES=['9E','GK Q1','GK Q3'],GG='https://grammar-gym.jerathie.workers.dev';
const qsCls=(()=>{try{return new URLSearchParams(location.search).get('cls')}catch(e){return null}})();
function post(path,data){if(!API)return;try{fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data),keepalive:true}).catch(()=>{})}catch(e){}}
function ggLink(){return GG.replace(/\/$/,'')+'/'+(S.cls&&S.cls!=='Other'?'?cls='+encodeURIComponent(S.cls):'')}
if(ONLINE)fetch('/api/classes').then(r=>r.ok?r.json():null).then(d=>{
  if(!d||!Array.isArray(d.classes))return;API=true;if(d.classes.length)CLASSES=d.classes;if(d.grammarGym)GG=d.grammarGym;
  if(qsCls&&(CLASSES.includes(qsCls)||qsCls==='Other')){S.cls=qsCls;save()}
  try{if(qsCls)history.replaceState(null,'',location.pathname+location.hash)}catch(e){}
  if(!G&&!document.querySelector('.veil'))render();
}).catch(()=>{});
function needClass(){return API&&S.placed&&S.cls===undefined}
function renderClass(){
  showNav(false);
  app.innerHTML=`<div class="welcome">${avatar('happy')}<h1>Which class are you in?</h1>
  <p>This only counts how much each class practises – anonymously. No names, nothing you type.</p>
  <div style="display:grid;gap:10px;max-width:360px;margin:0 auto">${CLASSES.map(c=>`<button class="btn ghost wide" data-cl="${esc(c)}">${esc(c)}</button>`).join('')}
  <button class="btn ghost wide" data-cl="Other" style="color:var(--soft)">None of these</button></div></div>`;
  app.querySelectorAll('[data-cl]').forEach(b=>b.onclick=()=>{S.cls=b.dataset.cl;save();render()});
}
function logStep(g,n,ok){S.rc=(S.rc||0)+1;save();post('/api/step',{cls:S.cls||'Other',k:g.k,stop:String(g.stop||'').startsWith('pack:')?'list':g.stop,n,ok})}
function wantFeedback(){return API&&(S.rc||0)>=6&&(S.rc||0)-(S.fbAt||0)>=(S.fbAt?25:6)}
function feedbackHTML(){return `<div class="card fbbox" id="fbbox"><b>Quick question: is Wordtrip helping you with your English?</b>
  <div class="row" style="margin-top:10px" id="fbh"><button class="btn ghost small" data-h="yes">Yes</button><button class="btn ghost small" data-h="abit">A bit</button><button class="btn ghost small" data-h="no">Not really</button></div>
  <label class="label" for="fbt">What would make it better? What is annoying? (optional – please no names)</label><textarea id="fbt" maxlength="600" style="min-height:80px;font-family:var(--body)"></textarea>
  <div class="row" style="margin-top:10px"><button class="btn ghost small" id="fbn">Not now</button><button class="btn small" id="fbs" disabled>Send</button></div></div>`}
function wireFeedback(root,done){
  let hv='';const q=s=>root.querySelector(s);
  root.querySelectorAll('#fbh [data-h]').forEach(b=>b.onclick=()=>{hv=b.dataset.h;root.querySelectorAll('#fbh [data-h]').forEach(x=>x.classList.toggle('on',x===b));q('#fbs').disabled=false});
  q('#fbn').onclick=()=>{S.fbAt=S.rc||0;save();done(false)};
  q('#fbs').onclick=()=>{S.fbAt=S.rc||0;save();post('/api/feedback',{cls:S.cls||'Other',helpful:hv,text:q('#fbt').value});done(true)};
}
function feedbackSheet(){
  const v=sheet(feedbackHTML()+'');
  wireFeedback(v,(sent)=>{v.remove();if(sent)toast('Thank you! Your feedback helps to make Wordtrip better.')});
}
// install as an app
const standalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
const UA=navigator.userAgent||'';
const isIOS=/iphone|ipad|ipod/i.test(UA)||(/macintosh/i.test(UA)&&navigator.maxTouchPoints>1);
const inApp=/instagram|fban|fbav|tiktok|snapchat|line\/|wv\)/i.test(UA);
let installEvt=null;
function installHidden(){try{return Date.now()<+(localStorage.getItem('wordtrip.installHide')||0)}catch(e){return false}}
function installMode(){if(!ONLINE||standalone())return '';if(installEvt)return 'prompt';if(inApp)return 'inapp';if(isIOS)return 'ios';return 'other'}
async function doInstall(){
  const m=installMode();
  if(m==='prompt'){installEvt.prompt();const r=await installEvt.userChoice.catch(()=>({}));installEvt=null;if(r.outcome==='accepted'){toast('Wordtrip is on your home screen!');showChip(false)}return}
  const share=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" style="vertical-align:-4px"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/></svg>`;
  const body=m==='ios'?`<h2>Wordtrip on your iPhone</h2><ol class="steps"><li>Tap the <b>Share</b> button ${share} in Safari.</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>. Wordtrip is now on your home screen.</li></ol><p class="muted">In Chrome on iPhone: tap ${share} and choose “Add to Home Screen”.</p>`
   :m==='inapp'?`<h2>Open Wordtrip in your browser</h2><p>This app (e.g. Instagram) can't install Wordtrip. Tap the <b>⋯</b> menu, choose <b>Open in browser</b> – then tap “Install app” there.</p>`
   :`<h2>Install Wordtrip</h2><p>Open the browser menu (<b>⋮</b> or <b>⋯</b>) and choose <b>Install app</b> or <b>Add to Home screen</b>.</p><p class="muted">On a school computer this may be blocked – that's fine, the website works just as well.</p>`;
  const v=sheet(body+`<button class="btn wide" id="ok" style="margin-top:10px">OK</button>`);v.querySelector('#ok').onclick=()=>v.remove();
}
function showChip(on){
  let chip=$('#install');const m=on&&!installHidden()&&(installEvt||isIOS||inApp)?installMode():'';
  if(!m||m==='other'){if(chip)chip.remove();return}
  if(!chip){chip=document.createElement('div');chip.id='install';chip.className='ichip';
    chip.innerHTML=`<button class="ig"><img src="/icons/icon-192.png" alt="" width="28" height="28"><span>Install Wordtrip</span></button><button class="ix" aria-label="Hide for now">×</button>`;
    document.body.appendChild(chip);
    chip.querySelector('.ix').onclick=()=>{try{localStorage.setItem('wordtrip.installHide',Date.now()+14*864e5)}catch(e){}chip.remove()};
    chip.querySelector('.ig').onclick=doInstall;}
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(tab==='trip'&&!G&&S.placed)showChip(true)});
window.addEventListener('appinstalled',()=>{installEvt=null;showChip(false)});
if(ONLINE&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
// teacher page
function teacherPage(){
  showNav(false);let key='';try{key=localStorage.getItem('wordtrip.statskey')||''}catch(e){}
  app.innerHTML=`<div class="gtop"><button class="x" id="tq" aria-label="Back">✕</button><h2 style="font-size:20px">For teachers</h2></div>
  <div class="card"><p class="muted" style="margin-top:0">Anonymous totals per class and student feedback. Uses the same kind of password as Grammar Gym (Cloudflare secret <code>STATS_KEY</code>).</p>
  <label class="label" for="tk" style="margin-top:0">Password</label><input class="field" id="tk" type="password" value="${esc(key)}"><button class="btn small" id="tl">Show</button></div><div id="tout"></div>`;
  $('#tq').onclick=()=>{tab='more';render()};
  const load=()=>{const k=$('#tk').value.trim();if(!k)return;try{localStorage.setItem('wordtrip.statskey',k)}catch(e){}
    $('#tout').innerHTML='<p class="muted">Loading…</p>';
    fetch('/api/stats',{headers:{'x-stats-key':k}}).then(r=>r.json()).then(d=>{
      if(!d.ok){$('#tout').innerHTML='<p style="color:var(--bad);font-weight:700">Wrong password.</p>';return}
      const pc=(a,b)=>b?Math.round(a/b*100)+'%':'–';
      const tbl=(h,rows)=>`<div class="tscroll"><table class="st"><thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${h.length}" class="muted">No data yet</td></tr>`}</tbody></table></div>`;
      const sName=id=>(STOPMAP[id]&&STOPMAP[id].name)||(id==='list'?'Teacher lists':id);
      const agg=(rows,key)=>{const m={};rows.forEach(r=>{const k=r[key];m[k]=m[k]||{steps:0,answers:0,ok:0};m[k].steps+=r.steps;m[k].answers+=r.answers;m[k].ok+=r.ok});return m};
      const st=agg(d.byStop,'stop'),kd=agg(d.byKind,'kind');
      $('#tout').innerHTML=`<div class="sec"><h2>By class</h2><span>steps from ${esc(d.minSteps)} up</span></div>${tbl(['Class','Steps','Days','Right'],d.byClass.map(c=>[c.cls,c.steps,c.days,pc(c.ok,c.answers)]))}
       <div class="sec"><h2>By stop</h2></div>${tbl(['Stop','Steps','Right'],Object.keys(st).map(k=>[sName(k),st[k].steps,pc(st[k].ok,st[k].answers)]))}
       <div class="sec"><h2>By game</h2></div>${tbl(['Game','Steps','Right'],Object.keys(kd).map(k=>[(GAMES[k]||{}).name||k,kd[k].steps,pc(kd[k].ok,kd[k].answers)]))}
       <div class="sec"><h2>Feedback</h2><span>${d.feedback.length}</span></div>
       ${d.feedback.map(f=>`<div class="card" style="margin-bottom:8px"><b>${({yes:'Helpful',abit:'A bit helpful',no:'Not really helpful'})[f.helpful]||''}</b>${f.text?`<p style="margin:6px 0">${esc(f.text)}</p>`:''}<small class="muted">${esc(f.day)} · ${esc(f.cls)}</small></div>`).join('')||'<p class="muted">No feedback yet.</p>'}`;
    }).catch(()=>{$('#tout').innerHTML='<p class="muted">Could not load – are you online?</p>'})};
  $('#tl').onclick=load;if(key)load();
}

window.__wt={S:()=>S,CARDS,STOPS,nextStep,gapOf};
render();
})();
