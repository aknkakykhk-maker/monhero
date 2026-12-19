'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const points=require('./positions.json');
const find=(a,u,v)=>{
 assert.equal(a.fit,'cover');
 const {x,y,w,h}=a.img,d=Math.max(w,h);
 const cx=x+(w-d)/2+d*u/a.natural,cy=y+(h-d)/2+d*v/a.natural;
 const closest=Math.min(...a.buttons.map(b=>Math.hypot(Math.max(b.x-cx,0,cx-b.x-b.w),Math.max(b.y-cy,0,cy-b.y-b.h))));
 return [cx,cy,closest].map(n=>+n.toFixed(1));
};
for(const w of [320,390,844]){
 const records=require('./'+w+'.json');
 assert.equal(records.length,4);
 for(const a of records){
  const img=fs.readFileSync(path.join(__dirname,w+'-'+a.mode+'-'+(a.done+1)+'.png'));
  assert.equal(img.readUInt32BE(16),w);assert.equal(img.readUInt32BE(20),w===320?568:1234-w);
  assert.equal(a.buttons.length,14);assert.equal(a.overflow,0);
  if(a.mode==='current')continue;
  const gate=find(a,482,787),bell=find(a,735,409);
  console.log(w,a.mode,a.done+1,'gate',gate,'bell',bell);
  if(a.mode!=='plan')continue;
  assert(gate[2]>0&&bell[2]>0);assert.equal(a.overlaps.length,0);
  assert(a.picks.length===14&&a.picks.every(m=>!m.overlaps.length));
  assert(a.buttons.every((b,i)=>{
   const p=points[i];
   const tx=a.size[0]*(w===844?p.wx:p.x)/100,ty=a.size[1]*(w===844?p.wy:p.y)/100;
   return b.hit&&b.w>=44&&b.h>=44&&a.picks[i].id===b.id&&Math.abs(b.x+b.w/2-tx)<.05&&Math.abs(b.y+b.h/2-ty)<.05;
  }));
  assert.equal(a.buttons.filter(b=>b.open).length,a.done===30?1:14);
  console.log('map height',Math.min(...a.picks.map(m=>m.area[1])),Math.max(...a.picks.map(m=>m.area[1])));
 }
}
