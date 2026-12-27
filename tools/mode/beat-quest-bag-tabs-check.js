#!/usr/bin/env node
// 持ち物の札(全部・武器・防具・アクセ)の数が、持っている数と合うか。新しい武器・防具・アクセを持っているのに「0」「装備はありません」と出た不具合(通し点検 N25)の見張り
//   node tools/mode/beat-quest-bag-tabs-check.js   … 中身は beat-quest-gear5-shots.js --arms full --tabs(保存は検査のブラウザの中だけ)
'use strict';
const path = require('path'), os = require('os'), fs = require('fs');
try { require('playwright'); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-bag-'));
const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'beat-quest-gear5-shots.js'), '--arms', 'full', '--tabs', '--sizes', '390x844,320x568,568x320', '--out', out], { stdio: 'inherit' });
fs.rmSync(out, { recursive: true, force: true }); process.exit(r.status === 0 ? 0 : 1);
