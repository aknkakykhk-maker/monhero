// 使い方: node leak.js <入口の選び方(css)> [--loops 2] [--snap 1] [--reduce] [--seed k=v]
const ROOT=process.env.ROOT||'/home/user/monhero';const path=require('path'),fs=require('fs');
const { passTitle, waitTitle } = require(ROOT+'/tools/boot/pass-boot');
const { chromium }=require(ROOT+'/tools/node_modules/playwright');
const { createFakeSupabase } = require(ROOT+'/tools/playbot/lib/fake-supabase.js');
const { eventStorySeed } = require(ROOT+'/tools/boot/quiet-boot-seed');
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i>=0?process.argv[i+1]:d};
const SEL=process.argv[2],LOOPS=+arg('loops',2),RED=process.argv.includes('--reduce');
const src=fs.readFileSync(ROOT+'/tools/mode/rhythm-leave-leak-check.js','utf8');
const mime=eval(src.match(/const mime = (.*);/)[1]);
const seedBody=src.match(/await context\.addInitScript\(\(\) => \{([\s\S]*?)\n    \}\);/)[1];
const play=require('./play.js');const snapPaths=require('./snap.js');
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required','--js-flags=--expose-gc']});
 const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:+arg('dsf',1),hasTouch:true,isMobile:true,reducedMotion:RED?'reduce':'no-preference'});
 const sb=createFakeSupabase();
 await ctx.route('**/*',r=>{const u=r.request().url(),m=u.match(/^https:\/\/sky\.test\/(.*)$/);if(m){const f=path.join(ROOT,decodeURIComponent(m[1].split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});let body=fs.readFileSync(f);if(arg('mut')&&/\.js$/.test(f)&&/game-system/.test(f)){const [A,B]=arg('mut').split('=>>');let t=body.toString();if(t.includes(A)){t=t.split(A).join(B);body=t;console.log('差し替えた',path.basename(f))}}return r.fulfill({status:200,body,headers:{'content-type':mime(f)}})}if(/supabase\.co/.test(u))return sb.handle(r);return r.abort()});
 await ctx.addInitScript(new Function(seedBody));
 if(process.argv.includes('--gear'))await ctx.addInitScript(bag=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));for(const [k,v] of Object.entries(bag))put(k,v);put('mh_beat_quest_open_wield_v3',{Mocchi:['a5',null,null,null],Tiger:['a6',null,null,null],Suezo:['a1',null,null,null]});put('mh_beat_quest_open_party_v2',{members:['Mocchi','Tiger','Suezo'].map(sp=>({sp,exp:900}))})},require(ROOT+'/tools/mode/beat-quest-wear-inject').bag('Mocchi=cursed_mask:L+heal_flower:U+kiki_ribbon_r:R;Tiger=traveler_scarf:U+ribbon:N+star_brooch:R;Suezo=wood_shield:N+heal_flower:U+mu_horn:L'));if(arg('seed'))await ctx.addInitScript(s=>{for(const [k,v] of Object.entries(s))localStorage.setItem(k,JSON.stringify(v))},JSON.parse(arg('seed')));
 await ctx.addInitScript(eventStorySeed());await ctx.addInitScript(()=>{window.__mhTestHooks=window.__mhTestHooks||{};window.__mhBeatQuestSkipOpening=true});await ctx.addInitScript(require(ROOT+'/tools/boot/quiet-boot-seed').beatQuestTutorialAllSeed());
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('ERR',String(e).slice(0,200)));
 const cdp=await ctx.newCDPSession(p);
 const click=re=>p.evaluate(q=>{const b=[...document.querySelectorAll('button,summary')].find(x=>x.offsetParent&&!x.disabled&&new RegExp(q).test((x.innerText||x.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim()));if(b)b.click();return !!b},re).catch(()=>false);
 const close=async n=>{for(let i=0;i<n;i++){if(!(await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる|とじる|はじめる)$')))break;await p.waitForTimeout(400)}};
 const atHome=()=>p.evaluate(t=>!!document.querySelector('main.mh-home-scene')&&!(t&&document.querySelector(t)),arg('there')||null);
 const count=async tag=>{for(let i=0;i<3;i++){await cdp.send('HeapProfiler.collectGarbage');await p.waitForTimeout(250)}
  const dc=await cdp.send('Memory.getDOMCounters');const live=await p.evaluate(()=>{let n=0;const w=document.createTreeWalker(document,NodeFilter.SHOW_ALL);while(w.nextNode())n++;return n});
  await cdp.send('DOM.enable');const {detachedNodes:D}=await cdp.send('DOM.getDetachedDomNodes');await cdp.send('DOM.disable');
  const size=n=>1+(n.children||[]).reduce((a,c)=>a+size(c),0)+(Number(n.childNodeCount)>0&&!(n.children||[]).length?Number(n.childNodeCount):0);
  const at=n=>{const o={};for(let i=0;i<(n.attributes||[]).length;i+=2)o[n.attributes[i]]=n.attributes[i+1];return o};const kinds={};D.forEach(d=>{const a=at(d.treeNode);const k=d.treeNode.nodeName+' '+(a.src?a.src.slice(0,60).replace(/[^/]*$/,''):(a.class||'').slice(0,40));kinds[k]=(kinds[k]||0)+size(d.treeNode)});
  const cv=D.map(d=>d.treeNode).filter(n=>n.nodeName==='CANVAS').map(n=>{const a=at(n);return (+a.width||300)*(+a.height||150)*4});if(cv.length)console.log('      板 '+cv.length+'枚 '+(cv.reduce((a,x)=>a+x,0)/1e6).toFixed(1)+'MB(大きい順 '+cv.sort((a,b)=>b-a).slice(0,6).map(x=>(x/1e6).toFixed(1)).join('/')+')');const was=count.was||{};const diff=Object.keys(kinds).filter(k=>kinds[k]!==(was[k]||0)).map(k=>k+' '+(was[k]||0)+'→'+kinds[k]);count.was=kinds;
  const det=D.map(d=>({n:size(d.treeNode),w:d.treeNode.nodeName+'.'+(((d.treeNode.attributes||[])[(d.treeNode.attributes||[]).indexOf('class')+1]||'')+'').slice(0,40)})).sort((a,b)=>b.n-a.n);
  console.log(`${tag}: 画面 ${live}・外れて残る ${det.reduce((a,d)=>a+d.n,0)}(${det.length}かたまり: ${det.slice(0,3).map(d=>d.w+'='+d.n).join(' / ')})・監視 ${dc.jsEventListeners}`);if(tag!=='入る前')console.log('      変わった物: '+diff.slice(0,14).join(' | '))};
 await p.goto('https://sky.test/monster-hero/index.html',{waitUntil:'load',timeout:60000});
 await p.waitForFunction(()=>document.body.innerText.includes('TAP TO START'),null,{timeout:60000}).catch(()=>{});
 await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('TAP TO START'));b&&b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))});
 await p.waitForTimeout(1500);await waitTitle(p,{timeout:60000});await passTitle(p,{by:'pointerdown'});
 await p.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),null,{timeout:60000});await p.waitForTimeout(3000);await close(12);await p.waitForTimeout(1000);
 await count('入る前');
 for(let k=1;k<=LOOPS;k++){
  const ok=await p.evaluate(s=>{const e=document.querySelector(s);e&&e.click();return !!e},SEL);if(!ok){console.log('入口なし',SEL,await p.evaluate(()=>[...document.querySelectorAll('main.mh-home-scene button')].map(b=>(b.getAttribute('aria-label')||b.innerText).slice(0,20)).join('|')));break}
  const TH=arg('there');await p.waitForFunction(t=>t?!!document.querySelector(t):!document.querySelector('main.mh-home-scene'),TH||null,{timeout:20000}).catch(()=>console.log('HOME のまま'));await p.waitForTimeout(2200);await close(4);
  for(const q of (arg('path')||'').split('@').filter(Boolean)){const t0=Date.now();let d=false;if(q.startsWith('js:')){await p.evaluate(x=>{(0,eval)(x)},q.slice(3));await p.waitForTimeout(3500);for(let z=0;z<30&&await p.evaluate(()=>{const s=document.querySelector('[data-event-story]');if(s)([...s.querySelectorAll('button')].find(x=>/^スキップ/.test(x.innerText.trim()))||s).click();return !!s});z++)await p.waitForTimeout(200);await p.waitForTimeout(3000);for(const e=Date.now()+70000;Date.now()<e&&await p.evaluate(()=>!!window.__busy);)await p.waitForTimeout(300);if(await p.evaluate(()=>window.__said))console.log('  ',await p.evaluate(()=>window.__said));continue}while(Date.now()-t0<15000&&!(d=await p.evaluate(s=>{const e=document.querySelector(s);if(e)e.click();return !!e},q)))await p.waitForTimeout(200);if(!d)console.log('道が無い',q);await p.waitForTimeout(1800);await close(3)}
  if(process.argv.includes('--play'))await play(p,click,close);
  await count(`  ${k}回目 先の画面`);if(k===1&&arg('shot'))await p.screenshot({path:arg('shot')});
  if(TH==='.msx')for(let i=0;i<14;i++){await p.evaluate(()=>{const e=document.elementFromPoint(195,770);e&&e.click()});await p.waitForTimeout(150)}
  for(let i=0;i<10&&!(await atHome());i++){await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>/^(← ?)?ビートクエストへ$/.test((b.innerText||'').replace(/\s+/g,' ').trim())||b.getAttribute('aria-label')==='ビートクエストへ');b&&b.click()});const q=await p.evaluate(t=>{const o=t&&document.querySelector(t);if(o){const b=[...o.querySelectorAll('button')].find(b=>/^(← ?|‹ ?)?(戻る|もどる|ホームへ戻る)$/.test(b.innerText.replace(/\s+/g,' ').trim())||/戻る|もどる|閉じる/.test(b.getAttribute('aria-label')||''));if(b){b.click();return true}}const b=document.querySelector('[data-rhythm-song-select-back],[data-beat-quest-back],[data-rhythm-hub-back],[data-msx-back],[data-rhythm-mode-select] [data-rhythm-back]');if(b)b.click();return !!b},TH||null);if(!q&&!(await click('^(← ?|‹ ?)?(戻る|もどる|HOME|ホーム|HOMEへ|HOMEへ戻る|HOMEに戻る)$')))await p.evaluate(()=>{const b=document.querySelector('button[aria-label*="戻る"],button[aria-label*="もどる"],button[aria-label*="HOME"],button[aria-label*="ホーム"]');b&&b.click()});await p.waitForTimeout(900);await close(2)}
  if(!(await atHome())){console.log('戻れない: '+await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>(b.getAttribute('aria-label')||b.innerText).replace(/\s+/g,' ').slice(0,18)).slice(0,25).join('|')));break}
  await p.waitForTimeout(2200);await count(`  ${k}回目 HOME`);
 }
 if(process.argv.includes('--snap')){await p.evaluate(()=>{});const ch=[];cdp.on('HeapProfiler.addHeapSnapshotChunk',e=>ch.push(e.chunk));await cdp.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false});console.log('写し',Math.round(ch.reduce((a,c)=>a+c.length,0)/1e6)+'MB');require('./snapsum.js')(ch)}
 await b.close();
})().catch(e=>{console.log('失敗',String(e).slice(0,400));process.exit(1)});
