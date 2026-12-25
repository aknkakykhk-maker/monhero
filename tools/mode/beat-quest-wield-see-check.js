#!/usr/bin/env node
// ビートクエストの「武器を見せる」(社長 r1223-732・733)を確かめる。見せない時に武器の絵が1枚も出ず、強さと効果が変わらない事。
//   node tools/mode/beat-quest-wield-see-check.js
// 見張る事: 保存の読み方(無い・壊れている時は全員に見せる・知らない項目を消さない)/ 全員を消して戻すと1体ずつの選びが戻る /
//   見せない時は、体・技・用意の間の絵のどれも武器を答えない / 武器の絵を出す所が、必ず of を通っている / 計算の部品が、見せるかどうかを読まない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), DIR = path.join(ROOT, 'monster-hero/src/parts'), read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng += 1; console.log(`${cond ? 'OK' : 'NG'} ${name}${cond || !note ? '' : ` (${note})`}`); };
const src = read('39-beat-quest-wield.jsx'), KEY = 'mh_beat_quest_wield_see_v1';
// 画面の部品(<…> を返す2つ)を除いて、答える所だけを読み込む
const from = src.indexOf('const BEAT_QUEST_WIELD_SEE_KEY'), ui = src.indexOf('// 武器を見せるランプ'), body = src.indexOf('const BEAT_QUEST_WIELD = {'), end = src.indexOf('\n  imgs: new Map(),', body);
ok('読む所が見つかる', from > 0 && ui > from && body > ui && end > body);
const boot = (saved) => {
  const box = { [KEY]: saved }, wrote = [], ctx = { console, window: { localStorage: { getItem: (k) => (box[k] === undefined ? null : box[k]) } }, storeSet: (k, v) => { box[k] = JSON.stringify(v); wrote.push(k); return Promise.resolve(); },
    React: { useState: (f) => [f(), () => {}], useEffect() {} }, beatQuestWieldOn: () => true, beatQuestWieldCan: () => true, BEAT_QUEST_WIELD_KIDS: {}, BEAT_QUEST_GRIP: { has: () => true }, bqgWeaponArt: (w) => `images/x/${w.form}.webp`, beatQuestArmsOf: (wield, arms, key) => (wield[key] || []).map((u) => arms.items.find((w) => w.uid === u)).filter(Boolean),
    beatQuestMemberKey: (m) => (m && m.from ? `m:${m.from}` : (m && m.sp) || '') };
  vm.createContext(ctx); vm.runInContext(`${src.slice(from, ui)}\n${src.slice(body, end)}\n};\nthis.Z = { W: BEAT_QUEST_WIELD, all: beatQuestWieldSeeAll, one: beatQuestWieldSeeOne, now: beatQuestWieldSee };`, ctx);
  return { ...ctx.Z, box, wrote };
};
const T = { sp: 'Tiger' }, S = { sp: 'Suezo' }, equip = { arms: { items: [{ uid: 'a', form: 'axe' }, { uid: 'b', form: 'spear' }] }, armWield: { Tiger: ['a', 'b'], Suezo: ['b'] } };
for (const [name, saved] of [['無い', undefined], ['壊れた字', '{'], ['null', 'null'], ['配列', '[1]'], ['数', '5'], ['off が字', '{"off":"Tiger"}']]) { const z = boot(saved); ok(`保存が${name}時は、全員に見せる`, z.W.shown(T) && z.W.shown(S) && !z.wrote.length); }
{ const z = boot('{"v":1,"all":true,"off":["Tiger",3,null,"Tiger"],"later":7}'), t = z.W.dress(T, equip), s = z.W.dress(S, equip);
  ok('1体だけ見せない: その1体だけ、体も技も武器を答えない', z.W.of(t) === null && z.W.of(t, 'wa:b') === null && z.W.of(s) && z.W.of(s).form === 'spear');
  ok('見せなくても、持っている武器の覚えは消えない', t.wield && Object.keys(t.wield.by).length === 2);
  z.all(false); ok('全員を消すと、だれも答えない', z.W.of(t) === null && z.W.of(s) === null);
  z.all(true); ok('全員を戻すと、1体ずつの選びが戻る', z.W.of(t) === null && !!z.W.of(s));
  z.one('Tiger', true); ok('1体を戻すと、技の武器も答える', z.W.of(t).form === 'axe' && z.W.of(t, 'wa:b').form === 'spear');
  const v = JSON.parse(z.box[KEY]); ok('知らない項目を消さず、書くのは新しいキーだけ', v.later === 7 && v.v === 1 && z.wrote.every((k) => k === KEY)); }
// 武器の絵を出す所は、必ず of を通す(持ち物の覚え m.wield を直接読んで絵を出さない)
const files = fs.readdirSync(DIR).filter((f) => /^(39-beat-quest|56-monsuc-boutfx|80-screen-rhythm-quest)/.test(f) && !/^39-beat-quest-wield(-grip)?\.jsx$/.test(f)), raw = [];
for (const f of files) read(f).split('\n').forEach((l, i) => { if (/\bwield\.(by|hold)\b/.test(l)) raw.push(`${f}:${i + 1}`); });
ok('ほかの部品が、武器の絵を覚えから直接読んでいない', !raw.length, raw.join(' '));
ok('技の舞台の武器は of から決まる', /const beatQuestBoutArm = [^\n]*BEAT_QUEST_WIELD\.of\(m, id\)/.test(read('39-beat-quest-bout.jsx')));
// 計算の部品は、見せるかどうかを読まない(強さ・効果・順番が変わらない)
const calc = ['39-beat-quest.jsx', '39-beat-quest-turn.jsx', '39-beat-quest-weapon.jsx', '39-beat-quest-arm.jsx', '39-beat-quest-auto.jsx'].filter((f) => fs.existsSync(path.join(DIR, f))), hit = calc.filter((f) => /WieldSee|WIELD_SEE|WIELD\.shown/.test(read(f)));
ok('計算の部品が「武器を見せる」を読まない', calc.length >= 4 && !hit.length, hit.join(' '));
console.log(ng ? `NG ${ng}件` : 'すべてOK'); process.exit(ng ? 1 : 0);
