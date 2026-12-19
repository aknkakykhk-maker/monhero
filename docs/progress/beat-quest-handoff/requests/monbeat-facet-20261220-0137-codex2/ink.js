// Brushwork is rasterized once per note style and aspect bucket. Hitboxes are never used for decoration.
window.ink=(()=>{
 const pairs=new Map(),styles=new WeakMap(),skyCache=new Map(),bursts=new Map();
 const pad=15;
 const ratio=(w,h)=>Math.min(16,Math.max(1,Math.round(2*w/h)/2));
 function gradient(g,len,stops,across=false){
   const v=g.createLinearGradient(0,0,across?len:0,across?0:len);
   stops.forEach((s,i)=>v.addColorStop(Array.isArray(s)?s[1]:i/(stops.length-1),Array.isArray(s)?s[0]:s));return v;
 }
 function stroke(g,p,col,w){g.strokeStyle=col;g.lineWidth=w;g.stroke(p)}
 function fill(g,p,col){g.fillStyle=col;g.fill(p)}
 function poly(g,col,...pts){
   const path=new Path2D();
   path.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)path.lineTo(pts[i],pts[i+1]);
   path.closePath();fill(g,path,col);
 }
 function star(g,x,y,w,h,col){
   poly(g,col,x-w,y,x-w*.2,y-h*.18,x,y-h,x+w*.2,y-h*.18,x+w,y,x+w*.2,y+h*.18,x,y+h,x-w*.2,y+h*.18);
 }
 function plate(a,rgb,face,kind,sky=false,pressed=false){
   const W=Math.round(a*20),H=20,canvas=document.createElement('canvas');
   canvas.width=(W+pad*2)*2;canvas.height=(H+pad*2)*2;
   const g=canvas.getContext('2d');g.scale(2,2);g.translate(pad,pad);g.lineJoin='round';g.lineCap='round';
   const f=Math.min(7,W*.14),path=new Path2D();
   if(sky){
     path.moveTo(0,0);path.lineTo(W,0);path.lineTo(W-f*.4,13);path.lineTo(W-f,20);
     path.lineTo(f,20);path.lineTo(f*.4,13);path.closePath();
   }else path.roundRect(0,0,W,20,kind==='TAP'||kind==='FLICK'?7:4);
   const dye='rgb('+rgb+')',deep=sky?'#410815':'#061738';
   // Cast a soft pool of the selected color behind a very narrow dark seating edge.
   g.save();g.shadowColor=dye;g.shadowBlur=19;g.shadowOffsetY=1;fill(g,path,dye);
   g.shadowBlur=8;stroke(g,path,dye,3);g.restore();
   stroke(g,path,deep,4.7);fill(g,path,gradient(g,20,face));
   g.save();g.clip(path);
   g.fillStyle=gradient(g,W,['#07092482','#06153200','#fff0','#06153200','#07092485'],true);
   g.fillRect(0,0,W,20);
   // Refracted ends, polished upper lip and front bevel. Keep the broad center clear.
   for(const sign of [1,-1]){
     g.save();if(sign<0){g.translate(W,0);g.scale(-1,1)}
     poly(g,'#ffffff70',0,0,2.15*f,0,1.2*f,7,.48*f,16,0,9);
     poly(g,'#ffffff8b',0,4,.6*f,10,1.25*f,18,0,19);
     poly(g,'#ffffff38',2*f,1,3.3*f,1,1.25*f,16,.8*f,16);
     poly(g,'#14052c40',f,17,2.6*f,9,2*f,17);
     g.restore();
   }
   poly(g,'#ffffff52',0,0,W,0,W,4,W*.6,5,W*.23,8,0,6);
   poly(g,'#fff8',W*.24,0,W*.28,0,W*.18,11,W*.16,11);
   g.fillStyle='#07132855';g.fillRect(0,16,W,4);
   g.fillStyle=gradient(g,W,['#ffffff25','#ffffffef','#ffffff5c','#ffffffec','#ffffff25'],true);
   g.fillRect(1,1,W-2,1.55);g.fillRect(f,15.5,W-2*f,1.05);
   if(pressed){g.fillStyle='#ffffff70';g.fillRect(0,0,W,H)}
   g.restore();
   stroke(g,path,sky?'#ffd0d0':'#f3fcff',1.7);
   const mid=W/2;
   // The center mark belongs to the plate. Arrows always float outside it.
   g.save();g.translate(mid,10);g.scale(Math.min(1,W/54),1);
   if(kind==='SKY'){
     const wings=new Path2D('M-19 -4L-6 -3 -3 4 -11 3 -15 0 -10 0 -16 -1Z M19 -4L6 -3 3 4 11 3 15 0 10 0 16 -1Z M0 -6L3.7 0 0 5 -3.7 0Z');
     stroke(g,wings,'#650417',2.7);fill(g,wings,'#fffdf9');
   }else if(kind==='TAP'){
     const bead=new Path2D();bead.arc(0,0,6.4,0,Math.PI*2);
     stroke(g,bead,'#ffffff',2);fill(g,bead,'#062e59');
     star(g,0,0,5.3,6,'#bcfaff');star(g,0,0,2.9,4,'white');
   }else if(kind==='SLIDE'||kind==='HOLD'||kind==='CHAIN'){
     const glyph=new Path2D(kind==='SLIDE'?'M-10 4Q-6 -7 0 0T10 -4':kind==='CHAIN'?'M0 0C-14 -15 -14 15 0 0C14 -15 14 15 0 0':'M-4 -4V4M4 -4V4');
     stroke(g,glyph,'#ffffff',5.6);stroke(g,glyph,'#0c2346',3.1);
   }else if(kind==='FLICK'){
     const rim=new Path2D('M-9 1L0 -2 9 1');
     stroke(g,rim,sky?'#8a0e24':'#632453',4);stroke(g,rim,'#ffffff',2.3);
   }
   g.restore();
   if(W>=50){star(g,f*1.45,1.3,8,4,'#fff');star(g,W-f*1.7,16,5,2.3,'#fff')}
   return canvas;
 }
 function show(ctx,canvas,a,x,y,w,h,alpha){
   const m=w/(a*20)*pad,n=h/20*pad;
   ctx.globalAlpha=alpha;ctx.drawImage(canvas,x-w*.5-m,y-h*.5-n,w+2*m,h+2*n);ctx.globalAlpha=1;
 }
 function sky(ctx,hd,o,L,faceH,thick,w,arrow){
   const h=faceH+thick,a=ratio(w,h);
   const key=a+'|'+arrow+'|'+L.fill+'|'+L.frontFill;
   if(!skyCache.has(key)){
     const face=['#fff4f5',['#ffbabc',.18],['rgb('+L.fill+')',.28],['rgb('+L.fill+')',.74],'rgb('+L.frontFill+')'];
     if(skyCache.size>=80)skyCache.clear();
     skyCache.set(key,plate(a,L.fill,face,arrow?'AIR_FLICK':'SKY',true));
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
         ctx.globalAlpha=o.alpha;ctx.fillStyle='rgba(149,232,255,.32)';ctx.fillRect(l,y-2,r-l,4);
         ctx.fillStyle='#edfaff';ctx.fillRect(l,y-.75,r-l,1.5);
       }
     }
     pairs.set(n.timeMs,{x,y,w});
   }
   let cache=styles.get(style);
   if(!cache){cache=new Map();styles.set(style,cache)}
   const a=ratio(w,h),key=a+(o.pressed?32:0);
   if(!cache.has(key))cache.set(key,plate(a,style.rgb,style.gradient,kind,false,o.pressed));
   show(ctx,cache.get(key),a,x,y,w,h,o.alpha);
 }
 // Each hit gets two texture samples for a short halo and an expanding spray.
 // Draw with the original hit clock, before the falling heads and HUD, never during a miss.
 function buildBurst(air){
   const light=air?'#ceb1ff':'#75ebff',brilliant=air?'#f7eeff':'#e3ffff';
   function sheet(draw){
     const c=document.createElement('canvas');c.width=320;c.height=208;
     const g=c.getContext('2d');g.scale(2,2);g.translate(80,76);draw(g);return c;
   }
   const wave=sheet(g=>{
     g.shadowColor=light;g.shadowBlur=8;
     for(const [radius,width,col] of [[58,1.25,brilliant],[53,.7,light],[44,.6,light]]){
       const p=new Path2D();p.ellipse(0,0,radius,radius*.235,0,0,Math.PI*2);
       stroke(g,p,col,width);
     }
     for(const sign of [1,-1]){
       poly(g,light,0,-1,sign*79,0,0,1.5);
       star(g,sign*56,0,10,6,'#fff');
     }
     star(g,0,0,36,air?14:21,'white');
   });
   const sparks=sheet(g=>{
     g.shadowColor=light;g.shadowBlur=6;
     for(const [x,y,k] of [[-43,-21,.84],[29,-31,.64],[-18,-52,.53],[14,-62,.42],[49,-9,.65],[-45,9,.46],[37,13,.5],[-28,-40,.42],[37,-46,.28]]){
       const dy=air?y*.84:y;
       star(g,x,dy,7*k,11*k,light);star(g,x,dy,4*k,7*k,'white');
       poly(g,brilliant,x-1,dy,x+1,dy,x*.64,dy*.63);
     }
     for(const [x,y] of [[-54,-9],[47,-23],[-9,-35],[23,-42],[-35,7],[44,6],[-33,-29],[6,-52]]){
       poly(g,brilliant,x-1.7,y,x,y-2.1,x+1.7,y,x,y+2.1);
     }
   });
   return {wave,sparks};
 }
 function hit(ctx,h,t,hitY,width,height,dpr,lift,hitScale){
   if(t<0||t>=.88||h.big||h.beamOnly||!h.flare)return;
   const air=!!h.sky;
   if(!bursts.has(air))bursts.set(air,buildBurst(air));
   const {wave,sparks}=bursts.get(air);
   const x=h.center*width,y=hitY-(air?height*lift:0)-2;
   const p=t/.88,k=1-(1-p)**3;
   const size=Math.min(1.12,Math.max(.58,h.width*width/64))*hitScale,sy=Math.min(1,height/670);
   const alpha=Math.min(1,p*9)*(1-p);
   ctx.setTransform(dpr,0,0,dpr,0,0);
   let r=size*(.27+.73*k);
   ctx.globalAlpha=alpha*.94;
   ctx.drawImage(wave,x-80*r,y-76*r*sy,160*r,104*r*sy);
   const z=(.25+.8*k)*sy;
   r=size*(.18+.85*k);ctx.globalAlpha=Math.min(1,alpha*1.4);
   ctx.drawImage(sparks,x-80*r,y-76*z+16*sy*p*p,160*r,104*z);
   ctx.globalAlpha=1;
 }
 return {head,sky,hit,reset:()=>pairs.clear()};
})();
