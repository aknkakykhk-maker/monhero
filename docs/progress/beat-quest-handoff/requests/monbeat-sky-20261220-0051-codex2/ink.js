// Drawing experiments for the two comparison boards. No store or input references.
window.ink=(()=>{
 const plates=new Map(),pair=new Map(),lights=new Map();
 const tone={
  TAP:['#9cfff9','#12cce9','#104dc1'],HOLD:['#ccffb0','#46ee96','#0a845e'],
  SLIDE:['#f3c6ff','#c48aff','#642ed8'],CHAIN:['#b3dbff','#557cff','#2525c5'],
  STEP:['#ffffff','#f5fdff','#9ccaff'],SKY:['#fff2ff','#ff8bd6','#b52695'],
  MONSTER:['#fffadd','#ffce58','#e36717'],UP:['#ffd2f1','#ff70b2','#bd1b62'],
  LEFT:['#ffe4aa','#ff9636','#b5380c'],RIGHT:['#f1ffc7','#bcf75f','#549214'],
  SKY_ARROW:['#ffcafd','#a62596','#4c1257'],CHARGE:['#ffe9f6','#ff72bd','#bd236d'],FINALE:['#ffedcd','#ff58a7','#c71654'],
  END:['#ffedf7','#ff99c8','#cc1058']
 };
 const black='#04112c';
 const round=()=>window.skin==='ring';
 const path=(c,points)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()};
 function bake(type,wide,pressed,aspect,tail){
  const can=document.createElement('canvas'),A=round(),W=Math.round(aspect*20),H=20;
  can.width=(W+8)*3;can.height=84;
  const c=can.getContext('2d');c.scale(3,3);c.translate(4,4);
  const x=W/2,y=10,colors=window.depthView&&type==='UP'?['#ffafd6','#ff4297','#d00c61']:tone[type],cut=Math.min(W*.18,A?5:10);
  const polygon=points=>{path(c,points);c.fill()};
  function glyph(d){return new Path2D(d)}
  c.lineJoin='round';c.lineCap='round';
  const diamond=(cx,cy,r)=>polygon([[cx-r,cy],[cx,cy-r],[cx+r,cy],[cx,cy+r]]);
  const disk=(cx,cy,r)=>{c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fill()};
  const star=(cx,cy,r)=>polygon([[cx,cy-r],[cx+r*.27,cy-r*.27],[cx+r,cy],[cx+r*.27,cy+r*.27],[cx,cy+r],[cx-r*.27,cy+r*.27],[cx-r,cy],[cx-r*.27,cy-r*.27]]);
  const event=type==='CHARGE'||type==='FINALE';
  const wing=window.depthView&&(type==='SKY'||type==='SKY_ARROW');
  if(wing){
   // Long horizontal wing profile, squared underside, never an upward arrow.
   const b=Math.min(W*.2,9);
   path(c,[[0,0],[W,0],[W-b*.28,10],[W-b,20],[b,20],[b*.28,10]]);
   c.lineWidth=6;c.strokeStyle='#120b29';c.stroke();
   const light=c.createLinearGradient(0,0,0,H);
   for(const [y0,k] of [[0,'#fffbc1'],[.23,'#fff267'],[.62,'#ffdb14'],[.65,'#d78102'],[1,'#ffcc0d']])light.addColorStop(y0,k);
   c.fillStyle=light;c.fill();c.lineWidth=2.3;c.strokeStyle='#fffce3';c.stroke();
   if(type==='SKY_ARROW'){
    // The arrow keeps its original hue against a dark inset, with yellow tips at both ends.
    const inset=Math.min(W*.15,10);
    c.fillStyle='#241936';polygon([[inset,2],[W-inset,2],[W-inset*1.36,18],[inset*1.36,18]]);
    return can;
   }
   c.save();c.translate(x,9);c.scale(Math.min(1,W/44),.93);
   c.fillStyle='#292042';
   c.fill(glyph('M-18 -5L-6 -3 -3 5 -11 4 -15 1 -9 1 -16 -1Z M18 -5L6 -3 3 5 11 4 15 1 9 1 16 -1Z'));
   if(type==='SKY'){diamond(0,0,6);c.fillStyle='#fffce4';diamond(0,0,2.5)}
   c.restore();return can;
  }
  if(event){
   if(A){c.beginPath();c.roundRect(0,0,W,H,type==='FINALE'?4:9)}
   else path(c,[[0,y],[cut/2,0],[W-cut/2,0],[W,y],[W-cut/2,H],[cut/2,H]]);
  }else if(type==='SKY'||type==='SKY_ARROW'){
   c.beginPath();
   if(A)c.roundRect(0,1,W,18,[9,9,3,3]);
   else path(c,[[0,5],[cut,0],[W-cut,0],[W,5],[W-cut,20],[cut,20]]);
  }else if(type==='MONSTER')path(c,[[0,0],[W*.18,5],[x,0],[W*.82,5],[W,0],[W-4,18],[x,20],[4,18]]);
  else if(type==='HOLD'&&!tail){
   c.beginPath();c.roundRect(0,0,W,H,A?4:1);
  }else if(type==='SLIDE'&&!tail)path(c,[[0,18],[cut,0],[W,0],[W-cut,20],[0,20]]);
  else if(type==='STEP'||tail){c.beginPath();c.roundRect(0,1,W,H-2,A?8:2)}
  else if(type==='LEFT'||type==='RIGHT'){
   const R=type==='RIGHT';path(c,[[R?0:W,0],[R?W-cut:cut,0],[R?W:0,y],[R?W-cut:cut,H],[R?0:W,H],[R?cut*.5:W-cut*.5,y]]);
  }else if(A){c.beginPath();c.roundRect(0,0,W,H,type==='CHAIN'?5:10)}
  else path(c,[[0,y],[cut,0],[W-cut,0],[W,y],[W-cut,H],[cut,H]]);
  c.strokeStyle=black;c.lineWidth=6;c.stroke();
  const g=c.createLinearGradient(0,0,0,20);
  for(const [at,col] of [[0,'#fff'],[.17,colors[0]],[.46,colors[1]],[.52,colors[2]],[1,colors[1]]])g.addColorStop(at,col);
  c.fillStyle=g;c.fill();c.strokeStyle=event||type==='MONSTER'?'#ffed94':'white';c.lineWidth=2.4;c.stroke();
  if(pressed){c.fillStyle='#ffffff66';c.fill()}
  if(event){c.fillStyle='#fff7ac';for(const dx of [W*.14,W*.86])star(dx,10,A?6:5);return can}
  if(type==='SKY_ARROW')return can;
  if((wide||W>72)&&W>40){
   c.fillStyle='#fff';for(const px of [8,W-8]){if(A)c.fillRect(px-1,5,2,10);else diamond(px,10,3)}
  }
  if(type==='STEP'||tail){
   c.fillStyle=type==='STEP'?'#345ad3':black;
   if(type==='STEP'){for(const u of [W*.28,W*.72])A?disk(u,10,3):c.fillRect(u-1.5,5,3,10)}
   else if(type==='END')c.fillRect(x-6,8,12,4);
   else c.fillRect(x-W*.21,8,W*.42,3);
  }else{
   c.save();c.translate(x,10);c.scale(Math.min(1,W/32),1);
   c.fillStyle=black;c.strokeStyle=black;c.lineWidth=3;
   if(type==='TAP'){
    if(A){disk(0,0,7);c.fillStyle='white';disk(0,0,3)}
    else{diamond(0,0,8);c.fillStyle='#fff';star(0,0,5)}
   }else if(type==='HOLD'){
    if(A){for(const dx of [-7,2])c.fillRect(dx,-6,5,12)}
    else c.fill(glyph('M-12 -6H-7V-2H7V-6H12V6H7V2H-7V6H-12Z'));
   }else if(type==='SLIDE'){
    c.stroke(glyph(A?'M-11 4Q-8 -8 0 0T11 -4':'M-12 4L-5 -4 4 4 12 -4'));
   }else if(type==='CHAIN'){
    c.strokeStyle='white';c.lineWidth=2.5;c.stroke(glyph(A?'M0 0C-14 -16 -14 16 0 0C14 -16 14 16 0 0':'M-12 0L-6 -5 0 0 -6 5Z M0 0L6 -5 12 0 6 5Z'));
   }else if(type==='MONSTER'){
    disk(0,3,4.5);for(const [a,b] of [[-7,0],[-3,-5],[3,-5],[7,0]])disk(a,b,2.35);
   }else if(type==='SKY'){
    c.fill(glyph('M-14 -5L-6 -1 -3 6 -12 0Z M14 -5L6 -1 3 6 12 0Z'));star(0,-1,7);
   }else{
    if(type==='LEFT')c.rotate(-Math.PI/2);
    if(type==='RIGHT')c.rotate(Math.PI/2);
    c.fill(glyph('M-7 5L0 -6 7 5 0 2Z'));
   }
   c.restore();
  }
  return can;
 }
 function stamp(c,type,x,y,w,h,alpha,wide=false,pressed=false,tail=false){
  if(!(w>0&&h>0))return;
  const aspect=Math.min(20,Math.max(1,Math.round(2*w/h)/2)),key=[window.skin,!!window.depthView,type,aspect,!!wide,!!pressed,tail].join('.');
  if(!plates.has(key))plates.set(key,bake(type,wide,pressed,aspect,tail));
  const m=w/(aspect*20)*4,n=h*.20;
  c.globalAlpha=alpha;c.drawImage(plates.get(key),x-w/2-m,y-h/2-n,w+m*2,h+n*2);c.globalAlpha=1;
 }
 function connect(c,l,r,y,h=10){
  if(r<=l||r-l<1)return;
  c.save();c.lineWidth=round()?1.6:2;c.strokeStyle=round()?'#ffe594':'#bbf5ff';
  c.beginPath();c.moveTo(l,y);c.lineTo(r,y);c.stroke();
  if(r-l>=14){
   const m=(l+r)/2,b=Math.min(4,h*.36);
   c.fillStyle=round()?'#fff2b1':'#fff';
   if(round()){path(c,[[m-b,y],[m,y-b],[m+b,y],[m,y+b]]);c.fill()}
   else{c.fillRect(m-3,y-b,2,b*2);c.fillRect(m+1,y-b,2,b*2)}
  }
  c.restore();
 }
 function head(c,n,kind,x,y,w,h,o){
  if(n.timeMs!=null&&o.pop===null&&!o.pressed&&!n._rhythmNodePlate&&kind!=='STEP'){
   const last=pair.get(n.timeMs);
   if(last&&Math.abs(last.y-y)<1.1){
    const l=last.x<x?last.x+last.w/2:x+w/2,r=last.x<x?x-w/2:last.x-last.w/2;
    connect(c,l,r,y,h);
   }
   pair.set(n.timeMs,{x,y,w});
  }
  stamp(c,kind,x,y,w,h,o.alpha,o.wide,o.pressed);
 }
 // A single outline, fill and core for each contiguous portion at the same elevation.
 function ribbon(c,rows,o,kind){
  if(!rows.length)return;
  const A=round(),lift=kind==='air',hold=kind==='hold',chain=kind==='chain';
  const col=lift?(window.depthView?'#ffe33a':'#ff80d4'):hold?'#54ffc1':chain?'#6f9eff':kind==='floor'?'#518dff':'#ce98ff';
  c.save();c.lineJoin='round';c.lineCap='round';c.globalAlpha=o.alpha*(o.slideOff?.45:1);
  const line=(ratio,from=false)=>{
   for(let i=0;i<rows.length;i++){
    const [l,r,y]=rows[i],x=l+(r-l)*ratio;
    if(i===0&&!from)c.moveTo(x,y);else c.lineTo(x,y);
   }
  };
  c.beginPath();line(0);
  for(let i=rows.length-1;i>=0;i--)c.lineTo(rows[i][1],rows[i][2]);
  c.closePath();c.fillStyle=col+(o.pressed?'ad':lift?'a5':A?'6c':'50');c.fill();
  c.lineWidth=A?1.25:1.9;c.strokeStyle=lift||chain?'#fff':col;c.stroke();
  if(hold){
   if(A){c.beginPath();line(.5);c.lineWidth=2;c.strokeStyle='#dbffeb';c.stroke()}
   else{c.beginPath();line(.22);line(.78);c.lineWidth=1.5;c.strokeStyle='#d0ffdf';c.stroke()}
  }else if(lift){
   c.beginPath();line(.5);c.lineWidth=3;c.strokeStyle='white';c.stroke();
   if(!A){c.setLineDash([3,5]);c.beginPath();line(.24);line(.76);c.lineWidth=1;c.stroke()}
  }else if(kind!=='floor'&&!chain){
   c.beginPath();line(.5);c.strokeStyle='#fff1ff';c.lineWidth=2.4;
   if(!A)c.setLineDash([7,4]);c.stroke();
  }
  c.restore();
 }
 function slide(c,qs,o,sky){
  let group='',rows=[];
  for(const q of qs){
   const k=sky?(Number(q.sky)>.05?'air':'floor'):o.nodeBand?'chain':'slide';
   if(k!==group){ribbon(c,rows,o,group);group=k;rows=[[q.l0,q.r0,q.y0]]}
   rows.push([q.l1,q.r1,q.y1]);
  }
  ribbon(c,rows,o,group);
 }
 function light(c,w,h,left,right,steps,at){
  window.laneLights=(window.laneLights||0)+1;
  const k=[skin,w,h,at].join(':');
  if(!lights.has(k)){
   const g=c.createLinearGradient(0,0,0,h);
   const t=window.gold?'255,187,64':round()?'86,245,251':'255,211,125';
   for(const [f,a] of [[0,0],[at*.68,.04],[at-.05,.34],[at,.86],[at+.02,.52],[1,.04]])g.addColorStop(f,'rgba('+t+','+a+')');
   lights.set(k,g);
  }
  c.beginPath();
  for(let i=0;i<=steps;i++){const x=left[i]*w,y=h*i/steps;if(!i)c.moveTo(x,y);else c.lineTo(x,y)}
  for(let i=steps;i>=0;i--)c.lineTo(right[i]*w,h*i/steps);
  c.closePath();c.fillStyle=lights.get(k);c.fill();
 }
 // A tapered light and a pair of matching guides at the finger.
 const held=new Map();
 function press(c,h,o,time){
  const A=round();
  if(!held.has(skin)){
   const source=document.createElement('canvas');source.width=384;source.height=512;
   const b=source.getContext('2d'),t=window.gold?'255,184,46':A?'96,255,252':'255,207,93';
   b.scale(2,2);b.translate(96,212);
   const ray=b.createLinearGradient(0,-212,0,0);
   for(const [u,a] of [[0,0],[.65,.12],[.98,.8],[1,.1]])ray.addColorStop(u,'rgba('+t+','+a+')');
   b.fillStyle=ray;
   for(const sign of [-1,1]){
    b.save();b.scale(sign,1);
    path(b,[[33,2],[24,-212],[32,-212],[45,2]]);b.fill();
    b.restore();
   }
   b.save();b.scale(1,.55);const glow=b.createRadialGradient(0,0,2,0,0,76);
   for(const [u,a] of [[0,.9],[.42,.8],[1,0]])glow.addColorStop(u,'rgba('+t+','+a+')');
   b.fillStyle=glow;b.fillRect(-76,-76,152,152);b.restore();
   b.lineCap='round';b.lineJoin='round';
   for(const sign of [-1,1]){
    b.save();b.scale(sign,1);b.beginPath();
    if(A)b.ellipse(0,0,54,18,0,-1.15,1.15);
    else{b.moveTo(34,-17);b.lineTo(56,0);b.lineTo(34,17)}
    b.lineWidth=7;b.strokeStyle='rgba('+t+',.8)';b.stroke();b.strokeStyle='#fff';b.lineWidth=3;b.stroke();
    b.restore();
   }
   held.set(skin,source);
  }
  const charge=Math.min(1,Math.max(0,Number(o.heldMs)||0)/700),pulse=.5-.5*Math.cos(time/140);
  const w=Math.max(50,h.w*2.45),height=Math.min(255,h.cy*.5)*(.84+.16*charge);
  c.save();c.globalAlpha=o.alpha*(.7+.18*charge+.12*pulse);
  c.drawImage(held.get(skin),h.cx-w/2,h.cy-height*212/256,w,height);c.restore();
 }
 function skyLight(c,pts,alpha){
  window.skyLights=(window.skyLights||0)+1;
  const first=pts[0],last=pts[pts.length-1],key='upper.'+[skin,first.y,last.y].join('.');
  if(!lights.has(key)){
   const g=c.createLinearGradient(0,last.y,0,first.y);
   const tint=window.depthView?'255,226,74':round()?'219,147,255':'255,162,212';
   for(const [t,a] of [[0,0],[.68,.08],[.94,.49],[1,.95]])g.addColorStop(t,'rgba('+tint+','+a+')');
   lights.set(key,g);
  }
  c.globalAlpha=alpha;c.fillStyle=lights.get(key);c.beginPath();c.moveTo(first.l,first.y);
  for(const p of pts)c.lineTo(p.r,p.y);
  for(let i=pts.length-1;i>=0;i--)c.lineTo(pts[i].l,pts[i].y);
  c.closePath();c.fill();c.globalAlpha=1;
 }
 // A prepainted amber bloom, with a broken orbit and a white hot centre.
 const sparks=[];
 function flash(c,h,p,y,cssW,dpr){
  if(!(p>=0&&p<1))return;
  const x=h.center*cssW,span=Math.max(42,Math.min(120,h.width*cssW*1.25)),t=1-(1-p)**3;
  if(!sparks.length){
   for(const type of ['glow','orbit','star']){
    const a=document.createElement('canvas');a.width=448;a.height=240;
    const g=a.getContext('2d');g.scale(2,2);g.translate(112,60);
    if(type==='glow'){
     g.scale(1,.55);
     const beam=g.createRadialGradient(0,0,1,0,0,102);
     for(const [s,k] of [[0,'#fffefa'],[.19,'#fff7b8'],[.37,'#ffce4eeb'],[.58,'#ffb32383'],[1,'#ff851000']])beam.addColorStop(s,k);
     g.fillStyle=beam;g.fillRect(-105,-105,210,210);
    }else if(type==='orbit'){
     g.lineCap='round';
     for(const [r,a] of [[96,.95],[84,.71]]){
      g.beginPath();g.ellipse(0,0,r,r*.32,0,0,Math.PI*2);
      g.strokeStyle='#ff9825';g.globalAlpha=a*.65;g.lineWidth=9;g.stroke();
      g.strokeStyle='#fff291';g.globalAlpha=a;g.lineWidth=4.5;g.stroke();
      g.strokeStyle='white';g.lineWidth=1.6;g.stroke();
     }
    }else{
     g.shadowColor='#ffa514';g.shadowBlur=12;
     g.strokeStyle='#ffce58';g.lineWidth=2;g.fillStyle='#fffde1';
     for(const [xx,yy,s] of [[0,-1,29],[-65,-21,12],[72,-31,11],[47,21,7],[-37,28,5]]){
      g.save();g.translate(xx,yy);
      g.beginPath();g.moveTo(-s*1.45,0);g.lineTo(-s*.16,-s*.14);g.lineTo(0,-s);g.lineTo(s*.16,-s*.14);
      g.lineTo(s*1.45,0);g.lineTo(s*.16,s*.14);g.lineTo(0,s);g.lineTo(-s*.16,s*.14);g.closePath();g.stroke();g.fill();g.restore();
     }
    }
    sparks.push(a);
   }
  }
  const put=(i,w,h,opacity,dy=0)=>{c.globalAlpha=Math.min(1,Math.max(0,opacity));c.drawImage(sparks[i],x-w/2,y-h/2+dy,w,h)};
  c.save();c.setTransform(dpr,0,0,dpr,0,0);
  put(0,span*(1.6+t*.72),72+29*t,(1-p)**2);
  put(1,span*(.83+t*1.68),34+t*60,(1-p)**1.65);
  put(2,span*(1.4+t*.62),77+44*t,(1-p)**2,-p*24);
  c.restore();
 }

 return {flash,skyLight,press,stamp,head,connect,slide,ribbon,light,reset:()=>pair.clear(),size:()=>plates.size};
})();
