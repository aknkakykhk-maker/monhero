// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const [variant='base',shape='portrait']=process.argv.slice(2),engine='webkit';
assert(['base','trial'].includes(variant)&&['portrait','landscape'].includes(shape));
const {quietBootSeed,updateNoticeSeed,loginBonusDoneSeed}=fromRoot('tools/boot/quiet-boot-seed.js');
const song='toriko';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine,variant,phases:{},errors:0};
const files=new Map();let phase='boot';
(async()=>{
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:shape==='portrait'?{width:390,height:844}:{width:844,height:390},deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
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
  if(file.endsWith('/game-system.compiled.js'))body=Buffer.from(require('./change.cjs')(body.toString(),variant==='trial'));
  // Both variants show the same genuine greeting. Varying text lengths affect PlaceHero height.
  if(file==='monster-hero/data/assistants.js'){
    const head='const pickAssistantLine = (scene, condition, bondLevel, assistantId) => {';
    const text=body.toString();assert.equal(text.split(head).length,2);
    body=Buffer.from(text.replace(head,head+`
      if (scene==='market'||scene==='home'){
        const lines=assistantSceneLines(scene,condition,bondLevel,assistantId);
        return lines.find(x=>x.e==='normal')||lines[0]||null;
      }`));
  }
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
 const p=await ctx.newPage();
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 await p.exposeFunction("startMeter",name=>{phase=name});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=45000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 out.closed=0;
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++){out.closed++;await wait(450)}};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:6000});
 try{
  const t0=Date.now();await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  out.readyMs=Date.now()-t0;
  await press('button:has-text("TAP TO START")');await wait(2200);
  await until(()=>document.querySelector('button[aria-label="トップ画面へ進む"]'));
  out.beforeHomeMs=Date.now()-t0;
  out.viewport=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);
  const assets=name=>{
    const entries=[...files].filter(([,v])=>v.phase===name);
    return {bytes:entries.reduce((n,[,v])=>n+v.bytes,0),count:entries.length,files:Object.fromEntries(entries.map(([k,v])=>[k,v.bytes]))};
  };
  out.boot=assets('boot');
  for(const name of ['home','market']){
    const before=await p.evaluate(()=>{
      const held=Object.fromEntries(MEM_HELD.list().map(v=>[v.name,v.mb]));
      return {held,heldTotal:+Object.values(held).reduce((s,v)=>s+v,0).toFixed(1),audio:Audio_.heldAudioMB()};
    });
    const stats=await p.evaluate(name=>new Promise((resolve,reject)=>{
      const home=name==='home';
      const target=document.querySelector(home?'button[aria-label="トップ画面へ進む"]':'[data-home-fac="market"]');
      const expected=home?'[data-home-fac="market"]':'[data-market-top]';
      if(!target||target.disabled)return reject(Error(name+' button missing'));
      const hit=x=>{
        if(!x)return false;
        const rect=x.getBoundingClientRect();
        return x.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2));
      };
      const accessible=hit(target);
      requestAnimationFrame(async()=>{
        await window.startMeter(name);
        window.seenLow=[];window.marketRuns=0;window.iconCalls=0;
        const frames=[],start=performance.now();
        let prev=start,firstSeen,firstReady;
        function tick(){
          const t=performance.now(),elapsed=t-start;
          frames.push([elapsed,t-prev]);prev=t;
          if(firstSeen===undefined&&document.querySelector(expected))firstSeen=elapsed;
          if(firstReady===undefined){
            const img=document.querySelector(home?'.mh-home-background img':'[data-market-hero] img');
            if(img&&img.complete&&img.naturalWidth>0)firstReady=elapsed;
          }
          if(elapsed<8000){requestAnimationFrame(tick);return;}
          const summarize=(a)=>{
            const row=a.map(v=>v[1]).sort((a,b)=>a-b),at=q=>row[Math.max(0,Math.ceil(row.length*q)-1)]??0;
            return {n:row.length,p95:+at(.95).toFixed(2),over34:row.filter(x=>x>34).length,max:+at(1).toFixed(2)};
          };
          const held=Object.fromEntries(MEM_HELD.list().map(v=>[v.name,v.mb]));
          const image=document.querySelector(home?'.mh-home-background img':'[data-market-hero] img');
          const selector=home?'[data-home-fac]':'[data-market-section]';
          const controls=Array.from(document.querySelectorAll(selector),x=>[x.getAttribute(home?'data-home-fac':'data-market-section'),x.getAttribute('aria-label'),x.disabled]);
          const art=image&&[image.getAttribute('src'),image.naturalWidth,image.naturalHeight,image.width,image.height];
          const assistant=document.querySelector(home?'.mh-home-assistant [data-bubble-text]':'[data-mh-screen] [data-bubble-text]');
          const greeting=assistant?[assistant.innerText,assistant.offsetHeight,assistant.closest('[data-assistant-bubble]')?.offsetHeight]:null;
          const nextReady=hit(document.querySelector(home?'[data-home-fac="market"]':'[data-market-section="breeder"]'));
          resolve({accessible,nextReady,greeting,firstSeen,firstReady,duration:Math.round(elapsed),frames:summarize(frames),first:summarize(frames.filter(v=>v[0]<3000)),later:summarize(frames.filter(v=>v[0]>=3000)),held,heldTotal:+Object.values(held).reduce((s,v)=>s+v,0).toFixed(1),audio:Audio_.heldAudioMB(),visible:document.visibilityState==='visible',ok:!!document.querySelector(expected),art,controls,low:[...window.seenLow],marketRuns:window.marketRuns,iconCalls:window.iconCalls});
        }
        requestAnimationFrame(tick);
        if(home)target.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}));else target.click();
      });
    }),name);
    phase='idle';
    Object.assign(stats,{before},assets(name));out.phases[name]=stats;
    console.error(name,stats.ok,stats.firstSeen,stats.bytes,stats.heldTotal,stats.audio,stats.frames,stats.low.length,stats.marketRuns,stats.iconCalls,stats.art);
    console.error('hit',stats.accessible,stats.nextReady,'greeting',stats.greeting,'closed',out.closed);
    assert(stats.ok&&stats.visible);
    if(name==='home'){const start=Date.now();await close();out.betweenMs=Date.now()-start;out.between=assets('idle');}
  }
  // After timing, vary just the assistant line box. Restore it before opening any shop.
  out.heightProbe=await p.evaluate(()=>{
    const line=document.querySelector('[data-mh-screen] [data-bubble-text]');
    if(!line)return null;
    const saved=line.style.height;
    const read=()=>[line.offsetHeight,line.closest('[data-assistant-bubble]').offsetHeight,document.querySelector('[data-market-hero] img').height];
    const lh=parseFloat(getComputedStyle(line).lineHeight);
    const original=read();
    line.style.height=lh+'px';const one=read();
    line.style.height=(2*lh)+'px';const two=read();
    line.style.height=saved;const restored=read();
    return {original,one,two,restored};
  });
  await p.evaluate(()=>document.querySelector('[data-market-section="breeder"]').click());
  await until(()=>document.querySelector('[data-mh-screen] [role=tablist]'));await wait(1200);
  out.breeder=await p.evaluate(()=>({labels:Array.from(document.querySelectorAll('[data-mh-screen] [role="tablist"] button'),x=>x.textContent),iconCalls:window.iconCalls}));
  out.missing=missing.size;console.log(JSON.stringify(out,null,2));
  assert.equal(out.errors+out.missing,0);
  assert.deepEqual(out.viewport,shape==='portrait'?[390,844,3]:[844,390,3]);
  assert(out.breeder.labels.includes('アイコン')&&out.breeder.iconCalls>out.phases.market.iconCalls);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
