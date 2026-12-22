#!/usr/bin/env node
// ノーツのふちを、ブラウザの機能(antialias)ではなく自前でならせているかを確かめる(2026-12-22)。
//
//   node tools/mode/rhythm-edge-smooth-check.js [--print]
//
// 【なぜ要るか】
//   社長の決定(2026-12-22)で、ノーツを描く板(rhythmCreateGL2D)は 1画素を4点に分けて塗る機能を切り、形のふちに
//   1画素の「うすれる帯」を足す形に替えた。塗る手間が4割ほど減り、iPhone の板の面も小さくなる。
//   そのかわり、新しい形の塗り方を足したときに、ふちを足し忘れると段が見え、となりへ続く辺に印(joint)を付け忘れると線が見える。
//   どちらも動きはするので、目で見ないと気づけない。
// 【見る物】
//   ① 形ごとの濃さが、8倍の細かさで描いて平均した正解に近い(斜めの四角・丸い棒・星・先細りの帯・針・1画素より細い線など)
//   ② ぴったり続く2つの形の境目に線が出ない(joint)。印が無いと線が出る(空振りしていない)
//   ③ 実際の譜面を描いて、前のならし方(antialias)とはっきり違う画素がほとんど無い。濃さの合計も同じ
//      (月蝕・CLASSIC・GPU の帯が使えないとき。帯が自分の上へ折り返す譜面も入れる)
//   ④ ふだんは antialias を切って作る。戻す鍵・空中の見た目「3D」のときは、前のならし方で作る
// Playwright が無い環境では SKIP。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP playwright が無い'); process.exit(0); } }
const PRINT = process.argv.includes('--print');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const inPage = () => {
  const out = { shapes: [], joints: [], frames: [], attrs: {} };
  const realGet = HTMLCanvasElement.prototype.getContext;
  // 前のならし方で作らせる(④の鍵とは別に、作る側の頼みを差し替える)
  let force = null;
  HTMLCanvasElement.prototype.getContext = function (t, a) { return realGet.call(this, t, /webgl/.test(t) && a && force !== null && 'antialias' in a ? { ...a, antialias: force } : a); };
  const W = 160, H = 160, SS = 8, TAU = Math.PI * 2;
  const pixelsOf = cv => { const gl = cv.getContext('webgl'), px = new Uint8Array(cv.width * cv.height * 4); gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
  const byGl = (paint, msaa) => {
    force = msaa ? true : null; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = rhythmCreateGL2D(cv, true); force = null;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = c.strokeStyle = '#ffffff'; paint(c); c.flushPending();
    const px = pixelsOf(cv), a = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = px[((H - 1 - y) * W + x) * 4 + 3] / 255; return a;
  };
  const truth = paint => {
    const cv = document.createElement('canvas'); cv.width = W * SS; cv.height = H * SS; const c = realGet.call(cv, '2d', { willReadFrequently: true }); c.scale(SS, SS); c.fillStyle = c.strokeStyle = '#ffffff'; c.lineJoin = 'round'; paint(c);
    const d = c.getImageData(0, 0, W * SS, H * SS).data, a = new Float32Array(W * H);
    for (let y = 0; y < H * SS; y++) for (let x = 0; x < W * SS; x++) a[(y / SS | 0) * W + (x / SS | 0)] += d[(y * W * SS + x) * 4 + 3] / 255 / SS / SS; return a;
  };
  const line = (c, pts, close) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (close !== false) c.closePath(); };
  const turn = (pts, deg) => { const a = deg * Math.PI / 180, s = Math.sin(a), k = Math.cos(a); return pts.map(([x, y]) => [80.3 + (x - 80) * k - (y - 80) * s, 79.6 + (x - 80) * s + (y - 80) * k]); };
  const box = (w, h) => [[80 - w / 2, 80 - h / 2], [80 + w / 2, 80 - h / 2], [80 + w / 2, 80 + h / 2], [80 - w / 2, 80 + h / 2]];
  const pill = (w, h, r) => c => { const x = 80.3 - w / 2, y = 79.7 - h / 2; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  // はしご形(左右の幅が変わる帯)。k 段ぶんの [中心, 半幅]。tip … 先が1点
  const band = (rows, tip) => { const top = 14, step = 132 / (rows.length - 1 + (tip ? 1 : 0)), R = rows.map(([x, w], i) => [x + w, top + i * step]), L = rows.map(([x, w], i) => [x - w, top + i * step]); return [...R, ...(tip ? [[tip, top + rows.length * step]] : []), ...L.reverse()]; };
  const star = (r, t) => { const o = [[0, -r], [r * t, -r * t], [r, 0], [r * t, r * t], [0, r], [-r * t, r * t], [-r, 0], [-r * t, -r * t]]; return o.map(([x, y]) => [80.3 + x, 79.6 + y]); };
  const fill = pts => c => { line(c, pts); c.fill(); };
  const stroke = (pts, w, cap, close) => c => { c.lineWidth = w; c.lineCap = cap || 'butt'; c.lineJoin = 'round'; line(c, pts, !!close); c.stroke(); };
  // [名前, 描き方, 濃さの合計のずれの限り(書かなければ 0.02)]。1画素でいちばん違ってよい差は、どれも FAR まで
  const SHAPES = [
    ['斜めの四角', fill(turn(box(100, 34), 17))], ['ほとんど横の四角', fill(turn(box(120, 26), 2.3))], ['細い斜めの四角(2.4画素)', fill(turn(box(110, 2.4), 31))],
    ['1画素より細い四角(0.6画素)', fill(turn(box(110, .6), 23)), .04], ['三角', fill(turn([[80, 20], [130, 120], [30, 110]], 8))], ['針(ひし形・真ん中2.4画素)', fill(turn([[15, 80], [80, 78.8], [145, 80], [80, 81.2]], 12))],
    ['とがった台形(先が0.2画素)', fill(turn([[60, 20], [100, 20], [80.1, 140], [79.9, 140]], 4))],
    ['丸い棒', c => { pill(110, 15, 7.5)(c); c.fill(); }], ['角の丸い四角', c => { pill(90, 40, 6)(c); c.fill(); }], ['丸', c => { c.beginPath(); c.arc(80.3, 79.6, 31, 0, TAU); c.closePath(); c.fill(); }], ['小さい丸(半径2.4)', c => { c.beginPath(); c.arc(80.3, 79.6, 2.4, 0, TAU); c.closePath(); c.fill(); }],
    ['星', fill(star(52, .22))], ['小さい星', fill(star(16, .2))], ['太さの変わる帯', fill(band([[60, 20], [70, 8], [95, 22], [90, 5], [70, 16]]))], ['先の細くなる尾', fill(band([[60, 9], [66, 8], [78, 6], [84, 4], [86, 2]], 90))],
    ['矢じり(へこんだ四角)', fill(turn([[80, 30], [125, 120], [80, 95], [35, 120]], 5))], ['斜めの線(太さ6・丸い端)', stroke(turn([[25, 80], [135, 80]], 27), 6, 'round')], ['斜めの線(太さ3・切った端)', stroke(turn([[25, 80], [135, 80]], 27), 3, 'butt')],
    ['細い線(太さ1)', stroke(turn([[25, 80], [135, 80]], 38), 1, 'butt')], ['ごく細い線(太さ0.5)', stroke(turn([[25, 80], [135, 80]], 38), .5, 'butt'), .04], ['折れ線(太さ5)', stroke([[25, 30], [70, 80], [60, 125], [130, 130]], 5, 'round')], ['四角の外周(太さ2)', stroke(turn(box(90, 50), 14), 2, 'butt', true)],
    ['曲がった太い線(太さ38・17点)', stroke(Array.from({ length: 17 }, (_, i) => [50 + 34 * Math.sin(i / 16 * 2.6), 24 + i * 7]), 38, 'round')], ['点の細かいジグザグ(太さ14)', stroke(Array.from({ length: 21 }, (_, i) => [20 + i * 6, 80 + (i % 4 < 2 ? 9 : -9)]), 14, 'round')], ['折り返す線(太さ8)', stroke([[30, 40], [120, 60], [34, 70]], 8, 'round')],
    ['半端な位置の四角', c => c.fillRect(20.37, 30.61, 77.4, 41.33)], ['半端な位置の細い四角(0.7画素)', c => c.fillRect(20.37, 30.61, 77.4, .7), .05],
  ];
  const FAR = .27;
  for (const [name, paint, sum = .02] of SHAPES) {
    const want = truth(paint); const gap = got => { let worst = 0, a = 0, b = 0, sq = 0, n = 0; for (let i = 0; i < want.length; i++) { const d = Math.abs(got[i] - want[i]); if (d > worst) worst = d; a += got[i]; b += want[i]; if ((want[i] > .004 && want[i] < .996) || d > .02) { sq += d * d; n++; } } return { worst, ratio: a / b, rms: Math.sqrt(sq / Math.max(1, n)) }; };
    out.shapes.push({ name, max: FAR, sum, own: gap(byGl(paint, false)), msaa: gap(byGl(paint, true)) });
  }
  // ② 続く2つの形: 半透明で、境目の位置を少しずつずらす
  for (const [name, cut] of [['横の境目', y => [[[30, 20], [130, 20], [126, y], [34, y]], [[34, y], [126, y], [120, 140], [40, 140]]]], ['斜めの境目', y => [[[30, 20], [130, 20], [126, y], [34, y - 24]], [[34, y - 24], [126, y], [120, 140], [40, 140]]]]]) {
    let on = 0, off = 0;
    for (let k = 0; k < 8; k++) {
      const [a, b] = cut(80 + k / 8), go = mark => byGl(c => { c.globalAlpha = .6; const J = () => { if (mark) c.joint(); }; c.beginPath(); c.moveTo(...a[0]); c.lineTo(...a[1]); c.lineTo(...a[2]); J(); c.lineTo(...a[3]); c.closePath(); c.fill(); c.beginPath(); c.moveTo(...b[0]); J(); c.lineTo(...b[1]); c.lineTo(...b[2]); c.lineTo(...b[3]); c.closePath(); c.fill(); }, false);
      const dip = px => { let w = 0; for (let y = 50; y < 90; y++) for (let x = 45; x < 115; x++) w = Math.max(w, Math.abs(px[y * W + x] - .6)); return w; };
      on = Math.max(on, dip(go(true))); off = Math.max(off, dip(go(false)));
    }
    out.joints.push({ name, on, off });
  }
  // ③ 実際の譜面
  const R = RHYTHM_CANVAS_RENDERER, rect = { width: 390, height: 844 }, noteHeight = 20, travelMs = 630, spawnY = -noteHeight, travelPx = rect.height * RHYTHM_JUDGMENT_LINE_Y.ratio - noteHeight / 2 - spawnY;
  const film = (song, times, eclipse, gpuBand, msaa) => {
    const chart = RHYTHM_HELL_CHARTS[song], notes = chart.notes.map((note, index) => ({ ...note, index, ...(note.type === 'SLIDE' ? { _rhythmSlideRenderPoints: rhythmSlidePoints(note), _rhythmSlideCheckpoints: [] } : {}) }));
    rhythmScrollSet(chart.scrollChanges, travelMs, chart.scrollGroups);
    const cv = document.createElement('canvas'); force = msaa ? true : null; R.attach(cv, { webgl: true, gpuBand, eclipse }); force = null;
    if (R.backend !== 'webgl' || !!R.gpuBand !== gpuBand) { R.release(); return null; }
    R.warmSprites({ effect: 'NORMAL', lightweight: false, maxDpr: 2 }); const shots = [];
    for (const t of times) {
      R.begin(rect, { nowMs: 1000 + t, visualTime: t, hasSky: true, effect: 'NORMAL', lightweight: false, maxDpr: 2, sizeScale: 1, motion: false });
      for (const note of notes) {
        const progress = 1 - (rhythmScrollPos(note.timeMs, note.scrollGroup) - rhythmScrollPos(t, note.scrollGroup)) / travelMs, hasBody = rhythmNoteHasBody(note), until = rhythmReleaseTargetMs(note), holding = hasBody && note.timeMs <= t && t < until;
        if (!(holding || (progress >= -.1 && progress <= 1.1))) continue;
        const lost = !holding && progress > 1.01 && note.index % 2 === 0, yPx = Math.round(holding ? spawnY + travelPx : spawnY + rhythmProjectTravelProgress(progress) * travelPx), lane = holding && note.type === 'SLIDE' ? rhythmSlideExpectedLane(note, t) : note.lane;
        const back = 1 - (rhythmScrollPos(until, note.scrollGroup) - rhythmScrollPos(t, note.scrollGroup)) / travelMs, releaseYpx = Math.round(spawnY + rhythmProjectTravelProgress(back) * travelPx);
        const geo = rhythmNoteCanvasGeometry(note, yPx, lane, rect, noteHeight, hasBody ? releaseYpx : null, { chartNowMs: t, visualTime: t, travelMs, spawnY, travelPx, gpu: R.gpuBand }, hasBody ? Math.max(0, yPx - releaseYpx) : 0);
        R.drawNote(note, geo, { failed: lost, monster: !!rhythmNoteMonsterSlot(note), wide: rhythmNoteIsWide(note), pressed: holding, slideOff: false, heldMs: t - note.timeMs, alpha: 1, pop: null, depthScale: Math.round((.56 + geo.scale * .44) * 100) / 100, brightness: 1 });
      }
      R.end(); shots.push(pixelsOf(cv));
    }
    const made = cv.getContext('webgl').getContextAttributes().antialias; R.release(); return { shots, made };
  };
  const span = (from, n, step) => Array.from({ length: n }, (_, i) => from + i * step);
  for (const [name, song, times, eclipse, band] of [['月蝕 Evans', 'evans', span(33000, 14, 370), true, true], ['月蝕 Lamia(折り返す帯)', 'lamia', span(29000, 14, 330), true, true], ['CLASSIC Deinos', 'deinos_phainein', span(102300, 12, 330), false, true], ['月蝕 Lamia・GPU の帯なし', 'lamia', span(29000, 14, 330), true, false], ['CLASSIC Deinos・GPU の帯なし', 'deinos_phainein', span(102300, 12, 330), false, false]]) {
    const a = film(song, times, eclipse, band, true), b = film(song, times, eclipse, band, false); if (!a || !b) { out.frames.push({ name, skip: true }); continue; }
    let far = 0, mid = 0, ink = 0, sa = 0, sb = 0, edge = 0; for (let k = 0; k < a.shots.length; k++) { const p = a.shots[k], q = b.shots[k]; for (let i = 0; i < p.length; i += 4) { sa += p[i + 3]; sb += q[i + 3]; if (p[i + 3]) ink++; const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]), Math.abs(p[i + 3] - q[i + 3])); if (d > 112) far++; if (d > 64) mid++; if (d) edge++; } }
    out.frames.push({ name, shots: a.shots.length, far, mid, edge, ink, ratio: sb / sa, made: [a.made, b.made] });
  }
  // ④ どちらで作るか
  const madeBy = (key, msaa) => { Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: k => k === 'mh_rhythm_edge_aa_v1' ? key : null, setItem() {}, removeItem() {} } }); const cv = document.createElement('canvas'); return rhythmCreateGL2D(cv, true, msaa) && cv.getContext('webgl').getContextAttributes().antialias; };
  out.attrs = { normal: madeBy(null, false), key: madeBy('msaa', false), sky3d: madeBy(null, true), other: madeBy('なにか', false) };
  return out;
};

(async () => {
  const file = process.env.MH_RHYTHM_MODE || path.join(ROOT, 'monster-hero/data/rhythm-mode.js');
  if (!fs.existsSync(file)) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 2 }), errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.setContent('<!doctype html><body style="margin:0"></body>'); await page.addScriptTag({ path: file });
    const r = await page.evaluate(inPage), pc = v => `${((v - 1) * 100).toFixed(1)}%`;
    if (PRINT) for (const s of r.shapes) console.log(`   ${s.name}: 自前 最大 ${s.own.worst.toFixed(3)} 平均 ${s.own.rms.toFixed(3)} 合計 ${pc(s.own.ratio)} | 前 最大 ${s.msaa.worst.toFixed(3)} 平均 ${s.msaa.rms.toFixed(3)} 合計 ${pc(s.msaa.ratio)}`);
    const bad = r.shapes.filter(s => !(s.own.worst <= s.max && Math.abs(s.own.ratio - 1) <= s.sum));
    check(`① 形 ${r.shapes.length}種類の濃さが、8倍で描いて平均した正解に近い`, bad.length === 0, bad.map(s => `${s.name} 最大差 ${s.own.worst.toFixed(2)}(限り ${s.max})・合計 ${pc(s.own.ratio)}(限り ±${s.sum * 100}%)`).join(' / ') || `いちばん大きい差 ${Math.max(...r.shapes.map(s => s.own.worst)).toFixed(2)}`);
    const rms = k => r.shapes.reduce((t, s) => t + s[k].rms, 0) / r.shapes.length;
    check('① ふちの差の平均が、前のならし方より大きくない', rms('own') <= rms('msaa') * 1.05, `自前 ${rms('own').toFixed(3)} / 前 ${rms('msaa').toFixed(3)}`);
    for (const j of r.joints) check(`② ${j.name}: 続く2つの形の間に線が出ない`, j.on <= .012 && j.off > .05, `いちばん違う画素 ${(j.on * 255).toFixed(1)}/255(印が無いと ${(j.off * 255).toFixed(1)})`);
    for (const f of r.frames) {
      if (f.skip) { console.log(`SKIP ③ ${f.name}(この環境では作れない)`); continue; }
      check(`③ ${f.name}: 前のならし方とはっきり違う画素がほとんど無い`, f.far <= f.shots * 3 && f.mid <= f.shots * 60 && Math.abs(f.ratio - 1) <= .004 && f.ink > 100000 && f.edge > 1000 && f.made[0] === true && f.made[1] === false, `${f.shots}コマで ${f.far}画素(少し違う ${f.mid})・濃さの合計 ${pc(f.ratio)}・描いてある画素 ${f.ink}`);
    }
    check('④ ふだんは antialias を切って作る。戻す鍵・空中の3Dのときは入れて作る', r.attrs.normal === false && r.attrs.other === false && r.attrs.key === true && r.attrs.sky3d === true, JSON.stringify(r.attrs));
    check('ページでエラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ ふちのならし: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
