// Synthetic helpers + *unaltered body* of main's awardRhythmPlayRunLoops, injected below by the test harness.
// Numbers and recipients here are fixture inputs; not real rates or production helper correctness claims.
async function projectIsolatedBqAward(s,b) {
 const f=b.recipients,ref=v=>({current:v});
 const runMode='quick',difficulty=b.difficulty,breederName='fixture',breederXp=s.breederXp,gold=s.gold;
 const RHYTHM_PLAY_RUN_LOOP_SCALE=1,BREAKTHROUGH_ITEM_ID='psyche',HERO_PROOF_SHARD_ITEM_ID='shards',BATTLE_MODE_QUICK='quick';
 const mainHero={masuId:f[0]},slots=f.slice(1).map(masuId=>({masuId})),monsterRosterIds=f,masuMons=s.masuMons;
 const autoRepeatRef=ref(true),masuMonsRef=ref(s.masuMons),ownedItemsRef=ref(s.ownedItems),quickRewardPolicyRunRef=ref(b.rewardPolicy),autoRepeatBondAwardMasuIdsRef=ref(s.runBondIds),quickRunProgressRef=ref(s.quickProgress),quickClearCounts=s.quickClearCounts;
 const runRewardMultipliers=()=>({goldMult:1,xpMult:1}),applyQuickXpPolicy=x=>x,applyQuickDiamondPolicy=x=>x,applyQuickPsychePolicy=x=>x;
 const xpForWavesClearedInMode=()=>10,goldForWavesClearedInMode=()=>5,bondXpForWavesClearedInMode=()=>6,clearPsycheReward=()=>2,heroProofShardClearReward=()=>1;
 const buildRunBondAwards=({gain,heroMasuId,participantMasuIds})=>[heroMasuId,...participantMasuIds].map((masuId,i)=>({masuId,gain:i===0?gain:gain/2}));
 const applyBondXpGain=(m,g,cap)=>({masu:{...m,bond:m.bond+g}}),ownedItemCount=(o,k)=>o[k]||0,levelInfo=x=>({level:Math.floor(x/10)+1});
 const setBreederXp=x=>s.breederXp=x,setBreederPoints=fn=>s.breederPoints=fn(s.breederPoints),setGold=x=>s.gold=x,setMasuMons=x=>s.masuMons=x,setOwnedItems=x=>s.ownedItems=x;
 const setQuickClearCounts=fn=>s.quickClearCounts=fn(s.quickClearCounts),clearCountKey=()=> 'fixture-quick-clear';
 const storeSet=async(k,v)=>{switch(k){case 'mh_breeder_points_granted':s.breederPointsGranted=v;break;case 'mh_breeder_xp':case 'mh_breeder_points':case 'mh_gold':case 'mh_masu_mons':case 'mh_owned_items':case 'fixture-quick-clear':break;default:throw Error('new effect '+k);}return true;}; // fixture only; no window/localStorage
 const saveMissionProgress=async(action)=>{if(action!=='quickClear')throw Error('effect');const m=s.missions;m.daily[b.missionDay]=(m.daily[b.missionDay]||0)+1;m.weekly[b.missionWeek]=(m.weekly[b.missionWeek]||0)+1;};
 const addAssistantBond=action=>{if(action!=='quickClear')throw Error('effect');const xp=(s.assistantBonds[b.assistant]||0)+1;s.assistantBonds[b.assistant]=xp;
   // force one threshold in fixture to put late effects inside the same atomic commit.
   if(xp===10){const item=b.assistant+':10';s.profileFrames.push(item);s.assistantLife.facts.push(item);s.gifts.push(item);s.assistantRewardMarks.v2.push(item);}
 };
 const addQuickRunProgressRewards=(xp,g)=>{s.quickProgress.xp+=xp;s.quickProgress.gold+=g;},countQuickRunLoop=()=>s.quickProgress.loops++;
 /* EXACT_AWARD_FROM_CHECKOUT */
 await awardRhythmPlayRunLoops(1,1,{cleared:true});s.runBondIds=autoRepeatBondAwardMasuIdsRef.current;return s;
}
