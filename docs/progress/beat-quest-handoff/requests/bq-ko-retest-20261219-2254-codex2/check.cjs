// Run on the captured JSON files and the corresponding five unmodified page screenshots.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2]||__dirname;
for(const [width,height] of [[390,844],[844,390],[320,568]]){
  const j=JSON.parse(fs.readFileSync(path.join(dir,width+'.json'),'utf8'));
  assert.deepEqual(j.viewport,[width,height,3]);
  assert(j.hasFix&&j.notes>0&&j.errors===0&&j.crashes===0&&!j.missing.length);
  assert(j.battle==='win'&&j.stamp==='撃破!'&&j.over.includes(j.stamp)&&j.foeHp===0);
  assert(j.nextLabel.includes('次の戦いへ')&&j.next.ready&&j.next.foeHp>0);
  const marks=Object.fromEntries(j.marks),phases=['battle','play','scene','total','result'];
  const event=(e,name)=>j.events.find(([k,n])=>e===k&&name===n)[2];
  for(const name of ['mhqsKnock','mhqsKo','mhqsStamp']){
    assert(event('animationstart',name)<event('animationend',name));
  }
  for(let i=1;i<phases.length;i++)assert(marks[phases[i-1]]<marks[phases[i]]);
  for(const name of ['battle','play','ko','result','next']){
    const im=fs.readFileSync(path.join(dir,width+'-'+name+'.png'));
    assert.equal(im.subarray(1,4).toString(),'PNG');
    assert.deepEqual([im.readUInt32BE(16),im.readUInt32BE(20)],[width,height]);
  }
  console.log(width,j.notes,j.tech,j.rate,j.stamp,j.over,j.next.name,
    'Knock/Ko/Stamp end(ms)',...['mhqsKnock','mhqsKo','mhqsStamp'].map(n=>event('animationend',n)-marks.scene));
}
