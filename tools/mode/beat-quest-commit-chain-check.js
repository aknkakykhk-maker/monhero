#!/usr/bin/env node
// ビートクエストのまとめ書きで、2つの操作を続けて行い、どちらでも書けない・途中で落ちる時に、払いと結果がそろい、防具の段も残る事を確かめる。
//   node tools/mode/beat-quest-commit-chain-check.js   … 中身は monster-hero/src/parts/80-screen-rhythm-quest.jsx を読む beat-quest-commit-check.js の「続けて」
'use strict';
process.argv[2] = '続けて';
require('./beat-quest-commit-check.js');
