'use strict';
const assert=require('node:assert/strict');
const rows=[];
function read(dir,file){
  const obj=require('./light-'+dir+'/'+file+'.json');
  assert.equal(obj.engine,'webkit');
  assert.equal(obj.errors+obj.missing,0);
  if(obj.viewport||obj.view)assert.deepEqual(obj.viewport||obj.view,[390,844,3]);
  return obj;
}
function row(label,v,bytes,mem,audio,f,first,last){
  const ms=x=>x??'—';
  rows.push([label,v,bytes,mem,audio,ms(f.p95),ms(f.max),ms(f.over34)+'/'+f.n,ms(first.p95),ms(last.p95)]);
}
for(const v of ['base','trial']){
  const p=read('picker',v),m=p.phases.mode;
  for(const [k,o] of Object.entries(p.phases)){
    assert(o.ok&&o.visible);
    row(k,v,o.bytes,o.heldTotal,o.audio,o.frames,o.first,o.later);
  }
  for(const k of ['dungeon','free']){
    const l=read('lobby',k+'-'+v);assert(l.visible);
    row(k,v,l.total.freshBytes,l.final.heldSum,l.final.decodedAudio,l.total,l.transition,l.steady);
  }
  console.log('picker',v,'image increment (MiB)',(p.phases.picker.held['握る絵']-m.held['握る絵']).toFixed(1));
}
for(const v of ['base','trial','defer']){
  const r=read('result',v).data;
  assert(r.visible);
  const gaps=r.frameTimes.slice(1).map((t,i)=>[t,t-r.frameTimes[i]]).filter(([t])=>t<8000).map(([,dt])=>dt);
  const last=r.samples.at(-1);
  assert.equal(gaps.length,r.all.n);
  row('result',v,r.all.firstBytes,last.totalMB,last.decodedMB,{...r.all,max:gaps.length?Math.max(...gaps):null},r.early,r.later);
  console.log('result',v,'first rAF (ms)',r.firstMs,'clear',r.clear);
}
const extra=read('song','mode');
for(const [k,o] of Object.entries(extra.phases)){
  assert(o.ok&&o.visible);
  row(k,'defer',o.bytes,o.heldTotal,o.audio,o.frames,o.first,o.later);
}
console.log('screen | diff | first B | held MiB | audio MiB | p95 | max | over 34/n | first p95 | later p95');
for(const r of rows)console.log(r.join(' | '));
assert.deepEqual(read('picker','base').checks,read('picker','trial').checks);
assert.equal(read('lobby','dungeon-trial').builds,0);
assert.equal(read('lobby','free-base').roomTicks,read('lobby','free-trial').roomTicks);
