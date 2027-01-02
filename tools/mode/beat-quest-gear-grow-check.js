#!/usr/bin/env node
// 武器・防具・アクセの強化と装備ランクの伸び(社長 r1226-916・924〜931・B案)を、本体の計算で確かめる。保存・通信なし
//   1段ごとに数字が必ず増える / 形ごとの特徴 / ふつうⅣ は刻印つきのレアⅠ 以上 / 前より弱くなる隊が無い / 点を競う所(今週のボス・ビートアタック)は前の数のまま
'use strict';
const J = require('./beat-quest-measure').measurePort({ journey: true }), Q = require('./beat-quest-measure').Q;
let ng = 0; const ok = (name, bad) => { const l = Array.isArray(bad) ? bad : bad ? [] : ['ちがう']; console.log(`${l.length ? 'NG' : 'OK'} ${name}${l.length ? ` — ${l.length}件: ${l.slice(0, 5).join(' / ')}` : ''}`); if (l.length) ng++; };
const arm = (form, o = {}) => ({ form, rarity: 'N', tier: 1, plus: 0, ...o }), stat = J.beatQuestArmStatOf, FORMS = Object.keys(Q.BEAT_QUEST_ARM_ROLES), top = (o, ks) => Math.max(...ks.map((k) => o[k] || 0));
const gear = (base, o = {}) => ({ uid: o.armorTier ? 'bqa-x' : 'x', from: 'quest', base, rarity: 'N', plus: 0, ...o }), fx = J.beatQuestItemFx, BASES = J.BEAT_QUEST_ARMOR_BASE_IDS;
const stops = (at, max) => { for (let p = 1; p <= max; p++) if (!(at(p) > at(p - 1))) return p; return 0; };
ok('武器24種: どのレア度・装備ランクでも、いちばん大きい能力が +10 まで1段ごとに増える', [FORMS.length === 24 ? [] : ['24種でない'], ...FORMS.flatMap((f) => [...'NURL'].flatMap((rarity) => [1, 2, 4, 9, 14].map((tier) => { const p = stops((plus) => top(stat(arm(f, { rarity, tier, plus })), ['atk', 'hp', 'def']), 10); return p ? [`${f} ${rarity}${tier} +${p}`] : []; })))].flat());
ok('防具・アクセ: どの装備ランクでも、いちばん大きい数字が上限まで1段ごとに増える', BASES.flatMap((base) => [1, 2, 4, 9, 14].flatMap((armorTier) => { const p = stops((plus) => top(fx(gear(base, { armorTier, plus })), ['atkFlat', 'hpFlat', 'defFlat']), 8 + 2 * armorTier); return p ? [`${base} ${armorTier} +${p}`] : []; })));
{ const g = (f) => { const a = stat(arm(f)), b = stat(arm(f, { plus: 10 })); return { atk: b.atk - a.atk, hp: b.hp - a.hp, def: b.def - a.def, spd: b.spd - a.spd }; };
  ok('形の特徴: 大剣・斧・杖は攻撃がいちばん伸びる・鈴と旗と笛とタクトはライフ・鏡は防御・大槌と手甲はライフと防御・短剣は素早さ', FORMS.every((f) => f === 'greatsword' || g('greatsword').atk > g(f).atk) && ['axe', 'staff'].every((f) => g(f).atk >= 40) && ['bell', 'flag', 'flute', 'baton'].every((f) => g(f).hp >= 50 && g(f).hp > 3 * g(f).atk) && g('mirror').def > 2 * g('mirror').atk && ['hammer', 'gauntlet'].every((f) => g(f).hp >= 30 && g(f).def >= 20) && g('dagger').spd === 4 && ['claw', 'knuckle'].every((f) => g(f).spd === 2) && FORMS.every((f) => ['dagger', 'claw', 'knuckle'].includes(f) || g(f).spd === 0)); }
// 1体に付けた時の総合力
const member = (arms, items = [], sp = 'Tiger', lv = 5) => { let exp = 0; for (let l = 1; l < lv; l++) exp += J.beatQuestExpToNext(l); const m = { sp, exp }, key = J.beatQuestMemberKey(m), box = J.beatQuestNormalizeArms({ items: arms.map((w, i) => ({ uid: `a${i}`, dup: 0, ...w })) }), own = items.map((x, i) => ({ ...x, uid: `bqa-${i}` })), chest = own.find((x) => J.beatQuestStoryEquipKind(x) === 'armor');
  return J.beatQuestTurnStart({ party: { members: [m], bank: {}, techs: {} }, boss: J.beatQuestStoryBossOf(1), tier: 2, progression: true, equip: { gear: { items: [] }, loadout: {}, arms: box, armWield: { [key]: [0, 1, 2, 3].map((i) => (arms[i] ? `a${i}` : null)) }, armSlots: 4, common: { gear: { items: own }, loadout: { quest: {} } }, storyEquip: { members: { [key]: { armor: chest ? chest.uid : null, acc: own.filter((x) => x !== chest).map((x) => x.uid) } } } } }).members[0]; };
const F = (...a) => J.beatQuestForceOf(member(...a)), W = [arm('greatsword', { plus: 3 }), arm('bell', { plus: 3 })], mark = { U: [{ id: 'atk', v: 14 }], R: [{ id: 'atk', v: 18 }, { id: 'hp', v: 21 }], L: [{ id: 'atk', v: 21 }, { id: 'hp', v: 25 }, { id: 'guard', v: 13 }] };
const kinds = ['kiki', 'plain_sword', 'plain_charm', 'combo_gauntlet', 'wood_shield', 'heavy_shield', 'leather_vest'], id = (k, r) => (k === 'kiki' ? `kiki_ribbon_${r.toLowerCase()}` : k), one = (k, r, t, plus = 0) => F(W, [gear(id(k, r), { armorTier: t, rarity: r, plus, insc: mark[r] || [] })]);
ok('ふつうのランクⅣは、同じ品のレアⅠ(刻印1つ)より強い', kinds.filter((k) => !(one(k, 'N', 4) > one(k, 'U', 1))));
ok('同じ装備ランクなら、レア度の高い方が強い', kinds.flatMap((k) => [1, 4, 9, 14].filter((t) => !(one(k, 'N', t) < one(k, 'U', t) && one(k, 'U', t) < one(k, 'R', t) && one(k, 'R', t) < one(k, 'L', t))).map((t) => `${k} ${t}`)));
ok('ふつうⅣを+10にすると、総合力が4.5%以上増える', kinds.filter((k) => !(one(k, 'N', 4, 10) - one(k, 'N', 4) >= F(W) * 0.045)).map((k) => `${k} ${one(k, 'N', 4, 10) - one(k, 'N', 4)}`));
ok('割合と刻印の上乗せは、伝説ⅩⅣを4つそろえても攻めの上限に当たらない', (() => { const m = member(W, ['stone_pendant', 'kiki_ribbon_l', 'plain_sword', 'drum_stick'].map((b) => gear(b, { armorTier: 14, rarity: 'L', plus: 10, insc: [{ id: 'atk', v: 25 }, { id: 'hp', v: 30 }, { id: 'guard', v: 15 }] }))); return m.fx.atk < J.beatQuestGearAtkMul({ atk: 9, guardUp: m.fx.guardUp }) - 1; })());
// 点を競う所は前の数のまま。前の本体(2027-01-02 の dff2f062)で出した数
{ const crypto = require('crypto'), out = [];
  for (const base of Object.keys(J.BEAT_QUEST_GEAR_BY_ID)) for (const tier of [0, 1, 2, 4, 7, 14]) for (const plus of [0, 3, 10, 14]) for (const star of [1, 3]) for (const rarity of ['N', 'L']) {
    const x = { uid: tier ? 'bqa-x' : 'x', from: 'quest', base, plus, star, insc: [{ id: 'atk', v: 20 }, { id: 'outer', v: 11 }], ...(tier ? { armorTier: tier, rarity } : {}) }, m = { sp: 'Tiger', exp: 500 };
    out.push(JSON.stringify(Object.entries(J.beatQuestTurnStart({ party: { members: [m], bank: {}, techs: {} }, boss: J.beatQuestStoryBossOf(1), tier: 2, equip: { weekly: true, gear: { items: [x] }, loadout: {}, common: { gear: { items: [x] }, loadout: { quest: { [J.beatQuestMemberKey(m)]: { [J.beatGearSlotOf(x)]: x.uid } } } } } }).members[0].fx || {}).sort()));
  }
  ok('今週のボス: 防具・アクセの効き目が、見直しの前と1つも変わらない(3,072通り)', out.length === 3072 && crypto.createHash('sha256').update(out.join('\n')).digest('hex').startsWith('85a461f09ea60933')); }
{ const old = { greatsword: [26, 0, 0, -4], bell: [10, 28, 0, 0], cannon: [10, 0, 0, -4], gauntlet: [14, 20, 10, -4] };
  ok('ビートアタック: 武器の能力は前の元の数と1段3%のまま', Object.entries(old).filter(([f, r]) => { const s = stat({ ...arm(f, { plus: 10, tier: 3, rarity: 'R' }), week: true }), up = 1 + .5 + .3 + .3; return !(s.atk === Math.round(r[0] * up) && s.hp === Math.round(r[1] * up) && s.def === Math.round(r[2] * up) && s.spd === r[3]); }).map(([f]) => f)); }
console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
