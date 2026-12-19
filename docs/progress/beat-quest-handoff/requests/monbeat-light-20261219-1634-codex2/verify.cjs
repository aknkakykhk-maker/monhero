// Recheck the aggregates behind the report (summary.cjs output).
const assert = require('node:assert/strict');
const runs = require('./summary.json');
assert.equal(runs.length, 5);
for (const [i,run] of runs.entries()) {
  assert.equal(run.missing, 0);
  assert.equal(run.errors, 0);
  assert.equal(run.info.n, 116);
  assert.deepEqual(run.stages.map(s=>s.stage),['boot','mode','pick','start','play',...(i<2?['result']:[])]);
  assert.equal(run.stages[0].countBuilds.n, i<2?665:6);
  assert.ok(run.stages[4].taps>0);
  if (i<2) {
    assert.ok(run.stages[4].position>=78000);
    assert.equal(run.stages[4].bytes.audio,0);
    assert.equal(run.stages[5].soundMiB,0);
  }
}
const bytes = (i,k)=>runs[i].stages.slice(0,3).reduce((sum,s)=>sum+(k?s.bytes[k]:Object.values(s.bytes).reduce((x,y)=>x+y,0)),0);
for (const [i,j] of [[0,2],[1,4]]) {
  for(const k of ['image',null]) {
    const a=bytes(i,k), b=bytes(j,k);
    console.log(runs[i].engine,k||'all',a,b,((1-b/a)*100).toFixed(1)+'%');
  }
}
const delta=i=>runs[i].stages[4].measures-runs[i].stages[3].measures;
assert.equal(delta(2)-delta(3),runs[3].stages[4].skips);
console.log('OK');
