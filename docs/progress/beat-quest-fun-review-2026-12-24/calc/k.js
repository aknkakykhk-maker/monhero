const {Q,prepare,fight,}=require('./lib');
// 種族差: 1体だけ・Lv10・同じふつうの武器(その子の最初の形)ランク2+5・防具standard。素の値と、中立属性の敵への1手平均
const rows=[];const T=x=>Q.beatQuestTypeOf(x).main;
for(const sp of Q.beatQuestStarterChoices()){const out={sp,el:Q.beatQuestSpeciesOf(sp).el,type:T(sp)};
 for(const [k,o] of [['素',{noWeapon:true}],['N',{rarity:'N',tier:2,plus:5}],['L10',{rarity:'L',tier:10,plus:28,star:3,lv:45,armor:'r10'}]]){
  const set=prepare({field:[sp],lv:10,...o});const boss={...Q.beatQuestStoryBossOf(10)};
  const st=Q.beatQuestTurnStart({party:set.party,boss,tier:2,equip:set.equip,progression:true});st.run={story:10,seed:3,step:2,foes:[boss]};st.foe.el='';st.foe.sp='none';st.foe.hp=st.foe.hpMax=1e9;
  const m=st.members[0];out[k]={atk:m.atk,def:m.def,hp:m.hpMax,spd:m.speed};
  // ガッツこみ: 12手続けて一番良い技(ためるも挟む)
  for(const r of [0.8,0.95]){let s=JSON.parse(JSON.stringify(st)),tot=0;for(let i=0;i<12;i++){s.queue=[{who:'ally',i:0},{who:'foe'}];const id=Q.beatQuestPickTechFor(s.members[0],r);const mv=r-0.2;const a=Q.beatQuestTurnApply(s,{rate:r,crit:false,marv:mv,just:mv*.3},id);tot+=1e9-a.foe.hp-(1e9-s.foe.hp);s=a;s.over=null;s.members[0].guts=Math.min(100,s.members[0].guts+5);}out[k]['d'+r*100]=Math.round(tot/12);}
 }rows.push(out);}
const med=(k,f)=>{const v=rows.map(r=>r[k][f]).sort((a,b)=>a-b);return [v[0],v[Math.floor(v.length/2)],v[v.length-1],(v[v.length-1]/v[0]).toFixed(2)];};
for(const k of ['素','N','L10'])for(const f of ['atk','def','hp','spd','d80','d95'])console.log(k,f,'最小/中央/最大/比',med(k,f).join(' / '));
rows.sort((a,b)=>b.N.d95-a.N.d95);
for(const r of rows)console.log(r.sp,r.el,r.type,'素',Object.values(r.素).join(','),'| N',Object.values(r.N).join(','),'| L10',Object.values(r.L10).join(','));
