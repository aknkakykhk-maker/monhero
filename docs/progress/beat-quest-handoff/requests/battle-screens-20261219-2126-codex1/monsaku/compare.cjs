'use strict'
/* 撮影したPNGを拡大縮小せず横に並べる。差の照合は圧縮前のRGBA各画素で行う。 */
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path')
const {PNG} = require('pngjs')
const dir = process.env.OUT || 'results'
const dest = process.env.DEST || '.'
const median = values => {
  const xs = values.slice().sort((a,b)=>a-b)
  return (xs[Math.floor((xs.length-1)/2)]+xs[Math.floor(xs.length/2)])/2
}
function summary(xs) {
  const stats={}
  for(const key of ['calls','names','reads','errors']) {
    const vals=new Set(xs.map(s=>s[key]))
    assert.equal(vals.size,1)
    stats[key]=xs[0][key]
  }
  assert.equal(stats.errors,0)
  for(const key of ['ms','total'])stats[key]=median(xs.map(r=>r[key]))
  return stats
}
const output=[]
for(const width of (process.env.WIDTHS||'390,844,320').split(',').map(Number)){
  const file=(tag,ext)=>path.join(dir,width+'-'+tag+'.'+ext)
  const height={390:844,844:390,320:568}[width]
  const [a,b,paired]=['before','after','paired'].map(t=>JSON.parse(fs.readFileSync(file(t,'json'),'utf8')))
  const [l,r]=['before','after'].map(t=>PNG.sync.read(fs.readFileSync(file(t,'png'))))
  for(const im of [l,r])assert.deepEqual([im.width,im.height],[width,height])
  let diff=0
  for(let i=0;i<l.data.length;i+=4)if(l.data.readUInt32BE(i)!==r.data.readUInt32BE(i))diff++
  assert.equal(diff,0)
  const pair=new PNG({width:width*2,height})
  PNG.bitblt(l,pair,0,0,width,height,0,0)
  PNG.bitblt(r,pair,0,0,width,height,width,0)
  fs.writeFileSync(path.join(dest,'monsaku-'+width+'.png'),PNG.sync.write(pair))
  for(const key of ['start','sheet','next'])assert.deepEqual(a[key],b[key])
  assert.equal(a.start.pending,'act')
  assert.equal(a.sheet.length,4)
  assert.ok(+a.next.pos>+a.snapshot.pos)
  const av=a.snapshot, bv=b.snapshot
  for(const key of ['pos','labels','audio','images'])assert.deepEqual(av[key],bv[key])
  assert.deepEqual(av.images,[])
  assert.equal(+av.pos,a.start.events.length-1)
  assert.equal(av.labels.length,8)
  assert.equal(av.stats.errors,0)
  assert.equal(bv.stats.errors,0)
  const audio=av.audio
  assert.ok(audio.enabled && audio.ready && audio.node.bgm>0 && audio.node.se>0)
  assert.equal(audio.ctx,'running')
  assert.equal(audio.tone,'running')
  assert.equal(audio.key,'ichika_battle')
  assert.equal(audio.playing[0].src,'bgm-battle-ichika.mp3')
  assert.deepEqual(audio.ids,['card','trainingDecide','enemyCharge'])
  assert.deepEqual(audio.sound,['matchReady','matchGo','charge'])
  assert.equal(a.batches.length,7)
  assert.equal(b.batches.length,7)
  assert.equal(paired.batches.length,8)
  const before=summary(a.batches), after=summary(b.batches)
  const old=summary(paired.batches.map(x=>x.before)), trial=summary(paired.batches.map(x=>x.after))
  const faster=paired.batches.filter(x=>x.after.total<x.before.total).length
  for(const [u,v] of [[before,after],[old,trial]]){
    assert.equal(u.names,48)
    assert.equal(v.names,16)
    assert.equal(u.reads,v.reads*3)
    assert.equal(u.calls,6)
    assert.equal(v.calls,4)
  }
  const data={width,height,diff,before,after,old,trial,faster}
  console.log(data)
  output.push({...data,records:{a,b,paired}})
}
fs.writeFileSync(path.join(dest,'monsaku-results.json'),JSON.stringify(output,null,2)+'\n')
