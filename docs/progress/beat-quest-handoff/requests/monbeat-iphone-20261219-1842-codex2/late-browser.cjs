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
const missing=new Set(),out={engine,variant,errors:0};
assert(['base','mask'].includes(variant));
function probe(){
 window.__mhSupabaseStubbed=true;
 window.__beam={masks:[],colors:[]};
}
function measured(s){
 const hit='const m=makeSpriteCanvas(BW,BHt),mc=m.ctx';
 const done='mc.fillStyle=hg;mc.fillRect(x0,i,x1-x0,1);}';
 const color='s=makeSpriteCanvas(BW,BHt),c=s.ctx;';
 const colorEnd="c.globalCompositeOperation='destination-in';c.drawImage(";
 for(const t of [hit,done,color,colorEnd])assert.equal(s.split(t).length,2,t);
 const start=s.indexOf('const BW=',s.indexOf('const hitBeamSprite='));
 const end=s.indexOf('sprites.set(id,s);return s;',s.indexOf(colorEnd));
 assert.ok(start>0&&end>start);
 s=s.slice(0,start)+'const __colorStart=performance.now();'+s.slice(start,end)+
   'window.__beam.colors.push({ms:performance.now()-__colorStart,dpr,playing:!!window.__mhSongPlaying});'+s.slice(end);
 return s.replace(hit,'const __maskStart=performance.now();'+hit)
   .replace(done,done+'window.__beam.masks.push({rows:ROWS,ms:performance.now()-__maskStart,dpr,playing:!!window.__mhSongPlaying});');
}
const raw=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const instrument=measured(variant==='mask'?require('./late-variant.cjs')(raw):raw);
(async()=>{
 const b=await pw[engine].launch(wk?{executablePath:process.env.WK}:{executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']});
 out.version=b.version();
 const ctx=await b.newContext({...pw.devices[wk?'iPhone 13':'Pixel 5'],viewport:wk?{width:390,height:844}:{width:360,height:740},deviceScaleFactor:wk?3:2,serviceWorkers:'block',locale:'ja-JP',timezoneId:'Asia/Tokyo'});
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
  if(file.endsWith('/rhythm-mode.js'))body=Buffer.from(instrument);
  return r.fulfill({body,contentType:pwMime(f)});
 });
 function pwMime(f){return ({js:'application/javascript',html:'text/html',json:'application/json',css:'text/css',mp3:'audio/mpeg',jpg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',mp4:'video/mp4'})[f.split('.').pop()]||'application/octet-stream'}
 await ctx.addInitScript(probe);await ctx.addInitScript(seed);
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
  const touch=await p.evaluate(()=>{try{new Touch({identifier:1,target:document.body});return true}catch{return false}});out.touch=touch;
  const bot={sigma:0,missRate:0,seed:7,human:false,persona:'center',input:touch?'ios':'mouse',dropRate:0,lateRate:0,touchSrc:touch?touchInputSource:touchInputSource.replace("pointerType: 'mouse'","pointerType: 'touch'")};
  await p.evaluate('('+installPlayer.toString()+')('+JSON.stringify(bot)+')');
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>0);
  await until(()=>window.__mhTestHooks?.rhythmSongMs?.()>=17000);
  const stats=await p.evaluate(()=>window.__beam);
  out.missing=missing.size;
  out.colors=stats.colors.length;
  out.playRows=stats.masks.filter(x=>x.playing).reduce((n,x)=>n+x.rows,0);
  out.preRows=stats.masks.filter(x=>!x.playing).reduce((n,x)=>n+x.rows,0);
  out.masks=stats.masks.map(x=>({...x,ms:+x.ms.toFixed(2)}));
  out.colorMs=stats.colors.map(x=>+x.ms.toFixed(2));
  console.log(out);
  assert.equal(out.errors,0);assert.equal(out.missing,0);
  fs.writeFileSync(dest+'.json',JSON.stringify(out,null,2)+'\n');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
