#!/usr/bin/env node
// 助手の顔アイコン(monster-hero/images/assistant/**/face/*.PNG)が、社長が選んだ切り方(r1223-432・465)の表
//   tools/assistant/face-icons-crops.json のとおりかを1枚ずつ見る。前の切り方や、別の絵に戻ったら落ちる。
//   node tools/assistant/face-icons-cut-check.js           確かめる
//   node tools/assistant/face-icons-cut-check.js --values  1枚ずつの差も出す
// 書き出しは face-icons-cut.py(PIL)。CI には PIL が無いので、ここは sharp で切り直して比べる(ミハリくん14・PR #10751)。
//   縮め方が PIL と少し違うので、画素ごとの一致ではなく、差の平均(透け方を掛けた RGBA・0〜255)で見る。
const fs = require('fs'), path = require('path');
const sharp = require('sharp');
const ROOT = path.resolve(__dirname, '../../monster-hero/images/assistant');
const TABLE = JSON.parse(fs.readFileSync(path.join(__dirname, 'face-icons-crops.json'), 'utf8'));
const SIZE = 256;
const MEAN_MAX = 1.5; // 実測(2026-12-24): 今の212枚は最大 0.40。横へ2%ずらすと最小 11.6・3%寄ると最小 8.4・前の切り方に戻すと70枚とも 20 以上(大きさ違いは無限大)
const raw = async (img) => { const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height }; };
const cutOf = async (name, c) => {
  const [outfit, base] = name.split('face/'), src = path.join(ROOT, outfit, base.replace(/\.PNG$/, '.webp'));
  const m = await sharp(src).metadata();
  if (m.width !== c.source[0] || m.height !== c.source[1]) throw new Error(`元の絵の大きさが変わった ${m.width}×${m.height} ← ${c.source.join('×')}`);
  const l = Math.max(0, c.x), t = Math.max(0, c.y), r = Math.min(m.width, c.x + c.side), b = Math.min(m.height, c.y + c.side);
  const part = await sharp(src).ensureAlpha().extract({ left: l, top: t, width: r - l, height: b - t })
    .extend({ left: l - c.x, top: t - c.y, right: c.x + c.side - r, bottom: c.y + c.side - b, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ compressionLevel: 0 }).toBuffer();
  return raw(sharp(part).resize(SIZE, SIZE, { kernel: 'lanczos3' }));
};
const meanDiff = (a, b) => {
  if (a.w !== b.w || a.h !== b.h) return Infinity;
  let sum = 0;
  for (let i = 0; i < a.data.length; i += 4) {
    const p = a.data[i + 3], q = b.data[i + 3]; sum += Math.abs(p - q);
    for (let k = 0; k < 3; k++) sum += Math.abs(a.data[i + k] * p - b.data[i + k] * q) / 255;
  }
  return sum / a.data.length;
};
(async () => {
  const names = Object.keys(TABLE), bad = [], all = [];
  const onDisk = [ROOT, ...fs.readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(ROOT, d.name))]
    .map((d) => path.join(d, 'face')).filter((d) => fs.existsSync(d)).flatMap((d) => fs.readdirSync(d).filter((f) => /\.png$/i.test(f)).map((f) => path.relative(ROOT, path.join(d, f)).split(path.sep).join('/')));
  for (const f of onDisk) if (!TABLE[f]) bad.push(`${f}: 切り方の表に無い`);
  let next = 0;
  const work = async () => { while (next < names.length) { const name = names[next++]; try {
    const d = meanDiff(await raw(sharp(path.join(ROOT, name))), await cutOf(name, TABLE[name])); all.push([d, name]);
    if (!(d <= MEAN_MAX)) bad.push(`${name}: 表のとおりの絵ではない(差の平均 ${d.toFixed(2)}・${MEAN_MAX} まで)`);
  } catch (e) { bad.push(`${name}: ${e.message}`); } } };
  await Promise.all([1, 2, 3, 4].map(work));
  all.sort((a, b) => b[0] - a[0]);
  if (process.argv.includes('--values')) all.forEach(([d, n]) => console.log(d.toFixed(3), n));
  bad.sort().forEach((x) => console.log(`NG: ${x}`));
  console.log(`${bad.length ? 'NG' : 'OK'}: 助手の顔アイコン ${names.length}枚・表のとおりでない物 ${bad.length}件・差の平均の最大 ${all.length ? all[0][0].toFixed(2) : '-'}`);
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
