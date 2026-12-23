const AID=process.argv[3];
const fs=require('fs'),path=require('path');const ROOT='/home/user/monhero';const S=__dirname;const W=412,H=844,FPS=30;
const src=fs.readFileSync(ROOT+'/tools/success/monsuc-aid2-browser-check.js','utf8');
const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);return src.slice(i,j)};
const http=require('http');const {chromium}=require(ROOT+'/tools/node_modules/playwright');const {eventStorySeed,quietBootSeed,updateNoticeSeed}=require(ROOT+'/tools/boot/quiet-boot-seed');
const MIME=eval('('+src.match(/const MIME = (\{.*?\});/s)[1]+')');const serve=eval('('+pick('const serve = ','const KEYS').replace('const serve = ','').trim().replace(/;$/,'')+')');
const SEED=eval('('+pick('const SEED = ','const SIZES').replace('const SEED = ','').trim().replace(/;$/,'')+')');
const kv=JSON.parse(fs.readFileSync(S+'/kv-'+process.argv[3]+'.json'));
const runOf=(s)=>({v:1,id:s.id,s,wear:{aid:AID,c:''},scn:'hero',nick:'もちまる',colors:[],from:{base:'Mocchi'},items:[],used:0,phase:'main',out:null,log:[],startAt:Date.now()});
const clip=process.argv[2];const DBG=process.argv[4]==='dbg';
(async()=>{const server=await serve();const port=server.address().port;const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:DBG?1:2.1,hasTouch:true});const page=await ctx.newPage();page.on('pageerror',e=>console.log('ERR',e.message));
 await page.addInitScript(SEED,runOf(clip==='a'?kv.s:kv.u));await page.addInitScript(quietBootSeed());await page.addInitScript(updateNoticeSeed());await page.addInitScript(eventStorySeed());
 await page.route(/^https?:\/\/(?!localhost)/,r=>/\/rest\/v1\//.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:'[]'}):r.abort());
 await page.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'TAP TO START'}).click({timeout:60000});await page.getByRole('button',{name:'トップ画面へ進む'}).click({timeout:30000});await page.locator('[data-home-monhero-success]').waitFor({timeout:30000});
 for(let i=0;i<6;i++){const x=page.getByRole('button',{name:/受け取る|閉じる|(?:始|はじ)める|OK/}).first();if(await x.count()===0||!(await x.isVisible().catch(()=>false)))break;await x.dispatchEvent('click').catch(()=>{});await page.waitForTimeout(250)}
 await page.locator('[data-home-monhero-success]').dispatchEvent('click');await page.waitForSelector('.msx[data-msx-view="home"]',{timeout:30000});await page.waitForTimeout(400);
 const ct=(re)=>page.evaluate(src=>{const r=new RegExp(src);const x=[...document.querySelectorAll('.msx button')].filter(x=>!x.matches('[data-msx-a2-bar]')).find(x=>r.test(x.innerText)&&!x.disabled);if(x)x.click();return!!x},re);
 await ct('続き');for(let i=0;i<30&&!(await page.$('[data-msx-a2-bar]'));i++){await page.waitForTimeout(250);await ct('^(?:次へ|とばす|OK|閉じる)')}
 await page.waitForTimeout(2500);
 // 仮の時計: タイマー・rAF はページの時計、CSS の動きは1コマずつ手で進める
 await page.evaluate(()=>{window.__t=0;window.__an=new WeakMap();window.__step=(ms)=>{window.__t+=ms;for(const a of document.getAnimations()){let o=window.__an.get(a);if(!o){if(a.playState==='finished'||a.playState==='idle')continue;o={t0:window.__t-ms,c0:Number(a.currentTime)||0};window.__an.set(a,o);a.pause()}
   const c=o.c0+(window.__t-o.t0)*(a.playbackRate||1);const end=a.effect&&a.effect.getComputedTiming().endTime;if(Number.isFinite(end)&&c>=end){try{a.finish()}catch(e){a.currentTime=end}window.__an.delete(a)}else a.currentTime=c}};
   const st=document.createElement('style');st.textContent='#tapfx{position:fixed;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;border:4px solid #fff;background:#fff6;box-shadow:0 0 12px #0008;z-index:2147483647;pointer-events:none;display:none}';document.head.appendChild(st);const d=document.createElement('div');d.id='tapfx';document.body.appendChild(d)});
 await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));
 const dir=`${S}/fr-${AID}-${clip}`;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);let n=0;const marks=[];
 const frame=async()=>{await page.clock.runFor(n%3===2?34:33);await page.evaluate(()=>window.__step(1000/30));if(!DBG||n%15===0)await page.screenshot({path:`${dir}/${String(n).padStart(4,'0')}.jpg`,type:'jpeg',quality:DBG?70:95,animations:'allow',caret:'initial'});n++};
 const hold=async(sec)=>{for(let i=0;i<Math.round(sec*FPS);i++)await frame()};
 const tap=async(sel,name)=>{const p=await page.evaluate(s=>{const e=typeof s==='string'?document.querySelector(s):null;if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}},sel);if(!p){console.log('無い',sel);return}
   await page.evaluate(p=>{const d=document.getElementById('tapfx');d.style.display='block';d.style.left=p.x+'px';d.style.top=p.y+'px'},p);marks.push([n/FPS,name]);await hold(.2);await page.evaluate(s=>{document.getElementById('tapfx').style.display='none';document.querySelector(s).click()},sel)};
 const mark=async(sel,name,max)=>{for(let i=0;i<max*FPS;i++){if(await page.$(sel)){marks.push([n/FPS,name]);return true}await frame()}console.log('出ない',sel);return false};
 const tag=(re,id)=>page.evaluate(([src,id])=>{const r=new RegExp(src);const x=[...document.querySelectorAll('.msx button')].filter(x=>!x.matches('[data-msx-a2-bar],[data-msx-aidx-btn]')&&!x.disabled).find(x=>r.test(x.innerText));if(x)x.id=id;return!!x},[re,id]);
 const t0=Date.now();
 if(clip==='a'){await hold(1.1);await tap('[data-msx-a2-bar]','tap');await hold(.9);const x=kv.x;
  if(AID==='sorashido'){await tap(`[data-msx-a2-mon="${x.m[0]}"]`,'tap');await hold(.35);await tap(`[data-msx-a2-day="${x.t}"]`,'tap');await hold(.35);await tap(`[data-msx-a2-stat="${kv.k}"]`,'tap');await hold(.5);await tap(`[data-msx-a2-mon="${x.m[1]}"]`,'tap');await hold(.35);await tap(`[data-msx-a2-day="${x.t}"]`,'tap');await hold(.8);await tap('[data-msx-a2-write]','bet');await hold(1.3)}
  else{await hold(1.2);await tap('[data-msx-a2-help]','bet');await hold(2.3);await tap('[data-msx-a2-close]','tap');await hold(1.2)}}
 else{await hold(.9);await tag('トレーニング','gt');await tap('#gt','tap');await hold(.5);await page.evaluate((k)=>{window.__k=k;const x=[...document.querySelectorAll('.msx .v-tr')].find(x=>new RegExp({life:'ライフ',pow:'ちから',wise:'かしこさ',hit:'命中',eva:'回避',tough:'丈夫さ'}[window.__k]).test(x.innerText));if(x)x.id='gs'},kv.k);await tap('#gs','tap');await hold(1.2);await tag('▶','gg');await tap('#gg','tap');
  await mark('[data-msx-a2-cut]','cut',2);for(let i=0;i<3*FPS&&await page.$('[data-msx-a2-cut]');i++)await frame();marks.push([n/FPS,'act']);await mark('[data-msx-a2-res]','result',14);await hold(3)}
 fs.writeFileSync(`${S}/marks-${AID}-${clip}.json`,JSON.stringify({n,marks}));console.log(clip,n,'コマ',n/FPS,'秒',JSON.stringify(marks),Math.round((Date.now()-t0)/1000)+'秒で撮影');await b.close();server.close()})().catch(e=>{console.log(e);process.exit(1)});
