// 公開版配信物を変更せず、手元のHTTP応答だけで台本の切れ端を交換する。
'use strict'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const zlib=require('node:zlib'),assert=require('node:assert/strict')
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex').slice(0,12)
function overlay(state,base,trial){
  const read=file=>fs.readFileSync(path.resolve(base,'monster-hero',file))
  const html=read('index.html').toString(), code=read('game-system.compiled.js')
  const ver=hash(code)
  assert(html.includes("var GAME_BUILD = '"+ver+"'"))
  const chunks=JSON.parse(html.match(/^var GAME_CHUNKS = (.*);$/m)[1])
  let pos=0,replacement,original
  const buffers=chunks.map(([name,h,size])=>{
    const part=code.subarray(pos,pos+size)
    pos+=size
    assert.equal(hash(part),h)
    if(name!=='game/79-xmas-novel-script.js')return part
    original=part.toString()
    replacement=fs.readFileSync(path.resolve(trial,'monster-hero/src/parts/79-xmas-novel-script.jsx'),'utf8').replace(/^[^]*?(?=const XMAS_NOVEL_SCRIPT = )/,'')
    const snapshot=src=>vm.runInNewContext(src+'\nJSON.stringify(XMAS_NOVEL_SCRIPT)')
    assert(snapshot(original)===snapshot(replacement),'台本の内容が違う')
    return Buffer.from(replacement)
  })
  assert.equal(pos,code.length)
  const next=Buffer.concat(buffers)
  const match=chunks.find(c=>c[0]==='game/79-xmas-novel-script.js')
  const nextHtml=html.replace(JSON.stringify(match),JSON.stringify([match[0],hash(replacement),Buffer.byteLength(replacement)]))
    .replaceAll(ver,hash(next)).replace('"game-system.compiled.js":'+code.length,'"game-system.compiled.js":'+next.length)
  const paths=['/monster-hero/game-system.compiled.js','/monster-hero/index.html']
  const bodies=[[code,html],[next,nextHtml]].map(a=>a.map(b=>zlib.gzipSync(b)))
  state.root=base
  state.version=0
  state.handle=(name,res)=>{
    const i=paths.indexOf(name)
    if(i===-1)return
    const body=bodies[state.version][i]
    res.writeHead(200,{'Content-Type':i?'text/html':'text/javascript','Cache-Control':'public, max-age=600','Content-Encoding':'gzip',Vary:'Accept-Encoding','Content-Length':body.length}).end(body)
    return true
  }
  console.error({ver,next:hash(next),bytes:[code.length,next.length],gzip:bodies.map(a=>a[0].length)})
  return {code:code.toString(),original,replacement}
}
module.exports=overlay
