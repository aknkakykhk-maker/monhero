'use strict';
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright');const babel=require('@babel/core');
const root=process.env.REPO,dir=__dirname,PIN='98817f7c34f6e5efed7fbac406e517857358225d';
const port=process.env.QA_PORT||'54981',origin='http://127.0.0.1:'+port+'/monster-hero/';
const source=fs.readFileSync(path.join(dir,'stage/monster-hero/src/parts/79-xmas-special.jsx'),'utf8');
const store="let qa={last:13,chapter:0,line:0,thoughts:true}; const storeGet=async(k,d)=>k==='mh_xmas_special_2026_v1'?qa:d,storeSet=async(k,v)=>{if(k==='mh_xmas_special_2026_v1')qa=v;return true};const hasWinStorage=()=>false; const Audio_={nvAmbient:()=>{},nvBgm:()=>{},currentBgmKey:()=>null,stopBGM:()=>{},playBGM:()=>{},fadeToBGM:async()=>{},fadeOutBGM:async()=>{},fgPlaySeFile:async()=>null};";
const opts={presets:[require.resolve('@babel/preset-react')],babelrc:false,configFile:false,comments:false};
const index=fs.readFileSync(path.join(root,'monster-hero/index.html'),'utf8'), css=[...index.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(x=>x[0]).join('\n');
const scripts=[...index.matchAll(/<script\s+src="((?:vendor|data)\/[^"?]+)[^"]*"/g)].map(m=>'<script src="'+m[1]+'"></script>').join('\n');
const intro='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="tailwind.css">'+css+'<div id="root"></div>'+scripts+'<script src="qa-bundle.js"></script>';
const js=fs.readFileSync(path.join(root,'monster-hero/game-system.compiled.js'),'utf8').split("const rootEl = document.getElementById('root');")[0];
const bundle=js+'\n{\n'+store+'\n'+babel.transformSync(source,opts).code+`\nconst qaRoot=ReactDOM.createRoot(document.getElementById('root'));let seed=0;window.go=(e,i,thoughts)=>{qa={last:13,chapter:e-1,line:i,thoughts};qaRoot.render(React.createElement(XmasSpecial,{key:++seed,onClose:()=>{}}));};window.testCut=(n,i)=>[xmasCuts[n]?.find(([a,b])=>a<=i&&i<=b)?.[2],xmasIchikaCgCuts[n]?.find(([a,b])=>a<=i&&i<b)?.[2]];window.readBookmark=()=>qa;window.XMASQA=true;}\n`;
const mapping=JSON.parse(fs.readFileSync(path.join(dir,'matches.json'),'utf8'));
const sourceSHA=crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,'script.json'))).digest('hex');
const server=cp.spawn(process.execPath,[process.env.STATIC_SERVER||path.join(dir,'static.cjs'),root,PIN,port],{stdio:['ignore','pipe','inherit']});
(async()=>{await new Promise((ok,fail)=>{server.stdout.once('data',ok);server.once('error',fail);});const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});fs.mkdirSync(path.join(dir,'photos'),{recursive:true});const out=[];
try {
 for(const [width,height] of [[390,844],[320,568],[844,390]]) {
  const ctx=await b.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'ja-JP',reducedMotion:'reduce',serviceWorkers:'block'});
  const imageFailures=[], errors=[];
  await ctx.route('**/*',r=>{const u=r.request().url();
   if(!u.startsWith(origin)||r.request().method()!=='GET')return r.abort();
   const p=new URL(u).pathname.slice('/monster-hero/'.length);
   if(p==='qa.html')return r.fulfill({contentType:'text/html',body:intro});
   if(p==='qa-bundle.js')return r.fulfill({contentType:'text/javascript',body:bundle});
   if(p==='data/xmas-special-2026.json')return r.fulfill({contentType:'application/json',path:path.join(dir,'script.json')});
   if(/^images\/xmas-special-2026\/ichika\/illust-(1[3-9]|2[0-9]|3[01])\.webp$/.test(p))return r.fulfill({contentType:'image/webp',path:path.join(dir,'stage/monster-hero',p)});
   return r.continue();
  });
  const page=await ctx.newPage();page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.message)});page.on('response',r=>{if(/ichika\/illust-/.test(r.url())&&r.status()!==200)imageFailures.push(r.url())});
  await page.goto(origin+'qa.html',{waitUntil:'domcontentloaded',timeout:50000});await page.waitForFunction(()=>window.XMASQA,{},{timeout:10000});
  const start=async(e,i,thoughts=true)=>{await page.evaluate(([n,k,t])=>window.go(n,k,t),[e,i,thoughts]);await page.locator('.fl-go').click();await page.locator('.fl-paper').waitFor();};
  const tap=()=>page.mouse.click(Math.trunc(width*.57),Math.trunc(height*.44));
  for(const m of mapping) {
   const boundary=await page.evaluate(m=>Array.from({length:m.endExclusive-m.begin+2},(_,j)=>window.testCut(m.episode,m.begin-1+j)),m);
   assert(boundary.slice(1,-1).every(x=>x[0]==null&&x[1]==='ichika'+m.no));assert.notEqual(boundary[0][1],'ichika'+m.no);assert.notEqual(boundary.at(-1)[1],'ichika'+m.no);
   await start(m.episode,m.begin-1);await tap();
   const image=page.locator('.fl-frame > img[src="'+m.file+'"]');
   await image.waitFor();await image.evaluate(e=>e.decode());
   const data=await page.evaluate(m=>{
    const e=document.querySelector('.fl-frame > img[src="'+m.file+'"]'), p=document.querySelector('.fl-paper'), r=e.getBoundingClientRect(),v=p.getBoundingClientRect();
    const scale=Math.min(r.width/e.naturalWidth,r.height/e.naturalHeight);
    return {width:e.naturalWidth,height:e.naturalHeight,fit:getComputedStyle(e).objectFit,image:[r.x,r.y,r.width,r.height],visibleArt:[r.width*(r.height/e.naturalHeight<r.width/e.naturalWidth?(e.naturalWidth*scale/r.width):1),e.naturalHeight*scale],paper:[v.x,v.y,v.width,v.height],text:p.textContent,scrollWidth:document.documentElement.scrollWidth,at:window.readBookmark().line};
   },m);
   assert.equal(data.at,m.begin);assert(data.text.includes(m.beginText));assert.equal(data.width,m.no==='19'?1670:1672);assert.equal(data.height,941);assert.equal(data.fit,'contain');assert(data.image[2]<=width&&data.image[3]<=height&&data.paper[1]+data.paper[3]<=height+1&&data.scrollWidth===width);
   await page.screenshot({path:path.join(dir,'photos',m.no+'-'+width+'x'+height+'.jpg'),type:'jpeg',quality:90});
   await page.getByRole('button',{name:'絵を見る'}).click();assert.equal(await page.locator('.fl-paper').count(),0);assert.equal(await image.count(),1);await tap();await page.locator('.fl-paper').waitFor();assert.equal(await image.count(),1);
   if(m.thoughtRows.length){
     const speak=m.thoughtRows[0];await start(m.episode,speak-1,false);await tap();assert.equal(await page.evaluate(()=>window.readBookmark().line),m.thoughtRows.includes(speak+1) ? m.thoughtRows.at(-1)+1 : speak+1);assert.equal(await image.count(),(await page.evaluate(()=>window.readBookmark().line))<m.endExclusive?1:0);
     await start(m.episode,speak-1,true);await tap();assert.equal(await page.evaluate(()=>window.readBookmark().line),speak);assert.equal(await image.count(),1);
   }
   const following=mapping.find(x=>x.episode===m.episode && x.begin===m.endExclusive); await start(m.episode,m.endExclusive-1);assert.equal(await image.count(),1);await tap();assert.equal(await image.count(),0);
   assert((await page.locator('.fl-paper').textContent()).includes(m.endText)); if(following) assert.equal(await page.locator('.fl-frame > img[src="'+following.file+'"]').count(),1);
   await page.locator('.fl-prev').click();assert.equal(await image.count(),1);
   out.push({no:m.no,viewport:[width,height],startDisplayed:true,endExcluded:true,prevRestored:true,hideRestored:true,...data});
  }
  assert.deepEqual(imageFailures,[]);assert.deepEqual(errors,[]);await ctx.close();
 }
 assert.equal(out.length,57);
 fs.writeFileSync(path.join(dir,'visual-results.json'),JSON.stringify({pin:PIN,fixture:'actual story component; synthetic bookmarked position; muted audio; localhost-only',scriptSha256:sourceSHA,out},null,2)+'\n');
 console.log('57/57 actual component, exact half-open boundaries, direct swaps and thoughts mode');
} finally {await b.close();server.kill();}
})().catch(e=>{server.kill();console.error(e);process.exit(1)});
