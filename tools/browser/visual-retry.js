// 撮り比べ(visual-compare-check.js)で、1回だけ撮り直す画面を選ぶ。
// 違いが出た画面と、撮れなかった画面(絵がそろう前に時間が切れた、など)。2回目も違う・撮れないなら赤のまま(2026-12-24)。
// 撮れなかった画面が多いときは、たまたまではなく手順や画面が壊れているので、撮り直しに時間を使わず、そのまま赤にする
'use strict';
const MISSED_MAX = 10;
const has = (list, sc, tag) => list.some((x) => x.id === sc.id && x.size === tag);
// pairs: [[場面, 大きさ], …] / diffs・missed: [{ id, size }, …]
function retryPairs(pairs, diffs, missed) {
  const lost = pairs.filter(([sc, tag]) => has(missed, sc, tag) && !has(diffs, sc, tag));
  const again = pairs.filter(([sc, tag]) => has(diffs, sc, tag) || (lost.length <= MISSED_MAX && has(lost.map(([s, t]) => ({ id: s.id, size: t })), sc, tag)));
  return { again, lost: lost.length <= MISSED_MAX ? lost.length : 0 };
}
module.exports = { retryPairs, MISSED_MAX };
