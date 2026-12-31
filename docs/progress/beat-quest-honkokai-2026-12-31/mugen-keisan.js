const R='/home/user/monhero/';process.argv=[process.argv[0],'x',R+'tools/mode',...process.argv.slice(2)];
const T=require(R+'docs/progress/beat-quest-numbers-2026-12-24/total-sim.js'),{Q,squad,fight,seed,rnd,SPS,arg}=T;
const n=(k,d)=>+arg('--'+k,d),reps=n('reps',24);
const F={hp:n('hp',800),gh:n('gh',1.06),atk:n('atk',.42),ga:n('ga',1.035),bh:n('bh',2.4),ba:n('ba',1.1),lv:n('lvup',1),heal:n('heal',.25),bheal:n('bheal',.25)};
const P=[[10,60,3,5,'standard','R',0],[10,80,3,5,'standard','R',0],[10,95,3,5,'standard','R',0],[20,60,4,10,'hp','R',2],[20,80,4,10,'hp','R',2],[30,60,5,15,'hp','R',5],[30,80,5,15,'hp','R',5],[30,95,5,15,'hp','L',5],[50,95,10,20,'hp','L',5]];
for(const [lv,rate,tier,plus,armor,rarity,dup] of P){const out=[];let mt=[0,0],bt=[0,0];
 for(let k=0;k<reps;k++){seed(4000+k);const team=[];while(team.length<3){const x=SPS[Math.floor(rnd()*SPS.length)];if(!team.includes(x))team.push(x);}
  const set=squad(10,{team,armor,shuffle:true,lv,w:{rarity,plus,tier,dup}});let left=1,d=1;
  for(;d<=150;d++){const g=d%5===0,sp=SPS[Math.floor(rnd()*SPS.length)];
   const foe={kind:g?'boss':'minion',id:'endless-'+d,sp,name:sp,hp:Math.round(F.hp*Math.pow(F.gh,d-1)*(g?F.bh:1)),atk:F.atk*Math.pow(F.ga,d-1)*(g?F.ba:1),speed:50,lv:Math.round(1+(d-1)*F.lv)};
   const mk=c=>Q.beatQuestTurnStart({party:set.party,boss:foe,tier:2,equip:set.equip,progression:true,ch:1,...(c?{carry:c}:{})});
   let st=mk();if(left<1)st=mk(st.members.map(m=>({hp:Math.round(m.hpMax*left)})));
   const r=fight(st,rate/100,{max:60});const t=g?bt:mt;t[0]+=r.n;t[1]++;if(!r.win)break;left=Math.min(1,r.left+(g?F.bheal:F.heal));}
  out.push(d-1);}
 out.sort((a,b)=>a-b);const q=p=>out[Math.floor((out.length-1)*p)];console.log(`Lv${lv} ${rate}% ${rarity}+${plus}: 階 ${q(.1)}/${q(.5)}/${q(.9)}  手下${(mt[0]/mt[1]).toFixed(1)}番 番人${bt[1]?(bt[0]/bt[1]).toFixed(1):'-'}番`);}
