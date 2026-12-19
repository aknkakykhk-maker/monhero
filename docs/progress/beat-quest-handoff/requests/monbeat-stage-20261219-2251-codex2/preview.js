// A temporary lens over the local game. No changes to events, notes, results or audio.
function preview(renderer,hud,variant,photo,clock){
 const root=document.documentElement, q=name=>document.querySelector('[data-rhythm-'+name+']');
 const queue=new Map(),raf=window.requestAnimationFrame.bind(window);
 let stop=false, stamp=0, lastFrame=0, painted=0, calls=0;
 let coords=[],sampleTime;
 if(photo){
  // Hold the last displayed simulation position, including the visual smoothing offset.
  const tick=clock.tick,draw=renderer.drawNote;
  clock.tick=function(...args){if(stop)return sampleTime;sampleTime=tick.apply(this,args);return sampleTime};
  renderer.drawNote=function(note,geo){
   if(geo.head)coords.push([note.type,geo.head.cx,geo.head.cy,geo.head.w]);
   return draw.apply(this,arguments);
  };
  window.requestAnimationFrame=cb=>{
   const id=raf(t=>{if(stop)queue.set(id,cb);else cb(t)});return id;
  };
  window.redraw=()=>{const todo=[...queue.values()];queue.clear();for(const fn of todo)fn(stamp)};
 }
 const P=CanvasRenderingContext2D.prototype;
 for(const op of ['clearRect','fillRect','strokeRect','drawImage','fillText','strokeText','fill','stroke','putImageData']){
  const raw=P[op];P[op]=function(...args){calls++;return raw.apply(this,args)};
 }
 const gems=new Map();
 window.drawGem=(ctx,type,cx,cy,w,h,alpha,wide,hold)=>{
  const key=[skin,type,!!wide,!!hold].join('/');
  if(!gems.has(key))gems.set(key,gem(skin,type,wide,hold));
  ctx.globalAlpha=alpha;ctx.drawImage(gems.get(key),cx-w*.54,cy-h*.68,w*1.08,h*1.36);ctx.globalAlpha=1;
  painted++;
 };
 const stat={ground:null,sky:null,count:0};
 function tap(name,inspect){
  const original=hud[name];hud[name]=function(...args){if(!stop)inspect(...args);return original.apply(this,args)};
 }
 tap('judgment',(el,sky,word,precise,small,kind)=>{stat[sky?'sky':'ground']={word,precise,small,kind}});
 tap('combo',(_,n)=>stat.count=n);
 const rawHUD=hud.draw;
 hud.draw=function(t,layer,rect){
  if(skin==='base')return rawHUD.apply(this,arguments);
  if(layer!=='over')return;
  const {ctx,dpr}=renderer.stageCtx();
  ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);
  drawHUD(ctx,stat,skin,innerWidth,innerHeight);ctx.restore();
 };
 const bg={};
 for(const s of ['A','B'])bg[s]='url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(backdrop(s,innerWidth,innerHeight))+'")';
 window.choose=s=>{
  root.dataset.preview=s;window.skin=s;
  root.style.setProperty('--scenery',bg[s]||'none');
 };
 choose(variant);
 const log=window.frameLog=[];
 const rawBegin=renderer.begin,rawEnd=renderer.end;
 let frameMs=0;
 renderer.begin=function(rect,opt){frameMs=opt.nowMs;painted=0;calls=0;if(photo)coords=[];return rawBegin.apply(this,arguments)};
 renderer.end=function(){
  const output=rawEnd.apply(this,arguments),ms=window.__mhTestHooks?.rhythmSongMs?.();
  if(ms!=null){
   if(photo&&ms>=photo){stop=true;stamp=frameMs;window.readyPhoto=true}
   const entry={skin,ms,frameMs,gap:frameMs-lastFrame,calls,painted};
   window.info=()=>({entry,stat,coords,sampleTime,score:q('score')?.textContent,life:q('life-value')?.textContent,stage:hud.active,canvas:q('note-canvas')?.width});
   if(frameMs>lastFrame)log.push(entry);lastFrame=frameMs;
  }
  return output;
 };
}
// One bitmap per shape, variant and type. Coordinates stay in CSS pixels.
function gem(s,type,wide,hold){
 const c=document.createElement('canvas');c.width=108;c.height=40;
 const g=c.getContext('2d');g.lineJoin='round';
 const round=s==='A';
 const cols={TAP:round?['#d2fffd','#66fff4','#12b6e7','#0968b2']:['#fff8c9','#ffdf7e','#ff982c','#bd4038'],
  FLICK:['#fff8ff','#ff93dd','#fb2778','#a40b49'],HOLD:['#f6ffd2','#c3ff7c','#38d482','#08754b'],SLIDE:['#feeeff','#ebb4ff','#c177ff','#632ccb']}[type];
 const grad=g.createLinearGradient(0,5,0,35);
 cols.forEach((c,i)=>grad.addColorStop([0,.42,.46,1][i],c));
 const p=new Path2D();
 if(round)p.roundRect(5,5,98,30,14);
 else{p.moveTo(4,20);for(const [x,y] of [[17,5],[91,5],[104,20],[91,35],[17,35]])p.lineTo(x,y);p.closePath()}
 g.strokeStyle='#080920';g.lineWidth=10;g.stroke(p);g.fillStyle=grad;g.fill(p);g.strokeStyle='#fff';g.lineWidth=4;g.stroke(p);
 const ink='#101534';
 g.fillStyle=ink;g.strokeStyle=ink;g.lineWidth=4;
 if(wide){g.fillRect(15,13,5,14);g.fillRect(88,13,5,14)}
 if(type==='HOLD'){g.fillRect(30,17,48,6);g.fillRect(30,11,4,18);g.fillRect(74,11,4,18)}
 else if(type==='SLIDE'){g.stroke(new Path2D('M31 26L45 13 61 27 76 13'))}
 else if(type==='FLICK'){g.stroke(new Path2D('M37 20H71'))}
 else if(round){g.beginPath();g.ellipse(54,20,9,8,0,0,Math.PI*2);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(54,20,4,0,Math.PI*2);g.fill()}
 else{g.fill(new Path2D('M39 20L54 8 69 20 54 32Z'));g.fillStyle='#fff';g.fill(new Path2D('M48 20L54 15 60 20 54 25Z'))}
 return c;
}
function drawHUD(ctx,state,s,w,h){
 const land=w>h,tiny=w<360,A=s==='A',accent=A?'#95fff2':'#ffe697';
 ctx.globalAlpha=1;ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle';
 const label=(word,x,y,size,color,bold=true)=>{
  ctx.font=(bold?'italic ':'')+'900 '+size+'px Arial,sans-serif';
  ctx.lineWidth=size>=19?4:2.6;ctx.strokeStyle=A?'#09102f':'#240e28';ctx.strokeText(word,x,y);
  ctx.fillStyle=color;ctx.fillText(word,x,y);
 };
 if(state.count){
  const x=A?w*(land?.85:.815):w*.5,y=A?(land?91:h*.161):h*(land?.928:.914),size=land?30:tiny?31:38;
  if(A){
   label(state.count,x,y,size,'white');
   label('C O M B O',x,y+size*.73,10,accent,false);
  }else{
   label(state.count,x-28,y,size,'white');
   label('COMBO',x+34,y+2,13,accent);
  }
 }
 for(const which of ['ground','sky']){
  const e=state[which];if(!e?.word)continue;
  const sky=which==='sky',x=A?w/2:w*(land?.14:.186);
  const y=A?h*(sky?.725:.897):h*(land?(sky?.55:.335):(sky?.335:(tiny?.241:.18)));
  const size=A?(land?23:tiny?25:30):(land?21:tiny?13:16);
  const color=({MISS:'#ff8194',GOOD:'#8dffa9',GREAT:'#8ee7ff',EXCELLENT:'#ffc3ee'})[e.word]||accent;
  label(e.word,x,y,size,color);
  if(e.small)label(e.small,x,y+size*.86,11,e.kind==='FAST'?'#98e7ff':'#ffb8a9',false);
 }
}
