#!/usr/bin/env node
// モンサク β3 の助手の独自の仕組み(みゅあ「✨ キラキラ声援」・きき「🔥 一撃入魂」・r1204-008)の見張り。
//   node tools/success/monsuc-ax3-check.js
// 1. 切(既定)のとき、前の芯(この仕組みを入れる前の main)と同じ種・同じ手で育てて、終わりの状態・評価が1点も違わない
// 2. 切のとき、育成に ax3 が無い。true 以外を渡しても切。みゅあ・きき以外の助手には付かない
// 3. みゅあ: 遊ぶ +2・休む +1・褒める +1 でエールがたまる・ストレス60以上はたまらない・5使って伸び ×1.5・ストレスが増えない・失敗率半分
// 4. きき: 体力90以上(数)で選べる・主の能力だけ ×G・減る体力 16+50=66・89以下は断る
// 5. 切の育成で ax を付けて押しても断る(数は変わらない)
// 6. 保存して読み直しても(restore)、ax3 はそのまま・壊れた数は 0。古い育成(ax3 なし)には足さない
// 7. 話の選び方を覚える(ax3.c)・2話 b のエール+5
// 8. ゲーム側: 入は β3 の公開の印(r1204-044・β3 のランキングへ)か、デバッグの入口の β3 の切替だけ・β2 までの枠へ送らない
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const { playRun, withoutNewLeagueClocks } = require('./monsuc-play-run');

const BASE_COMMIT = 'b5768463a'; // 比べる元の main。12/06 の bb5169b7 から、2026-12-09 の甘え・恐れの釣り合い(r1209-003・#9369 で甘え・恐れの数を意図して変えた)のあとへ進めた。#9369 は squash せずに入れるので、このコミットは main に残る
let ng = 0; const ok = (c, m) => { if (!c) { ng += 1; console.log(`  NG ${m}`); } };
const DEPS = loadDeps();
delete require.cache[CORE];
const NEW = require(CORE).create(depsFor(DEPS));
let OLD = null;
try {
  const src = execFileSync('git', ['show', `${BASE_COMMIT}:monster-hero/data/monhero-success.js`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
  const f = path.join(fs.mkdtempSync(path.join(process.env.SCRATCH || os.tmpdir(), 'monsuc-ax3-')), 'old-core.js');
  fs.writeFileSync(f, src); OLD = require(f).create(depsFor(DEPS));
} catch (e) { console.log(`  (前の芯 ${BASE_COMMIT} が git から引けないので、新旧の突き合わせは飛ばす)`); }

// 1
if (OLD) ['mua', 'kiki', 'atsu'].forEach((aid, ai) => [1, 2].forEach((seed) => {
  const o = { id: `ax3-${aid}-${seed}`, species: 'Mocchi', aid, team: [], seed: seed + ai * 5 };
  const a = playRun(OLD, o); const b = playRun(NEW, o);
  ok(JSON.stringify(a.s) === JSON.stringify(withoutNewLeagueClocks(b.s)) && JSON.stringify(a.ev) === JSON.stringify(b.ev), `切の育成が前の芯と違う(${aid}・${seed})`);
}));
// 2
[undefined, 1, 'true', 0, null, false].forEach((v) => { const s = NEW.newRun({ id: 'x', species: 'Mocchi', aid: 'mua', aidSkill3: v }); ok(!('ax3' in s), `aidSkill3=${JSON.stringify(v)} で ax3 が付いた`); });
['atsu', 'dra', 'momosuke'].forEach((aid) => { const s = NEW.newRun({ id: 'x', species: 'Mocchi', aid, aidSkill3: true }); ok(!('ax3' in s), `${aid} に ax3 が付いた`); });

const fresh = (aid, o = {}) => { const s = NEW.newRun({ id: `ax3-${aid}`, species: 'Mocchi', aid, aidSkill3: true }); ok(s.ax3 && s.ax3.e === 0 && s.ax3.n === 0, `${aid} の入の育成に ax3 が無い`); return Object.assign(s, o); };
const next = (s) => NEW.endTurn({ ...s, acted: true }).state;
// 3 みゅあ
{
  let s = fresh('mua', { stress: 30 });
  s = NEW.act(s, { kind: 'play' }).state; ok(s.ax3.e === 2, `遊ぶでエール +2 にならない(${s.ax3.e})`); s = next(s);
  s.stress = 30; s = NEW.act(s, { kind: 'rest' }).state; ok(s.ax3.e === 3, `休むでエール +1 にならない(${s.ax3.e})`); s = next(s);
  s.stress = 70; const y = NEW.act(s, { kind: 'play' }); ok(y.state.ax3.e === 3 && y.out.ax3 && y.out.ax3.stop === 'stress', 'ストレス60以上でエールがたまった'); s = next(y.state);
  s.ax3.e = 4; s.stress = 20;
  const can0 = NEW.ax3Can(s); ok(can0 && !can0.ok && can0.need === 5, 'エール4で声援が使えてしまう');
  ok(!NEW.act(s, { kind: 'train', stat: 'pow', ax: true }).out.ok, 'エールが足りないのに声援が通った');
  s.ax3.e = 7; s.hp = 100;
  const pv0 = NEW.preview(s, { kind: 'train', stat: 'pow' }); const pv1 = NEW.preview(s, { kind: 'train', stat: 'pow', ax: true });
  ok(pv1.ax && pv1.ax.on && pv1.stress === 0, '声援の見通しでストレスが0にならない');
  ok(Math.abs(pv1.fail - pv0.fail / 2) < 0.011, `声援の見通しで失敗率が半分にならない(${pv0.fail} → ${pv1.fail})`);
  ok(Math.abs(pv1.gain.pow / pv0.gain.pow - 1.5) < 0.12, `声援の見通しで伸びが ×1.5 にならない(${pv0.gain.pow} → ${pv1.gain.pow})`);
  const a = NEW.act(s, { kind: 'train', stat: 'pow' }); const b = NEW.act(s, { kind: 'train', stat: 'pow', ax: true });
  ok(b.out.ok && b.out.ax && b.out.ax.kind === 'yell' && b.out.ax.first === true, '声援の結果に out.ax が無い');
  ok(b.state.ax3.e === 2 && b.state.ax3.n === 1, `声援でエールが5減らない(${b.state.ax3.e})`);
  if (a.out.result === b.out.result && ['ok', 'great'].includes(a.out.result)) {
    ok(b.state.stress <= s.stress, '声援でストレスが増えた');
    ok(Math.abs((b.out.gain.pow || 0) / Math.max(1, a.out.gain.pow || 0) - 1.5) < 0.1, `声援で伸びが ×1.5 にならない(${a.out.gain.pow} → ${b.out.gain.pow})`);
  }
  const praise = NEW.react({ ...b.state, last: { kind: 'train', res: 'great' }, reacted: false, stress: 10 }, 'praise');
  ok(praise.out.ax3 && praise.out.ax3.earn === 1 && praise.state.ax3.e === 3, '褒めるでエール +1 にならない');
}
// 4 きき
{
  let s = fresh('kiki'); s.hpMax = 120; s.hp = 89;
  ok(!NEW.act(s, { kind: 'train', stat: 'pow', ax: true }).out.ok, '体力89で一撃が通った');
  s.hp = 90; ok(NEW.act(s, { kind: 'train', stat: 'pow', ax: true }).out.ok, '体力90で一撃が通らない(割合でなく数で見る)'); s.hpMax = 100;
  s.hp = 100;
  const a = NEW.act(s, { kind: 'train', stat: 'pow' }); const b = NEW.act(s, { kind: 'train', stat: 'pow', ax: true });
  ok(b.out.ok && b.out.ax && b.out.ax.kind === 'one' && b.out.ax.mul === 1.95, '一撃の結果に out.ax が無い');
  if (a.out.result === b.out.result && ['ok', 'great'].includes(a.out.result)) {
    const lostA = 100 - a.state.hp; const lostB = 100 - b.state.hp;
    ok(lostB === 66, `一撃の体力の減りが 16+50=66 にならない(${lostA} → ${lostB})`);
    ok(Math.abs((b.out.gain.pow || 0) / Math.max(1, a.out.gain.pow || 0) - 1.95) < 0.15, `一撃の主の伸びが ×1.95 にならない(${a.out.gain.pow} → ${b.out.gain.pow})`);
    // r1205-014: 一撃は上がる能力すべてに倍率(いっしょに上がる能力も ×1.95)
    const sub = Object.keys(a.out.gain).find(k => k !== 'pow' && (a.out.gain[k] || 0) >= 4); if (sub) ok(Math.abs((b.out.gain[sub] || 0) / Math.max(1, a.out.gain[sub] || 0) - 1.95) < 0.35, `一撃でいっしょに上がる能力が ×1.95 にならない(${sub} ${a.out.gain[sub]} → ${b.out.gain[sub]})`);
  }
  console.log(`  きき: ふつう 主 +${a.out.gain.pow}・体力 −${100 - a.state.hp} / 一撃 主 +${b.out.gain.pow}・体力 −${100 - b.state.hp}`);
}
// 4b ききの特色「失敗率 −5ポイント」(社長 2026-12-04): β3 の育成は疲れ −15% をやめる(ふつうの減り 16)。切の育成は今までどおり 14
{
  const on = fresh('kiki'); on.hp = 100; on.hpMax = 100; const off = NEW.newRun({ id: 'ax3-kiki', species: 'Mocchi', aid: 'kiki' }); off.hp = 100; off.hpMax = 100;
  ok(NEW.preview(on, { kind: 'train', stat: 'pow' }).hp === 16, `β3 のききの見通しの体力が 16 でない(${NEW.preview(on, { kind: 'train', stat: 'pow' }).hp})`);
  ok(NEW.preview(off, { kind: 'train', stat: 'pow' }).hp === 14, '切のききの疲れ −15% が変わった');
  ok(NEW.AX3.kiki.failCut === 0.05 && !('trait' in NEW.AX3.kiki), 'ききの特色が「失敗率 −5ポイント」だけになっていない');
  const lo = { ...on, hp: 30 }; const lo0 = { ...off, hp: 30 }; const f1 = NEW.preview(lo, { kind: 'train', stat: 'pow' }).fail; const f0 = NEW.preview(lo0, { kind: 'train', stat: 'pow' }).fail;
  ok(Math.abs((f0 - f1) - 0.05) < 0.011, `体力が少ないときの失敗率が5ポイント下がらない(${f0} → ${f1})`);
  ok(NEW.preview(on, { kind: 'train', stat: 'pow' }).fail >= 0, '失敗率が0%より下になった');
}
// 5
{ const s = NEW.newRun({ id: 'ax3-off', species: 'Mocchi', aid: 'mua' }); s.hp = 100; const x = NEW.act(s, { kind: 'train', stat: 'pow', ax: true }); ok(!x.out.ok && x.state === s, '切の育成で ax が通った'); ok(NEW.preview(s, { kind: 'train', stat: 'pow', ax: true }).ax === undefined, '切の育成の見通しに ax が出た'); }
// 6
{
  const s = fresh('mua'); s.ax3 = { e: 12, n: 3, c: 'ab', h: 9 };
  const back = NEW.restore(JSON.parse(JSON.stringify(s))); ok(back && back.ax3 && back.ax3.e === 12 && back.ax3.n === 3 && back.ax3.c === 'ab' && back.ax3.h === 9, '読み直すと ax3 が変わる');
  const bad = NEW.restore({ ...JSON.parse(JSON.stringify(s)), ax3: { e: 'x', n: -5, c: 'zz9', h: 'q' } }); ok(bad && bad.ax3 && bad.ax3.e === 0 && bad.ax3.n === 0 && /^[ab_]*$/.test(bad.ax3.c) && !('h' in bad.ax3), '壊れた ax3 が 0 にならない');
  const old = NEW.newRun({ id: 'old', species: 'Mocchi', aid: 'mua' }); const ob = NEW.restore(JSON.parse(JSON.stringify(old))); ok(ob && !('ax3' in ob), '古い育成に ax3 が足された');
}
// 7
{
  let s = fresh('mua'); let g = 0;
  while (NEW.storyDue(s) === null && g++ < 60) s = next(s);
  if (NEW.storyDue(s) === 1) { s = NEW.storyStep(s, 'b').state; ok(s.ax3.c === 'b', `1話の選び方を覚えない(${s.ax3.c})`); }
  g = 0; while (NEW.storyDue(s) === null && g++ < 60) s = next(s);
  if (NEW.storyDue(s) === 2) { const e0 = s.ax3.e; s = NEW.storyStep(s, 'b').state; ok(s.ax3.c === 'bb' && s.ax3.e === e0 + 5 && s.ax3.h === s.turn + 1, `2話 b のエール+5・たまらない印が無い(${JSON.stringify(s.ax3)})`); }
}
// 8
const read = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', f), 'utf8');
const main = read('56-monhero-success-main.jsx');
ok(/const b3 = typeof msxBeta3Rel === 'function' && msxBeta3Rel\(\);/.test(main) && /const ax3On = b3 \|\| \(!!debug && typeof msxDbgKikiRead === 'function' && msxDbgKikiRead\(\)\)/.test(main), '入が β3 の公開の印か、デバッグの入口の β3 の切替だけになっていない');
ok(/if \(run\.ax3 !== undefined\) return null;/.test(read('56-monsuc-rank.jsx')), 'ax3 の育成をランキングへ送らない印が無い');

console.log(ng ? `モンサク β3 助手の独自の仕組み: NG ${ng} 件` : 'モンサク β3 助手の独自の仕組み: OK');
process.exit(ng ? 1 : 0);
