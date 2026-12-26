'use strict'
const boot=require('./boot.cjs')
const local=require('./local.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
async function trace(p){
  const session=await p.context().newCDPSession(p)
  const events=[]
  session.on('Tracing.dataCollected',({value})=>events.push(...value.filter(e=>e.name==='EvaluateScript'&&e.args?.data?.url?.includes('game-system.compiled.js'))))
  await session.send('Tracing.start',{categories:'devtools.timeline',transferMode:'ReportEvents'})
  return async()=>{
    const done=new Promise(resolve=>session.once('Tracing.tracingComplete',resolve))
    await session.send('Tracing.end')
    await done
    assert.equal(events.length,1)
    return events[0].dur/1000
  }
}
async function touch(p,selector,ready){
  const target=p.locator(selector).first()
  await target.scrollIntoViewIfNeeded()
  await target.evaluate(e=>e.addEventListener('touchstart',()=>window.__touch=performance.now(),{once:true,passive:true}))
  await target.tap()
  return (await p.waitForFunction(ready=>{
    const el=document.querySelector(ready)
    if(!el?.getBoundingClientRect().height || (ready==='[data-casebook-case]' && !el.querySelector('.mh-cb-state')?.textContent)) return false
    return new Promise(resolve=>requestAnimationFrame(()=>resolve(performance.now()-window.__touch)))
  },ready)).jsonValue()
}
async function open(p){
  const list=await touch(p,'[data-hr-case]','[data-casebook-case]')
  const detail=await touch(p,'[data-casebook-case]','[data-casebook-open]')
  const title=await touch(p,'[data-casebook-open]','[data-xmas-novel-title]')
  return {list,detail,title}
}
async function compare(state){
  const roots=process.argv.slice(2,4).map(r=>path.resolve(r))
  require('./overlay.cjs')(state,...roots)
  const pairs=Number(process.argv[4]||10)
  for(let pair=0;pair<=pairs;pair++){
    for(const version of (pair%2?[0,1]:[1,0])){
      state.version=version
      const page=await state.page()
      const finish=await trace(page)
      const times=await boot(page,state.url)
      const evaluation=await finish()
      const hits=state.hits.filter(s=>s.includes('game-system.compiled.js'))
      assert.equal(hits.length,1)
      const bytes=await page.evaluate(()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('game-system.compiled.js')).map(e=>[e.transferSize,e.encodedBodySize,e.decodedBodySize]))
      const wait=await open(page)
      console.log(JSON.stringify({pair,version,...times,evaluation,...wait,hits:hits.length,bytes,missing:[...new Set(state.missing)]},(k,v)=>typeof v==='number'?+v.toFixed(3):v))
      await page.context().close()
    }
  }
}
if(require.main===module) local(compare)
module.exports={touch,open}
