'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=process.cwd(),{chromium}=require(path.resolve(root,'tools/node_modules/playwright'));
const seeds=require(path.resolve(root,'tools/boot/quiet-boot-seed'));
const fixture=fs.readFileSync('tools/mode/beat-quest-release-flip-check.js','utf8');
const userData=fixture.slice(fixture.indexOf('const BASE = () =>'),fixture.indexOf('const SEEDS = {'));
assert(userData.includes('const OLD = {'));
const {BASE,OLD}=vm.runInNewContext(userData+'\n;({BASE,OLD})');
const dir=path.resolve(process.env.OUT);
fs.mkdirSync(dir,{recursive:true});
const results=[];
async function run(){
 const b=await chromium.launch();
 try{
 for(const size of (process.env.SIZES||'320x568,390x844,844x390').split(',')){
  const [width,height]=size.split('x').map(Number);
  for(const old of [false,true]){
   const tag=size+'-'+(old?'old':'new');
   const ctx=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo'});
   const p=await ctx.newPage(),err=[];
   try{
   await p.route(/^https?:\/\/(?!localhost:|127\.0\.0\.1:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));
   p.on('pageerror',e=>err.push(e.message.slice(0,100)));
   await p.addInitScript(BASE);
   if(old)await p.addInitScript(obj=>{for(const [k,v] of Object.entries(obj))if(localStorage.getItem(k)===null)localStorage.setItem(k,v)},OLD);
   await p.addInitScript(seeds.eventStorySeed());await p.addInitScript(seeds.updateNoticeSeed());
   await p.addInitScript(seeds.loginBonusDoneSeed());await p.addInitScript(seeds.oneTimeNoticeSeed());
   await p.goto('http://127.0.0.1:18933/monster-hero/index.html',{waitUntil:'domcontentloaded'});
   const click=rx=>p.evaluate(pattern=>{const e=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&new RegExp(pattern).test((b.innerText||'').trim()));if(!e)return false;e.click();return true},rx);
   for(let i=0;i<80;i++){
     if(await p.locator('.mh-home-player').count())break;
     await p.getByRole('button',{name:/TAP TO START|トップ画面へ進む/}).first().tap({timeout:1000}).catch(()=>{});await p.waitForTimeout(500);
   }
   await p.locator('.mh-home-player').first().waitFor({state:'visible',timeout:6000});
   for(let i=0;i<10;i++){
     if(!await click('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))break;
     await p.waitForTimeout(400);
   }
   const guide=p.locator('[data-xmas-special-home-guide]');
   await p.addLocatorHandler(guide,()=>guide.getByRole('button',{name:'閉じる',exact:true}).evaluate(e=>e.click()));
   await p.locator('[data-home-fac="rhythm"]').first().tap({timeout:15000});
   await p.locator('[data-rhythm-mode-grid]').first().waitFor({state:'visible',timeout:11000});
   await p.waitForTimeout(1200);
   if(await guide.isVisible())await guide.getByRole('button',{name:'閉じる',exact:true}).evaluate(e=>e.click());
   const info=await p.evaluate(()=>{
     const grid=document.querySelector('[data-rhythm-mode-grid]');
     return {grid:!!grid?.offsetParent,buttons:grid?.querySelectorAll('button').length||0,trial:typeof RELEASE_FLAGS==='undefined'?null:RELEASE_FLAGS.beatQuestTrial,
       entry:document.querySelectorAll('[data-rhythm-mode-hub]').length,
       quest:/ビートクエスト/.test(grid?.innerText||''),preview:localStorage.getItem('mh_beat_quest_preview_proto'),story:!!document.querySelector('[data-event-story]')};
   });
   await p.screenshot({path:path.join(dir,tag+'.png')});
   results.push({tag,...info,err});fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(results,null,2)+'\n');
   console.log(tag,JSON.stringify({...info,err}));
   assert(info.grid&&info.buttons>0&&info.trial===false&&info.entry===0&&!info.quest&&!info.story&&!info.preview&&!err.length);
   }catch(e){await p.screenshot({path:path.join(dir,tag+'-stop.png')}).catch(()=>{});throw e}
   finally{await ctx.close()}
  }
 }
 }finally{await b.close()}
}
run().catch(e=>{console.log(e.message.slice(0,490));process.exitCode=1})
