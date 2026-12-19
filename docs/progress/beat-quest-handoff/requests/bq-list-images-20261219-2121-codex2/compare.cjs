'use strict';
// Compare runs from measure.cjs. Input directory defaults to this file's directory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2]||__dirname;
const read=name=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
// Keep unrelated background prefetch visible in raw data, outside the gear totals.
function inventory(batch){
 const ribbons=batch.other.filter(([f])=>f.includes('/accessory/kiki-ribbon-'));
 return {count:batch.armor.count+ribbons.length,bytes:batch.armor.bytes+ribbons.reduce((s,[,n])=>s+n,0)};
}
for(const width of [390,844]){
 const a=read('base-'+width),b=read('trial-'+width);
 assert.equal(a.variant,'base');assert.equal(b.variant,'trial');assert.equal(a.version,b.version);
 for(const x of [a,b]){
  assert.deepEqual(x.dimensions,[width,1234-width,3]);assert.equal(x.duration,8000);assert.equal(x.errors+x.missing,0);
  for(const p of Object.values(x.phases))assert(p.visible&&p.frames.n>1&&p.elapsed>=x.duration);
  assert.deepEqual(x.checks.map.map(q=>q.chosen),['4','c1_gate','4']);
  assert.deepEqual(x.checks.multi.map(q=>q.chapter),['1','1','1','5','1']);
  assert.deepEqual(x.phases.map.chapters,[1]);assert.deepEqual(x.phases.multi.chapters,[5,1]);
  assert(x.checks.map.concat(x.checks.multi).every(q=>q.nodes===10&&q.visible>=5));
  const tv=x.checks.tavern;
  assert.deepEqual(tv.map(q=>q.visible),[15,6,15,4,15]);
  assert(tv.every(q=>q.blob===q.visible));assert.deepEqual(tv[0],tv[4]);
  const gear=x.checks.gear;
  assert.equal(gear.length,7);
  assert(gear.every(q=>q.visible>0&&q.items===q.total));
  assert(gear.slice(0,5).every(q=>q.items===60));
  assert(gear[1].top>0&&gear[2].top>gear[1].top&&gear[3].top>gear[2].top);
  assert(gear[5].items>0&&gear[5].items<60);
  assert.deepEqual(gear[0],gear[4]);assert.deepEqual(gear[0],gear[6]);
 }
 for(const mode of ['map','multi','tavern','gear']){
  const p=a.phases[mode],q=b.phases[mode];
  assert.deepEqual(a.checks[mode],b.checks[mode],mode+' snapshots '+width);
  const brief=r=>[r.first.count,r.first.bytes,r.images,r.ready,r.unique,r.rgbaBytes,r.before.heldImages,r.after.heldImages,r.after.cache,r.calls,r.frames.n,r.frames.p95,r.frames.max,r.frames.over34,r.lastImgMs].join('/');
  console.log(width,mode,brief(p),'→',brief(q));
 }
 assert.deepEqual(a.phases.map.first,b.phases.map.first);
 assert(a.phases.tavern.calls===2*b.phases.tavern.calls&&b.phases.tavern.calls>0);
 // The 60 tile images include three ribbons in images/accessory.
 const old=inventory(a.phases.gear.first),now=inventory(b.phases.gear.first);
 assert.equal(old.count,60);assert(old.count>now.count);
 assert.equal(now.bytes+inventory(b.scroll).bytes,old.bytes);
 for(const x of [a,b]){
  console.log(x.variant,width,'chapter',x.onChapterPick.bytes,'gear',inventory(x.phases.gear.first),'scroll',inventory(x.scroll),'scroll gaps >34 ms',x.moves.reduce((s,m)=>s+m.frames.over34,0));
 }
}
console.log('OK: dimensions, no missing files or page errors, chapter / episode / training, tavern pages and details, gear scroll / tabs, text / order / position / pixel digests');
