#!/usr/bin/env node
// モンヒロビートの一新(円盤石)で使う円盤の絵を、神殿の祭壇の絵から切り出す。描き足し・描き直しはしない(2026-12-22 社長「円盤石の模様にしたいね」)。
//   node tools/image/beat-disc.js   → monster-hero/images/home-refresh/ui/ の3枚
//     disc-face.webp  正面の円盤石(512×512)。ジャケットの後ろ・結果で使う。画面では最大172pxなので、3倍の端末でもほぼ等倍
//     disc-carve.webp 彫りの溝だけの白い型(360×360・まわりのにじみ込み)。CSS のマスクにして、達成の色で光らせる。柔らかい光なので、面の絵より小さくてよい(展開 1.05 → 0.52MB)
//     disc-mini.webp  一覧用の小さい円盤(見える右側だけ・影ごと 111×174 を5つ横に並べた1枚)。左から 未プレイ・クリア・フルコンボ・ALL EXCELLENT・ALL MARVELOUS
// 元の絵: monster-hero/images/home/temple-altar.webp(縁の中心 822,473)。縦が少しつぶれている外の輪を、真円にそろえるだけ
// 回すのは内側の彫りの面(中心 816,460・半径 347)だけで、縁は動かさない。縁の厚みと影まで回ると、がたついて見える(神殿の再生と同じ考え)
// 下の FACE は、その面の中心と半径を、出す絵の割合で表した物。42-refresh-f.jsx の .rbt-turn の置き場所と対になる
// 溝の拾い方は、神殿の再生の演出と同じ(絵の暗い所)
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp'));
const SRC = path.join(ROOT, 'monster-hero/images/home/temple-altar.webp'), OUT = path.join(ROOT, 'monster-hero/images/home-refresh/ui');
const CX = 822, CY = 473, RX = 414, RY = 408.5, N = 1024, FACE = { u: (816 - CX) / RX, v: (460 - CY) / RY, r: 347 / RX };
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (v) => v * v * (3 - 2 * v);
const raw = (data, w, h, c) => sharp(Buffer.from(data.buffer || data), { raw: { width: w, height: h, channels: c } });

(async () => {
  const { data: s, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y, k) => s[(cl(y, 0, info.height - 1) * info.width + cl(x, 0, info.width - 1)) * 3 + k];
  const face = Buffer.alloc(N * N * 4), groove = Buffer.alloc(N * N), lum = Buffer.alloc(N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v);
    const sx = CX + u * RX - 0.5, sy = CY + v * RY - 0.5, x = Math.floor(sx), y = Math.floor(sy), fx = sx - x, fy = sy - y, o = (j * N + i) * 4, c = [0, 0, 0];
    for (let k = 0; k < 3; k += 1) c[k] = (at(x, y, k) * (1 - fx) + at(x + 1, y, k) * fx) * (1 - fy) + (at(x, y + 1, k) * (1 - fx) + at(x + 1, y + 1, k) * fx) * fy;
    face[o] = c[0]; face[o + 1] = c[1]; face[o + 2] = c[2]; face[o + 3] = 255 * cl((0.992 - r) * N / 4.4 + 0.5);
    lum[j * N + i] = c[0] * 0.5 + c[1] * 0.4 + c[2] * 0.1;
  }
  // 絵の下のほうは日の光で溝まで明るいので、まわりとの明るさの差でも拾う
  const around = await raw(lum, N, N, 1).blur(26).toColourspace('b-w').raw().toBuffer(), ac = around.length / (N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const q = j * N + i, r = Math.hypot((i + 0.5) / N * 2 - 1 - FACE.u, (j + 0.5) / N * 2 - 1 - FACE.v) / FACE.r;
    groove[q] = 255 * Math.max(cl((126 - lum[q]) / 34), cl((around[q * ac] - lum[q] - 16) / 14) * cl((190 - lum[q]) / 30)) * cl((0.947 - r) / 0.012); }
  const faceImg = () => raw(face, N, N, 4), grooveImg = () => raw(groove, N, N, 1);
  // 溝の外の小さな粒(石の傷)を消し、溝の中のむらをならす: 少しぼかしてから切り直す
  const clean = await sharp(await grooveImg().median(7).toColourspace('b-w').png().toBuffer()).blur(2.2).linear(2.6, -150).toColourspace('b-w').raw().toBuffer();
  const cleanImg = () => sharp(clean, { raw: { width: N, height: N, channels: clean.length / (N * N) } }).toColourspace('b-w');
  await faceImg().resize(512, 512, { kernel: 'lanczos3' }).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(path.join(OUT, 'disc-face.webp'));

  // 光の型: くっきりした溝 + まわりの柔らかいにじみ(画面でぼかさなくて済むように、先に描いておく)
  const lightAlpha = async (size, glow, soft) => {
    const a = await cleanImg().resize(size, size, { kernel: 'lanczos3' }).raw().toBuffer(), b = await cleanImg().resize(size, size, { kernel: 'lanczos3' }).blur(glow).raw().toBuffer();
    const c = a.length / (size * size), out = Buffer.alloc(size * size);
    for (let i = 0; i < size * size; i += 1) out[i] = Math.min(255, Math.max(a[i * c], b[i * (b.length / (size * size))] * soft));
    return out;
  };
  const paint = (alpha, size, color) => { const o = Buffer.alloc(size * size * 4); for (let i = 0; i < size * size; i += 1) { const [r, g, b] = color((i % size + 0.5) / size * 2 - 1, (Math.floor(i / size) + 0.5) / size * 2 - 1); o[i * 4] = r; o[i * 4 + 1] = g; o[i * 4 + 2] = b; o[i * 4 + 3] = alpha[i]; } return o; };
  await raw(paint(await lightAlpha(360, 5, 0.62), 360, () => [255, 255, 255]), 360, 360, 4).webp({ quality: 60, alphaQuality: 92, effort: 6 }).toFile(path.join(OUT, 'disc-carve.webp'));

  // 一覧用: 円盤は1つ150px。ジャケットに隠れる左の36%(54px)は描かず、まわりの余白(上3・右15・下21)に、落ちる影まで描いておく
  // (行ごとに影をぼかす・見えない所まで描く、をしない。送る時の重さのため)。左の端には、ジャケットが円盤に落とす影も入れておく
  // 溝を少し深くし、くっきりさせる(模様がつぶれないように)。ランクの字が乗る所(右寄り)だけ暗く
  const M = 150, PL = -54, PT = 3, CW = 111, CH = 174, HUES = [[255, 143, 160], [255, 224, 138], [160, 245, 176], [138, 210, 255], [208, 168, 255]];
  const rainbow = (x, y) => { const t = ((Math.atan2(y, x) / (Math.PI * 2)) + 1) % 1 * 5, i = Math.floor(t), f = t - i, a = HUES[i % 5], b = HUES[(i + 1) % 5]; return a.map((v, k) => v + (b[k] - v) * f); };
  const small = await faceImg().resize(M, M, { kernel: 'lanczos3' }).sharpen({ sigma: 0.9, m1: 0.6, m2: 2.2 }).raw().toBuffer();
  const deep = await cleanImg().resize(M, M, { kernel: 'lanczos3' }).raw().toBuffer(), dc = deep.length / (M * M), glow = await lightAlpha(M, 2.4, 0.75);
  const kinds = [{ dim: 1 }, {}, { c: () => [255, 206, 74], rim: () => [255, 214, 96] }, { c: () => [130, 228, 255], rim: () => [150, 232, 255] }, { c: rainbow, rim: rainbow }];
  const W = CW * kinds.length, sheet = Buffer.alloc(W * CH * 4);
  kinds.forEach((k, n) => { const op = k.dim ? 0.62 : 1; for (let j = 0; j < CH; j += 1) for (let h = 0; h < CW; h += 1) {
    const x = h - PL, y = j - PT, u = (x + 0.5) / M * 2 - 1, v = (y + 0.5) / M * 2 - 1, r = Math.hypot(u, v), o = (j * W + n * CW + h) * 4, on = x >= 0 && y >= 0 && x < M && y < M, i = on ? y * M + x : 0;
    // 影: 右へ3・下へ9ずらし、縁から12pxで消える
    const sh = 0.6 * smooth(cl((M / 2 + 6 - Math.hypot(x + 0.5 - M / 2 - 3, y + 0.5 - M / 2 - 9)) / 12));
    let p = [0, 0, 0], al = 0;
    if (on) {
      const g = deep[i * dc] / 255; al = small[i * 4 + 3] / 255; p = [small[i * 4], small[i * 4 + 1], small[i * 4 + 2]].map((q) => q * (1 - g * 0.42));
      if (k.dim) { const l = p[0] * 0.4 + p[1] * 0.45 + p[2] * 0.15; p = [l * 0.50, l * 0.46, l * 0.62]; }
      const mix = (c, a) => { p = p.map((q, z) => q + (c[z] - q) * a); };
      if (k.c) { const c = k.c(u, v), e = glow[i] / 255; p = p.map((q) => q * 0.62); mix(c, e * 0.96); mix([255, 255, 255], cl((g - 0.55) / 0.45) * 0.34); mix(k.rim(u, v), cl((r - 0.90) / 0.02) * 0.9); }
      if (!k.dim) mix([16, 9, 24], 0.66 * smooth(cl(1 - Math.hypot((u - 0.46) / 0.60, v / 0.62))));
      mix([5, 3, 12], 0.62 * smooth(cl((84 - x) / 24)));
    }
    const a = al + sh * (1 - al); if (a > 0) for (let z = 0; z < 3; z += 1) sheet[o + z] = cl(p[z] * al / a, 0, 255);
    sheet[o + 3] = 255 * a * op;
  } });
  await raw(sheet, W, CH, 4).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(path.join(OUT, 'disc-mini.webp'));
  for (const f of ['disc-face.webp', 'disc-carve.webp', 'disc-mini.webp']) { const m = await sharp(path.join(OUT, f)).metadata(); console.log(`${f} ${m.width}×${m.height} ${Math.round(require('fs').statSync(path.join(OUT, f)).size / 1024)}KB 展開 ${(m.width * m.height * 4 / 1e6).toFixed(2)}MB`); }
  // 面の置き場所(CSS に書く割合)
  const D = FACE.r * 100, left = (1 + FACE.u - FACE.r) * 50, top = (1 + FACE.v - FACE.r) * 50;
  console.log(`面: left ${left.toFixed(2)}% top ${top.toFixed(2)}% 大きさ ${D.toFixed(2)}% / 絵 ${(1e4 / D).toFixed(2)}% 位置 ${(left / (100 - D) * 100).toFixed(2)}% ${(top / (100 - D) * 100).toFixed(2)}%`);
})();
