// 重さ比べの記録(ゴースト 対 スエゾー)。描く数の多い技を選んだ試合。bout-log.js と同じ形で window.__boutLog へ置く。数字は見本用の作り物
(() => {
  const T = ASSISTANT_MASMON_TECHS.species, of = (sp) => (T[sp].techs || T[sp]), get = (sp, n) => of(sp).find((x) => x.name === n), row9 = (t) => ({ ...t, dist: [].concat(t.dist != null ? t.dist : t.d) });
  const A = ['びっくり', 'ドクロビーム', 'RSF', 'Woフォーチュン', '大パンチ'], B = ['なめる', '熱視線', '歌う', 'ラブインパクト', 'しっぽアタック'], hp = { A: 1200, B: 1400 }, L = [], base = { ga: 60, gb: 60 };
  L.push({ r: 1, d: 1, ...base, ev: 'start', aHp: [1200], bHp: [1400], aMoves: [A.map((n) => row9(get('Ghost', n)))], bMoves: [B.map((n) => row9(get('Suezo', n)))] }, { r: 1, d: 1, ...base, ev: 'enter', side: 'A', i: 0, name: 'ゴースト' }, { r: 1, d: 1, ...base, ev: 'enter', side: 'B', i: 0, name: 'スエゾー' });
  for (let k = 0; k < 5; k++) for (const [side, sp, n] of [['A', 'Ghost', A[k]], ['B', 'Suezo', B[k]]]) { const t = row9(get(sp, n)), f = side === 'A' ? 'B' : 'A', dmg = k === 4 && side === 'A' ? 100 : 120; hp[f] -= dmg; L.push({ r: k + 1, d: t.dist[0], ...base, ev: 'tech', side, i: 0, ti: 0, move: t.id, name: n, kind: t.kind, p: 70, hit: true, crit: false, guarded: false, dmg, foeHp: hp[f], why: 'pick' }); }
  L.push({ r: 5, d: 1, ...base, ev: 'end', winner: 'B', reason: 'judge' }); window.__boutLog = L;
})();
