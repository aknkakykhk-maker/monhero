// 特別編を本物の画面で1段落ずつ送り、立ち絵の四角と止め絵を残す。 node walk.js <W> <H> <出力> <話,話,...>
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT='/home/user/monhero';
const seeds=require(ROOT+'/tools/boot/quiet-boot-seed');
const {chromium}=require(ROOT+'/tools/node_modules/playwright');
const [W,H,OUT,EPS]=[+process.argv[2],+process.argv[3],process.argv[4],process.argv[5].split(',').map(Number)];
const SHOT=process.argv[6]!=='noshot';
const book=JSON.parse(fs.readFileSync(ROOT+'/monster-hero/data/xmas-special-2026.json'));
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.m4a':'audio/mp4','.svg':'image/svg+xml'};
const server=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':T[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  await new Promise(r=>server.listen(0,r));const port=server.address().port;
  const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=global.pg=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,200)));
  await page.route(u=>u.hostname!=='localhost',r=>/supabase\.co/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:'[]'}):r.abort());
  await page.addInitScript(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');
    put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','🐣');for(const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1'])put(k,true);
    put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_xmas_special_2026_v1',{last:13,chapter:0,line:0,thoughts:true});});
  for(const s of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript(seeds[s]());
  await page.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
  await require(ROOT+'/tools/boot/pass-boot').passBoot(page,{timeout:110000});
  await page.locator('[data-home-xmas-entry]').first().waitFor({timeout:40000});
  const clear=async()=>{for(let i=0;i<8;i++){const b=page.getByRole('button',{name:/受け取る|^閉じる$|(?:始|はじ)める|^OK$/}).first();if(!(await b.count())||!(await b.isVisible().catch(()=>false)))break;await b.dispatchEvent('click').catch(()=>{});await page.waitForTimeout(250);}};
  await clear();await page.locator('[data-home-xmas-entry]').first().click({timeout:15000});await page.waitForTimeout(1000);await clear();
  await page.getByRole('tab',{name:'物語'}).first().click({timeout:8000}).catch(()=>{});await page.waitForTimeout(700);
  await page.locator('[data-xmas-special-entry]').click({timeout:15000});
  await page.locator('.fl-go').waitFor({timeout:20000});
  for(const n of EPS){
    await page.getByRole('button',{name:'お話を選ぶ'}).click();
    await page.locator('.mh-flower .mhg-plate.thin').nth(n-1).click();
    await page.locator('.fl-page').waitFor();
    const rows=book[n-1][1],rec=[];
    for(let i=0;i<rows.length;i++){
      const d=await page.evaluate(async()=>{
        const imgs=()=>[...document.querySelectorAll('.mh-flower img')].filter(x=>x.getBoundingClientRect().width>0||x.src);
        const t0=performance.now();while(performance.now()-t0<6000&&imgs().some(x=>!x.complete))await new Promise(r=>setTimeout(r,15));
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const R=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.width,b.height].map(v=>Math.round(v*10)/10)};
        const st=document.querySelector('.fl-guest-stage'),paper=document.querySelector('.fl-paper'),bg=document.querySelector('.fl-story-bg');
        const f=s=>s?decodeURIComponent(new URL(s,location.href).pathname).replace(/^\/monster-hero\//,''):null;
        const cg=document.querySelector('.fl-frame>img:not(.fl-story-bg)');const ins=document.querySelector('.fl-insert-sheet');
        return {name:paper?.querySelector('b')?.textContent||'',text:[...paper.childNodes].filter(x=>x.nodeType===3).map(x=>x.data).join(''),paper:R(paper),bg:f(bg?.src),
          stage:st?{...st.dataset,r:R(st)}:null,cg:cg?f(cg.src):null,cgR:cg?R(cg):null,insert:ins&&ins.style.display!=='none'?f(ins.querySelector('img').src):null,
          figs:[...document.querySelectorAll('.fl-seat')].map(s=>({cls:s.className.replace('fl-seat ',''),guest:s.dataset.xmasGuest||null,ground:s.dataset.ground,src:f(s.querySelector('.fl-figure img')?.src),r:R(s.querySelector('.fl-figure'))}))};
      });
      rec.push({i,...d});
      if(SHOT)await page.screenshot({path:`${OUT}/e${n}-${String(i).padStart(3,'0')}.jpg`,type:'jpeg',quality:72});
      await page.locator('.fl-page').dispatchEvent('click');
      await page.waitForTimeout(12);
    }
    fs.writeFileSync(`${OUT}/e${n}.json`,JSON.stringify(rec));
    const bad=rec.filter(r=>r.text.trim()!==rows[r.i][0].trim());
    console.log(`第${n}話 ${rec.length}段落 本文の食い違い${bad.length} エラー${errors.length}`,bad.slice(0,2).map(b=>b.i));
    await page.locator('.fl-go').waitFor({timeout:5000});
  }
  await browser.close();server.close();
})().catch(async e=>{try{await global.pg.screenshot({path:OUT+'/ng-'+EPS+'.png'})}catch(_){};console.error(String(e).slice(0,600));process.exit(1)});
