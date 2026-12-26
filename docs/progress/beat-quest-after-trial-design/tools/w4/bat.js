// 育てた人の持ち物そのままで、物語の1話(手下→2戦目→ボス)と周回(手下3→ボス)を戦わせる
process.chdir('/tmp/w3');const W=require('/tmp/w3/world.js');const {Q,start,perfOf,perf,rnd,reseed,avg,PERK}=W;const L=require('/tmp/w3/life.js');const {FORMS,TEAM,force}=L;const fs=require('fs');const G=require('./grow.js');
const load=nm=>[0,6,8,12,16,18,24].flatMap(s=>{try{return JSON.parse(fs.readFileSync(`/tmp/w4/P_${nm}_${s}.json`));}catch(_){return [];}});
const eq=(sn,{slots=4,legend=null,perks=true}={})=>{const members=TEAM.map(sp=>({sp,exp:G.eqLv(sn.lv)})),items=[],Wd={},rec={members:{}},bag=[],dup={};
 members.forEach((m,i)=>{const k=Q.beatQuestMemberKey(m);Wd[k]=[0,1,2,3].map(s=>{let f=FORMS[i+s*3],w=sn.arms[f],over=null;if(legend)for(const l of legend)if(l[0]===i&&l[1]===s)over=l;if(over){f=over[2];w={...(over[3]||{rarity:'L',tier:Math.round(sn.tier),plus:Math.round(sn.plus),dup:0})};}if(!w||s>=slots)return null;const uid='n'+(i+s*3);items.push({uid,form:f,...w});return uid;});
  const w=sn.wear&&sn.wear[i];if(w){[w.armor,...w.acc].forEach(x=>{if(x){const {dup:d,...r}=x;bag.push(r);if(d)dup[x.uid]=d;}});rec.members[k]={armor:w.armor?w.armor.uid:null,acc:w.acc.map(x=>x?x.uid:null)};}});
 const arms=Q.beatQuestNormalizeArms({items});if(arms.items.length!==items.length)throw new Error('武器落ち '+arms.items.length+'/'+items.length);
 const e={gear:{items:[]},loadout:{},arms,armWield:Wd,armSlots:slots,common:{gear:{items:bag},loadout:{quest:{}}},storyEquip:rec,farm:{raw:{gearDup:dup}}};
 if(perks){const p={};members.forEach(m=>{const r={};for(const k in PERK)if(sn.lv>=Number(k))r[k]=PERK[k];p[Q.beatQuestMemberKey(m)]=r;});e.talent={perks:p};}
 return {party:{members,bank:{},techs:{}},equip:e};};
const {play,best}=W;
// foes: 物語は [手下, 手下かエリート, ボス]、周回は [手下×3, ボス]。敵の数字は第10話の形 × 倍率
const rounds=(set,plan,b,rate,tries,ex=[0,1,2])=>{let st=Q.beatQuestTurnStart({party:set.party,boss:plan[0],tier:2,equip:set.equip,progression:true,ch:1});st.run={step:0,foes:plan,exp:0,bossDealt:0,ended:false,gained:0,seed:7+Math.floor(rnd()*1e6),story:10,ch:1};const out=[];
 for(let s=0;s<plan.length;s++){if(plan[s].kind==='boss'){st.foe.hp=st.foe.hpMax=Math.round(st.foe.hpMax*b.hp);for(const q of ['atk','pow','wise'])st.foe[q]=Math.max(1,st.foe[q]*b.atk);}
  const r=best(st,rate,tries,ex);out.push(r);if(!r.win)return {win:false,at:s,out,n:out.reduce((a,x)=>a+x.n,0)};if(s<plan.length-1)st=Q.beatQuestRunNext({...r.st,run:{...st.run,step:s}},set.party,set.equip);}
 return {win:true,out,n:out.reduce((a,x)=>a+x.n,0),left:out[out.length-1].left};};
const minions=(set,b,k)=>{const bo=Q.beatQuestStoryBossOf(10),l=[];for(let i=0;l.length<k&&i<20;i++){const f=Q.beatQuestRunPlan({party:set.party,boss:bo,seed:1+Math.floor(rnd()*1e6)})[0];l.push({...f,hp:Math.round(f.hp*b.hp),atk:f.atk*b.atk});}return l;};
const story=(set,b,rate,tries=12)=>{const bo=Q.beatQuestStoryBossOf(10),plan=Q.beatQuestRunPlan({party:set.party,boss:bo,seed:1+Math.floor(rnd()*1e6)}).map(f=>f.kind==='boss'?f:({...f,hp:Math.round(f.hp*b.hp),atk:f.atk*b.atk}));return rounds(set,plan,b,rate,tries);};
const lap=(set,b,rate,tries=12)=>{const bo=Q.beatQuestRunPlan({party:set.party,boss:Q.beatQuestStoryBossOf(10),seed:3});return rounds(set,[...minions(set,b,3),bo[bo.length-1]],b,rate,tries);};
module.exports={...W,...L,G,load,eq,story,lap,rounds,force};
