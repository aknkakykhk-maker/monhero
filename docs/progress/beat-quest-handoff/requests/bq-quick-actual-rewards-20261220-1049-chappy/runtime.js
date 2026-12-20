'use strict';
// Local-only audit host. Full game data, formulas, serialization, secondary rewards;
// synthetic React inputs/setters, fixed fixture clock and random values. App not mounted.
window.__e2eReward=async opts=>{
 if(location.hostname!=='127.0.0.1')throw Error('fixture origin required');
 const ref=current=>({current}), useCallback=(fn)=>fn, idle=()=>{}, ui={};
 const rand=Math.random, now=Date.now;Date.now=()=>Date.parse('2026-12-20T01:00:00Z');Math.random=()=>0.28;
 const writes=[],failures=[];const put=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){if(k.startsWith('mh_')&&!k.includes('storage_test'))writes.push(k);return put.call(this,k,v)};
 
 const originalSet=window.setTimeout;
 const mainHero={id:'mocchi',masuId:'a'}, slots=[{id:'mocchi',masuId:'b'}],monsterRosterIds=['a','b','c'];
 const masuMons=['a','b','c'].map(id=>({id,baseId:'mocchi',bondXp:0,bondLevel:1}));
 const masuMonsRef=ref(masuMons),ownedItemsRef=ref({}),ownedProfileFramesRef=ref([]),missionsRef=ref(normalizeMissions({})),
   quickRunProgressRef=ref({loops:3,xp:0,gold:0,finished:false}), autoRepeatRef=ref(true),autoRepeatBondAwardMasuIdsRef=ref([]),
   quickRewardPolicyRunRef=ref(opts.policy),assistantBondsRef=ref({mua:{...normalizeAssistantBond(null),points:opts.points}}),
   selectedAssistantIdRef=ref('mua'),assistantPartnerRef=ref({v:1,mode:'all',first:null,unlocked:[],noticed:[]}),
   rhythmEventStorySeenRef=ref([]), assistantBondRewardAgainRef=ref(false),assistantBondRewardRunningRef=ref(false), debugBattleRef=ref(false);
 const breederXp=49,breederName='架空',gold=100,quickClearCounts={},runMode='quick',difficulty=opts.difficulty,onboardingPreview=false;
 const setBreederPoints=fn=>{ui.points=fn(ui.points||0)},setBreederXp=x=>ui.xp=x,setGold=x=>ui.gold=x,setMasuMons=idle,
   setOwnedItems=idle,setGifts=idle,setMissions=idle,setQuickClearCounts=idle,setQuickRunProgress=idle,setAssistantBonds=idle,setAssistantBondUp=idle,setOwnedProfileFrames=idle;
 const growthFxBreederLevel=idle,growthFxAssistantBond=idle;
 const giftWriteChainRef=ref(Promise.resolve());

 // Wait for concrete outputs expected in the two threshold fixtures; no general claim that a timer drains game writers.
 const pending=()=>new Promise(ok=>originalSet(ok,7));
 const realSeed={
  mh_breeder_xp:breederXp, mh_breeder_points:0, mh_breeder_points_granted:levelInfo(breederXp).level-1, mh_gold:gold, mh_masu_mons:masuMons,
  mh_owned_items:{}, [clearCountKey('quick',opts.difficulty)]:0, mh_missions:missionsRef.current,
  mh_assistant_bond_v1:assistantBondsRef.current.mua, mh_profile_frame_owned_v1:[], mh_gifts:[],
  mh_assistant_bond_rewards_v1:null,mh_assistant_bond_rewards_v2:null,
  mh_assistant_life_likes_v1:{known:{},told:[]}, mh_assistant_life_diary_v1:{day:'2026-12-20',items:[],slots:[]}
 };
 for(const [k,v] of Object.entries(realSeed))put.call(localStorage,k,JSON.stringify(v));
 const wanted=new Set(Object.keys(realSeed));
 /* APP-CLOSURES */
 const prev={...Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('mh_')))};
 const ret=await awardRhythmPlayRunLoops(opts.count,2,{rewardDifficulty:difficulty,rewardMode:'quick',rewardPolicy:opts.policy});
 const writesAtReturn=writes.slice();
 await giftWriteChainRef.current;
 if(opts.points===796 && opts.count>0){
  const joined=()=>!assistantBondRewardRunningRef.current && ['mh_gifts','mh_assistant_bond_rewards_v2','mh_assistant_life_likes_v1','mh_assistant_life_diary_v1'].every(k=>writes.includes(k));
  for(let i=0;i<100&&!joined();i++)await pending();
  if(!joined())throw Error('expected assistant reward group did not reach storage');
 }
 const state={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('mh_')&&localStorage.getItem(k)!==prev[k])state[k]=JSON.parse(localStorage.getItem(k));}
 const expectedState=Object.fromEntries([...wanted].sort().map(k=>[k,JSON.parse(localStorage.getItem(k))]));
 const diff={...state}, summary={keys:Object.keys(diff).sort(), writeCount:writes.filter(x=>Object.hasOwn(diff,x)).length, writesAtReturn:writesAtReturn.filter(x=>Object.hasOwn(diff,x)),lateWrites:writes.slice(writesAtReturn.length).filter(x=>Object.hasOwn(diff,x)), ui,quick:quickRunProgressRef.current,ret,
  daily:state.mh_missions?.daily?.quickClears,weekly:state.mh_missions?.weekly?.quickClears,monthly:state.mh_missions?.monthly?.quickClears??null,
  bond:state.mh_assistant_bond_v1?.points, frames:state.mh_profile_frame_owned_v1?.length??0,gifts:state.mh_gifts?.length??0,
  hint:state.mh_assistant_life_likes_v1?.told, diary:state.mh_assistant_life_diary_v1?.items?.length??0, policies:[QUICK_REWARD_POLICY_GROWTH,QUICK_REWARD_POLICY_DIAMOND,QUICK_REWARD_POLICY_PSYCHE], failures, initial:realSeed, expectedState, state};
 Storage.prototype.setItem=put;Date.now=now;Math.random=rand;return summary;
};

// Legacy caller: a legitimate non-Quick mission increment in a separate already-open old tab.
// Real main mission normalization, actual storeGet/Set and persistent localStorage; synthetic refs only.
window.__bqOpenOldMission=async()=>{
 if(location.hostname!=='127.0.0.1')throw Error('fixture origin required');
 const debugBattleRef={current:false},runHasDebugOnlyMonster=()=>false,setMissions=()=>{};
 const missionsRef={current:normalizeMissions(await storeGet('mh_missions',{}))};
 /* MISSION-WRITER */
 const brief=x=>[x.daily.quickClears||0,x.weekly.quickClears||0,x.daily.beatPlays||0];
 window.__bqOldMissionAction=async()=>{
  const onDiskBefore=brief(await storeGet('mh_missions',null,false,true));
  const heldInOldPage=brief(missionsRef.current);
  await saveMissionProgress('beatPlay');
  return {trigger:'old normal beatPlay mission +1 through unmodified main writer',onDiskBefore,heldInOldPage};
 };
};
