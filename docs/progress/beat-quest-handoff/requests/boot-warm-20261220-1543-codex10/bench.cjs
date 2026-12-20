'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const root=process.cwd(),dir=path.resolve(process.env.OUT||'tools/out/warm-codex10'), {quietBootSeed}=require(path.join(root,'tools/boot/quiet-boot-seed.js'));
fs.mkdirSync(dir,{recursive:true});
const html=fs.readFileSync('monster-hero/index.html','utf8');
const modified=html.replace('var decide = function (useChunks) {','var decide = function (useChunks, haveWhole) {').replace('      if (!useChunks) { whole(); return; }',`      // 同じ版の本体が SW にあるときは、下の script がそのまま使える形で先読みする。
      // 返事の後で消えても、SW の組み立て・通常取得と loadGame の再試行はそのまま使える。
      if (haveWhole) { window.__mhBoot.done('game-system.compiled.js'); ready(); return; }
      if (!useChunks) { whole(); return; }`).replace('decide(!!d.ok && !d.have);','decide(!!d.ok, !!d.ok && d.have === true);');
assert.ok(modified.includes('if (haveWhole)')&&modified.includes('d.have === true'));
fs.writeFileSync(path.join(dir,'trial.html'),modified);
const preload=modified.replace("if (haveWhole) { window.__mhBoot.done('game-system.compiled.js'); ready(); return; }",`if (haveWhole) {
        try {
          var link = document.createElement('link');
          link.rel = 'preload';
          link.as = 'script';
          link.href = 'game-system.compiled.js?v=' + GAME_BUILD;
          link.onload = function () { window.__mhBoot.done('game-system.compiled.js'); };
          document.head.appendChild(link);
        } catch (e) { /* 先読みできなくても script で読む */ }
        ready(); return;
      }`);
fs.writeFileSync(path.join(dir,'preload.html'),preload);
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png','.jpeg':'image/jpeg','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'};
let version='a',requests=[],state='';
const server=http.createServer((req,res)=>{
  const rel=decodeURIComponent(req.url.split('?')[0]), file=path.resolve(root,'.'+rel);
  if(!file.startsWith(root+'/monster-hero/')||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  const h=rel==='/monster-hero/index.html',buf=h?Buffer.from(version==='b'?modified:version==='c'?preload:html):null;
  if(rel.endsWith('game-system.compiled.js'))requests.push(req.url);
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':buf?buf.length:fs.statSync(file).size,'Cache-Control':h||/sw.js|version.json|asset-manifest.json/.test(file)?'no-cache':'max-age=600'});
  if(buf)res.end(buf);else fs.createReadStream(file).pipe(res);
});
const shots=!!process.env.PHOTOS, W=Number(process.env.W||390),H=W===320?568:W===844?390:844;
const capture=async(p,s,k)=>{
 if(!shots)return;
 await p.waitForTimeout(k==='home'?2000:850);
 if(k==='home'&&await p.locator('[data-xmas-special-home-guide]').count()){
   await p.screenshot({animations:'disabled',path:path.join(dir,W+'-guide-'+s+'.png')});
   await p.locator('[data-xmas-special-home-guide] button').filter({hasText:'閉じる'}).first().click({timeout:3000});
   await p.waitForTimeout(1600);
 }
 await p.evaluate(()=>document.fonts.ready);
 await p.screenshot({animations:'disabled',path:path.join(dir,W+'-'+k+'-'+s+'.png')});
 const audio=await p.evaluate(()=>({pct:Audio_.novelOutLevels().gamePct,gain:Audio_.novelOutLevels().want,bgm:Audio_.currentBgmKey(),enabled:Audio_.isEnabled()}));
 fs.appendFileSync(path.join(dir,W+'-levels.jsonl'),JSON.stringify({s,k,audio})+'\n');
};
function init(){
 const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
 for(const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_first_battle_done_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1'])put(k,true);
 put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','Mocchi');put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);put('mh_asset_prefetch_v1',{enabled:true,enabledChosen:true,auto:false});
 put('mh_volume_curve_migrated_v1',true);put('mh_bgm_volume',38);put('mh_se_volume',54);
 const real=window.fetch;
 window.fetch=function(resource,...args){if(/supabase\.co|functions\/v1/.test(String(resource?.url||resource)))return Promise.resolve(new Response('[]',{headers:{'Content-Type':'application/json'}}));return real.call(this,resource,...args)};
 performance.setResourceTimingBufferSize(3000);window.marks={};
 const mark=k=>{if(!(k in marks))marks[k]=Math.round(performance.now())};
 const scan=()=>{
 if(document.querySelector('.mh-boot-screen'))mark('react');
 if(document.querySelector('.mhb-start'))mark('start');
 if(document.querySelector('.mh-title-start'))mark('title');
 if(document.querySelector('.mh-home-player')){mark('home');return;}
 requestAnimationFrame(scan)
 };requestAnimationFrame(scan);
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/monster-hero/index.html';
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 try{
 const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:1,timezoneId:'Asia/Tokyo',locale:'ja-JP'});
 if(shots)await ctx.addInitScript(()=>{
  let seed=3571;Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 });
 await ctx.addInitScript(init);await ctx.addInitScript(quietBootSeed());
 const data=[];
 const {updateNoticeSeed,loginBonusDoneSeed}=require(path.join(root,'tools/boot/quiet-boot-seed.js'));
 await ctx.addInitScript(updateNoticeSeed());await ctx.addInitScript(loginBonusDoneSeed());
 for(const [idx,s] of [...('ab'+(process.env.RUNS||'abba'))].entries()){
   version=s; requests=[];
   const p=await ctx.newPage(), err=[];p.on('pageerror',e=>err.push(e.message));
   if(shots)await p.addInitScript(()=>{
 const RealDate=Date,when=RealDate.parse('2026-12-20T06:35:00Z');
 window.Date=class extends RealDate{constructor(...args){super(...(args.length?args:[when]))}static now(){return when}};
 });
   const cdp=await ctx.newCDPSession(p);
   if(idx>=2&&process.env.CPU)await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.CPU});
   await p.goto(url,{waitUntil:'commit'});
   try{
    await p.waitForFunction(()=>window.marks?.start,null,{timeout:45000});
    if(idx>=2)await capture(p,s,'entry');
    await p.locator('.mhb-start').tap({timeout:5000});
    await p.waitForFunction(()=>window.marks.title);
    if(idx>=2)await capture(p,s,'title');
    await p.locator('.mh-title-start').tap({timeout:5000});
    await p.waitForFunction(()=>window.marks.home);
    if(idx>=2)await capture(p,s,'home');
   }catch(e){console.log(err,await p.evaluate(()=>[marks,document.body?.innerText.slice(0,400)]));throw e;}
   await p.waitForTimeout(idx<2?1800:250);
   const item=await p.evaluate(async()=>{
     const c=await caches.open('mh-code-v1'),v=window.__mhGameBuild;
     const resources=performance.getEntriesByType('resource').filter(r=>r.name.includes('game-system.compiled.js')).map(r=>[r.initiatorType,Math.round(r.startTime),Math.round(r.responseEnd),r.decodedBodySize,Math.round(r.workerStart)]);
     return {...marks,sw:!!navigator.serviceWorker.controller,have:!!await c.match('game-system.compiled.js?v='+v),v,resources,audio:Audio_.novelOutLevels().gamePct,bgm:Audio_.currentBgmKey()};
   });
   Object.assign(item,{idx,s,requests,err});console.log(JSON.stringify(item));data.push(item);
   fs.writeFileSync(path.join(dir,(process.env.LOG||'warm')+'.json'),JSON.stringify(data,null,2));await p.close();
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
