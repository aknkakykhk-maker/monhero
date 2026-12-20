'use strict';
// Local-only audit host. Full game data, formulas, serialization, secondary rewards;
// synthetic React inputs/setters, fixed fixture clock and random values. App not mounted.
window.__e2eReward=async opts=>{
 if(location.hostname!=='127.0.0.1')throw Error('fixture origin required');
 const ref=current=>({current}), useCallback=(fn)=>fn, idle=()=>{}, ui={};
 const rand=Math.random, now=Date.now;Date.now=()=>opts.now;Math.random=()=>opts.roll??0.28;
 const writes=[],failures=[];const put=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){if(k.startsWith('mh_')&&!k.includes('storage_test'))writes.push(k);return put.call(this,k,v)};
 
 const originalSet=window.setTimeout;
 const mainHero={id:'mocchi',masuId:opts.hero??'a'}, slots=(opts.party||['b']).map(masuId=>({id:'mocchi',masuId})),monsterRosterIds=['masu:a','masu:c','masu:d','masu:c','absent','masu:absent'];
 const who=opts.assistant||'mua', bondKey=assistantBondKeyFor(who), bonusKey=clearCountKey('quick',opts.difficulty);
 const legacyMark=opts.switchMode?missionRenewMarkAt(opts.now):null;
 setMissionRenewMark(legacyMark);
 const partner=opts.partner||{v:1,mode:'all',first:null,unlocked:[],noticed:[]},seen=opts.seen||[];
 const oldM=normalizeMissions({},opts.previousPeriod??opts.now);
 oldM.daily={...oldM.daily,battles:5,login:1,oldMarker:11,quickClears:opts.daily??2};
 oldM.weekly={...oldM.weekly,battles:45,wins:15,quickClears:opts.weekly??9};
 oldM.monthly={...oldM.monthly,wins:1};
 const masuMons=['a','b','c','d','e'].map((id,i)=>({id,baseId:'mocchi',bondXp:i===4?1500:0,bondLevel:1,fixtureExtra:'preserve'}));
 const masuMonsRef=ref(masuMons),ownedItemsRef=ref({otherItem:79,[BREAKTHROUGH_ITEM_ID]:13,[HERO_PROOF_SHARD_ITEM_ID]:11}),ownedProfileFramesRef=ref([]),missionsRef=ref(oldM),
   quickRunProgressRef=ref({loops:3,xp:0,gold:0,finished:false}), autoRepeatRef=ref(opts.auto!==false),autoRepeatBondAwardMasuIdsRef=ref([]),
   quickRewardPolicyRunRef=ref(opts.policy),assistantBondsRef=ref({...opts.otherBonds,[who]:{...normalizeAssistantBond(null),points:opts.points,...opts.initialBond}}),
   selectedAssistantIdRef=ref(who),assistantPartnerRef=ref(partner),
   rhythmEventStorySeenRef=ref(seen), assistantBondRewardAgainRef=ref(false),assistantBondRewardRunningRef=ref(false), debugBattleRef=ref(false);
 const breederXp=opts.breederXp??49,breederName='架空',gold=100,quickClearCounts={[opts.difficulty]:3},runMode='quick',difficulty=opts.difficulty,onboardingPreview=false;
 const setBreederPoints=fn=>{ui.points=fn(ui.points??8)},setBreederXp=x=>ui.xp=x,setGold=x=>ui.gold=x,setMasuMons=idle,
   setOwnedItems=idle,setGifts=idle,setMissions=idle,setQuickClearCounts=idle,setQuickRunProgress=idle,setAssistantBonds=idle,setAssistantBondUp=idle,setOwnedProfileFrames=idle;
 const growthFxBreederLevel=idle,growthFxAssistantBond=idle;
 const giftWriteChainRef=ref(Promise.resolve());

 // Wait for concrete outputs expected in the two threshold fixtures; no general claim that a timer drains game writers.
 const pending=()=>new Promise(ok=>originalSet(ok,7));
 const realSeed={
  mh_breeder_xp:breederXp, mh_breeder_points:8, mh_breeder_points_granted:levelInfo(breederXp).level-1, mh_gold:gold, mh_masu_mons:masuMons,
  mh_owned_items:ownedItemsRef.current,[bonusKey]:3, mh_missions:missionsRef.current,
  [bondKey]:assistantBondsRef.current[who],mh_mission_renew_v1:legacyMark, mh_profile_frame_owned_v1:[], mh_gifts:opts.gifts||[],
  mh_assistant_bond_rewards_v1:opts.delivered||null,mh_assistant_bond_rewards_v2:opts.deliveredV2||null,
  mh_assistant_life_likes_v1:opts.likes||{known:{},told:[]}, mh_assistant_life_diary_v1:opts.diary||{day:'2026-12-20',items:[],slots:[]}
 };
 if(opts.exhaustHints){const all=[...(ASSISTANT_LIFE_GIFT_LIKES[who]?.like||[]),...(ASSISTANT_LIFE_FURN_LIKES[who]?.like||[]),...(ASSISTANT_LIFE_SOLO_LIKES[who]?.like||[])];realSeed.mh_assistant_life_likes_v1={known:{[who]:Object.fromEntries(all.map(k=>[k,'told']))},told:[]};}
 for(const w of ASSISTANT_LIST)if(!Object.hasOwn(realSeed,assistantBondKeyFor(w.id)))realSeed[assistantBondKeyFor(w.id)]=assistantBondsRef.current[w.id]||null;
 for(const [k,v] of Object.entries(realSeed))put.call(localStorage,k,JSON.stringify(v));
 const baseline=structuredClone(realSeed);
 const finish={kind:opts.kind||'story',won:true,final:true,count:opts.count,acceptedAt:opts.now,policy:opts.policy,difficulty:opts.difficulty,heroMasuId:mainHero.masuId,participants:slots.map(s=>s.masuId),rosterIds:monsterRosterIds,assistantId:who,partner,seenStories:seen,autoRepeat:opts.auto!==false,missionBlocked:false,hintRolls:[opts.roll??0.28]};
 const wanted=new Set(Object.keys(realSeed));
 /* APP-CLOSURES */
 const prev={...Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('mh_')))};
 const ret=await awardRhythmPlayRunLoops(opts.count,2,{rewardDifficulty:difficulty,rewardMode:'quick',rewardPolicy:opts.policy});
 const writesAtReturn=writes.slice();
 await giftWriteChainRef.current;
 if(opts.points===796 && opts.count>0){
  const joined=()=>!assistantBondRewardRunningRef.current && (opts.expectGroup||['mh_gifts','mh_assistant_bond_rewards_v2','mh_assistant_life_likes_v1','mh_assistant_life_diary_v1']).every(k=>writes.includes(k));
  for(let i=0;i<100&&!joined();i++)await pending();
  if(!joined())throw Error('expected assistant reward group did not reach storage');
 }
 const state={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('mh_')&&localStorage.getItem(k)!==prev[k])state[k]=JSON.parse(localStorage.getItem(k));}
 const expectedState=Object.fromEntries([...wanted].sort().map(k=>[k,JSON.parse(localStorage.getItem(k))]));
 const summary={baseline,finish,expectedState,state,ret,writesAtReturn,lateWrites:writes.slice(writesAtReturn.length),quick:quickRunProgressRef.current};
 Storage.prototype.setItem=put;Date.now=now;Math.random=rand;return summary;
};
