// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const [variant='base',shape='portrait']=process.argv.slice(2),engine='webkit';
assert(['base','trial'].includes(variant)&&['portrait','landscape','compact'].includes(shape));
const {quietBootSeed,updateNoticeSeed,loginBonusDoneSeed}=fromRoot('tools/boot/quiet-boot-seed.js');
const song='toriko';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace("'mh_breeder_icon', 'Mocchi'","'mh_breeder_icon', 'atsu_normal'")
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine,variant,phases:{},errors:0};
const images=[], files=new Map();let phase='boot';
(async()=>{
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:shape==='portrait'?{width:390,height:844}:shape==='compact'?{width:320,height:568}:{width:844,height:390},deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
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
  let body=fs.readFileSync(f);const originalBytes=body.length;
  if(file.endsWith('/game-system.compiled.js')&&variant==='trial')body=Buffer.from(require('./variant.cjs')(body.toString()));
  if(/\.(?:webp|png|jpg|jpeg|svg)$/i.test(file))images.push({url:file.slice(13)+u.search,phase,bytes:originalBytes});
  if(!files.has(file))files.set(file,{phase,bytes:originalBytes,prefetch:r.request().headers()['x-mh-prefetch']==='1'});
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);
 await ctx.addInitScript(quietBootSeed());await ctx.addInitScript(updateNoticeSeed());await ctx.addInitScript(loginBonusDoneSeed());
 await ctx.addInitScript(()=>{
   const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
   let n=20261219;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
   put('mh_assistant_life_v1',{v:2,salt:'light123'});
   put('mh_market_icons',['atsu_normal']); put('mh_breeder_icon','atsu_normal');
   put('mh_home_assistant_comment_v1',true);
   put('mh_intro_done',true);put('mh_assistant_selected_v1','atsu');put('mh_assistant_unlock_seen_v1',true);
   put('mh_masu_level_cap_compensation_notice_seen_v1',true);put('mh_gold',1000);
 });
 const p=await ctx.newPage();
 await p.clock.setFixedTime(new Date('2026-12-19T21:10:00+09:00'));
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 await p.exposeFunction("startMeter",name=>{phase=name});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=45000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:6000});
 try{
  const t0=Date.now();await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  out.readyMs=Date.now()-t0;
  await press('button:has-text("TAP TO START")');await wait(2200);
  await until(()=>document.querySelector('button[aria-label="トップ画面へ進む"]'));
  out.beforeHomeMs=Date.now()-t0;
  out.viewport=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);
  const start=await p.evaluate(async()=>{
    await window.startMeter('home');
    const button=document.querySelector('button[aria-label="トップ画面へ進む"]');
    const t=performance.now();button.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}));
    return new Promise((resolve,reject)=>{
      const frame=()=>{
        const e=document.querySelector('.mh-home-background img'),fac=document.querySelector('[data-home-fac="market"]');
        if(e&&fac&&e.complete&&e.naturalWidth>0&&(innerWidth<innerHeight||e.src.includes('-wide.'))){
          resolve({firstImageMs:Math.round(performance.now()-t),t});
        } else if(performance.now()-t>30000)reject(Error('HOME timeout'));else requestAnimationFrame(frame);
      };requestAnimationFrame(frame);
    });
  });
  await p.waitForFunction(t=>performance.now()-t>5200,start.t,{timeout:12000});
  await p.evaluate(()=>document.fonts.ready.then(()=>true));
  const shot=path.join(__dirname,'screens',shape+'-'+variant+'.png');
  await p.screenshot({path:shot,type:'png',animations:'disabled',fullPage:false,scale:'device'});
  const stats=await p.evaluate(t=>{
    const round=x=>+x.toFixed(2);
    const shown=Array.from(document.images).map(el=>{
      const r=el.getBoundingClientRect();
      return {src:el.getAttribute('src'),native:[el.naturalWidth,el.naturalHeight],css:[round(r.width),round(r.height)],left:round(r.left),top:round(r.top)};
    }).filter(x=>x.css[0]&&x.css[1]&&x.left<innerWidth&&x.top<innerHeight&&x.left+x.css[0]>0&&x.top+x.css[1]>0);
    const controls=Array.from(document.querySelectorAll('[data-home-fac]'),x=>[x.dataset.homeFac,x.getAttribute('aria-label'),x.disabled]);
    const art=document.querySelector('.mh-home-background img');
    const held=Object.fromEntries(MEM_HELD.list().map(v=>[v.name,v.mb]));
    return {elapsedMs:Math.round(performance.now()-t),shown,controls,art:art.getAttribute('src'),held,
      now:new Date().toISOString(),audio:{key:Audio_.currentBgmKey(),levels:Audio_.novelOutLevels()},visible:document.visibilityState==='visible'};
  },start.t);
  const byPath=new Map(images.map(x=>[x.url.split('?')[0],x.bytes]));
  Object.assign(out,{shape,...stats,firstImageMs:start.firstImageMs,images,
    files:byPath.size,bytes:[...byPath.values()].reduce((s,n)=>s+n,0),audioFiles:Object.fromEntries([...files].filter(([k])=>k.endsWith('.mp3')).map(([k,v])=>[k,v.bytes])),missing:[...missing]});
  console.log(JSON.stringify(out,null,2));
  console.error(shape,variant,out.viewport,stats.art,out.files,out.bytes,stats.audio,stats.held['握る絵'],images.map(x=>x.url).filter(v=>/atsu_|home-background/.test(v)));
  assert(stats.visible&&stats.controls.length>4);
  assert.equal(out.errors+out.missing.length,0);
 } finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
