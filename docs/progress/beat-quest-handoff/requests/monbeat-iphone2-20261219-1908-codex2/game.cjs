// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const song='toriko',diff='HARD';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));

const raw=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
function instrument(src){
 const start=src.indexOf('const RHYTHM_TOUCH_SPAN_RUNTIME='),end=src.indexOf('\n})();',start);
 const span=src.slice(start,end),marker='const defer=fn=>{';
 assert.equal(span.split(marker).length,2);
 const tick="if(window.__cursor)window.__cursor[fn===applyTouchSpanGlow?'only':'action']++;";
 return src.slice(0,start)+span.replace(marker,marker+tick)+src.slice(end);
}
async function run(variant){
 const missing=new Set(),out={variant,errors:0};
 const instrumented=instrument(variant==='trial'?require('./variant.cjs')(raw):raw);
 const b=await pw.chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required']});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
 await ctx.routeWebSocket('**/*',ws=>ws.close());
 const sb=createFakeSupabase();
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
  if(file.endsWith('/rhythm-mode.js'))body=Buffer.from(instrumented);
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);
 const p=await ctx.newPage();
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,120))});
 const wait=t=>p.waitForTimeout(t);
 const until=fn=>p.waitForFunction(fn,null,{timeout:30000,polling:150});
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++)await wait(450)};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:6000});
 try{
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
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>300);
  if(process.env.PROBE)await p.addScriptTag({path:path.join(__dirname,'observe.js')});
  const result=await p.evaluate(async()=>{
    const area=document.querySelector('[data-rhythm-play-area]'),r=area.getBoundingClientRect();
    const rt=RHYTHM_TOUCH_SPAN_RUNTIME;
    const idle=ms=>new Promise(done=>setTimeout(done,ms));
    const coords=[.5,5.5,11.5].map(lane=>r.left+r.width*rhythmProjectBoundary(lane/2,.87));
    const live=new Map(),phases={};
    function phase(key){window.__cursor=phases[key]={only:0,action:0,events:0};}
    function send(type,ids,dx=0,radius=4){
      const changedTouches=ids.map(id=>{
        const t=new Touch({identifier:id,target:area,clientX:coords[id]+dx,clientY:r.top+.87*r.height,radiusX:radius,radiusY:radius,force:.4});
        if(type==='touchend'||type==='touchcancel')live.delete(id);else live.set(id,t);
        return t;
      });
      const touches=Array.from(live.values());
      const ev=new TouchEvent(type,{bubbles:true,cancelable:true,changedTouches,touches,targetTouches:touches});
      if(area.dispatchEvent(ev))throw Error('touch did not reach the active area');
      window.__cursor.events++;
    }
    const states=[];
    async function check(label){
      await idle(24);
      const lit=Array.from(area.querySelectorAll('[data-rhythm-sublane-feedback]')).flatMap((el,i)=>el._mhGlowWantTouch?[i]:[]);
      const active=Array.from(rt._touchStates.values()).flatMap(s=>s.sky?[]:s.subLanes);
      const want=Array.from(new Set(active)).sort((a,b)=>a-b);
      if(JSON.stringify(lit)!==JSON.stringify(want))throw Error(label+' actual '+lit+' expected '+want);
      states.push({label,contacts:rt._touchStates.size,lit});
    }
    phase('press2');send('touchstart',[0]);await idle(20);send('touchstart',[2]);await check('press2');
    phase('move2');for(let i=0;i<60;i++){send('touchmove',[0,2],i%2?1:-1);await idle(8)}
    await check('move2');
    phase('press3');send('touchstart',[1]);await check('press3');
    phase('move3');for(let i=0;i<60;i++){send('touchmove',[0,1,2],i%2?1:-1);await idle(8)}
    await check('move3');
    phase('expand');send('touchmove',[1],0,40);await check('expand');
    phase('shrink');send('touchmove',[1]);await check('shrink');
    phase('end');send('touchend',[1]);await check('end');
    phase('cancel');send('touchcancel',[0,2]);await check('cancel');
    window.__cursor=null;
    const {touchStarts,multiAll,maxTouches,edgeAll,cancels,cancelledTouches,routes,endOnly}=RHYTHM_TOUCH_BRIDGE.snapshot();
    return {phases,states,touchStarts,multiAll,maxTouches,edgeAll,cancels,cancelledTouches,routes,endOnly};
  });
  if(process.env.PROBE){
    const probe=await p.evaluate(()=>{const stats=RHYTHM_TOUCH_BRIDGE.snapshot(),rows=window.mhTouchTrial.stop();return {late:stats.lateDelivery,rows};});
    const sum=k=>probe.rows.reduce((s,r)=>s+r[k],0);
    assert.equal(sum('n'),result.edgeAll.reduce((s,n)=>s+n,0));
    assert.equal(sum('late'),probe.late);
    assert.equal(sum('atWindow')+sum('unknown')+sum('crossed'),probe.late);
    assert.equal(probe.rows.filter(r=>r.fingers!=='0-1').reduce((s,r)=>s+r.n,0),result.multiAll);
    out.probe=probe;
  }
  Object.assign(out,result,{missing:missing.size});
  console.log(JSON.stringify(out));
  assert.equal(out.errors,0);assert.equal(out.missing,0);
  assert.equal(out.touchStarts,3);assert.equal(out.maxTouches,3);assert.equal(out.multiAll,2);
  assert.equal(out.routes[0],3);assert.equal(out.cancelledTouches,2);
  assert.equal(out.states.at(-1).contacts,0);assert.equal(out.states.at(-1).lit.length,0);
  assert.ok(out.states.find(s=>s.label==='expand').lit.length>out.states.find(s=>s.label==='shrink').lit.length);
  return out;
 }finally{await b.close()}
}
(async()=>{
 const a=await run('base'),b=await run('trial');
 for(const k of ['info','states','touchStarts','multiAll','maxTouches','edgeAll','cancels','cancelledTouches','routes','endOnly'])assert.deepEqual(a[k],b[k],k);
 for(const [key,p] of Object.entries(a.phases)){
   if(/^move/.test(key)){
     assert.deepEqual(p,{only:60,action:0,events:60});
     assert.deepEqual(b.phases[key],{only:0,action:0,events:60});
   }else assert.deepEqual(p,b.phases[key],key);
 }
 console.log('PASS identical contact and glow states, touch routes and edge counts. Micro-move glow-only callbacks 120 -> 0.');
})().catch(e=>{console.error(e);process.exitCode=1});
