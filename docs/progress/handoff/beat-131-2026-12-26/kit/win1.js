// 第1話を演奏して勝ち、結果の画面と、閉じた後の画面を前後で比べる: node win1.js <mae|ato>
const kit=require('./kit'),fs=require('fs');const V=process.argv[2];
(async()=>{const k=await kit.open({W:844,H:390,hub:false});const{page}=k;
if(V==='mae'){let n=0;await page.route(/monster-hero\/.*\.js(\?|$)/,async route=>{const f='/home/user/monhero'+decodeURIComponent(new URL(route.request().url()).pathname);if(!fs.existsSync(f))return route.abort();let b=fs.readFileSync(f,'utf8');const c=b.replace("const firstMode = openAt === 'first' || beatQuestFirstFlow(story);","const firstMode = openAt === 'first';").replace('const BEAT_QUEST_RELEASE = false;','const BEAT_QUEST_RELEASE = true;');if(c!==b&&/openAt === 'first';/.test(c))n++;await route.fulfill({status:200,contentType:'text/javascript',body:c});});
 await page.reload({waitUntil:'domcontentloaded'});for(let i=0;i<150;i++){if(await page.locator('main.mh-home-scene').count())break;await page.getByRole('button',{name:/TAP TO START|トップ画面へ進む/}).first().click({timeout:800}).catch(()=>{});await page.waitForTimeout(300);}
 k.n=()=>n;}
for(let i=0;i<8;i++){if(!(await k.clickText('^(確認|受け取る|閉じる|OK|あとで読む|次へ|とじる|今は見ない|(?:分|わ)かった！?)$')))break;await page.waitForTimeout(300);}
await k.ev(()=>document.querySelector('[data-home-fac="rhythm"]')?.click());await k.wait(()=>!!document.querySelector('[data-rhythm-mode-hub]'));await page.waitForTimeout(500);
const mem={pick:'Suezo'};const run=(b)=>new (Object.getPrototypeOf(async()=>{}).constructor)('k','mem',`const{page,ev,click,clickText,wait}=k;${b}`)(k,mem);
console.log(V,await run(fs.readFileSync('first.js','utf8')),k.n?'書き換え '+k.n():'');const lib=fs.readFileSync('lib.txt','utf8');
console.log(await run(lib+`
const T=Date.now(),out=[];const skip=()=>click('[data-beat-quest-drop-skip]').then(async a=>a||await click('[data-beat-quest-drops] button'));const res=()=>ev(()=>{const e=document.querySelector('[data-beat-quest-run-result]');return e&&{r:e.dataset.beatQuestRunResult,b:[...e.querySelectorAll('button')].filter(x=>x.getClientRects().length).map(x=>x.innerText.replace(/\\s+/g,' ')),cl:BEAT_QUEST_STORE.get().story?.cleared};});
while(Date.now()-T<110000){if(await res())break;await coach();
 await ev(()=>{const b=BEAT_QUEST_STORE.get().battle;if(b&&!b.over&&b.foe.hp>1)return BEAT_QUEST_STORE.update(s=>s.battle?{battle:{...s.battle,foe:{...s.battle.foe,hp:1}}}:{});});
 if(await vis('[data-rhythm-play-area]')){await click('[data-beat-quest-play-gate-next]');await ev(()=>{const q=BEAT_QUEST_TURN_LIVE.q;});}
 else if(await ev(()=>!!(BEAT_QUEST_STORE.get().battle||{}).over)){await skip()||await clickText('^スキップ','[data-event-story]')||await clickText('^(この|これ|受け取|決定|次の|次へ|つづ|続け|進む|結果)')||await clickText('(ばち|リボン|攻撃 \\\\+|守り \\\\+|ライフ \\\\+|回復 \\\\+)');}
 else{await clickText('^スキップ','[data-event-story]')||await click('[data-beat-quest-attack]')||await click('[data-beat-quest-guard]')||await clickText('^(次へ|次の戦いへ|つづける|結果へ)');}
 await page.waitForTimeout(300);}
await page.waitForTimeout(2500);if(!await res())out.push(['ボタン',await ev(()=>[...document.querySelectorAll('button')].filter(x=>x.getClientRects().length).map(x=>x.innerText.replace(/\\s+/g,' ')))]);out.push(['結果',(Date.now()-T)/1000|0,await res()]);await page.screenshot({path:'win1-${V}-1.png'});
for(let i=0;i<8&&await res();i++){await skip();await click('[data-beat-quest-close]')||await clickText('▶$','[data-beat-quest-run-result]');await clickText('^スキップ','[data-event-story]');await page.waitForTimeout(700);}
for(let i=0;i<6;i++){await clickText('^スキップ','[data-event-story]');await page.waitForTimeout(400);}
await page.screenshot({path:'win1-${V}-2.png'});out.push(['閉じた後',await ev(()=>['[data-rhythm-mode-hub]','[data-rhythm-hub]','[data-beat-quest-first]','.mhbq-map','[data-beat-quest-run-result]'].filter(s=>document.querySelector(s))),await st()]);return out.map(x=>JSON.stringify(x)).join('\\n');`));
console.log('errors',k.errors);await k.close();})().catch(e=>{console.log('NG',e);process.exit(1)});
