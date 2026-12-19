'use strict';
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const {source,helpers}=require('./log-source.cjs');
const play=source(1,true);
assert(!/run\.liveLog\b/.test(play));
assert(play.includes('const liveLog=rhythmLiveLogSections(run.notes,liveLogEndMs,RHYTHM_LIVE_LOG_SECTIONS,true);'));
assert(play.includes('const liveLogPick=rhythmLiveLogPick(run.notes,liveLogEndMs,liveLogDownMs,RHYTHM_LIVE_LOG_SECTIONS,true);'));
assert(play.includes('note.done=true;note._rhythmFinalJudgment=judgment;'));
const before=vm.runInNewContext(helpers(false)+';[rhythmLiveLogSections,rhythmLiveLogPick]');
const after=vm.runInNewContext(helpers(true)+';[rhythmLiveLogSections,rhythmLiveLogPick]');
const encode=JSON.stringify;
let tests=0;
function compare(notes,ms,downs){
 const rows=notes.filter(x=>x._rhythmFinalJudgment).map(x=>[Number(x.timeMs)||0,x._rhythmFinalJudgment]).reverse();
 for(const count of [1,3,8,17]){
   const sections=encode(before[0](rows,ms,count));
   assert.equal(encode(after[0](notes,ms,count,true)),sections);
   assert.equal(encode(after[0](rows,ms,count)),sections);
   for(const down of downs){
     const pick=encode(before[1](rows,ms,down,count));
     assert.equal(encode(after[1](notes,ms,down,count,true)),pick);
     assert.equal(encode(after[1](rows,ms,down,count)),pick);
     tests++;
   }
 }
}
const data=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const charts=vm.runInNewContext(data+';RHYTHM_SONGS.find(x=>x.songId==="departure").difficulties');
const judgments=['MARVELOUS','EXCELLENT','GREAT','GOOD','BAD','MISS'];
for(const [diff,chart] of Object.entries(charts)){
  const notes=chart.notes.map((n,i)=>({timeMs:n.timeMs,_rhythmFinalJudgment:judgments[i%judgments.length]}));
  if(diff==='HARD')assert.equal(notes.length,502);
  const ms=chart.durationMs;
  const downs=[null,-1,0,notes[10].timeMs,notes[10].timeMs-1,ms/8,ms/3,ms,ms+100,NaN];
  compare(notes,ms,downs);
  compare(notes.map((n,i)=>i%2?n:{timeMs:n.timeMs}),ms,downs);
  console.log(diff,notes.length,'notes. Full + partial judgement, reverse order, early DOWN, ties and revival OK.');
}
compare([],0,[null,0]);
compare([0,125,250,250,749,1000,1002,'x'].map((timeMs,i)=>({timeMs,_rhythmFinalJudgment:i%2?'BAD':'MISS'})),1000,[null,0,125,249,250,1000]);
const bad=[null,[],{},[null,'MISS'],[NaN,'BAD'],['x','MISS'],['500','EXCELLENT']];
assert.equal(encode(before[0](bad,500)),encode(after[0](bad,500)));
assert.equal(encode(before[1](bad,500,120)),encode(after[1](bad,500,120)));
console.log('OK',tests,'section/down combinations + legacy malformed rows.');
