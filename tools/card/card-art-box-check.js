#!/usr/bin/env node
// 助手の立ち絵の範囲の表(84-screen-card-battle.jsx の CARD_ART_KNOWN_BOX)が、今の絵と合っているかだけを見る短い検査(約3秒)。
//   同じ確かめは card-rules-check.js にもあるが、対戦を何百回も回すので長く(1分半〜4分)、助手の絵を替えた PR では選ばれなかった
//   (2026-12-26: #10989 の CI は緑なのに、束ねた後で赤になった)。絵を触ったら run-checks.js の FORCE_CHECKS でこちらを必ず回す
//   直し方: node tools/card/card-art-box-build.js で表を書き直す
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');
const r = spawnSync(process.execPath, [path.join(__dirname, 'card-art-box-build.js'), '--check'], { encoding: 'utf8' });
process.stdout.write(r.stdout || ''); process.stderr.write(r.stderr || '');
process.exit(r.status === 0 ? 0 : 1);
