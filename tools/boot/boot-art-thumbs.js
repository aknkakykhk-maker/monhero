#!/usr/bin/env node
// 起動の読み込み画面に、開いた瞬間から出す「背景の絵のぼかし版」(小さな JPEG を index.html に直に書く)を作る道具。
// 2026-12-10 r1210-002 社長「先にダウンロードのゲージもモッチーを出すことは？」(開発部クラフト)。
//   更新の直後は本体(約16MB)と音ゲーのデータを取り直すので、背景の絵(約380KB)が届くまで数秒〜十数秒、星空だけの暗い画面になっていた。
//   ぼかし版は1枚 1KB ほどで HTML と一緒に届くので、最初の描画から絵の色が出る。本物の絵が届いたら上に重なって出る。
//
//   node tools/boot/boot-art-thumbs.js          … 作り直して index.html の TITLE_THUMBS に書く
//   node tools/boot/boot-art-thumbs.js --check  … 書いてあるものが今の絵から作ったものと同じかだけ見る(違えば終了コード1)
const fs = require('fs'), path = require('path');
const sharp = require('sharp');
const ROOT = path.resolve(__dirname, '..', '..');
const INDEX = path.join(ROOT, 'monster-hero', 'index.html');
// index.html の TITLE_ARTS と同じ id(縦の絵。横・正方形の画面でも、ぼかしなのでこれを広げて使う)
const ARTS = { newyear: 'data/images/title-screen-newyear.jpg', xmas: 'data/images/title-screen-xmas.jpg', halloween: 'data/images/title-screen-halloween.jpg', classic: 'data/images/title-screen-clean.jpg' };
const LINE = /^var TITLE_THUMBS = \{.*\};$/m;

const make = async () => {
  const out = {};
  for (const [id, rel] of Object.entries(ARTS)) {
    const buf = await sharp(path.join(ROOT, 'monster-hero', rel)).resize({ width: 24 }).blur(0.6).jpeg({ quality: 62, mozjpeg: true }).toBuffer();
    out[id] = 'data:image/jpeg;base64,' + buf.toString('base64');
  }
  return `var TITLE_THUMBS = ${JSON.stringify(out)};`;
};

(async () => {
  const html = fs.readFileSync(INDEX, 'utf8');
  if (!LINE.test(html)) { console.error('NG: index.html に TITLE_THUMBS の行が見つかりません'); process.exit(1); }
  const want = await make();
  if (process.argv.includes('--check')) {
    const ok = html.match(LINE)[0] === want;
    console.log(ok ? 'OK: 起動画面の背景のぼかし版は今の絵と合っています' : 'NG: 起動画面の背景のぼかし版が今の絵と合いません。node tools/boot/boot-art-thumbs.js で作り直してください');
    process.exit(ok ? 0 : 1);
  }
  fs.writeFileSync(INDEX, html.replace(LINE, () => want));
  console.log(`TITLE_THUMBS を書きました(${want.length} 字)`);
})().catch((e) => { console.error(e); process.exit(1); });
