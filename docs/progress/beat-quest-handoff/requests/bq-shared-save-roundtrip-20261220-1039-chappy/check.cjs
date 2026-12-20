'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const expected = {
  owner: 'synthetic-A', lineage: 'test-lineage', bagId: 'bq-fixture-equipped',
  accessoryId: 'bq-fixture-new-assistant-accessory', element: 'fire',
  initialReward: 107, pendingReward: 11, material: 31,
};
const verify = (trace) => {
  assert.equal(trace.mode, 'isolated-synthetic');
  const observed = new Set(), e = expected;
  for (const path of trace.cases) {
    assert(!observed.has(path.name), 'duplicate case'); observed.add(path.name);
    assert(['old-tab-material', 'restore-while-pending', 'restore-after-final'].includes(path.name), 'unknown path');
    const isOld = path.name === 'old-tab-material';
    const startsPaid = path.name === 'restore-after-final';
    const amount = e.initialReward + (startsPaid ? e.pendingReward : 0);
    const receiptB = startsPaid ? 'finalized' : 'pending';
    const read = (snap, reward, stateB, material) => {
      assert.equal(snap.source, 'cold-persisted-read');
      assert.equal(snap.owner, e.owner); assert.equal(snap.lineage, e.lineage);
      assert.equal(snap.reward, reward); assert.equal(snap.material, material);
      assert.equal(snap.receiptA, 'finalized'); assert.equal(snap.receiptB, stateB);
      assert.equal(snap.equippedId, e.bagId); assert(snap.bagIds.includes(e.bagId));
      assert.equal(snap.elementItemId, e.bagId); assert.equal(snap.element, e.element);
      assert.equal(snap.itemGeneration, snap.stampGeneration);
      assert(snap.bagIds.includes(e.accessoryId), 'new accessory gone from bag');
      assert(snap.dexIds.includes(e.accessoryId), 'new accessory gone from dex');
    };
    read(path.before, amount, receiptB, e.material);
    assert(!isOld || path.client === 'pinned-unmodified-old-tab', 'not a real old tab');
    assert(isOld || path.client === 'pinned-unmodified-old-backup', 'not old codec output');
    assert(['refused', 'migrated'].includes(path.mutation.result));
    assert.equal(path.mutation.operation, isOld ? 'material-plus-one-only' : 'restore');
    if(path.mutation.result === 'refused') assert.equal(path.mutation.visibleOutcome, 'refused');
    else assert.equal(path.mutation.visibleOutcome, 'committed');
    const material = e.material + Number(isOld && path.mutation.result === 'migrated');
    read(path.after, amount, receiptB, material);
    assert.equal(path.replayA.outcome, 'duplicate');
    read(path.replayA.snapshot, amount, receiptB, material);
    assert.equal(path.resumeB.outcome, startsPaid ? 'duplicate' : 'paid');
    read(path.resumeB.snapshot, e.initialReward + e.pendingReward, 'finalized', material);
    assert.equal(path.replayB.outcome, 'duplicate');
    read(path.replayB.snapshot, e.initialReward + e.pendingReward, 'finalized', material);
  }
  assert.equal(observed.size, 3, 'missing path');
  return {passed: observed.size};
};
const control = () => {
  const e = expected;
  function one(name) {
    const final = name === 'restore-after-final';
    const old = name === 'old-tab-material';
    const start = e.initialReward + (final ? e.pendingReward : 0);
    const mk = (reward, receiptB, material) => ({source:'cold-persisted-read', owner:e.owner, lineage:e.lineage, reward, material, receiptA:'finalized', receiptB, equippedId:e.bagId, elementItemId:e.bagId, element:e.element, itemGeneration:3, stampGeneration:3, bagIds:[e.bagId,e.accessoryId], dexIds:[e.accessoryId]});
    const s = (reward = start, r = final ? 'finalized' : 'pending', m = 31) => mk(reward, r, m);
    const done = () => s(118,'finalized',old ? 32 : 31);
    return {name, client:old?'pinned-unmodified-old-tab':'pinned-unmodified-old-backup',
      before:s(), mutation:{operation:old?'material-plus-one-only':'restore',result:old?'migrated':'refused',visibleOutcome:old?'committed':'refused'},
      after:s(undefined,undefined,old?32:31),
      replayA:{outcome:'duplicate',snapshot:s(undefined,undefined,old?32:31)},
      resumeB:{outcome:final?'duplicate':'paid',snapshot:done()},
      replayB:{outcome:'duplicate',snapshot:done()}};
  }
  return {mode:'isolated-synthetic', cases:['old-tab-material','restore-while-pending','restore-after-final'].map(one)};
};
if (process.argv[2] === '--self-test') {
  assert.deepEqual(verify(control()), {passed:3});
  const mutations = [
    c => c.cases[0].after.bagIds.pop(),
    c => c.cases[0].after.dexIds.pop(),
    c => c.cases[1].after.stampGeneration--,
    c => c.cases[1].after.elementItemId='wrong-item',
    c => c.cases[1].after.receiptB='lost',
    c => c.cases[1].resumeB.snapshot.reward+=11,
    c => c.cases[1].replayB.snapshot.reward+=11,
    c => c.cases[0].replayA.snapshot.reward+=7,
    c => c.cases[0].after.source='live-cache',
    c => c.cases[2].after.reward-=11,
    c => c.cases[2].mutation.visibleOutcome='success',
    c => c.cases[0].after.material--,
    c => c.cases[0].client='new-tab',
    c => c.cases.pop(),
  ];
  for(const mutate of mutations){const t=control();mutate(t);assert.throws(()=>verify(t));}
  console.log(JSON.stringify({referencePaths:3, deliberateBadTracesRejected:mutations.length, note:'assertion self-test only, not game QA'}));
} else if(process.argv[2] === '--example') {
  console.log(JSON.stringify(control(),null,2));
} else {
  assert(process.argv[2], 'pass an isolated browser trace or --self-test');
  console.log(JSON.stringify(verify(JSON.parse(fs.readFileSync(process.argv[2],'utf8')))));
}
