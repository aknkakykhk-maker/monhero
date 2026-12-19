// 印を真にした作業ツリーを配って、特別編とフロリエルを撮る(撮るだけ・保存は撮るブラウザの中だけ)
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT='/home/user/monhero';
const seeds=require(ROOT+'/tools/boot/quiet-boot-seed');
const {chromium}=require(ROOT+'/tools/node_modules/playwright');
const OUT=process.argv[2];const PORT=8977;
const SIZES=[[390,844],[320,568],[844,390]];
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.PNG':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.m4a':'audio/mp4'};
const serve=()=>new Promise(r=>{const s=http.createServer((q,res)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});s.listen(PORT,()=>r(s));});
const CASES=[
  {id:'first',save:null,steps:['cover','read','index']},
  {id:'cg-g14',save:{last:6,chapter:5,line:371,thoughts:true},steps:['cover','resume','hide']},
  {id:'cg-g08',save:{last:11,chapter:10,line:272,thoughts:true},steps:['resume']},
  {id:'cleared',save:{last:13,chapter:13,line:0,thoughts:true},steps:['cover','index']},
];
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const server=await serve();const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
  const report=[];
  for(const [W,H] of SIZES) for(const c of CASES){
    const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,200)));
    await page.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
    await page.addInitScript(save=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded','1');const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','🐣');put('mh_onboarded',true);put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);put('mh_masu_migrated',true);
      put('mh_inherited_unique_level_compensation_v1',true);put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_first_battle_done_v1',true);put('mh_rhythm_tutorial_seen_v1',true);
      if(save)put('mh_xmas_special_2026_v1',save);},c.save);
    await page.addInitScript(seeds.eventStorySeed());await page.addInitScript(seeds.updateNoticeSeed());await page.addInitScript(seeds.loginBonusDoneSeed());await page.addInitScript(seeds.oneTimeNoticeSeed());
    const tag=`${W}x${H}-${c.id}`;const shot=async n=>{await page.waitForTimeout(900);await page.screenshot({path:path.join(OUT,`${tag}-${n}.jpg`),type:'jpeg',quality:80});};
    try{
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
      await page.getByRole('button',{name:'TAP TO START'}).click({timeout:90000});
      await page.getByRole('button',{name:'トップ画面へ進む'}).click({timeout:30000});
      await page.getByRole('button',{name:'モンヒロバトル',exact:true}).waitFor({timeout:30000});
      for(let i=0;i<8;i++){const b=page.getByRole('button',{name:/受け取る|閉じる|(?:始|はじ)める|OK/}).first();if(await b.count()===0||!(await b.isVisible().catch(()=>false)))break;await b.dispatchEvent('click').catch(()=>{});await page.waitForTimeout(250);}
      await page.locator('[data-home-xmas-entry]').first().click({timeout:10000});await page.waitForTimeout(1000);
      await page.getByRole('tab',{name:'物語'}).first().click({timeout:5000});await page.waitForTimeout(800);
      const entry=page.getByRole('button',{name:/特別編/}).first();
      if(c.id==='first'){await entry.scrollIntoViewIfNeeded();await shot('0-entry');}
      await entry.click({timeout:8000});
      await page.locator('.fl-cover img').waitFor({timeout:15000});
      await page.waitForFunction(()=>{const i=document.querySelector('.fl-cover img');return i&&i.complete&&i.naturalWidth>0&&document.querySelector('.fl-go');},null,{timeout:20000});
      const coverSrc=await page.evaluate(()=>document.querySelector('.fl-cover img').src.split('/').pop());
      for(const s of c.steps){
        if(s==='cover')await shot('1-cover');
        if(s==='read'){await page.locator('.fl-go').click();await page.waitForTimeout(600);for(let k=0;k<3;k++){await page.locator('.fl-page').click();await page.waitForTimeout(200);}await shot('2-read');await page.getByRole('button',{name:/表紙へ/}).first().click();await page.waitForTimeout(500);}
        if(s==='resume'){await page.locator('.fl-go').click();await page.waitForTimeout(600);await page.waitForFunction(()=>[...document.querySelectorAll('.fl-frame img')].every(i=>i.complete),null,{timeout:15000}).catch(()=>{});await shot('2-cg');}
        if(s==='hide'){await page.getByRole('button',{name:'絵を見る'}).click();await shot('3-hide');await page.locator('.fl-page').click();}
        if(s==='index'){await page.getByRole('button',{name:'お話を選ぶ'}).click();await shot('4-index');const n=await page.locator('.mh-flower .mhg-plate.thin').count();report.push(`${tag}: お話を選ぶ ${n}件`);await page.getByRole('button',{name:/表紙へ/}).first().click();await page.waitForTimeout(300);}
      }
      const wide=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1);
      report.push(`${tag}: 表紙=${coverSrc} はみ出し${wide?'なし':'あり'} エラー${errors.length}${errors.length?' '+errors.join(' | '):''}`);
    }catch(e){report.push(`${tag}: NG ${String(e).split('\n')[0]} エラー${errors.join(' | ')}`);await page.screenshot({path:path.join(OUT,`${tag}-ng.jpg`),type:'jpeg',quality:70}).catch(()=>{});}
    await ctx.close();
  }
  await browser.close();server.close();console.log(report.join('\n'));
})();
