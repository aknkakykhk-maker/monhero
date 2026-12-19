'use strict'
/* d8363a4 の手番画面。ゲーム側の生成物を再生成せず、ローカル配信する応答のみ差し替える。 */
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path')
const b = require('./bench.cjs')
const paired = process.env.PAIRED==='1'
const base = process.env.GAME || process.cwd()
const out = process.env.OUT || path.join(process.cwd(), 'results')
fs.mkdirSync(out,{recursive:true})
const original = fs.readFileSync(path.join(base,'monster-hero/game-system.compiled.js'),'utf8')
function response(changed) {
  let code = original
  function once(a,b) {
    assert.ok(code.includes(a) && code.indexOf(a)===code.lastIndexOf(a),a)
    code = code.replace(a,b)
  }
  if (changed) {
    once('const msaFitTechNames = () => {','const msaFitTechNames = (scope = document) => {')
    once("document.querySelectorAll('[data-msa-tn]').forEach(el => {","scope.querySelectorAll('[data-msa-tn]').forEach(el => {")
    const effect = '  useEffect(() => {\n    msaFitTechNames();\n  });\n'
    const a = '  const ids = Array.isArray(rep)', b = '  if (!opt) return null;'
    once(effect+a,`  const cardsRef = React.useRef(null);
  useEffect(() => {
    const row = cardsRef.current;
    msaFitTechNames(row && row.closest('[data-msc-match]') ? row : document);
  });
`+a)
    once(effect+b,`  const barRef = React.useRef(null);
  useEffect(() => {
    if (!barRef.current || !barRef.current.closest('[data-msc-match]')) msaFitTechNames();
  });
`+b)
    for (const [first,ref] of [['msa-dc ','cardsRef'],['msxm${busy','barRef']]) {
      const anchor = '    className: `'+first
      once(anchor, '    ref: '+ref+',\n'+anchor)
    }
  }
  if(changed&&paired) {
    // 補助測定でのみ同一の手番表示を交互に更新。参照用のフックを両側で揃えて調整範囲だけ変える。
    once('msaFitTechNames(row && row.closest(', 'msaFitTechNames(window.msScoped && row && row.closest(')
    once('if (!barRef.current || !barRef.current.closest(', 'if (!window.msScoped || !barRef.current || !barRef.current.closest(')
  }
  // 両側で同じ計測。実際の名前の数と幅比較の数を数える。
  const start = code.indexOf('const msaFitTechNames ='), end = code.indexOf('const MSA_DC_DIST =',start)
  const piece = code.slice(start,end)
  assert.ok(start>0 && end>start && piece.includes('  } catch (_) {}'))
  once(piece,piece.replace('  try {','  const m=window.msStats, t=performance.now(); m.calls++; try {')
    .replace('.forEach(el => {','.forEach(el => { m.names++;')
    .replaceAll('el.scrollWidth','(m.reads++,el.scrollWidth)')
    .replace('  } catch (_) {}','  } catch (_) {m.errors++} finally {m.ms+=performance.now()-t}'))
  once('const msaSe = meaning => {','const msaSe = meaning => { window.msSound.push(meaning);')
  new (require('node:vm').Script)(code)
  return code
}
const tone=fs.readFileSync(process.env.TONE_JS)
assert.equal(require('node:crypto').createHash('sha384').update(tone).digest('base64'), 'c6Uo4N9c3SOEigMVzP6IshUG1wQ5uMp3xeoQFiHWAQ86joWdgyajkvopySyKy/Z6')
async function trial(p,errors,changed,width) {
 const tag = changed ? 'after':'before'
 try {
  await p.evaluate(()=>ReactDOM.flushSync(()=>_root.render(null)))
  await p.setViewportSize({width,height:width===844?390:width===320?568:844})
  await p.waitForTimeout(450)
  const start=await p.evaluate(async()=>{
    const engine=await ambwLoadEngine()
    const catalog=engine.buildCatalog({ALL_PLAYER_MONSTERS,ASSISTANT_MASMON_TECHS:ambwTechTable()})
    const s={id:'test001',aid:'mua',species:'Pandora',lv:30,stats:ambwStatsOf(engine,'Pandora',3000),techs:catalog.species.Pandora.techs.slice(0,4).map(t=>t.id)}
    const info={seed:'monsaku-check',meName:mscMonName(s.species),title:'ヒーロー杯',star:3,venue:'cup',opp:{species:'Mocchi',stats:ambwStatsOf(engine,'Mocchi',3000),techs:8,mastery:20,tactics:40}}
    const input={...MONSUC_MATCH_RULE,...monsucMoveAtkRule(),seed:info.seed,catalog,...monsucTeams(catalog,{},s,info),balance:'A'}
    const match=msxManualOpen(engine,input,null)
    const h=React.createElement
    if(useRef!==React.useRef) throw Error('useRef')
    await Audio_.unlock()
    for(const k of Object.keys(MSA_DC_HIT_MEMO))delete MSA_DC_HIT_MEMO[k]
    window.msStats={calls:0,names:0,reads:0,ms:0,errors:0}
    window.msSound=[]
    SuccessSound.enter()
    const key=SuccessSound.bgm('cupMatch')
    ReactDOM.flushSync(()=>_root.render(h('div',{className:'msc-root ambw-root','data-msc-root':'','data-msc-phase':'match'},h('style',null,AMBW_CSS,MSC_CSS),h(MonsucArena,{s,info,engine,input,onEnd:()=>{}}))))
    return {key,events:match.log.map(e=>e.ev),pending:match.pending()?.kind}
  })
  console.log(width,tag,start)
  await b.wait(p,'[data-msxm="act"]:not(.busy)')
  // 「ためる」で相手に寄ったカメラが正面へ戻ってから、繰り返す動作を同じ時刻で止める。
  await p.waitForTimeout(2400)
  await p.waitForFunction(()=>!document.getAnimations().some(a=>a.effect?.target?.matches('.msa-cam') && a.playState==='running'))
  await p.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))
  })
  const snapshot=await p.evaluate(()=>({
    pos:document.querySelector('[data-msc-match]').dataset.msaPos,
    labels:[...document.querySelectorAll('[data-msa-tn]')].map(el=>[el.textContent,getComputedStyle(el).fontSize,el.scrollWidth,el.clientWidth]),
    images:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src')),
    audio:{key:Audio_.currentBgmKey(),playing:Audio_.diagnose().playing,ids:window.msSound.map(id=>successSfxSe(id)),ctx:Audio_.diagnose().ctxState,tone:Audio_.diagnose().toneState,ready:Audio_.diagnose().toneReady,ui:Audio_.uiSeVolume(),...Audio_.novelOutLevels(),sound:window.msSound},stats:window.msStats
  }))
  console.log(snapshot)
  assert.ok(snapshot.audio.node.bgm>0&&snapshot.audio.node.se>0&&snapshot.audio.ready)
  assert.equal(snapshot.audio.tone,'running')
  await p.evaluate(async()=>{
    for(const a of document.getAnimations()){a.pause();a.currentTime=600}
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  })
  if(!paired)await p.screenshot({path:path.join(out,width+'-'+tag+'.png')})
  const batches = await p.evaluate(async paired=>{
    const samples=[]
    function measure(scoped){
      window.msScoped=scoped
      const btn=document.querySelector('[data-msc-pause]')
      const m=window.msStats={calls:0,names:0,reads:0,ms:0,errors:0}
      const t=performance.now()
      for(let j=0;j<2;j++){
        ReactDOM.flushSync(()=>btn.click())
        if(btn.getAttribute('aria-label')!==(j%2?'一時停止':'つづける'))throw Error('pause')
      }
      m.total=performance.now()-t
      return m
    }
    for(let i=0;i<(paired?9:8);i++){
      await new Promise(r=>requestAnimationFrame(r))
      const m=!paired?measure(true):i%2
        ? {before:measure(false),after:measure(true)}
        : {after:measure(true),before:measure(false)}
      if(i)samples.push(m)
    }
    window.msScoped=true
    return samples
  },paired)
  console.log(batches)
  await p.locator('[data-msxm-all]').evaluate(el=>el.click())
  await b.wait(p,'[data-msa-sheet="all"]')
  const sheet=await p.locator('[data-msa-sheet-row]').allTextContents()
  await p.locator('[data-msa-sheet-close]').evaluate(el=>el.click())
  await p.locator('[data-msa-sheet]').waitFor({state:'detached'})
  await p.locator('.msxm-ops button').filter({hasText:'ガード'}).evaluate(el=>el.click())
  await p.waitForFunction(pos=>document.querySelector('[data-msc-match]').dataset.msaPos!==pos,snapshot.pos)
  await b.wait(p,'[data-msxm="act"]:not(.busy)')
  await p.waitForTimeout(750)
  const next=await p.locator('[data-msc-match]').evaluate(el=>({pos:el.dataset.msaPos,text:el.textContent.slice(-400),sounds:window.msSound}))
  assert.deepEqual(errors,[])
  return {start,snapshot,batches,sheet,next}
 } catch(e) {
    console.log('errors',errors,await p.evaluate(()=>document.body.innerText.slice(-500)))
    throw e
 }
}
async function main(){
 const before=response(false), after=response(true)
 const browser=await b.launch()
 try {
  const widths=(process.env.WIDTHS||'390,844,320').split(',').map(Number)
  for(const changed of (paired?[true]:[false,true])){
    const site=await b.serve({override:{'game-system.compiled.js':changed?after:before}})
    const {page:p,errors,close}=await b.session(browser,site,widths[0])
    try {
      p.setDefaultTimeout(45000)
      await p.route('https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:tone}))
      await p.addInitScript(()=>{window.msSound=[];window.msStats={calls:0,names:0,reads:0,ms:0,errors:0}})
      await b.boot(p,site)
      console.log('boot',changed)
      await b.home(p)
      console.log('home',changed)
      for(const width of widths){
        const result=await trial(p,errors,changed,width)
        fs.writeFileSync(path.join(out,width+'-'+(paired?'paired':changed?'after':'before')+'.json'),JSON.stringify(result,null,2)+'\n')
      }
    } finally {await close();site.close()}
  }
 } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
