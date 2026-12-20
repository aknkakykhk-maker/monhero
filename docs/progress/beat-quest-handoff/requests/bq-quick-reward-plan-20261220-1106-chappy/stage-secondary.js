'use strict';
// Offline companion to stageBqQuickCoreV1. No persistence or live store; one assistant threshold only.
// Frozen at battle acceptance: versioned game rules + chosen assistant + authoritative baseline
// + acceptedAt + already captured random choice. Entropy is never generated or advanced here.
const stageBqQuickInspectV1=(snapshot,finish)=>{
 const core=stageBqQuickCoreV1(snapshot,finish);
 if(core.status!=='inspect-only'||!core.diagnostic.thresholds.length)return core;
 if(core.diagnostic.thresholds.length!==1)return core;
 const hold=reason=>({...core,reason});
 try{
  const v=snapshot.values, now=finish.acceptedAt, id=finish.assistantId, level=core.diagnostic.thresholds[0].to;
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const keys=[PROFILE_FRAME_OWNED_KEY,'mh_gifts',ASSISTANT_BOND_REWARDS_KEY,ASSISTANT_BOND_REWARDS_V2_KEY,ASSISTANT_LIFE_GIFT_LIKES_KEY,ASSISTANT_LIFE_DIARY_KEY,...ASSISTANT_LIST.map(w=>assistantBondKeyFor(w.id))];
  if(keys.some(k=>!own(v,k)))return hold('assistant-snapshot-incomplete');
  if(!Array.isArray(v[PROFILE_FRAME_OWNED_KEY])||!Array.isArray(v.mh_gifts))return hold('assistant-snapshot-invalid');
  const next={...core.diagnostic.stagedValues};
  const frames=profileFramesEarnedAt(id,level,v[PROFILE_FRAME_OWNED_KEY]);
  if(frames.length)next[PROFILE_FRAME_OWNED_KEY]=normalizeOwnedProfileFrames([...v[PROFILE_FRAME_OWNED_KEY],...frames]);

  // An assistant level-up pays previously missed milestones for *all* unlocked partners.
  const levels=Object.fromEntries(ASSISTANT_LIST.map(w=>[w.id,
    !assistantUnlockedBy(w.id,finish.seenStories)||!assistantPartnerAllowed(finish.partner,w.id)?0:
     assistantBondLevelOf(normalizeAssistantBond(own(next,assistantBondKeyFor(w.id))?next[assistantBondKeyFor(w.id)]:v[assistantBondKeyFor(w.id)]).points)]));
  const grant=buildAssistantBondRewardGrant({gifts:v.mh_gifts,delivered:v[ASSISTANT_BOND_REWARDS_KEY],deliveredV2:v[ASSISTANT_BOND_REWARDS_V2_KEY],levels,now});
  if(grant.changed){if(grant.granted.length)next.mh_gifts=grant.gifts;next[ASSISTANT_BOND_REWARDS_V2_KEY]=grant.deliveredV2;}

  const table=typeof ASSISTANT_LIFE_GIFT_LIKES!=='undefined'&&ASSISTANT_LIFE_GIFT_LIKES[id];
  if(assistantLifeEnabled()&&table){
    const likes=normalizeAssistantLifeGiftLikes(v[ASSISTANT_LIFE_GIFT_LIKES_KEY]);
    const ft=assistantLifeFurnEnabled()&&typeof ASSISTANT_LIFE_FURN_LIKES!=='undefined'&&ASSISTANT_LIFE_FURN_LIKES[id];
    const so=assistantLifeSoloOn()&&typeof ASSISTANT_LIFE_SOLO_LIKES!=='undefined'&&ASSISTANT_LIFE_SOLO_LIKES[id];
    const remaining=[...(table.like||[]),...((so&&so.like)||[]),...((ft&&ft.like)||[])].filter(k=>!likes.known[id]?.[k]);
    if(remaining.length){
      const draws=finish.hintRolls;if(!Array.isArray(draws)||draws.length!==1||!Number.isFinite(draws[0])||draws[0]<0||draws[0]>=1)return hold('missing-immutable-hint-draw');
      const key=remaining[Math.floor(draws[0]*remaining.length)%remaining.length], known={...likes.known,[id]:{...likes.known[id],[key]:'told'}};
      next[ASSISTANT_LIFE_GIFT_LIKES_KEY]={known,told:[...likes.told,{who:id,key,day:assistantPeerDayKey(now),lv:level}].slice(-8)};
      const item=assistantLifeGiftOf(key)||assistantLifeFurnOf(key);
      if(item){const day=assistantLifeDayKey(now), prior=normalizeAssistantLifeDiary(v[ASSISTANT_LIFE_DIARY_KEY]);
        const cur=prior.day===day?prior:{day,items:[],slots:[]};
        const text=(assistantLifeName(id)+'が好きなものを教えてくれた('+item.emoji+' '+item.name+')').slice(0,80);
        next[ASSISTANT_LIFE_DIARY_KEY]={day,items:[...cur.items,{t:assistantLifeClock(now),text,ids:[id],kind:'gift'}].slice(-ASSISTANT_LIFE_DIARY_MAX),slots:cur.slots};}
    }
  }
  return {status:'inspect-only',payable:false,reason:'authority-and-writer-migration-required',diagnostic:structuredClone({...core.diagnostic,examinedKeys:[...new Set([...core.diagnostic.examinedKeys,...keys])],stagedValues:next,consumedMilestone:level})};
 }catch(e){return hold('assistant-snapshot-unhandled');}
};
