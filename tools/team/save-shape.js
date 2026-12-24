// 「保存する物の形」を決めている関数に、変更が当たっているかを見る(gate の「保存データ」の見分け。2026-12-24)。
//
// 行の書き方(raw.〜 を読む、など)だけで見ていると、別の書き方で項目を1つ足した変更を見落とす。そこで、
//   ① 保存を読む・書く関数(storeGet・storeSet・localStorage など)を入り口にして
//   ② そこから名前で呼ばれている物のうち、保存値を整える関数と、保存する項目の名簿(〜ForSave・normalize〜・〜State(raw)・〜_KEYS など)をたどり
//   ③ その中のコードの行が、足された・消された・変わったかを見る
// 注釈だけの変更は数えない。読むだけで、保存データにも通信にも触れない。
'use strict';
const { declsOf } = require('../browser/scene-parts');

const IO_RE = /\bstore(?:Get|Set)\s*\(|\blocalStorage\.(?:get|set)Item\s*\(|\b\w*(?:StrictGet|StrictSet|StorePut|StoreRead)\s*\(/;
const SHAPE_NAME_RE = /ForSave$|^normalize[A-Z]|Normali[sz]ed?|Norm$|^restore[A-Z]|Restore$|(?:_KEYS|_FIELDS)$|(?:Saved?|Record)State$/;
// 引数の名前で、保存から読んだままの値を受け取る関数と分かる物。const f = (raw) => … / function f(saved, …)
const RAW_ARG_RE = /^(?:async\s+)?(?:function\s+[\w$]+\s*\(|const\s+[\w$]+\s*=\s*(?:async\s*)?\(?)\s*(?:raw|saved|stored|persisted)\w*\s*(?:[,)=]|=>)/;
const HOPS = 4;
const isShape = (d) => SHAPE_NAME_RE.test(d.name) || RAW_ARG_RE.test(d.text);
const isCode = (line) => !!line.trim() && !/^\s*(?:\/\/|\*|\/\*)/.test(line);
const strip = (line) => line.replace(/\s\/\/.*$/, '').replace(/\/\*.*?\*\//g, '').trim();

// 保存の入り口からたどれる、形を決める関数・名簿
function shapeDecls(files) {
  const decls = [...files].flatMap(([f, text]) => declsOf(f, text)), byName = new Map();
  for (const d of decls) { if (!byName.has(d.name)) byName.set(d.name, []); byName.get(d.name).push(d); }
  const seen = new Set(), out = new Set();
  let edge = decls.filter((d) => IO_RE.test(d.text));
  for (let i = 0; i < HOPS && edge.length; i++) {
    const next = [];
    for (const d of edge) for (const w of d.words) for (const t of byName.get(w) || []) {
      if (seen.has(t) || !isShape(t)) continue;
      seen.add(t); out.add(t); next.push(t);
    }
    edge = next;
  }
  return out;
}
// storeSet( … ) のように、何行にもわたって書く値の範囲(行の番号)
function writeSpans(text) {
  const out = [], starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  const lineAt = (pos) => { let a = 0, b = starts.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (starts[m] <= pos) a = m; else b = m - 1; } return a + 1; };
  for (const m of text.matchAll(/\bstoreSet\s*\(|\blocalStorage\.setItem\s*\(/g)) {
    let depth = 0, i = m.index + m[0].length - 1;
    for (; i < text.length && i < m.index + 6000; i++) { if (text[i] === '(') depth++; else if (text[i] === ')' && !--depth) break; }
    out.push([lineAt(m.index), lineAt(i)]);
  }
  return out;
}

// before・after: ファイル → 中身(部品とデータの全部) / changed: ファイル → { add: [[行, 中身]], del: [[行, 中身]] }
function shapeChanges({ before, after, changed }) {
  const hits = new Map();
  const same = (rows, others) => { const pool = others.map(([, l]) => strip(l)); return rows.filter(([, l]) => { const k = pool.indexOf(strip(l)); if (k < 0) return true; pool.splice(k, 1); return false; }); };
  for (const [files, side, other] of [[after, 'add', 'del'], [before, 'del', 'add']]) {
    const decls = [...shapeDecls(files)];
    for (const [f, rows] of changed) {
      // 場所を移しただけ・字下げ・行末の注釈だけの違いは数えない
      const code = same((rows[side] || []).filter(([, l]) => isCode(l) && strip(l)), rows[other] || []);
      if (!code.length || !files.has(f)) continue;
      const spans = writeSpans(files.get(f)), mine = decls.filter((d) => d.file === f);
      for (const [n] of code) {
        const d = mine.find((x) => n >= x.from && n <= x.to);
        const name = d ? d.name : spans.some(([a, b]) => n >= a && n <= b) ? '保存に書く値' : '';
        if (name) hits.set(`${f} ${name}`, { file: f, name });
      }
    }
  }
  return [...hits.values()];
}
module.exports = { shapeChanges, shapeDecls, writeSpans };
