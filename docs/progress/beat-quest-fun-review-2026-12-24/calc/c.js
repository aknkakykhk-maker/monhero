const {Q,prepare,fight}=require('./lib');
const run=(o,no,rate,extra={},n=40)=>{const set=prepare(o);let w=0,t=0,l=0;for(let i=0;i<n;i++){const r=fight(set,{boss:Q.beatQuestStoryBossOf(no),difficulty:2,seed:900+i,mean:rate,story:no,notes:true,...extra});if(r.win){w++;t+=r.bossTurns;}l+=r.left;}return {w:w/n,t:w?+(t/w).toFixed(1):null,left:Math.round(100*l/n)};};
const P=['Mocchi','Tiger','Pixie'];
console.log('## 形(同じ装備ランク・同じ強化・第10話の山場・3体とも同じ形を強制) 勝率/山場の番/残り体力');
for(const [T,plus,no,lv,arm] of [[2,5,10,5,'standard'],[10,28,90,45,'r10']]) for(const R of ['N','U','R','L']){
 const rows=Q.BEAT_QUEST_WEAPON_FORMS.map(f=>{const a=run({field:P,lv,form:f.id,rarity:R,tier:T,plus,armor:arm},no,0.65,{},16),b=run({field:P,lv,form:f.id,rarity:R,tier:T,plus,armor:arm},no,0.9,{},16);return [f.name,a,b];}).sort((x,y)=>(x[2].t||99)-(y[2].t||99));
 console.log(`-- ランク${T}+${plus} ${R} 第${no}話`);console.log(rows.map(([n,a,b])=>`${n} 65%:${Math.round(a.w*100)}%/${a.t}/${a.left} 90%:${Math.round(b.w*100)}%/${b.t}/${b.left}`).join(' | '));
}
console.log('## 強化だけの効き(手甲,claw,staff既定 N ランク1)');
for(const plus of [0,3,5,8,10])console.log('+'+plus,[0.5,0.65,0.8,0.95].map(r=>JSON.stringify(run({field:P,lv:5,tier:1,plus,armor:'standard'},10,r))).join(' '));
console.log('## ランクだけの効き(+0 N)');for(const tier of [1,2,3,4,5])console.log('T'+tier,[0.5,0.65,0.8,0.95].map(r=>JSON.stringify(run({field:P,lv:5,tier,armor:'standard'},10,r))).join(' '));
console.log('## レア度だけ(ランク1+5)');for(const rarity of ['N','U','R','L'])console.log(rarity,[0.5,0.65,0.8,0.95].map(r=>JSON.stringify(run({field:P,lv:5,tier:1,plus:5,rarity,armor:'standard'},10,r))).join(' '));
console.log('## 防具だけ(武器N1+5)');for(const armor of ['none','standard','r1','r2','r3'])console.log(armor,[0.5,0.65,0.8,0.95].map(r=>JSON.stringify(run({field:P,lv:5,tier:1,plus:5,armor},10,r))).join(' '));
console.log('## Lvだけ');for(const lv of [1,3,5,8,12])console.log('Lv'+lv,[0.5,0.65,0.8,0.95].map(r=>JSON.stringify(run({field:P,lv,tier:1,plus:5,armor:'standard'},10,r))).join(' '));
console.log('## 技の選び方(武器N2+5) smart/attack/power');for(const policy of ['smart','attack','follow','power'])console.log(policy,[0.5,0.65,0.8,0.95].map(r=>JSON.stringify(run({field:P,lv:5,tier:2,plus:5,armor:'standard'},10,r,{policy}))).join(' '));
