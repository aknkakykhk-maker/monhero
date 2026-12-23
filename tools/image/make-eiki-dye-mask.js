// エイキの染色マスクを作る(2026-12-22 社長「A案 黒い布も金も染めない」)。
//
//   node image/make-eiki-dye-mask.js --out <PNG>   … 試すだけ
//   node image/make-eiki-dye-mask.js --apply       … 配信マスクへ書き、images-ally.js のキャッシュキーを付け直す
//
// 出発点は refine-dye-mask.js の Eiki の設定で仕上げた部位分け(①髪・腹のリボン・桜の飾り ②刀身・足元のオーラ ③鎧)。分け方は変えない。
// 前は、黒い布と金のふちが半分だけ染まり、袖のすその水色・髪の外側の房・足の爪に塗り残しがあった。
//   ① 黒い布(暗くて色の薄い、幅のある面)と金(黄〜橙)は染めない。目と首の黒も染めない
//   ② それ以外の塗り残しは全部染める: 髪の房・足の爪・腹の飾りの桃色は①、足元のオーラは②、ほかは③。細い線は、となりの部位に合わせる
//   ③ 小さな点をならす
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { loadImage } = require('canvas');
const { getData, labelsToMaskCanvas } = require('./dye-mask-lib');
const { refine, DEFAULTS, CONFIGS } = require('./refine-dye-mask');

const ROOT = path.resolve(__dirname, '..', '..');
const ART = path.join(ROOT, 'monster-hero/images/monsters/eiki.png');
const DEST = path.join(ROOT, 'monster-hero/images/monsters/eiki-dye-mask.PNG');
const BEFORE = path.join(ROOT, 'tools/art-sources/dye-masks/eiki-dye-mask-before-refine.png');
const ALLY = path.join(ROOT, 'monster-hero/data/images/images-ally.js');

(async () => {
  const art = await loadImage(ART);
  const W = art.width, H = art.height, N = W * H;
  const d = getData(art, W, H), m = getData(await loadImage(BEFORE), W, H, false);
  const L0 = new Int8Array(N);
  for (let i = 0; i < N; i++) L0[i] = d[i * 4 + 3] < 128 ? -2 : m[i * 4 + 3] < 20 ? -1 : m[i * 4] > 200 ? 0 : m[i * 4 + 1] > 200 ? 1 : 2;
  const L = refine(d, L0, W, H, { ...DEFAULTS, ...CONFIGS.Eiki }).L;
  const h = new Float32Array(N), s = new Float32Array(N), v = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255, mx = Math.max(r, g, b), dl = mx - Math.min(r, g, b);
    let q = 0; if (dl) { q = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; q *= 60; if (q < 0) q += 360; }
    h[i] = q; s[i] = mx ? dl / mx : 0; v[i] = mx;
  }
  const X = (i) => i % W, Y = (i) => Math.floor(i / W), box = (i, x0, y0, x1, y1) => X(i) >= x0 && X(i) < x1 && Y(i) >= y0 && Y(i) < y1;
  const mask = (fn) => { const o = new Uint8Array(N); for (let i = 0; i < N; i++) o[i] = L[i] !== -2 && fn(i) ? 1 : 0; return o; };
  // 縦横 (2r+1) の正方形で太らせる(grow=1)・細らせる(grow=0)
  const morph = (a, r, grow) => {
    let cur = a;
    for (const step of [1, W]) {
      const o = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        let hit = !grow;
        for (let k = -r; k <= r; k++) { const j = i + k * step; const val = j >= 0 && j < N && (step !== 1 || Y(j) === Y(i)) ? cur[j] : 0; if (grow ? val : !val) { hit = grow ? true : false; break; } }
        o[i] = hit ? 1 : 0;
      }
      cur = o;
    }
    return cur;
  };
  const comps = (a, fn) => { const seen = new Uint8Array(N); for (let q0 = 0; q0 < N; q0++) { if (!a[q0] || seen[q0]) continue; const c = [q0]; seen[q0] = 1; for (let q = 0; q < c.length; q++) { const p = c[q]; for (const n of [X(p) ? p - 1 : -1, X(p) < W - 1 ? p + 1 : -1, p - W, p + W]) if (n >= 0 && n < N && a[n] && !seen[n]) { seen[n] = 1; c.push(n); } } fn(c); } };
  const zone = (i) => Y(i) > 230 && Y(i) < 1110 && L[i] !== 1;
  // ① 黒い布: 幅のある暗い面だけ(線画の黒い線は入れない)
  const dark = mask((i) => zone(i) && L[i] !== 0 && v[i] < 0.45 && s[i] < 0.36);
  const core = morph(morph(morph(dark, 1, true), 1, false), 3, false), near = morph(core, 6, true);
  const black = mask((i) => near[i] && zone(i) && L[i] !== 0 && v[i] < 0.5 && s[i] < 0.42);
  const goldRaw = mask((i) => zone(i) && h[i] > 18 && h[i] < 50 && s[i] > 0.33 && v[i] > 0.3);
  const gold = morph(morph(goldRaw, 1, true), 1, false);
  comps(gold, (c) => { if (c.length < 40) for (const p of c) gold[p] = 0; });
  const eye = mask((i) => ((box(i, 445, 160, 485, 215) || box(i, 540, 160, 575, 215)) && s[i] > 0.25 && L[i] === -1) || (box(i, 455, 215, 570, 300) && v[i] < 0.45 && L[i] === -1));
  const keep = new Uint8Array(N); for (let i = 0; i < N; i++) keep[i] = black[i] || gold[i] || eye[i] ? 1 : 0;
  // ② 塗り残しを染める
  // 刀身は (205,720) から (3,1072) へ伸びるまっすぐな帯
  const inBlade = (x, y) => Math.abs(x - (205 - 0.505 * (y - 720))) < 22;
  const pink = (i) => h[i] > 315 && h[i] < 354 && s[i] > 0.28 && v[i] > 0.5;
  for (let i = 0; i < N; i++) {
    if (L[i] === -2) continue;
    if (keep[i]) { L[i] = -1; continue; }
    if (box(i, 455, 520, 570, 625) && h[i] > 316 && h[i] < 354 && s[i] > 0.4 && v[i] > 0.35) { L[i] = 0; continue; }      // 腹の飾りの宝石
    if (L[i] !== 1 && box(i, 420, 1100, 590, 1195) && pink(i) && s[i] < 0.75 && L[i] !== 0) { L[i] = 0; continue; }          // 足の爪
    if (L[i] === -1 && box(i, 0, 670, 235, 1080) && inBlade(X(i), Y(i))) { L[i] = 1; continue; }                          // 刀身のふち
    if (L[i] === -1 && Y(i) > 230 && Y(i) < 480 && (X(i) < 330 || X(i) > 690) && h[i] > 310 && h[i] < 354 && s[i] > 0.15 && v[i] > 0.25) { L[i] = 0; continue; } // 髪の外側の細い房
    if (L[i] !== -1 || v[i] < 0.42) continue;                                                                               // 線はあとで、となりに合わせる
    if (pink(i) && Y(i) > 180 && Y(i) < 560 && (X(i) < 400 || X(i) > 610) && s[i] > 0.4) L[i] = 0;                         // 髪の外側の房
    else if (Y(i) > 1130) L[i] = 1;
    else L[i] = 2;
  }
  for (let q = [], pass = 0; pass < 2; pass++) {
    q = []; for (let i = 0; i < N; i++) if (L[i] >= 0) q.push(i);
    for (let k = 0; k < q.length; k++) { const p = q[k]; for (const n of [X(p) ? p - 1 : -1, X(p) < W - 1 ? p + 1 : -1, p - W, p + W]) if (n >= 0 && n < N && L[n] === -1 && !keep[n]) { L[n] = L[p]; q.push(n); } }
  }
  // ③ 小さな点: 40画素までの島は、まわりでいちばん多い部位へ(黒い布・金・目の中の点は染めない側へ)
  for (const lab of [0, 2, -1]) comps(mask((i) => L[i] === lab), (c) => {
    if (c.length > 40) return; const cnt = {};
    for (const p of c) for (const n of [p - 1, p + 1, p - W, p + W]) if (n >= 0 && n < N && L[n] !== lab && L[n] !== -2) cnt[L[n]] = (cnt[L[n]] || 0) + 1;
    const best = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]; if (best) for (const p of c) L[p] = +best[0];
  });
  const cv = labelsToMaskCanvas(L, W, H), png = cv.toBuffer('image/png', { compressionLevel: 9 });
  const oi = process.argv.indexOf('--out');
  const n = [0, 0, 0, 0]; for (let i = 0; i < N; i++) if (L[i] !== -2) n[L[i] + 1]++;
  console.log(`エイキ: 染めない ${n[0]} / ① ${n[1]} / ② ${n[2]} / ③ ${n[3]} 画素`);
  if (oi > 0) fs.writeFileSync(process.argv[oi + 1], png);
  if (!process.argv.includes('--apply')) return;
  fs.writeFileSync(DEST, png);
  const hash = crypto.createHash('sha256').update(png).digest('hex').slice(0, 12);
  fs.writeFileSync(ALLY, fs.readFileSync(ALLY, 'utf8').replace(/(eiki-dye-mask\.PNG\?v=)[0-9a-f]+/, `$1${hash}`));
  console.log(`配信マスク: ${path.relative(ROOT, DEST)}(${(png.length / 1024).toFixed(0)}KB・${hash})`);
})();
