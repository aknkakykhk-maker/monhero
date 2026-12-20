'use strict';
const path=require('node:path'),fs=require('node:fs'),Module=require('node:module');
const file=path.join(process.cwd(),'tools/novel/xmas-text-wrap-browser-check.js');
let src=fs.readFileSync(file,'utf8').replace('const PORT = 8979;', 'const PORT = 9318;');
const start=src.indexOf('      // ② HOME のイベントの帯');
const end=src.indexOf('  } finally { await browser.close(); server.close(); }');
if (start<0||end<start)throw Error('unexpected test source');
const probe=async ({page,vp,ctx,errors,fs,path,dest,check})=>{
 const tag=vp.key;
 const wait=ms=>page.waitForTimeout(ms);
 const report={width:vp.viewport.width,events:[],errors};
 const label=vp.label+' HOMEの帯';
 const read=async name=>{
   const x=await page.evaluate(label=>{
     const frame=document.querySelector('.mh-home-band-view'),card=document.querySelector('[data-home-xmas-entry]'),root=document.querySelector('.mh-home-band'),track=frame.querySelector('.mh-home-band-track');
     const pos=e=>{const q=e.getBoundingClientRect();return [q.left,q.right].map(Math.round)};
     return {width:innerWidth,ms:Math.round(performance.now()),active:root.dataset.homeBand,hidden:card.closest('.mh-home-band-slide').ariaHidden,frame:pos(frame),card:pos(card),moving:track.getAnimations().length,...window.__nvScan('[data-home-xmas-entry]',label)}
   },label);
   report.events.push({name,...x});console.log(name,JSON.stringify(x));
   return x;
 };
 const slides=await page.locator('.mh-home-band-slide').evaluateAll(es=>es.map(el=>el.hasAttribute('data-home-xmas-entry-strip')?'xmas':'other'));
 report.slides=slides;console.log('band cards',slides);
 const idx=slides.indexOf('xmas');
 if(idx<0||slides.length<2)throw Error('Need carousel with xmas and a second card');
 const dot=page.locator('[data-home-band-dots] button').nth(idx);
 const isX=()=>document.querySelector('.mh-home-band')?.dataset.homeBand==='xmas';
 const untilX=async()=>page.waitForFunction(isX,null,{timeout:26000,polling:20});
 const snap=async key=>page.screenshot({path:path.join(dest,tag+'-'+key+'.png')});
 await read('original-time');
 const guide=page.locator('[data-xmas-special-home-guide]');
 report.guideVisible=await guide.isVisible();
 if(report.guideVisible){
   await snap('guide');
   await guide.getByRole('button',{name:'閉じる',exact:true}).click({timeout:4000});
   await guide.waitFor({state:'hidden',timeout:3500});await wait(300);
 }
 console.log('remaining overlays',await page.locator('[role=dialog]').evaluateAll(ds=>ds.map(d=>[d.ariaLabel,d.innerText.slice(0,22)])));
 // Start from an automatic move to the first card, with no user interaction.
 await page.waitForFunction(()=>document.querySelector('.mh-home-band')?.dataset.homeBand!=='xmas',null,{timeout:26000,polling:20});
 await untilX();await wait(700);await read('centered');await snap('centered');
 // The original scan checks the attribute first, then waits 250 ms before reading.
 const base=report.events.at(-1).ms;
 const now=await page.evaluate(()=>performance.now());
 await wait(Math.max(1,base+6060-now));
 const prev=await read('immediately-before');
 await wait(250);
 const cross=await read('during-auto');
 await wait(400);await read('hidden');await snap('hidden');
 await untilX();await wait(680);
 const reference=await read('second-centered');
 await wait(5790);
 const reload=await read('before-pin');
 await dot.click({timeout:5000});
 await untilX();await wait(700);await wait(250);
 const result=await read('pinned');await snap('pinned');
 await wait(6800);const stable=await read('next-interval');
 report.originalGuard=prev.active==='xmas';
 report.reproduced=report.originalGuard&&cross.issues.length>0;
 report.pinPass=reload.active==='xmas'&&[result,stable].every(v=>v.active==='xmas'&&v.texts>0&&!v.issues.length&&JSON.stringify(v.card)===JSON.stringify(v.frame));
 fs.writeFileSync(path.join(dest,tag+'.json'),JSON.stringify(report,null,2)+'\n');
 check('測定の手前は表の札',report.originalGuard);check('自動送り直前の検査でCIの指摘が出る',report.reproduced);
 check('点を押したあとの測定は枠の中で文字の欠けなし',report.pinPass);
 await ctx.close();
};
src=src.slice(0,start)+'      await ('+probe.toString()+')({page,vp,ctx,errors,fs,path,dest:'+JSON.stringify(path.resolve(process.env.OUT||__dirname))+',check});\n      }\n    }));\n'+src.slice(end);
src=src.replace("require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))","require('playwright')");
src=src.replace("executablePath: '/opt/pw-browsers/chromium'","executablePath: process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']");
src=src.replace('await page.route(/supabase', "await page.route(/^https?:\\/\\/(?!localhost:|127\\.0\\.0\\.1:)/,route=>route.fulfill({contentType:'application/json',body:'[]'}));\n      await page.route(/supabase");
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);
