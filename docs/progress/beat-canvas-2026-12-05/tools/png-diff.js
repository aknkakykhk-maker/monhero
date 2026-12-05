// 2枚の止め絵を画素ごとに比べる(2026-12-05)。使い方: node png-diff.js a.png b.png [差の絵.png]
// 出す数: 違う画素の割合(色の差が 8/255 を超えた画素)・いちばん大きい差・平均の差
const path = require('path');
const req = (m) => { try { return require(path.join(__dirname, '../../../../tools/node_modules', m)); } catch { return require(m); } };
const sharp = req('sharp');
(async () => {
  const [a, b, out] = process.argv.slice(2);
  const raw = async (f) => sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const A = await raw(a), B = await raw(b);
  if (A.info.width !== B.info.width || A.info.height !== B.info.height) { console.log(`大きさが違う ${A.info.width}x${A.info.height} / ${B.info.width}x${B.info.height}`); process.exit(1); }
  const n = A.info.width * A.info.height, O = Buffer.alloc(n * 3); let over = 0, max = 0, sum = 0;
  for (let i = 0; i < n; i++) { const d = Math.max(Math.abs(A.data[i * 3] - B.data[i * 3]), Math.abs(A.data[i * 3 + 1] - B.data[i * 3 + 1]), Math.abs(A.data[i * 3 + 2] - B.data[i * 3 + 2])); sum += d; if (d > max) max = d; if (d > 8) over++; const v = Math.min(255, d * 8); O[i * 3] = v; O[i * 3 + 1] = d > 8 ? 0 : v; O[i * 3 + 2] = d > 8 ? 0 : v; }
  console.log(`${path.basename(a)} と ${path.basename(b)}: 違う画素 ${(over / n * 100).toFixed(3)}%(${over}個) いちばん大きい差 ${max}/255 平均の差 ${(sum / n).toFixed(3)}/255`);
  if (out) await sharp(O, { raw: { width: A.info.width, height: A.info.height, channels: 3 } }).png().toFile(out);
})();
