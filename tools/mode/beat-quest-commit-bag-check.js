#!/usr/bin/env node
// 防具とアクセを130個持ち、袋に入りきらない品が周回の記録にある時の、まとめて分解(武器も)と着け替えが、書き込みのどこで止まっても「する前」か「した後」に丸ごとそろう事を確かめる。
//   node tools/mode/beat-quest-commit-bag-check.js   … 中身は monster-hero/src/parts/80-screen-rhythm-quest.jsx を読む beat-quest-commit-check.js の「袋の外」
'use strict';
process.argv[2] = '袋の外';
require('./beat-quest-commit-check.js');
