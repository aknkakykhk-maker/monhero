#!/usr/bin/env node
// 助手の全身画の「画面に出す版」(images/assistant/fullbody-view/)が、原本(fullbody/)とそろっているかを見る(2026-12-05 r1205-010 案B)。
//   本体は python3 tools/assistant/fullbody-view-make.py --check(無い・大きさ違い・余分・data/assistants.js の ASSISTANT_FULLBODY_VIEW との食い違い)。
//   落ちたら: python3 tools/assistant/fullbody-view-make.py --write で作り直し、出た一覧を ASSISTANT_FULLBODY_VIEW へ写す
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');
const r = spawnSync('python3', [path.join(__dirname, 'fullbody-view-make.py'), '--check'], { encoding: 'utf8' });
if (r.error) { console.log('SKIP: python3 が無い'); process.exit(0); }
process.stdout.write((r.stdout || '') + (r.stderr || ''));
process.exit(r.status === 0 ? 0 : 1);
