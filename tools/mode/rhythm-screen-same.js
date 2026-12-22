#!/usr/bin/env node
// 2つの版の演奏画面を、時計を止めた同じ瞬間で丸ごと撮り、1画素ずつ比べる(2026-12-23)。公開の印が切なら今と同じ、を確かめるときに使う。
//
//   node tools/mode/rhythm-screen-same.js --base <前の版の作業場所> [--root <後の版>] [--out <写真のフォルダ>] [--ls '{"キー":"値"}'(後の版だけに入れる保存)]
//
// どちらの作業場所も node tools/build.js まで済ませておく。画面の全部(道・背景・マスモン・点数)を比べる。板(WebGL)だけと重さも比べるなら rhythm-frame-step.js --base。
// 曲の進みのゲージだけは本物の時計で伸びるので隠す。違う画素があれば、場所を出して終了コード 1。
'use strict';
const fs = require('fs'), path = require('path');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const P = require('./lib/rhythm-play-session'), sharp = require(path.join(P.ROOT, 'tools/node_modules/sharp'));
const A = arg('base'), B = path.resolve(arg('root', P.ROOT)), OUT = arg('out') ? path.resolve(arg('out')) : '', LS = JSON.parse(arg('ls', '{}'));
if (!A) { console.log('使い方: node tools/mode/rhythm-screen-same.js --base <前の版の作業場所>'); process.exit(1); }
if (OUT) fs.mkdirSync(OUT, { recursive: true });
// 曲・難易度・向き・描画方式・始まり(ms)。空中のある譜面を月蝕・月蝕（固定）・クラシックで、空中の無い譜面を1つ
const CASES = [['deinos_phainein', 'HELL', '縦', 'ECLIPSE', 45000], ['deinos_phainein', 'HELL', '横', 'ECLIPSE', 45000], ['nothing_without_you', 'HELL', '縦', 'ECLIPSE_STILL', 130000], ['nothing_without_you', 'HELL', '横', 'ECLIPSE_STILL', 130000], ['deinos_phainein', 'HELL', '縦', 'CLASSIC', 45000], ['deinos_phainein', 'EXPERT', '縦', 'ECLIPSE', 45000]];
async function shoot(root, [song, diff, view, laneStyle, from], tag, storage) {
  const p = await P.openPlay({ song, diff, view, from, lead: 700, raster: true, step: true, dpr: 2, root, settings: { autoEffectDown: false, laneStyle, eclipseView: true }, storage });
  try {
    const { page } = p; await page.evaluate(ms => window.__mhStep.start(ms), from);
    await page.addStyleTag({ content: '[data-rhythm-song-clock],[data-rhythm-song-clock] *{visibility:hidden!important}' });
    const shots = [];
    for (let k = 0; k < 3; k++) {
      await page.evaluate(async () => { for (let i = 0; i < 40; i++) await window.__mhStep.frame(1000 / 60); });
      const png = await page.screenshot({ type: 'png', scale: 'device', animations: 'disabled' });
      if (OUT && k === 1) fs.writeFileSync(path.join(OUT, `${song}-${diff}-${view}-${laneStyle}-${tag}.png`), png);
      shots.push(await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true }));
    }
    return { shots, errors: p.errors, state: await page.evaluate(() => { const r = window.__mhTestHooks.__mhPerfRun(); return { score: r.score, judged: r.notes.filter(n => n._rhythmFinalJudgment).length }; }) };
  } finally { await p.browser.close(); }
}
(async () => {
  let next = 0, bad = 0; const lines = [];
  await Promise.all([0, 1].map(async () => {
    while (next < CASES.length) {
      const i = next++, c = CASES[i], a = await shoot(path.resolve(A), c, '前', {}), b = await shoot(B, c, '後', LS); let diff = 0; const box = [1e9, 1e9, -1, -1];
      a.shots.forEach((x, k) => { const y = b.shots[k].data, w = x.info.width; for (let q = 0; q < x.data.length; q += 3) if (x.data[q] !== y[q] || x.data[q + 1] !== y[q + 1] || x.data[q + 2] !== y[q + 2]) { diff++; const X = (q / 3) % w, Y = (q / 3 / w) | 0; box[0] = Math.min(box[0], X); box[1] = Math.min(box[1], Y); box[2] = Math.max(box[2], X); box[3] = Math.max(box[3], Y); } });
      const errors = [...a.errors, ...b.errors], ok = !diff && !errors.length && a.state.score === b.state.score && a.state.judged === b.state.judged; if (!ok) bad++;
      lines[i] = `${ok ? '✓' : '✗'} ${c.slice(0, 4).join(' ')}: 3枚で違う画素 ${diff}${diff ? `(${box.map(v => v / 2).join(',')} の中)` : ''}・点 ${a.state.score} → ${b.state.score}・判定 ${a.state.judged} → ${b.state.judged}${errors.length ? `・エラー ${errors[0]}` : ''}`;
    }
  }));
  console.log(lines.join('\n')); console.log(bad ? `✗ ${bad}場面で違う` : '✓ どの場面も同じ'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
