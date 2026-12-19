'use strict'
// GAME=/path/to/monhero node title.cjs
const {serve, session, boot, home}=require('./bench.cjs')
const {chromium}=require('playwright')
const fs=require('node:fs'),assert=require('node:assert/strict')
const game=process.env.GAME,root=game+'/monster-hero',read=f=>fs.readFileSync(f,'utf8')
const init=read(game+'/tools/mode/beat-quest-gear-detail-shots.js').split('const INIT = ')[1].split('// 見本の持ち物')[0]
const css=read('pr.patch').split('\n').slice(3)
const lines=sign=>css.filter(line=>line.startsWith(sign)).map(line=>line.slice(1)).join('\n')
const original=read(root+'/game-system.compiled.js')
assert.equal(original.split(lines('-')).length,2)
const changed=original.replace(lines('-'),lines('+'))
const rows=[]
async function run(browser,pr,width) {
 const site=await serve({root,override:{'game-system.compiled.js':pr?changed:original}})
 const {page:p,errors,close}=await session(browser,site,width)
 try {
  await p.addInitScript('(()=>{const seed='+init+'\nseed();window.__mhBeatQuestAllChapters=true;})();')
  await boot(p,site)
  await home(p)
  await p.waitForFunction(()=>typeof window.mhBeatQuestPlayStory==='function')
  await p.waitForTimeout(450)
  for(const chapter of [1,2]){
   const id='bq_ch'+chapter+'_ep5_start'
   const file='ch'+chapter+'-'+width+'-'+(pr?'pr':'main')+'.png'
   await p.evaluate(id=>{if(BEAT_QUEST_RELEASE||!beatQuestLiveStoryOf(id)) throw Error(id); beatQuestPlayStory(id,null)},id)
   await p.waitForSelector('[data-event-story="'+id+'"] [data-story-banner-big]',{timeout:4500})
   await p.waitForTimeout(900)
   const row=await p.evaluate(async()=>{
    await document.fonts.ready
    const get=s=>document.querySelector(s)
    const title=get('[data-story-banner-big]'),panel=get('[data-story-sheet]'),frame=get('[data-story-bg-frame-label]'),back=get('[data-story-bg]')
    const rect=node=>{let r=node.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,end:r.bottom}}
    const t=rect(title),p=rect(panel),f=rect(frame)
    const bg=getComputedStyle(back,'::before').backgroundImage||'',url=bg.match(/url\("([^"]+)"\)/)?.[1]||''
    const a=new Image();a.src=url;await a.decode().catch(()=>{})
    const range=document.createRange();range.selectNodeContents(title)
    const text=[...range.getClientRects()].filter(r=>r.width>0).map(r=>[r.y,r.bottom])
    return {title:title.innerText,font:getComputedStyle(title).fontSize,card:t,dialog:p,clearance:p.y-t.end,frame:getComputedStyle(frame).visibility,frameRect:f,text,background:url.split('/monster-hero/').pop(),bgWidth:a.naturalWidth,viewport:[innerWidth,innerHeight]}
   })
   console.log(file,row.title.replace(/\n/g,'/'),row.clearance,row.background,row.bgWidth,row.font,row.frame)
   await p.screenshot({path:file})
   rows.push({file,id,...row})
   fs.writeFileSync('sizes.json',JSON.stringify(rows,null,2)+'\n')
  }
  assert.deepEqual(errors,[])
 } catch(err) {
  console.log(await p.evaluate(()=>document.body.innerText.slice(-430)),errors)
  await p.screenshot({path:'error-'+width+'.png'});throw err
 }finally{await close();site.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
  console.log(browser.version())
  for(const w of (process.env.WIDTHS||'844,320,390').split(',').map(Number)){
    await Promise.all([run(browser,false,w),run(browser,true,w)])
  }
  assert(rows.every(row=>row.bgWidth>0))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
