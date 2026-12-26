#!/usr/bin/env node
// 劣化なしの webp に替えた絵を見張る(tools/image/png-to-webp.js・2026-12-22)。
//   ① 替え終わったフォルダ(DONE_DIRS)に、替えられる png が入っていない(新しい絵も同じ決まり)
//   ② 配る webp の画素が、替えた時に控えた元の png の画素の指紋(png-to-webp.json)と全部同じ(透明な所の色も)
//   ③ ゲームのコード・データに、もう無い png の道筋が残っていない(`…/face/${表情}.PNG` のように組み立てる書き方も。assistantArtFile を通す物は webp に替わるので数えない)
//   ④ 名前を組み立てて読む絵(助手とビートクエストのイチーカ)の、全部の表情の顔と全身がある
//   ⑤ 絵の名前が png で終わるかどうかで見分ける書き方が、ゲームのコードに無い(webp に替えると、エラーにならずに大きさや位置が変わる。
//      2026-12-22 事件簿のゲストの全身の絵が、胸像の扱いになるところだった)
//   ⑥ `${…}/face/${…}.PNG` のように名前を組み立てる所が、すべて assistantArtFile を通っている(通さないと、無い png を取りに行って絵が欠ける)
'use strict';
const fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..', '..'), GAME = path.join(REPO, 'monster-hero');
const { DONE_DIRS, pngsIn, special, readLedger, pixelHash } = require('./png-to-webp');
const sharp = require(path.join(REPO, 'tools', 'node_modules', 'sharp'));
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng++; };
const walk = dir => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
// --uncovered: 替えた絵のうち、撮り比べ(tools/browser/visual-compare-check.js)の画面に1つも出ていない物の一覧。止めない・見るだけ
if (process.argv.includes('--uncovered')) {
  const log = path.join(REPO, 'tools', 'out', 'visual-compare', 'art-shown.json');
  if (!fs.existsSync(log)) { console.error('NG 先に node tools/browser/visual-compare-check.js を最後まで回してください'); process.exit(1); }
  const j = JSON.parse(fs.readFileSync(log, 'utf8')), shown = new Set(j.shown), loaded = new Set(j.loaded);
  const all = Object.keys(readLedger()).map(r => r.replace(/\.png$/i, '.webp')), none = all.filter(r => !shown.has(r)), by = {};
  for (const r of none) { const d = path.posix.dirname(r); (by[d] = by[d] || []).push(path.posix.basename(r) + (loaded.has(r) ? '(読まれてはいる)' : '')); }
  console.log(`撮り比べの画面に出た絵 ${all.length - none.length}/${all.length}枚・出ていない絵 ${none.length}枚`);
  for (const [d, l] of Object.entries(by)) console.log(`  ${d} ${l.length}枚: ${l.slice(0, process.argv.includes('--all') ? 9999 : 6).join(' ')}${l.length > 6 && !process.argv.includes('--all') ? ' …' : ''}`);
  process.exit(0);
}
(async () => {
  const left = pngsIn(DONE_DIRS).filter(f => !special(fs.readFileSync(f))).map(f => path.relative(GAME, f));
  check('webp にしたフォルダに png が無い', !left.length, left.length ? `${left.slice(0, 5).join(' / ')} → node tools/image/png-to-webp.js <フォルダ> --write` : DONE_DIRS.join('・'));

  const ledger = Object.entries(readLedger()), bad = [];
  let next = 0;
  await Promise.all([0, 1, 2].map(async () => {
    while (next < ledger.length) {
      const [rel, want] = ledger[next++], webp = path.join(GAME, rel.replace(/\.png$/i, '.webp'));
      if (!fs.existsSync(webp)) { bad.push(rel + '(webp が無い)'); continue; }
      const got = await sharp(webp, { limitInputPixels: false }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (pixelHash(got) !== want) bad.push(rel);
    }
  }));
  check('元の png と画素が全部同じ', ledger.length > 0 && !bad.length, bad.length ? `${bad.slice(0, 5).join(' / ')}(絵を差し替えた時は、新しい png を置いて png-to-webp.js --write)` : `${ledger.length}枚`);

  const gone = [];
  const re = new RegExp(`(?:${DONE_DIRS.join('|')})/[A-Za-z0-9_/.-]+?\\.png(?![A-Za-z0-9_])`, 'gi');
  const built = new RegExp(`(?<!assistantArtFile\\(\`)(?:${DONE_DIRS.join('|')})/[^\`\\n]*\\$\\{[^\`\\n]*\\.png(?=\`)`, 'gi');
  for (const f of [...walk(path.join(GAME, 'src', 'parts')), ...walk(path.join(GAME, 'data')), path.join(REPO, 'tools', 'site-source.html')]) {
    if (!/\.(jsx?|html)$/.test(f)) continue;
    const text = fs.readFileSync(f, 'utf8').replace(/^[ \t]*\/\/.*$/gm, '');
    for (const m of text.matchAll(re)) if (!fs.existsSync(path.join(GAME, m[0]))) gone.push(`${path.relative(GAME, f)}: ${m[0]}`);
    for (const m of text.matchAll(built)) gone.push(`${path.relative(GAME, f)}: ${m[0]}`);
  }
  check('もう無い png の道筋が残っていない', !gone.length, gone.slice(0, 5).join(' / '));
  const ctx = {}; require('vm').createContext(ctx);
  require('vm').runInContext(`${fs.readFileSync(path.join(GAME, 'data', 'assistants.js'), 'utf8')}
globalThis.__p=[...ASSISTANTS,...STORY_GUEST_SPEAKERS.filter(x=>x.id==='ichika_bq')].filter(w=>w.imagePrefix).flatMap(w=>[w.image,...w.expressions.flatMap(e=>[assistantFaceImage(w,e),assistantFullImage(w,e)])]).filter(Boolean);`, ctx);
  const paths = [...ctx.__p], lost = paths.filter(r => !fs.existsSync(path.join(GAME, r.split('?')[0])));
  check('名前を組み立てて読む絵(助手とイチーカの顔と全身)がある', paths.length > 100 && !lost.length, lost.length ? lost.slice(0, 5).join(' / ') : `${paths.length}枚`);
  const byExt = [];
  for (const f of [...walk(path.join(GAME, 'src', 'parts')), ...walk(path.join(GAME, 'data'))]) {
    if (!/\.jsx?$/.test(f)) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      if (/^\s*\/\//.test(line)) return;
      // /…\.png$/ のような正規表現と endsWith('.png')。webp も見ていれば良い。寝顔の表は png の名前にそろえてから引くので数えない
      for (const m of line.matchAll(/\/(?:[^\/\n\\]|\\.)*\\\.(?:png|PNG)(?:[^\/\n\\]|\\.)*\/[a-z]*|endsWith\(['"][^'"]*\.(?:png|PNG)['"]\)/g)) {
        if (!/webp/i.test(m[0]) && !/_normal\\\.PNG\$/.test(m[0])) byExt.push(`${path.relative(GAME, f)}:${i + 1} ${m[0]}`);
      }
    });
  }
  check('絵の種類を「png で終わるか」で見分けていない', !byExt.length, byExt.slice(0, 5).join(' / '));
  const raw = [];
  for (const f of [...walk(path.join(GAME, 'src', 'parts')), ...walk(path.join(GAME, 'data'))]) {
    if (!/\.jsx?$/.test(f)) continue;
    const lines = fs.readFileSync(f, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (/^\s*\/\//.test(line)) return;
      for (const m of line.matchAll(/`[^`\n]*\$\{[^`\n]*\.(?:png|PNG)`/g)) {
        // まだ png のフォルダ・書き出すファイルの名前・比べるだけの物(道筋の頭が無い)は数えない
        const dir = (/^`(images\/[^$`]*)\//.exec(m[0]) || [])[1];
        if ((dir && !DONE_DIRS.some(d => dir === d || dir.startsWith(d + '/'))) || !m[0].includes('/') || /^`face\//.test(m[0])) continue;
        if (!/assistantArtFile|\bart\($/.test(line.slice(0, m.index)) && !/assistantArtFile/.test(lines[i + 1] || '')) raw.push(`${path.relative(GAME, f)}:${i + 1} ${m[0]}`);
      }
    });
  }
  check('組み立てる道筋が、すべて今の絵へ読み替わる', !raw.length, raw.slice(0, 5).join(' / '));
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK');
  process.exitCode = ng ? 1 : 0;
})();
