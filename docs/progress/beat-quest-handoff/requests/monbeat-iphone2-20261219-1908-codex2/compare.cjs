// In a fresh offline page, dispatch deterministic Touch-shaped events on a 12-lane fixture.
// Compare per-step visible state, actual touch-span state and synthetic pointer sequence.
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const root=process.cwd(), pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const original=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const trial=require('./variant.cjs')(original);
function instrument(src) {
  const line='const defer=fn=>{if(typeof setTimeout';
  assert.equal(src.split(line).length,2);
  // Keep the original timer and callback order. Count only the touch-span closures.
  return src.replace(line,'const defer=fn=>{window.stats[fn===applyTouchSpanGlow?"glow":"action"]++;if(typeof setTimeout');
}
async function replay(){
  const runtime=RHYTHM_TOUCH_SPAN_RUNTIME, area=document.querySelector('[data-rhythm-play-area]');
  const pointers=[],frames=[],bad=[];
  const replace=()=>{area.innerHTML='<div data-rhythm-sublane-feedback></div>'.repeat(12)};
  replace();
  window.stats={glow:0,action:0};
  for(const type of ['pointerdown','pointerup'])area.addEventListener(type,e=>{
    if(e.pointerType!=='pen'||!runtime.isSyntheticTapKey('pointer:'+e.pointerId))bad.push(type);
    pointers.push([type,e.pointerId,e.clientX,e.clientY,e.__mhOriginStamp??null]);
  });
  const point=(id,x,y=755,r=1)=>({identifier:id,clientX:x,clientY:y,radiusX:r,radiusY:r,target:area});
  const live=new Map();
  let clock=5;
  function send(type,...changed){
    clock+=10;
    for(const t of changed)if(type==='touchend'||type==='touchcancel')live.delete(t.identifier);else live.set(t.identifier,t);
    const e=new Event(type,{bubbles:true,cancelable:true});
    for(const [key,value] of Object.entries({changedTouches:changed,touches:[...live.values()],timeStamp:clock}))
      Object.defineProperty(e,key,{value});
    area.dispatchEvent(e);
  }
  const pause=()=>new Promise(resolve=>setTimeout(resolve,5));
  async function record(key){
    await pause();
    const attrs=[...area.children].map(el=>[el.dataset.rhythmTouchspan,el.dataset.pressed,el.style.opacity]);
    const states=[...runtime._touchStates].map(([id,z])=>[id,z.subLanes,z.sky,z.centerAnchorX,z.touch.clientX,z.touch.clientY,z.acceptedRadiusX]);
    const expected=new Set(states.filter(s=>!s[2]).flatMap(s=>s[1]));
    if(attrs.some(([v],i)=>(v==='true')!==expected.has(i)))bad.push(key);
    frames.push({key,attrs,states,pointers:pointers.length});
  }
  const steps={};
  for(const [key,x,n] of [['left',35,1],['right',355,2],['bottom',159,3],['inner',159,2]]){
    const y=key==='bottom'?810:key==='inner'?651:730;
    const contacts=i=>Array.from({length:n},(_,j)=>point(j,j===0?x+(i%3)-1:55+j*81,y+i%2));
    send('touchstart',...contacts(1));
    await record(key+'-start');
    const start=stats.glow;
    for(let i=0;i<60;i++){
      send('touchmove',...contacts(i));
      await record(key+'-'+i);
    }
    steps[key]=stats.glow-start;
    send(n===3?'touchcancel':'touchend',...contacts(0));
    await record(key+'-end');
  }
  // Radius increases, shrinks with no new target, then the centre crosses lanes.
  send('touchstart',point(0,160,755,1));await record('narrow');
  send('touchmove',point(0,160,755,40));await record('wide');
  send('touchmove',point(0,160,755,1));await record('shrink');
  send('touchmove',point(0,250,755,1));await record('cross');
  replace();send('touchmove',point(0,250,755,1));await record('new nodes');
  send('touchend',point(0,250));await record('lift');
  RHYTHM_SKY_INPUT.active=true;
  send('touchstart',point(3,195,770),point(4,34,747));await record('ground');
  send('touchmove',point(3,195,400),point(4,34,747));await record('sky');
  send('touchmove',point(3,195,770));await record('return');
  send('touchcancel',point(3,195),point(4,34));await record('cancel');
  RHYTHM_SKY_INPUT.active=false;
  // Multiple touches in one job before setTimeout(0) runs, including one pending shrink.
  send('touchstart',point(0,35,750,36),point(1,230,750));
  for(let i=0;i<30;i++)send('touchmove',point(0,35,750,i===0?36:1),point(1,230+i%2,750));
  await record('burst');
  send('touchend',point(0,35),point(1,230));await record('done');
  return {stats,steps,frames,pointers,bad};
}
async function check(engine){
  const b=await pw[engine].launch({executablePath:engine==='webkit'?process.env.WK:process.env.CHROME||'/usr/bin/chromium'});
  try{
    const cases=[];
    for(const src of [original,trial]){
      const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',r=>r.abort());
      await p.routeWebSocket('**/*',w=>w.close());
      await p.route('https://fixture.test/',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><div data-rhythm-play-area style="width:390px;height:844px"></div></body>'}));
      await p.goto('https://fixture.test/');
      await p.addScriptTag({content:instrument(src)});
      const result=await p.evaluate(replay);
      assert.deepEqual(errors,[]);assert.deepEqual(result.bad,[]);
      cases.push(result);
      await p.close();
    }
    const [a,b2]=cases;
    assert.deepEqual(b2.frames,a.frames);assert.deepEqual(b2.pointers,a.pointers);
    assert.equal(b2.stats.action,a.stats.action);assert(a.pointers.length>0);
    assert.equal(a.frames.find(f=>f.key==='sky').states[0][2],true);
    assert.equal(a.frames.find(f=>f.key==='ground').states[0][2],false);
    const width=key=>a.frames.find(f=>f.key===key).states[0][1].length;
    assert(width('wide')>width('shrink'));
    assert.deepEqual(Object.values(a.steps),[60,60,60,60]);
    assert.deepEqual(Object.values(b2.steps),[0,0,0,0]);
    console.log(engine,b.version(),JSON.stringify({checks:a.frames.length,syntheticPointerEvents:a.pointers.length,base:a.stats,trial:b2.stats,baseMoves:a.steps,trialMoves:b2.steps}));
  }finally{await b.close()}
}
(async()=>{for(const e of ['chromium','webkit'])await check(e)})().catch(e=>{console.error(e);process.exitCode=1});
