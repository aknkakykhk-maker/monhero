'use strict'
// 2版とも正規のビルドを使用。OLD は元の作業ツリー、GAME は保存案を適用・ビルドした別の作業ツリー。
// 127.0.0.1 の使い捨てブラウザーで、同じ架空の保存を使い、配信元のディレクトリだけを切り替える。
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {serve,session,boot,home}=require('./bench.cjs')
const {chromium,webkit}=require('playwright')
const root=path.resolve(process.env.GAME,'monster-hero')
const read=(name)=>fs.readFileSync(name,'utf8')
const shots='shots'
const items=[
 ['mua-bunny-ears',1,'N','aid'], ['kiki_ribbon_r',3,'R','cheer'], ['soland-tablet',4,'U','reboot'],
 ['soracido-tablet',2,'R','copy'], ['kyuko-boombox',5,'L','guard'], ['erubin-oil',6,'R','watch']
]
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
   await BEAT_QUEST_STORE.load()
   const ok=await BEAT_QUEST_STORE.update(s=>({gear:beatQuestNormalizeGear({items}),mats:{...s.mats,shard:31},codex:{got:Object.fromEntries(items.map(it=>[it.base,2]))}}))
   if(!ok)throw Error('試作で保存失敗')
   const saved=k=>JSON.parse(localStorage.getItem('mh_beat_quest_bag_'+k))
   const stamp=saved('armor_v2').current.items.length+saved('assist_v1').current.items.length
   const art=rows.flatMap(([base])=>Array.from({length:10},(_,i)=>bqgArmorArt(base,i+1)).filter(Boolean))
   for(const src of art){const im=new Image();im.src=src;await im.decode();if(!im.naturalWidth)throw Error(src)}
   const drops=items.map(x=>beatQuestResultDropInfo(x.base,x,false,true))
   const old=beatQuestResultDropInfo(items[1].base,items[1])
   return {release:BEAT_QUEST_RELEASE,allow:beatQuestArmorNewDropsOn(),art:new Set(art).size,ids:drops.map(x=>x.assist?.id),
    cheer:drops[1].fx.atk||0,old:old.fx.atk,stamp}
  },items)
  assert.deepEqual(data,{release:false,allow:false,art:50,ids:items.map(x=>x[3]),cheer:0,old:.05,stamp:6})
  process.env.CHECK_OLD='1'
  await boot(p,site)
  const old=await p.evaluate(async()=>{
    await BEAT_QUEST_STORE.load()
    const ok=await BEAT_QUEST_STORE.update(s=>({mats:{...s.mats,shard:s.mats.shard+1}}))
    const s=BEAT_QUEST_STORE.get()
    return {ok,release:BEAT_QUEST_RELEASE,allow:beatQuestArmorNewDropsOn(),known:!!BEAT_QUEST_GEAR_BY_ID['soland-tablet'],state:BEAT_QUEST_GEAR_BAG.armorState(),items:s.gear.items.map(it=>it.uid),mats:s.mats.shard}
  })
  assert.deepEqual(old,{ok:true,release:false,allow:false,known:false,state:'ok',items:['bqa-demo1'],mats:32})
  delete process.env.CHECK_OLD
  await boot(p,site)
  const back=await p.evaluate(async()=>{
    await BEAT_QUEST_STORE.load()
    const s=BEAT_QUEST_STORE.get()
    return {state:BEAT_QUEST_GEAR_BAG.armorState(),items:s.gear.items.map(it=>[it.uid,it.base,it.armorTier,it.rarity,s.codex.got[it.base]]),mats:s.mats.shard}
  })
  assert.deepEqual(back,{state:'ok',items:items.map(([base,rank,r],i)=>['bqa-demo'+i,base,rank,r,2]),mats:32})
  console.log(width,'PASS 試作6品 → 旧版1品、素材31→32 → 試作6品・図鑑各2・素材32、両版とも公開・配布OFF')
  await home(p)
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
 const site=await serve({root})
 let browser
 try{
  browser=process.env.WK?await webkit.launch({executablePath:process.env.WK}):await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'})
  for(const w of (process.env.WIDTHS||'390,844,320').split(',').map(Number))await check(browser,site,w)
  console.log('ok',browser.version())
 }finally{if(browser)await browser.close();site.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
