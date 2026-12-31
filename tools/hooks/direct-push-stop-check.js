#!/usr/bin/env node
// PR が開いている枝への素の git push と、直の PR 作りだけを止め、ほかは通すかの検査(GitHub は作り物)。
//   node tools/hooks/direct-push-stop-check.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { judge } = require('./direct-push-stop');
const PR = { 'claude/work': 7, 'codex-x': 8 };
const io = { branch: d => (/handoff/.test(d) ? 'chappy/beat-quest-handoff' : 'claude/work'), ours: d => !/other/.test(d), pr: ref => PR[ref] || 0 };
const at = (c, x = io) => judge(c, '/repo', x);
const API = 'repos/aknkakykhk-maker/monhero/pulls';
const stop = ['git push', 'git push origin', 'git push -u origin claude/work', 'git push origin HEAD', 'git push origin HEAD:claude/work', 'git push -q origin claude/work:refs/heads/claude/work', 'git push --force-with-lease origin claude/work',
  'git add -A && git commit -m "x" && git push -u origin claude/work 2>&1 | tail -3', 'cd /repo; git push', 'git -C /repo push origin codex-x', 'timeout 60 git push origin "claude/work"', 'GIT_X=1 git push', 'git push -o ci.skip origin claude/work', 'for i in 1 2; do git push origin claude/work && break; done',
  `gh api ${API} -f title=x -f head=claude/new -f base=main`, `gh api -X POST ${API} --input a.json`, `gh api "${API}" -f title="題" -F draft=true`, 'DIRECT_PUSH= git push', 'DIRECT_PUSH="" git push'];
const pass = ['git push origin claude/no-pr', 'git push origin HEAD:chappy/beat-quest-handoff', 'cd /tmp/handoff && git push', 'git -C /tmp/handoff push', 'git -C /other push origin claude/work', 'cd "$DIR" && git push', 'git push origin "$BRANCH"', 'git push origin art/inbox',
  'git push origin --delete claude/work', 'git push origin :claude/work', 'git push --dry-run origin claude/work', 'git push --tags', 'git commit -m "git push を止める"', "echo 'git push'", "cat > a <<'E'\ngit push\nE\necho 1", 'git status', 'git stash push', 'DIRECT_PUSH="道具が壊れている" git push', "DIRECT_PUSH='急ぎ' git push origin claude/work",
  'node tools/ctx.js ci-turn push', 'node tools/ctx.js ship "題"', `gh api ${API}?state=open`, `gh api ${API}/7`, `gh api -X PATCH ${API}/7 -f title=x`, `gh api -X GET ${API} -f state=open`, `gh api ${API}/7/comments -f body=x`, 'gh api repos/other/repo/pulls -f title=x', '', undefined];
for (const c of stop) assert.ok(at(c), '止めるはず: ' + c);
for (const c of pass) assert.equal(at(c), '', '通すはず: ' + c);
assert.match(at('git push'), /#7[\s\S]*ci-turn push[\s\S]*--red-ok[\s\S]*DIRECT_PUSH/);
// 確かめられない時は通す(送れなくしない)
assert.equal(at('git push', { ...io, pr: () => null }), '');
assert.equal(at('git push', { ...io, branch: () => null }), '');
assert.equal(at('git push', { ...io, branch: () => '' }), '');
const run = input => spawnSync('node', [path.join(__dirname, 'direct-push-stop.js')], { input, encoding: 'utf8' }).status;
for (const input of ['', 'こわれた入力', '{}', JSON.stringify({ tool_name: 'Read', tool_input: { command: 'git push' } }), JSON.stringify({ tool_name: 'Bash', cwd: '/', tool_input: { command: 'git push' } })]) assert.equal(run(input), 0, 'こわれた入力・ほかの道具・ほかの場所では止めない');
const set = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '.claude', 'settings.json'), 'utf8'));
assert.ok(JSON.stringify(set.hooks.PreToolUse).includes('direct-push-stop.js'), '.claude/settings.json に登録されていない');
console.log(`OK: PR が開いている枝への素の push と直の PR 作りだけを止める(止める ${stop.length} 例・通す ${pass.length} 例)`);
