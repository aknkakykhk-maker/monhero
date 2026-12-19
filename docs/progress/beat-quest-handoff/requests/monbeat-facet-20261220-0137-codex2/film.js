// The song is sampled on a 60 Hz grid. Use the original renderer, scoring and input handlers.
function film(renderer,hud,variant,clock){
 const root=document.documentElement,area=key=>document.querySelector('[data-rhythm-'+key+']');
 window.depthView=variant==='depth';window.gold=false;
 window.skin=window.depthView?'ring':variant;root.dataset.preview=skin;
 if(skin!=='base')root.style.setProperty('--scenery','url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(backdrop('A',innerWidth,innerHeight))+'")');
 const nativeRAF=window.requestAnimationFrame.bind(window),nativeNow=performance.now.bind(performance);
 const nativeSet=window.setTimeout.bind(window),nativeClear=window.clearTimeout.bind(window);
 let base=0,next=500000,fr=0,drawn=0,lastDraw=0,hits=0,lit=0,held=0,sky=0;
 const frames=new Map(),timers=new Map(),anim=new WeakMap();
 window.requestAnimationFrame=fn=>{
  const id=next++;frames.set(id,fn);
  if(!movie.active)nativeRAF(t=>{if(!movie.active&&frames.delete(id))fn(t)});
  return id;
 };
 window.cancelAnimationFrame=id=>frames.delete(id);
 window.setTimeout=(fn,dt,...args)=>{
  if(!movie.active||typeof fn!=='function')return nativeSet(fn,dt,...args);
  const id=next++;timers.set(id,{at:movie.ms+(+dt||0),fn,args});return id;
 };
 window.clearTimeout=id=>timers.delete(id)||nativeClear(id);
 const begin=renderer.begin;
 renderer.begin=function(...args){ink.reset();window.laneLights=0;window.skyLights=0;drawn++;lastDraw=movie.ms;
  return begin.apply(this,args)};
 const burst=ink.hit;
 ink.hit=function(ctx,h,t,...args){
  if(t>=0&&t<.88&&!h.big&&!h.beamOnly&&h.flare){
    if(h.sky)window.skyLights++;else window.laneLights++;
  }
  return burst(ctx,h,t,...args);
 };
 const push=renderer.pushHit;
 renderer.pushHit=function(h){hits++;return push.apply(this,arguments)};
 const tick=clock.tick;
 clock.tick=function(s,t){movie.display=tick.apply(this,arguments);return movie.display};
 function fixAnimations(){
  for(const a of document.getAnimations()){
   if(a.playState==='finished')continue;
   if(!anim.has(a)){a.pause();anim.set(a,movie.ms)}
   a.currentTime=Math.max(0,movie.ms-anim.get(a));
  }
 }
 const bounds=()=>Object.fromEntries(['judgment-display','combo-box','judgment-line','sky-judgment-display'].map(key=>{
  const r=area(key)?.getBoundingClientRect();return [key,r?[r.x,r.y,r.width,r.height]:null];
 }));
 window.movie={ms:0,active:false,
  start(){
   base=nativeNow();this.active=true;
   const epoch=Date.now();Date.now=()=>Math.round(epoch+movie.ms);
   Object.defineProperty(performance,'now',{value:()=>base+movie.ms,configurable:true});
   window.floorRatio=area('judgment-line').getBoundingClientRect().top/innerHeight;
  },
  advance(frame,visual=true){
   if(!this.active)throw Error('clock inactive');
   while(fr<=frame){
    this.ms=(fr++)*1000/60;
    const pending=Array.from(frames);
    for(const [id,a] of Array.from(timers))if(a.at<=this.ms&&timers.delete(id))a.fn(...a.args);
    for(const [id,fn] of pending)if(frames.delete(id))fn(base+this.ms);
    if(window.laneLights)lit++;
    if(window.skyLights)sky++;
   }
   if(visual)fixAnimations();
   return [fr-1,this.ms,this.display,lastDraw,drawn,hits,held,lit,sky,area('score')?.textContent,area('life-value')?.textContent];
  },
  info(){return {bounds:bounds(),width:area('note-canvas')?.width,clock:area('song-clock')?.innerText,
   frames:fr,hud:hud.active,hits,held,lit,sky,skin,gold,ready:this.active,ms:this.ms,display:this.display};}
 };
}
