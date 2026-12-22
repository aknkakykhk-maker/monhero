#!/usr/bin/env node
// 演奏画面の見た目の案を、「空中と地上の見分け」「地上のノーツの見えやすさ」「位置のずれ」の数字で比べる(2026-12-22 見やすい視点)。
//
//   node tools/mode/rhythm-clear-view-measure.js --song deinos_phainein --at 35000 --sec 8 --view 縦 --look still,clear [--overlay フォルダ] [--json ファイル]
//
// 時計を止めて同じ場面を進め(rhythm-view-shots.js と同じ仕組み)、0.1秒ごとに画面を撮る。ノーツの位置は、描き手(drawNote)へ渡された値をそのまま控える。
// 【数字の読み方】
//   位置 … 同じ時刻の同じノーツの、中心と幅のずれの最大(px)。1つ目の見た目が基準。0 でなければ、押す位置の見え方が変わっている
//   見えやすさ … 板の明るさ ÷ まわりの明るさ(コントラスト比)。面の下の地上 / 面の外の地上 / 空中。「弱い1割」は、下から1割の値
//   手前と奥の差 … 空中の板のコントラスト比 ÷ 面の下の地上の板のコントラスト比。1 なら、手前の段も奥の段も同じ強さに見えている
//   線の色のずれ … 地上のホールドの帯が空中の判定線を横切る所の、線の色のずれ(ΔE・人の目の色の差。2 くらいまでは見分けがつかない)。大きいほど、奥の帯が手前の線を塗りつぶしている
'use strict';
const fs = require('fs'), path = require('path');
const S = require('./lib/rhythm-play-session'), { lookOf } = require('./rhythm-view-shots');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const sharp = require(path.join(S.ROOT, 'tools/node_modules/sharp'));
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, LIN = Float64Array.from({ length: 256 }, (_, i) => lin(i));
const lab = (r, g, b) => { const R = LIN[r | 0], G = LIN[g | 0], B = LIN[b | 0], f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * R + .3576 * G + .1805 * B) / .95047), y = f(.2126 * R + .7152 * G + .0722 * B), z = f((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; };
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;

async function collect(o) {
  const look = lookOf(o.look), p = await S.openPlay({ song: o.song, diff: 'HELL', view: o.view, from: o.at, lead: 700, raster: true, step: true, dpr: 2, root: o.root,
    overlay: o.overlay ? { dir: path.resolve(o.overlay), missing: new Set(), previous: { has: () => true } } : null, settings: { autoEffectDown: false, ...look.set, ...o.set }, storage: { ...look.ls } });
  try {
    const { page } = p; await page.evaluate(ms => window.__mhStep.start(ms), o.at);
    // 点数・判定の文字・叩いた光は、板の明るさの邪魔になるので外す
    await page.addStyleTag({ content: '[data-rhythm-hud],[data-rhythm-life],[data-rhythm-combo-box],[data-rhythm-judgment-text],[data-rhythm-hit-layer],header{visibility:hidden!important}' });
    await page.evaluate(() => {
      const R = RHYTHM_CANVAS_RENDERER, draw = R.drawNote.bind(R); window.__heads = []; R.drawHits = () => 0;
      R.drawNote = (n, g, op) => {
        const slide = n.type === 'SLIDE' || rhythmNoteIsSlide(n), h = slide ? rhythmSlideSkyAt(n, Math.max(n.timeMs, Number(g.chartNowMs) || 0)) : Number(n.skyHeight) || 0, line = rhythmSkyLineRatio() * (window.__H || (window.__H = document.querySelector('[data-rhythm-play-area]').clientHeight));
        let band = null; if (!h && g.band && g.band.length > 1) for (let i = 1; i < g.band.length; i++) { const a = g.band[i - 1], b = g.band[i]; if (line >= a.y && line <= b.y) { const k = (line - a.y) / (b.y - a.y || 1); band = [a.left + (b.left - a.left) * k, a.right + (b.right - a.right) * k]; } }
        if (g.head) window.__heads.push({ i: n.index, sky: h > .5, mix: h > 0 && h <= .5, slide, cx: g.head.cx, cy: g.head.cy, w: g.head.w, ds: op.depthScale, on: !!op.pressed, pop: op.pop != null, mon: !!op.monster, fail: !!op.failed, band });
        return draw(n, g, op);
      };
    });
    const shots = []; const line = await page.evaluate(() => { const a = document.querySelector('[data-rhythm-play-area]').getBoundingClientRect(); return { y: a.top + rhythmSkyLineRatio() * a.height, x: a.left, w: a.width, top: a.top, x0: rhythmProjectBoundary(0, RHYTHM_JUDGMENT_LINE_Y.ratio) * a.width, x1: rhythmProjectBoundary(RHYTHM_LANE_COUNT, RHYTHM_JUDGMENT_LINE_Y.ratio) * a.width }; });
    for (let t = 0; t < o.sec * 1000; t += 100) {
      const heads = await page.evaluate(async () => { for (let i = 0; i < 6; i++) { window.__heads.length = 0; await window.__mhStep.frame(1000 / 60); } return window.__heads.slice(); });
      const { data, info } = await sharp(await page.screenshot({ type: 'png', scale: 'device' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      shots.push({ t: Math.round(t), heads, px: data, W: info.width, H: info.height });
    }
    return { shots, line, look: o.look };
  } finally { await p.browser.close(); }
}

const at = (s, x, y) => (Math.max(0, Math.min(s.H - 1, y | 0)) * s.W + Math.max(0, Math.min(s.W - 1, x | 0))) * 3;
const lum = (s, x, y) => { const k = at(s, x, y); return .2126 * LIN[s.px[k]] + .7152 * LIN[s.px[k + 1]] + .0722 * LIN[s.px[k + 2]]; };
function patch(s, L, h) { const D = 2, w = h.w * D, hh = 13 * h.ds * D, cx = (L.x + h.cx) * D, cy = (L.top + h.cy) * D; return { w, hh, cx, cy }; }
function analyse(run) {
  const { shots, line } = run, under = [], out = [], sky = [], lines = [];
  for (const s of shots) {
    const solid = s.heads.filter(h => !h.pop && !h.fail);
    for (const h of solid) {
      if (h.mon || h.mix || h.on || h.w < 11) continue; const p = patch(s, line, h); if (p.cy < 30 || p.cy > s.H - 30) continue;
      // ほかの板と重なっている板は、明るさがまざるので数えない
      if (solid.some(q => q !== h && Math.abs(q.cy - h.cy) < 15 * h.ds && Math.abs(q.cx - h.cx) < (q.w + h.w) * .52)) continue;
      const inn = [], ring = []; for (let y = -.42; y <= .42; y += .07) for (let x = -.44; x <= .44; x += .03) inn.push(lum(s, p.cx + x * p.w, p.cy + y * p.hh));
      for (let x = -.5; x <= .5; x += .04) { ring.push(lum(s, p.cx + x * p.w, p.cy - p.hh * 1.25)); ring.push(lum(s, p.cx + x * p.w, p.cy + p.hh * 1.75)); }
      const ratio = (pct(inn, .7) + .05) / (pct(ring, .5) + .05); if (h.sky) sky.push(ratio); else if (h.cy < line.y - line.top - 12) under.push(ratio); else if (h.cy > line.y - line.top + 44) out.push(ratio);
    }
    for (const h of solid) if (h.band && !h.sky) { const y = Math.round(line.y * 2), a = (line.x + h.band[0]) * 2 + 8, b = (line.x + h.band[1]) * 2 - 8;
      if (b - a < 12 || solid.some(q => q.sky && Math.abs(q.cy + line.top - line.y) < 16 && Math.abs(q.cx + line.x - (a + b) / 4) < q.w)) continue; const rgb = (u, v) => { let R = 0, G = 0, B = 0, n = 0; for (let x = u; x < v; x += 2) for (let d = -3; d <= 3; d++) { const k = at(s, x, y + d); R += s.px[k]; G += s.px[k + 1]; B += s.px[k + 2]; n++; } return lab(R / n, G / n, B / n); };
      // 帯の無い所の線の色(中ほどの、板も帯も無い1区間)
      const busy = solid.filter(q => Math.abs(q.cy + line.top - line.y) < 18).map(q => [q.cx - q.w * .7, q.cx + q.w * .7]).concat(solid.filter(q => q.band).map(q => [q.band[0] - 14, q.band[1] + 14])); let free = null; const step = (line.x1 - line.x0) / 24;
      for (let i = 4; i < 20 && !free; i++) { const u = line.x0 + i * step + step * .2, v = u + step * .6; if (busy.some(([l, r]) => v > l && u < r)) continue; free = rgb((line.x + u) * 2, (line.x + v) * 2); }
      if (free) { const c = rgb(a, b); lines.push(Math.hypot(c[0] - free[0], c[1] - free[1], c[2] - free[2])); } }
  }
  return { under, out, sky, lines };
}
if (require.main === module) (async () => {
  const looks = String(arg('look', 'still')).split(','), views = String(arg('view', '縦')).split(','), rows = [];
  for (const view of views) {
    const runs = await Promise.all(looks.map(look => collect({ song: arg('song', 'deinos_phainein'), at: Number(arg('at', 35000)), sec: Number(arg('sec', 8)), view, look, overlay: arg('overlay'), root: arg('root'), set: JSON.parse(arg('set', '{}')) })));
    const base = runs[0]; console.log(`\n${arg('song', 'deinos_phainein')} ${view} ${base.shots.length}枚`);
    for (const r of runs) {
      let moved = 0, pairs = 0; r.shots.forEach((s, k) => { const m = new Map(base.shots[k].heads.map(h => [h.i, h])); for (const h of s.heads) { const b = m.get(h.i); if (!b) { moved = Infinity; continue; } pairs++; moved = Math.max(moved, Math.abs(b.cx - h.cx), Math.abs(b.cy - h.cy), Math.abs(b.w - h.w)); } });
      const a = analyse(r), f = x => Number.isFinite(x) ? x.toFixed(2) : '-', q = v => `${f(pct(v, .5))}(弱い1割 ${f(pct(v, .1))})`;
      console.log(`  ${r.look.padEnd(6)} 位置のずれ ${moved}px(${pairs}枚) ｜ 見えやすさ 面の下の地上 ${q(a.under)} / 面の外の地上 ${q(a.out)} / 空中 ${q(a.sky)} ｜ 手前と奥の差 ${f(pct(a.sky, .5) / pct(a.under, .5))} ｜ 線の色のずれ ΔE ${f(mean(a.lines))}(${a.lines.length}回)`);
      rows.push({ view, look: r.look, moved, under: pct(a.under, .5), under10: pct(a.under, .1), out: pct(a.out, .5), sky: pct(a.sky, .5), sky10: pct(a.sky, .1), layer: pct(a.sky, .5) / pct(a.under, .5), line: mean(a.lines) });
    }
  }
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(rows, null, 1));
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
