#!/usr/bin/env node
// ビートクエストの遠征1回の長さ(番の数と目安の分)を数える(2026-12-13 r1213-005 追記・総点検 AUDIT.md #3「遠征1回に22番」)。
//   node tools/mode/beat-quest-run-length.js            いまの本体の式で数える
//   node tools/mode/beat-quest-run-length.js --idle     防ぐ番の「何もしない」(社長 12/14)を、味方の体力の合計が半分を切ったら使う遊び方で数える(縛りなしで長くなりすぎないかを見る)
//   node tools/mode/beat-quest-run-length.js --check    下の BEFORE(12/14 案A の式にする前の数)と比べて、長さと手ごたえが外れたら NG
//     見ること: 番の合計が前の ±15% / 作り直し後の見込み(8秒/番)が成績80%・HARD で 1.5〜3.3分(クエスト1回 2〜3分の目安)/
//               成績80%の残りの体力が前の ±10 点 / 成績100% はいつも勝つ
// 本体の計算(39-beat-quest.jsx・39-beat-quest-turn.jsx)をそのまま読み、成績(100%・80%)ごとに 40回ずつ遠征を回して平均を出す。
// 目安の分 = 番の数 × 1番の秒(いま 15秒 = 演奏の画面へ移る・3・2・1・技の区間・戻る / 戦いの画面の作り直しの後 8秒の見込み)
'use strict';
const { Q, arg, diagnostic, fight, prepare, recommended } = require('./beat-quest-measure.js');
if (diagnostic()) process.exit(0);
const storyBoss = Q.beatQuestStoryBossOf;
const IDLE = process.argv.includes('--idle'), NO_WEAPON = process.argv.includes('--no-weapon');
const FORM = arg('--form'), RARITY = arg('--rarity', 'N');
let FIELD = null, STORY_NO = 0, SMART = false, ATK_ONLY = false, WEAK_WEAPON = false;
const setups = new Map();
const runOnce = (boss, lv, mean, difficulty, seed, eqNo = 0, storyNo = STORY_NO) => {
  const no = storyNo || eqNo;
  const key = [no, lv, FIELD, WEAK_WEAPON].join('/');
  if (!setups.has(key)) {
    const set = prepare({ field: FIELD || undefined, lv, ...recommended(no),
      ...(WEAK_WEAPON ? { tier: 1, plus: 0 } : {}), noWeapon: NO_WEAPON || no < 2, form: FORM, rarity: RARITY });
    if (set.forced.length) console.log('強制装備（通常の抽選外）: ' + set.forced.join('、'));
    setups.set(key, set);
  }
  return fight(setups.get(key), { boss, difficulty, seed, mean, story: storyNo, idle: IDLE, sae: SMART, policy: ATK_ONLY ? 'attack' : SMART ? 'smart' : 'power' });
};
console.log('現行の型・狙われやすさ・初期技2つ＋武器。従来条件：★1、サブ・防具なし。詳細条件は --measure で指定。');
// 基準の数。[番の合計(100%・80%・50%), 残りの体力 80%]。幅(番 ±15%・残りの体力 ±10点)と見ることは変えない
//   2026-12-16 測り直し(窓口の判断・r1215-012「わざは初めの2つ + 武器から」で前の基準の前提が無くなったため):
//   わざを武器から覚える作り・レベル 1Lv +1.2%・推奨の武器(第1話はなし)・物語の山場の体力の合わせ直し(第3〜10話)の後に測った値。
//   前の基準(12/14 案A の式にする前・main 17f69fec で測り、物語の山場は 12/15 に合わせた値):
//     今週のボス [[20.8, 23.6, 31.1], 81] / 第1話 [[7.1, 7.2, 7.5], 100] / 第5話 [[15.2, 18.2, 28.9], 75] / 第10話 [[12.6, 17.3, 28.9], 53]
//   前と比べて、成績100%・80% は武器の★3のわざで短く、成績50%(いちばん威力の大きいわざを選び続ける遊び方)は長い(PLAN.md §13)
//   2026-12-17 第5話・第10話だけ測り直し(台帳 r1216-005 追記2・社長 12/17「この並びで基準を測り直す」・#10120):
//   物語の山場の体力を並び直した(第5話 6600→3800・第10話 8400→9000)。幅・回数・ほかの基準(見込みの分・残りの体力・100%で勝つ)は変えない。
//   #10117(第2章の戦いの調整)が入った後の main で測った。前の値: 第5話 [[10.8, 16.1, 40.2], 80] / 第10話 [[9.6, 14.3, 41.4], 62]。今週のボス・第1話は体力が変わらないので前のまま
//   2026-12-26 第10話の成績50%(いちばん威力の大きいわざを選び続ける遊び方)の番の合計だけ測り直し(窓口の判断・案A): 前の値 35.5 → 41.5。
//   第1章のボスのふだんの技が軽くなり(r1223-896・906)、負けるまで長く持つようになったため。勝率は前も後も 0%。ほかの11の数・幅(±15%・±10点)・見る条件は変えない
//   2026-12-31 社長の決めで敵の強さを変えたぶん、外れた4つの数だけ測り直し(窓口の判断・#11322 で公開済みの強さ。台帳 r1226-471・562〜570・610):
//   第1章の敵の攻撃を上げ・1撃の上限をなくし・第10話のボスの防御を 330→478 にした。前の値: 今週のボス50% 42.3 / 第5話50% 32.0 / 第10話100% 9.3・残り 71。
//   50%は負ける遊び方で、敵が強くなって早く終わるようになった。ほかの8つの数・幅(±15%・±10点)・見る条件は変えない
const BEFORE = {
  '今週のボス(HARD・Lv5)': [[18.8, 22.7, 29.4], 80],
  // 第1話は 12/27 に測り直した(前は 7.5/8.1/11.6・残り99)。1発で終わっていた手下の体力を上げたため(社長 r1226-268)
  '第1話の山場(NORMAL・Lv1)': [[10.4, 10.6, 18.8], 99],
  '第5話の山場(HARD・Lv5)': [[6.4, 10.1, 15.9], 82],
  '第10話の山場(HARD・Lv10)': [[13.0, 15.1, 41.5], 83],
};
// --starters … 最初の相棒(選べる全部の子)で、第1話(相棒だけ)・第2話(相棒と仲間1体)を推奨Lv(1・2)・成績50%/60% で各20回。
//   攻撃のわざだけで戦う。1つでも勝てない相棒があれば NG(第1話から進めなくなる・12/15 Undine などが時間切れで負けた)
if (process.argv.includes('--starters')) {
  SMART = true; ATK_ONLY = true; const bad = [];
  const wr = (no, field, mean) => { FIELD = field; STORY_NO = no; let w = 0; for (let i = 1; i <= 20; i++) if (runOnce(storyBoss(no), no, mean, 2, i * 97 + no).win) w++; FIELD = null; STORY_NO = 0; return w * 5; };
  for (const sp of Q.beatQuestStarterChoices()) { const mt = Q.beatQuestStarterMatesOf(sp); const r = [wr(1, [sp], 0.5), wr(1, [sp], 0.6), wr(2, [sp, mt[0]], 0.5), wr(2, [sp, mt[0]], 0.6)]; if (r.some((x) => x < 100)) bad.push(`${sp} 第1話 50%:${r[0]}% 60%:${r[1]}% 第2話 50%:${r[2]}% 60%:${r[3]}%`); }
  console.log(bad.length ? `NG 勝てない相棒 ${bad.length}: ${bad.join(' / ')}` : `OK 相棒 ${Q.beatQuestStarterChoices().length}種すべて、第1話・第2話を成績50%で勝てる`);
  process.exit(bad.length ? 1 : 0);
}
// r1216-005。従来条件(推奨Lv＝話数)の合格線とは別に、寄り道なしのLv目安で比較。
// 第1話からの入手保証ではなく、同じ隊に装備を着脱した対照試験。外した子も隊に残す。
// 第1・2話は1体・2体。本体の人数補正を通した山場のHPを使い、設定値と区別する。
function storyReview() {
  const lvByEpisode = [1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6];
  const names = { Mocchi: 'モッチー', Tiger: 'ライガー', Pixie: 'ピクシー' };
  const party = Object.keys(names);
  const avgOf = (a, places = 0) => a.length ? (a.reduce((s, x) => s + x, 0) / a.length).toFixed(places) : '－';
  console.log('実進行Lvの目安・固定比較（合否は従来の表で判定）: HARD・各100回・種1〜100・成績±8点・冴えあり・自動選択。');
  console.log('モッチー・ライガー・ピクシーの順、各自の先頭の形。★1、サブ・共通装備・刻印なし。判定別の補正なし。');
  console.log('与ダメ・被ダメは勝敗を問わず山場の攻撃ログ1件あたり。山場の番と30番超は勝った回のみ。');
  console.log('| 話 | HP設定→実戦 | Lv | 専用武器 | 成績 | 到達 | 勝ち | 番 | 30番超 | 与ダメ平均 | 最大 | 被ダメ平均 |');
  console.log('|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  function row(no, lv, tier, rarity, plus, missing) {
    const field = party.slice(0, no), boss = storyBoss(no), noWeapon = missing === '全員';
    const set = prepare({ field, lv, tier, rarity, plus, noWeapon });
    if (!noWeapon && missing) delete set.equip.wield[missing];
    const check = Q.beatQuestTurnStart({ ...set, boss, tier: 2, progression: true });
    for (const m of check.members) {
      if (m.lv !== lv || !!m.wuid !== (!noWeapon && m.sp !== missing)) throw new Error('武器・Lvが比較条件と不一致: ' + m.sp);
    }
    const label = noWeapon ? '全員なし' : tier + '段' + rarity + '+' + plus + (missing ? '／' + names[missing] + 'だけ未装備' : '');
    for (const rate of [80, 60]) {
      const rows = Array.from({ length: 100 }, (_, i) => fight(set, {
        boss, story: no, difficulty: 2, seed: i + 1, mean: rate / 100, review: true,
      }));
      const won = rows.filter((r) => r.win), reached = rows.filter((r) => r.reached);
      const damage = (kind) => reached.flatMap((r) => r.bossLog.filter((e) => e.k === kind).map((e) => e.v));
      const hits = damage('ally'), turns = won.map((r) => r.bossTurns);
      console.log('| ' + [no, boss.hp + '→' + check.foe.hpMax, lv, label, rate + '%', reached.length, won.length, avgOf(turns, 2),
        turns.filter((t) => t > 30).length, avgOf(hits, 1), hits.length ? Math.max(...hits) : '－', avgOf(damage('foe'), 1)].join(' | ') + ' |');
    }
  }
  lvByEpisode.forEach((lv, i) => {
    // 各章の1〜4話、5〜8話、9〜10話で各1段上げる。第10話はレビューの2段Nも同条件で比較。
    const no = i + 1, tier = 1 + 3 * Math.floor(i / 10) + Math.floor((i % 10) / 4);
    const compare = (t, rarity) => {
      row(no, lv, t, rarity, 0, no === 1 ? '全員' : '');
      if (![5, 10, 20].includes(no)) return;
      row(no, lv + 1, t, rarity, 3, '');
      if (t === tier) row(no, lv, t, rarity, 0, '全員');
      for (const sp of party) row(no, lv, t, rarity, 0, sp);
    };
    compare(tier, 'U');
    if (no === 10) compare(2, 'N');
  });
}

// --story … 第1章の話ごとの山場の手ごたえ(体験版 GAPS #4・窓口の判断 12/15)。遠征(手下 → 2戦目 → 山場)を各60回・HARD。
//   目安: 推奨Lv・成績50% で約半分・成績60% でほぼ勝つ・第10話を段1の武器(強化なし)・成績50% では勝てない。「強いわざ」は威力のいちばん大きいわざを選び続ける遊び方
if (process.argv.includes('--story')) {
  const PICK = process.argv.includes('--pick') ? process.argv[process.argv.indexOf('--pick') + 1] : 'Mocchi';
  // 第1話は相棒だけ・第2話は相棒と仲間1体(最初の相棒・39-beat-quest-starter.jsx)。第3話からは3体
  const fieldOf = (no) => (no >= 3 ? null : [PICK, ...Q.beatQuestStarterMatesOf(PICK)].slice(0, no));
  const wr = (no, lv, mean, smart) => { SMART = smart; FIELD = fieldOf(no); STORY_NO = no; let w = 0; for (let i = 0; i < 60; i++) if (runOnce(storyBoss(no), lv, mean, 2, no * 1000 + i + lv * 7).win) w++; FIELD = null; STORY_NO = 0; return Math.round((w / 60) * 100); };
  console.log(`相棒 ${PICK}・第1話は1体・第2話は2体(仲間 ${Q.beatQuestStarterMatesOf(PICK).join('・')})`);
  console.log('| 話 | 推奨Lv・50% | 推奨Lv・60% | 推奨Lv・80% | 推奨Lv−3・60% | 段1の武器(強化なし)・50% | 推奨Lv・50%(強いわざ) |');
  console.log('| --- | --- | --- | --- | --- | --- | --- |');
  const weak = (no) => { WEAK_WEAPON = true; const v = wr(no, no, 0.5, true); WEAK_WEAPON = false; return v; };
  let bad = 0;
  for (let no = 1; no <= 10; no++) {
    const low = Math.max(1, no - 3), r = [wr(no, no, 0.5, true), wr(no, no, 0.6, true), wr(no, no, 0.8, true), wr(no, low, 0.6, true), weak(no), wr(no, no, 0.5, false)];
    console.log(`| 第${no}話 | ${r[0]}% | ${r[1]}% | ${r[2]}% | ${r[3]}%(Lv${low}) | ${r[4]}% | ${r[5]}% |`);
    // 育てずに先へ行けない: 第10話を、第1章の段1の武器(強化なし)・成績50% は 20% まで(窓口 12/16。前の「Lv4・成績60%」は
    //   レベルを微差 1Lv +1.2% にした決め r1215-010 ④ と合わないので、武器の育ちで置き換えた。成績60% で測ると 42% 勝ち、
    //   成績10点の差が第1章の武器の育ち(段1→3・強化 +10)より大きいので、推奨の育ちと同じ成績50% で比べる・数字は 12/16 に測って決めた)
    if (no === 10 && (r[0] < 45 || r[0] > 60 || r[4] > 20)) bad++;
    if (no >= 3 && r[1] < 85) bad++;
  }
  storyReview();
  console.log(bad ? `NG ${bad}件(目安から外れた)` : 'OK 目安の幅');
  process.exit(bad ? 1 : 0);
}
const CHECK = process.argv.includes('--check');
let ng = 0;
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const cases = [
  // 4つ目 … 持たせる推奨の武器の話(今週のボスは Lv5 = 第5話の育ち・第1話は武器なし)。--no-weapon で持たせない
  ['今週のボス(HARD・Lv5)', Q.BEAT_QUEST_TURN_BOSSES[0], 5, 2, 5],
  ['第1話の山場(NORMAL・Lv1)', storyBoss(1), 1, 1, 1, 1],
  ['第5話の山場(HARD・Lv5)', storyBoss(5), 5, 2, 5, 5],
  ['第10話の山場(HARD・Lv10)', storyBoss(10), 10, 2, 10, 10],
];
console.log('| クエスト | 成績 | 番(1戦目/2戦目/3戦目 = 合計) | 勝ち | 残りの体力 | いまの目安(15秒/番) | 作り直し後の見込み(8秒/番) |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
for (const [name, boss, lv, tier, eqNo, storyNo = 0] of cases) [1, 0.8, 0.5].forEach((mean, mi) => {
  const rs = Array.from({ length: 40 }, (_, i) => runOnce(boss, lv, mean, tier, i + 1, eqNo, storyNo));
  const per = [0, 1, 2].map((k) => avg(rs.map((x) => x.per[k] || 0)).toFixed(1));
  const t = avg(rs.map((x) => x.turns)), win = avg(rs.map((x) => (x.win ? 1 : 0))), left = Math.round(avg(rs.map((x) => x.left)) * 100);
  console.log(`| ${name} | ${Math.round(mean * 100)}% | ${per.join(' / ')} = ${t.toFixed(1)} | ${Math.round(win * 100)}% | ${left}% | ${(t * 15 / 60).toFixed(1)}分 | ${(t * 8 / 60).toFixed(1)}分 |`);
  if (!CHECK || !BEFORE[name]) return;
  const [turns0, left0] = BEFORE[name];
  const bad = [];
  if (Math.abs(t - turns0[mi]) > turns0[mi] * 0.15) bad.push(`番 ${t.toFixed(1)}(前 ${turns0[mi]})`);
  // 第5話は短めの山場として、見込みの下限(1.5分)だけを外す(台帳 r1216-005 追記2・社長 12/17「第5話だけ時間の下限を外す」)。上限 3.3分・幅・ほかの話は変えない
  const noFloor = name === '第5話の山場(HARD・Lv5)';
  if (mean === 0.8 && tier >= 2 && ((!noFloor && t * 8 / 60 < 1.5) || t * 8 / 60 > 3.3)) bad.push(`見込み ${(t * 8 / 60).toFixed(1)}分`);
  if (mean === 0.8 && Math.abs(left - left0) > 10) bad.push(`残りの体力 ${left}%(前 ${left0}%)`);
  if (mean === 1 && win < 1) bad.push('成績100%で負けた');
  if (bad.length) { ng++; console.log(`NG ${name} ${Math.round(mean * 100)}%: ${bad.join('・')}`); }
});
if (CHECK) { console.log(ng ? `NG ${ng}件` : 'OK クエストの長さと手ごたえは前と同じ幅'); process.exit(ng ? 1 : 0); }
