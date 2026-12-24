#!/usr/bin/env node
// ビートクエストの防具とアクセ・武器の刻印の支払いが、書き込みのどこで止まっても「する前」か「した後」のどちらかに丸ごとそろう事を確かめる。
//   node tools/mode/beat-quest-commit-craft-check.js   … 中身は monster-hero/src/parts/80-screen-rhythm-quest.jsx を読む beat-quest-commit-check.js の「防具とアクセ」
'use strict';
process.argv[2] = '防具とアクセ';
require('./beat-quest-commit-check.js');
