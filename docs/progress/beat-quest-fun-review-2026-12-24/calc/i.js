const {start,dmg,Q,prepare}=require('./b');
// 属性の相性・効果・刻印の、画面の数字と実際の差(物語)。Mocchi=火
console.log('種族数',Q.beatQuestStarterChoices().length);
const D=(st,id,rate,mod)=>{const s=JSON.parse(JSON.stringify(st));if(mod)mod(s);return dmg(s,id,rate);};
for(const [lab,o] of [['N1+5',{form:'gauntlet',rarity:'N',tier:1,plus:5}],['L3+14★3',{form:'gauntlet',rarity:'L',tier:3,plus:14,star:3}],['L10+28★3',{form:'gauntlet',rarity:'L',tier:10,plus:28,star:3,lv:45}]]){
 const st=start(o),m=st.members[0];console.log('##',lab,'装備の攻撃',m.fx.atk);
 for(const id of m.techs){const t=Q.beatQuestTechById(m.sp,id,m);if(Q.beatQuestSupportOf(t))continue;
  const row=[0.65,0.8,0.95].map(r=>{const el=(e)=>D(st,id,r,s=>{s.foe.el=e;});const n=el('light');const f=(id2,who,v)=>D(st,id,r,s=>{s.foe.el='light';const u=who==='foe'?s.foe:s.members[0];u.buffs=[{id:id2,name:'x',turns:3,bad:who==='foe',v}];});
   const g=(k,v)=>D(st,id,r,s=>{s.foe.el='light';s.members[0].fx={...s.members[0].fx,[k]:v};});
   return `${r*100}%: 基準${n} 属性有利×${(el('wind')/n).toFixed(2)} 不利×${(el('water')/n).toFixed(2)} 防御ダウン10%×${(f('defDown','foe',10)/n).toFixed(3)} 攻撃アップ10%×${(f('atkUp','ally',10)/n).toFixed(3)} 応援+30%×${(D(st,id,r,s=>{s.foe.el='light';s.members[0].cheer=1.3;})/n).toFixed(2)} 賭け指輪×${(g('gamble',1)/n).toFixed(3)}`;}).join('\n      ');
  console.log('  ',t.name,'威',t.power,'\n     ',row);}
}
// 武器の落ちる組: 隊3体の誰かが使える割合
let n=0,ok=0;for(const kind of ['minion','elite','mimic','boss']){let c=0,u=0,N=20000;const rng=Q.beatQuestRng(11);for(let i=0;i<N;i++){const d=Q.beatQuestWeaponDropRoll({foe:{kind},won:true,chapter:1},rng);if(d){c++;if(['Mocchi','Tiger','Pixie'].includes(d.split(':')[1]))u++;}}console.log(kind,'武器が候補に入る',(100*c/N).toFixed(0)+'%','うち今の3体が持てる',(100*u/c).toFixed(1)+'%');}
