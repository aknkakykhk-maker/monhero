#!/usr/bin/env node
// ビートクエストで、モンスターの姿が出る所がどれも装備と染色を着けた姿になること(39-beat-quest-outfit.jsx・社長 r1226-845)。着せ忘れを止める
//   1. 全身の絵は、入口を通る部品(BeatQuestBody・戦いの隊員は BeatQuestSceneArt)でしか出さない。着けない所('off')・渡した姿のままの所('keep')は、下の表に、わけと一緒に書いた所だけ
//   2. 着せる計算(BEAT_QUEST_WIELD.dress)・着せない絵を焼く所・元の立ち絵を直に読む所を、表に無い所で増やさない
//   3. 入口の動き: 隊の子は着ける・隊に居ない子は着けない・もう着けている子は替えない・本編から連れてきた子がお話に立つ・渡した m と隊の記録を書き換えない
//   node tools/mode/beat-quest-outfit-check.js   (1秒。画面で確かめるのは beat-quest-outfit-shots.js)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), DIR = path.resolve(__dirname, '../../monster-hero/src/parts'); let bad = 0;
const must = (ok, t) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${t}`); }, FILES = fs.readdirSync(DIR).filter((f) => /^39-beat-quest.*\.jsx$|^80-screen-rhythm-quest\.jsx$/.test(f)), SRC = Object.fromEntries(FILES.map((f) => [f, fs.readFileSync(path.join(DIR, f), 'utf8')]));
// 着けた姿を自分で決めている所。[ファイル, wear に書いてある物, 数, わけ]
const SAID = [
  ['39-beat-quest-starter.jsx', '"off"', 2, '相棒・仲間を選ぶ画面。まだ隊に居ない子'],
  ['39-beat-quest-gear-mirror.jsx', '"keep"', 1, '替える画面の試着(候補を着けた m を作って渡している)'],
  ['39-beat-quest-gear-board.jsx', '{baseGear}', 1, '工房の、いま見ている装備一式'], ['39-beat-quest-gear-ui.jsx', '{baseGear}', 1, '装備の画面の、いま見ている装備一式'],
  ['39-beat-quest-status.jsx', '{equip}', 1, 'ステータスの装備一式'], ['39-beat-quest-wear-kit.jsx', '{equip}', 1, '「装備の表示」の窓の装備一式'],
  ['39-beat-quest-visit.jsx', "{!tight && (m.wield || m.worn) ? 'keep' : 'off'}", 1, 'ほかの人の隊を見る画面。相手の装備を着けた m を作って渡している(39-beat-quest-visit.jsx の beatQuestVisitRead)'],
  ['39-beat-quest-battle.jsx', '{wear}', 1, '戦いの部品 BeatQuestSceneArt(ふつうは戦いの始まりに着けた姿)'], ['39-beat-quest-lvup.jsx', '{null}', 2, 'レベルアップ。戦いの隊員でない m なので、今の装備を着ける'],
];
// 戦いの隊員(戦いの始まりに着けた m)だけを渡している所。ほかの m を渡すなら wear={null} を書く
const SCENE = { '39-beat-quest-attack-ui.jsx': 1, '39-beat-quest-battle.jsx': 8, '39-beat-quest-ex-ui.jsx': 1, '39-beat-quest-rush-result.jsx': 1, '39-beat-quest-rush-ui.jsx': 1, '80-screen-rhythm-quest.jsx': 2 };
// 直に書いてよい所。[探す形, { ファイル: 数 }, 何をしている所か]
const RAW = [
  [/BEAT_QUEST_WIELD\.dress\(/g, { '39-beat-quest-outfit.jsx': 2 }, '着せる計算'],
  [/BEAT_QUEST_WIELD\.begin\(/g, { '39-beat-quest-arm.jsx': 1, '39-beat-quest-attack-ui.jsx': 1 }, '戦いの始まりに着せる所'],
  [/beatQuestBakeArt\('body'/g, { '39-beat-quest-battle.jsx': 2, '39-beat-quest-ex-show.jsx': 2, '39-beat-quest-gear-mirror.jsx': 3, '39-beat-quest-outfit.jsx': 1, '39-beat-quest-wield.jsx': 1 }, '全身の絵を焼く所'],
  [/beatQuestExArt\.mon\(/g, { '39-beat-quest-bout.jsx': 1 }, '着ける前の絵(技の姿勢。装備は上に重ねる)'],
  [/beatQuestStandSrc\((?:m|x|r\.m|f\.m)\.sp/g, { '80-screen-rhythm-quest.jsx': 2 }, '部品が無い時の、元の立ち絵'],
  [/<BeatQuestBakedArt\b/g, { '80-screen-rhythm-quest.jsx': 2 }, '焼いた絵の部品'],
  [/beatQuestFaceSrc\((?:f\.m|m|x|aim)\.sp\)/g, { '39-beat-quest-battle.jsx': 4, '39-beat-quest-predict-ui.jsx': 1, '80-screen-rhythm-quest.jsx': 3 }, '染めていない顔(部品が無い時・隊に居ない子の案内・画面の外の絵)'],
];
const count = (s, re) => (s.match(re) || []).length, strip = (s) => s.replace(/^\s*\/\/.*$/gm, '');
{ const said = new Map(); for (const f of FILES) for (const [tag] of strip(SRC[f]).matchAll(/<BeatQuest(?:Body|SceneArt)\b(?:=>|[^>])*>/g)) { const w = /\bwear=("[^"]*"|\{[^}]*\})/.exec(tag); if (w) { const k = `${f} ${w[1]}`; said.set(k, (said.get(k) || 0) + 1); } }
  const want = new Map(SAID.map(([f, w, n]) => [`${f} ${w}`, n])), off = [...new Set([...said.keys(), ...want.keys()])].filter((k) => said.get(k) !== want.get(k)); must(!off.length, `装備を自分で決めている所は、わけを書いた ${SAID.length}か所だけ${off.length ? ` … 違う: ${off.map((k) => `${k}(いま ${said.get(k) || 0}・表 ${want.get(k) || 0})`).join(' / ')}。今の装備でよければ wear を消す。そうでなければ、この検査の SAID にわけを書く` : ''}`); }
{ const off = FILES.filter((f) => [...strip(SRC[f]).matchAll(/<BeatQuestSceneArt\b(?:=>|[^>])*>/g)].filter(([t]) => !/\bwear=/.test(t)).length !== (SCENE[f] || 0)); must(!off.length, `戦いの部品へ渡すのは、戦いの隊員だけ${off.length ? ` … 数が違う: ${off.join('・')}。戦いの隊員でない m を渡す時は wear={null}(今の装備)を書く` : ''}`); }
for (const [re, ok, what] of RAW) { const off = FILES.filter((f) => count(strip(SRC[f]), re) !== (ok[f] || 0)); must(!off.length, `${what}は、決めた所だけ${off.length ? ` … 数が違う: ${off.map((f) => `${f}(いま ${count(strip(SRC[f]), re)}・表 ${ok[f] || 0})`).join('・')}。全身は <BeatQuestBody m={…} />、顔は <BeatQuestFace m={…} /> を使う` : ''}`); }
must(/foot=\{wear !== 'keep'\}/.test(SRC['80-screen-rhythm-quest.jsx']) && /m=\{useBeatQuestOutfit\(m, wear\)\}/.test(SRC['80-screen-rhythm-quest.jsx']), 'BeatQuestBody が入口を通る');
must(!/localStorage|storeSet|\.update\(/.test(strip(SRC['39-beat-quest-outfit.jsx'])), '入口は保存に書かない');
{ // 入口の動き
  const deep = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && deep(v)); return Object.freeze(o); }, party = deep({ members: [{ sp: 'Mocchi', colors: ['sky'] }, { sp: 'Tiger', from: 'a1', colors: ['red'] }, { sp: 'Suezo', from: 'b1' }, { sp: 'Suezo' }] });
  const ctx = { React: { useState: () => [0, () => {}], useEffect() {} }, on: true, beatQuestWieldOn: () => ctx.on, beatQuestMemberKey: (m) => (m && m.from ? `m:${m.from}` : (m && m.sp) || ''), beatQuestEquipOf: () => 'now', BEAT_QUEST_STORE: { get: () => ({ party }), subscribe: () => () => {} }, BEAT_QUEST_WIELD: { dress: (m, e) => ({ ...m, worn: [e] }) }, setTimeout, clearTimeout };
  vm.createContext(ctx); vm.runInContext(`${SRC['39-beat-quest-outfit.jsx']};this.O=beatQuestOutfit;this.C=beatQuestCastMon;this.U=useBeatQuestOutfit`, ctx); const { O, C, U } = ctx, [mo, ti] = party.members;
  must(O(mo).worn[0] === 'now' && O(ti).worn[0] === 'now' && O(mo).colors[0] === 'sky' && !mo.worn, '隊の子は、本編から連れてきた子も、今の装備を着ける。色はそのまま・渡した記録は変えない');
  must(!O({ sp: 'Tiger' }).worn && !O({ sp: 'Golem' }).worn && O(null) === null, '隊に居ない子は、ふだんの姿'); { const w = { sp: 'Mocchi', wield: {} }; must(O(w) === w && O(mo, 'try').worn[0] === 'try', 'もう着けている子は替えない・装備一式を渡した時は、それを着ける'); }
  must(C('Tiger') === ti && C('Suezo') === party.members[3] && C('Golem').sp === 'Golem' && C('Golem').colors === undefined, 'お話に立つ子: 自分の子 → 本編から連れてきた子 → 隊に居ない種族はふだんの姿');
  must(U(mo).worn[0] === 'now' && U(mo, null).worn[0] === 'now' && U(mo, 'keep') === mo && U(mo, 'off') === mo && U(mo, 'x').worn[0] === 'x', 'wear を書かなければ、今の装備を着ける'); ctx.on = false; must(O(mo) === mo, '印が切の間は、何もしない');
}
console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
