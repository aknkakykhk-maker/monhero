// 場面の段落だけを送り、1段落1枚の止め絵を残す。 node shot.js <出力> <話:始-終> ...
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT='/home/user/monhero',seeds=require(ROOT+'/tools/boot/quiet-boot-seed'),{chromium}=require(ROOT+'/tools/node_modules/playwright');
const OUT=process.argv[2],SC=process.argv.slice(3).map(s=>{const [n,...p]=s.split(':');return [+n,p.map(x=>x.split('-').map(Number))]});const TONE=ROOT+'/tools/node_modules/tone/build/Tone.js';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const server=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':T[path.extname(f).toLowerCase()]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required']});
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
 const page=global.pg=await ctx.newPage();let out=0;
 await page.route(u=>u.hostname!=='localhost',r=>{out++;return /supabase\.co/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:'[]'}):/[Tt]one(\.min)?\.js/.test(r.request().url())?r.fulfill({status:200,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:fs.readFileSync(TONE)}):r.abort()});
 await page.addInitScript(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');
  put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','🐣');for(const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1'])put(k,true);
  put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_bgm_volume',100);put('mh_se_volume',100);put('mh_volume_curve_migrated_v1',true);put('mh_xmas_special_2026_v1',{last:13,chapter:0,line:0,thoughts:true});});
 for(const s of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript(seeds[s]());
 await page.addInitScript(()=>{const C=AudioNode.prototype.connect,taps=new Map();window.__recs=[];
  AudioNode.prototype.connect=function(d,...a){const r=C.call(this,d,...a);if(d instanceof AudioDestinationNode&&!(this.context instanceof OfflineAudioContext)){let t=taps.get(this.context);if(!t){t=this.context.createMediaStreamDestination();taps.set(this.context,t);window.__recs.push(t);}C.call(this,t);}return r;};
  window.__go=()=>{window.__R=window.__recs.map(r=>{const m=new MediaRecorder(r.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000}),ch=[];m.ondataavailable=e=>ch.push(e.data);m.start(500);return{m,ch};});window.__t0=performance.now();};
  window.__end=()=>Promise.all(window.__R.map(({m,ch})=>new Promise(r=>{m.onstop=()=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(new Blob(ch));};m.stop();})));});
 await page.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
 await require(ROOT+'/tools/boot/pass-boot').passBoot(page,{timeout:110000});
 await page.locator('[data-home-xmas-entry]').first().waitFor({timeout:40000});
 const clear=async()=>{for(let i=0;i<8;i++){const x=page.getByRole('button',{name:/受け取る|^閉じる$|(?:始|はじ)める|^OK$/}).first();if(!(await x.count())||!(await x.isVisible().catch(()=>false)))break;await x.dispatchEvent('click').catch(()=>{});await page.waitForTimeout(250);}};
 await clear();await page.locator('[data-home-xmas-entry]').first().click({timeout:15000});await page.waitForTimeout(1000);await clear();
 await page.getByRole('tab',{name:'物語'}).first().click({timeout:8000}).catch(()=>{});await page.waitForTimeout(700);
 await page.locator('[data-xmas-special-entry]').click({timeout:15000});await page.locator('.fl-go').waitFor({timeout:20000});
 const book=JSON.parse(fs.readFileSync(ROOT+'/monster-hero/data/xmas-special-2026.json'));
 for(const [n,parts] of SC){
  await page.getByRole('button',{name:'お話を選ぶ'}).click();await page.locator('.mh-flower .mhg-plate.thin').nth(n-1).click();await page.locator('.fl-page').waitFor();
  const rows=book[n-1][1];
  const log=await page.evaluate(async({rows,parts,dur})=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),log=[];let on=false;
   for(let i=0;i<rows;i++){
    if(!on&&i===parts[0][0]){await w(1500);window.__go();on=true;}
    const slow=parts.some(([a,z])=>i>=a&&i<=z),t=on?(performance.now()-window.__t0)/1000:0;
    if(slow){await w(dur[i]);const v=Audio_.novelOutLevels();log.push([i,+t.toFixed(1),Audio_.currentBgmKey(),+(20*Math.log10(v.node.bgm/v.want.bgm||1e-6)).toFixed(1)]);}else await w(20);
    if(i===parts.at(-1)[1])break;
    document.querySelector('.fl-page').click();}
   return log;},{rows:rows.length,parts,dur:rows.map(r=>(.11*r[0].length+.5)*1000)});
  const d=await page.evaluate(()=>window.__end());d.forEach((x,k)=>fs.writeFileSync(`${OUT}/r${n}-${k}.webm`,Buffer.from(x,'base64')));
  fs.writeFileSync(`${OUT}/r${n}.json`,JSON.stringify(log));console.log('第'+n+'話',log.map(x=>x.join(' ')).join(' | '));
 }
 console.log('外への通信を止めた数',out);await b.close();server.close();
})().catch(async e=>{try{await global.pg.screenshot({path:OUT+'/ng.png'})}catch(_){};console.error(String(e).slice(0,600));process.exit(1)});
