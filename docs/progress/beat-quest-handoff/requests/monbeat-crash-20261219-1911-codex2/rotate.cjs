// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const [engine='chromium',route='rotate']=process.argv.slice(2),wk=engine==='webkit';
assert(['fixed','rotate'].includes(route)&&['webkit','chromium'].includes(engine));
const song='toriko',diff='HARD';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine,route,phases:{},errors:0};
(async()=>{
 const b=await pw[engine].launch(wk?{executablePath:process.env.WK}:{executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices[wk?'iPhone 13':'Pixel 5'],viewport:wk?{width:390,height:844}:{width:360,height:740},deviceScaleFactor:wk?3:2,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const sb=createFakeSupabase();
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
  const body=fs.readFileSync(f);
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);
 // Count first 2D contexts at their initial drawing size. WeakSet never keeps the source alive.
 await ctx.addInitScript(()=>{
   const orig=HTMLCanvasElement.prototype.getContext,seen=new WeakSet();
   window.work={created:0,bytes:0,lost:0};
   HTMLCanvasElement.prototype.getContext=function(kind,...args){
     const g=orig.call(this,kind,...args);
     if(g&&kind==='2d'&&!seen.has(this)&&!this.isConnected){
       seen.add(this);window.work.created++;window.work.bytes+=this.width*this.height*4;
     }
     return g;
   };
   document.addEventListener('webglcontextlost',()=>window.work.lost++,true);
 });
 const p=await ctx.newPage();
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=16000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 const record=async label=>{
  const data=await p.evaluate(()=>{
    const held=Object.fromEntries(MEM_HELD.list().map(v=>[v.name,v.mb]));
    return {w:innerWidth,h:innerHeight,songMs:Math.round(window.__mhTestHooks?.rhythmSongMs?.()||0),
      visible:document.visibilityState==='visible',playing:!!document.querySelector('[data-rhythm-play-area]'),
      liveMP:+(Array.from(document.querySelectorAll('canvas')).reduce((t,x)=>t+x.width*x.height,0)/1e6).toFixed(3),
      text:held['演奏の字の取り置き'],light:held['演奏の光の絵'],images:held['握る絵'],audio:Audio_.heldAudioMB(),
      count:window.work.created,created:+(window.work.bytes/1048576).toFixed(2),lost:window.work.lost};
  });
  assert(data.visible);out.phases[label]=data;
  console.error(label,JSON.stringify(data));
 };
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++)await wait(450)};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:6000});
 try{
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load'});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  await press('button:has-text("TAP TO START")');await wait(2200);
  await press('button[aria-label="トップ画面へ進む"]');await wait(2500);await close();
  await until(()=>document.querySelector('[data-home-fac="rhythm"]'));await record('homeBefore');
  await p.evaluate(()=>document.querySelector('[data-home-fac="rhythm"]').click());await wait(2600);await close();
  await until(()=>document.body.innerText.includes('ソロライブ'));
  assert(await click('ソロライブ'));await wait(2600);await close();
  await until(()=>document.querySelector('[data-rhythm-song-row="toriko"]'));
  await p.evaluate(()=>document.querySelector('[data-rhythm-song-row="toriko"]').click());await wait(1400);
  await p.evaluate(d=>document.querySelector('[data-rhythm-difficulty="'+d+'"]').click(),diff);await wait(1500);
  await record('song');await p.evaluate(()=>{window.work.created=0;window.work.bytes=0;});
  assert(await click('^(▶\\s*)?決定$'));
  await until(()=>document.querySelector('[data-rhythm-play-area]')&&window.__mhTestHooks?.rhythmNotes?.()?.length);
  out.info=await p.evaluate(()=>({n:window.__mhTestHooks.rhythmNotes().length,backend:document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend}));
  assert.equal(out.info.n,116);
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>0);await record('start');
  const portrait=wk?{width:390,height:844}:{width:360,height:740};
  const landscape={width:portrait.height,height:portrait.width};
  for(let i=0;i<6;i++){
    if(route==='rotate')await p.setViewportSize(i%2?portrait:landscape);
    await wait(2400);
    await record('after'+(i+1));
  }
  for (let i=1;i<=6;i++) {
    const data=out.phases['after'+i]; assert(data.playing);
    assert.equal(data.w,route==='rotate'&&i%2?landscape.width:portrait.width);
  }
  out.missing=missing.size;
  assert.equal(out.errors,0);assert.equal(out.missing,0);
  console.log(JSON.stringify(out,null,2));
 } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
