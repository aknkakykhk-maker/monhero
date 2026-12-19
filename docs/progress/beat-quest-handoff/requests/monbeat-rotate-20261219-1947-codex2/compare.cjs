'use strict';
const assert=require('node:assert/strict');
for(const engine of ['webkit','chromium']){
  const [a,b]=['base','trim'].map(v=>require('./'+engine+'-'+v+'.json'));
  assert.deepEqual(a.info,b.info);
  assert.equal(a.version,b.version);
  for(const run of [a,b])assert.equal(run.errors+run.missing,0);
  const p=a.phases,q=b.phases;
  console.log(engine,a.version,a.info.backend,'     MiB before/after     entries     2D canvases (count & MiB)');
  for(const label of Object.keys(p)){
    const x=p[label],y=q[label];
    assert.deepEqual([x.w,x.h,x.active],[y.w,y.h,y.active]);
    if(['start','horizontal','back','settled'].includes(label)){
      assert.equal(x.digests.length,21);
      assert.deepEqual(x.digests,y.digests,engine+' '+label);
      if(label==='back'||label==='settled')assert.deepEqual(q.start.digests,y.digests);
    }
    console.log(label.padEnd(16),x.text,y.text,'   ',x.n,y.n,'   ',x.count,y.count,x.created,y.created);
  }
  assert.equal(p.horizontalEarly.bytes,q.horizontalEarly.bytes);
  assert.equal(p.horizontal.bytes-q.horizontal.bytes,p.start.bytes);
  for(const label of ['back','settled'])assert.equal(q[label].bytes,q.start.bytes);
  assert.equal(q.quick1.count,q.settled.count);
  assert.equal(q.quick1.created,q.settled.created);
  console.log('OK: 4 x 21 identical HUD images. Released',p.horizontal.bytes-q.horizontal.bytes,'bytes at horizontal.');
}
