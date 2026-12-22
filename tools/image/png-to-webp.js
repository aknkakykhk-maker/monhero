#!/usr/bin/env node
// png を「劣化なし」の webp に替える(2026-12-22 社長「見た目悪くしないで軽くしたい」)。画素は1つも変えない。
//
//   node tools/image/png-to-webp.js images/story-sil images/story-guests           … 試すだけ(何MB減るか・替えられない絵)
//   node tools/image/png-to-webp.js images/story-sil images/story-guests --write   … 替えて、道筋も書き直す
//
// 【決まり】
// ・元と展開後の画素(透明度と、完全に透明な所の色も)を1枚ずつ比べ、全部同じときだけ替える
// ・小さくならない絵・色の情報(ICC・ガンマ)や動き・16bit の付いた絵は png のまま残し、理由を出す
// ・元の png は tools/art-sources/png-originals/<元の道筋> へ移す(消さない。中身が同じなので git は太らない)
// ・じかに書いてある道筋(src/parts・data・index.html の元)は .webp に書き直す。
//   名前を組み立てて読む所は自動では直せない。フォルダを足すときに読む側を直し、下の DONE_DIRS へ足す
// ・染色・切り抜きのマスクなど画素の値を計算に使う絵は、読む側の検査で確かめてから回す
// 新しい絵: DONE_DIRS のフォルダに png を置くと tools/image/png-to-webp-check.js が止める。--write で替える
'use strict';
const fs = require('fs'), path = require('path');
const { createHash } = require('crypto');
const REPO = path.resolve(__dirname, '..', '..'), GAME = path.join(REPO, 'monster-hero');
const KEEP = path.join(REPO, 'tools', 'art-sources', 'png-originals');
// 替えた絵の控え: 元の png の道筋 → 展開した画素の指紋。検査はこれと配る webp を比べる(元の png は CI へ取り寄せない)
const LEDGER = path.join(__dirname, 'png-to-webp.json');
// もう全部 webp にしたフォルダ(png を置かない)。中のフォルダも含む
const DONE_DIRS = ['images/story-sil', 'images/story-guests', 'images/assistant',
  'images/enemies', 'images/disc-icons', 'images/ui', 'images/success', 'images/effects', 'images/raid', 'images/small-art'];
const ENCODE = { lossless: true, exact: true, effort: 6, quality: 90 }; // quality は劣化なしでは「詰める手間」の意味

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const pngsIn = dirs => dirs.flatMap(d => { const p = path.join(GAME, d); return fs.statSync(p).isDirectory() ? walk(p) : [p]; }).filter(f => /\.png$/i.test(f)).sort();
// 見え方が変わりうる png の印。無ければ null
function special(buf) {
  if (buf.length < 33 || buf.readUInt32BE(0) !== 0x89504e47) return 'png ではない';
  if (buf[24] > 8) return '16bit';
  for (let i = 8; i + 8 <= buf.length;) {
    const type = buf.toString('latin1', i + 4, i + 8);
    if (type === 'iCCP' || type === 'gAMA' || type === 'cICP') return `色の情報(${type})`;
    if (type === 'acTL') return '動く png';
    if (type === 'eXIf') return '向きの情報(eXIf)';
    i += 12 + buf.readUInt32BE(i);
  }
  return null;
}
const readLedger = () => fs.existsSync(LEDGER) ? JSON.parse(fs.readFileSync(LEDGER, 'utf8')) : {};
// 大きさと、透明な所の色まで含めた画素の指紋
const pixelHash = ({ data, info }) => createHash('sha256').update(`${info.width}x${info.height}\n`).update(data).digest('hex').slice(0, 24);
async function convert(file) {
  const sharp = require(path.join(REPO, 'tools', 'node_modules', 'sharp'));
  const src = fs.readFileSync(file), why = special(src);
  if (why) return { file, before: src.length, skip: why };
  const out = await sharp(src, { limitInputPixels: false }).webp(ENCODE).toBuffer();
  if (out.length >= src.length) return { file, before: src.length, skip: '小さくならない' };
  const raw = b => sharp(b, { limitInputPixels: false }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [a, b] = await Promise.all([raw(src), raw(out)]);
  if (a.info.width !== b.info.width || a.info.height !== b.info.height || !a.data.equals(b.data)) return { file, before: src.length, skip: '画素が同じにならない' };
  return { file, before: src.length, after: out.length, out, pixels: pixelHash(a) };
}
function textFiles() {
  const pick = (dir, re) => walk(dir).filter(f => re.test(f));
  return [...pick(path.join(GAME, 'src', 'parts'), /\.jsx$/), ...pick(path.join(GAME, 'data'), /\.js$/), path.join(REPO, 'tools', 'site-source.html')];
}
async function main() {
  const args = process.argv.slice(2), write = args.includes('--write'), dirs = args.filter(a => !a.startsWith('--'));
  if (!dirs.length) throw Error('替えるフォルダか絵を monster-hero/ からの道筋で指定してください');
  const files = pngsIn(dirs), done = [];
  let next = 0;
  await Promise.all([0, 1, 2].map(async () => { while (next < files.length) done.push(await convert(files[next++])); }));
  const ok = done.filter(d => d.out), skipped = done.filter(d => d.skip);
  const mb = n => (n / 1e6).toFixed(2), sum = (l, k) => l.reduce((t, d) => t + d[k], 0);
  skipped.forEach(d => console.log('そのまま', path.relative(GAME, d.file), d.skip));
  if (write) {
    const names = new Map(), ledger = readLedger();
    for (const d of ok) {
      const rel = path.relative(GAME, d.file).split(path.sep).join('/'), to = rel.replace(/\.png$/i, '.webp');
      const dst = path.join(GAME, to), keep = path.join(KEEP, rel);
      // 絵の差し替え: 前にこの道具で替えた絵なら置き換える。前の元の png は、画素の指紋を付けた名前で残す
      if (fs.existsSync(dst) && !ledger[rel]) throw Error('この道具で作っていない webp がもうあります ' + to);
      if (fs.existsSync(keep) && !fs.readFileSync(keep).equals(fs.readFileSync(d.file))) fs.renameSync(keep, keep.replace(/(\.png)$/i, `.${ledger[rel] || 'old'}$1`));
      fs.writeFileSync(dst, d.out);
      fs.mkdirSync(path.dirname(keep), { recursive: true });
      fs.renameSync(d.file, keep);
      names.set(rel, to);
      ledger[rel] = d.pixels;
    }
    fs.writeFileSync(LEDGER, JSON.stringify(Object.fromEntries(Object.entries(ledger).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + '\n');
    let refs = 0, touched = 0;
    for (const f of textFiles()) {
      const before = fs.readFileSync(f, 'utf8');
      const after = before.replace(/images\/[A-Za-z0-9_\/.-]+?\.png(?![A-Za-z0-9_])/gi, m => { if (!names.has(m)) return m; refs++; return names.get(m); });
      if (after !== before) { fs.writeFileSync(f, after); touched++; }
    }
    console.log(`書き直した道筋 ${refs}か所・${touched}ファイル`);
  }
  console.log(`${write ? '替えました' : '試しました'}: ${ok.length}枚 ${mb(sum(ok, 'before'))}MB → ${mb(sum(ok, 'after'))}MB(画素の違い 0)/ そのまま ${skipped.length}枚 ${mb(sum(skipped, 'before'))}MB`);
}
module.exports = { DONE_DIRS, pngsIn, special, readLedger, pixelHash };
if (require.main === module) main().catch(e => { console.error('NG', e.message); process.exit(1); });
