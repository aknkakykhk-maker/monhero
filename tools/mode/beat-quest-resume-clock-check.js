#!/usr/bin/env node
// ビートクエスト: 音の時計が生きているかの見分け(questClockMoves)。画面は使わない。
//   node tools/mode/beat-quest-resume-clock-check.js
//   台がつまって見に行くのが遅れても、時計が動いていれば「生きている」。止まった時計・止められた出口・替わった画面は、遅れても遅れなくても「生きていない」
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero/src/parts/14-audio.jsx'), 'utf8'), a = src.indexOf('  const questClockMoves = async'), b = src.indexOf('  const prepareQuestOutput', a);
if (a < 0 || b < a) { console.log('NG: questClockMoves が見つからない'); process.exit(1); }
// late … 40ms の約束が実際に何ms かかるか / rate … 音の時計の進み(1 = ふつう・0 = 止まっている) / left … 何ms で画面を離れるか / swapAt … 何ms で出口を作り直すか
const run = async (limit, { late = 40, rate = 1, state = 'running', left = Infinity, swapAt = Infinity } = {}) => {
  let now = 0; const make = (born) => ({ state, get currentTime() { return Math.max(0, now - born) / 1000 * rate; } }), one = make(0), two = make(swapAt);
  const c = { performance: { now: () => now }, setTimeout: (f) => { now += late; if (now > 60000) throw new Error('終わらない'); queueMicrotask(f); }, Promise };
  Object.defineProperty(c, 'audioCtx', { get: () => (now >= swapAt ? two : one) });
  vm.createContext(c); vm.runInContext(`${src.slice(a, b)};this.F = questClockMoves;`, c);
  const ok = await c.F({ current: () => now < left }, limit); return { ok, now };
};
(async () => {
  let ng = 0; const must = async (want, what, limit, o) => { const r = await run(limit, o); if (r.ok !== want) ng++; console.log(`${r.ok === want ? 'OK' : 'NG'}: ${what} → ${r.ok ? '生きている' : '生きていない'}(${r.now}ms)`); return r; };
  for (const limit of [200, 850]) {
    await must(true, `限り${limit}ms・ふつうの台`, limit); await must(true, `限り${limit}ms・見に行くのが ${limit + 120}ms に遅れた台`, limit, { late: limit + 120 }); await must(true, `限り${limit}ms・2秒つまった台`, limit, { late: 2000 });
    const dead = await must(false, `限り${limit}ms・時計が止まっている`, limit, { rate: 0 }); if (dead.now > limit + 40) { ng++; console.log(`NG: 限りを過ぎても待ち続ける(${dead.now}ms)`); }
    await must(false, `限り${limit}ms・時計が止まっていて、台もつまる`, limit, { rate: 0, late: limit + 120 }); await must(false, `限り${limit}ms・出口が止められている`, limit, { state: 'suspended', late: limit + 120 });
    await must(false, `限り${limit}ms・待つ間に画面を離れた`, limit, { left: 30, late: limit + 120 }); await must(true, `限り${limit}ms・途中で出口を作り直した`, limit, { swapAt: 30 });
  }
  console.log(ng ? `NG ${ng}件` : 'すべて OK'); process.exit(ng ? 1 : 0);
})();
