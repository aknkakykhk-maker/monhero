#!/usr/bin/env node
// 本体の切れ端(monster-hero/game/*.js)をつなぐと game-system.compiled.js と1バイトも違わないか、
// index.html の GAME_CHUNKS(版・大きさ)と合っているかを見る(2026-12-11 r1211-031)。直すのは node tools/build.js
require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, 'game-chunks.js'), '--check'], { stdio: 'inherit' });
