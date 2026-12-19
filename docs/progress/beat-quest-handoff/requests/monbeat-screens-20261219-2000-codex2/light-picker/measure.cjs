// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const [variant='base',engine='webkit']=process.argv.slice(2),wk=engine==='webkit';
assert(['base','trial','mode'].includes(variant)&&['webkit','chromium'].includes(engine));
const song='toriko';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine,variant,phases:{},errors:0};
const files=new Map();let phase='boot';
(async()=>{
 const b=await pw[engine].launch(wk?{executablePath:process.env.WK}:{executablePath:process.env.CHROME,args:['--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']});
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
  if(variant!=='base'&&file.endsWith('/game-system.compiled.js'))body=Buffer.from(require(variant==='mode'?'../light-song/change.cjs':'./variant.cjs')(body.toString('utf8')));
  if(!files.has(file))files.set(file,{phase,bytes:body.length,prefetch:r.request().headers()['x-mh-prefetch']==='1'});
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(()=>{window.__mhSupabaseStubbed=true});await ctx.addInitScript(seed);
 const p=await ctx.newPage();
 p.on('pageerror',e=>{out.errors++;console.error(e.message.slice(0,125))});
 await p.exposeFunction("startMeter",name=>{phase=name});
 const wait=t=>p.waitForTimeout(t);
 const until=(fn,timeout=16000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 const click=pattern=>p.evaluate(pattern=>{const a=[...document.querySelectorAll('button,summary')].find(x=>new RegExp(pattern).test(x.textContent.trim()));if(a&&!a.disabled){a.click();return true}return false},pattern);
 const close=async()=>{for(let i=0;i<12&&await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$');i++)await wait(450)};
 const press=async sel=>p.locator(sel).first().dispatchEvent('pointerdown',{pointerType:'touch',bubbles:true},{timeout:6000});
 try{
  await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:90000});
  await until(()=>document.body.innerText.includes('TAP TO START'));
  await press('button:has-text("TAP TO START")');await wait(2200);
  await press('button[aria-label="トップ画面へ進む"]');await wait(2500);await close();
  await until(()=>document.querySelector('[data-home-fac="rhythm"]'));
  out.viewport=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio]);
  await wait(7000); // Let startup prefetches settle before both comparisons.
  for(const name of ['mode','picker']){
    const stats=await p.evaluate(name=>new Promise((resolve,reject)=>{
      const target=name==='mode'?document.querySelector('[data-home-fac="rhythm"]'):[...document.querySelectorAll('button')].find(x=>x.textContent.includes('ソロライブ'));
      if(!target||target.disabled)return reject(Error(name+' button missing'));
      requestAnimationFrame(()=>{
        window.startMeter(name);
        const frames=[],start=performance.now();
        let prev=start;
        function tick(){
          const t=performance.now(),elapsed=t-start;
          frames.push([elapsed,t-prev]);prev=t;
          if(elapsed<8000){requestAnimationFrame(tick);return;}
          const summarize=(a)=>{
            const row=a.map(v=>v[1]).sort((a,b)=>a-b),at=q=>row[Math.max(0,Math.ceil(row.length*q)-1)]??0;
            return {n:row.length,p95:+at(.95).toFixed(2),over34:row.filter(x=>x>34).length,max:+at(1).toFixed(2)};
          };
          const held=Object.fromEntries(MEM_HELD.list().map(v=>[v.name,v.mb]));
          const list=document.querySelector('[data-rhythm-song-list]');
          const imgs=[...(list||document).querySelectorAll('img')],ready=imgs.filter(im=>im.naturalWidth);
          const images={total:imgs.length,ready:ready.length,readyUnique:new Set(ready.map(im=>im.src)).size};
          resolve({duration:Math.round(elapsed),frames:summarize(frames),first:summarize(frames.filter(v=>v[0]<3000)),later:summarize(frames.filter(v=>v[0]>=3000)),held,heldTotal:+Object.values(held).reduce((s,v)=>s+v,0).toFixed(1),audio:Audio_.heldAudioMB(),visible:document.visibilityState==='visible',ok:name==='mode'?document.body.innerText.includes('ソロライブ'):!!document.querySelector('[data-rhythm-song-row="toriko"]'),images});
        }
        requestAnimationFrame(tick);target.click();
      });
    }),name);
    phase='idle';
    stats.files=Object.fromEntries([...files].filter(([,v])=>v.phase===name).map(([k,v])=>[k,v.bytes]));
    stats.bytes=Object.values(stats.files).reduce((s,v)=>s+v,0);
    const paths=Object.keys(stats.files),thumbs=paths.filter(f=>f.includes('/song-art-thumbs/'));
    stats.count=paths.length;
    stats.prefetch=Object.fromEntries(paths.filter(k=>files.get(k).prefetch).map(k=>[k,stats.files[k]]));
    stats.thumbs={count:thumbs.length,bytes:thumbs.reduce((a,k)=>a+stats.files[k],0)};
    stats.other=Object.fromEntries(paths.filter(k=>!thumbs.includes(k)).map(k=>[k,stats.files[k]]));
    delete stats.files;
    out.phases[name]=stats;
    console.error(name,stats.ok,stats.bytes,stats.heldTotal,stats.audio,stats.frames);
    assert(stats.ok&&stats.visible);
  }
  if(variant==='mode'){out.missing=missing.size;assert.equal(out.errors+out.missing,0);console.log(JSON.stringify(out,null,2));return;}
  // Extra scroll checks are outside the 8 s measurement windows.
  out.checks=[];
  for(const delta of [0,700,1900,-2600,-290,290]){
    if(delta){
      await p.evaluate(by=>document.querySelector('[data-rhythm-song-list]').scrollTop+=by,delta);
      await wait(1400);
    }
    const snapshot=await p.evaluate(()=>{
      const list=document.querySelector('[data-rhythm-song-list]'), box=list.getBoundingClientRect();
      const rows=[...list.querySelectorAll('img')].filter(im=>{
        const r=im.getBoundingClientRect();return r.bottom>box.top&&r.top<box.bottom;
      });
      return {top:list.scrollTop,visible:rows.length,ready:rows.filter(im=>im.naturalWidth>0).length,
        files:rows.map(im=>[im.src.split('?')[0].split('/').pop(),im.width,im.height]),
        selected:document.querySelector('[data-rhythm-song-row][aria-pressed="true"]')?.getAttribute('data-rhythm-song-row')};
    });
    out.checks.push(snapshot);
    console.error(delta,snapshot.top,snapshot.ready,snapshot.visible,snapshot.selected);
  }
  out.thumbsAfterScroll=[...files.keys()].filter(k=>k.includes('/song-art-thumbs/')).length;
  out.missing=missing.size;console.log(JSON.stringify(out,null,2));
  assert(out.checks[0].selected&&out.checks.every(v=>v.visible&&v.ready===v.visible&&v.selected===out.checks[0].selected));
  assert.equal(out.errors,0);assert.equal(out.missing,0);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
