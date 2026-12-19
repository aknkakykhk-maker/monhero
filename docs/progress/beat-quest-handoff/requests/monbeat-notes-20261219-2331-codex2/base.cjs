'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=process.cwd(),fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.resolve('tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const {installPlayer}=fromRoot('tools/playbot/scenarios/rhythm.js');
const {touchInputSource}=fromRoot('tools/playbot/lib/touch-input.js');
async function launch(width=390,engine='chromium'){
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
  if(photo){
   const start=Audio_.startRhythmTrack;
   Audio_.startRhythmTrack=async(...args)=>{
    const track=await start(...args),now=track.songTimeMs.bind(track);
    return new Proxy(track,{get:(o,k)=>k==='songTimeMs'?()=>Math.min(window.photoAt,now()):o[k]});
   };
  }
  const options={song,difficulty,settings,bestRecord:null,monsterEntries:[],regularSolo:true,onComplete:()=>{},onExit:()=>{}};
  window.skin=variant;
  preview(RHYTHM_CANVAS_RENDERER,RHYTHM_STAGE_HUD,variant,photo,RHYTHM_VISUAL_CLOCK,RHYTHM_STAGE_CANVAS);
  window.swatches=RHYTHM_NOTE_SWATCH_KINDS.map(x=>x.id);window.swatch=(g,kind,w,h)=>RHYTHM_CANVAS_RENDERER.drawSwatch(g,kind,w,h);
  window.inspectIdea=()=>({renderer:RHYTHM_CANVAS_RENDERER.backend,stage:document.querySelector('[data-rhythm-stage]')?.outerHTML.slice(0,230),notes:song.difficulties.HELL.notes.length});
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
  for(const s of ['backdrop.js','ink.js','preview.js'])await p.addScriptTag({path:path.join(__dirname,s)});
  await p.addStyleTag({path:path.join(__dirname,'preview.css')});
  await p.evaluate(({id,variant,photo})=>{window.photoAt=photo||Infinity;window.sampleArgs=[id,variant,photo];document.addEventListener('click',()=>window.choice=enter(...sampleArgs),{once:true})},{id,variant,photo});
  await p.mouse.click(5,5);
  await p.waitForFunction(()=>window.__mhTestHooks?.rhythmNotes?.()?.length>0);
  // Input follows the project playbot.
  const touch=await p.evaluate(()=>{try{new Touch({identifier:1,target:document.body});return true}catch{return false}});
  const bot={sigma:0,missRate:0,seed:7,human:false,persona:'center',input:touch?'ios':'mouse',dropRate:0,lateRate:0,touchSrc:touch?touchInputSource:touchInputSource.replace("pointerType: 'mouse'","pointerType: 'touch'")};

  // For the separate air-and-ground photo, keep both playbot fingers down on the last chord.
  // This playbot aims at the ground by default. Aim its air finger at the existing upper line.
  const player=installPlayer.toString().replace('const p = fingerAt(c, hab, null, now);',
   'const p = fingerAt(c, hab, null, now);if(n.skyHeight>0){const r=area.getBoundingClientRect();p.y=r.top+r.height*rhythmSkyLineRatio()}');
  const controls=id==='beyond_the_same_sky'?player.replace("setTimeout(() => fire('pointerup', id, p), 45 + rand() * 30);","if(n.timeMs!==26328)setTimeout(() => fire('pointerup', id, p), 45 + rand() * 30);"):player;
  const botResult=await p.evaluate('('+controls+')('+JSON.stringify(bot)+')');
  assert(botResult.ok);await p.waitForFunction(()=>window.__mhTestHooks?.rhythmSongMs?.()>200);
 }
 return {p,b,ctx,files,missing,errors,play};
}
module.exports=launch;
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',m4a:'audio/mp4',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
