/* ===== Wordtrip app ===== */
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],app=$('#app');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const iso=(n=0)=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const setOf=id=>SETS.find(s=>s.id===id),LISTS=()=>SETS.filter(s=>s.line==='list'),pl=(n,w)=>n+' '+w+(n===1?'':'s'),noun=s=>s.phr?'phrase':'word';

/* Class lists may be short: only a word with its German or its meaning. EN = the meaning, DE = the German, or the other one if it is missing. */
const EN=c=>c.d||c.h, DE=c=>c.h||c.d, LG=(c,x)=>x===c.h?'de':'en';

/* ---------- progress, only on this device ----------
   c[id] = {r: right answers, w: wrong answers, t: days typed correctly, d: next review day,
            h: last five results, newest at the end: x wrong, r right, t typed right without a hint}
   Phrases are never typed (several wordings are right): building one from its words counts like typing.
   sets[id] = {b: badge '' | s | g | d} */
const KEY='wordtrip-2';let S,mem;
const fresh=()=>({v:2,yr:0,cls:'',cur:'',c:{},sets:{},days:[],stars:[],last:{},tests:{},given:{},best:{},lists:{},own:{},hand:{},courses:{},left:{},back:'',auto:true,snd:true,rounds:0,fb:0});
try{localStorage.removeItem('wordtrip-v1');S=Object.assign(fresh(),JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){S=fresh()}
/* 30 Dec 2026: the devices left the set "analyse" for their own set; the progress moves with them */
const MOVED={'a-symbol':'symbol','a-metaphor':'metaphor','a-simile':'simile',imagery:'imagery',irony:'irony','an-extended-metaphor':'extended-metaphor',anaphora:'anaphora','a-tricolon':'triad',antithesis:'antithesis'};
function moveCards(){for(const k in MOVED){const a='analyse:'+k,b='devices:'+MOVED[k];if(S.c[a]&&!S.c[b])S.c[b]=S.c[a];delete S.c[a];if(S.stars.includes(a))S.stars=[...new Set(S.stars.map(x=>x===a?b:x))]}}
moveCards();
for(const i in S.lists)try{addList(i,S.lists[i])}catch(e){}
for(const i in S.own)try{addOwn(i)}catch(e){}
for(const i in S.courses)try{regCourse(i)}catch(e){}
if(S.yr===12)S.yr=11; // years 11 and 12 share one map
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){mem=S}};
const rec=id=>S.c[id]||(S.c[id]={r:0,w:0,t:[],d:''});
const seen=id=>!!S.c[id]&&S.c[id].r>0, known=id=>!!S.c[id]&&S.c[id].t.length>1;
const due=id=>seen(id)&&S.c[id].d<=iso();
const note=(c,x)=>c.h=((c.h||'')+x).slice(-5);
function mark(id,kind,ok,credit=true){
  const c=rec(id),ty=(kind==='type'||kind==='build'&&!!CARD[id]&&CARD[id].phr)&&credit;note(c,ok?(ty?'t':'r'):'x');
  if(ok){c.r++;c.l=iso();if(ty&&!c.t.includes(iso()))c.t.push(iso());c.d=iso([1,1,4,10,21][Math.min(4,c.t.length)])}
  else{c.w++;c.t=c.t.slice(0,1).filter(d=>d!==iso());c.d=iso(1)}
}
const again=id=>{const c=rec(id);c.r++;c.l=iso();note(c,'r')}; // right after a mistake in the same round: one tick. l = last day with a right answer
/* The sign of a word: 0 new · 1 wrong last time · 2 right last time · 3 ready for now (right twice in a row, at least once typed without a hint)
   · 4 gold = known (typed right on two different days). Progress from before the signs has no history: practised = 2. */
function sign(id){
  const c=S.c[id];if(!c||!c.r&&!c.w)return 0;if(known(id))return 4;
  const h=c.h||(c.r?'r':'x'),run=h.slice(h.lastIndexOf('x')+1);
  return !run?1:run.length>1&&run.includes('t')?3:2;
}
const stat=ids=>{const g=ids.map(sign),f=t=>g.filter(t).length;return{n:ids.length,p:ids.filter(seen).length,k:f(x=>x>3),y:f(x=>x>2),m:f(x=>x===2),o:f(x=>x<2)}};
const notReady=ids=>ids.filter(i=>sign(i)<3),check_=ids=>ids.filter(i=>sign(i)===3&&due(i)); // check_ = ready, but not typed on a second day yet
const readyT=ids=>{const x=stat(ids);return [[x.y,'ready'],[x.m,'nearly'],[x.o,'not yet']].filter(([n],i)=>n||!i&&!x.m).map(([n,t])=>`<b>${n}</b> ${t}`).join(' · ')};
const readyW=d=>d===1?'ready for tomorrow':d===0?'ready for today':'ready for now'; // d = days until the test
/* what "Practise" takes: the words that are not ready; if all are ready, those to check again today; otherwise everything */
const todo=ids=>[notReady(ids),check_(ids),ids].find(x=>x.length)||[];
const practT=(ids,w='word')=>{const a=notReady(ids).length,b=check_(ids).length;return a===ids.length?'Practise all '+a:a?`Practise the ${a} that ${a===1?'isn’t':'aren’t'} ready`:b?`Check ${pl(b,w)} again`:'Practise again'};
/* one line of advice under the numbers */
const readyH=ids=>{const x=stat(ids),b=check_(ids).length,r=x.y-x.k;return b?`${pl(b,'word')} to check again today. ${ids.every(i=>CARD[i].phr)?'Build':'Type'} ${b===1?'it':'them'} right and the ticks turn gold.`:r?'Words from one evening fade. Check the ready ones again tomorrow, then their ticks turn gold.':''};
const lit=ids=>{const s=stat(ids);return s.n&&s.k>=s.n*.7};
const ss=s=>S.sets[s.id]||(S.sets[s.id]={b:''});
const EX=s=>s.phr?['say','build']:s.ids.some(i=>CARD[i].e)?['match','gap','type']:['match','pick','type'];
const NAME={mix:'Practise',cards:'Cue cards',match:'Match',gap:'Gap sentence',pick:'Which word is it?',say:'What do you say?',build:'Build the phrase',type:'Type it',listen:'Listen and choose',round:'Five-minute round',silver:'Silver challenge',gold:'Gold challenge',free:'My practice list',plan:'Words for today',express:'Express'};
const PLAN={7:['place','guide','together','help','story','polite','nature','picture','tasks','explain','friends','media','school','family','london','manchester'],9:['discuss','englishes','chart','novel','work','auland','aulife','media','explain','help','school','friends','together','family'],
  8:['help','together','tasks','picture','explain','media','friends','school','family','place','guide','london','manchester','story','polite','nature'],
  10:['discuss','chart','novel','englishes','work','explain','tasks','media','help','auland','aulife'],
  11:['societyone','societytwo','aims','identity','dream','ukidentity','ukstate','migration','living','racism','mediarole','mediapower','aican','airogue','aislow','globeco','globchange','argue','analyse','devices','writing','discuss','chart','novel','englishes','work','explain','tasks','media']};
const YRS={7:['Year 7','British Isles'],8:['Year 8','USA road trip'],9:['Year 9','Australia and the world'],10:['Year 10','Topic islands'],11:['Years 11/12','Four semester topics']};
const plan=()=>PLAN[S.yr]||PLAN[7];
/* another year = another map. Each year remembers the station used last. */
function setYr(y){if(S.yr)S.last[S.yr]=S.cur;S.yr=y;S.cur=S.last[y]||plan()[0];save();location.hash==='#today'?render():go('today')}
/* My practice list: the + next to a word or a set. One list, kept until the student clears it. */
const from_=w=>new Set(w.map(i=>CARD[i].set)).size,mineT=w=>pl(w.length,'word')+(from_(w)>1?' from '+from_(w)+' sets':'');
const mine=()=>S.stars.filter(i=>CARD[i]),onList=ids=>ids.filter(i=>S.stars.includes(i)).length;
function put(ids){const u=new Set(S.stars);if(onList(ids)===ids.length)ids.forEach(i=>u.delete(i));else ids.forEach(i=>u.add(i));S.stars=[...u];save();paint()}
/* Order in practice and tests: new words, problems (wrong, then right once), ready ones, gold last. Within the same sign: to review first, then mixed.
   The exercise gets harder with the word: recognise it, then build or type it. */
const need=id=>sign(id)*2+(due(id)?0:1);
const pickIds=(ids,all=true)=>{const m=mix(ids).sort((a,b)=>need(a)-need(b));return all?m:m.slice(0,10)};
/* five-minute round: up to three gold words due for review, then problems and other words to review */
const roundIds=()=>{const a=mix(Object.keys(S.c).filter(i=>CARD[i]&&sign(i))),w=i=>sign(i)===1?0:due(i)?known(i)?2:1:known(i)?4:3,g=a.filter(i=>known(i)&&due(i)).slice(0,3);
  return pickIds([...g,...a.filter(i=>!g.includes(i)).sort((x,y)=>w(x)-w(y)).slice(0,12-g.length)])};
const kindFor=(id,j)=>{const c=CARD[id],x=S.c[id],n=x?x.r:0;return n?(c.phr?'build':'type'):c.phr?'say':j%2||!c.e?'pick':'gap'};
const canSilver=s=>{const x=stat(s.ids);return x.p>=x.n*.8};
function nextIn(s){
  if(s.ids.some(i=>sign(i)<2||due(i)&&!known(i)))return{k:'mix',set:s.id};
  if(!ss(s).b&&canSilver(s))return{k:'silver',set:s.id};
  return null;
}
function nextStep(){
  const t=plans().find(p=>p.todo.length);if(t)return{k:'plan',key:t.k,p:t,set:t.k==='mine'?undefined:t.k};
  const c=setOf(S.cur);if(c){const n=nextIn(c);if(n)return n}
  for(const id of plan()){const n=nextIn(setOf(id));if(n)return n}
  return{k:'round'};
}
const SOON={8:'The USA stations are coming soon. Until then, get ready in Berlin.',11:''};
function says(n){
  if(n.k==='round')return['All stations visited','Keep your words fresh with a five-minute round.','Start'];
  if(n.k==='plan')return['Test '+inDays(n.p.left),`${nameOf(n.key)}: ${stat(idsOf(n.key)).y} of ${idsOf(n.key).length} ${readyW(n.p.left)}, ${pl(n.p.todo.length,'word')} left for today.`,'Practise '+pl(n.p.todo.length,'word')];
  const s=setOf(n.set),x=stat(s.ids),w=noun(s)+'s';
  if(n.k==='silver')return[s.name,'You know this station well. Try for the silver badge.','Silver challenge'];
  return['Next stop: '+s.name,(SOON[S.yr]?SOON[S.yr]+' ':'')+(x.p||x.y?readyT(s.ids)+'.':s.about+'.'),'Practise'];
}

/*PLACES*/
/*MOTION*/
/*PLAN*/
/* ---------- pictures ---------- */
const BC={s:['#dfe4ea','#5a6470'],g:['#ffc933','#6b4a00'],d:['#a9e4f5','#14566b']},BN={s:'Silver',g:'Gold',d:'Diamond'};
const badgeG=(b,x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/9.5})"><circle r="9.5" fill="${BC[b][0]}" stroke="var(--plum)" stroke-width="2"/><path d="M0-5.2l1.5 3.3 3.6.4-2.7 2.4.8 3.500L0 2.600l-3.2 1.8.8-3.5-2.7-2.4 3.6-.4z" fill="${BC[b][1]}"/></g>`;
const badge=(b,c='')=>`<svg class="${c}" viewBox="-11 -11 22 22" aria-hidden="true">${badgeG(b,0,0,9.5)}</svg>`;
function ring(s,onPlum){ // picture of a set in its ring: ring = practised, yellow with a tick = 70 % known
  const x=stat(s.ids),l=lit(s.ids),b=ss(s).b,c=2*Math.PI*22;
  return `<svg class="r" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="18" fill="var(${onPlum?'--plum2':'--plum'})"/><g transform="translate(27 27) scale(1.12)">${PIC[SETPIC[s.id]||s.pic||'list']}</g><circle cx="27" cy="27" r="22" fill="none" stroke="${l?'#ffc933':onPlum?'var(--dim)':'var(--line)'}" stroke-width="4"/>${x.p&&!l?`<circle cx="27" cy="27" r="22" fill="none" stroke="${onPlum?'#fff':'var(--edge)'}" stroke-width="4" stroke-dasharray="${x.p/x.n*c} ${c}" transform="rotate(-90 27 27)"/>`:''}${l?`<circle cx="44" cy="44" r="8.500" fill="#ffc933" stroke="var(--plum)" stroke-width="2"/><path d="M40.200 44l2.800 2.800 5-5.400" fill="none" stroke="#2b1033" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>`:''}${b?badgeG(b,44,10,8.5):''}</svg>`}
const hearI='<svg class="i" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9c1.5 2 1.5 4 0 6"/></svg>';
const backI='<svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
/* the line on the start screen. old = numbers before the last round, so that the ring moves */
let old={},oldL={};
function map0(){
  const ln=(d,c,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" ${c==='#ffc933'?'pathLength="1" class="dr"':''} ${x}/>`;
  const tx=(x,y,t,s,a='middle',c='')=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="${a}" class="${c}">${t}</text>`;
  const cur=setOf(nextStep().set||S.cur)||{},bIds=SETS.filter(s=>s.line==='berlin').flatMap(s=>s.ids);
  const pic=(i,x,y,r,o=1)=>`<g transform="translate(${x} ${y}) scale(${(r/15).toFixed(2)})" opacity="${o}">${PIC[i]}</g>`;
  /* a station: picture inside, ring = practised, yellow ring and tick = 70 % known, yellow halo = next stop */
  const node=(x,y,r,ids,key,here,b,ic)=>{const s=stat(ids),l=lit(ids),c=2*Math.PI*r,f=v=>`${v/s.n*c} ${c}`,q=r*.72;
    return `${here?`<circle class="pulse" cx="${x}" cy="${y}" r="${r+5}" fill="none" stroke="#ffc933" stroke-width="3.500"/>`:''}<circle cx="${x}" cy="${y}" r="${r}" fill="var(--plum)" stroke="${l?'#ffc933':'var(--dim)'}" stroke-width="4"/>${s.p&&!l?`<circle class="arc" data-to="${f(s.p)}" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="${f(old[key]??s.p)}" transform="rotate(-90 ${x} ${y})"/>`:''}${pic(ic,x,y,r)}${l?`<g transform="translate(${x+q} ${y+q})"><g class="${oldL[key]===false?'newlit':''}"><circle r="7.500" fill="#ffc933" stroke="var(--plum)" stroke-width="2"/><path d="M-3.300 0l2.400 2.400 4.200-4.600" fill="none" stroke="#2b1033" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></g></g>`:''}${b?badgeG(b,x+q+2,y-q-1,9):''}`};
  const sub=ids=>{const s=stat(ids);return s.k?`${s.k} of ${s.n} gold`:s.p?`${s.p} of ${s.n} practised`:`${s.n} ${setOf(CARD[ids[0]].set).phr?'phrases':'words'}`};
  const shrt=ids=>{const s=stat(ids);return s.k||s.p?`${s.p} of ${s.n}`:'to revise'};
  const dead=(x,y,r=14)=>ghost(x,y,r)+pic('comic',x,y,r,.8);
  const st=(id,x,y,r)=>node(x,y,r,setOf(id).ids,id,cur.id===id,ss(setOf(id)).b,SETPIC[id]);
  const berlin=(x,y,r=16)=>node(x,y,r,bIds,'berlin',cur.line==='berlin','','berlin');
  const g=(to,label,x)=>`<g role="link" tabindex="0" data-to="${to}" aria-label="${label}">${x}</g>`;
  const ST=SETS.filter(s=>s.zone==='Scotland'),SI=ST.flatMap(s=>s.ids),scot=(x,y,r)=>node(x,y,r,SI,'scot',cur.zone==='Scotland','','scotland'),far=stat(SI).p||cur.zone==='Scotland'?'#ffc933':'var(--dim)',sc=()=>{const x=stat(SI);return x.p?`${x.p} of ${x.n}`:'3 stations'};
  const P=setOf('place').ids,G=setOf('guide').ids,L=setOf('london').ids,M=setOf('manchester').ids;
  const soon=(n,x)=>`<g role="button" tabindex="0" data-soon="${n}" aria-label="${n}, coming soon">${x}</g>`,ghost=(x,y,r,c='var(--dim)')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="var(--plum)" stroke="${c}" stroke-width="3" stroke-dasharray="4 3.5"/>`;
  const stn=(id,x,y,r,n,z,dy=r+20)=>g('set-'+id,setOf(id).name,st(id,x,y,cur.id===id?r+3:r)+tx(x,y+dy,n||setOf(id).name,z)+tx(x,y+dy+z+3,shrt(setOf(id).ids).replace('to revise',pl(setOf(id).ids.length,noun(setOf(id)))),z-2<14?14:z-2,'middle','s'));
  if(S.yr===8){ // road trip: outline from longitude and latitude, green highway signs
    const US='-124.7 48.4 -123 49 -95 49 -89.5 48 -84.5 46.5 -82.5 45.3 -82.5 43 -79 43.2 -76.5 44 -74.8 45 -71 45.300 -69 47.4 -67 45 -70.5 43 -70 41.7 -74 40.6 -75.8 37 -76 35.2 -79 33.4 -81.3 31.5 -80 27 -81 25.2 -82.7 28 -84 30 -89.500 30 -91 29.2 -94 29.6 -97.3 27.8 -97.4 25.9 -99.5 27.4 -101.5 29.8 -103.2 29 -106.5 31.8 -111 31.3 -114.8 32.5 -117.2 32.6 -120.6 34.6 -122.4 37.2 -124.3 40.3 -124 44'.split(' ').map(Number);
    const usa=(ox,oy,w,h,sg,z)=>{const P=(a,b)=>[ox+(a+125)/58*w,oy+(49-b)/24*h].map(Math.round),pt=[];for(let i=0;i<US.length;i+=2)pt.push(P(US[i],US[i+1]).join(' '));
      const C=[['New York',-74,40.7],['Savannah',-81.1,32.1],['Texas',-98.5,29.6],['San Francisco',-122.2,37.8]].map(([n,a,b])=>[n,...P(a,b)]),d=`M${C[0][1]} ${C[0][2]}L${C[1][1]} ${C[1][2]}Q${(C[1][1]+C[2][1])/2} ${C[1][2]-8} ${C[2][1]} ${C[2][2]}Q${(C[2][1]+C[3][1])/2} ${C[2][2]-4} ${C[3][1]} ${C[3][2]}`;
      return {ny:C[0],s:`<path d="M${pt.join('L')}Z" fill="var(--plum2)" stroke="var(--plum2)" stroke-width="8" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#2c130b" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#ffd98a" stroke-width="2" stroke-dasharray="8 8"/>${C.map(([n,x,y],i)=>{const [dx,dy,w]=sg[i],H=z*2+13;return soon(n,`<rect x="${x+dx}" y="${y+dy}" width="${w}" height="${H}" rx="7" fill="#17603c" stroke="#fff" stroke-width="2"/>${tx(x+dx+w/2,y+dy+z+3,n,z)}${tx(x+dx+w/2,y+dy+z*2+4,'coming soon',14,'middle','s')}${ghost(x,y,z,'#ffd98a')}${pic(['newyork','savannah','texas','sanfrancisco'][i],x,y,z+1)}`)}).join('')}`}};
    const UK=['place','guide','london','manchester'].flatMap(i=>setOf(i).ids),isl=(x,y,z)=>g('at-uk','British Isles',node(x,y,16,UK,'uk',cur.line==='uk','','london')+tx(x,y+z+16,'British Isles',z)+tx(x,y+2*z+18,shrt(UK),14,'middle','s')),fl=d=>`<path d="${d}" fill="none" stroke="var(--dim)" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 10"/>`;
    const a=usa(10,104,338,190,[[-114,-36,94],[-40,21,104],[-52,21,104],[21,-24,122]],15),b=usa(60,20,520,274,[[-138,-30,112],[24,-6,118],[-60,23,116],[25,-28,142]],17);
    return `<svg class="map p" viewBox="0 0 360 334" role="group" aria-label="Your road trip">${ln('M66 24H292','#ffc933')}${fl(`M296 38Q340 90 ${a.ny[1]+4} ${a.ny[2]-14}`)}${a.s}${isl(66,24,15)}${g('at-berlin','Berlin',berlin(292,24)+tx(258,55,'Berlin',15,'end')+tx(258,72,'home',14,'end','s'))}</svg>
 <svg class="map w" viewBox="0 0 780 330" role="group" aria-label="Your road trip">${ln('M700 54V196','#ffc933')}${fl(`M686 60Q600 50 ${b.ny[1]+14} ${b.ny[2]-6}`)}${b.s}${isl(700,206,17)}${g('at-berlin','Berlin',berlin(700,52,18)+tx(700,20,'Berlin',17))}</svg>`;
  }
  if(S.yr===10){ // sea chart: islands in any order
    const I=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-52 6C-56-22-22-34 4-30S58-24 56 4 26 34-4 32-48 30-52 6Z" fill="none" stroke="var(--dim)" stroke-width="1.500" opacity=".6" transform="scale(1.22)"/><path d="M-52 6C-56-22-22-34 4-30S58-24 56 4 26 34-4 32-48 30-52 6Z" fill="var(--plum2)"/></g>`,F=d=>`<path d="${d}" fill="none" stroke="var(--dim)" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="1 9"/>`;
    const more=(x,y,z)=>soon('More topics',ghost(x,y,z)+pic('more',x,y,z)+tx(x,y+3*z-2,'More topics',z)+tx(x,y+4*z+1,'coming soon',14,'middle','s'));
    const A=[['discuss',96,104],['chart',264,88],['englishes',96,206],['novel',264,190],['work',96,308]],B=[['discuss',210,64],['chart',430,56],['englishes',656,72],['novel',150,214],['work',390,212]];
    return `<svg class="map p sea" viewBox="0 0 360 386" role="group" aria-label="Your islands">${[...A.map(q=>q.slice(1)),[264,292]].map(([x,y])=>I(x,y,.8)).join('')}${F('M44 34Q50 80 96 104Q180 60 264 88Q200 150 96 206Q180 160 264 190Q200 250 96 308Q180 330 264 292')}${g('at-berlin','Berlin',berlin(42,26)+tx(64,24,'Berlin',15,'start')+tx(64,41,'home port',14,'start','s'))}${A.map(([i,x,y])=>stn(i,x,y,16,'',15,42)).join('')}${more(264,292,15)}</svg>
 <svg class="map w sea" viewBox="0 0 780 300" role="group" aria-label="Your islands">${[...B.map(q=>q.slice(1)),[630,220]].map(([x,y])=>I(x,y,1.1)).join('')}${F('M44 60Q120 90 210 64Q320 20 430 56Q540 100 656 72Q740 160 630 220Q500 180 390 212Q270 250 150 214Q60 180 44 60')}${g('at-berlin','Berlin',berlin(44,60,18)+tx(44,28,'Berlin',17)+tx(44,96,'home port',15,'middle','s'))}${B.map(([i,x,y])=>stn(i,x,y,19,'',17,50)).join('')}${more(630,220,17)}</svg>`;
  }
  if(S.yr===11){ // four topics around Berlin, any order
    const T=[['Q1','Aims & Ambitions','coming soon','#ff9d86','aims'],['Q2','Tradition & Change','UK, coming soon','#7fc4ff','crown'],['Q3','Science & Technology','coming soon','#8ce0bd','atom'],['Q4','Media','coming soon','#d3b2ff','media']];
    const hub=(pos,z,lab)=>T.map(([q,n,s,c,ic],i)=>{const [x,y,ex,ey]=pos[i];if(PLACE[q.toLowerCase()]){const ids=placeIds(q.toLowerCase());return `<path d="M${x} ${y}L${ex} ${ey}" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`+g('at-'+q.toLowerCase(),q+' '+n.replace('&','and'),`<circle cx="${x}" cy="${y}" r="21" fill="var(--plum)" stroke="${c}" stroke-width="5"/>${pic(ic,x,y,21)}${lab(x,y,i,q+' '+n.replace('&','&amp;'),shrt(ids).replace('to revise','for everyone'))}`)}return `<path d="M${x} ${y}L${ex} ${ey}" stroke="${c}" stroke-width="8" stroke-linecap="round" stroke-dasharray="1 13"/>`+soon(q+' '+n.replace('&','and'),`<circle cx="${x}" cy="${y}" r="21" fill="var(--plum)" stroke="${c}" stroke-width="5"/>${pic(ic,x,y,21)}${lab(x,y,i,q+' '+n.replace('&','&amp;'),s)}`)}).join('');
    const mid=(x,y,z,s,r,h)=>[['discuss','Discuss'],['argue','Argue'],['chart','Charts'],['novel','Novels'],['analyse','Analyse'],['devices','Devices'],['writing','Write']].map(([i,n],j)=>stn(i,j<4?x+j*s:x+(j-3.5)*s,y+(j<4?0:h),r,n,z)).join('');
    return `<svg class="map p" viewBox="0 0 360 456" role="group" aria-label="Your topics">${hub([[88,80,88,126],[272,80,272,126],[88,390,88,344],[272,390,272,344]],15,(x,y,i,n,s)=>i<2?tx(x,y-48,n,15)+tx(x,y-30,s,14,'middle','s'):tx(x,y+42,n,15)+tx(x,y+59,s,14,'middle','s'))}<rect x="4" y="126" width="352" height="218" rx="18" fill="var(--plum2)"/>${g('at-berlin','Berlin',berlin(32,156)+tx(58,152,'Berlin',16,'start')+tx(58,169,'language for tasks and texts',14,'start','s'))}${mid(48,205,14,88,15,80)}</svg>
 <svg class="map w" viewBox="0 0 780 326" role="group" aria-label="Your topics">${hub([[104,56,220,56],[676,56,560,56],[104,226,220,226],[676,226,560,226]],17,(x,y,i,n,s)=>tx(x,y+44,n,17)+tx(x,y+64,s,15,'middle','s'))}<rect x="220" y="16" width="340" height="298" rx="22" fill="var(--plum2)"/>${g('at-berlin','Berlin',berlin(262,58,18)+tx(290,56,'Berlin',19,'start')+tx(290,77,'language for tasks and texts',15,'start','s'))}${mid(270,132,15,80,18,92)}</svg>`;
  }
  if(S.yr===9){
    const w=(id,x,y,r)=>g('set-'+id,setOf(id).name,st(id,x,y,cur.id===id?r+3:r)),N=id=>setOf(id).name,arc=(d,on)=>`<path d="${d}" fill="none" stroke="${on?'#ffc933':'var(--dim)'}" stroke-width="4" stroke-linecap="round" ${on?'pathLength="1" class="dr"':'stroke-dasharray="1 10"'}/>`;
    const done=id=>lit(setOf(id).ids)||ss(setOf(id)).b||cur.id===id,lb=(id,x,y,p,a,z)=>g('set-'+id,N(id),(p?tx(x,y,p,z-2,a,'s'):'')+tx(x,y+z+2,N(id),z,a)+tx(x,y+2*z+3,(setOf(id).past?shrt:sub)(setOf(id).ids),z-2,a,'s'));
    const land=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" fill="var(--plum2)"><ellipse cx="0" cy="0" rx="46" ry="26"/><ellipse cx="34" cy="16" rx="30" ry="20"/><ellipse cx="-30" cy="14" rx="26" ry="16"/></g>`;
    return `<svg class="map p" viewBox="0 0 360 400" role="group" aria-label="Your route">${land(70,40,1)}${land(238,46,1.35)}
 ${arc('M44 36Q92 112 168 30',1)}${arc('M168 30V84',1)}${arc('M168 84Q84 100 60 190',1)}<g transform="translate(0 60)">${land(86,146,.9)}${land(282,120,1.1)}${land(268,250,1)}${land(70,290,.9)}
 ${arc('M60 130Q140 60 214 104',done('englishes')||done('chart'))}${arc('M214 104V152',done('chart'))}${arc('M214 152Q250 200 214 236',done('novel'))}${arc('M214 236Q130 190 54 280',done('work'))}
 
 ${w('discuss',60,130,16)}${lb('discuss',24,166,'Nairobi','start',14)}
 ${tx(240,80,'Singapore',13,'start','s')}${w('englishes',214,104,16)}${lb('englishes',240,86,'','start',14)}${w('chart',214,152,16)}${lb('chart',240,134,'','start',14)}
 ${w('novel',214,236,16)}${lb('novel',240,218,'Book club','start',13)}${w('work',54,280,16)}${lb('work',82,266,'Back in Berlin','start',14)}</g>
 ${g('at-berlin','Berlin',berlin(44,30)+tx(66,28,'Berlin',15,'start')+tx(66,45,'home',13,'start','s'))}${w('auland',168,30,16)}${lb('auland',194,14,'Australia: Cairns','start',14)}${w('aulife',168,84,16)}${lb('aulife',194,70,'Sydney','start',14)}</svg>
 <svg class="map w" viewBox="0 0 780 366" role="group" aria-label="Your route">${land(80,70,1.3)}${land(300,72,1.7)}
 ${arc('M60 70Q130 170 230 50',1)}${arc('M230 50V114',1)}${arc('M230 114Q150 150 160 270',1)}<g transform="translate(0 70)">${land(170,220,1.2)}${land(410,120,1.7)}${land(580,220,1.3)}${land(690,80,1.2)}
 ${arc('M160 200Q230 60 370 100',done('englishes')||done('chart'))}${arc('M370 100Q400 130 390 170',done('chart'))}${arc('M390 170Q470 270 570 200',done('novel'))}${arc('M570 200Q600 90 690 80',done('work'))}
 
 ${w('discuss',160,200,19)}${lb('discuss',160,242,'Nairobi','middle',17)}
 ${tx(400,64,'Singapore',15,'start','s')}${w('englishes',370,100,19)}${lb('englishes',400,78,'','start',17)}${w('chart',390,170,19)}${lb('chart',420,148,'','start',17)}
 ${w('novel',570,200,19)}${lb('novel',586,240,'Book club','middle',17)}${w('work',690,80,19)}${lb('work',690,120,'Back in Berlin','middle',17)}</g>
 ${g('at-berlin','Berlin',berlin(60,66,18)+tx(88,64,'Berlin',17,'start')+tx(88,84,'home',15,'start','s'))}${w('auland',230,50,19)}${lb('auland',260,32,'Australia: Cairns','start',17)}${w('aulife',230,114,19)}${lb('aulife',260,98,'Sydney','start',17)}</svg>`;
  }
  return `<svg class="map p" viewBox="0 0 360 336" role="group" aria-label="Your line">
 <rect x="4" y="108" width="352" height="124" rx="18" fill="var(--plum2)"/>
 ${ln('M196 196V232L164 264H124',far)}${ln('M124 264H48','var(--dim)','stroke-dasharray="1 13"')}${ln('M40 22H154L196 64V196','#ffc933')}
 ${g('at-berlin','Berlin',berlin(40,22)+tx(24,53,'Berlin',15,'start')+tx(24,70,'home',14,'start','s'))}
 ${g('set-london','London',st('london',128,22,16)+tx(128,53,'London',15)+tx(128,70,shrt(L),14,'middle','s'))}
 ${g('set-manchester','Manchester',st('manchester',196,68,16)+tx(224,66,'Manchester',15,'start')+tx(224,83,shrt(M),14,'start','s'))}
 ${g('at-guides','City Guides',tx(20,164,'City Guides',19,'start')+tx(20,184,'2 stations',14,'start','s'))}
 ${g('set-place','Describing a place',st('place',196,142,18)+tx(230,139,'Describing a place',15,'start')+tx(230,156,sub(P),14,'start','s'))}
 ${g('set-guide','Being a tour guide',st('guide',196,196,18)+tx(230,193,'Being a tour guide',15,'start')+tx(230,210,sub(G),14,'start','s'))}
 ${soon('Graphic novel',dead(48,264)+tx(48,294,'Graphic novel',14)+tx(48,311,'later',14,'middle','s'))}${g('at-scotland','Scotland',scot(124,264,16)+tx(132,296,'Scotland',15)+tx(132,313,sc(),14,'middle','s'))}
 </svg><svg class="map w" viewBox="0 0 780 290" role="group" aria-label="Your line">
 <rect x="272" y="100" width="316" height="172" rx="22" fill="var(--plum2)"/>
 ${ln('M505 160H590L660 90H690',far)}${ln('M690 90L726 126V200','var(--dim)','stroke-dasharray="1 14"')}${ln('M36 90H236L306 160H505','#ffc933')}
 ${g('at-berlin','Berlin',berlin(36,90,18)+tx(36,56,'Berlin',17)+tx(36,130,'home',15,'middle','s'))}
 ${g('set-london','London',st('london',120,90,18)+tx(120,56,'London',17)+tx(120,130,shrt(L),15,'middle','s'))}
 ${g('set-manchester','Manchester',st('manchester',214,90,18)+tx(214,56,'Manchester',17)+tx(210,130,shrt(M),15,'middle','s'))}
 ${tx(430,128,'City Guides',19)}
 ${g('set-place','Describing a place',st('place',350,160,21)+tx(350,206,'Describing a place',17)+tx(350,227,sub(P),15,'middle','s'))}
 ${g('set-guide','Being a tour guide',st('guide',505,160,21)+tx(505,206,'Being a tour guide',17)+tx(505,227,sub(G),15,'middle','s'))}
 ${soon('Graphic novel',dead(726,204,16)+tx(712,242,'Graphic novel',17)+tx(712,262,'later',15,'middle','s'))}${g('at-scotland','Scotland',scot(690,90,18)+tx(690,38,'Scotland',17)+tx(690,57,sc(),15,'middle','s'))}
 </svg>`;
}

/* a station for every class or course the student has opened */
const map=()=>map0().split('</svg>').map((p,i,a)=>i<a.length-1?p+courseStations(p.includes('class="map w'))+'</svg>':p).join('');

/* ---------- reading aloud: only voices that work on the device itself ---------- */
const voice=()=>{try{const v=speechSynthesis.getVoices().filter(v=>v.localService&&/^en/i.test(v.lang));return v.find(v=>/GB/i.test(v.lang))||v[0]}catch(e){}};
try{speechSynthesis.getVoices()}catch(e){}
const canSay=()=>S.snd&&!!voice();
function say(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace(/\(.*?\)/g,'').replace(/\bsth\b\.?/g,'something').replace(/\bsb\b\.?/g,'somebody').replace(/ \/ /g,', ').replace(/ …/g,''));u.voice=voice();u.lang=u.voice.lang;u.rate=.95;speechSynthesis.speak(u)}catch(e){}}
const sayB=(t,l='Listen')=>canSay()?`<button class="say" data-say="${esc(t)}">${hearI}${l}</button>`:'';

/* ---------- screens ---------- */
let framed=true;try{framed=self!==top}catch(e){}
let R=null,D={classes:[],api:false,gg:''};
const go=h=>{if(location.hash==='#'+h)render();else location.hash=h};
function render(){
  const h=location.hash.slice(1)||'today';
  if(h!=='go'&&R){leave();R=null}
  if(leaveEd){const f=leaveEd;leaveEd=null;try{f()}catch(e){}}
  if(h==='go'&&!R)return go('today');
  if(h==='go')return;
  if(h.startsWith('list-'))return getList(h.slice(5));
  if(h.startsWith('course-'))return getCourse(h.slice(7));
  if(h.startsWith('my-')&&!S.courses[h.slice(3)])return go('today');
  if(h.startsWith('at-')&&!PLACE[h.slice(3)])return go('today');
  const pv=document.body.dataset.v,py=scrollY,v=!S.yr&&h!=='teacher'&&!/^(\w+-[lm]-|own-|task-)/.test(h)?'start':h.startsWith('set-')&&setOf(h.slice(4))?'set':h.startsWith('test-')&&setOf(h.slice(5))?'test':h.startsWith('print-')&&setOf(h.slice(6))?'print':h==='words'?'print':h.startsWith('at-')?'at':h.startsWith('my-')?'course':h.startsWith('own-')?'own':h.startsWith('task-')?'task':['today','explore','lists','me','teacher'].includes(h)?h:'today';
  if(v==='set'&&!['set','test','print','round'].includes(pv))UP=['explore','lists'].includes(pv)?pv:(pv==='at'||pv==='course')&&AT?AT:'today';if(v==='at'||v==='course')AT=h;if($('#toast'))$('#toast').hidden=true;
  document.body.dataset.v=v;
  $$('nav a').forEach(a=>{const on=a.hash==='#'+(['set','test','print'].includes(v)?(/^\w+-m-/.test(h)?'lists':/^(at|my)-/.test(UP)?'today':UP):v==='at'||v==='course'?'today':['own','task'].includes(v)?'lists':v);a.classList.toggle('on',on);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  if(pv==='explore'&&v!=='explore')exY=py;look();
  ({course:()=>vCourse(h.slice(3)),at:()=>vAt(h.slice(3)),start:vStart,today:vToday,explore:vExplore,set:()=>vSet(setOf(h.slice(4))),test:()=>vTest(setOf(h.slice(5))),print:()=>vPrint(h==='words'?null:setOf(h.slice(6))),lists:vLists,me:vMe,teacher:vTeacher,own:()=>vOwn(h.slice(4)),task:()=>vTask(h.slice(5))})[v]();
  scrollTo(0,v==='explore'&&pv==='set'?exY:0);paint();opened(v);instCard();
}
let exY=0,UP='today',AT=''; // UP = where "back" leads from a set: the map, unless the student came from a place, Explore or My lists
const upN=()=>UP==='explore'?'Explore':UP==='lists'?'Lists':UP.startsWith('at-')?PLACE[UP.slice(3)].n:UP.startsWith('my-')&&S.courses[UP.slice(3)]?esc(shortN(S.courses[UP.slice(3)].name)):'Map';
/* colours of the year and the year menu at the top right */
function look(){
  const b=$('#yr'),m=$('#ym');document.body.dataset.y=S.yr||7;m.hidden=true;b.setAttribute('aria-expanded',false);b.hidden=!S.yr;if(!S.yr)return;
  b.innerHTML=(S.yr===11?'11/12':YRS[S.yr][0])+'<svg class="i" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';b.setAttribute('aria-label',YRS[S.yr][0]+'. Change the year');
  m.innerHTML=Object.entries(YRS).map(([y,[n,t]])=>`<button data-yr="${y}" data-y="${y}" ${+y===S.yr?'aria-current="true"':''}><i></i><span><b>${n}</b><small>${t}</small></span></button>`).join('')+(D.api&&D.classes.length?`<label class="ymc">Class<select id="yc"><option value="">Not chosen</option>${[...D.classes,'Other'].map(c=>`<option ${c===S.cls?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`:'');
  if($('#yc'))$('#yc').onchange=e=>{setCls(e.target.value);menu(false);if(!['round','start'].includes(document.body.dataset.v))go('today')};
  const c=document.querySelector('meta[name=theme-color]');if(c)c.content=getComputedStyle(document.body).getPropertyValue('--plum').trim();
}
const menu=on=>{$('#ym').hidden=!on;$('#yr').setAttribute('aria-expanded',on);if(on)$('#ym [aria-current]').focus()};
document.addEventListener('click',e=>{const y=e.target.closest('[data-yr]');if(y)return setYr(+y.dataset.yr);if(e.target.closest('#yr'))return menu($('#ym').hidden);if(!e.target.closest('#ym')&&!$('#ym').hidden)menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#ym').hidden){menu(false);$('#yr').focus()}});
let tT;function toast(t){let b=$('#toast');if(!b){b=document.createElement('div');b.id='toast';b.setAttribute('role','status');document.body.append(b)}b.textContent=t;b.hidden=false;clearTimeout(tT);tT=setTimeout(()=>b.hidden=true,3200)}
/* + buttons and the bar for the practice list, updated in place */
const plusI='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M12 5v14M5 12h14"/><path class="ck" d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
const addB=(ids,n)=>`<button class="add" data-add="${esc(ids.join(' '))}" aria-label="${esc(n)}: on my practice list">${plusI}</button>`;
const addT=(ids,n)=>ids.length?`<button class="pill" data-add="${esc(ids.join(' '))}" data-l="${n}"></button>`:'';
function paint(){
  $$('[data-add]').forEach(b=>{const ids=b.dataset.add.split(' '),n=onList(ids),all=n===ids.length;b.setAttribute('aria-pressed',all?'true':n?'mixed':'false');if(b.dataset.l)b.textContent=(all?'✓ ':'+ ')+b.dataset.l});
  const w=mine(),on=w.length&&['explore','set','at'].includes(document.body.dataset.v);$('#mb').hidden=!on;document.body.classList.toggle('mb',!!on);
  if(on)$('#mb').innerHTML=`<div><a href="#lists"><b>${pl(w.length,'word')}</b><small>${from_(w)>1?'from '+from_(w)+' sets, ':''}my practice list</small></a><button class="gh" data-run="cards">Cards</button><button class="go" data-run="free">Practise</button></div>`;
}
function run(k){const w=mine();if(w.length)begin(k==='cards'?{k,ids:w}:{k,ids:pickIds(k==='free'?todo(w):w)})}
document.addEventListener('click',e=>{const a=e.target.closest('[data-add]'),b=e.target.closest('[data-run]'),s=e.target.closest('[data-soon]');if(a){e.preventDefault();const n=mine().length;put(a.dataset.add.split(' '));if(mine().length>n)flyPlus(a)}if(b)run(b.dataset.run);if(s){replay(s,'wob');toast(s.dataset.soon+': coming soon')}});
function vStart(){
  app.innerHTML=`<div class="start"><h1>Which year are you in?</h1><p>Your first station depends on it. Nothing is locked, and you can change it later.</p><ul class="ys">${Object.entries(YRS).map(([y,[n,t]])=>`<li><button data-sy="${y}"><i></i><span>${n}<small>${t}</small></span></button></li>`).join('')}</ul>${alone()&&isIOS()||D.inst?'<button class="lk" style="color:#fff" data-paste="copy">Paste my progress from Safari</button>':''}</div>`;
  const done=()=>{S.cur=S.cur||plan()[0];save();if(/^#(set|at)-/.test(location.hash)){const c=location.hash.slice(5);if(setOf(c))S.cur=c;return render()}go('today');render()};
  $$('[data-sy]').forEach(b=>b.onclick=()=>{S.yr=+b.dataset.sy;const cs=D.classes.filter(c=>yrOf(c)===S.yr);if(S.cls||!cs.length)return done();
    app.innerHTML=`<div class="start"><h1 tabindex="-1">Which class are you in?</h1><p>Wordtrip counts exercises for the whole class. It never saves who you are.</p><ul class="ys">${[...cs,'Other'].map(c=>`<li><button data-cl="${esc(c)}"><i></i>${c==='Other'?'Another class':esc(c)}</button></li>`).join('')}</ul></div>`;$('h1').focus();
    $$('[data-cl]').forEach(z=>z.onclick=()=>{setCls(z.dataset.cl);done()})});
}
const yrOf=c=>Math.min(11,+(c.match(/^\d+|Year (\d+)/)||[]).filter(Boolean).pop()?.replace('Year ',''))||0;
function weekH(){
  const t=(new Date().getDay()+6)%7,p=[...Array(7).keys()].map(i=>S.days.includes(iso(i-t))),n=p.filter(Boolean).length;
  return `<div class="week"><div class="wh"><h2>This week</h2><span>${pl(n,'day')} practised</span></div><div class="days">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map((d,i)=>`<div class="${p[i]?'d ':''}${i===t?'t':''}"><i></i>${d}</div>`).join('')}</div></div>`}
function vToday(){
  const n=nextStep(),[h,p,bt]=says(n),all=Object.keys(S.c).filter(i=>CARD[i]),du=all.filter(due).length,en=all.filter(seen).length,ts=plans();
  app.innerHTML=`<section class="hero"><div class="in"><div class="hg"><div>${map()}</div><div class="next"><h1>${h}</h1><p>${p}</p><button class="go" id="go">${bt}</button>${n.set?`<div class="duo"><button class="gh" id="cc">Cue cards</button><a class="gh" href="#set-${n.set}">See the list</a></div>`:''}</div></div></div></section>
  ${ts.length?`<div class="wrap tests"><h2>My tests</h2><div class="rows">${ts.map(planRow).join('')}</div></div>`:''}<div class="wrap low"><div class="tiles"><button class="tile t1" id="five" ${en<6?'disabled':''}><svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/></svg><b>Five-minute round</b><span>${en<6?'Opens after your first exercises':du?pl(du,'word')+' to review':'A mix of your words'}</span></button>
  <button class="tile t3" data-exp="all"><svg class="i" viewBox="0 0 24 24"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg><b>Express</b><span>${S.best.all?'60 seconds. Your record: '+S.best.all:'60 seconds. How many can you get?'}</span></button>
  <a class="tile t2" href="#${mine().length?'lists':'explore'}"><svg class="i" viewBox="0 0 24 24"><path d="M4 6h10M4 12h7M4 18h7M17 11v8M13 15h8"/></svg><b>My practice list</b><span>${mine().length?pl(mine().length,'word')+' from '+pl(from_(mine()),'set'):'Collect words from any set with +'}</span></a></div>${weekH()}</div>
  ${D.api&&S.fb&&S.rounds>=S.fb?`<div class="wrap"><div class="fb"><h3>Does Wordtrip help you?</h3><div>${[['yes','Yes'],['abit','A bit'],['no','No']].map(([k,l])=>`<button data-f="${k}">${l}</button>`).join('')}</div></div></div>`:''}`;
  $('#go').onclick=()=>n.k==='plan'?goPlan(n.key):begin(n);if($('#cc'))$('#cc').onclick=()=>begin({k:'cards',set:n.set,ids:n.p?n.p.todo:undefined});$('#five').onclick=()=>begin({k:'round'});
  $$('.map g[data-to]').forEach(g=>{const f=()=>tapped(g,()=>go(g.dataset.to));g.onclick=f;g.onkeydown=e=>{if(e.key==='Enter')f()}});
  drive();
  $$('.map g[data-soon]').forEach(g=>g.onkeydown=e=>{if(e.key==='Enter')toast(g.dataset.soon+': coming soon')});
  $$('[data-f]').forEach(b=>b.onclick=()=>{send('feedback',{helpful:b.dataset.f});S.fb=S.rounds+40;save();b.closest('.fb').innerHTML='<h3>Thank you!</h3>'});
  if(Object.keys(old).length){old={};oldL={};requestAnimationFrame(()=>requestAnimationFrame(()=>$$('.arc').forEach(a=>a.setAttribute('stroke-dasharray',a.dataset.to))))}
}
const rowH=s=>{const x=stat(s.ids);return `<div class="rw"><a class="row" href="#set-${s.id}">${ring(s)}<span><b>${s.name}</b><small>${x.o<x.n?readyT(s.ids):`${s.about} (${x.n})`}</small></span></a>${addB(s.ids,s.name)}</div>`};
const secH=(id,t)=>CARD[id].sec?`<${t} class="from">${esc(CARD[id].sec)}</${t}>`:'';
function wordH(id){
  const c=CARD[id],k=sign(id);
  return `<div class="wd"><details><summary>${signI(k)}<span class="wt ${c.phr?'ph':''}"><b>${esc(c.w)}</b><span lang="${LG(c,DE(c))}">${esc(DE(c))}</span></span></summary><div>${c.d&&c.h?`<p>${esc(c.d)}</p>`:''}${c.phr||!c.e?'':`<p class="ex">${exQ(c.e)}</p>`}${c.syn?`<p>Similar: ${esc(c.syn)}</p>`:''}${c.x?`<p class="mute">${esc(c.x)}</p>`:''}${histH(id)}${canSay()?`<p>${sayB(c.phr?c.w:c.w+'. '+c.e.replace(/[{}]/g,''))}</p>`:''}</div></details>${addB([id],c.w)}</div>`}
/* example sentence in quotation marks, so that it looks different from the meaning */
const exQ=e=>{if(/^“[^“”]*”$/.test(e))return hl(e);let n=0;return '“'+hl(e.replace(/[“”"]/g,x=>x==='“'||x==='"'&&n++%2===0?'‘':'’'))+'”'};
const hl=e=>esc(e).replace('{','<mark>').replace('}','</mark>');
const SIGN=['new','wrong last time','right last time','ready for now','gold: known'],TICK=(x,c='')=>`<path class="${c}" d="M${x} 12.500l4 4 7.500-9"/>`;
const signI=(k,h)=>`<svg class="sg s${k}" viewBox="0 0 28 24" ${h?'aria-hidden="true"':`role="img" aria-label="${SIGN[k]}"`}>${[`<circle cx="14" cy="12" r="7"/>`,'<path d="M8 6l12 12M20 6L8 18"/>',TICK(8.2),TICK(3)+TICK(12.5),TICK(3,'e')+TICK(12.5,'e')+TICK(3)+TICK(12.5)][k]}</svg>`;
/* the last answers of a word and what is missing until it is ready */
const histH=id=>{const h=(S.c[id]||{}).h,k=sign(id);return h?`<p class="hist"><span>Last answers:</span> ${[...h].map(x=>signI(x==='x'?1:2)).join('')}</p>${k===2?`<p class="mute">${CARD[id].phr?'Build it right once more':'Type it right once more, without a hint,'} and it is ready.</p>`:k===3?`<p class="mute">${CARD[id].phr?'Build':'Type'} it right ${due(id)?'today':'on another day'} and the ticks turn gold.</p>`:''}`:''};
const KEYH=`<p class="key">${SIGN.map((t,k)=>`<span>${signI(k,1)}${t}</span>`).join('')}<span><b>+</b>my practice list</span></p>`;
document.addEventListener('click',e=>{const b=e.target.closest('[data-say]');if(b)say(b.dataset.say)});
/* one place on the map with its sets */
function vAt(k){
  const P=PLACE[k],ids=placeIds(k),x=stat(ids);
  app.innerHTML=`<section class="shead"><div class="in"><a class="back" href="#today">${backI}Map</a><div class="top"><svg class="r" viewBox="-14 -14 28 28" aria-hidden="true">${PIC[P.i]}</svg><div><h1>${P.n}</h1><p>${P.p}</p><p class="rd">${readyT(ids)}</p></div></div><div class="duo big"><button class="go" id="go">Practise 10</button><button class="gh" id="ex">Express</button></div></div></section>
  <div class="wrap">${P.sets().map(([h,l])=>`<section class="grp"><h2>${h}</h2><div class="rows">${l.map(rowH).join('')}</div></section>`).join('')}</div>`;
  $('#go').onclick=()=>begin({k:'free',ids:pickIds(ids,false),pool:k,name:P.n});$('#ex').onclick=()=>begin({k:'express',key:'at-'+k,name:P.n,ids,best:S.best['at-'+k]||0});
}
function vExplore(){
  const grp=(t,p,l)=>`<section class="grp"><h2>${t}</h2><p>${p}</p><div class="rows">${l.map(rowH).join('')}</div></section>`,z=n=>SETS.filter(s=>s.zone===n);
  const G={q1:()=>grp('Q1: Aims &amp; Ambitions','General words for every Q1 course',z('Q1')),q2:()=>grp('Q2: UK Between Tradition &amp; Change','General words for every Q2 course',z('Q2')),q3:()=>grp('Q3: Science &amp; Technology','General words for every Q3 course',z('Q3')),q4:()=>grp('Q4: Media','General words for every Q4 course',z('Q4')),be:()=>grp('Berlin: in class','Phrases you need in every English lesson',z('In class'))+grp('Berlin: everyday life','Useful basics to practise or refresh',z('Everyday life')),
    uk:()=>grp('British Isles: City Guides','For your tour and your poster',z('City Guides'))+grp('British Isles: London and Manchester','Short stations to revise',SETS.filter(s=>s.revise))+grp('British Isles: Scotland','Stories, manners and nature',z('Scotland')),
    au:()=>grp('Australia','Animals, landscapes and people. The first stop in year 9',SETS.filter(s=>s.line==='aus')),wo:()=>grp('Around the world','For year 9 and up: discussions, world Englishes, novels and work',SETS.filter(s=>s.line==='world'))};
  app.innerHTML=`<div class="wrap"><h1>Explore</h1><p class="mute" style="margin-top:4px">Open a set, or tap + to put several sets on your practice list.</p><input class="find" id="find" type="search" placeholder="Search a word, English or German" aria-label="Search a word" autocomplete="off"><div id="hits"></div><div id="all">
  ${({7:['be','uk','au','wo'],8:['be','uk','au','wo'],9:['au','wo','be','uk'],10:['wo','be','au','uk'],11:['q1','q2','q3','q4','wo','be','au','uk']})[S.yr].map(k=>G[k]()).join('')}
  <section class="grp"><h2>Coming soon</h2><p>A station for your graphic novel and the USA for year 8.</p></section></div></div>`;
  $('#find').oninput=e=>{const q=e.target.value.trim().toLowerCase();$('#all').hidden=q.length>1;
    if(q.length<2)return $('#hits').innerHTML='';
    const r=Object.values(CARD).filter(c=>(c.w+' '+c.h+' '+c.syn).toLowerCase().includes(q)).slice(0,40);
    $('#hits').innerHTML=r.length?KEYH+r.map(c=>wordH(c.id)).join(''):'<div class="empty"><h3>Not in Wordtrip yet</h3><p>Try a shorter word or its German translation.</p></div>';paint()};
}
function vSet(s){
  const x=stat(s.ids),b=ss(s).b,N=noun(s),rank=b?'sgd'.indexOf(b):-1;
  const ch=[['silver','s','Silver','10 mixed tasks without help, at least 8 right',canSilver(s),`Opens when you have practised ${Math.ceil(x.n*.8)} ${N}s`],['gold','g','Gold',(s.phr?'Build':'Type')+' 10, at least 8 right',b,'Opens after silver'],['gold','d','Diamond',(s.phr?'Build':'Type')+' 10 without a mistake',b,'Opens after silver']];
  app.innerHTML=`<section class="shead"><div class="in"><a class="back" href="#${UP}">${backI}${upN()}</a><div class="top">${ring(s,true)}<div><h1>${s.name}</h1><p class="rd">${readyT(s.ids)}</p></div></div>
  <div class="duo big rg"><button class="go" id="go">${practT(s.ids,N)}</button><button class="gh" id="cc">Cue cards</button></div>${readyH(s.ids)?`<p class="hint">${readyH(s.ids)}</p>`:''}${S.back?`<button class="lk sd" id="sd">Cards: ${SIDE[S.back][0]}. Change</button>`:''}${planH(s.id)}</div></section>
  <div class="wrap cols" id="cols" data-tab="list"><div class="seg tabs" role="group" aria-label="Show"><button data-t="list" aria-pressed="true">List</button><button data-t="ex" aria-pressed="false">Exercises</button><button data-t="te" aria-pressed="false">Tests</button></div>
  <div><section data-p="ex"><h2>Exercises</h2><div class="chips">${notReady(s.ids).length<x.n?`<button data-k="mix" data-all>Practise all ${x.n}</button>`:''}<button data-exp="${s.id}">Express: 60 seconds</button>${[...EX(s),...(canSay()?['listen']:[])].map(k=>`<button data-k="${k}">${NAME[k]}</button>`).join('')}</div><p class="mute" style="margin-top:12px">“Practise” mixes these exercises. New ${N}s come first, then the ones that still cause problems.</p></section>
  <section data-p="te"><h2>Tests and badges</h2><div class="chips" style="margin-bottom:8px">${s.phr?'':`<button data-h="test-${s.id}">Practice test</button>`}<button data-h="print-${s.id}">Print the list</button></div>${ch.map(([k,m,t,d,o,l],i)=>`<button class="bd" data-c="${k}" ${o&&rank<i?'':'disabled'}>${badge(m)}<span><b>${t}${rank>=i?' (yours)':''}</b><small>${o?d:l}</small></span></button>`).join('')}</section></div>
  <section data-p="list"><div class="lh"><h2>All ${x.n} ${N}s</h2>${s.line==='own'?`<a class="lk" href="#own-${s.id.slice(2)}">Change the words</a>`:''}<button class="lk" data-hide="de" aria-pressed="false">Hide German</button><button class="lk" data-hide="en" aria-pressed="false">Hide English</button></div><div class="pills">${addT(s.ids,'All '+x.n)}${x.y&&x.y<x.n?addT(notReady(s.ids),(x.n-x.y)+' not ready yet'):''}${addT(notReady(s.ids).filter(i=>S.c[i]&&S.c[i].w),'My mistakes')}</div>${KEYH}<div id="wl">${s.ids.map(i=>secH(i,'h3')+wordH(i)).join('')}</div></section></div>`;
  const st=n=>{S.cur=s.id;begin({set:s.id,...n})};
  $('#go').onclick=()=>st({k:'mix'});$('#cc').onclick=()=>st({k:'cards'});if($('#sd'))$('#sd').onclick=()=>st({k:'cards',pick:true});
  $$('[data-t]').forEach(b=>b.onclick=()=>{$('#cols').dataset.tab=b.dataset.t;$$('[data-t]').forEach(z=>z.setAttribute('aria-pressed',z===b))});
  $$('[data-hide]').forEach(b=>b.onclick=()=>{const c='no-'+b.dataset.hide,on=!$('#wl').classList.contains(c);$('#wl').classList.remove('no-de','no-en');if(on)$('#wl').classList.add(c);$$('#wl .see').forEach(z=>z.classList.remove('see'));$$('[data-hide]').forEach(z=>{const y=z===b&&on;z.setAttribute('aria-pressed',y);z.textContent=(y?'Show ':'Hide ')+(z.dataset.hide==='de'?'German':'English')})});
  $$('#wl summary').forEach(m=>m.addEventListener('click',e=>{if(!$('#wl').matches('.no-de,.no-en'))return;e.preventDefault();m.classList.toggle('see')}));
  $$('[data-k]').forEach(b=>b.onclick=()=>st({k:b.dataset.k,ids:'all' in b.dataset?s.ids:undefined}));
  $$('[data-h]').forEach(b=>b.onclick=()=>go(b.dataset.h));$$('[data-c]').forEach(b=>b.onclick=()=>st({k:b.dataset.c}));
}
function vLists(){
  const w=mine(),kn=w.filter(known);
  app.innerHTML=`<div class="wrap"><h1>Lists</h1><section class="grp"><h2>My practice list</h2>${w.length?`<p>${mineT(w)}. Add more from any set with +.</p><p class="rd">${readyT(w)}</p>${readyH(w)?`<p class="mute">${readyH(w)}</p>`:''}<div class="two eq rg" style="margin:12px 0 10px"><button class="go" data-run="free">${practT(w)}</button><button class="sec" data-run="cards">Cue cards</button></div>${planH('mine')}<div class="chips"><button data-exp="mine">Express: 60 seconds</button>${[...(w.length>2?['match']:[]),'type',...(canSay()?['listen']:[])].map(k=>`<button data-run="${k}">${NAME[k]}</button>`).join('')}</div>
  <p style="margin-top:8px">${kn.length&&kn.length<w.length?`<button class="lk" id="rk">Take off ${kn.length===1?'the gold word':'the '+kn.length+' gold words'}</button> &nbsp; `:''}<button class="lk" id="ra">Clear the list</button></p>${KEYH}${[...new Set(w.map(i=>CARD[i].set))].map(k=>`<h3 class="from"><a href="#set-${k}">${setOf(k).name}</a></h3>${w.filter(i=>CARD[i].set===k).map(wordH).join('')}`).join('')}`:'<div class="empty"><h3>Choose what you want to practise</h3><p>Tap + next to a word or a whole set. Words from different sets come together here, and the list stays until you clear it.</p><a class="sec" style="text-decoration:none" href="#explore">Choose words and sets</a></div>'}</section>
  ${ownH()}<section class="grp"><h2>Lists from your teacher</h2>${courseRows()||LISTS().filter(s=>S.lists[s.id.slice(2)]).length||handH()?`<div class="rows">${courseRows()}${LISTS().filter(s=>S.lists[s.id.slice(2)]).map(rowH).join('')}${handH()}</div>`:'<div class="empty"><h3>No lists yet</h3><p>Open the link or scan the QR code that your teacher gives you. The list then appears here.</p></div>'}${alone()||D.inst?'<button class="sec" data-paste="link">Open a link from your teacher</button>':''}</section></div>`;
  $('#ow').onclick=()=>go('own-'+newOwn(''));
  const off=(f,t)=>{const o=S.stars;S.stars=S.stars.filter(f);save();vLists();paint();toast(t);const u=document.createElement('button');u.textContent='Undo';u.onclick=()=>{S.stars=o;save();vLists();paint();$('#toast').hidden=true};$('#toast').append(u)};
  if($('#rk'))$('#rk').onclick=()=>off(i=>!known(i),'Gold words taken off.');if($('#ra'))$('#ra').onclick=()=>off(()=>false,'List cleared.');
}
function vMe(){
  const a=stat(Object.keys(CARD)),bs=SETS.map(s=>ss(s).b).filter(Boolean);
  app.innerHTML=`<div class="wrap cols"><div><h1>Me</h1><div class="nums"><div><b>${a.y}</b><span>ready</span></div><div><b>${a.k}</b><span>gold</span></div><div><b>${bs.length}</b><span>${bs.length===1?'badge':'badges'}</span></div></div>
  ${bs.length?`<section class="grp"><h2>My badges</h2>${SETS.filter(s=>ss(s).b).map(s=>`<div class="bd">${badge(ss(s).b)}<span><b>${s.name}</b><small>${BN[ss(s).b]}</small></span></div>`).join('')}</section>`:''}
  <section class="grp"><h2>Settings</h2><label class="fld">Year<select id="sy">${Object.keys(YRS).map(y=>`<option value="${y}" ${+y===S.yr?'selected':''}>${YRS[y][0]}</option>`).join('')}</select></label>
  ${D.api?`<label class="fld">Class<select id="sc"><option value="">Not chosen</option>${[...D.classes,'Other'].map(c=>`<option ${c===S.cls?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`:''}
  <label class="fld">Go on by itself after a right answer<input type="checkbox" id="au" ${S.auto?'checked':''}></label>${voice()?`<label class="fld">Sound buttons<input type="checkbox" id="sn" ${S.snd?'checked':''}></label>`:''}<button class="lk" id="rs" style="margin-top:10px">Delete my progress on this device</button><button class="sec" id="sa">Share the app (QR code)</button></section><section class="grp"><h2>New phone or backup</h2><p>Your progress and your own lists are only on this device. Save a copy as a file and load it on the other device.</p><div class="two eq"><button class="sec" id="sv">Save a copy</button><button class="sec" id="lc">Load a copy</button></div><p style="margin-top:8px"><button class="lk" id="cy">Copy as text</button> &nbsp; <button class="lk" data-paste="copy">Paste a copy</button></p><input type="file" id="lf" accept=".json,application/json" hidden></section></div>
  <div class="txt"><h2>How it works</h2><p>Choose any station. Read the list, go through the cue cards or practise. There is no fixed order.</p><p>Tell Wordtrip the date of a <b>test</b> on a set or on your practice list. It then shares out the words over the days you have left.</p><p>Tap <b>+</b> next to words or sets to put them on your practice list. It can hold words from several sets. You find it under Lists.</p><p>Every word has a sign. It shows how it went <b>last time</b>:</p><ul class="signs">${[['New','You have not practised it yet.'],['Wrong last time','It comes back early the next time you practise.'],['Right last time','Nearly there. Type it right once more.'],['Ready for now','Right twice in a row, at least once typed without a hint. Words from one evening fade, so check it again tomorrow.'],['Gold','You typed it right on two different days. Now you really know it. Phrases are built from their words instead of typed.']].map(([t,d],k)=>`<li>${signI(k,1)}<span><b>${t}</b> ${d}</span></li>`).join('')}</ul><p>Cue cards and Express are for you and do not change the signs.</p><p>The ring around a station shows how many words you got right at least once.</p><p>A station gets a <b>yellow ring and a tick</b> when 70% of its words are gold.</p><p><b>Badges</b> come from challenges: silver for ten mixed tasks, gold for typing, diamond for typing without a mistake.</p>
  <h2 style="margin-top:26px">Your data</h2><p>There is no account and no name. Your progress stays on this device. Your teacher only sees totals for the whole class, for example how many exercises were done in a week and which words are difficult. Your own lists are never sent anywhere. Only a list that you hand in goes to your teacher, without your name.</p><p>Keep Wordtrip on your device: tap “Install app”, or choose “Add to home screen” in the browser menu. It then works offline too. If you use Safari without installing Wordtrip, your progress can be deleted when you don’t open it for a week.</p>
  <p style="margin-top:20px"><a href="#words">All words on one page</a></p>${D.gg?`<p><a href="${esc(D.gg)}">Grammar Gym: practise grammar</a></p>`:''}${D.api?'<p><a href="#teacher" class="mute">Teacher studio</a></p>':''}</div></div>`;
  $('#sa').onclick=shareApp;instRow();$('#cy').onclick=e=>copyAll(e.target);$('#sy').onchange=e=>setYr(+e.target.value);
  if($('#sc'))$('#sc').onchange=e=>setCls(e.target.value);
  $('#au').onchange=e=>{S.auto=e.target.checked;save()};
  if($('#sn'))$('#sn').onchange=e=>{S.snd=e.target.checked;save()};
  $('#sv').onclick=()=>framed?toast('Saving works on the real website, not in this preview.'):saveCopy();let ow;$('#lc').onclick=e=>{if(Object.keys(S.c).length&&!ow){ow=1;e.target.textContent='Replaces everything here. Tap again.';return}$('#lf').click()};$('#lf').onchange=e=>e.target.files[0]&&loadCopy(e.target.files[0]);
  let sure;$('#rs').onclick=e=>{if(!sure){sure=1;e.target.textContent='Really delete everything? Tap again.';return}S=fresh();SETS.filter(s=>['list','own'].includes(s.line)).forEach(s=>dropSet(s.id));save();go('today');render()};
}
/*STUDIO*/
/* One line of a class list → [word, German, meaning, example, synonym, note]. With two parts, the second one may be German or English. */
const looksEn=t=>!/[äöüß]/i.test(t)&&!/\b(der|die|das|ein|eine|einen|sich|und|oder|jdn|jdm|jemand\w*|etw|etwas|von|mit|für|nicht|sein|werden)\b/i.test(t)&&/^to \w|\b(a|an [aeiou]\w*|the|of|or|and|that|which|who|someone|somebody|something|when|you|your|with|very|without|between|from|for|like|people|person|place|used|opposite)\b/i.test(t);
function readLine(l){
  const tab=l.includes('\t')&&!l.includes('|'),p=l.split(tab?'\t':'|').map(x=>x.trim().replace(/\|/g,'/'));
  while(p.length>1&&!p[p.length-1])p.pop();
  if(p.length===2&&looksEn(p[1]))p.splice(1,0,'');
  return tidy(p);
}
/* checks one word [word, German, meaning, example, …] and puts the { } into the example */
function tidy(p){
  let err='';while(p.length>1&&!p[p.length-1])p.pop();
  if(!p[0]||!p[1]&&!p[2])err=' needs a German word or a meaning: word | German';
  if(p[3]&&!/\{[^{}]+\}/.test(p[3])){const w=p[0].replace(/\(.*?\)/g,'').replace(/^\s*to /,'').trim(),f=w&&p[3].match(new RegExp('(^|[^a-z])('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:s|es|d|ed|ing)?)(?![a-z])','i'));if(f){const i=f.index+f[1].length;p[3]=p[3].slice(0,i)+'{'+f[2]+'}'+p[3].slice(i+f[2].length)}}
  if(!err&&p[3]&&(p[3].match(/\{[^{}]+\}/g)||[]).length!==1)err=': put { } around the word in the example, once.';
  return{p,err};
}
/* ---------- class lists: opened by link (#list-…), kept on the device ---------- */
function addList(id,l,look){ // look = only shown to the teacher, nothing is kept
  const sid='l-'+id,i=SETS.findIndex(s=>s.id===sid);
  if(i>=0){SETS[i].ids.forEach(c=>delete CARD[c]);SETS.splice(i,1)}
  const m=l.text.match(/^@test (\d{4}-\d\d-\d\d)\n/),d=m?m[1]:'';
  SET({id:sid,name:esc(l.title),line:'list',about:'List from your teacher'},m?l.text.slice(m[0].length):l.text);
  if(!look&&d!==(S.given[sid]||'')){S.given[sid]=d;if(d>iso())S.tests[sid]={d}} // the student may change or remove it
}
async function getList(id){
  document.body.dataset.v='lists';app.innerHTML='<div class="wrap"><h1>Opening your list …</h1></div>';
  try{const r=await fetch('/api/list?id='+encodeURIComponent(id));if(!r.ok)throw r.status;const d=await r.json();if(location.hash!=='#list-'+id)return;addList(id,d);S.lists[id]={title:d.title,text:d.text};S.cur='l-'+id;if(!S.yr)S.yr=0;save();history.replaceState(null,'','#set-l-'+id);render()}
  catch(e){if(S.lists[id]){history.replaceState(null,'','#set-l-'+id);return render()}
    app.innerHTML=`<div class="wrap"><h1>${e===404?'This list doesn’t exist any more':'The list could not be loaded'}</h1><p style="margin:10px 0 20px">${e===404?'Ask your teacher for the new link.':'Check your connection and open the link again.'}</p><a class="lk" href="#today">Go to the start screen</a></div>`}
}
async function freshLists(){for(const id in S.lists)try{const r=await fetch('/api/list?id='+id);if(r.ok){const d=await r.json();if(d.text!==S.lists[id].text||d.title!==S.lists[id].title){S.lists[id]={title:d.title,text:d.text};addList(id,d);save()}}}catch(e){}}

/* ---------- practice test in the formats of the vocabulary tests ---------- */
const deOk=(v,h)=>{const n=x=>norm(x).replace(/\(.*?\)/g,'').replace(/\/(in|r|n)\b/g,'').replace(/\b(jdn|jdm|etw)\b/g,'').trim().replace(/^(der|die|das|ein|eine|sich) /,'').replace(/\s+/g,' ').trim(),a=n(v);return !!a&&h.split(/[,;]| \/ /).some(x=>n(x)===a)};
function vTest(s){
  const cs=pickIds(s.ids).map(i=>CARD[i]),syn=cs.filter(c=>c.syn).slice(0,4),rest=cs.filter(c=>!syn.includes(c)),A=rest.slice(0,Math.min(8,Math.max(2,Math.ceil(rest.length*.6)))),hf=Math.ceil(A.length/2),C=[...rest.slice(A.length),...syn].filter(c=>c.d||c.e).slice(0,3);
  const f=(i,l,x='')=>`<label class="tq"><span>${l}</span>${x||`<input class="ty" data-q="${i}" autocomplete="off" autocapitalize="off" spellcheck="false">`}</label><div class="sol" id="s${i}" hidden></div>`;
  const Q=[...A.slice(0,hf).map(c=>({c,t:'en'})),...A.slice(hf).map(c=>({c,t:c.h?'de':'en'})),...syn.map(c=>({c,t:'syn'})),...C.map(c=>({c,t:'ex'}))],P=q=>q.t==='ex'?2:1,max=Q.reduce((a,q)=>a+P(q),0);
  const part=t=>Q.map((q,i)=>q.t!==t?'':t==='ex'?f(i,esc(q.c.w),`<textarea class="ty" rows="2" data-q="${i}"></textarea>`):f(i,t==='en'?`<span lang="${LG(q.c,DE(q.c))}">${esc(DE(q.c))}</span>`:esc(q.c.w))).join('');
  app.innerHTML=`<form class="wrap" id="tt" style="max-width:720px"><a class="back" style="color:var(--mute)" href="#set-${s.id}">${backI}${s.name}</a><h1 tabindex="-1">Practice test</h1><p class="mute" style="margin-top:4px">Same kinds of tasks as in your vocabulary test. ${max} points.</p>
  <section class="grp"><h2>A) Translate</h2><p>Into English</p>${part('en')}${part('de')?`<p style="margin-top:16px">Into German</p>${part('de')}`:''}</section>
  ${syn.length?`<section class="grp"><h2>B) Find a synonym</h2><p>Write a word or phrase with a similar meaning.</p>${part('syn')}</section>`:''}
  ${C.length?`<section class="grp"><h2>${syn.length?'C':'B'}) Explain in English</h2><p>Write a definition or an example that shows the meaning.</p>${part('ex')}</section>`:''}<button class="go" id="ck" style="margin-top:22px">Check my test</button><div id="res" aria-live="polite"></div></form>`;
  $('#tt').onsubmit=e=>{e.preventDefault();if($('#ck').hidden)return;$('#ck').hidden=true;
    Q.forEach((q,i)=>{const el=$(`[data-q="${i}"]`),v=el.value.trim(),c=q.c,o=$('#s'+i);el.readOnly=true;o.hidden=false;
      const ok=q.t==='en'?[c.w,c.w.replace(/^be /,''),ALT[c.w]||c.w].some(x=>norm(x)===norm(v).replace(/^to /,''))||same(v,c.w):q.t==='de'?deOk(v,c.h):q.t==='syn'?c.syn.split(',').some(x=>norm(x)===norm(v).replace(/^to /,'')):false;
      const sol=esc(q.t==='en'?c.w:q.t==='de'?c.h:q.t==='syn'?c.syn:[c.d,c.e.replace(/[{}]/g,'')].filter(Boolean).join(' – '));
      if(q.t!=='ex')el.classList.add(ok?'r':'w');
      o.innerHTML=ok?'Right':q.t==='ex'?`For example: ${sol}<label><select data-pt="${i}"><option value="0">0 points</option><option value="1">1 point: partly</option><option value="2">2 points: clear and correct</option></select></label>`:`Answer: <b>${sol}</b>${v?`<label><input type="checkbox" data-pt="${i}"> My answer means the same</label>`:''}`;q.p=ok?1:0});
    /* The answers count for the signs. Points can still be changed, so start again from the state before the test each time.
       A missing synonym does not count against a word. Explanations only count once the student has rated them; "partly" changes nothing. */
    const was={};Q.forEach(q=>was[q.c.id]=JSON.stringify(S.c[q.c.id]||null));const wasK=Q.filter(q=>known(q.c.id)).map(q=>q.c.id);
    const count=()=>{for(const i in was){const c=JSON.parse(was[i]);if(c)S.c[i]=c;else delete S.c[i]}if($$('[data-q]').some(e=>e.value.trim()))Q.forEach(q=>{if(q.t==='syn'&&!q.p)return;if(q.t!=='ex')mark(q.c.id,q.t==='en'?'type':q.t,!!q.p);else if(q.rated&&q.p!==1)mark(q.c.id,'ex',q.p===2)});save()};
    const sum=()=>{count();const n=Q.reduce((a,q)=>a+q.p,0),au=[...new Set(Q.map(q=>q.c.id))].filter(i=>known(i)&&!wasK.includes(i)).length;$('#res').innerHTML=`<div class="pass" style="margin-top:22px"><div class="ph"><h1>${n} of ${max} points</h1>${C.length?'<p>Compare your explanations with the examples and give yourself fair points.</p>':''}<p class="rd">${s.name}: ${readyT(s.ids)}</p>${goldT(au)}</div></div><button type="button" class="sec" id="ag">Try a new test</button>`;$('#ag').onclick=()=>{vTest(s);scrollTo(0,0)}};
    $$('[data-pt]').forEach(x=>x.onchange=()=>{const q=Q[x.dataset.pt];q.p=x.type==='checkbox'?+x.checked:+x.value;q.rated=true;sum()});day();S.rounds++;save();sum();send('step',{w:Q.filter(q=>['en','de'].includes(q.t)).map(q=>[q.c.id,+!!q.p]),stop:stopOf(s),k:'test',n:Q.length,ok:Q.filter(q=>q.p).length});scrollTo(0,0);$('h1').focus({preventScroll:true})};
}
const tableH=s=>`<table><thead><tr><th>English</th><th>German</th><th>${s.phr?'When you say it':'Meaning and example'}</th></tr></thead><tbody>${s.ids.map(i=>{const c=CARD[i];return `${c.sec?`<tr class="hd"><th colspan="3">${esc(c.sec)}</th></tr>`:''}<tr><td><b>${esc(c.w)}</b>${c.syn?`<br><small>similar: ${esc(c.syn)}</small>`:''}${c.x?`<br><small>${esc(c.x)}</small>`:''}</td><td lang="de">${esc(c.h)}</td><td>${esc(c.d)}${c.phr||!c.e?'':`<br><i>${esc(c.e.replace(/[{}]/g,''))}</i>`}</td></tr>`}).join('')}</tbody></table>`;
function vPrint(s){ // s = one set, or nothing for all words
  const all=!s,ss_=all?SETS.filter(x=>!['list','own'].includes(x.line)):[s];
  app.innerHTML=`<div class="wrap prn"><div class="np"><a class="back" style="color:var(--mute)" href="#${all?'me':'set-'+s.id}">${backI}${all?'Me':s.name}</a>${framed?'<p class="mute" style="margin-bottom:16px">Printing works on the real website, not in this preview.</p>':'<button class="go" id="pp" style="max-width:260px;margin-bottom:20px">Print</button>'}</div>${all?`<h1 style="margin-bottom:20px">All words: ${pl(ss_.length,'station')}, ${ss_.reduce((a,x)=>a+x.ids.length,0)} words and phrases</h1>`:''}${ss_.map(x=>`<h2>${x.name}</h2>${tableH(x)}`).join('')}</div>`;
  if($('#pp'))$('#pp').onclick=()=>print();
}

/* ---------- a round ---------- */
let begin=function(n){
  if(n.k==='express')return express(n);
  const s=n.set&&setOf(n.set);let items;const A=k=>i=>({id:i,k});
  if(n.k==='cards')R={...n,s,deck:[...(n.ids||s.ids)],i:0,no:[],yes:0,first:{}};
  else if(n.k==='match')R={...n,s,items:pickIds(n.ids||s.ids).map(A('match')),g:0,first:{}};
  else{
    if(n.k==='silver'){const ks=s.phr?['say','build']:['gap','pick','type'];items=pickIds(s.ids,false).map((i,j)=>{const k=ks[j%ks.length];return{id:i,k:k==='gap'&&!CARD[i].e?'pick':k}})}
    else if(n.k==='gold')items=pickIds(s.ids,false).map(A('type'));
    else if(n.k==='mix'||n.k==='round'||n.k==='free'||n.k==='plan'){
      let ids=n.ids;
      if(n.k==='mix')ids=pickIds(n.ids||todo(s.ids));
      if(n.k==='round')ids=roundIds();
      items=ids.map((i,j)=>({id:i,k:kindFor(i,j)}))}
    else items=(n.ids||pickIds(n.k==='gap'?s.ids.filter(i=>CARD[i].e):s.ids)).map(A(n.k));
    if(!items.length)return;
    items=items.map(x=>x.k==='type'&&CARD[x.id].phr?{...x,k:'build'}:x);
    /* typing last within every ten words: the keyboard stays open, and the order by sign is kept */
    const by=[];for(let i=0;i<items.length;i+=10)by.push(...items.slice(i,i+10).sort((a,b)=>(a.k==='type')-(b.k==='type')));items=by;
    R={...n,s,items,q:items.map((_,i)=>i),first:{},okd:new Set,exam:['silver','gold'].includes(n.k)};
  }
  R.de=false;R.tips={};R.au=[];
  document.body.dataset.v='round';paint();if($('#toast'))$('#toast').hidden=true;
  if(location.hash!=='#go')try{history.pushState(null,'','#go')}catch(e){}
  R.k==='cards'?(S.back&&!n.pick?card():sides()):R.k==='match'?match():ask();
};
/* also counts a round that is stopped early: five answers are a day of practice */
const five=()=>{const n=R.k==='cards'?R.i:Object.keys(R.first).length;if(n>=5&&!R.day){R.day=true;day();save()}};
/* own lists count as mixed rounds, and their words are never sent */
const stopOf=s=>!s||s.line==='own'?'mix':s.line==='list'?'lists':s.id;
const firsts=()=>R.k==='express'?[]:Object.entries(R.first).map(([k,ok])=>[R.k==='match'?k:R.items[k].id,+ok]);
const leave=()=>{if(!R||R.k==='cards'||R.sent)return;const v=Object.values(R.first);if(v.length<5)return;R.sent=true;S.rounds++;save();send('step',{w:firsts(),stop:stopOf(R.s),k:R.k,n:v.length,ok:v.filter(Boolean).length})};
addEventListener('pagehide',leave);
const quit=()=>{leave();const s=R&&R.s,f=R&&R.from;R=null;go(s?'set-'+s.id:f||'today')};
const top_=p=>`<div class="rt"><button class="x" id="cl" aria-label="Stop and go back"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="pr" id="pr" aria-hidden="true">${p}</div></div>`;
const line=(n,f,c)=>n>12?`<span class="bar"><b style="width:${[...Array(n).keys()].filter(f).length/n*100}%"></b></span><span class="cnt">${[...Array(n).keys()].filter(f).length} of ${n}</span>`:[...Array(n).keys()].map(i=>`${i?`<u class="${f(i)&&f(i-1)?'f':''}"></u>`:''}<i class="${f(i)?'f':i===c?'c':''}"></i>`).join('');
const focusH=()=>{scrollTo(0,0);const h=$('.rnd h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}};
const deB=()=>`<button class="lk" id="de" aria-pressed="${R.de}">${R.de?'Hide German':'Show German'}</button>`;
function wireDe(f){const b=$('#de');if(b)b.onclick=()=>{R.de=!R.de;f?f():($$('small[lang=de],.de').forEach(x=>x.hidden=!R.de),b.textContent=R.de?'Hide German':'Show German',b.setAttribute('aria-pressed',R.de))}}
/* cue cards: the student chooses the two sides once. Then: tap = turn over, swipe or button = sort.
   Sorting is for the student and does not count as practised. */
const SIDE={de:['English → German','Do you know the German word?'],mn:['English → meaning','Can you explain it in English?'],en:['German → English','Do you know the English word? The hardest one.']};
function sides(){
  app.innerHTML=`<div class="rnd">${top_('')}<h1>Which cards do you want?</h1><p class="mute" style="margin:6px 0 16px">You can change this at any time.</p><div class="opts">${Object.entries(SIDE).filter(([k])=>k!=='mn'||R.deck.some(i=>CARD[i].d)).map(([k,[t,d]])=>`<button class="o ${S.back===k?'sel':''}" data-sd="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}</div></div>`;
  $('#cl').onclick=quit;$$('[data-sd]').forEach(b=>b.onclick=()=>{S.back=b.dataset.sd;save();card()});focusH();
}
function card(){
  const n=R.deck.length,c=CARD[R.deck[R.i]],b=S.back,ge=b==='en',q=ge?DE(c):c.w,ql=ge?LG(c,DE(c)):'en';
  const en=`<p class="ans" lang="en">${esc(c.w)}</p>`,two=c.h&&(c.d||c.e),de=c.h?`<p class="ans" lang="de">${esc(c.h)}</p>`:'',mn=c.d||c.e||c.syn||c.x?`<div class="mn">${c.d?`<p>${esc(c.d)}</p>`:''}${c.phr||!c.e?'':`<p class="ex">${exQ(c.e)}</p>`}${c.syn||c.x?`<p class="mute">${[c.syn&&'Similar: '+esc(c.syn),esc(c.x)].filter(Boolean).join('<br>')}</p>`:''}</div>`:'';
  app.innerHTML=`<div class="rnd">${top_(`<span class="bar"><b style="width:${R.i/n*100}%"></b></span><span class="cnt">${R.i+1} of ${n}</span>`)}
  <div class="cd"><div class="fp"><div class="fa fr" tabindex="-1"><h1 lang="${ql}">${esc(q)}</h1><button class="lk" data-turn>Turn over</button>${ge?'':sayB(c.w)}</div>
  <div class="fa bk" tabindex="-1" inert><p class="qs" lang="${ql}">${esc(q)}</p>${({de:de||mn,mn:c.d?mn:de+mn,en})[b]}${!two||b==='mn'&&!c.d?'':`<button class="lk" id="mo">${b==='mn'?'German':c.phr?'When you say it':c.d&&c.e?'Meaning and example':c.d?'Meaning':'Example'}</button><div id="mx" hidden>${b==='mn'?de:mn}</div>`}<div class="ft2">${sayB(c.w)}<button class="lk" data-turn>Turn back</button></div></div></div></div>
  <div class="two eq"><button class="sec no" id="no">Not yet</button><button class="sec ye" id="ye">Got it</button></div>
  <div class="cf"><button class="lk" id="bk" ${R.i?'':'disabled'}>Back</button><button class="lk" id="sh">Shuffle</button><button class="lk" id="sd">Change sides</button></div></div>`;
  $('#cl').onclick=quit;
  const nx=(ok,dx)=>{flyCard(ok,dx);const id=R.deck[R.i];R.no=R.no.filter(x=>x!==id);if(!ok)R.no.push(id);++R.i;five();R.i<n?card():cardEnd()};
  $('#no').onclick=()=>nx(false);$('#ye').onclick=()=>nx(true);$('#bk').onclick=()=>{R.i--;card()};
  $('#sh').onclick=()=>{R.deck=mix(R.deck);R.i=0;R.no=[];card()};$('#sd').onclick=sides;
  if($('#mo'))$('#mo').onclick=()=>{$('#mx').hidden=false;$('#mo').hidden=true};
  /* the card turns as often as you tap it */
  const cd=$('.cd'),fr=$('.fa.fr'),bk=$('.fa.bk');R.turn=()=>{const up=cd.classList.toggle('up');fr.inert=up;bk.inert=!up;(up?bk:fr).focus({preventScroll:true})};
  let x0=null,dx=0;const rest=()=>{x0=null;cd.style.transform='';cd.classList.remove('gy','gn')};
  cd.onclick=e=>{const b=e.target.closest('button');if(Math.abs(dx)<10&&(!b||'turn' in b.dataset))R.turn()};
  cd.onpointerdown=e=>{dx=0;if(!e.target.closest('button'))x0=e.clientX};
  cd.onpointermove=e=>{if(x0===null)return;dx=e.clientX-x0;if(Math.abs(dx)<10)return;try{cd.setPointerCapture(e.pointerId)}catch(x){}cd.style.transform=`translateX(${dx}px) rotate(${dx/40}deg)`;cd.classList.toggle('gy',dx>70);cd.classList.toggle('gn',dx<-70)};
  cd.onpointerup=()=>{const d=dx,on=x0!==null;rest();if(on&&Math.abs(d)>70)nx(d>0,d)};cd.onpointercancel=rest;
  scrollTo(0,0);fr.focus({preventScroll:true});
}
function cardEnd(){
  const n=R.deck.length,no=R.no,s=R.s,ids=R.ids;day();save();
  app.innerHTML=`<div class="rnd"><div class="pass"><div class="ph"><h1>${no.length?`${n-no.length} of ${n}: got it`:'You got them all'}</h1><p>${s?s.name:'My practice list'}</p></div></div>
  ${no.length?`<h2>Not yet</h2><ul class="list">${no.map(i=>`<li>${esc(CARD[i].w)}<small lang="de">${esc(CARD[i].h)}</small></li>`).join('')}</ul><button class="go" id="ag">Go through ${no.length===1?'this one':'these '+no.length} again</button><p class="pills" style="margin-top:12px">${addT(no,'Put on my practice list')}</p>`:''}
  ${s?`<button class="${no.length?'sec':'go'}" id="pr2">Practise this station</button>`:`<button class="${no.length?'sec':'go'}" data-run="free">Practise my list</button>`}<button class="sec" id="hm">${s?'Back to the list':'Back to my practice list'}</button></div>`;
  if($('#ag'))$('#ag').onclick=()=>begin({k:'cards',set:s&&s.id,ids:mix(no)});paint();if($('#pr2'))$('#pr2').onclick=()=>begin({k:'mix',set:s.id});
  $('#hm').onclick=()=>{R=null;go(s?'set-'+s.id:'lists')};focusH();party(!no.length&&n>4);
}
addEventListener('keydown',e=>{if(!R||R.k!=='cards'||!$('.cd'))return;const k={ArrowRight:'#ye',ArrowLeft:'#no'}[e.key];if(k)$(k).click();else if(['ArrowUp','ArrowDown',' ','Enter'].includes(e.key)){if(!([' ','Enter'].includes(e.key)&&/BUTTON/.test(e.target.tagName))){e.preventDefault();R.turn()}}});
function match(){
  const g=R.items.slice(R.g,R.g+4+(R.items.length-R.g===5?1:0)).map(x=>x.id),L=R.ord&&R.ord.g===R.g?R.ord:R.ord={g:R.g,l:mix(g),r:mix(g),done:[]};
  const draw=(sel,bad,ev={})=>{const mk=z=>ev.ok===z.slice(1)?'hit':ev.no&&ev.no.includes(z)?'miss':'';
    app.innerHTML=`<div class="rnd">${top_(line(R.items.length,i=>i<R.g+L.done.length,R.g+L.done.length))}<h1 style="font-size:23px">Match the words with their meanings</h1><p class="msg" aria-live="polite">${bad?`Not a pair. “${esc(CARD[bad].w)}” means something else.`:sel?(sel[0]==='l'?'Now tap the meaning.':'Now tap the word.'):'Tap a word or a meaning.'}</p>
    <div class="pairs">${L.l.map((a,i)=>[a,L.r[i]]).map(([a,b])=>`<button class="o ${mk('l'+a)} ${L.done.includes(a)?'done':'l'+a===sel?'sel':''}" data-l="${a}" ${L.done.includes(a)?'disabled':''}>${esc(CARD[a].w)}</button><button class="o ${mk('r'+b)} ${L.done.includes(b)?'done':'r'+b===sel?'sel':''}" data-r="${b}" ${L.done.includes(b)?'disabled':''}>${esc(EN(CARD[b]))}${CARD[b].d&&CARD[b].h?`<small lang="de" ${R.de?'':'hidden'}>${esc(CARD[b].h)}</small>`:''}</button>`).join('')}</div>${g.some(i=>CARD[i].d&&CARD[i].h)?deB():''}</div>`;
    $('#cl').onclick=quit;wireDe();
    $$('[data-l],[data-r]').forEach(b=>b.onclick=()=>{const me=b.dataset.l?'l'+b.dataset.l:'r'+b.dataset.r;if(!sel||sel[0]===me[0])return draw(me);
      const w=(me[0]==='l'?me:sel).slice(1),ok=sel.slice(1)===me.slice(1);if(!(w in R.first)){R.first[w]=ok;mark(w,'match',ok);five()}else if(ok)again(w);save();
      if(!ok)return draw(null,w,{no:[me,sel]});L.done.push(w);draw(null,null,{ok:w});if(L.done.length<g.length)return;R.g+=g.length;R.g<R.items.length?setTimeout(()=>{R&&R.k==='match'&&nextQ(match)},250):finish()});
  };draw();$('.rnd h1').tabIndex=-1;$('.rnd h1').focus({preventScroll:true});scrollTo(0,0);
}
/* kind of word: v verb, n noun, s longer expression, a the rest. German nouns have a capital letter; without German the English meaning decides. */
const cls=c=>/^(to|be) /.test(c.w)||/^to /.test(c.d)&&!/^[A-ZÄÖÜ]/.test(c.h)?'v':/^\d|…/.test(c.w)||c.w.replace(/\(.*?\)/g,'').trim().split(/\s+/).length>4?'s':(c.h?/^[A-ZÄÖÜ]/.test(c.h.replace(/^\(.*?\)\s*|^(der|die|das|ein|eine) /,''))||/^(?!unter |über |ohne )[a-zäöü]+e[rsn]?(\/r)? [A-ZÄÖÜ]/.test(c.h):/^(a|an|the|what|something|somebody|someone|sb\.?|sth\.?|people|when)(?![\w])/.test(c.d))?'n':'a';
/* form of the word in the gap: past, -ing, plural, basic. Options with the same form do not give the answer away. */
const form=x=>{const w=String(x||'').toLowerCase().split(' ')[0];return /^(is|are|was|were)$/.test(w)?'be':/ed$/.test(w)?'ed':/ing$/.test(w)?'ing':/[^s]s$/.test(w)?'s':''};
const low=s=>/^I\b/.test(s)?s:s[0].toLowerCase()+s.slice(1);
const syno=(c,o)=>(c.syn||'').split(',').some(x=>bare(x)===bare(o.w))||(c.syn||'').includes(o.w);
function others(c,n,f){ // wrong answers: same kind of word, same form if possible, never a synonym. Same set first; a set with too few borrows from its line
  const s=setOf(c.set),pool=l=>mix(l.map(i=>CARD[i]).filter(o=>!o.phr&&f(o)&&o.id!==c.id&&f(o)!==f(c)&&norm(EN(o))!==norm(EN(c))&&norm(DE(o))!==norm(DE(c))&&!syno(c,o)&&!syno(o,c)));
  const k=cls(c),m=form(f(c)),far=o=>(form(f(o))===m?0:1),own=pool(s.ids),good=own.filter(o=>cls(o)===k).sort((a,b)=>far(a)-far(b)),out=good.slice(0,n);
  const add=l=>{for(const o of l)if(out.length<n&&!out.some(x=>x.id===o.id||norm(f(x))===norm(f(o))))out.push(o)};
  if(out.length<n&&s.line!=='own')add(pool(SETS.filter(x=>x!==s&&!x.phr&&x.line===s.line).flatMap(x=>x.ids)).filter(o=>cls(o)===k).sort((a,b)=>far(a)-far(b)));
  add(own);return out;
}
function phrOthers(c){const o=[],u=new Set([c.grp]);for(const x of mix(setOf(c.set).ids.map(i=>CARD[i])))if(!u.has(x.grp)){u.add(x.grp);o.push(x);if(o.length===2)break}return o}
function ask(){
  const it=R.items[R.q[0]],c=CARD[it.id],again=R.q[0] in R.first,n=R.items.length;it.hint=false;it.try=0;R.lock=false;
  const pr=top_(line(n,i=>R.exam?i in R.first&&R.first[i]:R.okd.has(i),R.q[0]));
  const gapS=esc(c.e).replace(/\{.+?\}/,'<span class="bl">&nbsp;</span>');
  let sit,body,opts;
  if(it.k==='say'||it.k==='gap'||it.k==='pick'||it.k==='listen'){
    const f=it.k==='gap'?x=>x.e[0]==='{'&&/^[a-z]/.test(x.w)?low(x.gap):x.gap:x=>x.w;
    opts=mix([c,...(it.k==='say'||(c.phr&&it.k!=='listen')?phrOthers(c):others(c,3,f))]);
    sit={say:['What do you say?',esc(c.d)],pick:['Which word is it?',esc(EN(c))],gap:['Which word fits?',gapS,esc(EN(c))],listen:['Listen and choose','<button class="say" style="color:#fff;margin:0 0 0 -10px;font-size:20px" data-say="'+esc(c.w)+'">'+hearI+'Play again</button>']}[it.k];
    body=`<div class="opts">${opts.map(o=>`<button class="o" data-i="${o.id}">${esc(f(o))}${c.d&&o.h?`<small lang="de" ${R.de&&!R.exam?'':'hidden'}>${esc(o.h)}</small>`:''}</button>`).join('')}</div>${R.exam||it.k==='listen'||!c.d||!c.h?'':deB()}`;
  }else if(it.k==='type'){
    sit=c.phr?['Type the missing part',gapS,`<span lang="de">${esc(c.h)}</span>`]:[c.e?'Type the missing word':'Type the English word',c.e?gapS:esc(DE(c)),c.e||c.h&&c.d?[c.e&&c.h&&`<span lang="de">${esc(c.h)}</span>`,esc(c.d)].filter(Boolean).join(': '):''];
    body=`<form id="tf"><input class="ty" id="ty" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Your answer"><p class="msg" id="ms" aria-live="polite"></p><button class="go">Check</button></form>${R.exam?'':'<button class="lk" id="hi">Give me a hint</button>'}`;
  }else{
    sit=['Build the phrase',esc(c.d),R.exam?'':`<span class="de" lang="de" ${R.de?'':'hidden'}>${esc(c.h)}</span>`];
    const w=c.w.split(' ');it.w=w;let o=mix(w.map((_,i)=>i));if(w.length>2)while(o.every((v,i)=>v===i))o=mix(o);it.o=o;it.a=[];
    body=`<div class="slot" id="sl" aria-label="Your phrase"></div><div class="bank" id="bn"></div><button class="go" id="ck" disabled>Check</button>${R.exam?'':deB()}`;
  }
  const sitH=`<div class="sit"><p>${again?'Once more: '+sit[0][0].toLowerCase()+sit[0].slice(1):sit[0]}</p><h1>${sit[1]}</h1>${sit[2]?`<p>${sit[2]}</p>`:''}</div>`,stay=it.k==='type'&&$('#ty');
  if(stay){$('.rt').outerHTML=pr;$('.sit').outerHTML=sitH;stay.value='';stay.className='ty';$('#ms').textContent='';$('#dk').innerHTML='';$('#tf .go').hidden=false;if($('#hi'))$('#hi').hidden=false}
  else app.innerHTML=`<div class="rnd">${pr}${sitH}${body}<div id="dk" aria-live="polite"></div></div>`;
  $('#cl').onclick=quit;wireDe();if(!stay)focusH();
  if(opts)$$('.o').forEach(b=>b.onclick=()=>{const p=b.dataset.i,ok=p===c.id;$$('.o').forEach(x=>{x.disabled=true;x.classList.add(x.dataset.i===c.id?'r':x===b?'w':'z')});judge(ok,ok?'':wrongNote(CARD[p],c,it.k))});
  if(it.k==='listen')say(c.w);
  if(it.k==='type'){const t=$('#ty');t.focus({preventScroll:true});scrollTo(0,0);t.onbeforeinput=e=>{if(R&&R.lock)e.preventDefault()};$('#tf .go').onmousedown=e=>e.preventDefault();
    if($('#hi'))$('#hi').onclick=()=>{it.hint=true;$('#ms').textContent=`It starts with “${c.gap.split(' ').map(w=>w[0]+'…').join(' ')}”.`;t.focus()};
    $('#tf').onsubmit=e=>{e.preventDefault();if(R.lock||!t.value.trim())return;const r=check(t.value,c);
      if(r==='no'&&!it.syn&&(c.syn||'').split(',').some(x=>bare(x)&&bare(x)===bare(t.value))){it.syn=true;$('#ms').textContent='That fits too, but another word is wanted here. Try again.';t.select();return}
      if(r==='near'&&!it.try&&!R.exam){it.try=1;$('#ms').textContent='Almost. Check the spelling and try again.';return}
      const ok=r==='ok'||r==='base';R.lock=true;t.classList.add(ok?'r':'w');if(!ok||r==='base'||!S.auto){$('#tf .go').hidden=true;if($('#hi'))$('#hi').hidden=true}judge(ok,ok?(r==='base'?`In this sentence the form is “${esc(c.gap)}”.`:''):`You wrote “${esc(t.value.trim())}”.`)}}
  if(it.k==='build'){const d=()=>{$('#sl').innerHTML=it.a.map((i,p)=>`<button class="tl" data-p="${p}">${esc(it.w[i])}</button>`).join('');$('#bn').innerHTML=it.o.map(i=>`<button class="tl" data-w="${i}" ${it.a.includes(i)?'disabled':''}>${esc(it.w[i])}</button>`).join('');$('#ck').disabled=it.a.length<it.w.length;
      $$('[data-w]').forEach(b=>b.onclick=()=>{it.a.push(+b.dataset.w);d();if(!R.exam&&S.auto&&it.a.map(i=>it.w[i]).join(' ')===c.w)$('#ck').click()});$$('[data-p]').forEach(b=>b.onclick=()=>{it.a.splice(+b.dataset.p,1);d()})};d();
    $('#ck').onclick=()=>{const ok=it.a.map(i=>it.w[i]).join(' ')===c.w;$('#sl').classList.add(ok?'r':'w');$$('.tl').forEach(b=>b.disabled=true);$('#ck').hidden=true;judge(ok,'')}}
}
const wrongNote=(p,c,k)=>p.phr?`Your phrase is for this: ${esc(p.d)}`:`“${esc(p.w)}” means: ${esc(EN(p))}.`;
const ALT={apologise:'apologize',neighbour:'neighbor',practise:'practice',harbour:'harbor'};
const norm=s=>s.toLowerCase().replace(/[’‘`´]/g,"'").replace(/[.,!?…“”"]/g,'').replace(/\s+/g,' ').trim();
function dist(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(q[j-1]+1,p[j]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]}
/* Quizlet spellings: “(to) rely on sth”, “colour / color” – brackets, sth, sb and the second form are not needed */
const bare=x=>norm(x.replace(/\(.*?\)/g,' ')).replace(/\b(sth|sb|something|somebody|someone|to)\b/g,' ').replace(/\s+/g,' ').trim();
const same=(v,w)=>!!bare(v)&&[w,...w.split(/[\/;,]/)].some(x=>bare(x)===bare(v));
function check(v,c){
  if(!c.e&&same(v,c.w))return'ok';
  const g=norm(c.gap),a=norm(v)===g?g:norm(v).replace(/^to /,''),w=norm(c.w).replace(/^to /,'');
  if(a===g||a===norm(ALT[g]||g)||(c.phr&&a===w))return'ok';if(!c.phr&&(a===w||same(v,c.w)))return'base';
  return dist(a,g)<=(g.length>9?2:g.length>4?1:0)?'near':'no';
}
/* a short stop after every 10 words of a long round: how it went, then go on or go back */
function nextQ(on=ask){
  const m=R.k==='match',ks=Object.keys(R.first),n=ks.length,all=R.items.length,b=R.brk||0;
  if(!m&&!R.q.length)return finish();
  if(R.exam||R.k==='round'||n-b<10||all-n<4)return on();
  const last=ks.filter(k=>!R.seen10||!R.seen10.has(k)),ok=last.filter(k=>R.first[k]).length,miss=last.filter(k=>!R.first[k]).map(k=>m?k:R.items[k].id),s=R.s;R.brk=n;R.seen10=new Set(ks);
  app.innerHTML=`<div class="rnd">${top_(`<span class="bar"><b style="width:${n/all*100}%"></b></span><span class="cnt">${n} of ${all}</span>`)}<div class="pass"><div class="ph"><h1>${ok===last.length?'All '+ok+' right':ok+' of '+last.length+' right'}</h1><p>${all-n} ${noun(s||{})}s to go${s?' in '+s.name:''}</p></div></div>
  ${miss.length?`<h2>Not yet</h2><ul class="list">${miss.map(i=>`<li>${esc(CARD[i].w)}<small lang="${LG(CARD[i],DE(CARD[i]))}">${esc(DE(CARD[i]))}</small></li>`).join('')}</ul><p class="pills" style="margin:-8px 0 18px">${addT(miss,'Put on my practice list')}</p>`:''}
  <button class="go" id="on10">Continue</button><button class="sec" id="st10">${s?'Back to the list':R.pool?'Back to '+R.name:R.from==='lists'?'Back to my practice list':'Back to the map'}</button></div>`;
  paint();$('#cl').onclick=$('#st10').onclick=quit;$('#on10').onclick=()=>on();focusH();$('#on10').focus({preventScroll:true});party(ok===last.length);
}
function judge(ok,note){
  const k=R.q.shift(),it=R.items[k],c=CARD[it.id],first=!(k in R.first),was=known(c.id);
  if(first){R.first[k]=ok;mark(c.id,it.k,ok,!it.hint);five()}else if(ok)again(c.id);
  if(ok)R.okd.add(k);else if(!R.exam)R.q.push(k);
  const nB=$('#pr .bar b'),nD=i=>R.exam?!!R.first[i]:R.okd.has(i);R.row=ok?(R.row||0)+1:0;
  if(nB){const z=R.items.filter((_,i)=>nD(i)).length;nB.style.width=z/R.items.length*100+'%';$('#pr .cnt').textContent=z+' of '+R.items.length}else{$('#pr').innerHTML=line(R.items.length,nD,k);if(ok)$$('#pr i')[k].classList.add('hop')}
  if(ok){if($('.o.r'))$('.o.r').insertAdjacentHTML('beforeend',tickI);if(!was&&known(c.id)){R.au.push(c.id);$('#pr').classList.add('glow');$('#pr').insertAdjacentHTML('beforeend',`<em class="row5 au">${signI(4,1)}Gold</em>`)}else if(R.row%5===0){$('#pr').classList.add('glow');$('#pr').insertAdjacentHTML('beforeend',`<em class="row5">${R.row} in a row</em>`)}}
  save();
  const sol=c.phr||!c.e?c.w:it.k==='gap'||it.k==='type'?c.e.replace(/[{}]/g,''):c.w;
  if(ok&&!note&&S.auto){ // right: the word goes into the gap and the next task comes by itself; a tap or Enter is faster
    if($('.bl'))$('.bl').outerHTML=`<b class="fl">${esc(c.gap)}</b>`;
    $('#dk').innerHTML='<p class="sr">Right</p>';if($('#ms'))$('#ms').textContent='Right';
    const r=R;r.at=Date.now();r.go=()=>{clearTimeout(r.tm);r.go=null;if(R===r)nextQ()};r.tm=setTimeout(()=>r.go&&r.go(),it.k==='type'||it.k==='gap'?1000:700);return}
  const show=!ok||it.k==='type'||it.k==='gap';
  $('#dk').innerHTML=`<div class="dock ${ok?'r':'w'}"><div><h2>${ok?'Right':'The right answer:'}${sayB(sol)}</h2><p>${show?`<b>${c.phr||!c.e||it.k==='pick'||it.k==='listen'?esc(sol):hl(c.e)}</b>`:c.phr?`<span lang="de">${esc(c.h)}</span>`:esc(c.e.replace(/[{}]/g,'')||DE(c))}${note?'<br>'+note:''}${!ok&&!R.exam?'<br>It comes back at the end.':''}</p><button class="go" id="nx">${R.q.length?'Next':'Finish'}</button></div></div>`;
  $('#nx').onclick=()=>nextQ();$('#nx').focus({preventScroll:true});
}
const skip=e=>{if(!R||!R.go||e.target.closest&&e.target.closest('#cl'))return;e.preventDefault();e.stopPropagation();if(Date.now()-R.at>150)R.go()};
document.addEventListener('click',skip,true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.repeat)return skip(e);if(R&&!R.go&&/^[1-4]$/.test(e.key)&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)){const o=$$('.opts .o')[e.key-1];if(o&&!o.disabled)o.click()}},true);
function day(){visit();if(!S.kept){S.kept=1;try{navigator.storage.persist().catch(()=>{})}catch(e){}}if(!S.days.includes(iso())){S.days.push(iso());S.days=S.days.slice(-120)}}
const goldT=n=>n?`<p class="gt">${signI(4,1)}${pl(n,'word')} turned gold</p>`:'';
function finish(){
  const n=R.items.length,vals=Object.values(R.first),ok=vals.filter(Boolean).length,s=R.s,before=R.b0;
  let h=ok===n?'All right first time':ok>=n*.6?'Well done':'Good that you kept going',p=R.name||NAME[R.k],b='';if(R.plan&&!planOf(R.plan).todo.length){const l=planOf(R.plan).left;h='Done for today';p=nameOf(R.plan)+(l>0?', test '+inDays(l):'')}
  day();S.rounds++;if(!S.fb)S.fb=8;
  if(R.k==='silver'||R.k==='gold'){const got=R.k==='silver'?(ok>=n*.8?'s':''):ok===n?'d':ok>=n*.8?'g':'',rank=x=>' sgd'.indexOf(x||' ');if(got){b=got;if(rank(got)>rank(ss(s).b))ss(s).b=got;h=BN[got]+' badge!';p=s.name}else{h='Not this time';p=`You need ${Math.ceil(n*.8)} right. Practise a bit and try again.`}}
  if(!R.sent)send('step',{w:firsts(),stop:stopOf(s),k:R.k,n:vals.length,ok});R.sent=true;save();
  const nr=s&&!R.exam&&!R.plan?notReady(s.ids):[],go2=s&&nextIn(s),alt=nr.length&&go2&&go2.k==='silver'?go2:null;
  const nx=R.pool?{k:'free',ids:pickIds(placeIds(R.pool),false),pool:R.pool,name:R.name,from:R.from}:R.k!=='round'&&R.k!=='plan'&&!s?{k:'free',ids:pickIds(todo(mine().length?mine():R.items.map(i=>i.id))),from:R.from}:R.plan&&planOf(R.plan).todo.length?{k:'plan',key:R.plan}:nr.length?{k:'mix',set:s.id}:s&&R.k!=='plan'&&go2||nextStep(),own=R.plan?idsOf(R.plan):s?s.ids:[...new Set(R.items.map(i=>i.id))],x=stat(own),dl=R.plan&&S.tests[R.plan]?dayN(S.tests[R.plan].d):s&&S.tests[s.id]?dayN(S.tests[s.id].d):9,miss=[...new Set(R.items.filter((it,i)=>R.first[R.k==='match'?it.id:i]===false).map(it=>it.id))];
  const more=nx.set&&s&&nx.set===s.id,to=nx.k==='silver'&&more?NAME.silver:more?s.name:nx.k==='plan'?NAME.plan:nx.set?setOf(nx.set).name:nx.name||NAME[nx.k];
  app.innerHTML=`<div class="rnd" style="padding-bottom:40px"><div class="pass"><div class="ph ${b?'b':''}">${b?badge(b,'bg'):''}<h1>${h}</h1><p>${s&&p===NAME[R.k]?s.name:p}</p>
  <div class="ft"><span>${more?NAME[R.k]:s?s.name:R.name||NAME[R.k]}</span><svg viewBox="0 0 76 20" aria-hidden="true"><path d="M10 10h56" stroke="#ffc933" stroke-width="6"/><circle cx="10" cy="10" r="6.5" fill="var(--plum)" stroke="#fff" stroke-width="4"/><circle cx="66" cy="10" r="7" fill="#ffc933" stroke="#fff" stroke-width="4"/></svg><span>${to}</span></div></div>
  <div class="tear"><i></i><i></i></div><div class="pf"><div><b>${ok} of ${vals.length}</b><span>right first time</span></div><div><b>${x.y||x.m} of ${x.n}</b><span>${!x.y&&x.m?'nearly ready':readyW(dl)}</span></div><div><b>${x.k}</b><span>gold</span></div></div>${goldT(R.au.length)}</div>
  ${miss.length?`<h2>Look at ${miss.length===1?'this one':'these'} again</h2><ul class="list">${miss.map(i=>`<li>${esc(CARD[i].w)}<small lang="de">${esc(CARD[i].h)}</small></li>`).join('')}</ul><p class="pills" style="margin:-8px 0 18px">${addT(miss,'Put on my practice list')}</p>`:''}
  <button class="go" id="nx">${nx.k==='free'?(nx.pool?'10 more':practT(mine().length?mine():own)):nx.k==='plan'?'Next: words for your test':nx.k==='silver'&&more?'Silver challenge':more?practT(s.ids,noun(s)):'Next: '+to}</button>${alt?'<button class="sec" id="al">Silver challenge</button>':''}${miss.length&&!R.exam&&!(more&&nr.length&&nr.length<=miss.length)?`<button class="sec" id="ms2">Practise ${miss.length===1?'this one':'these '+miss.length} again</button>`:''}${s||nx.k==='free'?`<button class="sec" id="ls">${nx.pool?'Back to '+nx.name:'Back to the list'}</button>`:''}<button class="sec" id="hm">My map</button></div>`;paint();if($('#ms2'))$('#ms2').onclick=()=>begin({k:'free',ids:mix(miss),set:s&&s.id});
  $('#nx').onclick=()=>{if(nx.k==='plan')return goPlan(nx.key);if(nx.set)S.cur=nx.set;begin(nx)};$('#hm').onclick=()=>{R=null;go('today')};if($('#ls'))$('#ls').onclick=quit;if(alt)$('#al').onclick=()=>begin(alt);focusH();party(b||ok===n&&n>4||h==='Done for today'||R&&R.au.length);
}
/* remember the numbers before a round, so that the ring on the start screen can move */
const begin0=begin;begin=n=>{zoom();const f=location.hash.slice(1);n={...n,from:n.from||(f==='go'?R&&R.from:f)||'today'};SETS.forEach(s=>{if(!(s.id in old)){old[s.id]=stat(s.ids).p;oldL[s.id]=lit(s.ids)}});begin0(n)};

/* ---------- anonymous totals: no names, no device IDs, no typed answers ---------- */
function send(what,d){if(d.w)d.w=d.w.filter(([i])=>!i.startsWith('m-')).slice(0,60);if(D.api)fetch('/api/'+what,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({cls:S.cls||'Other',...d}),keepalive:true}).catch(()=>{})}
function visit(){ // each sign is sent once per week and device; the device itself remembers what it has sent
  const t=new Date(),wd=(t.getDay()+6)%7,mon=iso(-wd),h=t.getHours(),W=S.wk&&S.wk.m===mon?S.wk:S.wk={m:mon};
  const now={week:true,back:S.days.some(d=>d<iso()),out:wd>4||h<8||h>=16},d={};let any=false;
  for(const k in now)if(now[k]&&!W[k]){W[k]=d[k]=true;any=true}
  if(any&&D.api)send('visit',d);
}
if(/^http/.test(location.protocol)&&!framed){
  fetch('/api/classes').then(r=>r.ok?r.json():Promise.reject()).then(d=>{D.api=true;D.classes=d.classes||[];D.gg=d.grammarGym||'';D.byClass=d.courses||null;if(OLDC[S.cls]){S.cls=OLDC[S.cls];save()}const q=new URLSearchParams(location.search).get('cls');if(q&&!S.cls&&D.classes.includes(q)){S.cls=q;if(!S.yr)S.yr=yrOf(q);save()}if(!R&&['start','today','me'].includes(document.body.dataset.v)&&$('#ym').hidden)render();freshLists();classCourses().then(freshCourses)}).catch(()=>{});
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
}
addEventListener('hashchange',render);
render();
