// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const {installPlayer}=fromRoot('tools/playbot/scenarios/rhythm.js');
const {touchInputSource}=fromRoot('tools/playbot/lib/touch-input.js');
const [engine='chromium',variant='base',dest='run']=process.argv.slice(2),wk=engine==='webkit';
const song='toriko',diff='HARD';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const trial=variant.includes('count')?require('./boot-count.cjs'):null;
const files=[],missing=new Set(),out={engine,variant,phases:{},files,errors:[]};
function probe(){
 window.__mhSupabaseStubbed=true;
 window.counts={n:0,ms:0};
 const frames=[],long=[],taps=[];
 const lt=PerformanceObserver.supportedEntryTypes.includes('longtask');
 if(lt)new PerformanceObserver(l=>{for(const e of l.getEntries())long.push([e.startTime,e.duration])}).observe({type:'longtask'});
 let last;
 function step(){const t=performance.now();if(last!=null)frames.push([t,t-last]);last=t;requestAnimationFrame(step)}
 requestAnimationFrame(step);
 addEventListener('pointerdown',e=>{
   if(!e.target.closest?.('[data-rhythm-play-area]'))return;
   const t=performance.now(),a=[t,null,null]; taps.push(a);
   queueMicrotask(()=>a[1]=performance.now()-t);
   requestAnimationFrame(()=>a[2]=performance.now()-t);
 },true);
 window.sample=()=>({
  t:performance.now(),heap:performance.memory?.usedJSHeapSize,held:typeof MEM_HELD==='object'?MEM_HELD.list():null,
  sound:typeof Audio_==='object'?Audio_.heldAudioMB?.():null,notes:typeof mhLazyNotesStats==='function'?mhLazyNotesStats():null,
  frames:frames.splice(0),long:lt?long.splice(0):null,taps:taps.splice(0),
  measures:window.measures,skip:window.skip,counts:window.counts
 });
}
function pss(){
 // Sum the Linux proportional resident sizes of the browser children of this runner.
 const seen=new Set();let kb=0;
 const kids={};
 for(const id of fs.readdirSync('/proc').filter(i=>/^\d+$/.test(i))){
   try{const pp=+fs.readFileSync('/proc/'+id+'/status','utf8').match(/^PPid:\s+(\d+)/m)[1];(kids[pp]??=[]).push(+id)}catch{}
 }
 function visit(pid){
  if(seen.has(pid))return;seen.add(pid);
  try{if(pid!==process.pid)kb+=Number(/^Pss:\s+(\d+)/m.exec(fs.readFileSync('/proc/'+pid+'/smaps_rollup','utf8'))[1])}catch{}
  try{for(const p of kids[pid]||[])visit(+p)}catch{}
 }
 visit(process.pid);return kb?Math.round(kb/1024):null;
}
(async()=>{
 const b=await pw[engine].launch(wk?{executablePath:process.env.WK}:{executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices[wk?'iPhone 13':'Pixel 5'],viewport:wk?{width:390,height:844}:{width:360,height:740},deviceScaleFactor:wk?3:2,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const sb=createFakeSupabase();let phase='boot';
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
  if(file.endsWith('/game-system.compiled.js')&&variant!=='base')body=Buffer.from(require('./test-variant.cjs')(body.toString(),variant));
  if(file.endsWith('/rhythm-mode.js')){
    const src=variant.includes('count')?trial:body.toString();
    const count='z.build(...z.parts.map(()=>mhLazyNotesZero)).length';
    assert.equal(src.split(count).length,2);
    body=Buffer.from(src.replace(count,'(()=>{const t=performance.now();const n='+count+';const a=window.counts??={n:0,ms:0};a.n++;a.ms+=performance.now()-t;return n})()'));
    files.push([phase,file,Buffer.byteLength(src)]);
  }else files.push([phase,file,body.length]);
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(probe);await ctx.addInitScript(seed);
 const p=await ctx.newPage();
 p.on('pageerror',e=>{out.errors.push(e.message.slice(0,125));console.error(e.message.slice(0,125))});
 const wait=t=>p.waitForTimeout(t),body=()=>p.evaluate(()=>document.body.innerText.slice(0,450));
 const until=(fn,timeout=16000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 const end=async(next)=>{
  const s=await p.evaluate(()=>sample()); s.pss=pss();s.position=await p.evaluate(()=>window.__mhTestHooks?.rhythmSongMs?.());out.phases[phase]=s;
  console.log(phase,Math.round(s.t),s.frames.length,s.taps.length,s.pss,s.sound,s.notes,missing.size);
  phase=next;
 };
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++)await wait(450)};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:6000});
 try{
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load'});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  await press('button:has-text("TAP TO START")');await wait(2200);
  await press('button[aria-label="トップ画面へ進む"]');await wait(2500);await close();
  await until(()=>document.querySelector('[data-home-fac="rhythm"]'));await end('mode');
  await p.evaluate(()=>document.querySelector('[data-home-fac="rhythm"]').click());await wait(2600);await close();
  await until(()=>document.body.innerText.includes('ソロライブ'));await end('pick');
  assert(await click('ソロライブ'));await wait(2600);await close();
  await until(()=>document.querySelector('[data-rhythm-song-row="toriko"]'));
  await p.evaluate(()=>document.querySelector('[data-rhythm-song-row="toriko"]').click());await wait(1400);
  await p.evaluate(d=>document.querySelector('[data-rhythm-difficulty="'+d+'"]').click(),diff);await wait(1500);
  console.log((await body()).slice(-175));await end('start');if(process.env.PICK_ONLY)return;
  assert(await click('^(▶\\s*)?決定$'));
  await until(()=>document.querySelector('[data-rhythm-play-area]')&&window.__mhTestHooks?.rhythmNotes?.()?.length);
  out.info=await p.evaluate(()=>({n:window.__mhTestHooks.rhythmNotes().length,backend:document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend}));
  console.log(out.info);
  const touch=await p.evaluate(()=>{try{new Touch({identifier:1,target:document.body});return true}catch{return false}});out.touch=touch;console.log('touch',touch);
  const bot={sigma:0,missRate:variant.includes('miss')?0.35:0,seed:7,human:false,persona:'center',input:touch?'ios':'mouse',dropRate:0,lateRate:0,touchSrc:touch?touchInputSource:touchInputSource.replace("pointerType: 'mouse'","pointerType: 'touch'")};
  await p.evaluate('('+installPlayer.toString()+')('+JSON.stringify(bot)+')');
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>0);await end('play');console.log('position',await p.evaluate(()=>window.__mhTestHooks.rhythmSongMs()));
  if(process.env.SHORT){await wait(Number(process.env.SHORT)*1000);console.log((await body()).slice(-200));await end('stop');return}
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>=78000||!document.querySelector('[data-rhythm-play-area]'),105000);
  await end('result');await until(()=>!document.querySelector('[data-rhythm-play-area]'));
  await wait(4200);console.log((await body()).slice(0,185));await end('done');
 } catch(e){console.error(e,(await body().catch(()=>'')));process.exitCode=1}
 finally{out.missing=[...missing];console.log(out.missing.slice(0,10));fs.writeFileSync(dest+'.json',JSON.stringify(out));await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
