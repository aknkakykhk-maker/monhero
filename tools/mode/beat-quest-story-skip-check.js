#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const root=path.resolve(__dirname,'../..'), s=fs.readFileSync(path.join(root,'monster-hero/src/parts/80-screen-rhythm-quest.jsx'),'utf8');
const {Q,prepare}=require('./beat-quest-measure');
const a=s.indexOf('const beatQuestStoryCanSkip'),b=s.indexOf('// 相棒を書く',a);
assert(a>=0&&b>a);
const party=prepare({lv:5,noWeapon:true});
let p={cleared:[1,2],started:[]}, battle=null, seen=0, joins=[];
const box={
  beatQuestStoryBossOf: Q.beatQuestStoryBossOf, beatQuestRunPlan:Q.beatQuestRunPlan, beatQuestTurnStart:Q.beatQuestTurnStart, beatQuestRunStart:Q.beatQuestRunStart,
  beatQuestStoryLoad:async()=>p, beatQuestStoryAt:()=>({ch:{chapter:1}}), beatQuestFieldParty:()=>party.party, beatQuestEquipOf:()=>party.equip,
  beatQuestStarterJoinFor:()=>joins, beatQuestStoryMark:async()=>{seen++;return p;}, beatQuestStoryIdOf:()=>'', beatQuestPlayStory:()=>{seen++;},
  BEAT_QUEST_STORE:{get:()=>({starter:{pick:'Mocchi'},battle}),update:async(fn)=>{const r=fn({starter:{pick:'Mocchi'},battle});if(!r)return false;battle=r.battle;return true;}}
};
const q=vm.runInNewContext(s.slice(a,b)+'\n({beatQuestStoryCanSkip,beatQuestStoryBegin})',box);
(async()=>{
  assert(!q.beatQuestStoryCanSkip(p,1,null));
  assert.equal(await q.beatQuestStoryBegin(3,2,true),false);assert.equal(battle,null);
  joins=['Tiger'];assert.equal(await q.beatQuestStoryBegin(2,2,true),false);joins=[];
  assert(await q.beatQuestStoryBegin(2,2,true));
  const foe=Q.beatQuestStoryBossOf(2), planned=Q.beatQuestRunPlan({party:party.party,boss:foe,seed:battle.run.seed});
  assert.equal(seen,0);assert.equal(battle.run.foes.length,1);assert.equal(battle.run.foes[0].id,planned[2].id);
  assert.equal(battle.run.foes[0].hp,planned[2].hp);assert.equal(battle.run.foes[0].atk,planned[2].atk);
  assert.equal(await q.beatQuestStoryBegin(2,2,true),false);
  const st={...battle,over:'win',dealt:300,log:[{k:'ally',rate:80}]};
  const out=Q.beatQuestRunSettle(st);
  const full={...st,run:{...st.run,storyReplayKinds:undefined,foes:planned,step:2}};
  const ref=Q.beatQuestRunSettle(full);
  assert.equal(out.run.exp,ref.run.exp);assert.deepEqual(out.run.drop,ref.run.drop);
  assert.equal(out.run.ended,true);
  console.log('クリア済みのみ・仲間加入の会話を守る・戦闘中の再押下・山場の数値とXP・落とし物の一致を確認');
})().catch(e=>{console.error(e);process.exitCode=1;});
