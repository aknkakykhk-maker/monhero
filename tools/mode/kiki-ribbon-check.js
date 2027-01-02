#!/usr/bin/env node
// ききのリボン(社長 12/17・台帳 r1217-008)を確かめる。
//   node tools/mode/kiki-ribbon-check.js
// 見ること: ダンジョンは案A「押し切り」(点数 +2/+3/+4/+6%・最大ライフ 0/−20/−40/−60・減らす分は鍛えても増えない)・
//   付け外しや呪いでライフが増えない・ビートクエストは案b「割合と固定」(攻撃 +3〜6% と 攻撃(固定) +12〜22。2027-01-02 に +6〜12 から上げた・r1226-930)・
//   ききのお守りは並べて残す(案1)・絵は作り直しの _v2 から作った4枚。保存キーは足さない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const ctx = { Math, Date, Number, JSON, Object, Array, Set, String };
vm.createContext(ctx);
vm.runInContext(`${read('monster-hero/src/parts/39-rhythm-dungeon.jsx')}\nthis.D={RHYTHM_DUNGEON_GEAR_BY_ID,RHYTHM_DUNGEON_LIFE,rhythmDungeonGearStats,rhythmDungeonEquip,rhythmDungeonRollItem};`, ctx);
const D = ctx.D;
const R = ['n', 'u', 'r', 'l'], SCORE = [2, 3, 4, 6], CUT = [0, 20, 40, 60];
R.forEach((r, i) => {
  const b = D.RHYTHM_DUNGEON_GEAR_BY_ID[`kiki_ribbon_${r}`];
  ok(`ダンジョン: ききのリボン(${'NURL'[i]})はお守りの枠・名前と絵`, !!b && b.slot === 'charm' && b.rarity === 'NURL'[i] && b.name === 'ききのリボン' && b.art.src === `images/accessory/kiki-ribbon-${'NURL'[i]}.webp`);
  for (const plus of [0, 5]) {
    const st = D.rhythmDungeonGearStats({ loot: [{ uid: 'k', base: `kiki_ribbon_${r}`, rarity: 'NURL'[i], plus }], gear: { charm: 'k' } });
    ok(`ダンジョン: ${'NURL'[i]} +${plus} は点数 +${SCORE[i]}%・最大ライフ −${CUT[i]}(鍛えても変わらない)`, st.score === SCORE[i] && st.life === -CUT[i] && st.lifeCut === CUT[i]);
  }
});
{ // 付け外しでライフが増えない(始まりのライフ 1000 のまま付ける → 940 → 外す → 1000)
  const L = D.RHYTHM_DUNGEON_LIFE, loot = [{ uid: 'k', base: 'kiki_ribbon_l', rarity: 'L' }, { uid: 'm', base: 'ham_pouch', rarity: 'N' }];
  const a = D.rhythmDungeonEquip({ loot, gear: {}, life: L, maxLife: L }, 'k');
  const b = D.rhythmDungeonEquip(a, 'm');
  ok('ダンジョン: 伝説を付けると最大ライフ 1000 → 940・外すと最大ライフだけ 1000 に戻り、今のライフは増えない', a.maxLife === L - 60 && a.life === L - 60 && b.maxLife === L && b.life === L - 60, `${a.maxLife}/${a.life} → ${b.maxLife}/${b.life}`);
  const hurt = { loot, gear: {}, life: 500, maxLife: L }; let x = hurt;
  for (let k = 0; k < 5; k++) x = D.rhythmDungeonEquip(D.rhythmDungeonEquip(x, 'k'), 'm');
  ok('ダンジョン: 付け替えを繰り返してもライフは回復しない(500 のまま)', x.life === 500 && x.maxLife === L, `${x.life}/${x.maxLife}`);
  const band = D.rhythmDungeonEquip({ loot: [{ uid: 'b', base: 'mochi_band', rarity: 'N' }], gear: {}, life: 500, maxLife: L }, 'b');
  ok('ダンジョン: 増やす物(もち肌の腕輪 +100)は今までどおり今のライフにも足す', band.maxLife === L + 100 && band.life === 600);
}
{ // ききのお守りは並べて残す(案1)
  const c = D.RHYTHM_DUNGEON_GEAR_BY_ID.charm_kiki;
  ok('ダンジョン: ききのお守り(1曲に3回 MISS を GOOD)はそのまま残る', !!c && c.rarity === 'L' && c.fx.shield === 3);
}
const T = read('monster-hero/src/parts/39-beat-quest-turn.jsx');
R.forEach((r, i) => {
  const m = T.match(new RegExp(`id: 'kiki_ribbon_${r}', slot: 'charm', rarity: '${'NURL'[i]}', name: 'ききのリボン', flat: Object\\.freeze\\(\\{ atkFlat: (\\d+) \\}\\), weekAtk: (\\d+), fx: \\{ atk: ([0-9.]+) \\}`));
  ok(`ビートクエスト: ききのリボン(${'NURL'[i]})は攻撃 +${3 + i}% と 攻撃(固定) +${[12, 15, 18, 22][i]}`, !!m && Number(m[1]) === [12, 15, 18, 22][i] && Number(m[2]) === 6 + 2 * i /* 今週のボスは前の数のまま */ && Number(m[3]) === (3 + i) / 100);
});
const G = read('monster-hero/src/parts/39-beat-quest-gear-ui.jsx');
// 絵は位の順(台帳 r1217-009 追記1): Ⅰ〜Ⅳ はダンジョンと同じ4枚(N・U・R・L)、Ⅴ〜Ⅹ は t05〜t10。4つの土台とも同じ並び
ok('ビートクエスト: 絵は位の順(Ⅰ〜Ⅳ はダンジョンと同じ4枚・Ⅴ〜Ⅹ は t05〜t10)', G.includes(`const BQG_KIKI_RIBBON_ART = Object.freeze([${['N', 'U', 'R', 'L', 't05', 't06', 't07', 't08', 't09', 't10'].map((x) => `'images/accessory/kiki-ribbon-${x}.webp'`).join(', ')}]);`)
  && R.every((r) => G.includes(`kiki_ribbon_${r}: BQG_KIKI_RIBBON_ART`))
  && ['t05', 't06', 't07', 't08', 't09', 't10'].every((x) => fs.existsSync(path.join(root, `monster-hero/images/accessory/kiki-ribbon-${x}.webp`))));
ok('絵の4枚があり、作り直しの _v2 から作る(旧版は使わない)', 'NURL'.split('').every((x) => fs.existsSync(path.join(root, `monster-hero/images/accessory/kiki-ribbon-${x}.webp`)))
  && /bq_acc_kiki_ribbon_\{r\}_v2\.png/.test(read('tools/art/kiki-ribbon-cut.py')));
const all = ['39-rhythm-dungeon', '39-beat-quest-turn', '39-beat-quest-gear-ui'].map((f) => read(`monster-hero/src/parts/${f}.jsx`)).join('\n');
ok('保存キーを足さない(kiki の mh_ キーが無い)', !/'mh_[a-z0-9_]*kiki[a-z0-9_]*'/.test(all));
console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
