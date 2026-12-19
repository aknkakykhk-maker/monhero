'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {browserStart,begin,engine,sizes,labels,meta,press}=require('./start.cjs')
const {dir,digest,lib,logs}=require('./proj.cjs'),sharp=lib('sharp')
const out=path.join(dir,'run',process.env.SET||'screens',engine)
fs.mkdirSync(out,{recursive:true})
const photoFile=(w,mode,label)=>path.join(out,w+'-'+mode+'-'+label+'.png')
async function record(p,mode,w,label,body=true){
 await p.evaluate(async()=>{
   await document.fonts.ready
   await Promise.allSettled([...document.images].map(i=>i.decode()))
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 })
 await p.waitForTimeout(1100)
 await p.waitForFunction(()=>[...document.querySelectorAll('button.mh-mb-card img')].every(i=>i.complete&&i.naturalWidth>0),null,{timeout:3500}).catch(()=>{})

 const frozen=await p.evaluate(async()=>{
   for(const a of document.getAnimations()){
     const timing=a.effect?.getComputedTiming()
     if(!timing)continue
     try{ if(Number.isFinite(timing.endTime))a.finish();else{a.pause();a.currentTime=750} }catch{}
   }
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   return document.getAnimations().map(a=>[a.animationName,a.currentTime,a.playState])
 })
 await p.waitForFunction(()=>window.__volumes().tracks.length===1,null,{timeout:5500})
 const record=await p.evaluate(async()=>{
   const decoded=new Map()
   for(const img of document.querySelectorAll('button.mh-mb-card img')){
     if(img.src.startsWith('blob:')&&img.naturalWidth&&!decoded.has(img.src)){
       const can=document.createElement('canvas');can.width=img.naturalWidth;can.height=img.naturalHeight
       const ctx=can.getContext('2d');ctx.drawImage(img,0,0)
       const data=ctx.getImageData(0,0,can.width,can.height).data
       const sha=await crypto.subtle.digest('SHA-256',data)
       decoded.set(img.src,'blob-sha256:'+Array.from(new Uint8Array(sha),v=>v.toString(16).padStart(2,'0')).join(''))
     }
   }

   const b=[...document.querySelectorAll('button.mh-mb-card')]
   const simple=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(x=>Math.round(x*1000)/1000)}
   const data=b.map(x=>({
     txt:x.innerText,selected:x.getAttribute('aria-pressed'),name:x.querySelector('.mh-monster-card-name').textContent,
     box:simple(x),lock:x.querySelector('[data-masu-locked]')?.dataset.masuLocked||'',
     pics:[...x.querySelectorAll('img')].map(u=>[decoded.get(u.src)||u.getAttribute('src')?.slice(0,90),u.alt,u.naturalWidth,u.naturalHeight,simple(u)])
   }))
   const saves=['mh_masu_mons','mh_monster_roster','mh_unlocked_monsters','mh_masu_locked_v1','mh_masu_lock_rebirth_v1','mh_monster_list_settings'].map(k=>localStorage.getItem(k))
   return {cards:data,saves,screen:[innerWidth,innerHeight],volume:window.__volumes(),fold:!!document.querySelector('button[aria-label="ひとことを開く"]'),text:document.body.innerText.slice(0,128)}
 })
 fs.writeFileSync(path.join(out,w+'-'+mode+'-'+label+'-details.json'),JSON.stringify({frozen,record},null,1))
 const file=photoFile(w,mode,label)
 const buffer=await p.screenshot({path:file,animations:'allow',type:'png',fullPage:false,timeout:12000})
 const {data,info}=await sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject:true})
 assert.equal(info.width,w)
 const r={label,width:info.width,height:info.height,sha256:digest(data),n:record.cards.length,volume:record.volume,fold:record.fold,hash:digest(JSON.stringify(record.cards)),saved:record.saves.map(v=>v===null?'none':digest(v)),locked:record.cards.filter(c=>c.lock).length,chosen:record.cards.filter(c=>c.selected==='true').map(c=>c.name),text:record.text}
 const missing=record.cards.flatMap(c=>c.pics.filter(x=>!x[2]||!x[3]))
 if(missing.length)console.log('missing',missing.length,JSON.stringify(missing.slice(0,3)))
 assert.ok(record.cards.every(c=>c.pics.every(x=>x[2]>0&&x[3]>0)))
 assert.equal(r.volume.tracks.length,1)
 assert.equal(r.volume.state,'running')
 assert.equal(r.volume.playing.length,1)
 assert.ok(r.volume.tracks.flatMap(t=>t.gains).some(n=>n>0))
 if(mode==='trial'){
  const source=await sharp(photoFile(w,'current',label)).ensureAlpha().raw().toBuffer()
  assert.equal(source.length,data.length)
  let different=0,box=[info.width,info.height,0,0]
  for(let i=0;i<data.length;i+=4)if(data.readUInt32BE(i)!==source.readUInt32BE(i)){
    const x=(i>>2)%info.width,y=Math.floor((i>>2)/info.width)
    different++
    box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)]
  }
  r.different=different;if(different)r.box=box
 }
 console.log(mode,w,label,'cards',r.n,'locks',r.locked,'collapsed',r.fold,'pixels',r.different,JSON.stringify(r.box||[]))
 return r
}
const clickUI=async(p,sel)=>{await sel.first().click({timeout:8000});await p.waitForTimeout(200)}
const exact=(p,name)=>p.getByRole('button',{name,exact:true})
async function interact(p,mode,w,full=true){
 const rows=[]
 const shot=async key=>{rows.push(await record(p,mode,w,key))}
 const to=async key=>{await press(p,key);await p.locator('button.mh-mb-card').first().waitFor({timeout:9000})}
 const back=async ()=>{await press(p,'M/B管理');await exact(p,labels.base).waitFor({timeout:8000})}
 if(process.env.WARM){
   for(const k of ['base','masu','roster']){
     await to(k)
     await p.evaluate(async()=>{await document.fonts.ready;await Promise.allSettled([...document.images].map(i=>i.decode()))})
     await p.waitForTimeout(750)
     await back()
   }
 }
 await p.waitForTimeout(1500)
 for(const k of ['base','masu','roster']){
   await to(k)
   await shot(k)
   const row=rows.at(-1)
   assert.equal(row.n,k==='base'?8:k==='masu'?24:32)
   if(k!=='base')assert.equal(row.locked,3)
   if(k==='roster'){
     assert.equal(row.chosen.length,8)
     const first=p.locator('button.mh-mb-card.is-masu').first()
     const name=await first.locator('.mh-monster-card-name').textContent()
     const selected=await first.getAttribute('aria-pressed')
     await clickUI(p,first)
     assert.notEqual(await first.getAttribute('aria-pressed'),selected)
     await shot('choice')
     if(selected!=='true')assert.ok(rows.at(-1).chosen.includes(name))
     assert.deepEqual(row.saved,rows.at(-1).saved)
     if(full){
       await clickUI(p,p.locator('[data-monster-sort-label]'))
       await clickUI(p,exact(p,'総合力'))
       await clickUI(p,exact(p,'閉じる'))
       await shot('power')
       await clickUI(p,exact(p,'種族'))
       await clickUI(p,exact(p,'モッチー種'))
       await clickUI(p,exact(p,'閉じる'))
       await shot('lineage')
       assert.ok(rows.at(-1).n>0&&rows.at(-1).n<row.n)
       await clickUI(p,p.locator('[data-monster-sort-label]'))
       await clickUI(p,exact(p,'表示設定'))
       for(const t of ['ベースモン','マスモン','合体済み','限界突破済み'])await clickUI(p,exact(p,t))
       await clickUI(p,exact(p,'閉じる'))
       await shot('active')
       await clickUI(p,p.locator('[data-monster-sort-label]'))
       await clickUI(p,exact(p,'種族'))
       await clickUI(p,exact(p,'ザン種'))
       await clickUI(p,exact(p,'閉じる'))
       await shot('no-roster')
       await back()
       await press(p,'base')
       await shot('no-base')
       await back()
       await press(p,'masu')
       await shot('no-masu')
       assert.ok(rows.slice(-3).every(v=>v.n===0))
       await clickUI(p,p.locator('[data-monster-sort-label]'))
       await clickUI(p,exact(p,'種族'))
       await clickUI(p,exact(p,'モッチー種'))
       await clickUI(p,exact(p,'閉じる'))
       await back()
       await to('masu')
       await shot('masu-revisit')
       await back()
       await to('base')
       await shot('base-revisit')
     }
   }
   await back()
 }
 return rows
}
async function run(mode,b,w,h){
 const start=await begin(b,mode,w,h,24)
 const {p,context,stats,scripts}=start
 try{
  const rows=await interact(p,mode,w,process.env.FULL!=='0')
  assert.deepEqual(stats.errors,[]);assert.deepEqual(stats.failed,[]);assert.deepEqual(stats.miss,[])
  assert.equal(stats.foreign,0)
  const rec={engine,version:b.version(),revision:meta.revision,w,h,mode,rows,stats,scripts}
  fs.writeFileSync(path.join(out,w+'-'+mode+'.json'),JSON.stringify(rec,null,2))
  if(mode==='trial'){
    const current=JSON.parse(fs.readFileSync(path.join(out,w+'-current.json')))
    rows.forEach((r,i)=>{
      const c=current.rows[i]
      for(const k of ['hash','saved','width','height','chosen','n','locked','label'])assert.deepEqual(r[k],c[k],k+' '+r.label+' '+w)
      const av=v=>[v.enabled,v.state,v.bgm,v.se,v.playing,[...new Set(v.tracks.map(t=>t.gains.join('/')))].sort()]
      assert.deepEqual(av(r.volume),av(c.volume))
    })
  }
 }catch(e){
  console.error('At',mode,w,stats.errors,await p.evaluate(()=>document.body.innerText.slice(-200)))
  await p.screenshot({path:path.join(out,w+'-'+mode+'-issue.png')}).catch(()=>{})
  throw e
 }finally{await context.close()}
}
if(require.main===module)(async()=>{
 const b=await browserStart()
 try{
   for(const [w,h] of sizes){
     if(process.env.WIDTHS&&!process.env.WIDTHS.split(',').includes(String(w)))continue
     for(const mode of (process.env.MODES||'current,trial').split(','))await run(mode,b,w,h)
   }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
module.exports={record,interact,clickUI,exact,out,photoFile}
