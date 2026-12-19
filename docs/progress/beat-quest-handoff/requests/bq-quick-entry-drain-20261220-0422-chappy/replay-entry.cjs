'use strict';
// Call the existing story-skip and training/retry functions from pinned source,
// with their world data, store and reward-free battlefield fixtures stubbed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {makeQuickDrain} = require('./quick-drain.cjs');
const jsx=fs.readFileSync(process.argv[2],'utf8');
const take=(start,end)=>{
  const a=jsx.indexOf('const '+start+' ='), b=jsx.indexOf('const '+end+' =',a);
  assert.ok(a>=0&&b>a,'review moved entry source'); return jsx.slice(a,b);
};
const code=take('beatQuestStoryBegin','beatQuestStarterSave')+take('beatQuestTrainBegin','useBeatQuestTrainDailyLeft');
function harness(){
  let state={starter:{pick:'mocchi'},party:[],battle:null,last:null,trainDaily:3};
  const q=makeQuickDrain(), order=[]; let valid=true;
  const ctx=vm.createContext({
    beatQuestStoryBossOf:no=>({no}), beatQuestStoryLoad:async()=>({cleared:[2],started:[2]}),
    beatQuestStoryCanSkip:()=>true,
    beatQuestFieldParty:party=>party, beatQuestEquipOf:()=>({}),
    beatQuestStoryAt:()=>({ch:{chapter:1}}), beatQuestRunPlan:()=>[{}],
    beatQuestTurnStart:()=>({}), beatQuestTrainLevels:()=>[1], beatQuestTrainFocusKey:x=>x,
    beatQuestTrainChapter:()=>1, beatQuestTrainDailySpend:x=>x>0?x-1:null, beatQuestTrainLord:()=>({}),
    BEAT_QUEST_STORE:{
      get:()=>state,
      update:async fn=>{
        const r=await q.beforeEntry(()=>{const change=fn(state);if(!change)return false;
          state={...state,...change};order.push('published battle');return true;},()=>valid);
        return r.ok;
      }
    }
  });
  vm.runInContext(code+'\nthis.story=beatQuestStoryBegin;this.train=beatQuestTrainBegin;',ctx);
  return {q,order,ctx,read:()=>state,invalidate:()=>{valid=false;}};
}
const defer=()=>{let finish;const p=new Promise(r=>finish=r);return {p,finish};};
(async function(){
  const a=harness(), wa=defer();
  a.q.start(async()=>{await wa.p;a.order.push('saved prior Quick');});
  const story=a.ctx.story(2,1,true);
  await new Promise(setImmediate);
  assert.equal(a.read().battle,null);
  wa.finish(); assert.equal(await story,true);
  assert.deepEqual(a.order,['saved prior Quick','published battle']);
  assert.equal(a.read().battle.run.story,2);

  const b=harness(), wb=defer();
  b.q.start(()=>wb.p);
  const training=b.ctx.train({id:'fixture'},1,1,'gear');
  await new Promise(setImmediate);
  assert.equal(b.read().trainDaily,3);
  assert.equal(await b.ctx.train({id:'fixture'},1,1,'gear'),false);
  wb.finish(); assert.equal(await training,true);
  assert.equal(b.read().trainDaily,2);
  assert.equal(b.read().battle.run.train,'fixture');

  const c=harness(), wc=defer();
  c.q.start(()=>wc.p);
  const stale=c.ctx.train({id:'fixture'},1,1,'gear');
  await new Promise(setImmediate); c.invalidate(); wc.finish();
  assert.equal(await stale,false);
  assert.equal(c.read().trainDaily,3);
  assert.equal(c.read().battle,null);
  console.log('Pinned source story-skip/training functions: wait before opening, no duplicate daily spend, no stale start. Synthetic store and battle only (3 routes).');
})().catch(error=>{console.error(error);process.exitCode=1;});
