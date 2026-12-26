const st=()=>ev(()=>{const b=BEAT_QUEST_STORE.get().battle,L=BEAT_QUEST_TURN_LIVE;return{n:L.n,dealt:Math.round(L.dealt),round:b&&b.round,foe:b&&b.foe.hp+'/'+b.foe.hpMax,log:b&&b.log.length,now:b&&beatQuestTurnNow(b)&&beatQuestTurnNow(b).who,seed:b&&b.run&&b.run.seed,play:!!document.querySelector('[data-rhythm-play-area]'),live:(document.querySelector('[data-beat-quest-live]')||{}).innerText,hpw:(document.querySelector('[data-beat-quest-band-hp-num]')||{}).innerText};});
const vis=s=>ev(s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length);return!!e;},s);
const coach=async()=>{for(let i=0;i<6;i++){if(!(await ev(()=>{const c=[...document.querySelectorAll('[data-beat-quest-coach]')].find(e=>e.getClientRects().length);const b=c&&[...c.querySelectorAll('button')].find(x=>!x.disabled);if(b){b.click();return true;}return false;})))break;await page.waitForTimeout(300);}};
const toPlay=async()=>{for(let i=0;i<40;i++){if(await vis('[data-rhythm-play-area]'))break;await coach();await click('[data-beat-quest-attack]')||await click('[data-beat-quest-guard]');await page.waitForTimeout(400);}};
const until=async(f,ms=20000)=>{const T=Date.now();while(Date.now()-T<ms){await click('[data-beat-quest-play-gate-next]');const s=await st();if(f(s))return s;await page.waitForTimeout(80);}return'timeout';};
const pause=async()=>{await click('[data-rhythm-pause]')||await clickText('一時停止');await page.waitForTimeout(400);};
// 第1話(手番は計算で進める)を最後まで → 結果の戦利品 → 詳細
const fast=()=>ev(async()=>{const b=BEAT_QUEST_STORE.get().battle;if(!b||b.over)return'none';const n=beatQuestTurnNow(b);let id=null;if(n&&n.who==='ally'){const m=b.members[n.i];const t=m.techs.map(x=>beatQuestTechById(m.sp,x,m)).find(x=>x&&beatQuestTechCost(x)<=m.guts);if(!t){await beatQuestTurnRest();return'rest';}id=t.id;}await beatQuestTurnDone({judgments:{MARVELOUS:28,GREAT:6,MISS:6},cleared:true,precise:10},{turn:true,techId:id});return n.who;});
await ev(()=>beatQuestStoryBegin(beatQuestStoryLoad?2:2,2));for(let i=0;i<8&&!(await ev(()=>!!BEAT_QUEST_STORE.get().battle));i++){await page.waitForTimeout(300);await clickText('^スキップ','[data-event-story]');}
if(await vis('[data-rhythm-hub]'))await click('[data-rhythm-hub-quest],[data-rhythm-hub-story]');
const T=Date.now();const seen=[];
while(Date.now()-T<65000){
 if(await vis('[data-beat-quest-result-drop]')||await vis('[data-beat-quest-drop-detail]'))break;
 if(await vis('[data-event-story]')){await clickText('^スキップ','[data-event-story]')||await clickText('^次へ$','[data-event-story]');}
 else{const r=await fast();if(r==='none'){await click('[data-beat-quest-result-skip]')||await click('[data-beat-quest-result-next],[data-beat-quest-next]')||(!(await ev(()=>BEAT_QUEST_STORE.get().battle?.run?.ended))&&await click('[data-beat-quest-drops] button'))||await click('[data-beat-quest-look-skip]')||await click('[data-beat-quest-story-equip-apply]');}}
 await coach();await page.waitForTimeout(350);}
await page.waitForTimeout(1500);await click('[data-beat-quest-result-drop]:not([disabled])');await page.waitForTimeout(900);
for(const[w,h]of[[390,844],[844,390],[320,568],[568,320]]){await page.setViewportSize({width:w,height:h});await page.waitForTimeout(500);await page.screenshot({path:`/tmp/loot-${w}.png`});}
return await ev(()=>{const r=document.querySelector('[data-beat-quest-drop-detail]');if(!r)return'なし '+document.body.innerText.slice(0,300);const pick=s=>{const e=r.querySelector(s);if(!e)return null;const c=getComputedStyle(e);let p=e,bg='';while(p&&(!bg||bg==='rgba(0, 0, 0, 0)')){bg=getComputedStyle(p).backgroundColor;p=p.parentElement;}return[s,c.color,bg];};return[pick('.bqr-detail-facts h4'),pick('.bqr-detail-facts p'),pick('table th'),pick('table td'),pick('.bqr-detail-names h4')];});
