/* After applying the candidate patch: node receipt-tests.cjs <repo>.
 * Uses the game's own measuring loader for pure definitions; zero real saves, browser or network. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const repo=path.resolve(process.argv[2]||'.'), p80=path.join(repo,'monster-hero/src/parts/80-screen-rhythm-quest.jsx');
const measurement=path.join(repo,'tools/mode/beat-quest-measure.js'), mf=fs.readFileSync(measurement,'utf8');
const s80=fs.readFileSync(p80,'utf8');
let code,globals;
const orig=createRequire(measurement), req=x=>x==='vm'?{runInNewContext(src,ext){code=src;globals=ext;return{}}}:orig(x);
const defs=new Function('require','__dirname',mf.slice(0,mf.indexOf('const fieldOf ='))+'\nreturn defs;')(req,path.dirname(measurement));
const functions=['BEAT_QUEST_CH1_FORGE_EP','beatQuestChapterForgeOpen','beatQuestAdventureDropGate','beatQuestClaimedElement','beatQuestTakeDrop','beatQuestSkipDrop'];
const extra=defs(s80,functions);
const p=(v)=>JSON.parse(JSON.stringify(v));
const eq=(a,b)=>assert.deepEqual(p(a),p(b));
const blank=()=>({wok:true,storyEquipRaw:null,weapons:{items:[],scores:{},plain:{}},gear:{items:[]},loadout:{},codex:{got:{}},elementMarks:{v:1,rev:0,items:{}},elementCleared:[7,8],battle:null});
const rollcode=code.includes('const beatQuestRunElementInsc = ');assert(rollcode);
function build(seed,opts={}){
 let writes=[],fail=false;const fixedDate=class extends Date{static now(){return 2000000000000}};
 const math=Object.create(Math);math.random=()=>.5;
 const ctx=vm.createContext({...globals,seed,Date:fixedDate,Math:math,writeOnce:async(s)=>{if(fail)return false;writes.push(s);return true;}});
 let src=code; if(!opts.off){let original='const BEAT_QUEST_GEAR_ELEMENT_PORT = null;';assert(src.includes(original));src=src.replace(original,'const BEAT_QUEST_GEAR_ELEMENT_PORT = beatQuestGearElementMakeLab(seed,writeOnce);')}
 vm.runInContext(src,ctx);
 vm.runInContext('const BEAT_QUEST_STORE = BEAT_QUEST_GEAR_ELEMENT_PORT;\n'+extra,ctx);
 return {q:(s)=>vm.runInContext(s,ctx),setFail:(v)=>{fail=v},writes,ctx};
}
const rt=(r,over={})=>({...r,foes:[],elementDropsOpen:true,step:0,train:'field',...over});
const probe=build(blank());
const pick=(name)=>probe.q(name);let counter=0;
const gate=(on)=>{const e=build(blank(),{off:!on});for(const c of [[],[1,6],[8],[7],[7,8]]){eq(e.q('beatQuestAdventureDropGate('+JSON.stringify({cleared:c})+')'),on&&c.includes(7)?{elementDropsOpen:true}:{});counter++}};
const armor='plain_charm';
const weapon=pick("beatQuestWeaponSpecies().flatMap(sp=>beatQuestWeaponFormsOf(sp).flatMap(f=>Object.keys(BEAT_QUEST_WEAPON_EXTRA_BY_ID).map(x=>'w:'+sp+':'+f+':L:'+x+':t1'))).find(id=>beatQuestGearElementWeaponTarget(beatQuestWeaponFromDrop(id)))");assert(weapon);
function materialize(base, rule) {
 const expr=`(()=>{for(let seed=1;seed<60000;seed++){const run={seed,step:0,train:'field',elementDropsOpen:true},g=beatQuestGearElementRollGroup({drop:[${JSON.stringify(base)}],armorOffers:[]},run,0),o=g.elementOffers?.[0]; if (${rule})return {...run,...g};}return null;})()`;
 const r=pick(expr);assert(r,'no fixture '+base);return p(r);
}
async function testClaim(run,kind,shouldHaveMark){
 const state=blank();state.battle={run};const e=build(state);
 const base=run.drop[0],offer=run.elementOffers?.[0], take=(n=run.seed)=>e.q('beatQuestTakeDrop('+JSON.stringify(base)+',undefined,'+n+')');
 const prev=JSON.stringify(e.q('BEAT_QUEST_STORE.get()'));
 if(offer){assert.equal(await take(run.seed+1),false);assert.equal(e.writes.length,0);counter++;}
 e.setFail(true);assert.equal(await take(),false);assert.equal(JSON.stringify(e.q('BEAT_QUEST_STORE.get()')),prev);assert.equal(e.writes.length,0);counter++;
 e.setFail(false); const accept=await Promise.all([take(),take()]);eq(accept,[true,false]);assert.equal(e.writes.length,1);counter++;
 const newState=p(e.q('BEAT_QUEST_STORE.get()')),inv=(kind==='gear'?newState.gear:newState.weapons).items;assert.equal(inv.length,1);const it=inv[0];
 if (offer)eq(it.insc || [],offer.insc);
 eq(newState.battle.run.got,[base]);const got=newState.battle.run.gotElementMarks?.[0], real=e.q('beatQuestGearElementGet(BEAT_QUEST_STORE.get(),'+JSON.stringify(it.uid)+','+JSON.stringify(kind)+')');
 if(shouldHaveMark){eq(got,offer.mark);eq(real,offer.mark);assert.equal(newState.elementMarks.rev,1);assert.equal(Object.keys(newState.elementMarks.items).length,1);}
 else {assert.equal(got,undefined);assert.equal(real,null);assert.equal(newState.elementMarks.rev,0);}
 if(kind==='gear')assert.equal(newState.codex.got[base],1);counter++;
 if(shouldHaveMark){
  for(const variant of ['capacity','collision','invalid','skip']){
   const s=blank(), r=p(run);s.battle={run:r};
   const bag=s[kind==='gear'?'gear':'weapons'].items;
   if(variant==='capacity'){const max=e.q(kind==='gear'?'BEAT_QUEST_GEAR_MAX':'BEAT_QUEST_WEAPON_BAG_MAX');for(let i=0;i<max;i++)bag.push({...it,uid:'old'+i});}
   if(variant==='collision')bag.push({...it});
   if(variant==='invalid')r.elementOffers[0].mark.slot=99;
   const z=build(s),before=p(z.q('BEAT_QUEST_STORE.get()'));
   if(variant==='skip'){assert.equal(await z.q('beatQuestSkipDrop(undefined,'+run.seed+')'),true);const end=p(z.q('BEAT_QUEST_STORE.get()'));eq(end.gear,before.gear);eq(end.weapons,before.weapons);eq(end.elementMarks,before.elementMarks);assert.ok(!end.battle.run.got?.length);}
   else {assert.equal(await z.q('beatQuestTakeDrop('+JSON.stringify(base)+',undefined,'+run.seed+')'),false);eq(z.q('BEAT_QUEST_STORE.get()'),before);assert.equal(z.writes.length,0);}
   counter++;
  }
 }
}
(async()=>{
 gate(false);gate(true);
 assert.equal((s80.match(/\.\.\.beatQuestAdventureDropGate\(p\)/g)||[]).length,2); const weekly=s80.slice(s80.indexOf('const beatQuestTurnBegin = '),s80.indexOf('const beatQuestTurnRest = '));assert(!weekly.includes('beatQuestAdventureDropGate'));counter++;
 for(const key of [armor,weapon]){const k=key===armor?'gear':'weapon';const r=materialize(key,'o?.mark');await testClaim(r,k,true);}
 const empty=materialize(armor,'o && !o.mark && o.insc.length === 0');await testClaim(empty,'gear',false);
 const normal=materialize(armor,'!o');await testClaim(normal,'gear',false);
 // Two identical bases in separate reward groups: late touch cannot take second; its own attribute comes from its own group.
 const a=materialize(armor,'o?.mark'),b=materialize(armor,"o?.mark && o.mark.el !== "+JSON.stringify(a.elementOffers[0].mark.el));
 const e=build({...blank(),battle:{run:{...a,replayDropIndex:0,replayDrops:[a,b]}}});
 const take=(i)=>e.q('beatQuestTakeDrop("'+armor+'",'+i+','+a.seed+')');
 assert.equal(await take(0),true);assert.equal(await take(0),false);const mid=p(e.q('BEAT_QUEST_STORE.get()'));
 eq(mid.battle.run.gotElementMarks[0],a.elementOffers[0].mark);eq(e.q('beatQuestRunElementOffer(BEAT_QUEST_STORE.get().battle.run,"'+armor+'").mark'),b.elementOffers[0].mark);counter++;
 console.log(JSON.stringify({pass:true,checks:counter,weapon,firstMark:{gear:a.elementOffers[0].mark,weapon:materialize(weapon,'o?.mark').elementOffers[0].mark},zeroSlotCandidateSeed:empty.seed,storage:'VM-only synthetic atomic store; no game saves or release changes'}));
})().catch(e=>{console.error(e.stack);process.exitCode=1});
