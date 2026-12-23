#!/usr/bin/env node
// 月蝕の板の絵と「初めて使う描き方」を、曲の前に済ませているか(RHYTHM_CANVAS_RENDERER.warmPlates・warmSprites)を確かめる(2026-12-22)。
//
//   node tools/mode/rhythm-plate-warm-check.js
//
// 【なぜ要るか】
//   月蝕のノーツの板は、色 × 縦横比(0.5 刻み)× 空中か × 押しているか ごとに1枚の絵で、ノーツが奥から近づくだけで何枚も替わる。
//   以前は初めて画面に出た瞬間に焼いて GPU へ渡していて、Evans HELL では1曲で115枚、重い7秒だけで57枚を演奏中に焼いていた。
//   同じように、重ね方(足し算など)とステンシルの組み合わせも、初めて使った瞬間にブラウザが GPU 用の手順を組み立てて止まっていた。
//   曲の前に、この譜面で出る板を数えて焼き、描き方も1回ずつ通しておく。数える式が描く式とずれると、黙って元の「出た瞬間に焼く」に戻る。
// 【見る物】(Evans HELL・縦と横)
//   ・準備のあと、譜面を頭から終わりまで描いても、板を焼かない・初めての描き方が無い
//   ・先に焼いても、描いた絵は1画素も変わらない
//   ・板1枚ごとに canvas を作らない(1枚を使い回し、GPU へ渡した絵だけを持つ)。光の絵の canvas も、渡し終えたら手放す
//   ・演奏中に見本の絵(ヘルプ・図鑑など)を 2D で描いても、どちらも壊れない
//   ・始まりに焼く量に上限がある(横向きは板が多い)。残りは要る時刻より前に、1コマ1枚まで
//   ・WebGL の文脈を失って戻っても、2D へ戻っても、板が抜けない
//   ・クラシックの見た目では何もしない
// Playwright が無い環境では SKIP。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP playwright が無い'); process.exit(0); } }
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const inPage = async () => {
  const out = {}, R = RHYTHM_CANVAS_RENDERER, chart = RHYTHM_HELL_CHARTS.evans;
  const G = WebGLRenderingContext.prototype, watch = { plates: 0, combos: new Set(), fresh: 0, on: false }; let prog = null, blend = '', stencil = true, ids = new WeakMap(), pn = 0;
  const wrap = (k, f) => { const o = G[k]; G[k] = function (...a) { f.apply(this, a); return o.apply(this, a); }; };
  wrap('useProgram', p => { prog = p; if (p && !ids.has(p)) ids.set(p, ++pn); }); wrap('blendFunc', (a, b) => { blend = a + ',' + b; }); wrap('blendFuncSeparate', (...a) => { blend = a.join(); });
  wrap('enable', function (c) { if (c === this.STENCIL_TEST) stencil = true; }); wrap('disable', function (c) { if (c === this.STENCIL_TEST) stencil = false; });
  // 焼いた板は、絵の置き場(Map)へ 'eclipse:plate:…' の名前で入る
  { const set = Map.prototype.set; Map.prototype.set = function (k, v) { if (typeof k === 'string' && k.startsWith('eclipse:plate:') && v && v.canvas) { watch.plates++; watch.last = k; } return set.call(this, k, v); }; }
  wrap('drawArrays', () => { const k = ids.get(prog) + ' ' + blend + ' ' + stencil; if (!watch.combos.has(k)) { watch.combos.add(k); if (watch.on) watch.fresh++; } });
  const made = [], ce = document.createElement; document.createElement = function (n, ...a) { const e = ce.call(this, n, ...a); if (n === 'canvas') made.push(e); return e; };
  // 作った canvas のうち、まだ画素を持っている物の合計(演奏の板そのものは除く)
  const heldMB = skip => made.filter(c => c !== skip).reduce((a, c) => a + c.width * c.height * 4, 0) / 1048576;
  const raf = () => new Promise(r => requestAnimationFrame(r));
  const notesOf = () => chart.notes.map((note, index) => ({ ...note, index, ...(note.type === 'SLIDE' ? { _rhythmSlideRenderPoints: rhythmSlidePoints(note), _rhythmSlideCheckpoints: [] } : {}) }));
  const end = Math.max(...chart.notes.map(n => Number(n.endTimeMs) || Number(n.timeMs)));
  // 演奏画面と同じ投影で1コマ描く。押さえている物は押さえた絵にする
  const stage = (rect, options = {}) => {
    const notes = notesOf(), noteHeight = 20, travelMs = 630, spawnY = -noteHeight, travelPx = rect.height * RHYTHM_JUDGMENT_LINE_Y.ratio - noteHeight / 2 - spawnY;
    rhythmScrollSet(chart.scrollChanges, travelMs, chart.scrollGroups);
    const cv = document.createElement('canvas');
    R.attach(cv, { webgl: options.webgl !== false, gpuBand: true, eclipse: options.eclipse !== false });
    const draw = visualTime => {
      R.begin(rect, { nowMs: 1000 + visualTime, visualTime, hasSky: true, effect: 'NORMAL', lightweight: false, maxDpr: 2, sizeScale: 1, motion: false });
      for (const note of notes) {
        const progress = 1 - (rhythmScrollPos(note.timeMs, note.scrollGroup) - rhythmScrollPos(visualTime, note.scrollGroup)) / travelMs;
        const hasBody = rhythmNoteHasBody(note), until = rhythmReleaseTargetMs(note), holding = hasBody && note.timeMs <= visualTime && visualTime < until;
        if (!(holding || (progress >= -.1 && progress <= 1))) continue;
        const at = holding ? spawnY + travelPx : spawnY + rhythmProjectTravelProgress(progress) * travelPx, yPx = Math.round(at), lane = holding && note.type === 'SLIDE' ? rhythmSlideExpectedLane(note, visualTime) : note.lane;
        const back = 1 - (rhythmScrollPos(until, note.scrollGroup) - rhythmScrollPos(visualTime, note.scrollGroup)) / travelMs, releaseYpx = Math.round(spawnY + rhythmProjectTravelProgress(back) * travelPx);
        const geo = rhythmNoteCanvasGeometry(note, yPx, lane, rect, noteHeight, hasBody ? releaseYpx : null, { chartNowMs: visualTime, visualTime, travelMs, spawnY, travelPx, gpu: R.gpuBand }, hasBody ? Math.max(0, yPx - releaseYpx) : 0);
        R.drawNote(note, geo, { failed: false, monster: false, wide: rhythmNoteIsWide(note), pressed: holding, slideOff: false, heldMs: visualTime - note.timeMs, alpha: 1, pop: null, depthScale: Math.round((.56 + geo.scale * .44) * 100) / 100, brightness: 1 });
      }
      R.end();
    };
    const pixels = () => { const s = ce.call(document, 'canvas'); s.width = cv.width; s.height = cv.height; const x = s.getContext('2d'); x.drawImage(cv, 0, 0); return x.getImageData(0, 0, s.width, s.height).data; };
    // 演奏の前: 光の絵 → 板 → 1コマ描く → 数コマ待つ(READY〜1 の間)
    const prepare = async warm => {
      R.warmSprites({ effect: 'NORMAL', lightweight: false, maxDpr: 2 });
      if (warm) R.warmPlates(notes);
      R.begin(rect, { nowMs: 0, effect: 'NORMAL', lightweight: false, maxDpr: 2, sizeScale: 1 }); R.end();
      let left = -2; for (let i = 0; i < 400 && R.platesLeft !== 0 && R.platesLeft !== left; i++) { left = i % 3 ? left : R.platesLeft; await raf(); await raf(); }
    };
    return { cv, notes, draw, pixels, prepare };
  };
  const same = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const PORTRAIT = { width: 390, height: 844 }, LANDSCAPE = { width: 844, height: 390 }, STEP = 50;
  const shotsAt = [20000, 41000, 63000, 84000].map(t => t - t % STEP);

  // いままで(先に焼かない): 比べる元の絵
  const plainShots = [];
  { const s = stage(PORTRAIT); await s.prepare(false); for (const t of shotsAt) { s.draw(t); plainShots.push(s.pixels()); } R.release(); }
  // 先に焼く(縦): 頭から終わりまで描いて、焼いた板と初めての描き方を数える
  { const s = stage(PORTRAIT); watch.plates = 0; made.length = 0; await s.prepare(true); out.baked = watch.plates; out.bakeCanvases = made.length; out.heldMB = heldMB(s.cv); out.left = R.platesLeft;
    watch.on = true; watch.fresh = 0; let diff = 0, ink = 0, k = 0, frames = 0, late = 0;
    for (let t = 0; t < end; t += STEP) { watch.plates = 0; const left = R.platesLeft; s.draw(t); late += Math.max(0, watch.plates - (left - R.platesLeft)); frames++; if (t === shotsAt[k]) { const p = s.pixels(); diff += same(p, plainShots[k]); for (let i = 3; i < p.length; i += 4) if (p[i]) ink++; k++; } }
    watch.on = false; out.playPlates = late; out.fresh = watch.fresh; out.diff = diff; out.ink = ink; out.frames = frames; out.shots = k;
    // 演奏中に、見本の絵(ヘルプ・図鑑・助手のおしゃべり)を 2D で描く: 見本は描けて、演奏の絵は変わらない
    { const c = ce.call(document, 'canvas'); c.width = 144; c.height = 112; const x = c.getContext('2d'); let ok = true; for (const k of RHYTHM_NOTE_SWATCH_KINDS.map(q => q.id)) { x.clearRect(0, 0, 144, 112); ok = R.drawSwatch(x, k, 144, 112) !== false && [...x.getImageData(0, 0, 144, 112).data].some(v => v > 0) && ok; }
      // 見本のあとに同じコマを描いたとき、絵を焼き直して GPU へ送り直していないか(texImage2D の回数)
      const G = WebGLRenderingContext.prototype, up = G.texImage2D; let sent = 0; G.texImage2D = function (...a) { sent++; return up.apply(this, a); };
      out.swatch = ok; s.draw(shotsAt[2]); G.texImage2D = up; out.resent = sent; out.afterSwatch = same(s.pixels(), plainShots[2]); }
    // 文脈を失って戻る: 板を焼き直して、同じ絵に戻る
    const gl = s.cv.getContext('webgl'), ext = gl && gl.getExtension('WEBGL_lose_context');
    if (ext) { ext.loseContext(); await raf(); await raf(); s.draw(shotsAt[1]); ext.restoreContext(); await new Promise(r => setTimeout(r, 120)); s.draw(shotsAt[1]); out.restored = same(s.pixels(), plainShots[1]); }
    R.release(); }
  // 横: 始まりに焼く量の上限と、曲の中の先回り(1コマ1枚・要る瞬間には焼き終わっている)
  { const s = stage(LANDSCAPE); watch.plates = 0; await s.prepare(true); out.wideStart = watch.plates; out.wideLeft = R.platesLeft;
    const plans = R.platePlan(s.notes); let worst = 0, late = 0; out.lateList = []; for (let t = 0; t < end; t += STEP) { watch.plates = 0; const left = R.platesLeft; s.draw(t); const fed = left - R.platesLeft; worst = Math.max(worst, fed); if (watch.plates > fed) { late += watch.plates - fed; { const m = watch.last.match(/plate:([^:]*):(\d+)/), i = Number(m[2]), a = (i >> 4), plan = plans.find(p => p.rgb === m[1] && p.a === (i >> 3) / 2 && !!p.air === !!(i & 4) && !!p.pressed === !!(i & 2)); out.lateList.push(`${t}ms ${m[1]} 比${(i >> 3) / 2}${i & 4 ? ' 空中' : ''}${i & 2 ? ' 押下' : ''} ${plan ? '要る時刻 ' + plan.t : '数えていない'}`); } } }
    out.wideWorst = worst; out.wideLate = late; out.wideEnd = R.platesLeft; const all = R.platePlan(s.notes); out.wideAll = all.length; out.wideMB = all.reduce((a, p) => a + p.bytes, 0) / 1048576; R.release(); }
  // 2D へ戻ったとき・クラシック
  { const s = stage(PORTRAIT, { webgl: false }); await s.prepare(true); s.draw(shotsAt[1]); const p = s.pixels(); let n = 0; for (let i = 3; i < p.length; i += 4) if (p[i]) n++; out.ink2d = n; out.left2d = R.platesLeft; R.release(); }
  { const s = stage(PORTRAIT, { eclipse: false }); watch.plates = 0; await s.prepare(true); out.classic = watch.plates; out.classicLeft = R.platesLeft; R.release(); }
  return out;
};

(async () => {
  const play = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/30-rhythm-play.jsx'), 'utf8');
  check('演奏の前の準備で、光の絵を焼いたあとに、演奏に使うノーツを渡して呼んでいる', /RHYTHM_CANVAS_RENDERER\.warmSprites\([\s\S]{0,900}RHYTHM_CANVAS_RENDERER\.warmPlates\(runRef\.current&&runRef\.current\.notes\)/.test(play));
  const file = process.env.MH_RHYTHM_MODE || path.join(ROOT, 'monster-hero/data/rhythm-mode.js');
  if (!fs.existsSync(file)) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 2 }), errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.setContent('<!doctype html><body style="margin:0"></body>'); await page.addScriptTag({ path: file });
    const r = await page.evaluate(inPage);
    check('縦: 準備の間に、この譜面で出る板を焼き終わる', r.baked > 60 && r.left < r.baked * .1, `${r.baked}枚・残り ${r.left}`);
    check('縦: 頭から終わりまで描いても、出た瞬間に焼く板がほとんど無い', r.playPlates <= 4, `${r.frames}コマで ${r.playPlates}枚`);
    check('初めて使う描き方(重ね方・ステンシルの組み合わせ)が、演奏中に出ない', r.fresh === 0, `${r.fresh}通り`);
    check('先に焼いても、描いた絵は1画素も変わらない', r.shots === 4 && r.diff === 0 && r.ink > 20000, `違う値 ${r.diff}・描いてある画素 ${r.ink}`);
    check('板1枚ごとに canvas を作らない(1枚を使い回す)', r.bakeCanvases < 100, `準備で作った canvas ${r.bakeCanvases}枚(板は ${r.baked}枚)`);
    check('GPU へ渡し終えた絵の canvas を持ち続けない', r.heldMB < 1, `準備のあとも持っている canvas ${r.heldMB.toFixed(2)}MB`);
    check('演奏中に見本の絵を 2D で描いても、見本が描けて、演奏の絵は変わらない', r.swatch === true && r.afterSwatch === 0, `見本 ${r.swatch}・違う値 ${r.afterSwatch}`);
    check('見本の絵を描いたあとも、演奏の絵を焼き直さない(その場の引っかかりが起きない)', r.resent === 0, `送り直した絵 ${r.resent}枚`);
    if (r.restored !== undefined) check('WebGL の文脈を失って戻っても、同じ絵に戻る', r.restored === 0, `違う値 ${r.restored}`);
    check('横: 始まりに焼く量に上限がある', r.wideLeft > 0 && r.wideStart < r.wideAll * .7, `全部で ${r.wideAll}枚 ${r.wideMB.toFixed(1)}MB のうち、始まりに ${r.wideStart}枚`);
    check('横: 残りは1コマ1枚まで・要る瞬間より前に焼き終わる', r.wideWorst <= 1 && r.wideLate <= 6 && r.wideEnd === 0, `1コマで最大 ${r.wideWorst}枚・間に合わなかった板 ${r.wideLate}枚・残り ${r.wideEnd}${process.argv.includes('--late') ? '\n  ' + r.lateList.join('\n  ') : ''}`);
    check('2D の描き方でも、板が描かれる(先には焼かない)', r.ink2d > 2000 && r.left2d === 0, `描いてある画素 ${r.ink2d}`);
    check('クラシックの見た目では何もしない', r.classic === 0 && r.classicLeft === 0, `${r.classic}枚`);
    check('ページでエラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ 月蝕の板と初めての描き方の温め: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
