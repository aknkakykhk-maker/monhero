'use strict'
// GAME=元のリポジトリ SRC=差分を当てた作業コピー node shots.cjs
// ローカルの画面検証専用。生成物の書き出し・送信はしない。
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {serve,session,boot,home}=require('./bench.cjs')
const {chromium,webkit}=require('playwright')
const babel=require('@babel/core')
const root=path.resolve(process.env.GAME,'monster-hero')
const src=path.resolve(process.env.SRC||'.','monster-hero')
const read=(name)=>fs.readFileSync(name,'utf8')
const shots='shots'
const items=[
 ['mua-bunny-ears',1,'N','aid'], ['kiki_ribbon_r',3,'R','cheer'], ['soland-tablet',4,'U','reboot'],
 ['soracido-tablet',2,'R','copy'], ['kyuko-boombox',5,'L','guard'], ['erubin-oil',6,'R','watch']
]
function overrides(){
 let compiled=read(root+'/game-system.compiled.js')
 const override={}
 for(const part of ['39-beat-gear-common','39-beat-quest-turn','39-beat-quest-battle','39-beat-quest-gear-ui','80-screen-rhythm-quest']){
  let chunk=read(root+'/game/'+part+'.js').trim()
  if(part==='39-beat-gear-common')chunk=chunk.split('const BEAT_QUEST_WEAPONS_KEY =')[0].trim()
  const at=compiled.indexOf(chunk)
  assert(at>=0&&at===compiled.lastIndexOf(chunk),part)
  const jsx=read(src+'/src/parts/'+part+'.jsx')
  const js=babel.transformSync(jsx,{presets:[[require('@babel/preset-react'),{runtime:'classic'}]],babelrc:false,configFile:false,comments:false,sourceType:'script'}).code
  compiled=compiled.slice(0,at)+js+compiled.slice(at+chunk.length)
 }
 const folder='images/beat-quest-assistant-gear/'
 for(const file of fs.readdirSync(src+'/'+folder))override[folder+file]=fs.readFileSync(src+'/'+folder+file)
 override['game-system.compiled.js']=compiled
 return override
}
const init=read(path.join(process.env.GAME,'tools/mode/beat-quest-gear-detail-shots.js')).split('const INIT = ')[1].split('// 見本の持ち物')[0]
async function check(browser,site,width){
 const {page:p,errors,close}=await session(browser,site,width)
 p.on('pageerror',e=>console.error('JS',String(e.stack).slice(0,390)))
 await p.addInitScript('(()=>{const init='+init+'\ninit();})();')
 const click=async s=>{await p.locator(s).first().waitFor({timeout:9000});await p.locator(s).first().evaluate(b=>b.click());await p.waitForTimeout(250)}
 try{
  await boot(p,site)
  const data=await p.evaluate(async rows=>{
   const items=rows.map(([base,armorTier,rarity],i)=>({base,armorTier,rarity,from:'quest',uid:'bqa-demo'+i,plus:0,star:1}))
   const plan=beatGearArmorPlan({gear:{items,mats:{shard:0,stone:0}},loadout:{quest:{},dungeon:{}},codex:{seen:{}}},BEAT_GEAR_ARMOR_EMPTY,'shot-123')
   localStorage.setItem('mh_beat_quest_bag_v2',JSON.stringify(plan.gear))
   localStorage.setItem(BEAT_QUEST_ARMOR_META_KEY,JSON.stringify(plan.final))
   localStorage.setItem('mh_beat_quest_bag_loadout_v2',JSON.stringify({quest:{},dungeon:{}}))
   localStorage.setItem('mh_beat_quest_bag_book_v2',JSON.stringify({seen:{}}))
   const art=rows.flatMap(([base])=>Array.from({length:10},(_,i)=>bqgArmorArt(base,i+1)).filter(Boolean))
   for(const src of art){const im=new Image();im.src=src;await im.decode();if(!im.naturalWidth)throw Error(src)}
   const drops=items.map(x=>beatQuestResultDropInfo(x.base,x,false,true))
   const old=beatQuestResultDropInfo(items[1].base,items[1])
   return {release:BEAT_QUEST_RELEASE,allow:beatQuestArmorNewDropsOn(),art:new Set(art).size,ids:drops.map(x=>x.assist?.id),
    cheer:drops[1].fx.atk||0,old:old.fx.atk,stamp:plan.final.current.items.length}
  },items)
  assert.deepEqual(data,{release:false,allow:false,art:50,ids:items.map(x=>x[3]),cheer:0,old:.05,stamp:6})
  await boot(p,site);await home(p)
  await click('[data-home-fac="rhythm"]')
  await click('[data-rhythm-mode-hub]'); await click('[data-rhythm-hub-quest]')
  await click('[data-beat-quest-gear-open]'); await click('[data-beat-quest-gear-inv-open]')
  for(const [i,[base,rank,rarity,id]] of items.entries()){
   await click('[data-beat-quest-gear-uid="bqa-demo'+i+'"]')
   const dialog=p.locator('[data-beat-quest-gear-detail="'+base+'"]')
   const section=dialog.locator('[data-beat-quest-assist-effect="'+id+'"]')
   await section.waitFor({timeout:3000})
   await section.scrollIntoViewIfNeeded()
   await p.waitForTimeout(120)
   const details=await section.evaluate(e=>{
    const r=e.getBoundingClientRect()
    const im=e.closest('[data-beat-quest-gear-detail]').querySelector('img.wart')
    return {name:e.querySelector('b').textContent,left:r.left,right:r.right,top:r.top,bottom:r.bottom,overflow:e.scrollWidth-e.clientWidth,img:im?.naturalWidth,src:im?.getAttribute('src')}
   })
   console.log(width,id,JSON.stringify(details))
   assert(details.left>=-1 && details.right<=width+1 && details.overflow<=1 && details.img>0)
   assert(details.top>=0 && details.bottom<=p.viewportSize().height+1)
   await p.screenshot({path:shots+'/'+id+'-'+width+'.png'})
   await dialog.getByText('閉じる',{exact:true}).first().evaluate(b=>b.click())
   await dialog.waitFor({state:'hidden'})
  }
  assert.deepEqual(errors,[])
 }catch(e){
  console.error((await p.locator('body').innerText()).slice(-420),errors.slice(0,4))
  await p.screenshot({path:'fail.png'});throw e
 }finally{await close()}
}
;(async()=>{
 fs.mkdirSync(shots,{recursive:true})
 const site=await serve({root,override:overrides()})
 let browser
 try{
  browser=process.env.WK?await webkit.launch({executablePath:process.env.WK}):await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
  for(const w of (process.env.WIDTHS||'390,844,320').split(',').map(Number))await check(browser,site,w)
  console.log('ok',browser.version())
 }finally{if(browser)await browser.close();site.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
