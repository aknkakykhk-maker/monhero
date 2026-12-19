'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const {root,game,get,lib,read,dir,project,files,logs,digest}=require('./proj.cjs')
process.env.QA_ROOT=root
const {contextFor,prepare,boot,launch}=require('./page.cjs')
const meta=fs.existsSync(path.join(root,'game-revision.json'))?JSON.parse(read(path.join(root,'game-revision.json'))):
 {revision:require('node:child_process').execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),complete:fs.existsSync(path.join(game,'game-system.compiled.js'))}
assert.ok(meta.complete)
const {localToneJs}=require(path.join(root,'tools/repo/tone-path.js')),tone=localToneJs()
const audio=get('src/parts/14-audio.jsx'),cdn=audio.match(/s.src = '(https:.*Tone.js)'/)[1]
assert.ok(audio.includes('sha384-'+crypto.createHash('sha384').update(fs.readFileSync(tone.file)).digest('base64'))&&cdn.includes('/'+tone.version+'/'))
const engine=process.env.BROWSER||'chromium'
const all=get('data/ally-monsters.js').split('const ALL_PLAYER_MONSTERS = {')[1].split('\n};')[0]
const bases=[...all.matchAll(/\bid:\s*'([a-zA-Z0-9_]+)'/g)].map(m=>m[1])
const starter=['Mocchi','Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro']
assert.ok(starter.every(id=>bases.includes(id)))
const labels={base:'ベースモン一覧',masu:'マスモン一覧(バトル)',roster:'モンスター編成'}
const browserStart=()=>engine==='webkit'?lib('playwright').webkit.launch({headless:true,executablePath:process.env.WEBKIT_BIN||undefined}):process.env.STILL?lib('playwright').chromium.launch({headless:true,args:['--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run','--disable-gpu-compositing','--disable-partial-raster','--disable-gpu-rasterization','--force-color-profile=srgb']}):launch()
const projected=new Map()
const sizes=[[390,844],[320,568],[844,390]]
async function begin(browser,mode,w=390,h=844,n=24,config={}){
 const context=await contextFor(browser,w,h),scripts=[],sounds=[]
 const override=async(r,u,f)=>{
   if(u.pathname.includes('/audio/'))sounds.push(path.basename(u.pathname))
   if(!/\/(game-system\.compiled|game\/(59-screen-masu-mons|60-app|11-masu-progression))\.js$/.test(u.pathname))return false
   let code=read(f)
   const parts=[59,60].filter(m=>code.includes(m===59?'function MasuMonsScreen(':'const renderMonsterCardBody ='))
   if(!parts.length&&(!config.count||!code.includes('const masuPowerOf =')))return false
   scripts.push({name:path.basename(f),parts,sha256:digest(code)})
   if(mode==='trial'&&parts.length){
     if(!projected.has(f)){
       for(const m of parts)code=project(code,m)
       projected.set(f,code)
     }else code=projected.get(f)
   }
   if(config.count&&code.includes('const masuPowerOf =')){
     for(const id of ['normalizeMasuProgression','masuBondLevelInfo','masuPowerOf','monsterPowerOf']){
       const block='const '+id+' = '
       assert.ok(code.split(block).length===2)
       code=code.replace(block,'const '+id+' = (...args) => { window.__counts.'+id+'++;return $raw'+id+'(...args); };\nconst $raw'+id+' = ')
     }
   }
   if(mode==='current'&&!config.count)return false
   await r.fulfill({status:200,contentType:'application/javascript; charset=utf-8',body:code});return true
 }
 const {page:p,stats}=await prepare(context,{override})
 await p.route(/^blob:http:\/\/127\.0\.0\.1:17961\//,r=>r.continue())
 if(process.env.DIAG)p.on('requestfailed',r=>console.log('requestfailed',r.url().slice(0,78),r.failure()))
 await p.route(cdn,r=>r.fulfill({path:tone.file,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}}))
 if(config.fixed!==false)await p.clock.setFixedTime(new Date('2026-12-19T14:30:00.000Z'))
 await p.addInitScript(({n,starter,bases,many})=>{
   window.__counts={normalizeMasuProgression:0,masuBondLevelInfo:0,masuPowerOf:0,monsterPowerOf:0}
   const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v))
   const roster=n>0?['masu:sim-0',...starter.slice(1)]:starter
   const kinds=many?bases:starter
   put('mh_bubble_collapsed_v1',{'screen:monsterList':true,'screen:masuList':true,'roster:monster':true})
   put('mh_unlocked_monsters',kinds);put('mh_monster_roster',roster)
   put('mh_masu_mons',Array.from({length:n},(_,i)=>({
     id:'sim-'+i,baseId:kinds[i%kinds.length],name:['もっち','みはりばん','いしのこ','ゆきのはしりや','きのみ','ほしのはな','くろいかべ','しずく'][i%8]+(1+Math.floor(i/8)),
     bondXp:410*(i+1),levelCap:i%4===0?100:50,colors:i===1?['#c7a131']:[],
     distAptPoints:i%3===0?i+13:0,rebirthCount:i%5===3?2:0,reincarnateCount:i%4===1?1:0,
     transcended:i%7===2,transcendPoints:i%7===2?13:0,soulRankStage:i===1?2:0,
     fusionHistory:i%3===2?[{name:'ほのお'}]:[]
   })))
   if(n>2){put('mh_masu_locked_v1',['sim-2','sim-0']);put('mh_masu_lock_rebirth_v1',['sim-1','sim-0'])}
   const connections=new WeakMap(),starts=[]
   const cn=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(...args){
     const v=cn.apply(this,args);connections.set(this,args[0]);return v
   }
   const disconnect=AudioNode.prototype.disconnect
   AudioNode.prototype.disconnect=function(...args){
     const v=disconnect.apply(this,args)
     if(!args.length||connections.get(this)===args[0])connections.delete(this)
     return v
   }
   const stop=AudioBufferSourceNode.prototype.stop
   AudioBufferSourceNode.prototype.stop=function(...args){
     const ret=stop.apply(this,args),s=starts.find(t=>t.node===this)
     if(s)s.stopAt=args[0]??0
     return ret
   }
   const begin=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
     const res=begin.apply(this,args)
     if(this.buffer?.duration>5){
       const src={node:this,when:args[0]||this.context.currentTime,offset:args[1]||0,stopAt:Infinity,dur:Math.round(this.buffer.duration*1000),loop:this.loop}
       starts.push(src);this.addEventListener('ended',()=>src.ended=true)
     }
     return res
   }
   window.__volumes=()=>{
     const a=window.__mhAudioDebug(),d=window.__mhAudioDiagnose()
     const tracks=starts.filter(t=>{
       const now=t.node.context.currentTime
       return !t.ended&&connections.has(t.node)&&t.when<=now&&now<t.stopAt&&(t.loop||now<t.when+t.node.buffer.duration-t.offset)
     }).map(t=>{
       const gains=[];let at=t.node
       for(let i=0;i<15&&at;i++,at=connections.get(at))if(at.gain)gains.push(Math.round(at.gain.value*1e6)/1e6)
       return {loop:t.loop,dur:t.dur,gains}
     })
     return {enabled:a.enabled,state:a.ctxState,playing:a.playing,bgm:d.bgmVolumePct,se:d.seVolumePct,tracks}
   }
 },{n,starter,bases,many:config.many||false})
 if(config.before)await config.before(p)
 try{
   await boot(p)
   if(config.debug)console.log('boot',stats.errors,stats.failed,await p.locator('[data-home-fac=management]').count())
   await p.locator('[data-home-fac=management]:visible').first().click({timeout:8000})
   await p.getByRole('button',{name:labels.masu,exact:true}).waitFor({timeout:9000})
   await p.waitForFunction(()=>window.__mhAudioDebug().playing.length===1,{},{timeout:8000})
   await p.waitForTimeout(700)
   return {context,p,stats,scripts,sounds,mode,n}
 }catch(e){
   console.log('boot fail',stats.errors.slice(-3),stats.failed.slice(-3),scripts.map(s=>s.name),await p.evaluate(()=>document.body.innerText.slice(-268)))
   throw e
 }
}
const press=async(p,k)=>{await p.getByRole('button',{name:labels[k]||k,exact:true}).first().click({timeout:6000})}
module.exports={begin,browserStart,engine,meta,press,bases,starter,labels,sizes}
