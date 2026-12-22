#!/usr/bin/env node
// 2分止まる git の命令だけを止め、ふつうの命令と、文に書いただけの物は通すかの検査。
//   node tools/hooks/slow-git-guard-check.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { judge } = require('./slow-git-guard');
const stop = ['git ls-tree -l HEAD', 'cd x; git ls-tree -rl HEAD | awk 1', 'git ls-tree -r -l origin/main', 'git ls-tree -r --long HEAD', 'time git -C /a ls-tree -lr HEAD', 'for i in 1; do git ls-tree -l HEAD; done',
  'n=$(git ls-tree -l HEAD | wc -l)', 'git fetch -q origin main chappy/beat-quest-handoff', 'git fetch origin "chappy/beat-quest-handoff"', 'git status && timeout 60 git fetch origin chappy/x'];
const pass = ['git ls-tree -r --name-only HEAD', 'git ls-tree HEAD tools/ui', 'git ls-files -z | xargs -0 stat', 'git fetch -q origin main', 'git fetch -q --depth=1 origin chappy/x', 'git fetch --depth 1 --filter=blob:none origin chappy/x',
  'git commit -m "git ls-tree -l を止める"', "echo 'git ls-tree -l HEAD'", "cat > a <<'E'\ngit ls-tree -l HEAD\nE\necho 1", 'grep -n "x" a; git push origin chappy/x', 'git log chappy/x', 'SLOW_GIT_OK=1 git ls-tree -l HEAD', 'ls -l', '', undefined];
for (const c of stop) assert.ok(judge(c), '止めるはず: ' + c);
for (const c of pass) assert.equal(judge(c), '', '通すはず: ' + c);
const run = input => spawnSync('node', [path.join(__dirname, 'slow-git-guard.js')], { input, encoding: 'utf8' }).status;
for (const input of ['', 'こわれた入力', '{}', JSON.stringify({ tool_name: 'Read', tool_input: { command: 'git ls-tree -l HEAD' } })]) assert.equal(run(input), 0, 'こわれた入力やほかの道具では止めない');
const set = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '.claude', 'settings.json'), 'utf8'));
assert.ok(JSON.stringify(set.hooks.PreToolUse).includes('slow-git-guard.js'), '.claude/settings.json に登録されていない');
console.log(`OK: 2分止まる git の命令だけを止める(止める ${stop.length} 例・通す ${pass.length} 例)`);
