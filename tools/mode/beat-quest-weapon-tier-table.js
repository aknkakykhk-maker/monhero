#!/usr/bin/env node
// ビートクエストの武器・成長を本体と同じ装備で測る。--measure の例は beat-quest-measure.js 冒頭。
//   node tools/mode/beat-quest-weapon-tier-table.js           第10話の山場 HARD・各40回
//   node tools/mode/beat-quest-weapon-tier-table.js --check   1章ぶんの短縮は25%以内・強化が最大か
//   node tools/mode/beat-quest-weapon-tier-table.js --story   第1章で武器なしと推奨の差を表示、既存の旧式比較は±20点で検査
// 設計時の回帰検査も残し、1つでも NG なら終了値1。旧「いま」「案」は実装の実測ではない。
'use strict';
const { Q, diagnostic, fight, prepare, recommended, fieldOf } = require('./beat-quest-measure.js');
if (diagnostic()) process.exit(0);
const STORY = process.argv.includes('--story'), CHECK = process.argv.includes('--check');
const run = (no, opts, mean, story) => {
  const set = prepare(opts), boss = Q.beatQuestStoryBossOf(no);
  // 指定時だけ敵HPの感度を測る。現行値に設計時の敵調整を二重に掛けない。
  if (process.env.HPM) {
    const factor = Number(process.env.HPM);
    if (!(factor > 0 && Number.isFinite(factor))) throw Error('HPM は正の数');
    boss.hp = Math.round(boss.hp * factor);
  }
  const rs = Array.from({ length: 40 }, (_, i) => fight(set, {
    boss, mean, seed: story ? no * 1000 + i + opts.lv * 7 : i + 1, story: no,
  }));
  const won = rs.filter((x) => x.win);
  return { win: Math.round(won.length / rs.length * 100), turns: won.length ? won.reduce((s, x) => s + x.bossTurns, 0) / won.length : NaN };
};
const checkCuts = (rows, actual) => {
  const g = (axis) => rows.find((r) => r.axis === axis);
  const cut = (axis) => 1 - g(axis).turns / g(actual && axis === 'plus28' ? 'tier9' : 'base').turns;
  const bad = [];
  for (const a of ['lv', 'tier', 'plus']) if (cut(a) > 0.25) bad.push(g(a).label + ' で ' + Math.round(cut(a) * 100) + '% 縮んだ');
  if (!(cut('plus') >= cut('lv') && cut('plus') >= cut('tier'))) bad.push('1章ぶんで、強化がいちばん伸びていない');
  if (!(cut('plus28') >= cut('lv30') && cut('plus28') >= cut('tier9'))) bad.push('最後まで伸ばした時に、強化がいちばん伸びていない');
  console.log(bad.length ? 'NG ' + bad.join(' / ') : 'OK どれか1つだけで25%より縮まない・強化がいちばん伸びる');
  if (bad.length) process.exitCode = 1;
};

const actual = () => {
  console.log('■ 現行本体（型・狙われやすさ・初期技2つ＋実装備・熟練あり、敵HP倍率 ' + (process.env.HPM || 1) + '）');
  if (STORY) {
    console.log('HARD 各40回・第1話は双方未装備。推奨は最初の形 N★1、サブ・防具なし。');
    console.log('| 話 | 推奨 | 50% 武器なし | 50% 推奨 | 60% 武器なし | 60% 推奨 | 差（50% / 60%） |');
    console.log('| --- | --- | --- | --- | --- | --- | --- |');
    // 現行の武器なしは初期技2つだけで旧式（全技あり）と別条件。差を示すだけで、旧式の合格線は下の検査で守る。
    for (let no = 1; no <= 10; no++) {
      const opt = { lv: no, field: fieldOf(no), ...recommended(no) };
      const r = [0.5, 0.6].flatMap((mean) => [run(no, { ...opt, noWeapon: true }, mean, true).win, run(no, opt, mean, true).win]);
      const delta = (r[1] - r[0]) + '点 / ' + (r[3] - r[2]) + '点';
      console.log('| 第' + no + '話 | ' + (opt.noWeapon ? 'なし' : opt.tier + '段 +' + opt.plus) + ' | ' + r.join('% | ') + '% | ' + delta + ' |');
    }
    return;
  }
  const rows = [];
  const add = (label, axis, lv, tier, plus, extra = {}) => {
    const opts = { lv, tier, plus, lockLv: 10, ...extra };
    const r = run(10, opts, 0.8, false);
    rows.push({ label, axis, lv, ...r });
  };
  add('基準：ふつう1段+0', 'base', 10, 1, 0);
  add('Lvだけ+10（技固定）', 'lv', 20, 1, 0);
  add('Lv+10（技自動）', 'lv-tech', 20, 1, 0, { lockLv: 0 });
  add('段だけ+2', 'tier', 10, 3, 0);
  add('強化だけ+10', 'plus', 10, 1, 10);
  add('Lvだけ+30（技固定）', 'lv30', 40, 1, 0);
  add('Lv+30（技自動）', 'lv30-tech', 40, 1, 0, { lockLv: 0 });
  add('段だけ+9', 'tier9', 10, 10, 0);
  add('10段の強化だけ+28（10段+0比）', 'plus28', 10, 10, 28);
  add('全部：Lv40・10段+28（技自動）', 'all', 40, 10, 28, { lockLv: 0 });
  add('3段+14★1', 'max3', 10, 3, 14);
  add('3段+14★3（★1比）', 'star', 10, 3, 14, { star: 3 });
  add('基準＋サブ1本', 'subs', 10, 1, 0, { subs: 1, lockLv: 0 });
  add('基準＋防具4枠（未強化）', 'armor', 10, 1, 0, { armor: 'standard' });
  console.log('第10話の山場 HARD・成績80%・40回、勝った回の平均。技固定は同じ武器のLv10の選択。段は技の違いも含む。');
  console.log('| 並べ方 | Lv | ボスの番 | 基準から | 勝ち |');
  console.log('| --- | --- | --- | --- | --- |');
  for (const r of rows) {
    const axis = r.axis === 'plus28' ? 'tier9' : r.axis === 'star' ? 'max3' : 'base';
    const b = rows.find((x) => x.axis === axis);
    const diff = r === b ? '－' : Math.round((r.turns / b.turns - 1) * 100) + '%';
    console.log('| ' + r.label + ' | ' + r.lv + ' | ' + r.turns.toFixed(3) + ' | ' + diff + ' | ' + r.win + '% |');
  }
  if (CHECK) checkCuts(rows, true);
};
actual();
if (!(CHECK || STORY)) process.exit(0);

// ── 既存の回帰検査（設計時の旧式同士。現行の測定値に混ぜない） ──
console.log('■ 旧式の回帰検査（「いま」は旧式、案も攻撃値だけの仮想条件。現行の実測ではない）');
const historical = () => {
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// ── 案(PLAN.md §3) ──
const PLAN = Object.freeze({
  lvGrow: 0.012,                                  // 1Lv で ライフ・ちから・かしこさ・丈夫さ +1.2%(いま +4%)
  rarity: Object.freeze({ N: 0.06, U: 0.10, R: 0.14, L: 0.18 }), // レア度の攻撃(いまのまま)
  tierUp: 0.04,                                   // 段1つで攻撃 +4%
  plusUp: 0.02,                                   // 強化 +1 で攻撃 +2%
  plusMax: (t) => 10 + 2 * (t - 1),               // 段の強化の上限(1段 +10 … 10段 +28)
  starUp: 0.3,                                    // ★1つで強化の分 +30%(★は強化の分だけに掛ける)
  // 物語の敵の攻撃の合わせ直し(第n話)。味方の体力の伸び(+4% → +1.2%)の差の平方根だけ下げる(全部下げると易しすぎた・半分の指数で測って決めた)
  foeAtk: (no) => Math.sqrt((1 + 0.012 * (no - 1)) / (1 + 0.04 * (no - 1))),
  // 物語の敵の体力の合わせ直し(第n話の倍率)。推奨の育ち・成績50% で、いまの勝つ割合に近くなる値を 0.03 刻みで測って選んだ(第1・2話はそのまま)
  //   ボス戦は4ラウンドの時間切れがあるので、体力 +10% で勝ちが 0% まで落ちる所がある(刻みを細かく取った)
  foeHpFix: Object.freeze([1, 1, 1, 1.06, 1.05, 1.07, 1.06, 1.02, 1.10, 1.015, 1.01]),
  foeHp: (no) => (process.env.HPM ? Number(process.env.HPM) : PLAN.foeHpFix[no] || 1),
  // 推奨の育ち(第n話・第1章): Lv n・段は 1→3(4話ごと)・強化は話の数まで(段の上限まで)
  grow: (no) => { const tier = Math.min(3, 1 + Math.floor((no - 1) / 4)); return { lv: no, tier, plus: Math.min(no, 10 + 2 * (tier - 1)) }; },
});
// 本体の表(39-beat-quest-weapon.jsx の BEAT_QUEST_WEAPON_POWER)と案の数字がずれていないか(実装した分だけ)
{ const m = /const BEAT_QUEST_WEAPON_POWER = Object\.freeze\(\{ tierUp: ([\d.]+), plusUp: ([\d.]+), plusBase: (\d+), plusStep: (\d+), starUp: ([\d.]+)/.exec(rd('monster-hero/src/parts/39-beat-quest-weapon.jsx'));
  if (m && (Number(m[1]) !== PLAN.tierUp || Number(m[2]) !== PLAN.plusUp || PLAN.plusMax(1) !== Number(m[3]) || PLAN.plusMax(2) - PLAN.plusMax(1) !== Number(m[4]) || Number(m[5]) !== PLAN.starUp)) { console.log('NG 本体の BEAT_QUEST_WEAPON_POWER と道具の PLAN がずれている(どちらかに合わせる)'); process.exit(1); } }
const planAtk = ({ rarity = 'N', tier = 1, plus = 0, star = 1 }) => PLAN.rarity[rarity] + PLAN.tierUp * (tier - 1) + PLAN.plusUp * Math.min(plus, PLAN.plusMax(tier)) * (1 + PLAN.starUp * (star - 1));
// いまの式(39-beat-quest-weapon.jsx の beatQuestWeaponFx)。段は無い
const nowAtk = ({ rarity = 'N', plus = 0, star = 1 }) => PLAN.rarity[rarity] * (1 + 0.08 * Math.min(10, plus)) * (1 + 0.3 * (star - 1));

const load = (lvGrow) => {
  const ctx = { console, Math, JSON, Object, Number, String, Array, Set, Map, Date, ALL_PLAYER_MONSTERS: require(path.join(root, 'tools/masmon-battle/load.js')).load().data.ALL_PLAYER_MONSTERS };
  vm.createContext(ctx);
  let turn = rd('monster-hero/src/parts/39-beat-quest-turn.jsx');
  const g0 = 'const BEAT_QUEST_LV_GROW = 0.012;';
  const f0 = 'const { fx, wpn, subs } = beatQuestMemberEquipFx(equip, key, m.sp, st.lv, adventureWeapon);';
  const t0 = 'beatQuestLoadout(m.sp, st.lv, saved, wt)';
  if (!turn.includes(g0) || !turn.includes(f0) || !turn.includes(t0)) { console.log('NG 本体の形が変わった(差し替える2か所が見つからない)。この道具を本体に合わせて直す'); process.exit(1); }
  turn = turn.replace(g0, `const BEAT_QUEST_LV_GROW = ${lvGrow};`)
    .replace(f0, 'const { fx, wpn, subs } = globalThis.__atk ? { fx: { atk: globalThis.__atk }, wpn: null, subs: [] } : beatQuestMemberEquipFx(equip, key, m.sp, st.lv, adventureWeapon);')
    .replace(t0, 'beatQuestLoadout(m.sp, globalThis.__techLv || st.lv, saved, wt)');
  vm.runInContext([rd('monster-hero/data/assistant-masmon-techs.js'), rd('monster-hero/src/parts/39-beat-quest-starter.jsx').split('// ── 相棒を選ぶ画面')[0], rd('monster-hero/src/parts/39-beat-quest.jsx'), turn].join('\n;\n')
    + '\n;globalThis.__q = { beatQuestPickTechFor, beatQuestRunStart, beatQuestTurnNow, beatQuestTurnApply, beatQuestRunSettle, beatQuestRunNext, beatQuestExpToNext, beatQuestMinionSongOf, beatQuestSpeedOf, BEAT_QUEST_TURN_BOSSES, beatQuestStarterMatesOf };', ctx);
  return { Q: ctx.__q, ctx };
};
const NOW = load(0.04), NEW = load(PLAN.lvGrow);

const STORY_FOES = (() => {
  const src = rd('monster-hero/src/parts/80-screen-rhythm-quest.jsx'); const out = {};
  const body = src.slice(src.indexOf('const BEAT_QUEST_STORY_FOES'), src.indexOf('});', src.indexOf('const BEAT_QUEST_STORY_FOES')));
  for (const m of body.matchAll(/^\s*(\d+): Object\.freeze\(\{ sp: '(\w+)', name: '[^']*'(?:, hp: (\d+), atk: ([\d.]+))?(?:, spd: (\d+))? \}\)/gm)) out[m[1]] = { sp: m[2], hp: m[3] ? Number(m[3]) : null, atk: m[4] ? Number(m[4]) : null, spd: m[5] ? Number(m[5]) : 0 };
  return out;
})();
const storyBoss = (Q, no, fix = false) => { const f = STORY_FOES[no] || { sp: 'Ham' }; const k = 0.45 + 0.055 * (no - 1); const own = Number.isFinite(f.hp) && Number.isFinite(f.atk); return { kind: 'boss', id: `bq_story_${no}`, sp: f.sp, name: `第${no}話の山場`, songId: Q.beatQuestMinionSongOf(f.sp), hp: Math.round((own ? f.hp : 1250 * k) * (fix ? PLAN.foeHp(no) : 1)), atk: Math.round((own ? f.atk : k) * (fix ? PLAN.foeAtk(no) : 1) * 100) / 100, ...(own ? { lv: no, crowd: { hp: Math.round(1250 * k), atk: Math.round(k * (fix ? PLAN.foeAtk(no) : 1) * 100) / 100 } } : {}), speed: Q.beatQuestSpeedOf(f.sp, no) + (Number(f.spd) || 0) }; };
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const sae = (rate) => ({ marv: Math.max(0, rate - 0.2), just: Math.max(0, rate - 0.2) * 0.3 });

// 遠征1回。返すのは ボスの戦いの番の数・勝ったか
const runOnce = (S, boss, lv, atk, mean, seed, field = null, storyNo = 0, techLv = 0) => {
  const { Q, ctx } = S; ctx.__atk = atk; ctx.__techLv = techLv;
  let e = 0; for (let l = 1; l < lv; l++) e += Q.beatQuestExpToNext(l);
  const p = { members: (field || ['Mocchi', 'Tiger', 'Pixie']).map((sp) => ({ sp, exp: e })), bank: {} };
  const r = rng(seed * 7919 + 13);
  let st = Q.beatQuestRunStart({ party: p, boss, tier: 2, seed }); if (storyNo) st.run.story = storyNo;
  let n = 0, last = 0;
  for (let guard = 0; guard < 400; guard++) {
    const now = Q.beatQuestTurnNow(st);
    if (!now) { st = Q.beatQuestRunSettle(st); last = n; n = 0; if (st.run.ended) break; st = Q.beatQuestRunNext(st, p); continue; }
    const rate = Math.max(0.01, Math.min(1, mean + (r() - 0.5) * (mean >= 1 ? 0 : 0.16)));
    n++;
    if (now.who === 'ally') st = Q.beatQuestTurnApply(st, { rate, crit: false, ...sae(rate) }, Q.beatQuestPickTechFor(st.members[now.i], rate));
    else st = Q.beatQuestTurnApply(st, { rate, crit: false, ...sae(rate) }, null);
  }
  ctx.__atk = 0; ctx.__techLv = 0;
  return { bossTurns: last, win: st.over === 'win' };
};
const measure = (S, boss, lv, atk, techLv = 0, mean = 0.8, N = 40) => {
  const rs = Array.from({ length: N }, (_, i) => runOnce(S, boss, lv, atk, mean, i + 1, null, 0, techLv));
  const won = rs.filter((x) => x.win);
  return { turns: won.length ? won.reduce((a, x) => a + x.bossTurns, 0) / won.length : NaN, win: Math.round((won.length / N) * 100) };
};

if (process.argv.includes('--story')) {
  // 推奨の育ち(第n話): Lv n・段は第1章の幅(1〜3)を話で 1→3・強化は話の数まで(段の上限まで)。いまの式は装備なし(いまの釣り合いの物差し)
  const grow = PLAN.grow;
  const wr = (S, no, lv, atk, mean) => { let w = 0; const field = no >= 3 ? null : ['Mocchi', ...S.Q.beatQuestStarterMatesOf('Mocchi')].slice(0, no); for (let i = 0; i < 40; i++) if (runOnce(S, storyBoss(S.Q, no, S === NEW), lv, atk, mean, no * 1000 + i + lv * 7, field, no).win) w++; return Math.round((w / 40) * 100); };
  console.log('| 話 | 推奨の育ち(案) | 50% いま(装備なし) | 50% 案 | 60% いま | 60% 案 |');
  console.log('| --- | --- | --- | --- | --- | --- |');
  let bad = 0;
  for (let no = 1; no <= 10; no++) {
    const g = grow(no), a = planAtk({ tier: g.tier, plus: g.plus });
    const r = [wr(NOW, no, no, 0, 0.5), wr(NEW, no, g.lv, a, 0.5), wr(NOW, no, no, 0, 0.6), wr(NEW, no, g.lv, a, 0.6)];
    console.log(`| 第${no}話 | Lv${g.lv}・${g.tier}段 +${g.plus}(攻撃 +${Math.round(a * 100)}%) | ${r[0]}% | ${r[1]}% | ${r[2]}% | ${r[3]}% |`);
    if (Math.abs(r[1] - r[0]) > 20 || Math.abs(r[3] - r[2]) > 20) bad++;
  }
  console.log(bad ? `NG ${bad}話で、いまの釣り合いから20点より外れた(敵の数字を合わせ直す)` : 'OK 推奨の育ちで、いまの釣り合いの ±20点');
  if (bad) process.exitCode = 1; return;
}

// ── 1つだけ伸ばした時のボスの番(第10話の山場・HARD・成績80%) ──
const boss = (S) => storyBoss(S.Q, 10, S === NEW);
const rows = [];
const row = (label, S, lv, atk, axis, techLv = 10) => { const m = measure(S, boss(S), lv, atk, techLv); rows.push({ label, axis, lv, atk, ...m }); };
row('いま: 基準(Lv10・ふつう +0)', NOW, 10, nowAtk({}), 'base-now');
row('いま: Lv だけ +10(Lv20・能力だけ)', NOW, 20, nowAtk({}), 'lv-now');
row('いま: Lv +10(Lv20・自動のわざも替わる)', NOW, 20, nowAtk({}), 'lvt-now', 0);
row('いま: 強化だけ +10', NOW, 10, nowAtk({ plus: 10 }), 'plus-now');
row('案: 基準(Lv10・1段 +0)', NEW, 10, planAtk({}), 'base');
row('案: Lv だけ +10(Lv20・能力だけ)', NEW, 20, planAtk({}), 'lv');
row('案: Lv +10(Lv20・自動のわざも替わる)', NEW, 20, planAtk({}), 'lv-tech', 0);
row('案: 段だけ +2(3段 = 1章ぶん)', NEW, 10, planAtk({ tier: 3 }), 'tier');
row('案: 強化だけ +10(1段の上限)', NEW, 10, planAtk({ plus: 10 }), 'plus');
row('案: Lv だけ +30(Lv40・能力だけ)', NEW, 40, planAtk({}), 'lv30');
row('案: Lv +30(Lv40・自動のわざも替わる)', NEW, 40, planAtk({}), 'lv30-tech', 0);
row('案: 段だけ +9(10段)', NEW, 10, planAtk({ tier: 10 }), 'tier9');
row('案: 10段の強化だけ +28', NEW, 10, planAtk({ tier: 10, plus: 28 }) - PLAN.tierUp * 9, 'plus28');
row('案: 3つとも(Lv40・10段 +28・自動のわざも替わる)', NEW, 40, planAtk({ tier: 10, plus: 28 }), 'all', 0);
const base = { now: rows.find((r) => r.axis === 'base-now'), plan: rows.find((r) => r.axis === 'base') };
console.log('第10話の山場(HARD)・成績80%・40回。ボスの戦いの番の数(勝った回の平均)');
console.log('| 並べ方 | Lv | 装備の攻撃 | ボスの番 | 基準から | 勝ち |');
console.log('| --- | --- | --- | --- | --- | --- |');
for (const r of rows) { const b = r.axis.endsWith('-now') ? base.now : base.plan; console.log(`| ${r.label} | ${r.lv} | +${Math.round(r.atk * 100)}% | ${r.turns.toFixed(1)} | ${r === b ? '—' : `${Math.round((r.turns / b.turns - 1) * 100)}%`} | ${r.win}% |`); }
if (CHECK) checkCuts(rows, false);
};
historical();
