'use strict'
const {PNG}=require('pngjs')
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path')
const dir=path.resolve(process.env.RESULT_DIR || './masmon-out')
const widths=(process.env.WIDTHS||'390,844,320').split(',').map(Number)
const median=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)]
const summary=[]
for (const w of widths) {
 const key='auto-'+w
 const [a,b]=['left','right'].map(side=>JSON.parse(fs.readFileSync(path.join(dir,key+'-'+side+'.json'),'utf8')))
 assert.deepEqual(a.status,b.status)
 assert.equal(a.review,b.review)
 assert.equal(a.status.pos,'0')
 assert.deepEqual(a.status.teams,[3,3])
 assert(a.status.audio.enabled && a.status.audio.want.bgm>0 && a.status.audio.want.se>0 && a.status.audio.node.bgm>0)
 assert.equal(a.status.audio.bgm,'ichika_battle')
 assert.deepEqual(a.status.audio.se,['swap','matchReady'])
 const stat=(r,n,m)=>{
  assert.equal(r.trials.length,7)
  assert(r.trials.every(t=>t.scans===n&&t.stars===m))
  assert(r.trials.every(t=>t.names===(n===90?360:120)))
  return {names:r.trials[0].names,ms:median(r.trials.map(t=>t.wall)),nameMs:median(r.trials.map(t=>t.fit)),scans:n,stars:m}
 }
 const diff={}
 for(const pre of ['','review-']){
  const [L,R]=['left','right'].map(side=>PNG.sync.read(fs.readFileSync(path.join(dir,pre+key+'-'+side+'.png'))))
  assert.equal(L.width,w); assert.equal(L.height,w===844?390:w===390?844:568)
  assert.equal(L.width,R.width); assert.equal(L.height,R.height)
  let n=0
  for(let i=0;i<L.data.length;i+=4) if(L.data.readUInt32LE(i)!==R.data.readUInt32LE(i))n++
  console.log(pre+key,n,'pixels differ')
  assert.equal(n,0)
  diff[pre?'review':'watch']=n
  const pair=new PNG({width:2*w,height:L.height})
  PNG.bitblt(L,pair,0,0,w,L.height,0,0)
  PNG.bitblt(R,pair,0,0,w,L.height,w,0)
  fs.writeFileSync(path.join(dir,pre+'masmon-'+w+'.png'),PNG.sync.write(pair))
 }
 summary.push({width:w,pixelDiff:diff,audio:a.status.audio,baseline:stat(a,90,30),trial:stat(b,60,0),samples:[a.trials,b.trials]})
}
console.log(summary)
fs.writeFileSync(path.join(dir,'masmon-results.json'),JSON.stringify(summary,null,2)+'\n')
