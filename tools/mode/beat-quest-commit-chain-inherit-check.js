#!/usr/bin/env node
// ビートクエストのまとめ書きで、2つの操作を続ける試しのうち、2つ目が「継承」の残りの組を確かめる(beat-quest-commit-chain-check.js と分けて、1本を60秒に収める)。
//   node tools/mode/beat-quest-commit-chain-inherit-check.js   … 中身は monster-hero/src/parts/80-screen-rhythm-quest.jsx を読む beat-quest-commit-check.js の「続けて継承」
'use strict';
process.argv[2] = '続けて継承';
require('./beat-quest-commit-check.js');
