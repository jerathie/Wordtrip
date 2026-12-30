/* ---------- list editor: one block per word, used for own lists, hand-ins and class lists ----------
   Pasting several lines (Quizlet, Word, a table) into any field fills the rows. "As text" shows the same words as lines. */
const FIELDS=[['English word','en'],['German','de'],['Meaning in English','en'],['Example sentence with the word','en'],['Synonym','en'],['Note','en']];
function rowsOf(t){return t.split('\n').filter(x=>x.replace(/[|\s]/g,'')&&!x.startsWith('@')).map(l=>l.split('|').map(x=>x.trim()))}
function lineOf(p){return p.map(x=>(x||'').replace(/\|/g,'/').replace(/\s+/g,' ').trim()).join(' | ').replace(/( \|\s*)+$/,'').replace(/^@+/,'')}
/* rowsOf, lineOf and dropSet are functions because own lists are loaded before this file runs */
function hintFor(p,i,all){ // what is wrong or missing in one row
  const k=slug(p[0]||''),d=k?all.findIndex((q,j)=>j<i&&slug(q[0]||'')===k):-1;if(!p.some(Boolean))return['',''];
  if(!k)return['e','The English word is missing.'];if(d>=0)return['e',`“${p[0]}” is already in row ${d+1}.`];
  const x=tidy([...p]);if(x.err)return['e',p[3]&&(p[1]||p[2])?'The word is not in the example. Use it there, or put { } around the form you used.':'Add the German word or the meaning.'];
  const w=p[0].replace(/^to /,'').toLowerCase();if(p[2]&&w.length>3&&p[2].toLowerCase().split(/[^a-z]+/).includes(w))return['h','The meaning uses the word itself. Can you explain it without it?'];
  const m=[!p[1]&&'German',!p[2]&&'meaning',!p[3]&&'example'].filter(Boolean);return m.length?['h','Could still get: '+m.join(', ')]:['ok','Complete'];
}
function editor(box,text,{rows=4,on=()=>{}}={}){
  let raw=false;
  box.innerHTML=`<div class="ed"><ol class="er"></ol><textarea class="ty" rows="12" hidden aria-label="Words as text"></textarea><div class="edb"><button type="button" class="pill" data-e="add">+ Add a word</button><button type="button" class="lk" data-e="raw">As text</button></div></div>`;
  const ol=box.querySelector('ol'),ta=box.querySelector('textarea'),q=(s,e=ol)=>[...e.querySelectorAll(s)];
  const row=(p=[])=>{const li=document.createElement('li');li.innerHTML=`<div class="eg">${FIELDS.map(([l,g],i)=>`<input data-c="${i}" lang="${g}" placeholder="${l}" aria-label="${l}" maxlength="${i===3||i===2?200:80}" autocomplete="off" autocapitalize="off" ${i>3&&!p[i]?'hidden':''}>`).join('')}</div><div class="ef"><span class="em" role="status"></span><button type="button" class="lk" data-e="more" ${p[4]&&p[5]?'hidden':''}>Synonym, note</button></div><button type="button" class="rm" data-e="del" aria-label="Remove this word"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg></button>`;q('input',li).forEach((x,i)=>x.value=p[i]||'');return li};
  const read=()=>raw?ta.value.split('\n').filter(x=>x.trim()).map(l=>readLine(l).p):q('li').map(li=>q('input',li).map(x=>x.value.trim()));
  const show=()=>{const all=read();if(!raw)q('li').forEach((li,i)=>{const [c,t]=hintFor(all[i],i,all),e=li.querySelector('.em');if(e.textContent!==t)e.textContent=t;e.className='em '+c})};
  const fill=ps=>{ol.replaceChildren(...ps.map(row));for(let i=ps.length;i<rows;i++)ol.append(row());show()};
  const say_=()=>{show();on()};
  box.oninput=say_;
  box.onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;const li=b.closest('li'),k=b.dataset.e;
    if(k==='add'){if(raw){ta.value=ta.value.trimEnd()+'\n';return ta.focus()}const n=row();ol.append(n);n.querySelector('input').focus()}
    if(k==='del'){const n=li.nextElementSibling||li.previousElementSibling;li.remove();if(!ol.children.length)ol.append(row());(n&&n.isConnected?n:ol.lastElementChild).querySelector('input').focus();say_()}
    if(k==='more'){q('[hidden]',li).forEach(x=>x.hidden=false);b.hidden=true;li.querySelector('[data-c="4"]').focus()}
    if(k==='raw'){const all=read().filter(p=>p.some(Boolean));raw=!raw;ta.hidden=!raw;ol.hidden=raw;b.textContent=raw?'As rows':'As text';box.querySelector('[data-e=add]').hidden=raw;if(raw){ta.value=all.map(lineOf).join('\n');ta.focus()}else fill(all)}};
  box.onpaste=e=>{if(raw)return;const t=(e.clipboardData||{getData(){return''}}).getData('text');if(!/[\n\t]/.test(t.trim()))return;e.preventDefault();
    const ps=t.split(/\r?\n/).filter(x=>x.trim()).slice(0,200).map(l=>readLine(l).p);let at=e.target.closest('li')||ol.lastElementChild;
    ps.forEach(p=>{const n=row(p);at.after(n);at=n});q('li').forEach(li=>{if(q('li').length>rows&&!q('input',li).some(x=>x.value.trim()))li.remove()});say_();toast(pl(ps.length,'word')+' added.')};
  box.onkeydown=e=>{if(e.key!=='Enter'||!e.target.dataset.c)return;e.preventDefault();const li=e.target.closest('li'),xs=q('input',ol).filter(x=>!x.hidden),n=xs[xs.indexOf(e.target)+1];if(n&&!(n.closest('li')!==li&&!li.querySelector('input').value))n.focus();else if(!n)box.querySelector('[data-e=add]').click()};
  fill(rowsOf(text));
  return{
    draft:()=>read().filter(p=>p.some(Boolean)).map(lineOf).join('\n'),
    /* all lines, or the first problem (and the cursor in that row) */
    result(min){const all=read(),ls=[];for(const [i,p] of all.entries()){if(!p.some(Boolean))continue;const [c,t]=hintFor(p,i,all);if(c==='e'){if(!raw){const li=ol.children[i];li.scrollIntoView({block:'center'});li.querySelector('input').focus({preventScroll:true})}return{err:`Row ${i+1}: ${t}`}}ls.push(lineOf(tidy([...p]).p))}
      return ls.length<min?{err:`The list needs at least ${pl(min,'word')}. You have ${ls.length}.`}:{lines:ls}}};
}

/* ---------- own lists: only on this device, saved while typing ---------- */
function dropSet(sid){const i=SETS.findIndex(s=>s.id===sid);if(i>=0){SETS[i].ids.forEach(c=>delete CARD[c]);SETS.splice(i,1)}}
function goodLines(t){const u=new Set;return rowsOf(t).map(tidy).filter(x=>{const k=slug(x.p[0]||'');if(x.err||!k||u.has(k))return false;u.add(k);return true}).map(x=>lineOf(x.p))}
function addOwn(id){const l=S.own[id],g=goodLines(l.text);dropSet('m-'+id);if(g.length>3)SET({id:'m-'+id,name:esc(l.title||'My list'),line:'own',about:'Your own list'},g.join('\n'))}
const newOwn=(title,text='')=>{const id=Math.random().toString(36).slice(2,10).padEnd(8,'x');S.own[id]={title,text};addOwn(id);save();return id};
const ownH=()=>{const ks=Object.keys(S.own);return `<section class="grp"><h2>My own lists</h2><p>Words from lessons, books or series. They stay on this device.</p>${ks.length?`<div class="rows">${ks.map(k=>{const s=setOf('m-'+k);if(s)return rowH(s);const n=goodLines(S.own[k].text).length;return `<div class="rw"><a class="row" href="#own-${k}"><span><b>${esc(S.own[k].title||'My list')}</b><small>${pl(n,'word')} so far. You can practise from 4 words on.</small></span></a></div>`}).join('')}</div>`:''}<button class="sec" id="ow" style="max-width:300px">New list</button></section>`};
function vOwn(id){
  if(!S.own[id])return go('lists');const l=S.own[id];
  app.innerHTML=`<div class="wrap nar"><a class="back" style="color:var(--mute)" href="#lists">${backI}Lists</a><h1>My own list</h1><p class="mute" style="margin:4px 0 14px">The word and its German or its meaning are enough. With an example you also get gap sentences.</p><input class="ty" id="ot" maxlength="60" placeholder="Name of the list, e.g. My book" aria-label="Name of the list" value="${esc(l.title)}"><div id="oe"></div><p class="msg" id="om" role="status"></p><button class="go" id="od">Done</button><button class="lk" id="ox" style="margin-top:12px">Delete this list</button></div>`;
  let tm;const keep=()=>{clearTimeout(tm);tm=null;if(!S.own[id])return;l.title=$('#ot')?$('#ot').value.trim():l.title;l.text=ed.draft();addOwn(id);save()};
  const ed=editor($('#oe'),l.text,{on:()=>later()}),later=()=>{clearTimeout(tm);tm=setTimeout(()=>{if(!$('#oe'))return;keep();const n=goodLines(l.text).length;$('#om').textContent=n?`${pl(n,'word')} saved on this device.`:''},400)};
  $('#ot').oninput=later;leaveEd=()=>{if(tm)keep()};
  $('#od').onclick=()=>{keep();go(setOf('m-'+id)?'set-m-'+id:'lists')};
  let sure;$('#ox').onclick=e=>{if(!sure){sure=1;e.target.textContent='Really delete it? Tap again.';return}clearTimeout(tm);tm=null;(setOf('m-'+id)||{ids:[]}).ids.forEach(i=>delete S.c[i]);dropSet('m-'+id);delete S.own[id];save();go('lists')};
}
let leaveEd=null; // saves the last keystrokes when the student leaves the editor
addEventListener('pagehide',()=>leaveEd&&leaveEd());

/* ---------- a copy of all progress and own lists as a file, for a new phone or as a backup ---------- */
function saveCopy(){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({wordtrip:2,...S,hand:{}})],{type:'application/json'}));a.download='wordtrip-'+iso()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
/* The file could come from anyone, so only take what looks right. */
function cleanCopy(d){
  if(!d||d.wordtrip!==2||typeof d.c!=='object')return null;
  const o=fresh(),dt=/^\d{4}-\d\d-\d\d$/,nu=x=>Math.max(0,Math.min(1e6,parseInt(x,10)||0)),en=x=>Object.entries(x&&typeof x==='object'?x:{}),days=x=>(Array.isArray(x)?x:[]).filter(z=>dt.test(z)),str=(x,n)=>String(x??'').slice(0,n);
  o.yr=YRS[d.yr]?+d.yr:7;o.cur=str(d.cur,40);o.auto=d.auto!==false;o.snd=d.snd!==false;o.back=SIDE[d.back]?d.back:'';o.rounds=nu(d.rounds);o.fb=nu(d.fb);o.cls=D.classes.includes(d.cls)||d.cls==='Other'?d.cls:'';
  o.days=days(d.days).slice(-120);o.stars=(Array.isArray(d.stars)?d.stars:[]).map(x=>str(x,120)).slice(0,2000);
  const own=/^[a-z0-9]{8}$/,li=/^[a-z0-9]{12}$/,cid=/^([a-z]{2,12}|l-[a-z0-9]{12}|m-[a-z0-9]{8}):[a-z0-9-]{1,120}$/,sid=/^([a-z]{2,12}|l-[a-z0-9]{12}|m-[a-z0-9]{8})$/;
  for(const [i,x] of en(d.c))if(cid.test(i)&&x){o.c[i]={r:nu(x.r),w:nu(x.w),t:days(x.t).slice(0,60),d:dt.test(x.d)?x.d:''};if(/^[xrt]{1,5}$/.test(x.h))o.c[i].h=x.h;if(dt.test(x.l))o.c[i].l=x.l}
  for(const [i,x] of en(d.sets))if(sid.test(i)&&x&&BC[x.b])o.sets[i]={b:x.b};
  for(const [i,x] of en(d.tests))if((i==='mine'||sid.test(i))&&x&&dt.test(x.d))o.tests[i]={d:x.d};
  for(const [i,x] of en(d.best))if(/^[a-z0-9-]{2,20}$/.test(i))o.best[i]=nu(x);
  for(const [i,x] of en(d.last))if(YRS[i])o.last[i]=str(x,40);
  for(const [i,x] of en(d.given))if(sid.test(i)&&dt.test(x))o.given[i]=x;
  for(const [i,x] of en(d.own))if(own.test(i)&&x)o.own[i]={title:str(x.title,60),text:str(x.text,60000)};
  for(const [i,x] of en(d.lists))if(li.test(i)&&x)o.lists[i]={title:str(x.title,80),text:str(x.text,60000)};
  for(const [i,x] of en(d.courses))if(li.test(i)&&x)o.courses[i]=cleanCourse(x);
  for(const [i] of en(d.left))if(li.test(i))o.left[i]=1;
  return o;
}
async function loadCopy(file){let d=null;try{d=JSON.parse(await file.text())}catch(e){}if(!useCopy(d))toast('This file is not a Wordtrip copy.')}
function useCopy(d){
  d=cleanCopy(d);if(!d)return false;
  SETS.filter(s=>['list','own'].includes(s.line)).forEach(s=>dropSet(s.id));S=d;for(const i in S.lists)try{addList(i,S.lists[i])}catch(e){delete S.lists[i]}for(const i in S.own)try{addOwn(i)}catch(e){delete S.own[i]}for(const i in S.courses)try{regCourse(i)}catch(e){delete S.courses[i]}
  moveCards();save();go('today');toast('Your copy is loaded.');return true;
}

/* ---------- hand in a list: the teacher makes a task, students send words, a short code links both in class ---------- */
const dayT=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
async function vTask(id){
  app.innerHTML='<div class="wrap"><h1>Opening your task …</h1></div>';let t;
  try{const r=await fetch('/api/task?id='+encodeURIComponent(id));if(!r.ok)throw r.status;t=await r.json()}catch(e){if(location.hash==='#task-'+id)app.innerHTML=`<div class="wrap"><h1>${e===404?'This task doesn’t exist any more':'The task could not be loaded'}</h1><p style="margin:10px 0 20px">${e===404?'Ask your teacher for the new link.':'Check your connection and open the link again. Words you have typed are still here.'}</p><a class="lk" href="#today">Go to the start screen</a></div>`;return}
  if(location.hash!=='#task-'+id)return;
  const h=S.hand[id]||(S.hand[id]={text:''});h.title=t.title;save();
  if(h.code&&!h.change)return sentH(id,t);
  app.innerHTML=`<div class="wrap nar"><h1>${esc(t.title)}</h1><p class="mute" style="margin:4px 0 0">${pl(t.n,'word')}${t.due?`, hand in by ${dayT(t.due)}`:''}</p>${t.note?`<p class="tnote">${esc(t.note).replace(/\n/g,'<br>')}</p>`:''}
  ${t.open?`<div id="oe"></div><p class="msg" id="om" role="status"></p><button class="go" id="od">Hand in</button><p class="mute" style="margin-top:14px;font-size:16px">Please write no names and nothing private. Only your teacher sees the list. It is deleted once it has been checked, after 30 days at the latest. Wordtrip does not save who sent it.</p>`:'<div class="empty"><h3>This task is closed</h3><p>The last day is over. Talk to your teacher if you still want to hand something in.</p></div>'}</div>`;
  if(!t.open)return;let tm;const keep=()=>{h.text=ed.draft();save()},ed=editor($('#oe'),h.text,{rows:Math.min(t.n,30),on:()=>{clearTimeout(tm);tm=setTimeout(keep,300);const n=goodLines(ed.draft()).length;$('#om').textContent=`${n} of ${t.n} ready to hand in`}});leaveEd=keep;
  $('#od').onclick=async()=>{const x=ed.result(t.n);if(x.err)return $('#om').textContent=x.err;$('#od').disabled=true;keep();
    try{const r=await fetch('/api/handin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({task:id,id:h.hid,text:x.lines.join('\n')})});if(!r.ok)throw r.status;const d=await r.json();Object.assign(h,{hid:d.id,code:d.code,n:x.lines.length,change:false});save();if(location.hash==='#task-'+id){sentH(id,t);party(true)}}
    catch(e){if($('#od')){$('#od').disabled=false;$('#om').textContent=e===409?'This task is closed or full. Talk to your teacher.':'That did not work. Your words are still here. Check your connection and try again.'}}};
}
function sentH(id,t){
  const h=S.hand[id];leaveEd=null;
  app.innerHTML=`<div class="wrap nar"><div class="pass"><div class="ph"><h1>Handed in</h1><p>${esc(t.title)}, ${pl(h.n,'word')}</p></div><div class="code"><span>Your code</span><b>${esc(h.code)}</b></div></div><p>Tell your teacher this code in class. It is the only way to know that the list is yours. You find it again under Lists.</p>
  <button class="go" id="kp" style="margin-top:18px">Practise my words</button>${t.open?'<button class="sec" id="ch">Change my list</button>':''}<button class="lk" id="bk" style="margin-top:12px">Take it back and delete it</button></div>`;
  $('#kp').onclick=()=>{if(!h.own||!S.own[h.own])h.own=newOwn(t.title,h.text);else{S.own[h.own].text=h.text;addOwn(h.own)}save();go(setOf('m-'+h.own)?'set-m-'+h.own:'own-'+h.own)};
  if($('#ch'))$('#ch').onclick=()=>{h.change=true;save();render()};
  let sure;$('#bk').onclick=async e=>{if(!sure){sure=1;e.target.textContent='Really delete it for your teacher too? Tap again.';return}try{const r=await fetch('/api/handin?id='+h.hid,{method:'DELETE'});if(!r.ok)throw 0;delete h.code;delete h.hid;save();render()}catch(x){toast('That did not work. Check your connection.')}};
  focusH();
}
const handH=()=>Object.entries(S.hand).filter(([,h])=>h.code||h.text).map(([k,h])=>`<div class="rw"><a class="row" href="#task-${k}"><span><b>${esc(h.title)}</b><small>${h.code?`Handed in. Your code: <b class="cd1">${esc(h.code)}</b>`:'Started, not handed in yet'}</small></span></a></div>`).join('');

/* ---------- teacher studio: lists, hand-ins, links and statistics ---------- */
let TK='',TT='lists',ST=null; // password (only until the page is closed), open tab, list in the editor
const api=async(p,m='GET',b)=>{const r=await fetch('/api/'+p,{method:m,headers:{'x-stats-key':TK,'content-type':'application/json'},body:b&&JSON.stringify(b)});if(!r.ok)throw r.status;return r.json()};
const urlOf=(h,c)=>location.origin+'/'+(c?'?cls='+encodeURIComponent(c):'')+'#'+h;
function vTeacher(){
  if(!TK){
    app.innerHTML=`<div class="wrap nar"><h1>Teacher studio</h1><p class="mute" style="margin-top:6px">Make lists, collect words from students, share stations and see how a class is doing.</p><form id="tf" class="two" style="margin:16px 0;grid-template-columns:1fr auto"><input class="ty" type="password" id="tk" placeholder="Password" aria-label="Password" autocomplete="current-password"><button class="go" style="width:auto">Open</button></form><p class="msg" id="to" role="status"></p></div>`;
    $('#tf').onsubmit=async e=>{e.preventDefault();TK=$('#tk').value;$('#to').textContent='Loading …';try{await api('lists');vTeacher()}catch(x){TK='';$('#to').textContent=x===401?'Wrong password.':'The studio could not be loaded. Check your connection.'}};return}
  app.innerHTML=`<div class="wrap"><div class="lh"><h1 style="margin-right:auto">Teacher studio</h1><button class="lk" id="lo">Log out</button></div><div class="seg" role="group" aria-label="Show" style="margin-top:12px;max-width:620px">${[['lists','Lists'],['courses','Classes &amp; courses'],['hand','Hand-ins'],['share','Share'],['stats','Statistics']].map(([k,t])=>`<button data-tt="${k}" aria-pressed="${k===TT}">${t}</button>`).join('')}</div><div id="tp"><p class="msg">Loading …</p></div></div>`;
  $('#lo').onclick=()=>{if(leaveEd)leaveEd();leaveEd=null;TK='';ST=null;vTeacher()};$$('[data-tt]').forEach(b=>b.onclick=()=>{if(leaveEd)leaveEd();leaveEd=null;TT=b.dataset.tt;vTeacher()});
  ({lists:tLists,courses:tCourses,hand:tHand,share:tShare,stats:tStats})[TT]($('#tp')).catch(e=>{if($('#tp'))$('#tp').innerHTML=`<p class="msg">${e===401?'The password is no longer right. Log out and try again.':'This could not be loaded. Check your connection and try again.'}</p>`});
}
/* link + QR code for anything with an address in the app */
async function shareBox(box,title,hash,fc=''){
  if(!window.qrcode)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/qr.js';s.onload=ok;s.onerror=no;document.head.append(s)});
  const u=urlOf(hash,fc),q=qrcode(0,'M');q.addData(u);q.make();
  box.innerHTML=`<div class="empty qr"><h3>${esc(title)}</h3>${q.createSvgTag({cellSize:6,margin:12,scalable:true})}<label class="fld">For class<select data-fc><option value="">Any class</option>${D.classes.map(c=>`<option ${c===fc?'selected':''}>${esc(c)}</option>`).join('')}</select></label><p style="overflow-wrap:anywhere">${esc(u)}</p><div class="two eq"><button type="button" class="sec" data-cp>Copy link</button><button type="button" class="sec" data-big>Show large</button></div></div>`;
  box.querySelector('[data-fc]').onchange=e=>shareBox(box,title,hash,e.target.value);
  box.querySelector('[data-cp]').onclick=e=>navigator.clipboard.writeText(u).then(()=>e.target.textContent='Copied',()=>toast('Copying did not work. Select the link instead.'));
  box.querySelector('[data-big]').onclick=()=>{const d=document.createElement('dialog');d.className='big';d.innerHTML=`<h2>${esc(title)}</h2>${q.createSvgTag({cellSize:8,margin:8,scalable:true})}<p>${esc(u.replace(/^https?:\/\//,''))}</p><button class="sec">Close</button>`;document.body.append(d);d.onclose=()=>d.remove();d.querySelector('button').onclick=()=>d.close();d.showModal()};
  box.scrollIntoView({block:'nearest'});
}
/* a delete button asks once more */
const twice=(b,f)=>{if(!b.dataset.ok){b.dataset.ok=1;b.textContent='Really delete?';setTimeout(()=>{if(b.isConnected){delete b.dataset.ok;b.textContent='Delete'}},4000);return}f()};
const DRAFT='wordtrip-studio';
/* true = there are unsaved words in the form and the button has not been tapped a second time */
const busy=b=>{let d=ST;if(!d)try{d=JSON.parse(localStorage.getItem(DRAFT))}catch(e){}if(!d||!d.text||b.dataset.sure)return false;b.dataset.sure=1;toast('There are unsaved words in the list form. Tap again to replace them.');return true};
async function tLists(box){
  const ls=(await api('lists')).lists||[];if(TT!=='lists'||!box.isConnected)return;
  if(!ST)try{ST=JSON.parse(localStorage.getItem(DRAFT))}catch(e){}ST=ST||{title:'',text:'',d:''};
  box.innerHTML=`<div class="tcols"><section><h2>Class lists</h2><p class="mute">Anyone with the link can open a list. Lists contain words only, never names.</p>${ls.map(l=>`<div class="tl1"><span><b>${esc(l.title)}</b><small class="mute">${pl(l.n,'word')}</small></span><span class="acts"><button class="lk" data-a="share" data-id="${l.id}">Link and QR code</button><button class="lk" data-a="edit" data-id="${l.id}">Change</button><button class="lk" data-a="copy" data-id="${l.id}">Copy</button><button class="lk" data-a="look" data-id="${l.id}">Student view</button><button class="lk" data-a="print" data-id="${l.id}">Print</button><button class="lk" data-a="del" data-id="${l.id}">Delete</button></span></div>`).join('')||'<div class="empty"><h3>No lists yet</h3><p>Type or paste your words into the form.</p></div>'}<div id="sh"></div></section>
  <section id="ef"><h2>${ST.id?'Change list':'New list'}</h2>${ST.from?`<p class="tnote">From ${ST.codes}. Correct the words and save. The list then gets its own link, and ${ST.from.length>1?'the hand-ins are':'the hand-in is'} deleted.</p>`:''}<input class="ty" id="lt" placeholder="Title, e.g. 7e Unit 3" aria-label="Title" maxlength="80" style="margin:10px 0" value="${esc(ST.title)}"><label class="fld">Heading on course pages (optional)<input id="lg" class="dt" maxlength="40" value="${esc(ST.grp||'')}"></label><label class="fld">Picture<select id="lp">${Object.entries(PICS).map(([k,n])=>`<option value="${k}" ${k===(ST.pic||'list')?'selected':''}>${n}</option>`).join('')}</select></label><label class="fld">Test on (optional)<input type="date" id="ld" class="dt" value="${esc(ST.d||'')}"></label><p class="mute" style="margin:10px 0;font-size:16px">Paste a whole list into any field, also from Quizlet or a table. German or a meaning is enough. An example adds gap sentences.</p><div id="oe"></div><p class="msg" id="om" role="status"></p><button class="go" id="od">${ST.id?'Save changes':'Save list'}</button><button class="lk" id="nw" style="margin-top:10px">${ST.id||ST.from?'Cancel':'Clear the form'}</button></section></div>`;
  const sum=()=>{const g=goodLines(ed.draft()).map(l=>l.split(' | ')),f=g.filter(p=>p[1]&&p[2]&&p[3]).length;$('#om').textContent=g.length?`${pl(g.length,'word')}, ${f} with everything.`:''};
  const keep=()=>{Object.assign(ST,{grp:$('#lg').value,pic:$('#lp').value,title:$('#lt').value,d:$('#ld').value,text:ed.draft()});try{localStorage.setItem(DRAFT,JSON.stringify(ST))}catch(e){}sum()};
  const ed=editor($('#oe'),ST.text,{on:keep}),clear=()=>{ST=null;try{localStorage.removeItem(DRAFT)}catch(e){}};sum();$('#lt').oninput=$('#lg').oninput=$('#ld').onchange=$('#lp').onchange=keep;leaveEd=keep;
  const load=async id=>{const d=await api('list?id='+id),m=d.text.match(/^@test (\S+)\n/);const o=ls.find(z=>z.id===id)||{};return{title:d.title,grp:o.grp,pic:o.pic,d:m?m[1]:'',text:m?d.text.slice(m[0].length):d.text,raw:d}};
  $('#nw').onclick=()=>{leaveEd=null;clear();vTeacher()};
  $('#od').onclick=async()=>{const t=$('#lt').value.trim(),x=ed.result(4);if(!t){$('#lt').focus();return $('#om').textContent='The list needs a title.'}if(x.err)return $('#om').textContent=x.err;$('#od').disabled=true;
    try{const r=await api('list','POST',{id:ST.id,title:t,grp:$('#lg').value,pic:$('#lp').value,text:($('#ld').value?'@test '+$('#ld').value+'\n':'')+x.lines.join('\n'),handins:ST.from});leaveEd=null;clear();await tLists(box);toast('Saved.');if($('#sh'))shareBox($('#sh'),t,'list-'+r.id)}catch(e){if($('#od')){$('#od').disabled=false;$('#om').textContent='The list could not be saved. Your words are still here. Try again.'}}};
  $$('[data-a]').forEach(b=>b.onclick=async()=>{const id=b.dataset.id,l=ls.find(z=>z.id===id),a=b.dataset.a;try{
    if(a==='share')return await shareBox($('#sh'),l.title,'list-'+id);
    if(a==='del')return twice(b,async()=>{try{await api('list?id='+id,'DELETE');if(ST&&ST.id===id)clear();vTeacher()}catch(e){toast('That did not work. Try again.')}});
    if((a==='edit'||a==='copy')&&busy(b))return;const x=await load(id);
    if(a==='edit'||a==='copy'){ST={id:a==='edit'?id:undefined,title:x.title+(a==='copy'?' (copy)':''),d:x.d,text:x.text,grp:x.grp,pic:x.pic};leaveEd=null;try{localStorage.setItem(DRAFT,JSON.stringify(ST))}catch(e){}await tLists(box);$('#ef').scrollIntoView({block:'start'});return}
    addList(id,x.raw,true);go((a==='print'?'print':'set')+'-l-'+id)}catch(e){toast('That did not work. Check your connection.')}});
}
async function tHand(box){
  const ts=(await api('tasks')).tasks||[];if(TT!=='hand'||!box.isConnected)return;let edit='';
  const open=hs=>{ST={title:hs[0].t.title+(hs.length>1?'':' '+hs[0].code),d:'',text:hs.map(h=>h.body).join('\n'),from:hs.map(h=>h.id),codes:hs.length>1?pl(hs.length,'hand-in'):'hand-in '+hs[0].code};TT='lists';vTeacher()};
  const H={};ts.forEach(t=>t.handins.forEach(h=>H[h.id]={...h,t}));
  box.innerHTML=`<div class="tcols"><section><h2>Tasks</h2><p class="mute">Students tell you their code in class. Hand-ins you have not used are deleted after 30 days.</p>${ts.map(t=>`<div class="tk1"><div class="tl1"><span><b>${esc(t.title)}</b><small class="mute">${[t.cls,pl(t.n,'word')+' each',t.due&&'until '+dateT(t.due)].filter(Boolean).map(esc).join(', ')}</small></span><span class="acts"><button class="lk" data-a="share" data-id="${t.id}">Link and QR code</button><button class="lk" data-a="edit" data-id="${t.id}">Change</button><button class="lk" data-a="del" data-id="${t.id}">Delete</button></span></div>${t.handins.length?`<ul class="hs">${t.handins.map(h=>`<li><b class="cd1">${esc(h.code)}</b><span class="mute">${pl(h.n,'word')}, ${dateT(h.created)}</span><button class="lk" data-a="open" data-id="${h.id}">Open</button><button class="lk" data-a="hdel" data-id="${h.id}">Delete</button></li>`).join('')}</ul>${t.handins.length>1?`<button class="pill" data-a="all" data-id="${t.id}">Put all ${t.handins.length} into one list</button>`:''}`:'<p class="mute" style="margin:0 0 12px">Nothing handed in yet.</p>'}</div>`).join('')||'<div class="empty"><h3>No tasks yet</h3><p>For example: “10 words for your presentation”.</p></div>'}<div id="sh"></div></section>
  <section><h2 id="hh">New task</h2><form id="hf"><input class="ty" id="ht" maxlength="80" placeholder="Title, e.g. 10 words for your presentation" aria-label="Title" style="margin:10px 0"><textarea class="ty" id="hn" rows="3" maxlength="500" placeholder="What should they do? (optional)" aria-label="Instructions"></textarea><label class="fld">Class<select id="hc"><option value="">Any class</option>${D.classes.map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><label class="fld">Words per student<input type="number" id="hw" class="dt" min="1" max="40" value="10" style="width:90px"></label><label class="fld">Last day (optional)<input type="date" id="hd" class="dt" min="${iso()}"></label><p class="msg" id="om" role="status"></p><button class="go">Save task</button></form></section></div>`;
  $('#hf').onsubmit=async e=>{e.preventDefault();const t=$('#ht').value.trim(),n=+$('#hw').value;if(!t)return $('#om').textContent='The task needs a title.';if(!(n>0&&n<41))return $('#om').textContent='Choose between 1 and 40 words.';
    try{const r=await api('task','POST',{id:edit,title:t,note:$('#hn').value.trim(),cls:$('#hc').value,n,due:$('#hd').value});const c=$('#hc').value;await tHand(box);if($('#sh'))shareBox($('#sh'),t,'task-'+r.id,c)}catch(x){if($('#om'))$('#om').textContent='The task could not be saved. Try again.'}};
  $$('[data-a]').forEach(b=>b.onclick=async()=>{const id=b.dataset.id,a=b.dataset.a,t=ts.find(z=>z.id===id);try{
    if(a==='share')await shareBox($('#sh'),t.title,'task-'+id,t.cls);
    if(a==='edit'){edit=id;$('#hh').textContent='Change task';$('#ht').value=t.title;$('#hn').value=t.note;$('#hc').value=t.cls;$('#hw').value=t.n;$('#hd').removeAttribute('min');$('#hd').value=t.due;$('#ht').focus()}
    if((a==='open'||a==='all')&&busy(b))return;if(a==='open')open([H[id]]);if(a==='all')open(t.handins.map(h=>H[h.id]));
    if(a==='del'||a==='hdel')twice(b,async()=>{try{await api((a==='del'?'task':'handin')+'?id='+id,'DELETE');vTeacher()}catch(e){toast('That did not work. Try again.')}})}catch(e){toast('That did not work. Check your connection.')}});
}
async function tShare(box){
  const ls=(await api('lists')).lists||[],cs=(await api('courses')).courses||[];if(TT!=='share'||!box.isConnected)return;
  const st=(n,f)=>`<optgroup label="${n}">${SETS.filter(f).map(s=>`<option value="set-${s.id}">${s.name}</option>`).join('')}</optgroup>`;
  box.innerHTML=`<div class="tcols"><section><h2>Share a station or a list</h2><p class="mute">Students land there directly, without searching. With a class in the link, Wordtrip does not ask for it.</p><label class="fld">Open<select id="ss"><optgroup label="General"><option value="today">Wordtrip, start screen</option><option value="at-berlin">Berlin, all sets</option><option value="at-guides">City Guides, both sets</option><option value="at-scotland">Scotland, all sets</option><option value="at-q1">Q1, all general sets</option><option value="at-q2">Q2, all general sets</option><option value="at-q3">Q3, all general sets</option><option value="at-q4">Q4, all general sets</option></optgroup>${cs.length?`<optgroup label="Classes and courses">${cs.map(c=>`<option value="course-${c.id}">${esc(c.name)}</option>`).join('')}</optgroup>`:''}${ls.length?`<optgroup label="Class lists">${ls.map(l=>`<option value="list-${l.id}">${esc(l.title)}</option>`).join('')}</optgroup>`:''}${st('Berlin: in class',s=>s.zone==='In class')}${st('Berlin: everyday life',s=>s.zone==='Everyday life')}${st('Year 7',s=>s.line==='uk')}${st('Year 9 and up',s=>['aus','world'].includes(s.line))}${st('Q1',s=>s.line==='q1')}${st('Q2',s=>s.line==='q2')}${st('Q3',s=>s.line==='q3')}${st('Q4',s=>s.line==='q4')}</select></label></section><section id="sh"></section></div>`;
  const f=()=>shareBox($('#sh'),$('#ss').selectedOptions[0].textContent,$('#ss').value);$('#ss').onchange=f;await f();
}
async function tStats(box){
  const [d,l]=await Promise.all([api('stats?days=60'),api('lists')]);if(TT!=='stats'||!box.isConnected)return;
  const pc=(a,b)=>b?Math.round(a/b*100)+' %':'–',T=(h,rows)=>`<div class="scroll"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')||'<tr><td>No data yet</td></tr>'}</tbody></table></div>`;
  const nm=i=>CARD[i]?CARD[i].w:i.split(':')[1].replace(/-/g,' '),wh=i=>{const k=i.split(':')[0],x=k.startsWith('l-')&&l.lists.find(z=>'l-'+z.id===k);return x?x.title:k.startsWith('l-')?'Deleted list':(setOf(k)||{name:k}).name};
  box.innerHTML=`<p class="mute" style="margin:12px 0">Anonymous totals of the last 60 days. Classes with fewer than five exercises are not shown separately.</p><h2>Difficult words</h2><p class="mute">First answers only. Words with at least five answers in a class, the hardest first.</p>${T(['Word','From','Class','Wrong','Answers'],d.words.map(w=>[nm(w.word),wh(w.word),w.cls,pc(w.wrong,w.n),w.n]))}<p class="pills">${[...new Set(d.words.map(w=>w.cls))].map(c=>[c,d.words.filter(w=>w.cls===c).length]).filter(x=>x[1]>3).map(([c,n])=>`<button class="pill" data-dw="${esc(c)}">New list from the ${n} words of ${esc(c)}</button>`).join('')}</p>
  <h2>Devices per week</h2><p class="mute">Every device counts once per week. “Came back” = it had been used on an earlier day. “Outside lessons” = before 8:00, after 16:00 or at the weekend.</p>${T(['Week from','Class','Devices','Came back','Outside lessons'],d.weeks.map(w=>[w.week,w.cls,w.devices,w.back,w.outside]))}<h2>Exercises by class</h2>${T(['Class','Exercises','Answers','Right'],d.byClass.map(c=>[c.cls,c.steps,c.answers,pc(c.ok,c.answers)]))}<h2>By station</h2>${T(['Station','Class','Exercises','Right'],d.byStop.map(c=>[(setOf(c.stop)||{name:({lists:'Class lists',mix:'Mixed rounds'})[c.stop]||c.stop}).name,c.cls,c.steps,pc(c.ok,c.answers)]))}<h2>Does Wordtrip help you?</h2>${T(['Class','Yes','A bit','No'],d.feedback.map(f=>[f.cls,f.yes,f.abit,f.no]))}`;
  $$('[data-dw]').forEach(b=>b.onclick=async()=>{if(busy(b))return;try{const ids=d.words.filter(w=>w.cls===b.dataset.dw).map(w=>w.word);
    for(const k of new Set(ids.filter(i=>!CARD[i]&&i.startsWith('l-')).map(i=>i.split(':')[0].slice(2))))if(l.lists.some(z=>z.id===k))addList(k,await api('list?id='+k),true);
    ST={title:b.dataset.dw+' Difficult words',d:'',text:ids.map(i=>CARD[i]).filter(Boolean).map(c=>lineOf(c.phr?[c.w,c.h,c.d]:[c.w,c.h,c.d,c.e,c.syn,c.x])).join('\n')};TT='lists';vTeacher()}catch(e){toast('That did not work. Check your connection.')}});
}
