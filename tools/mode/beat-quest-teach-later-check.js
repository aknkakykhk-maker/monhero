#!/usr/bin/env node
// ビートクエスト 第2話から先の教え方(r1226-344)を、本物の画面で通す。第1話は beat-quest-ep1-flow-check.js
//   node tools/mode/beat-quest-teach-later-check.js … 第2・3・4・6・7話の7通りを全部通す
// 見張る事: ガッツ(足りない → ためる → 戻った)・鈴の技・行動の順番・技セット・合体技・ヘイト・かばう・弱らせる技・大技の構えが、その話で出る
//   1つの番に説明が2つ続かない / 指す物が見える / 話を最後まで通せる / 画面のエラーが無い
// 始めの保存は tools/mode/lib/beat-quest-teach-states.json(前の話を --save で終えた所の、ビートクエストの分だけ)。話の作りが変わって合わなくなったら、第1話から --save で取り直す
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const STATES = require('./lib/beat-quest-teach-states.json');
// 第7話だけ成績70%(2026-12-30 までは60%。毎ラウンドに戻るガッツが25 → 5になり、いつも1つ目の技だけを出すこの通しでは、60%だとボスに負けて話を終えられない。ふつうに技を選べば60%でも勝てる): 85%だと、クリティカルの運で、大技の来る4ラウンド目より前にボスを倒す事がある(7回に3回)。その時は「受け止める用意ができました」の番が来ない。
//   70%でも運が悪いと負けるので(6回に1回)、戦いの運の種を決め、味方の番のたびにライフを戻す(2026-12-30。遅い台では操作の順がずれて、種だけではそろわなかった)。見る事は変えていない
//   第6話も同じ(2026-12-31): 第1章の敵を強くした(#11322・#11329)ので、いつも1つ目の技だけを出すこの通しでは、運が悪いとボスに負けて話を終えられない
// 第7話は1つずつ別の台に配れるようにする。指定なしでは長い物から、手元の1台には5枚まで（7枚同時は第7話が時間切れ、4枚では後半の待ちが長かった）。
const parts = require('../ci/parts').pick(['ep7-390', 'ep7-320', 'ep6', 'ep3', 'ep2-4']);
const seventh = (size) => ['Mocchi', 7, size, '--fast', '--brace', '--rate', '0.7', '--seed', '11', '--sturdy'];
const cases = {
  'ep7-390': [seventh('390x844')],
  'ep7-320': [seventh('320x568')], // 縦の短い画面でも大技の予告を消さない
  ep6: [['Mocchi', 6, '320x568', '--seed', '11', '--sturdy']],
  ep3: [['Tiger', 3, '844x390', '--both'], ['Tiger', 3, '320x568']],
  'ep2-4': [['Mocchi', 2, '390x844', '--low'], ['Mocchi', 4, '390x844']],
};
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-teach-'));
const run = ([p, ep, z, ...more]) => new Promise((done) => {
  const key = `${p}-${ep - 1}`, f = path.join(dir, `${key}-${z}.json`);
  fs.writeFileSync(f, JSON.stringify(STATES[key]));
  const c = spawn(process.execPath, [path.join(__dirname, 'beat-quest-ep1-flow-check.js'), '--pick', p, '--ep', String(ep), '--state', f, '--size', z, ...(more.includes('--rate') ? [] : ['--rate', '0.85']), ...more]);
  let t = '';
  c.stdout.on('data', (d) => { t += d; }); c.stderr.on('data', (d) => { t += d; });
  c.on('close', (n, sig) => {
    if (n !== 0 && !/^NG/m.test(t)) console.log(`NG: 第${ep}話の通しが途中で終わった(${sig || n}) — ${(/^.*Error.*$/m.exec(t) || [''])[0].slice(0, 300)} … ${t.slice(-600)}`);
    console.log(t.split('\n').filter((x) => /^(OK|NG|SKIP)/.test(x)).join('\n'));
    done(n !== 0);
  });
});
(async () => {
  const queue = parts.flatMap((key) => cases[key]);
  let failed = 0;
  try {
    await Promise.all(Array.from({ length: Math.min(5, queue.length) }, async () => {
      while (queue.length) if (await run(queue.shift())) failed++;
    }));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(failed ? `\n${failed}話 NG` : '\nすべてOK');
  process.exitCode = failed ? 1 : 0;
})();
