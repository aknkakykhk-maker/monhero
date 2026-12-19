'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=process.cwd(),fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.resolve('tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const {installPlayer}=fromRoot('tools/playbot/scenarios/rhythm.js');
const {touchInputSource}=fromRoot('tools/playbot/lib/touch-input.js');
async function launch(width=390,engine='chromium',dpr=2){
 const height=width===844?390:width===320?568:844;
 const b=await pw[engine].launch(engine==='webkit'?{executablePath:process.env.WK}:{executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--hide-scrollbars','--force-device-scale-factor=2']});
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width,height},deviceScaleFactor:dpr,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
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
   body=Buffer.from(require('./view.cjs').renderScript(body.toString('utf8')));
  }
  if(file.endsWith('/game-system.compiled.js')){
   const code=require('./view.cjs').screenScript(body.toString('utf8')),pos=code.indexOf('_root.render(React.createElement(MhErrorBoundary');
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
  const audio=Audio_.startRhythmTrack;
  Audio_.startRhythmTrack=async(...args)=>{
   const track=await audio(...args);
   return new Proxy(track,{get(obj,k){
    if(k==='start')return (...a)=>{const result=track.start(...a);movie.start();return result};
    if(k==='ended')return ()=>movie.ms>=obj.durationMs;
    if(k==='songTimeMs'||k==='rawSongTimeMs')return ()=>movie.ms;
    return obj[k];
   }});
  };
  const options={song,difficulty,settings,bestRecord:null,monsterEntries:[],regularSolo:true,onComplete:()=>{},onExit:()=>{}};
  film(RHYTHM_CANVAS_RENDERER,RHYTHM_STAGE_HUD,variant,RHYTHM_VISUAL_CLOCK);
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
  for(const s of ['backdrop.js','ink.js','film.js','deck.js'])await p.addScriptTag({path:path.join(__dirname,s)});
  await p.addStyleTag({path:path.join(__dirname,'preview.css')});
  await p.evaluate(({id,variant,photo})=>{window.photoAt=photo||Infinity;window.sampleArgs=[id,variant,photo];document.addEventListener('click',()=>window.choice=enter(...sampleArgs),{once:true})},{id,variant,photo});
  await p.mouse.click(5,5);
  await p.waitForFunction(()=>window.__mhTestHooks?.rhythmNotes?.()?.length>0);
  if(variant==='depth')await p.evaluate(()=>fitSkyDeck());
  // Input follows the project playbot.
  const touch=await p.evaluate(()=>{try{new Touch({identifier:1,target:document.body});return true}catch{return false}});
  const bot={sigma:0,missRate:0,seed:7,human:false,persona:'center',input:touch?'ios':'mouse',dropRate:0,lateRate:0,touchSrc:touch?touchInputSource:touchInputSource.replace("pointerType: 'mouse'","pointerType: 'touch'")};

  // This playbot aims at the ground by default. Aim its air finger at the existing upper line.
  const player=installPlayer.toString().replace('const p = fingerAt(c, hab, null, now);',
   'const p = fingerAt(c, hab, null, now);if(n.skyHeight>0){const r=area.getBoundingClientRect();p.y=r.top+r.height*rhythmSkyLineRatio()}');
  const controls=player.replace('if(n.skyHeight>0)', 'if(n.skyHeight>0||rhythmSlideSkyAt(real.get(n.index)||n,now)>.5)')
   .replace('const pos = fingerAt(laneOfHold(a.n, now), a.hab, a.drift, now);',
    'const pos = fingerAt(laneOfHold(a.n, now), a.hab, a.drift, now); const lift=rhythmSlideSkyAt(real.get(a.n.index)||a.n,now); if(lift>0)pos.y-=area.getBoundingClientRect().height*RHYTHM_SKY_LIFT.ratio*lift;');
  const botResult=await p.evaluate('('+controls+')('+JSON.stringify(bot)+')');
  assert(botResult.ok);await p.waitForFunction(()=>window.movie?.active,null,{polling:50,timeout:35000});
 }
 return {p,b,ctx,files,missing,errors,play};
}
module.exports=launch;
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',m4a:'audio/mp4',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
