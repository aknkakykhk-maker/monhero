// 本体(game-system.compiled.js)を、部品(parts)の境目で切れ端に分ける(2026-12-11 r1211-031 社長「モンヒロの起動相変わらず遅い」・開発部クラフト)。
//
//   node tools/game-chunks.js           … 切れ端を monster-hero/game/ に書き、index.html の GAME_CHUNKS を打つ(ふつうは build.js が呼ぶ)
//   node tools/game-chunks.js --check   … 切れ端をつなぐと本体とバイト単位で同じか・GAME_CHUNKS と合っているかだけ見る
//
// 【なぜ】
// 公開のたびに本体(約16MB)の版が変わり、遊ぶ人は丸ごと取り直していた(39回の公開のうち25回)。1回の公開で変わる部品は
// たいてい数個なので、部品ごとの切れ端にして版(中身のハッシュ)を付ければ、変わった切れ端だけを取り直せばよい。
//
// 【決めごと】
// ・切れ端をこの順につなぐと、game-system.compiled.js と1バイトも違わない(--check が見張る)。つないだ1本を <script> で動かすので、
//   動きは今までの本体とまったく同じ(index.html が Blob にまとめて読む。読めないときは今までどおり本体を丸ごと読む)
// ・切るのは「いちばん外側の文」の境目だけ。変換(JSX→JS)は外側の文の数と順を変えない(先頭に足す補助の関数を除く)ので、
//   元(game-system.jsx)の部品の目印の位置で、変換後の同じ番目の文の頭で切る。目印が文の途中にあるときは、その境目では切らない
// ・隣り合う部品をおよそ TARGET ずつにまとめる。大きい部品(BIG 以上)の前では必ず切る(部品が伸び縮みしても、切れ目のずれが近くで止まる)
// ・名前は「game/<まとまりの最初の部品>.js」、版は中身のハッシュ。古い切れ端のファイルは消す
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { REPO_ROOT, GAME_SYSTEM, readPartsManifest } = require('./harness');

const GAME_DIR = path.join(REPO_ROOT, 'monster-hero');
const COMPILED = path.join(GAME_DIR, 'game-system.compiled.js');
const OUT_DIR = path.join(GAME_DIR, 'game');
const INDEX = path.join(GAME_DIR, 'index.html');
const DECL = /^var GAME_CHUNKS = .*;$/m;
const TARGET = 256 * 1024;
const BIG = 128 * 1024;
const PART_MARK = /^\/\/ ---- part: (.+?) ----$/gm;

const hash12 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);

// いちばん外側の文の頭の位置(UTF-16 の位置)
function topStarts(code, jsx) {
  const parser = require('@babel/parser');
  const ast = parser.parse(code, { sourceType: 'script', plugins: jsx ? ['jsx'] : [], attachComment: false, ranges: false, tokens: false });
  return ast.program.body.map((s) => s.start);
}

function planChunks() {
  const src = fs.readFileSync(GAME_SYSTEM, 'utf8');
  const compiled = fs.readFileSync(COMPILED, 'utf8');
  // 本体の頭の説明(// ===== … =====)は最初の切れ端に入れる
  const hm = compiled.match(/^(?:\/\/[^\n]*\n)+/);
  const headLen = hm ? hm[0].length : 0;
  const inStarts = topStarts(src, true);
  const outStarts = topStarts(compiled, false);
  const helpers = outStarts.length - inStarts.length;
  if (helpers < 0 || helpers > 20) throw new Error(`変換の前後で外側の文の数が合いません(前 ${inStarts.length} / 後 ${outStarts.length})`);
  // 部品の目印 → その後ろで最初に始まる外側の文の番目(目印が文の途中ならその境目は使わない)
  const names = readPartsManifest();
  const marks = [...src.matchAll(PART_MARK)].map((m) => ({ name: m[1], at: m.index }));
  if (marks.length !== names.length) throw new Error(`部品の目印の数(${marks.length})が parts.json(${names.length})と合いません`);
  const sizes = names.map((n) => fs.statSync(path.join(GAME_DIR, 'src', 'parts', n)).size);
  let k = 0; const firstStmt = [];
  for (const m of marks) {
    while (k < inStarts.length && inStarts[k] < m.at) k++;
    firstStmt.push(k);
  }
  // 目印から「目印の後ろで最初に始まる外側の文」の頭までが、空白と注釈だけなら境目として使う。
  //   目印が文の途中(関数の中など)にあれば、そのあいだにコードがあるので使わない
  const clean = marks.map((m, i) => {
    if (i === 0) return true;
    const s = inStarts[firstStmt[i]];
    if (s == null) return false;
    const between = src.slice(m.at, s);
    // 目印から次の文の頭までに、コード(注釈・空白以外)が無いこと
    const stripped = between.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').trim();
    return !stripped;
  });
  // まとまりに分ける
  const groups = []; let cur = null;
  marks.forEach((m, i) => {
    const big = sizes[i] >= BIG;
    const cut = i === 0 || (clean[i] && (big || cur.bytes >= TARGET || (cur.big)));
    if (cut) { cur = { first: i, name: names[i], bytes: 0, big }; groups.push(cur); }
    cur.bytes += sizes[i];
  });
  // 変換後の切れ目(文の番目 → 位置)
  const cuts = groups.map((g) => (g.first === 0 ? 0 : outStarts[firstStmt[g.first] + helpers]));
  const pieces = groups.map((g, i) => ({ name: g.name, text: compiled.slice(cuts[i], i + 1 < cuts.length ? cuts[i + 1] : compiled.length) }));
  if (pieces.map((p) => p.text).join('') !== compiled) throw new Error('切れ端をつないでも本体と同じになりません');
  return { pieces, headLen };
}

function chunkFile(name) { return 'game/' + name.replace(/\.jsx$/, '') + '.js'; }

function writeChunks() {
  const { pieces } = planChunks();
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const list = [];
  const keep = new Set();
  for (const p of pieces) {
    const rel = chunkFile(p.name);
    const buf = Buffer.from(p.text, 'utf8');
    const full = path.join(GAME_DIR, rel);
    if (!fs.existsSync(full) || !fs.readFileSync(full).equals(buf)) fs.writeFileSync(full, buf);
    keep.add(path.basename(rel));
    list.push([rel, hash12(buf), buf.length]);
  }
  let removed = 0;
  for (const f of fs.readdirSync(OUT_DIR)) if (!keep.has(f)) { fs.unlinkSync(path.join(OUT_DIR, f)); removed++; }
  const index = fs.readFileSync(INDEX, 'utf8');
  if (!DECL.test(index)) throw new Error('index.html に GAME_CHUNKS の宣言が見つかりません');
  const next = index.replace(DECL, () => `var GAME_CHUNKS = ${JSON.stringify(list)};`);
  if (next !== index) fs.writeFileSync(INDEX, next);
  return { count: list.length, removed, bytes: list.reduce((a, c) => a + c[2], 0) };
}

function checkChunks() {
  const index = fs.readFileSync(INDEX, 'utf8');
  const m = index.match(DECL);
  if (!m) return { ok: false, reason: 'index.html に GAME_CHUNKS の宣言がありません' };
  let list;
  try { list = JSON.parse(m[0].replace(/^var GAME_CHUNKS = /, '').replace(/;$/, '')); } catch (e) { return { ok: false, reason: 'GAME_CHUNKS が読めません' }; }
  if (!Array.isArray(list) || !list.length) return { ok: false, reason: 'GAME_CHUNKS が空です' };
  const bufs = [];
  for (const [rel, v, size] of list) {
    const full = path.join(GAME_DIR, rel);
    if (!fs.existsSync(full)) return { ok: false, reason: `切れ端がありません: ${rel}` };
    const buf = fs.readFileSync(full);
    if (hash12(buf) !== v || buf.length !== size) return { ok: false, reason: `切れ端の版・大きさが GAME_CHUNKS と合いません: ${rel}` };
    bufs.push(buf);
  }
  if (!Buffer.concat(bufs).equals(fs.readFileSync(COMPILED))) return { ok: false, reason: '切れ端をつないだものが game-system.compiled.js と同じではありません' };
  return { ok: true, count: list.length };
}

module.exports = { planChunks, writeChunks, checkChunks };

if (require.main === module) {
  if (process.argv.includes('--check')) {
    const r = checkChunks();
    console.log(r.ok ? `OK: 本体の切れ端 ${r.count} 個をつなぐと本体と同じ` : `NG: ${r.reason}。node tools/build.js を実行してください`);
    process.exit(r.ok ? 0 : 1);
  }
  const r = writeChunks();
  console.log(`本体の切れ端: ${r.count} 個(${(r.bytes / 1e6).toFixed(1)}MB)を書きました${r.removed ? `・古い切れ端 ${r.removed} 個を消しました` : ''}`);
}
