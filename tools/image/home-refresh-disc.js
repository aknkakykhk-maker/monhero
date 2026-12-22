#!/usr/bin/env node
// 新しい見た目で敷く円盤石の、出す大きさの写しを作る(原本 images/disc-icons/disc-stone-base.PNG は変えない)
//   node tools/image/home-refresh-disc.js   → monster-hero/images/home-refresh/ui/disc.webp(264×264・円がちょうど収まる)
// 2026-12-22 社長: 円盤石として見せる物は、必ずゲームの円盤石(茶色の石に竜の紋)を使う。別の紋の円盤を描かない
'use strict';
const path = require('path'), sharp = require(path.join(__dirname, '..', 'node_modules', 'sharp'));
const IMG = path.join(__dirname, '..', '..', 'monster-hero', 'images');
(async () => {
  const cut = await sharp(path.join(IMG, 'disc-icons/disc-stone-base.PNG')).trim({ threshold: 24 }).png().toBuffer({ resolveWithObject: true });
  await sharp(cut.data).resize(264, 264, { fit: 'fill', kernel: 'lanczos3' }).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(path.join(IMG, 'home-refresh/ui/disc.webp'));
  // もらう演出(44-reward-fx.jsx)で大きく出す分。原本の円の大きさのまま(縮めない・広げない)。横は斜めから見た原本を円に直すぶんだけ広がる
  const side = Math.max(cut.info.width, cut.info.height);
  await sharp(cut.data).resize(side, side, { fit: 'fill', kernel: 'lanczos3' }).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(path.join(IMG, 'home-refresh/ui/disc-large.webp'));
  console.log(`円の大きさ ${cut.info.width}×${cut.info.height} → 264×264 と ${side}×${side}`);
})();
