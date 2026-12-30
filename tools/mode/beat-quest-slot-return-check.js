// 使い捨ての履歴印だけを検査。既存セーブ名・値には書かない。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const src = fs.readFileSync(path.resolve(__dirname,'../../monster-hero/src/parts/39-beat-quest-slots.jsx'),'utf8');
const code = src.slice(src.indexOf('const BEAT_QUEST_SLOT_RETURN_TTL'),src.indexOf('// 番号を替える前に'));
const now = 1798580000000, raw = '{"n":2,"rev":11}', mark = {v:1,n:2,rev:11,at:now,kind:'enter'};
const open = (state, {saved=raw,start=raw,fail=false,noWrite=false,stale=false}={}) => {
  const history = {state,replaceState(v){if(fail)throw Error('書けない');if(!noWrite)this.state=v;}};
  const ctx = {window:{history},beatQuestSlotPickRaw:()=>saved,BEAT_QUEST_SLOT_START:start,BEAT_QUEST_SLOT:2,beatQuestSlotStale:()=>stale,Date:{now:()=>now}};
  vm.createContext(ctx); vm.runInContext(code+';this.set=beatQuestSlotReturnSet;this.take=beatQuestSlotReturnTake;',ctx);
  return {history,set:ctx.set,take:ctx.take};
};
for(const at of ['enter','mode']) {
 const z=open({keep:42,beatQuestReturn:{...mark,kind:at}});
 assert.equal(z.take(),at); assert.equal(z.history.state.keep,42); assert(!Object.hasOwn(z.history.state,'beatQuestReturn')); assert.equal(z.take(),null);
}
for(const bad of [true,false,null,{},'x',{...mark,v:2},{...mark,n:1},{...mark,rev:0},{...mark,rev:12},{...mark,at:now-60001},{...mark,at:now+1},{...mark,at:'1798580000000'},{...mark,kind:'x'}]) {
 const z=open({keep:42,beatQuestReturn:bad}); assert.equal(z.take(),'mode'); assert.equal(z.history.state.keep,42); assert.equal(z.take(),null);
}
for(const opts of [{saved:'2'},{saved:'{'},{saved:'{"n":2,"rev":9}'},{start:'{"n":2,"rev":9}'},{stale:true},{fail:true},{noWrite:true}])assert.equal(open({beatQuestReturn:mark},opts).take(),'mode');
const z=open({keep:42});assert(z.set({n:2,rev:11},'enter'));assert.equal(z.history.state.keep,42);assert.equal(z.take(),'enter');assert.equal(z.take(),null);
assert.equal(open({}, {saved:'{"n":2,"rev":12}'}).set({n:2,rev:11},'enter'),false);
assert.equal(open({}, {noWrite:true}).set({n:2,rev:11},'enter'),false);
const denied = open({}); Object.defineProperty(denied.history,'state',{get(){throw Error('読めない');}}); assert.equal(denied.take(),null);
assert.equal(open({}, {fail:true}).set({n:2,rev:11},'enter'),false);
console.log('OK 履歴印：番号・世代・期限・破損・古い形式・1回消費・別の窓・削除の戻り・消去失敗・書き込み失敗');
