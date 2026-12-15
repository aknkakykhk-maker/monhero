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
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const ctx = { console, Math, JSON, Object, Number, String, Array, Set, Map, Date, ALL_PLAYER_MONSTERS: require(path.join(root, 'tools/masmon-battle/load.js')).load().data.ALL_PLAYER_MONSTERS };
vm.createContext(ctx);
// その子自身のわざは初めの2つだけ(r1215-012)。2つは通常攻撃の名前(ally-monsters.js の HERO_ATK_NAMES)と武器の計算(39-beat-quest-weapon.jsx)から決まるので、両方を読む
const HERO_SRC = rd('monster-hero/data/ally-monsters.js').split('\n};')[0] + '\n};';
vm.runInContext([rd('monster-hero/data/assistant-masmon-techs.js'), rd('monster-hero/src/parts/39-beat-quest-starter.jsx').split('// ── 相棒を選ぶ画面')[0], rd('monster-hero/src/parts/39-beat-quest.jsx'), rd('monster-hero/src/parts/39-beat-quest-turn.jsx'), HERO_SRC, rd('monster-hero/src/parts/39-beat-quest-weapon.jsx')].join('\n;\n')
  + '\n;globalThis.__q = { beatQuestWeaponMake, BEAT_QUEST_WEAPON_FORMS_OF, beatQuestWeaponPlusMax, beatQuestMemberKey, beatQuestStarterChoices, beatQuestSupportOf, beatQuestTechMul, beatQuestStarsOf, beatQuestStarterMatesOf, beatQuestPickTechFor, beatQuestRunStart, beatQuestTurnNow, beatQuestTurnApply, beatQuestRunSettle, beatQuestRunNext, beatQuestTechById, beatQuestTechCost, beatQuestExpToNext, beatQuestMinionSongOf, beatQuestSpeedOf, BEAT_QUEST_TURN_BOSSES, BEAT_QUEST_REST_ID };', ctx);
const Q = ctx.__q;
const expFor = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += Q.beatQuestExpToNext(l); return e; };
// 隊。FIELD があればその子だけ(最初の相棒の 1体・2体の隊を数える --story 用・39-beat-quest-starter.jsx)
let FIELD = null; let STORY_NO = 0;
// 攻撃のわざだけから、成績に合う物を選ぶ(--starters。支援・回復のわざは山場を削らないので外す)
let ATK_ONLY = false;
const pickAtk = (m, rate) => { let best = null, bv = -1; for (const id of m.techs) { const t = Q.beatQuestTechById(m.sp, id, m); if (!t || Q.beatQuestSupportOf(t) || Q.beatQuestTechCost(t) > m.guts) continue; const v = (Number(t.power) || 0) * Q.beatQuestTechMul(rate, Q.beatQuestStarsOf(t)); if (v > bv) { bv = v; best = id; } } return best || Q.BEAT_QUEST_REST_ID; };
const party = (lv) => ({ members: (FIELD || ['Mocchi', 'Tiger', 'Pixie']).map((sp) => ({ sp, exp: expFor(lv) })), bank: {} });
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// 物語の山場(80-screen-rhythm-quest.jsx の beatQuestStoryBossOf と同じ作り)。行の種族・hp・atk は本体の BEAT_QUEST_STORY_FOES から読む(写さない)
const STORY_FOES = (() => {
  const src = rd('monster-hero/src/parts/80-screen-rhythm-quest.jsx'); const out = {};
  const body = src.slice(src.indexOf('const BEAT_QUEST_STORY_FOES'), src.indexOf('});', src.indexOf('const BEAT_QUEST_STORY_FOES')));
  for (const m of body.matchAll(/^\s*(\d+): Object\.freeze\(\{ sp: '(\w+)', name: '[^']*'(?:, hp: (\d+), atk: ([\d.]+))?(?:, spd: (\d+))? \}\)/gm)) out[m[1]] = { sp: m[2], hp: m[3] ? Number(m[3]) : null, atk: m[4] ? Number(m[4]) : null, spd: m[5] ? Number(m[5]) : 0 };
  return out;
})();
const storyBoss = (no) => { const f = STORY_FOES[no] || { sp: 'Ham' }; const k = 0.45 + 0.055 * (no - 1); const own = Number.isFinite(f.hp) && Number.isFinite(f.atk); return { kind: 'boss', id: `bq_story_${no}`, sp: f.sp, name: `第${no}話の山場`, songId: Q.beatQuestMinionSongOf(f.sp), hp: own ? f.hp : Math.round(1250 * k), atk: own ? f.atk : Math.round(k * 100) / 100, ...(own ? { lv: no, crowd: { hp: Math.round(1250 * k), atk: Math.round(k * 100) / 100 } } : {}), speed: Q.beatQuestSpeedOf(f.sp, no) + (Number(f.spd) || 0) }; };
const IDLE = process.argv.includes('--idle');
let SMART = false; // 成績に合うわざを選ぶ遊び方(--story で使う・beatQuestPickTechFor)。MARVELOUS の割合(冴え)も成績に見合った分を入れる
const sae = (rate) => ({ marv: Math.max(0, rate - 0.2), just: Math.max(0, rate - 0.2) * 0.3 });
// 物語の武器(r1215-012: その子自身のわざは2つだけで、ほかは武器から入るので、武器を持たせて測る)。--no-weapon で持たせない
//   第2話から、隊の子それぞれが推奨の育ちの武器を1本(その子のいちばん目の形・ふつう・段は話で 1→3(4話ごと)・強化は話の数まで)。
//   第1話は武器なし(相棒を選んだばかり)。PLAN.md §3 の「推奨の育ち」と同じ
const NO_WEAPON = process.argv.includes('--no-weapon');
// --form <形の id> … 隊の全員に同じ形を持たせる / --rarity <N|U|R|L> … 持たせる武器のレア度(形の技はレア U 以上。台帳 r1216-001 の「同じ型だけの隊」を測る・PLAN.md §14-3)
const argOf = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
const FORM = argOf('--form'), RARITY = argOf('--rarity') || 'N';
let WEAK_WEAPON = false; // 育てていない武器(段1・強化なし)を持たせる(--story の「育てずに先へ行けない」の目安)
const storyEquip = (p, no) => {
  if (NO_WEAPON || !(no >= 2) || typeof Q.beatQuestWeaponMake !== 'function') return null;
  const tier = WEAK_WEAPON ? 1 : Math.min(3, 1 + Math.floor((no - 1) / 4)), items = [], wield = {};
  p.members.forEach((m, i) => {
    const form = FORM || (Q.BEAT_QUEST_WEAPON_FORMS_OF[m.sp] || ['sword'])[0];
    const w = Q.beatQuestWeaponMake({ uid: `sw${i}`, sp: m.sp, form, rarity: RARITY, tier }, () => 0); if (!w) return;
    w.plus = WEAK_WEAPON ? 0 : Math.min(no, Q.beatQuestWeaponPlusMax(tier)); items.push(w); wield[Q.beatQuestMemberKey(m)] = w.uid;
  });
  return { gear: { items: [] }, loadout: {}, weapons: { v: 1, items, scores: {}, plain: {} }, wield };
};
// eqNo … 物語の外(--check の表)でも、第 eqNo 話の推奨の武器を持たせる(r1215-012 からわざは武器から入るので、武器なしは実際の遊び方でない・12/16)
const runOnce = (boss, lv, mean, tier, seed, eqNo = 0) => {
  const r = rng(seed * 7919 + 13); const p = party(lv);
  const equip = STORY_NO ? storyEquip(p, STORY_NO) : eqNo ? storyEquip(p, eqNo) : null;
  let st = Q.beatQuestRunStart({ party: p, boss, tier, seed, equip });
  if (STORY_NO) st.run.story = STORY_NO; // 物語の遠征の印(第1話は倒れない・第2話の最初の手下は攻撃が半分・beatQuestLessonOf)
  const per = []; let turns = 0, n = 0;
  for (let guard = 0; guard < 400; guard++) {
    const now = Q.beatQuestTurnNow(st);
    if (!now) { st = Q.beatQuestRunSettle(st); per.push(n); n = 0; if (st.run.ended) break; st = Q.beatQuestRunNext(st, p, equip); continue; }
    const rate = Math.max(0.01, Math.min(1, mean + (r() - 0.5) * (mean >= 1 ? 0 : 0.16)));
    turns++; n++;
    if (now.who === 'ally') {
      const m = st.members[now.i];
      const ok = m.techs.map((id) => Q.beatQuestTechById(m.sp, id, m)).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts).sort((a, b) => b.power - a.power);
      st = Q.beatQuestTurnApply(st, { rate, crit: false, ...(SMART ? sae(rate) : {}) }, ATK_ONLY ? pickAtk(m, rate) : SMART ? Q.beatQuestPickTechFor(m, rate) : ok[0] ? ok[0].id : Q.BEAT_QUEST_REST_ID);
    } else if (IDLE && st.members.reduce((x, m) => x + Math.max(0, m.hp), 0) < 0.5 * st.members.reduce((x, m) => x + m.hpMax, 0)) st = Q.beatQuestTurnApply(st, 0, null, { idle: true });
    else st = Q.beatQuestTurnApply(st, SMART ? { rate, crit: false, ...sae(rate) } : rate, null);
  }
  // left … 終わったときの味方の体力の残り(最大の合計に対する割合)。手ごたえの目安
  const left = st.members.reduce((n, m) => n + Math.max(0, m.hp), 0) / Math.max(1, st.members.reduce((n, m) => n + m.hpMax, 0));
  return { turns, per, win: st.over === 'win', left };
};
// 基準の数。[番の合計(100%・80%・50%), 残りの体力 80%]。幅(番 ±15%・残りの体力 ±10点)と見ることは変えない
//   2026-12-16 測り直し(窓口の判断・r1215-012「わざは初めの2つ + 武器から」で前の基準の前提が無くなったため):
//   わざを武器から覚える作り・レベル 1Lv +1.2%・推奨の武器(第1話はなし)・物語の山場の体力の合わせ直し(第3〜10話)の後に測った値。
//   前の基準(12/14 案A の式にする前・main 17f69fec で測り、物語の山場は 12/15 に合わせた値):
//     今週のボス [[20.8, 23.6, 31.1], 81] / 第1話 [[7.1, 7.2, 7.5], 100] / 第5話 [[15.2, 18.2, 28.9], 75] / 第10話 [[12.6, 17.3, 28.9], 53]
//   前と比べて、成績100%・80% は武器の★3のわざで短く、成績50%(いちばん威力の大きいわざを選び続ける遊び方)は長い(PLAN.md §13)
const BEFORE = {
  '今週のボス(HARD・Lv5)': [[18.8, 22.7, 42.3], 80],
  '第1話の山場(NORMAL・Lv1)': [[7.5, 8.1, 11.6], 99],
  '第5話の山場(HARD・Lv5)': [[10.8, 16.1, 40.2], 80],
  '第10話の山場(HARD・Lv10)': [[9.6, 14.3, 41.4], 62],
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
  console.log(bad ? `NG ${bad}件(目安から外れた)` : 'OK 目安の幅');
  process.exit(bad ? 1 : 0);
}
const CHECK = process.argv.includes('--check');
let ng = 0;
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const cases = [
  // 4つ目 … 持たせる推奨の武器の話(今週のボスは Lv5 = 第5話の育ち・第1話は武器なし)。--no-weapon で持たせない
  ['今週のボス(HARD・Lv5)', Q.BEAT_QUEST_TURN_BOSSES[0], 5, 2, 5],
  ['第1話の山場(NORMAL・Lv1)', storyBoss(1), 1, 1, 1],
  ['第5話の山場(HARD・Lv5)', storyBoss(5), 5, 2, 5],
  ['第10話の山場(HARD・Lv10)', storyBoss(10), 10, 2, 10],
];
console.log('| クエスト | 成績 | 番(1戦目/2戦目/3戦目 = 合計) | 勝ち | 残りの体力 | いまの目安(15秒/番) | 作り直し後の見込み(8秒/番) |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
for (const [name, boss, lv, tier, eqNo] of cases) [1, 0.8, 0.5].forEach((mean, mi) => {
  const rs = Array.from({ length: 40 }, (_, i) => runOnce(boss, lv, mean, tier, i + 1, eqNo));
  const per = [0, 1, 2].map((k) => avg(rs.map((x) => x.per[k] || 0)).toFixed(1));
  const t = avg(rs.map((x) => x.turns)), win = avg(rs.map((x) => (x.win ? 1 : 0))), left = Math.round(avg(rs.map((x) => x.left)) * 100);
  console.log(`| ${name} | ${Math.round(mean * 100)}% | ${per.join(' / ')} = ${t.toFixed(1)} | ${Math.round(win * 100)}% | ${left}% | ${(t * 15 / 60).toFixed(1)}分 | ${(t * 8 / 60).toFixed(1)}分 |`);
  if (!CHECK || !BEFORE[name]) return;
  const [turns0, left0] = BEFORE[name];
  const bad = [];
  if (Math.abs(t - turns0[mi]) > turns0[mi] * 0.15) bad.push(`番 ${t.toFixed(1)}(前 ${turns0[mi]})`);
  if (mean === 0.8 && tier >= 2 && (t * 8 / 60 < 1.5 || t * 8 / 60 > 3.3)) bad.push(`見込み ${(t * 8 / 60).toFixed(1)}分`);
  if (mean === 0.8 && Math.abs(left - left0) > 10) bad.push(`残りの体力 ${left}%(前 ${left0}%)`);
  if (mean === 1 && win < 1) bad.push('成績100%で負けた');
  if (bad.length) { ng++; console.log(`NG ${name} ${Math.round(mean * 100)}%: ${bad.join('・')}`); }
});
if (CHECK) { console.log(ng ? `NG ${ng}件` : 'OK クエストの長さと手ごたえは前と同じ幅'); process.exit(ng ? 1 : 0); }
