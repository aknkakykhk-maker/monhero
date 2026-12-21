// 広い検査を台に分けるときの重さを、直近の CI で実際にかかった時間から決める。
//   run-checks.js が環境変数 MH_CHECK_TIMES_DIR のフォルダを読む(中身は CI が取り寄せた、直近の wide-checks の結果)。
// 決めるのは分け方だけ。検査の選び方・「重い検査は夜だけ」の線・合否は今までどおり run-checks-times.json と各検査が決める。
// どの台も同じ結果を同じ順で読むので、台ごとに別々に計算しても分け方は食い違わない(漏れ・重複は wide-checks-merge.js も見る)。
'use strict';
const fs = require('fs');
const path = require('path');

// 通った検査の秒数の真ん中の値。前に通っただけで回していない物(0秒)と、落ちた回は数えない
function fromResults(docs) {
  const seen = new Map();
  for (const doc of docs) for (const r of (doc && Array.isArray(doc.results) ? doc.results : [])) {
    if (!r || typeof r.command !== 'string' || r.status !== 'OK' || r.reused || !Number.isFinite(r.sec) || r.sec < 0 || r.sec > 7200) continue;
    if (!seen.has(r.command)) seen.set(r.command, []);
    seen.get(r.command).push(r.sec);
  }
  const times = {};
  for (const [command, list] of [...seen].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    list.sort((a, b) => a - b);
    times[command] = list[Math.floor(list.length / 2)];
  }
  return times;
}
function recentTimes(dir = process.env.MH_CHECK_TIMES_DIR) {
  if (!dir) return {};
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  const times = fromResults(files.map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))));
  console.log(`台の分け方: 直近 ${files.length} 回の実績から ${Object.keys(times).length} 本の時間を使う`);
  return times;
}
module.exports = { fromResults, recentTimes };
