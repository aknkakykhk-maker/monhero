// node tools/assistant/life-room-sleep-art.js <art/inbox の tools/art-sources/life-room/sleep/received>
// 原画 310e8ff238529356071db62b1df694b417fe52d9。寝姿は余白を含めて既存のベッドと同じ 660×500 にする。
const path = require('node:path');
const sharp = require('sharp');
const output = path.resolve(__dirname, '../../monster-hero/images/life-room');
// 版、原画での寝顔の左・上・一辺(px)
const faces = {
  atsu: ['_v2', 336, 1018, 517],
  dra: ['_v2', 297, 825, 682],
  erubin: ['_v2', 325, 1040, 473],
  kiki: ['', 468, 941, 517],
  kyuko: ['', 418, 990, 528],
  momosuke: ['_v3', 341, 979, 484],
  mua: ['', 495, 913, 550],
  sorashido: ['', 314, 952, 473],
};
async function main(dir) {
  for (const [id, [version, left, top, size]] of Object.entries(faces)) {
    const art = sharp(path.join(dir, id + '_sleep_bed' + version + '.png'));
    const { width, height, hasAlpha } = await art.metadata();
    if (width !== 2640 || height !== 2000 || !hasAlpha) throw Error(id + ' の原画の寸法・透過を確認してください');
    await art.clone().resize(660).webp({ quality: 92 }).toFile(path.join(output, id + '-sleep-bed.webp'));
    await art.extract({ left, top, width: size, height: size }).resize(160).webp({ quality: 93 }).toFile(path.join(output, id + '-sleep-face.webp'));
  }
}
main(process.argv[2]).catch(e => { console.error(e); process.exitCode = 1; });
