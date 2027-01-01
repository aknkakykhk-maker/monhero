// 第2章の測定で使う手番。画面と照合する入口も、集計用の入口もこの1本を通す。
// 保存と通信は行わない。係数や敵の能力を測定側に置かない。
'use strict';
const assert = require('node:assert/strict');
const Q = require('./beat-quest-measure').measurePort({ journey: true, island: true });
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const chapter = no => {
  assert(Number.isInteger(no) && no >= 1 && no <= 30);
  return Math.ceil(no / 10);
};
const seedOf = (sample, no, kind = 0, retry = 0) =>
  ((Math.imul(sample + 1, 0x9e3779b1) ^ Math.imul(no, 0x85ebca77) ^ Math.imul(kind, 0xc2b2ae3d) ^ Math.imul(retry, 0x27d4eb2d)) >>> 0) || 1;
// curve-186 と同じ「合計ライフ」。個々の残量の単純平均では、大きな盾役と後衛の重みが変わる。
const hp = b => 100 * b.members.reduce((sum, m) => sum + Math.max(0, m.hp), 0) /
  b.members.reduce((sum, m) => sum + m.hpMax, 0);
const key = Q.beatQuestMemberKey;
const field = s => Q.beatQuestFieldParty(s.party, s.starter);
const common = s => ({ gear: { items: s.gear.items.map(it => ({ ...it, from: 'quest' })) }, loadout: { quest: {} } });
function equipment(s) {
  const equip = Q.measureEquip(s, common(s));
  assert(equip.arms && equip.storyEquip && Q.beatQuestArmorNewDropsOn(), '武器と防具の袋を読めない');
  return equip;
}
function empty(team, lv = 1, cleared = 0) {
  let exp = 0;
  for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l);
  const members = team.map(sp => ({ sp, exp }));
  return {
    party: { members, techs: {}, bank: {} }, starter: null, storyOk: true,
    story: Q.beatQuestStoryNormalize({ started: range(1, cleared), cleared: range(1, cleared) }),
    armOk: true, arms: Q.beatQuestNormalizeArms({ items: [] }), armWield: {},
    gear: { items: [] }, loadout: {}, storyEquipRaw: null, mats: Q.beatQuestNormalizeMats(null),
    ...Q.beatQuestFarmState(null), trainDaily: null, serial: 0,
    items: { ...Q.BEAT_QUEST_ITEM_FIRST.items }, itemSet: Q.BEAT_QUEST_ITEM_FIRST.set, // 道具は、画面と同じ最初の1そろいから
  };
}
function begin(s, { no, seed, mode = 'story', spot, lv, tier = 2 }) {
  const ch = chapter(no), party = field(s), equip = equipment(s);
  const args = { party, equip, tier, seed, ch, progression: true };
  if (mode === 'train') {
    assert.equal(Q.beatQuestTrainChapter(spot), ch);
    assert(Q.beatQuestTrainLevels(s.story, spot).includes(lv), '選べない修行');
    const foes = [Q.beatQuestTrainLord(spot, lv)];
    const b = Q.beatQuestTurnStart({ ...args, boss: foes[0] });
    b.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, trainLv: lv, trainFocus: '', train: spot.id, ch };
    return b;
  }
  const boss = Q.beatQuestStoryBossOf(no);
  if (mode === 'lap') {
    assert(s.story.cleared.includes(no), 'クリアしていない話を周回');
    return Q.beatQuestItemDepart(s, Q.beatQuestLapStart({ ...args, boss, no }));
  }
  assert.equal(mode, 'story');
  assert(!s.story.cleared.includes(no), '初回と山場だけの再戦を区別する');
  const b = Q.beatQuestRunStart({ ...args, boss });
  // ここで話数を確定した後、画面の初戦の処理をちょうど1回通す。次戦以降は RunNext が行う。
  b.run = { ...b.run, story: no, ch, firstClear: true };
  return Q.beatQuestItemDepart(s, Q.beatQuestStoryFightBegin(b));
}
// 戦いの合間に、持ってきた道具を使う。消費と効き目は本体の処理。倒れた子の復活 → 減ったライフ → 次の戦いの備え の順
const effectOf = id => Q.BEAT_QUEST_ITEM_BY_ID[id].effect;
function useItems(s, b) {
  for (let left = (b.run.itemBag || []).filter(Boolean).length; left > 0; left--) {
    const low = b.members.map((m, i) => [m.hp / m.hpMax, i]).sort((x, y) => x[0] - y[0]);
    const mean = low.reduce((n, [v]) => n + v, 0) / low.length, last = b.run.step === b.run.foes.length - 2;
    const strong = b.members.map((m, i) => [m.hp > 0 ? Math.max(m.pow, m.wise) : 0, i]).sort((x, y) => y[0] - x[0])[0][1];
    let pick = null;
    for (const id of new Set(b.run.itemBag.filter(Boolean))) {
      const x = Q.BEAT_QUEST_ITEM_BY_ID[id], e = x.effect;
      const at = e.revive ? low[0][1] : e.life ? low.find(([v]) => v > 0)?.[1] : strong;
      if (!Q.beatQuestItemCanUse(b, id, at)) continue;
      const need = e.revive ? 9 : e.life ? (x.one ? (last ? .8 : .5) - low.find(([v]) => v > 0)[0] : (last ? .9 : .6) - mean) : last ? .01 : 0;
      if (need > 0 && (!pick || need > pick.need)) pick = { id, at, need };
    }
    if (!pick) break;
    // 端末の「続きの記録」の代わりに、今の戦いと同じ印だけを渡す
    const itemRun = { no: b.run.story, seed: b.run.seed, step: b.run.step, rev: b.run.itemRev || 0 };
    const spent = Q.beatQuestItemSpend({ ...s, itemRun, battle: b }, b, pick.id, pick.at);
    assert(spent, '道具を使えない ' + pick.id);
    s.items = spent.items;
    b = spent.battle;
  }
  return b;
}
function advance(s, b) {
  const next = b.run.lap ? Q.beatQuestLapNext : Q.beatQuestRunNext;
  const n = next(b, field(s), equipment(s));
  assert.equal(n.run.step, b.run.step + 1);
  return n;
}
// 1手ごとの記録を見る。回復や戦闘不能で丸める前の、かばった分も含む実被害で確認する。
function damage(before, hit, result) {
  assert(hit && hit.vs.length === before.members.length, '敵の攻撃記録が無い');
  for (let i = 0; i < before.members.length; i++) {
    const m = before.members[i], v = hit.vs[i];
    result.peak = Math.max(result.peak, v / m.hpMax);
    if (v >= m.hpMax || (hit.h0[i] === m.hpMax && hit.h1[i] <= 0)) result.lethal++;
  }
}
// 出会った港の敵の技を、通常の勝率とは別に点検。素の隊で防御を外し、単体技は1体ずつ
// 生き残った場合も試す。第16話は起きた直後から順番に撃たせ、寝起きの補正も本体に任せる。
function unguarded(b, guardRate = 0) {
  const f = b.foe;
  assert(f.port || (b.run.train && b.run.ch >= 2 && !f.set), '港の敵だけを対象にする');
  const report = { shots: 0, peak: 0, lethal: 0 };
  for (let acts = 0; acts < f.techs.length; acts++) {
    const foe = { ...f, acts };
    if (f.port) {
      foe.port = { ...f.port, acts };
      if (f.port.next != null) {
        foe.port.next = acts;
        if (f.port.no === 20) foe.port.breath = 5; // 最大まで息をためた潮吹きも防げるか
      }
      if (f.kind === 'boss' && f.port.no === 16) foe.port.awake = 1;
    } else {
      // 修行の主は技を抽選する。候補を1つずつ残して、当たらなかった技も全て点検する。
      foe.techs = [f.techs[acts]];
    }
    const turn = { ...b, round: 1 + acts, foe, queue: [{ who: 'foe', i: 0 }] };
    const tech = Q.beatQuestFoeTechNow(turn);
    assert(tech);
    assert(tech.rank >= 1 && tech.rank <= 3, '港の敵の技ランク ' + tech.name);
    const target = Q.beatQuestTechTarget(tech);
    assert(['one', 'all'].includes(target));
    for (const aim of target === 'all' ? [-1] : b.members.map((_, i) => i)) {
      const members = b.members.map((m, i) => ({ ...m, hp: aim < 0 || i === aim ? m.hpMax : 0 }));
      const start = { ...turn, members };
      const hit = Q.beatQuestTurnApply(start, guardRate, null).log.slice(b.log.length).find(x => x.k === 'foe');
      assert.equal(hit.aim, aim);
      damage(start, hit, report);
      report.shots++;
    }
  }
  return report;
}
function record(before, after, now, result) {
  const logs = after.log.slice(before.log.length);
  for (const item of logs) if (item.port) result.effects.add(item.port);
  // 反撃・EXで末尾が変わった場合にも、この手の被害を拾う。攻撃できずに終わった番は除く。
  if (now.who === 'foe') {
    const hit = logs.find(x => x.k === 'foe');
    if (hit) damage(before, hit, result);
    else assert(logs.length && logs.every(x => x.k !== 'foe') && after.over, '敵の手番を追えない');
  }
}
// 追加育成の再挑戦は、回復5で大技を連発できない時に備えて、軽い攻撃を選べるようにする。
// 成績・ガッツ・所持品には手を加えず、実際に選べる技だけを候補にする。
function economical(m) {
  const choices = m.techs.filter(id => {
    const t = Q.beatQuestTechById(m.sp, id, m);
    return t && !t.help && t.guts <= 26 && t.guts <= m.guts;
  });
  return choices.length ? { ...m, techs: choices } : m;
}
function playOne(b, opt, result, rng) {
  const { auto, ex } = opt;
  assert(!auto || b.run.lap, '常にオートは周回の検査');
  while (!b.over) {
    assert(++result.turns < 600, '手番が終わらない');
    const now = Q.beatQuestTurnNow(b);
    assert(now, '決着前に手番が無くなった');
    const before = b;
    if (auto) b = Q.beatQuestAutoTurn(b, '', rng);
    else {
      const ready = ex && now.who === 'ally' && Q.beatQuestExReady(b);
      if (ready?.length) {
        b = Q.beatQuestExFire(b, ready);
        if (b.foe.port) Q.beatQuestPortEx(b);
        result.exCount += ready.length;
        record(before, b, now, result);
        continue;
      }
      // B は第1章の通し測定と同じ、中心の成績から1手ごとに上下8ポイント。A・C は攻守とも固定。
      const rate = opt.rate + (opt.vary ? (rng() - .5) * .16 : 0);
      // 今のラウンドに使えない技(撃った後の大砲・続けての旗)は、画面と同じく選べない
      const who = now.who === 'ally' && b.members[now.i];
      const m = who && { ...who, techs: who.techs.filter(t => !Q.beatQuestTechLocked(b, who, Q.beatQuestTechById(who.sp, t, who))) };
      // 186の固定隊は支援専用技を攻撃候補に入れない。拾った装備で進むBは第1章の通し測定と同じ選び方。
      // uniqUse … 島の専用武器を進んで使う人。ガッツが足りれば、自分の番の2回に1回は、その技を選ぶ
      const own = m && opt.uniqUse && !result.uniqLast?.[now.i] ? m.techs.find(t => { const x = Q.beatQuestTechById(m.sp, t, m); return x?.islandUq && x.guts <= m.guts; }) : null;
      const id = !m ? null : own ? own : Q.beatQuestPickTechFor(opt.regroup ? economical(m) : opt.vary ? m : {
        ...m, techs: m.techs.filter(t => !Q.beatQuestTechById(m.sp, t, m)?.help),
      }, rate);
      const marv = Math.max(0, rate - .2);
      const perf = { rate, crit: false, marv, just: marv * .3, mJ: Math.round(marv * 20), nJ: 20, done: true };
      const played = id !== Q.BEAT_QUEST_REST_ID;
      if (opt.uniqUse && m) { result.uniqPlays = (result.uniqPlays || 0) + (own ? 1 : 0); result.allyPlays = (result.allyPlays || 0) + 1; result.uniqLast = { ...result.uniqLast, [now.i]: !!own }; }
      b = Q.beatQuestTurnApply(b, played ? perf : 0, id);
      if (b.run.lap && played) b.run.hand = true;
    }
    if (opt.trace) opt.trace(before, b, now);
    record(before, b, now, result);
  }
  return Q.beatQuestRunSettle(b);
}
function suggested(b, arms, of = Q.beatQuestStoryForce) { // of … 譜面の段を決める数を見る時は beatQuestDanForce
  const { run, members } = b, lv = run.trainLv || run.story;
  const base = Q.beatQuestForceNeed(lv, members.length, Q.beatQuestForceGot(arms, lv));
  return of(base, run.train ? lv : run.story, !!run.train, run.ch);
}
function fight(s, opt, settle) {
  const mod = b => (opt.mod ? opt.mod(b) : b); // 測る時だけ、敵のライフと攻撃に倍率を掛ける(beat-quest-port-total.js)
  let b = mod(begin(s, opt));
  const rng = Q.beatQuestRng(opt.seed ^ 0x83ac5);
  const result = { turns: 0, exCount: 0, peak: 0, lethal: 0, effects: new Set(), road: null, boss: false };
  for (;;) {
    result.boss = b.foe.kind === 'boss';
    const dan = Q.beatQuestDanStory(b, s.arms);
    if (b.run.step === 0) {
      result.force = Q.beatQuestForceSum(b.members);
      result.level = b.members[0].lv;
      result.need = suggested(b, s.arms);
      assert.equal(result.force / suggested(b, s.arms, Q.beatQuestDanForce), dan.ratio, '画面と譜面の物差しのずれ');
      result.shift = Q.beatQuestDanShift(dan.ratio);
    }
    if (result.boss) result.bossShift = Q.beatQuestDanShift(dan.ratio);
    opt.observe?.(b);
    b = playOne(b, opt, result, rng);
    const run = b.run;
    if (!run.train && run.step === run.foes.length - 2) result.road = hp(b); // 物語2戦、周回3戦の直後、回復前
    if (settle) b = settle(s, b, opt);
    else if (run.lap) {
      // 比較用の固定隊は、周回の途中でも経験値・装備を変えない。精算そのものは本体を通す。
      b = Q.beatQuestLapResolve(s, b, i => 'test-' + run.step + '-' + i, opt.now || 0).battle;
    }
    if (b.over !== 'win' || b.run.ended) break;
    if (!run.lap && !run.train) b = useItems(settle ? s : { ...s }, settle ? b : { ...b, run: { ...b.run, drop: [] } }); // 固定の隊は戦利品を受け取らない
    if (opt.bossTeam && run.step === run.foes.length - 2) s = opt.bossTeam;
    b = mod(advance(s, b));
  }
  const win = b.over === 'win';
  return { ...result, effects: [...result.effects], win, step: b.run.step, rounds: b.round,
    // 道中で倒れた隊を勝った隊の集計へ混ぜない。未到達は残量0で全戦の平均に含める。
    road: result.road ?? 0, hp: result.boss ? hp(b) : 0, reason: b.over };
}
module.exports = { Q, range, chapter, seedOf, key, field, common, equipment, empty, begin, advance, hp, unguarded, suggested, fight };
