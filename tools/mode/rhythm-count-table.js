// 譜面の正本には書かない。画像の版を打ち終えたあと、HTML の中に件数だけを置く。
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');
const dir = path.resolve(__dirname, '../../monster-hero');
const marker = '<script id="mh-rhythm-counts">';
const block = /<script id="mh-rhythm-counts">[\s\S]*?<\/script>/g;
const anchor = /<script src="data\/rhythm-list\.js\?v=([0-9a-f]{12})"[^>]*><\/script>/g;

// 版の入れ替わり中に同じ URL で別の中身が返っても、混在に気付けるようにする。
// 長さ・呼び出しの数の目安・表の件数を比較。正確な件数はビルド時に実体で検査する。
function fingerprint(rows) {
  const mul = Math.imul;
  let h = 0;
  for (let i = 0; i < rows.length; i += 2) {
    const source = Function.prototype.toString.call(rows[i].build);
    h = mul(h ^ rows[i + 1], 16777619);
    h = mul(h ^ source.length, 16777619);
    h = mul(h ^ (source.match(/\(/g) || []).length, 16777619);
  }
  return h;
}

// classic script の直前のファイルだけが対象。全件を確認するまで何も書かない。
function prime(rows, url, hash, sign) {
  const previous = document.currentScript && document.currentScript.previousElementSibling;
  if (!previous || previous.getAttribute('src') !== url) return;
  for (let i = 0; i < rows.length; i += 2) {
    const z = rows[i], n = rows[i + 1];
    if (!z || !z.__mhLazyNotes || z.count !== -1 || z.list !== null || z.countOf !== null ||
        !Number.isSafeInteger(n) || n < 0 || !Object.getOwnPropertyDescriptor(z, 'count')?.writable) return;
  }
  if (sign(rows) !== hash) return;
  for (let i = 0; i < rows.length; i += 2) rows[i].count = rows[i + 1];
}

function collect(source) {
  // 名前のある元譜面だけが対象。加工後の mhLazyDerived と例外の即時展開譜面は従来通り。
  const names = Array.from(source.matchAll(/^const\s+([A-Za-z_$][\w$]*)\s*=\s*mhLazyNotes\s*\(/gm), m => m[1]);
  const calls = source.split('\n').filter(line => !/^\s*\/\//.test(line)).join('\n').match(/\bmhLazyNotes\s*\(/g) || [];
  if (!names.length || names.length !== calls.length || new Set(names).size !== names.length)
    throw new Error('mhLazyNotes の宣言形式を確認してください');
  const ctx = vm.createContext({});
  new vm.Script(source, { filename: 'rhythm-mode.js' }).runInContext(ctx);
  const defs = vm.runInContext('[' + names.join(',') + ']', ctx);
  const rows = [], fields = [];
  const getCount = vm.runInContext('mhLazyNotesCount', ctx);
  for (const [i, z] of defs.entries()) {
    const name = names[i];
    if (!z.__mhLazyNotes || z.countOf !== null) throw new Error(name + ' は元譜面ではありません');
    const notes = z.build(...z.parts);
    if (!Array.isArray(notes)) throw new Error(name + ' のノーツが配列ではありません');
    const count = notes.length;
    // 正本の数え方と実体が違うときは公開を止める。計測用の参照はこの VM の中だけ。
    const old = z.count;
    if (getCount(z) !== count) throw new Error(name + ' の件数が違います');
    if (old !== -1) continue;
    fields.push(name, String(count));
    rows.push(z, count);
  }
  return { fields, total: names.length, hash: fingerprint(rows) };
}

function scriptFor(table, key) {
  // 変数名と整数だけを埋め込む。未定義の名前や未対応環境では既存の遅延計算へ戻る。
  return 'try{(' + prime.toString() + ')([' + table.fields.join(',') +
    '],"data/rhythm-list.js?v=' + key + '",' + table.hash + ',' + fingerprint.toString() +
    ')}catch(e){/* 件数の先読みは任意 */}';
}

// 全曲版の実体との一致を検査した上で、一覧側の読み込み関数にも同じ件数を結びつける。
function forList(table, list) {
  const ctx = vm.createContext({});
  new vm.Script(list, {filename:'rhythm-list.js'}).runInContext(ctx);
  const rows = vm.runInContext('['+table.fields.join(',')+']',ctx);
  for (let i=0;i<rows.length;i+=2) {
    if (rows[i].build.partName !== table.fields[i]) throw Error('件数表の譜面が違います '+table.fields[i]);
  }
  return {...table,hash:fingerprint(rows)};
}
function render(html, source, list = fs.readFileSync(path.join(dir, 'data/rhythm-list.js'),'utf8')) {
  const key = crypto.createHash('sha256').update(list).digest('hex').slice(0, 12);
  const matches = [...html.matchAll(anchor)];
  if (matches.length !== 1 || matches[0][1] !== key) throw new Error('rhythm-list.js の参照先・版が不一致です');
  const at = matches[0].index + matches[0][0].length;
  const slots = [...html.matchAll(block)];
  if (slots.length > 1 || html.split(marker).length - 1 !== slots.length ||
      (slots.length && slots[0].index !== at + 1)) throw new Error('件数表の位置・数が不正です');
  const code = scriptFor(forList(collect(source),list), key);
  const end = slots.length ? slots[0].index + slots[0][0].length : at;
  return html.slice(0, at) + '\n' + marker + code + '</script>' + html.slice(end);
}
function checkTable(html, source) {
  if (html !== render(html, source)) throw new Error('譜面件数表が古いか欠落しています。node tools/build.js で更新してください');
}
function run({ check = false } = {}) {
  const file = path.join(dir, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  const source = fs.readFileSync(path.join(dir, 'data/rhythm-mode.js'), 'utf8');
  if (check) return checkTable(html, source);
  const next = render(html, source);
  if (next !== html) fs.writeFileSync(file, next);
}
module.exports = { collect, scriptFor, render, checkTable, run };
if (require.main === module) run({ check: true });
