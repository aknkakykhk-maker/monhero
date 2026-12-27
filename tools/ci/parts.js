// 1本で何分もかかる検査を、CI で台に分けるときだけ小分けにする。
//   検査の側   const parts = require('../ci/parts').pick(['tate', 'yoko', 'tablet']);   → 今回見る分の名前の配列
//   手で打つ   node tools/<検査>.js            … 全部見る(今までどおり)
//             node tools/<検査>.js --part yoko … その分だけ
// 小分けの名前は検査の中の pick([...]) の1か所だけに書く。run-checks.js はそれを読んで全部の分を回すので、書き漏れで見ない分は出ない。
// 自分で配信を立てる検査は、同時に回っても取り合わないように、空いているポート(listen(0))を使うこと。
'use strict';
const fs = require('fs');
const path = require('path');
const DECL = /require\(['"](?:\.\.?\/)+ci\/parts['"]\)\.pick\(\[([^\]]*)\]/;

function pick(names, argv = process.argv.slice(2)) {
  const i = argv.indexOf('--part');
  if (i < 0) return names.slice();
  if (!names.includes(argv[i + 1])) throw Error(`--part は ${names.join(' / ')} のどれか`);
  return [argv[i + 1]];
}
function namesIn(source) {
  const m = DECL.exec(source);
  return m ? [...m[1].matchAll(/'([\w-]+)'/g)].map(x => x[1]) : [];
}
// 選んだ検査の並びを、小分けにした並びに替える。元から落ちる一覧にある検査は、控えの名前と合わせるため分けない。
// 小分けの名前と、分けない名前の両方で選ばれていたら、同じ物を2度回さない
function expand(commands, keep = new Set()) {
  return [...new Set(commands.flatMap(command => {
    if (command.includes(' ') || keep.has(command)) return [command];
    let names = [];
    try { names = namesIn(fs.readFileSync(path.join(__dirname, '..', command), 'utf8')); } catch { /* 無い検査は run-checks が知らせる */ }
    return names.length > 1 ? names.map(n => `${command} --part ${n}`) : [command];
  }))];
}
// 小分けの実績がまだ無いときは、元の検査の時間を等分して見込む
function fillTimes(commands, times) {
  const out = { ...times };
  const count = new Map();
  const base = c => c.replace(/ --part .*/, '');
  for (const c of commands) if (c !== base(c)) count.set(base(c), (count.get(base(c)) || 0) + 1);
  for (const c of commands) if (c !== base(c) && !Number.isFinite(out[c]) && Number.isFinite(out[base(c)])) out[c] = out[base(c)] / count.get(base(c));
  return out;
}
module.exports = { pick, namesIn, expand, fillTimes };
