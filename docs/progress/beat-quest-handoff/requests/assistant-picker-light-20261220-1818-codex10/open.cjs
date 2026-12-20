'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium,webkit}=require('playwright');
const root=process.cwd(),seeds=require(root+'/tools/boot/quiet-boot-seed');
const browser=()=>process.env.WK?webkit.launch({executablePath:process.env.WK_BIN||undefined}):chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-rasterization',...(process.env.STILL?['--disable-partial-raster','--disable-smooth-scrolling','--disable-gpu']:[]),'--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost']});
const W=Number(process.env.W||390),H=W===320?568:W===390?844:390;
const out=path.resolve(process.env.OUT||__dirname,String(W));
fs.mkdirSync(out,{recursive:true});
const pick='[data-picker-sheet="assistant-costume"]',chip=x=>pick+' [data-picker-chip="'+x+'"]',cloth=x=>pick+' [data-assistant-costume-option="'+x+'"]';
const open=async (b,version,customize)=>{
 const port=version==='before'?(process.env.ORIGINAL||8911):(process.env.PROPOSAL||8912),url='http://127.0.0.1:'+port+'/monster-hero/index.html';
 const log={W,H,version,engine:process.env.WK?'WebKit':'Chromium',browser:b.version(),errors:[],exceptions:[],screens:[],steps:[],stats:{}};
 const context=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:W,height:H},deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'});
 await context.route(/^https?:\/\/(?!127\.0\.0\.1:|localhost:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));
 if(process.env.TONE_JS){
   const data=fs.readFileSync(process.env.TONE_JS);
   const integrity='sha384-'+require('node:crypto').createHash('sha384').update(data).digest('base64');
   assert.ok(fs.readFileSync(root+'/monster-hero/src/parts/14-audio.jsx','utf8').includes(integrity));
   await context.route('https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:data}));
 }
 const p=await context.newPage();
 p.on('pageerror',e=>{log.errors.push(e.message.slice(0,180));console.log('error',e.message.slice(0,180))});
 p.on('response',r=>{const u=new URL(r.url());if(u.hostname==='127.0.0.1'&&r.status()>=400)log.exceptions.push([r.status(),u.pathname])});
 await context.clock.setFixedTime(new Date('2026-12-20T17:00:00+09:00'));
 await p.addInitScript(()=>{
  let seed=1234;Math.random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
  if(sessionStorage.getItem('tested'))return;
  sessionStorage.setItem('tested','1');
  const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));put('mh_breeder_name','検査');put('mh_breeder_icon','Mocchi');
  for(const k of ['mh_onboarded','mh_intro_done','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1'])put(k,true);
  put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_daily_masu_advice_date_v1','2026-12-20');
  put('mh_volume_curve_migrated_v1',true);put('mh_bgm_volume',38);put('mh_se_volume',54);
  put('mh_unlocked_monsters',['Mocchi','Suezo','Ham','Golem','Pixie','Tiger','Oboro','Zan','Floriel']);
  put('mh_owned_items',{dye_mock:5});put('mh_masu_mons',[{ id:'flo-1',baseId:'Floriel',name:'ハナ',bondXp:900000,createdAt:Date.now(),
   colors:['pink_light@90','pink@70','magenta_light@85','red_light@60','yellow_light@85','magenta@60','purple@80'],
   colorsBefore:['sky_light@60','purple@75','blue_light@80','blue@85','purple_light@85']}]);
  put('mh_assistant_costume_owned_v1',['mua_halloween_2026','kiki_halloween_2026']);
  put('mh_assistant_costume_worn_v1',{kiki:'kiki_halloween_2026'});
 });
 for(const f of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed']){
   const seed=seeds[f](),code=typeof seed==='function'?'('+seed.toString()+')()':seed.content;
   await p.addInitScript({content:"if(!sessionStorage.getItem('"+f+"')){sessionStorage.setItem('"+f+"','1');"+code+"}"});
 }
 if(customize)await customize(p,log);
 const wait=async sel=>p.locator(sel).first().waitFor({state:'visible',timeout:12000});
 const tap=async sel=>{await p.locator(sel).first().tap({timeout:6500});await p.waitForTimeout(180)};
 const shot=async (name,css,ms=420)=>{
  await p.waitForTimeout(ms);
  await p.evaluate(async css=>{
    await document.fonts.ready;
    await Promise.all([...document.querySelectorAll(css+' img')].map(x=>x.decode().catch(()=>{})));
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  },css);
  if(process.env.STILL){
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await p.waitForTimeout(220);
  }
  const snap=await p.evaluate(css=>({volume:Audio_.novelOutLevels(),music:Audio_.currentBgmKey(),multiplier:Audio_.novelVolume(),text:document.querySelector(css).innerText}),css);
  log.screens.push({name,...snap});
  await p.screenshot({animations:'disabled',path:path.join(out,version+'-'+name+'.png')});
 };
 const home=async()=>{
   await p.goto(url,{waitUntil:'domcontentloaded',timeout:70000});
   await p.waitForSelector('.mhb-start',{timeout:90000});await tap('.mhb-start');await p.waitForSelector('.mh-title-start',{timeout:30000});await tap('.mh-title-start');
   await p.waitForSelector('.mh-home-player',{timeout:30000});
   const notice='[data-xmas-special-home-guide]';
   for(let c=0;c<14;c++){
    await p.waitForTimeout(350);
    if(await p.locator(notice).count()){await p.locator(notice).getByRole('button',{name:'閉じる',exact:true}).first().tap({timeout:4000});break}
    const btn=p.getByRole('button',{name:/^(確認|閉じる|受け取る|OK|とじる|あとで読む|スキップ)$/}).first();
    if(await btn.count()&&await btn.isVisible())await btn.tap({timeout:2000}).catch(()=>{});
   }
   await p.waitForTimeout(690);
 };
 const profile=async()=>{
   await tap('button[aria-label*="プロフィール"]');await wait('[data-profile-door="looks"]');await tap('[data-profile-door="looks"]');
   // ランダムなひとことが後ろに映り込まないよう、画面の「たたむ」で閉じる。
   const fold='button[aria-label="ひとことをたたむ"]';
   if(await p.locator(fold).first().isVisible())await tap(fold);
   await tap('[data-profile-tile="costume"]');await wait(pick);
 };
 const save=(label=version)=>fs.writeFileSync(path.join(out,label+'.json'),JSON.stringify(log,null,1)+'\n');
 return {context,p,version,log,tap,wait,shot,save,home,profile};
};
module.exports={open,browser,W,H,out,pick,chip,cloth};
