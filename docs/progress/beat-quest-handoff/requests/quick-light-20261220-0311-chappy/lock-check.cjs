'use strict';
// Project invariants of the combined source patch; reads only a discardable checkout.
const A=require('node:assert/strict'),F=require('node:fs'),P=require('node:path'),C=require('node:child_process');
const root=P.resolve(process.argv[2]||'.'),rev=process.argv[3]||'9042557a90a0be6173d77cf8ceb3f2d1d6ce4dc5';
const part=n=>'monster-hero/src/parts/'+n+'.jsx';
const old=f=>C.execFileSync('git',['show',rev+':'+f],{cwd:root,encoding:'utf8',maxBuffer:30e6});
const file=f=>F.readFileSync(P.join(root,f),'utf8');
const equal=k=>A.equal(file(part(k)),old(part(k)),k+' changed unexpectedly');
const constants=s=>s.split('\n').filter(x=>/^const BEAT_QUEST_(?:RELEASE|TRIAL_LAST_CHAPTER)\s*=/.test(x));
const sl=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A(i>=0&&j>i,a);return s.substring(i,j);};
const app=part('60-app'), app0=old(app), app1=file(app), bq=part('80-screen-rhythm-quest'),bq0=old(bq),bq1=file(bq);
for(const k of ['25-storage','26-cloud-save','39-beat-quest','39-beat-quest-turn','30-rhythm-play'])equal(k);
A.deepEqual(constants(file(part('39-beat-quest'))),constants(old(part('39-beat-quest'))));
A.equal(sl(app1,'  const awardRhythmPlayRunLoops = async','  // ---- 画面のなかでの使い方案内'),sl(app0,'  const awardRhythmPlayRunLoops = async','  // ---- 画面のなかでの使い方案内'));
const core='  const rhythmPlayRunLoopEventNow = () =>';
A.equal(sl(app1,core,'  // ★配るものは'),sl(app0,core,'  // ★配るものは'));
const frozen=['submitRhythmRankingScore(','recordRhythmAchievements(','setQuickClearCounts(','countQuickRunLoop('];
for(const key of frozen){
 const relevant=s=>s.split('\n').filter(l=>l.includes(key)).map(l=>l.trim());
 A.deepEqual(relevant(app1),relevant(app0),key);
}
const weekStart='    // ふつうの遠征の記録(どの段も・今週の最大)';
A.equal(sl(bq1,weekStart,'// 番人の石'),sl(bq0,weekStart,'// 番人の石'));
console.log('PASS: original Quick award, MonBee loop conversion, score sends, weekly Quest resolution, legacy storage and release remain identical by source.');
