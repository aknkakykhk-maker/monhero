'use strict'
const rows=require('./sizes.json'),fs=require('node:fs'),assert=require('node:assert/strict'),{PNG}=require('pngjs')
const pairs=[]
for(const a of rows.filter(r=>r.file.endsWith('-main.png'))){
 const b=rows.find(r=>r.file===a.file.replace('-main','-pr'))
 const [old,pr]=[a,b].map(r=>PNG.sync.read(fs.readFileSync(r.file)))
 const {width:w,height:h}=old
 assert.deepEqual([pr.width,pr.height],[w,h])
 let pixels=0,x0=w,y0=h,x1=0,y1=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const n=4*(y*w+x)
  if (old.data.readUInt32BE(n)===pr.data.readUInt32BE(n))continue
  pixels++;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
 }
 const lines=r=>new Set(r.text.map(([top])=>top)).size
 assert.equal(a.title,b.title)
 assert.deepEqual(a.dialog,b.dialog)
 assert.equal(lines(a),lines(b))
 assert.ok(b.card.y>0&&b.clearance>0)
 assert.ok(b.bgWidth>0&&a.bgWidth===b.bgWidth)
 if(w>h)assert.ok(pixels&&a.card.y<0&&a.clearance<0&&lines(b)===2)
 else assert.equal(pixels,0)
 pairs.push({id:a.id,viewport:a.viewport,lines:lines(b),gap:[a.clearance,b.clearance],pixels,bounds:pixels?[x0,y0,x1,y1]:null})
}
fs.writeFileSync('comparison.json',JSON.stringify(pairs,null,2)+'\n')
console.table(pairs)
