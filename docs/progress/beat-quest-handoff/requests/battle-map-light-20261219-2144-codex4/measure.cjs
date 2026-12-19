// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require('playwright');
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const [variant='base',shape='portrait',scene]=process.argv.slice(2),engine=process.env.CHROME?'chromium':'webkit';
assert(['base','repeat'].includes(variant)&&['map','Dino','Moo'].includes(scene)&&['portrait','landscape','small'].includes(shape));
const {quietBootSeed,updateNoticeSeed,loginBonusDoneSeed}=fromRoot('tools/boot/quiet-boot-seed.js');
const song='toriko';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine,variant,phases:{},errors:0};
const {sha,compare}=require('./strict.cjs');

const files=new Map();out.audioFiles={};out.calls=[];let phase='boot';
(async()=>{
 const b=await pw[engine].launch({executablePath:process.env.CHROME||process.env.WK});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:shape==='portrait'?{width:390,height:844}:shape==='small'?{width:320,height:568}:{width:844,height:390},deviceScaleFactor:Number(process.env.DPR||3),serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const sb=createFakeSupabase();
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.protocol==='blob:')return r.continue();
  if(u.hostname.endsWith('.supabase.co')){out.calls.push([r.request().method(),u.pathname]); return sb.handle(r);}
  if(u.origin!=='https://sky.test')return r.abort();
  const file=decodeURIComponent(u.pathname).slice(1),f=path.resolve(file);
  if(!f.startsWith(root+'/monster-hero/')||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){
   console.warn('Missing file',file);missing.add(file);return r.fulfill({status:404,body:''});
  }
  let body=fs.readFileSync(f);const originalBytes=body.length;
  if (file.endsWith('game-system.compiled.js')||file.endsWith('/60-app.js'))body=Buffer.from(change(body.toString()));
  if(file.endsWith('.mp3'))out.audioFiles[file]=sha(body);
  if(!files.has(file))files.set(file,{phase,bytes:originalBytes,prefetch:r.request().headers()['x-mh-prefetch']==='1'});
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);
 await ctx.addInitScript(quietBootSeed());await ctx.addInitScript(updateNoticeSeed());await ctx.addInitScript(loginBonusDoneSeed());
 await ctx.addInitScript(()=>{
   const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
   put('mh_intro_done',true);put('mh_assistant_selected_v1','mua');put('mh_assistant_unlock_seen_v1',true);
   put('mh_masu_level_cap_compensation_notice_seen_v1',true);put('mh_gold',1000);
 });

 await ctx.addInitScript(()=>{
   window.__gains=[];window.__starts=0;
   const create=AudioContext.prototype.createGain, start=AudioBufferSourceNode.prototype.start;
   AudioContext.prototype.createGain=function(...args){const g=create.apply(this,args);if(window.__gains.length<4)window.__gains.push(g);return g};
   AudioBufferSourceNode.prototype.start=function(...args){window.__starts++;return start.apply(this,args)};
 });
 const p=await ctx.newPage();
 await p.clock.install({time:new Date('2026-12-19T12:00:00Z')});
 await p.addInitScript(()=>{let seed=20261122;window.__vcReseed=n=>seed=20261122+n*7919;Math.random=()=>((seed=seed*16807%2147483647)/2147483647)});
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 await p.exposeFunction("startMeter",name=>{phase=name});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=45000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 out.closed=0;
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++){out.closed++;await wait(450)}};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:6000});

 const dest=process.env.OUT||fs.mkdtempSync(path.join(require('os').tmpdir(),'battle-map-'));
 fs.mkdirSync(dest,{recursive:true});console.log('Output',dest);
 const line=path.join(dest,'final-'+shape+'-'+scene);
 function change(src){
   const a='rhythmDemoSongs(RHYTHM_SONGS).find(song => song.songId === rhythmPreviewSongId) || null';
   const b='rhythmHistoryReleased ? rhythmHistoryEntries(Date.now()).length : 0';
   if(!src.includes('const rhythmPreviewSong = '+a))return src;
   assert(src.includes('const rhythmHistoryCount = '+b));
   const hook=`
   const [,bumpTest]=React.useReducer(i=>i+1,0);
   window.__state=gameState;
   window.__paint=()=>ReactDOM.flushSync(()=>bumpTest());
   window.__stats=window.__stats||{renders:0,looks:0,counts:0};
   window.__stats.renders++;
   const previewBase=()=>{window.__stats.looks++;return ${a}};
   const previewTest=()=>RHYTHM_PREVIEW_SCREENS.includes(gameState)?previewBase():null;
   `;
   return src.replace('const rhythmPreviewSong = '+a,hook+'const rhythmPreviewSong = window.__try ? previewTest() : previewBase()')
      .replace('const rhythmHistoryCount = '+b,`
      const historyBase=()=>{window.__stats.counts++;return ${b}};
      const historyTest=()=>gameState==='PROFILE'?historyBase():0;
      window.__steps=[previewBase,previewTest,historyBase,historyTest];
      const rhythmHistoryCount = window.__try ? historyTest() : historyBase()`);
 }
 const clickSel=async sel=>{await p.waitForSelector(sel,{state:'attached',timeout:8000});await p.evaluate(s=>document.querySelector(s).click(),sel);await wait(400)};
 async function capture(name){
   await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now()+150)));
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.width&&x.height&&x.getBoundingClientRect().width).map(x=>x.decode()));});
   const allStorage=[],saves=[],states=[],frames=[],audio=[],controls=[],stats=[],signals=[],calls=[],renders=[];
   for(const trial of [false,true]){
     await p.evaluate(trial=>{
       __vcReseed(30);
       window.__try=trial;
       window.__stats={renders:0,looks:0,counts:0};
       window.__paint();
       for(const a of document.getAnimations()){a.pause();a.currentTime=1400;}
     },trial);
     await wait(200);
     const info=await p.evaluate(()=>{
       const {enabled,bgmVolumePct,seVolumePct,playing,level,ctxState,sampleRate}=__mhAudioDiagnose();
       const st=Object.keys(localStorage).filter(k=>k.startsWith('mh_')).sort().map(k=>[k,localStorage.getItem(k)]);
       return {stats:__stats,state:__state,st,level,audio:{enabled,bgmVolumePct,seVolumePct,playing,ctxState,sampleRate,starts:__starts,gains:__gains.slice(0,2).map(g=>g.gain.value)},controls:[...document.querySelectorAll('button')].map(b=>[b.innerText,b.disabled,b.getAttribute('aria-label'),b.getBoundingClientRect().toJSON()])};
     });
     console.log(name,trial,info.state,info.stats,info.level,info.audio.gains,info.audio.playing,info.controls.length);
     allStorage.push(Object.fromEntries(info.st));saves.push(sha(JSON.stringify(info.st)));controls.push(sha(JSON.stringify(info.controls)));states.push(info.state);audio.push(info.audio);signals.push(info.level);stats.push(info.stats);calls.push(out.calls.length);
     frames.push(await p.screenshot({path:line+'-'+name+(trial?'-after':'-before')+'.png'}));
   }
   const changedKeys=[...new Set(allStorage.flatMap(Object.keys))].filter(k=>allStorage[0][k]!==allStorage[1][k]);console.log('changedKeys',changedKeys);
   const comparison=compare(...frames);console.log('diff',comparison.differentPixels,'storage',saves[0]===saves[1],'controls',controls[0]===controls[1]);
   await p.clock.resume();await p.evaluate(v=>window.__repeatTest=v,variant==='repeat');const timings=await p.evaluate(()=>{
    const snap=()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.startsWith('mh_')).sort().map(k=>[k,localStorage.getItem(k)]));
    const old=snap();window.__try=false;window.__paint();const now=snap();window.__try=true;window.__paint();const result=snap();
    const storage={count:Object.keys(localStorage).filter(k=>k.startsWith('mh_')).length,base:old===now,trial:now===result};
    const pair=(fn,n)=>{const a=[],b=[];for(let r=0;r<(window.__repeatTest?34:14);r++)for(const t of (r%2?[true,false]:[false,true])){
     const then=performance.now();for(let i=0;i<n;i++)fn(t);const elapsed=performance.now()-then;
     if(r>2)(t?b:a).push(elapsed);
    }return {n,base:a,trial:b}};
    const z=window.__steps;
    const sizes=[RHYTHM_SONGS.length,rhythmHistoryEntries(Date.now()).length];
    const songs=pair(t=>z[t?1:0](),1000),history=pair(t=>z[t?3:2](),1000);
    const redraw=pair(t=>{window.__try=t;window.__paint()},12);
    window.__try=false;for(const a of document.getAnimations())a.play();
    return {storage,sizes,songs,history,redraw};
   });
   out.phases[name]={comparison,changedKeys,saves,states,controls,audio,signals,stats,calls,timings};fs.writeFileSync(line+'.json',JSON.stringify(out,null,2));
   console.log('cost',timings);
   assert.equal(comparison.differentPixels,0);
   assert.deepEqual(controls[0],controls[1]);
   assert.deepEqual(saves[0],saves[1]);
   assert.deepEqual(audio[0],audio[1]);
   assert.equal(calls[0],calls[1]);
   assert(timings.storage.base && timings.storage.trial);
   assert.equal(out.errors,0);assert.equal(missing.size,0);
 }
 try{
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  await p.locator('.mhb-start').tap();await wait(2500);await p.locator('.mh-title-start').tap();
  await until(()=>document.querySelector('.mh-home-player'));await wait(1800);await close();await wait(700);
  out.viewport=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);console.log('viewport',out.viewport);
  if(scene==='map'){await capture('map');out.missing=[...missing];fs.writeFileSync(line+'.json',JSON.stringify(out,null,2));return;}
  await clickSel('button[aria-label="設定"]');await wait(400);
  assert(await click('^ヘルプ'));await wait(900);assert(await click('💊'));await wait(900);
  await clickSel('[data-debug-battle-setup]');await clickSel('[data-debug-battle-mode-option="challenge"]');
  await clickSel('[data-debug-battle-difficulty="Hard"]');await clickSel('[data-debug-battle-enemy="'+scene+'"]');
  console.log('preCombat',await p.evaluate(()=>[__state,__stats,!!window.__try]));await clickSel('[data-debug-battle-start]');await wait(3900);
  await p.waitForSelector('[data-enemy-bar]',{timeout:10000});
  console.log((await p.locator('body').innerText()).slice(0,210));
  await capture(scene);
  out.missing=[...missing];fs.writeFileSync(line+'.json',JSON.stringify(out,null,2));
 }catch(e){console.log(e,await p.evaluate(()=>document.body.innerText.slice(0,300)).catch(()=>''));await p.screenshot({path:line+'-error.png'}).catch(()=>{});process.exitCode=1}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
