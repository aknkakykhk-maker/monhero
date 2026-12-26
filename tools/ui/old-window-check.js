#!/usr/bin/env node
// 古い見た目(平らなべた塗り)の窓とボタンが、新しく増えていないか。横に並べた主と控えの板の高さがずれる書き方をしていないか。
//   node tools/ui/old-window-check.js            … 見る(元から有る物は一覧で見送り、新しく足された物だけ NG)
//   node tools/ui/old-window-check.js --list     … いま残っている物を全部出す
//   node tools/ui/old-window-check.js --write    … 一覧(old-window-known.json)を今の中身で作り直す。数が増える時は書き直さない
//   2026-12-26 社長「ここもしょぼいまま」「ボタンふたつの位置とかサイズ違うのはわざと？」。見分け方は old-window-scan.js の先頭。
//   窓は ModalSheet・ConfirmSheet・AssistantGuideSheet(41-screen-ui.jsx・42-refresh-windows.jsx)、並べるボタンは PlateRow(41-game-buttons.jsx)で作る。
//   実際の見た目は window-look-shoot.js で撮って確かめる。
'use strict';
const fs = require('fs'), path = require('path');
const { scanFile, scanRows, keyOf, targetFiles, DEBUG_FILE } = require('./old-window-scan');
const KNOWN = path.join(__dirname, 'old-window-known.json');
const all = targetFiles().filter((f) => !DEBUG_FILE.test(path.basename(f))).flatMap((f) => [...scanFile(f).filter((w) => w.kind === 'parse' || (w.flat || []).length), ...scanRows(f)]);
const broken = all.filter((w) => w.kind === 'parse');
if (broken.length) { console.log(`NG: 読めないファイルがある: ${broken.map((w) => `${w.file} ${w.error}`).join(' / ')}`); process.exit(1); }
const count = (list) => { const m = {}; for (const w of list) m[keyOf(w)] = (m[keyOf(w)] || 0) + 1; return m; };
const readKnown = () => { try { return JSON.parse(fs.readFileSync(KNOWN, 'utf8')); } catch (_) { return null; } };
const known = readKnown();
if (process.argv.includes('--list')) { for (const w of all) console.log(`${w.file}:${w.line} [${w.kind}・${w.flat.join('・')}] ${w.owner} 「${String(w.text || '').slice(0, 50)}」`); console.log(`合計 ${all.length}`); process.exit(0); }
if (process.argv.includes('--write')) {
  if (known && all.length > known.total) { console.log(`NG: 古い作りの窓が増えている(${known.total} → ${all.length})。一覧は減らすためだけに作り直す。先に新しい部品で作る`); process.exit(1); }
  const c = count(all), sorted = {}; for (const k of Object.keys(c).sort()) sorted[k] = c[k];
  fs.writeFileSync(KNOWN, `${JSON.stringify({ note: '元から有る古い作りの窓・並びのずれる段(ファイル・部品・種類・理由・字の頭 → 数)。直したら node tools/ui/old-window-check.js --write。手で足さない', total: all.length, windows: sorted }, null, 1)}\n`);
  console.log(`一覧を作り直した: ${all.length} か所`); process.exit(0);
}
if (!known || !known.windows) { console.log('NG: 一覧 old-window-known.json が読めない'); process.exit(1); }
const left = { ...known.windows }, added = [];
for (const w of all) { const k = keyOf(w); if (left[k] > 0) left[k] -= 1; else added.push(w); }
const gone = Object.values(left).reduce((a, b) => a + b, 0);
if (added.length) {
  console.log(`NG: 古い見た目の窓・ずれる並びが新しく ${added.length} か所`);
  const WHY = { box: '窓の箱が平らなべた塗り', btn: '平らなべた塗りのボタン', native: 'ブラウザ標準の confirm / alert', row: '主の板と控えの板をじかに並べている(高さと上下の位置がずれる)' };
  for (const w of added.slice(0, 20)) console.log(`  ${w.file}:${w.line} ${w.owner} 「${String(w.text || '').slice(0, 40)}」 … ${w.flat.map((f) => WHY[f] || f).join('・')}${w.btns && w.btns.length ? `(${w.btns.map((b) => `${b.line}行「${b.text}」`).slice(0, 4).join('・')})` : ''}`);
  console.log('  直し方: 窓は ModalSheet / ConfirmSheet / 助手の案内は AssistantGuideSheet。ボタンは PlateButton か ModalSheetButton。横に並べる時は PlateRow に入れる(ui-rules スキル §14・PARTS.md §7)');
  console.log('  元から有った窓の字や作りを変えただけでも、新しい物として数える。その時は、ついでに新しい部品へ替える');
  process.exit(1);
}
console.log(`OK: 古い見た目の窓・ずれる並びは増えていない(元から有る ${all.length} か所は一覧で見送り${gone ? `・直って減った ${gone} か所は --write で一覧から消せる` : ''})`);
