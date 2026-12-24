// 1手のダメージ: 本体の beatQuestTurnApply を通す(第10話の山場・同じ敵)。武器なし/各レア度の技ごと
const {Q,prepare}=require('./lib');
const boss=Q.beatQuestStoryBossOf(10);
const start=(o)=>{const set=prepare({field:['Mocchi'],lv:5,...o});const st=Q.beatQuestRunStart({...set,boss,tier:2,seed:3,progression:true});st.run.story=10;st.run.step=2;
 // 山場の敵で立て直す
 const s2=Q.beatQuestTurnStart({party:set.party,boss:st.run.foes?st.run.foes[2]:boss,tier:2,equip:set.equip,progression:true});s2.run={...st.run};return s2;};
const dmg=(st,id,rate)=>{const s=JSON.parse(JSON.stringify(st));s.queue=[{who:'ally',i:0},...s.queue.filter(q=>q.who!=='ally')];s.members[0].guts=100;
 const marv=Math.max(0,rate-0.2);const r=Q.beatQuestTurnApply(s,{rate,crit:false,marv,just:marv*0.3},id);return r.log[r.log.length-1].dmg??r.log[r.log.length-1].v;};
module.exports={start,dmg,Q,prepare};
if(require.main===module){
for(const [label,o] of [['武器なし',{noWeapon:true}],['N鈴1',{form:'bell',rarity:'N',tier:1}],['U鈴1',{form:'bell',rarity:'U',tier:1}],['R鈴1',{form:'bell',rarity:'R',tier:1}],['L鈴1',{form:'bell',rarity:'L',tier:1}],['N手甲3',{form:'gauntlet',rarity:'N',tier:3}],['U手甲3',{form:'gauntlet',rarity:'U',tier:3}],['R手甲3',{form:'gauntlet',rarity:'R',tier:3}],['L手甲3',{form:'gauntlet',rarity:'L',tier:3}],['N手甲10',{form:'gauntlet',rarity:'N',tier:10}],['U手甲10',{form:'gauntlet',rarity:'U',tier:10}],['R手甲10',{form:'gauntlet',rarity:'R',tier:10}],['L手甲10',{form:'gauntlet',rarity:'L',tier:10}]]){
 const st=start(o),m=st.members[0];
 console.log(label,'攻',m.atk,'冒険補正',(m.adventurePower||1).toFixed(2));
 for(const id of m.techs){const t=Q.beatQuestTechById(m.sp,id,m);console.log('   ',t.name,t.slot||'自身','威',t.power,'R',t.rank,'G',Q.beatQuestTechCost(t),[0.5,0.65,0.8,0.95].map(r=>Math.round(r*100)+'%:'+dmg(st,id,r)).join(' '));}
}}
