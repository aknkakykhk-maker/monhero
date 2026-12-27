// prize.js <写し> : 週間・イベントの報酬の数を、前の文・ギフトに届く物・窓の字で、全部の順位について比べる
// 報酬の窓の数: 前の文(rhythmEventRewardText・ParticipationText)と、窓に出た絵の行・ギフトに届く物を、全部のイベントと順位で比べる
const W=process.argv[2];process.chdir(W);process.env.CHECK_ROOT=W;process.env.SHOT_DSF='1';
const L=require(W+'/tools/ui/window-look-shoot.js'),pw=require(W+'/tools/node_modules/playwright');
(async()=>{const s=await L.openPage(pw,'tate'),p=s.page;
 const out=await p.evaluate(async()=>{const strip=t=>t.replace(/[^\p{L}\p{N}×,（）()ー・]/gu,'');const parse=t=>t?t.split(' ／ ').map(strip).sort():[];const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const cases=[];const wk=(ms)=>({id:'w'+ms,kind:'weekly',name:'週間ランキング',startMs:ms,endMs:ms+7*864e5});
  const evs=[...RHYTHM_EVENTS,wk(Date.UTC(2026,9,18,20)),wk(Date.UTC(2026,9,25,20)),wk(Date.UTC(2026,11,13,20))];
  for(const e of evs){for(const d of rhythmEventDivisionIds(e))for(let r=1;r<=11;r++){const reward=rhythmEventRewardForRank(e,d,r);if(reward)cases.push({e,entry:{divisionId:d,songId:rhythmEventDivisionSongId(d),rank:r,reward}});}
   const j=rhythmEventParticipationReward(e);if(j)cases.push({e,join:j});}
  const bad=[];let n=0;const seen=new Set();
  for(const c of cases){const prize={event:c.e,prizes:c.entry?[c.entry]:[],participation:c.join||null};
   const key=JSON.stringify([c.e.kind,c.e.startMs,c.entry?c.entry.reward:c.join]);const gift=rhythmEventGiftRewards(prize).map(r=>strip(rfRewardName(r)+'×'+r.amount.toLocaleString())).sort();
   const text=parse(c.entry?rhythmEventRewardText(c.entry.reward):rhythmEventParticipationText(c.join)).map(x=>x.replace(/×(\d+)$/,(m,q)=>'×'+Number(q).toLocaleString()));
   let dom=null;if(!seen.has(key)){seen.add(key);__clear();__mount(()=>React.createElement(RhythmEventRewardModal,{prize,onClaim(){},claiming:false}));await wait(40);dom=[...document.querySelectorAll('[data-rhythm-event-reward] .it')].map(x=>strip(x.querySelector('small').textContent+x.querySelector('b').textContent)).sort();}
   n++;if(JSON.stringify(gift)!==JSON.stringify(text)||(dom&&JSON.stringify(dom)!==JSON.stringify(gift)))bad.push({ev:c.e.id,rank:c.entry?c.entry.rank:'参加',前の文:text,ギフト:gift,窓:dom});}
  __clear();return {イベント:evs.length,くらべた:n,描いた:seen.size,違う:bad.length,例:bad.slice(0,14)};});
 console.log(JSON.stringify(out,null,1));await s.close();})().catch(e=>{console.error(String(e).slice(0,500));process.exit(1);});
