'use strict';
const assert=require('node:assert/strict');
for(const o of ['tall','wide']){
  const [a,b]=['base','trial'].map(v=>require('./'+v+'-'+o+'.json'));
  for(const key of ['guard','fixture','over','engine','viewport','version'])assert.deepEqual(a[key],b[key]);
  console.log(o,a.viewport,a.version,a.over);
  for(const j of [a,b]){
    assert(j.guard && !j.errors && !j.missing.length);
    console.log(j.variant,'count of rAF gaps / p95 / max / over 34 ms / new bytes / held MiB / finished CSS animations');
    for(const n of ['battle','play','scene','total','result']){
      const {n:k,p95,max,over34,bytes}=j.phases[n];
      console.log(n,k,p95,max,over34,bytes,j.held[n]?.total,j.held[n]?.finished);
    }
    console.log('play',j.held.play.names,'sceneAfter',j.held.sceneAfter.names);
  }
  const x=a.held.play,y=b.held.play;
  assert.deepEqual(x.rect,y.rect);
  assert.equal(x.opacity.length,y.opacity.length);
  assert(x.finished>y.finished);
  const visible=x.rect.map(([w,h],i)=>w&&h?i:null).filter(i=>i!==null);
  assert(visible.length);
  for(const i of visible)assert(x.opacity[i]==='0' && y.opacity[i]==='0');
  console.log('Same dimensions',x.rect.length,'both opacity 0 at all nonempty boxes',visible.length,
              'opacity differs on empty boxes',x.opacity.filter((v,i)=>v!==y.opacity[i]).length);
}
