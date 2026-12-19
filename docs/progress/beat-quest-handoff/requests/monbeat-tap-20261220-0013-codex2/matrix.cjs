// node matrix.cjs <root> [path to the new rhythm-tap-replay-check.js]
// Two taps of 20ms each, with missing or out-of-order events.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const base = path.resolve(process.argv[2] || '.','tools/mode');
const code = fs.readFileSync(process.argv[3] || path.join(base,'rhythm-tap-replay-check.js'),'utf8');
const scenario = new Function('require','__dirname',code.slice(0,code.indexOf('let count = 0'))+'\nreturn scenario;')(require,base);
const modes = ['touch','pointer','both','reverse','partial','lateTouch','latePointer'];
const out = {total:0,pass:0,miss:0,double:0,unreleased:0,byMode:{}};
for(const gap of [30,45,79,100,180,550,640]) for(const offset of [0,15,28,29]) {
  for(const one of modes) for(const two of modes) {
    const s = scenario(), queue = [];
    function add(time,fn){queue.push({time,fn})}
    function tap(id,x,t,mode){
      const a=s.finger(id,x), ta=t+(mode==='lateTouch'?65:0), pa=t+(mode==='latePointer'?65:0);
      const start=()=>s.touch('start',t,[a],mode==='partial'?[]:[a],ta);
      if(mode==='reverse')add(ta,start);
      if(mode!=='touch'){
        add(pa,()=>s.down(id,t,x,pa)); add(pa+20,()=>s.up(id,t+20,x,pa+20));
        add(pa+50,()=>s.sweep(pa+50));
      }
      if(mode!=='pointer'){
        if(mode!=='reverse')add(ta,start);
        add(ta+20,()=>s.touch('end',t+20,[a],[],ta+20));
      }
    }
    // Do not construct an invalid touch list for two overlapping touch deliveries.
    if(one==='lateTouch'&&gap<=85&&two!=='lateTouch'&&two!=='pointer')continue;
    if(one==='latePointer'&&gap<=85&&two!=='latePointer'&&two!=='touch')continue;
    tap(1,100,1000,one); tap(2,100+offset,1000+gap,two);
    for(const e of queue.sort((a,b)=>a.time-b.time))e.fn();
    s.sweep(2100);
    out.total++;
    const state=s.keys.length<2?'miss':s.keys.length>2?'double':s.current.activeTouchInputs?.size?'unreleased':'pass';
    out[state]++;
    if(state!=='pass'){
      const k=one+'-'+two+'/'+state;
      out.byMode[k]=(out.byMode[k]||0)+1;
    }
  }
}
console.log(JSON.stringify(out,null,2));
if(process.env.EXPECT_FIXED&&out.total!==out.pass)process.exitCode=1;
