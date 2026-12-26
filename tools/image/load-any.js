// 検査が絵を開くための共通の口(2026-12-22)。canvas は webp を開けないので、画素の変わらない png にしてから開く。
//   loadAny(file) … canvas の Image / sizeOfArt(file) … 頭だけ読んで { w, h }(png・webp)
'use strict';
const fs = require('fs');
async function loadAny(file) {
  const { loadImage } = require('canvas');
  return loadImage(/\.webp$/i.test(file) ? await require('sharp')(file).png().toBuffer() : file);
}
function sizeOfArt(file) {
  const b = fs.readFileSync(file);
  if (b.toString('latin1', 8, 12) !== 'WEBP') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return { w: 1 + (v & 0x3fff), h: 1 + ((v >>> 14) & 0x3fff) }; }
  return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
}
module.exports = { loadAny, sizeOfArt };
