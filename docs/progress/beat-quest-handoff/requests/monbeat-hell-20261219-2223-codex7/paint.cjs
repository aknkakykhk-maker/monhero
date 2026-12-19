// GAME の現行ソースと TRIAL_SRC の試作から実際の位置計算を抜き、同じ演奏時刻で描き比べる。
const fs=require('fs'),assert=require('assert/strict'),{chromium}=require('playwright'),{PNG}=require('pngjs')
const game=process.env.GAME, file='monster-hero/src/parts/30-rhythm-play.jsx'
const parts=[game+'/'+file,process.env.TRIAL_SRC].map(f=>{
 const src=fs.readFileSync(f,'utf8')
 const piece=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>0&&j>i);return src.slice(i,j)}
 return {
 grid:piece('const scrollNow=rhythmScrollPos(visualTime),beatFrom=', 'const parts=roadPartsRef.current'),
 note:piece('if(note.done&&!failedTrail&&!clearFlash){note._rhythmCanvasSettled=true;return;}','const activeSlideLane=RHYTHM_GESTURE_RUNTIME.slideVisualLaneForIndex')
 }
})
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
 const log=[]
 for(const w of [390,844,320]){
 const h=w===390?844:w===844?390:568
 const page=await b.newPage({viewport:{width:w,height:h}})
 await page.route('**/*',r=>r.abort())
 await page.setContent('<style>body{margin:0;background:#101634}canvas{width:100%;height:100%}</style><canvas data-rhythm-note-canvas></canvas>')
 await page.addScriptTag({path:game+'/monster-hero/data/rhythm-mode.js'})
 const info=await page.evaluate(parts=>{
 const canvas=document.querySelector('canvas')
 const c=RHYTHM_CANVAS_RENDERER
 c.attach(canvas)
 const travelMs=1550,travel={noteHeight:20,spawnY:-20,judgmentY:innerHeight*.88-10,travelPx:innerHeight*.88+10,rect:{width:innerWidth,height:innerHeight}}
 const id='mu_itsuwari_no_gaika',chart=RHYTHM_HELL_CHARTS[id]
 rhythmScrollSet(chart.scrollChanges,travelMs,chart.scrollGroups)
 const roadGrid=rhythmSongBeatGrid(id),{beatMs,zeroMs,bar}=roadGrid
 const notes=chart.notes.map((n,index)=>({...n,index,activePointerId:null}))
 const groups=parts.map(({grid,note})=>{
   let calls=0
   const pos=(...args)=>{calls++;return rhythmScrollPos(...args)}
   const measure=new Function('rhythmScrollPos','visualTime','note','travel','travelMs',
     'const failedTrail=false,clearFlash=false,canvasReady=true;let perfDrawn=0;'+note+';return [yPx,hasBody?releaseYpx:null,hasBody?bodyPx:0]')
   const lines=new Function('rhythmScrollPos','visualTime','travel','travelMs','roadGrid','beatMs','zeroMs','bar',
     'const lines=new Float32Array(384),areaH=travel.rect.height,areaW=travel.rect.width;let count=0;'+grid+';return Array.from(lines.slice(0,count*6))')
   return {frame(t,draw=false){
    calls=0
    const road=lines(pos,t,travel,travelMs,roadGrid,beatMs,zeroMs,bar)
    const beatCalls=calls
    if(draw){c.begin(travel.rect,{nowMs:t,effect:'FULL',lightweight:false,sizeScale:1});c.drawRoadFx(new Float32Array(road),road.length/6,0)}
    const list=[]
    for(const n of notes){
      if(n.timeMs<t-1000||n.timeMs>t+3500)continue
      const pre=calls,r=measure(pos,t,n,travel,travelMs)
      if(!r) {calls=pre;continue}
      list.push([n.index,...r])
      if(!draw)continue
      const geo=rhythmNoteCanvasGeometry(n,r[0],n.lane,travel.rect,20,r[1],{chartNowMs:t,visualTime:t,travelMs,spawnY:-20,travelPx:travel.travelPx},r[2])
      c.drawNote(n,geo,{failed:false,monster:false,wide:rhythmNoteIsWide(n),pressed:false,alpha:1,pop:null,depthScale:Math.round((.56+geo.scale*.44)*100)/100,brightness:Math.round((.72+geo.scale*.28)*100)/100})
    }
    if(draw)c.end()
    return {road,list,beatCalls,noteCalls:calls-beatCalls}
   }}
 })
 let mismatch=0,heads=0,bodies=0
 const totals=groups.map(()=>({beat:0,note:0}))
 for(let k=0;k<480;k++){
  const t=22567+k*1000/60
  const frames=groups.map((g,i)=>{const f=g.frame(t);totals[i].beat+=f.beatCalls;totals[i].note+=f.noteCalls;return f})
  heads+=frames[0].list.length
  bodies+=frames[0].list.filter(r=>r[2]!=null).length
  for(const key of ['road','list'])if(JSON.stringify(frames[0][key])!==JSON.stringify(frames[1][key]))mismatch++
 }
 let extra=0
 for(const n of notes)if(rhythmNoteHasBody(n)){
   const t=n.timeMs-450
   const [a,b]=groups.map(g=>g.frame(t))
   if(JSON.stringify(a.list)!==JSON.stringify(b.list))mismatch++
   extra++
 }
 window.show=i=>groups[i].frame(24750,true).list.length
 return {width:innerWidth,totals,mismatch,heads,bodies,extra}
 },parts)
 assert.equal(info.mismatch,0)
 const pair=new PNG({width:w*2,height:h}),images=[]
 for(let i=0;i<2;i++){
  info.visible=await page.evaluate(i=>window.show(i),i)
  assert(info.visible>0)
  const shot=PNG.sync.read(await page.screenshot())
  PNG.bitblt(shot,pair,0,0,w,h,i*w,0)
  images.push(shot.data)
 }
 assert(images[0].equals(images[1]),'画素差 '+w)
 fs.writeFileSync('hell-'+w+'.png',PNG.sync.write(pair))
 info.pixels=0;log.push(info);console.log(info)
 await page.close()
 }
 fs.writeFileSync('geometry.json',JSON.stringify(log,null,2)+'\n')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
