'use strict'
const boot=require('./boot.cjs')
const local=require('./local.cjs')
const {open}=require('./compare.cjs')
const assert=require('node:assert/strict')
local(async state=>{
  require('./overlay.cjs')(state,...process.argv.slice(2))
  const p=await state.page()
  p.setDefaultTimeout(12000)
  const pending=()=>p.evaluate(()=>typeof Object.getOwnPropertyDescriptor(XMAS_NOVEL_SCRIPT,'scenes').get==='function')
  await boot(p,state.url)
  const save=await p.evaluate(()=>{
    const S=XMAS_NOVEL_SCRIPT
    const snap=xmasNovelNormalize({cur:xmasNovelFreshCur(S)},S)
    if(!snap.cur)throw Error('しおり')
    const value=JSON.stringify(snap)
    localStorage.setItem(XMAS_NOVEL_STORAGE_KEY,value)
    return value
  })
  state.version=1
  // 同じコンテキスト・同じパス。更新されたHTMLを取得し、本体は版付きURLに任せる。
  await boot(p,state.url+'?updated')
  assert(await pending())
  assert.equal(save,await p.evaluate(()=>localStorage.getItem(XMAS_NOVEL_STORAGE_KEY)))
  console.log('更新直後のホーム、旧保存一致',state.hits.filter(x=>x.includes('compiled.js')))
  await p.context().setOffline(true)
  await p.locator('[data-hr-case]').tap()
  await p.locator('[data-casebook-case]').tap()
  await p.locator('[data-casebook-cover]').waitFor({state:'visible'})
  assert(!await pending())
  await p.locator('[data-casebook-open]').tap()
  const chapter=p.locator('[data-xmas-novel-card="chapter"]')
  await chapter.waitFor()
  assert((await chapter.innerText()).includes('届いたゲーム'))
  await chapter.tap()
  await chapter.waitFor({state:'detached'})
  await p.locator('.mh-nv-text, [data-xmas-novel-card]').first().waitFor()
  assert.equal(await p.locator('[data-screen-error]').count(),0)
  console.log('切断のまま続きからを開き、序章の次の表示を確認')
  await p.context().close()

  const q=await state.page()
  q.setDefaultTimeout(12000)
  await boot(q,state.url)
  await q.evaluate(()=>{
    const normal=JSON.parse
    window.__blocked=0
    window.__restore=()=>{JSON.parse=normal}
    JSON.parse=function(text,...args){
      if(typeof text==='string'&&text.length>800000&&text.startsWith('[{"id":')){
        window.__blocked++
        throw Error('台本読込失敗の試験')
      }
      return normal.call(this,text,...args)
    }
  })
  await q.locator('[data-hr-case]').tap()
  await q.locator('[data-screen-error] button').first().waitFor()
  const blocked=await q.evaluate(()=>window.__blocked)
  assert(blocked>0)
  console.log('読込失敗を捕捉',blocked)
  await q.getByRole('button',{name:'ホームへ戻る',exact:true}).first().tap()
  await q.waitForFunction(boot.homeReady)
  assert(await q.evaluate(()=>localStorage.getItem('mh_xmas_novel_v1')===null))
  await q.evaluate(()=>window.__restore())
  await open(q)
  console.log('ホームに復帰、未読のまま、再試行で表紙まで成功')
})
