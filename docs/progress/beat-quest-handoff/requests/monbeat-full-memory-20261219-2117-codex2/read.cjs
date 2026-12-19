// Add read-only probes and optional trial changes to the test response. No file is written.
'use strict';
const assert=require('node:assert/strict');
module.exports=function read(body,variant){
 let text=body.toString();
 function once(key,change){assert.equal(text.split(key).length,2,key);text=text.replace(key,()=>change);}
 const song='          rhythmSongMs: () => {';
 once(song,`          fullMetrics:()=>{
   const run=runRef.current;
   if(!run)return null;
   const info=run.audio.info(),c=info.chunked;
   return {
     song:song.songId,rate:info.rate,durationMs:Math.round(run.audio.durationMs),finished:run.finished,
     chunked:c?{held:c.held,count:c.chunks,decoded:c.decoded,late:c.late,failed:c.failed,
       seams:c.seams,maxDevMs:c.seamMaxDevMs,sec:c.chunkSec}:null,
     inputs:run.inputTimes?.length||0,starts:run.inputLog?.length||0,
     releases:run.releaseLog?.length||0,judgments:run.liveLog?.length||0,
     active:run.activePointers?.size||0,feedback:run.inputFeedbackState?.size||0,
     done:run.notes.reduce((n,v)=>n+(v.done?1:0),0),maxCombo:run.maxCombo,
     score:run.score,
     logMatch:window.fullAudit?.logMatch??null
   };
 },
`+song);
 const cache='  const bakeCache = new Map();';
 once(cache,cache+`
  window.readHudMemory=()=>({
    main:bakeCache.size,small:sp?.smallCache?.size||0,
    smallBytes:sp?[...sp.smallCache.values()].reduce((a,v)=>a+v.canvas.width*v.canvas.height*4,0):0
  });`);
 const chunks='  const liveLongChunks = new Set();';
 once(chunks,chunks+`
  window.readAudioMemory=()=>[...liveLongChunks].map(m=>[...m].map(([k,c])=>[k,bufferBytes(c.buffer)]));`);
 const log=variant.includes('log');
 if(log){
   const left=text.indexOf('const RHYTHM_LIVE_LOG_SECTIONS ='),right=text.indexOf('const RHYTHM_LUCK_GAUGE_MAX =',left);
   assert(left>0&&right>left);
   once(text.slice(left,right),require('./log-source.cjs').helpers(true));
   once('    (run.liveLog || (run.liveLog = [])).push([Number(note.timeMs) || 0, judgment]);','');
   once('const liveLog = rhythmLiveLogSections(run.liveLog, liveLogEndMs);',
        'const liveLog = rhythmLiveLogSections(run.notes, liveLogEndMs, RHYTHM_LIVE_LOG_SECTIONS, true);');
 }
 const pick='const liveLogPick = rhythmLiveLogPick(run.liveLog, liveLogEndMs, liveLogDownMs);';
 const alt='const liveLogPick = rhythmLiveLogPick(run.notes, liveLogEndMs, liveLogDownMs, RHYTHM_LIVE_LOG_SECTIONS, true);';
 once(pick,(log?alt:pick)+`
   // Check equivalent aggregation once at the end, recording scalar counters only.
   {
     const rows=run.notes.filter(n=>n._rhythmFinalJudgment).map(n=>[Number(n.timeMs)||0,n._rhythmFinalJudgment]);
     const calculated=[rhythmLiveLogSections(rows,liveLogEndMs),rhythmLiveLogPick(rows,liveLogEndMs,liveLogDownMs)];
     window.fullAudit={logMatch:JSON.stringify(calculated)===JSON.stringify([liveLog,liveLogPick]),
       counted:liveLog.reduce((n,v)=>n+v.total,0),judgments:run.liveLog?.length||0,
       inputs:run.inputTimes?.length||0,starts:run.inputLog?.length||0,releases:run.releaseLog?.length||0,
       done:run.notes.reduce((n,v)=>n+(v.done?1:0),0),score:run.score,maxCombo:run.maxCombo,
       counts:{...run.counts},durationMs:liveLogEndMs};
   }`);
 if(variant.includes('head')){
   const old='freeHead: !loop && androidDevice()';
   once(old,'freeHead: !loop && (androidDevice() || (!autoStart && !quest && !chunked && options?.atMs == null && iosDevice()))');
 }
 return Buffer.from(text);
};
