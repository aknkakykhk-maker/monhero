#!/usr/bin/env node
// canvas の filter: blur が効かない端末(iPhone の Safari など)でだけ働く代わりのぼかし(24-canvas-blur.jsx)の検査
//   ① 効く端末では何も差し替えない ② 効かない端末では働き、技の絵が効く端末の絵とほぼ同じになる ③ 画面に出ている面・filter を使わない面には触れない ④ 試合と合体技の絵を焼く前に、必ず測っている
//   node tools/success/canvas-blur-check.js
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), ROOT = path.resolve(__dirname, '../..'), P = path.join(ROOT, 'monster-hero/src/parts'), read = (f) => fs.readFileSync(path.join(P, f), 'utf8');
let ng = 0; const ok = (n, v, more = '') => { console.log(`${v ? 'OK' : 'NG'}: ${n}${v ? '' : ` — ${more}`}`); if (!v) ng++; };
(async () => {
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), pg = await br.newPage(); await pg.setContent('<body></body>');
  const R = await pg.evaluate((src) => {
    const load = () => new Function(`${src};return { canvasBlurFix, canvasBlurWorks, canvasBlurInstall };`)(), P = CanvasRenderingContext2D.prototype, D = Object.getOwnPropertyDescriptor(P, 'filter'), out = {};
    const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d', { willReadFrequently: true })); return c; }, px = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const diff = (a, b) => { const x = px(a), y = px(b); let s = 0, n = 0; for (let i = 0; i < x.length; i += 4) { const p = x[i + 3], q = y[i + 3]; if (p < 5 && q < 5) continue; n++; s += Math.abs(p - q); for (let k = 0; k < 3; k++) s += Math.abs(x[i + k] * p - y[i + k] * q) / 255; } return n ? s / n / 4 / 2.55 : 0; };
    // 絵の作り方の型: 塗り・線・形(Path2D)・四角・絵を写す・save と restore・切り抜き・重ね方・外へはみ出す形・傾けた面
    const S = {
      塗り: (x) => { x.filter = 'blur(6px)'; x.fillStyle = '#ff8040'; x.beginPath(); x.arc(80, 80, 40, 0, 7); x.fill(); x.filter = 'none'; x.fillStyle = '#fff'; x.beginPath(); x.arc(80, 80, 12, 0, 7); x.fill(); },
      細い線: (x) => { x.lineWidth = 6; x.strokeStyle = '#fff'; x.filter = 'blur(1.2px)'; x.beginPath(); x.moveTo(20, 30); x.bezierCurveTo(60, 0, 90, 160, 140, 90); x.stroke(); },
      形: (x) => { x.filter = 'blur(3px)'; x.fillStyle = '#48f'; x.fill(new Path2D('M40 20L130 60L70 140Z')); },
      四角と外: (x) => { x.filter = 'blur(9px)'; x.fillStyle = '#0c6'; x.fillRect(-20, 60, 90, 60); },
      戻す: (x) => { x.save(); x.filter = 'blur(5px)'; x.fillStyle = '#f0f'; x.fillRect(20, 20, 50, 50); x.restore(); x.fillStyle = '#ff0'; x.fillRect(90, 90, 40, 40); },
      切り抜き: (x) => { x.beginPath(); x.arc(80, 80, 60, 0, 7); x.clip(); x.filter = 'blur(4px)'; x.fillStyle = '#fff'; x.fillRect(10, 60, 140, 30); },
      重ね方: (x) => { x.fillStyle = '#263'; x.fillRect(20, 20, 120, 120); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 0.7; x.filter = 'blur(2px)'; x.beginPath(); x.arc(80, 80, 30, 0, 7); x.fill(); },
      傾けた面: (x) => { x.translate(80, 80); x.rotate(0.5); x.scale(1.4, 0.8); x.filter = 'blur(7px)'; x.fillStyle = '#fc3'; x.fillRect(-30, -30, 60, 60); },
      写す: (x) => { const c = make(160, 160, (q) => { q.fillStyle = '#c33'; q.fillRect(40, 40, 80, 80); q.fillStyle = '#39f'; q.fillRect(60, 60, 30, 30); }); x.filter = 'blur(8px)'; x.drawImage(c, 0, 0); },
    };
    const good = Object.fromEntries(Object.entries(S).map(([k, f]) => [k, make(160, 160, f)]));
    let m = load(); out.works = m.canvasBlurWorks(); m.canvasBlurFix(); const D1 = Object.getOwnPropertyDescriptor(P, 'filter'); out.same = !!D && D1.set === D.set && D1.get === D.get;
    delete P.filter; out.gone = !('filter' in P); m = load(); out.off = m.canvasBlurWorks(); const flat = Object.fromEntries(Object.entries(S).map(([k, f]) => [k, make(160, 160, f)])); m.canvasBlurFix(); out.on = m.canvasBlurWorks();
    out.rows = Object.entries(S).map(([k, f]) => [k, diff(good[k], flat[k]), diff(good[k], make(160, 160, f))]);
    const c1 = document.createElement('canvas'); document.body.append(c1); const x1 = c1.getContext('2d'); x1.filter = 'blur(4px)'; out.shown = Object.keys(x1).length; const x2 = document.createElement('canvas').getContext('2d'); x2.filter = 'none'; x2.beginPath(); x2.fill(); out.plain = Object.keys(x2).length;
    return out;
  }, read('24-canvas-blur.jsx')); await br.close();
  ok('効く端末では、効いていると見分ける', R.works === true); ok('効く端末では、何も差し替えない', R.same); ok('効かない端末のまねで、効いていないと見分ける', R.gone && R.off === false); ok('入れた後は、ぼける', R.on === true);
  for (const [k, a, b] of R.rows) ok(`${k}: 効く端末との差 ${b.toFixed(2)}(入れない時 ${a.toFixed(2)})`, b < 1.5 && b < a, '1.5 を超えた');
  ok('画面に出ている面には触れない', R.shown === 0); ok('ぼかしを使わない面には触れない', R.plain === 0);
  ok('試合の絵を焼く前に測る', /const load = async \(\) => \{\s*canvasBlurFix\(\);/.test(read('56-monsuc-boutfx-stage.jsx'))); ok('合体技の絵を焼く前に測る', /const beatQuestStageArt = \(A\) => \{\s*(?:if \(typeof canvasBlurFix === 'function'\) )?canvasBlurFix\(\);/.test(read('39-beat-quest-combo-stage.jsx')));
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
