'use strict'
const fs=require('node:fs'), http=require('node:http'), path=require('node:path')
const {webkit}=require('playwright')
const GAME=process.env.GAME || process.cwd()
const seeds=require(path.resolve(GAME,'tools/boot/quiet-boot-seed'))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css','.mp3':'audio/mpeg','.ogg':'audio/ogg','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2','.mp4':'video/mp4'}
async function serve({root=path.join(GAME,'monster-hero'),override={},transform,onRequest}={}){
  root=path.resolve(root)
  const server=http.createServer((req,res)=>{
    const error=(status=404)=>{res.writeHead(status);res.end()}
    try{
      const url=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
      if(!url.startsWith('/monster-hero/'))return error()
      const rel=url.slice('/monster-hero/'.length)||'index.html'
      const f=path.resolve(root,rel)
      if(!f.startsWith(root+path.sep))return error(403)
      if(onRequest)onRequest(rel,req,res)
      const exists=Object.hasOwn(override,rel)
      if(!exists&&(!fs.existsSync(f)||!fs.statSync(f).isFile()))return error()
      let bytes=exists?Buffer.from(override[rel]):null
      if(transform&&/\.(html|js|css)$/.test(rel))bytes=Buffer.from(transform(rel,(bytes||fs.readFileSync(f)).toString('utf8')))
      const n=bytes?bytes.length:fs.statSync(f).size
      const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
      let start=0,end=n-1
      if(range){
        start=+range[1];if(range[2])end=Math.min(end,+range[2])
        if(start>end)return error(416)
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+n)
      }
      res.writeHead(range?206:200,{'Content-Type':mime[path.extname(f).toLowerCase()]||'application/octet-stream','Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-store'})
      if(req.method==='HEAD'||!n)return res.end()
      if(bytes)return res.end(bytes.subarray(start,end+1))
      const stream=fs.createReadStream(f,{start,end})
      stream.on('error',()=>res.destroy());res.once('close',()=>stream.destroy());stream.pipe(res)
    }catch(e){console.error(e);if(!res.headersSent)error(500);else res.destroy()}
  })
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
  let origin='http://127.0.0.1:'+server.address().port
  return {origin,url:origin+'/monster-hero/index.html',server,close(){server.close();server.closeAllConnections()}}
}
const launch=()=>webkit.launch({executablePath:webkit.executablePath()})
async function session(browser,site,width=390,options={}){
 const context=await browser.newContext({viewport:{width,height:width===844?390:width===320?568:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo',...options})
 await context.route(/^https?:/,route=>new URL(route.request().url()).origin===site.origin?route.continue():route.fulfill({json:[]}))
 await context.routeWebSocket(/.*/,ws=>ws.close())
 const page=await context.newPage()
 page.setDefaultTimeout(12000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const k of ['quietBootSeed','loginBonusDoneSeed','updateNoticeSeed'])await page.addInitScript(seeds[k]())
 await page.addInitScript(()=>{
   const put=(s,v)=>localStorage.setItem('mh_'+s,JSON.stringify(v))
   for(const s of ['onboarded','tutorial_seen_v1','battle_tutorial_seen_v1','inherited_unique_level_compensation_v1','first_battle_done_v1','rhythm_tutorial_seen_v1','quick_rhythm_intro_seen_v1','quick_rhythm_bg_seen_v1','rhythm_six_lane_seen_v1','rhythm_look_intro_seen_v1','assistant_life_item_intro_v1','assistant_life_guide_seen_v1'])put(s,true)
   put('breeder_name','検査');put('breeder_icon','Mocchi');put('monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi'])
   put('battle_tutorial_more_v1',{offered:true,done:true})
 })
 return {context,page,errors,close:()=>context.close()}
}
const tap=(p,s)=>p.locator(s).first().tap()
const wait=(p,s)=>p.locator(s).first().waitFor({state:'visible'})
async function boot(p,site){
 await p.goto(site.url,{waitUntil:'domcontentloaded',timeout:60000})
 await p.locator('.mhb-start, .mh-title-start, .mh-home-player').first().waitFor({timeout:50000})
}
async function home(p){
 if(await p.locator('.mhb-start').count())await tap(p,'.mhb-start')
 await wait(p,'.mh-title-start, .mh-home-player')
 if(await p.locator('.mh-title-start').count())await tap(p,'.mh-title-start')
 await wait(p,'.mh-home-player')
}
const screens={dex:'[data-dex-list]',gallery:'[data-rhythm-song-art-modal]',room:'[data-assistant-life-roomview]'}
async function before(p,name){
 if(name==='dex')await tap(p,'[data-home-fac="management"]')
 else if(name==='gallery'){
   await tap(p,'[data-home-fac="rhythm"]')
   await tap(p,'[data-rhythm-mode-solo]')
 }else if(name==='room'){
   await tap(p,'[data-home-fac="life"]')
   await wait(p,'[data-assistant-life-screen]')
   await p.locator('[data-assistant-life-intro]').waitFor({state:'detached'})
 }else throw Error('unknown screen '+name)
 await wait(p,buttons[name])
}
const buttons={dex:'[aria-label="モンスター図鑑"]',gallery:'[data-rhythm-song-art-zoom]',room:'[data-assistant-life-room="mua"]'}
async function open(p,name){await tap(p,buttons[name]);await wait(p,screens[name])}
async function back(p,name){
 for(const s of ({
 dex:['.mh-screen-head [aria-label="M/B管理"]','.mh-screen-head [aria-label="HOMEへ戻る"]'],
 gallery:['[data-rhythm-song-art-close]','[data-rhythm-song-select-back]','[data-rhythm-back]'],
 room:['[data-assistant-life-roomview-close]','[data-assistant-life-close]']
 })[name])await tap(p,s)
 await wait(p,'.mh-home-player')
}
module.exports={launch,serve,session,boot,home,before,open,back,screens,buttons,tap,wait}
