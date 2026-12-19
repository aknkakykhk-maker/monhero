#!/usr/bin/env node
// ビートクエストの物語の山場を、隊の育ち方3通り × 成績で模擬する(保存・通信なし)。第3章の敵の表を決めた時の道具。
//   node tools/mode/beat-quest-chapter-balance.js --episodes 10,20,21-30 --runs 60 [--json out.json]
// 育ち方(話の始めの時点):
//   装備なし … 物語だけで上がる Lv・武器も防具もなし
//   ふつう   … 物語だけの Lv・その章までに出る武器(N・強化は上限の半分)・同じ装備ランクの防具4品
//   よく育てた … 物語に加えて修行の主と1話あたり3戦ぶんの Lv・装備ランクがひとつ上の武器(U・強化上限・サブ1)・同じ装備ランクの防具4品
//   武器の装備ランクは章の幅(c〜c+2・第12章で Ⅻ〜ⅩⅣ・beatQuestRankDropLo)。章の最初の話は幅の下、進むと上へ
//   成績は仮の20判定(クリティカル・技と防具の補正あり)。難易度 HARD。隊はいつもの3体(BEAT_QUEST_DEFAULT_PARTY)
'use strict';
const fs = require('fs');
const { Q, prepare, fight, recommended, fieldOf } = require('./beat-quest-measure');
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const episodes = arg('--episodes', '10,20,21-30').split(',').flatMap((s) => {
  const [a, b] = s.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
});
const runs = Number(arg('--runs', 60)), rates = arg('--rates', '60,80,100').split(',').map(Number);
const lvOf = (e) => Q.beatQuestLevelOf(e).lv;
const base = (lv) => Q.beatQuestAdventureBaseExp(lv);
const spots = Object.values(Q.BEAT_QUEST_TRAIN_SPOTS).flat();
// 話 no の始めのためた経験値(物語だけ / 修行つき)
const expAt = (no, trainPer) => {
  let e = 0;
  for (let n = 1; n < no; n++) {
    e += base(n);
    const spot = [...spots].reverse().find((x) => x.after <= n);
    if (spot) for (let k = 0; k < trainPer; k++) e += base(Math.min(spot.hi, Math.max(spot.lo, lvOf(e))));
  }
  return e;
};
const tierOf = (no) => {
  const c = Math.ceil(no / 10), e = no - 10 * (c - 1);
  if (c === 1) return recommended(no).tier;
  // 章 c の幅は c〜c+2(第12章で Ⅻ〜ⅩⅣ・beatQuestRankDropLo・社長 12/19)。章の最初は幅の下、進むと上へ
  return Math.min(14, Q.beatQuestRankDropLo(c) + Math.min(2, Math.floor((e + 2) / 4)));
};
const PROFILES = [
  { key: 'none', name: '装備なし', make: (no) => ({ lv: lvOf(expAt(no, 0)), noWeapon: true, armor: 'none' }) },
  { key: 'normal', name: 'ふつう', make: (no) => {
    if (no === 1) return { lv: 1, noWeapon: true, armor: 'none' };
    const tier = tierOf(no);
    return { lv: lvOf(expAt(no, 0)), tier, plus: Math.floor(Q.beatQuestWeaponPlusMax(tier) / 2), rarity: 'N', armor: no <= 10 ? 'standard' : 'r' + tier };
  } },
  { key: 'strong', name: 'よく育てた', make: (no) => {
    if (no === 1) return { lv: 1, noWeapon: true, armor: 'none' };
    const tier = Math.min(tierOf(no) + 1, Q.beatQuestRankDropHi(Math.ceil(no / 10))), lv = lvOf(expAt(no, 3));
    return { lv, tier, plus: Q.beatQuestWeaponPlusMax(tier), rarity: 'U', subs: Math.min(1, Q.beatQuestSubSlots(lv)), armor: 'r' + tier };
  } },
];
const rows = [];
for (const no of episodes) {
  const boss = Q.beatQuestStoryBossOf(no);
  if (!boss) { console.log('第' + no + '話: 敵の表に無い'); continue; }
  const row = { no, boss: { sp: boss.sp, name: boss.name, hp: boss.hp, atk: boss.atk, taken: boss.adventureTaken || 1, lv: boss.lv }, cells: {} };
  for (const p of PROFILES) {
    const opts = p.make(no), set = prepare({ field: fieldOf(no), ...opts });
    const cell = { lv: opts.lv, gear: opts.noWeapon ? 'なし' : '装備ランク' + opts.tier + '+' + opts.plus + opts.rarity + (opts.subs ? '・サブ1' : '') + '・防具' + opts.armor, rates: {} };
    for (const pct of rates) {
      let win = 0, turns = 0, wiped = 0, time = 0;
      for (let i = 0; i < runs; i++) {
        const r = fight(set, { boss, difficulty: 2, seed: 52000 + no * 1000 + i, mean: pct / 100, story: no, notes: true });
        if (r.win) { win++; turns += r.bossTurns; } else if (r.reason === 'time') time++; else wiped++;
      }
      cell.rates[pct] = { win, runs, turns: win ? +(turns / win).toFixed(2) : null, time, wiped };
    }
    row.cells[p.key] = cell;
  }
  rows.push(row);
  console.log('第' + no + '話 ' + boss.name + '(' + boss.sp + ') ライフ' + boss.hp + ' 攻撃' + boss.atk + ' 受け' + (boss.adventureTaken || 1) + ' | '
    + PROFILES.map((p) => { const c = row.cells[p.key]; return p.name + ' Lv' + c.lv + ' ' + rates.map((r) => r + '%:' + c.rates[r].win + '/' + runs + (c.rates[r].turns ? '(' + c.rates[r].turns + '番)' : '') + (c.rates[r].win < runs ? '[時' + c.rates[r].time + '滅' + c.rates[r].wiped + ']' : '')).join(' '); }).join(' | '));
}
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify({ runs, rates, profiles: PROFILES.map(({ key, name }) => ({ key, name })), rows }, null, 1));
