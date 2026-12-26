'use strict'
const boot=require('./boot.cjs')
const local=require('./local.cjs')
const {touch}=require('./compare.cjs')
const crypto=require('node:crypto')
local(async state=>{
  require('./overlay.cjs')(state,...process.argv.slice(2))
  const records=[]
  for(const version of [0,1]){
    state.version=version
    const p=await state.page()
    await p.clock.setFixedTime(new Date('2026-12-26T12:00:00+09:00'))
    await p.addInitScript(()=>{
      let n=123
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
    })
    const snap=async (name)=>{
      await p.waitForTimeout(850)
      await p.evaluate(()=>document.fonts.ready)
      const png=await p.screenshot({animations:'disabled'})
      const digest=crypto.createHash('sha256').update(png).digest('hex')
      const content=await p.evaluate(()=>({text:document.body.innerText,images:Array.from(document.images,i=>i.getAttribute('src')),errors:document.querySelectorAll('[data-screen-error]').length}))
      records.push({name,version,digest,content:crypto.createHash('sha256').update(JSON.stringify(content)).digest('hex'),errors:content.errors})
    }
    await boot(p,state.url)
    await snap('ホーム')
    await touch(p,'[data-hr-case]','[data-casebook-case]')
    await snap('一覧')
    await touch(p,'[data-casebook-case]','[data-casebook-open]')
    await snap('事件の詳細')
    await touch(p,'[data-casebook-open]','[data-xmas-novel-title]')
    await snap('表紙')
    await p.context().close()
  }
  console.log(JSON.stringify(records,null,2))
})
