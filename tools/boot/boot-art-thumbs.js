#!/usr/bin/env node
// 起動の読み込み画面に、開いた瞬間から出す「背景の絵のぼかし版」(小さな JPEG を index.html に直に書く)を作る道具。
// 2026-12-10 r1210-002 社長「先にダウンロードのゲージもモッチーを出すことは？」(開発部クラフト)。
//   更新の直後は本体(約16MB)と音ゲーのデータを取り直すので、背景の絵(約380KB)が届くまで数秒〜十数秒、星空だけの暗い画面になっていた。
//   ぼかし版は1枚 1KB ほどで HTML と一緒に届くので、最初の描画から絵の色が出る。本物の絵が届いたら上に重なって出る。
//
// 円盤石とその枠の小さい版(BOOT_DOOR_SMALL)も同じ仕組み(2026-12-27 社長「円盤石の読み込みが最初古い画像が出る」)。3枚で約15KB。
//
//   node tools/boot/boot-art-thumbs.js          … 作り直して、編集元(tools/site-source.html)と index.html に書く
//   node tools/boot/boot-art-thumbs.js --check  … 書いてあるものが今の絵から作ったものと同じかだけ見る(違えば終了コード1)
const fs = require('fs'), path = require('path');
const sharp = require('sharp');
const ROOT = path.resolve(__dirname, '..', '..');
const INDEX = path.join(ROOT, 'monster-hero', 'index.html'), SOURCE = path.join(ROOT, 'tools', 'site-source.html');
// index.html の TITLE_ARTS と同じ id(縦の絵。横・正方形の画面でも、ぼかしなのでこれを広げて使う)
const ARTS = { newyear: 'data/images/title-screen-newyear.jpg', xmas: 'data/images/title-screen-xmas.jpg', halloween: 'data/images/title-screen-halloween.jpg', classic: 'data/images/title-screen-clean.jpg' };
const LINE = /^var TITLE_THUMBS = \{.*\};$/m;
const DOOR = { frame: ['door-frame-unlit', 192], lit: ['door-frame-lit', 192], disc: ['disc', 144] }, DOOR_LINE = /^var BOOT_DOOR_SMALL = \{.*\};$/m, LIT_LINE = /^var BOOT_DOOR_SMALL_LIT = ".*";$/m; // 光っている枠は最初の描画に要らないので、#loading の後ろに別に置く(2027-01-01)

const make = async () => {
  const out = {};
  for (const [id, rel] of Object.entries(ARTS)) {
    const buf = await sharp(path.join(ROOT, 'monster-hero', rel)).resize({ width: 24 }).blur(0.6).jpeg({ quality: 62, mozjpeg: true }).toBuffer();
    out[id] = 'data:image/jpeg;base64,' + buf.toString('base64');
  }
  return `var TITLE_THUMBS = ${JSON.stringify(out)};`;
};

const makeDoor = async () => {
  const out = {};
  for (const [id, [name, width]] of Object.entries(DOOR)) {
    const buf = await sharp(path.join(ROOT, 'monster-hero/images/home-refresh/ui', `${name}.webp`)).resize({ width }).webp({ quality: 60, alphaQuality: 60, effort: 6 }).toBuffer();
    out[id] = 'data:image/webp;base64,' + buf.toString('base64');
  }
  const { lit, ...first } = out;
  return [`var BOOT_DOOR_SMALL = ${JSON.stringify(first)};`, `var BOOT_DOOR_SMALL_LIT = ${JSON.stringify(lit)};`];
};

(async () => {
  const [door, lit] = await makeDoor(), parts = [['TITLE_THUMBS', LINE, await make()], ['BOOT_DOOR_SMALL', DOOR_LINE, door], ['BOOT_DOOR_SMALL_LIT', LIT_LINE, lit]];
  const check = process.argv.includes('--check'); let bad = 0;
  for (const file of check ? [INDEX] : [SOURCE, INDEX]) {
    let html = fs.readFileSync(file, 'utf8');
    for (const [name, line, want] of parts) {
      if (!line.test(html)) { console.error(`NG: ${path.relative(ROOT, file)} に ${name} の行が見つかりません`); process.exit(1); }
      if (!check) html = html.replace(line, () => want);
      else if (html.match(line)[0] !== want) { bad++; console.log(`NG: 起動画面の小さい絵(${name})が今の絵と合いません。node tools/boot/boot-art-thumbs.js で作り直してください`); }
    }
    if (!check) { fs.writeFileSync(file, html); console.log(`${path.relative(ROOT, file)} に書きました(${parts.map(([n, , w]) => `${n} ${w.length}字`).join('・')})`); }
  }
  if (check && !bad) console.log('OK: 起動画面の背景のぼかし版と、円盤石の小さい版は今の絵と合っています');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
