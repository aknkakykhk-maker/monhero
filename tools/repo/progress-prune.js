#!/usr/bin/env node
// 古い作業記録(docs/progress)の絵・動画・音のうち、どこからも参照されていない物を洗い出す。
// 2026-12-09 r1209-005(社長「リポジトリをもっと使いやすく整理して」)で作った。
//
//   node tools/repo/progress-prune.js                 数と大きさだけ出す(何も消さない)
//   node tools/repo/progress-prune.js --list          消してよい物の一覧も出す
//   node tools/repo/progress-prune.js --apply         作業ツリーから消す(git rm はしない。あとで git add -A docs/progress)
//   node tools/repo/progress-prune.js --base docs/proto   ほかの記録置き場を同じ決まりで洗う(既定は docs/progress)
//   node tools/repo/progress-prune.js --recent <ファイル>   最近さわった物の一覧(1行1パス)を渡す。そのフォルダは残す
//
// 残す物:
//   1. docs/progress の外(道具・検査・手順書・台帳・スキル・ゲーム本体・追跡表)から名前で参照されている物。
//      フォルダが参照されていたら、そのフォルダの中は全部残す(直下の大きな作業場そのものを指す参照は、その直下だけ)。
//   2. 1 で残った md・html・json・js が参照している物(たどれるだけたどる)。
//   3. --recent で渡した「最近さわった物」と同じフォルダの物(まだ公開前かもしれない)。
//   4. 名前に lyric・歌詞 が入る絵(歌詞カードの元絵。検査が名前で拾う)。
//   5. 絵・動画・音でない物(md・json・js など)は、もともと対象にしない。
// 消した物は git の履歴に残る。戻し方は docs/progress/README.md。
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');

const MEDIA = /\.(png|jpe?g|webp|gif|mp4|webm|mov|mp3|m4a|wav|ogg)$/i;
const TEXT = /\.(md|js|jsx|mjs|cjs|json|ya?ml|html?|py|sh|txt|css|ts|tsv|csv|sql|svg)$/i;
const SKIP = [/(^|\/)node_modules\//, /^monster-hero\/src\/game-system\.jsx$/, /\.compiled\.js$/, /^tools\/package-lock\.json$/];
const BIG = 8 * 1024 * 1024;

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
// 見る場所。既定は docs/progress。ほかの記録置き場(docs/playbot・docs/proto)も --base で同じ決まりで洗える
const BASE = (val('--base') || 'docs/progress').replace(/\/+$/, '');
const BASE_PARTS = BASE.split('/');
const escRe = (t) => t.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');

const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, maxBuffer: 1 << 28 }).toString().split('\0').filter(Boolean);
const inBase = tracked.filter((f) => f.startsWith(`${BASE}/`));
const fileSet = new Set(inBase);
const dirSet = new Set();
for (const f of inBase) { let d = path.posix.dirname(f); while (d.length > BASE.length) { dirSet.add(d); d = path.posix.dirname(d); } }

const keepFiles = new Map(); // パス → 理由
const keepDirs = new Map();
const queue = [];
const keepFile = (f, why) => { if (!keepFiles.has(f)) { keepFiles.set(f, why); if (TEXT.test(f)) queue.push(f); } };
const keepDir = (d, why) => { if (!keepDirs.has(d)) keepDirs.set(d, why); };
const keepFlats = new Map(); // フォルダの直下だけ残す
const keepFlat = (d, why) => { if (!keepFlats.has(d)) keepFlats.set(d, why); };

// 参照の文字列を、実在するファイルかフォルダへ当てる。無い名前は、実在するいちばん深い親フォルダを残す(控えめに倒す)。
const resolveRef = (raw, why) => {
  let p = raw.replace(/\\/g, '/');
  try { p = decodeURIComponent(p); } catch (e) { /* そのまま */ }
  p = path.posix.normalize(p).replace(/[#?].*$/, '').replace(/[.,;:、。)）」』*`'"]+$/, '').replace(/\/+$/, '');
  if (!p.startsWith(`${BASE}/`)) return;
  if (fileSet.has(p)) { keepFile(p, why); return; }
  // 実在するフォルダ: 中を全部残す。ただし直下の大きな作業場(docs/progress/beat など)そのものを指す参照は
  // 「場所の案内」なので、その直下に置いてあるファイルだけを残す(下のフォルダは、それぞれの参照で決まる)。
  if (dirSet.has(p)) { if (p.split('/').length === BASE_PARTS.length + 1) keepFlat(p, why); else keepDir(p, why); return; }
  // 無い名前(もう消した物・「*.png」「<幅>.png」のような書き方): 実在するいちばん深い親フォルダの直下だけ残す
  for (let d = path.posix.dirname(p); d.length > BASE.length; d = path.posix.dirname(d)) {
    if (dirSet.has(d)) { keepFlat(d, why); return; }
  }
};

const ABS = new RegExp(`${escRe(BASE)}/[^\\s"'\`<>|\\\\^{}\\[\\]]+`, 'g');
const JOIN = new RegExp(`${BASE_PARTS.map((t) => `['"]${escRe(t)}['"]`).join('\\s*,\\s*')}((?:\\s*,\\s*['"][^'"]+['"])*)`, 'g');
const REL = /(?:\]\(|src=["']|href=["']|["'`(])((?:\.\.?\/)[^\s"'`<>)]+|[A-Za-z0-9_][^\s"'`<>)(:]*\.(?:png|jpe?g|webp|gif|mp4|webm|mp3|m4a|wav|md|json|html))/g;

const scan = (file) => {
  const abs = path.join(ROOT, file);
  let st; try { st = fs.statSync(abs); } catch (e) { return; }
  if (!st.isFile() || st.size > BIG) return;
  const text = fs.readFileSync(abs, 'utf8');
  if (!text.includes(BASE_PARTS[BASE_PARTS.length - 1]) && !file.startsWith(`${BASE}/`)) return;
  const why = file;
  for (const m of text.matchAll(ABS)) resolveRef(m[0], why);
  for (const m of text.matchAll(JOIN)) {
    const parts = [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
    if (parts.length) resolveRef(`${BASE}/${parts.join('/')}`, why);
  }
  // 相対の参照。docs の中の資料と、たどっている途中の docs/progress の中の物だけ見る
  if (file.startsWith('docs/')) {
    const dir = path.posix.dirname(file);
    for (const m of text.matchAll(REL)) resolveRef(path.posix.join(dir, m[1]), why);
  }
};

for (const f of tracked) {
  if (f.startsWith(`${BASE}/`)) continue;
  if (!TEXT.test(f) || SKIP.some((re) => re.test(f))) continue;
  scan(f);
}
// docs/progress の直下に置いてある板・残りの仕事・引き継ぎは、いまも使う資料として読む
for (const f of inBase) {
  const rest = f.slice(BASE.length + 1);
  if (!rest.includes('/') && TEXT.test(f)) keepFile(f, '直下の資料');
}
const underKeptDir = (f) => { for (let d = path.posix.dirname(f); d.length > BASE.length; d = path.posix.dirname(d)) if (keepDirs.has(d)) return d; return null; };
const recentDirs = new Set();
const recentFiles = new Set();
const recentFile = val('--recent');
if (recentFile) {
  for (const line of fs.readFileSync(recentFile, 'utf8').split('\n')) {
    const f = line.trim();
    if (f.startsWith(`${BASE}/`)) { recentDirs.add(path.posix.dirname(f)); recentFiles.add(f); }
  }
}
// 引き継ぎメモ(docs/progress/handoff/)は書いた時の覚え書き。最近の物でなければ、そこからの参照はたどらない
const OLD_MEMO = (f) => f.startsWith(`${BASE}/handoff/`) && !recentFiles.has(f);
// 残すフォルダの中の資料も、参照をたどる
const scanned = new Set();
const drain = () => { while (queue.length) { const f = queue.pop(); if (scanned.has(f) || OLD_MEMO(f)) continue; scanned.add(f); scan(f); } };
drain();
let grew = true;
while (grew) {
  grew = false;
  for (const f of inBase) {
    if (!TEXT.test(f) || scanned.has(f) || OLD_MEMO(f)) continue;
    if (underKeptDir(f) || keepFlats.has(path.posix.dirname(f))) { scanned.add(f); scan(f); grew = true; }
  }
  drain();
}


const size = (f) => { try { return fs.statSync(path.join(ROOT, f)).size; } catch (e) { return 0; } };
const out = { remove: [], keepRef: 0, keepRecent: 0, removeBytes: 0, keepBytes: 0 };
for (const f of inBase) {
  if (!MEDIA.test(f)) continue;
  const s = size(f);
  if (keepFiles.has(f) || underKeptDir(f) || keepFlats.has(path.posix.dirname(f))) { out.keepRef += 1; out.keepBytes += s; continue; }
  // 歌詞カードの元絵は tools/mode/rhythm-lyric-cards-check.js が docs/progress を歩いて名前で拾う
  if (/lyric|歌詞/i.test(path.posix.basename(f))) { out.keepRef += 1; out.keepBytes += s; continue; }
  if (recentDirs.has(path.posix.dirname(f))) { out.keepRecent += 1; out.keepBytes += s; continue; }
  out.remove.push(f); out.removeBytes += s;
}
const mb = (n) => `${(n / 1e6).toFixed(1)}MB`;
console.log(`絵・動画・音: 消してよい ${out.remove.length} 個 ${mb(out.removeBytes)} / 残す ${out.keepRef + out.keepRecent} 個 ${mb(out.keepBytes)}(参照あり ${out.keepRef}・最近さわった ${out.keepRecent})`);
if (has('--dirs')) {
  const by = new Map();
  for (const f of out.remove) { const d = f.split('/').slice(0, 3).join('/'); by.set(d, (by.get(d) || 0) + size(f)); }
  for (const [d, s] of [...by].sort((a, b) => b[1] - a[1]).slice(0, 40)) console.log(`  ${mb(s).padStart(9)}  ${d}`);
}
if (has('--why')) for (const [d, w] of [...keepDirs].sort()) console.log(`  残すフォルダ ${d}  ← ${w}`);
if (has('--list')) for (const f of out.remove) console.log(f);
if (has('--apply')) {
  for (const f of out.remove) fs.rmSync(path.join(ROOT, f), { force: true });
  console.log(`作業ツリーから ${out.remove.length} 個を消した。続けて: git add -A ${BASE}`);
}
