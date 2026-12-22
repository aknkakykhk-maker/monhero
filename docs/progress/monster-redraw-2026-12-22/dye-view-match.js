#!/usr/bin/env node
// 正面と横の絵を同じ色で染めたとき、同じ色に見えるかを数で確かめる(ゲームと同じ染めの計算 getRecoloredImage を使う)。
// 使い方: node dye-view-match.js <種族id> <正面の絵> <正面のマスク> <横の絵> <横のマスク> <書き出すPNG>
// 部位ごとに、色のまんなかの値(Lab の中央値)の差 ΔE94 と、明るい所・暗い所の幅の差を出す。
// 目安の線は、正面の絵の中だけで上半分と下半分を比べた差(自然なばらつき)と 5 の大きいほう。超えたら NG
'use strict';
const fs = require('fs'); const path = require('path');
const { loadDyeModule, decodeDataUrl, createCanvas } = require('../../../tools/harness');
const [baseId, fa, fm, sa, sm, out] = process.argv.slice(2);
if (!out) { console.log('使い方: node dye-view-match.js <種族id> <正面の絵> <正面のマスク> <横の絵> <横のマスク> <書き出すPNG>'); process.exit(1); }
const COLORS = [['元の色', null], ['赤', 'red'], ['黄', 'yellow'], ['緑', 'green'], ['青', 'blue'], ['紫', 'purple'], ['黒', 'black'], ['白', 'white'], ['作った色', 'custom:200:40:80']];
const REG = [['体', [255, 0, 0]], ['葉', [0, 255, 0]], ['くちばし', [0, 0, 255]]]; const N = 384;
const url = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const px = async (u, smooth = true) => { const i = await decodeDataUrl(u); const c = createCanvas(N, N), x = c.getContext('2d'); x.imageSmoothingEnabled = smooth; const s = N / Math.max(i.width, i.height); x.drawImage(i, (N - i.width * s) / 2, (N - i.height * s) / 2, i.width * s, i.height * s); return x.getImageData(0, 0, N, N); };
const lab = (r, g, b) => { const f = (v) => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }; const [R, G, B] = [f(r), f(g), f(b)]; const h = (t) => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; const X = h((.4124 * R + .3576 * G + .1805 * B) / .95047), Y = h(.2126 * R + .7152 * G + .0722 * B), Z = h((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
const q = (a, p) => { a.sort((x, y) => x - y); return a[Math.floor(a.length * p)]; };
const dE = (a, b) => { const C1 = Math.hypot(a[1], a[2]), C2 = Math.hypot(b[1], b[2]), dL = a[0] - b[0], dC = C1 - C2, dH2 = Math.max(0, (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 - dC ** 2); return Math.sqrt(dL ** 2 + (dC / (1 + .045 * C1)) ** 2 + dH2 / (1 + .015 * C1) ** 2); };
(async () => {
  const dye = loadDyeModule(); const view = {};
  for (const [k, a, m] of [['正面', fa, fm], ['横', sa, sm]]) {
    const src = url(a), art = await px(src), mk = await px(url(m), false);
    const at = (i) => { if (mk.data[i * 4 + 3] < 128 || art.data[i * 4 + 3] < 250) return -1; return REG.findIndex(([, c]) => c.every((v, j) => Math.abs(v - mk.data[i * 4 + j]) < 90)); };
    const reg = Array.from({ length: N * N }, (_, i) => at(i)); view[k] = { src, art, reg };
  }
  const stat = (im, reg, r, half) => { const L = [], A = [], B = []; const ys = []; reg.forEach((v, i) => { if (v === r) ys.push(Math.floor(i / N)); }); const mid = q(ys, .5); reg.forEach((v, i) => { if (v !== r) return; const y = Math.floor(i / N); if (half === 0 && y > mid) return; if (half === 1 && y <= mid) return; const p = lab(im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2]); L.push(p[0]); A.push(p[1]); B.push(p[2]); }); return { med: [q(L, .5), q(A, .5), q(B, .5)], span: q(L, .9) - q(L, .1) }; };
  const S = 230, sheet = createCanvas(COLORS.length * S, S * 2 + 40), g = sheet.getContext('2d'); g.fillStyle = '#ecf0f6'; g.fillRect(0, 0, sheet.width, sheet.height); g.font = '22px IPAGothic'; let ng = 0;
  for (const [ci, [name, id]] of COLORS.entries()) {
    const res = {}; g.fillStyle = '#28324a'; g.fillText(name, ci * S + 14, 28);
    for (const [vi, k] of ['正面', '横'].entries()) {
      const { src, art, reg } = view[k]; const c = createCanvas(N, N), im = c.getContext('2d').createImageData(N, N); im.data.set(art.data); res[k] = [];
      for (let r = 0; r < REG.length; r++) { const re = id ? await px(await dye.getRecoloredImage(src, id, baseId, r)) : art; reg.forEach((v, i) => { if (v === r) for (let j = 0; j < 3; j++) im.data[i * 4 + j] = re.data[i * 4 + j]; }); }
      for (let r = 0; r < REG.length; r++) res[k].push([stat(im, reg, r), stat(im, reg, r, 0), stat(im, reg, r, 1)]);
      c.getContext('2d').putImageData(im, 0, 0); g.drawImage(c, ci * S, 40 + vi * S, S, S);
    }
    console.log(name + ': ' + REG.map(([rn], r) => { const f = res['正面'][r], s = res['横'][r]; const d = dE(f[0].med, s[0].med), lim = Math.max(5, dE(f[1].med, f[2].med)); const bad = d > lim; if (bad && id) ng++; return `${rn} 差${d.toFixed(1)}(目安${lim.toFixed(1)})${bad ? '★' : ''} 明暗の幅${f[0].span.toFixed(0)}/${s[0].span.toFixed(0)}`; }).join(' | '));
  }
  fs.writeFileSync(out, sheet.toBuffer('image/png')); console.log(ng ? `NG 目安を超えた所 ${ng}` : 'OK 正面と横は同じ色に見える'); process.exit(ng ? 1 : 0);
})();
