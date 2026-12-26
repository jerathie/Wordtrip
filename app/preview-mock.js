/* Only for preview.html (node build.js preview): plays the server in memory, so that the teacher studio and hand-ins can be tried without the website. Password: test */
(()=>{
  const L={},T={},H={},W={},id=()=>Array.from({length:12},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join('');
  const t0='samplepres22';T[t0]={id:t0,title:'5 words for your presentation',note:'Choose words your classmates need to understand your talk.',cls:'9E',n:5,due:''};
  [['K7P','volcano | Vulkan | a mountain that can erupt | The {volcano} is still active.\ncrater | Krater\nlava | Lava | hot liquid rock | {Lava} ran down the hill.\nash | Asche\nto erupt | ausbrechen | to explode and throw out fire | It could {erupt} again.'],['X4M','cave | Höhle | a large hole in a hill | They hid in a {cave}.\ncliff | Klippe\nvalley | Tal\nlava | Lava\npeak | Gipfel']].forEach(([code,body])=>{const i=id();H[i]={id:i,task:t0,code,body,n:5,created:iso()}});
  L.samplelist22={title:'Sample list',text:'shelter | Unterkunft | a safe place to stay | They found {shelter} in a church.\nbrave | mutig\nhuge | riesig\nto borrow | leihen'};
  W['samplelist22']=1;
  const ok=(b,s=200)=>new Response(JSON.stringify(b),{status:s}),real=window.fetch;
  window.fetch=async(u,o={})=>{
    u=String(u);if(!u.startsWith('/api/'))return real(u,o);const x=new URL(u,'https://x'),p=x.pathname.slice(5),i=x.searchParams.get('id'),m=o.method||'GET',b=o.body?JSON.parse(o.body):{},key=(o.headers||{})['x-stats-key']==='test';
    if(['step','visit','feedback'].includes(p))return ok({});
    if(p==='list'&&m==='GET')return L[i]?ok(L[i]):ok({},404);
    if(p==='task'&&m==='GET')return T[i]?ok({...T[i],open:!T[i].due||T[i].due>=iso()}):ok({},404);
    if(p==='handin'&&m==='POST'){const h=H[b.id]||{id:id(),code:Array.from({length:3},()=>'BCDFGHJKMNPQRTVWXY346789'[Math.random()*24|0]).join('')};H[h.id]={...h,task:b.task,body:b.text,n:b.text.split('\n').length,created:iso()};return ok({id:h.id,code:h.code})}
    if(p==='handin'){delete H[i];return ok({})}
    if(!key)return ok({},401);
    if(p==='lists')return ok({lists:Object.entries(L).map(([k,l])=>({id:k,title:l.title,n:l.text.split('\n').filter(z=>z[0]!=='@').length}))});
    if(p==='tasks')return ok({tasks:Object.values(T).map(t=>({...t,handins:Object.values(H).filter(h=>h.task===t.id)}))});
    if(p==='list'){if(m==='DELETE'){delete L[i];return ok({})}const k=b.id||id();L[k]={title:b.title,text:b.text};(b.handins||[]).forEach(h=>delete H[h]);return ok({id:k})}
    if(p==='task'){if(m==='DELETE'){delete T[i];return ok({})}const k=b.id||id();T[k]={...b,id:k};return ok({id:k})}
    return ok({byClass:[{cls:'9E',steps:42,answers:510,ok:401}],byStop:[{stop:'discuss',cls:'9E',steps:42,answers:510,ok:401}],feedback:[],weeks:[{week:iso(-5),cls:'9E',devices:21,back:12,outside:9}],words:[{word:'l-samplelist22:shelter',cls:'9E',n:24,wrong:13},...[2,5,7].map((k,j)=>({word:setOf('nature').ids[k],cls:'9E',n:18,wrong:7-j}))]});
  };
  D.api=true;D.classes=['7E','9E','GK Q1','GK Q3'];render();
})();
