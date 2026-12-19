// Static drawing on the existing projected surface. The camera, lanes and notes are untouched.
function fitSkyDeck(){
 const svg=document.querySelector('[data-rhythm-sky-stage]');
 const face=svg?.querySelector('[data-rhythm-sky-lane-look="em"]');
 const core=svg?.querySelector(':scope > line:last-of-type');
 if(!face||!core||svg.querySelector('[data-sky-bevel]'))return;
 const rect=svg.getBoundingClientRect(),px=100/rect.width,py=100/rect.height;
 const x1=+core.getAttribute('x1'),x2=+core.getAttribute('x2'),y=+core.getAttribute('y1');
 const ns='http://www.w3.org/2000/svg';
 function elem(parent,tag,attrs){
  const el=document.createElementNS(ns,tag);
  for(const [name,val] of Object.entries(attrs))el.setAttribute(name,val);
  parent.appendChild(el);return el;
 }
 const defs=svg.querySelector('defs');
 function wash(id,stops){
  const g=elem(defs,'linearGradient',{id,x1:0,x2:0,y1:0,y2:1});
  for(const [at,color,a] of stops)elem(g,'stop',{offset:at,'stop-color':color,'stop-opacity':a});
 }
 wash('airDeck',[[0,'#31275f',0],[.17,'#534697',.28],[.5,'#6454b9',.39],[.90,'#8862d6',.38],[.97,'#a881fa',.46],[1,'#beb7ff',.60]]);
 wash('airBelow',[[0,'#110f36',.79],[.12,'#241655',.55],[.62,'#53379d',.22],[1,'#5763c7',0]]);
 const bevel=elem(svg,'g',{'data-sky-bevel':'','pointer-events':'none'});
 const put=(d,stroke,width,opacity=1)=>elem(bevel,'path',{d,stroke,fill:'none','stroke-width':width,'stroke-opacity':opacity,'vector-effect':'non-scaling-stroke','stroke-linejoin':'round'});
 const v=(x,dx,dy)=>(x+dx*px)+','+(y+dy*py);
 put('M'+v(x1,1,3.3)+' L'+v(x2,-1,3.3),'#211643',2.5,.88);
 put('M'+v(x1,1,2.5)+' L'+v(x2,-1,2.5),'#a78aff',1.2);
 let seams='';
 for(let k=1;k<6;k++){
  const x=x1+(x2-x1)*k/6;
  seams+='M'+v(x,0,-4)+'V'+(y+2.6*py);
 }
 put(seams,'#ffffff',1.4,.88);
 for(const [x,s] of [[x1,1],[x2,-1]]){
  // A small wing at either end repeats the symbol on airborne taps.
  const d='M'+v(x,-6*s,-5)+' L'+v(x,6*s,-1)+' L'+v(x,8*s,3)+' L'+v(x,-1*s,3)+'Z';
  const cap=put(d,'#190c37',2.2);cap.setAttribute('fill','#ffdf48');
  put('M'+v(x,-3*s,-3)+' L'+v(x,5*s,0),'#fffbda',1);
 }
 document.documentElement.dataset.deck='on';
}
