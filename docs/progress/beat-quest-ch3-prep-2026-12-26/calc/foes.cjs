// 第3章。戦い方の試算にだけ使う案。正は1体、負は全員に分ける威力。
// [ライフ、攻撃、手下の技、ボスの技3つ]。4拍目の技は4ラウンド組の再使用。
const foes = {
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
function attack(st) {
  const [, , mob, list] = foes[st.run.story];
  const kind = st.foe.kind;
  const i = (st.round - 1) % list.length;
  const extra = kind !== 'minion' && st.round % 2 === 0;
  const power = kind === 'boss' ? list[i] : extra ? (kind === 'mimic' ? 22 : 20) : mob;
  const rank = kind === 'boss' ? [1, 2, st.run.story === 30 ? 4 : 3, 1][i] : extra ? 2 : 1;
  return { kind: power > 0 ? 'pow' : 'wise', power: Math.abs(power), rank, dist: [] };
}
// 攻める番の通常ダメージにだけ掛ける。火傷などの別枠は元の計算。
function strike(st, damage) {
  const f = st.foe;
  if (f.kind !== 'boss' || !damage) return damage;
  const r = st.round;
  let mul = 1;
  switch (st.run.story) {
    case 21: mul = f.sand === r ? 1.25 : 0.65; f.sand = r; break;
    case 22: mul = r % 2 ? 0.7 : 1.4; break;
    case 23: mul = r % 3 === 0 ? 1.6 : 0.8; break;
    case 24: mul = r % 4 === 0 ? 1.65 : 0.85; break;
    case 26: mul = r % 3 === 2 ? 1.55 : 0.75; break;
    case 27: if (r % 3 === 2) f.tag = r + 1; break;
    case 28: if (damage >= 450) f.hat = true; break;
    case 29: mul = f.hp * 2 > f.hpMax ? 0.8 : 1.35; break;
    case 30: mul = r % 4 === 0 ? 1.85 : 0.8; break;
  }
  return Math.round(damage * mul);
}
function harm(st) {
  const f = st.foe;
  if (f.kind !== 'boss') return 1;
  const r = st.round;
  switch (st.run.story) {
    case 24: return r % 4 === 0 ? 0.5 : 1;
    case 27: return f.tag === r ? 0.55 : 1;
    case 28: return f.hat ? 0.75 : 1;
    case 29: return f.hp * 2 > f.hpMax ? 1 : 1.25;
    case 30: return r % 4 === 3 ? 1.35 : 1;
  }
  return 1;
}
function after(st) {
  if (st.foe.kind === 'boss' && st.run.story === 25 && st.round % 3 !== 0 && st.foe.hp > 0) {
    for (const m of st.members) if (m.hp > 0) m.guts = Math.max(0, m.guts - 8);
  }
}
module.exports = { foes, attack, strike, harm, after };
