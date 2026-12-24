// 行き来が分かる一枚絵: node …/proto/sheet.js <撮った所> <出力.png> tate|yoko
'use strict';
const path = require('path'), fs = require('fs'); const { chromium } = require('playwright'); const [, , dir, out, tag] = process.argv; const land = tag === 'yoko';
const W = land ? 760 : 330, k = W / (land ? 844 : 390), H = Math.round((land ? 390 : 844) * k);
const R = (x, y, w, h) => [x, y, w, h].map((v) => Math.round(v * k));
const T = [
  ['songs', '入口① 曲選びの「順位」', '赤い枠を押すとランキングが開く', land ? R(766, 320, 66, 56) : R(314, 766, 67, 68), 'in'],
  ['all', '1 全曲の一覧(入口② ランキングの最初のタブ「みんな」)', '難易度を選ぶと全曲が並ぶ。行を押す → その曲のその難易度の曲選びへ', land ? R(287, 5, 108, 40) : R(6, 60, 78, 50), ''],
  ['recent', '2 最近の記録', '顔か名前を押す → 4 その人へ。ほかの所を押す → 曲選びへ', land ? R(9, 118, 50, 54) : R(7, 188, 52, 54), ''],
  ['people', '3 人の一覧', '行を押す → 4 その人へ', land ? R(8, 170, 408, 56) : R(6, 244, 378, 62), ''],
  ['person', '4 人から見る', '「負けている」「まだの曲」で絞れる。行を押す → その曲の曲選びへ', land ? R(210, 107, 412, 44) : R(98, 190, 184, 54), ''],
];
const b64 = (n) => `data:image/png;base64,${fs.readFileSync(path.join(dir, `${tag}-${n}.png`)).toString('base64')}`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: land ? 1600 : 1790, height: 800 }, deviceScaleFactor: 1.5 });
  await p.setContent(`<style>*{box-sizing:border-box;margin:0}body{background:#f4f0e6;color:#1e1836;font-family:"Noto Sans CJK JP","IPAexGothic",sans-serif;padding:20px 24px}h1{font-size:24px;margin-bottom:4px}h1+p{font-size:14px;margin-bottom:16px}main{display:grid;grid-template-columns:repeat(${land ? 2 : 5},${W}px);gap:20px 22px}h2{font-size:15px;line-height:1.35;min-height:${land ? 0 : 41}px}figure p{font-size:13px;line-height:1.45;margin:2px 0 7px;min-height:${land ? 0 : 38}px}.s{position:relative;width:${W}px;height:${H}px}.s img{width:100%;height:100%;display:block}.s i{position:absolute;border:4px solid #ff2f3f;border-radius:8px;box-shadow:0 0 0 2px #fff}</style>
<h1>モンヒロビート 全国ランキング「みんな」の見本(${land ? '横 844×390' : '縦 390×844'})</h1><p>名前・点・時刻は作り物です。「この曲・総合・週間・イベント」のタブは今のまま残ります。赤い枠は押す所です。</p><main>${T.map(([n, h, t, r]) => `<figure><h2>${h}</h2><p>${t}</p><div class="s"><img src="${b64(n)}"><i style="left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px"></i></div></figure>`).join('')}</main>`);
  await p.screenshot({ path: out, fullPage: true }); await b.close();
})();
