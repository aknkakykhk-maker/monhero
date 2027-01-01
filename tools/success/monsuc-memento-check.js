#!/usr/bin/env node
// モンサクの記念の品の保存 mh_monsuc_memento_v1(56-monsuc-memento.jsx・2026-12-31 社長「飾りとして残す」)を、本物の関数を切り出して確かめる。
//   無い・壊れた値は空 / 知らない id と新しい版の項目を消さずに書き戻す / 同じ育成では1回だけ数える / 読み終わる前に呼んでも消えない /
//   書けなくても止まらない / 2つの窓で前の品が消えない / 読めなかった時は書かない / 引き継ぎのコード(data/mhsave-backup.js)に入り、戻した端末で同じ値になる
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const ROOT = path.resolve(__dirname, '..', '..'); const read = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero', f), 'utf8');
let ng = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) ng += 1; }; const same = (a, b) => JSON.stringify(a) === JSON.stringify(b); const KEY = 'mh_monsuc_memento_v1';
const PART = read('src/parts/56-monsuc-memento.jsx'); const code = PART.slice(PART.indexOf("const MSX_MEMO_KEY"), PART.indexOf('const useMsxMemo'));
const env = (store, o = {}) => { const cx = { Promise, Object, Number, Math, Set, Array, setTimeout, storeGet: async (k, d) => { await new Promise((r) => setTimeout(r, 5)); if (o.readFail) throw new Error('x'); if (o.shut) return d; return k in store ? JSON.parse(JSON.stringify(store[k])) : d; }, storeSet: async (k, v) => { if (o.writeFail) throw new Error('full'); store[k] = JSON.parse(JSON.stringify(v)); return true; }, saveReadState: async (k) => (o.shut ? 'closed' : k in store ? 'ok' : 'none'), ...(o.locks ? { navigator: { locks: o.locks } } : {}) }; vm.runInNewContext(`${code}\nthis.A = { msxMemoNorm, msxMemoAdd, msxMemoKeep, msxMemoLoad };`, cx); return cx.A; };
(async () => {
  const A = env({}); const empty = { v: 1, got: {}, by: {} };
  for (const bad of [null, undefined, 0, 'x', [], [1], { got: 'x' }, { got: [1], by: 3 }, { got: { xmas1: 'a', 'BAD ID': 2, y: -1, z: null, n: 0.5 } }]) check(`無い・壊れた値は空として読む(${JSON.stringify(bad)})`, same(A.msxMemoNorm(bad).got, empty.got) && same(A.msxMemoNorm(bad).by, empty.by));
  const future = { v: 2, got: { xmas1: 2, tanabata9: 4 }, by: { tanabata9: 'r1' }, shelf: { a: 1 } }; const st = { [KEY]: future }; const B = env(st); await B.msxMemoKeep('run-2', ['xmas1']);
  check('知らない id・新しい版の項目を消さずに書き戻す', st[KEY].got.tanabata9 === 4 && st[KEY].got.xmas1 === 3 && st[KEY].by.tanabata9 === 'r1' && same(st[KEY].shelf, { a: 1 }) && st[KEY].v === 2, JSON.stringify(st[KEY]));
  await B.msxMemoKeep('run-2', ['xmas1']); await Promise.all([B.msxMemoKeep('run-2', ['xmas1']), B.msxMemoKeep('run-2', ['xmas1'])]); const C = env(st); await C.msxMemoKeep('run-2', ['xmas1']); check('同じ育成では、何度見ても・開き直しても1回だけ数える', st[KEY].got.xmas1 === 3); await C.msxMemoKeep('run-3', ['xmas1']); check('次の育成でもらうと1つ増える', st[KEY].got.xmas1 === 4);
  const s2 = {}; const D = env(s2); await Promise.all([D.msxMemoKeep('a', ['xmas1']), D.msxMemoKeep('a', ['poct2'])]); check('読み終わる前に続けて呼んでも、どちらも残る', same(s2[KEY], { v: 1, got: { xmas1: 1, poct2: 1 }, by: { xmas1: 'a', poct2: 'a' } }), JSON.stringify(s2[KEY]));
  // 窓を2つ開いている時: 先に読んだ窓が、あとから古い中身で書いても、もう1つの窓でもらった品は消えない
  const s3 = {}; const W1 = env(s3); const W2 = env(s3); await W1.msxMemoLoad(); await W2.msxMemoLoad(); await W2.msxMemoKeep('w2', ['hw1']); await W1.msxMemoKeep('w1', ['xmas1']); check('窓を2つ開いていても、もう1つの窓でもらった品が消えない', same(s3[KEY].got, { hw1: 1, xmas1: 1 }), JSON.stringify(s3[KEY]));
  let turn = Promise.resolve(); const locks = { request: (k, f) => { const r = turn.then(f); turn = r.catch(() => {}); return r; } }; const s4 = {}; const X1 = env(s4, { locks }); const X2 = env(s4, { locks }); await Promise.all([X1.msxMemoKeep('w1', ['xmas1']), X2.msxMemoKeep('w2', ['hw1']), X1.msxMemoKeep('w1', ['hw2'])]); check('2つの窓が同時に書いても、どちらも残る', same(s4[KEY].got, { xmas1: 1, hw1: 1, hw2: 1 }), JSON.stringify(s4[KEY]));
  // 読めなかった時は、空と見なして書かない(前の品が消えるため)。読めるようになったら、次の機会に残す
  for (const [n, o] of [['読むと例外', { readFail: true }], ['保存の場所が開かない', { shut: true }]]) { const st5 = { [KEY]: { v: 1, got: { xmas1: 2 }, by: {} } }; const R = env(st5, o); await R.msxMemoKeep('z', ['hw1']); check(`読めなかった時は書かない(${n})`, same(st5[KEY].got, { xmas1: 2 })); delete o.readFail; delete o.shut; await R.msxMemoKeep('z', ['hw1']); check(`読めるようになったら残す(${n})`, same(st5[KEY].got, { xmas1: 2, hw1: 1 })); }
  { const st6 = { [KEY]: 'こわれた' }; await env(st6).msxMemoKeep('z', ['hw1']); check('形の違う中身は、上書きしない', st6[KEY] === 'こわれた'); }
  let threw = false; try { await env({}, { writeFail: true }).msxMemoKeep('a', ['xmas1']); await env({}, { readFail: true }).msxMemoLoad(); await A.msxMemoKeep('', ['xmas1']); await A.msxMemoKeep('a', null); } catch (e) { threw = true; } check('書けない・読めない・id が無いときも止まらない', !threw);
  const BK = read('data/mhsave-backup.js'); const cut = (a, b) => BK.slice(BK.indexOf(a), BK.indexOf(b)); const ls = { [KEY]: JSON.stringify(st[KEY]), other: 'x' }; const keys = Object.keys(ls);
  const w = { window: { localStorage: { length: keys.length, key: (i) => keys[i], getItem: (k) => ls[k] } }, addExtraBackupKeys() {}, btoa: (x) => Buffer.from(x, 'binary').toString('base64'), atob: (x) => Buffer.from(x, 'base64').toString('binary'), unescape, escape, encodeURIComponent, decodeURIComponent, JSON, Object, Array, String, Error };
  vm.runInNewContext(`${cut('function collectBackupCode()', '  // ── 復元の共通の口')}\nthis.r = decodeBackupCode(collectBackupCode());`, w); check('引き継ぎのコードに入り、戻すと同じ値になる', w.r.keys.includes(KEY) && w.r.data[KEY] === ls[KEY]);
  const core = require('./load.js').load().SUC.events.MEMENTO; const looks = [...PART.slice(PART.indexOf('const MSX_MEMO_LOOK'), PART.indexOf('const msxMemoId')).matchAll(/(\w+): Object\.freeze\(\{ art: '([^']+)'/g)]; check('芯の記念の品には、全部飾りの絵がある', Object.keys(core).every((k) => looks.some((x) => x[1] === k && fs.existsSync(path.join(ROOT, 'monster-hero', x[2])))));
  console.log(ng ? `NG ${ng}件` : 'OK: すべて'); process.exit(ng ? 1 : 0);
})();
