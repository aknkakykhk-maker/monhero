#!/usr/bin/env node
// ビートクエストの無限回廊で、どんな隊が何階まで潜れるかを、本体の戦いの計算で測る(r1226-692)。保存・通信なし。
//   node tools/mode/beat-quest-mugen-balance.js [--reps 10]
//   --auto … 演奏だけ・オートで攻めて防ぐのは演奏・全部オート(敵の番も防がない)を、同じ隊・同じくじで比べる(r1226-715)。オートは成績50%固定・クリティカルなし
//   強さの数字は 39-beat-quest-mugen.jsx の BEAT_QUEST_MUGEN と beatQuestMugenPower をそのまま読む。隊・技の選び方は docs/progress/beat-quest-numbers-2026-12-24/total-sim.js
//   扉の中身(ひと休み・強い敵・道具)は入れていないので、本当はこれより少し深くまで潜れる。番人に時間切れは無い
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..', '..'), at = process.argv.indexOf('--reps'), REPS = at > 0 ? Number(process.argv[at + 1]) : 10;
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-mugen.jsx'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw Error(a); return src.slice(i, j); };
const { M, power } = vm.runInNewContext(`${cut('const BEAT_QUEST_MUGEN = ', 'const beatQuestMugenIsGuard')}${cut('const beatQuestMugenPower', '// ── 階の中身')};({ M: BEAT_QUEST_MUGEN, power: beatQuestMugenPower })`);
const AUTO = process.argv.includes('--auto'); process.argv = [process.argv[0], 'x', __dirname]; const { Q, B, squad, fight: play, pick, seed, rnd, SPS } = require(path.join(ROOT, 'docs/progress/beat-quest-numbers-2026-12-24/total-sim.js'));
// how … play 演奏 / guard 攻めはオート・防ぐのは演奏 / auto 全部オート。オートの1手は本体の beatQuestAutoTurn と同じ { rate: 0.5, crit: false }。EX は、たまったら3体とも撃つ(ほかと同じ)
const fight = (st, rate, opt, how = 'play') => {
  if (how === 'play') return play(st, rate, opt); let n = 0;
  while (!st.over && n < opt.max) {
    const now = Q.beatQuestTurnNow(st); n++; if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, how === 'auto' ? 0 : B.perfOf(Math.max(0, Math.min(1, rate + (rnd() - 0.5) * 0.12))), null); st.log = st.log.slice(-2); continue; }
    const r = Q.beatQuestExReady(st); if (r.length) st = Q.beatQuestExFire(st, r); if (st.over) break; const id = pick(st, st.members[now.i]); st = Q.beatQuestTurnApply(st, id ? { rate: 0.5, crit: false } : 0, id || Q.BEAT_QUEST_REST_ID);
  }
  return { win: st.over === 'win' ? 1 : 0, n, left: st.members.reduce((a, m) => a + Math.max(0, m.hp) / m.hpMax, 0) / st.members.length };
};
const apply = Q.beatQuestTurnApply; Q.beatQuestTurnApply = (st, ...a) => { const r = st.round, x = apply(st, ...a); if (x.round > r && x.round >= M.rageFrom) { x.foe = { ...x.foe }; for (const k of ['atk', 'pow', 'wise']) x.foe[k] *= 1 + M.rage; } return x; };
// [Lv, 演奏%, 装備ランク, 強化, 防具, レア度, 重ね]
const TEAMS = [[4, 60, 1, 0, 'none', 'N', 0], [7, 60, 2, 2, 'none', 'U', 0], [7, 80, 2, 2, 'none', 'U', 0], [10, 60, 3, 5, 'standard', 'R', 0], [10, 80, 3, 5, 'standard', 'R', 0], [10, 95, 3, 5, 'standard', 'R', 0], [20, 60, 4, 10, 'hp', 'R', 2], [20, 80, 4, 10, 'hp', 'R', 2], [30, 60, 5, 15, 'hp', 'R', 5], [30, 80, 5, 15, 'hp', 'R', 5], [30, 95, 5, 15, 'hp', 'L', 5], [50, 60, 10, 20, 'hp', 'L', 5], [50, 80, 10, 20, 'hp', 'L', 5], [50, 95, 10, 20, 'hp', 'L', 5]];
const JOBS = AUTO ? TEAMS.flatMap((t) => ['play', 'guard', ...(t[1] === 80 ? ['auto'] : [])].map((h) => [...t, h])) : TEAMS;
for (const [lv, rate, tier, plus, armor, rarity, dup, how = 'play'] of JOBS) {
  const out = [], n = [0, 0], g = [0, 0];
  for (let k = 0; k < REPS; k++) {
    seed(4000 + k); const team = []; while (team.length < 3) { const x = SPS[Math.floor(rnd() * SPS.length)]; if (!team.includes(x)) team.push(x); }
    const set = squad(10, { team, armor, shuffle: true, lv, w: { rarity, plus, tier, dup } }); let left = 1, d = 1;
    for (; d <= 200; d++) {
      const guard = d % M.band === 0, sp = SPS[Math.floor(rnd() * SPS.length)], p = power(d, guard ? 'guard' : 'minion'), foe = { kind: guard ? 'boss' : 'minion', id: 'mugen', sp, name: sp, hp: p.hp, atk: p.atk, speed: 50, lv: d };
      const make = (carry) => Q.beatQuestTurnStart({ party: set.party, boss: foe, tier: 2, equip: set.equip, progression: true, ch: 1, ...(carry ? { carry } : {}) }); let st = make(); if (left < 1) st = make(st.members.map((m) => ({ hp: Math.round(m.hpMax * left) })));
      st.run = { story: 999, train: 'mugen', trainLv: d, step: 0, seed: 4000 + k, foes: [foe] }; const r = fight(st, rate / 100, { max: 200 }, how), c = guard ? g : n; c[0] += r.n; c[1]++; if (!r.win) break; left = Math.min(1, r.left + M.heal);
    }
    out.push(d - 1);
  }
  out.sort((a, b) => a - b); const q = (p) => out[Math.floor((out.length - 1) * p)]; console.log(`Lv${lv} ${how === 'auto' ? '全部オート' : `${how === 'guard' ? '攻めはオート・防ぐ' : ''}演奏${rate}%`} ${rarity}+${plus}: ${q(0.5)}階(${q(0.1)}〜${q(0.9)}) 手下 ${(n[0] / n[1]).toFixed(1)}番・番人 ${g[1] ? (g[0] / g[1]).toFixed(1) : '-'}番`);
}
