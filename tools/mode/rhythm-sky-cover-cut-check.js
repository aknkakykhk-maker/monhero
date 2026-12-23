#!/usr/bin/env node
// 月蝕の「空中の面の重ね直し」を、色のある行だけに切って塗っても、面の全部を塗ったときと画素が同じかを確かめる(2026-12-22)。
//
//   node tools/mode/rhythm-sky-cover-cut-check.js
//
// 【なぜ要るか】
//   空中の面は、地上のノーツと光の上にだけ乗る塗り(source-atop)なので、色の無い所を塗っても絵は変わらない。
//   そこで rhythmCreateGL2D が「色を置いた行の左右の端」を覚えて、そこだけに切って塗る(画面の約28%を毎コマ塗っていたのを減らした)。
//   覚え漏れがあると、その所だけ面が乗らず、ノーツの色が1段明るく抜ける。目では気づきにくいので、画素で見張る。
//   描く部品(GL2D・板・帯)に新しい描き方を足して、範囲を知らせ忘れたときもここで落ちる。
// 【見る物】
//   ・乱数(種は固定)で作った場面を、切る形と切らない形の2枚の板に同じ順で描き、全部の画素を比べる
//     (絵の貼り付け・傾けた絵・1色の形・グラデーション・太い線・細い線・足し算の光・GPU の板・光の筆)
//     光の筆(30-rhythm-light-pen.jsx)は 2026-12-23 に足した。範囲を知らせずに描いていて、光の柱の中に、ノーツのまわりの四角が見えていた
//   ・切った形で塗る広さが、面の全部より減っているか(効いていなければ意味が無い)
//   ・真っすぐに並んだ点の太い線は、途中の点を省いても、少しだけ曲げた(省かない)線と同じ絵か。途中の点の数で三角形が増えないか
// Playwright が無い環境では SKIP。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP playwright が無い'); process.exit(0); } }
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const inPage = () => {
  const W = 390, H = 844, D = 2;
  const board = cut => { const c = document.createElement('canvas'); c.width = W * D; c.height = H * D; document.body.appendChild(c); const g = rhythmCreateGL2D(c, true); return { c, g, gl: c.getContext('webgl'), cut }; };
  const A = board(true), B = board(false);
  if (!A.g || !B.g) return { skip: 'WebGL を作れない' };
  for (const b of [A, B]) b.pen = b.g.createLightPen(rhythmCreateLightPen); let pens = 0;
  const INKS = [rhythmLightInk('#ffffff', '#9fd8ff'), rhythmLightInk('#ff6fb5', '#a0208a'), rhythmLightInk('#6ff0c8', '#1f7f9f')];
  let seed = 20261222; const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const between = (a, b) => a + (b - a) * rnd();
  // 貼る絵(ふちのぼけた丸)
  const sprite = document.createElement('canvas'); sprite.width = sprite.height = 64; { const s = sprite.getContext('2d'), g = s.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(1, 'rgba(90,200,255,0)'); s.fillStyle = g; s.fillRect(0, 0, 64, 64); }
  const area = { a: 0, b: 0 };
  for (const [b, k] of [[A, 'a'], [B, 'b']]) { let box = null; const sc = b.gl.scissor.bind(b.gl), en = b.gl.enable.bind(b.gl), di = b.gl.disable.bind(b.gl), da = b.gl.drawArrays.bind(b.gl); let on = false;
    b.gl.scissor = (x, y, w, h) => { box = w * h; sc(x, y, w, h); }; b.gl.enable = c => { if (c === b.gl.SCISSOR_TEST) on = true; en(c); }; b.gl.disable = c => { if (c === b.gl.SCISSOR_TEST) on = false; di(c); };
    b.gl.drawArrays = (m, f, n) => { if (b.atop) area[k] += on ? box : b.planeArea; da(m, f, n); }; }
  // 1つの場面の手順(同じ数で2枚に描く)
  const scene = () => {
    const ops = [], n = 1 + Math.floor(rnd() * 7);
    for (let i = 0; i < n; i++) {
      const x = between(-20, W + 20), y = between(-20, H + 20), w = between(8, 120), h = between(6, 220), k = Math.floor(rnd() * 10), a = between(.2, 1), add = rnd() < .4;
      const pts = Array.from({ length: 3 + Math.floor(rnd() * 14) }, (_, j) => [x + Math.sin(j * .5 + i) * w * .4, y - j * between(8, 24)]);
      ops.push({ k, x, y, w, h, a, add, pts, turn: between(-.8, .8), lw: between(1, 60), cap: rnd() < .6 ? 'round' : 'butt', rgb: [0, 0, 0].map(() => Math.floor(between(40, 255))).join(',') });
    }
    const top = between(20, 200), bot = between(430, 620), l = between(0, 120), r = between(270, 390);
    return { ops, plane: [[l + 60, top], [r - 60, top], [r, bot], [l, bot]] };
  };
  const paint = (b, s) => {
    const { g } = b; b.atop = false;
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.setTransform(D, 0, 0, D, 0, 0); g.prepareSkyCover(b.cut); g.clearRect(0, 0, W, H);
    for (const o of s.ops) {
      g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = o.a; g.globalCompositeOperation = o.add ? 'lighter' : 'source-over'; g.lineCap = 'butt'; g.lineJoin = 'round';
      if (o.k >= 8) { const p = b.pen; if (!p) continue; pens++; p.scale = D; p.ink(INKS[Math.floor(o.x + 40) % 3]); p.begin(4); for (let j = 0; j < 4; j++) p.row(o.x - o.w * (.5 - j * .1), o.y - o.h * j / 3, o.x + o.w * (.5 - j * .1), o.y - o.h * j / 3, o.a * (1 - j / 3)); p.star(o.x, o.y - o.h * .4, o.w * .3, o.w * .4, o.a); p.ring(1, o.x, o.y, o.w * .4, o.w * .1, 2, 1.4, o.a); p.flush(); }
      else if (o.k <= 1) g.drawImage(sprite, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
      else if (o.k === 2) { const c = Math.cos(o.turn), q = Math.sin(o.turn); g.setTransform(c * D, q * D, -q * D, c * D, o.x * D, o.y * D); g.drawImage(sprite, -o.w / 2, -o.h, o.w, o.h); }
      else if (o.k === 3) { g.fillStyle = `rgb(${o.rgb})`; g.fillRect(o.x, o.y, o.w, o.h * .2); }
      else if (o.k === 4) { const gr = g.createLinearGradient(0, o.y, 0, o.y - o.h); gr.addColorStop(0, `rgba(${o.rgb},.9)`); gr.addColorStop(.3, 'rgba(255,255,255,.5)'); gr.addColorStop(.7, `rgba(${o.rgb},.2)`); gr.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = gr; g.beginPath(); g.moveTo(o.x - o.w / 2, o.y); g.lineTo(o.x + o.w / 2, o.y); g.lineTo(o.x + o.w / 5, o.y - o.h); g.lineTo(o.x - o.w / 5, o.y - o.h); g.closePath(); g.fill(); }
      else if (o.k <= 6) { g.lineCap = o.cap; g.lineWidth = o.k === 5 ? o.lw : 2; g.strokeStyle = `rgba(${o.rgb},.7)`; g.beginPath(); o.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
      else if (g.plate) g.plate.draw({ cx: o.x, cy: o.y, w: o.w, h: 16, radius: 6, alpha: o.a, sizeMul: 1, outline: 3, outlineColor: 'rgba(2,6,23,.88)', ring: '', gradient: [['#ffffff', 0], [`rgb(${o.rgb})`, .5], ['#223344', 1]], border: 'rgba(255,255,255,.8)', inset: 'rgba(255,255,255,.4)', failed: false, wide: false, hold: false, dark: 0, pressed: false });
    }
    g.setTransform(D, 0, 0, D, 0, 0); g.flushPending(); b.atop = true;
    { const p = s.plane; b.planeArea = ((p[1][0] - p[0][0]) + (p[2][0] - p[3][0])) / 2 * (p[2][1] - p[0][1]) * D * D; }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(15,66,108,.105)'; g.beginPath(); s.plane.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    const y0 = s.plane[2][1], gr = g.createLinearGradient(0, y0 - 2, 0, y0 + 20); gr.addColorStop(0, 'rgba(58,199,233,0)'); gr.addColorStop(.1, 'rgba(207,253,255,.19)'); gr.addColorStop(1, 'rgba(21,89,137,0)'); g.fillStyle = gr; g.fillRect(s.plane[3][0], y0 - 2, s.plane[2][0] - s.plane[3][0], 22);
    g.globalCompositeOperation = 'source-over'; g.flushPending(); b.atop = false;
    // 面のあとに空中のノーツが続く(切り取りが残っていないか)
    g.globalAlpha = .9; g.drawImage(sprite, 100, 100, 60, 30); g.fillStyle = '#fff'; g.fillRect(10, 800, 200, 3); g.flushPending();
    const px = new Uint8Array(W * D * H * D * 4); b.gl.readPixels(0, 0, W * D, H * D, b.gl.RGBA, b.gl.UNSIGNED_BYTE, px); return px;
  };
  const compare = (p, q) => { let n = 0, max = 0; for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); if (d) { n++; if (d > max) max = d; } } return { n, max }; };
  let bad = 0, worst = 0, ink = 0; const N = 60;
  for (let i = 0; i < N; i++) { const s = scene(), a = paint(A, s), b = paint(B, s), d = compare(a, b); if (d.n) bad++; worst = Math.max(worst, d.max); for (let k = 3; k < a.length; k += 400) if (a[k]) { ink++; break; } }
  // 真っすぐな太い線: 途中の円を省く線と、省かれない程度に曲げた線(0.02画素)を比べる
  const line = (b, wobble, steps = 17) => { const { g } = b; g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.prepareSkyCover(false); g.clearRect(0, 0, W, H); const gr = g.createLinearGradient(0, 700, 0, 200); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.5, 'rgba(52,211,153,.35)'); gr.addColorStop(1, 'rgba(52,211,153,0)'); g.strokeStyle = gr; g.lineCap = 'round'; g.lineWidth = 80; g.beginPath(); for (let i = 0; i <= steps; i++) { const y = 700 - i * 510 / steps, x = 160 + i * 51 / steps + (i % 2 ? wobble : 0); if (i) g.lineTo(x, y); else g.moveTo(x, y); } let verts = 0; const da = b.gl.drawArrays; b.gl.drawArrays = (m, f, n) => { verts += n; da(m, f, n); }; g.stroke(); g.flushPending(); b.gl.drawArrays = da; const px = new Uint8Array(W * D * H * D * 4); b.gl.readPixels(0, 0, W * D, H * D, b.gl.RGBA, b.gl.UNSIGNED_BYTE, px); return { px, verts }; };
  const straight = line(A, 0), two = line(A, 0, 1), bent = line(B, .02), ld = compare(straight.px, bent.px); let big = 0; for (let i = 0; i < straight.px.length; i++) if (Math.abs(straight.px[i] - bent.px[i]) > 24) big++;
  return { N, bad, worst, ink, area, pens, line: { n: ld.n, max: ld.max, big, a: straight.verts, two: two.verts, b: bent.verts } };
};

(async () => {
  const file = path.join(ROOT, 'monster-hero/data/rhythm-mode.js');
  if (!fs.existsSync(file)) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  try {
    const page = await browser.newPage(); await page.setContent('<!doctype html><body style="margin:0"></body>'); await page.addScriptTag({ path: file });
    // 光の筆の部品(JSX は使っていない)。公開の印は、ここでは要らないので切で渡す
    await page.addScriptTag({ content: `const RHYTHM_LIGHT_RELEASE=false,RHYTHM_SCENE_LIGHT_RELEASE=false;\n${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/30-rhythm-light-pen.jsx'), 'utf8')}` });
    const r = await page.evaluate(inPage);
    if (r.skip) { console.log('SKIP ' + r.skip); return; }
    check(`空中の面を切って塗っても、面の全部を塗ったときと同じ絵(乱数の場面 ${r.N}枚)`, r.bad === 0 && r.ink > r.N * .8, `違った場面 ${r.bad}・いちばん大きい差 ${r.worst}/255`);
    check('光の筆の光も、場面に入っている', r.pens > 20, `${r.pens}回`);
    check('切った形のほうが、面に塗る広さが少ない', r.area.a < r.area.b * .75, `面の全部の ${(r.area.a / r.area.b * 100).toFixed(0)}%`);
    check('真っすぐな太い線は、途中の円を省いても同じ絵(ふちの丸めを除く)', r.line.big <= 40, `差 ${r.line.n / 4 | 0}画素・大きい差(24超)${r.line.big}`);
    check('真っすぐな太い線は、途中に点がいくつあっても、両はしの2点だけの線と同じ数の三角形で描く', r.line.a === r.line.two && r.line.two > 0 && r.line.a < r.line.b, `三角形の点: 途中の点16個 ${r.line.a} / 2点だけ ${r.line.two} / 少し曲げた線 ${r.line.b}`);
  } finally { await browser.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ 空中の面の切り取りと太い線: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.message || e); process.exit(1); });
