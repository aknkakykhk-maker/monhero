// 変換なしでも実行できる計算・データ部品の単体試験。全体の起動時間とは別。
'use strict'
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const local=require('./local.cjs')
const read=(root,part)=>fs.readFileSync(path.resolve(root,'monster-hero/src/parts',part),'utf8')
const script='79-xmas-novel-script.jsx'
const [before,after]=process.argv.slice(2)
const parts=JSON.parse(read(before,'parts.json')).parts.filter(x=>x.pure&&!x.file.startsWith('39-beat-quest'))
async function measure(page,source,novel,index){
  return page.evaluate(({source,novel,index})=>{
    const el=document.createElement('script')
    el.textContent='/*'+index+'*/\n"use strict";{window.__begin=performance.now();\n'+source+'\nwindow.__finish=performance.now();'+(novel?'window.S=XMAS_NOVEL_SCRIPT;':'')+'}'
    window.__begin=window.__finish=null
    const t=performance.now()
    document.head.append(el)
    if(!window.__finish) return null
    const r=[window.__begin-t,window.__finish-window.__begin]
    if(novel){
      const s=performance.now()
      const v=window.S.scenes
      r.push(performance.now()-s)
      if(v.length!==477||v!==window.S.scenes) throw Error('場面不一致')
    }
    el.remove()
    return r.map(v=>+v.toFixed(3))
  },{source,novel,index})
}
local(async state=>{
  state.handle=(name,res)=>{
    res.writeHead(200,{'Content-Type':'text/html','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}).end('<!doctype html><body>')
    return true
  }
  const page=await state.page()
  await page.goto(state.url)
  assert(await page.evaluate(()=>crossOriginIsolated))
  for(const {file} of parts){
    const source=read(before,file)
    const bytes=Buffer.byteLength(source)
    if(bytes<15000) continue
    let runs=[]
    for(let i=0;i<=10;i++){
      const run=await measure(page,source,file===script,i)
      if(!run) break
      if(i) runs.push(run)
    }
    console.log(JSON.stringify({file,bytes,runs}))
  }
  const source=read(after,script)
  const runs=[]
  for(let i=0;i<=10;i++){
    const r=await measure(page,source,true,i)
    if(i) runs.push(r)
  }
  console.log(JSON.stringify({file:'試作',bytes:Buffer.byteLength(source),runs}))
})
