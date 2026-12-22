#!/usr/bin/env node
// 新しい絵を入れる時の守り(2026-12-22 窓口「増え方を抑える要」・公開物の上限は 1GB)。
//   ① png をそのまま公開物に足したら止める → 劣化なしの webp に替える(画素は1つも変わらない)
//   ② まったく同じ中身の絵を、別の名前で二重に公開したら止める → 片方だけ置いて、もう片方の道筋を寄せる
//   ③ 大きい版(原本)と小さい版を両方公開したら知らせる(止めない)。原本を画面に出さないなら tools/image/unpublished-art.js で公開から外せる
//
//   node tools/image/new-art-check.js                         … 確かめる
//   node tools/image/new-art-check.js --keep <絵> "<理由>"     … png のまま置く訳を控える(染色マスクなど、色の値を計算に使う絵)
//
// いま png のままの絵と訳は tools/image/new-art-keep.json。③は公開する絵の名前だけで見る(絵は開かない)
'use strict';
const fs = require('fs'), path = require('path');
const { createHash } = require('crypto');
const REPO = path.resolve(__dirname, '..', '..'), GAME = path.join(REPO, 'monster-hero');
const KEEP = path.join(__dirname, 'new-art-keep.json');
const { special } = require('./png-to-webp');
const { isUnpublishedArt } = require('./unpublished-art');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const art = [...walk(path.join(GAME, 'images')), ...walk(path.join(GAME, 'data'))].filter(f => /\.(png|jpe?g|webp)$/i.test(f))
  .map(f => path.relative(GAME, f).split(path.sep).join('/')).filter(r => !isUnpublishedArt(r)).sort();

function pngProblems(list, keep, isSpecial) {
  const known = new Set(Object.values(keep.png).flatMap(g => g.files));
  return list.filter(r => /\.png$/i.test(r) && !known.has(r) && !isSpecial(r));
}
function sameArt(list, keep, hashOf) {
  const by = new Map();
  for (const r of list) { const h = hashOf(r); by.set(h, [...(by.get(h) || []), r]); }
  const known = new Set(keep.same.flatMap(g => g.files));
  return [...by.values()].filter(g => g.length > 1 && g.some(r => !known.has(r)));
}
// 「<フォルダ>/x」と「<フォルダ>-view/x」のように、同じ名前の大小を並べて公開している組
function twoSizes(list) {
  const set = new Set(list.map(r => r.replace(/\.[^.]+$/, '')));
  return [...set].filter(r => { const d = path.posix.dirname(r), b = path.posix.basename(r); return ['-view', '-small', '-thumbs', '-lite'].some(s => set.has(`${d}${s}/${b}`)); });
}
function selftest() {
  const keep = { png: { マスク: { why: '試し', files: ['images/a/ok.png'] } }, same: [{ why: '試し', files: ['images/a/p.webp', 'images/b/p.webp'] }] };
  const h = { 'images/a/p.webp': 1, 'images/b/p.webp': 1, 'images/a/q.webp': 2, 'images/c/q.webp': 2, 'images/a/r.webp': 3 };
  const list = Object.keys(h);
  return pngProblems(['images/a/ok.png', 'images/a/new.PNG', 'images/a/x.webp', 'images/a/icc.png'], keep, r => r.endsWith('icc.png')).join() === 'images/a/new.PNG'
    && sameArt(list, keep, r => h[r]).map(g => g.join()).join() === 'images/a/q.webp,images/c/q.webp'
    && twoSizes(['images/f/x.webp', 'images/f-view/x.webp', 'images/f/y.webp']).join() === 'images/f/x';
}

const keep = JSON.parse(fs.readFileSync(KEEP, 'utf8'));
const args = process.argv.slice(2);
if (args[0] === '--keep') {
  const rel = String(args[1] || '').replace(/^monster-hero\//, ''), why = args[2];
  if (!/\.png$/i.test(rel) || !fs.existsSync(path.join(GAME, rel)) || !why) { console.error('NG 使い方: node tools/image/new-art-check.js --keep images/…/x.png "<png のまま置く理由>"'); process.exit(1); }
  const g = keep.png[why] || (keep.png[why] = { files: [] });
  g.files = [...new Set([...g.files, rel])].sort();
  fs.writeFileSync(KEEP, JSON.stringify(keep, null, 1) + '\n');
  console.log('控えました', rel, '/', why); process.exit(0);
}
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng++; };
check('この検査が見分けられる(自己点検)', selftest());
const png = pngProblems(art, keep, r => special(fs.readFileSync(path.join(GAME, r))));
check('新しい png をそのまま公開していない', !png.length, png.length ? `${png.length}枚 ${png.slice(0, 5).join(' / ')}
    直し方: node tools/image/png-to-webp.js ${[...new Set(png.map(r => path.posix.dirname(r)))].slice(0, 4).join(' ')} --write
    色の値を計算に使う絵(染色マスクなど)だけは: node tools/image/new-art-check.js --keep <絵> "<理由>"` : '');
const same = sameArt(art, keep, r => createHash('sha256').update(fs.readFileSync(path.join(GAME, r))).digest('hex'));
check('同じ中身の絵を二重に公開していない', !same.length, same.length ? `${same.length}組 ${same.slice(0, 4).map(g => g.join(' = ')).join(' / ')}(片方だけ置いて、道筋を寄せる)` : '');
const gone = Object.values(keep.png).flatMap(g => g.files).filter(r => !fs.existsSync(path.join(GAME, r)));
check('控えに、もう無い絵が残っていない', !gone.length, gone.slice(0, 5).join(' / '));
const two = twoSizes(art);
if (two.length) {
  const by = {}; for (const r of two) { const d = path.posix.dirname(r); by[d] = (by[d] || 0) + 1; }
  console.log('お知らせ: 大きい版と小さい版を両方公開しています(原本を画面に出さないなら公開から外せます。tools/image/unpublished-art.js): ' + Object.entries(by).map(([d, n]) => `${d} ${n}枚`).join(' / '));
}
console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK');
process.exitCode = ng ? 1 : 0;
