return await ev(()=>{
 const GIFTS={1:[['spear','pick']],2:[['bell','j1']],3:[['axe',''],['greatsword','']],4:[['fan','']],5:[['gauntlet','']],6:[['sword',''],['katana','']],7:[['flute','']],8:[['hammer','']],9:[['whip','']],10:[['scythe','']]};
 // 話 no の山場。その話の前半でもらう武器まで持つ
 const mk=(pick,no,{hold=null}={})=>{
  const team=[pick,...beatQuestStarterMatesOf(pick).filter(x=>['Mocchi','Tiger','Suezo'].includes(x))].slice(0,Math.min(3,no));
  const members=team.map(sp=>({sp,exp:0}));let e=0;while(beatQuestLevelOf(e).lv<no)e+=1;members.forEach(m=>{m.exp=e;});
  const items=[],wield={},slots=beatQuestArmSlotsAt(no);
  for(let n=1;n<=no;n++)for(const[form,who]of GIFTS[n]){const uid=`gift-${n}-${form}`;const it={uid,form,rarity:'N',tier:1,plus:0,dup:0};items.push(it);
   const sp=who==='pick'?team[0]:who==='j1'?team[1]:'';const row=m=>(wield[beatQuestMemberKey(m)]||=[null,null,null,null]);const free=m=>{for(let k=0;k<slots;k++)if(!row(m)[k])return k;return -1;};
   const c=members.filter(m=>free(m)>=0&&beatQuestArmCanUse(m.sp,it)).sort((a,b)=>((b.sp===sp)-(a.sp===sp))*2+(beatQuestWeaponFormsOf(b.sp).includes(form)-beatQuestWeaponFormsOf(a.sp).includes(form))||free(a)-free(b))[0];if(c)row(c)[free(c)]=uid;}
  if(hold)for(const[sp,f]of hold){const it=items.find(x=>x.form===f)||{uid:'x-'+f,form:f,rarity:'N',tier:1,plus:0,dup:0};if(!items.includes(it))items.push(it);for(const r of Object.values(wield)){const i=r.indexOf(it.uid);if(i>=0)r[i]=null;}const m=members.find(x=>x.sp===sp);(wield[beatQuestMemberKey(m)]||=[null,null,null,null])[0]=it.uid;}
  const equip={gear:{items:[]},loadout:{},arms:beatQuestNormalizeArms({items}),armWield:wield,armSlots:slots};
  const st=beatQuestTurnStart({party:{members,bank:{},techs:{}},boss:beatQuestStoryBossOf(no),tier:2,equip,progression:true});
  st.run={step:0,foes:[beatQuestStoryBossOf(no)],seed:7,story:no};return st;};
 window.__mk=mk;
 const out={};
 // 1) 予告と、クリティカル・スーパークリティカル
 out.super=['Mocchi','Tiger','Suezo'].map(p=>{const b=mk(p,1);let g=0,x=b;while(beatQuestTurnNow(x).who==='foe')x=beatQuestTurnApply(x,{rate:.85},null);const n=beatQuestTurnNow(x),m=x.members[n.i],t=m.techs.map(id=>beatQuestTechById(m.sp,id,m))[0],pr=beatQuestPredictAlly(x,n.i,t);
  const r=(mv,all,rate=1)=>beatQuestTurnApply(x,beatQuestPerfOf({judgments:{MARVELOUS:mv,EXCELLENT:20-mv},precise:mv,cleared:true,fullCombo:true,allMarvelous:all},t.habit),t.id).log.at(-1);
  const a=r(20,true),c=r(19,false),z=r(9,false);return[p,t.name,pr,'super',a.v,a.superCrit,'crit',c.v,c.crit,'none',z.v,z.rate,z.crit,'foeHp',x.foe.hp];});
 // 3話から後の予告の「倒せる?」が偽なのに倒せる
 return out;});
