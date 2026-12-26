// 写真の原本は風景だけ。立ち絵との合成は表示時に行い、保存しない。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.join(__dirname, '../..');
const art = path.join(root, 'tools/art-sources/life-album/received');
const live = path.join(root, 'monster-hero/images/life-album');
const files = Array.from({length: 24}, (_, i) => String(i + 1).padStart(2, '0') + '.webp');
async function checkAlbum() {
  for (const folder of [art, live]) assert.deepEqual(fs.readdirSync(folder).sort(), files, folder);
  let total = 0, max = 0;
  for (const file of files) {
    const content = fs.readFileSync(path.join(live, file));
    assert(content.equals(fs.readFileSync(path.join(art, file))), file + ' 原本と不一致');
    const { width, height, format } = await sharp(content).metadata();
    assert.deepEqual([width, height, format], [800, 600, 'webp'], file);
    assert(content.length <= 150000, file + ' 150KB超');
    max = Math.max(max, content.length);
    total += content.length;
  }
  assert(total * 2 <= 10000000, '原本と配信用の合計が10MB超');
  console.log('風景24枚　配信用', total, 'バイト　最大', max, 'バイト　原本込み', total * 2, 'バイト');
}
checkAlbum().catch(e => { console.error(e); process.exitCode = 1; });
