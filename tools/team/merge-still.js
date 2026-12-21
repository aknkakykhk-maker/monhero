// main が進んでも、先に通った CI の結果をそのまま使ってマージしてよいかを確かめる。
//   node tools/team/merge-still.js <PR番号>     … 使えるなら、マージの命令を出す(マージはしない)。使えなければ理由を出して終了コード1
//
// 使ってよいのは、進んだ分のファイルが1つ残らず「CI の台が取り寄せない制作資料」(tools/repo/ci-materials.txt で外した物)のときだけ。
// その資料は検査の機械に置かれないので、検査の結果にも公開物にも関わりようがない。検査が読み始めたら repo/ci-materials-check.js が止める。
// 一覧は、進んだ分を足した main の版で当てはめる。1つでも外れる・分からない・ぶつかるときは、今までどおり取り込んで CI を取り直す。
'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../..');
const SLUG = 'aknkakykhk-maker/monhero';
const LIST = 'tools/repo/ci-materials.txt';
const CHECKS = ['build', 'wide-checks', ...[1, 2, 3, 4].map(n => `wide-checks-shard (${n})`)];
const git = (args, opts) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20, stdio: ['pipe', 'pipe', 'pipe'], ...opts });

// 進んだ分のうち、検査に関わりうるファイル(空なら結果をそのまま使える)
function related(main, head, run = git) {
  const base = run(['merge-base', main, head]).trim();
  const moved = run(['diff', '--name-only', '--no-renames', '-z', base, main]).split('\0').filter(Boolean);
  if (!moved.length) return { base, moved, hit: [] };
  // 一覧そのものを変えた進み方は、当てはめる物差しが動くので使わない
  if (moved.includes(LIST) || run(['diff', '--name-only', base, head, '--', LIST]).trim()) return { base, moved, hit: [LIST] };
  const fs = require('node:fs'), os = require('node:os');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-still-'));
  try {
    const rules = path.join(temp, 'rules');
    fs.writeFileSync(rules, run(['show', `${base}:${LIST}`]));
    const kept = run(['sparse-checkout', 'check-rules', '-z', '--no-cone', '--rules-file', rules], { input: moved.join('\0') + '\0' }).split('\0').filter(Boolean);
    return { base, moved, hit: kept };
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
}
function main(number) {
  if (!/^[1-9]\d*$/.test(number || '')) throw Error('PR の番号を指定してください');
  const gh = p => JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 64 << 20 }));
  const pr = gh(`repos/${SLUG}/pulls/${number}`), sha = pr.head.sha;
  if (pr.state !== 'open' || pr.draft || pr.base.ref !== 'main' || pr.head.repo?.full_name !== SLUG) throw Error('main 向けの開いている PR ではありません');
  const runs = gh(`repos/${SLUG}/commits/${sha}/check-runs?per_page=100&filter=latest`).check_runs;
  const bad = CHECKS.filter(name => { const r = runs.filter(x => x.name === name); return r.length !== 1 || r[0].conclusion !== 'success'; });
  if (bad.length) throw Error(`この先端の CI が全部成功していません: ${bad.join('・')}`);
  const all = gh(`repos/${SLUG}/actions/workflows/compiled-check.yml/runs?event=pull_request&head_sha=${sha}&per_page=1`).workflow_runs[0];
  if (all?.conclusion !== 'success') throw Error('この先端の実行全体が成功していません');
  git(['fetch', '-q', 'origin', 'main', sha]);
  const tip = git(['rev-parse', 'origin/main']).trim();
  const { moved, hit } = related(tip, sha);
  if (hit.length) throw Error(`main の進んだ分に、検査に関わりうるファイルがあります(${hit.length}/${moved.length}件): ${hit.slice(0, 5).join(' / ')}\n最新の main を取り込んで CI を取り直してください`);
  git(['merge-tree', '--write-tree', tip, sha]); // ぶつかれば例外
  console.log(`OK: CI の結果をそのまま使えます(main の進んだ分 ${moved.length} 件は、どれも検査の機械に置かない制作資料)`);
  console.log(`main が ${tip.slice(0, 10)} のままなのを確かめて: gh api -X PUT repos/${SLUG}/pulls/${number}/merge -f merge_method=squash -f sha=${sha}`);
}
module.exports = { related };
if (require.main === module) { try { main(process.argv[2]); } catch (e) { console.error('使えません:', String(e.stderr || e.message).trim()); process.exitCode = 1; } }
