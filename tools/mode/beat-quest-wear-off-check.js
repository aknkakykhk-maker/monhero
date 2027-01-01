#!/usr/bin/env node
// node tools/mode/beat-quest-wear-off-check.js
// ビートクエストの装備の見た目(39-beat-quest-wear*.jsx)を見張る。
//   印は入(12/31)。切に戻した時は、差し込み口も空のまま。読み込んで装備を一式渡しても、画像・部品に触れず元の1枚を返す
//   いま手に入る防具とアクセの絵は、全部の位に付け方の表がある(抜けると、その装備だけ見た目に出ない)
//   部位ごとの表示: 新しいキーだけに書く・武器の表示のキーは変えない・知らない項目を消さない・壊れた値は全部見せる
//   計算の部品は、装備の見た目を読まない(強さ・効果が変わらない)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const wear = require('./beat-quest-wear-inject.js');
const root = path.resolve(__dirname, '../../monster-hero');
const parts = path.join(root, 'src/parts');
const read = (f) => fs.readFileSync(path.join(parts, f), 'utf8');
const manifest = JSON.parse(read('parts.json')).parts.map(p => p.file || p);
// 残り28体の体の表は、社長のOKと公開の合図までは配信に入れない(入れなければ、28体は今までどおり装備が見た目に出ない)。公開する日は false を true にして、39-beat-quest-wear.jsx と -kit.jsx の間に並べる
const KIDS_OPEN = false, kidsAt = wear.FILES[2]; assert.equal(manifest.includes(kidsAt), KIDS_OPEN, `28体の体の表の、配信の一覧と公開の印が合いません: ${kidsAt}`);
const seat = wear.FILES.filter((f) => KIDS_OPEN || f !== kidsAt).map(f => manifest.indexOf(f)); assert(seat.every((n, i) => n > (i ? seat[i - 1] : manifest.indexOf('39-beat-quest-wield-grip.jsx'))), `配信対象に、武器の持ち方の後へ順に入っていません: ${seat}`);
const bodyOn = read(wear.FILES[1]), bodyOff = bodyOn.replace('BEAT_QUEST_WEAR_ON = true', 'BEAT_QUEST_WEAR_ON = false');
assert.notEqual(bodyOn, bodyOff, '公開の印は入(12/31)');

// ── 印が切 ──
const [gearFile, bodyFile, kidsFile, kitFile] = wear.FILES;
const { on, one, layers, hook } = vm.runInNewContext(`const BEAT_QUEST_WEAR_IN = {};\n${read(gearFile)}\n${bodyOff}\n${read(kidsFile)}\n({ on: BEAT_QUEST_WEAR_ON, one: beatQuestWear, layers: beatQuestWearLayers, hook: BEAT_QUEST_WEAR_IN })`);
assert.equal(on, false);
assert.equal(Object.keys(hook).length, 0);
assert.match(read(kitFile), /if \(BEAT_QUEST_WEAR_ON && typeof BEAT_QUEST_WEAR_IN === 'object'\) Object\.assign\(BEAT_QUEST_WEAR_IN, \{/, '差し込み口へは、印が入の時だけ入れる');
assert.match(read('39-beat-quest-wield-grip.jsx'), /^const BEAT_QUEST_WEAR_IN = \{\};$/m);
const never = new Proxy({}, { get() { assert.fail('切の間に装備を読んでいます'); }, ownKeys() { assert.fail('切の間に装備を読んでいます'); } });
for (const [sp, name] of Object.entries({ Mocchi: 'mocchi.png', Tiger: 'tiger.PNG', Suezo: 'suezo.png' })) {
  const base = fs.readFileSync(path.join(root, 'images/monsters', name));
  const before = Buffer.from(base);
  const result = one(sp, base, never, never);
  assert.equal(layers(sp, base, never, never), null);
  assert.equal(result, base);
  assert.deepEqual(result, before);
  console.log('OK', sp, '印が切なら元絵と全バイト一致・追加描画なし');
}

// ── 印が入の時(この検査の中だけ) ──
const box = {}, wrote = [], signals = [];
const ctx = vm.createContext({ console, window: { localStorage: { getItem: (k) => (k in box ? box[k] : null) } }, storeSet: (k, v) => { box[k] = JSON.stringify(v); wrote.push(k); return Promise.resolve(); }, React: {}, setTimeout,
  beatQuestMemberKey: (m) => m.from || m.sp, beatQuestWieldSee: () => ({ all: true, off: [] }), BEAT_QUEST_WIELD_SEE: { subs: new Set([(v) => signals.push(v)]) }, BEAT_QUEST_GRIP: { has: () => true } });
const common = read('39-beat-gear-common.jsx'), cut = (a, b) => { const i = common.indexOf(a), j = common.indexOf(b, i); assert(i >= 0 && j > i, `見つからない: ${a}`); return common.slice(i, j); };
vm.runInContext(cut('const BEAT_GEAR_QUEST_SLOT_MOVE', '// レア度(§2'), ctx);
vm.runInContext('var beatGearBaseOf = (it) => it && { id: it.base, slot: it.slot }, beatGearSlotOf = (it) => BEAT_GEAR_QUEST_SLOT_MOVE[it.base] || it.slot, beatQuestGearArtRankOf = (it) => it.rank;', ctx);
const { transformSync } = require('@babel/core');
const kit = transformSync(read(kitFile), { presets: [[require.resolve('@babel/preset-react'), { runtime: 'classic' }]], configFile: false, babelrc: false }).code;
const Z = vm.runInContext(`const BEAT_QUEST_WEAR_IN = {};\n${read(gearFile)}\n${bodyOn}\n${read(kidsFile)}\n${kit}\n({ kids: BEAT_QUEST_WEAR_KIDS, gear: BEAT_QUEST_WEAR_GEAR, forms: BEAT_QUEST_ARMOR_FORM_OF, art: beatQuestArmorArtOf, items: beatQuestWearItems, begin: beatQuestWearBegin, of: beatQuestWearOf, part: beatQuestWearPart, src: beatQuestWearArtSrc, pinsOf: beatQuestWearPins, bow: beatQuestWearBow, place: beatQuestWearPlace, see: beatQuestWearSee, all: beatQuestWearSeeAll, one: beatQuestWearSeeOne, reset: () => { BEAT_QUEST_WEAR_SEE.v = null; }, hook: BEAT_QUEST_WEAR_IN, parts: BEAT_QUEST_WEAR_PARTS, pins: beatQuestWearPins })`, ctx);
const same = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m);

// 仲間にできる子の全部に、体の表がある(抜けると、その子だけ装備が見た目に出ない)。点は数で、左右・上下が逆になっていない
const kids = [...fs.readFileSync(path.join(root, 'data/ally-monsters.js'), 'utf8').matchAll(/^  ([A-Z]\w+):\s*\{/gm)].map((v) => v[1]);
const nums = (v, at) => { if (Array.isArray(v) || (v && typeof v === 'object')) for (const [k, q] of Object.entries(v)) nums(q, `${at}.${k}`); else if (typeof v === 'number') assert(Number.isFinite(v), `数でない: ${at}`); };
for (const sp of kids) {
  const K = Z.kids[sp]; assert(K, `体の表が無い: ${sp}`); nums(K, sp);
  for (const k of ['face', 'torso', 'chin', 'cape', 'neck', 'chain', 'arm', 'pin', 'cord', 'over']) assert(K[k], `${sp} の体の表に ${k} が無い`);
  for (const k of ['flower', 'plume', 'hipR', 'hipL', 'hipM']) assert.equal(K.pin[k]?.length, 4, `${sp} の pin.${k}`);
  assert(K.face.top < K.face.ey && K.face.ey < K.face.chin, `${sp} の顔の上下`); assert(K.torso.length >= 3 && K.torso.every((t, i) => t[1] < t[2] && (!i || t[0] > K.torso[i - 1][0])), `${sp} の胴の輪かく`);
  assert(K.arm.mir || K.arm.L, `${sp} の左の腕`); assert(K.cape.l.shoulder[0] < K.cape.x && K.cape.r.shoulder[0] > K.cape.x, `${sp} のマントの左右`);
}
console.log('OK', `仲間にできる ${kids.length}体の全部に、体の表がある`);

// 品 × 位の全部に、絵と付け方の表がある
const arm = ['plain_sword', 'combo_gauntlet', 'drum_stick', 'gamble_ring', 'ribbon', 'wood_bangle'], chest = ['heavy_shield', 'stone_pendant', 'cursed_mask', 'wood_shield', 'reef_shield', 'leather_vest', 'sailor_vest', 'traveler_scarf'], inst = ['twin_bell', 'hold_staff', 'flick_wing', 'metronome'];
let n = 0;
for (const base of Object.keys(Z.forms)) for (let rank = 1; rank <= 14; rank++) {
  const slot = arm.includes(base) ? 'arm' : chest.includes(base) ? 'chest' : inst.includes(base) ? 'inst' : 'charm', it = { uid: 'x', base, from: 'quest', slot, rank }, src = Z.art(it), [, name, r] = /\/([a-z]+-[a-z]+)-(\w+)\.webp$/.exec(src) || [];
  assert(name && fs.existsSync(path.join(root, src)), `絵が無い: ${base} ${rank} ${src}`);
  assert(Z.gear[name] && Z.gear[name][r], `付け方の表が無い: ${name} ${r}(${base})`);
  same(Z.items({ gear: { items: [it] }, loadout: { Mocchi: { [slot]: 'x' } } }, 'Mocchi'), [[name, r]]); n++;
}
// ききのリボン: 形の表に入らない品。4品 × 位の全部が、頭の部位で姿に出る(11から上の位は、いちばん上の10の絵)。高い仮面・花・羽と一緒でも付く
const ribbon = (rank, base = 'kiki_ribbon_n') => Z.items({ gear: { items: [{ uid: 'x', base, from: 'quest', slot: 'charm', rank }] }, loadout: { Mocchi: { charm: 'x' } } }, 'Mocchi');
for (const base of ['n', 'u', 'r', 'l']) for (let rank = 1; rank <= 16; rank++) { const r = Math.min(10, rank), suf = r <= 4 ? 'NURL'[r - 1] : `t${String(r).padStart(2, '0')}`; same(ribbon(rank, `kiki_ribbon_${base}`), [['kiki-ribbon', suf]]); assert(Z.gear['kiki-ribbon'][suf] && fs.existsSync(path.join(root, Z.src('kiki-ribbon', suf))), `リボンの絵か表が無い: ${suf}`); }
for (const [i, k] of ['n', 'u', 'r', 'l'].entries()) same(Z.items({ gear: { items: [{ uid: 'x', base: `kiki_ribbon_${k}`, from: 'dungeon', slot: 'charm' }] }, loadout: { Mocchi: { charm: 'x' } } }, 'Mocchi'), [['kiki-ribbon', 'NURL'[i]]]); // ダンジョンの同じ名前の品も
assert.equal(Z.part('kiki-ribbon'), 'head');
for (const [mask, more, at] of [['U', [], 'bow'], ['t08', ['charm-flower', 'inst-feather'], 'bow'], ['t14', [], 'bowR'], ['t14', ['charm-flower'], 'bowL'], ['t14', ['charm-flower', 'inst-feather'], 'bowS']]) { const g = Object.fromEntries(['chest-mask', 'kiki-ribbon', ...more].map((k) => [k, {}])), q = Z.pinsOf(g, { ...Object.fromEntries(more.map((k) => [k, 'U'])), 'chest-mask': mask, 'kiki-ribbon': 'N' }); assert.equal(q['kiki-ribbon'], at, `リボンの付け所 ${mask} ${more}`); assert.equal(Object.keys(q).length, 1 + more.length); }
for (const sp of kids) for (const at of ['bow', 'bowR', 'bowL', 'bowS']) assert(Z.bow(Z.kids[sp], at).every(Number.isFinite), `リボンの付け所が数でない: ${sp} ${at}`);
console.log('OK', 'ききのリボンは、4品 × 16の位の全部が姿に出る。高い仮面・花・羽と一緒でも付け所が空く');
console.log('OK', `いま手に入る品 × 14の位 ${n}通りに、絵と付け方の表がある`);

// 持ち物 → 見た目
const bag = { items: [{ uid: 'a', base: 'cursed_mask', from: 'quest', slot: 'chest', rank: 4 }, { uid: 'b', base: 'gamble_ring', from: 'quest', slot: 'arm', rank: 12 }, { uid: 'c', base: 'bell_charm', from: 'quest', slot: 'charm', rank: 2 }, { uid: 'd', base: 'metronome', from: 'quest', slot: 'inst', rank: 1 }, { uid: 'e', base: 'mochi_band', from: 'dungeon', slot: 'arm', rank: 1 }] };
const equip = { gear: { items: [] }, common: { gear: bag, loadout: { quest: {} } }, storyEquip: { members: { Mocchi: { armor: 'a', acc: ['b', 'c', 'd'] }, Tiger: { armor: null, acc: ['e', 'gone', null] } } } };
const m = { sp: 'Mocchi' }, t = { sp: 'Tiger' }, p = { sp: 'Jack' }; Z.begin(m, equip, 'Mocchi'); Z.begin(t, equip, 'Tiger'); Z.begin(p, equip, 'Mocchi');
same(m.worn, [['chest-mask', 'L'], ['arm-ring', 't12'], ['inst-bell', 'U'], ['inst-gear', 'N']]);
assert(!('worn' in t), 'ダンジョンの装備・消えた品は、見た目に入らない'); assert(!('worn' in p), '付け方の無い子には入らない');
same(Z.of(m).ranks, { 'chest-mask': 'L', 'arm-ring': 't12', 'inst-bell': 'U', 'inst-gear': 'N' }); assert.equal(Z.of(m), Z.of(m), '同じ装備は同じ物を返す(焼き直さない)');
const at = (...L) => Z.pins(Object.fromEntries(L.map((n) => [n, {}])), Object.fromEntries(L.map((n) => [n, 'U'])));
// 品ごとの部位(社長 2027/1/1): 耳・首もと・胸・背中・腰へ散る。ふさがっている時だけ次の所へ
same(at('inst-bell', 'charm-jewel', 'inst-drum'), { 'inst-bell': 'neck', 'charm-jewel': 'chest', 'inst-drum': 'backR' }, '鈴は首もと・ブローチは胸・太鼓は背中');
same(at('charm-earring', 'charm-horn', 'inst-gear'), { 'charm-earring': 'ear', 'charm-horn': 'hipR', 'inst-gear': 'hipL' }, '耳飾りは耳・角笛と拍子計は腰');
same(at('inst-drum', 'inst-fork', 'charm-pouch'), { 'inst-drum': 'backR', 'inst-fork': 'backL', 'charm-pouch': 'hipR' }, '背中の2つは左右へ');
same(at('chest-pendant', 'inst-bell', 'inst-twinbell', 'charm-nut'), { 'charm-nut': 'hipR', 'inst-bell': 'hipL', 'inst-twinbell': 'hipM' }, '首飾りの時、鈴は腰へ');
same(at('charm-flower', 'charm-feathercharm', 'inst-feather'), { 'charm-flower': 'flower', 'charm-feathercharm': 'plume', 'inst-feather': 'bow' }, '頭の飾りは3つとも出る');
{ const A = Object.keys(Z.gear).filter((n) => Z.gear[n].pin); let c = 0; for (const a of A) for (const b of A) for (const d of A) if (a < b && b < d) for (const top of ['', 'chest-pendant', 'chest-mask']) { const q = at(...[a, b, d, top].filter(Boolean)), v = Object.values(q); assert.equal(v.length, 3, `出ない品がある: ${a} ${b} ${d}`); assert.equal(new Set(v).size, 3, `同じ所に付いた: ${JSON.stringify(q)}`); c++; } console.log('OK', `下げる物・頭の飾りは、どの3つの組(${c}通り)でも、3つとも別の所に付く`); }
same(Z.items({ gear: { items: [{ uid: 'x', base: 'heal_flower', from: 'quest', slot: 'charm', rank: 2 }, { uid: 'y', base: 'flower_crown', from: 'quest', slot: 'charm', rank: 5 }] }, common: null, storyEquip: { members: { Mocchi: { armor: null, acc: ['x', 'y', null] } } } }, 'Mocchi'), [['charm-flower', 'U'], ['charm-flower~2', 't05']], '同じ形の2つ目も出る');
for (const n of ['inst-bell', 'charm-jewel', 'inst-drum', 'inst-fork', 'charm-horn']) assert.equal(Z.part(n), 'hang', `${n} は、今までと同じ「下げ物」で消せる`); assert.equal(Z.part('charm-earring'), 'head');
for (const sp of kids) for (const q of ['neck', 'chest', 'backR', 'backL', 'earR', 'earL']) assert(Z.place(Z.kids[sp], q).every(Number.isFinite), `付く所が数でない: ${sp} ${q}`);
console.log('OK 付けている物だけが、付けた位の絵で見た目になる');

// 部位ごとの表示
const KEY = 'mh_beat_quest_wear_see_v1', set = (v) => { if (v === undefined) delete box[KEY]; else box[KEY] = v; Z.reset(); };
for (const v of [undefined, '{', 'null', '[1]', '5', '{"all":"head","off":[1]}']) { set(v); assert.equal(Object.keys(Z.of(m).ranks).length, 4, `保存が ${v} の時は全部見せる`); }
assert.equal(wrote.length, 0, '読むだけでは書かない');
set('{"v":1,"all":["later"],"off":{"Tiger":["head"],"Mocchi":["future"]},"x":7}');
Z.one('Mocchi', 'head', false); same(Object.keys(Z.of(m).ranks), ['arm-ring', 'inst-bell', 'inst-gear']);
Z.all('hang', false); same(Object.keys(Z.of(m).ranks), ['arm-ring']); Z.all('arm', false); assert.equal(Z.of(m), null, '全部隠すと、装備なしと同じ');
Z.all('arm', true); Z.all('hang', true); same(Object.keys(Z.of(m).ranks), ['arm-ring', 'inst-bell', 'inst-gear'], '全員を戻すと、1体ずつの選びが残る');
same(JSON.parse(box[KEY]), { v: 1, all: ['later'], off: { Tiger: ['head'], Mocchi: ['future', 'head'] }, x: 7 }, '知らない項目・部位を消さない');
assert(wrote.length && wrote.every((k) => k === KEY), '書くのは新しいキーだけ'); assert.equal(signals.length, wrote.length, '替えるたびに、出ている絵へ知らせる');
assert.equal(m.worn.length, 4, '見せなくても、付けている覚えは変わらない');
console.log('OK 部位ごとの表示は、新しいキーだけに書き、知らない項目を残す');

const calc = ['39-beat-quest.jsx', '39-beat-quest-turn.jsx', '39-beat-quest-weapon.jsx', '39-beat-quest-arm.jsx', '39-beat-quest-auto.jsx', '39-beat-gear-common.jsx'].filter((f) => fs.existsSync(path.join(parts, f)));
for (const f of calc) assert(!/WEAR_IN|wear_see|\bm\.worn\b/.test(read(f)), `計算の部品が装備の見た目を読んでいます: ${f}`);
console.log('OK 計算の部品は、装備の見た目を読まない');
