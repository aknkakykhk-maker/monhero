'use strict';
// 実際の部品からページ数と区切りの式を取り、幅を1pxずつ変えて台詞に過不足がないか確認する。
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync('monster-hero/'+name,'utf8');
const lines=src('data/assistants.js'),text=src('src/parts/21-assistant.jsx'),app=src('src/parts/60-app.jsx');
function section(s,startKey,endKey){
 const start=s.indexOf(startKey),end=s.indexOf(endKey,start+1);
 assert(start>=0&&end>start,startKey);return s.slice(start,end);
}
const script=section(lines,'const BEAT_QUEST_STORY_PROLOGUE =','const BEAT_QUEST_STORY_PROLOGUE_ID');
const split=section(text,'const storyTextUnits =','// お話の台詞を、');
const page=section(app,'const storyPageCache=[]','const storyCurPages=');
const caps=['storyBoxW','storyCplBottom','storyCplBubble','storyCapBottom'].map(name=>app.split('\n').find(t=>t.includes('const '+name+'='))).join('\n');
const code=`${script}\n${split}\n(width,bq0Route,storyLand,guest,copy,storyZones=true)=>{
 const window={innerWidth:width},script=copy?BEAT_QUEST_STORY_PROLOGUE.map(x=>({...x})):BEAT_QUEST_STORY_PROLOGUE;
 const assistantById=x=>x,speakText=l=>l.t||'',isGuestWho=()=>guest;
 ${caps}
 ${page}
 return script.map((l,i)=>{
  const t=l.t||'',old=storyZones?storySplitPages(t,guest?storyCplBubble:storyCplBottom,3):[t],now=storyPagesOf(i);
  return {line:i+1,t,old,now};
 });
}`;
const pages=vm.runInNewContext(code),clean=t=>t.replace(/\s/g,'');
let summary=[],previous='',protectedCases=0,normalCases=0;
for(let w=320;w<=480;w++){
 const rows=pages(w,true,false,false,false),delta=[];
 assert.equal(rows.length,65);
 for(const {line,t,old,now} of rows){
   assert.equal(clean(now.join('')),clean(t));assert(now.length<=old.length);normalCases++;
   if(JSON.stringify(now)===JSON.stringify(old))continue;
   assert(old.length>1&&old[0].length<=3);
   delta.push({line,old,now});
 }
 const count=key=>rows.reduce((a,r)=>a+r[key].length,0);
 const state=JSON.stringify([delta,count('old'),count('now')]);
 if(state!==previous){
  summary.push({min:w,max:w,before:count('old'),after:count('now'),delta});
  previous=state;
 }else summary.at(-1).max=w;
 for(const args of [[false,false,false,false],[true,true,false,false],[true,false,true,false],[true,false,false,true],[true,false,false,false,false]]){
  for(const {old,now} of pages(w,...args)){assert.deepEqual(now,old);protectedCases++}
 }
}
const report={normalCases,protectedCases,summary};console.log(JSON.stringify(report,null,1));
