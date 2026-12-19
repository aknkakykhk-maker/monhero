// Run from the game's repo root with Playwright installed. All requests are intercepted.
const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd(), fromRoot=p=>require(path.resolve(root,p));
const pw=require(require.resolve('playwright',{paths:[path.join(root,'tools'),root]}));
const {createFakeSupabase}=fromRoot('tools/playbot/lib/fake-supabase.js');
const [engine='webkit',variant='base']=process.argv.slice(2),wk=engine==='webkit';
assert(['base','trim'].includes(variant)&&['webkit','chromium'].includes(engine));
const src='monster-hero/src/parts/30-rhythm-stage-canvas.jsx';
const source=variant==='base'?fs.readFileSync(src,'utf8'):require('node:child_process').execFileSync('patch',['--silent','-o','-',src,path.join(__dirname,'trim.patch')],{encoding:'utf8'});
const extract=(s,mark,stop)=>{
 const a=s.indexOf(mark),b=s.indexOf(stop,a);
 assert(a>=0&&s.lastIndexOf(mark)===a&&b>a);
 return s.slice(a,b+stop.length);
};
// HUD is plain JS. In both responses run this source closure in place of its distributed equivalent.
const hud=extract(source,'const RHYTHM_STAGE_HUD=(()=>{','\n})();');
function withHud(body){
 const s=body.toString(),before=extract(s,'const RHYTHM_STAGE_HUD = (() => {','\n})();');
 const after=hud.replace('    sp=made;',`    window.readHUD=()=>{
      const images=[];
      if(sp){
        for(const x of Object.values(sp.judge))images.push(x.halo,...x.frames);
        for(const x of Object.values(sp.combo))if(x.atlas)images.push(x.atlas.canvas);
      }
      return {images,n:bakeCache.size,bytes:[...bakeCache.values()].reduce((a,v)=>a+MEM_HELD.canvasBytes(v),0)};
    };
    sp=made;`);
 assert(after.includes('window.readHUD='));
 return Buffer.from(s.replace(before,()=>after));
}
const song='toriko',diff='HARD';
const seed=fs.readFileSync('tools/playbot/lib/rhythm-perf-run.js','utf8').split('const seed = (songId, mode) => `')[1].split('`;')[0]
  .replace(/\$\{mode\..*\}/g,'').replace('${JSON.stringify(songId)}',JSON.stringify(song));
const missing=new Set(),out={engine,variant,phases:{},errors:0};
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
  let body=fs.readFileSync(f);if(file.endsWith('/game-system.compiled.js'))body=withHud(body);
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
 const until=(fn,timeout=45000)=>p.waitForFunction(fn,null,{timeout,polling:150});
 const record=async (label,pixels=false)=>{
  const data=await p.evaluate(async pixels=>{
    const held=Object.fromEntries(MEM_HELD.list().map(v=>[v.name,v.mb]));
    const hud=window.readHUD?.()||{n:0,bytes:0,images:[]},digests=[];
    const snap={w:innerWidth,h:innerHeight,songMs:Math.round(window.__mhTestHooks?.rhythmSongMs?.()||0),
      visible:document.visibilityState==='visible',playing:!!document.querySelector('[data-rhythm-play-area]'),
      text:held['演奏の字の取り置き'],n:hud.n,bytes:hud.bytes,active:hud.images.length,
      count:window.work.created,created:+(window.work.bytes/1048576).toFixed(2),lost:window.work.lost};
    if(pixels){
      for(const c of hud.images){
        const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
        const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
        digests.push([c.width,c.height,sha]);
      }
      snap.digests=digests;
    }
    return snap;
  },pixels);
  assert(data.visible);out.phases[label]=data;
  console.error(label,data.text,data.active,data.n,data.count,data.created);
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
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>0);await record('start',true);
  const portrait=wk?{width:390,height:844}:{width:360,height:740};
  const landscape={width:portrait.height,height:portrait.width};
  async function turn(size){
    await p.setViewportSize(size);
    await p.waitForFunction(w=>innerWidth===w&&window.readHUD?.().images.length>0,size.width);
  }
  await turn(landscape);await wait(2400);await record('horizontalEarly');
  await wait(2000);await record('horizontal',true);
  await turn(portrait);await wait(4400);await record('back',true);
  for(let i=0;i<6;i++){
    await turn(i%2?portrait:landscape);
    await wait(1100);await record('quick'+(i+1));
  }
  await wait(3200);await record('settled',true);
  for(const [label,d] of Object.entries(out.phases)){
    if(label==='song'||label==='homeBefore')continue;
    assert(d.playing&&d.active>0&&d.lost===0);
    assert.equal(d.w,/^horizontal|^quick[135]$/.test(label)?landscape.width:portrait.width);
  }
  out.missing=missing.size;
  assert.equal(out.errors,0);assert.equal(out.missing,0);
  console.log(JSON.stringify(out,null,2));
 } finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
