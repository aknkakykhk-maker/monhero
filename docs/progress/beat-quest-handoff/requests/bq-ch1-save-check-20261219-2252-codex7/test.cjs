'use strict'
// GAME=現行のルート node test.cjs <試作ルート または main> <失敗予定数> <出力名> [幅]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{serve,session,boot,home}=require('./bench.cjs')
const [source,failCount,tag,w='390']=process.argv.slice(2)
const read=file=>fs.readFileSync(file,'utf8'),game=process.env.GAME,root=game+'/monster-hero'
const init=read(game+'/tools/mode/beat-quest-gear-detail-shots.js').split('const INIT = ')[1].split('// 見本の持ち物')[0]
const override={}
if(source!=='main'){
 const part='80-screen-rhythm-quest',whole=read(root+'/game-system.compiled.js')
 const chunk=read(root+'/game/'+part+'.js').trim(),at=whole.indexOf(chunk)
 assert(at>=0&&at===whole.lastIndexOf(chunk))
 const js=require('@babel/core').transformSync(read(path.resolve(source,'monster-hero/src/parts/'+part+'.jsx')),{presets:[[require('@babel/preset-react'),{runtime:'classic'}]],babelrc:false,configFile:false,comments:false,sourceType:'script'}).code
 override['game-system.compiled.js']=whole.slice(0,at)+js+whole.slice(at+chunk.length)
}
async function run(browser,site){
 const {page:p,errors,close}=await session(browser,site,+w)
 const rows=[]
 fs.mkdirSync(tag,{recursive:true})
 const shot=async name=>p.screenshot({path:tag+'/'+name+'.png'})
 const click=async selector=>{
  const b=p.locator(selector).first()
  await b.waitFor({timeout:11000});await b.click({timeout:8000});await p.waitForTimeout(180)
 }
 const enter=async()=>{
   await boot(p,site);await home(p)
   for(const s of ['[data-home-fac="rhythm"]','[data-rhythm-mode-hub]','[data-rhythm-hub-quest]']){
    await p.waitForSelector(s);await p.locator(s).first().evaluate(b=>b.click());await p.waitForTimeout(300)
   }
   await p.waitForSelector('[data-beat-quest-story-open]')
 }
 const snapshot=async name=>{
  const row=await p.evaluate(name=>{
   const read=k=>JSON.parse(localStorage.getItem('mh_beat_quest_'+k)||'null')
   const flag=n=>{const el=document.querySelector('[data-beat-quest-story-ep="'+n+'"]');return el?[el.hasAttribute('data-open'),el.hasAttribute('data-done')]:null}
   const s=BEAT_QUEST_STORE.get()
   return {name,release:BEAT_QUEST_RELEASE,attempts:window.writes||[],cleared:read('story_v2').cleared,
    exp:read('party_v2').members.map(x=>x.exp),bag:read('bag_v2')?.items.map(x=>x.base)||[],book:read('bag_book_v2')?.seen||{},
    rank:read('rank_v1'),ep5:flag(5),ep6:flag(6),win:s.last?.won,story:s.battle?.run?.story,playing:!!document.querySelector('[data-beat-quest-battle]'),
    coach:document.querySelector('[data-bq-ch1-unlock]')?.getAttribute('aria-label')||null,warning:(document.body.innerText.match(/[^\n]*(?:保存|書き込|記録でき)[^\n]*/g)||[]).filter(x=>!/再読み込み/.test(x))}
  },name)
  rows.push(row);fs.writeFileSync(tag+'/run.json',JSON.stringify(rows,null,2)+'\n')
  assert.equal(row.release,false);console.log(name,row.attempts,row.exp,row.bag,row.ep6,row.warning)
  return row
 }
 const win=async count=>{
   const step=await p.evaluate(async count=>{
    window.writes=[]
    let left=count
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(key,value){
     if(key===BEAT_QUEST_STORY_KEY&&JSON.parse(value).cleared.includes(5)){
      if(left>0){left--;window.writes.push('fail');throw new DOMException('test','QuotaExceededError')}
      window.writes.push('ok')
     }
     return set.call(this,key,value)
    }
    // 最後の敵への勝利を入力。経験値・候補抽選・受取・進行の書込は本体に任せる。
    const ok=await BEAT_QUEST_STORE.update(s=>{
     const party=beatQuestFieldParty(s.party,s.starter),boss=beatQuestStoryBossOf(5),tier=2,seed=42
     const foes=beatQuestRunPlan({party,boss,seed})
     const battle=beatQuestTurnStart({party,boss:foes[2],tier,equip:beatQuestEquipOf(s,true),progression:true})
     battle.run={foes,step:2,exp:0,bossDealt:0,ended:false,gained:0,seed,story:5,ch:1,firstClear:true}
     battle.over='win';battle.dealt=battle.foe.hpMax;battle.foe.hp=0
     return beatQuestTurnResolve(s,beatQuestRunSettle(battle))
    })
    if(!ok)throw Error('決着が保存されなかった')
    beatQuestTurnAfter()
    return BEAT_QUEST_STORE.get().last.exp
   },count)
   await p.waitForSelector('[data-beat-quest-result-title]')
   await p.waitForTimeout(1700)
   return step
 }
 const take=async()=>{
   await click('[data-beat-quest-result-drop]:not([data-beat-quest-result-drop^="w:"])')
   await click('[data-beat-quest-drop-confirm]')
   await p.waitForSelector('[data-beat-quest-close]')
   await p.waitForTimeout(280)
 }
 async function end(){
   if(await p.locator('[data-bq-ch1-unlock]').count())await click('[data-bq-ch1-unlock] .mh-msheet-ft button')
   await click('[data-beat-quest-close]')
   await p.waitForSelector('[data-event-story="bq_ch1_ep5_end"]',{timeout:5000})
   await p.waitForTimeout(480)
   await shot('ending')
   const skip=p.locator('[data-event-story] button').filter({hasText:/スキップ|とばす|飛ばす/}).first()
   if(await skip.count()){await skip.click();await p.waitForTimeout(220)}
   for(let i=0;i<30&&await p.locator('[data-event-story]').count();i++){
    const bs=p.locator('[data-event-story] button:visible')
    const labels=await bs.allInnerTexts()
    const j=labels.findIndex(t=>/^(次へ|次|すすむ|進む|おわり|終わる|閉じる|はい|スキップする|物語を飛ばす|▶)/.test(t.trim()))
    if(j<0)throw Error(JSON.stringify(labels))
    await bs.nth(j).click();await p.waitForTimeout(170)
   }
   await p.waitForSelector('[data-event-story]',{state:'hidden'})
   await p.waitForSelector('[data-beat-quest-story-ep="6"]');await p.waitForTimeout(300)
 }
 try{
  p.on('pageerror',e=>console.error('page',e.message))
  await p.addInitScript('(()=>{const seed='+init+'\nseed();if(!sessionStorage.getItem("ready")){localStorage.setItem("mh_beat_quest_story_v2",JSON.stringify({v:1,started:[1,2,3,4,5],cleared:[1,2,3,4]}));sessionStorage.setItem("ready","1");}})();')
  await enter()
  const before=await snapshot('before'),amount=await win(+failCount)
  const result=await snapshot('result');await shot('result')
  assert(amount>0);assert.deepEqual(result.exp,before.exp.map(x=>x+amount))
  await take()
  const taken=await snapshot('taken');await shot('taken')
  assert.equal(taken.bag.length,1)
  await end()
  const map=await snapshot('map');await shot('map')
  await enter();await click('[data-beat-quest-story-open]')
  await p.waitForSelector('[data-beat-quest-story-ep="6"]')
  await p.waitForTimeout(400)
  const reload=await snapshot('reload');await shot('reload')
  const want=(source==='main'?+failCount===0:+failCount<2)
  for(const x of [map,reload]){
   assert.equal(x.cleared.includes(5),want);assert.equal(x.ep5[1],want);assert.equal(x.ep6[0],want)
   for(const k of ['bag','exp','book','rank'])assert.deepEqual(x[k],taken[k])
  }
  assert.deepEqual(result.attempts,want?[...Array(+failCount).fill('fail'),'ok']:Array(source==='main'?1:2).fill('fail'))
  const warned=source!=='main'&&+failCount===2&&process.env.NOTICE==='1'
  assert.equal(!!taken.coach,!warned)
  for(const r of [result,taken,map])assert.equal(r.warning.some(x=>x.includes('進行を保存できませんでした')),warned)
  assert.deepEqual(reload.warning,[])
  if(!want){
   if(!(await p.locator('[data-beat-quest-story-ep="5"][aria-pressed=true]').count()))await click('[data-beat-quest-story-ep="5"]'); await click('[data-beat-quest-map-go]')
   await p.waitForSelector('[data-beat-quest-battle]',{timeout:6000})
   const restart=await snapshot('restart')
   assert.equal(restart.story,5);assert(restart.playing);assert.deepEqual(restart.exp,taken.exp)
   const again=await win(0)
   const recovered=await snapshot('recovered');await shot('recovered')
   assert.deepEqual(recovered.warning,[]);assert(recovered.cleared.includes(5));assert.deepEqual(recovered.attempts,['ok'])
   assert.deepEqual(recovered.exp,taken.exp.map(x=>x+again));assert.deepEqual(recovered.bag,taken.bag)
  }
  assert.deepEqual(errors,[])
  console.log('OK',tag)
 }catch(e){
   await shot('error');console.log((await p.locator('body').innerText()).slice(-430),errors.slice(0,3));throw e
 }finally{await close()}
}
;(async()=>{
 const site=await serve({root,override})
 let browser
 try{browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});await run(browser,site)}
 finally{if(browser)await browser.close();site.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
