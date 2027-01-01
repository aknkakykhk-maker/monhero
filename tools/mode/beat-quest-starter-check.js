#!/usr/bin/env node
// ビートクエストの最初の相棒(社長 12/14「1体選んで仲間が増える」→「相棒だけ自由・仲間は物語」・第2版OK)を確かめる。
//   node tools/mode/beat-quest-starter-check.js
// 本体の部品 39-beat-quest-starter.jsx の計算の所(画面の前まで)を読み込んで回す。本物の保存・Supabase には触れない。
// 見張る事: 選べる子は武器を持てる30種 / 第2話・第3話の仲間の決まり(どの相棒でも3体の属性が全部違う・同じ種族が2体にならない) /
//   保存の形の正規化 / 3体そろうまでの隊と敵の倍率 / 台本の出し分け / デバッグの「セーブを消す」の一覧(消すキー・消さないキー)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const P = 'monster-hero/src/parts/';
const starterSrc = read(P + '39-beat-quest-starter.jsx');
const pure = starterSrc.slice(0, starterSrc.indexOf('// ── 相棒を選ぶ画面'));
const resetSrc = starterSrc.slice(starterSrc.indexOf('// ── 試す人だけの「最初からやり直す」'));
const keysM = /const BEAT_QUEST_RESET_KEYS = Object\.freeze\(\[([\s\S]*?)\]\);/.exec(resetSrc);
const RESET = keysM ? [...keysM[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
const ctx = { console };
vm.createContext(ctx);
const ally = read('monster-hero/data/ally-monsters.js');
const imgNames = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const TYPES = read(P + '32-tactics-units.jsx'), typeSrc = TYPES.slice(TYPES.indexOf('const MONSTER_TYPES = {'), TYPES.indexOf('\n};', TYPES.indexOf('const monsterTypeOf = (monId) => {')) + 3); // 防御は「型」で変わるので、画面と同じ表を読む
vm.runInContext(`${imgNames.map((n) => `var ${n} = '${n}';`).join('\n')}\n${ally}\n${typeSrc}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}\n${read(P + '39-beat-quest.jsx')}\n${/^const beatQuestExpAtLv = .*$/m.exec(read(P + '39-beat-quest-auto.jsx'))[0]}\n${pure}
${/^const beatQuestStarterJoinSave = [\s\S]*?^\}\);$/m.exec(read(P + '80-screen-rhythm-quest.jsx'))[0]}
var STORE_NOW = null; var BEAT_QUEST_STORE = { update: (f) => { const p = f(STORE_NOW); if (p) STORE_NOW = { ...STORE_NOW, ...p }; return !!p; } }, beatQuestLookAskMark = (p) => p;
this.J = { save: beatQuestStarterJoinSave, set: (s) => { STORE_NOW = s; }, get: () => STORE_NOW, at: beatQuestExpAtLv, lv: (x) => beatQuestLevelOf(x).lv };
this.Z = { BEAT_QUEST_STARTER_KEY, BEAT_QUEST_STARTER_MATES, BEAT_QUEST_FEW_MUL, BEAT_QUEST_SPECIES, beatQuestStarterChoices, beatQuestStarterMatesOf, beatQuestNormalizeStarter, beatQuestStarterLocked,
  beatQuestStarterJoinFor, beatQuestFieldParty, beatQuestStarterParty, beatQuestStarterLineOk, beatQuestStarterFill, beatQuestTurnStart, beatQuestNormalizeParty, beatQuestWeaponSpecies, BEAT_QUEST_STARTER_TRAIT, BEAT_QUEST_STARTER_TRAIT_MORE, beatQuestStatsAt };`, ctx);
const Z = ctx.Z;
const elOf = (sp) => Z.BEAT_QUEST_SPECIES[sp].el;

// 1. 選べる子
const C = Z.beatQuestStarterChoices();
ok('選べる子は武器を持てる31種(2026-12-19 フロリエルを足した)', C.length === 31 && same([...C].sort(), [...Z.beatQuestWeaponSpecies()].filter((sp) => Z.BEAT_QUEST_SPECIES[sp]).sort()), C.length);
ok('ジャック(武器が無い)は選べない', !C.includes('Jack'));
ok('新しいキーの名前', Z.BEAT_QUEST_STARTER_KEY === 'mh_beat_quest_open_starter_v2');

{ const S = Z.BEAT_QUEST_SPECIES, T = Z.BEAT_QUEST_STARTER_TRAIT, top = (k) => ['Mocchi', 'Tiger', 'Suezo'].sort((x, y) => S[y][k] - S[x][k])[0];
  ok('選ぶ画面の1行の特徴が、強さの並びと合う', same(Object.keys(T).sort(), ['Mocchi', 'Suezo', 'Tiger']) && top('hp') === 'Mocchi' && /ライフ/.test(T.Mocchi) && top('atk') === 'Tiger' && top('spd') === 'Tiger' && /攻撃が強く.*速い/.test(T.Tiger)); }
// 28体の1行。「高い・速い・遅い・低い」は、31体の中の順位と合う事
{ const S = Z.BEAT_QUEST_SPECIES, T = Z.BEAT_QUEST_STARTER_TRAIT_MORE, A = Z.beatQuestStarterChoices(), G = Object.fromEntries(A.map((x) => [x, Z.beatQuestStatsAt(x, 1)])), v = (x, k) => G[x][k], at = (x, k) => 1 + A.filter((y) => v(y, k) > v(x, k)).length;
  const R = [[/最も速/, 'spd', 1, 1], [/^速く/, 'spd', 1, 10], [/速さもある/, 'spd', 1, 10], [/動きは遅い/, 'spd', 25, 31], [/攻撃が最も高/, 'atk', 1, 1], [/^攻撃[がも]/, 'atk', 1, 9], [/攻撃も高/, 'atk', 1, 9], [/ライフと攻撃が高/, 'atk', 1, 9], [/最も打たれ強/, 'hp', 1, 1], [/最も打たれ強/, 'def', 1, 1], [/ライフ[がとも].*高/, 'hp', 1, 8], [/防御[がも](最も)?高/, 'def', 1, 6], [/防御は低い/, 'def', 28, 31], [/倒れやすい/, 'hp', 24, 31]];
  const bad = Object.entries(T).flatMap(([x, t]) => [...(!S[x] ? [`${x} 知らない`] : []), ...([...t].length > 18 ? [`${x} 長い`] : []), ...R.filter(([re, k, a, b]) => re.test(t) && (at(x, k) < a || at(x, k) > b)).map(([re, k]) => `${x}「${t}」 ${k}は${at(x, k)}位`)]);
  ok('28体の1行の特徴が全員分あり、強さの順位と合う', A.every((x) => T[x] || Z.BEAT_QUEST_STARTER_TRAIT[x]) && Object.keys(T).length === 28 && !bad.length && A.every((x) => ['atk', 'def', 'hp', 'spd'].every((k) => Number.isFinite(v(x, k)))), bad.join(' / ') || JSON.stringify(G.Golem)); }

// 2. 第2話・第3話の仲間(推しの表 DRAFT.md ②)
ok('火の相棒 → ライガー・スエゾー', same(Z.beatQuestStarterMatesOf('Eiki'), ['Tiger', 'Suezo']));
ok('水の相棒 → スエゾー・モッチー', same(Z.beatQuestStarterMatesOf('Undine'), ['Suezo', 'Mocchi']));
ok('風の相棒 → ライガー・モッチー', same(Z.beatQuestStarterMatesOf('Mia'), ['Tiger', 'Mocchi']));
ok('土・光・闇の相棒 → ライガー・スエゾー', ['Golem', 'Pandora', 'Zan'].every((sp) => same(Z.beatQuestStarterMatesOf(sp), ['Tiger', 'Suezo'])));
ok('相棒が中庭の3体のどれか → 残りの2体', same(Z.beatQuestStarterMatesOf('Tiger'), ['Suezo', 'Mocchi']) && same(Z.beatQuestStarterMatesOf('Suezo'), ['Tiger', 'Mocchi']) && same(Z.beatQuestStarterMatesOf('Mocchi'), ['Tiger', 'Suezo']));
{ const bad = C.filter((sp) => { const m = Z.beatQuestStarterMatesOf(sp), all = [sp, ...m]; return m.length !== 2 || new Set(all).size !== 3 || new Set(all.map(elOf)).size !== 3; });
  ok('30種どれを選んでも、3体は別の種族で属性も全部違う', !bad.length, bad.join(' ')); }

// 3. 保存の形
ok('無い・壊れている → null(第1話の相棒選びから)', [null, undefined, 1, 'x', [], {}, { v: 2, pick: 'Mocchi' }, { v: 1 }, { v: 1, pick: 3 }].every((x) => Z.beatQuestNormalizeStarter(x) === null));
ok('選べない子 → null', Z.beatQuestNormalizeStarter({ v: 1, pick: 'Jack' }) === null && Z.beatQuestNormalizeStarter({ v: 1, pick: 'Nope' }) === null);
ok('仲間は決まった並びの先からだけ(途中が抜けた形・知らない子は捨てる)', same(Z.beatQuestNormalizeStarter({ v: 1, pick: 'Eiki', joined: ['Suezo', 'x', 3] }), { v: 1, pick: 'Eiki', joined: [] })
  && same(Z.beatQuestNormalizeStarter({ v: 1, pick: 'Eiki', joined: ['Suezo', 'Tiger', 'Tiger'] }), { v: 1, pick: 'Eiki', joined: ['Tiger', 'Suezo'] }));
ok('joined が配列でなくても読める', same(Z.beatQuestNormalizeStarter({ v: 1, pick: 'Mia', joined: 'Tiger' }), { v: 1, pick: 'Mia', joined: [] }));

// 4. 入る時と、3体そろうまで
const s0 = { v: 1, pick: 'Eiki', joined: [] }, s1 = { v: 1, pick: 'Eiki', joined: ['Tiger'] }, s2 = { v: 1, pick: 'Eiki', joined: ['Tiger', 'Suezo'] };
ok('選ぶ前・3体そろった後は閉じない / 選んだ後〜そろうまでは閉じる', !Z.beatQuestStarterLocked(null) && Z.beatQuestStarterLocked(s0) && Z.beatQuestStarterLocked(s1) && !Z.beatQuestStarterLocked(s2));
ok('第1話は誰も入らない・第2話も入らない・第3話で1体目・第5話で2体目', [1, 2].every((no) => same(Z.beatQuestStarterJoinFor(s0, no), [])) && [3, 4].every((no) => same(Z.beatQuestStarterJoinFor(s0, no), ['Tiger']) && same(Z.beatQuestStarterJoinFor(s1, no), [])) && same(Z.beatQuestStarterJoinFor(s1, 5), ['Suezo']));
ok('前の決まり(第2話・第3話)で先に入った仲間は、どの話でも減らない・入れ直さない', [1, 2, 3, 4, 5, 10].every((no) => same(Z.beatQuestStarterJoinFor(s2, no), [])) && [1, 2, 3, 4].every((no) => same(Z.beatQuestStarterJoinFor(s1, no), [])) && same(Z.beatQuestNormalizeStarter(s2), s2));
ok('先の話から始めた時はまとめて入る・そろった後は入らない', same(Z.beatQuestStarterJoinFor(s0, 7), ['Tiger', 'Suezo']) && same(Z.beatQuestStarterJoinFor(s2, 9), []) && same(Z.beatQuestStarterJoinFor(null, 3), []));
const party0 = Z.beatQuestNormalizeParty({ members: [{ sp: 'Mocchi', exp: 50 }, { sp: 'Tiger' }, { sp: 'Pixie' }], bank: { Eiki: 120, Tiger: 30 } });
const party = Z.beatQuestStarterParty(party0, 'Eiki');
ok('相棒を選んだ隊: 左が相棒・中と右が仲間・経験値はしまい場所から', same(party.members.map((m) => m.sp), ['Eiki', 'Tiger', 'Suezo']) && party.members[0].exp === 120 && party.members[1].exp === 30 && party.members[2].exp === 0);
ok('しまい場所(ほかの子の経験値)は消さない', party.bank && party.bank.Mocchi === 50 && party.bank.Eiki === 120);
// 仲間が入る時の Lv(社長 r1226-362・相棒より1つ低い)
{ const J = ctx.J, join = (pickExp, bank, list, st = s0) => { J.set({ starter: st, party: Z.beatQuestStarterParty(Z.beatQuestNormalizeParty({ members: [], bank: { Eiki: pickExp, ...bank } }), 'Eiki') }); J.save(list); return J.get(); }, exp = (s, sp) => s.party.members.find((m) => m.sp === sp).exp;
  const a = join(J.at(6) + 7, {}, ['Tiger']); ok('仲間は相棒より1つ低い Lv の、始まりの経験値で入る(まだ入っていない2体目は変わらない)', J.lv(exp(a, 'Tiger')) === 5 && exp(a, 'Tiger') === J.at(5) && a.party.bank.Tiger === J.at(5) && exp(a, 'Suezo') === 0 && exp(a, 'Eiki') === J.at(6) + 7);
  const b = join(0, {}, ['Tiger', 'Suezo']); ok('Lv.1 の相棒なら、仲間も Lv.1', exp(b, 'Tiger') === 0 && exp(b, 'Suezo') === 0 && b.starter.joined.length === 2);
  const c = join(J.at(4), { Tiger: J.at(9) + 3, Mocchi: 50 }, ['Tiger', 'Suezo']); ok('育てた仲間の経験値は減らない・まとめて入る時も同じ計算・ほかの経験値は消えない', exp(c, 'Tiger') === J.at(9) + 3 && exp(c, 'Suezo') === J.at(3) && c.party.bank.Mocchi === 50);
  J.set({ ...a, party: { ...a.party, members: a.party.members.map((m) => (m.sp === 'Eiki' ? { ...m, exp: J.at(12) } : m)) } }); J.save(['Tiger']); ok('もう入っている仲間は、2回目の保存でも、相棒が育った後でも変わらない', exp(J.get(), 'Tiger') === J.at(5) && J.get().party.bank.Tiger === J.at(5)); }
const f0 = Z.beatQuestFieldParty(party, s0), f1 = Z.beatQuestFieldParty(party, s1), f2 = Z.beatQuestFieldParty(party, s2);
ok('戦いに出る隊: 相棒だけ → 2体 → 3体(そろったら隊そのまま)', same(f0.members.map((m) => m.sp), ['Eiki']) && same(f1.members.map((m) => m.sp), ['Eiki', 'Tiger']) && f2 === party && Z.beatQuestFieldParty(party, null) === party);
{ const boss = { id: 'tb', sp: 'Golem', name: 'ゴーレム', hp: 3000, atk: 1, speed: 1, kind: 'minion' }, eq = { gear: { items: [] }, loadout: {} };
  const a = Z.beatQuestTurnStart({ party: f0, boss, tier: 2, equip: eq }).foe, b = Z.beatQuestTurnStart({ party: f1, boss, tier: 2, equip: eq }).foe, c = Z.beatQuestTurnStart({ party: f2, boss, tier: 2, equip: eq }).foe;
  const r = (x, y) => Math.round((x / y) * 100) / 100;
  ok('敵の体力: 1体 ×0.45・2体 ×0.7・3体 そのまま', r(a.hpMax, c.hpMax) === 0.45 && r(b.hpMax, c.hpMax) === 0.7, `${a.hpMax}/${b.hpMax}/${c.hpMax}`);
  ok('敵の攻撃(ちから・かしこさ)も同じ倍率', Math.abs(a.pow / c.pow - 0.45) < 0.02 && Math.abs(b.wise / c.wise - 0.7) < 0.02, `${a.pow}/${c.pow}`);
  ok('戦いの隊員の数が戦いに出る隊と同じ', Z.beatQuestTurnStart({ party: f0, boss, tier: 2, equip: eq }).members.length === 1); }

// 5. 台本の出し分け
{ const has = { has: true, pickSp: 'Pixie', pick: 'ピクシー', j1: 'ライガー', j2: 'スエゾー', rest: 'ライガーとスエゾーとモッチー' }, no = { has: false, pickSp: '' };
  ok('need の出し分け', Z.beatQuestStarterLineOk({ need: 'pick' }, has) && !Z.beatQuestStarterLineOk({ need: 'pick' }, no) && Z.beatQuestStarterLineOk({ need: 'noPick' }, no) && !Z.beatQuestStarterLineOk({ need: 'noPick' }, has)
    && Z.beatQuestStarterLineOk({ need: 'pickPixie' }, has) && !Z.beatQuestStarterLineOk({ need: 'notPickPixie' }, has) && Z.beatQuestStarterLineOk({}, no));
  ok('{pick}・{j1}・{j2}・{rest} を名前に置く({name} は残す)', Z.beatQuestStarterFill('{name}と{pick}、{j1}・{j2}・{rest}', has) === '{name}とピクシー、ライガー・スエゾー・ライガーとスエゾーとモッチー'); }
{ const src = read('monster-hero/data/assistants.js');
  // 武器を受け取る場面の表(行が配列)は need を持たない。相棒がいない時でも名前の代わりの言葉が入る事を、ここで別に見る
  const gift = src.slice(src.indexOf('const BEAT_QUEST_ARM_GIFT_LINES'), src.indexOf('// <beat-quest-story-ch1>')), none = { has: false, pickSp: '', pick: '相棒', j1: '仲間', j2: '仲間', rest: '' };
  ok('武器を受け取る場面は、相棒を選ぶ前でも {pick}・{j1} が残らない', gift.length > 1000 && /\{pick\}/.test(gift) && !/\{(pick|j1|j2|rest)\}/.test(Z.beatQuestStarterFill(gift, none)) && /pick: '相棒', j1: '仲間'/.test(read('monster-hero/src/parts/39-beat-quest-starter.jsx')));
  const lines = src.replace(gift, '').split('\n').filter((l) => /\{(pick|j1|j2|rest)\}/.test(l) && !/^\s*\/\//.test(l));
  ok('{pick} などは相棒を選んだ後だけの行(need:"pick" か "pickPixie")にしか無い', lines.length >= 8 && lines.every((l) => /need:"(pick|pickPixie)"/.test(l)), lines.length);
  ok('第1話に選ぶ行(pickHere)が1つ', (src.match(/pickHere:true/g) || []).length === 1);
  ok('台本の組み立てが出し分けを通す', /beatQuestStarterApply\(rows, cast\)/.test(src) && /\.filter\(shown\)/.test(src));
  // モンスターごとの行(mon)と、2戦目が宝箱の時の行(second)。どの相棒でも、場面ごとにちょうど1行だけ出る
  const c = (pick, second = 'foe') => { const m = Z.beatQuestStarterMatesOf(pick); return { has: true, second, pickSp: pick, j1Sp: m[0], j2Sp: m[1] }; };
  const ch1 = src.slice(src.indexOf('const BEAT_QUEST_STORY_CH1 = '), src.indexOf('const BEAT_QUEST_STORY_CH2 = ')), rows = ch1.split('\n').filter((l) => /mon:"/.test(l)).map((l) => ({ need: 'pick', mon: /mon:"([^"]+)"/.exec(l)[1] }));
  const bad = C.filter((sp) => { const n = {}; rows.filter((l) => Z.beatQuestStarterLineOk(l, c(sp))).forEach((l) => { const w = l.mon.split(':')[0]; n[w] = (n[w] || 0) + 1; }); return n.pick !== 1 || n.j1 !== 3 || n.j2 !== 2; });
  ok('31体のどれを選んでも、性格の行がちょうど1つずつ出る(第1話1・第2話1・第3話2・第5話2)', rows.length === 14 && !bad.length, `${rows.length}行 ${bad.join(' ')}`);
  ok('2戦目が宝箱の時とそうでない時の行は、片方だけ出る', Z.beatQuestStarterLineOk({ second: 'mimic' }, c('Mocchi', 'mimic')) && !Z.beatQuestStarterLineOk({ second: 'foe' }, c('Mocchi', 'mimic')) && !Z.beatQuestStarterLineOk({ second: 'mimic' }, c('Mocchi')) && Z.beatQuestStarterLineOk({ second: "foe" }, { has: false, pickSp: "" }));
  ok('名前と色を聞く行(lookHere)は、第1・3・5話に1つずつ', (ch1.match(/lookHere:true/g) || []).length === 3 && (src.match(/lookHere:true/g) || []).length === 3);
  ok('まだ聞いていない印(ask)は、読み直しても残る・知らない値は捨てる', same(Z.beatQuestNormalizeParty({ look: { Mocchi: { ask: 2 }, Tiger: { ask: 1, name: 'とら' }, Suezo: { ask: 9 } } }).look, { Mocchi: { ask: 2 }, Tiger: { name: 'とら', ask: 1 } })); }

// 6. デバッグの「最初からやり直す」
const allKeys = new Set();
for (const f of fs.readdirSync(path.join(ROOT, P)).filter((f) => f.endsWith('.jsx'))) for (const m of read(P + f).matchAll(/'(mh_beat_quest_[a-z0-9_]+)'/g)) allKeys.add(m[1]);
// 12/17 全員1から: 前の _v1(装備の4つ)は読まない・消さない(ダンジョンの共通の装備へ写す元として残す)
const ITEM_KEYS = ['mh_beat_quest_items_v1', 'mh_beat_quest_open_item_run_v1', 'mh_beat_quest_open_item_set_v1'];
ok('道具の数と同じ回の控えは旧データの初期化に入らない', ITEM_KEYS.every((k) => allKeys.has(k) && !RESET.includes(k)));
const KEEP = [...ITEM_KEYS, 'mh_beat_quest_play_v1', 'mh_beat_quest_wield_see_v1', 'mh_beat_quest_wear_see_v1', 'mh_beat_quest_open_train_daily_v1', 'mh_beat_quest_open_train_intro_v1', 'mh_beat_quest_rank_v1', 'mh_beat_quest_preview_proto', 'mh_beat_quest_gear_v1', 'mh_beat_quest_loadout_v1', 'mh_beat_quest_gear_book_v1', 'mh_beat_quest_mats_v1', 'mh_beat_quest_volume_v1', 'mh_beat_quest_tried_drop_v1', 'mh_beat_quest_open_mugen_v1', 'mh_beat_quest_open_attack_v1']; // 後ろの2つ(無限回廊・ビートアタック)は、順位へ送った点と、その週に受け取ったごほうびの記録。消すと同じ週に二重に受け取れるので残す / // 専用の音量(12/28)は、遊んだ中身ではなく設定なので、始めからにしても残す。最後は公開前の記録を捨て終えた印(12/29)
const NEW_EQUIP_KEY = 'mh_beat_quest_open_story_equip_v1';
// 12/24 武器と技の作り直し: 新しい武器と持ち方のキー2つ(39-beat-quest-arm.jsx)と、合体技の覚え書き1つ(39-beat-quest-combo.jsx)
const NEW_ARM_KEYS = ['mh_beat_quest_open_weapons_v3', 'mh_beat_quest_open_wield_v3', 'mh_beat_quest_open_combo_v1', 'mh_beat_quest_open_farm_v1'], RESUME_KEY = 'mh_beat_quest_open_resume_v1', USUAL_KEY = 'mh_beat_quest_open_tech_rate_v1', GUIDE_KEY = 'mh_beat_quest_open_guide_v1'; // 途中で閉じた話の続き・案内をやめた印(12/27)・技ごとのいつもの成績(12/28)
// 12/18 酒場(#10160 の引き取り): 酒場の名簿と入れ替えの印も _v2 なので、ほかの進みと一緒に消す
const PRE = NEW_EQUIP_KEY.replace(/story_equip_v1$/, ''); // 公開の後は mh_beat_quest_open_(kokai.py が替える)
const EXPECT_RESET = ['party','best','story','tutorial','starter','weapons','wield','wield_sub','bag','bag_loadout','bag_book','bag_armor','ui','weekly','tx','tavern','tavern_tx'].map((s) => PRE + s + '_v2').concat(NEW_EQUIP_KEY, NEW_ARM_KEYS, RESUME_KEY, USUAL_KEY, GUIDE_KEY);
ok('手動で消す一覧は従来15個と酒場2個と新しい物語の付け方1個と新しい武器3個と話の続き1個といつもの成績1個と案内の印1個の完全一致(重複・余分・不足は不可)', same([...RESET].sort(), [...EXPECT_RESET].sort()), RESET.length);
ok('今読んでいる _v2 と新しい物語の付け方と新しい武器3個と話の続きといつもの成績と案内の印だけ・旧版の _v1 は消さない', RESET.every((k) => /_v2$/.test(k) || k === NEW_EQUIP_KEY || k === RESUME_KEY || k === USUAL_KEY || k === GUIDE_KEY || NEW_ARM_KEYS.includes(k)), RESET.filter((k) => !/_v2$/.test(k) && k !== NEW_EQUIP_KEY && k !== RESUME_KEY && k !== USUAL_KEY && k !== GUIDE_KEY && !NEW_ARM_KEYS.includes(k)).join(' '));
// 整理前の並びは公開前の名前で控えてある。公開で変わるのは、頭に付く open_ だけ(PRE)
ok('初期化のキーと順序が整理前の25件と完全に一致する', require('crypto').createHash('sha256').update(JSON.stringify(RESET.map((k) => (k.startsWith(PRE) ? 'mh_beat_' + 'quest_' + k.slice(PRE.length) : k)))).digest('hex') === 'a1bebad935b6aea180dc820e1dddd5ed73827a775d24ec2c12fe11ee065e2c6b');
ok('消すのはビートクエストだけのキー(mh_beat_quest_ で始まる)', RESET.every((k) => k.startsWith('mh_beat_quest_')));
ok('共通の装備(mh_gear_common_*)・ランキングの控え・見る印は消さない', !RESET.some((k) => k.startsWith('mh_gear_common') || KEEP.includes(k)));
ok('本編のマスモン(mh_masu_mons)・本編の保存は消さない(酒場を消しても本編の子はそのまま)', !RESET.some((k) => !k.startsWith('mh_beat_quest_')) && !/mh_masu_mons/.test(resetSrc.slice(0, resetSrc.indexOf('const beatQuestResetSave'))));
ok('ダンジョン・無限回廊・ほかの遊びのキーは一覧に無い', !RESET.some((k) => /dungeon|endless|rhythm|_hs_|ranking/.test(k)));
{ const LATER = /const beatQuestResetKeys = [^\n]*BEAT_QUEST_JUKUREN_ON[^\n]*\[BEAT_QUEST_JUKUREN_KEY\]/.test(starterSrc) ? ['mh_beat_quest_open_jukuren_v1'] : []; // 公開の印が入ってから消す物(武器の熟練。印が切の間は触らない)
  const left = [...allKeys].filter((k) => k.startsWith('mh_beat_quest_') && !RESET.includes(k) && !KEEP.includes(k) && !LATER.includes(k));
  ok('本体のビートクエストのキーは「消す」か「残す」のどちらかに分けてある(新しいキーを足したらここで止まる)', !left.length, left.join(' ')); }
ok('消す一覧の全部が本体で使われているキー', RESET.every((k) => allKeys.has(k)), RESET.filter((k) => !allKeys.has(k)).join(' '));
ok('前方一致で全部消すことはしない', !/startsWith|storeList|Object\.keys\(\s*(window\.)?localStorage/.test(resetSrc));
ok('押すと確かめの窓が開き、消すのは「最初からにする」だけ', /data-beat-quest-reset-ask/.test(starterSrc) && /data-beat-quest-reset-go disabled=\{busy\} onClick=\{run\}/.test(starterSrc) && /data-beat-quest-reset onClick=\{\(e\) => \{ e\.stopPropagation\(\); setAsk\(true\); \}\}/.test(starterSrc));
ok('出すのは「ビートクエストを試す」を入れた端末だけ・公開したらだれにも出さない', /const beatQuestResetShown = \(\) => BEAT_QUEST_RELEASE !== true && beatQuestPreviewOn\(\);/.test(starterSrc) && /if \(!beatQuestResetShown\(\)\) return null;/.test(starterSrc));
ok('自動では消さない(消す関数を呼ぶのは「最初からにする」だけ)', (starterSrc.match(/beatQuestResetSave\(/g) || []).length === 1
  && !fs.readdirSync(path.join(ROOT, P)).filter((f) => f !== '39-beat-quest-starter.jsx' && f.endsWith('.jsx')).some((f) => read(P + f).includes('beatQuestResetSave(')));
ok('置くのは、ビートクエストの「オプション」の窓と、デバッグ設定の「ビートクエストを試す」の下の2か所だけ', JSON.stringify(fs.readdirSync(path.join(ROOT, P)).filter((f) => f.endsWith('.jsx') && read(P + f).includes('<BeatQuestResetButton')).sort()) === JSON.stringify(['39-beat-quest-volume.jsx', '81-debug-trials.jsx']) && /trial\.id === 'beat_quest_preview' && typeof BeatQuestResetButton/.test(read(P + '81-debug-trials.jsx')));

console.log(ng ? `\nNG ${ng} 件` : '\nすべてOK');
process.exit(ng ? 1 : 0);
