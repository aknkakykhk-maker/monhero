// 物語を1話ずつ進めて、落ちた武器・防具・かけらで育てる人をくり返し作る(落ち方・費用・確率は本体の表)
require("./load.js");
const {Q}=require('/tmp/bq3/tools/mode/beat-quest-measure.js');
const TEAM=Q.BEAT_QUEST_TRIAL_TEAM,base=Q.beatQuestAdventureBaseExp,lvOf=e=>Q.beatQuestLevelOf(e).lv,need=Q.beatQuestForceNeed;
const spots=Object.entries(Q.BEAT_QUEST_TRAIN_SPOTS).flatMap(([ch,l])=>l.map(s=>({...s,ch:Number(ch)})));
const RAR={N:0,U:.04,R:.08,L:.14};
const FORMS=(()=>{const f=[];for(let k=10;k>=1;k--)f.push(...Q.beatQuestArmGiftsOf(k,'before').map(([x])=>x),...(k<10?Q.beatQuestArmGiftsOf(k,'after').map(([x])=>x):[]));return f.slice(0,12);})();
let seed=1;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const expOfLv=(()=>{const c=[0,0];return lv=>{for(let l=c.length;l<=lv;l++)c[l]=c[l-1]+Q.beatQuestExpToNext(l-1);return c[lv];};})();
// 総合力: exps(3体)・arms(form→{rarity,tier,plus,dup})・armor[i]={armor,acc[3]}
const force=(exps,arms,wear,slots,useArmor=true)=>{const members=TEAM.map((sp,i)=>({sp,exp:exps[i]})),items=FORMS.map((form,i)=>arms[form]?{uid:'n'+i,form,...arms[form]}:null),W={},rec={members:{}},bag=[];
 const A=Q.beatQuestNormalizeArms({items:items.filter(Boolean).map(({uid,form,rarity,tier,plus,dup})=>({uid,form,rarity,tier,plus,dup}))});
 members.forEach((m,i)=>{const k=Q.beatQuestMemberKey(m);W[k]=[0,1,2,3].map(s=>items[i+s*3]&&s<slots?'n'+(i+s*3):null);const w=wear&&wear[i];if(w&&useArmor){[w.armor,...w.acc].forEach(x=>x&&bag.push(x));rec.members[k]={armor:w.armor?w.armor.uid:null,acc:w.acc.map(x=>x?x.uid:null)};}});
 const dup={};bag.forEach(x=>{if(x.dup)dup[x.uid]=x.dup;});
 const eq={gear:{items:[]},loadout:{},arms:A,armWield:W,armSlots:slots,...(useArmor?{common:{gear:{items:bag.map(({dup,...x})=>x)},loadout:{quest:{}}},storyEquip:rec,farm:{raw:{gearDup:dup}}}:{})};
 return Q.beatQuestForceSum(Q.beatQuestForceTeam({members,bank:{},techs:{}},eq));};
const life=({per=0,rate=.8,sd=1,eps=120,expNeed=null,gain=(n)=>1,trainGain=null,gap=null,lap=0,armor=true,at=[],pick='force',trainEdge=.9,recNeed=need,insc=true})=>{seed=sd*7919+13;const lv=expNeed||lvOf;let x=0,shard=0,uid=0;const arms={},wear=TEAM.map(()=>({armor:null,acc:[null,null,null]})),snap={};
 const plusOf=(w)=>w.plus;
 const gotArm=(d)=>{if(!FORMS.includes(d.form)){shard+=Q.BEAT_QUEST_ARM_SHARDS[d.rarity];return;}const c=arms[d.form],n={rarity:d.rarity,tier:d.tier,plus:0,dup:0};if(!c){arms[d.form]=n;return;}
  const b=w=>RAR[w.rarity]+.06*(w.tier-1)+.04*Math.min(5,w.dup),o='NURL',dupOpen=true;const add=(mat,w)=>(o.indexOf(mat.rarity)>o.indexOf(w.rarity)?2:1)+mat.dup;
  // 新しい方へ替えるか: 強化は半分まで戻せる見込みで比べる。替えたら古い方を重ねる
  const nd={...n,dup:Math.min(6,add(c,n))};if(b(nd)>b(c)+.02*c.plus*.5+1e-9){arms[d.form]=nd;}else if(c.dup<6)c.dup=Math.min(6,c.dup+add(n,c));else shard+=Q.BEAT_QUEST_ARM_SHARDS[d.rarity];};
 const slotsAt=n=>Q.beatQuestArmSlotsAt(n);
 const X=()=>{const e=expNeed?expOfLv(lv(x)):x;return [e,e,e];};const gearScore=(i,w,n)=>{const e=X();const ws=wear.map((y,j)=>j===i?w:y);return force(e,arms,ws,slotsAt(n));};
 const gotGear=(it,n)=>{if(!it)return;const kind=Q.beatQuestGcKind(it),nm=Q.beatQuestGcItem(it.base);let best=null;const now=force(X(),arms,wear,slotsAt(n));
  wear.forEach((w,i)=>{const tries=kind==='armor'?[{...w,armor:it}]:w.acc.map((a,k)=>({...w,acc:w.acc.map((b,j)=>j===k?it:b)})).filter(t=>new Set(t.acc.filter(Boolean).map(z=>Q.beatQuestGcItem(z.base))).size===t.acc.filter(Boolean).length);
   for(const t of tries){const v=gearScore(i,t,n);if(!best||v>best.v)best={v,i,t};}});
  if(best&&best.v>now)wear[best.i]=best.t;else{let same=null;wear.forEach(w=>{for(const y of [w.armor,...w.acc])if(y&&Q.beatQuestGcItem(y.base)===nm&&(y.dup||0)<6)same=y;});if(same)same.dup=Math.min(6,(same.dup||0)+1);else shard+=4;}};
 const spend=(n)=>{if(n<3)return;for(;;){let c=null;for(const f of FORMS){const w=arms[f];if(!w||w.plus>=10+2*(w.tier-1))continue;const k=Q.beatQuestWeaponForgeCost(w.plus),r=Q.beatQuestWeaponForgeRate(w.plus),e=k/r;if(!c||e<c.e)c={e,k,r,do:()=>w.plus++};}
  if(armor)for(const w of wear)for(const it of [w.armor,...w.acc])if(it){const q=Q.beatQuestGearForgeQuote(it);if(q.plus<q.max&&(q.cost/q.rate)*1.6<(c?c.e:1e9))c={e:q.cost/q.rate*1.6,k:q.cost,r:q.rate,do:()=>{it.plus=(it.plus||0)+1;}};}
  if(!c||shard<c.k)return;shard-=c.k;if(rnd()<c.r)c.do();}};
 for(let n=1;n<=eps;n++){for(const [f] of Q.beatQuestArmGiftsOf(Math.min(n,10),'before'))if(n<=10&&!arms[f])arms[f]={rarity:'N',tier:1,plus:0,dup:0};
  if(at.includes(n)){snap[n]={lv:lv(x),x,arms:JSON.parse(JSON.stringify(arms)),wear:JSON.parse(JSON.stringify(wear)),f:force(X(),arms,wear,slotsAt(n),armor),f0:force(X(),arms,null,slotsAt(n),false)};}
  const ch=Math.ceil(n/10),fight=(kind,spot,no,ch2)=>{const r=Q.beatQuestFarmRoll({kind,spot,no,chapter:ch2,owned:FORMS,usable:null},rnd);shard+=r.shard;r.arms.forEach(gotArm);if(armor)for(let i=0;i<(kind==='train'?3:1);i++){const g=Q.beatQuestGcRoll({kind,spot,no,chapter:ch2,rate:kind==='minion'?.5:1},'bqa-a'+(++uid),rnd);if(g)gotGear({...g,from:'quest',plus:0},n);}};
  fight('minion','',n,ch);fight(rnd()<.5?'minion':'boss','',n,ch);fight('boss','',n,ch);x+=Math.round(base(n)*gain(n)*(gap?gap(lv(x),n):1)*rate/.8);
  for(const [f] of Q.beatQuestArmGiftsOf(Math.min(n,10),'after'))if(n<=10&&!arms[f])arms[f]={rarity:'N',tier:1,plus:0,dup:0};
  spend(n);
  const open=spots.filter(s=>s.after<=n);
  for(let r=0;r<per&&open.length;r++){const L=lv(x);let t=0,sp=null;const cand=[];for(const s of open)for(let k=s.lo;k<=s.hi;k++)cand.push([k,s]);cand.sort((a,b)=>b[0]-a[0]);
   if(pick==='lv'){for(const [k,s] of cand)if(k<=L+3){t=k;sp=s;break;}}else{const f=force(X(),arms,wear,slotsAt(n),armor);for(const [k,s] of cand)if(k<=n+1&&f>=trainEdge*recNeed(k,3)){t=k;sp=s;break;}}
   if(!t){[t,sp]=cand[cand.length-1];}
   const fade=Math.max(.05,Math.min(1,1-.2*(L-t-2)));x+=Math.round(base(t)*(trainGain?trainGain(t,n):gain(n))*(gap?gap(L,n):1)*fade*rate/.8);fight('train',sp.id,t,Math.min(sp.ch,Math.ceil(t/10)));spend(n);}
  if(lap)for(let r=0;r<lap;r++){const L=lv(x),fade=Math.max(.05,Math.min(1,1-.2*(L-n-2)));x+=Math.round(4/3*base(n)*gain(n)*(gap?gap(L,n):1)*.25*fade*rate/.8);for(let k=0;k<3;k++){if(rnd()<.24){const a=Q.beatQuestFarmRoll({kind:'minion',spot:'',no:n,chapter:ch,owned:FORMS},rnd);a.arms.forEach(gotArm);}shard+=2;}if(rnd()<.5)Q.beatQuestFarmRoll({kind:'boss',spot:'',no:n,chapter:ch,owned:FORMS},rnd).arms.forEach(gotArm);shard+=8;spend(n);}
 }
 return snap;};
module.exports={Q,life,force,need,FORMS,TEAM,expOfLv,lvOf,base,RAR,spots};
if(require.main===module){
 console.log('種類',FORMS.length,FORMS.join(' '));
 const chk=n=>{const p=[0,0,1,2,2,3,3,4,4,5],plus=n<=10?p[n-1]:Math.min(10,5+Math.floor((n-10)/2));const a={};FORMS.forEach(f=>a[f]={rarity:'N',tier:1,plus,dup:0});const e=expOfLv(n);return force([e,e,e],a,null,4,false);};
 console.log('検算 推奨と同じ隊',[10,20,30,60,120].map(n=>n+':'+chk(n)+'/'+need(n,3)).join(' '));
 const at=[10,20,30,60,90,120];
 for(const per of [0,1,5]){const s=life({per,at,pick:'lv',armor:false});console.log('検算 Lv(前と同じ選び方) 修行'+per,at.map(n=>n+':'+s[n].lv).join(' '));}
 console.time('1人');const s=life({per:1,at});console.timeEnd('1人');
 for(const n of at){const w=Object.values(s[n].arms),m=k=>(w.reduce((a,x)=>a+x[k],0)/w.length).toFixed(1);console.log(n,'Lv',s[n].lv,'装備ランク',m('tier'),'強化',m('plus'),'重ね',m('dup'),'レア度',w.map(x=>x.rarity).sort().join(''),'総合力',s[n].f,'防具なし',s[n].f0,'推奨',need(n,3),'比',(s[n].f/need(n,3)).toFixed(2));}
}
