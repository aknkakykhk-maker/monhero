const http=require('http'),path=require('path'),fs=require('fs');const ROOT='/home/user/monhero';
const seeds=require(ROOT+'/tools/boot/quiet-boot-seed');const {chromium}=require(ROOT+'/tools/node_modules/playwright');
const babel=require(ROOT+'/tools/node_modules/@babel/core');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.m4a':'audio/mp4','.svg':'image/svg+xml'};
const CH='monster-hero/game-system.compiled.js';
exports.open=async({W,H,src=ROOT+'/monster-hero/src/parts/79-xmas-special.jsx',dpr=1,motion='reduce',video})=>{
  let code=fs.readFileSync(ROOT+'/'+CH,'utf8');
  let part=babel.transformSync(fs.readFileSync(src,'utf8'),{presets:[[ROOT+'/tools/node_modules/@babel/preset-react',{runtime:'classic'}]],babelrc:false,configFile:false,comments:false}).code;
  part=part.replace(/(\n\s*const n = chapter ?\+ ?1;)/,'\n window.__xj=(c,l)=>{save({chapter:c-1,line:l});setReading(true);};$1');if(!/__xj/.test(part))throw Error('jump');
  const a=code.indexOf('const XMAS_SPECIAL_OPEN'),b0=code.indexOf('function useXmasSpecialSound'),b=code.indexOf('\n}\n',b0)+3;
  code=code.slice(0,a)+part+'\n'+code.slice(b);
  const cr=require('crypto'),h=cr.createHash('sha256').update(code).digest('hex').slice(0,12);
  const html=fs.readFileSync(ROOT+'/monster-hero/index.html','utf8').replace(/("game\/80-screen-rhythm-assistant-session\.js",)"\w+",\d+/,(m,a)=>`${a}"${h}",${code.length}`);
  const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u);if(u.endsWith(CH)){r.writeHead(200,{'Content-Type':'text/javascript'});return r.end(code);}if(u==='/monster-hero/index.html'){r.writeHead(200,{'Content-Type':'text/html'});return r.end(html);}
    if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':T[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
  await new Promise(r=>server.listen(0,r));const port=server.address().port;
  const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:dpr,serviceWorkers:'block',reducedMotion:motion,...(video?{recordVideo:{dir:video,size:{width:W,height:H}}}:{})});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
  await page.route(u=>u.hostname!=='localhost',r=>/supabase\.co/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:'[]'}):r.abort());
  await page.addInitScript(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');
    put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','🐣');for(const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1'])put(k,true);
    put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_xmas_special_2026_v1',{last:13,chapter:0,line:0,thoughts:true});});
  for(const s of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript(seeds[s]());
  try{
  await page.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
  await require(ROOT+'/tools/boot/pass-boot').passBoot(page,{timeout:110000});
  await page.locator('[data-home-xmas-entry]').first().waitFor({timeout:40000});
  const clear=async()=>{for(let i=0;i<8;i++){const b=page.getByRole('button',{name:/受け取る|^閉じる$|(?:始|はじ)める|^OK$/}).first();if(!(await b.count())||!(await b.isVisible().catch(()=>false)))break;await b.dispatchEvent('click').catch(()=>{});await page.waitForTimeout(250);}};
  await clear();await page.locator('[data-home-xmas-entry]').first().click({timeout:15000});await page.waitForTimeout(1000);await clear();
  await page.getByRole('tab',{name:'物語'}).first().click({timeout:8000}).catch(()=>{});await page.waitForTimeout(700);
  await page.locator('[data-xmas-special-entry]').click({timeout:15000});await page.locator('.fl-go').waitFor({timeout:20000});
  }catch(e){await page.screenshot({path:__dirname+'/ng.png'});console.log(errors);throw e}
  const settle=()=>page.evaluate(async()=>{const im=()=>[...document.querySelectorAll('.mh-flower img')];const t0=performance.now();while(performance.now()-t0<6000&&im().some(x=>!x.complete))await new Promise(r=>setTimeout(r,15));await Promise.all(im().map(x=>x.decode?.().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  return {page,errors,settle,jump:async(n,i)=>{await page.evaluate(([n,i])=>window.__xj(n,i),[n,i]);await page.waitForTimeout(30);await settle();},close:async()=>{await ctx.close();await browser.close();server.close();}};
};
