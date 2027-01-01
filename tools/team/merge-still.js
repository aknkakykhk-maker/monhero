// 受け取りの絵・音だけで main が進んだとき、先に通った CI の結果をそのまま使ってマージしてよいかを確かめ、よければ通す。
//   node tools/team/merge-turn.js still <PR番号>            … 確かめるだけ
//   node tools/team/merge-turn.js still <PR番号> --merge    … 確かめて、よければマージする(マージ係)
//
// 使ってよいのは、次の全部に当てはまるときだけ。1つでも外れる・分からないときは、今までどおり取り込んで CI を取り直す(終了コード1)
//   ① PR の先端で、必須6件と実行全体が成功している
//   ② PR が取り込んである main から今の main までの差が、全部 tools/art-sources/ の下の received/ への「追加」だけ
//   ③ その追加が全部、CI の台が取り寄せない資料(tools/repo/ci-materials.txt)。検査の機械に置かれないので、結果に関わりようがない
//      (助手の受け取り・名前に lyric や歌詞の付く絵・説明や道具は検査が読むので、ここで外れる)
//   ④ PR が、その置き場も、制作資料を読む道具も変えていない。main にも PR にも、その置き場を名指しする道具が無い
//   ⑤ ぶつからない。マージの直前に main が動いていない
// 出典: 2026-12-22 窓口の条件(ぽっけの受け取りのたびに、待っている PR の CI が取り直しになっていた)。
'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { prCi, reusedLine } = require('./pr-ci');
const ROOT = path.resolve(__dirname, '../..');
const SLUG = 'aknkakykhk-maker/monhero';
const LIST = 'tools/repo/ci-materials.txt';
const git = (args, opts) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20, stdio: ['pipe', 'pipe', 'pipe'], ...opts });

const list = text => text.split('\0').filter(Boolean);
// 使えない理由の一覧(空なら結果をそのまま使える)
function reasons(main, head, run = git, rules = path.join(ROOT, LIST)) {
  const base = run(['merge-base', main, head]).trim(), why = [];
  const raw = list(run(['diff', '--name-status', '--no-renames', '-z', base, main]));
  const moved = [];
  for (let i = 0; i < raw.length; i += 2) moved.push({ how: raw[i], file: raw[i + 1] });
  const place = f => (/^tools\/art-sources\/(?:[^/]+\/)+?received\//.exec(f) || [])[0];
  const add = (what, files) => { if (files.length) why.push(`${what}(${files.length}件): ${files.slice(0, 4).join(' / ')}`); };
  add('受け取りの置き場(received/)ではない', moved.filter(m => !place(m.file)).map(m => m.file));
  add('追加ではない(変えた・消した)', moved.filter(m => m.how !== 'A').map(m => m.file));
  if (moved.length) add('検査が読むことのある物', list(run(['sparse-checkout', 'check-rules', '-z', '--no-cone', '--rules-file', rules], { input: moved.map(m => m.file).join('\0') + '\0' })));
  const places = [...new Set(moved.map(m => place(m.file)).filter(Boolean))];
  const mine = list(run(['diff', '--name-only', '--no-renames', '-z', base, head]));
  add('PR も同じ置き場を触っている', mine.filter(f => places.some(p => f.startsWith(p))));
  add('PR が取り寄せの一覧を変えている', mine.filter(f => f === LIST));
  const code = mine.filter(f => /^tools\/(?!art-sources\/).*\.(js|cjs|mjs|py|sh)$/.test(f));
  if (moved.length && code.length) add('PR が、制作資料を読む道具を変えている', code.filter(f => /art-sources/.test(run(['diff', '-U0', base, head, '--', f]).split('\n').filter(l => /^[+-]/.test(l)).join('\n'))));
  // 置き場を名指しする道具(今の main と PR の両方)
  for (const p of places) for (const ref of [main, head]) {
    const name = p.split('/').slice(2, -2).join('/').replace(/[.]/g, '\\.');
    let hit = '';
    try { hit = run(['grep', '-lE', `${name.replace(/\//g, `['"]?[,/ ]+['"]?`)}['"]?[,/ ]+['"]?received`, ref, '--', 'tools/*.js', 'tools/*.py', ':!tools/art-sources']); } catch (e) { if (e.status !== 1) throw e; }
    add(`置き場 ${p} を名指しする道具がある`, hit.split('\n').filter(Boolean).map(l => l.slice(ref.length + 1)));
  }
  return { base, moved: moved.map(m => m.file), why: [...new Set(why)] };
}
function main([number, ...rest]) {
  if (!/^[1-9]\d*$/.test(number || '') || rest.some(a => a !== '--merge')) throw Error('PR の番号を指定してください(通すなら --merge)');
  const gh = p => JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const pr = gh(`repos/${SLUG}/pulls/${number}`), sha = pr.head.sha;
  if (pr.state !== 'open' || pr.draft || pr.base.ref !== 'main' || pr.head.repo?.full_name !== SLUG) throw Error('main 向けの開いている PR ではありません');
  const bad = prCi(gh, SLUG, sha);
  if (bad) throw Error(bad);
  git(['fetch', '-q', 'origin', 'main', sha]);
  const tip = git(['rev-parse', 'origin/main']).trim();
  const { moved, why } = reasons(tip, sha);
  if (why.length) throw Error(`main の進んだ分が条件に合いません\n  ${why.join('\n  ')}\n最新の main を取り込んで CI を取り直してください`);
  try { git(['merge-tree', '--write-tree', tip, sha]); } catch { throw Error('最新の main とぶつかります'); }
  console.log(`OK: CI の結果をそのまま使えます(main ${tip.slice(0, 10)}・進んだ分 ${moved.length} 件は、どれも検査が読まない受け取りの追加)`);
  const used = reusedLine(gh, SLUG, sha); if (used) console.log(used);
  if (!rest.includes('--merge')) { console.log(`通すなら: node tools/team/merge-turn.js still ${number} --merge`); return; }
  // 確かめている間に main か PR が動いていたら通さない。先端は GitHub 側でも sha で照合される
  if (gh(`repos/${SLUG}/commits/main`).sha !== tip || gh(`repos/${SLUG}/pulls/${number}`).head.sha !== sha) throw Error('確かめている間に main か PR が動きました。もう一度打ってください');
  const done = JSON.parse(execFileSync('gh', ['api', '-X', 'PUT', `repos/${SLUG}/pulls/${number}/merge`, '-f', 'merge_method=squash', '-f', `sha=${sha}`], { encoding: 'utf8' }));
  if (!done.merged) throw Error('マージされていません: ' + done.message);
  console.log(`マージしました: ${done.sha}\n入れた後の main の CI と公開を、最後まで見届けてください(node tools/repo/deployed-check.js --wait 15)`);
}
module.exports = { reasons, main };
if (require.main === module) { try { main(process.argv.slice(2)); } catch (e) { console.error('使えません:', String(e.stderr || e.message).trim()); process.exitCode = 1; } }
