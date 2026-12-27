/* Only for preview.html (node build.js preview): plays the server in memory, so that the teacher studio and hand-ins can be tried without the website. Password: test */
(()=>{
  const L={},T={},H={},W={},id=()=>Array.from({length:12},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join('');
  const t0='samplepres22';T[t0]={id:t0,title:'5 words for your presentation',note:'Choose words your classmates need to understand your talk.',cls:'9E',n:5,due:''};
  [['K7P','volcano | Vulkan | a mountain that can erupt | The {volcano} is still active.\ncrater | Krater\nlava | Lava | hot liquid rock | {Lava} ran down the hill.\nash | Asche\nto erupt | ausbrechen | to explode and throw out fire | It could {erupt} again.'],['X4M','cave | Höhle | a large hole in a hill | They hid in a {cave}.\ncliff | Klippe\nvalley | Tal\nlava | Lava\npeak | Gipfel']].forEach(([code,body])=>{const i=id();H[i]={id:i,task:t0,code,body,n:5,created:iso()}});
  L.samplelist22={title:'Sample list',text:'shelter | Unterkunft | a safe place to stay | They found {shelter} in a church.\nbrave | mutig\nhuge | riesig\nto borrow | leihen'};
  W['samplelist22']=1;
  const C={samplecours2:{name:'9E 2026/27',cls:'9E',route:'',sets:[['l-samplelist22',1],['discuss',1],['chart',1],['novel',0]]},samplecours3:{name:'GK E3 Year 11 2026/27',cls:'GK E3 Year 11',route:'q1',sets:[['l-sampletrad22',1],['l-samplehour22',1],['societyone',1]]},samplecours4:{name:'GK E3 Year 12 2026/27',cls:'GK E3 Year 12',route:'q4',sets:[['mediarole',1,'2027-01-13'],['mediapower',1,'2027-01-13'],['argue',1],['aican',1],['airogue',1],['aislow',1],['globeco',1],['globchange',1]]}};
  L.sampletrad22={title:'Tradwives',grp:'Identity & gender',pic:'family',text:'homemaker | Hausfrau | somebody who runs the home | He chose to be a {homemaker}.\nleisure | Muße | free time to relax | They have {leisure}.\nalluring | verlockend | very attractive | It seems {alluring}.\nbreadwinner | Hauptverdiener | the person who earns the money | She is the {breadwinner}.'};
  L.samplehour22={title:'The Story of an Hour',grp:'Gender fiction',pic:'story',text:'grief | Trauer | great sadness | Her {grief} did not last.\nelusive | schwer fassbar | hard to catch | The idea is {elusive}.\nfeverish | fieberhaft | full of nervous excitement | A {feverish} look.\nrepression | Unterdrückung | holding back feelings | Years of {repression}.'};
  const ok=(b,s=200)=>new Response(JSON.stringify(b),{status:s}),real=window.fetch;
  window.fetch=async(u,o={})=>{
    u=String(u);if(!u.startsWith('/api/'))return real(u,o);const x=new URL(u,'https://x'),p=x.pathname.slice(5),i=x.searchParams.get('id'),m=o.method||'GET',b=o.body?JSON.parse(o.body):{},key=(o.headers||{})['x-stats-key']==='test';
    if(['step','visit','feedback'].includes(p))return ok({});
    if(p==='list'&&m==='GET')return L[i]?ok(L[i]):ok({},404);
    if(p==='task'&&m==='GET')return T[i]?ok({...T[i],open:!T[i].due||T[i].due>=iso()}):ok({},404);
    if(p==='handin'&&m==='POST'){const h=H[b.id]||{id:id(),code:Array.from({length:3},()=>'BCDFGHJKMNPQRTVWXY346789'[Math.random()*24|0]).join('')};H[h.id]={...h,task:b.task,body:b.text,n:b.text.split('\n').length,created:iso()};return ok({id:h.id,code:h.code})}
    if(p==='handin'){delete H[i];return ok({})}
    if(p==='course'&&m==='GET'){const c=C[i];if(!c)return ok({},404);const on=c.sets.filter(x=>x[1]).map(x=>x[0]),ls={};on.filter(x=>x.startsWith('l-')&&L[x.slice(2)]).forEach(x=>ls[x.slice(2)]=L[x.slice(2)]);return ok({name:c.name,cls:c.cls,route:c.route,sets:on,tests:Object.fromEntries(c.sets.filter(x=>x[1]&&x[2]).map(x=>[x[0],x[2]])),lists:ls})}
    if(!key)return ok({},401);
    if(p==='courses')return ok({courses:Object.entries(C).map(([k,c])=>({id:k,cls:'',route:'',...JSON.parse(JSON.stringify(c))}))});
    if(p==='course'){if(m==='DELETE'){delete C[i];return ok({})}const k=b.id||id();C[k]={name:b.name,cls:b.cls||'',route:b.route||'',sets:b.sets};return ok({id:k})}
    if(p==='lists')return ok({lists:Object.entries(L).map(([k,l])=>({id:k,title:l.title,grp:l.grp,pic:l.pic,n:l.text.split('\n').filter(z=>z[0]!=='@').length}))});
    if(p==='tasks')return ok({tasks:Object.values(T).map(t=>({...t,handins:Object.values(H).filter(h=>h.task===t.id)}))});
    if(p==='list'){if(m==='DELETE'){delete L[i];return ok({})}const k=b.id||id();L[k]={title:b.title,text:b.text,grp:b.grp,pic:b.pic};(b.handins||[]).forEach(h=>delete H[h]);return ok({id:k})}
    if(p==='task'){if(m==='DELETE'){delete T[i];return ok({})}const k=b.id||id();T[k]={...b,id:k};return ok({id:k})}
    return ok({byClass:[{cls:'9E',steps:42,answers:510,ok:401}],byStop:[{stop:'discuss',cls:'9E',steps:42,answers:510,ok:401}],feedback:[],weeks:[{week:iso(-5),cls:'9E',devices:21,back:12,outside:9}],words:[{word:'l-samplelist22:shelter',cls:'9E',n:24,wrong:13},...[2,5,7].map((k,j)=>({word:setOf('nature').ids[k],cls:'9E',n:18,wrong:7-j}))]});
  };
  D.inst='ios';D.api=true;D.classes=['7E','9E','GK E3 Year 11','GK E3 Year 12'];D.byClass={'9E':['samplecours2'],'GK E3 Year 11':['samplecours3'],'GK E3 Year 12':['samplecours4']};render();classCourses();
})();
