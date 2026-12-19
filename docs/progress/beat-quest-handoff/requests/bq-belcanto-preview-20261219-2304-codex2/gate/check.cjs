'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const folder=process.argv[2]||__dirname;
for(const [w,h] of [[390,844],[844,390],[320,568]]){
 const data=JSON.parse(fs.readFileSync(path.join(folder,w+'.json'),'utf8'));
 assert.deepEqual(data.viewport,[w,h,3]);
 assert(!data.errors&&!data.crashes&&!data.missing.length&&data.requests>0);
 assert(data.begin.known===30&&data.begin.began&&data.begin.trial===1&&!data.begin.release);
 assert(data.boss.story===31&&data.boss.foe==='火の粉かじり'&&data.turn.status==='win');
 const fits=w===390?['battle']:w===320?['battle','bell']:['title','guard','mua','battle','bell'];
 for(const f of fits){
  const a=data.shots[f],b=data.shots[f+'-fit'];
  assert(a.size!==b.size);
  assert.equal(a.image,b.image);
  assert.deepEqual(a.rect,b.rect);
  if(f!=='battle')assert.equal(a.step,b.step);
 }
 assert(/一度も揺れない大鐘/.test(data.shots.bell.text.replace(/\s+/g,'')));
 for(const name of ['title','guard','mua','battle','tech','result','bell',...fits.map(f=>f+'-fit')]){
  const shot=data.shots[name];
  assert(shot.image.includes('bq4_bg_gate_candidate.jpg')&&shot.overflow<=0);
  assert(shot.rect[2]>0&&shot.rect[3]>0);
  const f=fs.readFileSync(path.join(folder,w+'-'+name+'.jpg'));
  assert(f.readUInt16BE(0)===0xffd8&&f.readUInt16BE(f.length-2)===0xffd9);
  let hasSize=false;
  for(let p=2;p<f.length;p+=2+f.readUInt16BE(p+2)){
    if([0xffc0,0xffc1,0xffc2].includes(f.readUInt16BE(p))){
      assert.equal(f.readUInt16BE(p+5),h);assert.equal(f.readUInt16BE(p+7),w);hasSize=true;break;
    }
    assert.notEqual(f.readUInt16BE(p),0xffda);
  }
  assert(hasSize);
 }
 console.log(w,h,data.version,data.turn.tech,'OK');
}
