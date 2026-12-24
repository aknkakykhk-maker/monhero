// 場面の段落だけを送り、1段落1枚の止め絵を残す。 node shot.js <出力> <話:始-終> ...
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT='/home/user/monhero',seeds=require(ROOT+'/tools/boot/quiet-boot-seed'),{chromium}=require(ROOT+'/tools/node_modules/playwright');
const OUT=process.argv[2],SC=process.argv.slice(3).map(s=>s.split(/[:-]/).map(Number));
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':T[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
 const page=global.pg=await ctx.newPage();let out=0;
 await page.route(u=>u.hostname!=='localhost',r=>{out++;return /supabase\.co/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:'[]'}):r.abort()});
 await page.addInitScript(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');
  put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','🐣');for(const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1'])put(k,true);
  put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_xmas_special_2026_v1',{last:13,chapter:0,line:0,thoughts:true});});
 for(const s of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript(seeds[s]());
 await page.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
 await require(ROOT+'/tools/boot/pass-boot').passBoot(page,{timeout:110000});
 await page.locator('[data-home-xmas-entry]').first().waitFor({timeout:40000});
 const clear=async()=>{for(let i=0;i<8;i++){const x=page.getByRole('button',{name:/受け取る|^閉じる$|(?:始|はじ)める|^OK$/}).first();if(!(await x.count())||!(await x.isVisible().catch(()=>false)))break;await x.dispatchEvent('click').catch(()=>{});await page.waitForTimeout(250);}};
 await clear();await page.locator('[data-home-xmas-entry]').first().click({timeout:15000});await page.waitForTimeout(1000);await clear();
 await page.getByRole('tab',{name:'物語'}).first().click({timeout:8000}).catch(()=>{});await page.waitForTimeout(700);
 await page.locator('[data-xmas-special-entry]').click({timeout:15000});await page.locator('.fl-go').waitFor({timeout:20000});
 const book=JSON.parse(fs.readFileSync(ROOT+'/monster-hero/data/xmas-special-2026.json'));
 for(const [n,a,z] of SC){
  await page.getByRole('button',{name:'お話を選ぶ'}).click();await page.locator('.mh-flower .mhg-plate.thin').nth(n-1).click();await page.locator('.fl-page').waitFor();
  const N=book[n-1][1].length;
  for(let i=0;i<N;i++){
   if(i>=a&&i<=z){const t=await page.evaluate(async()=>{const t0=performance.now();while(performance.now()-t0<6000&&[...document.querySelectorAll('.mh-flower img')].some(x=>!x.complete))await new Promise(r=>setTimeout(r,15));await new Promise(r=>setTimeout(r,120));return [...document.querySelector('.fl-paper').childNodes].filter(x=>x.nodeType===3).map(x=>x.data).join('')});
    if(t.trim()!==book[n-1][1][i][0].trim())console.log('食い違い',n,i,t);
    await page.screenshot({path:`${OUT}/e${n}-${i}.png`});}
   await page.locator('.fl-page').dispatchEvent('click');await page.waitForTimeout(12);
  }
  await page.locator('.fl-go').waitFor({timeout:5000});console.log('第'+n+'話',a,z);
 }
 console.log('外への通信を止めた数',out);await b.close();server.close();
})().catch(async e=>{try{await global.pg.screenshot({path:OUT+'/ng.png'})}catch(_){};console.error(String(e).slice(0,600));process.exit(1)});
