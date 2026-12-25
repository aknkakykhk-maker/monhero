// 第1章のボスが実際に出す技を、本体の計算で数える(保存・通信なし)。使い方: node docs/progress/beat-quest-foe-ch1-boss-2026-12-25/count-foe-techs.js
const vm=require('vm'),r0=vm.runInNewContext;vm.runInNewContext=(c,...r)=>r0(c.replace('({ BEAT_QUEST_RUSH,','({ beatQuestFoeTechNow, BEAT_QUEST_RUSH,'),...r);
const path=require('path').resolve(__dirname,'../../..')+'/';process.argv.splice(2,process.argv.length-2,path+'tools/mode');
const T=require(path+'docs/progress/beat-quest-numbers-2026-12-24/total-sim.js'),{Q,B}=T;B.startT=(no,set,tier)=>{const st=Q.beatQuestTurnStart({party:set.party,boss:Q.beatQuestStoryBossOf(no),tier,equip:set.equip,progression:true});st.run={story:no,step:2,foes:[],seed:1};return st;};
const M=require(path+'tools/mode/beat-quest-arm-balance.js');
for(let no=1;no<=10;no++)for(const tier of [1,2,3]){const first={};let fights=0,acts=0,win=0;for(const rate of [0.6,0.8])for(let k=0;k<30;k++){T.seed(no*1000+k);const team=[],P=['Mocchi','Tiger','Suezo'];for(let i=0;i<Math.min(3,no);i++)team.push(P[(i+k)%3]);
 let st=B.startT(no,T.squad(no,{team,shuffle:true}),tier);const seen=new Set();fights++;let n=0;
 while(!st.over&&n<90){const now=Q.beatQuestTurnNow(st);n++;if(now.who==='foe'){seen.add(Q.beatQuestFoeTechNow(st).name);acts++;st=Q.beatQuestTurnApply(st,B.perfOf(rate),null);st.log=st.log.slice(-2);continue}
  const r=Q.beatQuestExReady(st);if(r.length)st=Q.beatQuestExFire(st,r);if(st.over)break;const m=st.members[now.i],id=T.pick(st,m);st=id?Q.beatQuestTurnApply(st,B.perfOf(rate),id):Q.beatQuestTurnApply(st,0,Q.BEAT_QUEST_REST_ID)}
 if(st.over==='win')win++;for(const s of seen)first[s]=(first[s]||0)+1}
 console.log(`${no}話 ${['','NORMAL','HARD','EXPERT'][tier]} 勝ち${Math.round(100*win/fights)}% 敵の番${(acts/fights).toFixed(1)} | `+Object.entries(first).sort((a,b)=>b[1]-a[1]).map(([n,v])=>`${n} ${Math.round(100*v/fights)}%`).join(' / '))}
