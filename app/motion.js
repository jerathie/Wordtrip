/* ---------- motion: short, never in the way of the next tap, off when the device asks for less motion ---------- */
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const move=(el,frames,ms,o={})=>el&&!calm.matches&&el.animate?el.animate(frames,{duration:ms,easing:'ease-out',...o}):null;
const replay=(el,c)=>{if(!el)return;el.classList.remove(c);void el.getBoundingClientRect();el.classList.add(c)};
const tickI='<svg class="tk" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
/* a station answers the tap, then its page opens from that spot */
let from=null;
function tapped(g,f){
  const b=(g.querySelector('circle')||g).getBoundingClientRect();from=[b.left+b.width/2,b.top+b.height/2];
  if(calm.matches)return f();replay(g,'tap');setTimeout(f,110);
}
function opened(v){
  const p=from;from=null;if(!p||!['set','at'].includes(v))return;const y=p[1]-app.getBoundingClientRect().top;
  move(app,[{clipPath:`circle(20px at ${p[0]}px ${y}px)`},{clipPath:`circle(${innerHeight+innerWidth}px at ${p[0]}px ${y}px)`}],340,{easing:'ease-in'});
  move($('.shead .top svg'),[{transform:'scale(.5)'},{transform:'scale(1.12)',offset:.7},{transform:'scale(1)'}],380);
}
/* a practice mode opens out of the button that was tapped; a set in a list opens out of its row */
let hit=null;
document.addEventListener('click',e=>{const b=e.target.closest('button,a');hit=b&&{b,at:Date.now(),r:b.getBoundingClientRect()};const w=b&&b.matches('.row')&&b.querySelector('svg');if(w){const q=w.getBoundingClientRect();from=[q.left+q.width/2,q.top+q.height/2]}},true);
function zoom(){
  const h=hit;hit=null;if(!h||calm.matches||document.body.dataset.v==='round'||Date.now()-h.at>400)return;
  const s=getComputedStyle(h.b),q=h.r,z=document.createElement('div');let bg=s.backgroundColor;if(/, 0\)$|transparent/.test(bg))bg='var(--plum2)';
  /* the old screen stays as a picture until the tile has covered it */
  const old_=document.createElement('div'),pg=app.cloneNode(true);old_.className='zoomold';old_.inert=true;old_.setAttribute('aria-hidden','true');pg.removeAttribute('id');pg.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  const inn=document.createElement('div');inn.style.marginTop=-scrollY+'px';inn.append($('#bar').cloneNode(true),pg);old_.append(inn);document.body.append(old_);setTimeout(()=>old_.remove(),235);
  z.className='zoom';z.style.background=bg;document.body.append(z);
  const a=`inset(${q.top}px ${innerWidth-q.right}px ${innerHeight-q.bottom}px ${q.left}px round ${s.borderRadius})`;
  const m=move(z,[{clipPath:a,opacity:1},{clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1,offset:.6},{clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:0}],400,{easing:'ease-in-out'});m?m.onfinish=()=>z.remove():z.remove();
}
/* the vehicle of the year waits at the next stop and travels there after a round */
const CAR={
  7:'<rect x="-8" y="-9" width="16" height="16" rx="4" fill="#fff"/><path d="M-5.500-5.500h11V0h-11z" fill="#472052"/><circle cx="-4" cy="3.500" r="1.600" fill="#ff9d86"/><circle cx="4" cy="3.500" r="1.600" fill="#ff9d86"/><path d="M-5 7l-2 3M5 7l2 3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  8:'<path d="M-11 4V-1l4-1 3-5h8l4 5 3 1v5z" fill="#ff9d86"/><path d="M-5-2l2-3.500h2.500V-2zM1-2v-3.500h2.500L6-2z" fill="#32140b"/><circle cx="-6" cy="4.500" r="2.800" fill="#fff"/><circle cx="6" cy="4.500" r="2.800" fill="#fff"/>',
  9:'<path transform="rotate(55)" d="M0-11c1.500 0 2.200 2 2.200 4v4.500l9 6v2.500l-9-3V8l3 2.500V12L0 11l-5.200 1v-1.500l3-2.500V3l-9 3V3.500l9-6V-7c0-2 .7-4 2.200-4z" fill="#ffc933"/>',
  10:'<path d="M-11 3H11L7.500 9h-15z" fill="#ffc933"/><path d="M-1-11V1h-9z" fill="#fff"/><path d="M1.500-8V1H9z" fill="#ff9d86"/>'};
CAR[11]=CAR[7].replace('#472052','#23252e');
let stop0=null,shown=0;
function drive(){
  const svgs=$$('.map'),HERE=svgs.map(m=>{const c=m.querySelector('.pulse'),g=c&&c.closest('g[transform]'),s=g?g.getAttribute('transform').match(/-?[\d.]+/g).map(Number):[0,0];return c&&[+c.getAttribute('cx')+s[0],+c.getAttribute('cy')+s[1],c.getAttribute('r')-5]}),now={yr:S.yr,at:HERE};
  svgs.forEach((m,i)=>{const h=HERE[i];if(!h||m.matches('.ex')&&m.querySelector('[data-k] .pulse'))return;const x=h[0]-h[2]*1.15,y=h[1]+h[2]*.85;
    m.insertAdjacentHTML('beforeend',`<g class="car" pointer-events="none"><g transform="translate(${x} ${y}) scale(.95)" stroke="none"><circle r="12.500" fill="var(--plum)" stroke="#ffc933" stroke-width="1.600"/><g transform="scale(.78)">${CAR[S.yr]}</g></g></g>`);
    const o=stop0&&stop0.yr===S.yr&&stop0.at[i];if(!o||o[0]===h[0]&&o[1]===h[1])return;const dx=o[0]-h[0],dy=o[1]-h[1];
    move(m.lastElementChild,[{transform:`translate(${dx}px,${dy}px)`},{transform:`translate(${dx/2}px,${dy/2-14}px)`},{transform:'translate(0,0)'}],1000,{delay:250,fill:'backwards',easing:'ease-in-out'})});
  /* the whole area of a station can be tapped, also the gap between picture and name */
  $$('.map g[data-to],.map g[data-open],.map g[data-soon]').forEach(g=>{try{const b=g.getBBox();if(b.width)g.insertAdjacentHTML('afterbegin',`<rect x="${b.x-4}" y="${b.y-3}" width="${b.width+8}" height="${b.height+6}" fill="transparent" stroke="none"/>`)}catch(e){}});
  stop0=now;
  if(shown!==S.yr){shown=S.yr;svgs.forEach(m=>{m.classList.add('intro');[...m.querySelectorAll('g[data-to],g[data-open],g[data-soon]')].forEach((g,i)=>g.style.setProperty('--i',i));setTimeout(()=>m.classList.remove('intro'),1300)})}
}
/* cue card: a copy flies off while the next card is already there */
function flyCard(ok,dx){
  const cd=$('.cd');if(!cd||calm.matches)return;const b=cd.getBoundingClientRect(),c=cd.cloneNode(true),s=ok?1:-1;
  c.removeAttribute('style');c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));c.inert=true;c.setAttribute('aria-hidden','true');c.classList.add('ghost',ok?'gy':'gn');
  Object.assign(c.style,{left:b.left-(dx||0)+'px',top:b.top+'px',width:cd.offsetWidth+'px'});document.body.append(c);
  const a=move(c,[{transform:`translateX(${dx||0}px) rotate(${(dx||0)/40}deg)`,opacity:1},{transform:`translateX(${s*innerWidth}px) rotate(${s*14}deg)`,opacity:.3}],240,{easing:'ease-in'});a?a.onfinish=()=>c.remove():c.remove();
}
/* + : a yellow dot flies to the practice list */
function flyPlus(b){
  const t=!$('#mb').hidden?$('#mb a'):$('nav a[href="#lists"]');if(!t||calm.matches)return;const p=b.getBoundingClientRect(),q=t.getBoundingClientRect(),d=document.createElement('i');d.className='fly';
  d.style.left=p.left+p.width/2-9+'px';d.style.top=p.top+p.height/2-9+'px';document.body.append(d);
  const x=q.left+q.width/2-p.left-p.width/2,y=q.top+q.height/2-p.top-p.height/2;
  /* one round arc (a parabola in small steps): up a little, over, and down into the list */
  const cx=x*.45,cy=Math.min(0,y)-Math.min(90,50+Math.abs(x)*.12),K=[...Array(25).keys()].map(i=>{const k=i/24,u=1-k;return{transform:`translate(${2*u*k*cx+k*k*x}px,${2*u*k*cy+k*k*y}px) scale(${1+.35*Math.sin(Math.PI*k)-.45*k*k})`}});
  move(d,K,520,{easing:'cubic-bezier(.45,.1,.75,.85)'}).onfinish=()=>{d.remove();move(t.querySelector('b,svg'),[{transform:'scale(1.3)'},{transform:'none'}],200)};
}
/* end of a round: numbers count up; for a badge, a record or everything right, small tickets fly */
function party(big){
  if(calm.matches)return;$$('.pf b').forEach(b=>{const t=b.textContent,n=parseInt(t),s=t.slice(String(n).length);if(!n)return;const t0=performance.now(),f=now=>{const k=Math.min(1,(now-t0)/550);b.textContent=Math.round(n*(1-(1-k)**2))+s;if(k<1&&b.isConnected)requestAnimationFrame(f)};f(t0)});
  const p=$('.pass');if(!big||!p)return;const r=p.getBoundingClientRect(),C=['#ffc933','#ff9d86','#8ce0bd','#7fc4ff','#fff'];
  for(let i=0;i<22;i++){const d=document.createElement('i');d.className='bit';d.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+50}px;background:${C[i%5]}`;document.body.append(d);const a=i/22*Math.PI*2,R=90+Math.random()*110;
    move(d,[{transform:'none',opacity:1},{transform:`translate(${Math.cos(a)*R}px,${Math.sin(a)*R*.7-30}px) rotate(200deg)`,opacity:1,offset:.6},{transform:`translate(${Math.cos(a)*R*1.1}px,${Math.sin(a)*R*.7+70}px) rotate(420deg)`,opacity:0}],900+Math.random()*300).onfinish=()=>d.remove()}
}
