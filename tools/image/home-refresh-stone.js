#!/usr/bin/env node
// 新しいホームの額縁に敷く石の肌(円盤石・2026-12-22 社長「A 円盤石」)を1枚だけ焼く。
//   node tools/image/home-refresh-stone.js   → monster-hero/images/home-refresh/ui/stone.webp
// 凹凸だけを、明るい所は白・暗い所は黒の半透明で持つ。色は下に敷く色で決まるので、どの色の石にもこの1枚を使える。
// SVG の feTurbulence をじかに背景へ使うと、大きさが変わるたびに端末がノイズを計算し直すので、焼いた絵にする
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
const OUT = path.join(ROOT, 'monster-hero/images/home-refresh/ui/stone.webp');
const W = 320, H = 160;
(async () => {
  const browser = await require('playwright').chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  // 見本 refresh-material-samples.js の stone() と同じ凹凸
  await page.setContent(`<style>body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="display:block"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".028 .045" numOctaves="5" seed="3"/><feDiffuseLighting surfaceScale="2.4" diffuseConstant="1.15" lighting-color="#808080"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting></filter><rect width="100%" height="100%" filter="url(#f)"/></svg>`);
  const { data, info } = await sharp(await page.screenshot()).greyscale().raw().toBuffer({ resolveWithObject: true });
  await browser.close();
  const n = info.width * info.height, ch = info.channels;
  let sum = 0; for (let i = 0; i < n; i += 1) sum += data[i * ch];
  const mean = sum / n, out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i += 1) {
    const d = data[i * ch] - mean, v = d > 0 ? 255 : 0;
    out[i * 4] = v; out[i * 4 + 1] = v; out[i * 4 + 2] = v;
    out[i * 4 + 3] = Math.min(150, Math.round(Math.abs(d) * (d > 0 ? 2.2 : 3)));
  }
  const r = await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 70, alphaQuality: 60 }).toFile(OUT);
  console.log(`石の肌: ${r.width}×${r.height} ${(r.size / 1024).toFixed(1)}KB`);
})();
