/* Small pictures for the map, own drawings. Each one fits into a circle of radius 12 around 0,0. */
const PIC=(()=>{const w='#fff',y='#ffc933',c='#ff9d86',m='#8ce0bd',b='#7fc4ff',k='#1d2230',f=(d,x)=>`<path d="${d}" fill="${x}"/>`,l=(d,x,s=1.8)=>`<path d="${d}" fill="none" stroke="${x}" stroke-width="${s}" stroke-linecap="round" stroke-linejoin="round"/>`,o=(x,Y,r,z)=>`<circle cx="${x}" cy="${Y}" r="${r}" fill="${z}"/>`;return{
berlin:f('M-9-5H9v3H-9zM-7-8.500H7V-6H-7zM-8.500-1h2.500v8h-2.500zM-3.700-1h2.500v8h-2.500zM1.200-1h2.500v8H1.200zM6-1h2.500v8H6z',w)+f('M-10 7.500h20V10h-20z',y),
london:f('M-4.500-4h9V11h-9z',w)+f('M-5-5L0-12 5-5z',y)+o(0,.5,3,k)+l('M0-1v1.600l1.200.6',w,1),
manchester:o(0,0,9.5,w)+f('M0-4L3.800-1.200 2.400 3.200H-2.400L-3.800-1.200z',k)+l('M0-4V-9M3.800-1.200L8.500-3M2.400 3.200L5.500 7.500M-2.400 3.200L-5.500 7.500M-3.800-1.200L-8.500-3',k,1.3),
place:f('M-9 9.500V-3h3v2h2.500v-2h7v2H6v-2h3V9.500H2.500V6a2.500 2.500 0 0 0-5 0v3.500z',w)+l('M0-3V-10',w,1.4)+f('M.5-10.500L6-8.500.5-6.500z',c),
guide:l('M-5-9V10',w,2)+f('M-4-9Q0-12 4-9T10-8V1Q7 3 3 1T-4 1z',y),
scotland:f('M-11 8L-3-6 2 2 5-2 11 8z',m)+f('M-3-6L-6-.8-4.200.2-3-1-1.400.4-.1-1z',w)+o(6,-7,2.300,y),
comic:f('M-9-8H9V4H0L-5 9V4H-9z',w)+l('M-5-4H5M-5 0H2',k,1.6),
newyork:f('M-9-1h5V10h-5zM4-3h5V10H4z',b)+f('M-3-6h6V10h-6z',w)+l('M0-6V-11',w,1.4)+f('M-1.500-3h1v1.500h-1zM.7-3h1v1.500h-1zM-1.500 0h1v1.500h-1zM.7 0h1v1.500h-1zM-1.500 3h1v1.500h-1zM.7 3h1v1.500h-1z',k),
savannah:f('M-1.600 2h3.200L2.500 10h-5z',c)+o(-4.500,-1,4.500,m)+o(4.500,-1,4.500,m)+o(0,-5,5,m),
texas:f('M-6 3Q-6.500-7-2.500-6 0-4 2.500-6 6.500-7 6 3z',c)+f('M-12 2Q-7 5 0 5T12 2Q9 9 0 9T-12 2z',c)+l('M-6 2.500Q0 4.500 6 2.500',w,1.6),
sanfrancisco:l('M-5-9V8M5-9V8',c,2.6)+l('M-11 3H11',c,2.200)+l('M-11 0Q-7-1-5-8 0 5 5-8 7-1 11 0',w,1.2)+l('M-9 9Q-6 7-3 9T3 9 9 9',b,1.6),
cairns:l('M0 9Q-1 1 1-4',c,2.4)+f('M1-4Q-3-10-9-5-4-5 1-4zM1-4Q5-10 10-5 5-5 1-4zM1-4Q-6-3-7 3-3-2 1-4zM1-4Q8-3 8 3 5-2 1-4z',m)+f('M-9 10Q0 5 9 10z',y),
sydney:f('M-10 5Q-9-4-3-6 0-1-1 5zM-1.500 5Q-2-5 3-9 7-2 5 5zM5 5Q6-1 9-3 11 1 10.500 5z',w)+f('M-11 6H11V8.500H-11z',c)+l('M-8 11H-3M1 11H7',b,1.6),
discuss:f('M-11-8H4V2H-3L-7 6V2H-11z',w)+f('M-1 4H6V-3H11V7H8V10.500L4 7H-1z',y),
globe:o(0,0,9.5,b)+l('M-9.500 0H9.500M0-9.500Q-7 0 0 9.500M0-9.500Q7 0 0 9.500M-8-5H8M-8 5H8',w,1.2),
chart:f('M-9 1h4.500V9H-9z',c)+f('M-2.300-4h4.600V9h-4.600z',y)+f('M4.500-9H9V9H4.500z',m),
novel:f('M-1-5Q-5-8-11-6.500V6Q-5 4.500-1 7.500z',w)+f('M1-5Q5-8 11-6.500V6Q5 4.500 1 7.500z',w)+l('M-8-2.500Q-6-3-4-2M-8 1Q-6 .5-4 1.500M4-2Q6-3 8-2.500M4 1.500Q6 .5 8 1',k,1.1)+f('M5-7.500H8V0L6.500-1.500 5 0z',c),
work:l('M-3.500-5V-8H3.500V-5',w,1.8)+f('M-10-5H10V8H-10z',c)+f('M-10-1H10V1H-10z',k)+f('M-2-2H2V3H-2z',y),
aims:l('M-5 10V-9',w,2)+f('M-4-9.500L9-5-4-.5z',y)+f('M-11 10Q-5 4 0 7T11 10z',m),
crown:f('M-9 6L-10-5-4.500 0 0-8 4.500 0 10-5 9 6z',y)+f('M-9 7.500H9V9.500H-9z',w)+o(0,2.500,1.700,c),
atom:'<g fill="none" stroke="#fff" stroke-width="1.500"><ellipse rx="10.500" ry="4"/><ellipse rx="10.500" ry="4" transform="rotate(60)"/><ellipse rx="10.500" ry="4" transform="rotate(120)"/></g>'+o(0,0,2.600,m),
media:'<rect x="-6.500" y="-10.500" width="13" height="21" rx="2.500" fill="#fff"/><rect x="-4.700" y="-7.500" width="9.400" height="14" fill="#7a4fd0"/>'+f('M-1.800-4L3.200-.5-1.800 3z',w)+o(0,8.500,1,k),
more:l('M-6-6L6 6M6-6L-6 6',c,3.600)}})();
const SETPIC={place:'place',guide:'guide',london:'london',manchester:'manchester',auland:'cairns',aulife:'sydney',discuss:'discuss',englishes:'globe',chart:'chart',novel:'novel',work:'work'};
/* A place on the map with several sets. sets() → [heading, sets][] */
const by=f=>SETS.filter(f),PLACE={
  berlin:{n:'Berlin',i:'berlin',p:'Language for your lessons and words for everyday life',sets:()=>[...(S.yr>9?[['For tasks and texts',['discuss','chart','novel'].map(setOf)]]:[]),['In class',by(s=>s.zone==='In class')],['Everyday life',by(s=>s.zone==='Everyday life')]]},
  scotland:{n:'Scotland',i:'scotland',p:'Stories, manners and nature',sets:()=>[['Stations',by(s=>s.zone==='Scotland')]]},
  guides:{n:'City Guides',i:'guide',p:'For your tour and your poster',sets:()=>[['Stations',by(s=>s.zone==='City Guides')]]},
  uk:{n:'British Isles',i:'london',p:'London, Manchester, City Guides and Scotland',sets:()=>[['London and Manchester',by(s=>s.revise)],['City Guides',by(s=>s.zone==='City Guides')],['Scotland',by(s=>s.zone==='Scotland')]]}};
const placeIds=k=>PLACE[k].sets().flatMap(g=>g[1]).flatMap(s=>s.ids);
