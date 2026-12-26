// 味方の番: ダメージが出た後のリスタートで、数え・右上の数字・敵のライフの帯が戻るか
const kit=require('./kit'),fs=require('fs');
(async()=>{const k=await kit.open({W:844,H:390});const{page,ev,click,clickText,wait}=k;const mem={pick:'Suezo'};
const run=(b)=>new (Object.getPrototypeOf(async()=>{}).constructor)('k','mem',`const{page,ev,click,clickText,wait}=k;${b}`)(k,mem);
console.log(await run(fs.readFileSync('first.js','utf8')));const lib=fs.readFileSync('lib.txt','utf8');
console.log(await run(lib+`
const out=[];const J=JSON.stringify;const bar=()=>ev(()=>[...document.querySelectorAll('[data-beat-quest-band-hp-num]')].map(e=>[...e.parentElement.parentElement.querySelectorAll('*')].filter(x=>x.style&&/%/.test(x.style.width)).map(x=>x.style.width)));
await toPlay();await until(s=>!s.play,40000);await page.waitForTimeout(3000);await toPlay();
out.push(['2番',await until(s=>s.play&&s.now==='ally',30000),await bar()]);await page.waitForTimeout(500);
await ev(()=>{const q=BEAT_QUEST_TURN_LIVE.q;for(let i=0;i<6;i++)beatQuestTurnOnJudge(q,'MARVELOUS',true);});await page.waitForTimeout(500);out.push(['当てた後',await st(),await bar()]);
await pause();await clickText('^リスタート');await page.waitForTimeout(300);out.push(['リスタート直後',await st(),await bar()]);
const e=await until(s=>!s.play,40000);out.push(['終わり',e,await ev(()=>{const l=BEAT_QUEST_STORE.get().battle.log.at(-1);return{k:l.k,nn:l.nn,v:l.v,rate:l.rate,jc:l.jc};})]);return out.map(x=>J(x)).join('\\n');`));
console.log('errors',k.errors);await k.close();})().catch(e=>{console.log('NG',e);process.exit(1)});
