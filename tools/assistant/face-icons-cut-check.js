#!/usr/bin/env node
// 助手の顔アイコン(monster-hero/images/assistant/**/face/*.PNG)212枚が、社長が選んだ切り方(r1223-432・465)の表
//   tools/assistant/face-icons-crops.json のとおりかを見る。前の切り方や、別の絵に戻ったら1枚でも落ちる。本体は face-icons-cut.py
//   node tools/assistant/face-icons-cut-check.js
const { spawnSync } = require('child_process');
const path = require('path');
const r = spawnSync('python3', [path.join(__dirname, 'face-icons-cut.py')], { stdio: 'inherit' });
process.exit(r.status == null ? 1 : r.status);
