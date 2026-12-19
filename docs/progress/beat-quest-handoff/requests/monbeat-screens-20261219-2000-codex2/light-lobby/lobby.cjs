// 9760b26 のリポジトリ直下で、Playwright と WebKit を用意して実行する。
// node path/to/lobby.cjs dungeon base   (dungeon/free, base/trial)
// WK で WebKit の起動ファイルを指定可能。ゲームと試作はメモリ内だけで差し替える。
// 0〜8 秒の最初の値は操作→最初の rAF、その後は rAF 間隔。first は DOM を初めて見た rAF。
// freshBytes は既出のパスを除く。uniqueBytes は期間内のパス別の非圧縮ファイル容量の和。
// heldSum はゲームの台帳データだけ。画像・音・canvas の補助値と合算しない。
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const [route='dungeon',variant='base']=process.argv.slice(2),engine='webkit';
assert(['dungeon','free'].includes(route)&&['base','trial'].includes(variant));
const song='toriko';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine,route,variant,errors:0},files=new Map();
(async()=>{
 const b=await pw[engine].launch({executablePath:process.env.WK});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:3,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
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
  if(file==='monster-hero/game-system.compiled.js'){
   const swap=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,b)};
   let compiled=body.toString();
   const before='const [freeRooms, setFreeRooms] = React.useState(null);';
   compiled=swap(compiled,before,before+' window.__draws=(window.__draws||0)+1;');
   const tick='onList(rhythmMultiRoomList(rooms));';
   compiled=swap(compiled,tick,'window.__ticks=(window.__ticks||0)+1; '+tick);
   if(variant==='trial'){
    if(route==='dungeon') compiled=swap(compiled,`      if (Array.isArray(d.notes) && d.notes.length === 0) continue;`,`      // 遅延譜面は個数だけを見る。notes を持たない札の扱いはそのまま。
      const lazy = typeof mhChartLazyOf === 'function' && mhChartLazyOf(d);
      if (lazy ? d.totalNotes === 0 : Array.isArray(d.notes) && d.notes.length === 0) continue;`);
    if(route==='free') compiled=swap(compiled,`    return RHYTHM_MULTI.watchRooms('free', setFreeRooms);`,`    // 募集が 0 件のままなら一覧の参照を保つ。初回・募集開始・終了はすぐ反映する。
    return RHYTHM_MULTI.watchRooms('free', (rooms) => {
      setFreeRooms((prev) => Array.isArray(prev) && !prev.length && Array.isArray(rooms) && !rooms.length ? prev : rooms);
    });`);
   }
   body=Buffer.from(compiled);
  }
  files.set(u.pathname,body.length);
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);
 await ctx.addInitScript(()=>{performance.setResourceTimingBufferSize(20000)});
 const p=await ctx.newPage();
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=16000)=>p.waitForFunction(fn,null,{timeout,polling:150});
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
  await until(()=>document.querySelector('[data-rhythm-mode-dungeon]')&&document.querySelector('[data-rhythm-multi-free]'));
  await wait(8200);
  const btn=route==='dungeon'?'[data-rhythm-mode-dungeon]':'[data-rhythm-multi-free]';
  const wanted=route==='dungeon'?'[data-rhythm-dungeon="entry"]':'[data-rhythm-mode-free-sheet]';
  const data=await p.evaluate(async({btn,wanted})=>{
    const mem=()=>{
      const held=Object.fromEntries(MEM_HELD.list().map(v=>[v.name,v.mb]));
      const images=new Map(Array.from(document.images).map(img=>[img.currentSrc||img.src,img.naturalWidth*img.naturalHeight*4]));
      const imgMB=Array.from(images.values()).reduce((a,b)=>a+b,0)/1048576;
      const canvasMB=Array.from(document.querySelectorAll('canvas')).reduce((a,c)=>a+c.width*c.height*4,0)/1048576;
      const heldNotes=mhLazyNotesLive.reduce((sum,z)=>sum+(z.list?.length||0),0);
      return {draws:window.__draws||0,ticks:window.__ticks||0,lazy:mhLazyNotesStats(),heldNotes,held,heldSum:+Object.values(held).reduce((a,b)=>a+b,0).toFixed(2),decodedAudio:Audio_.heldAudioMB(),imgMB:+imgMB.toFixed(2),canvasMB:+canvasMB.toFixed(2),nodes:document.querySelectorAll('*').length};
    };
    const view=[innerWidth,innerHeight,devicePixelRatio];
    const before=mem(),frames=[],button=document.querySelector(btn);
    let first;
    const start=performance.now();
    const done=new Promise(resolve=>{
      let last=start;
      function frame(){
        const now=performance.now(),t=now-start;
        if(first==null&&document.querySelector(wanted))first=Math.round(t);
        if(t<=8000)frames.push([t,now-last]);
        last=now;
        if(t<8000)requestAnimationFrame(frame);else resolve();
      }
      requestAnimationFrame(frame);
    });
    button.click();
    await done;
    const final=mem();
    const assets=performance.getEntriesByType('resource').filter(e=>e.name.startsWith('https://sky.test/')).map(e=>[e.startTime-start,new URL(e.name).pathname]);
    const anim=document.getAnimations().map(a=>a.animationName).slice(0,25);
    return {view,before,final,first,frames,assets,anim,visible:document.visibilityState==='visible'&&!!document.querySelector(wanted)?.getClientRects().length};
  },{btn,wanted});
  const {assets,frames,...rest}=data;
  Object.assign(out,rest);
  const summarize=(start,end)=>{
    const previous=new Set(assets.filter(([t])=>t<start).map(([t,n])=>n));
    const inRange=assets.filter(([t])=>t>=start&&t<end),set=new Set(inRange.map(([t,n])=>n));
    const fresh=Array.from(set).filter(n=>!previous.has(n)).map(n=>[n,files.get(n)||0]).sort((a,b)=>b[1]-a[1]);
    const f=frames.filter(([t])=>t>=start&&t<end).map(([t,dt])=>dt).sort((a,b)=>a-b);
    const quantile=q=>f.length?+f[Math.ceil(q*f.length)-1].toFixed(2):null;
    return {n:f.length,p50:quantile(.5),p95:quantile(.95),max:quantile(1),over34:f.filter(v=>v>34).length,requests:inRange.length,uniqueBytes:Array.from(set).reduce((s,n)=>s+(files.get(n)||0),0),freshBytes:fresh.reduce((s,p)=>s+p[1],0),fresh};
  };
  out.total=summarize(0,8000); out.transition=summarize(0,3000);out.steady=summarize(3000,8000);
  out.missing=missing.size;
  out.builds=out.final.lazy.builds-out.before.lazy.builds;
  out.modeRenders=out.final.draws-out.before.draws;
  out.roomTicks=out.final.ticks-out.before.ticks;
  console.log(JSON.stringify(out,null,2));assert.deepEqual(out.view,[390,844,3]);assert.equal(out.visible,true);assert.equal(out.errors,0);assert.equal(out.missing,0);
  assert(out.before.draws>0);
  if(route==='dungeon'&&variant==='trial')assert.equal(out.builds,0);
  if(route==='free')assert(out.roomTicks>0);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
