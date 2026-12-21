'use strict';
// In-memory harness for pin-verified native 30-rhythm-play.jsx. Never write it into the repository.
// Provide window.__scrollAB in a disposable, loopback-only browser before app load:
// {condition:'ON'|'OFF',order:1|2,participantId:'anonymous code',songId:'...',fingerprint:'64hex',settingsFingerprint:'64hex',noteCount:n}.
// The full application, asset server, and saving the result locally are the caller's responsibility.
const crypto=require('node:crypto'),assert=require('node:assert/strict');
const ref='e0f7f44b3aa7cbe2e300a0fb629afa23b995f66a';
const pin='ade2831027456fc46bdeff9098558eb39e87d90f';
function bind(src){
  const data=Buffer.from(src,'utf8');assert.equal(crypto.createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),pin);
  function splice(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,b);}
  const anchor='useEffect(()=>{rhythmScrollSet(scrollChanges,rhythmTravelMsForSpeed(settings.noteSpeed),scrollGroups);return()=>rhythmScrollSet(null);},[scrollChanges,scrollGroups,settings.noteSpeed]);';
  splice(anchor,`useEffect(()=>{const ab=window.__scrollAB; const local=['127.0.0.1','::1','[::1]','localhost'].includes(window.location.hostname);const allow=local&&ab&&ab.songId===song.songId&&difficulty.id==='MASTER'&&['ON','OFF'].includes(ab.condition)&&['sheriruth','grievous_lady','lamia','nnrt'].includes(song.songId)&&!assistOn&&!mirrorOn&&!dungeon; const signed=allow&&ab.condition==='OFF'?[[0,1]]:scrollChanges;rhythmScrollSet(signed,rhythmTravelMsForSpeed(settings.noteSpeed),scrollGroups);return()=>rhythmScrollSet(null);},[scrollChanges,scrollGroups,settings.noteSpeed]);`);
  splice('run.liveLogDownMs=Number(note.timeMs)||0;}', `run.liveLogDownMs=Number(note.timeMs)||0; if(typeof window!=='undefined'&&window.__scrollAB&&['127.0.0.1','::1','[::1]','localhost'].includes(window.location.hostname)&&window.__scrollAB.songId===song.songId&&difficulty.id==='MASTER'&&['ON','OFF'].includes(window.__scrollAB.condition)){const t=run.audio?.songTimeMs?.(); run._scrollABDown={songMs:Number.isFinite(t)?t:null,completed:new Set(run.notes.filter(n=>n.done&&n._rhythmFinalJudgment!=null).map(n=>n.index))};}}`);
  const next='run.finished=true;rhythmSongPlaySignal(false,song.songId);stopFrame();';
  splice(next,`run.finished=true;
    // Local A/B finish must never reach game activity, persistence, result sends or point awards.
    const ab=window.__scrollAB,allowedLocal=['127.0.0.1','::1','[::1]','localhost'].includes(window.location.hostname);
    if(allowedLocal&&ab){
      stopFrame();try{run.audio?.stop?.();RHYTHM_NOTE_SE_RUNTIME.holdStopAll();}catch(_){}
      window.__scrollABResult=null;window.__scrollABIssue=null;
      if(!['sheriruth','grievous_lady','lamia','nnrt'].includes(song.songId)||ab.songId!==song.songId||difficulty.id!=='MASTER'||assistOn||mirrorOn||dungeonRef.current||!['ON','OFF'].includes(ab.condition)||![1,2].includes(ab.order)||!ab.participantId||!ab.fingerprint||!ab.settingsFingerprint){window.__scrollABIssue='比較の条件が異なるため、保存・集計しません';return;}
      const notes=window.__mhTestHooks?.rhythmNoteResults?.(), live=window.__mhTestHooks?.rhythmNotes?.(),failed=run.lifeDepleted===true;
      if(!notes||!live||notes.length!==ab.noteCount||live.length!==ab.noteCount||!notes.every((n,i)=>n.index===i&&live[i]?.index===i)){window.__scrollABIssue='譜面の索引が一致しないため、保存・集計しません';return;}
      // life is depleted when a note is judged, not necessarily at the note's start time.
      const snapshot=failed?run._scrollABDown:null,cutoff=snapshot?.songMs??null;
      const judgments=notes.map(n=>{
        const beyond=failed&&!snapshot?.completed.has(n.index);
        return {index:n.index,judgment:n.done&&!beyond&&['MARVELOUS','EXCELLENT','GREAT','GOOD','BAD','MISS'].includes(n.judgment)?n.judgment:null};
      });
      window.__scrollABResult={participantId:ab.participantId,songId:song.songId,difficulty:'MASTER',fingerprint:ab.fingerprint,settingsFingerprint:ab.settingsFingerprint,condition:ab.condition,order:ab.order,failed,lastReachableMs:cutoff,judgments};return;
    }
    rhythmSongPlaySignal(false,song.songId);stopFrame();`);
  return src;
}
module.exports={bind,ref,pin};
