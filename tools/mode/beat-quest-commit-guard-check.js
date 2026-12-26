#!/usr/bin/env node
// ビートクエストの記録のそろい方(書く順番・話の印・読み方)を確かめる。
//   node tools/mode/beat-quest-commit-guard-check.js   … 中身は monster-hero/src/parts/80-screen-rhythm-quest.jsx を読む beat-quest-commit-check.js の「そろえ」
'use strict';
process.argv[2] = 'そろえ';
require('./beat-quest-commit-check.js');
