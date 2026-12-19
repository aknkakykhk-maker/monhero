'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8').trim().split('\n').map(JSON.parse);
const rows=['tiny','timing','repeat'].flatMap(key=>read(key+'.jsonl'));
assert.equal(rows.length,38);
const describe=a=>[Math.min(...a),Math.max(...a)];
const peak=r=>Math.max(...r.memory.map(m=>m[2]));
for(const mode of [...new Set(rows.map(r=>r.mode))]){
  const samples=rows.filter(r=>r.mode===mode);
  for(const width of [390,844]){
    const sub=samples.filter(r=>r.width===width);
    const failed=sub.filter(r=>r.crashMs);
    const memory=sub.filter(r=>r.memory?.length);
    assert(sub.length);
    console.log(mode,width,failed.length+'/'+sub.length,failed.map(r=>r.crashMs).join(',')||'-',
      memory.length?describe(memory.map(peak)).join('..')+' MiB':'');
    for(const r of memory)assert(r.memory.every(m=>m[1]===1));
    if(['base','knock','shift','passive','at50','at80'].includes(mode))assert.equal(failed.length,sub.length);
    else assert(sub.every(r=>!r.crashMs&&r.opacity==='0'));
  }
}
for(const shape of ['tall','wide']){
 for(const v of ['base','trial']){
  const row=require('./scene-'+v+'-'+shape+'.json');
  const start=row.events.find(e=>e[1]==='mhqsKnock')[0];
  assert(!row.errors&&!row.missing.length&&row.memory.every(m=>m[1]===1));
  if(v==='trial')assert(row.result.includes('撃破'));
  console.log('scene',shape,v,'knock',start,'exit',row.crashMs??row.result,'since knock',row.crashMs?row.crashMs-start:'-',
    'PSS (first, just before knock, max, last)',row.memory[0][2],row.memory.filter(m=>m[0]<start).at(-1)[2],peak(row),row.memory.at(-1)[2]);
 }
}
for(const shape of ["tall","wide"]){
 const full=require('./battle-trial-'+shape+'.json');
 assert(full.over.includes('撃破') && full.variant==='trial' && !full.guard && !full.errors && !full.missing.length);
 for(const n of ['battle','play','scene','total','result'])assert(full.phases[n]?.n>0);
 console.log(shape,full.over,'held MiB',...['battle','play','scene','total','result'].map(n=>full.held[n]?.total));
}
