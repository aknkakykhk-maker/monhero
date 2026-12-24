#!/usr/bin/env node
// ビートクエスト: 周回・育てる・作るの数字(FARM.md の表)。本体の戦いの計算で番の数と勝ち負けを測り、下の表 T の落ち方を掛ける。保存・通信なし。
//   node farm-sim.js <tools/mode の場所> [--n 24]   … tools/mode は beat-quest-arm-balance.js がある枝の物
// farm-sim.js(9 が作った物)の写しから、4つ直した: ①くじは威力(power)で寄せる ②第10話の敵の上乗せ(体力1.4倍・攻撃1.9倍)をやめ、本体の表をそのまま使う ③要る経験値と減り方は本体の式 ④ラッシュは本体の数(1体目0.28・+13%・1手8秒・落ちる量0.5倍)
// 数字を変える時は T だけを直す。時間は見込み(演奏1番 12秒は BALANCE.md と同じ物差し)。実機の時間に合わせて直す
'use strict';
const path = require('path');
const B = require(path.resolve(process.argv[2] || 'tools/mode', 'beat-quest-arm-balance.js')), { Q } = B;
const at = process.argv.indexOf('--n'), N = at > 0 ? Number(process.argv[at + 1]) : 24;
const T = {
  sec: { play: 12, playGap: 15, auto: Number(process.env.AUTO_SEC || 4.5), autoGap: Number(process.env.AUTO_GAP || 8), autoLoot: Number(process.env.AUTO_LOOT || 1), song: 120, songGap: 25 },
  need: { play: 3, auto: 5 },                        // ボスが出るまでの勝ち(演奏 / オートだけ)
  streak: { step: 0.1, max: 0.5 },                   // 連勝ボーナス: 2勝目から +10%、6勝目で上限 +50%
  weapon: { minion: 0.12, boss: 0.5 },               // 1体で武器が落ちる割合
  rarity: { minion: { N: 60, U: 30, R: 9.3, L: 0.7 }, boss: { N: 0, U: 71, R: 26, L: 3 }, train: { N: 0, U: 67, R: 30, L: 3 } },
  legendFrom: 7, epicFrom: 4,                        // 伝説は第7話から・エピックは第4話から落ちる(それより前の分は1つ下のレア度になる)
  shard: { minion: 2, boss: 8 }, mat: { minion: 0.5, bossOwn: 1, bossLoot: 1 }, ticket: { boss: 0.05 },
  exp: { minion: 1, boss: 10, unit: 13, farm: 0.25, free: 2, perLv: 0.2, floor: 0.05 },
  rush: { first: Number(process.env.RUSH_FIRST || 0.28), up: Number(process.env.RUSH_UP || 0.13), bossEvery: 6, bossHp: 2, phrase: 8, defend: 0.25, loot: 0.5 },
  train: { perDay: 5, weapon: 3, shard: 25, mat: 3, bossLoot: 2, exp: 0.5 },
  bossHp: 1, bossAtk: 1,                          // 第10話の山場を「強いまま」にする案(GAUGE.md)。第10話より前は、攻撃は今のまま
};
let s = 5; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const HARD = [0, 0, 0.02, 0.06, 0.1, 0.12];
const mk = (no, [lv, plus, rarity = 'N', dup = 0, tier = 1]) => {
  const set = B.setup(no, false); let exp = 0; for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l);
  set.party.members.forEach((m) => { m.exp = exp; });
  set.equip.arms = Q.beatQuestNormalizeArms({ items: set.equip.arms.items.map((w) => ({ ...w, plus, rarity, dup, tier })) }); return set;
};
// 札の選び方(人もオートも同じ): 弱っていたら守りと回復。あとは強い技に寄せたくじ
const pick = (st, m) => {
  const c = m.techs.map((id) => ({ id, t: id && Q.beatQuestTechById(m.sp, id, m) })).filter((x) => x.t && Q.beatQuestTechCost(x.t) <= m.guts); if (!c.length) return null;
  const g = c.filter((x) => ['bell', 'flute', 'fan', 'tome'].includes(x.t.form));
  if (st.members.some((x) => x.hp > 0 && x.hp / x.hpMax < 0.55) && g.length && rnd() < 0.75) return g[Math.floor(rnd() * g.length)].id;
  const a = c.filter((x) => !g.includes(x) || rnd() < 0.3), l = a.length ? a : c; l.sort((x, y) => y.t.power - x.t.power);
  return l[Math.floor(rnd() * rnd() * l.length)].id;
};
const fight = (set, foe, no, rate, auto, seed, hp = 0) => {
  let st = Q.beatQuestTurnStart({ party: set.party, boss: foe, tier: 2, equip: set.equip, progression: true }), n = 0, own = 0, start;
  st.run = { story: no, step: foe.kind === 'boss' ? 2 : 0, foes: [], seed };
  if (hp || foe.kind === 'boss') st.foe.hp = st.foe.hpMax = hp || Math.round(st.foe.hpMax * T.bossHp); if (foe.kind === 'boss' && no === 10) for (const k of ['atk', 'pow', 'wise']) st.foe[k] *= T.bossAtk; start = st.foe.hp;
  while (!st.over && n < (hp ? 24 : 90)) {
    const now = Q.beatQuestTurnNow(st); n++;
    if (now.who === 'foe') { st = Q.beatQuestTurnApply(st, B.perfOf(auto ? 0 : rate), null); st.log = st.log.slice(-2); continue; }
    if (!auto) { const go = Q.beatQuestExReady(st); if (go.length) { st = Q.beatQuestExFire(st, go); if (st.over) break; } }
    own++; const m = st.members[now.i], id = pick(st, m);
    if (!id) { st = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID); continue; }
    st = Q.beatQuestTurnApply(st, B.perfOf(auto ? rate : Math.max(0, rate - HARD[Q.beatQuestTechRank(Q.beatQuestTechById(m.sp, id, m))] * (1 - rate) / 0.2)), id);
  }
  return { win: st.over === 'win', n, hp: start, perHit: (start - Math.max(0, st.foe.hp)) / Math.max(1, own) };
};
const foeOf = (set, no, boss, k) => { const b = Q.beatQuestStoryBossOf(no); return boss ? { ...b, kind: 'boss' } : Q.beatQuestRunPlan({ party: set.party, boss: b, seed: k * 977 })[0]; };
const many = (no, team, rate, auto, boss, hp = 0) => {
  const set = mk(no, team), l = Array.from({ length: N }, (_, k) => fight(set, foeOf(set, no, boss, k + 1), no, rate, auto, k + 1, hp)), w = l.filter((x) => x.win), avg = (a, k) => a.reduce((n, x) => n + x[k], 0) / Math.max(1, a.length);
  return { win: w.length / N, n: avg(w.length ? w : l, 'n'), nAll: avg(l, 'n'), hp: avg(l, 'hp'), perHit: avg(l, 'perHit') };
};
// ── 経験値: 要る量は 29×(Lv+1)(初めてのクリア1回で1Lv)。周回はその1/4・話より強すぎると減る
const need = (lv) => Q.beatQuestExpToNext(lv);
const fade = (lv, no) => Math.max(T.exp.floor, 1 - T.exp.perLv * Math.max(0, lv - no - T.exp.free));
const expOf = (no, lv, rate, units) => Q.beatQuestAdventureBaseExp(no) * T.exp.farm * (units / T.exp.unit) * Math.max(0.6, Math.min(1, rate)) / 0.8 * fade(lv, no);
const share = (tb, k) => tb[k] / Object.values(tb).reduce((a, b) => a + b, 0);
const tally = (minions, bosses, mul, units, no, lv, rate) => {
  const wm = minions * T.weapon.minion * mul, wb = bosses * T.weapon.boss * mul;
  return { minions, bosses, weapon: wm + wb, legend: no < T.legendFrom ? 0 : wm * share(T.rarity.minion, 'L') + wb * share(T.rarity.boss, 'L'), epic: no < T.epicFrom ? 0 : wm * share(T.rarity.minion, 'R') + wb * share(T.rarity.boss, 'R'),
    shard: (minions * T.shard.minion + bosses * T.shard.boss) * mul, mat: minions * T.mat.minion * mul, loot: bosses * T.mat.bossLoot * mul, ticket: bosses * T.ticket.boss, exp: expOf(no, lv, rate, units) * mul };
};
const hourQuest = (no, team, rate, auto, bossAuto = auto) => {
  const m = many(no, team, rate, auto, false), b = many(no, team, bossAuto ? rate : 0.8, bossAuto, true), S = T.sec;
  const tm = auto ? m.n * S.auto + S.autoGap : m.n * S.play + S.playGap, tb = bossAuto ? b.nAll * S.auto + S.autoGap : b.nAll * S.play + S.playGap, k = auto ? T.need.auto : T.need.play;
  const laps = 3600 / (k * tm + tb), wins = laps * k * m.win, boss = laps * b.win;
  // 連勝: 負けると戻る。勝ち続ける長さの平均から、かかる倍率の平均を出す(オートだけの勝ちは数えない)
  const p = (k * m.win + b.win) / (k + 1), games = Math.min(laps * (k + 1), p >= 1 ? 1e9 : 1 / (1 - p)); let bonus = 0; const G = Math.max(1, Math.round(games)); for (let i = 0; i < G; i++) bonus += Math.min(T.streak.max, i * T.streak.step); const mul = auto ? S.autoLoot : 1 + bonus / G;
  return { ...tally(wins, boss, mul, wins * T.exp.minion + boss * T.exp.boss, no, team[0], auto ? 0 : rate), note: `手下${m.n.toFixed(1)}番 ${tm.toFixed(0)}秒・ボス${b.nAll.toFixed(0)}番 勝${Math.round(b.win * 100)}%・1周${((k * tm + tb) / 60).toFixed(1)}分` };
};
const hourRush = (no, team, rate) => {
  const base = many(no, team, rate, false, false), hit = many(no, team, rate, false, false, 1e6).perHit, R = T.rush;
  let left = hit * (T.sec.song / R.phrase) * (1 - R.defend), kills = 0; for (;;) { const hp = base.hp * R.first * (1 + R.up * kills) * ((kills + 1) % R.bossEvery === 0 ? R.bossHp : 1); if (left < hp) { kills += left / hp; break; } left -= hp; kills++; if (kills > 40) break; }
  const songs = 3600 / (T.sec.song + T.sec.songGap), all = kills * songs, boss = all / R.bossEvery, minion = all - boss;
  return { ...tally(minion, boss, R.loot, minion * T.exp.minion + boss * T.exp.boss, no, team[0], rate), note: `1曲で${kills.toFixed(1)}体` };
};
const lvMin = (no, lv, perHour) => (perHour > 0 ? 60 * need(lv) / perHour : Infinity);
const line = (name, r, no, lv) => console.log(`| ${name} | ${r.minions.toFixed(0)}+${r.bosses.toFixed(0)} | ${r.weapon.toFixed(1)} | ${r.epic.toFixed(1)} | ${r.legend ? `${(1 / r.legend).toFixed(1)}時間` : '落ちない'} | ${r.shard.toFixed(0)} | ${r.mat.toFixed(0)} / ${r.loot.toFixed(0)} | ${lvMin(no, lv, r.exp).toFixed(0)}分 | ${r.note} |`);
const TEAMS = { '第1章の終わり(Lv10・+5)': [10, 5], '育てた隊(Lv15・+10・レア・重ね3)': [15, 10, 'U', 3], '育てきった隊(Lv18・+10・エピック・重ね5・装備ランクⅡ)': [18, 10, 'R', 5, 2] };
if (require.main === module) {
  for (const [no, name] of [[10, 0], [10, 1], [10, 2], [4, 1]]) {
    const [label, team] = Object.entries(TEAMS)[name];
    console.log(`\n### 第${no}話を1時間・${label}\n| 遊び方 | 倒す数(手下+ボス) | 武器 | うちエピック | 伝説1本まで | かけら | 素材(手下/ボス) | Lvが1つ上がる | 中身 |\n|---|---|---|---|---|---|---|---|---|`);
    line('ビートラッシュ 80%', hourRush(no, team, 0.8), no, team[0]); line('ビートラッシュ 60%', hourRush(no, team, 0.6), no, team[0]); line('ビートラッシュ 95%', hourRush(no, team, 0.95), no, team[0]);
    line('クエストバトル 演奏80%', hourQuest(no, team, 0.8, false), no, team[0]); line('クエストバトル 演奏60%', hourQuest(no, team, 0.6, false), no, team[0]);
    line('手下はオート・ボスは演奏80%', hourQuest(no, team, 0.5, true, false), no, team[0]); line('ずっとオート', hourQuest(no, team, 0.5, true), no, team[0]);
  }
  const t = T.train; console.log(`\n修行の場(1日${t.perDay}回): 武器${t.perDay * t.weapon}本・伝説まで${(1 / (t.perDay * t.weapon * share(T.rarity.train, 'L'))).toFixed(1)}日・かけら${t.perDay * t.shard}・素材${t.perDay * t.mat}/${t.perDay * t.bossLoot}・Lv ${(t.perDay * t.exp).toFixed(1)}つ分(場所と同じLvの時)`);
  console.log('\nオートでボスに勝つ割合(ふつう / 応援パワー = 成績70%扱い)');
  for (const [label, team] of Object.entries(TEAMS)) console.log(`| ${label} | ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((no) => `${Math.round(many(no, team, 0.5, true, true).win * 100)}/${Math.round(many(no, team, 0.7, true, true).win * 100)}`).join(' | ')} |`);
  let f = 0; for (let p = 0; p < 10; p++) { f += 2 * (p + 1) / [1, 1, 1, 1, 1, 0.8, 0.7, 0.6, 0.5, 0.4][p]; if (p === 2 || p === 4 || p === 9) console.log(`強化 +${p + 1} まで: 平均 ${f.toFixed(0)} かけら`); }
}
module.exports = { T, fight, mk, many, hourQuest, hourRush };
