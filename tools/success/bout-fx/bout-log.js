// 見本の試合の記録(もちまる 対 ゴウリキ)。前と後で同じ物を流す。数字は見本用の作り物で、ゲームの計算は使わない
(() => {
  const L = msxBoutSampleLog(); // 中身は monster-hero/src/parts/56-monsuc-boutperf.jsx(デバッグの「重さ比べ」と同じ試合)
  window.__boutLog = L; window.__boutGuts = { 'sk-0401': 24, 'sk-0293': 19, 'sk-0405': 21, 'sk-0297': 30, 'sk-0404': 26, 'sk-0292': 23, 'sk-0403': 25, 'sk-0299': 36, 'sk-0414': 50 };
  if (window.__boutDist) { const q = L.slice(0, 3), g = L[3].guts; [0, 1, 2, 3].forEach((k) => q.push({ ...L[3], d: k, to: k, guts: g }, { ...L[3], ev: 'charge', d: k })); window.__boutLog = [...q, ...L.slice(-1)]; } // 4つの間合いを並べて見る(--dist)
  // 技の札に出す命中(見本の値)
  window.__boutPct = { もんた: 81, もちき: 78, ぺろりん: 71, さくら吹雪: 70, モッチ砲: 66, 超モッチ砲: 58, キック: 68, でこぴん: 64, アッパー: 58, のびーるパンチ: 55, 大でこぴん: 41 };
})();
// 1つの技だけの短い記録(全部の技を撮る時)。間合いは、その技が届く所
window.__boutOne = ({ sp, name, foe, res = 'hit' }) => { const T = ASSISTANT_MASMON_TECHS.species, t = (T[sp].techs || T[sp]).find((x) => x.name === name), d = [].concat(t.dist)[0], base = { r: 1, d, ga: 50, gb: 50 }, m = { ...t, dist: [].concat(t.dist) }; window.__boutLog = [{ ...base, ev: 'start', aHp: [1000], bHp: [1000], aMoves: [[m]], bMoves: [[]] }, { ...base, ev: 'enter', side: 'A', i: 0 }, { ...base, ev: 'tech', side: 'A', i: 0, ti: 0, move: t.id, name, kind: t.kind, p: 70, hit: res !== 'evade', guarded: res === 'guard', crit: false, dmg: 60 + t.rank * 45, foeHp: 800, why: 'pick' }, { ...base, ev: 'end', winner: 'A', reason: 'judge' }]; };
