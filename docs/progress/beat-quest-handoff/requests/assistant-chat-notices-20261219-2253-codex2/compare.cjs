'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file));
for(const w of (process.argv.length>2?process.argv.slice(2).map(Number):[390,844,320])){
 const [base,trial]=['base','trial'].map(v=>JSON.parse(read('stats-'+w+'-'+v+'.json')));
 const h=w===320?568:1234-w;
 for(const stat of [base,trial]){
  assert.deepEqual(stat.dimensions,[w,h,3]);
  assert.equal(stat.errors,0);assert.deepEqual(stat.missing,[]);
  assert.deepEqual(stat.ids,base.ids);
  assert.deepEqual(stat.before,base.before);
  assert(stat.before.enabled&&stat.before.bgmVolumePct===37&&stat.before.seVolumePct===63);
 }
 for(const mode of ['chat','bundle','detail']){
  const [a,b]=[base.phases[mode],trial.phases[mode]];
  for(const x of [a,b]){
   assert(x.visible&&x.first!=null&&x.ready!=null);
   assert.equal(x.images,x.loaded);assert(x.images>0);
   assert(x.actions.historyUnchanged);
   assert.deepEqual(x.audio,base.before);assert.deepEqual(x.actions.audio,base.before);
   assert.equal(x.dom,a.dom);
   assert.deepEqual(x.actions.events,a.actions.events);
   assert.equal(x.actions.button,a.actions.button);
   assert.equal(x.items,({chat:60,bundle:3,detail:1})[mode]);
   if(mode==='chat'){
    assert.equal(x.monsters,30);assert.equal(x.notes,10);
    assert(x.actions.enabled&&x.actions.typed==='テスト中');
   }
  }
  if(mode==='chat'){
   assert.deepEqual([a.calls.sorts,b.calls.sorts],[50,1]);
   assert.deepEqual([a.calls.monsters,b.calls.monsters],[50,30]);
   assert.deepEqual([a.calls.notes,b.calls.notes],[40,30]);
   assert.deepEqual([a.actions.calls.sorts,b.actions.calls.sorts],[200,0]);
   assert.deepEqual([a.actions.calls.notes,b.actions.calls.notes],[160,0]);
   assert.deepEqual([a.actions.calls.monsters,b.actions.calls.monsters],[200,0]);
  }else assert.deepEqual([a.calls.names,b.calls.names,a.actions.calls.names,b.actions.calls.names],mode==='bundle'?[3,0,12,0]:[1,0,4,0]);
  const [p,q]=['base','trial'].map(v=>read(mode+'-'+w+'-'+v+'.png'));
  assert.equal(p.readUInt32BE(16),w*3);assert.equal(p.readUInt32BE(20),h*3);
  assert(p.equals(q),mode+' '+w+' PNG mismatch');
  console.log('OK',w,mode,'PNG identical, first',a.first,b.first,'ready',a.ready,b.ready,'p95',a.frames.p95,b.frames.p95);
 }
}
