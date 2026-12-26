/* ---------- test date: the words are spread over the days that are left ----------
   S.tests[key] = {d: day of the test, day, ids: the words for that day}. key = id of a set, or 'mine' = practice list.
   On the last day a word is only done when it is ready.
   New words are shared out so that the last day is free for revising; words due for review come on top. */
const dayN=d=>Math.round((new Date(d+'T12:00')-new Date(iso()+'T12:00'))/864e5);
const dateT=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
const idsOf=k=>k==='mine'?mine():(setOf(k)||{ids:[]}).ids,nameOf=k=>k==='mine'?'My practice list':(setOf(k)||{}).name;
const doneToday=i=>!!S.c[i]&&S.c[i].l===iso()&&sign(i)!==1;
function planOf(k){
  const t=S.tests[k],ids=idsOf(k),left=dayN(t.d);
  if(t.day!==iso()||t.n!==ids.length){
    const fresh=ids.filter(i=>!seen(i)&&!doneToday(i)),old=ids.filter(i=>seen(i)&&(due(i)||doneToday(i)||sign(i)===1||left<2&&!known(i)));
    t.day=iso();t.n=ids.length;t.ids=[...old,...(left<1?[]:mix(fresh).slice(0,Math.ceil(fresh.length/Math.max(1,left-1))))];save()}
  const all=t.ids.filter(i=>CARD[i]);return{k,left,all,todo:all.filter(i=>!doneToday(i)||left<2&&sign(i)<3)};
}
function plans(){for(const k in S.tests)if(dayN(S.tests[k].d)<0||k!=='mine'&&!setOf(k))delete S.tests[k];return Object.keys(S.tests).filter(k=>idsOf(k).length).map(planOf).sort((a,b)=>a.left-b.left)}
const inDays=n=>n<1?'today':n===1?'tomorrow':'in '+n+' days';
const planH=k=>{const t=S.tests[k],p=t&&planOf(k);return `<div class="tdate"><label>My test is on <input type="date" data-test="${k}" min="${iso(1)}" value="${t?t.d:''}"></label>${p?`<span>${p.left<1?'Good luck today!':p.todo.length?`${pl(p.todo.length,'word')} left for today`:'Done for today'}</span><button class="lk" data-notest="${k}">Remove</button>`:''}</div>`};
const planRow=p=>`<a class="row" href="#${p.k==='mine'?'lists':'set-'+p.k}"><span><b>${nameOf(p.k)}</b><small>Test ${inDays(p.left)}, ${dateT(S.tests[p.k].d)}<br>${stat(idsOf(p.k)).y} of ${idsOf(p.k).length} ${readyW(p.left)}</small><span class="bar"><b style="width:${p.all.length?(p.all.length-p.todo.length)/p.all.length*100:100}%"></b></span></span><em>${p.todo.length?`${p.all.length-p.todo.length} of ${p.all.length}<br>today`:'Done<br>for today'}</em></a>`;
document.addEventListener('change',e=>{const k=e.target.dataset.test;if(!k)return;const v=e.target.value;if(v&&v<=iso())return toast('Choose a day after today.');v?S.tests[k]={d:v}:delete S.tests[k];save();if(v){const p=planOf(k);toast(`Test ${inDays(p.left)}: ${pl(p.all.length,'word')} for today.`)}const y=scrollY,o=e.target.closest('.tdate');o.outerHTML=planH(k);scrollTo(0,y)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-notest]');if(!b)return;delete S.tests[b.dataset.notest];save();b.closest('.tdate').outerHTML=planH(b.dataset.notest)});
const goPlan=k=>{const p=planOf(k);begin({k:'plan',plan:k,name:nameOf(k),set:k==='mine'?undefined:k,ids:pickIds(p.todo)})};

/* ---------- Express: 60 seconds, choose the right word, beat your own record ----------
   Five in a row = 3 more seconds. It is about speed and does not change the signs of the words. */
function express(n){
  const ids=n.ids;let q=mix(ids);R={...n,k:'express',items:ids,first:{},t:60,pts:0,row:0,i:0,miss:[],s:n.set&&setOf(n.set)};const r=R;
  document.body.dataset.v='round';paint();if(location.hash!=='#go')try{history.pushState(null,'','#go')}catch(e){}
  app.innerHTML=`<div class="rnd exp"><div class="rt"><button class="x" id="cl" aria-label="Stop and go back"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><span class="bar"><b id="tb"></b></span><span class="cnt" id="tn">60</span></div><div class="score"><b id="sc">0</b><span id="rw">${n.best?'Your record: '+n.best:'60 seconds. Go!'}</span></div><div id="xq"></div></div>`;
  $('#cl').onclick=quit;let last=performance.now(),lock=false;
  const next=()=>{if(R!==r)return;lock=false;if(!q.length)q=mix(ids);const c=CARD[q.pop()],o=mix([c,...(c.phr?phrOthers(c):others(c,2,x=>x.w))]);
    $('#xq').innerHTML=`<div class="sit"><h1 lang="${LG(c,DE(c))}">${esc(DE(c))}</h1></div><div class="opts">${o.map(x=>`<button class="o" data-i="${x.id}">${esc(x.w)}</button>`).join('')}</div>`;
    $$('#xq .o').forEach(b=>b.onclick=()=>{if(lock||R!==r)return;lock=true;const ok=b.dataset.i===c.id;r.first[r.i++]=ok;b.classList.add(ok?'r':'w');
      if(ok){r.pts++;r.row++;if(r.row%5===0){r.t=Math.min(60,r.t+3);$('#rw').textContent=r.row+' in a row: 3 more seconds';replay($('#tb').parentNode,'glow')}}else{r.row=0;if(!r.miss.includes(c.id))r.miss.push(c.id);$('#rw').textContent='';$$('#xq .o').find(z=>z.dataset.i===c.id).classList.add('r')}
      $('#sc').textContent=r.pts;if(ok){b.insertAdjacentHTML('beforeend',tickI);replay($('#sc'),'bump')}five();setTimeout(next,ok?170:900)})};
  /* the clock stops while the app is in the background */
  r.iv=setInterval(()=>{if(R!==r)return clearInterval(r.iv);const now=performance.now();r.t-=Math.min(250,now-last)/1000;last=now;$('#tb').style.width=Math.max(0,r.t/60*100)+'%';$('#tn').textContent=Math.ceil(Math.max(0,r.t));if(r.t<=0){clearInterval(r.iv);expEnd(r)}},100);
  next();scrollTo(0,0);
}
function expEnd(r){
  leave();const key=r.key,old=S.best[key]||0,rec=r.pts>old;if(rec)S.best[key]=r.pts;save();
  app.innerHTML=`<div class="rnd"><div class="pass"><div class="ph"><h1>${rec&&old?'New record!':rec?'Your first record':r.pts===old&&old?'As good as your record':'Time is up'}</h1><p>${r.name}</p></div><div class="tear"><i></i><i></i></div><div class="pf"><div><b>${r.pts}</b><span>right</span></div><div><b>${S.best[key]||0}</b><span>your record</span></div><div><b>${r.miss.length}</b><span>to look at</span></div></div></div>
  ${r.miss.length?`<h2>Look at ${r.miss.length===1?'this one':'these'} again</h2><ul class="list">${r.miss.map(i=>`<li>${esc(CARD[i].w)}<small lang="${LG(CARD[i],DE(CARD[i]))}">${esc(DE(CARD[i]))}</small></li>`).join('')}</ul><p class="pills" style="margin:-8px 0 18px">${addT(r.miss,'Put on my practice list')}</p>`:''}<button class="go" id="ag">Once more</button><button class="sec" id="bk2">${r.s||r.from==='lists'?'Back to the list':'Back'}</button><button class="sec" id="hm">My map</button></div>`;
  paint();$('#ag').onclick=()=>goExpress(r.key,r.from);party(rec);$('#bk2').onclick=quit;$('#hm').onclick=()=>{R=null;go('today')};focusH();
}
/* key = a set, 'mine', or 'all' = every word practised so far (at the start: the words of the next station) */
function goExpress(key,from){
  let ids=key==='all'?Object.keys(S.c).filter(i=>CARD[i]&&seen(i)):idsOf(key),name=key==='all'?'Express':nameOf(key);
  if(key==='all'&&ids.length<12)ids=[...new Set([...ids,...(setOf(nextStep().set||S.cur)||setOf(plan()[0])).ids])];
  if(ids.length<4)return toast('Express needs at least four words.');
  begin({k:'express',key,name,ids,set:setOf(key)?key:undefined,best:S.best[key]||0,from});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-exp]');if(b)goExpress(b.dataset.exp)});
