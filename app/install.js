/* ---------- install as an app ----------
   Android, Chrome, Edge: the browser's own dialog. iPhone, iPad: a short help, because only the student can do it there.
   On an iPhone the installed app has its own empty storage: the help copies the progress, the app takes it on its start screen.
   Why it matters: Safari may delete the progress of a website that was not opened for seven days of use. Installed apps are safe. */
let instE=null;
const alone=()=>{try{return navigator.standalone===true||matchMedia('(display-mode: standalone)').matches}catch(e){return false}};
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const instMode=()=>D.inst||(framed||alone()?'':instE?'ask':isIOS()?'ios':'');
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instE=e;instCard();if(document.body.dataset.v==='me')instRow()});
addEventListener('appinstalled',()=>{instE=null;$$('.inst,#inr').forEach(x=>x.remove());toast('Wordtrip is on your device now.')});
const hasData=()=>Object.keys(S.c).length+Object.keys(S.lists).length+Object.keys(S.courses).length+Object.keys(S.own).length+S.stars.length>0;
/* card under the header of the map, a class page or a list from the teacher; × hides it for 14 days */
function instCard(){
  const v=document.body.dataset.v,s=v==='set'&&setOf(location.hash.slice(5)),h=$('#app .hero,#app .shead');
  if($('.inst')||!instMode()||!h||!(['today','course'].includes(v)||s&&s.line==='list')||S.noinst&&S.noinst>iso())return;
  h.insertAdjacentHTML('afterend',`<div class="wrap inst"><div><img src="/icons/icon-192.png" alt="" width="44" height="44"><span><b>Install Wordtrip</b><small>${instMode()==='ios'?'Safari can delete your progress. The app keeps it.':'One tap to open it, also without internet.'}</small></span><button class="pill" id="inb">Install</button><button class="x" id="inx" aria-label="Not now"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>`);
  $('#inb').onclick=instNow;$('#inx').onclick=()=>{S.noinst=iso(14);save();$('.inst').remove();toast('You can still install it under Me.')};
}
function instRow(){const r=$('#rs');if(!r||$('#inr')||!instMode())return;r.insertAdjacentHTML('beforebegin','<div class="fld" id="inr">Keep Wordtrip on this device<button class="pill">Install app</button></div>');$('#inr button').onclick=instNow}
async function instNow(){
  if(instMode()==='ios')return instHelp();
  const e=instE;if(!e)return;instE=null;try{e.prompt();await e.userChoice}catch(x){}$$('.inst,#inr').forEach(x=>x.remove());
}
const dlg=h=>{const d=document.createElement('dialog');d.className='ask';d.innerHTML=h+'<button class="sec" data-x>Close</button>';document.body.append(d);d.querySelector('[data-x]').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();return d};
/* share the app: only the plain address, never progress or a class */
async function shareApp(){
  const u=location.origin+'/',d=dlg(`<h2>Share Wordtrip</h2><p>Scan the code or send the link.</p><div class="qr"></div><p style="overflow-wrap:anywhere;font-weight:700">${esc(u)}</p>${navigator.share?'<button class="go" id="ss">Send …</button>':''}<button class="sec" id="sl">Copy link</button>`);
  if(navigator.share)d.querySelector('#ss').onclick=()=>navigator.share({title:'Wordtrip',url:u}).catch(()=>{});
  d.querySelector('#sl').onclick=e=>navigator.clipboard.writeText(u).then(()=>e.target.textContent='Copied',()=>e.target.textContent='Please select the link and copy it');
  try{if(!window.qrcode)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='/qr.js';s.onload=ok;s.onerror=no;document.head.append(s)});
    const q=qrcode(0,'M');q.addData(u);q.make();d.querySelector('.qr').innerHTML=q.createSvgTag({cellSize:6,margin:12,scalable:true})}catch(e){d.querySelector('.qr').textContent='The QR code needs a connection. You can still copy the link.'}
}
function instHelp(){
  const has=hasData(),sh='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  const d=dlg(`<h2>Install on iPhone or iPad</h2><ol>${has?'<li>Copy what you have so far.<button class="go" id="icp">Copy my progress</button></li>':''}<li>Tap <b>Share</b> ${sh} in your browser. In some versions it is behind the three dots.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Open Wordtrip from your home screen${has?' and tap <b>Paste my progress</b>':''}.</li></ol>`);
  if(has)d.querySelector('#icp').onclick=e=>copyAll(e.target);
}
const allText=()=>JSON.stringify({wordtrip:2,...S,hand:{}});
async function copyAll(b){try{await navigator.clipboard.writeText(allText());b.textContent='Copied'}catch(e){toast('Copying did not work. Use “Save a copy” under Me.')}}
/* takes a link from the teacher or copied progress */
function takeText(t){
  t=String(t||'').trim();const l=t.match(/#((?:list|course|task|set|at)-[\w-]+)/);
  if(/^https?:\/\//.test(t)&&l){const c=(t.match(/[?&]cls=([^&#]+)/)||[])[1];try{const k=c&&decodeURIComponent(c.replace(/\+/g,' '));if(k&&!S.cls&&D.classes.includes(k)){S.cls=k;if(!S.yr)S.yr=yrOf(k);save()}}catch(e){}go(l[1]);return true}
  let d=null;try{d=JSON.parse(t)}catch(e){}return !!d&&useCopy(d);
}
/* a field works everywhere; reading the clipboard directly does not */
function pasteBox(what){
  const link=what==='link',d=dlg(`<h2>${link?'Open a link from your teacher':'Paste my progress'}</h2><p>${link?'Copy the link, then paste it here.':'Hold your finger on the field and choose Paste.'}</p><textarea class="ty" id="pt" rows="3" aria-label="Paste here" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><p class="msg" id="pm" role="status"></p><button class="go" id="pg">${link?'Open':'Load'}</button>`);
  if(!link&&hasData())d.querySelector('#pm').textContent='This replaces the progress on this device.';
  d.querySelector('#pg').onclick=()=>{if(takeText(d.querySelector('#pt').value))d.close();else d.querySelector('#pm').textContent=link?'This is not a Wordtrip link.':'This is not a complete copy. Copy your progress again.'};
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-paste]');if(b)pasteBox(b.dataset.paste)});
