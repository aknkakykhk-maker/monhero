#!/usr/bin/env node
// ビートクエスト 第2話から先の教え方(r1226-344)を、本物の画面で通す。第1話は beat-quest-ep1-flow-check.js
//   node tools/mode/beat-quest-teach-later-check.js … 第2・3・4・6・7話を並べて通す(約2分)
// 見張る事: ガッツ(足りない → ためる → 戻った)・鈴の技・行動の順番・技セット・合体技・ヘイト・かばう・弱らせる技・大技の構えが、その話で出る
//   1つの番に説明が2つ続かない / 指す物が見える / 話を最後まで通せる / 画面のエラーが無い
// 始めの保存は tools/mode/lib/beat-quest-teach-states.json(前の話を --save で終えた所の、ビートクエストの分だけ)。話の作りが変わって合わなくなったら、第1話から --save で取り直す
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const STATES = require('./lib/beat-quest-teach-states.json'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-teach-'));
// 第7話だけ成績70%(2026-12-30 までは60%。毎ラウンドに戻るガッツが25 → 5になり、いつも1つ目の技だけを出すこの通しでは、60%だとボスに負けて話を終えられない。ふつうに技を選べば60%でも勝てる): 85%だと、クリティカルの運で、大技の来る4ラウンド目より前にボスを倒す事がある(7回に3回)。その時は「受け止める用意ができました」の番が来ない。
//   70%でも運が悪いと負けるので(6回に1回)、戦いの運の種を決め、味方の番のたびにライフを戻す(2026-12-30。遅い台では操作の順がずれて、種だけではそろわなかった)。見る事は変えていない
//   第6話も同じ(2026-12-31): 第1章の敵を強くした(#11322・#11329)ので、いつも1つ目の技だけを出すこの通しでは、運が悪いとボスに負けて話を終えられない
const RUNS = [['Mocchi', 2, '390x844', '--low'], ['Tiger', 3, '844x390', '--both'], ['Tiger', 3, '320x568'], ['Mocchi', 4, '390x844'], ['Mocchi', 6, '320x568', '--seed', '11', '--sturdy'], ['Mocchi', 7, '390x844', '--fast', '--brace', '--rate', '0.7', '--seed', '11', '--sturdy'], ['Mocchi', 7, '320x568', '--fast', '--brace', '--rate', '0.7', '--seed', '11', '--sturdy'] /* 縦の短い画面: 戦場が低くても、大技の予告を消さない */];
Promise.all(RUNS.map(([p, ep, z, ...more]) => new Promise((done) => {
  const key = `${p}-${ep - 1}`, f = path.join(dir, `${key}.json`); fs.writeFileSync(f, JSON.stringify(STATES[key]));
  const c = spawn(process.execPath, [path.join(__dirname, 'beat-quest-ep1-flow-check.js'), '--pick', p, '--ep', String(ep), '--state', f, '--size', z, ...(more.includes('--rate') ? [] : ['--rate', '0.85']), ...more]); let t = '';
  c.stdout.on('data', (d) => { t += d; }); c.stderr.on('data', (d) => { t += d; }); c.on('close', (n, sig) => { if (n && !/^NG/m.test(t)) console.log(`NG: 第${ep}話の通しが途中で終わった(${n || sig}) — ${(/^.*Error.*$/m.exec(t) || [''])[0].slice(0, 300)} … ${t.slice(-600)}`); console.log(t.split('\n').filter((x) => /^(OK|NG|SKIP)/.test(x)).join('\n')); done(n || sig ? 1 : 0); });
}))).then((l) => { fs.rmSync(dir, { recursive: true, force: true }); const n = l.filter(Boolean).length; console.log(n ? `\n${n}話 NG` : '\nすべてOK'); process.exit(n ? 1 : 0); });
