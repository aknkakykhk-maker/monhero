// フロリエルの変身後の染色を、いくつかの案で同じ色・同じ倍率・同じ場所に横へ並べる(2026-12-19 社長「どっちも染色精度悪い」→ 4つを見比べる)。
//
//   node image/make-floriel-dye-compare4.js <出力フォルダ> "<名前>=<フォルダ>" "<名前>=<フォルダ>" ... [--note "<注>"]...
//
// 各フォルダは shoot-floriel-dye-zooms.js で撮った物(full.png・z-*.png)。同じ名前の絵を左から順に並べ、上に案の名前、下に注を書いて JPEG で書き出す。
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { createCanvas } = require('canvas');

const argv = process.argv.slice(2);
const OUT = argv[0];
const cols = [], notes = [];
for (let i = 1; i < argv.length; i++) {
  if (argv[i] === '--note') { notes.push(argv[++i]); continue; }
  const at = argv[i].indexOf('=');
  if (at > 0) cols.push([argv[i].slice(0, at), argv[i].slice(at + 1)]);
}
if (!OUT || cols.length < 2) { console.log('使い方: node image/make-floriel-dye-compare4.js <出力> "<名前>=<フォルダ>" "<名前>=<フォルダ>" ... [--note "<注>"]'); process.exit(1); }
const FONT = '"IPAGothic", "Noto Sans CJK JP", sans-serif';
// 並べる順は、撮る道具が書いた order.json(全身 → 境目を上から下へ)
const ORDER = JSON.parse(fs.readFileSync(path.join(cols[0][1], 'order.json'), 'utf8'));
const GAP = 8;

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
    const files = cols.map(([, dir]) => path.join(dir, `${key}.png`));
    if (!files.every((f) => fs.existsSync(f))) continue;
    const metas = await Promise.all(files.map((f) => sharp(f).metadata()));
    const W = metas.reduce((s, m) => s + m.width, 0) + GAP * (cols.length - 1), bodyH = Math.max(...metas.map((m) => m.height));
    const measure = createCanvas(W, 10).getContext('2d'); measure.font = `13px ${FONT}`;
    const noteLines = notes.flatMap((t) => wrap(measure, `※ ${t}`, W - 16));
    const headH = 30, footH = noteLines.length ? 10 + noteLines.length * 18 : 0;
    const head = createCanvas(W, headH), hx = head.getContext('2d');
    hx.fillStyle = '#11131f'; hx.fillRect(0, 0, W, headH);
    hx.fillStyle = '#ffe08a'; hx.font = `bold 15px ${FONT}`;
    const layers = [];
    let x0 = 0;
    cols.forEach(([name], i) => { hx.fillText(name, x0 + 8, 20); layers.push({ input: files[i], left: x0, top: headH }); x0 += metas[i].width + GAP; });
    layers.unshift({ input: head.toBuffer('image/png'), left: 0, top: 0 });
    if (footH) {
      const foot = createCanvas(W, footH), fx = foot.getContext('2d');
      fx.fillStyle = '#11131f'; fx.fillRect(0, 0, W, footH);
      fx.fillStyle = '#dfe6ff'; fx.font = `13px ${FONT}`;
      noteLines.forEach((t, i) => fx.fillText(t, 8, 22 + i * 18));
      layers.push({ input: foot.toBuffer('image/png'), left: 0, top: headH + bodyH });
    }
    const out = path.join(OUT, `${String(n).padStart(2, '0')}-${key.replace(/^z-/, 'zoom-')}.jpg`);
    await sharp({ create: { width: W, height: headH + bodyH + footH, channels: 3, background: '#000' } }).composite(layers).jpeg({ quality: 90 }).toFile(out);
    n++;
  }
  console.log(`書き出しました: ${OUT}(${n - 1}枚)`);
})().catch((e) => { console.error(e); process.exit(1); });
