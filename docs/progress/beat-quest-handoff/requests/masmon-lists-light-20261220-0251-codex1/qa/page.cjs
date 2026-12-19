'use strict'
const { chromium }=require(process.env.QA_ROOT+'/tools/node_modules/playwright')
const fs=require('node:fs'), path=require('node:path')
const root=process.env.QA_ROOT
const seed=require(path.join(root,'tools/boot/quiet-boot-seed'))
const seenSeed=seed
const origin='http://127.0.0.1:17961'
const base=origin+'/monster-hero/index.html'
async function contextFor(browser,w,h,dpr=1){
  return browser.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true,deviceScaleFactor:dpr,locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'})
}
async function prepare(context,options={}){
 const page=await context.newPage()
 page.setDefaultTimeout(38000)
 const stats={api:0,writes:0,foreign:0,escaped:0,errors:[],miss:[],failed:[],assets:[]}
 page.on('pageerror',e=>stats.errors.push(e.message))
 await context.route('**/*',async r=>{
  const req=r.request(),url=new URL(req.url())
  try{
   if(url.origin!==origin){
     if(url.hostname.endsWith('.supabase.co')||url.pathname.includes('/rest/v1/')){
       stats.api++
       if(!['GET','HEAD','OPTIONS'].includes(req.method()))stats.writes++
       const custom=options.api?await options.api(url,req):null
       return await r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Content-Range':'*/0'},body:JSON.stringify(custom||[])})
     }
     stats.foreign++;(stats.hosts ||= []).push(url.hostname)
     return await r.abort()
   }
   const full=path.resolve(root,'.'+decodeURIComponent(url.pathname))
   if(!full.startsWith(root+'/monster-hero/')) return await r.fulfill({status:403,body:''})
   if(options.override&&await options.override(r,url,full))return
   if(!fs.existsSync(full)||!fs.statSync(full).isFile()){
    stats.miss.push(url.pathname)
    return await r.fulfill({status:404,body:''})
   }
   if(options.file)await options.file(url,full)
   return await r.fulfill({path:full,status:200})
  }catch(e){
   if(!/closed|aborted|disposed/.test(e.message))stats.failed.push(String(e).slice(0,130))
   await r.abort().catch(()=>{})
  }
 })
 await page.addInitScript(()=>{
  const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
  put('mh_breeder_name','モンヒロ太郎');put('mh_breeder_icon','🐣')
  for(const k of ['onboarded','tutorial_seen_v1','battle_tutorial_seen_v1','battle_tutorial_guide_shown_v1','masu_migrated','inherited_unique_level_compensation_v1','first_battle_done_v1','rhythm_tutorial_seen_v1'])put('mh_'+k,true)
  put('mh_inherited_unique_level_compensation_pending_v1',false)
  put('mh_rhythm_event_points_v1',9500)
 })
 for(const fn of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript((fn==='updateNoticeSeed'?seenSeed:seed)[fn]())
 return {page,stats}
}
async function boot(page){
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:120000})
 const button=name=>page.getByRole('button',{name,exact:true})
 await button('TAP TO START').click({timeout:75000})
 await button('トップ画面へ進む').click()
 await button('モンヒロバトル').waitFor()
 await page.waitForTimeout(550)
 for(let i=0;i<8;i++){
   const top=page.getByRole('button',{name:/受け取る|閉じる|(?:始|はじ)める|OK/}).first()
   if(!await top.isVisible())break
   await top.dispatchEvent('click');await page.waitForTimeout(250)
 }
 await page.waitForTimeout(400)
}
async function launch(){
 return chromium.launch({headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-default-apps','--no-first-run']})
}
module.exports={chromium,launch,contextFor,prepare,boot,base,root,origin}
