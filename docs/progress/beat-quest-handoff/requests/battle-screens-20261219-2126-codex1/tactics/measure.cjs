'use strict'
// d8363a4 を読み取り専用で使用。出力は OUT または実行時のディレクトリ。
// GAME=/path/to/repo TONE_JS=/path/to/tone-14.8.49/build/Tone.js OUT=. node measure.cjs
const tone=require('node:fs').readFileSync(process.env.TONE_JS)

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
 await context.route('https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js',route=>route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:tone}))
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
const assert=require('node:assert/strict')
const file='game-system.compiled.js'
const js=fs.readFileSync(path.join(GAME,'monster-hero',file),'utf8')
const from=js.indexOf('function BattleScreen({'),to=js.indexOf('function UltimateDistanceBreakReveal(',from)
assert(from>0&&to>from)
const orig=js.slice(from,to)
function only(s,key,value){
 assert.equal(s.split(key).length,2,'置換位置を確認 '+key)
 return s.replace(key,value)
}
function optimize(s){
 const prelude=`const TacticsSlotIdleArt = React.memo(({baseId,src,alt}) =>
  React.createElement(MonsterIdleArt,{baseId,image:React.createElement(DyedMonsterImage,{
    battleArt:true,baseId,src,alt,style:{width:'58px',height:'58px'},className:"z-10 object-contain drop-shadow-md"
  })})
)
`
 const mark='}) : slotArt(React.createElement(DyedMonsterImage, {'
 return prelude+only(s,mark,'}) : __trial && tacticsNewLayout && !ecoBattleView && !idleMotionOff && s.colors == null ? React.createElement(TacticsSlotIdleArt,{baseId:s.id,src:s.imgUrl,alt:s.name}) : slotArt(React.createElement(DyedMonsterImage, {')
}

const wrapper = `
function BattleScreen(props) {
  const [variant,update] = React.useState({newer:false})
  window.last=props
  window.testRender = newer => ReactDOM.flushSync(()=>update({newer}))
  window.levels=()=>({key:Audio_.currentBgmKey(),...Audio_.novelOutLevels()})
  return React.createElement(BenchScreen, {...props,__trial:variant.newer})
}
`
let intro=only(js.slice(0,from),'const rig = monsterIdleRigOf(baseId);','if(window.track)window.track.idle++; const rig = monsterIdleRigOf(baseId);')
intro=only(intro,'const artScale = debugMaskPlacement ? null :','if(window.track)window.track.dyed++; const artScale = debugMaskPlacement ? null :')
const edit=intro+wrapper+optimize(orig).replace('function BattleScreen({', 'function BenchScreen({__trial,')+js.slice(to)
async function play(p,site){
 await p.addInitScript(()=>{
   const put=s=>localStorage.setItem('mh_'+s,'true')
   for(const s of ['tactics_intro_seen_v1','tactics_ex_intro_seen_v1','story_tactics_types_seen_v1','battle_tutorial_guide_shown_v1','masu_migrated','tactics_ex_tap_hint_seen_v1'])put(s)
   put('volume_curve_migrated_v1')
   localStorage.setItem('mh_bgm_volume','72')
   localStorage.setItem('mh_se_volume','43')
   localStorage.setItem('mh_audio_muted','false')
   let r=222;Math.random=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296)
 })
 await boot(p,site);await home(p)
 const click=async loc=>{await loc.first().dispatchEvent('click');await p.waitForTimeout(750)}
 await click(p.getByRole('button',{name:'設定'}))
 await click(p.getByRole('button',{name:'ヘルプ'}))
 await click(p.locator('button').filter({hasText:/^💊$/}))
 await click(p.locator('[data-debug-battle-setup]'))
 await click(p.locator('[data-debug-battle-mode-option="tacticsPro"]'))
 await click(p.locator('[data-debug-battle-start]:enabled'))
 await p.waitForFunction(()=>window.last?.tacticsUnits)
 await p.waitForTimeout(5000)
}
const out=path.resolve(process.env.OUT||'.')
const {spawnSync}=require('node:child_process')
function compare(a,b){
 const c=spawnSync('compare',['-metric','AE',a,b,'null:'],{encoding:'utf8'})
 if(c.error)throw c.error
 console.log('AE',c.status,c.stderr)
 assert.ok(c.status===0||c.status===1)
 return Number(c.stderr)
}
const median=v=>[...v].sort((a,b)=>a-b)[Math.floor(v.length/2)]
async function sample(p,newer){
 await p.evaluate(flag=>{window.testRender(!flag);window.testRender(flag)},newer)
 await p.waitForTimeout(900)
 return p.evaluate(async flag=>{
  window.testRender(flag)
  await document.fonts.ready
  const imgs=[...document.images].filter(i=>i.getBoundingClientRect().width)
  await Promise.all(imgs.map(i=>i.decode().catch(()=>{})))
  // index.html で display:none の宝石の ::after も WebKit が列挙することがある。
  // 5枚分の display と animation-name は CSSOM で比較し、それ以外の動きは一覧で比較する。
  const gemStyles=[...document.querySelectorAll('[data-card-gem]')].map(i=>{
    const css=getComputedStyle(i,'::after')
    return [css.display,css.animationName]
  })
  const anims=document.getAnimations()
  window.gemCount=anims.filter(a=>a.animationName==='mhGemGlow').length
  for (const a of anims){a.pause();a.currentTime=500}
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  return {levels:window.levels(),n:imgs.length,failed:imgs.filter(i=>!i.naturalWidth).map(i=>i.currentSrc),text:document.body.innerText,gemStyles,animations:anims.map(a=>a.animationName||a.transitionProperty||'').filter(name=>name!=='mhGemGlow').sort(),slotArt:document.querySelectorAll('[data-tactics-attack-image] [data-monster-idle]').length}
 },newer)
}
async function test(p){
 const result={}
 const config=await p.evaluate(()=>({party:window.last.slots.map(x=>[x.id,x.colors]),style:last.battleScreenStyle,fx:last.battleFxSettings}))
 console.log(config)
 for(const [width,height] of [[390,844],[844,390],[320,568]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(1600)
  const a=path.join(out,'tactics-'+width+'-before.png'),b=path.join(out,'tactics-'+width+'-after.png')
  await sample(p,false)
  await sample(p,true)
  const before=await sample(p,false)
  const gemsBefore=await p.evaluate(()=>window.gemCount)
  await p.screenshot({path:a})
  const after=await sample(p,true)
  const gemsAfter=await p.evaluate(()=>window.gemCount)
  await p.screenshot({path:b})
  const ae=compare(a,b)
  console.log(width,before.levels,before.animations,after.animations);assert.deepEqual(before,after)
  assert.ok(before.levels.enabled&&before.levels.gamePct.bgm&&before.levels.gamePct.se)
  assert.ok(before.levels.node.bgm>0&&before.levels.want.se>0&&before.levels.node.se>0)
  assert.ok(before.text.includes('WAVE 1/10')&&before.text.includes('スエゾー'))
  assert.equal(before.slotArt,4)
  assert.deepEqual(before.gemStyles,Array.from({length:5},()=>['none','mhGemGlow']))
  assert.deepEqual(before.failed,[])
  assert.ok([gemsBefore,gemsAfter].every(n=>n===5||n===0))
  const image={n:before.n,gemsBefore,gemsAfter,gemStyles:before.gemStyles,animations:before.animations,slotArt:before.slotArt,ae}
  const counts=await p.evaluate(()=>{
   const both=[]
   for(const f of [false,true]){
    window.testRender(f);window.testRender(f)
    window.track={idle:0,dyed:0}
    window.testRender(f)
    both.push(window.track)
    window.track=null
   }
   return both
  })
  console.log(width,image,counts)
  assert.equal(counts[0].idle,4)
  assert.ok(counts[0].dyed>=4)
  assert.deepEqual(counts[1],{idle:0,dyed:0})
  const runs=[[],[]],N=16
  if(width!==320){
   for(let k=-2;k<11;k++){
    for(const f of k%2?[true,false]:[false,true]){
     const ms=await p.evaluate(([flag,n])=>{
      window.testRender(flag)
      for(let i=0;i<3;i++)window.testRender(flag)
      const t=performance.now()
      for(let i=0;i<n;i++)window.testRender(flag)
      return performance.now()-t
     },[f,N])
     if(k>=0)runs[+f].push(ms)
    }
   }
  }
  console.log('timings',width,runs,runs.map(median))
  result[width]={image,levels:before.levels,counts,N,runs,medians:runs.map(median)}
 }
 fs.writeFileSync(path.join(out,'tactics-result.json'),JSON.stringify({config,result},null,2)+'\n')
 assert.ok(Object.values(result).every(x=>x.image.ae===0),'PNGに差分')
}
async function main(){
 const site=await serve({override:{[file]:edit}}),browser=await launch()
 try{
  const {page:p,errors,close}=await session(browser,site)
  try{await play(p,site);await test(p);assert.deepEqual(errors,[])}
  catch(e){console.error(errors,await p.evaluate(()=>document.body.innerText.slice(0,540)));throw e}
  finally{await close()}
 }finally{await browser.close();site.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
