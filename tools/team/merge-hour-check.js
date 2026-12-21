'use strict';
// GitHubへは接続せず、PRの取得順と取り込み順がずれた時の見回りを確かめる。
const assert = require('node:assert/strict');
const h = require('./merge-hour');
const now = Date.parse('2026-01-02T00:00:00+09:00');
const ago = s => new Date(now - s * 1000).toISOString();
const sha = 'b'.repeat(40);
const header = '| 依頼ID | 担当 | 作業枝 | 先端SHA | 準備日時 | 更新日時 | 状態 | PR | 記録 |\n| --- | --- |';
const line = (n, state, ready = '2026-01-01 22:00') =>
  `| id${n} | 担当 | b${n} | ${sha} | ${ready} | 2026-01-01 23:59 | ${state} | [#${n}](url) | 済 |`;
const table = [header, line(1, 'マージ済み'), line(2, 'マージ済み', '2026-01-01 23:59'),
  line(3, '準備済み', '2026-01-01'), line(4, '準備済み'), line(5, '保留')].join('\n');
const pull = (n, sec) => ({ number: n, head: { ref: 'b' + n, sha }, created_at: ago(sec + n),
  merged_at: ago(sec), updated_at: ago(sec) });
const prs = [pull(2, 3600), { ...pull(3, 5), merged_at: null }, pull(1, 20)];
const run = (id, sec) => ({ id, head_sha: sha, created_at: ago(sec), head_branch: 'b1', run_attempt: 2 });
const runs = [run(3, 20), run(1, 30), run(2, 21), run(4, 10)];
function get(route) {
  if (route.includes('/contents/')) return { content: Buffer.from(table).toString('base64'), encoding: 'base64' };
  if (route.includes('/pulls?')) return prs;
  if (route.includes('/actions/')) return { total_count: runs.length, workflow_runs: runs };
  throw Error(route);
}
const summary = h.collect(get, 'owner/name', now);
assert.deepEqual(summary.mergedHour, [1]); // 1時間ちょうどは前の枠
assert.deepEqual(summary.fromPr, { n: 2, median: 1.5, p90: 2 });
assert.deepEqual(summary.fromReady, { n: 1, median: 7180, p90: 7180 });
assert.deepEqual(summary.attempts, { matched: 1, extra: 1 }); // 同じ番号の再実行や範囲外の記録を足さない
assert.deepEqual([summary.next, summary.waiting, summary.undated, summary.oldestMin, summary.held], ['id3', 2, 1, 120, 1]);
assert.match(h.format(summary), /処理中が空いて/);
assert.match(h.format(h.summary(table, [], now)), /1時間取り込みなし/);
assert.doesNotMatch(h.format(h.summary(table.replace('準備済み', '処理中'), [], now)), /処理中が空いて/);
assert.equal(h.summary(table.replace(sha, 'a'.repeat(40)), h.recent(() => prs, now), now).fromReady.n, 0);
assert.deepEqual(h.times(Array.from({ length: 20 }, (_, i) => 20 - i)), { n: 20, median: 10.5, p90: 18 });
const pages = Array.from({ length: 100 }, (_, n) => ({ ...pull(101 + n, n + 1), updated_at: ago(1) }));
assert.equal(h.recent(route => route.endsWith('page=1') ? pages : [pull(1, 1)], now).length, 101);
assert.throws(() => h.recent(() => pages, now), /並び/);
assert.throws(() => h.collect(() => null, 'owner/name', now), /順番表/);
assert.throws(() => h.recent(() => null, now), /取得/);
assert.equal(h.attempts(() => null, h.recent(() => prs, now)), null);
assert.equal(h.attempts(() => ({ total_count: 5, workflow_runs: runs }), h.recent(() => prs, now)), null);
console.log('OK: 直近の取り込み件数・待ち時間・記録の欠落と重複を確認');
