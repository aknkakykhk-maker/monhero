const assert=require('node:assert/strict'),a=require('./base.json'),b=require('./trial.json');
for(const p of [a,b])for(const [k,s] of Object.entries(p.phases)){
  const f=x=>[x.p95,x.over34+'/'+x.n,x.max].join(' ');
  console.log(p.variant,k,s.duration,s.bytes,s.count,s.heldTotal,s.held,s.audio,f(s.frames),f(s.first),f(s.later),s.thumbs,s.images,s.prefetch,p.missing,p.errors,p.viewport,p.thumbsAfterScroll);
}
assert.deepEqual(a.checks,b.checks);
console.log('same visible rows and selected song');
