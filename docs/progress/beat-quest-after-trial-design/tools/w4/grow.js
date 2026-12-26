// 周回を中心にした育ち方。1話クリア → その話を N 周 → 次の話。落ち方・費用・連勝・経験値の減りは本体の関数と表をそのまま使う
process.chdir('/tmp/w3');const L=require('/tmp/w3/life.js');const {Q,force,FORMS,TEAM,base,RAR,spots}=L;
const D=Q.BEAT_QUEST_LAP_DROP||{minion:{rate:.12,shard:2,mat:.5},boss:{rate:.5,shard:8,loot:1,ticket:.05}};
const STD={lo:n=>n<=10?0:n<=30?2:n<=80?4:8,mid:n=>n<=10?0:n<=30?2.5:n<=80?5:9,hi:n=>n<=10?0:n<=30?3:n<=80?6:10};
const lapsOf=(k,m,l1)=>n=>n<=10?l1:STD[k](n)*m;
const usable=(()=>{try{return Q.beatQuestArmUsable(TEAM.map(sp=>({sp})));}catch(e){return null;}})();
// 要る経験値の表 need(L) → 引く関数
const curve=(f)=>{const c=[0,0];const at=l=>{for(let k=c.length;k<=l;k++)c[k]=c[k-1]+f(k-1);return c[l];};return {lv:e=>{let l=1;while(e>=at(l+1))l++;return l;},at,f};};
const eqLv=(()=>{const c=[0,0];return lv=>{for(let l=c.length;l<=lv;l++)c[l]=c[l-1]+Q.beatQuestExpToNext(l-1);return c[lv];};})(); // Lv → 本体の経験値(総合力の計算に渡す用)
const EPSET=['gate','gate','gate','windmill','wheat','wheat','cave','cave','cave','rock'];const SETOF={spear:'gate',bell:'gate',axe:'gate',sword:'gate',dagger:'gate',fan:'windmill',greatsword:'windmill',bow:'windmill',flute:'windmill',baton:'windmill',gauntlet:'wheat',katana:'wheat',chakram:'wheat',whip:'wheat',stick:'wheat',hammer:'cave',scythe:'cave',claw:'cave',staff:'cave',tome:'cave'};
const LOOT={gate:'note',windmill:'vane',wheat:'vane',cave:'skin',rock:'rock'},MAT={gate:'grass',windmill:'straw',wheat:'straw',cave:'stone',rock:'stone'};
const person=({rate=.6,laps,train=0,ticketUse=false,sd=1,eps=120,C,at=[],loot=true,trainGain=t=>t<=10?1:t>=20?.5:1-.05*(t-10),winLap=1,auto=false,events=false,shareStory=0,sink=null})=>{
 let seed=sd*7919+13;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 let x=0,shard=0,uid=0,mats={},shared=0,ticket=0,tot={laps:0,train:0},frac=0;const arms={},wear=TEAM.map(()=>({armor:null,acc:[null,null,null]})),snap={},ev=[];let E=null;const hit=k=>{if(E)E[k]=(E[k]||0)+1;};
 const lv=()=>C.lv(x);
 const gotArm=(d)=>{hit('arm');if(!FORMS.includes(d.form)){shard+=Q.BEAT_QUEST_ARM_SHARDS[d.rarity];return;}const c=arms[d.form],n={rarity:d.rarity,tier:d.tier,plus:0,dup:0};if(!c){arms[d.form]=n;hit('new');return;}
  const b=w=>RAR[w.rarity]+.06*(w.tier-1)+.04*Math.min(5,w.dup),o='NURL',add=(mat,w)=>(o.indexOf(mat.rarity)>o.indexOf(w.rarity)?2:1)+mat.dup,nd={...n,dup:Math.min(6,add(c,n))};
  if(b(nd)>b(c)+.02*c.plus*.5+1e-9){arms[d.form]=nd;hit('swap');}else if(c.dup<5){c.dup=Math.min(6,c.dup+add(n,c));hit('dup');}else shard+=Q.BEAT_QUEST_ARM_SHARDS[d.rarity];};
 const slotsAt=n=>Q.beatQuestArmSlotsAt(n),X=()=>{const e=eqLv(lv());return [e,e,e];};
 const gotGear=(it,n)=>{if(!it)return;hit('gear');const kind=Q.beatQuestGcKind(it),nm=Q.beatQuestGcItem(it.base);let best=null;const now=force(X(),arms,wear,slotsAt(n));
  wear.forEach((w,i)=>{const tries=kind==='armor'?[{...w,armor:it}]:w.acc.map((a,k)=>({...w,acc:w.acc.map((b,j)=>j===k?it:b)})).filter(t=>new Set(t.acc.filter(Boolean).map(z=>Q.beatQuestGcItem(z.base))).size===t.acc.filter(Boolean).length);
   for(const t of tries){const v=force(X(),arms,wear.map((y,j)=>j===i?t:y),slotsAt(n));if(!best||v>best.v)best={v,i,t};}});
  if(best&&best.v>now){wear[best.i]=best.t;hit('wear');}else{let same=null;wear.forEach(w=>{for(const y of [w.armor,...w.acc])if(y&&Q.beatQuestGcItem(y.base)===nm&&(y.dup||0)<5)same=y;});if(same){same.dup=(same.dup||0)+1;hit('dup');}else shard+=Q.BEAT_QUEST_ARM_SHARDS[Q.beatQuestGcRarity?Q.beatQuestGcRarity(it):'N']||4;}};
 const spend=(n)=>{if(n<3)return;
  if(loot&&n>=7)for(const f of FORMS){const w=arms[f],id=LOOT[SETOF[f]];while(w&&w.dup<5&&(mats[id]||0)>=3){mats[id]-=3;w.dup++;hit('dup');}}
  for(;;){let c=null;for(const f of FORMS){const w=arms[f];if(!w||w.plus>=Q.beatQuestWeaponPlusMax(w.tier))continue;const k=Q.beatQuestWeaponForgeCost(w.plus),r=Q.beatQuestWeaponForgeRate(w.plus),e=k/r;if(!c||e<c.e)c={e,k,r,do:()=>w.plus++};}
   for(const w of wear)for(const it of [w.armor,...w.acc])if(it){const q=Q.beatQuestGearForgeQuote(it);if(q.plus<q.max&&(q.cost/q.rate)*1.6<(c?c.e:1e9))c={e:q.cost/q.rate*1.6,k:q.cost,r:q.rate,do:()=>{it.plus=(it.plus||0)+1;}};}
   if(!c||shard<c.k)return;shard-=c.k;if(rnd()<c.r){c.do();hit('plus');}}};
 const fightStory=(kind,spot,no,ch2,n)=>{const r=Q.beatQuestFarmRoll({kind,spot,no,chapter:ch2,owned:FORMS,usable},rnd);shard+=r.shard;r.arms.forEach(gotArm);for(let i=0;i<(kind==='train'?3:1);i++){const g=Q.beatQuestGcRoll({kind,spot,no,chapter:ch2,rate:kind==='minion'?.5:1},'bqa-a'+(++uid),rnd);if(g)gotGear({...g,from:'quest',plus:0},n);}};
 const addMat=(no,m,l)=>{const s=EPSET[(no-1)%10];mats[MAT[s]]=(mats[MAT[s]]||0)+m;mats[LOOT[s]]=(mats[LOOT[s]]||0)+l;};
 const oneTrain=(n)=>{tot.train++;const open=spots.filter(s=>s.after<=n);if(!open.length)return;const cand=[];for(const s of open)for(let k=s.lo;k<=s.hi;k++)if(k<=n+1)cand.push([k,s]);cand.sort((a,b)=>b[0]-a[0]);const [t,sp]=cand[0]||[1,open[0]],l=lv();
  const fade=Math.max(.05,Math.min(1,1-.2*(l-t-2))),g=Math.round(base(t)*trainGain(t)*fade*Math.max(.6,rate)/.8);x+=g;shared+=g;fightStory('train',sp.id,t,Math.min(sp.ch,Math.ceil(t/10)),n);addMat(t,3,2);spend(n);};
 for(let n=1;n<=eps;n++){for(const [f] of Q.beatQuestArmGiftsOf(Math.min(n,10),'before'))if(n<=10&&!arms[f])arms[f]={rarity:'N',tier:1,plus:0,dup:0};
  if(at.includes(n)){const w=Object.values(arms),G=wear.flatMap(y=>[y.armor,...y.acc]).filter(Boolean),m=(l,f)=>l.reduce((a,z)=>a+f(z),0)/Math.max(1,l.length);
   snap[n]={lv:lv(),x,f:force(X(),arms,wear,slotsAt(n)),tier:m(w,z=>z.tier),plus:m(w,z=>z.plus),dup:m(w,z=>z.dup),hi:m(w,z=>'RL'.includes(z.rarity)?1:0),L:w.filter(z=>z.rarity==='L').length,gN:G.length,gT:m(G,z=>z.armorTier),gP:m(G,z=>z.plus||0),gD:m(G,z=>z.dup||0),shared,laps:tot.laps,train:tot.train,mats:{...mats}};if(at.keep)snap[n].arms=JSON.parse(JSON.stringify(arms)),snap[n].wear=JSON.parse(JSON.stringify(wear));}
  const ch=Math.ceil(n/10);E=null;
  fightStory('minion','',n,ch,n);fightStory(rnd()<.5?'minion':'boss','',n,ch,n);fightStory('boss','',n,ch,n);{const g=Math.round(base(n)*Math.max(.6,Math.min(1,rate))/.8);x+=g;shared+=Math.round(g*shareStory);}
  for(const [f] of Q.beatQuestArmGiftsOf(Math.min(n,10),'after'))if(n<=10&&!arms[f])arms[f]={rarity:'N',tier:1,plus:0,dup:0};spend(n);
  frac+=train;while(frac>=1-1e-9){frac--;if(n>=2)oneTrain(n);}
  const NL=typeof laps(n)==='number'?laps(n):0,cnt=Math.floor(NL)+(rnd()<NL-Math.floor(NL)-1e-9?1:0);let streak=0;
  for(let q=0;q<cnt;q++){tot.laps++;E={n,q};const l0=lv();
   for(const kind of ['minion','minion','minion','boss']){streak++;const mul=auto?1:1+Math.min(.5,(streak-1)*.1),l=lv(),fade=Math.max(.05,Math.min(1,1-.2*(l-n-2)));
    const g=Q.beatQuestLapExp({kind,no:n,rate:auto?.5:rate,fade,mul});x+=g;shared+=g;const r=Q.beatQuestLapRoll({kind,no:n,chapter:ch,owned:FORMS,usable,mul},rnd);r.arms.forEach(gotArm);shard+=r.shard;ticket+=r.ticket;
    const lr=v=>Math.floor(v)+(rnd()<v-Math.floor(v)?1:0);addMat(n,kind==='minion'?lr(.5*mul):0,kind==='boss'?lr(mul):0);
    const gg=Q.beatQuestGcRoll({kind,no:n,chapter:ch,rate:(kind==='minion'?.12:.5)*mul},'bqa-l'+(++uid),rnd);if(gg)gotGear({...gg,from:'quest',plus:0},n);}
   spend(n);if(lv()>l0)hit('lv');if(events)ev.push({...E,f:null});E=null;if(ticketUse)while(ticket>0){ticket--;oneTrain(n);}}
  if(sink)sink(n,{x,lv,arms,wear});
 }
 return {snap,ev,tot,x,shared};};
const med=l=>{const a=l.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)];},pct=(l,p)=>{const a=l.slice().sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(a.length*p))];},avg=l=>l.reduce((a,b)=>a+b,0)/l.length;
module.exports={...L,person,curve,lapsOf,STD,eqLv,med,pct,avg,usable};
if(require.main===module){console.log('usable',usable&&usable.length,usable);
 const c1=l=>Math.round(base(l)*(l<=10?1:1+1.5*Math.sqrt((l-10)/10))),C=curve(c1);const at=[10,11,20,21,30,40,60,80,90,100,120];console.time('t');const p=person({rate:.6,laps:lapsOf('mid',1,0),C,at,eps:120});console.timeEnd('t');
 for(const n of at){const s=p.snap[n];console.log(n,'Lv',s.lv,'武器T',s.tier.toFixed(1),'+',s.plus.toFixed(1),'重',s.dup.toFixed(1),'防T',s.gT.toFixed(1),'+',s.gP.toFixed(1),'総',s.f,'周',s.laps);}}
