// 第3章の案。道中は1ラウンドごと、山場は左から一巡。正は単体・負は全体。
// 行の順はボスのライフ、攻撃の高い方、手下の威力、ボスの威力。
'use strict';
const rows = {
  21: [5900, 400, 14, [18, -24, 34]],
  22: [6100, 410, 14, [16, 22, 40]],
  23: [6700, 440, -19, [18, 22, -36]],
  24: [7300, 490, 15, [20, -26, 38, -18]],
  25: [7350, 490, -21, [-20, 24, -36]],
  26: [7300, 510, 16, [18, -25, 40]],
  27: [8150, 525, 16, [-21, 24, -42]],
  28: [8500, 550, -22, [20, 26, -42]],
  29: [8100, 445, 16, [20, -26, 44]],
  30: [9650, 580, -22, [20, -28, -42, 16]]
};
// 上は下ごしらえの育成案での初期値。港の32隊をそのまま引き継ぐ本案は次の4体だけ攻撃を調整。
const adjusted = Object.freeze({24:465,26:410,29:355,30:520});
const proposal = no => adjusted[no] || rows[no][1];
// 全オートの比較も演奏する周回も同じ敵。初勝利の戦いには使わない。
const lapCases = [[80,60],[80,50],[75,50],[70,45],[70,40],[65,40]]
  .map(([h,a])=>({hp:h/100,attack:a/100}));
const lapsFor = no => no<28 ? lapCases[0] : lapCases[3];
function stats(no, kind) {
  if (kind === 'boss') return rows[no].slice(0, 2);
  const [h, a] = { minion: [1, 1], elite: [1.55, 1.35], mimic: [1.2, 1.2] }[kind];
  return [(1650 + 80 * (no - 21)) * h, (226 + 9 * (no - 21)) * a];
}
function attack(st) {
  const no = st.run.story, [, , mob, cycle] = rows[no];
  const i = (st.round - 1) % cycle.length, kind = st.foe.kind;
  const special = kind !== 'minion' && st.round % 2 === 0;
  const power = kind === 'boss' ? cycle[i] : special ? (kind === 'mimic' ? 22 : 20) : mob;
  const rank = kind === 'boss' ? [1, 2, no === 30 ? 4 : 3, 1][i] : special ? 2 : 1;
  return { kind: power > 0 ? 'pow' : 'wise', power: Math.abs(power), rank, dist: [] };
}
// 直接の攻撃だけが対象。追加の火傷・反撃には掛けない。
function strike(st, damage) {
  const f = st.foe, r = st.round;
  if (f.kind !== 'boss' || !damage) return damage;
  let k = 1;
  switch (st.run.story) {
    case 21: k = f.sand === r ? 1.25 : 0.65; f.sand = r; break;
    case 22: k = r % 2 ? 0.7 : 1.4; break;
    case 23: k = r % 3 === 0 ? 1.6 : 0.8; break;
    case 24: k = r % 4 === 0 ? 1.65 : 0.85; break;
    case 26: k = r % 3 === 2 ? 1.55 : 0.75; break;
    case 27: if (r % 3 === 2) f.tag = r + 1; break;
    case 28: if (damage >= 450) f.loose = true; break;
    case 29: k = f.hp * 2 > f.hpMax ? 0.8 : 1.35; break;
    case 30: k = r % 4 === 0 ? 1.85 : 0.8; break;
  }
  return Math.round(damage * k);
}
function harm(st) {
  const f = st.foe, r = st.round;
  if (f.kind !== 'boss') return 1;
  switch (st.run.story) {
    case 24: return r % 4 === 0 ? 0.5 : 1;
    case 27: return f.tag === r ? 0.55 : 1;
    case 28: return f.loose ? 0.75 : 1;
    case 29: return f.hp * 2 > f.hpMax ? 1 : 1.25;
    case 30: return r % 4 === 3 ? 1.35 : 1;
    default: return 1;
  }
}
function beforeRecovery(st) {
  if (st.run.story === 25 && st.foe.kind === 'boss' && st.round % 3 !== 0) {
    for (const m of st.members) if (m.hp > 0) m.guts = Math.max(0, m.guts - 8);
  }
}
module.exports = { rows, stats, attack, strike, harm, beforeRecovery, adjusted, proposal, lapCases, lapsFor };
