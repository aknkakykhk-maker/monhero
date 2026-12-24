#!/usr/bin/env node
// ビートクエストの武器と技の作り直しの土台(39-beat-quest-arm.jsx・台帳 r1223-229〜241)を確かめる。
//   node tools/mode/beat-quest-arm-check.js
// 見張る事: 役割の表が武器20種と設計の計算(role-sim.js・balance-table.js)の数字とそろう / つながりの倍率 / 効果の上限(無敵にならない) /
//   v3 の保存の形(壊れた値・知らない武器・二重持ち)と、前の _v2 に触れない事 / 重ねる・分解で持っている武器が消えない事
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), P = 'monster-hero/src/parts/', read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note !== '' && !cond ? ` (${note})` : ''}`); };
const src = read(P + '39-beat-quest-arm.jsx'), names = [...src.matchAll(/^const (\w+) =/gm)].map((m) => m[1]);
const ctx = { console }; vm.createContext(ctx);
vm.runInContext(`${read(P + '39-beat-quest-weapon.jsx')}\n${src}\nthis.Z = { BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_BAG_MAX, ${names.join(', ')} };`, ctx);
const Z = ctx.Z, near = (a, b) => Math.abs(a - b) < 1e-9, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const roles = Z.BEAT_QUEST_ARM_ROLES, forms = Z.BEAT_QUEST_WEAPON_FORMS.map((f) => f.id);

// 1. 役割の表
ok('武器20種の全部に役割が1つずつある', forms.length === 20 && same([...forms].sort(), Object.keys(roles).sort()));
{
  const D = '../../docs/progress/beat-quest-mitra-2026-12-24/', { W } = require(D + 'role-sim.js'), T = require(D + 'balance-table.js'), bad = [];
  const map = { p: 'power', k: 'rank', g: 'guts', t: 'turns', extendBuff: 'longBuff', extendDebuff: 'longWeak', perDebuff: 'perWeak', spendDebuff: 'spendWeak' };
  for (const id of forms) for (const [k, v] of Object.entries(W[id])) { if (k === 'n') continue; const got = roles[id][map[k] || k]; const want = k === 'elWeak' ? 0.3 : k === 'crit' ? v * 100 : v; if (!near(got, want)) bad.push(`${id}.${k} ${want}→${got}`); }
  ok('威力・難しさ・ガッツ・効果が、設計の計算と同じ(杖は「半分の攻撃で有利」と見た 0.15 の元の 0.3)', !bad.length, bad.join());
  const G = Z.BEAT_QUEST_ARM_GROW; ok('武器の育ちの数字が、バランスの表と同じ', same(G.rarity, T.rarity) && G.plus === T.plus && G.tier === T.rank && G.dup === T.dup);
}
ok('役割の一言は、札に入る長さ(20字まで)', Object.values(roles).every((r) => [...r.say].length <= 20), Object.values(roles).filter((r) => [...r.say].length > 20).map((r) => r.say).join());

// 2. 戦いの計算
const mk = (n = 3) => ({ members: Array.from({ length: n }, () => ({ hp: 100, hpMax: 100, guts: 60 })), foe: { hp: 1000 } });
const t = (form, o = {}) => Z.beatQuestArmTech({ uid: 'a', form, rarity: 'N', tier: 1, plus: 0, dup: 0, ...o });
const use = (st, i, form, rate = 0.8, dmg = 0, o) => Z.beatQuestArmApply(st, i, t(form, o), rate, dmg);
ok('成績の段: 60%未満でも半分は出て、95%で1.25', same([0, 0.59, 0.6, 0.79, 0.8, 0.95, 1].map(Z.beatQuestArmGrade), [0.5, 0.5, 0.8, 0.8, 1, 1.25, 1.25]) && Z.beatQuestArmGrade(0.95 - 1e-12) === 1.25 && Z.beatQuestArmGrade(NaN) === 0.5);
{ const st = mk(); use(st, 0, 'axe'); const h = Z.beatQuestArmHit(st, 1, t('greatsword')); ok('崩して重い一撃: 斧 → 大剣は 1.2 × 1.5', near(h.mul, 1.8));
  Z.beatQuestArmRoundEnd(st); use(st, 0, 'chakram'); Z.beatQuestArmRoundEnd(st); ok('投げ輪で防御ダウンが1ラウンド延びる', near(Z.beatQuestArmHit(st, 1, t('greatsword')).mul, 1.8)); Z.beatQuestArmRoundEnd(st); ok('延びた分も終われば消える', Z.beatQuestArmHit(st, 1, t('greatsword')).mul === 1); }
{ const st = mk(); ['baton', 'fan', 'bell'].forEach((f, i) => use(st, i, f)); const k = t('katana'), h = Z.beatQuestArmHit(st, 0, k); ok('ためて使い切る: 強化3つの刀は +120%', h.n === 3 && near(h.own, 1.2) && near(h.mul, 1.18 * 2.2));
  use(st, 0, 'katana'); ok('刀は自分の強化だけを使い切る', Z.beatQuestArmHit(st, 0, k).n === 0 && Z.beatQuestArmHit(st, 1, k).n === 3); }
{ const st = mk(); ['whip', 'staff', 'axe'].forEach((f, i) => use(st, i, f)); ok('弱らせて刈る: 弱体3つの鎌は +150%・短剣は +90%', near(Z.beatQuestArmHit(st, 0, t('scythe')).own, 1.5) && near(Z.beatQuestArmHit(st, 0, t('dagger')).own, 0.9));
  ok('属性の弱みは、有利な属性の攻撃だけに効く', near(Z.beatQuestArmHit(st, 0, t('bow'), { good: true }).mul / Z.beatQuestArmHit(st, 0, t('bow')).mul, 1.3));
  st.members[0].hp = 10; use(st, 0, 'scythe', 0.8, 900); ok('鎌は弱体を使い切り、回復はライフ上限の3割まで', Z.beatQuestArmHit(st, 0, t('scythe')).n === 0 && st.members[0].hp === 40); use(st, 1, 'dagger'); }
{ const st = mk(); ok('槍は、ラウンドで味方が最初に動く時だけ', near(Z.beatQuestArmHit(st, 1, t('spear')).own, 0.4) && (use(st, 0, 'claw'), Z.beatQuestArmHit(st, 1, t('spear')).own === 0) && (Z.beatQuestArmRoundEnd(st), near(Z.beatQuestArmHit(st, 1, t('spear')).own, 0.4))); }
{ const best = { rarity: 'L', dup: 6, plus: 38, tier: 14 }, st = mk(); ['whip', 'hammer', 'tome', 'fan', 'gauntlet'].forEach((f) => use(st, 0, f, 1, 0, best));
  ok('いちばん育てた守りを全部重ねても、敵の攻撃は1割残る', near(Z.beatQuestArmTake(st, 1), 0.1));
  const over = Object.keys(Z.BEAT_QUEST_ARM_CAPS).filter((id) => forms.some((f) => Z.beatQuestArmFx(t(f, best), id, 1) > Z.BEAT_QUEST_ARM_CAPS[id] + 1e-9)); ok('どの効果も上限を超えない', !over.length, over.join());
  const c = Z.beatQuestArmCover(st, 1, 100); ok('手甲の子がかばい、一部を返す。自分への攻撃は、かばわない', c.to === 0 && c.moved === 80 && c.back === 16 && Z.beatQuestArmCover(st, 0, 100).to === -1);
  Z.beatQuestArmFoeDone(st); ok('ひるみと次の1回の守りは、敵の番が終わると消える', st.foe.stag === 0 && st.aw === 0 && Z.beatQuestArmTake(st, 1) > 0.1); }
{ const st = mk(); st.members[2].hp = 0; st.members[1].hp = 50; use(st, 0, 'flute'); ok('笛は生きている子を30%回復し、倒れた子を40%で起こす', st.members[1].hp === 80 && st.members[2].hp === 40 && st.members[0].hp === 100);
  use(st, 0, 'stick'); ok('ばちは味方全員のガッツ +20', st.members.every((m) => m.guts === 80)); use(st, 0, 'bell'); st.members[1].hp = 50; Z.beatQuestArmRoundEnd(st); ok('ラウンドの終わりに、鈴の回復とガッツ +25(100まで)', st.members[1].hp === 60 && st.members[1].guts === 100); }
{ const st = mk(); use(st, 0, 'baton', 0.95); const c = Z.beatQuestArmCarry(st.members[0]); ok('95%以上なら続く効果が1ラウンド長い・次の戦いへは1つだけ残り1ラウンドで持ち越す', st.members[0].ab.atkUp.t === 4 && Object.keys(c).length === 1 && c.atkUp.t === 1);
  use(st, 0, 'baton', 0.3); ok('弱いかけ直しで、よい効果が消えない', near(st.members[0].ab.atkUp.v, 0.225)); }
ok('倒した後に、敵へ弱体を足さない', (() => { const st = mk(); st.foe.hp = 0; use(st, 0, 'axe'); return !st.foe.ad; })());
ok('倍率の上限は4', (() => { const st = mk(); ['baton', 'fan', 'bell', 'axe'].forEach((f) => use(st, 0, f, 1, 0, { rarity: 'L', dup: 5 })); return Z.beatQuestArmHit(st, 0, t('katana')).mul <= 4; })());

// 3. 保存の形
const w = (uid, form = 'sword', o = {}) => ({ uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0, ...o });
for (const bad of [null, undefined, 0, '', [], 'x', { items: 1 }, { items: [null, 3, 'a', []] }]) if (!same(Z.beatQuestNormalizeArms(bad).items, [])) ok(`壊れた値で落ちない ${JSON.stringify(bad)}`, false);
{ const a = Z.beatQuestNormalizeArms({ items: [w('a', 'axe', { tier: 99, plus: 9999, dup: -4, lock: 'x' }), w('a'), w('b', '未来の武器', { zzz: 1 }), w('c', 'constructor'), w('d', 'bow', { rarity: 'toString' }), w('e', 'fan', { plus: '5', dup: NaN })] });
  ok('壊れた数は範囲の中へ・同じ uid は1本・知らない武器は使わない', same(a.items.map((x) => x.uid), ['a', 'e']) && a.items[0].dup === 0 && a.items[0].tier <= 14 && !a.items[0].lock && a.items[1].plus === 0);
  const s = Z.beatQuestArmsForSave(a); ok('知らない武器は捨てずに書き戻す(何度読み書きしても同じ)', s.items.some((x) => x.zzz === 1) && same(Z.beatQuestArmsForSave(Z.beatQuestNormalizeArms(s)), s));
  const many = Z.beatQuestNormalizeArms({ items: Array.from({ length: 130 }, (_, i) => w(`m${i}`)) }); ok('袋の上限を超えた分も捨てない', many.items.length === Z.BEAT_QUEST_WEAPON_BAG_MAX && Z.beatQuestArmsForSave(many).items.length === 130); }
const arms = Z.beatQuestNormalizeArms({ items: [w('a'), w('b', 'bow'), w('c', 'axe'), w('d', 'axe', { rarity: 'R', dup: 1 }), w('e', 'axe', { lock: true })] });
{ const d = Z.beatQuestNormalizeArmWield({ p: ['a', 'a', 'x', 'b', 'c'], q: ['b', null, 'c'], r: 'a', s: [1, {}] }, arms); ok('1体4枠・同じ1本を2か所で持たない・無い武器は空き', same(d, { p: ['a', null, null, 'b'], q: [null, null, 'c', null] }));
  let v = Z.beatQuestArmEquip({}, arms, 'p', 0, 'a'); v = Z.beatQuestArmEquip(v, arms, 'q', 2, 'a'); ok('持ち替えると、前の持ち主から外れる', same(v, { q: [null, null, 'a', null] })); ok('外せる・無い武器や枠の外は何も変えない', same(Z.beatQuestArmEquip(v, arms, 'q', 2, null), {}) && Z.beatQuestArmEquip(v, arms, 'q', 4, 'b') === v && Z.beatQuestArmEquip(v, arms, 'q', 1, 'zz') === v);
  ok('閉じた枠の武器は使えないが、持ち方には残る', Z.beatQuestArmsOf(v, arms, 'q', 1).length === 0 && Z.beatQuestArmsOf(v, arms, 'q', 4).length === 1 && Z.beatQuestArmsOf(v, arms, 'toString').length === 0); }
ok('枠は 第1・4・6・8話で開く', same([1, 3, 4, 5, 6, 7, 8, 120].map(Z.beatQuestArmSlotsAt), [1, 1, 2, 2, 3, 3, 4, 4]));
{ const m = Z.beatQuestArmMerge(arms, {}, 'c', 'd'); ok('重ねる: レア度が高い材料は2本ぶん + 材料が重ねていた分・材料だけが消える', m.ok && m.add === 3 && m.arms.items.length === arms.items.length - 1 && m.arms.items.find((x) => x.uid === 'c').dup === 3 && Z.beatQuestArmStar(m.arms.items.find((x) => x.uid === 'c')) === 3);
  ok('重ねる: 種類がちがう・鍵つき・だれかが持っている・自分自身 は断り、何も変えない', [Z.beatQuestArmMerge(arms, {}, 'c', 'a'), Z.beatQuestArmMerge(arms, {}, 'c', 'e'), Z.beatQuestArmMerge(arms, { p: ['d', null, null, null] }, 'c', 'd'), Z.beatQuestArmMerge(arms, {}, 'c', 'c')].every((x) => !x.ok && x.arms === arms));
  const b = Z.beatQuestArmBreak(arms, {}, 'd'); ok('分解: かけらになる。鍵つき・持っている武器は断る', b.ok && b.shards === 16 && b.arms.items.length === 4 && !Z.beatQuestArmBreak(arms, {}, 'e').ok && !Z.beatQuestArmBreak(arms, { p: [null, 'a', null, null] }, 'a').ok); }
ok('新しいキーは _v3・前の _v2 のキーに触れない', Z.BEAT_QUEST_ARMS_KEY.endsWith('_v3') && Z.BEAT_QUEST_ARM_WIELD_KEY.endsWith('_v3') && !/mh_\w+_v[12]\b|BEAT_QUEST_(WEAPONS|WIELD|WIELD_SUB)_KEY/.test(src));

console.log(ng ? `\nNG ${ng} 件` : '\n全部 OK'); process.exit(ng ? 1 : 0);
