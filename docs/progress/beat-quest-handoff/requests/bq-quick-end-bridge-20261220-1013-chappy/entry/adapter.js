// Candidate: no storage, no award, no UI. Wallet receives a bare intent, never a paid result.
// The host may install the acquire routine only after ALL legacy writers are instrumented.
// Lease must synchronously stop new Quick work; drained() must await every pre-existing child.
// A clean receipt must attest to the same run and generation until release, not a timer delay.
const makeBqEncounterBoundary = ({ enabled, provider, nextId }) => {
  const mark = Symbol('bqEncounter');
  let view=0, waiting=null, current=null, chartExpected=false, insideChart=false;
  const finals=new WeakMap();
  const safe=(f, fallback=false)=>{try{return f();}catch{return fallback;}};
  const release=t=>{if(t&&!t.closed){t.closed=true;safe(()=>t.lease?.release());}};
  const forget=(all=false)=>{++view; if(waiting)waiting.invalid=true;
    if(all && current){release(current);current=null;}};
  const stamp=()=> enabled() ? view : null;
  const begin=async (stamp0,kind,update,form)=>{
    if(stamp0===null)return update(form);
    if(stamp0!==view||waiting)return false;
    const p=safe(provider,null);
    if(!p || p.coverageComplete!==true || !safe(()=>p.hasActiveRun()===true))return update(form);
    const t={kind,host:p,offer:p.offerIntent?.bind(p),closed:false,id:null,lease:null}; waiting=t;
    const valid=()=>waiting===t&&!t.invalid&&!t.closed&&view===stamp0&&safe(provider,null)===p&&safe(()=>t.lease.current()===true);
    try{
      t.lease=p.acquire(kind); if(!t.lease||!valid())return false;
      const clean=await t.lease.drained();
      if(clean!==true||!valid())return false;
      t.id=nextId(); if(typeof t.id!=='string'||!t.id||typeof t.lease.runId!=='string'||!t.lease.runId)return false;
      let made=null;
      const ok=await update(s=>{
        if(!valid() || s.entryRead!=='ready' || s.tavernPending || (s.battle&&!s.battle.over))return null;
        const v=form(s); if(!v?.battle?.run)return null;
        made={...v,battle:{...v.battle,run:{...v.battle.run,[mark]:t}}};return made;
      });
      if(ok!==true||!made)return false;
      // The gameplay save cannot be undone after its callback has run. Report its TRUE result,
      // suppress only background entitlement if navigation changed while the save was in flight.
      if(!valid())return true;
      if(current)release(current); current=t; ++view;return true;
    } catch{return false;} finally{if(waiting===t)waiting=null;if(current!==t)release(t);}
  };
  const confirmed=(b,l,storyMark)=>{
    const t=b?.run?.[mark]; if(!t||t!==current||t.closed||!b.run.ended||!b.over)return null;
    const kind=b.run.story?'story':b.run.train?'training':null;
    if(!kind||t.kind!==kind||!l||finals.get(l)?.run?.[mark]!==t||l[kind==='story'?'story':'train']!==b.run[kind==='story'?'story':'train'])return null;
    if(kind==='story'&&l.won===true&&storyMark===undefined)return null;
    const eligible=b.over==='win'&&l.won===true&&((kind==='story'&&storyMark===true)||kind==='training')&&safe(provider,null)===t.host&&safe(()=>t.lease.current()===true);
    const intent=eligible?Object.freeze({battleId:t.id,quickRunId:t.lease.runId,kind,loops:1}):null;
    current=null;
    try{if(intent)safe(()=>t.offer(intent));}finally{release(t);}return intent;
  };
  const observeUpdate=async(update,form)=>{
    let result=null;
    const ok=await update(s=>{result=form(s);return result;});
    if(ok===true&&result?.battle?.run?.[mark]&&result.last){finals.set(result.last,result.battle);confirmed(result.battle,result.last);}
    return ok;
  };
  const rejectedStory=l=>{const t=finals.get(l)?.run?.[mark];if(t&&t===current){current=null;release(t);}};
  const chart=()=>{chartExpected=true;};
  const route=(from,to)=>{
    if(from===to)return;
    if(from==='RHYTHM_QUEST'&&to==='RHYTHM_PLAY'&&chartExpected){chartExpected=false;insideChart=true;forget(false);return;}
    chartExpected=false;
    if(from==='RHYTHM_PLAY'&&insideChart&&to==='RHYTHM_QUEST'){insideChart=false;return;}
    if(from==='RHYTHM_QUEST'||insideChart){insideChart=false;forget(true);}
  };
  return {stamp,begin,observeUpdate,forget,confirmed,rejectedStory,route,chart};
};

