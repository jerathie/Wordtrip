/* Turns the text lists in app/content into sets and cards.
   Card id = setId:slug(term). Never change set ids or terms once students use the app: their progress depends on them. */
const SETS=[],CARD={};
const slug=s=>s.toLowerCase().replace(/[{}]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function SET(o,text){
  o.phr=o.kind==='phrases';
  let sec=''; // "# heading": stands above the next cards in the list and in print
  o.ids=text.trim().replace(/(\w)'(\w)/g,'$1’$2').split('\n').flatMap(l=>{
    if(l[0]==='#'&&!['list','own'].includes(o.line)){sec=l.slice(1).trim();return[]}
    const p=l.split('|').map(x=>x.trim());
    const c=o.phr?{w:p[0].replace(/[{}]/g,''),h:p[1],d:p[2],e:p[0],grp:p[3],phr:true}
                 :{w:p[0],h:p[1]||'',d:p[2]||'',e:p[3]||'',syn:p[4]||'',x:p[5]||''};
    c.id=o.id+':'+slug(p[0]);c.set=o.id;if(sec){c.sec=sec;sec=''}
    c.gap=(c.e.match(/\{(.+?)\}/)||[])[1]||c.w.replace(/\(.*?\)/g,'').replace(/^\s*to /,'').trim();
    if(CARD[c.id])throw new Error('double card '+c.id);
    CARD[c.id]=c;return c.id});
  SETS.push(o);
}
