#!/usr/bin/env node
// いまの変更に、検査部(ミハリ)の確認が要るかを、変えたファイルと差分から機械で判定する。
//
//   node tools/ctx.js gate                 … いまの変更(origin/main との差 + 未コミットの分)を判定
//   node tools/ctx.js gate --base <ref>    … その版との差で判定(ミハリが公開前後を見るとき)
//   node tools/ctx.js gate --json          … 機械が読む形
//   (node tools/run-checks.js --changed の最後にも同じ1行が出る)
//
// 【決まり】(2026-11-11 社長「トークンを無駄に使わない仕組み」案D。本文は docs/rules/REVIEW_GATE.md)
// ミハリの確認が要るのは、①保存データ ②ランキング・Supabase ③新機能 ④サクセスと共用の舞台(2026-12-26) に関わる変更だけ。
// 「要る」は2つ(2026-12-05 r1205-049): マージの前に必須(保存データ・ランキング・値段・公開の印を真にする・共用の舞台の部品)/
//   印を切って先にマージ可(新しい部品を足しただけ。ミハリは main で確かめ、OK で印を入れる小さな PR)。
// それ以外(表示のずれ・文言・絵の差し替え・検査や資料だけ)は、部の run-checks.js --changed が通ればミハリを待たない(見た目が変わる物は社長に写真を見せる・r1222-008)。
// ・Edge Function(supabase/functions/)だけの変更は、マージしても本番が変わらない(本番は配ったときの固定の版を読む)ので、
//   確かめるのは配り直しのとき。マージは止めない。
// ・迷う変更は「要る」に倒す(壊すと戻せないため)。この道具は検査の代わりではない。検査はこれまでどおり全部通す。
// ・「要る」「要らない」は終了コード 0。差分を判定できないときだけ 1 で止める。
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, PARTS, DATA, GENERATED, cut } = require('./lib');

// lib.git は失敗時も空文字を返す。ここで「差分なし」と誤ると ship が確認を飛ばしてしまう。
function git(args) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw r.error;
  if (r.status === 0) return r.stdout;
  if (args[0] === 'grep' && r.status === 1 && !r.stderr.trim()) return ''; // 該当なし
  throw new Error(`git ${args[0]} に失敗しました (${r.status ?? r.signal}) ${cut(r.stderr.trim(), 200)}`);
}

const SAVE_FILES = [PARTS + '25-storage.jsx', DATA + 'mhsave-backup.js'];
const KEY_RE = /['"`](mh_[A-Za-z0-9_]+)/g;
const SAVE_LINE_RE = /localStorage\.(removeItem|clear)\(|_migrated_v\d|indexedDB\.deleteDatabase/;
// 既存のキーの値に項目を足す・形を変える変更(2026-11-13 ミハリ6: #5866 の aptUp・aptBase を見落とした穴)。誤報が少し出てもよい
//   ・保存の入れ物の部品(名前に store・storage・backup・save・record を含む本体・データのファイル)の増えた行
//   ・保存値を読み戻す行(raw.〜 を読む・restore / normalize〜 / msxNorm〜 / 〜Norm( を呼ぶ・storeSet で書く)
const SAVE_SHAPE_FILE_RE = /(^|\/)[^/]*(store|storage|backup|save|record)[^/]*\.(jsx|js)$/i;
const SAVE_SHAPE_LINE_RE = /\braw\??\.[A-Za-z_]\w*|\b(restore|normalize[A-Z]\w*|msxNorm\w*|\w+Norm)\s*\(|\bstoreSet\(/;
// canvas の描画の g.restore() は、保存を読み戻す行ではない(2026-12-23: 地図の道を描く行で「保存データ=必須」と出た)。
// 引数なしで、1文字の名前か 〜ctx に付いた物だけを外す。ASSET_CACHE.restore() や restore(値) は今までどおり数える
const CANVAS_RESTORE_RE = /\b(?:[a-z]|\w*[cC]tx)\.restore\(\s*\)/g;
const saveShapeLine = (line) => SAVE_SHAPE_LINE_RE.test(line.replace(CANVAS_RESTORE_RE, ''));
const RANK_LINE_RE = /\.rpc\(\s*['"`]|\.from\(\s*['"`][a-z_]+['"`]\s*\)\s*\.\s*(insert|upsert|update|delete)|\.(upsert|insert)\(\s*[\[{]|submit[A-Z]\w*(Score|Rank|Record|Result)\w*\s*[=(]/;
const FLAG_FILE = PARTS + '17-release-changelog-login-missions.jsx';
const FLAG_LINE_RE = /^\s*[A-Za-z]\w*:\s*true\s*,|_RELEASE\w*\s*=\s*true\b/;

function baseRef(arg) {
  const ref = arg === undefined
    ? git(['merge-base', 'HEAD', 'origin/main']).trim()
    : git(['rev-parse', '--verify', '--end-of-options', `${arg}^{commit}`]).trim();
  if (!ref) throw new Error('比較する版が見つかりません');
  return ref;
}

// tools/team/save-shape.js へ渡す、変更の前と後の中身と、行の番号つきの差
function savedShape(ref, names, files) {
  const mine = f => (f.startsWith(PARTS) && f.endsWith('.jsx')) || (f.startsWith(DATA) && f.endsWith('.js'));
  const changed = new Map(files.filter(mine).map(f => [f, { add: [], del: [] }]));
  if (!changed.size) return [];
  let cur = '', from = 0, to = 0;
  for (const l of git(['diff', '-U0', '--no-color', '--no-renames', ref, '--', ...changed.keys()]).split('\n')) {
    if (l.startsWith('--- a/') || l.startsWith('+++ b/')) { cur = l.slice(6); continue; }
    const h = /^@@ -(\d+)(?:,\d+)? \+(\d+)/.exec(l);
    if (h) { from = +h[1]; to = +h[2]; continue; }
    const row = changed.get(cur);
    if (row && l[0] === '+' && !l.startsWith('+++ ')) row.add.push([to++, l.slice(1)]);
    if (row && l[0] === '-' && !l.startsWith('--- ')) row.del.push([from++, l.slice(1)]);
  }
  const read = f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
  // まだ git に入れていない新しいファイル
  const tracked = new Set(git(['ls-files', '--', ...changed.keys()]).split('\n'));
  for (const [f, row] of changed) if (!tracked.has(f)) row.add = (read(f) || '').split('\n').map((l, i) => [i + 1, l]);
  const after = new Map(), before = new Map();
  for (const f of fs.readdirSync(path.join(ROOT, PARTS)).filter(n => n.endsWith('.jsx')).map(n => PARTS + n)) after.set(f, read(f));
  for (const f of changed.keys()) { const t = read(f); if (t !== null) after.set(f, t); }
  for (const [f, t] of after) if (!changed.has(f)) before.set(f, t);
  for (const f of changed.keys()) if (names.get(f) !== 'A' && git(['ls-tree', '--name-only', ref, '--', f]).trim()) before.set(f, git(['show', `${ref}:${f}`]));
  return require('./save-shape').shapeChanges({ before, after, changed });
}

function judge({ base } = {}) {
  const ref = baseRef(base);
  const names = new Map(); // file -> status
  for (const l of git(['diff', '--name-status', ref]).split('\n').filter(Boolean)) {
    const p = l.split('\t'); names.set(p[p.length - 1], p[0][0]);
  }
  for (const f of git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean)) names.set(f, 'A');
  // 配信時に初めて組み立てるデータも、以前と同じく保存・送信・公開の印を確認する。
  const site = require('../site-revision');
  const derived = site.differences(ref).filter(f=>require('../site-proof').generated(f));
  for (const f of derived) if (!names.has(f)) names.set(f,'M');
  const files = [...names.keys()].filter(f => !GENERATED.test(f));
  const save = [], rank = [], feature = [], edge = [], flagOff = [];
  let final = false;

  for (const f of files) {
    if (SAVE_FILES.includes(f)) save.push(`保存の土台を変えている: ${f}`);
    if (/^supabase\/migrations\//.test(f) || /^docs\/sql\//.test(f)) rank.push(`SQL(表・関数)を足している/変えている: ${f}`);
    else if (/^supabase\/functions\//.test(f)) edge.push(f);
    if (f.startsWith(PARTS) && f.endsWith('.jsx') && names.get(f) === 'A') { flagOff.push(`新しい部品を足している: ${f}`); final = true; }
  }

  // 差分の行(本体とデータだけ。増えた行・消えた行)
  const src = files.filter(f => (f.startsWith(PARTS) || f.startsWith(DATA)) && /\.(jsx|js)$/.test(f) && names.get(f) !== 'A');
  const added = [], removed = [];
  if (src.length) {
    let cur = '';
    for (const l of git(['diff', '-U0', ref, '--', ...src]).split('\n')) {
      if (l.startsWith('+++ ')) { cur = l.slice(6); continue; }
      if (l.startsWith('--- ') || l.startsWith('@@')) continue;
      if (l[0] === '+') added.push([cur, l.slice(1)]); else if (l[0] === '-') removed.push([cur, l.slice(1)]);
    }
  }
  for (const f of derived.filter(f=>f.startsWith(DATA) && f.endsWith('.js'))) {
    const lines = site.diffLines(ref,f);
    if (lines) {
      for (const l of lines) {
        if (l.startsWith('+++ ') || l.startsWith('--- ')) continue;
        if (l[0]==='+') added.push([f,l.slice(1)]);
        if (l[0]==='-') removed.push([f,l.slice(1)]);
      }
    } else {
      const before = site.revision(ref).get(f);
      const text = before || fs.readFileSync(path.join(ROOT,f));
      for (const l of text.toString().split('\n')) (before ? removed : added).push([f,l]);
    }
  }
  for (const f of files.filter(f => names.get(f) === 'A' && f.startsWith(PARTS) && f.endsWith('.jsx'))) {
    for (const line of fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')) added.push([f, line]);
  }

  // ① 保存データ
  const keysIn = (rows) => { const s = new Map(); for (const [f, line] of rows) for (const m of line.matchAll(KEY_RE)) if (!s.has(m[1])) s.set(m[1], f); return s; };
  const addedKeys = keysIn(added), removedKeys = keysIn(removed);
  const existsAt = (key, where) => !!git(['grep', '-l', '-F', key, ...(where ? [where] : []), '--', PARTS, DATA]).trim();
  for (const [key, f] of addedKeys) if (!existsAt(key, ref)) save.push(`新しい保存キー ${key}(${path.basename(f)})`);
  for (const [key, f] of removedKeys) if (!addedKeys.has(key) && !existsAt(key, '')) save.push(`★保存キー ${key} を使う行がすべて消えた(${path.basename(f)})。既存のキーは消さない決まり`);
  {
    const code = (line) => line.trim() && !/^\s*(\/\/|\*|\/\*)/.test(line);
    const shape = added.filter(([f, line]) => code(line) && (SAVE_SHAPE_FILE_RE.test(f) || saveShapeLine(line)) && !SAVE_FILES.includes(f));
    if (shape.length) save.push(`保存の形に項目を足している/変えている(既存のキーの値)${shape.length} 行(${[...new Set(shape.map(r => path.basename(r[0])))].slice(0, 4).join('・')})`);
  }
  // 行の書き方では見えない分: 保存の入り口からたどって、保存する物の形を決めている関数・項目の名簿の中が変わったか(2026-12-24)
  const shaped = savedShape(ref, names, files.filter(f => !derived.includes(f))); // 組み立てで作る物は、元のファイルの方で見る
  if (shaped.length) save.push(`保存する物の形を決めている所が変わった: ${shaped.slice(0, 4).map(x => `${x.name}(${path.basename(x.file)})`).join('・')}${shaped.length > 4 ? ` ほか ${shaped.length - 4}` : ''}`);
  for (const [f, line] of [...added, ...removed]) if (SAVE_LINE_RE.test(line)) { save.push(`保存を消す・移す行に触れている(${path.basename(f)}): ${cut(line.trim(), 70)}`); break; }

  // ② ランキング・Supabase
  const rk = [...added, ...removed].filter(([, line]) => RANK_LINE_RE.test(line));
  if (rk.length) rank.push(`ランキング・通信の送り方に触れている ${rk.length} 行(${[...new Set(rk.map(r => path.basename(r[0])))].slice(0, 3).join('・')})`);

  // ③ 新機能
  // 更新履歴を足しただけではミハリ不要(社長 2026-11-28「待ち多いよ」→ r1126-079 追記3)。見た目・文言の直しは部が検査を通して公開する
  // 値段(ビートPの曲の値段・ダイヤの品など)を足す・変えるのは課金に関わるので見る
  const price = [...added, ...removed].filter(([f, line]) => f.startsWith(PARTS) && !/^\s*(\/\/|\*|\/\*)/.test(line) && /_PRICES?\b|\bprice\s*:/.test(line));
  if (price.length) feature.push(`値段に触れている ${price.length} 行(${[...new Set(price.map(r => path.basename(r[0])))].slice(0, 3).join('・')})`);
  const fl = added.filter(([f, line]) => (f === FLAG_FILE && FLAG_LINE_RE.test(line)) || /_PUBLIC_RELEASE\w*\s*=\s*true\b/.test(line)
    // 新モンスター・特別編などの公開の印(FLORIEL_OPEN・XMAS_SPECIAL_OPEN の形)も、真にする行は本番に出す変更(2026-12-19 見落としていた)
    || /^\s*(const|let|var)\s+[A-Z][A-Z0-9_]*_OPEN\s*=\s*true\b/.test(line));
  if (fl.length) { feature.push(`公開の印を真にしている: ${cut(fl[0][1].trim(), 60)}`); final = true; }

  // Edge Function は、マージしても本番は変わらない(本番は配ったときの固定の版を読む)。確かめるのは配り直しのとき
  // 2026-12-05 r1205-049(社長の選択 A): 新機能は「公開の印を切ったまま」なら先にマージしてよい(本番の見た目・遊びは変わらない)。
  //   ミハリは main で確かめ、OK で印を入れる小さな PR を出す。前は新しい部品を足しただけの大きい PR がミハリ待ちで開いたまま、
  //   その間に main が進んで取り込み直しを繰り返した(#8865 は64分)。
  //   マージの前に必須(mergeNeed): 保存データ・ランキング・値段・公開の印を真にする(=本番に出す)変更
  //   先にマージ可(postNeed): 新しい部品を足しただけ(印は切ったまま)。印を真にする行が同じ PR にあれば、上のマージの前に必須になる
  // ④ 公開中のサクセスの試合と、ビートクエストが共用する舞台の部品(2026-12-26 窓口の決め)。技のデータ(bout-moves)は知らせるだけ
  const stage = files.filter(f => STAGE_PART_RE.test(f));
  const mergeNeed = save.length + rank.length + feature.length + stage.length > 0;
  const postNeed = !mergeNeed && flagOff.length > 0;
  const need = mergeNeed || postNeed || edge.length > 0;
  // 確認のモデル(docs/rules/MODEL_ROUTING.md): 新しい画面・公開の印 → 要所のモデルで最終確認 / 保存・ランキング → 設計のモデル / ほか → 検査のモデル
  const model = !need ? '' : final ? 'claude-opus-5-6' : (save.length || rank.length || edge.length) ? 'claude-opus-5-6' : 'claude-sonnet-5-6';
  if (mergeNeed) { feature.push(...flagOff); flagOff.length = 0; } // マージの前に見るなら、足した部品も一緒に見る
  return { need, mergeNeed, postNeed, save, rank, feature, stage, flagOff, edge, final, model, look: files.filter(f => LOOK_FILE_RE.test(f)), shared: files.filter(f => SHARED_STAGE_RE.test(f)), files: files.length, base: ref };
}

// 見た目に関わるファイル。本当に変わったかは作り手が前後を見て決める(2026-12-22 r1222-008 社長「全部見る」)
const LOOK_FILE_RE = /^monster-hero\/(src\/parts\/.*\.jsx|images\/.*\.(png|jpe?g|webp|svg|gif))$|^index\.html$|^tools\/(site-source\.html|build-tailwind\.js|theme\/.*\.js)$|^monster-hero\/data\/(help|changelog|assistants)\.js$/i;
function lookLine(r) {
  if (!r.look || !r.look.length) return '見た目: 関わるファイルに触れていない(写真は要らない)';
  return `見た目: 関わるファイルに触れている(${r.look.slice(0, 3).map(f => path.basename(f)).join('・')}${r.look.length > 3 ? ` ほか ${r.look.length - 3}` : ''})。画面の見た目や文が変わるなら、小さい直しでも、マージの前に前後の写真を窓口へ送り社長の OK をもらう。変わらないなら PR にそう書いて待たない(docs/rules/REVIEW_GATE.md)`;
}

// 公開中のサクセスの試合と、公開前のビートクエストの両方が使う舞台のファイル(2026-12-26)。どれに触れても知らせ、舞台の部品はミハリも「マージの前に必須」。
// ビートクエストの直しのつもりで #10929 が触り、公開中のサクセスにも出る事が gate の出力から分からなかった
const STAGE_PART_RE = /^monster-hero\/src\/parts\/56-monsuc-(boutfx-[\w-]+|bout-se)\.jsx$/;
const SHARED_STAGE_RE = /^monster-hero\/(src\/parts\/56-monsuc-(boutfx-[\w-]+|bout-se)\.jsx|data\/bout-moves\/(?!beat-quest-)[\w-]+\.js)$/;
function sharedLine(r) {
  const s = r.shared || [];
  return s.length ? `知らせ: 公開中のサクセスの試合にも出るファイルを触っている(${s.slice(0, 3).map(f => path.basename(f)).join('・')}${s.length > 3 ? ` ほか ${s.length - 3}` : ''})。ビートクエストと共用なので、サクセスの試合も前後を見て、変わらない・変わるを PR に書く` : '';
}

const format = (r) => [needText(r), sharedLine(r)].filter(Boolean).join('\n');
function needText(r) {
  if (!r.files) return 'ミハリ確認: 変更がありません';
  if (!r.need) return `ミハリ確認: 要らない(保存データ・ランキング・新機能・共用の舞台の部品に触れていない ${r.files} ファイル)。run-checks.js --changed が通れば、ミハリを待たずに公開してよい`;
  const head = r.mergeNeed ? 'ミハリ確認: 要る(マージの前に必須: 保存データ・ランキング・値段・公開の印・サクセスと共用の舞台。窓口へ知らせる。docs/rules/REVIEW_GATE.md)'
    : r.postNeed ? 'ミハリ確認: 要る(印を切って先にマージ可: 公開の印を切ったまま=本番の見た目・遊びが変わらないならマージしてよい。マージ後に窓口へ知らせ、ミハリが main で確かめ、OK で印を入れる小さな PR を出す。docs/rules/REVIEW_GATE.md)'
      : 'ミハリ確認: 要る(配り直しのとき。マージは進めてよい。docs/rules/REVIEW_GATE.md)';
  const L = [head];
  for (const x of r.save) L.push(`  ・保存データ: ${x}`);
  for (const x of r.rank) L.push(`  ・ランキング/Supabase: ${x}`);
  for (const x of r.feature) L.push(`  ・新機能: ${x}`);
  if (r.stage && r.stage.length) L.push(`  ・サクセスと共用の舞台: ${r.stage.map(f => path.basename(f)).join('・')}`);
  for (const x of r.flagOff || []) L.push(`  ・新機能(印を切ったまま): ${x}`);
  if (r.edge.length) L.push(`  ・Edge Function: ${r.edge.map(f => f.replace('supabase/functions/', '')).join('・')}(マージでは本番は変わらない。main に入ったら窓口へ配り直しを頼み、配ったあとに本番で確かめる)`);
  L.push(`  確認のモデル: ${r.model}${r.final ? '(新機能の公開前の最終確認・1回)' : ''}`);
  return L.join('\n');
}

function main() {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--base');
  let r;
  try {
    if (i >= 0 && !argv[i + 1]) throw new Error('--base に比較する版を指定してください');
    r = judge({ base: i >= 0 ? argv[i + 1] : undefined });
  } catch (e) {
    console.error(`ミハリ確認: 判定できませんでした(${e.message})。「要る」として窓口へ`);
    process.exitCode = 1;
    return;
  }
  console.log(argv.includes('--json') ? JSON.stringify(r, null, 1) : format(r));
  if (!argv.includes('--json')) { if (r.files) console.log(lookLine(r)); const c = compareLine(); if (c) console.log(c); }
}

// 撮り比べ(主な画面を main と枝で撮って比べる。tools/browser/visual-compare-check.js)の前の結果を1行で出す。ここでは撮らない
function compareLine() {
  try {
    const { execFileSync } = require('child_process');
    return execFileSync(process.execPath, [path.join(__dirname, '..', 'browser', 'visual-compare-check.js'), '--status'], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop();
  } catch (e) { return ''; }
}

if (require.main === module) main();
module.exports = { judge, format, compareLine, lookLine, LOOK_FILE_RE, SHARED_STAGE_RE, STAGE_PART_RE, saveShapeLine };
