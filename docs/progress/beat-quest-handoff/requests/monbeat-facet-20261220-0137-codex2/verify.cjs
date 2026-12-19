'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.join(__dirname,'shots');
const get=k=>JSON.parse(fs.readFileSync(path.join(dir,k+'.json'),'utf8'));
const report=[];
for(const which of ['wings-390','wings-320','wings-844','cross-390','chord-390','sweet-390','duet-390']){
 const trial=get(which+'-facet');
 assert(trial.rows.at(-1)[7]>0&&trial.rows.at(-1)[8]>0,which+' burst counters');
 for(const compare of ['base','depth']){
 const ref=get(which+'-'+compare);
 let frames=0,maxDeltaMsDifference=0;
 for(const row of ref.rows){
  if(trial.idx===0&&!ref.bounds.some(x=>x.frame===row[0]))continue;
  const other=trial.rows.find(q=>q[0]===row[0]);
  assert(other);
  for(const i of [0,1,2,3,5,9,10])assert.equal(row[i],other[i],which+' '+compare+' '+row[0]+' #'+i);
  frames++;
 }
 for(const [i,r] of ref.bounds.entries()){
  const x=trial.bounds[i];
  assert.equal(x.frame,r.frame);
  assert.deepEqual(x.pos,r.pos);
  assert.deepEqual(x.info.bounds,r.info.bounds);
  assert.deepEqual(x.stats,r.stats);
  assert.equal(x.results.length,r.results.length);
  for(const [j,[id,grade,delta]] of r.results.entries()){
    const [id2,grade2,delta2]=x.results[j];
    assert.equal(id,id2);assert.equal(grade,grade2);assert.equal(delta==null,delta2==null);
    maxDeltaMsDifference=Math.max(maxDeltaMsDifference,Math.abs(delta-delta2));
  }
  assert(maxDeltaMsDifference<1e-8);
 }
 report.push({which,compare,frames,litGroundFrames:trial.rows.at(-1)[7],litAirFrames:trial.rows.at(-1)[8],maxDeltaMsDifference,samples:trial.bounds.map(x=>({ms:Math.round(x.frame*1000/60),combo:x.stats.combo,score:x.stats.score,judged:x.results.length,bounds:x.info.bounds,airLine:x.pos}))});
 console.log(which,compare,frames,'identical');
 }
}
fs.writeFileSync(path.join(__dirname,'verification.json'),JSON.stringify(report,null,2)+'\n');
