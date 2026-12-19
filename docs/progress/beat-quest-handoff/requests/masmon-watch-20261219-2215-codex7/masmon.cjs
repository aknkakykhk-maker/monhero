'use strict'
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {launch,serve,session,boot,home,tap,wait}=require(process.env.BENCH || './bench.cjs')
const out=path.resolve(process.env.RESULT_DIR||'./masmon-out')
fs.mkdirSync(out,{recursive:true})
const widths=(process.env.WIDTHS||'390,844,320').split(',').map(Number)
function swap(src,from,to){
 const i=src.indexOf(from)
 assert(i>=0&&src.indexOf(from,i+from.length)===-1,from)
 return src.slice(0,i)+to+src.slice(i+from.length)
}
function change(rel,src,trial){
 if(rel!=='game-system.compiled.js') return src
 // 試作差分と同じ部分だけをローカルの応答内で変更。配信用ファイルへの書き込みなし
 if(trial){
  src=swap(src,"  useEffect(() => {\n    if (typeof msaFitTechNames === 'function') msaFitTechNames();\n  });\n  const manualNow = !!(battle && battle.match","  const manualNow = !!(battle && battle.match")
  src=swap(src,"const sa = stat('A'),\n      sb = stat('B');","const sa = review && stat('A'),\n      sb = review && stat('B');")
  src=swap(src,'const gains = battle.units.map(u => ({','const gains = review && battle.units.map(u => ({')
  src=swap(src,"const stars = ambbStarsOf(log, 'A', battle.teamA.members.length),\n      mvp = ambbMvpOf(stars),","const stars = (review || finish) && ambbStarsOf(log, 'A', battle.teamA.members.length),\n      mvp = stars ? ambbMvpOf(stars) : -1,")
  src=swap(src,'k >= 1 && recent.length < 3','!review && k >= 1 && recent.length < 3')
  src=swap(src,'const actor = e.side ?', 'const actor = !review && e.side ?')
  src=swap(src,'    for (let k = pos; k >= Math.max(1, pos - 2) && !call;', '    for (let k = pos; !review && k >= Math.max(1, pos - 2) && !call;')
  src=swap(src,'  useEffect(() => {\n    msaFitTechNames();\n  });\n  const ids = Array.isArray(rep)',"  const cardsRef=React.useRef(null);\n  useEffect(() => {const row=cardsRef.current;msaFitTechNames(row && row.closest('[data-ambb-match]') ? row : document)});\n  const ids = Array.isArray(rep)")
  src=swap(src,'    "data-msa-dc": dataSide', '    ref:cardsRef, "data-msa-dc": dataSide')
 }
 // 同じ試合の種で測る。観測は前後共通
 src=swap(src,'`ambb-${meId}-${fb.assistantId}-${Date.now()}`','"ambb-mua-kiki-1"')
 src=swap(src,'const msaFitTechNames = () => {','const _measureNames = (scope) => {')
 src=swap(src,"document.querySelectorAll('[data-msa-tn]').forEach(el => {","scope.querySelectorAll('[data-msa-tn]').forEach(el => {window.__names++;")
 src=swap(src,'const MSA_DC_DIST = [','const msaFitTechNames = (scope=document) => {const t=performance.now();_measureNames(scope);window.__fitN++;window.__fitMs+=performance.now()-t;};\nconst MSA_DC_DIST = [')
 src=swap(src,'const ambbStarsOf = (log, side, n) => {','const ambbStarsOf = (log, side, n) => {window.__stars++;')
 return src
}
async function setup(page,site,ctl){
 await page.addInitScript(ctl=>{
  localStorage.setItem('mh_monsuc_arena_ctl_v1',ctl)
  localStorage.setItem('mh_bgm_volume','65')
  localStorage.setItem('mh_se_volume','55')
 },ctl)
 await boot(page,site)
 await home(page)
 await page.waitForFunction(()=>AMBB_HOST.subs.size>0)
 await page.waitForTimeout(800)
 await page.evaluate(async()=>{
  await ASSISTANT_MASMON_STORE.load()
  const made={},welcomed={}
  for(const aid of ['mua','kiki']){
   const team=ASSISTANT_MASMON_PLAN.find(x=>x.id===aid).team.slice(0,3)
   made[aid]=team.map((t,i)=>({...t,slot:i+1}))
   welcomed[aid]=Object.fromEntries(team.map(t=>[t.monster,'2026-12-19']))
  }
  ASSISTANT_MASMON_STORE.set(normalizeAssistantMasmonSave({v:1,draw:{v:2,made,welcomed,named:true}}))
  window.__se=[]
  const sfx=SuccessSound.sfx
  SuccessSound.sfx=(k,...args)=>{window.__se.push(k);return sfx(k,...args)}
  if(!assistantMasmonBattleOpen({assistantId:'mua',foeAssistantId:'kiki'}))throw Error('対戦の入口なし')
 })
 await wait(page,'[data-ambb-start]:enabled')
 await tap(page,'[data-ambb-start]')
 await wait(page,'[data-ambb-opening]')
 await page.evaluate(()=>{document.querySelector('[data-ambb-opening]').click();document.querySelector('[data-ambb-pause]').click()})
 await wait(page,'[data-ambb-pause][aria-label="つづける"]')
 await page.waitForTimeout(1100)
}
async function snap(p,name){
 await p.evaluate(async()=>{
  await document.fonts.ready
  await Promise.all(Array.from(document.querySelectorAll('[data-ambb-root] img'),im=>im.decode().catch(()=>{})))
  const missing=[...document.querySelectorAll('[data-ambb-root] img')].filter(im=>!im.naturalWidth).map(im=>im.src)
  if(missing.length)throw Error('画像不足 '+missing.join(','))
  for(const a of document.getAnimations()){a.pause();a.currentTime=750}
 })
 await p.waitForTimeout(120)
 await p.screenshot({path:path.join(out,name+'.png')})
}
async function measure(p){
 return p.evaluate(()=>{
  function test(n){
   const b=document.querySelector('[data-ambb-pause]')
   window.__names=window.__stars=window.__fitN=window.__fitMs=0
   const start=performance.now()
   for(let i=0;i<n;i++) ReactDOM.flushSync(()=>b.click())
   const wall=performance.now()-start
   if(!b.matches('[aria-label="つづける"]')||window.__fitN<2*n)throw Error('更新失敗 '+window.__fitN)
   return {wall,fit:window.__fitMs,names:window.__names,scans:window.__fitN,stars:window.__stars}
  }
  test(8)
  return Array.from({length:7},()=>test(30))
 })
}
async function run(browser,width,trial,ctl='auto'){
 const key=ctl+'-'+width+'-'+(trial?'right':'left')
 const rel='game-system.compiled.js'
 const code=change(rel,fs.readFileSync(path.join(process.env.GAME||process.cwd(),'monster-hero',rel),'utf8'),trial)
 const site=await serve({override:{[rel]:code}})
 const {page:p,close,errors}=await session(browser,site,width)
 try{
  p.setDefaultTimeout(45000)
  p.on("pageerror",e=>console.error(e.message));p.on("console",msg=>{if(msg.type()==="error"&&!msg.text().includes("Failed to load resource"))console.log(msg.text().slice(0,140))})
  console.log(key,'boot')
  const tone=fs.readFileSync(process.env.TONE_JS);await p.route("https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js",r=>r.fulfill({body:tone,contentType:"text/javascript",headers:{"access-control-allow-origin":"*"}}))
  await setup(p,site,ctl)
  const status=await p.evaluate(()=>({
   teams:[...document.querySelectorAll('[data-ambb-bench]')].map(el=>el.querySelectorAll('img').length+1),
   techs:[...document.querySelectorAll('[data-msa-tn]')].map(el=>[el.textContent,getComputedStyle(el).fontSize,el.scrollWidth,el.clientWidth]),
   pos:document.querySelector('[data-ambb-watch]').dataset.ambwPos,
   audio:{...Audio_.novelOutLevels(),bgm:Audio_.currentBgmKey(),hold:MH_BATTLE_BGM.val,se:window.__se}
  }))
  console.log(key,status)
  const trials=await measure(p)
  console.log(key,trials)
  assert(status.audio.node.se>0)
  await snap(p,key)
  await p.evaluate(()=>document.querySelector('[data-ambb-skip]').click())
  await p.waitForFunction(()=>document.querySelector('[data-ambb-if] .ambb-if'),null,{timeout:20000})
  await snap(p,'review-'+key)
  const review=await p.locator('[data-ambb-review]').innerText()
  assert.deepEqual(errors,[])
  const r={key,status,review,trials}
  fs.writeFileSync(path.join(out,key+'.json'),JSON.stringify(r,null,2))
  return r
 }catch(e){console.error(errors,await p.evaluate(()=>document.body.innerText.slice(-650)).catch(()=>null));throw e}
 finally{await close();site.close()}
}
async function paired(browser){
 const rel='game-system.compiled.js'
 let code=change(rel,fs.readFileSync(path.join(process.env.GAME||process.cwd(),'monster-hero',rel),'utf8'),true)
 // 同じタブ・同じ React ツリーで前後を交互に測る補足検査。
 // Hook の数を一定にするため、試作側でも親の effect 自体は残し、中身だけを飛ばす。
 const mark='  const manualNow = !!(battle && battle.match'
 code=swap(code,mark,"  useEffect(() => {if (!window.__trial && typeof msaFitTechNames === 'function') msaFitTechNames()});\n"+mark)
 for(const s of ["stat('A')","stat('B')","battle.units.map(u => ({"]){
  code=swap(code,'review && '+s,'(!window.__trial || review) && '+s)
 }
 code=swap(code,'(review || finish) && ambbStarsOf','(!window.__trial || review || finish) && ambbStarsOf')
 code=swap(code,"msaFitTechNames(row && row.closest","msaFitTechNames(window.__trial && row && row.closest")
 code=swap(code,"  const [ifs, setIfs] = useState(null);","  const [ifs, setIfs] = useState(null); window.__seek=setPos;window.__count=battle?battle.r.log.length:0;")
 const site=await serve({override:{[rel]:code}})
 const {page:p,close,errors}=await session(browser,site,widths[0])
 const data=[]
 try{
  p.setDefaultTimeout(45000)
  p.on("pageerror",e=>console.error(e.message));p.on("console",msg=>{if(msg.type()==="error"&&!msg.text().includes("Failed to load resource"))console.log(msg.text().slice(0,140))})
  if(process.env.TONE_JS){
   const tone=fs.readFileSync(process.env.TONE_JS)
   assert.equal(require('node:crypto').createHash('sha384').update(tone).digest('base64'),'c6Uo4N9c3SOEigMVzP6IshUG1wQ5uMp3xeoQFiHWAQ86joWdgyajkvopySyKy/Z6')
   await p.route('https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js',r=>r.fulfill({body:tone,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}))
  }
  await setup(p,site,'auto')
  if(process.env.TONE_JS)await p.waitForFunction(()=>Audio_.novelOutLevels().node.se>0)
  for(const width of widths){
   const height=width===320?568:width===390?844:390
   await p.setViewportSize({width,height})
   await p.waitForTimeout(800)
   const results=await p.evaluate(({width,height})=>{
    if(innerWidth!==width||innerHeight!==height)throw Error('viewport')
    const b=document.querySelector('[data-ambb-pause]')
    function block(trial){
     window.__trial=trial
     window.__names=window.__stars=window.__fitN=window.__fitMs=0
     const start=performance.now()
     for(let i=0;i<8;i++) ReactDOM.flushSync(()=>b.click())
     const ms=performance.now()-start
     if(!b.matches('[aria-label="つづける"]')||window.__names!==(trial?32:96)||window.__fitN!==(trial?16:24)||window.__stars!==(trial?0:8))throw Error('測定中の更新回数')
     const audio=Audio_.novelOutLevels()
     return {ms,fitMs:window.__fitMs,names:window.__names,scans:window.__fitN,stars:window.__stars,audio:{bgm:audio.node.bgm,se:audio.node.se,track:Audio_.currentBgmKey()}}
    }
    block(false);block(true)
    const rows=[]
    for(let i=0;i<12;i++){
     if(i%2===0) rows.push({order:'AB',A:block(false),B:block(true)})
     else rows.push({order:'BA',B:block(true),A:block(false)})
    }
    return rows
   },{width,height})
   for(const pair of results){
    assert.deepEqual(pair.A.audio,pair.B.audio)
    assert(pair.A.audio.bgm>0 && pair.A.audio.track==='ichika_battle')
    if(process.env.TONE_JS)assert(pair.A.audio.se>0)
   }
   const audio=results[0].A.audio
   for(const pair of results){delete pair.A.audio;delete pair.B.audio}
   const median=xs=>{xs.sort((a,b)=>a-b);return (xs[5]+xs[6])/2}
   const sample={width,audio,baselineMs:median(results.map(x=>x.A.ms)),trialMs:median(results.map(x=>x.B.ms)),pairedDeltaMs:median(results.map(x=>x.A.ms-x.B.ms)),faster:results.filter(x=>x.A.ms>x.B.ms).length,results}
   console.log(width,sample.baselineMs,sample.trialMs,sample.pairedDeltaMs,sample.faster)
   // 同じ記録を両条件で順に送る。時間測定には含めない。
   sample.replay=await p.evaluate(()=>{
    const walk=trial=>{
     window.__trial=trial
     window.__names=0
     const rows=[]
     for(let pos=1;pos<window.__count;pos++){
      ReactDOM.flushSync(()=>window.__seek(pos))
      if(Number(document.querySelector('[data-ambb-watch]').dataset.ambwPos)!==pos)throw Error('再生位置')
      rows.push([...document.querySelectorAll('[data-msa-tn]')].map(el=>[el.textContent,getComputedStyle(el).fontSize,getComputedStyle(el).letterSpacing,el.scrollWidth,el.clientWidth,el.className]))
     }
     const names=window.__names
     ReactDOM.flushSync(()=>window.__seek(0))
     return {rows,names}
    }
    const a=walk(false),b=walk(true)
    const diff=a.rows.filter((r,i)=>JSON.stringify(r)!==JSON.stringify(b.rows[i])).length
    return {steps:a.rows.length,names:[a.names,b.names],diff}
   })
   console.log(sample.replay)
   assert.equal(sample.replay.diff,0)
   data.push(sample)
   fs.writeFileSync(path.join(out,'masmon-paired.json'),JSON.stringify(data,null,2)+'\n')
  }
  // 最後の幅で手動に切り替え、技一覧と決着後の振り返りまで確認する。
  await p.evaluate(()=>{window.__trial=true;document.querySelector('[data-ambb-close]').click()})
  await wait(p,'[data-ambb-prep]')
  await tap(p,'[data-ambb-set="ctl:manual"]')
  await wait(p,'[data-ambb-set="ctl:manual"].on')
  await tap(p,'[data-ambb-start]')
  await tap(p,'[data-ambb-opening]')
  await wait(p,'[data-msxm-all]')
  await tap(p,'[data-msxm-all]')
  await wait(p,'[data-msa-sheet="all"] [data-msa-sheet-row]')
  await tap(p,'[data-msa-sheet-close]')
  await tap(p,'[data-ambb-skip]')
  await wait(p,'[data-ambb-review] [data-ambb-mvp]')
  assert.deepEqual(errors,[])
  console.log('手動・全部の技・振り返り OK')
 }finally{await close();site.close()}
}
;(async()=>{
 const b=await launch()
 try{
  if(process.env.PAIRED)return await paired(b)
  for(const w of widths){
   const a=await run(b,w,false),c=await run(b,w,true)
   assert.deepEqual(c.status,a.status)
   assert.equal(c.review,a.review)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
