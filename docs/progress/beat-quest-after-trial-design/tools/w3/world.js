// 後の章の戦いを、本体の計算で組み立てる。隊=体験版の3体+12種。装備=その章の仮の装備。敵=第10話のボスの形で、推奨の隊(成績80%)に合わせて大きさを決める
const S=require('./sim.js');const Z=require('./std.js');const {Q,start,best,play,avg,reseed,rnd}=S;const {mk,ANCH,expOfLv,FORMS,TEAM,need2,at}=Z;
const interp=n=>{const i=Math.max(0,Math.min(ANCH.length-1,Math.round(n/10)-1));return ANCH[i];};
const PERK={5:'sub_stage',10:'own',15:'solo',20:'quartet',25:'opening',30:'own',35:'sub_stage',40:'swap_beat',45:'encore',50:'quartet'};
// o: n 装備の章 / lv / perks / legend [[体,枠,種類]..] / sps / forms / gear false で防具なし
const build=({n,lv,perks=false,plv=0,legend=[],sps=TEAM,forms=null,o={},gear=true})=>{const a=interp(n),g=mk(a,o,gear),members=sps.map(sp=>({sp,exp:expOfLv(lv)})),items=[],W={},rec={members:{}},bag=[];
 const F=forms||sps.map((_,i)=>[0,1,2,3].map(s=>FORMS[i+s*3]));legend.forEach(([i,s,f])=>{F[i]=F[i].slice();F[i][s]=f;});const base=Object.values(g.arms)[0];
 members.forEach((m,i)=>{const k=Q.beatQuestMemberKey(m);W[k]=F[i].map((f,s)=>{if(!f)return null;const uid=`a${i}_${s}`;items.push({uid,form:f,...base,...(Q.R7&&Q.R7[f]?{rarity:'L'}:{})});return uid;});if(g.wear){const w=g.wear[i];[w.armor,...w.acc].forEach(x=>bag.push(x));rec.members[k]={armor:w.armor.uid,acc:w.acc.map(x=>x.uid)};}});
 const arms=Q.beatQuestNormalizeArms({items});if(arms.items.length!==items.length)throw new Error('武器落ち');
 const equip={gear:{items:[]},loadout:{},arms,armWield:W,armSlots:4,...(g.wear?{common:{gear:{items:bag.map(({dup,...x})=>x)},loadout:{quest:{}}},storyEquip:rec,farm:{raw:{gearDup:{}}}}:{})};
 if(perks){const p={};members.forEach(m=>{const r={};for(const k in PERK)if((plv||lv)>=Number(k))r[k]=PERK[k];p[Q.beatQuestMemberKey(m)]=r;});equip.talent={perks:p};}
 return {party:{members,bank:{},techs:{}},equip};};
const fight=(set,foe={hp:1,atk:1},no=10)=>{const st=start(no,set);if(!foe.base){st.foe.hp=st.foe.hpMax=Math.round(st.foe.hpMax*foe.hp);for(const q of ['atk','pow','wise'])st.foe[q]=Math.max(1,st.foe[q]*foe.atk);}return st;};
const run=(set,foe,rate,reps,tries,ex=null,no=10)=>{const st=fight(set,foe,no),l=Array.from({length:reps},()=>best(st,rate,tries,ex)),w=l.filter(x=>x.win);return {win:w.length/reps,n:avg(w,x=>x.n),left:avg(w,x=>x.left)};};
const SC=(()=>{try{return JSON.parse(require('fs').readFileSync('/tmp/w3/scale.json'));}catch(_){return null;}})();
const sc=n=>{const a=Math.min(110,Math.floor(n/10)*10),t=(n-a)/10;return {hp:SC[a].hp+(SC[a+10].hp-SC[a].hp)*t,atk:SC[a].atk+(SC[a+10].atk-SC[a].atk)*t};};
const lvFor=(n,ratio)=>{let l=1;while(l<300&&at(n,l+1)/need2(n)<=ratio)l++;return l;};
module.exports={sc,lvFor,...S,...Z,build,fight,run,interp,PERK,S,Z};
if(require.main===module){console.time('t');
 for(const n of [10,60,120]){const set=build({n,lv:n}),f=Q.beatQuestForceSum(Q.beatQuestForceTeam(set.party,set.equip));const st=fight(set);console.log(n,'総合力',f,'推奨',Math.round(need2(n)),'味方',st.members.map(m=>[m.hpMax,m.atk,m.def,Object.keys(m.techs).length].join('/')).join(' '),'敵',st.foe.hpMax,st.foe.atk);
  reseed(5);for(const k of [1,2,4,8])console.log('  敵',k,JSON.stringify(run(set,{hp:k,atk:1},.8,3,20)));}
 console.timeEnd('t');}
