// 置き手紙のオフライン検証。通信は外へ出さず、画面・画像は手元の配信物、相手は架空。
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '../../../..');
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(root+'/tools/boot/quiet-boot-seed');
const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, finishTalk } = require(root+'/tools/assistant/life-browser-shared');
const walk = fs.readFileSync(root+'/tools/assistant/life-walkthrough.js','utf8');
const MIX = Function(walk.slice(walk.indexOf('const MIX ='), walk.indexOf('const measure =')) + '\n return MIX;')();
const launch = () => require(root+'/tools/node_modules/playwright').chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--disable-background-networking','--disable-sync','--no-first-run','--host-resolver-rules=MAP * ~NOTFOUND']});
const local = async (browser,w=390,h=844,who='daily',options={}) => {
  const context = await browser.newContext({viewport:{width:w,height:h},timezoneId:'Asia/Tokyo',locale:'ja-JP',serviceWorkers:'block',offline:true,deviceScaleFactor:1});
  await context.routeWebSocket('**/*', ws=>ws.close());
  await context.route('**/*', async route=>{
    const url = new URL(route.request().url());
    if(url.origin !== 'https://offline.invalid' || route.request().method()!=='GET'){
      if(/supabase|functions\/v1/.test(url.href))return route.fulfill({status:200,contentType:'application/json',body:'[]'});
      return route.abort();
    }
    const file = path.resolve(root, '.'+decodeURIComponent(url.pathname));
    const mime=MIME[path.extname(file).toLowerCase()];
    if(!file.startsWith(root+'/monster-hero/') || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({status:404,body:'missing'});
    try {return await route.fulfill({path:file,contentType:mime && (mime.startsWith('text')||mime==='application/json'?mime+'; charset=utf-8':mime)})} catch(e) { if(!e.message.includes('closed'))throw e; }
  });
  const page=await context.newPage();
  await page.route('**/Tone.js',r=>r.fulfill({path:root+'/tools/node_modules/tone/build/Tone.js'}));
  page.setDefaultTimeout(4500);
  await page.clock.setFixedTime(new Date(options.date || '2026-12-26T15:00:00+09:00'));
  page.on('pageerror',e=>console.log(w,who,'JSエラー',e.message.slice(0,120)));
  await page.addInitScript(() => {window.__mhSupabaseStubbed=true;localStorage.setItem('mh_assistant_life_ui_v2','true');window.__mhKeepRoomFold=true;});
  for(const init of [quietBootSeed,updateNoticeSeed,oneTimeNoticeSeed]) await page.addInitScript(init());
  await page.addInitScript(seed,{storyIds:STORY_IDS,introKeys:INTRO_KEYS,life:true,intro:who==='first',bondAll:options.bondAll??null});
  return page;
};
const home=async page=>{
  await page.goto('https://offline.invalid/monster-hero/index.html',{waitUntil:'domcontentloaded',timeout:30000});
  await page.getByRole("button",{name:/画面をタップ|TAP TO START|トップ画面へ進む/}).first().click({timeout:35000});
  await toHome(page);
  await finishTalk(page);
  await page.evaluate((m)=>{ const l=ASSISTANT_LIFE_STORE.state.life;ASSISTANT_LIFE_STORE.set({life:{...l,groups:m.groups,solo:m.solo,moods:{atsu:'lonely'},watched:[]}})},MIX);
  await page.waitForTimeout(800);await finishTalk(page);
};
module.exports={local,launch,home,root};
