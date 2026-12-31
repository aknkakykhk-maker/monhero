#!/usr/bin/env node
// 受付で選んだスキップはその1戦だけ。砂時計を使った後は同じ大会でも手動を選べる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, load, sliceConst } = require('./load');
const { SUC } = load();
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/56-monhero-success-r3-cup.jsx'), 'utf8');
const handler = sliceConst(src, 'rematchWith');
const base = SUC.newRun({ id: 'skip-rematch', species: 'Mocchi', aid: 'mua', items: { sand: 1, rainbow: 1 } });
const ready = { ...base, turn: 24, debutWon: true };
const cup = SUC.cupsOf(ready).find(c => c.entry.ok);
const entered = SUC.act(ready, { kind: 'cup', id: cup.id });
const s = SUC.endTurn(entered.state).state;
s.wonBefore = [SUC.battleKey(s.battle)];
assert.ok(SUC.canSkip(s), '優勝済みの大会を用意できない');
(async () => {
  for (const item of ['sand', 'rainbow']) {
    let next;
    const run = { s, phase: 'battle', lost: { key: '試合' }, r3skip: true };
    const rematch = vm.runInNewContext(handler + '\nrematchWith', {
      SUC, run, s, b: s.battle, owned: {}, using: false, setUsing() {}, setStep() {},
      setRun(r) { next = r; return true; },
    });
    await rematch(item);
    assert.ok(next && next.s.battle.again === 1, '再戦に進めない');
    assert.equal(next.s.items[item], 0, '砂時計の消費が違う');
    assert.ok(!next.lost && !next.r3skip, '再戦でも前の試合の負けやスキップが残っている');
    assert.ok(SUC.canSkip(next.s), '再戦で「結果だけ見る」を選び直せない');
  }
  console.log('✓ 受付のスキップ後も砂時計2種で再戦方法を選べる');
})().catch(e => { console.error(e); process.exitCode = 1; });
