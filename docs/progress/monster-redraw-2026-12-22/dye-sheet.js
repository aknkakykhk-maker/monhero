#!/usr/bin/env node
// ゲームと同じ処理(getDyeRegionMasks と getRecoloredImage)で8色に染めた1列と、部位ごとの陰影の幅を出す。
// 使い方: node dye-sheet.js <種族id> <書き出すPNG>   … 直す前と後で回して並べる
// 陰影の幅 = 部位の中の明るさ(Lab の L)の、暗い5%と明るい95%の差。元の絵の幅と比べる
'use strict';
const fs = require('fs'), path = require('path');
const { currentLabels, getData, decodeDataUrl, createCanvas } = require(path.join(__dirname, '../../../tools/image/dye-mask-lib'));
const COLORS = [['元の絵', null], ['赤', 'red'], ['黄', 'yellow'], ['緑', 'green'], ['青', 'blue'], ['紫', 'purple'], ['桃', 'pink'], ['黒', 'black'], ['白', 'white']];
const [id, out] = process.argv.slice(2); const S = 420;
const Lx = (r, g, b) => { const f = (v) => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }; const y = .2126 * f(r) + .7152 * f(g) + .0722 * f(b); return y > .008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
(async () => {
  const c = await currentLabels(id); const { W, H, dye, url, src, srcData, masks, L } = c; const n = masks.length;
  const mk = await Promise.all(masks.map(decodeDataUrl)); const row = createCanvas(COLORS.length * S, S), g = row.getContext('2d'); g.fillStyle = '#ecf0f6'; g.fillRect(0, 0, row.width, S);
  const span = {};
  for (const [ci, [name, col]] of COLORS.entries()) {
    const cv = createCanvas(W, H), x = cv.getContext('2d'); x.drawImage(src, 0, 0);
    if (col) for (let r = 0; r < n; r++) { const re = await decodeDataUrl(await dye.getRecoloredImage(url, col, id, r)); const t = createCanvas(W, H), tx = t.getContext('2d'); tx.drawImage(re, 0, 0, W, H); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mk[r], 0, 0, W, H); x.drawImage(t, 0, 0); }
    const d = x.getImageData(0, 0, W, H).data; span[name] = [];
    for (let r = 0; r < n; r++) { const v = []; for (let i = 0; i < W * H; i++) if (L[i] === r && Math.max(srcData[i * 4], srcData[i * 4 + 1], srcData[i * 4 + 2]) > 140) v.push(Lx(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])); v.sort((a, b) => a - b); span[name].push(+(v[Math.floor(v.length * .95)] - v[Math.floor(v.length * .05)] || 0).toFixed(1)); }
    const s = S / Math.max(W, H); g.imageSmoothingQuality = 'high'; g.drawImage(cv, ci * S + (S - W * s) / 2, (S - H * s) / 2, W * s, H * s);
  }
  if (out) fs.writeFileSync(out, row.toBuffer('image/png')); console.log(JSON.stringify({ id, span }));
})();
