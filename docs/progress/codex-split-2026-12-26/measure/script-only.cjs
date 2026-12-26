'use strict'
// 本体の測定とは別に、生成済みの台本と既存の進行処理を直接ブラウザで検証する。
const local=require('./local.cjs')
const fs=require('node:fs')
const path=require('node:path')
const zlib=require('node:zlib')
const assert=require('node:assert/strict')
const roots=process.argv.slice(2)
const read=(v,name)=>fs.readFileSync(path.join(roots[v],'monster-hero/src/parts/79-xmas-novel-'+name+'.jsx'),'utf8')
const script=roots.map((_,v)=>read(v,'script'))
const engine=read(0,'engine')
assert.equal(read(1,'engine'),engine)
local(async state=>{
  let version=0
  state.handle=(name,res)=>{
    const js=name.endsWith('.js')
    const body=js?script[version]+'\n'+engine:'<!doctype html><meta charset="utf-8"><script src="test.js?v='+version+'"></script>'
    res.writeHead(200,{'Content-Type':js?'text/javascript':'text/html','Content-Encoding':'gzip','Cache-Control':'public,max-age=600'}).end(zlib.gzipSync(body))
    return true
  }
  const page=await state.page()
  await page.goto(state.url+'?v=0')
  const before=await page.evaluate(()=>{
    const S=XMAS_NOVEL_SCRIPT
    const save=xmasNovelNormalize({cur:xmasNovelFreshCur(S)},S)
    if(!save.cur)throw Error('しおりを作れない')
    localStorage.setItem(XMAS_NOVEL_STORAGE_KEY,JSON.stringify(save))
    return {data:JSON.stringify(S),save}
  })
  version=1
  await page.goto(state.url+'?v=1')
  const getter=()=>page.evaluate(()=>typeof Object.getOwnPropertyDescriptor(XMAS_NOVEL_SCRIPT,'scenes').get==='function')
  assert(await getter())
  await page.context().setOffline(true)
  assert(await page.evaluate(()=>{
    const parse=JSON.parse
    JSON.parse=()=>{throw Error('読込失敗の試験')}
    try{void XMAS_NOVEL_SCRIPT.scenes;return false}
    catch(e){return e.message==='読込失敗の試験'}
    finally{JSON.parse=parse}
  }))
  assert(await getter())
  const after=await page.evaluate(()=>{
    const S=XMAS_NOVEL_SCRIPT
    const save=xmasNovelNormalize(JSON.parse(localStorage.getItem(XMAS_NOVEL_STORAGE_KEY)),S)
    if(!xmasNovelSettle(S,save.cur,save).row) throw Error('再開できない')
    if(S.scenes!==S.scenes)throw Error('二重に作成')
    return {data:JSON.stringify(S),save}
  })
  assert(!await getter())
  assert(before.data===after.data,'台本差異')
  assert.deepEqual(before.save,after.save)
  assert.deepEqual(state.hits.filter(x=>x.includes('test.js')),['/monster-hero/test.js?v=0','/monster-hero/test.js?v=1'])
  console.log('台本単独で旧版から更新、切断、読込失敗、再試行、再開、台本・保存の一致を確認')
})
