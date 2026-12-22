#!/usr/bin/env node
// 「初めて使う描き方」(シェーダーの組み立て・重ね方とステンシルの組み合わせ)を、曲の前に済ませているかを確かめる(2026-12-22)。
//
//   node tools/mode/rhythm-first-draw-check.js
//
// 【なぜ要るか】
//   ブラウザは、シェーダーを組み立てるときと、重ね方・ステンシルの組み合わせを初めて使ったときに、GPU 用の手順をその場で作る。
//   月蝕のふつうのノーツは焼いた絵なので、板のシェーダー(rhythmCreateGpuPlate)を使うのはモンスターノーツと取りこぼしたノーツだけ。
//   それを「初めて使う時に組み立てる」作りだったので、1つめのモンスターノーツが画面に現れた瞬間に組み立てが走り、iPhone で 130〜390ms 止まっていた
//   (実機の記録 stats.frame.long: toriko HELL の16秒・make_room HELL の27秒と HARD の24秒 = どれも1つめのモンスターノーツの0.4〜0.7秒前)。
//   社長「いまだにモンスターノーツ取るとかくつくとこがある」。
//   描き方を足したときに温め忘れると、黙って元の「演奏中に組み立てる」に戻る。
// 【見る物】(月蝕とクラシック。Evans HELL の譜面を頭から終わりまで、モンスターノーツ・取りこぼし・押さえている物も描く)
//   ・準備(warmSprites)のあと、演奏中にシェーダーを組み立てない・初めての組み合わせが出ない
//   ・温めの描画は何も塗らない(絵は、温めないときと1画素も変わらない)
// Playwright が無い環境では SKIP。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP playwright が無い'); process.exit(0); } }
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const inPage = () => {
  const R = RHYTHM_CANVAS_RENDERER, chart = RHYTHM_HELL_CHARTS.evans, G = WebGLRenderingContext.prototype;
  const watch = { on: false, links: 0, combos: new Set(), fresh: [] }; let prog = null, blend = '', stencil = true, pn = 0, mask = true; const ids = new WeakMap();
  const wrap = (k, f) => { const o = G[k]; G[k] = function (...a) { f.apply(this, a); return o.apply(this, a); }; };
  wrap('linkProgram', () => { if (watch.on) watch.links++; });
  wrap('useProgram', p => { prog = p; if (p && !ids.has(p)) ids.set(p, ++pn); }); wrap('blendFunc', (a, b) => { blend = a + ',' + b; }); wrap('blendFuncSeparate', (...a) => { blend = a.join(); });
  wrap('enable', function (c) { if (c === this.STENCIL_TEST) stencil = true; }); wrap('disable', function (c) { if (c === this.STENCIL_TEST) stencil = false; });
  wrap('colorMask', a => { mask = !!a; });
  // 三角形の並べ方(TRIANGLES / TRIANGLE_STRIP)も組み合わせに入る。色を書かない描画(帯の先置き)は別に数える
  wrap('drawArrays', m => { if (!mask) return; const k = `シェーダー${ids.get(prog)} 重ね方${blend} ステンシル${stencil ? '入' : '切'} 並べ方${m}`; if (!watch.combos.has(k)) { watch.combos.add(k); if (watch.on) watch.fresh.push(k); } });
  const notes = chart.notes.map((note, index) => ({ ...note, index, ...(note.type === 'SLIDE' ? { _rhythmSlideRenderPoints: rhythmSlidePoints(note), _rhythmSlideCheckpoints: [] } : {}) }));
  const end = Math.max(...notes.map(n => Number(n.endTimeMs) || Number(n.timeMs)));
  const rect = { width: 390, height: 844 }, noteHeight = 20, travelMs = 630, spawnY = -noteHeight, travelPx = rect.height * RHYTHM_JUDGMENT_LINE_Y.ratio - noteHeight / 2 - spawnY;
  rhythmScrollSet(chart.scrollChanges, travelMs, chart.scrollGroups);
  const run = (eclipse, warm) => {
    const cv = document.createElement('canvas'); R.attach(cv, { webgl: true, gpuBand: true, eclipse });
    if (R.backend !== 'webgl' || !R.gpuBand) { R.release(); return null; }
    watch.combos.clear(); watch.on = false;
    // 温めない側は、準備の絵だけ焼いて、描き方の温めを飛ばす(比べる元)
    const ctxProto = warm ? null : G.drawArrays; if (!warm) G.drawArrays = function () {};
    R.warmSprites({ effect: 'NORMAL', lightweight: false, maxDpr: 2 });
    if (ctxProto) G.drawArrays = ctxProto;
    const before = watch.combos.size; watch.on = true; watch.links = 0; watch.fresh = [];
    const shots = []; let mons = 0, miss = 0, frames = 0;
    for (let t = 0; t < end; t += 100) {
      R.begin(rect, { nowMs: 1000 + t, visualTime: t, hasSky: true, effect: 'NORMAL', lightweight: false, maxDpr: 2, sizeScale: 1, motion: false });
      for (const note of notes) {
        const progress = 1 - (rhythmScrollPos(note.timeMs, note.scrollGroup) - rhythmScrollPos(t, note.scrollGroup)) / travelMs;
        const hasBody = rhythmNoteHasBody(note), until = rhythmReleaseTargetMs(note), holding = hasBody && note.timeMs <= t && t < until;
        if (!(holding || (progress >= -.1 && progress <= 1.1))) continue;
        const monster = !!rhythmNoteMonsterSlot(note), lost = !holding && progress > 1.01 && note.index % 2 === 0; if (monster) mons++; if (lost) miss++;
        const yPx = Math.round(holding ? spawnY + travelPx : spawnY + rhythmProjectTravelProgress(progress) * travelPx), lane = holding && note.type === 'SLIDE' ? rhythmSlideExpectedLane(note, t) : note.lane;
        const back = 1 - (rhythmScrollPos(until, note.scrollGroup) - rhythmScrollPos(t, note.scrollGroup)) / travelMs, releaseYpx = Math.round(spawnY + rhythmProjectTravelProgress(back) * travelPx);
        const geo = rhythmNoteCanvasGeometry(note, yPx, lane, rect, noteHeight, hasBody ? releaseYpx : null, { chartNowMs: t, visualTime: t, travelMs, spawnY, travelPx, gpu: R.gpuBand }, hasBody ? Math.max(0, yPx - releaseYpx) : 0);
        R.drawNote(note, geo, { failed: lost, monster, wide: rhythmNoteIsWide(note), pressed: holding, slideOff: false, heldMs: t - note.timeMs, alpha: 1, pop: null, depthScale: Math.round((.56 + geo.scale * .44) * 100) / 100, brightness: 1 });
      }
      R.end(); frames++;
      if ([21, 220, 473, 845].includes(frames)) { const s = document.createElement('canvas'); s.width = cv.width; s.height = cv.height; const x = s.getContext('2d'); x.drawImage(cv, 0, 0); shots.push(x.getImageData(0, 0, s.width, s.height).data); }
    }
    watch.on = false; const out = { before, links: watch.links, fresh: watch.fresh.slice(), mons, miss, frames, shots }; R.release(); return out;
  };
  const res = {};
  for (const [name, eclipse] of [['月蝕', true], ['クラシック', false]]) {
    const cold = run(eclipse, false), warm = run(eclipse, true); if (!cold || !warm) return { skip: 'GPU の帯を作れない' };
    let diff = 0, ink = 0; for (let k = 0; k < cold.shots.length; k++) { const a = cold.shots[k], b = warm.shots[k]; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff++; for (let i = 3; i < b.length; i += 4) if (b[i]) ink++; }
    res[name] = { cold: { links: cold.links, fresh: cold.fresh.length }, warm: { links: warm.links, fresh: warm.fresh, before: warm.before }, mons: warm.mons, miss: warm.miss, frames: warm.frames, shots: warm.shots.length, diff, ink };
  }
  return res;
};

(async () => {
  const file = process.env.MH_RHYTHM_MODE || path.join(ROOT, 'monster-hero/data/rhythm-mode.js');
  if (!fs.existsSync(file)) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 2 }), errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.setContent('<!doctype html><body style="margin:0"></body>'); await page.addScriptTag({ path: file });
    const r = await page.evaluate(inPage);
    if (r.skip) { console.log('SKIP ' + r.skip); return; }
    for (const [name, v] of Object.entries(r)) {
      check(`${name}: 演奏中にシェーダーを組み立てない`, v.warm.links === 0, `${v.frames}コマで ${v.warm.links}本`);
      check(`${name}: 演奏中に、初めての重ね方・ステンシルの組み合わせが出ない`, v.warm.fresh.length === 0, v.warm.fresh.join(' / ') || `曲の前に ${v.warm.before}通り`);
      check(`${name}: 温めても、描いた絵は1画素も変わらない`, v.diff === 0 && v.shots === 4 && v.ink > 20000, `違う値 ${v.diff}・描いてある画素 ${v.ink}`);
      check(`${name}: 温めないと、演奏中に初めての描き方が出る(空振りしていない)`, v.cold.fresh > 2 && v.mons > 0 && v.miss > 0, `${v.cold.fresh}通り・モンスターノーツ ${v.mons}コマ・取りこぼし ${v.miss}コマ`);
    }
    check('ページでエラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ 初めて使う描き方の温め: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
