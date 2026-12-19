// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const {installPlayer}=fromRoot('tools/playbot/scenarios/rhythm.js');
const {touchInputSource}=fromRoot('tools/playbot/lib/touch-input.js');
const variant=process.argv[2]||'base',engine='webkit',wk=true;
assert(['base','trial','defer'].includes(variant));
const prefetched=new Set();
const song='toriko',diff='HARD';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine,variant,errors:0},sizes=new Map();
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
  let body=fs.readFileSync(f);
  sizes.set(file,body.length);
  if(variant==='defer'&&r.request().headers()['x-mh-prefetch']==='1')prefetched.add(file);
  if(variant==='defer'&&file==='monster-hero/game-system.compiled.js'){
    const q=fs.readFileSync(path.join(__dirname,'prefetch.patch'),'utf8');
    const before=q.match(/^- ( +const songBusy = .+)$/m)[0].slice(1);
    const after=q.split('\n').filter(s=>s[0]==='+'&&!s.startsWith('+++')).map(s=>s.slice(1)).join('\n');
    const text=body.toString();
    assert.equal(text.split(before).length,2);
    assert(after.includes('const songBusy = '));
    const swap=after.replace('const songBusy = ','const isAutoBusy = ')+`
  const songBusy = () => {
    const busy=isAutoBusy();
    const status=document.querySelector('[data-rhythm-result]')?.dataset.rhythmCountAnim;
    if(status)(window.testBusy||(window.testBusy=[])).push([performance.now(),status,busy]);
    return busy;
  };`;
    body=Buffer.from(text.replace(before,()=>swap));
  }
  if(variant==='trial'&&file==='monster-hero/game-system.compiled.js')body=Buffer.from(require('./variant.cjs')(body.toString()));
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);
 const p=await ctx.newPage();
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=36000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++)await wait(450)};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:18000});
 try{
  await p.addInitScript(()=>performance.setResourceTimingBufferSize(10000));
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load'});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  await press('button:has-text("TAP TO START")');await wait(2200);
  await press('button[aria-label="トップ画面へ進む"]');await wait(2500);await close();
  await until(()=>document.querySelector('[data-home-fac="rhythm"]'));
  await p.evaluate(()=>document.querySelector('[data-home-fac="rhythm"]').click());await wait(2600);await close();
  await until(()=>document.body.innerText.includes('ソロライブ'));
  assert(await click('ソロライブ'));await wait(2600);await close();
  await until(()=>document.querySelector('[data-rhythm-song-row="toriko"]'));
  await p.evaluate(()=>document.querySelector('[data-rhythm-song-row="toriko"]').click());await wait(1400);
  await p.evaluate(d=>document.querySelector('[data-rhythm-difficulty="'+d+'"]').click(),diff);await wait(1500);

  assert(await click('^(▶\\s*)?決定$'));
  await until(()=>document.querySelector('[data-rhythm-play-area]')&&window.__mhTestHooks?.rhythmNotes?.()?.length);
  out.info=await p.evaluate(()=>({n:window.__mhTestHooks.rhythmNotes().length,backend:document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend}));
  assert.equal(out.info.n,116);
  const touch=await p.evaluate(()=>{try{new Touch({identifier:1,target:document.body});return true}catch{return false}});
  const bot={sigma:0,missRate:0,seed:7,human:false,persona:'center',input:touch?'ios':'mouse',dropRate:0,lateRate:0,touchSrc:touch?touchInputSource:touchInputSource.replace("pointerType: 'mouse'","pointerType: 'touch'")};
  await p.evaluate('('+installPlayer.toString()+')('+JSON.stringify(bot)+')');
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>0);

  console.error('song started');
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>65000||document.querySelector('[data-rhythm-result-clear]'),110000);
  const log=await p.evaluate(async()=>{
    const getMem=()=>{
      const held=Object.fromEntries(MEM_HELD.list().map(({name,mb})=>[name,mb]));
      return {held,totalMB:+Object.values(held).reduce((a,b)=>a+b,0).toFixed(1),decodedMB:Audio_.heldAudioMB()};
    };
    const play=getMem();
    if(document.querySelector('[data-rhythm-result-clear]'))throw Error('missed start of result');
    performance.setResourceTimingBufferSize(10000);
    const t=await new Promise((done,fail)=>{
      const timeout=setTimeout(()=>fail(Error('no result')),45000);
      const observer=new MutationObserver(()=>{
        if(document.querySelector('[data-rhythm-result-clear]')){
          const t=performance.now();observer.disconnect();clearTimeout(timeout);done(t);
        }
      });
      observer.observe(document.body,{childList:true,subtree:true});
    });
    const result=document.querySelector('[data-rhythm-result]');
    const card=result.querySelector('[data-rhythm-result-score-card]');
    const state={previous:Number(card?.dataset.countPrev),score:Number(card?.dataset.countScore),scene:result.dataset.mbTicket,lightweight:result.dataset.rhythmLightweight,rank:result.dataset.rank,count:result.dataset.rhythmCountAnim,slots:result.querySelectorAll('[data-count-to]').length};
    const intervals=[],samples=[{ms:Math.round(performance.now()-t),...getMem()}];
    const frameTimes=[];let at=3000;
    await new Promise(done=>{
      const frame=()=>{
        const now=performance.now()-t;
        frameTimes.push(now);
        if(now>=at){
          samples.push({ms:Math.round(now),...getMem()});
          at=at===3000?8000:Infinity;
        }
        if(now>=8000)done();else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    for(let i=1;i<frameTimes.length;i++)intervals.push([frameTimes[i],frameTimes[i]-frameTimes[i-1]]);
    const resources=performance.getEntriesByType('resource').filter(e=>e.name.startsWith('https://sky.test/')).map(e=>[decodeURIComponent(new URL(e.name).pathname).slice(1),e.startTime-t]);
    return {busy:(window.testBusy||[]).map(([time,k,b])=>[Math.round(time-t),k,b]),play,state,frameTimes,firstMs:Math.round(frameTimes[0]),samples,resources,intervals,clear:document.querySelector('[data-rhythm-result-clear]')?.dataset.cleared==='true',visible:document.visibilityState==='visible'};
  });
  console.error('stamps',JSON.stringify({times:log.samples.map(x=>x.ms),iv:log.intervals.length,first:log.intervals.slice(0,3),clear:log.clear,resources:log.resources.length}));
  const summarize=(start,stop)=>{
    const gaps=log.intervals.filter(([t])=>t>=start&&t<stop).map(([,g])=>g).sort((a,b)=>a-b);
    const first=new Set(log.resources.filter(([,t])=>t<start).map(([path])=>path));
    const inWindow=[...new Set(log.resources.filter(([,t])=>t>=start&&t<stop).map(([path])=>path))];
    const fresh=inWindow.filter(path=>!first.has(path));
    const total=list=>list.reduce((n,file)=>{assert(sizes.has(file),file);return n+sizes.get(file)},0);
    if(!gaps.length)return {n:0,uniqueBytes:total(inWindow),firstBytes:total(fresh),paths:inWindow,fresh};
    return {n:gaps.length,p95:+gaps[Math.ceil(.95*gaps.length)-1].toFixed(2),over34:gaps.filter(x=>x>34).length,uniqueBytes:total(inWindow),firstBytes:total(fresh),paths:inWindow,fresh};
  };
  out.data={state:log.state,play:log.play,clear:log.clear,visible:log.visible,firstMs:log.firstMs,frameTimes:log.frameTimes,samples:log.samples,all:summarize(0,8000),early:summarize(0,3000),later:summarize(3000,8000)};
  if(variant==='defer'){
    out.auto={busy:log.busy,assets:log.resources.filter(([file,t])=>t>=0&&t<8000&&prefetched.has(file))};
    assert(out.auto.busy.every(([,k,b])=>k!=='1'||b));
  }
  out.missing=missing.size;
  assert(out.data.visible);assert.equal(out.data.state.scene,'solo');assert.equal(out.errors,0);assert.equal(out.missing,0);
  console.log(JSON.stringify(out,null,2));
  if(process.argv.includes('--backdrop')){
    const diagnostic=await require('./backdrop.cjs')(p);
    console.error('backdrop',JSON.stringify(diagnostic));
  }
 } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
