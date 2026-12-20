'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=process.cwd();
const sh=require(root+'/tools/assistant/life-browser-shared.js'),q=require(root+'/tools/boot/quiet-boot-seed');
const base=process.env.LIFE_BASE||'http://127.0.0.1:8912/';
const ids=['mua','kiki','momosuke','dra','atsu','sorashido','erubin','kyuko'];
const browser=async()=>process.env.WK?webkit.launch({executablePath:process.env.WK_BIN}):chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--disable-dev-shm-usage','--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
const size=w=>({width:w,height:({320:568,390:844,844:390,667:375,375:667})[w]});
const boot=async(b,{w=320,h=size(w).height,stamp='2026-12-20T15:00:00+09:00',out=process.env.OUT||__dirname,prepare,first=false,old=false}={})=>{
 const dir=path.resolve(out);fs.mkdirSync(dir,{recursive:true});
 const context=await b.newContext({hasTouch:true,isMobile:true,viewport:{width:w,height:h},deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:'block'});
 const p=await context.newPage(),log={engine:b.version(),width:w,height:h,stamp,first,old,errors:[],responses:[],closed:[],steps:[],shots:[]};
 await p.route(/^https?:\/\/(?!localhost:|127\.0\.0\.1:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));
 p.on('pageerror',e=>{log.errors.push(e.message.slice(0,252));console.log('例外',e.message.slice(0,128))});
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))log.responses.push([r.status(),new URL(r.url()).pathname])});
 await p.clock.setFixedTime(new Date(stamp));
 // 初回の案内や自動保存で実際のアカウントを使わない。ゲームが決めた公開条件とUIの既定を保つ。
 const seed=sh.seed.toString().replace(/^  \{ const t = setInterval\(.*RELEASE_FLAGS\.assistantLife.*$/m,'');
 assert(!seed.includes('RELEASE_FLAGS.assistantLife'));
 const data={storyIds:sh.STORY_IDS,introKeys:sh.INTRO_KEYS,life:true,intro:first,bondAll:null};
 await p.addInitScript({content:`window.__mhSupabaseStubbed=true;window.__mhKeepRoomFold=true;window.__mhLifeUiNoSeed=true;
 ${q.quietBootSeed().content}
 ${q.updateNoticeSeed().content}
 (${q.loginBonusDoneSeed().toString()})();
 ${old?"localStorage.setItem('mh_assistant_life_ui_v2','false');localStorage.setItem('mh_assistant_life_ui_v2_default_v1','true');":""}
 (${seed})(${JSON.stringify(data)});`});
 const guide=p.locator('[data-xmas-special-home-guide]');
 await p.addLocatorHandler(guide,async()=>{log.closed.push('xmas');await guide.getByRole('button',{name:'閉じる',exact:true}).click({timeout:6500})});
 if(prepare)await prepare(p,log);
 const wait=async(sel,timeout=12000)=>p.locator(sel).first().waitFor({state:'visible',timeout});
 const tap=async(sel,delay=300)=>{
  const l=typeof sel==='string'?p.locator(sel).first():sel;
  if(!process.env.WK)await l.tap({timeout:17000});
  else {
   await l.waitFor({state:'visible',timeout:8000});
   if(await guide.isVisible()){
     // WebKit は手で位置を測って押す。閉じる操作と自動処理を二重に実行しない。
     await p.removeLocatorHandler(guide);
     log.closed.push('xmas');
     await guide.getByRole('button',{name:'閉じる',exact:true}).click({timeout:6500});await p.waitForTimeout(340);
   }
   await l.scrollIntoViewIfNeeded({timeout:6000});
   const pos=await l.evaluate(async(e)=>{
     const b0=e.getBoundingClientRect();
     const needsScroll=!e.contains(document.elementFromPoint(b0.x+b0.width/2,b0.y+b0.height/2));
     if(needsScroll)e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
     const b=e.getBoundingClientRect();
     for(const rx of [.5,.25,.75])for(const ry of [.5,.25,.75,.11,.89]){
       const x=b.x+rx*b.width,y=b.y+ry*b.height;
       if(e.contains(document.elementFromPoint(x,y)))return {x,y,rx,ry,needsScroll,oldY:b0.y,what:Object.keys(e.dataset)};
     }
     throw Error('Cannot reach '+e.innerText.slice(0,42));
   });
   (log.touches??=[]).push(pos);
   await p.touchscreen.tap(pos.x,pos.y);
  }
  await p.waitForTimeout(delay);
  log.steps.push(typeof sel==='string'?sel:String(sel));
 };
 const snapshot=async(name)=>{
  await p.waitForTimeout(320);
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(im=>im.offsetWidth).map(im=>im.decode().catch(()=>{})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  const state=await p.evaluate(()=>{
    const showing=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
    const bounds=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round)};
    const hit=e=>{const r=e.getBoundingClientRect(),el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!el&&e.contains(el)};
    const life=document.querySelector('[data-assistant-life-screen]')||document;
    const actions=[...life.querySelectorAll('button,[role=button],[role=tab],a[href]')].filter(showing).map(el=>({name:(el.innerText||el.getAttribute('aria-label')||'').replace(/\s+/g,' ').slice(0,74),data:Object.entries(el.dataset).map(([k,v])=>k.replace('assistantLife','')+(v?'='+v:'')).join(' '),rect:bounds(el),hit:hit(el),disabled:el.disabled||false}));
    const root=life===document?document.body:life;
    return {vw:innerWidth,vh:innerHeight,scroll:document.documentElement.scrollWidth,actions,text:root.innerText?.replace(/\n+/g,' ').slice(0,520),images:[...root.querySelectorAll('img')].filter(e=>showing(e)&&e.complete&&e.naturalWidth===0).map(e=>e.getAttribute('src')?.slice(0,96))};
  });
  if(name){await p.screenshot({path:path.join(dir,name+'.png')});log.shots.push({name,...state});}
  return state;
 };
 const save=(name='session')=>fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(log,null,1)+'\n');
 const start=async()=>{
  await p.goto(base+'monster-hero/index.html',{waitUntil:'domcontentloaded',timeout:70000});
  await sh.toHome(p);await sh.waitFaces(p);await sh.finishTalk(p);
  log.flags=await p.evaluate(()=>({life:RELEASE_FLAGS.assistantLife,peer:RELEASE_FLAGS.assistantPeer,setting:localStorage.getItem('mh_assistant_life_ui_v2'),day:new Date().toISOString()}));
  assert.equal(log.flags.life,true);assert.equal(log.flags.peer,true);
  await tap('[data-home-assistant-life]',460);await wait('[data-assistant-life-screen]');
  await p.locator('[data-assistant-life-intro]').waitFor({state:'detached',timeout:12000});
 };
 const close=()=>context.close();
 return {p,context,log,dir,start,wait,tap,snapshot,save,close};
};
module.exports={boot,browser,ids,size};
