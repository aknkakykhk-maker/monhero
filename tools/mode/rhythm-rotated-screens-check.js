#!/usr/bin/env node
// 端末は縦のまま「横画面にする」で絵を回した状態で、どの画面も「送れる・押せる・戻れる」かを見張る。
//
//   node tools/mode/rhythm-rotated-screens-check.js                     320×568(いちばん小さい画面)で全部の組を同時に
//   node tools/mode/rhythm-rotated-screens-check.js --only solo,multi   組を絞る(組の名前は rhythm-rotated-scenes.js)
//   node tools/mode/rhythm-rotated-screens-check.js --size 390x844      大きさを替える(375x667・390x844)
//   SHOT_DIR=<フォルダ> で、測った画面を全部撮る
//
// 【なぜ要るか】2026-12-22 社長「よく縦横ボタンで横にした画面の不具合が多いからそっちもちゃんと見るようにしてね」。
//   端末を本当に横にしたときと違い、回した画面では次の2つが起きる。どちらも実際に押せない・送れない画面を作っていた:
//   ・overflow-x:hidden と overflow-y:auto を一緒に付けた箱は、指で縦に送れない(tools/site-source.html の回転の節で一度に直してある)
//   ・vh で決めた高さは端末の縦の長さのままなので、回した画面より大きくなる(var(--mh-vh) を使う)
// 【入れ忘れ】回せる画面(gameState・マルチの段・ダンジョンの画面)を足して、rhythm-rotated-scenes.js に場面を足していなければ NG。
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { ROOT, open, measure } = require('./rhythm-rotated-lib');
const { GROUPS, kit } = require('./rhythm-rotated-scenes');
const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : ''; };
const only = opt('--only').split(',').filter(Boolean);
const size = (opt('--size') || '320x568').split('x').map(Number);
const SHOT_DIR = process.env.SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed += 1; };

// ---- 一覧に入れ忘れが無いか(ブラウザなし) ----
// 開かない理由がある物だけ、理由つきで書く
const NOT_OPENED = {
  'state:RHYTHM_DEBUG': 'デバッグだけの画面', 'state:RHYTHM_DEBUG_SELECT': 'デバッグだけの画面',
  'state:RHYTHM_INFO': '公開前の案内。公開後は開く道が無い(60-app.jsx の RHYTHM_MODE_PUBLIC_RELEASE)',
  'state:RHYTHM_HUB': '公開前。体験版は入口を通らずお話から始まる(公開の時に、クエストの組へ場面を足す)',
  'step:leaving': '部屋を出る途中の一瞬', 'step:waiting': '演奏のあと全員を待つ間だけ(出口は結果と同じ部品)', 'step:shuffle': '曲を決める抽選の数秒の演出',
};
const read = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const covered = new Set(GROUPS.flatMap((g) => [...(g.covers || []), ...(g.scenes || []).flatMap((x) => x.covers)]));
const found = new Set([
  ...[...read('60-app.jsx').matchAll(/gameState *=== *'(RHYTHM_[A-Z_]+)'/g)].map((m) => `state:${m[1]}`),
  ...[...read('77-screen-rhythm-multi.jsx').matchAll(/data-rhythm-multi-step="([a-z]+)"/g)].map((m) => `step:${m[1]}`),
  ...[...read('80-screen-rhythm-dungeon.jsx').matchAll(/data-rhythm-dungeon="([a-z]+)"/g)].map((m) => `dungeon:${m[1]}`),
]);
const missing = [...found].filter((k) => !covered.has(k) && !NOT_OPENED[k]);
check(`回せる画面 ${found.size}種が、場面の一覧(rhythm-rotated-scenes.js)に全部ある`, found.size > 20 && missing.length === 0, missing.join(' / '));

// ---- 実際に回して測る ----
let playwright;
try { playwright = require('playwright'); } catch (e) { try { playwright = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので、開いて確かめられません'); process.exit(failed ? 1 : 0); } }
const runGroup = async (g, out) => {
  const lines = []; const t0 = Date.now(); let n = 0;
  const visit = async (s, name, opts) => {
    if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await s.page.screenshot({ path: path.join(SHOT_DIR, `${g.id}-${String(n).padStart(2, '0')}-${name.replace(/[\s/→()]+/g, '_')}-${size.join('x')}.png`) }); }
    n += 1;
    const bad = await measure(s, opts);
    lines.push([`${g.name}: ${name}`, bad.length === 0, bad.join(' / ')]);
  };
  let s = null;
  try {
    s = await open({ playwright, size, out, init: g.init, socket: g.socket });
    if (g.walk) { await s.page.goto(s.pageUrl).catch(() => {}); await g.walk(s, (name) => visit(s, name, { exit: false }), (m) => lines.push([`${g.name}: ${m}`, false, ''])); }
    else {
      await s.boot();
      const t = kit(s);
      for (const sc of g.scenes) {
        const ok = await sc.go(t).catch((e) => { lines.push([`${g.name}: ${sc.id}`, false, String(e.message || e).split('\n')[0]]); return null; });
        if (ok === null) continue;
        if (!ok) { lines.push([`${g.name}: ${sc.id}`, false, '開けなかった(入口が変わったら rhythm-rotated-scenes.js を直す)']); continue; }
        await visit(s, sc.id, { exit: sc.exit !== false });
      }
    }
  } catch (e) { lines.push([`${g.name}: 最後まで進める`, false, String((e && e.message) || e).split('\n')[0]]); }
  finally { if (s) await s.close(); }
  return { lines, n, sec: Math.round((Date.now() - t0) / 1000) };
};

(async () => {
  const groups = GROUPS.filter((g) => !only.length || only.includes(g.id));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-rot-'));
  // 待っている時間がほとんどなので、CPU の数より少し多く同時に開く
  const lanes = Math.max(1, Math.min(groups.length, Number(process.env.MH_CHECK_PAGES) || Math.min(7, os.cpus().length + 3)));
  const queue = groups.map((g, i) => [g, i]); const results = [];
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { const [g, i] = queue.shift(); results[i] = await runGroup(g, out); } }));
  results.forEach((r, i) => { r.lines.forEach((l) => check(...l)); console.log(`INFO: ${groups[i].name} … ${r.n}画面 ${r.sec}秒`); });
  fs.rmSync(out, { recursive: true, force: true });
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
