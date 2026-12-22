#!/usr/bin/env node
// モンヒロビートの一新(円盤石)で使う円盤の絵を、神殿の祭壇の絵から切り出す。描き足し・描き直しはしない(2026-12-22 社長「円盤石の模様にしたいね」)。
//   node tools/image/beat-disc.js   → monster-hero/images/home-refresh/ui/ の3枚
//     disc-face.webp  正面の円盤石(512×512)。ジャケットの後ろ・結果で使う。画面では最大172pxなので、3倍の端末でもほぼ等倍
//     disc-carve.webp 彫りの溝だけの白い型(512×512・まわりのにじみ込み)。CSS のマスクにして、達成の色で光らせる
//     disc-mini.webp  一覧用の小さい円盤(150×150 を5つ横に並べた1枚)。左から 未プレイ・クリア・フルコンボ・ALL EXCELLENT・ALL MARVELOUS
// 元の絵: monster-hero/images/home/temple-altar.webp(中心 822,473)。外の輪を真円にそろえ、彫りの面の中心のずれ(約8px)だけを寄せる(回した時にぶれないように)
// 溝の拾い方は、神殿の再生の演出と同じ(絵の暗い所)
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp'));
const SRC = path.join(ROOT, 'monster-hero/images/home/temple-altar.webp'), OUT = path.join(ROOT, 'monster-hero/images/home-refresh/ui');
const CX = 822, CY = 473, RX = 414, RY = 408.5, FX = 823.5, FY = 465, N = 1024;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = (v) => v * v * (3 - 2 * v);
const raw = (data, w, h, c) => sharp(Buffer.from(data.buffer || data), { raw: { width: w, height: h, channels: c } });

(async () => {
  const { data: s, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y, k) => s[(cl(y, 0, info.height - 1) * info.width + cl(x, 0, info.width - 1)) * 3 + k];
  const face = Buffer.alloc(N * N * 4), groove = Buffer.alloc(N * N), lum = Buffer.alloc(N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const u = (i + 0.5) / N * 2 - 1, v = (j + 0.5) / N * 2 - 1, r = Math.hypot(u, v), w = smooth(cl((0.965 - r) / 0.165));
    const sx = CX + u * RX + (FX - CX) * w - 0.5, sy = CY + v * RY + (FY - CY) * w - 0.5, x = Math.floor(sx), y = Math.floor(sy), fx = sx - x, fy = sy - y, o = (j * N + i) * 4, c = [0, 0, 0];
    for (let k = 0; k < 3; k += 1) c[k] = (at(x, y, k) * (1 - fx) + at(x + 1, y, k) * fx) * (1 - fy) + (at(x, y + 1, k) * (1 - fx) + at(x + 1, y + 1, k) * fx) * fy;
    face[o] = c[0]; face[o + 1] = c[1]; face[o + 2] = c[2]; face[o + 3] = 255 * cl((0.992 - r) * N / 4.4 + 0.5);
    lum[j * N + i] = c[0] * 0.5 + c[1] * 0.4 + c[2] * 0.1;
  }
  // 絵の下のほうは日の光で溝まで明るいので、まわりとの明るさの差でも拾う
  const around = await raw(lum, N, N, 1).blur(26).toColourspace('b-w').raw().toBuffer(), ac = around.length / (N * N);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const q = j * N + i, r = Math.hypot((i + 0.5) / N * 2 - 1, (j + 0.5) / N * 2 - 1);
    groove[q] = 255 * Math.max(cl((126 - lum[q]) / 34), cl((around[q * ac] - lum[q] - 16) / 14) * cl((190 - lum[q]) / 30)) * cl((0.79 - r) / 0.02); }
  const faceImg = () => raw(face, N, N, 4), grooveImg = () => raw(groove, N, N, 1);
  // 溝の中のむら(石の模様)をならす: 少しぼかしてから切り直す
  const clean = await grooveImg().blur(2.2).linear(2.6, -150).toColourspace('b-w').raw().toBuffer();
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
  await raw(paint(await lightAlpha(512, 7, 0.62), 512, () => [255, 255, 255]), 512, 512, 4).webp({ quality: 60, alphaQuality: 90, effort: 6 }).toFile(path.join(OUT, 'disc-carve.webp'));

  // 一覧用: 1つ150px。溝を少し深くし、くっきりさせる(模様がつぶれないように)。ランクの字が乗る所(右寄り)だけ暗く
  const M = 150, HUES = [[255, 143, 160], [255, 224, 138], [160, 245, 176], [138, 210, 255], [208, 168, 255]];
  const rainbow = (x, y) => { const t = ((Math.atan2(y, x) / (Math.PI * 2)) + 1) % 1 * 5, i = Math.floor(t), f = t - i, a = HUES[i % 5], b = HUES[(i + 1) % 5]; return a.map((v, k) => v + (b[k] - v) * f); };
  const small = await faceImg().resize(M, M, { kernel: 'lanczos3' }).sharpen({ sigma: 0.9, m1: 0.6, m2: 2.2 }).raw().toBuffer();
  const deep = await cleanImg().resize(M, M, { kernel: 'lanczos3' }).raw().toBuffer(), dc = deep.length / (M * M), glow = await lightAlpha(M, 2.4, 0.75);
  const kinds = [{ dim: 1 }, {}, { c: () => [255, 206, 74], rim: () => [255, 214, 96] }, { c: () => [130, 228, 255], rim: () => [150, 232, 255] }, { c: rainbow, rim: rainbow }];
  const sheet = Buffer.alloc(M * kinds.length * M * 4);
  kinds.forEach((k, n) => { for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const i = y * M + x, o = (y * M * kinds.length + n * M + x) * 4, u = (x + 0.5) / M * 2 - 1, v = (y + 0.5) / M * 2 - 1, r = Math.hypot(u, v), g = deep[i * dc] / 255;
    let p = [small[i * 4], small[i * 4 + 1], small[i * 4 + 2]].map((q) => q * (1 - g * 0.42));
    if (k.dim) { const l = p[0] * 0.4 + p[1] * 0.45 + p[2] * 0.15; p = [l * 0.50, l * 0.46, l * 0.62]; }
    const mix = (c, a) => { p = p.map((q, z) => q + (c[z] - q) * a); };
    if (k.c) { const c = k.c(u, v), e = glow[i] / 255; p = p.map((q) => q * 0.62); mix(c, e * 0.96); mix([255, 255, 255], cl((g - 0.55) / 0.45) * 0.34); mix(k.rim(u, v), cl((r - 0.90) / 0.02) * 0.9); }
    if (!k.dim) mix([16, 9, 24], 0.66 * smooth(cl(1 - Math.hypot((u - 0.46) / 0.60, v / 0.62))));
    sheet[o] = cl(p[0], 0, 255); sheet[o + 1] = cl(p[1], 0, 255); sheet[o + 2] = cl(p[2], 0, 255); sheet[o + 3] = small[i * 4 + 3];
  } });
  await raw(sheet, M * kinds.length, M, 4).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(path.join(OUT, 'disc-mini.webp'));
  for (const f of ['disc-face.webp', 'disc-carve.webp', 'disc-mini.webp']) { const m = await sharp(path.join(OUT, f)).metadata(); console.log(`${f} ${m.width}×${m.height} ${Math.round(require('fs').statSync(path.join(OUT, f)).size / 1024)}KB 展開 ${(m.width * m.height * 4 / 1e6).toFixed(2)}MB`); }
})();
