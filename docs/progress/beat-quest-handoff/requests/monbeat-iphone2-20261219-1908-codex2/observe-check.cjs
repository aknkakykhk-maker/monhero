// Inject controlled event times into the unmodified game's real touch bridge. No browser or device required.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const observer=fs.readFileSync(path.join(__dirname,'observe.js'),'utf8');
function run(on){
  const listeners={},w={innerWidth:390,innerHeight:844};
  let clock=1000;
  const c=vm.createContext({performance:{now:()=>clock}});
  vm.runInContext(src+';this.bridge=RHYTHM_TOUCH_BRIDGE;this.timing=RHYTHM_TIMING_DIAG;',c);
  const b=c.bridge,original=b.touchStart;
  c.window=w;
  w.addEventListener=(k,f)=>{listeners[k]=f;};
  w.removeEventListener=(k,f)=>{assert.equal(listeners[k],f);delete listeners[k];};
  if(on)vm.runInContext(observer,c);
  const returns=[];
  function test(id,x,y,n,delay,windowAge,frameAge,move=false){
    clock=10000*id;
    const ts=clock-delay,now=clock;
    clock=now-frameAge;c.timing.frame(now,now);
    if(move){clock=now-25;listeners.touchmove?.();}
    if(windowAge!==null){clock=ts+windowAge;listeners.touchstart?.({timeStamp:ts});}
    clock=now;
    const d=Math.min(x,y,390-x,844-y);
    returns.push(b.touchStart(id,x,y,ts,now,delay,{live:n,edgePx:d}));
  }
  test(1,23,190,1,50,49,9);
  test(2,366,300,2,51,51,35);
  test(3,200,60,2,500,499,6,true);
  test(4,120,580,3,81,30,56);
  test(5,190,800,1,2000,1970,4);
  test(6,192,807,3,550,null,16);
  b.touchStart(7,10,10,70000,70000,null);
  const snapshot=JSON.parse(JSON.stringify(b.snapshot()));
  assert.deepEqual(snapshot.edgeAll,[1,3,1,1]);assert.equal(snapshot.touchStarts,7);assert.equal(snapshot.lateDelivery,4);
  if(on){
    const rows=w.mhTouchTrial.rows(),sum=k=>rows.reduce((s,v)=>s+v[k],0);
    for(const [k,n] of Object.entries({n:6,invalid:1,late:4,ms500:2,atWindow:2,crossed:1,unknown:1,tickGap:2,ms500Window:1,ms500Gap:0,ms500Crossed:0}))assert.equal(sum(k),n,k);
    assert.equal(rows.find(v=>v.recent==='move').ms500,1);
    assert.equal(rows.find(v=>v.edge==='top').band,'60-120');
    assert.equal(rows.find(v=>v.edge==='right').band,'24-60');
    assert.equal(rows.find(v=>v.fingers==='3+'&&v.crossed).band,'120+');
    w.mhTouchTrial.reset();assert.equal(w.mhTouchTrial.stop().length,0);
    assert.equal(b.touchStart,original);assert.deepEqual(listeners,{});assert(!w.mhTouchTrial);
  }
  return {snapshot,returns};
}
assert.deepEqual(run(true),run(false));
console.log('OK: 24/60/120 px, 50/500/2000 ms, single/multi, movement, tick gap, missing sample, same bridge counters and returns, reset/detach.');
