// 検査が「実際に読んでいるファイル」から、変更に要る検査を選ぶための索引(2026-11-11)。
//
// 【なぜ要るか】
// run-checks.js --changed は、変えたファイルの名前から語を取り出し、その語を名前に含む検査を選んでいた。
// 2026-11-11 に数えたら、変えたファイルを名指しで読んでいる検査のうち 43%(1615件中697件)が選ばれていなかった
// (例: 82-card-battle-core.jsx を読む検査51本中49本。60-app.jsx を読む検査137本中72本。
//  「app」「core」は語として捨てているので当たらず、当たる語は上限40本で切られる)。
// 検査の中身を見れば「何を読んでいるか」は機械で分かるので、それで選ぶ。
//
// 【2つの段】
//  direct … 検査のソースが、そのファイルを名指ししている(parts の '60-app.jsx'・'data/help.js'・require('./lib'))。
//            確実に要るので、--changed の上限(--limit)の外で必ず選ぶ
//  ident  … 検査が本体全体(game-system.jsx・harness)を読み、探している関数名・定数名が、ある parts の中で
//            1か所だけ定義されている。たぶん要るので、語の当たりより前に並べる(上限の内)
//
// 決めごと: 検査の中身や判定は変えない。ここは「どれを回すか」を決めるだけ。
const fs = require('fs');
const path = require('path');

const TOOLS_DIR = __dirname;
const REPO_ROOT = path.resolve(TOOLS_DIR, '..');
const PARTS_DIR = path.join(REPO_ROOT, 'monster-hero/src/parts');
const DATA_DIR = path.join(REPO_ROOT, 'monster-hero/data');

// require される数がこれより多い道具(harness.js など)は、変えたときに全部を上限の外で回すと重すぎるので ident 段へ回す
const LIB_DIRECT_MAX = 40;

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function listFiles(dir, re, prefix) {
  try { return fs.readdirSync(dir).filter(f => re.test(f)).map(f => prefix + f); } catch { return []; }
}

// 本体の parts で定義されている名前 → 定義しているファイル(1か所だけのもの)
function partDefinitions() {
  const defs = new Map();
  for (const rel of listFiles(PARTS_DIR, /\.jsx$/, 'monster-hero/src/parts/')) {
    const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    const re = /(?:^|[\s;(,{])(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]{7,})/g;
    let m;
    const put = (name) => {
      const prev = defs.get(name);
      if (prev === undefined) defs.set(name, rel);
      else if (prev !== rel) defs.set(name, null); // 2か所以上で定義 → 手がかりにしない
    };
    while ((m = re.exec(src))) put(m[1]);
    // 画面を開く検査がボタンを押す目印(data-…)。1つのファイルにしか無いものだけを手がかりにする
    const dre = /\b(data-[a-z0-9]+(?:-[a-z0-9]+)+)\b/g;
    const local = new Set();
    while ((m = dre.exec(src))) local.add(m[1]);
    for (const d of local) put(d);
  }
  return defs;
}

// 検査が require でたどる tools/ の道具(道具の先の道具も)。道具の説明文に出てくる部品の名前は数えない
const LIB_SOURCES = new Map();
function libSource(file) {
  if (!LIB_SOURCES.has(file)) LIB_SOURCES.set(file, fs.readFileSync(file, 'utf8').replace(/^\s*(\/\/|\*).*$/gm, ''));
  return LIB_SOURCES.get(file);
}
function libChains(checks) {
  const next = new Map();
  const of = (file) => {
    if (next.has(file)) return next.get(file);
    const out = [];
    for (const m of libSource(file).matchAll(/require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) {
      let t = path.resolve(path.dirname(file), m[1]);
      if (!/\.(js|json)$/.test(t)) t += '.js';
      if (/\.js$/.test(t) && t.startsWith(TOOLS_DIR + path.sep) && fs.existsSync(t)) out.push(t);
    }
    next.set(file, out);
    return out;
  };
  const chains = new Map();
  for (const c of checks) {
    const file = path.join(TOOLS_DIR, c.split(' ')[0]);
    if (!fs.existsSync(file)) continue;
    const seen = new Set(), todo = of(file).slice();
    while (todo.length) { const l = todo.pop(); if (l === file || seen.has(l)) continue; seen.add(l); todo.push(...of(l)); }
    chains.set(c, seen);
  }
  return chains;
}

// checks: run-checks の検査コマンド('mode/x-check.js' や 'build.js --check')の一覧
function buildDepIndex(checks) {
  const parts = listFiles(PARTS_DIR, /\.jsx$/, 'monster-hero/src/parts/');
  const data = listFiles(DATA_DIR, /\.js$/, 'monster-hero/data/')
    .concat(listFiles(path.join(DATA_DIR, 'images'), /\.js$/, 'monster-hero/data/images/'));
  const defs = partDefinitions();
  const direct = new Map(); // ファイル -> Set(検査)
  const ident = new Map();
  const identNames = new Map(); // ファイル -> Map(検査 -> Set(名前))。変えた行に関わる名前だけで選ぶため(2026-12-04)
  const libUsers = new Map(); // tools/ の道具 -> Set(検査)
  const sources = new Map(); // 検査 -> ソース(絵・音のファイル名で引くため)
  const add = (map, file, c) => { if (!map.has(file)) map.set(file, new Set()); map.get(file).add(c); };
  // data のファイル名は「help.js」のように短いので、data のすぐ後に書いてあるときだけ名指しとみなす
  // ('data/help.js'・path.join(…,'data','help.js')・'data/images/images-ally.js')
  const dataRes = data.map(rel => {
    const sub = rel.replace(/^monster-hero\/data\//, '');
    const parts2 = sub.split('/').map(escRe);
    return { rel, re: new RegExp(`data['"]?\\s*[,/]\\s*['"]?${parts2.join(`['"]?\\s*[,/]\\s*['"]?`)}\\b`) };
  });
  for (const c of checks) {
    const file = path.join(TOOLS_DIR, c.split(' ')[0]);
    let src = '';
    try { src = fs.readFileSync(file, 'utf8'); } catch { continue; }
    sources.set(c, src);
    for (const rel of parts) if (src.includes(path.basename(rel))) add(direct, rel, c);
    for (const { rel, re } of dataRes) if (re.test(src)) add(direct, rel, c);
    // 検査が require する tools/ の道具
    const reqRe = /require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g;
    let m;
    while ((m = reqRe.exec(src))) {
      let target = path.resolve(path.dirname(file), m[1]);
      if (!/\.(js|json)$/.test(target)) target += '.js';
      const relLib = path.relative(REPO_ROOT, target).split(path.sep).join('/');
      if (relLib.startsWith('tools/') && fs.existsSync(target)) add(libUsers, relLib, c);
    }
    // 探している名前(文字列・正規表現の中)が、parts のどこか1か所で定義されているもの
    const own = new Set();
    const ownRe = /(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/g;
    while ((m = ownRe.exec(src))) own.add(m[1]);
    const litRe = /'((?:[^'\\\n]|\\.){8,300})'|"((?:[^"\\\n]|\\.){8,300})"|`([^`]{8,300})`|\/((?:[^/\n\\]|\\.){8,300})\//g;
    const seen = new Set();
    while ((m = litRe.exec(src))) {
      const lit = m[1] || m[2] || m[3] || m[4] || '';
      for (const id of (lit.match(/[A-Za-z_$][\w$]{7,}/g) || []).concat(lit.match(/\bdata-[a-z0-9]+(?:-[a-z0-9]+)+\b/g) || [])) {
        if (seen.has(id)) continue;
        seen.add(id);
        if (own.has(id) || !/[a-z][A-Z]|^[A-Z][A-Z0-9_]+$|^data-/.test(id)) continue;
        const rel = defs.get(id);
        if (rel && !(direct.get(rel) && direct.get(rel).has(c))) {
          add(ident, rel, c);
          if (!identNames.has(rel)) identNames.set(rel, new Map());
          add(identNames.get(rel), c, id);
        }
      }
    }
  }
  for (const [lib, users] of libUsers) for (const c of users) add(users.size <= LIB_DIRECT_MAX ? direct : ident, lib, c);
  // 検査が、小さな道具を通して部品を読むとき(道具の中に '60-app.jsx' と書いてある)も、名指しと同じに扱う(2026-12-22)。
  // 多くの検査が使う大きな道具(harness.js など)は、読む部品が検査と結び付かないので今までどおり名前で引く
  const chain = libChains(checks), popular = new Map();
  for (const libs of chain.values()) for (const l of libs) popular.set(l, (popular.get(l) || 0) + 1);
  for (const [c, libs] of chain) for (const l of libs) if (popular.get(l) <= LIB_DIRECT_MAX) for (const rel of parts) if (libSource(l).includes(path.basename(rel))) add(direct, rel, c);
  // 絵・音・そのほかのファイル(索引に無いもの)は、ファイル名(拡張子つき)をソースに書いている検査を、その場で探す
  // 絵・音のフォルダを名指しで読む検査(images/monsters の染めの検査など)。ファイル名が出てこないので名前の語でしか当たらず、
  // 変更の多い束では上限で落ちていた(2026-12-27)。検査が別の下のフォルダ(images/assistant/fullbody など)だけを見ているときは数えない
  const folderMemo = new Map();
  const folderReaders = (rel) => {
    const seg = rel.split('/');
    if (seg.length < 4 || !/^monster-hero\/(images|audio)\//.test(rel) || !/\.(png|jpe?g|webp|svg|mp3|m4a)$/i.test(rel)) return [];
    const [, root, dir] = seg, sub = seg.length > 4 ? seg[3] : '', key = `${root}/${dir}/${sub}`;
    if (folderMemo.has(key)) return folderMemo.get(key);
    let subs = new Set();
    try { subs = new Set(fs.readdirSync(path.join(REPO_ROOT, 'monster-hero', root, dir), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)); } catch { /* 消したフォルダ */ }
    const gap = '[\'"`]?\\s*(?:,|\\\\?/)\\s*[\'"`]?';
    const re = new RegExp(`${root}${gap}${escRe(dir)}(?![\\w-])(?:${gap}([\\w-]+))?`, 'g');
    const out = [...sources].filter(([, src]) => [...src.replace(/^\s*\/\/.*$/gm, '').matchAll(re)].some(m => !m[1] || !subs.has(m[1]) || m[1] === sub)).map(([c]) => c);
    folderMemo.set(key, out);
    return out;
  };
  const named = (rel) => {
    if (direct.has(rel)) return direct.get(rel);
    const base = path.basename(rel);
    const out = new Set();
    if (/^monster-hero\/(images|audio|data)\//.test(rel) && base.length >= 6 && /\.[a-z0-9]{2,4}$/.test(base)) {
      const re = new RegExp(`(^|[^\\w.-])${escRe(base)}(?![\\w.-])`);
      for (const [c, src] of sources) if (re.test(src)) out.add(c);
    }
    for (const c of folderReaders(rel)) out.add(c);
    direct.set(rel, out);
    return out;
  };
  // 組み立て後の本体(game-system.jsx)を読む検査。部品の名前がソースに出てこないので、名前(ident)でしか結び付かない(2026-12-22)
  const assembled = new Set([...sources].filter(([, src]) => /game-system(?:\.compiled)?\.jsx?\b/.test(src)).map(([c]) => c));
  return { direct, ident, named, identNames, assembled };
}

// ---- 変えた行に関わる名前(2026-12-04 r1204-047) ----
// ident 段は「そのファイルで定義された名前を1つでも見ている検査」を全部拾っていたので、HOME の1行を直しただけで
// 助手の暮らしの画面を開く検査が20本(1本2〜7分)選ばれていた。変えた行を含む定義と、そこから同じファイルの中で
// 呼んでいる定義(呼び出し元へさかのぼる)の名前だけに絞る。
// 変えた行が分からないとき(新しいファイル・差分が取れない)は今までどおりファイル全体で選ぶ。
function partDefsWithLines(src) {
  const lines = src.split('\n');
  const defs = [];
  const re = /(?:^|[\s;(,{])(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]{7,})/;
  for (let i = 0; i < lines.length; i++) {
    const m = re.exec(lines[i]);
    if (m) defs.push({ name: m[1], line: i + 1, indent: lines[i].match(/^\s*/)[0].length });
  }
  // 定義の範囲: 次の「同じか浅い字下げ」の定義の手前まで
  for (let k = 0; k < defs.length; k++) {
    let end = lines.length;
    for (let j = k + 1; j < defs.length; j++) if (defs[j].indent <= defs[k].indent) { end = defs[j].line - 1; break; }
    defs[k].end = end;
  }
  return { defs, lines };
}

// ranges: [[開始行, 終了行], …](今のファイルの行番号) / changedText: 足した行・消した行の中身
function touchedNames(rel, ranges, changedText) {
  let src = '';
  try { src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8'); } catch { return null; }
  const { defs, lines } = partDefsWithLines(src);
  const touched = new Set();
  const inRange = (a, b) => ranges.some(([s, e]) => s <= b && e >= a);
  for (const d of defs) if (inRange(d.line, d.end)) touched.add(d.name);
  // 画面の目印(data-…)は定義の形をしていないので、変えた行の前後15行にあるものを関わるとみなす(ボタンと押したときの処理が隣の行にあることが多い)
  const NEAR = 15;
  for (const [a, b] of ranges) {
    for (let i = Math.max(0, a - 1 - NEAR); i < Math.min(lines.length, b + NEAR); i++) {
      for (const d of (lines[i].match(/\bdata-[a-z0-9]+(?:-[a-z0-9]+)+\b/g) || [])) touched.add(d);
    }
  }
  const known = new Set(defs.map(d => d.name));
  for (const id of (String(changedText || '').match(/[A-Za-z_$][\w$]{7,}|\bdata-[a-z0-9]+(?:-[a-z0-9]+)+\b/g) || [])) touched.add(id);
  // 呼び出し元へさかのぼる(同じファイルの中だけ)。触った名前を本文に含む定義も触ったとみなす
  const bodies = defs.map(d => ({ name: d.name, body: lines.slice(d.line - 1, d.end).join('\n') }));
  let grew = true;
  for (let round = 0; grew && round < 12; round++) {
    grew = false;
    const pat = [...touched].filter(n => known.has(n));
    if (!pat.length) break;
    const re = new RegExp(`\\b(?:${pat.map(escRe).join('|')})\\b`);
    for (const b of bodies) if (!touched.has(b.name) && re.test(b.body)) { touched.add(b.name); grew = true; }
  }
  return touched;
}

module.exports = { buildDepIndex, LIB_DIRECT_MAX, touchedNames, libChains };
