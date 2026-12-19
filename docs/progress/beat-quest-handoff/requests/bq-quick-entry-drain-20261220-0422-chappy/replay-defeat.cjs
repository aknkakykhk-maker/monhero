'use strict';
// Use the existing defeated-wave transition statement from the exact pinned main,
// not a simulation of the full game. Stub only its timer and state transitions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { makeQuickDrain } = require('./quick-drain.cjs');
const source = fs.readFileSync(process.argv[2], 'utf8');
const lines = source.split(/\r?\n/);
const needle = lines.filter(l => l.includes("advanceRunStage('WAVE_RESULT')") && l.includes('runGenerationRef.current!==defeatGeneration'));
assert.equal(needle.length, 1, 'review source before using a changed defeat path');
function context(schedule, order) {
  return vm.createContext({setTimeout:schedule,setDefeatFx:()=>{},runGenerationRef:{current:7},defeatGeneration:7,
    advanceRunStage:stage=>order.push(stage),battleMs:n=>n,defeatFxOn:true});
}
(async function() {
  const old = [], oldQueue = [];
  await Promise.resolve().then(() => vm.runInContext(needle[0], context(fn=>oldQueue.push(fn), old)));
  old.push('STORY');
  oldQueue.shift()();
  assert.deepEqual(old, ['STORY','WAVE_RESULT']);
  const now = [], queue = [], q = makeQuickDrain();
  const turn = q.start(spawn => vm.runInContext(needle[0], context(fn => {
    spawn(() => new Promise(resolve => queue.push(() => { fn(); resolve(); })));
  }, now)));
  const go = q.beforeEntry(() => now.push('STORY'));
  await turn.done;
  assert.deepEqual(now, []);
  queue.shift()();
  await go;
  assert.deepEqual(now, ['WAVE_RESULT','STORY']);
  console.log('Pinned source defeat callback: legacy STORY → WAVE_RESULT; instrumented WAVE_RESULT → STORY.');
})().catch(error=>{console.error(error);process.exitCode=1;});
