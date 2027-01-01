// ── ビートクエスト: ビートラッシュの計算(社長 12/24・台帳 r1223-343・344・367。設計と数字 docs/progress/beat-quest-rush-2026-12-24/README.md) ──
// 1曲を通して演奏し、その間に敵が次々出る。ここは計算だけ(保存・通信・画面なし)。
//   曲の前に beatQuestRushPower で「成績ごとの1手のダメージ」を本体の戦いの計算から出しておき、演奏中は足し算と引き算だけにする(重さ)。
//   落ちる物は 39-beat-quest-farm.jsx。曲を最後まで終えた時に1回だけ渡す。途中でやめたら何も渡さない(窓口 12/24)
// first … 1体目の体力(手下の何倍か) / up … 1体倒すごとに増える分 / bossEvery … 何体ごとにボスか / bossHp … ボスの体力
// loot … HARD の曲で1体から落ちる物と経験値の量(クエストバトルの何倍か)。HARD・演奏80%の1時間が、クエストバトルの80%と同じくらいになる数
// turnSec … 戦いの1手にあたる秒 / keep … 敵の番と守りの分を引いた残り / hitSec … 味方が攻撃する間 / cells … 攻撃までの目盛り
//   12/28: かばう技が敵に当たらなくなり(r1226-329)、1手のダメージが下がった。倒せる数が減らないよう first を 0.21 → 0.185、もらえる量が増えないよう loot を 0.31 → 0.29
const BEAT_QUEST_RUSH = Object.freeze({ first: 0.185, up: 0.15, bossEvery: 6, bossHp: 2, turnSec: 8, keep: 0.75, hitSec: 4, cells: 8, loot: 0.29 });
// 難しい曲ほど、1体から落ちる物と経験値の数が増える(社長 r1223-429)。倒す数と、武器のレア度の割合は変えない。loot にさらに掛ける。HARD が基準の1倍(r1223-461)・上げ方は1.1倍ずつくらい・HELL と SINGULARITY だけ大きめ(r1223-460・469)
const BEAT_QUEST_RUSH_DIFF = Object.freeze({ EASY: 0.8, NORMAL: 0.9, HARD: 1, EXPERT: 1.1, MASTER: 1.2, HELL: 1.5, SINGULARITY: 1.7 });
const beatQuestRushDiffMul = (id) => (Object.hasOwn(BEAT_QUEST_RUSH_DIFF, id) ? BEAT_QUEST_RUSH_DIFF[id] : 1);
const beatQuestRushMulText = (id) => `落ちる物 ×${beatQuestRushDiffMul(id).toFixed(2).replace(/0$/, '')}`; // 「×1.0」「×1.35」
const BEAT_QUEST_RUSH_RATES = Object.freeze([0, 0.4, 0.6, 0.7, 0.8, 0.9, 1]);
const beatQuestRushIsBoss = (k) => (k + 1) % BEAT_QUEST_RUSH.bossEvery === 0; // k … それまでに倒した数
const beatQuestRushHp = (base, k) => Math.max(1, Math.round(base * BEAT_QUEST_RUSH.first * (1 + BEAT_QUEST_RUSH.up * k) * (beatQuestRushIsBoss(k) ? BEAT_QUEST_RUSH.bossHp : 1)));
// 次の札を選ぶ: 弱った子がいれば守りと回復、あとは強い技に寄せたくじ(周回の数字を出した farm-sim.js と同じ)
const BEAT_QUEST_RUSH_CARE = Object.freeze(['bell', 'flute', 'fan', 'tome']);
const beatQuestRushPick = (st, m, rnd) => {
  const can = (m.techs || []).map((id) => ({ id, t: id && beatQuestTechById(m.sp, id, m) })).filter((x) => x.t && !beatQuestTechLocked(st, m, x.t) && beatQuestTechCost(x.t) <= m.guts); if (!can.length) return null;
  const care = can.filter((x) => (beatQuestArmBySp(x.t) ? beatQuestArmCares(x.t, []) : BEAT_QUEST_RUSH_CARE.includes(x.t.form)));
  if (care.length && st.members.some((x) => x.hp > 0 && x.hp / x.hpMax < 0.55) && rnd() < 0.75) return care[Math.floor(rnd() * care.length)];
  const hit = can.filter((x) => !x.t.help && (!care.includes(x) || rnd() < 0.3)), l = hit.length ? hit : can.filter((x) => !x.t.help); if (!l.length) return null; /* 助ける技しか撃てない時は、ガッツをためる */ l.sort((x, y) => (y.t.power || 0) - (x.t.power || 0));
  return l[Math.floor(rnd() * rnd() * l.length)];
};
const BEAT_QUEST_RUSH_HARD = Object.freeze([0, 0, 0.02, 0.06, 0.1, 0.12]); // 難しい技ほど成績が下がる分(80%の人で)
const beatQuestRushPerf = (r) => { const marv = Math.max(0, r - 0.2); return { rate: r, crit: false, marv, just: marv * 0.3, done: true, mJ: Math.round(marv * 20), nJ: 20 }; };
// 成績ごとの1手の平均ダメージと、手下1体の体力。倒れない的に24手ずつ打ってみる。曲の前に1回だけ呼ぶ
const beatQuestRushPower = ({ no, party, equip, boss, tier = 2, tries = 6 }) => {
  // 手下の種族で効きが2割ほど変わるので、決まった6通りの手下でならす(同じ隊なら毎回同じ数になる)
  const plans = Array.from({ length: tries }, (_, k) => beatQuestRunPlan({ party, boss, seed: (k + 1) * 977, mix: true })[0]); let hp = 0;
  const hits = BEAT_QUEST_RUSH_RATES.map((rate, ri) => {
    if (!rate) return 0;
    let sum = 0;
    for (let k = 0; k < tries; k++) {
      const rnd = beatQuestRng(ri * 7919 + k * 977 + 1); let st = beatQuestTurnStart({ party, boss: plans[k], tier, equip, progression: true }), own = 0;
      // 話の戦いとして計算する(武器と技の決まりが話の番号で変わる)
      st.run = { story: no, step: 0, foes: [], seed: k + 1 }; hp = st.foe.hpMax; st.foe.hp = st.foe.hpMax = 1e6;
      for (let n = 0; n < 24 && !st.over; n++) {
        const now = beatQuestTurnNow(st); if (!now) break;
        if (now.who === 'foe') { st = beatQuestTurnApply(st, beatQuestRushPerf(rate), null); st.log = st.log.slice(-2); continue; }
        const ex = beatQuestExReady(st); if (ex.length) { st = beatQuestExFire(st, ex); if (st.over) break; } // たまった EX はすぐ撃つ(EX の分も1手のダメージに入る)
        own++; const x = beatQuestRushPick(st, st.members[now.i], rnd);
        st = x ? beatQuestTurnApply(st, beatQuestRushPerf(Math.max(0, rate - (BEAT_QUEST_RUSH_HARD[beatQuestTechRank(x.t)] || 0) * (1 - rate) / 0.2)), x.id) : beatQuestTurnApply(st, 0, BEAT_QUEST_REST_ID);
      }
      sum += (1e6 - Math.max(0, st.foe.hp)) / Math.max(1, own);
    }
    return sum / tries;
  });
  for (let i = 1; i < hits.length; i++) hits[i] = Math.max(hits[i - 1], Number.isFinite(hits[i]) ? hits[i] : 0); // 全部ミスは0・上手いほど下がらない
  return { hp: Number.isFinite(hp) && hp > 0 ? hp : 1, hits };
};
const beatQuestRushHitOf = (power, rate) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0)), R = BEAT_QUEST_RUSH_RATES; let i = 1; while (i < R.length - 1 && r > R[i]) i++;
  return power.hits[i - 1] + (power.hits[i] - power.hits[i - 1]) * (r - R[i - 1]) / (R[i] - R[i - 1]);
};
// 始める。notes … 叩く数の合計 / sec … 曲の長さ / allies … 攻撃する子の数。looks … 出てくる手下の並び(画面が使う)
const beatQuestRushStart = ({ no, diff = 'HARD', seed, power, notes, sec, allies = 3, looks = [] }) => {
  const n = Math.max(1, Math.floor(Number(notes) || 0)), s = Math.max(1, Number(sec) || 0), hits = Math.max(1, Math.min(n, Math.round(s / BEAT_QUEST_RUSH.hitSec)));
  return beatQuestRushReset({ no, diff, seed: seed >>> 0, power, notes: n, hits, allies: Math.max(1, allies), looks, per: (s / BEAT_QUEST_RUSH.turnSec) * BEAT_QUEST_RUSH.keep / hits });
};
// 数えを始まりへ戻す(始める時・リスタート)。終わって受け取った後は戻さない
const beatQuestRushReset = (R) => {
  if (!R || R.ended) return R; const hp = beatQuestRushHp(R.power.hp, 0);
  return Object.assign(R, { n: 0, w: 0, turn: 0, cn: 0, cw: 0, end: Math.round(R.notes / R.hits), kills: [], hp, hpMax: hp, dealt: 0 });
};
// 1つ叩くたび。w … 判定の重み(BEAT_QUEST_RATE_W)。攻撃の時だけ { who, dmg, ko:[倒した敵], boss } を返し、ほかは null。R をその場で書き換える(毎回の作り直しをしない)
const beatQuestRushTap = (R, w) => {
  if (R.n >= R.notes) return null;
  const v = Math.max(0, Math.min(1, Number(w) || 0)); R.n++; R.w += v; R.cn++; R.cw += v;
  return R.n < R.end && R.n < R.notes ? null : beatQuestRushHit(R, 1);
};
// 攻撃1回。余った分は次の敵へ回る。part … 目盛りがどこまでたまっていたか(1 = 全部)
const beatQuestRushHit = (R, part) => {
  const rate = R.cn ? R.cw / R.cn : 0, who = R.turn % R.allies, ko = []; let left = beatQuestRushHitOf(R.power, rate) * R.per * part; const dmg = Math.round(left);
  R.turn++; R.cn = 0; R.cw = 0; R.end = Math.round(R.notes * (R.turn + 1) / R.hits); R.dealt += left;
  while (left >= R.hp && ko.length < 20) { left -= R.hp; const k = beatQuestRushIsBoss(R.kills.length) ? 'boss' : 'minion'; ko.push(k); R.kills.push(k); R.hp = R.hpMax = beatQuestRushHp(R.power.hp, R.kills.length); }
  R.hp = Math.max(0.01, R.hp - left);
  return { who, dmg, rate, ko, boss: beatQuestRushIsBoss(R.kills.length) };
};
// 攻撃までの目盛り(0〜cells)
const beatQuestRushCells = (R) => { const from = R.n - R.cn, all = Math.max(1, R.end - from); return Math.min(BEAT_QUEST_RUSH.cells, Math.floor(R.cn / all * BEAT_QUEST_RUSH.cells)); };
// 曲を最後まで終えた時に1回だけ呼ぶ(途中でやめた時は呼ばない)。残っていた目盛りの分も攻撃してから、落ちる物の計算へ渡す形を返す。2回目は null
const beatQuestRushEnd = (R) => {
  if (!R || R.ended) return null; R.ended = true;
  if (R.cn) beatQuestRushHit(R, Math.min(1, R.cn / Math.max(1, R.end - (R.n - R.cn))));
  return { no: R.no, diff: R.diff, loot: BEAT_QUEST_RUSH.loot * beatQuestRushDiffMul(R.diff), kills: R.kills.slice(), rate: Math.max(0, Math.min(1, R.w / R.notes)), seed: R.seed };
};
