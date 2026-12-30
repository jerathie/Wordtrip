// Checks all cards. Run: node tests/check-content.js
const fs=require('fs');
const src=fs.readFileSync('app/sets.js','utf8')+fs.readdirSync('app/content').map(f=>fs.readFileSync('app/content/'+f,'utf8')).join('\n');
const {SETS,CARD}=new Function(src+';return {SETS,CARD}')();
let bad=0;const err=(c,m)=>{bad++;console.log(c.id+': '+m)};
const terms={};const TWICE=['make up','match','affordable','audience','stereotype','prejudice','privilege','ethnicity','identity','persecution']; // different meaning, or needed in the list of another year
for(const c of Object.values(CARD)){
  if(!c.w||!c.h||!c.d||!c.e)err(c,'field missing');
  if((c.e.match(/\{[^{}]+\}/g)||[]).length!==1)err(c,'needs exactly one gap');
  if(c.phr&&!c.grp)err(c,'no group');
  if(!c.phr&&c.d.toLowerCase().split(/\W+/).some(x=>x.length>3&&x!=='with'&&c.w.toLowerCase().split(/\W+/).includes(x)))err(c,'definition contains the word');
  if(!c.phr&&c.e.replace(/\{.+?\}/,'').toLowerCase().includes(c.w.toLowerCase()))err(c,'example gives it away');
  const k=c.w.toLowerCase();if(terms[k]&&!TWICE.includes(k))err(c,'also in '+terms[k]);terms[k]=c.id;
}
SETS.forEach(s=>{if(s.phr)s.ids.forEach(i=>{if(new Set(s.ids.filter(j=>CARD[j].grp!==CARD[i].grp).map(j=>CARD[j].grp)).size<2)err(CARD[i],'too few wrong answers')});console.log(s.name.padEnd(22),s.ids.length)});
const pics=fs.readFileSync('app/places.js','utf8').match(/const SETPIC=\{(.*?)\}/)[1];SETS.forEach(s=>{if(!new RegExp('\\b'+s.id+':').test(pics)){bad++;console.log(s.id+': no picture in SETPIC')}});
console.log(Object.keys(CARD).length+' cards, '+bad+' problems');process.exit(bad?1:0);
