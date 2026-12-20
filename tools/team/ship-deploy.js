// ship --wait-deploy 用。main が進むと deploy が緑でも公開のステップは skipped になる。
// この版か、これを含む後続の版の実際の公開まで待つ。GitHub への書き込みはしない。
'use strict';

const failed = message => ({ state: 'failed', message });
const success = x => x?.status === 'completed' && x.conclusion === 'success';
function checkDeploy(slug, sha, get, cache = new Map()) {
  const repo = `repos/${slug}`;
  const wait = { state: 'wait', message: `${sha.slice(0, 8)} を含む版の公開待ち` };
  try {
    const list = get(`${repo}/actions/workflows/compiled-check.yml/runs?event=push&branch=main&per_page=100`);
    const runs = list.workflow_runs.filter(r => r.event === 'push' && r.head_branch === 'main' &&
      r.path === '.github/workflows/compiled-check.yml').sort((a, b) => a.run_number - b.run_number);
    const start = runs.findIndex(r => r.head_sha === sha);
    if (start < 0) return wait; // 対象の回を特定できるまで、別の回を代用しない
    for (const run of runs.slice(start)) {
      if (run.status !== 'completed' || run.conclusion === 'cancelled') continue;
      const key = `${run.id}/${run.run_attempt}`;
      if (cache.has(key)) continue;
      const ref = `${run.head_sha.slice(0, 8)} ${run.html_url}`;
      if (run.head_sha !== sha) {
        const cmp = get(`${repo}/compare/${sha}...${run.head_sha}?per_page=1`);
        if (cmp.status !== 'ahead' || cmp.merge_base_commit?.sha !== sha) return failed(`マージした版の取り込みを確認できません ${ref}`);
      }
      if (!success(run)) return failed(`main の CI が ${run.conclusion} です ${ref}`);
      const { jobs, total_count } = get(`${repo}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`);
      const deploy = jobs.filter(j => j.name === 'deploy');
      const job = deploy[0];
      if (jobs.length !== total_count || deploy.length !== 1 || !success(job) ||
          job.run_id !== run.id || job.run_attempt !== run.run_attempt || job.head_sha !== run.head_sha)
        return failed(`公開ジョブの成功を確認できません ${ref}`);
      const steps = job.steps.filter(s => s.name === 'Deploy to GitHub Pages');
      if (steps.length !== 1 || steps[0].status !== 'completed') return failed(`公開の記録が不完全です ${ref}`);
      if (success(steps[0])) return { state: 'ok', message: `GitHub Pages の公開成功 ${ref}` };
      if (steps[0].conclusion !== 'skipped') return failed(`公開が ${steps[0].conclusion} です ${ref}`);
      cache.set(key, true); // 後続に任せた回だけ記録。再実行は別に見る
    }
    return wait;
  } catch (e) { return failed(`公開の確認に失敗しました ${e.message}`); }
}

module.exports = { checkDeploy };
