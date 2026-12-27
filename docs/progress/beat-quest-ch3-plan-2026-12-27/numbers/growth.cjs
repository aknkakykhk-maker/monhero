// 港の第2稿の育成手順を固定し、島の前後も同じ装備と経験値を引き継ぐ。
'use strict';
const assert = require('node:assert/strict');
const Q = require('./engine.cjs');
const forms = ['greatsword', 'scythe', 'whip', 'gauntlet', 'katana', 'hammer',
  'bell', 'spear', 'flute', 'axe', 'sword', 'fan'];
const schedules = {
  半分: [1, 2, 1, 1, 1, 2, 1, 1, 1, 2],
  目安: [2, 3, 2, 3, 2, 3, 2, 3, 2, 3],
  なし: Array(10).fill(0)
};
const { pair, gifts, port, earlier } = require('./draw.cjs');
const random = seed => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const middle = values => values.slice().sort((a, b) => a - b)[Math.floor(values.length / 2)];

// 3体に実物12本を4本ずつ。種類で装備条件を満たす。誰でも持てる渡し物の特例は使わない。
function fit(team) {
  const slots = team.map(() => []);
  const candidates = forms.map((f, k) => ({
    k, ok: [k % 3, (k + 1) % 3, (k + 2) % 3].filter(i => Q.beatQuestArmCan(team[i], f))
  })).sort((a, b) => a.ok.length - b.ok.length);
  const search = i => {
    if (i === candidates.length) return true;
    const { k, ok } = candidates[i];
    for (const j of ok) {
      if (slots[j].length === 4) continue;
      slots[j].push(k);
      if (search(i + 1)) return true;
      slots[j].pop();
    }
    return false;
  };
  return search(0) && slots.map(row => row.sort((a, b) => a - b));
}
const starter = { team: Array.from(Q.BEAT_QUEST_TRIAL_TEAM), slots: [[0, 3, 6, 9], [1, 4, 7, 10], [2, 5, 8, 11]] };
function roster() {
  // 敵・成績・勝敗を一切見ず、出番が少ない種族から選ぶ。同じ3種の並べ替えを数えない。
  const all = Array.from(Q.beatQuestStarterChoices()), pool = [], out = [starter];
  for (const [i, a] of all.entries()) for (let j = i + 1; j < all.length; j++) {
    for (const c of all.slice(j + 1)) {
      const team = [a, all[j], c];
      if (team.every(sp => starter.team.includes(sp))) continue;
      const slots = fit(team);
      if (slots) pool.push({ team, slots });
    }
  }
  const counts = Object.fromEntries(all.map(k => [k, Number(starter.team.includes(k))]));
  while (out.length < 32) {
    const score = entry => entry.team.reduce((n, sp) => n + counts[sp] ** 2, 0);
    const i = pool.reduce((best, entry, i) => score(entry) < score(pool[best]) ? i : best, 0);
    const [entry] = pool.splice(i, 1);
    for (const sp of entry.team) counts[sp]++;
    out.push(entry);
  }
  return out;
}
function need(lv) {
  const base = Q.beatQuestAdventureBaseExp(lv);
  if (lv <= 10) return base;
  const at = [1, 1.3, 1.6, 1.95, 2.15], i = Math.floor((lv - 10) / 10);
  const n = Math.round(base * (at[i] + (at[i + 1] - at[i]) * ((lv - 10) % 10 / 10)));
  assert(Number.isInteger(n) && n > 0);
  return n;
}
// 第2章の資料で使った総合力。鈴と笛の係数だけを以前の値に戻した比較列。
function beforeRetune(m) {
  const F = Q.BEAT_QUEST_FORMULA, W = Q.BEAT_QUEST_FORCE, atk = Math.max(m.pow, m.wise);
  const hit = F.atkBase + atk * F.atkStat;
  const life = m.hpMax * (F.defRef + m.tough * F.defTough + atk * F.defSame) / F.defRef;
  const arms = Object.values(m.wt), has = f => arms.some(t => t.form === f);
  const w = arms.reduce((s, t) => s + W.each + W.grow * Math.max(0, t.power / Q.BEAT_QUEST_ARM_ROLES[t.form].power - 1), 0);
  return Math.round(Math.sqrt(hit * life) * (m.speed / W.spdRef) ** W.spd * (W.bare + w + 0.5 * has('bell') + 0.3 * has('flute')));
}
function squad(entry, lv, arms) {
  // 測定器へは現在の本体で同じLvになる経験値を渡す。育成の経験値は別に持つ。
  let exp = 0;
  for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l);
  const members = entry.team.map(sp => ({ sp, exp }));
  const items = forms.map((form, i) => ({ uid: 'n' + i, form, ...arms[form] }));
  const armWield = {};
  members.forEach((m, i) => {
    const row = entry.slots[i].map(k => items[k]);
    assert(row.length === 4 && row.every(w => arms[w.form] && Q.beatQuestArmCanUse(m.sp, w)));
    armWield[Q.beatQuestMemberKey(m)] = row.map(w => w.uid);
  });
  const party = { members, bank: {}, techs: {} };
  const equip = { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items }), armWield, armSlots: 4 };
  const actual = Q.beatQuestForceTeam(party, equip);
  assert(actual.every(m => m.lv === lv && Object.keys(m.wt).length === 4));
  return { party, equip, lv, f: Q.beatQuestForceSum(actual), old: actual.map(beforeRetune).reduce((a, b) => a + b) };
}
const lootFor = ['vane', 'skin', 'vane', 'vane', 'vane', 'skin', 'note', 'note', 'vane', 'note', 'note', 'vane'];
const storySeed = (no, team) => 1000 * no + team;
const lapSeed = (no, team, i) => 500000 + storySeed(no, team) + i * 100000;
function grow(entry, seed, rate, schedule, mode = false) {
  // true は港の本作り、'前稿' は島の一つ前の試算。false は港の資料の推奨を復元する場合だけ。
  const matched = mode === true;
  const rnd = random(seed * 7919 + 13), loot = random(seed * 11797 + 23);
  const arms = {}, mats = {}, record = {};
  const rolls = matched ? port : earlier;
  const held = new Set(forms);
  let received;
  const usable = Q.beatQuestArmUsable(entry.team.map(sp => ({ sp })));
  const { rarity, tier, dup, dupLv, dupMax } = Q.BEAT_QUEST_ARM_GROW;
  const rating = w => rarity[w.rarity] + tier * (w.tier - 1) + dup * Math.min(dupLv, w.dup);
  const add = (a, b) => (rarity[a.rarity] > rarity[b.rarity] ? 2 : 1) + a.dup;
  let shard = 0, lv = 1, exp = 0, wins = 0, laps = 0, total = 0, share = 0;
  function gain(e) {
    exp += e;
    total += e;
    while (exp >= need(lv)) { exp -= need(lv); lv++; }
  }
  function take(draw) {
    shard += draw.shard;
    if (received) {
      received.shards += draw.shard;
      received.weapons += draw.arms.length;
      received.tickets += draw.ticket || 0;
    }
    for (const { form, rarity: r, tier } of draw.arms) {
      if (!forms.includes(form)) { shard += Q.BEAT_QUEST_ARM_SHARDS[r]; continue; }
      const w = arms[form], fresh = { rarity: r, tier, plus: 0, dup: 0 };
      if (!w) { arms[form] = fresh; continue; }
      const alt = { ...fresh, dup: Math.min(dupMax, add(w, fresh)) };
      if (rating(alt) > rating(w) + .01 * w.plus + 1e-9) arms[form] = alt;
      else if (w.dup < dupLv) w.dup = Math.min(dupMax, w.dup + add(fresh, w));
      else shard += Q.BEAT_QUEST_ARM_SHARDS[r];
    }
  }
  function spend(no) {
    if (no < 3) return;
    if (no >= 7 && no <= 20) forms.forEach((form, i) => {
      const w = arms[form], id = lootFor[i], cost = Q.BEAT_QUEST_FUSE_LOOT;
      while (w && w.dup < dupLv && mats[id] >= cost) { mats[id] -= cost; w.dup++; }
    });
    for (;;) {
      let pick;
      for (const form of forms) {
        const w = arms[form];
        if (!w || w.plus >= Q.beatQuestWeaponPlusMax(w.tier)) continue;
        const cost = Q.beatQuestWeaponForgeCost(w.plus), p = Q.beatQuestWeaponForgeRate(w.plus);
        if (!pick || cost / p < pick.cost / pick.p) pick = { w, cost, p };
      }
      if (!pick || shard < pick.cost) return;
      shard -= pick.cost;
      if (rnd() < pick.p) pick.w.plus++;
    }
  }
  for (let no = 1; no <= 31; no++) {
    if (no % 2) wins = 0;
    if (no === 21) laps = 0;
    const chapter = Math.ceil(no / 10), context = { no, chapter, owned: Array.from(held), usable };
    function gift(when) {
      if (no <= 10) for (const [f] of Q.beatQuestArmGiftsOf(no, when)) {
        arms[f] ??= { rarity: 'N', tier: 1, plus: 0, dup: 0 };
      }
    }
    gift('before');
    if (no >= 20) record[no] = { ...squad(entry, lv, arms), laps, total, share, shard, held: held.size, mats: {...mats} };
    if (no === 31) break;
    if (no >= 21) received = { shards: 0, weapons: 0, tickets: 0, small: 2, boss: 1, legend: false };
    const fight = kind => take(rolls.story({ ...context, kind }, rnd));
    fight('minion');
    // 第2章との照合は同じ育成乱数列。編成を替える試算では島の実際の2戦目に一致させる。
    const second = (matched && no >= 20 || mode==='前稿' && no >= 21) ? Q.beatQuestRunPlan({
      party: record[no].party, boss: Q.beatQuestStoryBossOf(no), seed: storySeed(no, seed)
    })[1].kind : rnd() < .5 ? 'minion' : 'boss';
    fight(second);
    // 港の7本は道中2戦の後に受け取り、持ち替えずに所持。第1章の12本の強化は継続。
    if (matched && gifts[no]) {
      held.add(gifts[no]);
      context.owned=Array.from(held);
    }
    fight('boss');
    if (matched && no>=11 && no<=20) {
      const [small,boss] = pair(no);
      mats[small] = (mats[small]||0)+2;
      mats[boss] = (mats[boss]||0)+1;
    }
    const initial = Math.round(Q.beatQuestAdventureBaseExp(no) * (rate / .8));
    gain(initial);
    gift('after');
    spend(no);
    const count = no <= 10 ? 0 : schedule[(no - 1) % 10];
    rnd(); // 育成案の端数周くじ。今回は整数でも同じ順に進める。
    const loopExp = [], beforeLap = [];
    for (let q = 0; q < count; q++) {
      if (no >= 20 && matched) beforeLap.push(squad(entry, lv, arms));
      laps++;
      let earned = 0;
      for (const kind of ['minion', 'minion', 'minion', 'boss']) {
        const mul = Q.beatQuestLapMul(++wins);
        const fade = Q.beatQuestExpFade({ armed: true, members: [{ lv }] }, no);
        const e = Q.beatQuestLapExp({ kind, no, rate, fade, mul });
        gain(e);
        earned += e;
        share += e;
        const draw = rolls.lap({ ...context, kind, mul }, rnd);
        take(draw);
        const mat = pair(no)[kind === 'boss' ? 1 : 0];
        const v = kind === 'boss' ? mul : .5 * mul;
        const amount = matched ? (draw.mats[mat] || 0) : Math.floor(v) + Number(rnd() < v - Math.floor(v));
        if (received) {
          received[kind === 'boss' ? 'boss' : 'small'] += amount;
          if (no === 30 && kind === 'boss' && loot() < .005 * mul) received.legend = true;
        }
        if ((matched || kind === 'boss') && no <= 20) {
          mats[mat] = (mats[mat] || 0) + amount;
        }
      }
      loopExp.push(earned);
      spend(no);
    }
    if (no >= 20) Object.assign(record[no], { initial, loopExp, beforeLap, second, received });
  }
  return record;
}
module.exports = { schedules, random, middle, pair, forms, starter, roster, grow, need, storySeed, lapSeed };
