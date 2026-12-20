'use strict';
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 const data=[];
 try{
 for(const date of ['2026-11-28T10:05:00+09:00','2026-12-20T17:35:00+09:00']){
  const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,timezoneId:'Asia/Tokyo',locale:'ja-JP',serviceWorkers:'block'});
  await p.route(/^https?:\/\/(?!127\.0\.0\.1:)/,r=>r.fulfill({contentType:'application/json',body:'[]'}));
  // TRACE は検査中の応答だけ。元の例外処理に記録を挟み、戻り値はそのままにする。
  if(process.env.TRACE)await p.route(/\/game-system\.compiled\.js(?:\?|$)/,async r=>{
    const res=await r.fetch(),original=await res.text();
    const patched=original.replace(/(return typeof (rhythmDungeon(?:Story)?Open) [^;]+;\s*\} catch \(_\) \{)/g,
      (_,match,name)=>match+"\n      (window.__early || (window.__early = [])).push(['"+name+"',String(_)]);");
    if(patched===original)throw new Error('版が違います');
    await r.fulfill({response:res,body:patched});
  });
  await p.clock.setFixedTime(new Date(date));
  await p.goto('http://127.0.0.1:8911/monster-hero/index.html',{waitUntil:'domcontentloaded',timeout:80000});
  await p.waitForSelector('.mhb-start',{timeout:80000});
  const result=await p.evaluate(()=>{
    const id='update_notice_rhythm_dungeon_v1',item=CHANGELOG.find(e=>e.assistantNotice?.id===id),match=x=>x.id===id;
    const live=ASSISTANT_UPDATE_NOTICES.find(match);
    const missing=CHANGELOG.filter(e=>e.date>='2026-11-26'&&e.dev!==true&&e.releaseFlag&&releasedForPlayers(e)&&!CHANGELOG_ENTRIES.some(a=>a.title===e.title)&&changelogVisibleNow(e,Date.now())).map(e=>({title:e.title,flag:e.releaseFlag})).slice(0,40);
    return {trace:[...new Set((window.__early||[]).map(x=>x.join(" ")))],time:new Date().toISOString(),public:RELEASE_FLAGS.rhythmDungeon,releaseNow:releasedForPlayers(item),inSource:!!item,enabled:live?.enabled,openNow:updateNoticeOpenNow(live,Date.now()),playerVisible:changelogForPlayers(item,Date.now()),hiddenAtBoot:HIDDEN_UPDATE_NOTICE_IDS.has(id),inNews:CHANGELOG_ENTRIES.some(e=>e.assistantNotice?.id===id),inAnnouncements:availableUpdateNotices().some(match),missing};
  });
  console.log(date,JSON.stringify(result).slice(0,380));data.push(result);await p.context().close();
 }
 fs.writeFileSync(path.join(process.env.OUT||__dirname,process.env.TRACE?'trace-status.json':'notice-status.json'),JSON.stringify(data,null,1)+'\n');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
