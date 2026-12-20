// main の修正依頼と手元の表示専用。既存の knownFail・再試行・終了コードとは独立。
'use strict';
const { spawnSync } = require('child_process');
const { createHash } = require('crypto');
const fs = require('fs');
const repo = 'aknkakykhk-maker/monhero';
const marker = '<!-- monhero-main-repair-v1 ';
const maxAge = 36 * 3600e3;

function api(endpoint, data, method = 'POST') {
  const args = ['api', 'repos/' + repo + '/' + endpoint];
  if (data) args.push('-X', method, '--input', '-');
  const r = spawnSync('gh', args, { input: JSON.stringify(data), encoding: 'utf8',
    timeout: process.env.GITHUB_ACTIONS ? 30000 : 5000, maxBuffer: 8 << 20 });
  if (r.status !== 0) throw new Error('GitHub の修正依頼を' + (data ? '更新' : '取得') + 'できません');
  return JSON.parse(r.stdout);
}

// 数字・件数・追加の失敗も区別。出力が切れた場合や時間切れは断定しない。
function signature(r) {
  const lines = r.failLines;
  if (r.status !== 'NG' || !Array.isArray(lines) || !lines.length || lines.length >= 80) return null;
  return createHash('sha256').update(JSON.stringify([r.command, lines])).digest('hex');
}

function snapshot(report, run, perf) {
  if (!report || !report.complete || report.onMain !== true || report.shards !== 4 ||
      !report.planned || !Array.isArray(report.results) || report.planned !== report.results.length) return null;
  if (report.results.some(r => !['NG', 'OK', 'TIMEOUT', 'MISSING'].includes(r.status))) return null;
  const failures = report.results.filter(r => !['OK', 'SKIP'].includes(r.status))
    .map(r => ({ command: r.command, status: r.status, hash: signature(r) }))
    .sort((a,b) => a.command.localeCompare(b.command));
  return { ...run, at: report.at, failures, perf };
}

function findRepair(kind, items) {
  for (const item of items) {
    if (item.pull_request || item.user.login !== 'github-actions[bot]' || !item.body?.startsWith(marker)) continue;
    const end = item.body.indexOf(' -->');
    if (end < 0) continue;
    const state = JSON.parse(item.body.slice(marker.length, end));
    if (state.kind === kind) return { number: item.number, state };
  }
  return null;
}
function findOpen(kind, request = api) {
  for (let page = 1; ; page++) {
    const items = request('issues?creator=github-actions%5Bbot%5D&state=open&per_page=100&page=' + page);
    const match = findRepair(kind, items);
    if (match || items.length < 100) return match;
  }
}

function forDisplay(file = process.env.MH_MAIN_REPAIRS_FILE) {
  return file ? findRepair('nightly', JSON.parse(fs.readFileSync(file, 'utf8'))) : findOpen('nightly');
}

function render(state) {
  const { kind, sha, id, failures, perf, since } = state;
  const title = '【修正依頼】main の' + (kind === 'build' ? 'ビルド' : kind === 'collection' ? '夜間検査の集計' : '夜間検査');
  const rows = [];
  let area;
  for (const r of failures) {
    const next = r.command.includes('/') ? r.command.split('/')[0] : '共通';
    if (area !== next) rows.push('', '### ' + next);
    area = next;
    rows.push('- [ ] ' + r.status + ' `' + r.command + '`');
  }
  if (perf) rows.push('', '### 演奏', '- [ ] 演奏の重さの比べ (nightly-perf)');
  const body = [marker + JSON.stringify(state) + ' -->', '窓口へ。各検査の担当部で引き受け、担当・修正PRをコメントに記録してください。',
    '初回 ' + since + ' / [今回の検査](https://github.com/' + repo + '/actions/runs/' + id + ') / main ' + sha,
    '', ...rows, '', '本文は自動更新。次の完全な検査で通った項目を外し、全件解消で閉じます。'].join('\n');
  return { title, body };
}

function sync(state, request = api) {
  const open = findOpen(state.kind, request);
  if (open && open.state.id > state.id) return; // 古い実行の押し直し
  if (!state.failures.length && !state.perf) {
    if (open) request('issues/' + open.number, { state: 'closed', state_reason: 'completed' }, 'PATCH');
    return;
  }
  const doc = render({ ...state, since: open?.state.since || state.at });
  if (open) request('issues/' + open.number, doc, 'PATCH');
  else request('issues', doc);
}

function describe(bad, source, now = Date.now()) {
  if (!source) return [];
  const { state, number } = source;
  const age = now - Date.parse(state.at);
  if (!(age >= 0 && age <= maxAge)) return [];
  const lines = [];
  for (const r of bad) {
    const old = state.failures.find(x => x.command === r.command);
    if (!old) continue;
    const same = old.hash && old.hash === signature(r);
    lines.push((same ? '元から落ちている(この変更のせいではない)' : 'main でも失敗・同じ原因かは未確認') +
      ' ' + r.command + ' (main ' + state.sha.slice(0, 10) + ' / 修正依頼 #' + number + '・合否は従来どおり)');
  }
  return lines;
}

function printFailures(bad, opts, failLinesOf) {
  if (!bad.length || opts.lane || (process.env.GITHUB_ACTIONS && process.env.GITHUB_EVENT_NAME !== 'pull_request')) return;
  try {
    const lines = describe(bad.map(r => ({ ...r, failLines: r.failLines || failLinesOf(r.output) })), forDisplay());
    for (const line of lines) console.log(line);
  } catch { console.log('main の修正依頼との比較はできませんでした（合否に影響なし）'); }
}

function main(env) {
  if (env.GITHUB_REPOSITORY !== repo || env.GITHUB_REF !== 'refs/heads/main' || !env.GITHUB_ACTIONS) return;
  const run = { id: Number(env.GITHUB_RUN_ID), sha: env.GITHUB_SHA, at: new Date().toISOString() };
  if (env.GITHUB_EVENT_NAME === 'push') {
    if (['success', 'failure'].includes(env.BUILD_RESULT)) sync({ ...run, kind: 'build',
      failures: env.BUILD_RESULT === 'failure' ? [{ command: 'build', status: 'NG' }] : [] });
    return;
  }
  if (!['schedule','workflow_dispatch'].includes(env.GITHUB_EVENT_NAME)) return;
  const report = fs.existsSync(process.argv[2]) && JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const state = snapshot(report, { ...run, kind: 'nightly' }, env.PERF_RESULT !== 'success');
  if (state) sync(state);
  // 台の欠けや集計自体の失敗は「全件直った」にせず、調査依頼に分ける。
  sync({ ...run, kind: 'collection', failures: state ? [] : [{ command: 'nightly-checks 集計の確認', status: 'NG' }] });
}

module.exports = { signature, snapshot, findOpen, forDisplay, render, sync, describe, printFailures };
if (require.main === module) main(process.env);
