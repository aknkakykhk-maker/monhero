// From d8363a4's game repository root. Fresh local browser and stubs only.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.cwd(),fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const {installPlayer}=fromRoot('tools/playbot/scenarios/rhythm.js');
const {touchInputSource}=fromRoot('tools/playbot/lib/touch-input.js');
const [variant='base']=process.argv.slice(2);
assert(['base','head','log','headlog'].includes(variant));
const short=process.argv.includes('--short');
const song='departure',diff='HARD';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine:'webkit',variant,song,diff,errors:0,samples:[]};
const round=x=>Math.round(x*10)/10;
function emit(data){
  const {samples,...meta}=data;
  const lines=samples.map(x=>'    '+JSON.stringify(x)).join(',\n');
  console.log(JSON.stringify(meta,null,2).slice(0,-2)+',\n  "samples": [\n'+lines+'\n  ]\n}');
}
function memory(){
 // Measure only descendants of this local Node runner. Other sessions are excluded.
 const seen=new Set(),kids={},all=[];
 for(const id of fs.readdirSync('/proc').filter(i=>/^\d+$/.test(i))){
   try{
     const s=fs.readFileSync('/proc/'+id+'/status','utf8'),pp=Number(/^PPid:\s+(\d+)/m.exec(s)[1]);
     (kids[pp]??=[]).push([Number(id),/^Name:\s+(.+)$/m.exec(s)[1]]);
   }catch{}
 }
 function visit(pid){
  if(seen.has(pid))return;seen.add(pid);
  for(const [child,name] of kids[pid]||[]){
   try{
    const d=fs.readFileSync('/proc/'+child+'/smaps_rollup','utf8');
    all.push({name,web:/WPEWebProcess|WebKitWebProces|WPEWebProc|WebProcess/.test(name),
       pss:+/^Pss:\s+(\d+)/m.exec(d)[1],rss:+/^Rss:\s+(\d+)/m.exec(d)[1]});
   }catch{}
   visit(child);
  }
 }
 visit(process.pid);
 const web=all.filter(x=>x.web),sum=(rows,k)=>rows.length?round(rows.reduce((n,v)=>n+v[k],0)/1024):null;
 if(!out.processNames&&all.length)out.processNames=all.map(x=>x.name);
 return {processes:all.length,pss:sum(all,'pss'),webProcesses:web.length,webPss:sum(web,'pss'),webRss:sum(web,'rss')};
}
(async()=>{
 const b=await pw.webkit.launch({executablePath:process.env.WK});out.version=b.version();
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 const sb=createFakeSupabase(),files=new Map(),mp3=[];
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
  if(file.endsWith('/game-system.compiled.js'))body=require('./read.cjs')(body,variant);
  files.set(file,body.length);
  if(file.endsWith('bgm-departure.mp3'))mp3.push({bytes:body.length,prefetch:r.request().headers()['x-mh-prefetch']==='1'});
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',m4a:'audio/mp4',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);
 // Test profile, just as in tools/playbot/rhythm-song-jank-scan.js. Only local sky.test storage.
 await ctx.addInitScript(id=>{localStorage.setItem('mh_rhythm_owned_songs_v1',JSON.stringify([id]));},song);
 await ctx.addInitScript(()=>{
   // Cumulative work, independent of garbage collection. WeakSet holds no canvases.
   const orig=HTMLCanvasElement.prototype.getContext,seen=new WeakSet();
   window.work={count:0,bytes:0,loss:0,hidden:0};
   HTMLCanvasElement.prototype.getContext=function(kind,...args){
     const g=orig.call(this,kind,...args);
     if(g&&kind==='2d'&&!seen.has(this)&&!this.isConnected){
       seen.add(this);window.work.count++;window.work.bytes+=this.width*this.height*4;
     }
     return g;
   };
   document.addEventListener('webglcontextlost',()=>window.work.loss++,true);
   document.addEventListener('visibilitychange',()=>{if(document.hidden)window.work.hidden++});
 });
 const p=await ctx.newPage();
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=36000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 const record=async phase=>{
  const x=await p.evaluate(()=>{
    const play=window.__mhTestHooks,bot=window.__playbotRhythm;
    const held=Object.fromEntries(MEM_HELD.list().map(v=>[v.name,v.mb]));
    const area=document.querySelector('[data-rhythm-play-area]');
    const result=document.querySelector('[data-rhythm-result-clear]');
    return {
      ms:Math.round(performance.now()),songMs:play?.rhythmSongMs?.()??null,
      home:!!document.querySelector('[data-home-fac="rhythm"]'),playing:!!area,
      result:result?result.dataset.cleared==='true'?'CLEAR':'FAILED':null,
      visible:!document.hidden,held,audio:Audio_.heldAudioMB(),
      chunks:window.readAudioMemory(),hud:window.readHudMemory(),work:window.work,
      run:play?.fullMetrics?.()||null,bot:bot?{done:bot.done,taps:bot.taps,downs:bot.input?.downs||0}:null,
      images:imageKeepAlive.size(),chart:mhLazyNotesStats(),
      tags:document.querySelectorAll('*').length,
      canvasBytes:[...document.querySelectorAll('canvas')].reduce((n,c)=>n+c.width*c.height*4,0)
    };
  });
  if(x.songMs!=null)x.songMs=Math.round(x.songMs);
  x.phase=phase;
  x.memory=memory();
  x.fileCount=files.size;x.total=round(Object.values(x.held).reduce((a,b)=>a+b,0));
  out.samples.push(x);
  console.error(phase,x.songMs,x.total,x.memory.webPss,x.memory.pss,JSON.stringify(x.chunks),x.run?.done,x.result,x.run?.judgments,x.hud.main,x.hud.small,x.work.count,x.run?.chunked?.late);
  if(phase==='homeBefore')console.error('processes',out.processNames);
  assert(x.visible);
  return x;
 };
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++)await wait(450)};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:18000});
 const prev=async sel=>p.locator(sel).first().click({timeout:18000});
 try{
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  await press('button:has-text("TAP TO START")');await wait(2200);
  await press('button[aria-label="トップ画面へ進む"]');await wait(2500);await close();
  await until(()=>document.querySelector('[data-home-fac="rhythm"]'));
  out.viewport=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);
  assert.deepEqual(out.viewport,[390,844,3]);
  await record('homeBefore');
  await p.evaluate(()=>document.querySelector('[data-home-fac="rhythm"]').click());await wait(2600);await close();
  await until(()=>document.body.innerText.includes('ソロライブ'));
  assert(await click('ソロライブ'));await wait(2600);await close();
  await until(()=>document.querySelector('[data-rhythm-song-row]'));
  assert(await p.evaluate(id=>{
    const head=rhythmSongVersionHead(id);
    const b=[...document.querySelectorAll('[data-rhythm-song-row]')].find(x=>rhythmSongVersionHead(x.getAttribute('data-rhythm-song-row'))===head);
    if(!b)return false;
    b.click();return true;
  },song));
  await wait(800);
  await p.evaluate(id=>document.querySelector('[data-rhythm-song-version="'+id+'"]')?.click(),song);
  await wait(1400);
  await p.evaluate(d=>document.querySelector('[data-rhythm-difficulty="'+d+'"]').click(),diff);await wait(1600);
  await record('song');
  assert(await click('^(▶\\s*)?決定$'));
  await until(()=>document.querySelector('[data-rhythm-play-area]')&&window.__mhTestHooks?.rhythmNotes?.()?.length,60000);
  out.info=await p.evaluate(()=>({n:window.__mhTestHooks.rhythmNotes().length,backend:document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend}));
  assert.equal(out.info.n,502);
  const touch=await p.evaluate(()=>{try{new Touch({identifier:1,target:document.body});return true}catch{return false}});
  const bot={sigma:0,missRate:0,seed:7,human:false,persona:'center',input:touch?'ios':'mouse',dropRate:0,lateRate:0,touchSrc:touch?touchInputSource:touchInputSource.replace("pointerType: 'mouse'","pointerType: 'touch'")};
  out.bot=await p.evaluate('('+installPlayer.toString()+')('+JSON.stringify(bot)+')');
  assert(out.bot.ok);out.bot.input=touch?'Touch':'pointerType touch';
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>0);
  const start=await record('play');
  assert.equal(start.run.song,song);
  const startTime=Date.now();
  let next=5000;
  while(Date.now()-startTime<400000){
    const latest=out.samples.at(-1),t=latest.songMs;
    if(latest.result||t==null)break;
    await wait(Math.max(400,next-t));
    const x=await record('play');if(x.songMs==null){x.phase='ended';break;}
    next=Math.floor(x.songMs/5000)*5000+5000;
    if(x.songMs%5000>=4500)next+=5000;
    if(x.songMs>=(short?65000:295000))break;
  }
  if(short){
    out.short=true;out.mp3=mp3;out.missing=[...missing];
    assert.equal(out.errors,0);assert.equal(out.missing.length,0);
    emit(out);return;
  }
  await until(()=>document.querySelector('[data-rhythm-result-clear]'),60000);
  out.audit=await p.evaluate(()=>window.fullAudit);

  await record('result');await wait(5200);await record('result5');
  assert(await click('^曲選びへ戻る$'));
  await until(()=>document.querySelector('[data-rhythm-song-select-back]'));
  await record('songReturn');
  await prev('[data-rhythm-song-select-back]');await prev('[data-rhythm-back]');
  await until(()=>document.querySelector('[data-home-fac="rhythm"]'));
  await wait(2200);await record('homeReturn');await wait(8000);await record('home10');
  out.mp3=mp3;out.missing=[...missing];
  assert.equal(out.errors,0);assert.equal(out.missing.length,0);
  emit(out);
 }catch(e){
   console.error(e.message);
   console.error((await p.evaluate(()=>document.body.innerText.slice(-650)).catch(()=>'')));
   console.log(JSON.stringify({...out,mp3,missing:[...missing],partial:true},null,2));throw e;
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
