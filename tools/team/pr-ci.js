// PR の先端で、必須の6件と実行全体が全部成功しているか。
// 同じ先端で夜の検査を手で起こすと、同じ名前の「省略」が並ぶ。検査の名前だけで探すと混ざるので、PR で動いたいちばん新しい回の仕事だけを見る。
'use strict';
const CHECKS = ['build', 'wide-checks', ...[1, 2, 3, 4].map(n => `wide-checks-shard (${n})`)];
// gh: REST を読んで JSON を返す関数 → 問題の文(空なら全部成功)
function prCi(gh, slug, sha) {
  const run = (gh(`repos/${slug}/actions/workflows/compiled-check.yml/runs?event=pull_request&head_sha=${sha}&per_page=1`).workflow_runs || [])[0];
  if (!run || run.head_sha !== sha) return 'この先端の CI の回が無い';
  const jobs = gh(`repos/${slug}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`).jobs || [];
  const bad = CHECKS.filter(name => { const j = jobs.filter(x => x.name === name); return j.length !== 1 || j[0].conclusion !== 'success'; });
  if (bad.length) return `CI が全部成功していない: ${bad.join('・')}`;
  return run.conclusion === 'success' ? '' : `CI の実行全体が成功していない(${run.conclusion || run.status})`;
}
module.exports = { prCi, CHECKS };
