// フロリエルの変身後の染色を、2つの案で同じ倍率・同じ場所に並べる(2026-12-19 社長「比較していいほうを使う」)。
//
//   node image/make-floriel-dye-compare.js <左のフォルダ> <右のフォルダ> <出力フォルダ> "<左の名前>" "<右の名前>" ["<注>" ...]
//
// 左右のフォルダは make-floriel-dye-closeups.js で撮った物(full.png・zoom-*.png・big-*.png)。
// 同じ名前の絵を左右に並べ、上に案の名前、下に注(部位の分け方の違い・絵が生成か元か)を書いて JPEG で書き出す。
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { createCanvas } = require('canvas');

const [L, R, OUT, nameL, nameR, ...notes] = process.argv.slice(2);
if (!L || !R || !OUT || !nameL || !nameR) { console.log('使い方: node image/make-floriel-dye-compare.js <左> <右> <出力> "<左の名前>" "<右の名前>" ["<注>" ...]'); process.exit(1); }
const FONT = '"IPAGothic", "Noto Sans CJK JP", sans-serif';
const ORDER = ['full', 'zoom-hair-skirt', 'zoom-top-skirt', 'zoom-bouquet', 'zoom-sleeve', 'zoom-face-hair', 'zoom-shoes', 'zoom-skirt-train', 'zoom-train', 'big-hair-skirt', 'big-belt', 'big-ribbon', 'big-bangs', 'big-frill-train', 'big-sleeve'];

// 字を幅に収めて折り返す(1字ずつ測る)
const wrap = (ctx, text, width) => {
  const lines = []; let cur = '';
  for (const ch of text) { if (ctx.measureText(cur + ch).width > width && cur) { lines.push(cur); cur = ch; } else cur += ch; }
  if (cur) lines.push(cur);
  return lines;
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let n = 1;
  for (const key of ORDER) {
    const a = path.join(L, `${key}.png`), b = path.join(R, `${key}.png`);
    if (!fs.existsSync(a) || !fs.existsSync(b)) continue;
    const ma = await sharp(a).metadata(), mb = await sharp(b).metadata();
    const W = ma.width + mb.width + 8, bodyH = Math.max(ma.height, mb.height);
    const measure = createCanvas(W, 10).getContext('2d'); measure.font = `13px ${FONT}`;
    const noteLines = notes.flatMap((t) => wrap(measure, `※ ${t}`, W - 16));
    const headH = 30, footH = noteLines.length ? 10 + noteLines.length * 18 : 0;
    const head = createCanvas(W, headH), hx = head.getContext('2d');
    hx.fillStyle = '#11131f'; hx.fillRect(0, 0, W, headH);
    hx.fillStyle = '#ffe08a'; hx.font = `bold 15px ${FONT}`;
    hx.fillText(nameL, 8, 20); hx.fillText(nameR, ma.width + 16, 20);
    const foot = createCanvas(W, Math.max(1, footH)), fx = foot.getContext('2d');
    fx.fillStyle = '#11131f'; fx.fillRect(0, 0, W, Math.max(1, footH));
    fx.fillStyle = '#dfe6ff'; fx.font = `13px ${FONT}`;
    noteLines.forEach((t, i) => fx.fillText(t, 8, 22 + i * 18));
    const layers = [
      { input: head.toBuffer('image/png'), left: 0, top: 0 },
      { input: a, left: 0, top: headH },
      { input: b, left: ma.width + 8, top: headH },
    ];
    if (footH) layers.push({ input: foot.toBuffer('image/png'), left: 0, top: headH + bodyH });
    const out = path.join(OUT, `${String(n).padStart(2, '0')}-${key}.jpg`);
    await sharp({ create: { width: W, height: headH + bodyH + footH, channels: 3, background: '#000' } }).composite(layers).jpeg({ quality: 86 }).toFile(out);
    n++;
  }
  console.log(`書き出しました: ${OUT}(${n - 1}枚)`);
})().catch((e) => { console.error(e); process.exit(1); });
