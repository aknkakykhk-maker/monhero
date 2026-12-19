'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=process.cwd(),fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.resolve('tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
async function launch(width,engine,sourceRoot){
 const height=width===844?390:width===320?568:844;
 const b=await pw[engine].launch(engine==='webkit'?{executablePath:process.env.WK}:{executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width,height},deviceScaleFactor:2,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const sb=createFakeSupabase(),files=new Map(),missing=new Set();
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.protocol==='blob:')return r.continue();
  if(u.hostname.endsWith('.supabase.co'))return sb.handle(r);
  if(u.origin!=='https://sky.test')return r.abort();
  const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
  if(!f.startsWith(root+'/monster-hero/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
   console.warn('Missing file',file);missing.add(file);return r.fulfill({status:404,body:''});
  }
  let body=fs.readFileSync(f);
  files.set(file,body.length);
  if(file.endsWith('/data/rhythm-mode.js')){
   body=fs.readFileSync(path.join(sourceRoot,file));
  }
  if(file.endsWith('/game-system.compiled.js')){
   const code=require('./serve.cjs')(body.toString('utf8'),sourceRoot),pos=code.indexOf('_root.render(React.createElement(MhErrorBoundary');
   assert(pos>0);
   body=Buffer.from(code.slice(0,pos)+
    "document.getElementById('loading')?.remove();window.enter=("+start.toString()+");");
  }
  return r.fulfill({body,contentType:pwMime(f)});
 });

 function start(id,variant,photo){
  let seed=717;
  Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const song=RHYTHM_SONGS.find(s=>s.songId===id),difficulty=RHYTHM_PLAY_DIFFICULTIES.find(d=>d.id==='HELL');
  if(!song?.difficulties.HELL)throw new Error('No chart '+id);
  const settings=normalizeRhythmSettings({autoEffectDown:false,renderQuality:'HIGH',noteDrawMode:'STANDARD'});
  if(photo){
   const start=Audio_.startRhythmTrack;
   Audio_.startRhythmTrack=async(...args)=>{
    const track=await start(...args);
    return new Proxy(track,{get:(o,k)=>k==='songTimeMs'?()=>window.songClock:o[k]});
   };
  }
  const options={song,difficulty,settings,bestRecord:null,monsterEntries:[],regularSolo:true,onComplete:()=>{},onExit:()=>{}};
  window.songClock=0;
  window.bridge=RHYTHM_TOUCH_BRIDGE;
  window.pointOf=n=>{
    const area=document.querySelector('[data-rhythm-play-area]');
    const rect=RHYTHM_GESTURE_RUNTIME.areaRect(area)||area.getBoundingClientRect();
    const ratio=RHYTHM_JUDGMENT_LINE_Y.ratio;
    const l=rhythmProjectBoundary(0,ratio),r=rhythmProjectBoundary(RHYTHM_LANE_COUNT,ratio);
    const c=Number.isFinite(n.subLane)?(n.subLane+(n.subLaneWidth??2)/2)/2:n.lane+0.5;
    return {clientX:rect.left+rect.width*(l+c*(r-l)/RHYTHM_LANE_COUNT),clientY:rect.top+rect.height*ratio};
  };
  _root.render(React.createElement('div',{className:'flex flex-col relative h-full w-full overflow-hidden'},React.createElement(RhythmTapTest,options)));
  return {settings,notes:song.difficulties.HELL.notes.length};
 }
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error('ERR',e.message,e.stack?.slice(0,300))});
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,190))});
 p.setDefaultTimeout(22000);
 await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:60000});
 await p.waitForFunction(()=>!!window.enter);
 async function play(id,variant='base',photo=true){
  await p.evaluate(({id,variant,photo})=>{window.photoAt=photo||Infinity;window.sampleArgs=[id,variant,photo];document.addEventListener('click',()=>window.choice=enter(...sampleArgs),{once:true})},{id,variant,photo});
  await p.mouse.click(5,5);
  await p.waitForFunction(()=>window.__mhTestHooks?.rhythmNotes?.()?.length>0);
  await p.waitForFunction(()=>window.__mhTestHooks?.rhythmSongMs?.()===0);
  await p.waitForTimeout(100);

 }
 return {p,b,ctx,files,missing,errors,play};
}
module.exports=launch;
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',m4a:'audio/mp4',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
