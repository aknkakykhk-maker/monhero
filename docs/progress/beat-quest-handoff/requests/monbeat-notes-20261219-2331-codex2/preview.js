// The game plays to a requested time once. Only replay its drawing operations.
// Do not send a second input, advance the game loop or lay out new HUD text.
function preview(renderer,hud,variant,photo,clock,stage){
 const root=document.documentElement,area=key=>document.querySelector('[data-rhythm-'+key+']');
 const sky='url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(backdrop('A',innerWidth,innerHeight))+'")';
 const ops=['drawImage','fill','stroke','fillRect','strokeRect','clearRect','fillText','strokeText','putImageData'];
 const counts={},P=CanvasRenderingContext2D.prototype;
 function reset(){for(const m of ops)counts[m]=0;ink.reset()}
 window.readCount=()=>({total:ops.reduce((n,k)=>n+counts[k],0),...counts});window.clearCount=reset;
 reset();
 for(const op of ops){const raw=P[op];P[op]=function(...args){counts[op]++;return raw.apply(this,args)}}
 const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=cb=>raf(t=>{if(!window.readyPhoto)cb(t)});
 window.choose=s=>{
  window.skin=s;root.dataset.preview=s;root.style.setProperty('--scenery',s==='base'?'none':sky);
 };
 choose(variant);
 let video=[],trace=[],inFrame=false,target=false,when=0,visual=0,captured=false,labels=[],rendererCount={};
 const tick=clock.tick;
 clock.tick=function(ms,t){const v=tick.apply(this,arguments);target=ms>=photo;when=ms;visual=v;return v};
 const rawBegin=renderer.begin,rawEnd=renderer.end;
 renderer.begin=function(...args){
  if(target&&!captured){video=[];labels=[];trace=[];inFrame=true;reset();video.push(()=>rawBegin.apply(this,args))}
  return rawBegin.apply(this,args)
 };
 for(const [object,names] of [[stage,['draw']],[renderer,['drawHits','drawRoadFx','drawNote','drawSkyCover','drawFace']]]){
  for(const name of names){
   const raw=object[name];
   object[name]=function(...args){
    if(inFrame){
     video.push(()=>raw.apply(this,args));
     if(name==='drawNote'){
      const [n,geo,o]=args,h=geo.head;
      trace.push({type:n._rhythmOriginalType||n.type,time:n.timeMs,end:n.endTimeMs,x:h?.cx,y:h?.cy,w:h?.w,sky:n.skyHeight||0,
       chord:n._rhythmNodePlate||false,nodes:geo.nodeLines?.length||0,pressed:o.pressed,flick:n.flickDir||'',endFlick:!!n.endFlick,
       segments:geo.slide?.length||0,inAir:!!geo.slide?.some(q=>q.sky>.05)});
     }
    }
    return raw.apply(this,args);
   };
  }
 }
 // Copy exactly the game's drawing of judgments and combo, including its transform
 // and animation phase. The held image reuses those same bitmaps and coordinates.
 const head=hud.draw;
 hud.draw=function(...args){
  if(!inFrame||!hud.active)return head.apply(this,args);
  const {ctx}=renderer.stageCtx(),paint=ctx.drawImage,images=[];
  ctx.drawImage=function(...a){
   const matrix=ctx.getTransform(),alpha=ctx.globalAlpha,op=ctx.globalCompositeOperation;
   const m=[matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f];
   labels.push([args[1],...m,...a.slice(1)]);
   images.push(()=>{ctx.setTransform(...m);ctx.globalAlpha=alpha;ctx.globalCompositeOperation=op;ctx.drawImage(...a)});
   return paint.apply(ctx,a)
  };
  try{return head.apply(this,args)}
  finally{delete ctx.drawImage;video.push(()=>{renderer.stageCtx();ctx.save();for(const draw of images)draw();ctx.restore()})}
 };
 function geometry(){
  const result={};for(const key of ['judgment-line','sky-stage','judgment-display','sky-judgment-display','combo-box']){
   const e=area(key);if(!e)continue;
   const r=e.getBoundingClientRect();result[key]=[r.x,r.y,r.width,r.height];
  }
  const line=area('sky-stage')?.querySelector('line:last-of-type');
  if(line)result.skyY=line.getAttribute('y1');
  return result;
 }
 renderer.end=function(){
  const ok=rawEnd.call(this);
  if(!inFrame||captured)return ok;
  inFrame=false;captured=true;
  video.push(()=>rawEnd.call(this));rendererCount=readCount();
  window.readyPhoto=true;
  const geo=geometry(),ms=when,frame=visual;
  window.floorRatio=geo['judgment-line'][1]/innerHeight;
  window.frameInfo=()=>({geo,ms,frame,trace,labels,rendererCount,score:area('score')?.textContent,life:area('life-value')?.textContent,combo:area('combo')?.textContent,canvas:area('note-canvas')?.width,hud:hud.active});
  window.paint=()=>{
   reset();window.laneLights=0;window.skyLights=0;for(const fn of video)fn();
   return {counts:readCount(),positions:geometry(),atlas:ink.size(),laneLights:window.laneLights,skyLights:window.skyLights};
  };
  return ok;
 };
}
