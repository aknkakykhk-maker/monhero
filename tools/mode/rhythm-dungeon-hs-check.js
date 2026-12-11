#!/usr/bin/env node
// ビートダンジョンのハクスラの追加(台帳 r1211-012)を確かめる。その1: 図鑑 / その2: 刻印の名前とレア度の見た目 / その3: 付けている物との比べ / その4: 作り直し
//   node tools/mode/rhythm-dungeon-hs-check.js
// 見ること: 公開の印が偽のあいだは見る印の人だけ・保存は新しいキーに足すだけ・前からの持ち物も図鑑に載る・持ち込んだ物は数えない・手がかりに数字を書かない
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };

const src = read('monster-hero/src/parts/39-rhythm-dungeon.jsx');
const screen = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
const ctx = { Math, Date, Number, JSON, Object, Array, Set, String };
vm.createContext(ctx);
vm.runInContext(`${src}\nthis.D={RHYTHM_DUNGEON_CODEX_KEY,rhythmDungeonCodexBases,rhythmDungeonNormalizeCodex,rhythmDungeonCodexAddRun,rhythmDungeonCodexCount,rhythmDungeonCodexHint,RHYTHM_DUNGEON_GEAR_BASES,rhythmDungeonItemName,RHYTHM_DUNGEON_AFFIX_NAMES,RHYTHM_DUNGEON_AFFIXES,rhythmDungeonGearStats,rhythmDungeonCompareItems,rhythmDungeonReforge,rhythmDungeonReforgeCost,RHYTHM_DUNGEON_REFORGE_COST,RHYTHM_DUNGEON_SHARD_GAIN};`, ctx);
const D = ctx.D;

// 図鑑
ok('保存: 新しいキー mh_rhythm_dungeon_collection_v1(図鑑の検査の語 dex を名前に入れない)', D.RHYTHM_DUNGEON_CODEX_KEY === 'mh_rhythm_dungeon_collection_v1');
const bases = D.rhythmDungeonCodexBases();
ok('図鑑: 落ちない物(later)は並べず、レア度の順', bases.every((b) => !b.later) && bases.length === D.RHYTHM_DUNGEON_GEAR_BASES.filter((b) => !b.later).length
  && bases.map((b) => 'NURL'.indexOf(b.rarity)).every((v, i, a) => i === 0 || a[i - 1] <= v));
const empty = D.rhythmDungeonNormalizeCodex(null);
ok('読み込み: 無い・壊れているときは空', Object.keys(empty.seen).length === 0 && Object.keys(D.rhythmDungeonNormalizeCodex({ seen: [1, 2] }).seen).length === 0 && Object.keys(D.rhythmDungeonNormalizeCodex('x').seen).length === 0);
const n1 = D.rhythmDungeonNormalizeCodex({ seen: { mochi_band: 3.7, zzz: 5, ham_pouch: 'a', tiger_claw: -1, golem_plate: 1e9 } });
ok('読み込み: 知らない元・数でない値・0以下は捨てる・上限で止める', n1.seen.mochi_band === 3 && !('zzz' in n1.seen) && !('ham_pouch' in n1.seen) && !('tiger_claw' in n1.seen) && n1.seen.golem_plate === 99999);
const gear = { items: [{ uid: 'aaaa1', base: 'suezo_lens' }, { uid: 'aaaa2', base: 'mochi_band' }], shards: 0 };
const n2 = D.rhythmDungeonNormalizeCodex({ seen: { mochi_band: 4 } }, gear);
ok('読み込み: 前からの持ち物も1として載る(記録がある物はそのまま)', n2.seen.suezo_lens === 1 && n2.seen.mochi_band === 4);
const run = { v2: true, carried: ['c1'], loot: [{ uid: 'c1', base: 'golem_plate' }, { uid: 'n1', base: 'mochi_band' }, { uid: 'n2', base: 'mochi_band' }, { uid: 'n3', base: 'nope' }] };
const a1 = D.rhythmDungeonCodexAddRun({ seen: { mochi_band: 1 } }, run);
ok('潜りの終わり: 拾った物だけ数える(持ち込んだ物・知らない物は数えない)', a1.seen.mochi_band === 3 && !('golem_plate' in a1.seen) && !('nope' in a1.seen));
ok('潜りの終わり: 今の潜り(v2 なし)は数えない', Object.keys(D.rhythmDungeonCodexAddRun(null, { loot: [{ uid: 'x', base: 'mochi_band' }] }).seen).length === 0);
const cnt = D.rhythmDungeonCodexCount({ seen: { mochi_band: 2, monol_mirror: 1 } });
ok('数: 集めた数 / 全部の数', cnt.have === 2 && cnt.all === bases.length);
ok('手がかり: どの元にも1行あり、数字の確率を書かない', bases.every((b) => { const h = D.rhythmDungeonCodexHint(b); return h && !/%|％/.test(h) && h.length <= 24; }));

// 画面と保存の窓口
ok('公開の印: 図鑑は偽(社長の OK のあとに入れる)', /const RHYTHM_DUNGEON_CODEX_RELEASE = false;/.test(screen));
ok('公開の前: 見る印(端末だけ)を入れた人だけにタブを出す', /rhythmDungeonCodexOn = \(\) => RHYTHM_DUNGEON_CODEX_RELEASE === true \|\| rhythmDungeonHsPreviewOn\(\)/.test(screen) && /codexOn \? \[\['codex', '図鑑'\]\] : \[\]/.test(screen));
ok('保存の窓口: 読む・書くのは図鑑のキーだけ足す', /storeGet\(RHYTHM_DUNGEON_CODEX_KEY, null\)/.test(screen) && /if \('codex' in patch\) await storeSet\(RHYTHM_DUNGEON_CODEX_KEY, patch\.codex\)/.test(screen));
ok('潜りの終わり: 違う遊びの潜りだけ図鑑へ足す', /if \(run && run\.v2\) \{[\s\S]{0,200}codex: rhythmDungeonNormalizeCodex\(rhythmDungeonCodexAddRun\(st\.codex, run\), home\.gear\)/.test(screen));
ok('画面: まだの物は名前を出さない(？？？)', /got \? b\.name : '？？？'/.test(screen));

// その2: 刻印の名前
const it0 = { base: 'mochi_band', affixes: [] };
const it1 = { base: 'mochi_band', affixes: [{ k: 'life', v: 50 }] };
const it2 = { base: 'golem_plate', affixes: [{ k: 'boss', v: 10 }, { k: 'heal', v: 20 }] };
ok('名前: 刻印なしは元の名前のまま', D.rhythmDungeonItemName(it0) === 'もち肌の腕輪');
ok('名前: 1つめの刻印が頭・2つめが後ろ', D.rhythmDungeonItemName(it1) === '頑丈な もち肌の腕輪' && D.rhythmDungeonItemName(it2) === '狩人の 番人の石の胸当て・泉');
ok('名前: 公開の印が偽(named=false)なら元の名前', D.rhythmDungeonItemName(it2, false) === '番人の石の胸当て');
ok('名前: 刻印の種類すべてに言葉がある(頭4字・後ろ2字まで)', D.RHYTHM_DUNGEON_AFFIXES.every((a) => { const n = D.RHYTHM_DUNGEON_AFFIX_NAMES[a.k]; return n && n.pre.length <= 4 && n.suf.length <= 2; }));
const longest = Math.max(...D.RHYTHM_DUNGEON_GEAR_BASES.map((b) => b.name.length)) + 4 + 1 + 3;
ok('名前: いちばん長い名前でも 16 字まで', longest <= 16, `${longest}字`);
ok('名前: 知らない元は空', D.rhythmDungeonItemName({ base: 'zzz', affixes: [] }) === '');
const st = { loot: [{ uid: 'a', base: 'mochi_band', affixes: [{ k: 'life', v: 50 }], plus: 0 }], gear: { arm: 'a' } };
ok('数字: 名前を付けても効果は同じ(名前は保存しない)', D.rhythmDungeonGearStats(st).life === 150 && !/rhythmDungeonItemName[^\n]*storeSet/.test(src));
ok('公開の印: 刻印の名前は偽', /const RHYTHM_DUNGEON_NAMES_RELEASE = false;/.test(screen) && /rhythmDungeonNamesOn = \(\) => RHYTHM_DUNGEON_NAMES_RELEASE === true \|\| rhythmDungeonHsPreviewOn\(\)/.test(screen));
ok('画面: 拾った画面・装備の中身・店で同じ名前を出す', (screen.match(/rhythmDungeonShownName\((it|sel)\)/g) || []).length >= 3);

// その3: 比べ
const band = { uid: 'b1', base: 'mochi_band', affixes: [{ k: 'life', v: 50 }], plus: 0 };     // 最大ライフ 150
const band2 = { uid: 'b2', base: 'mochi_band', affixes: [{ k: 'score', v: 2 }], plus: 2 };     // 最大ライフ 120・点数 2
const claw = { uid: 'c1', base: 'tiger_claw', affixes: [], plus: 0 };                            // 50コンボ 3
const c1 = D.rhythmDungeonCompareItems(band2, band);
ok('比べ: 下がる所は ▼・上がる所は ▲', JSON.stringify(c1.map((r) => [r.up, r.text])) === JSON.stringify([[false, '最大ライフ −30'], [true, '点数 +2%']]), JSON.stringify(c1));
ok('比べ: 枠があいていれば全部 ▲', D.rhythmDungeonCompareItems(band, null).every((r) => r.up) && D.rhythmDungeonCompareItems(band, null)[0].text === '最大ライフ +150');
ok('比べ: 同じ物なら何も出ない', D.rhythmDungeonCompareItems(band, band).length === 0);
const c3 = D.rhythmDungeonCompareItems(claw, band);
ok('比べ: 違う種類の効果も数字で並ぶ', c3.some((r) => !r.up && r.text === '最大ライフ −150') && c3.some((r) => r.up && r.text === '50コンボごとの点数 +3%'));
const lens = { uid: 'l1', base: 'suezo_lens', affixes: [], plus: 0 }, plate = { uid: 'p1', base: 'golem_plate', affixes: [], plus: 0 };
const c4 = D.rhythmDungeonCompareItems(lens, plate);
ok('比べ: 数字でない効果は説明の文で ▲▼', c4.some((r) => r.up && /幕が半分/.test(r.text)) && c4.some((r) => !r.up && /MISS を GOOD に/.test(r.text)), JSON.stringify(c4));
ok('比べ: ボスの階の減りは数字が大きいほど ▲(減りが少ない)', D.rhythmDungeonCompareItems({ uid: 'x1', base: 'mochi_band', affixes: [{ k: 'boss', v: 10 }], plus: 0 }, { uid: 'x2', base: 'mochi_band', affixes: [], plus: 0 })[0].text === 'ボスの階の減り −10%');
ok('公開の印: 比べは偽', /const RHYTHM_DUNGEON_COMPARE_RELEASE = false;/.test(screen) && /rhythmDungeonCompareOn = \(\) => RHYTHM_DUNGEON_COMPARE_RELEASE === true \|\| rhythmDungeonHsPreviewOn\(\)/.test(screen));

// その4: 作り直し(社長 r1211-018 Q2: 分解でもらう数の3倍)
ok('作り直し: 値段は分解でもらう数の3倍(6/12/24/45)', ['N', 'U', 'R', 'L'].every((r) => D.RHYTHM_DUNGEON_REFORGE_COST[r] === D.RHYTHM_DUNGEON_SHARD_GAIN[r] * 3) && D.RHYTHM_DUNGEON_REFORGE_COST.L === 45);
const rg = { items: [
  { uid: 'rf0001', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 60 }, { k: 'boss', v: 10 }], plus: 1, floor: 5 },
  { uid: 'rf0002', base: 'mochi_band', rarity: 'N', affixes: [], plus: 0, floor: 1 },
], shards: 30 };
ok('作り直し: 刻印の無い物は作れない(値段 0)', D.rhythmDungeonReforgeCost(rg.items[1]) === 0 && D.rhythmDungeonReforge(rg, 'rf0002', 0).ok === false);
const seq = (arr) => { let i = 0; return () => arr[i++ % arr.length]; };
const r1 = D.rhythmDungeonReforge(rg, 'rf0001', 1, seq([0, 0.999]));
ok('作り直し: 選んだ刻印だけ変わり、ほかの刻印と同じ種類にならない・かけら −24', r1.ok && r1.gear.shards === 6 && r1.gear.items[0].affixes[0].k === 'life' && r1.gear.items[0].affixes[0].v === 60 && r1.gear.items[0].affixes[1].k !== 'life', JSON.stringify(r1.gear.items[0].affixes));
ok('作り直し: 数字は落とし物と同じ幅', r1.after && (() => { const a = D.RHYTHM_DUNGEON_AFFIXES.find((x) => x.k === r1.after.k); return r1.after.v >= a.lo && r1.after.v <= a.hi; })());
ok('作り直し: 鍛えた数・元・レア度は変わらない', r1.gear.items[0].plus === 1 && r1.gear.items[0].base === 'golem_plate' && r1.gear.items[0].rarity === 'R');
ok('作り直し: かけらが足りなければ何もしない', D.rhythmDungeonReforge({ ...rg, shards: 23 }, 'rf0001', 0).ok === false && D.rhythmDungeonReforge({ ...rg, shards: 23 }, 'rf0001', 0).gear.shards === 23);
ok('作り直し: 番号が範囲外なら何もしない', D.rhythmDungeonReforge(rg, 'rf0001', 2).ok === false && D.rhythmDungeonReforge(rg, 'rf0001', -1).ok === false);
const many = new Set(); for (let t = 0; t < 200; t++) { const r = D.rhythmDungeonReforge(rg, 'rf0001', 0); many.add(r.after.k); if (r.after.k === 'boss') ng++; }
ok('作り直し: いろいろな種類が出る(同じ物と重ならない)', many.size >= 3 && !many.has('boss'), [...many].join());
ok('公開の印: 作り直しは偽', /const RHYTHM_DUNGEON_REFORGE_RELEASE = false;/.test(screen) && /rhythmDungeonReforgeOn = \(\) => RHYTHM_DUNGEON_REFORGE_RELEASE === true \|\| rhythmDungeonHsPreviewOn\(\)/.test(screen));
ok('画面: 作り直すは2回押す(1回目は値段)', /armed \? `かけら \$\{rc\}` : '作り直す'/.test(screen));

console.log(ng ? `NG ${ng} 件` : '全部 OK');
process.exit(ng ? 1 : 0);
