// 曲の正本と、公開時の各ファイルで、画像・動画の版を同じ計算で打つ。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const game = path.resolve(__dirname,'../../monster-hero');

module.exports = function stampHost(before, rel, onImage = () => {}) {
  return before.replace(/(["'])((?:images\/[^"'?]+\.(?:png|jpe?g|webp|PNG))|(?:movies\/[^"'?]+\.(?:mp4|webm)))(?:\?v=[0-9a-f]*)?\1/g, (match, quote, imgRel) => {
    const imgPath = path.join(game, imgRel);
    if (!fs.existsSync(imgPath)) {
      console.error(`NG: ${rel} が参照している ${imgRel} が見つかりませんでした`);
      process.exit(1);
    }
    onImage();
    const h = crypto.createHash('sha256').update(fs.readFileSync(imgPath)).digest('hex').slice(0, 12);
    return `${quote}${imgRel}?v=${h}${quote}`;
  });
};
