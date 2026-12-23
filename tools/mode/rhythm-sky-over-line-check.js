#!/usr/bin/env node
// 空中のノーツ(スライドの空中にある部分も)が、空中の線の「上」に描かれているかを、本物の演奏画面で確かめる(2026-12-23)。
//
//   node tools/mode/rhythm-sky-over-line-check.js [--root <見る版の置き場>]
//
// 【なぜ要るか】
//   社長 12/23「なんかいまのは空中が空中レーンの上にあるけど新しいのって下にない？」。上がるスライドの坂を描いたあとに空中の線を重ね直していて、空中のスライドが線の下をくぐって見えた。
//   決まりは「地上のノーツは線の下・空中のノーツは線の上」(r1119-165 追記4)。地上の側は rhythm-sky-line-front-check.js、空中の側はこれが見張る。
// 【見る物】 ふだんの月蝕 / 見やすい視点(縦・横) / SINGULARITY + 見やすい視点。上がる・下がるスライドが同じ時刻に並ぶ場面(kiss_mystery HELL 98.2秒から)
//   1 描く順 … どのコマでも、地上のノーツと床の側 → 空中の線 → 空中のノーツ
//   2 画素 … 線と交わる所で、空中にある部分は線を隠し(線の水色が見えない)、床に着いた部分は線の下を通る(水色のまま。ふだんの月蝕は、床の部分も線の上なので見ない)
'use strict';
const fs = require('fs'), path = require('path');
const HERE = path.resolve(__dirname, '../..'), at = process.argv.indexOf('--root'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : HERE;
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
if (!fs.existsSync(path.join(ROOT, 'monster-hero/data/rhythm-mode.js'))) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
let P; try { P = require('./lib/rhythm-play-session'); require(path.join(HERE, 'tools/node_modules/playwright')); } catch { console.log('SKIP playwright が無いので、演奏画面は見ない'); process.exit(0); }
const SONG = 'kiss_mystery', FROM = 98200, FRAMES = 150, CYAN = [0, 191, 223];
const CLEAR = { mh_rhythm_easy_view_proto_v1: 'on' }, BEST = JSON.stringify({ [SONG]: Object.fromEntries(['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL'].map(d => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])) });

async function look({ view, diff, storage }) {
  const p = await P.openPlay({ song: SONG, diff, view, from: FROM, lead: 700, raster: true, step: true, dpr: 2, root: ROOT, settings: { autoEffectDown: false, noteSpeed: 10 }, storage,
    // ふだんの月蝕の側は、公開した後の版でも見やすい視点を切にして開く。演奏の光(叩いた光が線を0.3秒ほど白く照らす)は、線の色で前後を見分ける測りを狂わせるので、どの版でも切る
    flags: { RHYTHM_LIGHT_RELEASE: false, RHYTHM_SCENE_LIGHT_RELEASE: false, ...(storage.mh_rhythm_easy_view_proto_v1 === 'on' ? {} : { RHYTHM_CLEAR_VIEW_RELEASE: false }) } });
  try {
    await p.page.evaluate(ms => window.__mhStep.start(ms), FROM);
    const got = await p.page.evaluate(async frames => {
      const R = RHYTHM_CANVAS_RENDERER, cv = document.querySelector('[data-rhythm-note-canvas]'), gl = cv.getContext('webgl'), px = new Uint8Array(4), out = { over: [], floor: [], bad: [], covers: 0, sky: 0, webgl: !!gl, band: R.gpuBand === true };
      let order = [], slides = [], count = 0; const wrap = (k, f) => { const o = R[k].bind(R); R[k] = (...a) => { f(...a); return o(...a); }; };
      // 帯の上の時刻 t の点(真ん中の x・半分の幅・y)。描き手の投影と同じ。視点が動く段では、同じ視点の変換も掛ける
      const point = (n, t, g) => { const tr = g.travel, k = 1 - (rhythmScrollPos(t, n.scrollGroup) - rhythmScrollPos(tr.visualTime, n.scrollGroup)) / Number(tr.travelMs), y = Number(tr.spawnY) + rhythmProjectTravelProgress(k) * Number(tr.travelPx) + g.halfH, r = Math.min(1, y / g.rect.height), s = rhythmProjectSlideSpan(rhythmSlideExpectedLane(n, t), n, r, t), h = rhythmSlideSkyAt(n, t), lens = tr.eclipseProjection; let x = g.rect.width * s.center, half = g.rect.width * s.width * RHYTHM_BODY_WIDTH_RATIO / 2, Y = y - rhythmSkyLiftPx(g.rect, r) * h; if (lens) { const q = lens.distance(y), z = 1 / (1 + lens.depth * q); x = (x + lens.shiftX * q) * z; Y = (Y + lens.shiftY * q) * z; half *= z; } return { x, half, y: Y, h }; };
      wrap('begin', () => { order = []; slides = []; }); wrap('drawSkyCover', () => order.push('線'));
      if (R.drawSlideLow) wrap('drawSlideLow', () => order.push('床'));
      wrap('drawNote', (n, g, o) => { const sky = rhythmNoteIsSky(n); order.push(sky ? '空' : '地'); const G = g && (g.slideGpu || g.slideAt); if (sky && G && n.slidePoints && !o.failed) slides.push([n, G]); });
      const end = R.end.bind(R);
      R.end = (...a) => {
        const r = end(...a), line = order.indexOf('線'); if (line >= 0) { out.covers++; order.forEach((k, i) => { if (k === '空') out.sky++; if ((k === '空') !== (i > line) && k !== '線') out.bad.push(`${count}:${k}`); }); }
        if (gl && count % 3 === 0) for (const [n, g] of slides) {
          const now = Math.max(Number(g.travel.chartNowMs), n.timeMs), last = n.slidePoints[n.slidePoints.length - 1].timeMs, y = rhythmSkyLineRatio() * g.rect.height; let prev = null;
          if (Math.abs(point(n, now, g).y - y) < 60) continue;   // 先頭の板の光が線に届く間は見ない
          for (let i = 0; i <= 60; i++) { const c = point(n, now + (last - now) * i / 60, g); if (prev && (prev.y - y) * (c.y - y) <= 0) {
            const k = Math.abs(c.y - prev.y) > .01 ? (y - prev.y) / (c.y - prev.y) : 0, x = prev.x + (c.x - prev.x) * k, half = prev.half + (c.half - prev.half) * k, h = prev.h + (c.h - prev.h) * k, pts = []; if (half < 8 || (h > .003 && h < .08)) break;   // 床を離れるちょうどの所は、どちらとも決めない
            for (const f of [-.62, -.32, .32, .62]) { gl.readPixels(Math.round((x + half * f) * cv.width / g.rect.width), Math.round(cv.height - (y - 1.75) * cv.height / g.rect.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); pts.push([px[0], px[1], px[2]]); }
            (h > .003 ? out.over : out.floor).push({ at: Math.round(g.travel.chartNowMs), h: Math.round(h * 100) / 100, pts }); break; } prev = c; }
        }
        count++; return r;
      };
      for (let i = 0; i < frames; i++) await window.__mhStep.frame(1000 / 60);
      return out;
    }, FRAMES);
    return { ...got, errors: p.errors };
  } finally { await p.browser.close(); }
}
(async () => {
  const jobs = [['ふだんの月蝕・縦', { view: '縦', diff: 'HELL', storage: {} }], ['見やすい視点・縦', { view: '縦', diff: 'HELL', storage: CLEAR }], ['見やすい視点・横', { view: '横', diff: 'HELL', storage: CLEAR }], ['SINGULARITY + 見やすい視点・縦', { view: '縦', diff: 'SINGULARITY', storage: { ...CLEAR, mh_rhythm_singularity_preview_v1: '1', mh_rhythm_singularity_notice_v1: '1', mh_rhythm_best_v1: BEST } }]], got = []; let next = 0;
  await Promise.all([0, 1, 2].map(async () => { while (next < jobs.length) { const i = next++; got[i] = await look(jobs[i][1]); } }));
  // 線の水色からの遠さ。4点のうち真ん中(目盛りの菱形や、叩いた光が掛かった点に引っぱられないように)
  const far = m => { const d = m.pts.map(q => Math.hypot(...q.map((v, i) => v - CYAN[i]))).sort((a, b) => a - b); return (d[1] + d[2]) / 2; };
  const mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1]; // 空中を叩いた光が線に重なった一瞬を、ほかの多くのコマに混ぜない
  jobs.forEach(([name, o], i) => {
    const r = got[i]; if (!r.webgl) { check(`${name}: WebGL で描けている`, false); return; }
    // 部品が作れないと、黙って予備の描き方(2D)に落ち、絵はほとんど同じまま重くなる(2026-12-23 枝を重ねた時に、シェーダーの書き間違いで起きた)
    check(`${name}: スライドの帯を GPU で描く部品が使えている`, r.band);
    check(`${name}: どのコマも、地上と床の側 → 空中の線 → 空中のノーツ の順に描く`, !r.errors.length && r.covers >= 100 && r.sky >= 100 && !r.bad.length, `${r.covers}コマ・空中のノーツ ${r.sky}回${r.bad.length ? `・順が違う ${r.bad.slice(0, 3).join(' ')}` : ''}${r.errors.length ? `・エラー ${r.errors[0]}` : ''}`);
    check(`${name}: 線と交わる所で、空中にある部分が線を隠す(線の上に乗る)`, r.over.length >= 5 && r.over.every(m => far(m) > 90), `線の水色からの遠さ いちばん近い ${Math.round(Math.min(...r.over.map(far)))}(90 より遠い)・${r.over.length}か所`);
    if (o.storage.mh_rhythm_easy_view_proto_v1) check(`${name}: 床に着いた部分は、線の下を通る(線がそのまま見える)`, r.floor.length >= 5 && mid(r.floor.map(far)) < 60, `線の水色からの遠さ 真ん中 ${Math.round(mid(r.floor.map(far)))}(60 まで。線の上に描くと 95 前後)・${r.floor.length}か所`);
  });
  console.log(failed ? `✗ ${failed}件` : '✓ 空中のノーツは、空中の線の上に見える: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
