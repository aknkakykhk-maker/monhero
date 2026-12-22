// PR の広い検査の台が取り寄せない制作資料(ci-materials.txt)を、検査が読んでいないかを見張る。
//   node tools/repo/ci-materials-check.js
// 見つからないファイルを「無ければ飛ばす」と書いてある検査は、欠けても通ってしまう。だから回す前の書き方で止める。
//   ① 外してあるのは docs と tools/art-sources の画像・音・動画だけ(ゲーム・道具・SQL・文書を外していない)
//   ② 外したフォルダの名前が、検査と、検査が読み込む道具の中に出てこない
//   ③ 検査が名指しで読む画像・音が、外したファイルに入っていない
//   ④ 夜の全部の検査は一覧を使わず、全部のファイルを取り寄せる
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { discoverAreas } = require('../run-checks');
const ROOT = path.resolve(__dirname, '../..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const LIST = 'tools/repo/ci-materials.txt';
const MEDIA = /\.(png|jpe?g|webp|gif|mp3|mp4|mov|m4a|ogg|wav|flac|aif|aiff|zip|pdf|psd)$/i;
let bad = 0;
const ck = (name, list) => { console.log(`${list.length ? 'NG' : 'OK'}: ${name}${list.length ? '\n    ' + list.slice(0, 8).join('\n    ') : ''}`); if (list.length) bad++; };

const lines = read(LIST).split('\n').filter(l => l && !l.startsWith('#'));
const drops = lines.filter(l => l.startsWith('!')).map(l => l.slice(1));
const FORM = /^\/(docs\/(?:progress|reference|promo)|tools\/art-sources\/([\w.-]+)|tools\/art-sources\/\*\/received)\/\*\*\/\*\.(\*|[A-Za-z0-9]+)$/;
ck('外す行は、資料のフォルダを名指しする形だけ', [...(lines[0] === '/*' ? [] : ['1行目は /*']), ...drops.filter(l => !FORM.test(l) || (l.startsWith('/docs/') && !MEDIA.test(l)))]);

// 当てはめるのは git 自身
const run = (args, input) => execFileSync('git', args, { cwd: ROOT, input, encoding: 'utf8', maxBuffer: 64 << 20 }).split('\0').filter(Boolean);
const all = run(['ls-files', '-z']);
const kept = new Set(run(['sparse-checkout', 'check-rules', '-z', '--no-cone', '--rules-file', path.join(ROOT, LIST)], all.join('\0') + '\0'));
const omitted = new Set(all.filter(f => !kept.has(f)));
ck('一覧が効いている(当てはまるファイルがある)', omitted.size > 1000 && kept.size > 1000 ? [] : [`外れる ${omitted.size} 件・残る ${kept.size} 件`]);
ck(`外れるのは画像・音・動画だけ(${omitted.size} 件)`, [...omitted].filter(f => !/^(docs|tools\/art-sources)\//.test(f) || !MEDIA.test(f)));
ck('名前に lyric・歌詞 の付く元絵は残す(歌詞カードの検査が名前で探す)', [...omitted].filter(f => /lyric|歌詞/i.test(path.basename(f))));

// 検査と、検査が読み込む道具(require と、名前で起動する .js・.py)
const sources = new Map();
const strip = s => s.replace(/^\s*(\/\/|\*|#).*$/gm, '');
function add(f) {
  if (sources.has(f) || !fs.existsSync(path.join(ROOT, f)) || f.includes('node_modules') || f.startsWith('tools/art-sources/')) return;
  const text = strip(read(f));
  sources.set(f, text);
  for (const m of text.matchAll(/['"`]((?:\.{1,2}\/)?[\w./-]+)['"`]/g)) {
    for (const base of [path.dirname(f), 'tools', '.']) for (const ext of ['', '.js', '.py', '/index.js']) {
      const p = path.normalize(path.join(base, m[1] + ext));
      if (p.startsWith('tools/') && /\.(js|py|cjs|mjs)$/.test(p)) add(p);
    }
  }
}
for (const [, list] of discoverAreas()) for (const c of list) add('tools/' + c.split(' ')[0]);
const folders = [...new Set(drops.map(l => (FORM.exec(l) || [])[2]).filter(n => n && n !== 'se-library'))];
// 1段下の received。外れたファイルのある所を全部、置き場の名前で見る
for (const f of omitted) { const m = /^tools\/art-sources\/([\w.-]+)\/received\//.exec(f); if (m && !folders.includes(m[1]) && !folders.includes(m[1] + '/received')) folders.push(m[1] + '/received'); }
// 作る道具・配る絵の同じ名前のフォルダは、原本のフォルダではない
const names = [];
for (const [f, text] of sources) for (const d of folders) {
  const re = new RegExp(`art-sources['"]?\\s*[,/]\\s*['"]?${d.replace(/[.]/g, '\\.').replace('/', `['"]?\\s*[,/]\\s*['"]?`)}(?![\\w-])`);
  if (re.test(text)) names.push(`${f} が ${d} を読む`);
}
// 検査から起動されない書き出しの道具。検査は、これらの関数だけを借りる
const WRITERS = new Set(['tools/image/prepare-bq-enemy-art.js', 'tools/battle/xmas-novel-sound-make.js', 'tools/art/beat-quest-armor-cut.py', 'tools/art/beat-quest-weapon-cut.py', 'tools/art/kiki-ribbon-cut.py', 'tools/image/png-to-webp.js']);
ck(`外したフォルダを検査が読んでいない(検査と道具 ${sources.size} 本)`, names.filter(n => !WRITERS.has(n.split(' ')[0])));
const literal = [];
for (const [f, text] of sources) for (const m of text.matchAll(/(?:docs|tools\/art-sources)\/[^\s'"`),]+/g)) if (omitted.has(m[0])) literal.push(`${f} が ${m[0]} を読む`);
ck('検査が名指しで読む画像・音は外していない', literal);

const yml = read('.github/workflows/compiled-check.yml');
const job = (a, b) => yml.slice(yml.indexOf(`\n  ${a}:`), yml.indexOf(`\n  ${b}:`));
const pr = job('wide-checks-shard', 'site-compare'), night = job('nightly-checks-shard', 'nightly-checks');
ck('夜の全部の検査は全ファイルで回す', [
  ...(/complete-checkout\.sh tools\/repo\/ci-materials\.txt/.test(pr) ? [] : ['PR の台が一覧を使っていない']),
  ...(/complete-checkout\.sh &/.test(night) && !night.includes('ci-materials') ? [] : ['夜の台が全部を取り寄せていない'])]);
process.exit(bad ? 1 : 0);
