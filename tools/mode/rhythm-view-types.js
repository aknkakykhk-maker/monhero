#!/usr/bin/env node
// ノーツの種類ごとの拡大写真を、本物の演奏画面から切り出す(2026-12-22 社長「ノーツ自体の綺麗さは月蝕を参考にしたいね」の前後を見るため)。
//
//   node tools/mode/rhythm-view-types.js --out <フォルダ> --view 横 --find <控えの json> --versions now=<置き場>:<重ね置き>:still        … 1版で、種類ごとの「撮る瞬間」を探して撮る
//   node tools/mode/rhythm-view-types.js --out <フォルダ> --view 横 --times <控えの json> --versions ac=…:…:ac,new=…:…:clear            … 控えた瞬間と同じコマ・同じ範囲を、ほかの版で撮る
//
//   版は「名前=ゲームの置き場:作りかけの部品のフォルダ(空でもよい):見た目(rhythm-view-shots.js の LOOKS)」。
//   「撮る瞬間」= ほかのノーツと重ならず、判定線の少し手前に来たコマ。叩いた光・点数・判定の文字は、板の質感の邪魔になるので消す。
//   出る物: <種類>-<版>.png(iPhone と同じ3倍の細かさ)。並べるのは docs/progress/beat/clear-view-2026-12-22/types-sheet.js
'use strict';
const fs = require('fs'), path = require('path');
const S = require('./lib/rhythm-play-session'), { lookOf, teamStorage } = require('./rhythm-view-shots'), sharp = require(path.join(S.ROOT, 'tools/node_modules/sharp'));
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const D = 3, SIZE = { 横: [150, 78], 縦: [112, 84] };
// 曲・始め(ms)・長さ(秒)・そこで探す種類(1曲に全部は無い)
const PLAN = [
  { song: 'deinos_phainein', from: 30500, sec: 32, kinds: ['タップ', 'ホールド', '左フリック', '右フリック', 'CHAIN SLIDE', '空中のタップ', '空中のフリック', '空中スライド', 'モンスターノーツ'] },
  { song: 'the_city_beneath_the_comets_full', from: 33300, sec: 10, kinds: ['スライド', '上フリック'] },
];
// 描き手(drawNote)へ渡された位置を、種類の名前と一緒に控える。判定の字とコンボの数は舞台の canvas が描くので、その描き手を止める
const HOOK = () => {
  const R = RHYTHM_CANVAS_RENDERER, draw = R.drawNote.bind(R); window.__h = []; try { RHYTHM_STAGE_HUD.stop(); } catch (e) {} R.drawHits = () => 0; if (R.drawSkyHits) R.drawSkyHits = () => 0;
  const nameOf = (n, mon) => {
    if (mon) return 'モンスターノーツ';
    if (rhythmNoteIsSlide(n)) return rhythmSlideHasSky(n) ? (rhythmSlideSkyAt(n, n.timeMs) > .5 ? '空中スライド' : '') : rhythmNoteIsNodeBand(n) ? 'CHAIN SLIDE' : 'スライド';
    const sky = Number(n.skyHeight) > 0;
    if (rhythmNoteVisualType(n) === 'FLICK') return sky ? '空中のフリック' : { left: '左フリック', right: '右フリック' }[rhythmFlickDir(n)] || '上フリック';
    return n.type === 'HOLD' ? (sky ? '' : 'ホールド') : sky ? '空中のタップ' : 'タップ';
  };
  R.drawNote = (n, g, op) => {
    if (g.head) window.__h.push({ kind: nameOf(n, !!op.monster), sky: rhythmNoteIsSlide(n) ? rhythmSlideSkyAt(n, n.timeMs) > .5 : Number(n.skyHeight) > 0, cx: g.head.cx, cy: g.head.cy, w: g.head.w, busy: !!op.pressed || op.pop != null || !!op.failed });
    return draw(n, g, op);
  };
};
// 探す種類が「撮る瞬間」に来るまで進める(ページの中で回すので速い)
const SEEK = async ({ want, max, wait, near, line, sky, width }) => {
  for (let n = 1; n <= max; n++) {
    window.__h.length = 0; await window.__mhStep.frame(1000 / 60); if (n <= wait) continue;
    const all = window.__h, hits = all.filter(h => want.includes(h.kind) && !h.busy && h.cx > 70 && h.cx < width - 70 && Math.abs((h.sky ? sky : line) - h.cy - near) < 9
      && !all.some(q => q !== h && Math.abs(q.cy - h.cy) < 42 && Math.abs(q.cx - h.cx) < (q.w + h.w) / 2 + 24));
    if (hits.length) return { n, hits };
  }
  return { n: max, hits: [] };
};
async function run({ name, root, overlay, look }, view, times, out) {
  const L = lookOf(look), got = {}, [W, H] = SIZE[view];
  await Promise.all(PLAN.map(async ({ song, from, sec, kinds }) => {
    const p = await S.openPlay({ song, diff: 'HELL', view, from, lead: 700, raster: true, step: true, dpr: D, root, overlay: overlay ? { dir: path.resolve(overlay), missing: new Set(), previous: { has: () => true } } : null, settings: { autoEffectDown: false, ...L.set }, storage: { ...teamStorage, ...L.ls } });
    try {
      const { page } = p; await page.evaluate(ms => window.__mhStep.start(ms), from); await page.evaluate(HOOK);
      await page.addStyleTag({ content: '[data-rhythm-judgment-display],[data-rhythm-sky-judgment-display],[data-rhythm-tap-judgments],[data-rhythm-combo-box],[data-rhythm-combo-milestone],[data-rhythm-hit-layer]{display:none!important}' });
      const box = await page.evaluate(() => { const r = document.querySelector('[data-rhythm-play-area]').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, line: RHYTHM_JUDGMENT_LINE_Y.ratio * r.height, sky: rhythmSkyLineRatio() * r.height }; });
      const snap = async (at, list) => {
        const shot = await page.screenshot({ type: 'png', scale: 'device' });
        for (const [kind, h] of list) {
          const x = box.x + Math.max(0, Math.min(box.width - W, h.cx - W / 2)), y = Math.max(0, box.y + h.cy - H * .64), region = { left: Math.round(x * D), top: Math.round(y * D), width: W * D, height: H * D };
          await sharp(shot).extract(region).png().toFile(path.join(out, `${kind}-${name}.png`)); got[kind] = { song, at, ms: Math.round(from + at * 1000 / 60), cx: +h.cx.toFixed(1), cy: +h.cy.toFixed(1), w: +h.w.toFixed(1) };
        }
      };
      let at = 0; const max = Math.round(sec * 60);
      if (times) {
        const plan = kinds.filter(k => times[k]).sort((a, b) => times[a].at - times[b].at);
        for (const k of plan) { if (times[k].at > at) { await page.evaluate(async n => { for (let i = 0; i < n; i++) { window.__h.length = 0; await window.__mhStep.frame(1000 / 60); } }, times[k].at - at); at = times[k].at; } await snap(at, [[k, times[k]]]); }
      } else {
        let want = kinds.slice();
        while (want.length && at < max) { const r = await page.evaluate(SEEK, { want, max: max - at, wait: at ? 0 : 42, near: view === '縦' ? 40 : 34, line: box.line, sky: box.sky, width: box.width }); at += r.n; const list = [...new Map(r.hits.map(h => [h.kind, h]))]; if (list.length) await snap(at, list); want = want.filter(k => !got[k]); }
      }
      const miss = kinds.filter(k => !got[k]); if (miss.length) console.log(`  ${name} ${song}: 撮れなかった ${miss.join('・')}`);
      if (p.errors.length) console.log(`  ${name} ${song}: 画面のエラー ${p.errors[0]}`);
    } finally { await p.browser.close(); }
  }));
  return got;
}
(async () => {
  const out = path.resolve(arg('out', '.')), view = arg('view', '横'), times = arg('times') ? JSON.parse(fs.readFileSync(arg('times'), 'utf8')) : null; fs.mkdirSync(out, { recursive: true });
  const list = arg('versions').split(',').map(v => { const k = v.indexOf('='), [root, overlay, look] = v.slice(k + 1).split(':'); return { name: v.slice(0, k), root: root || S.ROOT, overlay, look }; });
  for (const v of list) { const t = Date.now(), got = await run(v, view, times, out); if (arg('find')) fs.writeFileSync(arg('find'), JSON.stringify(got, null, 1)); console.log(`${v.name} ${view} ${((Date.now() - t) / 1000).toFixed(0)}秒: ${Object.entries(got).map(([k, h]) => `${k} ${(h.ms / 1000).toFixed(2)}秒(幅${h.w})`).join(' / ')}`); }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
