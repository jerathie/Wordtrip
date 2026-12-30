
/* ---------- classes and courses: one link from the teacher, a line with the sets that are switched on ----------
   S.courses[id] = {name, cls, route, sets:[set id or l-<list id>], tests:{public set id: day of the test}, lists:{list id: {title, text, grp, pic}}}
   Who chooses the class gets its page without a link (classCourses). S.left = pages the student has removed. */
const shortN=n=>n.replace(/\s*\d{4}\/\d\d$/,''),schoolY=n=>(n.match(/\d{4}\/\d\d$/)||[''])[0]; // "9E 2026/27": the year is only shown on the page itself
const OLDC={'GK Q1':'GK E3 Year 11','GK Q3':'GK E3 Year 12'}; // names until December 2026
const PICS={list:'Sheet',friends:'People',aims:'Flag',discuss:'Speech bubbles',family:'House',media:'Phone',story:'Ghost',novel:'Book',crown:'Crown',work:'Briefcase',globe:'Globe',chart:'Chart',school:'Graduation cap',nature:'Leaf',atom:'Atom'};
const Q={q1:'#ff9d86',q2:'#7fc4ff',q3:'#8ce0bd',q4:'#d3b2ff'};
const courseYear=c=>c.route?11:yrOf(c.cls);
function cleanCourse(x){
  const str=(v,n)=>String(v??'').slice(0,n),lists={};
  for(const [i,l] of Object.entries(x.lists||{}))if(/^[a-z0-9]{12}$/.test(i)&&l)lists[i]={title:str(l.title,80),text:str(l.text,60000),grp:str(l.grp,40),pic:PICS[l.pic]?l.pic:''};
  return{name:str(x.name,40),cls:str(x.cls,30),route:Q[x.route]?x.route:'',sets:(Array.isArray(x.sets)?x.sets:[]).map(v=>str(v,20)).filter(v=>/^(l-[a-z0-9]{12}|[a-z]{2,12})$/.test(v)).slice(0,80),lists,tests:Object.fromEntries(Object.entries(x.tests||{}).filter(([k,d])=>/^[a-z]{2,12}$/.test(k)&&/^\d{4}-\d\d-\d\d$/.test(d)))};
}
function regCourse(id){
  const c=S.courses[id];
  for(const k in c.lists){const l=c.lists[k];try{addList(k,l);const s=SETS.find(z=>z.id==='l-'+k);s.pic=l.pic;s.grp=l.grp}catch(e){}}
  /* test dates for public sets; a list from the teacher has its own date. The student may change or remove it */
  c.sets.filter(k=>!k.startsWith('l-')).forEach(k=>{const d=(c.tests||{})[k]||'',g=S.given[k]||'';if(d===g)return;if(S.tests[k]&&S.tests[k].d===g)delete S.tests[k];S.given[k]=d;if(d>iso())S.tests[k]={d}});
}
/* lists that are in no course and were not opened by their own link disappear; the progress on their words stays */
function sweep(){const keep=new Set(Object.keys(S.lists));Object.values(S.courses).forEach(c=>Object.keys(c.lists).forEach(k=>keep.add(k)));SETS.filter(s=>s.line==='list'&&!keep.has(s.id.slice(2))).forEach(s=>dropSet(s.id))}
function putCourse(id,d){S.courses[id]=cleanCourse(d);regCourse(id);sweep();save()}
async function getCourse(id){
  document.body.dataset.v='lists';app.innerHTML='<div class="wrap"><h1>Opening your course …</h1></div>';
  const first=!S.courses[id],show=()=>{const c=S.courses[id];delete S.left[id];if(first&&c.sets[0]&&setOf(c.sets[0]))S.cur=c.sets[0];S.yr=courseYear(c)||S.yr;if(!S.cls&&c.cls)S.cls=c.cls;save();history.replaceState(null,'','#my-'+id);render()};
  try{const r=await fetch('/api/course?id='+encodeURIComponent(id));if(!r.ok)throw r.status;const d=await r.json();if(location.hash!=='#course-'+id)return;putCourse(id,d);show()}
  catch(e){if(S.courses[id])return show();
    app.innerHTML=`<div class="wrap"><h1>${e===404?'This page doesn’t exist any more':'The page could not be loaded'}</h1><p style="margin:10px 0 20px">${e===404?'Ask your teacher for the new link.':'Check your connection and open the link again.'}</p><a class="lk" href="#today">Go to the start screen</a></div>`}
}
/* another class: its page comes, the page of the old class goes. The progress on the words stays */
function setCls(v){
  if(v!==S.cls){for(const id in S.courses)if(S.cls&&S.courses[id].cls===S.cls)delete S.courses[id];S.cls=v;S.left={};sweep();save()}
  const y=yrOf(v);if(S.yr&&y&&y!==S.yr)setYr(y);classCourses();
}
async function classCourses(){
  if(!D.byClass||!S.cls)return;const now=S.cls,ids=D.byClass[now]||[];let ch=false;
  for(const id in S.courses)if(S.courses[id].cls===now&&!ids.includes(id)){delete S.courses[id];ch=true}
  for(const id of ids)if(!S.courses[id]&&!S.left[id])try{const r=await fetch('/api/course?id='+id);if(!r.ok)continue;const d=await r.json();if(S.cls!==now)return;putCourse(id,d);ch=true}catch(e){}
  if(ch){sweep();save();if(!R&&['today','lists'].includes(document.body.dataset.v)&&$('#ym').hidden)render()}
}
async function freshCourses(){
  for(const id in S.courses)try{const r=await fetch('/api/course?id='+id);if(!r.ok)continue;const d=cleanCourse(await r.json());if(JSON.stringify(d)!==JSON.stringify(S.courses[id])){putCourse(id,d);if(!R&&['course','today','lists'].includes(document.body.dataset.v))render()}}catch(e){}
}
const courseSets=c=>c.sets.map(setOf).filter(Boolean);
const grpOf=s=>s.grp||SETGRP[s.id]||'';
function courseStations(wide){
  const P={7:[[306,276],[150,224]],8:[[64,284],[140,250]],9:[[38,94],[60,190]],10:[[300,32],[52,206]],11:[[180,294],[390,262]]}[S.yr||7],[x0,y0]=P[wide?1:0];
  let L=Object.entries(S.courses).filter(([,c])=>courseYear(c)===(S.yr||7)).slice(0,3).map(([id,c])=>[`my-${id}`,shortN(c.name),`your ${c.route?'course':'class'}`]);
  if(S.yr===11&&L.length>1)L=[['lists','My courses','all your courses']];/* year 11 has room for one station */
  return L.map(([to,name,what],i)=>{const x=x0-i*(wide?70:60),y=y0;
    return `<g role="link" tabindex="0" data-to="${to}" aria-label="${esc(name)}, ${what}"><circle cx="${x}" cy="${y}" r="${wide?19:16}" fill="var(--plum)" stroke="#ffc933" stroke-width="4"/><g transform="translate(${x} ${y}) scale(${wide?1.1:.95})">${PIC.school}</g><text x="${x}" y="${y+(wide?40:34)}" font-size="${wide?16:14}" text-anchor="middle">${esc(name)}</text></g>`}).join('');
}
/* the line draws itself from the sets: one station per row on phones, a snake of four per row on laptops */
function courseLine(sets,col,next){
  const wide=innerWidth>=900,pts=[],tx=[];let d='';
  const cut=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t,sub=s=>{const x=stat(s.ids);return x.k?`${x.k} of ${x.n} gold`:x.p?`${x.p} of ${x.n} practised`:pl(x.n,noun(s))};
  const node=(x,y,s)=>{const st=stat(s.ids),C=2*Math.PI*21,l=lit(s.ids);return `${s===next?`<circle class="pulse" cx="${x}" cy="${y}" r="28" fill="none" stroke="#ffc933" stroke-width="4"/>`:''}<circle cx="${x}" cy="${y}" r="21" fill="var(--plum)" stroke="${l?'#ffc933':'var(--dim)'}" stroke-width="4"/>${st.p&&!l?`<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="${st.p/st.n*C} ${C}" transform="rotate(-90 ${x} ${y})"/>`:''}<g transform="translate(${x} ${y}) scale(1.15)">${PIC[SETPIC[s.id]||s.pic||'list']}</g>${l?`<circle cx="${x+16}" cy="${y+16}" r="8" fill="#ffc933" stroke="var(--plum)" stroke-width="2"/><path d="M${x+12.5} ${y+16}l2.500 2.500 4.500-5" fill="none" stroke="#2b1033" stroke-width="2.200"/>`:''}`};
  const g=(s,x,y,t)=>`<g role="link" tabindex="0" data-to="set-${s.id}" aria-label="${s.name}">${node(x,y,s)}${t}</g>`,svg=(w,h)=>`<svg class="line" width="${w}" viewBox="0 0 ${w} ${h}" role="group" aria-label="Your line"><path d="${d}" fill="none" stroke="${col}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>${tx.join('')}</svg>`;
  if(!wide){let y=16,h='';sets.forEach((s,i)=>{if(grpOf(s)!==h){h=grpOf(s);if(h){tx.push(`<text class="h" x="112" y="${y+12}" font-size="14">${esc(h)}</text>`);y+=24}}pts.push([i%2?70:40,y+30,s]);y+=76});
    pts.forEach(([x,y],i)=>{if(!i)d=`M${x} ${y}`;else{const[a,b]=pts[i-1];d+=`L${a} ${(b+y)/2-14}L${x} ${(b+y)/2+14}L${x} ${y}`}});
    pts.forEach(([x,y,s])=>tx.push(g(s,x,y,`<text x="108" y="${y-2}" font-size="18">${cut(s.name,27)}</text><text class="s" x="108" y="${y+19}" font-size="15">${sub(s)}</text>`)));return svg(360,y+8)}
  const W=1040;sets.forEach((s,i)=>{const r=i/4|0,c=i%4;pts.push([130+260*(r%2?3-c:c),55+r*140,s])});
  pts.forEach(([x,y],i)=>{if(!i)d=`M${x} ${y}`;else{const[a,b]=pts[i-1];if(b===y)d+=`L${x} ${y}`;else{const e=a>W/2?a+150:a-150;d+=`C${e} ${b} ${e} ${y} ${x} ${y}`}}});
  pts.forEach(([x,y,s])=>tx.push(g(s,x,y,`<text x="${x}" y="${y+50}" font-size="17" text-anchor="middle">${cut(s.name,28)}</text><text class="s" x="${x}" y="${y+70}" font-size="14" text-anchor="middle">${sub(s)}</text>`)));
  return svg(W,Math.ceil(sets.length/4)*140+20);
}
function vCourse(id){
  const c=S.courses[id],sets=courseSets(c),ids=sets.flatMap(s=>s.ids),p=plans().find(p=>sets.some(s=>s.id===p.k)),next=p?setOf(p.k):sets.find(s=>notReady(s.ids).length)||sets[0];
  const h=!next?'No sets yet':p?`Test ${inDays(p.left)}: ${next.name}`:'Next stop: '+next.name,t=!next?'Your teacher has not switched on any sets.':p?`${dateT(S.tests[p.k].d)} · ${stat(next.ids).y} of ${next.ids.length} ${readyW(p.left)} · ${p.todo.length?pl(p.todo.length,'word')+' for today':'done for today'}`:readyT(next.ids);
  app.innerHTML=`<section class="shead"><div class="in"><a class="back" href="#today">${backI}Map</a><div class="top"><svg class="r" viewBox="-14 -14 28 28" aria-hidden="true">${PIC[{q1:'aims',q2:'crown',q3:'atom',q4:'media'}[c.route]||'school']}</svg><div><h1>${esc(shortN(c.name))}</h1><p>${c.route?'Your course':'Your class'}${schoolY(c.name)?' · '+schoolY(c.name):''}</p>${ids.length?`<p class="rd">${readyT(ids)}</p>`:''}</div></div><h2>${h}</h2><p>${t}</p>${next?`<div style="margin-top:14px;max-width:420px"><button class="go" id="go">${p&&p.todo.length?'Practise '+pl(p.todo.length,'word'):practT(next.ids,noun(next))}</button></div>`:''}</div></section>
  <div class="wrap">${sets.length?courseLine(sets,Q[c.route]||'#ffc933',next):''}<p style="margin-top:20px"><button class="lk" id="lv">Remove this page from my device</button></p></div>`;
  if(next)$('#go').onclick=()=>{S.cur=next.id;p&&p.todo.length?goPlan(p.k):begin({k:'mix',set:next.id})};
  $$('.line g[data-to]').forEach(g=>{const f=()=>tapped(g,()=>go(g.dataset.to));g.onclick=f;g.onkeydown=e=>{if(e.key==='Enter')f()}});
  let sure;$('#lv').onclick=e=>{if(!sure){sure=1;e.target.textContent='Your progress stays. Tap again to remove.';return}delete S.courses[id];S.left[id]=1;sweep();save();go('today')};
}
const courseRows=()=>Object.entries(S.courses).map(([id,c])=>`<div class="rw"><a class="row" href="#my-${id}"><span><b>${esc(shortN(c.name))}</b><small>${pl(courseSets(c).length,'set')}</small></span></a></div>`).join('');

/* ---------- studio: classes and courses ---------- */
async function tCourses(box){
  const [cr,lr]=await Promise.all([api('courses'),api('lists')]);if(TT!=='courses'||!box.isConnected)return;
  const cs=cr.courses||[],ls=lr.lists||[],pub=SETS.filter(s=>!['list','own'].includes(s.line));
  const info=r=>{if(r.startsWith('l-')){const l=ls.find(z=>'l-'+z.id===r);return l&&{n:l.title,s:pl(l.n,'word')+', your list'}}const s=setOf(r);return s&&{n:s.name,s:pl(s.ids.length,noun(s))+', public'}};
  const opt=(v,t,cur)=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(t)}</option>`,sel=(c)=>`<label class="fld">Class<select data-f="cls">${['',...D.classes].map(x=>opt(x,x||'None',c.cls)).join('')}</select></label><label class="fld">Year 11/12 topic<select data-f="route">${[['','No, years 7–10'],['q1','Q1'],['q2','Q2'],['q3','Q3'],['q4','Q4']].map(([v,t])=>opt(v,t,c.route)).join('')}</select></label>`;
  box.innerHTML=`<div class="cst"><p class="mute" style="margin:12px 0">Students who choose the class see its page on their map. The link and QR code are a shortcut. Only what you switch on is visible, but anyone can choose a class: no names in titles. Make your word lists under Lists.</p>${cs.map((c,k)=>`<section class="grp" data-c="${k}"><div class="lh"><h2>${esc(c.name)}</h2><button class="lk" data-a="share">Link and QR code</button><button class="lk" data-a="view">Student view</button><button class="lk" data-a="del">Delete</button></div><div data-sh></div>${sel(c)}${c.sets.map(([r,on,td],i)=>{const x=info(r)||{n:'Deleted list',s:''};return `<div class="lr ${on?'':'off'}"><span><b>${esc(x.n.replace(/&amp;/g,'&'))}</b><small>${x.s}</small>${on&&!r.startsWith('l-')?`<label class="ctd">Test on <input type="date" class="dt" data-td="${i}" value="${esc(td||'')}"></label>`:''}</span><button class="mv" data-a="up" data-i="${i}" ${i?'':'disabled'} aria-label="Move up">↑</button><button class="mv" data-a="down" data-i="${i}" ${i<c.sets.length-1?'':'disabled'} aria-label="Move down">↓</button><button class="mv" data-a="rm" data-i="${i}" aria-label="Take out">×</button><button class="sw" role="switch" aria-checked="${!!on}" aria-label="Show to students" data-a="on" data-i="${i}"></button></div>`}).join('')}
  <select data-add aria-label="Add a set"><option value="">+ Add a set …</option><optgroup label="Your lists">${ls.filter(l=>!c.sets.some(s=>s[0]==='l-'+l.id)).map(l=>opt('l-'+l.id,l.title)).join('')}</optgroup><optgroup label="Public sets">${pub.filter(s=>!c.sets.some(z=>z[0]===s.id)).map(s=>opt(s.id,s.name.replace(/&amp;/g,'&'))).join('')}</optgroup></select></section>`).join('')}
  <section class="grp"><h2>New class or course</h2><form id="nc"><input class="ty" id="nn" maxlength="40" placeholder="Name, e.g. 9E 2026/27" aria-label="Name" style="margin-top:10px"><button class="sec">Create</button><p class="msg" id="om" role="status"></p></form></section></div>`;
  const put=async c=>{try{const r=await api('course','POST',c);await tCourses(box);return r}catch(e){toast('That did not work. Try again.')}};
  $('#nc').onsubmit=e=>{e.preventDefault();const n=$('#nn').value.trim();if(!n)return $('#om').textContent='Give it a name.';put({name:n,sets:[]})};
  $$('[data-c]').forEach(el=>{const c=cs[el.dataset.c],q=s=>el.querySelector(s),y=()=>scrollY;
    const keep=async()=>{const at=y();await put(c);scrollTo(0,at)};
    el.querySelectorAll('[data-f]').forEach(x=>x.onchange=()=>{c[x.dataset.f]=x.value;keep()});
    el.querySelectorAll('[data-td]').forEach(x=>x.onchange=()=>{const z=c.sets[x.dataset.td];z[2]=x.value;keep()});
    q('[data-add]').onchange=e=>{if(e.target.value){c.sets.push([e.target.value,1]);keep()}};
    el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a,i=+b.dataset.i,s=c.sets;
      if(a==='share')return shareBox(q('[data-sh]'),c.name,'course-'+c.id,c.cls);
      if(a==='view')return go('course-'+c.id);
      if(a==='del')return twice(b,async()=>{try{await api('course?id='+c.id,'DELETE');vTeacher()}catch(e){toast('That did not work. Try again.')}});
      if(a==='on')s[i][1]=s[i][1]?0:1;if(a==='up')[s[i-1],s[i]]=[s[i],s[i-1]];if(a==='down')[s[i+1],s[i]]=[s[i],s[i+1]];if(a==='rm')s.splice(i,1);keep()});
  });
}
