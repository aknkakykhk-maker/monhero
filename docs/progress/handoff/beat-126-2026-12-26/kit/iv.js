const st=()=>ev(()=>{const b=BEAT_QUEST_STORE.get().battle,L=BEAT_QUEST_TURN_LIVE;return{n:L.n,dealt:Math.round(L.dealt),round:b&&b.round,foe:b&&b.foe.hp+'/'+b.foe.hpMax,log:b&&b.log.length,now:b&&beatQuestTurnNow(b)&&beatQuestTurnNow(b).who,seed:b&&b.run&&b.run.seed,play:!!document.querySelector('[data-rhythm-play-area]'),live:(document.querySelector('[data-beat-quest-live]')||{}).innerText,hpw:(document.querySelector('[data-beat-quest-band-hp-num]')||{}).innerText};});
const vis=s=>ev(s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);return!!e;},s);
const coach=async()=>{for(let i=0;i<6;i++){if(!(await ev(()=>{const c=[...document.querySelectorAll('[data-beat-quest-coach]')].find(e=>e.getClientRects().length);const b=c&&[...c.querySelectorAll('button')].find(x=>!x.disabled);if(b){b.click();return true;}return false;})))break;await page.waitForTimeout(300);}};
const toPlay=async()=>{for(let i=0;i<40;i++){if(await vis('[data-rhythm-play-area]'))break;await coach();await click('[data-beat-quest-attack]')||await click('[data-beat-quest-guard]');await page.waitForTimeout(400);}};
const until=async(f,ms=20000)=>{const T=Date.now();while(Date.now()-T<ms){await click('[data-beat-quest-play-gate-next]');const s=await st();if(f(s))return s;await page.waitForTimeout(80);}return'timeout';};
const pause=async()=>{await click('[data-rhythm-pause]')||await clickText('一時停止');await page.waitForTimeout(400);};
const out=[];
// 1番目の番を進めてから、2番目の演奏で中断する
await toPlay();await until(s=>!s.play&&s.log>0,40000);await page.waitForTimeout(3500);await coach();out.push(['1番のあと',await st()]);
await toPlay();out.push(['2番の演奏',await until(s=>s.play&&s.n>=2)]);await pause();
await clickText('中断してクエストへ戻る');await page.waitForTimeout(1500);out.push(['中断のあと',await st()]);
out.push(['押せる物',await ev(()=>[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>(b.innerText||b.getAttribute('aria-label')||'').replace(/\s+/g,' ').slice(0,20)))]);
return out.map(x=>JSON.stringify(x)).join('\n');
