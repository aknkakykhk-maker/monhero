#!/usr/bin/env node
// アイテム一覧の見せ方(mh_item_view_v1)が、データ引き継ぎでどう運ばれるか(2026-12-27)。
//   ① 引き継ぎのファイル・クラウドの両方に、見せ方と持ち物が入る
//   ② 本物の復元の口で戻すと、前の端末の見せ方になり、持ち物の数は変わらない
//   ③ 引き継いだ値が壊れていても・無くても、「小さい・全て」で開ける
// 本物の関数をそのまま動かす(写しを書かない)。保存はこの検査の中のにせ物だけ。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../../monster-hero');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const KEY = 'mh_item_view_v1', DEFAULT = JSON.stringify({ size: 's', tab: 'all' });
let failed = 0;
const ck = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || detail === '' ? '' : ` — ${detail}`}`); if (!ok) failed += 1; };
// ソースから「始まりの行」〜「終わりの行の手前」を取り出す。形が変わって取れなければ、通さずに落ちる
const cut = (src, from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error(`見つからない: ${from}`); return src.slice(a, b); };

const makeStore = (init = {}) => { const m = new Map(Object.entries(init)); return { m, get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(k); } }; };
const backupSrc = read('data/mhsave-backup.js').replace(/\}\)\(\);\s*$/, 'globalThis.__t={collectBackupCode,decodeBackupCode};})();');
const itemSrc = read('src/parts/54-screen-item-inventory.jsx'), cloudSrc = read('src/parts/26-cloud-save.jsx');
const device = (init) => {
  const localStorage = makeStore(init);
  const ctx = { localStorage, window: { localStorage, requestAnimationFrame() {} }, document: { documentElement: {}, readyState: 'loading', addEventListener() {}, querySelectorAll: () => [] }, MutationObserver: class { observe() {} },
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary'), escape, unescape, encodeURIComponent, decodeURIComponent, Blob: function () {}, URL: { createObjectURL: () => '', revokeObjectURL() {} }, setTimeout() {}, console };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(backupSrc, ctx);
  vm.runInContext(`${cut(itemSrc, 'const RFB_ITEM_TABS =', 'const rfbItemCount')}
${cut(cloudSrc, 'const cloudIsOwnKey =', '\nconst cloudSafeId')}
${cut(cloudSrc, 'const cloudCollectLocal =', '\n};')}
};
globalThis.__s={view:()=>JSON.stringify(normalizeItemView(readItemView())),write:writeItemView,cloud:cloudCollectLocal};`, ctx);
  return { store: localStorage, ...ctx.__t, ...ctx.__s, restore: ctx.window.mhApplyBackupRestore };
};

const items = JSON.stringify({ training_ticket: 98765, session_ticket: 3, furn_sofa: 1 });
const old = device({ mh_owned_items: items, mh_breeder_name: '"確かめ"' });
old.write({ size: 'l', tab: 'room' });
ck('前の端末は「大きい・家具」', old.view() === JSON.stringify({ size: 'l', tab: 'room' }), old.view());
const file = old.decodeBackupCode(old.collectBackupCode()), cloud = old.cloud();
ck('引き継ぎのファイルに、見せ方と持ち物が入る', file.keys.includes(KEY) && file.data.mh_owned_items === items);
ck('クラウドに預ける物にも、同じ中身が入る', cloud[KEY] === file.data[KEY] && cloud.mh_owned_items === items);

ck('本物の復元の口が使える', typeof old.restore === 'function');
const moveTo = (value) => {
  const next = device({ mh_owned_items: '{"training_ticket":1}', [KEY]: DEFAULT });
  const data = { ...file.data }; if (value === undefined) delete data[KEY]; else data[KEY] = value;
  next.restore(data, Object.keys(data).filter((k) => k.startsWith('mh_')));
  return next;
};
if (typeof old.restore === 'function') {
  const moved = moveTo(file.data[KEY]);
  ck('引き継いだ先でも「大きい・家具」になり、持ち物の数は前の端末と同じ', moved.view() === old.view() && moved.store.getItem('mh_owned_items') === items, moved.view());
  for (const bad of ['', '{', 'null', '[]', '7', '"l"', '{"size":7,"tab":"nai"}', '{"size":null,"tab":{}}']) {
    const next = moveTo(bad);
    ck(`壊れた値 ${JSON.stringify(bad)} を引き継いでも「小さい・全て」で開け、持ち物は無事`, next.view() === DEFAULT && next.store.getItem('mh_owned_items') === items, next.view());
  }
  const none = moveTo(undefined);
  ck('見せ方の無い古いセーブを戻しても開け、持ち物は無事', none.view() === DEFAULT && none.store.getItem('mh_owned_items') === items, none.view());
}
console.log(failed ? `\n${failed}件のNG` : '\nアイテム一覧の見せ方の引き継ぎ: すべてOK'); process.exit(failed ? 1 : 0);
