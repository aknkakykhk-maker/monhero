#!/usr/bin/env node
// 本体の切れ端(monster-hero/game/*.js)を、別々の <script> として順に動かしても、1本の本体と同じに動くかを見る(2026-12-12 r1211-031 続き)。
//
//   node tools/game-chunks-order-check.js [--list]
//
// 1本のファイルなら、関数の宣言(function f(){})と var はファイルの頭へ持ち上がるので、前の方の外側のコードから後ろの関数を呼べる。
// 別々の <script> にすると、まだ読んでいない切れ端の関数は無い(ReferenceError / typeof が 'undefined')。
// そこで「ある切れ端の外側で、その場で動くコード(関数の中身は除く)」が、後ろの切れ端で function/var/class で宣言された名前を使っていないかを調べる。
// let/const の名前は、1本のファイルでも宣言より前に触れば止まる(TDZ)ので、ここでは見ない。
const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');
const ROOT = path.resolve(__dirname, '..');
const GAME = path.join(ROOT, 'monster-hero');

const index = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
const m = index.match(/^var GAME_CHUNKS = (.*);$/m);
const chunks = m ? JSON.parse(m[1]) : [];
if (!chunks.length) { console.log('NG: GAME_CHUNKS がありません'); process.exit(1); }

const FN = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'ClassMethod', 'ClassPrivateMethod', 'ObjectMethod']);
// その場で動くコードの中で使っている名前(関数の中身には入らない)
function eagerRefs(node, out) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const n of node) eagerRefs(n, out); return; }
  if (FN.has(node.type)) return;
  if (node.type === 'Identifier') { out.add(node.name); return; }
  for (const k of Object.keys(node)) {
    if (k === 'loc' || k === 'start' || k === 'end' || k === 'extra' || k === 'leadingComments' || k === 'trailingComments') continue;
    const v = node[k];
    // オブジェクトのキー・メンバーの名前(a.b の b)は名前の参照ではない
    if (node.type === 'MemberExpression' && k === 'property' && !node.computed) continue;
    if ((node.type === 'ObjectProperty' || node.type === 'ClassProperty') && k === 'key' && !node.computed) continue;
    if (v && typeof v === 'object') eagerRefs(v, out);
  }
}
// 外側の文から: 持ち上がる宣言(function / var)と class、その場で動くコードの参照
function scan(code) {
  const ast = parser.parse(code, { sourceType: 'script', attachComment: false });
  const hoisted = new Set(), refs = new Set();
  for (const st of ast.program.body) {
    if (st.type === 'FunctionDeclaration' && st.id) { hoisted.add(st.id.name); continue; }
    if (st.type === 'ClassDeclaration' && st.id) { hoisted.add(st.id.name); if (st.superClass) eagerRefs(st.superClass, refs); for (const b of st.body.body) if (b.static && b.value) eagerRefs(b.value, refs); continue; }
    if (st.type === 'VariableDeclaration') {
      if (st.kind === 'var') for (const d of st.declarations) if (d.id.type === 'Identifier') hoisted.add(d.id.name);
      for (const d of st.declarations) eagerRefs(d.init, refs);
      continue;
    }
    eagerRefs(st, refs);
  }
  return { hoisted, refs };
}

const scans = chunks.map(([rel]) => scan(fs.readFileSync(path.join(GAME, rel), 'utf8')));
const later = new Map(); // 名前 → 宣言している切れ端の番号(いちばん前)
scans.forEach((s, i) => { for (const n of s.hoisted) if (!later.has(n)) later.set(n, i); });
const bad = [];
scans.forEach((s, i) => { for (const n of s.refs) { const j = later.get(n); if (j != null && j > i) bad.push({ use: chunks[i][0], name: n, decl: chunks[j][0] }); } });
if (process.argv.includes('--list')) for (const b of bad) console.log(`${b.use} が ${b.name}(${b.decl} で宣言)を先に使う`);
console.log(bad.length ? `NG: 前の切れ端が、後ろの切れ端の関数・var を先に使っている所が ${bad.length} か所(--list で一覧)` : `OK: 切れ端 ${chunks.length} 個を順に別々に動かしても、後ろの宣言を先に使う所は無い`);
process.exit(bad.length ? 1 : 0);
