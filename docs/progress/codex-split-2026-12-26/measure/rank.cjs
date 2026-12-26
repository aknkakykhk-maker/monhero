// 本体の上位の独立した関数定義と台本・台詞・スタイルの定数を調べる。
'use strict'
const boot=require('./boot.cjs')
const local=require('./local.cjs')
const overlay=require('./overlay.cjs')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const zlib=require('node:zlib')
local(async state=>{
  const {code,original}=overlay(state,...process.argv.slice(2))
  const page=await state.page()
  const session=await page.context().newCDPSession(page)
  await session.send('Profiler.enable')
  await session.send('Profiler.startPreciseCoverage',{callCount:true,detailed:false})
  console.error(await boot(page,state.url))
  const {result}=await session.send('Profiler.takePreciseCoverage')
  const target=result.find(s=>s.functions.some(f=>f.ranges[0].endOffset===code.length))
  if(!target) throw Error('本体を検出できません')
  await page.context().close()
  const ranges=new Map(target.functions.map(f=>[f.ranges[0].startOffset,f.ranges[0]]))
  const records=[]
  for(const m of code.matchAll(/^(?:const (\w+) = |function (\w+)\()/gm)){
    const start=m.index+(m[1]?m[0].length:0)
    const r=ranges.get(start)
    if(!r || r.endOffset-start<18000)continue
    const id=m[1]||m[2]
    if(/^(?:beatQuest|bq|BeatQuest|Bq)/i.test(id))continue
    const text=code.slice(m.index,r.endOffset+(code[r.endOffset]===';'?1:0))
    records.push({id,from:m.index,text,count:r.count})
  }
  assert(records.some(r=>r.id==='MonsterHeroGame'&&r.count>0))
  // 独立した大きな定数は、別周回で参照点を記録する。外側の文だけで定義できるもの。
  const data=['XMAS_NOVEL_SCRIPT','RHYTHM_ASSIST_SESSION_SOLO_LINES','XMAS_NOVEL_CSS','MSX_CSS','MSA_CSS','XMAS_NOVEL_END_NOTES','RHYTHM_BUDDY_CONVO_BASE']
  let probe=code
  for(const id of data){
    const from=code.indexOf('const '+id+' = ')
    assert(from>0)
    const text=id===data[0]?original.trimEnd():code.slice(from,code.indexOf('\nconst ',from)).trimEnd()
    new vm.Script(text)
    records.push({id,from,text})
    const re=new RegExp('\\b'+id+'\\b','g')
    probe=probe.replace(re,(s,i)=>probe.slice(i-6,i)==='const '?s:'(window.__seen.add("'+id+'"),'+s+')')
  }
  new vm.Script(probe)
  const p=await state.page()
  await p.addInitScript(()=>window.__seen=new Set())
  const orig=state.handle
  state.handle=(name,res)=>{
    if(name!=='/monster-hero/game-system.compiled.js') return orig(name,res)
    res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'public,max-age=600','Content-Encoding':'gzip'}).end(zlib.gzipSync(probe))
    return true
  }
  console.error(await boot(p,state.url))
  const seen=await p.evaluate(()=>[...window.__seen])
  await p.locator('[data-hr-case]').first().tap()
  await p.waitForFunction(()=>window.__seen.has('XMAS_NOVEL_SCRIPT'))
  await p.context().close()
  for(const r of records)r.bytes=Buffer.byteLength(r.text)
  const ordered=records.sort((a,b)=>b.bytes-a.bytes)
  console.error(ordered.slice(0,28).map(({id,bytes,count})=>[id,bytes,count??seen.includes(id)]))
  const ranked=ordered.filter(r=>!r.count&&!seen.includes(r.id)).slice(0,15)
  state.handle=(name,res)=>{
    res.writeHead(200,{'Content-Type':'text/html','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}).end('<!doctype html><body>')
    return true
  }
  const test=await state.page()
  await test.goto(state.url)
  await test.evaluate(()=>{window.XMAS_NOVEL_PAPER_FONT_V='5ae2820a27'})
  for(const group of ranked){
    const snippet=group.text
    delete group.text
    group.runs=await test.evaluate(({snippet,id})=>{
      if(!crossOriginIsolated) throw Error('時刻精度')
      const timings=[]
      for(let i=0;i<12;i++){
        const el=document.createElement('script')
        el.textContent='/*'+i+'*/\n"use strict";{window.t0=performance.now();\n'+snippet+'\nwindow.t1=performance.now(); window.kept='+id+';}'
        window.t1=null
        const before=performance.now()
        document.body.append(el)
        if(!window.t1) throw Error('実行失敗 '+id)
        timings.push([+(window.t0-before).toFixed(3),+(window.t1-window.t0).toFixed(3)])
        el.remove()
      }
      return timings.slice(1)
    },{snippet,id:group.id})
  }
  console.log(JSON.stringify({ranked,seen,called:ordered.filter(i=>i.count).map(i=>[i.id,i.count])},null,2))
})
