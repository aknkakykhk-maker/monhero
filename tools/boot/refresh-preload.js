// 公開前の新しい見た目(全画面の一新)で、既存の実ブラウザ検査をそのまま回すための読み込み。検査のファイルは変えない。
//
//   NODE_OPTIONS="--require $PWD/tools/boot/refresh-preload.js" node tools/card/<検査>.js
//
// どの検査でも、開くブラウザの窓に「新しいホームを見る」の印(この端末だけ)を最初に入れる。ボットのまっさらなブラウザの中だけで、保存データには触れない。
// quiet-boot-seed.js を使う検査は MH_REFRESH=1 だけでもよい
// 上の使い方は NODE_OPTIONS を書き換えるので、会話の始まりに付けた「本番の Supabase へ出ない」仕組みが外れる。ここで付け直す(2026-12-24)
if (process.env.MH_PRODUCTION_OK !== '1') require('../ci/no-production');
const Module = require('module');
const seed = () => { try { localStorage.setItem('mh_home_refresh_preview_proto', '1'); } catch (_) { /* 開く前の空の頁では入れられない */ } };
const wrap = (obj, name, after) => { const f = obj && obj[name]; if (typeof f !== 'function' || f.mhRefresh) return; const g = async function (...a) { const r = await f.apply(this, a); await after(r); return r; }; g.mhRefresh = true; obj[name] = g; };
const load = Module._load;
Module._load = function (id, ...rest) {
  const m = load.call(this, id, ...rest);
  if (/(^|[\\/])playwright(-core)?$/.test(String(id)) && m && m.chromium) wrap(m.chromium, 'launch', async (b) => { wrap(b, 'newContext', (c) => c.addInitScript(seed)); wrap(b, 'newPage', (p) => p.addInitScript(seed)); });
  return m;
};
