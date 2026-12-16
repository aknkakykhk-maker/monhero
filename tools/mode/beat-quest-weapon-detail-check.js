#!/usr/bin/env node
// ビートクエストの武器の詳しい窓(社長 12/16・台帳 r1216-001 追記2)の中身を確かめる。
//   node tools/mode/beat-quest-weapon-detail-check.js
// 本体の部品 39-beat-quest-turn.jsx・39-beat-quest-weapon.jsx を読み込んで、30種 × 20形 × レア度4つ × 段で作った武器を全部回す。本物の保存には触れない。
// 見張る事: 技の枠はいつも5つ(通常・固有・形の技・添えの技・伝説の技の順)・無い枠はレア度どおりで「使えるレア度」が付く・
//   開いた枠は名前と効き目の説明が空でない・説明は表(BEAT_QUEST_TECH_FX・BEAT_QUEST_SUPPORT)から作った字で、戦いの効果の並びと同じ数・
//   熟練の棒は「次の段まで」が 20 × 段・上限で止まる・字はプレイヤーの言葉(更新履歴と同じ決まり player-words-check)・敵の数字や中の名前が出ない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { PLAYER_WORD_RULES } = require(path.join(ROOT, 'tools', 'changelog', 'player-words-check.js'));
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const P = 'monster-hero/src/parts/';
const ctx = { console };
vm.createContext(ctx);
const ally = read('monster-hero/data/ally-monsters.js');
const imgNames = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
vm.runInContext(`${imgNames.map((n) => `var ${n} = '${n}';`).join('\n')}\n${ally}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}
this.Z = { BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_RARITY, BEAT_QUEST_WEAPON_SLOTS, BEAT_QUEST_WEAPON_SLOT_NAME, BEAT_QUEST_TECH_FX, BEAT_QUEST_SUPPORT,
  beatQuestWeaponSpecies, beatQuestWeaponFormsOf, beatQuestWeaponTierMax, beatQuestWeaponMake, beatQuestWeaponDetailSlots, beatQuestWeaponTechText, beatQuestWeaponSlotOpenRarity,
  beatQuestWeaponSupportShort, beatQuestTechEffects, beatQuestSupportOf, beatQuestMasteryNeed, beatQuestWeaponCapStage, beatQuestWeaponLeanText, beatQuestWeaponSubName };`, ctx);
const Z = ctx.Z;
const RAR = ['N', 'U', 'R', 'L'];

// 1. 枠の並びと、無い枠のレア度
ok('枠は通常・固有・形の技・添えの技・伝説の技の5つ', JSON.stringify([...Z.BEAT_QUEST_WEAPON_SLOTS].map((s) => Z.BEAT_QUEST_WEAPON_SLOT_NAME[s])) === JSON.stringify(['通常', '固有', '形の技', '添えの技', '伝説の技']));
ok('枠が使えるレア度: 通常・固有 ふつう / 形の技 レア / 添えの技 エピック / 伝説の技 伝説', ['n', 'u', 'f', 'x', 'L'].map(Z.beatQuestWeaponSlotOpenRarity).join('') === 'NNURL');
// 2. 支えるわざの短い字は BEAT_QUEST_SUPPORT の数字
{ const S = Z.BEAT_QUEST_SUPPORT;
  ok('支えるわざの字は表の数字(回復・ガッツ・応援・守り・鈴・追い風)', Z.beatQuestWeaponSupportShort('heal') === `回復${Math.round(S.heal * 100)}%` && Z.beatQuestWeaponSupportShort('guts') === `ガッツ+${S.guts}`
    && Z.beatQuestWeaponSupportShort('cheer').includes(`${Math.round(S.cheer * 100)}%`) && Z.beatQuestWeaponSupportShort('guard').includes(`×${1 + S.guard}`)
    && Z.beatQuestWeaponSupportShort('mend') === `回復${Math.round(S.mend.heal * 100)}%・ガッツ+${S.mend.guts}` && Z.beatQuestWeaponSupportShort('wind') === `素早さ+${S.wind}` && Z.beatQuestWeaponSupportShort('') === ''); }

// 3. 30種 × 持てる形 × 20形ぜんぶ × レア度 × 段: 窓の枠
const SP = Z.beatQuestWeaponSpecies();
ok('武器を持てる子は30種', SP.length === 30, SP.length);
const bad = { count: [], shut: [], empty: [], fxN: [], bar: [] }; let n = 0; const texts = new Set();
for (const sp of SP) for (const f of Z.BEAT_QUEST_WEAPON_FORMS) for (const rarity of RAR) for (let tier = 1; tier <= Z.beatQuestWeaponTierMax(f.id); tier++) {
  const w = Z.beatQuestWeaponMake({ uid: 'c', sp, form: f.id, rarity, tier }, () => 0.5); if (!w) { bad.count.push(`${sp}/${f.id}/${rarity}/${tier} 作れない`); continue; }
  const list = Z.beatQuestWeaponDetailSlots(w); n++;
  const at = `${sp}/${f.id}/${rarity}/${tier}`;
  if (list.length !== 5 || list.map((x) => x.slot).join('') !== 'nufxL') bad.count.push(at);
  for (const x of list) {
    const want = Z.BEAT_QUEST_WEAPON_RARITY[rarity].slots.includes(x.slot);
    if (x.open !== want) bad.shut.push(`${at} ${x.slot}`);
    if (!x.open) { if (x.rarity !== Z.beatQuestWeaponSlotOpenRarity(x.slot)) bad.shut.push(`${at} ${x.slot} のレア度`); continue; }
    if (!x.tech.name || !x.text) bad.empty.push(`${at} ${x.slot}`);
    // 説明の数 = 支え(あれば1)+ 戦いで付く効果の数。効果の名前がそのまま入っている(手で書いた字でない)
    const fx = Z.beatQuestTechEffects(x.tech, { sp });
    const parts = x.text.split('・').filter((p) => !/^ガッツ\+\d+$/.test(p) || !x.text.startsWith('回復')); // 鈴の「回復・ガッツ」は1つの支え
    const sup = Z.beatQuestSupportOf(x.tech) ? 1 : 0;
    if (parts.length !== sup + fx.length || !fx.every((e) => x.text.includes(e.name))) bad.fxN.push(`${at} ${x.slot} ${x.text}`);
    if (x.top ? x.need !== 0 : (x.need !== Z.beatQuestMasteryNeed(x.role ? x.grown + 1 : x.grown) || x.mastery >= x.need) || x.cap !== Z.beatQuestWeaponCapStage(w, x.slot)) bad.bar.push(`${at} ${x.slot}`);
    texts.add(x.text); texts.add(x.tech.name);
  }
  texts.add(Z.beatQuestWeaponLeanText(f.id)); texts.add(Z.beatQuestWeaponSubName(w));
}
ok('窓を作った武器の数(30種 × 20形 × レア度4つ × 段)', n === 30 * 20 * 4 * Z.BEAT_QUEST_WEAPON_FORMS.reduce((a, f) => a + Z.beatQuestWeaponTierMax(f.id), 0) / 20, n);
ok('技の枠はいつも5つ・決まった順', !bad.count.length, bad.count.slice(0, 4).join(' / '));
ok('開いている枠はレア度どおり・無い枠は使えるレア度が付く', !bad.shut.length, bad.shut.slice(0, 4).join(' / '));
ok('開いた枠はわざの名前と効き目の説明がある', !bad.empty.length, bad.empty.slice(0, 4).join(' / '));
ok('効き目の説明は支え + 戦いで付く効果の数で、効果の名前が表のまま', !bad.fxN.length, bad.fxN.slice(0, 4).join(' / '));
ok('熟練の棒: 次の段まで 20 × 段(役目のわざは熟練の段 + 1)・上限で止まる', !bad.bar.length, bad.bar.slice(0, 4).join(' / '));
// 4. 熟練がたまった形: 棒の数字と上限
{ const w = Z.beatQuestWeaponMake({ uid: 'm', sp: 'Mocchi', form: 'greatsword', rarity: 'R', tier: 4 }, () => 0.5);
  w.techs = w.techs.map((t) => (t.slot === 'n' ? { ...t, mastery: 33 } : t.slot === 'f' ? { ...t, lv: 5, mastery: 7 } : t));
  const l = Z.beatQuestWeaponDetailSlots(w), nn = l.find((x) => x.slot === 'n'), ff = l.find((x) => x.slot === 'f');
  ok('たまった熟練が棒に出る(通常 33/段×20)', nn.mastery === 33 && nn.need === 20 * nn.grown, `${nn.mastery}/${nn.need}`);
  ok('上限の形の技は棒を止める(熟練5)', ff.top && ff.need === 0 && ff.mastery === 0 && ff.lv === 5); }
// 5. 字はプレイヤーの言葉
const all = [...texts];
for (const [label, re] of PLAYER_WORD_RULES) { const hit = all.filter((t) => re.test(t)); ok(`窓の字に${label}が出ない`, !hit.length, hit.slice(0, 4).join(' / ')); }
{ const odd = all.filter((t) => /undefined|NaN|null|\[object|\bfx\b|wq:|slot|role/.test(t)); ok('窓の字に中の名前・壊れた数字が出ない', !odd.length, odd.slice(0, 4).join(' / ')); }
{ const foe = all.filter((t) => /敵の(体力|ライフ|攻撃力|防御力)\s*\d|敵.{0,6}\d{3,}/.test(t)); ok('窓の字に敵の数字が出ない', !foe.length, foe.slice(0, 4).join(' / ')); }

console.log(ng ? `\nNG ${ng} 件` : '\nすべてOK');
process.exit(ng ? 1 : 0);
