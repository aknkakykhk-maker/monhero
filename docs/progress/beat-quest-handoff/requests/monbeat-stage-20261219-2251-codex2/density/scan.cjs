'use strict'
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const {charts,songs}=vm.runInNewContext(source+'\n;({charts:RHYTHM_HELL_CHARTS,songs:RHYTHM_SONGS})');
const names=new Map(songs.map(s=>[s.songId,s.displayName]));
const sorted=id=>Array.from(charts[id].notes).sort((a,b)=>a.timeMs-b.timeMs);
function summary(notes){
  const kind={TAP:0,FLICK:0,HOLD:0,SLIDE:0};
  const starts=new Map();
  for(const {timeMs,type} of notes){
    assert(Number.isFinite(timeMs) && type in kind);
    kind[type]++;
    starts.set(timeMs,(starts.get(timeMs)||0)+1);
  }
  const times=[...starts.keys()];
  const pairs=times.filter(t=>starts.get(t)>1);
  const gaps=times.slice(1).map((t,i)=>t-times[i]);
  return {total:notes.length,kind,starts:times.length,simultaneousGroups:pairs.length,
    simultaneousHeads:pairs.reduce((sum,t)=>sum+starts.get(t),0),
    largestGroup:Math.max(...starts.values()),minGapMs:gaps.length?Math.min(...gaps):null};
}
function peak(notes,inclusive){
  let start=0,count=0,lo=0;
  for(let i=0;i<notes.length;i++){
    while(inclusive?notes[i].timeMs-notes[lo].timeMs>8000:notes[i].timeMs-notes[lo].timeMs>=8000)lo++;
    if(i-lo+1>count){count=i-lo+1;start=notes[lo].timeMs;}
  }
  return {count,start};
}
const peaks=Object.keys(charts).map(songId=>{
  const notes=sorted(songId), c=charts[songId];
  assert(notes.length && names.has(songId));
  assert.equal(c.totalNotes,notes.length);
  const closed=peak(notes,true),open=peak(notes,false);
  const section=notes.filter(n=>n.timeMs>=closed.start&&n.timeMs<=closed.start+8000);
  assert.equal(section.length,closed.count);
  return {songId,name:names.get(songId),level:c.level,whole:notes.length,atMs:closed.start,
    closed:summary(section),openEndPeak:open};
}).sort((a,b)=>b.closed.total-a.closed.total||(a.songId<b.songId?-1:a.songId>b.songId?1:0));
const samples=[
  ['mu_itsuwari_no_gaika',22567,8000],
  ['mu_itsuwari_no_gaika',24660,2150],
  ['mu_itsuwari_no_gaika',25800,2150],
  ['black_shout',14460,2150],
  ['saudade_short',23700,2150],
  ['sparkling_pink_overture',17550,2150],
  ['evans',11900,2150],
  ['almagest',28830,2150],
].map(([songId,startMs,len])=>{
  const endMs=startMs+len;
  const notes=sorted(songId).filter(n=>n.timeMs>=startMs&&n.timeMs<endMs);
  const starts=notes.map(n=>[n.timeMs,n.type,n.lane,n.endTimeMs??null]);
  return {songId,name:names.get(songId),startMs,endMs,...summary(notes),startsByTimeTypeLaneEnd:starts};
});
const result={chartCount:peaks.length,peaks,samples};
console.log(JSON.stringify(result,null,2));
