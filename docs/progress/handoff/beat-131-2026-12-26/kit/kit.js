// 確認用: 公開の印を手元のブラウザの中だけ真にして、クエストの入口まで行く
const http=require('http'),path=require('path'),fs=require('fs');const ROOT='/home/user/monhero';
const seeds=require(ROOT+'/tools/boot/quiet-boot-seed');const pw=require('playwright');
const src=fs.readFileSync(ROOT+'/tools/mode/beat-quest-playthrough.js','utf8');
const INIT=eval('('+src.slice(src.indexOf('const INIT = ')+13,src.indexOf('\n};',src.indexOf('const INIT = '))+2)+')');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.m4a':'audio/mp4','.svg':'image/svg+xml','.woff2':'font/woff2'};
const OV=process.env.OVER||'';const over=f=>{if(!OV)return f;const p=path.join(ROOT,'monster-hero');if(!f.startsWith(p))return f;const g=path.join(OV,f.slice(p.length));return fs.existsSync(g)&&!fs.statSync(g).isDirectory()?g:f;};
exports.open=async({W=390,H=844,state=null,dpr=1,hub=true}={})=>{
 const s=http.createServer((q,r)=>{const f=over(path.join(ROOT,decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(OV||ROOT)&&!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}
  const size=fs.statSync(f).size,rg=/bytes=(\d+)-(\d*)/.exec(q.headers.range||'');const h={'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream','Accept-Ranges':'bytes'};
  if(rg){const a=+rg[1],b=rg[2]?Math.min(+rg[2],size-1):size-1;r.writeHead(206,{...h,'Content-Range':`bytes ${a}-${b}/${size}`,'Content-Length':b-a+1});fs.createReadStream(f,{start:a,end:b}).pipe(r);}
  else{r.writeHead(200,h);fs.createReadStream(f).pipe(r);}});
 await new Promise(r=>s.listen(0,r));const port=s.address().port;
 const br=await pw.chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await br.newContext({viewport:{width:W,height:H},hasTouch:true,isMobile:true,deviceScaleFactor:dpr,serviceWorkers:'block'});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
 await page.route(u=>!/^(localhost|127\.)/.test(u.hostname),r=>/supabase|functions/.test(r.request().url())?r.fulfill({status:200,contentType:'application/json',body:'[]'}):r.abort());
 await page.route(/monster-hero\/.*\.js(\?|$)/,async route=>{const f=over(path.join(ROOT,decodeURIComponent(new URL(route.request().url()).pathname)));if(!fs.existsSync(f))return route.abort();
  let b=fs.readFileSync(f,'utf8');if(process.env.FULL)b=b.replace(/BEAT_QUEST_(AI|PERK|GC)_ON = false/g,'BEAT_QUEST_$1_ON = true');const M=process.env.MAE?b.replace(/RF_BQ = '[^']+'/,"RF_BQ = '.nai'"):b;if(!process.env.FULL&&M===b&&!b.includes('const BEAT_QUEST_RELEASE = false;'))return route.continue();
  await route.fulfill({status:200,contentType:'text/javascript',body:M.replace('const BEAT_QUEST_RELEASE = false;','const BEAT_QUEST_RELEASE = true;')});});
 await page.addInitScript(()=>{window.__mhPtRelease=true;});await page.addInitScript(INIT);
 if(state)await page.addInitScript(st=>{if(sessionStorage.getItem('mh_pt_state'))return;for(const[k,v]of Object.entries(st))localStorage.setItem(k,v);sessionStorage.setItem('mh_pt_state','1');},state);
 for(const k of['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await page.addInitScript(seeds[k]());
 const ev=(f,a)=>page.evaluate(f,a);
 const click=x=>ev(x=>{const b=[...document.querySelectorAll(x)].find(e=>(e.offsetParent||e.getClientRects().length)&&!e.disabled);if(!b)return false;b.click();return true;},x);
 const clickText=(t,w='')=>ev(([t,w])=>{const rx=new RegExp(t),r=w?document.querySelector(w):document;const b=r&&[...r.querySelectorAll('button')].find(x=>(x.offsetParent||x.getClientRects().length)&&!x.disabled&&rx.test((x.innerText||x.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim()));if(!b)return false;b.click();return true;},[t,w]);
 await page.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded',timeout:90000});
 const wait=async(f,n=100,ms=200,a)=>{for(let i=0;i<n;i++){const v=await ev(f,a).catch(()=>null);if(v)return v;await page.waitForTimeout(ms);}return null;};
 for(let i=0;i<150;i++){if(await page.locator('main.mh-home-scene').count())break;await page.getByRole('button',{name:/TAP TO START|トップ画面へ進む/}).first().click({timeout:800}).catch(()=>{});await page.waitForTimeout(300);}
 for(let i=0;i<8;i++){if(!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|次へ|とじる|今は見ない|(?:分|わ)かった！?)$')))break;await page.waitForTimeout(300);}
 if(hub){await ev(()=>document.querySelector('[data-home-fac="rhythm"]')?.click());await wait(()=>!!document.querySelector('[data-rhythm-mode-hub]'));await page.waitForTimeout(500);}
 return{page,ev,click,clickText,wait,errors,close:async()=>{await br.close();s.close();}};
};
