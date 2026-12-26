#!/usr/bin/env node
// 研究所の強化: 鍛えている間に結果が先に分からない(名前・数字・かけらの残りは、成功・失敗の印と一緒に変わる)/ 続けて押しても二重に使わない・待たされない / 押しっぱなしは +5 で止まる
//   node tools/mode/beat-quest-lab-press-check.js   … 中身は beat-quest-lab-shots.js --press(保存は検査のブラウザの中だけ)
'use strict';
const path = require('path'), os = require('os'), fs = require('fs');
try { require('playwright'); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-lab-'));
const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'beat-quest-lab-shots.js'), '--press', '--size', '390x844,844x390', '--out', out], { stdio: 'inherit' });
fs.rmSync(out, { recursive: true, force: true }); process.exit(r.status === 0 ? 0 : 1);
