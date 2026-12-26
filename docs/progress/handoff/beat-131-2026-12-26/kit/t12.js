// ①②の確かめ: 第1話を始め、リスタートで数えが戻るか・中断して「ビートクエストへ」で外へ出られるか
const kit=require('./kit'),fs=require('fs');
(async()=>{const k=await kit.open({W:390,H:844});const{page,ev,click,clickText,wait}=k;const mem={pick:process.argv[2]||'Suezo'};const T0=Date.now(),log=(...a)=>console.log(((Date.now()-T0)/1000|0)+'s',...a.map(x=>typeof x==='string'?x:JSON.stringify(x)));
const run=(b)=>new (Object.getPrototypeOf(async()=>{}).constructor)('k','mem',`const{page,ev,click,clickText,wait}=k;${b}`)(k,mem);
log(await run(fs.readFileSync('first.js','utf8')));
const lib=fs.readFileSync('lib.txt','utf8');
log(await run(lib+`
const out=[];const J=JSON.stringify;await toPlay();out.push(['始め',await until(s=>s.play&&s.n>=4)]);await pause();out.push(['止めた',await st()]);
await clickText('^リスタート');out.push(['リスタート直後',await until(s=>s.play,3000)]);await page.waitForTimeout(300);out.push(['0.3秒後',await st()]);
const a=await until(s=>s.play&&s.n>=2,25000);out.push(['2つ目',a]);
await pause();const p1=await st();await clickText('^(再開|続ける)');await page.waitForTimeout(300);out.push(['一時停止の前後',p1.n,(await st()).n]);
const e=await until(s=>!s.play,40000);out.push(['終わり',e,await ev(()=>{const l=BEAT_QUEST_STORE.get().battle.log.at(-1);return{k:l.k,nn:l.nn,nd:l.nd,v:l.v,rate:l.rate,jc:l.jc};})]);return out.map(x=>J(x)).join('\\n');`));
log(await run(lib+`
const out=[];const J=JSON.stringify;await page.waitForTimeout(3000);await toPlay();out.push(['2番の演奏',await until(s=>s.play&&s.n>=2,30000)]);await pause();await clickText('中断してクエストへ戻る');await page.waitForTimeout(1500);out.push(['中断のあと',await st()]);
await clickText('^ビートクエストへ');for(let i=0;i<8;i++){await page.waitForTimeout(400);out.push([await ev(()=>['[data-rhythm-mode-hub]','[data-rhythm-hub]','[data-beat-quest-first]','[data-event-story]','[data-beat-quest-map]'].filter(s=>document.querySelector(s))),(await st()).log??null]);}return[...new Set(out.map(x=>J(x)))].join('\\n');`));
log('errors',k.errors);await k.close();})();
