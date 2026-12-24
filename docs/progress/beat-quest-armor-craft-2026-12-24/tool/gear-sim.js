#!/usr/bin/env node
// 防具・アクセの育ちと刻印で、第10話の山場が何番早くなるか。本体の戦いの計算に、装備の数字だけ外から渡す。保存・通信なし。
//   node gear-sim.js [--n 400] [--no 10] [--root <本体の置き場>]   …技の選び方は farm-sim.js と同じ「強い技に寄せたくじ・弱ったら守りと回復」。EX は撃てる時に撃つ
// 決めごと: 刻印の「長押し・フリック・外側」は、その音の割合(下の SHARE)ぶん成績が上がるとみなす。フルコンボは成績95%以上の時だけ
'use strict';
const path = require('path'), vm = require('vm'), args = process.argv.slice(2), arg = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const run0 = vm.runInNewContext; let hit = 0;
vm.runInNewContext = (code, ...r) => run0(typeof code === 'string' ? code.replace('{ ...beatQuestGearFx(lo, equip.gear, key) }', () => { hit++; return '{ ...(equip.fxAll || beatQuestGearFx(lo, equip.gear, key)) }'; }) : code, ...r);
const ROOT = args.includes('--root') ? path.resolve(args[args.indexOf('--root') + 1]) : path.resolve(__dirname, '../../../..');
const B = require(path.join(ROOT, 'tools/mode/beat-quest-arm-balance.js')), { Q } = B; if (!hit) throw new Error('差し込み口が見つからない');
const N = arg('--n', 400), NO = arg('--no', 10), SHARE = { hold: 0.15, flick: 0.1, outer: 0.33 };
const HARD = [0, 0, 0.02, 0.06, 0.1, 0.12];
const fight = (gear, rate, seed) => {
  let s = seed * 7919 + 5; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const set = B.setup(NO, false); set.equip.fxAll = gear.fx || {}; let st = B.start(NO, set), n = 0; const up = 1 + (gear.rate || 0);
  while (!st.over && n < 90) {
    const now = Q.beatQuestTurnNow(st); n++;
    if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, B.perfOf(rate), null); st.log = st.log.slice(-2); continue; }
    const go = Q.beatQuestExReady(st); if (go.length) { st = Q.beatQuestExFire(st, go); if (st.over) break; }
    const m = st.members[now.i], c = m.techs.map((id) => ({ id, t: id && Q.beatQuestTechById(m.sp, id, m) })).filter((x) => x.t && Q.beatQuestTechCost(x.t) <= m.guts);
    if (!c.length) { st = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID); continue; }
    const g = c.filter((x) => ['bell', 'flute', 'fan', 'tome'].includes(x.t.form)); let id;
    if (g.length && st.members.some((x) => x.hp > 0 && x.hp / x.hpMax < 0.55) && rnd() < 0.75) id = g[Math.floor(rnd() * g.length)].id;
    else { const a = c.filter((x) => !g.includes(x) || rnd() < 0.3), l = (a.length ? a : c).sort((x, y) => (y.t.power || 0) - (x.t.power || 0)); id = l[Math.floor(rnd() * rnd() * l.length)].id; }
    const r = Math.max(0, rate - HARD[Q.beatQuestTechRank(Q.beatQuestTechById(m.sp, id, m))] * (1 - rate) / 0.2), p = B.perfOf(r);
    st = Q.beatQuestTurnApply(st, { ...p, rate: Math.min(1.5, r * up), base: r, full: rate >= 0.95 }, id);
  }
  return { win: st.over === 'win', n, left: st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / st.members.length };
};
// 防具1 + アクセ3。育ち: 装備ランクの伸び × (1 + レア度 + 強化2%×段 + 重ね4%×本)
const RANK = [1, 1.22, 1.46, 1.72], RAR = { N: 0, U: 0.08, R: 0.16, L: 0.28 };
const grow = (r, plus, dup, rank = 1) => (1 + RAR[r] + 0.02 * plus + 0.04 * dup) * RANK[rank - 1];
const flat = (o, k) => Object.fromEntries(Object.entries(o).map(([a, v]) => [a, v * k]));
const BODY = { hpFlat: 28, defFlat: 14 }, HEAVY = { hpFlat: 49, defFlat: 17 }, ATK = { atkFlat: 17 + 12 + 8, hpFlat: 14 + 18 }; // Ⅰの 木の盾 / 木の重盾 / 羽根のお守り + 鈴のお守り + リボン(攻めの3つ)
const add = (...l) => l.reduce((a, o) => { for (const [k, v] of Object.entries(o)) a[k] = (a[k] || 0) + v; return a; }, {});
const ONLY = args.includes('--last') ? -Number(args[args.indexOf('--last') + 1]) : 0; // --last 3 … 下の3行だけ
const all = (k, body = BODY) => flat(add({}, body, ATK), k);
// 刻印の上限 = その刻印のいちばん良い数の2つ分(防具は1つしか着ないので1つ分)
const I = { atk: 0.042, hp: 0.05, guardUp: 0.025, marvUp: 0.133, fullUp: 0.167 }, OUTER = SHARE.outer * 0.1;
const best = { atk: I.atk, hp: I.hp, marvUp: I.marvUp, fullUp: I.fullUp };
const ROWS = [
  ['無し(武器だけ)', {}], ['拾ったまま(ふつう・Ⅰ)', { fx: all(1) }], ['レア・Ⅱ・+5', { fx: all(grow('U', 5, 0, 2)) }], ['エピック・Ⅲ・+10・重ね2', { fx: all(grow('R', 10, 2, 3)) }], ['伝説・Ⅳ・+10・重ね5', { fx: all(grow('L', 10, 5, 4)) }], ['伝説・Ⅰ・+10・重ね5', { fx: all(grow('L', 10, 5, 1)) }],
  ['伝説・Ⅳ・+10・重ね5・重盾', { fx: all(grow('L', 10, 5, 4), HEAVY) }],
  ['刻印だけ: 攻撃', { fx: { ...all(1), atk: I.atk } }], ['刻印だけ: ライフと防御', { fx: { ...all(1), hp: I.hp, guardUp: I.guardUp } }], ['刻印だけ: MARVELOUS', { fx: { ...all(1), marvUp: I.marvUp } }], ['刻印だけ: 外側', { fx: all(1), rate: OUTER }],
  ['全部: 伝説・Ⅳ・+10・重ね5・刻印(防具2 + アクセ3種)', { fx: { ...all(grow('L', 10, 5, 4)), ...best }, rate: OUTER }], ['全部で、アクセの刻印の上限を1.5つ分にした時', { fx: { ...all(grow('L', 10, 5, 4)), ...best, marvUp: I.marvUp * 0.75, fullUp: I.fullUp * 0.75 }, rate: OUTER * 0.75 }], ['全部で、アクセの刻印の上限を1つ分にした時', { fx: { ...all(grow('L', 10, 5, 4)), ...best, marvUp: I.marvUp / 2, fullUp: I.fullUp / 2 }, rate: OUTER / 2 }],
];
console.log(`第${NO}話・Lv${NO}・${N}回ずつ\n\n| 防具とアクセ | 60%: 番 / 勝ち / 残り | 80%: 番 / 勝ち / 残り | 95%: 番 / 勝ち / 残り |\n|---|---|---|---|`);
for (const [name, g] of ROWS.slice(ONLY)) console.log(`| ${name} | ${[0.6, 0.8, 0.95].map((r) => { const l = Array.from({ length: N }, (_, k) => fight(g, r, k + 1)), w = l.filter((x) => x.win), a = (k) => w.reduce((n, x) => n + x[k], 0) / Math.max(1, w.length); return `${a('n').toFixed(1)} / ${Math.round(100 * w.length / N)}% / ${Math.round(100 * a('left'))}%`; }).join(' | ')} |`);
