#!/usr/bin/env node
// ボタン・タブ・札の字に絵文字を入れない(2026-12-05 社長「下のタブの表示が絵文字も文字数に含めてるから見た目が悪い。
//   そういうのをちゃんとするスキル作ってんじゃないの？」。ui-rules スキル §0b「飾りの絵文字を使わない」を守らせる)
//   node tools/ui/ui-emoji-label-check.js            … 見る(元から有る物は一覧で見送り、新しく足された物だけ NG)
//   node tools/ui/ui-emoji-label-check.js --list     … いま有る物を全部出す
//   node tools/ui/ui-emoji-label-check.js --write    … 一覧(ui-emoji-label-known.json)と表(docs/progress/ui-emoji-labels-2026-12-05/README.md)を今の中身で作り直す
// 見る字・見ない字は ui-emoji-label-scan.js の先頭。
// 一覧は「AIっぽさをなくす 広げ」A〜I の会話が画面を直すたびに減らす(直したら --write で作り直す。足して増やすのは NG)。
'use strict';
const fs = require('fs');
const path = require('path');
const { scanFile, targetFiles, keyOf } = require('./ui-emoji-label-scan.js');

const ROOT = path.resolve(__dirname, '..', '..');
const KNOWN_FILE = path.join(__dirname, 'ui-emoji-label-known.json');
const DOC_FILE = path.join(ROOT, 'docs/progress/ui-emoji-labels-2026-12-05/README.md');

const args = process.argv.slice(2);
const all = [];
for (const f of targetFiles()) for (const it of scanFile(f)) all.push({ file: path.basename(f), ...it, key: keyOf(f, it) });

function counts(list) { const m = {}; for (const it of list) m[it.key] = (m[it.key] || 0) + 1; return m; }

if (args.includes('--write')) {
  const c = counts(all);
  const sorted = {}; for (const k of Object.keys(c).sort()) sorted[k] = c[k];
  fs.writeFileSync(KNOWN_FILE, JSON.stringify({
    note: 'ボタン・タブ・札の字に絵文字が元から入っている所(ファイル名<TAB>字 → 数)。直したら node tools/ui/ui-emoji-label-check.js --write で作り直す。手で足さない',
    total: all.length, labels: sorted,
  }, null, 1) + '\n');
  // 表
  const byFile = {}; for (const it of all) (byFile[it.file] = byFile[it.file] || []).push(it);
  const files = Object.keys(byFile).sort((a, b) => byFile[b].length - byFile[a].length || a.localeCompare(b));
  const emCount = {}; for (const it of all) for (const e of it.emojis) emCount[e] = (emCount[e] || 0) + 1;
  const esc = s => s.replace(/\|/g, '\\|');
  const L = [];
  L.push('# ボタン・タブに入っている絵文字の一覧(2026-12-05)', '');
  L.push('社長 2026-12-05「下のタブの表示が絵文字も文字数に含めてるから見た目が悪い。そういうのをちゃんとするスキル作ってんじゃないの？」');
  L.push('', '見張り `node tools/ui/ui-emoji-label-check.js` が、ここに載っている物を見送り、**新しく足された物だけ止める**。');
  L.push('「AIっぽさをなくす 広げ」A〜I の会話は、この表で自分の画面の行を見て直す(絵があれば絵・無ければ字だけ。ui-rules スキル §0b・§3-5)。');
  L.push('直したら `node tools/ui/ui-emoji-label-check.js --write` で一覧とこの表を作り直す(手で書き換えない)。', '');
  L.push(`いま **${all.length} か所 / ${files.length} 画面**(決まった記号 ❤️🏋️📖🎯👣🛡️・▶◀ などは数えない)。`, '');
  L.push('## 画面ごとの数(多い順)', '', '| 画面(部品) | 数 |', '| --- | --- |');
  for (const f of files) L.push(`| ${f} | ${byFile[f].length} |`);
  L.push('', '## 多い絵文字(上位20)', '', '| 絵文字 | 数 |', '| --- | --- |');
  for (const [e, n] of Object.entries(emCount).sort((a, b) => b[1] - a[1]).slice(0, 20)) L.push(`| ${e} | ${n} |`);
  L.push('', '## 画面・ボタン・絵文字(画面は多い順・中は行の順)', '', '| 画面(部品) | 行 | ボタン・タブの字 | 絵文字 | 種類 |', '| --- | --- | --- | --- | --- |');
  for (const f of files) for (const it of byFile[f].sort((a, b) => a.line - b.line)) L.push(`| ${f} | ${it.line} | ${esc(it.text)} | ${it.emojis.join(' ')} | ${esc(it.kind)} |`);
  L.push('');
  fs.mkdirSync(path.dirname(DOC_FILE), { recursive: true });
  fs.writeFileSync(DOC_FILE, L.join('\n'));
  console.log(`一覧を作り直した: ${all.length} か所 / ${files.length} 画面 → ${path.relative(ROOT, KNOWN_FILE)} ・ ${path.relative(ROOT, DOC_FILE)}`);
  process.exit(0);
}

if (args.includes('--list')) {
  for (const it of all) console.log(`${it.file}:${it.line} [${it.kind}] ${it.text}`);
  console.log(`合計 ${all.length} か所`);
  process.exit(0);
}

let known = {};
try { const j = JSON.parse(fs.readFileSync(KNOWN_FILE, 'utf8')); if (j && typeof j.labels === 'object') known = j.labels; } catch { known = {}; }
const left = { ...known };
const added = [];
for (const it of all) {
  if (left[it.key] > 0) { left[it.key]--; continue; }
  added.push(it);
}
const fixed = Object.values(left).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
if (added.length) {
  console.log(`NG: ボタン・タブ・札の字に絵文字が新しく ${added.length} か所(ui-rules スキル §0b「飾りの絵文字を使わない」)`);
  for (const it of added.slice(0, 20)) console.log(`  ${it.file}:${it.line} [${it.kind}] 「${it.text}」 … ${it.emojis.join(' ')}`);
  if (added.length > 20) console.log(`  …ほか ${added.length - 20} か所`);
  console.log('  直し方: 絵がある物は絵(GameIcon・images/items・顔アイコン)、無い物は字だけにする。決まった記号(❤️🏋️📖🎯👣🛡️・▶)はそのままでよい');
  console.log('  元から有った字を少し書き換えただけでも新しい物として数える。直さないなら --write で一覧を作り直す前に窓口へ');
  process.exit(1);
}
console.log(`OK: ボタン・タブ・札の字に新しい絵文字は無い(元から有る ${all.length} か所は一覧で見送り${fixed ? `・直って減った ${fixed} か所は --write で一覧から外せる` : ''})`);
