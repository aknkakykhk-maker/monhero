// Cache the silhouettes, never substitute an independent palette for a game note.
window.ink=(()=>{
 const dark='#06112b',pairs=new Map(),styles=new WeakMap(),skyCache=new Map();
 function plate(aspect,draw){
  const w=Math.round(aspect*20),canvas=document.createElement('canvas');
  canvas.width=(w+8)*3;canvas.height=84;
  const g=canvas.getContext('2d');g.scale(3,3);g.translate(4,4);
  g.lineJoin='round';g.lineCap='round';draw(g,w);
  return canvas;
 }
 const ratio=(w,h)=>Math.min(20,Math.max(1,Math.round(2*w/h)/2));
 function show(ctx,canvas,aspect,x,y,w,h,alpha){
  const m=w/(aspect*20)*4,n=h*.2;
  ctx.globalAlpha=alpha;
  ctx.drawImage(canvas,x-w*.5-m,y-h*.5-n,w+2*m,h+2*n);
  ctx.globalAlpha=1;
 }
 function sky(ctx,hd,o,L,faceH,thick,w,arrow){
  const h=faceH+thick,a=ratio(w,h);
  const key=[a,arrow,L.fill,L.fillAlpha,L.frontFill,L.frontAlpha,L.edge,L.topAlpha,L.topRatio,L.thickRatio,L.farDim].join('|');
  if(!skyCache.has(key)){
   const canvas=plate(a,(g,W)=>{
    const cut=Math.min(9,W*.18),front=20/(1+L.thickRatio);
    g.beginPath();g.moveTo(0,0);g.lineTo(W,0);g.lineTo(W-cut*.30,10);
    g.lineTo(W-cut,20);g.lineTo(cut,20);g.lineTo(cut*.30,10);g.closePath();
    g.strokeStyle=dark;g.lineWidth=5.4;g.stroke();g.save();g.clip();
    g.fillStyle='rgba('+L.fill+','+L.fillAlpha+')';g.fillRect(0,0,W,20);
    g.fillStyle='rgba(255,255,255,'+L.topAlpha+')';g.fillRect(0,0,W,front*L.topRatio);
    g.fillStyle='rgba('+L.frontFill+','+L.frontAlpha+')';g.fillRect(0,front,W,20-front);
    g.fillStyle='rgb('+L.edge+')';g.fillRect(0,front-1,W,1.5);
    g.restore();g.strokeStyle='rgb('+L.edge+')';g.lineWidth=1.85;g.stroke();
    if(arrow){
     // Leave room for the game's own directional arrow, preserving the red ends.
     g.fillStyle='rgba(14,9,34,.78)';g.fillRect(W*.19,2,W*.62,16);
     return;
    }
    // A horizontal pair of wings, never the triangular profile of a flick.
    g.translate(W/2,11);g.scale(Math.min(1,W/45),.9);
    const mark=new Path2D('M-18 -5L-6 -3 -3 5 -11 4 -15 1 -9 1 -16 -1Z M18 -5L6 -3 3 5 11 4 15 1 9 1 16 -1Z M0 -5L4 0 0 5 -4 0Z');
    g.strokeStyle='rgba(51,4,28,.78)';g.lineWidth=2;g.stroke(mark);
    g.fillStyle='#fff';g.fill(mark);
   });
   if(skyCache.size>=80)skyCache.clear();
   skyCache.set(key,canvas);
  }
  const near=Math.max(0,Math.min(1,((Number(o.depthScale)||1)-.56)/.44));
  show(ctx,skyCache.get(key),a,hd.cx,hd.cy+thick/2,w,h,o.alpha*(L.farDim+(1-L.farDim)*near));
 }
 function head(ctx,n,kind,style,x,y,w,h,o){
  if(!(w>0&&h>0))return;
  if(n.timeMs!=null&&o.pop===null&&!o.pressed){
   const prev=pairs.get(n.timeMs);
   if(prev&&Math.abs(prev.y-y)<1.1){
    const l=prev.x<x?prev.x+prev.w/2:x+w/2,r=prev.x<x?x-w/2:prev.x-prev.w/2;
    if(r>l+1){
     ctx.save();ctx.lineWidth=1.6;ctx.strokeStyle='rgba(230,244,255,.95)';
     ctx.beginPath();ctx.moveTo(l,y);ctx.lineTo(r,y);ctx.stroke();ctx.restore();
    }
   }
   pairs.set(n.timeMs,{x,y,w});
  }
  let cache=styles.get(style);
  if(!cache){cache=new Map();styles.set(style,cache)}
  const a=ratio(w,h),dir=kind==='FLICK'?rhythmFlickDir(n)||'up':'',key=[a,kind,dir,!!o.pressed].join('|');
  if(!cache.has(key))cache.set(key,plate(a,(g,W)=>{
   g.beginPath();g.roundRect(0,0,W,20,kind==='TAP'||kind==='FLICK'?10:5);
   g.strokeStyle=dark;g.lineWidth=6;g.stroke();
   const grad=g.createLinearGradient(0,0,0,20);
   style.gradient.forEach((s,i,v)=>grad.addColorStop(Array.isArray(s)?s[1]:i/(v.length-1),Array.isArray(s)?s[0]:s));
   g.fillStyle=grad;g.fill();g.strokeStyle=style.border;g.lineWidth=2.3;g.stroke();
   if(o.pressed){g.fillStyle='rgba(255,255,255,.4)';g.fill()}
   g.translate(W/2,10);g.scale(Math.min(1,W/32),1);
   g.fillStyle=dark;g.strokeStyle=dark;g.lineWidth=3.2;
   if(kind==='TAP'){g.beginPath();g.arc(0,0,5.3,0,Math.PI*2);g.stroke()}
   else if(kind==='HOLD'){for(const u of [-7,2])g.fillRect(u,-6,5,12)}
   else if(kind==='SLIDE')g.stroke(new Path2D('M-11 4Q-8 -8 0 0T11 -4'));
   else if(kind==='CHAIN')g.stroke(new Path2D('M0 0C-14 -16 -14 16 0 0C14 -16 14 16 0 0'));
   else if(dir){
    g.rotate(dir==='left'?-Math.PI/2:dir==='right'?Math.PI/2:0);
    g.fill(new Path2D('M-7 5L0 -6 7 5 0 2Z'));
   }
  }));
  show(ctx,cache.get(key),a,x,y,w,h,o.alpha);
 }
 return {head,sky,reset:()=>pairs.clear()};
})();
