// 入口からビートクエストへ入り、1戦目が始まるまで。MODE=fast(次々に押す) / read(1枚ずつ読んで押す)。VIDEO=<フォルダ> で動画
const http=require('http'),path=require('path'),fs=require('fs');const ROOT=process.env.ROOT;const seeds=require(ROOT+'/tools/boot/quiet-boot-seed');
const W=+process.env.W||844,H=+process.env.H||390,PORT=+process.env.PORT,MODE=process.env.MODE||'read',VIDEO=process.env.VIDEO||'';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.PNG':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.m4a':'audio/mp4'};
(async()=>{
 http.createServer((q,res)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);}).listen(PORT);
 const {chromium}=require('playwright');const browser=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const ctx=await browser.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',...(VIDEO?{recordVideo:{dir:VIDEO,size:{width:W,height:H}}}:{})});
 const page=await ctx.newPage();const born=Date.now();page.on('pageerror',e=>console.log('エラー',String(e).slice(0,200)));
 await page.route(/supabase\.co|functions\/v1/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
 await page.addInitScript(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));put('mh_breeder_name','みんと');put('mh_breeder_icon','Mocchi');for(const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1'])put(k,true);put('mh_inherited_unique_level_compensation_pending_v1',false);localStorage.setItem('mh_beat_quest_preview_proto','1');});
 for(const s of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript(seeds[s]());
 const until=async(fn,n=100)=>{for(let i=0;i<n;i++){if(await page.evaluate(fn))return true;await page.waitForTimeout(100);}return false;};
 await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
 for(let i=0;i<120&&!(await page.locator('.mh-home-player').count());i++){await page.getByRole('button',{name:/TAP TO START|トップ画面へ進む/}).first().click({timeout:500}).catch(()=>{});await page.waitForTimeout(200);}
 for(let i=0;i<10;i++){const hit=await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.offsetParent&&/^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test((x.innerText||'').trim()));if(b)b.click();return !!b;});if(!hit)break;await page.waitForTimeout(250);}
 await page.evaluate(()=>document.querySelector('[data-home-fac="rhythm"]')?.click());await until(()=>!!document.querySelector('[data-rhythm-mode-hub]'));await page.waitForTimeout(800);
 await page.evaluate(()=>document.querySelector('[data-rhythm-mode-hub]')?.click());
 const t0=Date.now();let taps=0,dead=0;const marks=[],pages=[];const tap=async(sel,nth)=>{const l=page.locator(sel);const b=await (nth==='last'?l.last():l.first()).boundingBox();if(!b)return;taps++;await page.mouse.click(b.x+b.width/2,b.y+b.height/2);};
 const at=()=>page.evaluate(()=>{const q=s=>document.querySelector(s);if(q('[data-beat-quest-opening]'))return {k:'opening',t:''};const L=q('[data-beat-quest-look]');if(L)return {k:'look-'+L.getAttribute('data-beat-quest-look'),t:''};const e=q('[data-event-story]');if(e){const m=/(\d+)\s*\/\s*(\d+)/.exec(e.innerText)||[];const t=[...e.querySelectorAll('[data-story-banner],[data-story-sheet]')].map(x=>x.innerText).join('').replace(/スキップ|次へ|\d+ ?\/ ?\d+|\s|ビートクエスト第.*?～.*?～/g,'');return {k:'story',id:e.getAttribute('data-event-story'),p:+m[1]||0,t};}if(q('[data-beat-quest-starter]'))return {k:'pick',t:''};if(typeof BEAT_QUEST_STORE!=='undefined'&&BEAT_QUEST_STORE.get().battle)return {k:'battle',t:''};return {k:'',t:''};});
 let last='';const slow=MODE==='read';let phase=t0;const need=t=>slow?Math.max(900,500+t.length*75):60;
 for(let g=0;g<2000;g++){const a=await at();if(!a.k){await page.waitForTimeout(60);continue;}if(a.k==='battle'){marks.push(['1戦目',Date.now()-t0]);break;}
  const key=a.k+(a.id||'')+(a.p||'');if(key!==last){last=key;marks.push([key,Date.now()-t0]);if(a.k==='story')pages.push(a.t.length);
   if(a.k==='opening'){await page.waitForTimeout(slow?0:300);if(!slow)await tap('[data-beat-quest-opening] button');else{await until(()=>!document.querySelector('[data-beat-quest-opening]')||document.querySelector('[data-beat-quest-opening]').getAttribute('data-beat-quest-opening')==='end',200);await page.waitForTimeout(1500);if(await page.locator('[data-beat-quest-opening]').count())await tap('[data-beat-quest-opening]');}continue;}
   if(a.k==='story')await page.waitForTimeout(need(a.t));}
  if(a.k==='story'){const was=key;await tap('[data-event-story] [data-story-buttons] button','last');await page.waitForTimeout(120);const n=await at();if(n.k+(n.id||'')+(n.p||'')===was){dead++;await page.waitForTimeout(slow?350:120);}continue;}
  if(a.k==='pick'){await page.waitForTimeout(slow?5000:900);await tap('[data-beat-quest-starter-card="Tiger"]');await page.waitForTimeout(slow?900:120);await tap('[data-beat-quest-starter-go]');await page.waitForTimeout(400);continue;}
  if(a.k.startsWith('look')){await page.waitForTimeout(slow?3500:900);const s=a.k==='look-name'?'[data-beat-quest-look-ok]':'[data-beat-quest-look-ok]';await tap(s,'last');await page.waitForTimeout(400);continue;}
  await page.waitForTimeout(100);}
 const end=Date.now()-t0;await page.waitForTimeout(slow?5000:300);if(VIDEO)await page.screenshot({path:VIDEO+'/end.png'});await ctx.close();
 console.log(JSON.stringify({mode:MODE,W,H,秒:Math.round(end/100)/10,タップ:taps,効かなかった押し:dead,お話の枚数:pages.length,字:pages.reduce((a,b)=>a+b,0),頭:(t0-born)/1000,区切り:marks.filter(([k])=>!/story/.test(k)||/1$/.test(k)&&!/\d1$/.test(k)).map(([k,v])=>k+' '+(v/1000).toFixed(1))}));
 if(VIDEO)fs.writeFileSync(VIDEO+'/meta.json',JSON.stringify({head:(t0-born)/1000,len:end/1000+5}));await browser.close();process.exit(0);
})().catch(e=>{console.log('ERR',e);process.exit(1);});
