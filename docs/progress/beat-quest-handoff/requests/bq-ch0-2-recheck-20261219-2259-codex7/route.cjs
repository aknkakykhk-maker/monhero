'use strict'
// GAME=現行のルート node route.cjs
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),{serve,session,boot,home}=require('./bench.cjs')
const init=fs.readFileSync(process.env.GAME+'/tools/mode/beat-quest-gear-detail-shots.js','utf8').split('const INIT = ')[1].split('// 見本の持ち物')[0]
async function check(browser,site,width){
 const {page:p,errors,close}=await session(browser,site,width)
 const dir='route/'+width;fs.mkdirSync(dir,{recursive:true})
 const shot=async name=>p.screenshot({path:dir+'/'+name+'.png'})
 try{
  await p.addInitScript(()=>{window.__mhBeatQuestAllChapters=true})
  await p.addInitScript('(()=>{const seed='+init+'\nseed()})();')
  await boot(p,site);await home(p)
  for(const s of ['[data-home-fac="rhythm"]','[data-rhythm-mode-hub]','[data-rhythm-hub-quest]']){
   await p.waitForSelector(s);await p.locator(s).first().evaluate(b=>b.click());await p.waitForTimeout(300)
  }
  await p.waitForSelector('[data-beat-quest-story-open]')
  const data=await p.evaluate(()=>{
   const episodes=Array.from({length:20},(_,i)=>{
    const no=i+1
    return ['start','end'].map(kind=>{const a=beatQuestLiveStoryOf(beatQuestStoryIdOf(no,kind));return [a.id,a.title,a.script.length]})
   })
   const pre=beatQuestLiveStoryOf(BEAT_QUEST_STORY_PROLOGUE_ID)
   beatQuestPlayStory(pre.id,null)
   return {release:BEAT_QUEST_RELEASE,episodes,prologue:pre.script.filter(x=>x.bandBig).map(x=>x.fxText),rows:[]}
  })
  assert.equal(data.release,false);assert(data.prologue.some(x=>x.includes('第0章')))
  for(const [i,ep] of data.episodes.entries()) for(const row of ep){
    assert(row[2]>0&&row[1].includes('第'+(i<10?1:2)+'章 第'+(i%10+1)+'話'))
  }
  async function story(name){
   const event=p.locator('[data-event-story]')
   await event.waitFor({timeout:7000})
   if(name==='prologue'){
    for(let i=0;i<150 && !(await event.innerText()).includes('第0章');i++){
     await p.waitForTimeout(145)
     if((await event.innerText()).includes('第0章'))break
     await event.locator('button').filter({hasText:/^次へ/}).first().evaluate(b=>b.click())
    }
   }
   await p.waitForTimeout(690);await shot(name)
   console.log(width,name,(await event.innerText()).replace(/\n/g,' ').slice(0,60))
   if(name==='prologue')assert((await event.innerText()).includes('第0章'))
   await event.locator('button').filter({hasText:/スキップ|とばす/}).first().click()
   await event.waitFor({state:'hidden',timeout:4000})
  }
  await story('prologue')
  for(let no=1;no<=20;no++){
   const ok=await p.evaluate(no=>BEAT_QUEST_STORE.update(s=>{
    const party=beatQuestFieldParty(s.party,s.starter),boss=beatQuestStoryBossOf(no),tier=2,seed=42
    const foes=beatQuestRunPlan({party,boss,seed})
    const battle=beatQuestTurnStart({party,boss:foes[2],tier,equip:beatQuestEquipOf(s,true),progression:true})
    battle.run={foes,step:2,exp:0,bossDealt:0,ended:false,gained:0,seed,story:no,ch:Math.ceil(no/10),firstClear:true,got:['plain_charm','flick_wing']}
    battle.over='win';battle.dealt=battle.foe.hpMax;battle.foe.hp=0
    const settled=beatQuestRunSettle(battle)
    return {battle:settled,last:{won:true,dealt:settled.dealt,newBest:false,exp:settled.run.exp,story:no}}
   }),no)
   assert(ok)
   const title=p.locator('[data-beat-quest-result-title] b')
   await title.waitFor({timeout:5000})
   await p.waitForFunction(i=>document.querySelector('[data-beat-quest-result-title] b')?.textContent==='第'+i+'話 クリア!',(no-1)%10+1,{timeout:4000})
   await p.waitForTimeout([10,11,20].includes(no)?2900:75)
   const row=await p.evaluate(no=>{
    const group=document.querySelector('[data-beat-quest-result-drops]')
    const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}
    const cards=[...group.querySelectorAll('[data-beat-quest-result-drop]')].map(el=>({id:el.getAttribute('data-beat-quest-result-drop'),taken:el.disabled,box:rect(el)})).sort((a,b)=>a.box[1]-b.box[1]||a.box[0]-b.box[0])
    return {no,title:document.querySelector('[data-beat-quest-result-title]').innerText.replace(/\n/g,' '),cards}
   },no)
   data.rows.push(row)
   fs.writeFileSync(dir+'/check.json',JSON.stringify(data,null,1)+'\n')
   assert.equal(row.cards.length,5);assert.deepEqual(row.cards.map(x=>x.taken),[false,false,false,true,true])
   if([10,11,20].includes(no)){
    await shot('result'+no)
    if(no===20)for(const [i,c] of row.cards.slice(0,3).entries()){
     await p.locator('[data-beat-quest-result-drop="'+c.id+'"]:not(:disabled)').first().click({timeout:4000})
     await p.waitForSelector('[data-beat-quest-drop-detail]')
     await p.locator('[data-beat-quest-drop-back]').click({timeout:4000})
     await p.waitForSelector('[data-beat-quest-drop-detail]',{state:'hidden'})
    }
   }
  }
  await p.locator('[data-beat-quest-result-skip]').click()
  await p.locator('[data-beat-quest-close]').click()
  await story('ending')
  await p.waitForSelector('[data-beat-quest-map]')
  assert.deepEqual(errors,[])
  console.log('OK',width,'20話の見出し、取得済み2・候補3、章末3枚の詳細、終幕')
 }catch(e){await shot('error');console.error(width,(await p.locator('body').innerText()).slice(-250),errors.slice(0,2));throw e}finally{await close()}
}
;(async()=>{
 const site=await serve({})
 let browser
 try{browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
 const results=await Promise.allSettled((process.env.WIDTHS||'320,390,844').split(',').map(w=>check(browser,site,+w)))
 for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
 }finally{if(browser)await browser.close();site.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
