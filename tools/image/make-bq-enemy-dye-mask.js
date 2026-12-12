#!/usr/bin/env node
// ビートクエストの新しい敵の絵(prepare-bq-enemy-art.js が作った monster-hero/images/monsters/bq-*.png)から、
// 色替え用の部位の型(<名前>-dye-mask.PNG・ほかのマスモンと同じ 赤=① / 緑=② / 青=③ の3部位)を作る。
//
//   node tools/image/make-bq-enemy-dye-mask.js             9体を全部
//   node tools/image/make-bq-enemy-dye-mask.js drum        名前の一部で絞る
//   PREVIEW=1 node tools/image/make-bq-enemy-dye-mask.js   tools/out/bq-enemy-dye/ に絵と型を重ねた確かめ用の絵も出す
//
// 【分け方】
//   ① 本体(アルファ 200 以上)の、暗い線(明るさ 22 未満)を除いた画素を、色(Lab・明るさの重みは 0.4)で3つに分ける(k-means・決まった初期値)
//      体の15%より多くが暗い子(黒い体)は、暗い所も面として分ける
//   ② 薄い縁(アルファ 32 以上)まで、いちばん近い色の組へ入れる。暗い線はまわりで多い部位へ(多数決をくり返す)
//   ③ 7×7 の多数決を3回かけて、小さな点をならす
//   ④ 広い順に 赤=① / 緑=② / 青=③(ゴーレムなどと同じ並び)
// 型の大きさ・位置は絵と同じ(EXACT_DYE_MASK_PLACEMENT は等倍)。アルファは 255(元絵のアルファは染めるときに掛かる)。
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
const { LIST } = require('./prepare-bq-enemy-art.js');

const DIR = path.join(ROOT, 'monster-hero/images/monsters');
const K = 3, CORE = 200, EDGE = 32, DARK_LINE = 22, L_WEIGHT = 0.4, DARK_BODY = 0.15;

const toLab = (r, g, b) => {
  const f = (c) => { c /= 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92; };
  const R = f(r), G = f(g), B = f(b);
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const h = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  // 明るさの重みを下げる(陰とつやで同じ面が2つに割れないように・色味で分ける)
  return [(116 * h(Y) - 16) * L_WEIGHT, 500 * (h(X) - h(Y)), 200 * (h(Y) - h(Z))];
};

const kmeans = (pts) => {
  // 決まった初期値: 明るさの順に並べた 1/6・3/6・5/6 の点
  const order = pts.map((p, i) => [p[0], i]).sort((a, b) => a[0] - b[0]);
  let c = [1, 3, 5].map((q) => pts[order[Math.floor((order.length * q) / 6)][1]].slice());
  for (let it = 0; it < 30; it++) {
    const s = c.map(() => [0, 0, 0, 0]);
    for (const p of pts) { const k = nearest(c, p); s[k][0] += p[0]; s[k][1] += p[1]; s[k][2] += p[2]; s[k][3]++; }
    c = s.map((v, k) => (v[3] ? [v[0] / v[3], v[1] / v[3], v[2] / v[3]] : c[k]));
  }
  return c;
};
const nearest = (c, p) => { let best = 0, bd = Infinity; for (let k = 0; k < c.length; k++) { const d = (c[k][0] - p[0]) ** 2 + (c[k][1] - p[1]) ** 2 + (c[k][2] - p[2]) ** 2; if (d < bd) { bd = d; best = k; } } return best; };

const vote = (lab, W, H, alpha, r, onlyUnset) => {
  const out = lab.slice(); let changed = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (alpha[i] < EDGE) continue; if (onlyUnset && lab[i] >= 0) continue;
    const n = new Array(K).fill(0);
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const v = lab[yy * W + xx]; if (v >= 0) n[v]++;
    }
    let best = -1, bn = 0; for (let k = 0; k < K; k++) if (n[k] > bn) { bn = n[k]; best = k; }
    if (best >= 0 && best !== lab[i]) { out[i] = best; changed++; }
  }
  return { out, changed };
};

const make = async (name) => {
  const file = path.join(DIR, `${name}.png`);
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H;
  const alpha = new Uint8Array(N), L = new Array(N);
  let core = 0, dark = 0;
  for (let i = 0; i < N; i++) {
    alpha[i] = data[i * 4 + 3]; if (alpha[i] < EDGE) continue;
    L[i] = toLab(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    if (alpha[i] >= CORE) { core++; if (L[i][0] < DARK_LINE * L_WEIGHT) dark++; }
  }
  // 体そのものが黒い子(音を食べる影・黒い楽団)は、暗い所も線ではなく面として分ける
  const DARK = dark / core > DARK_BODY ? -1 : DARK_LINE * L_WEIGHT;
  const pts = [];
  for (let i = 0; i < N; i += 3) if (alpha[i] >= CORE && L[i][0] >= DARK) pts.push(L[i]);
  const cent = kmeans(pts);
  let lab = new Int8Array(N).fill(-1);
  for (let i = 0; i < N; i++) if (alpha[i] >= EDGE && L[i][0] >= DARK) lab[i] = nearest(cent, L[i]);
  // 暗い線をまわりの部位で埋める
  for (let it = 0; it < 40; it++) { const r = vote(lab, W, H, alpha, 1, true); lab = r.out; if (!r.changed) break; }
  for (let it = 0; it < 3; it++) lab = vote(lab, W, H, alpha, 3, false).out;
  const count = new Array(K).fill(0); for (let i = 0; i < N; i++) if (lab[i] >= 0) count[lab[i]]++;
  const rank = count.map((n, k) => [n, k]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  const COL = [[255, 0, 0], [0, 255, 0], [0, 0, 255]];
  const out = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    if (lab[i] < 0) continue; const c = COL[rank.indexOf(lab[i])];
    out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255;
  }
  const dst = path.join(DIR, `${name}-dye-mask.PNG`);
  await sharp(out, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 9, palette: true, colors: 4, dither: 0 }).toFile(dst);
  const share = rank.map((k) => Math.round((count[k] / count.reduce((a, b) => a + b, 0)) * 100));
  console.log(`${name}-dye-mask.PNG  赤 ${share[0]}% / 緑 ${share[1]}% / 青 ${share[2]}%`);
  if (process.env.PREVIEW) {
    const dir = path.join(ROOT, 'tools/out/bq-enemy-dye'); fs.mkdirSync(dir, { recursive: true });
    const S = 360;
    const a = await sharp(file).resize(S, S).flatten({ background: '#222' }).png().toBuffer();
    const b = await sharp(dst).resize(S, S).flatten({ background: '#222' }).png().toBuffer();
    await sharp({ create: { width: S * 2, height: S, channels: 3, background: '#222' } }).composite([{ input: a, left: 0, top: 0 }, { input: b, left: S, top: 0 }]).png().toFile(path.join(dir, `${name}.png`));
  }
};

(async () => {
  const want = process.argv.slice(2);
  for (const [src, name] of LIST) if (!want.length || want.some((w) => src.includes(w) || name.includes(w))) await make(name);
})().catch((e) => { console.error(e); process.exit(1); });
