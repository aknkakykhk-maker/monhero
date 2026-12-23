#!/usr/bin/env node
// マルチの「観戦」の道だけを画面いっぱいに出し、曲の決めた時刻で止めて撮る(2026-12-23)。部屋を作らずに、観戦の描き方(77-screen-rhythm-multi.jsx の RhythmWatchLane)を見られる。
//
//   node tools/mode/rhythm-watch-shot.js --song nothing_without_you --at 136650 --view 横 --out a.png [--diff HELL] [--ls '{"キー":"値"}'] [--set '{"laneStyle":"ECLIPSE"}'] [--root 版] [--overlay フォルダ]
//
// 全部のノーツを MARVELOUS で取った人を見ている形にする。道の下地は観戦の画面の中とは違う透け方になるので、ノーツと空中の面の見え方だけを見る。
'use strict';
const path = require('path'), fs = require('fs');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const P = require('./lib/rhythm-play-session');
(async () => {
  const song = arg('song', 'nothing_without_you'), diff = arg('diff', 'HELL'), view = arg('view', '横'), out = path.resolve(arg('out', 'watch.png')), overlay = arg('overlay');
  const p = await P.openPlay({ song, diff, view, from: 5000, lead: 300, raster: true, dpr: 2, root: path.resolve(arg('root', P.ROOT)), overlay: overlay ? { dir: path.resolve(overlay), missing: new Set(), previous: { has: () => true } } : null, settings: { autoEffectDown: false, noteSpeed: 10, laneStyle: 'ECLIPSE', ...JSON.parse(arg('set', '{}')) }, storage: JSON.parse(arg('ls', '{}')) });
  try {
    const { page } = p, r = await page.evaluate(async ({ song, diff, at, wide }) => {
      const s = RHYTHM_SONGS.find(x => x.songId === song), hell = diff === 'HELL' && RHYTHM_HELL_CHARTS[song], chart = { ...s.difficulties[diff], ...(hell || {}) }, judged = new Map();
      chart.notes.forEach((n, i) => { if (n.timeMs < at) judged.set(i, 0); });
      const row = { p: at + RHYTHM_WATCH_LANE_DELAY_MS, get pAt() { return Date.now(); } }; // 届いた時刻をいつも「いま」にして、曲の位置を止める
      RHYTHM_WATCH.view = () => ({ rows: { a: row }, judged: { a: judged }, marks: { a: new Map() }, focus: 'a' });
      document.querySelectorAll('body>*').forEach(e => { e.style.display = 'none'; });
      const box = document.createElement('div'); box.id = 'watchbox'; box.style.cssText = 'position:fixed;inset:0;background:#0b0d18;z-index:99999'; document.body.appendChild(box);
      ReactDOM.createRoot(box).render(React.createElement(RhythmWatchLane, { chart, song: s, wide }));
      await new Promise(done => setTimeout(done, 2500));
      return !!document.querySelector('#watchbox [data-rhythm-watch-lane-road] [data-rhythm-note-canvas]');
    }, { song, diff, at: Number(arg('at', 60000)), wide: view === '横' });
    if (!r || p.errors.length) { console.log(`✗ 観戦の道が出ない ${p.errors.slice(0, 1).join('')}`); process.exitCode = 1; return; }
    fs.mkdirSync(path.dirname(out), { recursive: true }); await page.screenshot({ path: out, scale: 'device' }); console.log(out);
  } finally { await p.browser.close(); }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
