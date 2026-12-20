'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{chromium,webkit}=require('playwright');
const root=process.cwd(),seeds=require(root+'/tools/boot/quiet-boot-seed');
const W=Number(process.env.W||320),H=W===320?568:W===390?844:390;
const out=path.resolve(process.env.OUT||__dirname,String(W)),test=process.env.MODE||'probe';
fs.mkdirSync(out,{recursive:true});
const url=process.env.SMOKE_URL ||'http://127.0.0.1:8911/monster-hero/index.html';
const book=JSON.parse(fs.readFileSync(root+'/monster-hero/data/xmas-special-2026.json','utf8'));
const log={W,H,engine:process.env.WK?'WebKit':'Chromium',test,errors:[],images:{},exceptions:[],play:[],samples:[],screens:[],summary:[]};
const write=()=>fs.writeFileSync(path.join(out,test+'.json'),JSON.stringify(log,null,1));
(async()=>{
 const browser=process.env.WK?await webkit.launch({executablePath:process.env.WK_BIN||undefined}):await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost']});
 log.version=browser.version();
 const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:W,height:H},deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'});
 await context.route(/^https?:\/\/(?!127\.0\.0\.1:|localhost:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));
 if(process.env.TONE_JS){
   const data=fs.readFileSync(process.env.TONE_JS);
   const integrity='sha384-'+require('node:crypto').createHash('sha384').update(data).digest('base64');
   assert.ok(fs.readFileSync(root+'/monster-hero/src/parts/14-audio.jsx','utf8').includes(integrity));
   await context.route('https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js',r=>r.fulfill({status:200,contentType:'application/javascript',headers:{'access-control-allow-origin':'*'},body:data}));
 }
 const p=await context.newPage();
 p.on('pageerror',e=>log.errors.push(e.message.slice(0,180)));
 p.on('response',r=>{const u=new URL(r.url()),key=u.pathname.replace('/monster-hero/','');if(u.hostname!=='localhost'&&u.hostname!=='127.0.0.1')return;
  if(r.status()>=400)log.exceptions.push([r.status(),key]);if(key.includes('xmas-special-2026'))log.images[key]=r.status()});
 await p.addInitScript(()=>{
  if(sessionStorage.getItem('tested'))return;
  sessionStorage.setItem('tested','1');
  const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));put('mh_breeder_name','検査');put('mh_breeder_icon','Mocchi');
  for(const k of ['mh_onboarded','mh_intro_done','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1'])put(k,true);put('mh_inherited_unique_level_compensation_pending_v1',false);
 });
 for(const f of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed']){
   const seed=seeds[f](),code=typeof seed==='function'?'('+seed.toString()+')()':seed.content;
   await p.addInitScript({content:"if(!sessionStorage.getItem('"+f+"')){sessionStorage.setItem('"+f+"','1');"+code+"}"});
 }
 if(process.env.SEED_EPILOGUE){
   await p.addInitScript(lastLine=>{
     if(sessionStorage.getItem('seeded-epilogue'))return;
     sessionStorage.setItem('seeded-epilogue',1);
     localStorage.setItem('mh_xmas_special_2026_v1',JSON.stringify({chapter:12,last:12,line:lastLine,thoughts:true}));
   },book[12][1].length-1)
 }
 const wait=async sel=>p.locator(sel).first().waitFor({state:'visible',timeout:10000});
 const tap=async sel=>{await p.locator(sel).first().tap({timeout:10500});await p.waitForTimeout(120)};
 const button=async(name,scope='.mh-flower')=>{await p.locator(scope).getByRole('button',{name,exact:true}).first().tap({timeout:9000});await p.waitForTimeout(150)};
 const shot=async(name,ms=355)=>{
  await p.waitForTimeout(ms);
  const screen=await p.evaluate(()=>{
    const scope=document.querySelector('.mh-flower')||document.querySelector('[data-xmas-special-home-guide]')||document.querySelector('[data-xmas-special-entry]')?.parentElement||document.body;
    const stats=[...scope.querySelectorAll('button')].map(b=>{const{x,y,width:w,height:h}=b.getBoundingClientRect();return {label:(b.getAttribute('aria-label')||b.innerText).slice(0,42),box:[x,y,w,h].map(Math.round),hit:b.contains(document.elementFromPoint(x+w/2,y+h/2)),off:x<-.5||y<-.5||x+w>innerWidth+.5||y+h>innerHeight+.5}});
    return {t:scope.innerText.slice(0,190),buttons:stats,wide:document.documentElement.scrollWidth>innerWidth,alert:scope.querySelector('[role=alert]')?.innerText,bgm:typeof Audio_==='undefined'?null:Audio_.currentBgmKey()};
  });
  log.screens.push({name,...screen});console.log(name,screen.t.replace(/\s+/g,' ').slice(0,48),screen.bgm);
  await p.screenshot({path:path.join(out,name+'.jpg'),type:'jpeg',quality:89});
 };
 const home=async(first=true)=>{
   await p.goto(url,{waitUntil:'domcontentloaded',timeout:70000});
   await p.waitForSelector('.mhb-start',{timeout:90000});await tap('.mhb-start');await p.waitForSelector('.mh-title-start',{timeout:30000});await tap('.mh-title-start');
   await p.waitForSelector('.mh-home-player',{timeout:30000});
   const notice='[data-xmas-special-home-guide]';
   for(let c=0;c<16;c++){
    await p.waitForTimeout(350);
    if(await p.locator(notice).count())break;
    const b=p.getByRole('button',{name:/^(確認|閉じる|受け取る|OK|とじる|あとで読む|スキップ)$/}).first();
    if(await b.count()&&await b.isVisible())await b.tap({timeout:2500}).catch(()=>{});
    if(!first&&c>=4)break;
   }
   if(await p.locator(notice).count()){
     log.play.push('home-guide');if(!first)throw Error('notice repeated');
     await shot('00-guide');await button('物語へ',notice);
   }else{
     log.play.push('home-tab');await tap('[data-home-xmas-entry]');await p.getByRole('tab',{name:'物語'}).first().tap({timeout:10000});
   }
   await wait('[data-xmas-special-entry]');await p.locator('[data-xmas-special-entry]').scrollIntoViewIfNeeded();
   await shot(first?'01-entry':'09-resume-entry');await tap('[data-xmas-special-entry]');await wait('.fl-go');
   await shot(first?'02-cover':'09-resume-cover');write();
 };
 const bookmark=()=>p.evaluate(async()=>await xmasReadBookmark());
 const current=()=>p.evaluate(()=>{const f=document.querySelector('.fl-paper');return {body:f?.lastChild?.textContent,who:f?.querySelector('b')?.innerText||'',title:document.querySelector('.mh-flower header span')?.innerText}});
 const cover=async()=>{await tap('.mh-flower header button');await wait('.fl-go')};
 const check=async(ch,i)=>{const state=await current();assert.equal(state.body,book[ch][1][i][0]);assert.equal(state.who,book[ch][1][i][1].replace('*',''));};
 try{
  await home();
  log.tone=await p.evaluate(()=>({version:window.Tone?.version||null,state:window.Tone?.getContext().state||null,webAudio:Audio_.isContextRunning()}));console.log('audio',log.tone);
  if(process.env.TONE_JS)assert.equal(log.tone.version,'14.8.49');
  if(test==='probe'){
   await button('お話を選ぶ');await shot('03-index');await tap('.mh-flower header button');await tap('.fl-go');await shot('04-open',1200);await check(0,0);
   await tap('.fl-page');await tap('.fl-page');await tap('.fl-prev');await check(0,1);await button('絵を見る');await shot('05-view');await tap('.fl-page');await check(0,1);await shot('06-text');
   await cover();await shot('07-resume');await tap('.mh-flower header button');await shot('08-event');await home(false);await tap('.fl-go');await check(0,1);
   await shot('10-restored');console.log(await bookmark());
  }else{
   await run({p,fs,path,W,H,book,out,log,write,home,shot,wait,tap,button,bookmark,cover,check,current,test});
  }
 }catch(e){log.errors.push(String(e).slice(0,720));console.log('FAIL',e.message.slice(0,300));await shot(test+'-error').catch(()=>{});process.exitCode=1}
 finally{if(log.issues?.length||log.cueErrors?.length||log.errors.length)process.exitCode=1;write();console.log('finished',log.errors.length,'errors',log.exceptions.length,'http errors',log.exceptions.slice(0,2));await browser.close()}
})();
async function run(api){return require('./'+api.test+'.cjs')(api)}
