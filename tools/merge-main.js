#!/usr/bin/env node
// main を作業ブランチへ取り込み、作り直しでできるファイル(生成物)のぶつかりを道具で解く(2026-10-23 社長が選んだ仕組みづくり)。
//
//   node tools/merge-main.js                 … origin/main を取り込む(fetch → merge → 生成物は作り直す → 印の確かめ → コミット)
//   node tools/merge-main.js --continue      … 止まったあと、parts・data のぶつかりを手で直してから、続きをやる
//   node tools/merge-main.js --base <ref>    … origin/main 以外を取り込む
//   node tools/merge-main.js --no-commit     … 最後のコミットだけしない(中身を見てから自分でコミットする)
//
// 【なぜ要るか】
// セッションを2つ以上同時に走らせると、直している場所がまったく別でも、main を取り込むたびに
// game-system.jsx・game-system.compiled.js・index.html・version.json・tailwind.css・10-core.jsx の BUILD_DATE などが
// 必ずぶつかる。手で直していて、ぶつかりの印(<<<<<<< など)が残ったままコミットする事故が起きた。
// また更新履歴(data/changelog.js)は「先頭に足す」決まりなので、同じ日に両方が足すと本当にぶつかり、
// 手で並べ直したときに閉じ括弧を1つ落として、検査が29本まとめて落ちたこともある。
//
// 【やること】
// ① 生成物(GENERATED)は main 側を取ってから、最後に build.js で parts・data から作り直す(中身は何でもよい)
// ①-2 index.html は、ぶつかりが build.js の書き込む数値の行だけのときに限ってこちら側を取る(手で書いた CSS を消さない)
// ② 10-core.jsx は、ぶつかりが BUILD_DATE の1行だけのときに限ってこちら側を取る(build.js が付け直す)
// ③ 更新履歴は、こちらが先頭に足した項目だけを、main 側の並びの日時の合う所へ差し込む(main 側の並びは動かさない)。
//    こちらが先頭以外を書き換えていたら、手で直してもらう
// ③-2 部の手引き(docs/depts/<部>.md)は main 側を取り、最後に tools/team/dept-guide.js --write で depts.json から作り直す
// ④ それ以外(parts・data・資料など)のぶつかりは止めて知らせる。直したら --continue
// ⑤ 最後に、追跡しているファイル全部にぶつかりの印が残っていないか・更新履歴が読めるか・build.js --check が通るかを確かめる
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const opt = (name) => args.includes(name);
const valueOf = (name, def) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
const BASE = valueOf('--base', 'origin/main');
const CHANGELOG = 'monster-hero/data/changelog.js';
const CORE = 'monster-hero/src/parts/10-core.jsx';
// build.js が parts・data から作り直すファイル。ぶつかっても main 側を取ればよい
const SONG_FULL = 'monster-hero/data/rhythm-mode.js';
const SONG_LIST = 'monster-hero/data/rhythm-list.js';
const GENERATED = [
  SONG_FULL, SONG_LIST,
  'monster-hero/src/game-system.jsx',
  'monster-hero/game-system.compiled.js',
  'monster-hero/version.json',
  'monster-hero/tailwind.css',
  'monster-hero/asset-manifest.json',
  'monster-hero/data/assistant-chat-digest.json',
];

// 部の手引き(docs/depts/<部>.md)は tools/team/depts.json から作る物(tools/team/dept-guide.js --write)。ぶつかったら main 側を取って作り直す
// (2026-12-05 r1205-046: 手で解いていて、取り込みのたびに止まった。#8853 でも作り直している)
const DEPT_GUIDE = /^docs\/depts\/(?!README\.md$)[a-z0-9-]+\.md$/;
// game-chunks.js の出力。編集元の src/parts には適用しない。
// finish の build.js で再分割し、--check で全片の版・大きさ・連結結果を照合する。
const GAME_CHUNK = /^monster-hero\/game\/\d{2}-[a-z0-9-]+\.js$/;
const isGenerated = (f) => GENERATED.includes(f) || DEPT_GUIDE.test(f) || GAME_CHUNK.test(f);

const git = (...a) => {
  const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return { status: r.status, ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
};
const say = (s) => console.log(s);
const stop = (msg, code = 1) => { console.error(`\nNG: ${msg}`); process.exit(code); };
const conflicted = () => git('diff', '--name-only', '--diff-filter=U').out.split('\n').filter(Boolean);
const MARK_RE = /^(<{7}( |$)|={7}$|>{7}( |$))/m;

// ---- ①-2 index.html: 手で書く CSS・起動の処理と、build.js が書き込む数値(読み込むファイルの大きさ・GAME_BUILD・?v=)が同じファイルにある。
// 以前は生成物として main 側を丸ごと取っていたので、ぶつかっていない所まで、こちらの CSS が消えた(2026-10-24。#3222 でも起きた)。
// ぶつかりが数値の行だけならこちら側を取り(build.js が付け直す)、それ以外の行がぶつかったら手で直してもらう
const STAMPED_HTML = 'monster-hero/index.html';
// 生成対象の一覧・数値・版だけを伏せて、手書きの行の順・参照先・属性・CSS・処理まで一致するときに限る。
function withoutStamps(text) {
  return text.split('\n').map(line => {
    if (/^var GAME_CHUNKS = \[.*\];$/.test(line)) {
      try {
        const rows = JSON.parse(line.slice('var GAME_CHUNKS = '.length, -1));
        if (rows.length && rows.every(r => Array.isArray(r) && r.length === 3 &&
            typeof r[0] === 'string' && GAME_CHUNK.test('monster-hero/' + r[0]) &&
            typeof r[1] === 'string' && /^[a-f0-9]{12}$/.test(r[1]) && Number.isSafeInteger(r[2]) && r[2] > 0))
          return 'var GAME_CHUNKS = <generated>;';
      } catch { /* JSON の外に処理があれば丸ごと比較する */ }
    }
    // 譜面件数表の1行は、変数・件数・版・照合値だけが違うときに限り作り直せる。
    if (/^\}\)\(\[(?:[A-Za-z_$][\w$]*Notes,\d+,)*[A-Za-z_$][\w$]*Notes,\d+\],"data\/rhythm-list\.js\?v=[0-9a-f]{12}",-?\d+,function fingerprint\(rows\) \{$/.test(line))
      return '})([<generated counts>],"data/rhythm-list.js",function fingerprint(rows) {';
    return line
      .replace(/^  var SIZES = \{"[\w./-]+":\d+(?:,"[\w./-]+":\d+)*\}; \/\* BOOT_SIZES \*\/$/, s => s.replace(/:\d+/g, ':#'))
      .replace(/^var GAME_BUILD = '[a-f0-9]{12}';$/, 'var GAME_BUILD = <generated>;')
      .replace(/^window\.__mhBuildDate = '\d{4}-\d\d-\d\d \d\d:\d\d';$/, 'window.__mhBuildDate = <generated>;')
      .replace(/^(<script src="data\/[^"?]+\.js\?v=|<link rel="stylesheet" href="tailwind\.css\?v=)[a-f0-9]{12}"/, '$1#"');
  }).join('\n');
}
function mergeStampedHtml(src) {
  let safe = true;
  const out = src.replace(/^<{7}[^\n]*\n([\s\S]*?)^={7}\n([\s\S]*?)^>{7}[^\n]*\n/gm, (_, ours, theirs) => {
    if (withoutStamps(ours) !== withoutStamps(theirs)) safe = false;
    return ours;
  });
  return safe && out !== src && !MARK_RE.test(out) ? out : null;
}
function resolveStampedHtml() {
  const file = path.join(ROOT, STAMPED_HTML);
  const out = mergeStampedHtml(fs.readFileSync(file, 'utf8'));
  if (out === null) return false;
  fs.writeFileSync(file, out);
  return true;
}

// ---- ② 10-core.jsx: ぶつかりが BUILD_DATE の行だけなら、こちら側を取る ----
function resolveCore() {
  const file = path.join(ROOT, CORE);
  const src = fs.readFileSync(file, 'utf8');
  const hunk = /<{7}[^\n]*\n([\s\S]*?)={7}\n([\s\S]*?)>{7}[^\n]*\n/g;
  let onlyBuildDate = true;
  // 2026-10-27 から BUILD_DATE は本体の外(index.html の window.__mhBuildDate)から読む形になった(速さ部)。
  // 古い形(時刻を書いた1行)と新しい形(説明のコメント+window から読む1行)がぶつかったら、必ず新しい形を取る。
  // こちら側を取るだけだと、古い main から作ったブランチで古い形へ巻き戻ってしまう
  const lines = (t) => t.split('\n').filter(l => l.trim());
  const isOld = (t) => lines(t).length > 0 && lines(t).every(l => /^const BUILD_DATE = "/.test(l));
  const isNew = (t) => t.includes('window.__mhBuildDate') && lines(t).every(l => /^\/\//.test(l.trim()) || /^const BUILD_DATE = /.test(l));
  const out = src.replace(hunk, (all, ours, theirs) => {
    if (isOld(ours) && isNew(theirs)) return theirs;
    if (isNew(ours) && (isOld(theirs) || isNew(theirs))) return ours;
    if (![...lines(ours), ...lines(theirs)].every(l => /^const BUILD_DATE = /.test(l))) onlyBuildDate = false;
    return ours;
  });
  if (!onlyBuildDate) return false;
  fs.writeFileSync(file, out);
  return !MARK_RE.test(out);
}

// ---- ③ 更新履歴: こちらが先頭に足した項目を、main 側の先頭へ差し込む ----
const HEAD_RE = /const CHANGELOG = \[\n/;
// 配列の先頭から、1件ずつ(2つ下げの「  {」から「  },」まで)を切り出す。残りはそのまま
function splitHead(text) {
  const m = HEAD_RE.exec(text);
  if (!m) return null;
  const start = m.index + m[0].length;
  const entries = [];
  let at = start;
  while (text.startsWith('  {\n', at)) {
    const end = text.indexOf('\n  },\n', at);
    if (end < 0) break;
    entries.push(text.slice(at, end + 6));
    at = end + 6;
  }
  return { before: text.slice(0, start), entries, after: text.slice(at) };
}
const dateOf = (entry) => ((/date:\s*"([^"]+)"/.exec(entry) || [])[1] || '');
const parses = (text) => { try { vm.runInNewContext(`${text}\n;CHANGELOG.length`, {}, { timeout: 5000 }); return true; } catch { return false; } };
function resolveChangelog() {
  const show = (ref) => git('show', `${ref}:${CHANGELOG}`);
  const mergeBase = git('merge-base', 'HEAD', 'MERGE_HEAD').out;
  const base = show(mergeBase), ours = show('HEAD'), theirs = show('MERGE_HEAD');
  if (!base.ok || !ours.ok || !theirs.ok) return 'どれかの版が読めない';
  const B = splitHead(base.out + '\n'), O = splitHead(ours.out + '\n'), T = splitHead(theirs.out + '\n');
  if (!B || !O || !T) return '配列の先頭が見つからない';
  const baseSet = new Set(B.entries);
  const added = O.entries.filter(e => !baseSet.has(e));
  // こちらが足したのは先頭だけで、ほかは触っていないか(足した項目を除くと元と同じか)
  const oursRest = O.before + O.entries.filter(e => baseSet.has(e)).join('') + O.after;
  const baseAll = B.before + B.entries.join('') + B.after;
  if (oursRest !== baseAll) return 'こちらが先頭以外の項目も書き換えている';
  const theirsSet = new Set(T.entries);
  // main 側の並びはそのまま。こちらが足した項目だけを、それより古い最初の項目の手前へ差し込む(同じ日時なら main 側のあと)
  const merged = [...T.entries];
  for (const e of added.filter(x => !theirsSet.has(x))) {
    const at = merged.findIndex(x => dateOf(x) && dateOf(x).localeCompare(dateOf(e)) < 0);
    merged.splice(at < 0 ? merged.length : at, 0, e);
  }
  const text = T.before + merged.join('') + T.after;
  if (!parses(text.replace(/\n$/, ''))) return '組み立てた更新履歴が読めない(書き方が崩れた)';
  fs.writeFileSync(path.join(ROOT, CHANGELOG), text.replace(/\n$/, '') + (theirs.out.endsWith('\n') ? '' : '\n'));
  return null;
}

// 古い枝が生成物を再び記録した場合も、正本があることを確認して再生成する。
const ignoredNow = (f) => git('check-ignore', '-q', '--no-index', '--', f).ok;
const inIndex = (f) => !!git('ls-files', '-s', '--', f).out;
function dropGeneratedIfIgnored() {
  const files = git('ls-files','--','monster-hero').out.split('\n');
  for (const f of files.filter(require('./site-proof').generated)) {
    if (!ignoredNow(f) || !inIndex(f)) continue;
    // 移行前の手書き HTML と全曲版は、先に担当が中身を移し終えてから記録を外す。
    if (f===STAMPED_HTML || f==='monster-hero/data/rhythm-mode.js') {
      stop(f+' に編集が残っていないか docs/rules/SITE_BUILD.md に沿って確認してください');
    }
    if (!git('rm', '--cached', '-q', '--ignore-unmatch', '--', f).ok) stop('記録を外せません '+f);
    say(`  記録しない生成物(.gitignore に載っている・枝の記録を外した): ${f}`);
  }
}
// 生成物のぶつかりを解く。main に在れば main 側を取る(あとで作り直す)。main が消していれば記録を外す
// 移行前の枝で直接編集された譜面は捨てない。両方の全曲版が自動生成物と確認できるときだけ解く。
function songPairGenerated(full, list) {
  const digest = require('node:crypto').createHash('sha256').update(full).digest('hex');
  return list.split('\n',2)[1] === '// 全曲版 sha256 ' + digest;
}
function assertSongPair(rev) {
  const blob = file => spawnSync('git', ['show', rev + ':' + file],
    {cwd:ROOT,encoding:'utf8',maxBuffer:32*1024*1024});
  const full = blob(SONG_FULL), list = blob(SONG_LIST);
  if (full.status !== 0 || list.status !== 0 || !songPairGenerated(full.stdout,list.stdout))
    stop(rev + ' は曲別化の前、または全曲版に直接の変更があります。譜面を曲別の正本と照合してください。');
}
function takeGenerated(f) {
  if (f === SONG_FULL || f === SONG_LIST) {
    assertSongPair('HEAD');
    assertSongPair('MERGE_HEAD');
  }
  const theirs = git('checkout', '--theirs', '--', f);
  if (theirs.ok) { git('add', '--', f); return; }
  git('rm', '--cached', '-q', '--ignore-unmatch', '--', f);
}

function finish() {
  dropGeneratedIfIgnored();
  say('・作り直し: node tools/build.js');
  const b = spawnSync(process.execPath, [path.join(__dirname, 'build.js')], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (b.status !== 0) stop(`build.js が失敗しました\n${(b.stdout || '').slice(-1500)}${(b.stderr || '').slice(-1500)}`);
  git('add', '-A', '--', 'monster-hero');
  // 部の手引きも作り直す(depts.json が正本。作れなければ ⑤ のあとの検査 rules-index-check.js が知らせるので、ここでは止めない)
  const g = spawnSync(process.execPath, [path.join(__dirname, 'team', 'dept-guide.js'), '--write'], { cwd: ROOT, encoding: 'utf8' });
  if (g.status === 0) git('add', '--', 'docs/depts');
  else say(`  ※部の手引きを作り直せませんでした(node tools/team/dept-guide.js --write を手で): ${(g.stderr || g.stdout || '').trim().split('\n').pop()}`);
  // ⑤ 追跡しているファイル全部に、ぶつかりの印が残っていないか
  const marks = git('grep', '-n', '-I', '-E', '^(<{7}( |$)|={7}$|>{7}( |$))', '--', '.', ':!tools/node_modules');
  if (!marks.ok && marks.status !== 1) stop('ぶつかりの印を確かめられません: ' + marks.err);
  if (marks.out) stop(`ぶつかりの印が残っています(直してから --continue):\n${marks.out.split('\n').slice(0, 20).join('\n')}`);
  if (conflicted().length) stop(`まだ解けていないファイルがあります: ${conflicted().join(' ')}`);
  if (!parses(fs.readFileSync(path.join(ROOT, CHANGELOG), 'utf8'))) stop('更新履歴(data/changelog.js)が読めません');
  const check = spawnSync(process.execPath, [path.join(__dirname, 'build.js'), '--check'], { cwd: ROOT, encoding: 'utf8' });
  if (check.status !== 0) stop(`build.js --check が通りません\n${(check.stdout || '').slice(-1500)}`);
  say('・確かめた: ぶつかりの印なし / 更新履歴が読める / build.js --check');
  if (opt('--no-commit')) { say('\nコミットはしていません(--no-commit)。git status で中身を見てから git commit してください'); return; }
  const inMerge = fs.existsSync(path.join(ROOT, '.git', 'MERGE_HEAD')) || git('rev-parse', '-q', '--verify', 'MERGE_HEAD').ok;
  const msg = `${BASE} を取り込む(tools/merge-main.js)`;
  const c = inMerge ? git('commit', '--no-edit', '-m', msg) : git('commit', '-m', `${BASE} を取り込んだあと作り直す(tools/merge-main.js)`);
  if (!c.ok && !/nothing to commit/.test(c.out + c.err)) stop(`コミットできませんでした: ${c.err || c.out}`);
  say(`\nOK: ${BASE} を取り込みました(${git('rev-parse', '--short', 'HEAD').out})。検査を通してからプッシュしてください`);
}

function main() {
  const inMerge = git('rev-parse', '-q', '--verify', 'MERGE_HEAD').ok;
  if (opt('--continue')) {
    if (!inMerge) say('(取り込みの途中ではありません。作り直しと確かめだけをします)');
    const left = conflicted().filter(f => !isGenerated(f));
    for (const f of conflicted().filter(isGenerated)) takeGenerated(f);
    if (left.length) stop(`まだ解けていないファイルがあります(直して git add してから --continue): ${left.join(' ')}`);
    return finish();
  }
  if (inMerge) stop('取り込みの途中です。ぶつかりを直してから node tools/merge-main.js --continue');
  const dirty = git('status', '--porcelain', '--untracked-files=no').out.split('\n').filter(l => l.trim() && !/tools\/node_modules/.test(l));
  if (dirty.length) stop(`コミットしていない変更があります。先にコミットしてください:\n${dirty.slice(0, 10).join('\n')}`);
  if (BASE.startsWith('origin/')) {
    say(`・取ってくる: git fetch origin ${BASE.slice(7)}`);
    const f = git('fetch', 'origin', BASE.slice(7));
    if (!f.ok) stop(`fetch できませんでした: ${f.err}`);
  }
  const behind = git('rev-list', '--count', `HEAD..${BASE}`).out;
  if (behind === '0') { say(`OK: ${BASE} はもう取り込んであります(取り込むものなし)`); return; }
  const current = git('cat-file','-e','HEAD:tools/site-source.html').ok;
  const incoming = git('cat-file','-e',BASE+':tools/site-source.html').ok;
  if (current !== incoming) stop('配信方式の移行をまたぎます。docs/rules/SITE_BUILD.md で手書きの部分を確認してください');
  say(`・取り込む: git merge ${BASE}(${behind}件)`);
  const m = git('merge', '--no-ff', '--no-commit', BASE);
  if (!m.ok && !conflicted().length) stop(`merge できませんでした: ${m.err || m.out}`);
  const list = conflicted();
  const manual = [];
  for (const f of list) {
    if (isGenerated(f)) { takeGenerated(f); say(`  生成物(作り直す): ${f}`); continue; }
    if (f === STAMPED_HTML) {
      if (resolveStampedHtml()) { git('add', '--', f); say(`  読み込みの数値だけ(作り直す): ${f}`); continue; }
      manual.push(`${f}(読み込みの数値の行以外もぶつかっている。両方の CSS・処理を残す)`); continue;
    }
    if (f === CORE) {
      if (resolveCore()) { git('add', '--', f); say(`  BUILD_DATE だけ(作り直す): ${f}`); continue; }
      manual.push(`${f}(BUILD_DATE 以外もぶつかっている)`); continue;
    }
    if (f === CHANGELOG) {
      const why = resolveChangelog();
      if (!why) { git('add', '--', f); say(`  更新履歴(両方の項目を新しい順に残した): ${f}`); continue; }
      manual.push(`${f}(${why}。両方の項目を残し、新しい順に並べる)`); continue;
    }
    manual.push(f);
  }
  if (manual.length) {
    console.error('\n止めました。次のぶつかりは中身の競合なので、手で直してください(git add まで):');
    for (const f of manual) console.error(`  ${f}`);
    console.error('\n直したら: node tools/merge-main.js --continue   (やめるなら: git merge --abort)');
    process.exit(1);
  }
  finish();
}

if (require.main === module) main();
module.exports = { isGenerated, mergeStampedHtml, songPairGenerated };
