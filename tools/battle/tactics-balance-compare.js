#!/usr/bin/env node
// タクティクスプロのバランスを、数字を変えずに「同じ条件」で比べる道具(2026-12-07 台帳 r1207-002 追記2・追跡表 r1207-009)。
// ゲームのコードは変えない。簡易シミュレーター(tools/playbot/sim/battle.js)の口(rankHook・dealHook・turnHook)だけを使う。
//
//   node tools/battle/tactics-balance-compare.js [--runs 30] [--json <file>]
//
// ① Easy・勇者イブリース: 同じ編成・同じ種(=同じ山札の並び・同じ乱数)で、攻撃カードの選び方だけを変える
//    big   … いちばんダメージの大きい札から(大技で1手撃破を狙う)
//    light … いちばんガッツの軽い札から(軽い技を重ねる)
//    bot   … いまのボットの選び方(参考)
//    比べるもの: 次の WAVE を始めるときのガッツ・WAVE ごとの手数・最終スコア
// ② Normal: WAVE k の始めの手札を「守り札3枚」「攻め寄り」に並べ替える(山札の中身は同じ)。
//    WAVE k-1 までは同じ種・同じボットで進むので、WAVE k の入口の状態は2通りで同じ
//    比べるもの: その WAVE のクリア率(20ターン以内)・残りターン
// ③ Easy・いろいろな編成をボットで回し、ターン切れになった WAVE とクリアした WAVE の1ターンの合計DMG・手札の内訳
//
// スコアはゲームの式(60-app.jsx resolveEnemyDefeat の rawRoundScore → shrinkBattleScore)をここで写す:
//   WAVE ごとに  与ダメ × ((1 + wave×0.1) + max(1, 2 − (20 − 残りターン)×0.05)) × 難易度のスコア倍率 ÷ 1000(切り捨て・最低1)
//   残りターン = 21 − そのWAVEのターン数。与ダメはシミュレーターの数え方(最後の一撃の余りも入る)
const fs = require('fs');
const path = require('path');
const S = require('../playbot/sim/battle');

const G = S.G;
const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const RUNS = Math.max(5, Number(argOf('--runs', 30)) || 30);
const JSON_OUT = argOf('--json', '');

const isAtk = (c) => !!c && ['atk', 'range_atk', 'unique'].includes(c.type);
const isGuardish = (c) => !!c && (c.type === 'guard' || (c.teach && !isAtk(c) && c.subType !== 'stun_atsu'));
const scoreMult = (diff) => (G.DIFFICULTY_SETTINGS[diff] && G.DIFFICULTY_SETTINGS[diff].score) || 1;
const waveScore = (diff, wave, dmg, turns) => {
  const remaining = Math.max(0, 21 - turns);
  const waveMult = 1 + wave * 0.1;
  const turnMult = Math.max(1, 2 - (20 - remaining) * 0.05);
  const raw = Math.floor(dmg * (waveMult + turnMult) * scoreMult(diff));
  return raw > 0 ? Math.max(1, Math.floor(raw / 1000)) : 0;
};
const sum = (a) => a.reduce((x, y) => x + y, 0);
const avg = (a) => (a.length ? sum(a) / a.length : NaN);
const r1 = (x) => (Number.isFinite(x) ? Math.round(x * 10) / 10 : '—');
const pct = (x) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : '—');
const gutsOf = (st) => {
  const alive = G.tacticsAliveSlots(st.units).map((i) => G.normalizeTacticsUnit(st.units[i]));
  return { now: sum(alive.map((u) => u.guts)), max: sum(alive.map((u) => u.maxGuts)) };
};

// 1ラン回して、WAVE ごとの記録(始めのガッツ・ターン・与ダメ・スコア)と1ターンごとの記録を返す
function run({ heroId, allies, difficulty, seed, rank = null, deal = null, maxWave = 10, assist = 'bot' }) {
  const waves = []; const turns = [];
  let cur = null;
  const res = S.simulateRun({
    heroId, allies, difficulty, seed, maxWave, assist,
    rankHook: rank,
    dealHook: (st, pool) => {
      const g = gutsOf(st);
      const hero = G.normalizeTacticsUnit(st.units[st.heroSlot]);
      cur = { wave: st.wave, gutsStart: g.now, gutsMax: g.max, heroGuts: hero ? hero.guts : 0, heroGutsMax: hero ? hero.maxGuts : 0, dealt: 0, turns: 0, cleared: false, enemyMax: st.enemy.maxHp, enemyLeft: st.enemy.maxHp };
      waves.push(cur);
      return deal ? deal(st, pool) : null;
    },
    turnHook: (st, t) => {
      if (!cur) return;
      cur.dealt += t.dealt; cur.turns = st.turn; cur.enemyLeft = st.enemy.hp;
      turns.push({ wave: st.wave, turn: st.turn, dealt: t.dealt, hand: t.hand.map((c) => c.type), picks: t.picks.map((p) => p.card.type), emergency: t.emergency });
    },
  });
  waves.forEach((w, i) => {
    w.cleared = i < waves.length - 1 || res.result === 'clear';
    if (!w.cleared) w.turns = 20;
    w.score = w.cleared ? waveScore(difficulty, w.wave, w.dealt, w.turns) : 0;
  });
  return { res, waves, turns, score: sum(waves.map((w) => w.score)) };
}

const lines = [];
const out = (s = '') => { lines.push(s); console.log(s); };
const data = {};

// ---------- ① Easy・イブリース: 大技 vs 軽い技 ----------
// WAVE k だけ攻撃カードの選び方を変え、ほかの WAVE はいまのボット。WAVE k の入口までは同じ種・同じボットなので状態は同じ
const POLICIES = {
  big: (o) => o.value * 1000 - o.cost,          // ダメージの大きい札から(ガッツは見ない)= 大技で1手撃破を狙う
  light: (o) => -o.cost * 100000 + o.value,      // ガッツの軽い札から(同じ重さならダメージの大きい方)= 軽い技を重ねる
};
const onlyAt = (k, fn) => (st, o) => (st.wave === k ? fn(o) : o.rank);
const PARTIES = [
  { heroId: 'Iblis', allies: ['Golem', 'Tiger', 'Ham'] },
  { heroId: 'Iblis', allies: ['Pixie', 'Mocchi', 'Suezo'] },
];
const EXP1_WAVES = [1, 2, 3, 4, 5, 6, 7, 8, 9];
data.exp1 = [];
out('## ① Easy・勇者イブリース: 大技で1手撃破 vs 軽い技を重ねる');
out(`(WAVE k だけ選び方を変え、前後の WAVE はいまのボット。種 1〜${RUNS * 4} のうち「big は1手で倒し、light は2手以上かかった」回 = 分かれた回 だけを並べる)`);
for (const party of PARTIES) {
  out(`\n### 編成: イブリース(勇者) + ${party.allies.join('・')}`);
  out('| WAVE k | 分かれた回 / 回した数 | WAVE k の手数 big / light | 次WAVE開始 勇者ガッツ big / light(上限) | 次WAVE開始 全員ガッツ big / light | WAVE k のスコア big / light | 累計ターン big / light | 最終スコア big / light | クリア big / light |');
  out('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const k of EXP1_WAVES) {
    const split = []; let tried = 0;
    for (let i = 0; i < RUNS * 4 && split.length < RUNS; i++) {
      const b = run({ ...party, difficulty: 'Easy', seed: i + 1, rank: onlyAt(k, POLICIES.big) });
      const l = run({ ...party, difficulty: 'Easy', seed: i + 1, rank: onlyAt(k, POLICIES.light) });
      if (!b.waves[k] || !l.waves[k]) continue; // 次の WAVE まで届かない
      tried += 1;
      if (b.waves[k - 1].turns === 1 && l.waves[k - 1].turns >= 2) split.push({ b, l });
    }
    if (!split.length) { out(`| ${k} | 0 / ${tried} | — | — | — | — | — | — | — |`); continue; }
    const A = (side, f) => avg(split.map((x) => f(x[side])));
    const nx = (r) => r.waves[k];
    const row = {
      k, n: split.length, tried,
      turnsB: A('b', (r) => r.waves[k - 1].turns), turnsL: A('l', (r) => r.waves[k - 1].turns),
      heroB: A('b', (r) => nx(r).heroGuts), heroL: A('l', (r) => nx(r).heroGuts), heroMax: A('b', (r) => nx(r).heroGutsMax),
      allB: A('b', (r) => nx(r).gutsStart), allL: A('l', (r) => nx(r).gutsStart), allMax: A('b', (r) => nx(r).gutsMax),
      wsB: A('b', (r) => r.waves[k - 1].score), wsL: A('l', (r) => r.waves[k - 1].score),
      ttB: A('b', (r) => sum(r.waves.map((w) => w.turns))), ttL: A('l', (r) => sum(r.waves.map((w) => w.turns))),
      scB: A('b', (r) => r.score), scL: A('l', (r) => r.score),
      clB: A('b', (r) => (r.res.result === 'clear' ? 1 : 0)), clL: A('l', (r) => (r.res.result === 'clear' ? 1 : 0)),
      bigWins: split.filter((x) => x.b.score > x.l.score).length,
    };
    out(`| ${k} | ${row.n} / ${tried} | ${r1(row.turnsB)} / ${r1(row.turnsL)} | ${r1(row.heroB)} / ${r1(row.heroL)}(${r1(row.heroMax)}) | ${r1(row.allB)} / ${r1(row.allL)}(${r1(row.allMax)}) | ${r1(row.wsB)} / ${r1(row.wsL)} | ${r1(row.ttB)} / ${r1(row.ttL)} | ${r1(row.scB)} / ${r1(row.scL)}(big が上 ${row.bigWins}/${row.n}) | ${pct(row.clB)} / ${pct(row.clL)} |`);
    data.exp1.push({ party, ...row });
  }
}

// ---------- ② Normal: 守り札3枚 vs 攻め寄り ----------
// WAVE k の始めだけ並べ替える。ほかの WAVE はそのまま
const handGuard3 = (pool) => {
  const g = pool.filter(isGuardish).slice(0, 3);
  if (g.length < 3) return null; // 守り札が3枚そろわない山札は数えない
  const rest = pool.filter((c) => !g.includes(c));
  return [...g, ...rest.slice(0, 2), ...rest.slice(2)];
};
const handAttack = (pool) => {
  const a = pool.filter(isAtk).slice(0, 4);
  const rest = pool.filter((c) => !a.includes(c));
  return [...a, ...rest];
};
const NORMAL_PARTIES = [
  { heroId: 'Iblis', allies: ['Golem', 'Tiger', 'Ham'] },
  { heroId: 'Golem', allies: ['Pixie', 'Mocchi', 'Suezo'] },
  { heroId: 'Mocchi', allies: ['Tiger', 'Golem', 'Pixie'] },
];
const TARGET_WAVES = [2, 5, 8, 10];
data.exp2 = [];
out('\n## ② Normal: WAVE の始めの手札が守り札3枚に偏ったとき vs 攻め寄り');
out(`(守り札 = ガード・攻撃でないアシカ。WAVE k−1 までは同じ種・同じボットで進む = 入口の状態は同じ。種 1〜${RUNS})`);
out('\n| 編成(勇者) | WAVE | 比べた数 | クリア率 守り3 | クリア率 攻め寄り | 残りターン 守り3 | 残りターン 攻め寄り | 手数の差(守り3 − 攻め) | 全滅 守り3 / 攻め |');
out('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const exp2Row = (party, k, want, label = '') => {
    const pairs = [];
    for (let i = 0; i < want * 2 && pairs.length < want; i++) {
      let usable = true;
      const mk = (fn) => (st, pool) => {
        if (st.wave !== k) return null;
        const re = fn(pool);
        if (!re) usable = false;
        return re;
      };
      const g = run({ ...party, difficulty: 'Normal', seed: i + 1, maxWave: k, deal: mk(handGuard3) });
      if (!usable || !g.waves[k - 1]) continue; // 守り札がそろわない・そこまで届かない種は飛ばす
      const a = run({ ...party, difficulty: 'Normal', seed: i + 1, maxWave: k, deal: mk(handAttack) });
      if (!a.waves[k - 1]) continue;
      pairs.push({ g: g.waves[k - 1], a: a.waves[k - 1], gRes: g.res.result, aRes: a.res.result });
    }
    if (!pairs.length) { out(`| ${party.heroId}${label} | ${k} | 0 | — | — | — | — | — | — |`); return; }
    const cr = (side) => pairs.filter((p) => p[side].cleared).length / pairs.length;
    const left = (side) => avg(pairs.filter((p) => p[side].cleared).map((p) => 21 - p[side].turns));
    const dT = avg(pairs.map((p) => p.g.turns - p.a.turns));
    const wipes = (r) => pairs.filter((p) => p[r] === 'wipe').length;
    out(`| ${party.heroId}${label} | ${k} | ${pairs.length} | ${pct(cr('g'))} | ${pct(cr('a'))} | ${r1(left('g'))} | ${r1(left('a'))} | ${r1(dT)} | ${wipes('gRes')} / ${wipes('aRes')} |`);
    data.exp2.push({ hero: party.heroId + label, wave: k, n: pairs.length, clearG: cr('g'), clearA: cr('a'), leftG: left('g'), leftA: left('a'), dT });
};
for (const party of NORMAL_PARTIES) for (const k of TARGET_WAVES) exp2Row(party, k, RUNS);
// 偏りが出た所だけ少し広げる: WAVE 9・10(終盤)を種を増やして見直す
for (const party of NORMAL_PARTIES) for (const k of [9, 10]) exp2Row(party, k, RUNS * 3, '(広げ)');

// ---------- ③ Easy: ターン切れの流れ vs クリアの流れ ----------
out('\n## ③ Easy: ターン切れになった WAVE とクリアした WAVE の、1ターンの合計DMG と手札の内訳');
const HEROES = S.MONS.map((m) => m.id);
const rng = S.mulberry32(20261207);
const runs3 = [];
for (let i = 0; i < RUNS * 10; i++) {
  const heroId = HEROES[Math.floor(rng() * HEROES.length)];
  const allies = S.pickAllies(heroId, rng, 3);
  runs3.push({ heroId, ...run({ heroId, allies, difficulty: 'Easy', seed: 1000 + i }) });
}
const timeouts = runs3.filter((r) => r.res.result === 'timeout');
const wipes3 = runs3.filter((r) => r.res.result === 'wipe');
out(`ラン ${runs3.length} 回(勇者・供モンは種で選ぶ・ボットの遊び方): クリア ${runs3.filter((r) => r.res.result === 'clear').length} / ターン切れ ${timeouts.length} / 全滅 ${wipes3.length}`);
const byWave = {};
for (const r of runs3) for (const w of r.waves) {
  const key = w.wave; byWave[key] = byWave[key] || { clear: [], timeout: [] };
  const ts = r.turns.filter((t) => t.wave === w.wave);
  const rec = { hero: r.heroId, left: w.enemyLeft / Math.max(1, w.enemyMax), enemyMax: w.enemyMax, dmgPerTurn: avg(ts.map((t) => t.dealt)), turns: w.turns, hand: ts.flatMap((t) => t.hand), picks: ts.flatMap((t) => t.picks), emergency: ts.filter((t) => t.emergency).length };
  if (w.cleared) byWave[key].clear.push(rec); else if (r.res.result === 'timeout') byWave[key].timeout.push(rec);
}
const share = (list, f) => { const all = list.flatMap(f); return all.length ? all : []; };
const mix = (types) => {
  const n = types.length || 1;
  const c = (fn) => types.filter(fn).length / n;
  return `攻 ${pct(c((t) => ['atk', 'range_atk', 'unique'].includes(t)))}・守 ${pct(c((t) => t === 'guard'))}・他 ${pct(c((t) => !['atk', 'range_atk', 'unique', 'guard'].includes(t)))}`;
};
out('\n| WAVE | ターン切れ 回数 | クリア 回数 | 1ターンの合計DMG ターン切れ | 同 クリア | 手札の内訳 ターン切れ | 手札の内訳 クリア | 使った札 ターン切れ | 使った札 クリア |');
out('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
data.exp3 = { total: runs3.length, timeout: timeouts.length, wipe: wipes3.length, waves: {} };
for (const w of Object.keys(byWave).map(Number).sort((a, z) => a - z)) {
  const b = byWave[w];
  if (!b.timeout.length) continue;
  const dT = avg(b.timeout.map((x) => x.dmgPerTurn)); const dC = avg(b.clear.map((x) => x.dmgPerTurn));
  out(`| ${w} | ${b.timeout.length} | ${b.clear.length} | ${r1(dT)} | ${r1(dC)} | ${mix(share(b.timeout, (x) => x.hand))} | ${mix(share(b.clear, (x) => x.hand))} | ${mix(share(b.timeout, (x) => x.picks))} | ${mix(share(b.clear, (x) => x.picks))} |`);
  data.exp3.waves[w] = { timeout: b.timeout.length, clear: b.clear.length, dmgTimeout: dT, dmgClear: dC, heroesTimeout: b.timeout.map((x) => x.hero) };
}
const heroCount = {};
timeouts.forEach((r) => { heroCount[r.heroId] = (heroCount[r.heroId] || 0) + 1; });
{
  const b10 = byWave[10] || { clear: [], timeout: [] };
  const need = avg([...b10.clear, ...b10.timeout].map((x) => x.enemyMax)) / 20;
  out(`\nWAVE 10 の敵ライフ(平均) ${r1(need * 20)} → 20ターンで倒すのに要る1ターンの合計DMG ${r1(need)}。ターン切れの回に残っていた敵ライフ 平均 ${pct(avg(b10.timeout.map((x) => x.left)))}(中央 ${pct([...b10.timeout.map((x) => x.left)].sort((a, z) => a - z)[Math.floor(b10.timeout.length / 2)])})`);
  out(`ターン切れの回の内訳: 残り10%未満 ${b10.timeout.filter((x) => x.left < 0.1).length} 回・10〜30% ${b10.timeout.filter((x) => x.left >= 0.1 && x.left < 0.3).length} 回・30%以上 ${b10.timeout.filter((x) => x.left >= 0.3).length} 回`);
  data.exp3.need = need; data.exp3.left = b10.timeout.map((x) => x.left);
}
out(`\nターン切れになった勇者: ${Object.entries(heroCount).sort((a, z) => z[1] - a[1]).map(([k, v]) => `${k}×${v}`).join('・') || 'なし'}`);
data.exp3.heroCount = heroCount;

if (JSON_OUT) { fs.mkdirSync(path.dirname(path.resolve(JSON_OUT)), { recursive: true }); fs.writeFileSync(JSON_OUT, JSON.stringify(data, null, 1)); }
