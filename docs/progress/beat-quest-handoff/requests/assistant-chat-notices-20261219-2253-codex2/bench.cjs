'use strict';
// Measure the chat markup's selection step alone, outside React and WebKit.
const fs=require('node:fs'),assert=require('node:assert/strict'),apply=require('./variants.cjs');
const read=f=>fs.readFileSync('monster-hero/'+f,'utf8');
function between(src,start,end){
 const i=src.indexOf(start),j=src.indexOf(end,i+start.length);
 assert(i>=0&&j>i);return src.slice(i,j);
}
const src=read('src/parts/56-assistant-chat.jsx'),trial=apply(src,'chat'),rhythm=read('data/rhythm-mode.js');
const setup=read('data/images/images-ally.js')+'\n'+read('data/ally-monsters.js')+'\n'+
 between(rhythm,'const RHYTHM_NOTE_SWATCH_KINDS=Object.freeze([',']);')+']);\n'+
 between(rhythm,'const rhythmNoteSwatchKindsInText=','const installRhythmPerspectiveNoteVisuals=');
function build(code,expression){
 return new Function(setup+between(code,'const assistantChatNoteKinds =','const ASSISTANT_CHAT_RANKING_TOPIC =')+
  'const React={useMemo:f=>f()};return (log)=>{'+expression+'};')();
}
const old=build(src,`
 return log.map((m,i)=>{
  if(m.role==='user')return null;
  const previous=()=>(log.slice(0,i).reverse().find(x=>x.role==='user')||{}).text;
  return {
   kinds:assistantChatNoteKinds(m.text,previous()).length?assistantChatNoteKinds(m.text,previous()):[],
   monsters:assistantChatMonsterIds(m.text,previous()).length?assistantChatMonsterIds(m.text,previous()):[]
  };
 });`);
const next=build(trial,between(trial,'  const decorations =','  const saveLog =')+'return decorations;');
const log=[];
for(let n=1;n<=30;n++)log.push({role:'user',text:n%3?'今日もよろしく！':'モッチーのノーツって？'},
 {role:'assistant',text:n%3?(n%2?'一緒に頑張ろう！':'ライガーとピクシーも応援してるよ！'):'タップノーツとロングノーツだよ！',e:'happy'});
assert.deepEqual(old(log),next(log));
function time(f){
 const start=performance.now();
 let check=0;
 for(let n=0;n<100;n++)check+=f(log)[59].monsters.length;
 assert.equal(check,100);return +((performance.now()-start)/100).toFixed(4);
}
time(old);time(next);
const stats={node:process.version,unit:'ms per selection of 60 rows',base:[],trial:[]};
for(let n=0;n<15;n++)for(const key of (n%2?['base','trial']:['trial','base']))stats[key].push(time(key==='base'?old:next));
stats.medians=[stats.base,stats.trial].map(times=>[...times].sort((a,b)=>a-b)[7]);
console.log(JSON.stringify(stats,null,2));
