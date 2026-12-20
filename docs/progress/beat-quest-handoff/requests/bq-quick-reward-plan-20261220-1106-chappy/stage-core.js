'use strict';
// Load after the pinned game helpers and stage-missions.js. NO storage/React/network API.
// Inputs: a consistent JSON snapshot of resolved values (NOT bare IDB/localStorage strings).
// Inspect-only; deliberately has no commit/publication capability even for a fully modeled subset.
const stageBqQuickCoreV1 = (snapshot, finish) => {
 const hold = (reason) => ({status:'hold',reason,payable:false});
 const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const nat = x=>Number.isSafeInteger(x)&&x>=0;
 const safe = x=>{if(!nat(x))throw Error('unsafe number');return x};
 try{
  if(!obj(finish)||!['story','training'].includes(finish.kind)||finish.won!==true||finish.final!==true)return hold('not-final-victory');
  if(!nat(finish.acceptedAt)||!Number.isFinite(new Date(finish.acceptedAt).valueOf()))return hold('invalid-award-clock');
  if(!nat(finish.count)||finish.count>32)return hold('unsupported-batch'); // deliberately bounded offline evaluator; one per accepted win.
  if(!finish.count)return {status:'no-reward',payable:false};
  if(!obj(snapshot)||!obj(snapshot.values)||!Array.isArray(finish.participants)||!Array.isArray(finish.rosterIds)||
     typeof finish.autoRepeat!=='boolean'||typeof finish.missionBlocked!=='boolean'||!['growth','diamond','psyche'].includes(finish.policy)||
     typeof finish.assistantId!=='string'||!Array.isArray(finish.seenStories)||!obj(finish.partner)||
     !own(finish,'heroMasuId')||!own(QUICK_DIFFICULTY_SETTINGS,finish.difficulty))return hold('context-missing');
  const v=snapshot.values, markKey='mh_mission_renew_v1', quickKey=clearCountKey(BATTLE_MODE_QUICK,finish.difficulty);
  const id=normalizeAssistantId(finish.assistantId);
  if(id!==finish.assistantId||!ASSISTANT_LIST.some(x=>x.id===id))return hold('unknown-assistant');
  const bondKey=assistantBondKeyFor(id);
  const keys=['mh_breeder_xp','mh_breeder_points','mh_breeder_points_granted','mh_gold','mh_owned_items','mh_masu_mons',quickKey,'mh_missions',markKey,bondKey];
  if(keys.some(k=>!own(v,k)))return hold('incomplete-baseline');
  if(!['mh_breeder_xp','mh_breeder_points','mh_breeder_points_granted','mh_gold',quickKey].every(k=>nat(v[k]))||
     !Array.isArray(v.mh_masu_mons)||!obj(v.mh_owned_items)||!obj(v.mh_missions)||!(v[markKey]===null||normalizeMissionRenewMark(v[markKey]))||
     !(v[bondKey]===null||obj(v[bondKey])))return hold('baseline-type');
  const next=Object.create(null), set=(k,value)=>{next[k]=value}, now=finish.acceptedAt;
  // Exact helpers from awardRhythmPlayRunLoops. Mode/eligibility is fixed by this route.
  const mode=BATTLE_MODE_QUICK, diff=finish.difficulty, policy=finish.policy, count=finish.count, s=quickDifficultySetting(diff);
  const xpMult=Number(s.xp)||Number(s.score)||1, goldMult=Number(s.gold)||1;
  const gain=per=>safe(Math.floor(per*count));
  const xp=gain(applyQuickXpPolicy(xpForWavesClearedInMode(10,xpMult,mode),mode,policy));
  const gold=gain(applyQuickDiamondPolicy(goldForWavesClearedInMode(10,goldMult,mode),mode,policy));
  const bond=gain(applyQuickXpPolicy(bondXpForWavesClearedInMode(10,xpMult,mode),mode,policy));
  const psyche=gain(applyQuickPsychePolicy(clearPsycheReward(diff),mode,policy)), shard=gain(heroProofShardClearReward({runMode:mode,difficulty:diff}));
  const beforeLevel=levelInfo(v.mh_breeder_xp).level; let afterLevel=beforeLevel;
  if(xp){ const total=safe(v.mh_breeder_xp+xp); set('mh_breeder_xp',total); afterLevel=levelInfo(total).level;
    if(afterLevel>beforeLevel){set('mh_breeder_points',safe(v.mh_breeder_points+(afterLevel-beforeLevel)));set('mh_breeder_points_granted',afterLevel-1);} }
  if(gold)set('mh_gold',safe(v.mh_gold+gold));
  const awards=buildRunBondAwards({gain:bond,heroMasuId:finish.heroMasuId,participantMasuIds:finish.participants,monsterRosterIds:finish.rosterIds,masuMons:v.mh_masu_mons});
  if(awards.length){ const by=new Map(awards.map(x=>[String(x.masuId),x.gain]));
    set('mh_masu_mons',v.mh_masu_mons.map(m=>by.has(String(m.id))?applyBondXpGain(m,by.get(String(m.id)),finish.autoRepeat?beforeLevel:null).masu:m)); }
  if(psyche||shard){const items={...v.mh_owned_items}; for(const [k,n] of [[BREAKTHROUGH_ITEM_ID,psyche],[HERO_PROOF_SHARD_ITEM_ID,shard]])if(n)items[k]=safe(ownedItemCount(items,k)+n);
    set('mh_owned_items',items);}
  set(quickKey,safe(v[quickKey]+count));
  if(!finish.missionBlocked)set('mh_missions',stageBqQuickMissionsV1(v.mh_missions,v[markKey],now,count));
  const thresholds=[];let state=normalizeAssistantBond(v[bondKey]);
  if(assistantUnlockedBy(id,finish.seenStories)&&assistantPartnerAllowed(finish.partner,id))for(let i=0;i<count;i++){
    const before=assistantBondLevelOf(state.points), r=gainAssistantBond(state,'quickClear',now);
    if(!r.changed)continue;state=r.state;set(bondKey,state);const after=assistantBondLevelOf(state.points);if(after>before)thresholds.push({iteration:i+1,from:before,to:after});
  }
  // This structure is intentionally NOT an atomic write recipe. No receipt, no grant or paid state.
  return {status:'inspect-only',payable:false,reason:thresholds.length?'assistant-milestone-unresolved':'authority-and-writer-migration-required',
    diagnostic:structuredClone({examinedKeys:keys,stagedValues:next,gains:{xp,gold,bond,psyche,shard},beforeLevel,afterLevel,awards,thresholds,
       autoRepeatBondAwardMasuIds:finish.autoRepeat?awards.map(x=>x.masuId):[],growthNoticeNeeded:xp>0&&afterLevel>beforeLevel})};
 }catch(e){return hold('unsafe-or-malformed-baseline');}
};
