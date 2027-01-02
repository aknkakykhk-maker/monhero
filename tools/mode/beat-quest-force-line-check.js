#!/usr/bin/env node
// 地図と戦いに出る推奨の総合力が、今の難しさに合っているか。準備した人を第1話から進ませて測り直し、本体の表(BEAT_QUEST_FORCE_LINE)と比べる。
//   敵の強さ・育ち方・武器を変えて落ちたら、beat-quest-force-line.js --samples 3 --back 10 で測り直して、表を直す
'use strict';
const { execFileSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { Q } = require('./beat-quest-port-run');
let ng = 0; const ok = (name, good, d = '') => { console.log((good ? 'OK ' : 'NG ') + name + (d ? ' — ' + d : '')); if (!good) ng++; };
// --back 10 … 10話手前の弱い隊にも戦わせる。楽な話は、強い隊だけだと全部勝ってしまい、勝てる線が出ない
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-line-')), file = path.join(dir, 'line.json');
execFileSync(process.execPath, [path.join(__dirname, 'beat-quest-force-line.js'), '--samples', '2', '--last', '30', '--back', '10', '--json', file], { stdio: 'ignore' });
const rows = JSON.parse(fs.readFileSync(file, 'utf8')); fs.rmSync(dir, { recursive: true });
const port = rows.filter((r) => r.no > 10), show = (L, f) => L.map((r) => r.no + ':' + f(r)).join(' ');
ok('第2章からの全部の話で、勝てる線が測れた', port.length === 20 && port.every((r) => r.line));
ok('推奨は、準備した人が5回に4回勝てる総合力の±15%', port.every((r) => Math.abs(r.need[1] / r.line - 1) <= .15), show(port, (r) => (r.need[1] / r.line).toFixed(2)));
ok('準備した人は、第2章からの全部の話で推奨の近くにいる', port.every((r) => Q.beatQuestDanShift(r.force / r.need[1]) <= 0), show(port, (r) => (r.force / r.need[1]).toFixed(2)));
// 譜面の段は、見せる推奨とは別の数で決める(beatQuestDanForce)。表に合わせて譜面をむずかしくしない
const dan = (r) => Q.beatQuestDanShift(r.force / Q.beatQuestDanForce(Q.beatQuestForceNeed(r.no), r.no));
ok('準備した人の譜面は、第2章からの全部の話で「やさしい」か「ふつう」', port.every((r) => dan(r) <= 0), show(port, dan));
const near = Array.from({ length: 21 }, (_, i) => Q.beatQuestDanForce(Q.beatQuestForceNeed(i + 10), i + 10));
ok('譜面の段を決める数は、第10話から第30話まで飛ばずに上がる', near.every((v, i) => !i || (v > near[i - 1] && v < near[i - 1] * 1.1)), near.join(' '));
// 第1章は、準備しない人が基準(beat-quest-force-check.js)。準備した人はどの話も推奨より上で、必ず勝てる
ok('第1章は、準備した人なら推奨を上回り、必ず勝てる', rows.filter((r) => r.no > 1 && r.no <= 10).every((r) => r.force > r.need[1] && r.p === 1));
console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
