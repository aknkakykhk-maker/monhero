#!/usr/bin/env node
'use strict';
// 今週のボス。追加の独立比較。既存 --check は別途実行。判定・乱数・戦闘・点の式は上書きしない。
// node weekly-study.js <01→02→03→04→05→06のルート> <同じもの+週エリート案のルート> [01→02のルート] [01→02→03のルート]
// 集計だけを出す。書き込み・通信なし。任意で先頭の2つ以外を省略できる。
const assert = require('node:assert/strict'), path = require('node:path');
const load = dir => require(path.resolve(dir, 'tools/mode/beat-quest-measure.js'));
const [old, adj, orig, carry] = process.argv.slice(2).map(load);
assert(old && adj && old !== adj);
const sum = a => a.reduce((a, b) => a + b, 0);
const avg = a => sum(a) / a.length;
const str = x => JSON.stringify(x);
const same = (a, b) => assert.equal(str(a), str(b));
const seq = (from, n) => Array.from({ length: n }, (_, i) => from + i);
const fmt = x => Number.isFinite(x) ? +x.toFixed(4) : null;
const out = (set, data) => console.log(str({ set, ...data }));
const standard = { lv: 5, tier: 2, plus: 5, rarity: 'N' };
const weak = { ...standard, noWeapon: true };
const strong = { lv: 10, tier: 3, plus: 10, rarity: 'U', armor: 'standard', subs: 1 };
const medic = { ...standard, rarity: 'U', field: ['Mia', 'Tiger', 'Pixie'] };
const presets = new Map();
function gear(src, spec) {
  let opts = presets.get(src);
  if (!opts) { opts = new Map(); presets.set(src, opts); }
  if (!opts.has(spec)) opts.set(spec, src.prepare(spec));
  assert.equal(opts.get(spec).forced.length, 0);
  return opts.get(spec);
}
// 威力順は本来の測定と同じ。手動想定は今から出す成績を見ず、想定成績で使える攻撃を比較する。
// ミーアの回復はだれかが6割以下のとき、味方の番に使用。直前に回復していたら1回待つ。
function pick(Q, st, m, how, mean, prev) {
  const techs = m.techs.map(id => Q.beatQuestTechById(m.sp, id, m)).filter(t => t && Q.beatQuestTechCost(t) <= m.guts);
  if (how === '最大') return techs.sort((a, b) => b.power - a.power)[0]?.id || Q.BEAT_QUEST_REST_ID;
  if (how === '回復' && !prev && !st.killed && st.members.some(x => x.hp > 0 && x.hp <= x.hpMax * 0.60)) {
    const t = techs.find(t => Q.beatQuestSupportOf(t) === 'heal');
    if (t) return t.id;
  }
  // 道中だけ、20未満になったら余力を戻す。ためるを使う仮定の比較用で、ゲームや既存検査は変えない。
  if (how === 'ためる' && st.foe.kind !== 'boss' && m.guts < 20) return Q.BEAT_QUEST_REST_ID;
  return Q.beatQuestPickTechFor({ ...m, techs: techs.filter(t => !Q.beatQuestSupportOf(t)).map(t => t.id) }, mean);
}
let checks = 0, refills = 0;
function run(src, j, grade, seed, spec, how, compare, checkRefill = true) {
  const { Q } = src, boss = Q.BEAT_QUEST_TURN_BOSSES[j], { party, equip } = gear(src, spec);
  const mean = grade / 100, rand = Q.beatQuestRng(seed * 7919 + 13);
  let weapons = equip, st = Q.beatQuestRunStart({ party, boss, tier: 2, seed, equip });
  const route = st.run.foes[1].kind, hands = [0, 0, 0], prev = new Set();
  let heals = 0, rest = 0, own = 0, wpn = 0, ownDmg = 0, wpnDmg = 0, startG = 0, n = 0;
  for (let guard = 0; guard < 400; guard++) {
    const turn = Q.beatQuestTurnNow(st), k = st.run.step;
    if (!turn) {
      st = Q.beatQuestRunSettle(st);
      if (st.run.ended) break;
      const next = Q.beatQuestRunNext(st, party, weapons);
      if (checkRefill) st.members.forEach((m, i) => {
        assert.equal(next.members[i].hp, Math.min(m.hpMax, m.hp + Math.round(m.hpMax * 0.10)));
        assert.equal(next.members[i].guts, Math.min(100, m.guts + 10));
        refills++;
      });
      if (k === 0) startG = avg(next.members.map(x => x.guts));
      st = next; prev.clear(); continue;
    }
    const m = turn.who === 'ally' ? st.members[turn.i] : null;
    const id = m && pick(Q, st, m, how, mean, prev.has(turn.i));
    const rate = Math.max(.01, Math.min(1, mean + (rand() - .5) * (mean === 1 ? 0 : .16)));
    const before = st.log.length;
    st = Q.beatQuestTurnApply(st, { rate, crit: false, marv: 0, just: 0 }, id);
    const events = st.log.slice(before);
    for (const e of events) {
      if (e.k === 'ally' && k === 1) {
        if (e.id.startsWith('wq:')) { wpn++; wpnDmg += e.v; }
        else { own++; ownDmg += e.v; }
      }
      if (e.k === 'heal' && e.sup === 'heal') heals++;
      if (e.k === 'rest') rest++;
    }
    if (m) {
      if (events.some(e => e.k === 'heal')) prev.add(turn.i);
      else prev.delete(turn.i);
    }
    const wm = Q.beatQuestWeaponsAddFromLog(weapons.weapons, events);
    if (wm.weapons !== weapons.weapons) weapons = { ...weapons, weapons: wm.weapons };
    n++; hands[k]++;
  }
  assert(st.run.ended && n === sum(hands));
  if (compare) {
    const x = src.fight(gear(src, spec), { boss, difficulty: 2, seed, mean, sae: false, policy: 'power' });
    same([x.turns, x.per, x.reason, x.dealt], [n, hands.slice(0, st.run.step + 1), st.over, st.run.bossDealt]);
    checks++;
  }
  return { n, route, hands, end: st.over, stage: st.run.step + 1, heals, rest, own, wpn, ownDmg, wpnDmg, startG,
    points: Q.beatQuestRankScore(st.run.bossDealt, 2), bossDamage: st.run.bossDealt };
}
function metrics(rows) {
  const a = rows.map(r => r.n).sort((x, y) => x - y), count = f => rows.filter(f).length;
  const total = k => sum(rows.map(r => r[k]));
  return { count: a.length, turns: sum(a), mean: fmt(avg(a)), p10_50_90: [.1, .5, .9].map(q => a[Math.ceil(a.length * q) - 1]),
    byStage: [0, 1, 2].map(i => fmt(avg(rows.map(r => r.hands[i])))), dead: [1, 2, 3].map(i => count(r => r.end === 'lose' && r.stage === i)),
    win: count(r => r.end === 'win'), time: count(r => r.end === 'time'), score: fmt(total('points') / a.length),
    heals: total('heals'), rest: total('rest'), second: { avgGuts: fmt(total('startG') / count(r => r.stage > 1)), own: total('own'), wpn: total('wpn'),
      perOwn: fmt(total('ownDmg') / total('own')), perWpn: fmt(total('wpnDmg') / total('wpn')) } };
}
function analyze(name, j, grade, seeds, spec, how, options = {}) {
  const play = src => seeds.map(seed => run(src, j, grade, seed, spec, how, !!options.compare, src !== orig));
  const a = play(old), b = play(adj);
  const stat = { boss: old.Q.BEAT_QUEST_TURN_BOSSES[j].id, grade, how };
  const e = a.filter(r => r.route === 'elite'), f = b.filter(r => r.route === 'elite');
  const delta = a.map((r, i) => {
    assert.equal(r.route, b[i].route);
    if (r.route !== 'elite') same(r, b[i]);
    assert.equal(r.hands[0], b[i].hands[0]);
    return b[i].n - r.n;
  });
  const pointDelta = a.map((r, i) => b[i].points - r.points);
  const d = avg(delta), se = Math.sqrt(sum(delta.map(x => (x - d) ** 2)) / (a.length - 1) / a.length);
  const extra = {};
  if (options.history && orig) extra.before03 = metrics(play(orig));
  if (options.history && carry) { const c = play(carry); same(c, a); extra.same03_06 = c.length; }
  out(name, { ...stat, ...extra, before: metrics(a), after: metrics(b), d: fmt(d), se: fmt(se),
    nDown: delta.filter(x => x < 0).length, nUp: delta.filter(x => x > 0).length,
    scoreChanged: pointDelta.filter(x => x !== 0).length, scoreRange: [Math.min(...pointDelta), Math.max(...pointDelta)],
    scoreDown: pointDelta.filter(x => x < 0).length, scoreUp: pointDelta.filter(x => x > 0).length,
    elite: { n: e.length, beforeDead2: e.filter(r => r.stage === 2).length, afterDead2: f.filter(r => r.stage === 2).length } });
}
// 対照: 同じ敵・同じ番の攻撃を1回だけ差し替えて再生。合計被害は実際のライフ差で、全体・残り不足も含む。
function hits(j, grade, seeds) {
  const before = old.Q, after = adj.Q, { party, equip } = gear(old, standard), boss = before.BEAT_QUEST_TURN_BOSSES[j];
  const x = {};
  for (const seed of seeds) {
    const a = before.beatQuestRunPlan({ party, boss, seed }), b = after.beatQuestRunPlan({ party, boss, seed });
    for (let i = 0; i < 3; i++) {
      const f = a[i], g = b[i], kind = f.kind;
      if (kind !== 'elite') same(f, g);
      else {
        assert.equal(f.atk, Math.round(boss.atk * 1.10 * 100) / 100);
        assert.equal(g.atk, boss.atk);
      }
      const first = before.beatQuestTurnStart({ party, boss: f, tier: 2, equip });
      const next = after.beatQuestTurnStart({ party, boss: g, tier: 2, equip });
      for (const k of ['sp', 'kind', 'lv', 'hpMax', 'speed', 'techs', 'def', 'tough']) same(first.foe[k], next.foe[k]);
      const attack = (Q, st) => {
        // 道中の手番差や防御役の違いを混ぜず、ライフ満タンで最初の敵の番だけを比べる。
        st.queue = st.queue.filter(t => t.who === 'foe');
        const end = Q.beatQuestTurnApply(st, { rate: grade / 100, crit: false, marv: 0, just: 0 }, null);
        const h = end.log.find(t => t.k === 'foe'); assert(h);
        return { name: h.tech, aim: h.aim, hurt: sum(end.members.map((m, k) => st.members[k].hp - m.hp)) };
      };
      const h1 = attack(before, first), h2 = attack(after, next);
      same([h1.name, h1.aim], [h2.name, h2.aim]);
      if (kind !== 'elite') same(h1, h2);
      const t = x[kind] ||= { count: 0, old: 0, adj: 0 };
      t.count++; t.old += h1.hurt; t.adj += h2.hurt;
    }
  }
  out('同条件被害', { boss: boss.id, grade, x });
}
function scope() {
  const { party } = gear(old, standard);
  let story = 0, train = 0;
  for (const seed of seq(100001, 100)) {
    for (const i of seq(1, 20)) {
      const plan = ({ Q }) => Q.beatQuestRunPlan({ party, boss: Q.beatQuestStoryBossOf(i), seed });
      same(plan(old), plan(adj)); story++;
    }
    for (const spot of Object.values(old.Q.BEAT_QUEST_TRAIN_SPOTS).flat()) {
      same(old.Q.beatQuestTrainPlan(spot, seed), adj.Q.beatQuestTrainPlan(spot, seed)); train++;
    }
  }
  out('不変', { story, train });
}
// 旧版と10%版それぞれが作った2戦目開始時の状態を組み合わせ、同じ戦いを単独でやり直す。
// ゲームの回復処理や検査に干渉しない。勝敗の手数検査にこの結果を代用しない。
function separate(seeds) {
  if (!orig) return;
  function second(src, seed) {
    const { Q } = src, { party, equip } = gear(src, standard);
    const rand = Q.beatQuestRng(seed * 7919 + 13);
    let st = Q.beatQuestRunStart({ party, boss: Q.BEAT_QUEST_TURN_BOSSES[0], tier: 2, seed, equip }), arms = equip;
    let n = 0;
    while (!st.over) {
      const turn = Q.beatQuestTurnNow(st);
      const id = turn.who === 'ally' ? pick(Q, st, st.members[turn.i], '最大', .5, false) : null;
      const before = st.log.length, rate = .5 + (rand() - .5) * .16;
      st = Q.beatQuestTurnApply(st, { rate, crit: false, marv: 0, just: 0 }, id);
      const wm = Q.beatQuestWeaponsAddFromLog(arms.weapons, st.log.slice(before));
      if (wm.weapons !== arms.weapons) arms = { ...arms, weapons: wm.weapons };
      assert(++n < 400);
    }
    st = Q.beatQuestRunSettle(st);
    assert.equal(st.over, 'win');
    return { n, start: Q.beatQuestRunNext(st, party, arms) };
  }
  const data = { 古いライフとガッツ: [], 古いライフだけ: [], 古いガッツだけ: [], 両方10: [] };
  for (const seed of seeds) {
    const prior = second(orig, seed), current = second(old, seed);
    same(prior.n, current.n); same(prior.start.foe, current.start.foe);
    const { Q } = old;
    for (const [j, group] of Object.values(data).entries()) {
      let st = JSON.parse(str(current.start));
      st.members.forEach((m, i) => {
        if (j < 2) m.hp = prior.start.members[i].hp;
        if (j % 2 === 0) m.guts = prior.start.members[i].guts;
      });
      const rand = Q.beatQuestRng(seed * 7919 + 13);
      for (let i = 0; i < current.n; i++) rand();
      let n = 0;
      while (!st.over) {
        const turn = Q.beatQuestTurnNow(st);
        const id = turn.who === 'ally' ? pick(Q, st, st.members[turn.i], '最大', .5, false) : null;
        st = Q.beatQuestTurnApply(st, { rate: .5 + (rand() - .5) * .16, crit: false, marv: 0, just: 0 }, id);
        assert(++n < 400);
      }
      group.push(n);
    }
  }
  out('2戦目だけの対照', { count: seeds.length, turns: Object.fromEntries(Object.entries(data).map(([k, a]) => [k, sum(a)])) });
}
function supplemental() {
  separate(seq(1, 40)); separate(seq(17001, 600));
  for (const g of [50, 60, 80]) analyze('同じ隊で威力順', 0, g, seq(94001, 300), standard, '最大');
}

function main() {
  scope();
  for (const g of [50, 60, 80, 100]) analyze('既存と同じ種', 0, g, seq(1, 40), standard, '最大', { compare: true, history: true });
  for (const j of [0, 1, 2]) for (const g of [50, 60, 80]) hits(j, g, seq(83001, 500));
  for (const g of [50, 60, 80]) analyze('原因切り分け', 0, g, seq(17001, 600), standard, '最大', { history: true });
  for (const j of [0, 1, 2]) for (const g of [50, 60, 80, 100]) analyze('別の種', j, g, seq(83001, 500), standard, '最大');
  for (const [set, gear, how] of [['装備なし', weak, '最大'], ['育成済み', strong, '最大'], ['成績に合う攻撃', standard, '攻撃'],
    ['道中の温存', standard, 'ためる'], ['ミーア攻撃', medic, '攻撃'], ['ミーア回復', medic, '回復']]) {
    for (const g of [50, 60, 80]) analyze(set, 0, g, seq(94001, 300), gear, how);
  }
  supplemental();
  out('照合件数', { checks, refills });
}
main();

