// 新しい会話に渡す引き継ぎメモを、仕事の中身と日付で選ぶ。渡す事の6つがそろっているかも見る(newsession・handoff が使う)。
// 前はファイル名の文字の順でいちばん後ろを「最新」にしていて、dev-monsuc-4-2026-11-22a が dev-2026-12-20 に勝ち、
// 1か月前の関係ないメモを新しい会話に読ませていた(2026-12-22 社長「1から立て直すのが無駄な気がしてならない」)。
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, loadDepts } = require('./lib');
const DIR = 'docs/progress/handoff';
const FRESH_DAYS = 14;

// 渡す事の6つ。must = 「なし」では足りない物
const SECTIONS = [
  { key: '目的', hint: 'だれの・何のための仕事か。何ができたら終わりか', must: true },
  { key: '社長の言葉', hint: '言い換えずに「」でそのまま。日付も。無ければ「なし」' },
  { key: '決まった事', hint: '社長・窓口が選んだ案と、その番号(r〜)。まだ返事待ちの事も' },
  { key: '試して駄目だった事', hint: 'やり方・起きた事・なぜ駄目か。次の会話がやってはいけない事も' },
  { key: '触るファイルと関数', hint: '道と、入口の関数の名前。枝と PR の番号も', must: true },
  { key: '次の1手', hint: '次の会話が最初に打つ物・直す所を1つ', must: true },
];
const EMPTY = '(ここに書く)';
const template = () => SECTIONS.flatMap(s => [`### ${s.key}`, '', `<!-- ${s.hint} -->`, EMPTY, '']);

// 見出し → 中身。見出しの頭の番号や、うしろの説明が付いていても読む
function sections(text) {
  const out = {};
  for (const part of String(text).split(/^(?=#{2,3} )/m)) {
    const head = part.split('\n')[0].replace(/^#+\s*/, '');
    const s = SECTIONS.find(x => head.replace(/^[\d①-⑥.、\s]+/, '').startsWith(x.key));
    if (s && out[s.key] === undefined) out[s.key] = part.slice(part.indexOf('\n') + 1).replace(/<!--[\s\S]*?-->/g, '').replace(EMPTY, '').trim();
  }
  return out;
}
// 欠けている項目を文で返す(空なら全部そろっている)
function gaps(text) {
  const s = sections(text);
  if (!Object.keys(s).length) return ['6つの項目が無い古い形のメモ(目的・社長の言葉・決まった事・試して駄目だった事・触るファイルと関数・次の1手)'];
  const none = v => /^[-・\s]*(なし|無し|特になし)[。\s]*$/.test(v);
  return SECTIONS.flatMap(x => {
    const v = s[x.key];
    if (!v) return [`「${x.key}」が無い(${x.hint})`];
    if (x.must && none(v)) return [`「${x.key}」が「なし」のまま(${x.hint})`];
    if (x.key === '社長の言葉' && !none(v) && !/「[^」]+」/.test(v)) return ['「社長の言葉」に、言葉そのまま(「」)が無い'];
    return [];
  });
}

// 仕事の文と、どれくらい同じ話か(0〜1)。3文字の並びのうち、ほかのメモにあまり出ない物ほど重く数える。
// 直近の本物の仕事14件で試し、合うメモは 0.36 以上、関係ないメモは 0.24 以下に分かれた(2026-12-22)
const NEAR = 0.3;
const IDS = /#\d{4,}|r\d{4}-\d{3}/g;
const grams = t => {
  const out = new Set();
  for (const c of String(t).split(/[\s「」『』()()・、。,.:;!?！？\-─*`#|\/]+/)) for (let i = 0; i + 3 <= c.length; i++) { const g = c.slice(i, i + 3); if (!/^[ぁ-ん]+$/.test(g)) out.add(g); }
  return out;
};
function matcher(job, texts) {
  const all = texts.map(grams), n = Math.max(all.length, 1), ids = String(job).match(IDS) || [];
  const want = [...grams(job)].map(g => [g, Math.log(n / (all.filter(x => x.has(g)).length + 0.5))]).filter(x => x[1] > 1);
  const total = want.reduce((t, x) => t + x[1], 0);
  return text => {
    const id = ids.find(x => text.includes(x));
    if (id) return { near: 1, why: `番号 ${id} が同じ` };
    const has = grams(text), hit = want.filter(x => has.has(x[0]));
    // 続いている並びは1つの言葉につなげて見せる(「軽量化」「譜面の件数」)
    let word = '', best = '';
    for (const [g] of hit) { word = word && word.endsWith(g.slice(0, 2)) ? word + g[2] : g; if (word.length > best.length) best = word; }
    return { near: total ? hit.reduce((t, x) => t + x[1], 0) / total : 0, why: `「${best}」などが同じ` };
  };
}

const dateOf = name => (/(20\d\d-\d\d-\d\d)/.exec(name) || [])[1] || '';
const age = (date, now) => (now - Date.parse(date + 'T00:00:00+09:00')) / 864e5;
// 部の番号で始まるいちばん長い名前がその部の物。どの部でもない名前(floriel-skills など)は、どの部からも候補にする
function owner(name, ids) { return ids.filter(id => name.startsWith(id + '-')).sort((a, b) => b.length - a.length)[0] || ''; }
// 比べるのは題・ファイル名・人が書いた所だけ。機械が並べた最近の公開や決めごとは、別の仕事の言葉で当たってしまう
function human(name, text) {
  const s = sections(text), own = Object.values(s).join('\n');
  const old = (/^## [^\n]*手で書く所[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text) || [])[1] || '';
  return [name, text.split('\n')[0], own || old || text].join('\n');
}
function list(dir = path.join(ROOT, DIR)) {
  const ids = loadDepts().map(d => d.id);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(n => n.endsWith('.md') && dateOf(n)).map(name => {
    const text = fs.readFileSync(path.join(dir, name), 'utf8');
    return { name, path: `${DIR}/${name}`, date: dateOf(name), dept: owner(name, ids), text, body: human(name, text) };
  }).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}
// 仕事に合う新しいメモを1枚。無ければ null
function choose(deptId, job, memos = list(), now = Date.now()) {
  const match = matcher(job, memos.map(m => m.body));
  return memos.filter(m => (m.dept === deptId || !m.dept) && age(m.date, now) <= FRESH_DAYS).map(m => ({ ...m, ...match(m.body) }))
    .filter(m => m.near >= NEAR).sort((a, b) => b.near - a.near || b.date.localeCompare(a.date))[0] || null;
}
const latest = (deptId, memos = list()) => { const m = memos.filter(x => x.dept === deptId).pop(); return m ? m.path : ''; };

// 名指しのメモを読む。「枝:道」なら、まだ main に入っていない枝から読む
function read(spec) {
  const [, branch, file] = /^([\w./-]+):(.+)$/.exec(spec) || [, '', spec];
  if (!branch) { const f = path.resolve(ROOT, file); if (!fs.existsSync(f)) throw Error(`メモがありません: ${file}`); return { path: file, text: fs.readFileSync(f, 'utf8') }; }
  const git = args => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 24 });
  try { git(['fetch', '-q', '--depth=1', '--filter=blob:none', 'origin', branch]); return { path: file, branch, text: git(['show', `FETCH_HEAD:${file}`]) }; }
  catch (e) { throw Error(`枝 ${branch} から ${file} を読めません: ${String(e.stderr || e.message).trim().split('\n').pop()}`); }
}
module.exports = { SECTIONS, template, sections, gaps, matcher, NEAR, list, choose, latest, read, FRESH_DAYS };
