// 特別編を本物の画面で1段落ずつ送り、立ち絵の四角と止め絵を残す。 node walk.js <W> <H> <出力> <話,話,...>
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT='/home/user/monhero';
const seeds=require(ROOT+'/tools/boot/quiet-boot-seed');
const {chromium}=require(ROOT+'/tools/node_modules/playwright');
const [W,H,OUT,EPS]=[+process.argv[2],+process.argv[3],process.argv[4],process.argv[5].split(',').map(Number)];
const SHOT=process.argv[6]!=='noshot';
const CUE=JSON.parse(fs.readFileSync(__dirname+'/cue.json')),SER=JSON.parse(fs.readFileSync(__dirname+'/ser.json'));
const book=JSON.parse(fs.readFileSync(ROOT+'/monster-hero/data/xmas-special-2026.json'));
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.m4a':'audio/mp4','.svg':'image/svg+xml'};
const server=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':T[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  await new Promise(r=>server.listen(0,r));const port=server.address().port;
  const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required']});
  const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=global.pg=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,200)));
  await page.route(u=>u.hostname!=='localhost',r=>/supabase\.co/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:'[]'}):/[Tt]one(\.min)?\.js/.test(r.request().url())?r.fulfill({status:200,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(__dirname+'/tone/package/build/Tone.js')}):r.abort());
  await page.addInitScript(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');
    put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','🐣');for(const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1'])put(k,true);
    put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_bgm_volume',100);put('mh_se_volume',100);put('mh_volume_curve_migrated_v1',true);put('mh_xmas_special_2026_v1',{last:13,chapter:0,line:0,thoughts:true});});
  for(const s of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript(seeds[s]());

  await page.addInitScript(()=>{
    window.__ev=[];window.__t0=0;const C=AudioNode.prototype.connect;const taps=new Map();window.__recs=[];
    AudioNode.prototype.connect=function(d,...a){const r=C.call(this,d,...a);
      if(d instanceof AudioDestinationNode&&!(this.context instanceof OfflineAudioContext)){let t=taps.get(this.context);if(!t){t=this.context.createMediaStreamDestination();taps.set(this.context,t);window.__recs.push(t);}C.call(this,t);}
      return r;};
    const S=AudioBufferSourceNode.prototype.start,P=AudioBufferSourceNode.prototype.stop;
    const now=()=>performance.now();
    AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer&&!(this.context instanceof OfflineAudioContext)){this.__id=window.__ev.length;window.__ev.push({t:now(),k:'start',dur:+this.buffer.duration.toFixed(2),loop:this.loop,at:a[0]||0,ctx:this.context.currentTime,id:this.__id});}return S.apply(this,a);};
    AudioBufferSourceNode.prototype.stop=function(...a){if(this.__id!=null)window.__ev.push({t:now(),k:'stop',id:this.__id,dur:this.buffer&&+this.buffer.duration.toFixed(2)});return P.apply(this,a);};
    window.__recStart=()=>{window.__R=window.__recs.map(r=>{const m=new MediaRecorder(r.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:96000});const ch=[];m.ondataavailable=e=>ch.push(e.data);m.start(1000);return{m,ch};});window.__t0=now();
      window.__recStop=()=>Promise.all(window.__R.map(({m,ch})=>new Promise(r=>{m.onstop=()=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(new Blob(ch));};m.stop();})));};
  });
  await page.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
  await require(ROOT+'/tools/boot/pass-boot').passBoot(page,{timeout:110000});
  await page.locator('[data-home-xmas-entry]').first().waitFor({timeout:40000});
  const clear=async()=>{for(let i=0;i<8;i++){const b=page.getByRole('button',{name:/受け取る|^閉じる$|(?:始|はじ)める|^OK$/}).first();if(!(await b.count())||!(await b.isVisible().catch(()=>false)))break;await b.dispatchEvent('click').catch(()=>{});await page.waitForTimeout(250);}};
  await clear();await page.locator('[data-home-xmas-entry]').first().click({timeout:15000});await page.waitForTimeout(1000);await clear();
  await page.getByRole('tab',{name:'物語'}).first().click({timeout:8000}).catch(()=>{});await page.waitForTimeout(700);
  await page.locator('[data-xmas-special-entry]').click({timeout:15000});
  await page.locator('.fl-go').waitFor({timeout:20000});
  for(const n of EPS){
    await page.getByRole('button',{name:'お話を選ぶ'}).click();await page.waitForTimeout(500);
    await page.evaluate(()=>{const p=document.createElement('i');window.__recStart();});
    await page.locator('.mh-flower .mhg-plate.thin').nth(n-1).click();
    await page.locator('.fl-page').waitFor();
    const rows=book[n-1][1];
    const marks=await page.evaluate(async rows=>{const out=[];for(let i=0;i<rows.length;i++){out.push(performance.now()-window.__t0);await new Promise(r=>setTimeout(r,rows[i]));document.querySelector('.fl-page').click();}return out;},rows.map((r,i)=>{const B=CUE[n],S=SER[n]||[];return B.includes(i)?5000:B.includes(i+1)?3500:S.includes(i)?3500:S.includes(i+1)?1500:40;}));
    await page.waitForTimeout(1500);
    const d=await page.evaluate(async()=>({b:await window.__recStop(),ev:window.__ev.map(e=>({...e,t:e.t-window.__t0})),n:window.__ctxs}));
    d.b.forEach((b,k)=>fs.writeFileSync(`${OUT}/a${n}-${k}.webm`,Buffer.from(b,'base64')));fs.writeFileSync(`${OUT}/a${n}.json`,JSON.stringify({marks,ev:d.ev}));
    console.log('第'+n+'話 録音',(marks.at(-1)/60000).toFixed(1)+'分 音の出来事',d.ev.length,'出口',d.n,'エラー',errors.length);
  }
  await browser.close();server.close();
})().catch(async e=>{try{await global.pg.screenshot({path:OUT+'/ng-'+EPS+'.png'})}catch(_){};console.error(String(e).slice(0,600));process.exit(1)});
