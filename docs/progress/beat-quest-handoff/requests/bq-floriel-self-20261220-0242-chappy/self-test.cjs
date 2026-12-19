'use strict';
// Usage: node self-test.cjs <unchanged main checkout> <candidate checkout>, no saves/network.
const A=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),vm=require('node:vm');
const [base,next]=process.argv.slice(2); if(!base||!next)throw Error('checkout paths required');
const js=(root,file)=>fs.readFileSync(p.join(root,'monster-hero',file),'utf8'),plain=v=>JSON.parse(JSON.stringify(v)),same=(a,b,n)=>A.deepEqual(plain(a),plain(b),n);
function context(root){
 const ally=js(root,'data/ally-monsters.js'),globals={};let c;
 for(let i=0;i<500;i++){c=vm.createContext({...globals});try{vm.runInContext(ally,c);break;}catch(e){const m=/^(\w+) is not defined/.exec(e.message);if(!m)throw e;globals[m[1]]=''; if(i===499)throw e;}}
 vm.runInContext(js(root,'data/assistant-masmon-techs.js'),c);
 for(const f of ['39-beat-quest','39-beat-quest-turn','39-beat-quest-weapon','39-beat-gear-common'])vm.runInContext(js(root,'src/parts/'+f+'.jsx'),c,{filename:f});
 return (s,vars={})=>{Object.assign(c,vars);return vm.runInContext(s,c);};
}
const L=context(base),R=context(next),ids=xs=>xs.map(x=>x.id),techs=e=>e('beatQuestTechsOf("Floriel")');
const old=techs(L),now=techs(R);A.equal(now.length,17);same(ids(old),ids(now));
const counts={table:0,kindCostTargetEffects:0,charts:0,otherSpecies:0,weaponLoadoutSave:0,actualTurns:0};
const compare=(s,vars,n)=>same(L(s,vars),R(s,vars),n);
const names=R('beatQuestWeaponNamesOf("Floriel")');A.equal(names.n.length,9);A.equal(names.u.length,9);
const unmask=t=>{const {name,florielMotion,bqRuleName,...rest}=t;return {...rest,name:bqRuleName};};
for(let i=0;i<now.length;i++){
 const t=now[i],l=old[i];same(unmask(t),l,'IDs and numeric rows');A.equal(names[t.florielMotion[0]][Number(t.florielMotion[1])-1],t.name);counts.table++;
 const d=e=>{const tech=e('beatQuestTechById("Floriel", id)',{id:t.id});return e('[beatQuestTechSort(tech),beatQuestTechTarget(tech),beatQuestTechRank(tech),beatQuestTechCost(tech),beatQuestSupportOf(tech),beatQuestTechEffects(tech,{sp:"Floriel"})]',{tech});};
 same(d(L),d(R));counts.kindCostTargetEffects++;
 for(let tier=1;tier<=5;tier++)for(const foe of [true,false])for(const simple of [true,false]){
  const chart=e=>e('beatQuestTechChart(beatQuestTechById("Floriel",id), "hopes_and_dreams", tier, foe, simple)',{id:t.id,tier,foe,simple});
  const a=chart(L),b=chart(R);A(a?.notes?.length);same(a,b,'identical chart');counts.charts++;
 }
}
A.equal(now.find(t=>t.florielMotion==='u8').name,'花束よ誓いの剣と成れ');
A.equal(now.find(t=>t.florielMotion==='u9').name,'幽幻なる氷華の大輪');
A.equal(R('beatQuestSupportOf(beatQuestTechsOf("Floriel").find(t=>t.florielMotion==="u6"))'),"heal","U6 miracle effect is healing");
same(R('beatQuestOwnTechs("Floriel").map(t=>t.name)'),[names.n[0],names.n[1]],'naked moves');
same(R('beatQuestLoadout("Floriel",1,["sk-0111","sk-0125"]).map(t=>t.name)'),[names.n[1],names.n[0]]);
for(const sp of L('Object.keys(beatQuestTechTable())')){if(sp==='Floriel')continue;compare('beatQuestTechsOf(sp)',{sp});counts.otherSpecies++;}
same(L('ASSISTANT_MASMON_TECHS.species.Floriel'),R('ASSISTANT_MASMON_TECHS.species.Floriel'),'shared game data');
for(const tier of [1,4,9,14])for(const form of ['sword','staff','bell'])for(const rarity of ['N','U','R','L']){
 const res=e=>e(`(()=>{
  const sp='Floriel',w=beatQuestWeaponMake({uid:'unit',sp,rarity,form,tier},()=>.5);
  const all=beatQuestWeaponActiveTechs(w),ex=beatQuestWeaponTechsMerged(sp,all);
  return [ex,...[1,15,40].map(lv=>[
    ...[null,['sk-0125','sk-0111'],['sk-0129','wq:unit:u','sk-0111'],['wq:unit:n','wq:old:x']].map(saved=>beatQuestLoadout(sp,lv,saved,ex).map(t=>[t.id,!!t.auto])),
    beatQuestLearnedTechs(sp,lv,ex).map(t=>t.id),ex.map(t=>beatQuestTechSaveId(sp,ex,t)),beatQuestTechSaveIds(sp,lv,['sk-0111','sk-0125'],ex,ex.map(t=>t.id))
  ])];})()`,{tier,form,rarity});
 same(res(L),res(R),'weapon and saved ID equivalence');counts.weaponLoadoutSave++;
}
for(const tier of [1,2,3,4,5]){
 const step=e=>plain(e(`(()=>{const st=beatQuestTurnStart({party:{members:[{sp:'Floriel',exp:50,name:'test'},{sp:'Mocchi',exp:50}],techs:{Floriel:['sk-0125','sk-0111']}},boss:{id:'fixture',name:'fixture',sp:'Tiger',songId:'hopes_and_dreams',hp:1500,atk:3,speed:1},tier});
 let live=st;const states=[];for(let i=0;i<12&&!live.over;i++){const a=beatQuestTurnNow(live);const t=a?.who==='ally'?live.members[a.i].techs[0]:null;live=beatQuestTurnApply(live,{rate:.8,crit:false},t); states.push(live);}return states;})()`,{tier}));
 const oldState=step(L),newState=step(R);A(oldState.length);let strikes=0;const named=new Map(now.map(t=>[t.name,t.bqRuleName]));
 for(const s of newState)for(const row of s.log??[])if(named.has(row.tech)){row.tech=named.get(row.tech);strikes++;}
 A(strikes>0,'must cover actual Floriel action');same(newState,oldState,'actual turn outcome, only name changes');counts.actualTurns+=newState.length;
}
console.log(JSON.stringify({ok:true,...counts,starter:plain(R('beatQuestOwnTechs("Floriel").map(x=>x.name)')),u8:names.u[7],u9:names.u[8],n9WeaponName:names.n[8]},null,2));
