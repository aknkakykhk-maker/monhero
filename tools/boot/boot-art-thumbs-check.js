#!/usr/bin/env node
// 起動画面の背景のぼかし版(index.html の TITLE_THUMBS)が、今のタイトルの絵から作ったものと同じかを見る。
// 違ったら: node tools/boot/boot-art-thumbs.js で作り直す(2026-12-10 r1210-002)
require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, 'boot-art-thumbs.js'), '--check'], { stdio: 'inherit' });
