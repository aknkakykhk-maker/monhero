// 直した行が指す名前を調べる。削った側も当時のソースで調べ、前の名前を見ている検査も拾う。
// ゲームを実行しない。読めない差分・構文エラーでは呼び出し側が絞り込みをやめる。
'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
const { parse } = require('@babel/parser');
const { VISITOR_KEYS } = require('@babel/types');

const SOURCE = /^monster-hero\/(?:src\/parts\/[^/]+\.jsx|data\/.+\.js)$/;
const SOUND = /\.(mp3|m4a|ogg|wav|aac)$/i;
const IMAGE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
function words(text) {
  const ids = text.match(/[a-zA-Z_$][\w$]*(?:-[\w$]+)*\.(?:mp3|m4a|ogg|wav|aac|png|webp|jpeg|jpg|svg|gif|avif)\b|[a-zA-Z_$][\w$]*(?:-[\w$]+)*/g) || [];
  // ボタン名で押す検査もある。表示名を変えた行は、変更前後の短い文言も名前として扱う。
  for (const m of text.matchAll(/['"「]([^'"「」\n]{2,32})['"」]/g)) if (/[ぁ-んァ-ヶ一-龠]/.test(m[1])) ids.push(m[1]);
  return ids;
}

// git diff -U0 の行番号を、前と後で混ぜない。差分の本文は結果に出さない。
function changes(patch) {
  const out = new Map();
  let file, hunk;
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) { file = null; hunk = null; continue; }
    if (!hunk && /^(--- a|\+\+\+ b)\//.test(line)) { file = line.slice(6); continue; }
    const m = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (m) {
      if (!file) throw Error('差分のファイル名が不明');
      if (!out.has(file)) out.set(file, []);
      hunk = [{ line: +m[1], lines: [] }, { line: +m[3], lines: [] }];
      out.get(file).push(hunk);
    } else if (hunk && /^[+-]/.test(line)) {
      hunk[line[0] === '-' ? 0 : 1].lines.push(line.slice(1));
    }
  }
  return out;
}

// 名前を持つ関数・部品と表の範囲。字下げや「直前にある別の関数」を手がかりにしない。
function spans(source) {
  const tree = parse(source, { sourceType: 'unambiguous', plugins: ['jsx'], allowReturnOutsideFunction: true });
  const out = [];
  function visit(n) {
    if (!n) return;
    const name = n.id?.name || (n.type === 'ObjectMethod' && n.key.name);
    if (name) {
      const value = n.init || n;
      const inner = value.type === 'CallExpression' ? value.arguments[0] : value;
      const table = inner && ['ObjectExpression', 'ArrayExpression'].includes(inner.type);
      if (table || /Function|Method|Class/.test(value.type) || /^[A-Z]/.test(name)) {
        out.push({ name, table, start: n.loc.start.line, end: n.loc.end.line });
      }
    }
    for (const key of VISITOR_KEYS[n.type] || []) {
      const sub = n[key];
      if (Array.isArray(sub)) sub.forEach(visit);
      else visit(sub);
    }
  }
  visit(tree.program);
  return out;
}

function rowNames(line) {
  const out = [];
  // 曲の一覧の id、音源と印の対、章番号と曲の対応など。表示文・他の列名は含めない。
  const key = /^\s*['"]?([\w./-]+)['"]?\s*:/.exec(line);
  if (key && !/^\d+$/.test(key[1])) out.push(path.basename(key[1]));
  for (const m of line.matchAll(/['"]([\w./-]+)['"]/g)) {
    if (/\.\w{2,5}$/.test(m[1]) || /[_-]/.test(m[1]) || /\bid['"]?\s*:\s*$/i.test(line.slice(0, m.index))) {
      out.push(path.basename(m[1]));
    }
  }
  return out;
}

function signals(files, diff, getSpans) {
  const names = new Set(), rows = new Set();
  let sound = false, audioOnly = true;
  for (const file of files) {
    if (file.startsWith('docs/') || file.startsWith('tools/art-sources/') || (file.endsWith('-check.js') && file.startsWith('tools/'))) continue;
    if (SOUND.test(file)) { names.add(path.basename(file)); sound = true; continue; }
    if (!SOURCE.test(file)) { audioOnly = false; continue; }
    const hunks = diff.get(file);
    if (!hunks?.length) throw Error('変更行が不明 ' + file);
    for (const pair of hunks) {
      for (const [side, { line, lines }] of pair.entries()) {
        if (!lines.length) continue;
        const enclosing = getSpans(file, side).filter(s => s.start < line + lines.length && s.end >= line);
        const table = enclosing.filter(s => s.table && s.start < line && s.end > line).at(-1);
        if (table && pair.every(p => p.lines.length <= 1) && /^\s*(?:\{|\[|['"]?[\w./-]+['"]?\s*:)/.test(lines[0])) {
          rows.add(table.name);
          names.add(table.name);
          const ids = rowNames(lines[0]);
          for (const id of ids) names.add(id);
          if (!/audio|bgm|sound|music|song/i.test(table.name) && !ids.some(id => SOUND.test(id))) audioOnly = false;
        } else {
          audioOnly = false;
          for (const s of enclosing) names.add(s.name);
          for (const word of words(lines.join('\n'))) names.add(word);
        }
      }
    }
  }
  return { names, rows, sound, audioOnly: audioOnly && sound, image: files.some(f => IMAGE.test(f)) };
}

// 今回のPRと過去のPRの双方で、指定した2つの版だけを読む。
function readSignals(repo, base, head, files) {
  const git = (...args) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  const source = files.filter(f => SOURCE.test(f));
  const patch = source.length ? git('diff', '--no-ext-diff', '--no-textconv', '--no-color', '--no-renames', '-U0', base, head, '--', ...source) : '';
  const cache = new Map();
  return signals(files, changes(patch), (file, side) => {
    const ref = side ? head : base;
    const key = ref + ':' + file;
    if (!cache.has(key)) cache.set(key, spans(git('show', key)));
    return cache.get(key);
  });
}

module.exports = { changes, spans, words, signals, readSignals };
