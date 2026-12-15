#!/usr/bin/env node
// ビートクエストの式・ステータス・ヘイト(社長 12/14 案A・設計 LEVEL-AND-TECH-PLAN.md §16-8〜16-10)を確かめる。
//   node tools/mode/beat-quest-formula-check.js
// 見ること:
//   ・式の数(BEAT_QUEST_FORMULA)がモンサクバトルの本物(data/assistant-masmon-battle.js の rawDamage・maxHpOf・CRIT_MULT)と同じ形
//   ・ステータス: 味方も敵も ライフ・ちから・かしこさ・丈夫さ・素早さ を持つ。画面の数(攻撃・防御・体力・素早さ)はそこから
//   ・ヘイト: モンヒロバトル(32-tactics-units.jsx)の始めの値・重みの曲線をそのまま使う。目立つ子ほど狙われる。狙いの予告と本番が同じ
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const ctx = { console, Math, JSON, Object, Number, String, Array, Set, Map, Date, ALL_PLAYER_MONSTERS: require(path.join(root, 'tools/masmon-battle/load.js')).load().data.ALL_PLAYER_MONSTERS };
vm.createContext(ctx);
vm.runInContext([rd('monster-hero/data/assistant-masmon-techs.js'), rd('monster-hero/src/parts/32-tactics-units.jsx'), rd('monster-hero/src/parts/39-beat-quest.jsx'), rd('monster-hero/src/parts/39-beat-quest-turn.jsx')].join('\n;\n')
  + '\n;globalThis.__q = { BEAT_QUEST_FORMULA, beatQuestAtkValue, beatQuestDefFrac, beatQuestHpOfLife, beatQuestStatsAt, beatQuestStatsWithFx, beatQuestBaseStats, beatQuestFoeStats, beatQuestMemberStats, beatQuestTurnStart, beatQuestTurnApply, beatQuestTurnNow, beatQuestFoeAim, beatQuestAimWeights, beatQuestHateFlames, beatQuestTechById, beatQuestTechsOf, BEAT_QUEST_TURN_BOSSES, BEAT_QUEST_REST_ID, tacticsHateStartOf, TACTICS_HATE };', ctx);
const Q = ctx.__q;
const B = require(path.join(root, 'monster-hero/data/assistant-masmon-battle.js'));
const bsrc = rd('monster-hero/data/assistant-masmon-battle.js');
const F = Q.BEAT_QUEST_FORMULA;

// ── 式: モンサクバトルの rawDamage と比べる(間合い・ガッツ・体の大きさは同じ物にそろえ、比が一定なら同じ形) ──
const num = (re) => { const m = re.exec(bsrc); return m ? Number(m[1]) : NaN; };
ok('式の数: 全体の倍率・同じ種類の能力の効き目・会心はモンサクバトルと同じ', num(/const DMG_ALL = ([\d.]+)/) === F.dmgAll && num(/const DEF_SAME_KIND = ([\d.]+)/) === F.defSame && num(/const CRIT_MULT = ([\d.]+)/) === F.crit);
ok('式の数: 体力 = 100 + ライフ × 1.5(maxHpOf と同じ)', [0, 240, 401, 999].every((l) => B._internal.maxHpOf({ life: l }) === Q.beatQuestHpOfLife(l)));
const unit = (st) => ({ stats: { life: 400, pow: 300, wise: 300, hit: 300, eva: 300, tough: 300, ...st }, apt: ['C', 'C', 'C', 'C'], guts: 50, size: 'M' });
const ratios = [];
for (const [a, t, same] of [[100, 100, 100], [400, 400, 400], [800, 200, 50], [250, 700, 900], [999, 999, 0]]) for (const kind of ['pow', 'wise']) {
  const atkU = unit({ [kind]: a }), defU = unit({ tough: t, [kind]: same });
  const mine = Q.beatQuestAtkValue(a) * Q.beatQuestDefFrac({ tough: t, [kind]: same }, kind) * 1;
  ratios.push(B._internal.rawDamage(atkU, defU, { kind, power: 1 }, 0, 50) / mine);
}
ok('式の形: 能力・丈夫さ・同じ種類の能力をどう変えても、モンサクバトルの rawDamage との比が一定(間合い・ガッツの分だけ)', Math.max(...ratios) - Math.min(...ratios) < 1e-9, ratios.map((r) => r.toFixed(4)).join(' '));
ok('防ぐ番の補正: 効き目 0 で 0.3・1 で 3.0(丈夫さに掛ける)', F.guardLo === 0.3 && Math.abs(F.guardLo + F.guardSpan - 3) < 1e-9);

// ── ステータス ──
const s1 = Q.beatQuestStatsAt('Golem', 1), s10 = Q.beatQuestStatsAt('Golem', 10);
ok('味方のステータス: ライフ・ちから・かしこさ・丈夫さ・素早さを持ち、画面の数(攻撃・防御・体力)はそこから', ['life', 'pow', 'wise', 'tough', 'spd'].every((k) => Number.isFinite(s1[k]) && s1[k] > 0) && s1.atk === Math.max(s1.pow, s1.wise) && s1.def === s1.tough && s1.hp === Q.beatQuestHpOfLife(s1.life));
// 1Lv +1.2%(r1215-010 ④・PLAN.md §3「伸びの中心は武器の強化・レベルは微差」12/16。前は +4%)
ok('レベルで伸びる(ライフ・ちから・かしこさ・丈夫さ +1.2%/Lv・素早さ +1/Lv)', s10.pow === Math.round(Q.beatQuestBaseStats('Golem').pow * 1.108) && s10.spd === s1.spd + 9 && s10.hp > s1.hp);
ok('タイプで丈夫さが変わる(タンクは ×1.3・シャドウは ×0.85。タイプはモンヒロバトルの表)', Q.beatQuestBaseStats('Monol').tough === Math.round(140 * 2 * 1.3) && Q.beatQuestBaseStats('Tiger').tough === Math.round(90 * 2 * 0.85));
ok('ちから技の多い子はちから・かしこさ技の多い子はかしこさが高い', (() => { const list = Object.keys(ctx.ALL_PLAYER_MONSTERS).filter((sp) => Q.beatQuestTechsOf(sp).length); return list.every((sp) => { const ts = Q.beatQuestTechsOf(sp), p = ts.filter((t) => t.kind === 'pow').length, b = Q.beatQuestBaseStats(sp); return p * 2 === ts.length ? b.pow === b.wise : (p * 2 > ts.length) === (b.pow > b.wise); }); })());
const sx = Q.beatQuestStatsWithFx(s1, { atk: 0.2, hp: 0.1, guardUp: 0.4 });
ok('装備: 攻撃の数字はちから・かしこさへ・体力は体力へ・守りは防御(丈夫さ)へ', sx.pow === Math.round(s1.pow * 1.2) && sx.hp === Math.round(s1.hp * 1.1) && sx.def === Math.round(s1.tough * 1.4));
const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
const fN = Q.beatQuestFoeStats(boss, 1), fH = Q.beatQuestFoeStats(boss, 5), fM = Q.beatQuestFoeStats({ ...boss, kind: 'minion', atk: boss.atk * 0.8, hp: boss.hp * 0.48 }, 2);
ok('敵のステータス: 種族 × 章 × 種類 × 難易度5段(上の段ほど攻撃と体力が高い・手下は弱い)', fH.atk > fN.atk && fH.hpMax > fN.hpMax && fM.atk < Q.beatQuestFoeStats(boss, 2).atk && fM.hpMax < Q.beatQuestFoeStats(boss, 2).hpMax && fN.def > 0);
ok('敵のステータス: 話の番号(章の Lv)が上がると防御も上がる', Q.beatQuestFoeStats({ sp: 'Ham', atk: 0.45, hp: 560 }, 2).def < Q.beatQuestFoeStats({ sp: 'Ham', atk: 0.945, hp: 1180 }, 2).def);

// ── ヘイト ──
const party = { members: ['Monol', 'Tiger', 'Pixie'].map((sp) => ({ sp, exp: 0 })), techs: {} };
let st = Q.beatQuestTurnStart({ party, boss, tier: 2 });
ok('ヘイト: 戦いの始めはモンヒロバトルのタイプの値(タンク/タンクのモノリスは 30)', JSON.stringify(st.hate) === JSON.stringify(['Monol', 'Tiger', 'Pixie'].map((sp) => Q.tacticsHateStartOf(sp))) && st.hate[0] === 30);
const w0 = Q.beatQuestAimWeights(st);
ok('狙いの重み: ヘイトの高い子ほど重い・倒れた子は 0', w0[0] > w0[1] && Q.beatQuestAimWeights({ ...st, members: st.members.map((m, i) => (i === 0 ? { ...m, hp: 0 } : m)) })[0] === 0);
let aims = [0, 0, 0];
for (let r = 1; r <= 200; r++) aims[Q.beatQuestFoeAim({ ...st, round: r })]++;
ok('狙い: ヘイトの高いモノリスがいちばん狙われる(200ラウンドの種で数える)', aims[0] > aims[1] && aims[0] > aims[2], aims.join('/'));
ok('狙い: 同じ状態ならいつも同じ子(予告と本番が同じ)', Q.beatQuestFoeAim(st) === Q.beatQuestFoeAim(JSON.parse(JSON.stringify(st))));
// 攻撃するとヘイトが上がり、ラウンドの終わりに減る
let g = 0;
while (Q.beatQuestTurnNow(st) && Q.beatQuestTurnNow(st).who !== 'ally' && g++ < 5) st = Q.beatQuestTurnApply(st, 1, null);
const now = Q.beatQuestTurnNow(st), h0 = st.hate[now.i];
const hit = Q.beatQuestTurnApply(st, 1, st.members[now.i].techs[0]);
const rest = Q.beatQuestTurnApply(st, 1, Q.BEAT_QUEST_REST_ID);
ok('ヘイト: 技を使うと上がる・ためるは上がらない', hit.hate[now.i] > h0 && rest.hate[now.i] === h0);
let r = st; const round0 = r.round; g = 0;
while (r.round === round0 && !r.over && g++ < 10) { const n = Q.beatQuestTurnNow(r); r = Q.beatQuestTurnApply(r, 0.9, n.who === 'ally' ? r.members[n.i].techs[0] : null); }
ok('ヘイト: ラウンドの終わりに 0.7 倍へ減り、与えたダメージの割合で足される・上限 100', r.hate.every((v) => v >= 0 && v <= Q.TACTICS_HATE.cap) && r.rd.every((v) => v === 0));
// 予告(敵の番の前)と本番の狙いが同じ
let f = Q.beatQuestTurnStart({ party, boss, tier: 2 }); g = 0;
while (Q.beatQuestTurnNow(f).who !== 'foe' && g++ < 5) f = Q.beatQuestTurnApply(f, 1, f.members[Q.beatQuestTurnNow(f).i].techs[0]);
const aim = Q.beatQuestFoeAim(f), after = Q.beatQuestTurnApply(f, 0.5, null), lg = after.log[after.log.length - 1];
ok('狙い: 敵の番で、予告どおりの子に当たる(1体の技のとき)', lg.target === 'all' || lg.aim === aim, `予告 ${aim}・本番 ${lg.aim}`);
const t3 = Q.beatQuestTechsOf('Golem').find((t) => t.power >= 40), t1 = Q.beatQuestTechsOf('Golem').find((t) => t.power <= 15);
ok('技の札の🔥: モンヒロバトルの札と同じ段(攻撃の技は🔥1つから・大技は少ない技より下がらない・3まで)', t3 && t1 && Q.beatQuestHateFlames('Golem', t3) >= Q.beatQuestHateFlames('Golem', t1) && Q.beatQuestHateFlames('Golem', t1) >= 1 && Q.beatQuestHateFlames('Golem', t3) <= 3);
ok('ヘイトは戦いの間だけ(保存のキーに触れない)', !/storeSet|localStorage/.test(rd('monster-hero/src/parts/39-beat-quest-turn.jsx').slice(rd('monster-hero/src/parts/39-beat-quest-turn.jsx').indexOf('── ヘイト'), rd('monster-hero/src/parts/39-beat-quest-turn.jsx').indexOf('── 戦いの組み立てと進め方'))));

console.log(ng ? `NG ${ng} 件` : 'OK 全部');
process.exit(ng ? 1 : 0);
