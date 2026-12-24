#!/usr/bin/env node
// 応援パワーのB案(戦いで1回、隊のライフを戻す)で、勝ちがどれだけ増えるか。gear-sim.js と同じ戦い方。保存・通信なし。
//   node cheer-sim.js [--n 300] [--no 10] [--root <本体の置き場>]
'use strict';
const path = require('path'), vm = require('vm'), args = process.argv.slice(2), arg = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const run0 = vm.runInNewContext; let hit = 0;
vm.runInNewContext = (code, ...r) => run0(typeof code === 'string' ? code.replace('{ ...beatQuestGearFx(lo, equip.gear, key) }', () => { hit++; return '{ ...(equip.fxAll || beatQuestGearFx(lo, equip.gear, key)) }'; }) : code, ...r);
const ROOT = args.includes('--root') ? path.resolve(args[args.indexOf('--root') + 1]) : path.resolve(__dirname, '../../../..');
const B = require(path.join(ROOT, 'tools/mode/beat-quest-arm-balance.js')), { Q } = B; if (!hit) throw new Error('差し込み口が見つからない');
const N = arg('--n', 400), NO = arg('--no', 10);
let NOW = NO;
const HARD = [0, 0, 0.02, 0.06, 0.1, 0.12];
const fight = (gear, rate, seed) => {
  let s = seed * 7919 + 5; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const set = B.setup(NOW, false); set.equip.fxAll = gear.fx || {}; let st = B.start(NOW, set), n = 0, used = false; const up = 1 + (gear.rate || 0);
  while (!st.over && n < 90) {
    if (gear.heal && !used && st.members.some((x) => x.hp > 0 && x.hp / x.hpMax < 0.3)) { used = true; st = JSON.parse(JSON.stringify(st)); st.members.forEach((m) => { if (m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * gear.heal)); }); }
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
const ROWS = [['応援なし', {}], ['ライフ20%を1回', { heal: 0.2 }], ['ライフ30%を1回', { heal: 0.3 }]];
for (const no of (args.includes('--no') ? [NO] : [3, 5, 7, 9, 10])) { NOW = no; console.log(`| ${no} | ${ROWS.map(([, g]) => [0.4, 0.5].map((r) => { const l = Array.from({ length: N }, (_, k) => fight(g, r, k + 1)); return `${Math.round(100 * l.filter((x) => x.win).length / N)}%`; }).join(' / ')).join(' | ')} |`); }
