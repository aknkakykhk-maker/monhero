'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { makeQuickDrain } = require('./quick-drain.cjs');
function deferred() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { resolve, promise };
}
test('no jobs: start runs immediately, no timer and no background reservation during commit', async () => {
  const q = makeQuickDrain({setTimer: () => assert.fail('unexpected timer')});
  const gate = deferred();
  const r = q.beforeEntry(() => gate.promise);
  assert.equal(q.start(() => assert.fail('should not run')).started, false);
  assert.equal((await q.beforeEntry(() => assert.fail('double start'))).reason, 'busy');
  gate.resolve('story');
  assert.deepEqual(await r, {ok:true, value:'story'});
  assert.equal(q.status().held, false);
});
test('registered turn before story, WAVE transition timer and nested mission writes finish before entry', async () => {
  const q = makeQuickDrain(), order = [], wave = deferred(), save = deferred();
  const turn = q.start(async child => {
    order.push('turn');
    child(async grandchild => {
      await wave.promise;
      order.push('actual WAVE_RESULT');
      grandchild(async () => { await save.promise; order.push('mission committed'); });
    });
  });
  const entry = q.beforeEntry(() => order.push('story'));
  assert.equal(q.start(() => order.push('new turn')).started, false);
  await turn.done;
  assert.deepEqual(order, ['turn']);
  wave.resolve(); await new Promise(setImmediate);
  assert.deepEqual(order, ['turn', 'actual WAVE_RESULT']);
  save.resolve(); await entry;
  assert.deepEqual(order, ['turn', 'actual WAVE_RESULT', 'mission committed', 'story']);
});
test('training waits for teaching then W1 assistant writes; newer click cannot spend a second attempt', async () => {
  const q = makeQuickDrain(), order = [], teaching = deferred(), bond = deferred();
  q.start(child => child(async init => {
    await teaching.promise; order.push('init W1');
    init(async () => { await bond.promise; order.push('assistant saved'); });
  }));
  const training = q.beforeEntry(() => order.push('1 attempt'));
  assert.equal((await q.beforeEntry(() => order.push('2 attempts'))).reason, 'busy');
  teaching.resolve(); await new Promise(setImmediate);
  assert.deepEqual(order, ['init W1']);
  bond.resolve(); await training;
  assert.deepEqual(order, ['init W1','assistant saved','1 attempt']);
});
test('timed out save finishes, no cancellation and no auto-start, retry allowed after drain', async () => {
  let fire, cleared = 0, written = 0;
  const q = makeQuickDrain({setTimer: f => (fire = f, 1), clearTimer: () => cleared++});
  const save = deferred();
  const pending = q.start(async () => { await save.promise; written++; });
  const r = q.beforeEntry(() => assert.fail('timeout launched'));
  fire(); assert.equal((await r).reason,'timeout');
  assert.equal(cleared,1);
  assert.equal(q.start(() => assert.fail('quarantine ignored')).started, false);
  assert.equal(q.status().active, 1);
  save.resolve(); await pending.done;
  assert.equal(written,1);
  assert.equal((await q.beforeEntry(() => 'retry')).value, 'retry');
});
test('missing or stale screen callback never starts battle even after save succeeds', async () => {
  const q = makeQuickDrain(), save = deferred(); let visible = true;
  q.start(() => save.promise);
  const entry = q.beforeEntry(() => assert.fail('stale action'), () => visible);
  visible = false; save.resolve();
  assert.equal((await entry).reason, 'stale');
  assert.equal(q.status().held, false);
});
test('child rejects: fail closed even after the last token disappears', async () => {
  const q = makeQuickDrain();
  q.start(child => child(() => {throw Error('save failure');}));
  const r = await q.beforeEntry(() => assert.fail('unsafe launch'));
  assert.deepEqual(r,{ok:false,reason:'prior-failure'});
  assert.equal(q.status().active,0);
  assert.equal(q.start(() => {}).started,false);
});
test('entry error releases hold; old job token cannot enqueue future work', async () => {
  const q = makeQuickDrain(); let resume;
  await q.start(child => {resume = child;}).done;
  assert.equal(resume(() => assert.fail('old token')).started,false);
  await assert.rejects(q.beforeEntry(() => { throw Error('entry error'); }), /entry error/);
  assert.equal(q.status().held,false);
  assert.equal(q.start(() => {}).started,true);
});
test('false from a known save is fail-closed; optional false is classified by its caller', async () => {
  const q = makeQuickDrain();
  assert.equal((await q.start(() => false, {accepted: Boolean}).done).ok, false);
  assert.equal((await q.beforeEntry(() => assert.fail('rejected persistence'))).reason, 'prior-failure');
  const second = makeQuickDrain();
  assert.equal((await second.start(() => false).done).ok, true);
  assert.equal((await second.beforeEntry(() => false)).reason, 'commit-rejected');
});
test('registration is already visible in the synchronous job body and execution order is unchanged', async () => {
  const q = makeQuickDrain(), order = [];
  const r = q.start(() => {assert.equal(q.status().active,1); order.push('job');});
  order.push('after');
  assert.deepEqual(order,['job','after']);
  await r.done;
});
