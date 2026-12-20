'use strict';
// Side-effect audit of the current award function against synthetic in-memory storage only.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), A=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.');
const file=path.join(root,'monster-hero/src/parts/60-app.jsx'), src=fs.readFileSync(file,'utf8');
function extract(s){const a=s.indexOf('  const awardRhythmPlayRunLoops = async'),b=s.indexOf('  // ---- 画面のなかでの使い方案内',a);if(a<0||b<0)throw Error('award function source moved');return s.slice(a,b);}
function fixture(fail=NAN, suffix='') {
 const w=[], mem=new Map(), u={}, ref=v=>({current:v});
 const ctx=vm.createContext({RHYTHM_PLAY_RUN_LOOP_SCALE:2,runMode:'quick',difficulty:'hard',runRewardMultipliers:()=>({xpMult:1,goldMult:1}),
 applyQuickXpPolicy:x=>x,xpForWavesClearedInMode:()=>10,breederXp:9,levelInfo:x=>({level:Math.floor(x/10)+1}),breederName:'fixture',
 setBreederXp:x=>{u.xp=x},setBreederPoints:fn=>{u.points=fn(7)},gold:20,setGold:x=>{u.gold=x},
 goldForWavesClearedInMode:()=>5,applyQuickDiamondPolicy:x=>x,bondXpForWavesClearedInMode:()=>6,
 buildRunBondAwards:()=>[{masuId:'m',gain:6}],mainHero:{masuId:'m'},slots:[],monsterRosterIds:[],masuMons:[{id:'m',bond:1}],masuMonsRef:ref([{id:'m',bond:1}]),
 applyBondXpGain:(m,g)=>({masu:{...m,bond:m.bond+g}}),setMasuMons:x=>{u.masu=x},autoRepeatRef:ref(true),autoRepeatBondAwardMasuIdsRef:ref([]),
 applyQuickPsychePolicy:x=>x,clearPsycheReward:()=>2,BREAKTHROUGH_ITEM_ID:'psyche',HERO_PROOF_SHARD_ITEM_ID:'shard',ownedItemsRef:ref({psyche:4,shard:2}),ownedItemCount:(o,k)=>o[k]||0,heroProofShardClearReward:()=>1,setOwnedItems:x=>{u.items=x},
 quickRewardPolicyRunRef:ref('fixture'),quickClearCounts:{hard:3},BATTLE_MODE_QUICK:'quick',clearCountKey:()=> 'fixture_quick_clear'+suffix,setQuickClearCounts:fn=>{u.clears=fn({hard:3})},saveMissionProgress:async()=>{u.mission=(u.mission||0)+1},addAssistantBond:()=>{u.aid=(u.aid||0)+1},
 quickRunProgressRef:ref({loops:3}),addQuickRunProgressRewards:(x,g)=>{u.paid=[x,g]},countQuickRunLoop:()=>{ctx.quickRunProgressRef.current.loops++},
 storeSet:async(k,v)=>{w.push(k);if(w.length===fail)return false;mem.set(k,JSON.parse(JSON.stringify(v)));return true;}});
 vm.runInContext(extract(src)+'\nthis.call=()=>awardRhythmPlayRunLoops(1,1,{cleared:true});',ctx);
 return {ctx,w,mem,u};
}
const NAN=NaN;
(async()=>{
 const clean=fixture();const expected=await clean.ctx.call();
 const failures=[];
 for(let i=1;i<=clean.w.length;i++){
  const bad=fixture(i);const result=await bad.ctx.call();
  A.deepEqual(JSON.parse(JSON.stringify(result)),JSON.parse(JSON.stringify(expected)),'legacy result is still success despite a failed save at index '+i);
  const diff=[...clean.mem].filter(([k,v])=>JSON.stringify(bad.mem.get(k))!==JSON.stringify(v)).map(([k])=>k);
  failures.push({failureOn:clean.w[i-1],returnedLoops:result.loops,staleKeys:diff});
 }
 A(failures.some(x=>x.staleKeys.length>0));A.equal(expected.loops,1);
 const b=process.argv[3];if(b){const before=fs.readFileSync(path.join(b,'monster-hero/src/parts/60-app.jsx'),'utf8');A.equal(extract(before),extract(src),'ordinary Quick/Rhythm award source must remain unchanged');}
 console.log(JSON.stringify({legacyAwardWriteAttempts:clean.w.length,allReturnPositiveDespiteInjectedFailure:true,failures,scope:'synthetic VM; demonstrates original helper cannot ensure durable new award, not a player incident'},null,2));
})().catch(e=>{console.error(e);process.exitCode=1});

