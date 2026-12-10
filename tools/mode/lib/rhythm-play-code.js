// 演奏画面のファイル(D/rhythm-mode.js・P/28・29・30・33-rhythm-*.jsx)の変更が「データだけ」か「プログラムも」かを見分ける。
// tools/mode/rhythm-perf-gate.js(ship が使う playChanges)から使う(2026-12-06)。
//
// 【なぜあるか】(2026-12-06 社長「最近検査にめちゃくちゃ時間掛かってるけど全部必要なやつ？」→「3つとも頼む」)
//   ココ☆ナツのレーン値だけの直し(譜面データ)で、演奏の重さの比べ(1時間)が回って待たされた。
//   重さの比べが見張るのは演奏画面のプログラム(演奏の部品・描き方・判定・演出)。譜面・曲の表・台詞だけの変更では回さない。
//
// 【見分け方】ファイルを構文解析し、最上位の文を1つずつ次のどちらかに分ける。2つの版で「プログラム」の文だけを並べて比べ、
//   1文字でも違えば(文が増えた・減ったも)プログラムの変更とする。コメントと空白だけの違いは数えない。
//   ・プログラム … 関数を作る文(その場で呼ぶ譜面の組み立て `((t,h,f,s)=>[...])(mhTap,…)` と、使うときに組み立てる `mhLazyNotes((t,h,f,s)=>[...],mhTap,…)` だけは除く)/ 条件・繰り返し・代入などの処理を含む文 /
//                  最上位で何かを呼ぶ文(installRhythmGestureVisuals() など)/ 宣言以外の文 /
//                  データの文でも、その名前がプログラムの文(どのファイルでも)から使われている物 = 設定値(レーンの数・道幅・空の見た目など)
//   ・データ   … 上のどれにも当たらない文。つまり「プログラムから名前で使われない」譜面(xxxNotes・xxxCharts・XXX_DECOR…)と、
//                  曲ごとの表として名前を挙げた物(SONG_TABLES。曲の一覧・Lv.・拍・サビ・台詞)
//   解析できない・版が無い(新しいファイル・消したファイル)・分からないときは「プログラムの変更」とする(重さの比べを回す側に倒す)。
//   SONG_TABLES に載っていない新しい曲の表を足すと、設定値として扱われ比べが回る(回る側に倒れるだけ。要るなら名前を足す)。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
let parser = null;
const getParser = () => parser || (parser = (() => { try { return require(path.join(ROOT, 'tools/node_modules/@babel/parser')); } catch { return require('@babel/parser'); } })());

// 曲ごとの表(プログラムから名前で引かれるが、中身は曲の一覧・譜面の Lv.・拍・サビ・台詞などのデータ)
const SONG_TABLES = new Set([
  'RHYTHM_SONG_ENTRIES', 'RHYTHM_PROTO_SONGS', 'RHYTHM_CHART_LEVELS', 'RHYTHM_SONG_BEATS', 'RHYTHM_SONG_CLIMAX',
  'RHYTHM_HELL_CHARTS', 'RHYTHM_SONG_ART_THUMBS', 'RHYTHM_DEMO_SONG_IDS',
  'RHYTHM_ASSIST_SESSION_SOLO_LINES', 'RHYTHM_ASSIST_SESSION_DUO_LINES',
]);
// 関数の中にあれば「処理」とみなす節
const LOGIC = new Set(['IfStatement', 'ForStatement', 'ForInStatement', 'ForOfStatement', 'WhileStatement', 'DoWhileStatement',
  'SwitchStatement', 'ConditionalExpression', 'LogicalExpression', 'AssignmentExpression', 'UpdateExpression', 'TryStatement',
  'ReturnStatement', 'BlockStatement', 'NewExpression', 'AwaitExpression', 'YieldExpression', 'ThrowStatement', 'SequenceExpression']);
const SKIP_KEYS = new Set(['loc', 'start', 'end', 'leadingComments', 'trailingComments', 'innerComments', 'extra', 'range']);
const isFn = (n) => n && /Function/.test(n.type);

// 最上位の文がプログラムを含むか(設定値の判定の前の段)
function hasLogic(stmt) {
  if (stmt.type !== 'VariableDeclaration') return true;               // 関数の宣言・最上位の呼び出し・その他の文
  let found = false;
  const walk = (n, inFn) => {
    if (found || !n || typeof n.type !== 'string') return;
    if (inFn && LOGIC.has(n.type)) { found = true; return; }
    // 使うときに組み立てる譜面 mhLazyNotes((t,h,f,s)=>[...],mhTap,…)(2026-12-10 r1210-027)も、その場で呼ぶ組み立てと同じに見る
    if (n.type === 'CallExpression' && n.callee && n.callee.type === 'Identifier' && n.callee.name === 'mhLazyNotes' && isFn(n.arguments[0])) {
      const f = n.arguments[0]; if (f.async || f.generator || f.params.some(p => p.type !== 'Identifier')) { found = true; return; }
      walk(f.body, true); for (const a of n.arguments.slice(1)) walk(a, inFn); return;
    }
    if (n.type === 'CallExpression' && isFn(n.callee)) {               // その場で呼ぶ組み立て: 引数は外、本体は中として見る
      const f = n.callee; if (f.async || f.generator) { found = true; return; }
      if (f.params.some(p => p.type !== 'Identifier')) { found = true; return; }
      walk(f.body, true); for (const a of n.arguments) walk(a, inFn); return;
    }
    if (isFn(n)) { found = true; return; }                            // 呼ばずに置いておく関数 = プログラム
    for (const k in n) {
      if (SKIP_KEYS.has(k)) continue;
      const v = n[k];
      if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === 'string') walk(c, inFn); }
      else if (v && typeof v.type === 'string') walk(v, inFn);
    }
  };
  for (const d of stmt.declarations) { if (d.id.type !== 'Identifier') return true; walk(d.init, false); }
  return found;
}

// コメントを抜いて空白をつめた本文
function bare(src, start, end, comments) {
  let out = '', at = start;
  for (const c of comments) { if (c.end <= start || c.start >= end) continue; out += src.slice(at, Math.max(at, c.start)); at = Math.max(at, c.end); }
  out += src.slice(at, end);
  return out.replace(/\s+/g, ' ').trim();
}

// 1つの版を解析する。返すのは [{ names, logic, text }] か null(解析できない)
const MEMO = new Map();
function statements(src, file) {
  const key = `${/\.jsx$/.test(file) ? 'x' : 'j'}${src}`;
  if (MEMO.has(key)) return MEMO.get(key);
  const r = parseStatements(src, file); MEMO.set(key, r); return r;
}
function parseStatements(src, file) {
  let ast;
  try { ast = getParser().parse(src, { sourceType: 'script', plugins: /\.jsx$/.test(file) ? ['jsx'] : [], errorRecovery: false, allowReturnOutsideFunction: true }); }
  catch { return null; }
  const comments = (ast.comments || []).slice().sort((a, b) => a.start - b.start);
  return ast.program.body.map(s => ({
    names: s.type === 'VariableDeclaration' ? s.declarations.map(d => d.id && d.id.name).filter(Boolean) : [],
    logic: hasLogic(s),
    text: bare(src, s.start, s.end, comments),
  }));
}

const ID_RE = /[A-Za-z_$][\w$]*/g;
const addIds = (set, text) => { for (const m of text.match(ID_RE) || []) set.add(m); };

// 変更のある演奏画面のファイルについて、プログラムが変わったかを返す。
//   files: [{ file, base: 文字列|null, head: 文字列|null }](null = その版に無い)
//   otherTexts: プログラムの文として名前の使われ方を数える、ほかのファイルの本文(演奏画面以外の parts など)
// 返り値: Map(file → { program: bool, why: 文 })
function classify(files, otherTexts = []) {
  const parsed = files.map(f => ({ ...f, b: f.base == null ? null : statements(f.base, f.file), h: f.head == null ? null : statements(f.head, f.file) }));
  // プログラムの文から使われる名前(両方の版・全部の演奏画面のファイル + ほかのファイルの本文)
  const used = new Set();
  for (const p of parsed) for (const list of [p.b, p.h]) for (const s of list || []) if (s.logic) addIds(used, s.text);
  for (const t of otherTexts) addIds(used, t);
  const isProgram = (s) => s.logic || s.names.some(n => used.has(n) && !SONG_TABLES.has(n));
  const out = new Map();
  for (const p of parsed) {
    if (p.base == null || p.head == null) { out.set(p.file, { program: true, why: p.base == null ? '新しいファイル' : '消したファイル' }); continue; }
    if (!p.b || !p.h) { out.set(p.file, { program: true, why: '構文を解析できない(回す側に倒す)' }); continue; }
    const pb = p.b.filter(isProgram).map(s => s.text), ph = p.h.filter(isProgram).map(s => s.text);
    let i = 0; while (i < pb.length && i < ph.length && pb[i] === ph[i]) i++;
    if (i === pb.length && i === ph.length) { out.set(p.file, { program: false, why: 'データだけ(譜面・曲の表・台詞)' }); continue; }
    const s = ph[i] || pb[i] || '';
    out.set(p.file, { program: true, why: `プログラムの文が変わる: ${s.slice(0, 60)}` });
  }
  return out;
}

module.exports = { classify, statements, hasLogic, SONG_TABLES };
