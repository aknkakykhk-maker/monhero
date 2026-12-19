// Static ornament follows the two existing projections. All offsets are in screen pixels.
function fitSkyDeck(){
 const air=document.querySelector('[data-rhythm-sky-stage]');
 const ground=document.querySelector('[data-rhythm-lane-svg]');
 const line=document.querySelector('[data-rhythm-judgment-line]');
 if(!ground||!line||ground.querySelector('[data-ground-trim]'))return;
 const frame=ground.getBoundingClientRect(),hit=line.getBoundingClientRect();
 const W=frame.width,H=frame.height;
 const gx=hit.left-frame.left,gw=hit.width,gy=hit.top-frame.top+hit.height/2;
 function elem(parent,tag,attrs){
   const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const [name,val] of Object.entries(attrs))el.setAttribute(name,val);
   parent.appendChild(el);return el;
 }
 function wash(parent,id,stops,across=false){
   const g=elem(parent.querySelector('defs'),'linearGradient',{id,x1:0,x2:across?1:0,y1:0,y2:across?0:1});
   for(const [at,c,a] of stops)elem(g,'stop',{offset:at,'stop-color':c,'stop-opacity':a});
 }
 function overlay(svg,n,label){
   return elem(svg,'g',{[label]:'','pointer-events':'none',transform:'scale('+n/W+' '+n/H+')'});
 }
 function draw(parent,d,stroke,width,opacity=1,fill='none'){
   return elem(parent,'path',{d,stroke,fill,opacity,'stroke-width':width,'stroke-linejoin':'round'});
 }
 function rim(parent,x,y,width,upper){
   const color=upper?'#c5a8ff':'#51e9ff',shadow=upper?'#2a144f':'#031a37';
   const scale=H<500?.74:1;
   const p=elem(parent,'g',{transform:'translate('+x+' '+y+') scale(1 '+scale+')'});
   const bar=(offset,weight,c,a)=>draw(p,'M0 '+offset+'h'+width,c,weight,a);
   // Light along the plane, a narrow solid face and the shadow cast below its lip.
   bar(6,8,shadow,.62);bar(5,4,shadow,.93);bar(4.6,1,color,.95);
   bar(2.4,1.7,color,.8);bar(-3.2,.75,color,.82);
   let seams='',reflections='';
   for(let k=0;k<6;k++){
     const lx=width*k/6,w=width/6;
     if(k)seams+='M'+lx+' -4.8v10M'+(lx-2.1)+' 3l2.1 2.5 2.1 -2.5';
     reflections+='M'+(lx+w*.18)+' 3.7h'+w*.64;
   }
   draw(p,reflections,'white',.85,.85);
   draw(p,seams,'white',1.15,.94);
   for(const s of [1,-1]){
     const port=elem(p,'g',{transform:'translate('+(s>0?0:width)+' 0) scale('+s+' 1)'});
     if(upper){
       draw(port,'M-10 -8L-1 -5 8 1 16 4 3 6 -5 3Z',shadow,2,1,color);
       draw(port,'M-9 -7L0 -3 6 2 -5 0Z','#fdf9ff',1,1,'white');
       draw(port,'M-6 2L3 4 14 4','#fff',1.25);
     }else{
       draw(port,'M-6 0L-2 -6 6 -5 14 0 6 5 -2 6Z','#093245',1.8,1,color);
       draw(port,'M-4 0L1 -4 10 0 1 4Z','#fff',1,1,'#074472');
     }
   }
 }
 wash(ground,'groundFloor',[[0,'#090e28',1],[.47,'#131c43',1],[.72,'#0a2248',1],[.795,'#0e4163',1],[.82,'#072047',1],[1,'#030c25',1]]);
 wash(ground,'groundGlaze',[[0,'#185188',.12],[.10,'#82efff',.11],[.46,'#204ea3',.03],[.89,'#408cc9',.07],[1,'#07142c',.25]],true);
 const floor=overlay(ground,1000,'data-ground-trim');
 const lines=Array.from(ground.querySelectorAll(':scope > polyline'));
 for(const edge of [lines[0],lines.at(-1)]){
   if(!edge)continue;
   const pts=Array.from(edge.points,q=>[q.x*W/1000,q.y*H/1000]);
   const sign=pts[0][0]<W/2?1:-1;
   const track=dist=>pts.map(([x,y],i)=>(i?'L':'M')+(x+dist*sign*(.09+.91*y/H))+' '+y).join('');
   draw(floor,track(3),'#063b69',4,.95);draw(floor,track(5),'#5bddff',1,.78);
   draw(floor,track(0),'#c8fdff',1.45,.93);
 }
 rim(floor,gx,gy,gw,false);
 document.documentElement.dataset.floorTrim='on';
 const face=air?.querySelector('[data-rhythm-sky-lane-look="em"]');
 const core=air?.querySelector(':scope > line:last-of-type');
 if(!face||!core||air.querySelector('[data-sky-bevel]'))return;
 const x1=+core.getAttribute('x1')*W/100,x2=+core.getAttribute('x2')*W/100,y=+core.getAttribute('y1')*H/100;
 wash(air,'airDeck',[[0,'#292053',0],[.2,'#514599',.35],[.64,'#655ac3',.35],[.90,'#7857d2',.44],[.977,'#996df7',.53],[1,'#dacbff',.7]]);
 wash(air,'airBelow',[[0,'#110f36',.76],[.3,'#241655',.42],[.78,'#53379d',.09],[1,'#5763c7',0]]);
 wash(air,'airRib',[[0,'#b69bff',.08],[.34,'#9580ff',.35],[.8,'#c6afff',.62],[1,'#ece3ff',1]]);
 const upper=overlay(air,100,'data-sky-bevel');
 const divs=Array.from(face.querySelectorAll('polyline'));
 for(const edge of divs.slice(-2)){
   const pts=Array.from(edge.points,q=>[q.x*W/100,q.y*H/100]);
   const sign=pts[0][0]<W/2?1:-1;
   const track=dist=>pts.map(([x,v],i)=>(i?'L':'M')+(x+dist*sign*(.09+.91*v/y))+' '+v).join('');
   draw(upper,track(1.8),'#462989',5.6,.52);
   draw(upper,track(4.4),'url(#airRib)',1,.84);
   draw(upper,track(0),'url(#airRib)',2);
   const [x,v]=pts.at(-1);
   // A short return on the outside edge shows thickness without a vertical line in a playable lane.
   draw(upper,'M'+x+' '+v+' l'+sign*6+' 6.5 h'+sign*20+' l'+(-sign*7)+' -6.5Z','#ae98f9',1,.84,'#3a236e');
 }
 rim(upper,x1,y,x2-x1,true);
 document.documentElement.dataset.deck='on';
}
