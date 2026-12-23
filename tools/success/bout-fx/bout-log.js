// 見本の試合の記録(もちまる 対 ゴウリキ)。前と後で同じ物を流す。数字は見本用の作り物で、ゲームの計算は使わない
(() => {
  const mv = (sp, ids) => ids.map((id) => { const t = ASSISTANT_MASMON_TECHS.species[sp].find((x) => x.id === id), d = t.dist != null ? t.dist : t.d; return { ...t, dist: Array.isArray(d) ? d : [d] }; });
  const L = [], HP = { A: 1150, B: 820 }, G = { A: 62, B: 58 }; let d = 2, r = 1; const row = (o) => L.push({ r, d, ga: G.A, gb: G.B, ...o });
  const tech = (side, move, name, kind, guts, o) => { const f = side === 'A' ? 'B' : 'A'; G[side] = Math.max(0, G[side] - guts); if (o.hit) HP[f] = Math.max(0, HP[f] - o.dmg); row({ ev: 'tech', side, i: 0, ti: 0, move, name, kind, p: o.p, hit: !!o.hit, crit: !!o.crit, guarded: !!o.guarded, dmg: o.dmg || 0, foeHp: HP[f], why: 'pick' }); };
  row({ ev: 'start', aHp: [1150], bHp: [820], aMoves: [mv('Mocchi', ['sk-0402', 'sk-0401', 'sk-0405', 'sk-0404', 'sk-0403', 'sk-0414'])], bMoves: [mv('Golem', ['sk-0294', 'sk-0293', 'sk-0297', 'sk-0292', 'sk-0299'])] }); row({ ev: 'enter', side: 'A', i: 0, name: 'もちまる' }); row({ ev: 'enter', side: 'B', i: 0, name: 'ゴウリキ' });
  d = 1; G.A -= 6; row({ ev: 'move', side: 'A', i: 0, why: 'near', step: -1, to: 1, guts: G.A, cost: 6 });
  tech('A', 'sk-0401', 'もちき', 'pow', 24, { hit: 1, dmg: 128, p: 78 });
  G.A += 12; G.B += 10; tech('B', 'sk-0293', 'でこぴん', 'pow', 19, { hit: 1, dmg: 164, p: 64 });
  r = 2; G.A += 14; tech('A', 'sk-0405', 'ぺろりん', 'wise', 21, { hit: 0, p: 71 });
  G.A += 3; row({ ev: 'guard', side: 'A', i: 0, name: 'ガード', guts: G.A }); G.B += 18; tech('B', 'sk-0297', 'アッパー', 'pow', 30, { hit: 1, guarded: 1, dmg: 41, p: 58 });
  G.B += 16; G.B -= 10; row({ ev: 'blow', side: 'B', i: 0, ti: 0, name: '吹き飛ばし', guts: G.B, cost: 10 }); d = 3; row({ ev: 'move', side: 'A', i: 0, why: 'blown', step: 1, to: 3, guts: G.A, by: 'foe' });
  r = 3; G.A += 9; row({ ev: 'charge', side: 'A', i: 0, guts: G.A }); G.B += 10; G.A -= 6; d = 2; row({ ev: 'move', side: 'B', i: 0, why: 'near', step: -1, to: 2, guts: G.B, cost: 6 });
  G.A += 24; tech('A', 'sk-0404', 'さくら吹雪', 'wise', 26, { hit: 1, dmg: 98, p: 70 });
  G.B += 14; tech('B', 'sk-0292', 'のびーるパンチ', 'pow', 23, { hit: 1, dmg: 132, p: 55 });
  d = 3; row({ ev: 'move', side: 'A', i: 0, why: 'far', step: 1, to: 3, guts: G.A, cost: 6 });
  r = 4; G.A += 32; G.B += 22; tech('A', 'sk-0403', 'モッチ砲', 'wise', 25, { hit: 1, crit: 1, dmg: 226, p: 66 });
  tech('B', 'sk-0299', '大でこぴん', 'pow', 36, { hit: 0, p: 41 });
  r = 5; G.A += 45; tech('A', 'sk-0414', '超モッチ砲', 'wise', 50, { hit: 1, dmg: 368, p: 58 });
  row({ ev: 'ko', side: 'B', i: 0, name: 'ゴウリキ' }); row({ ev: 'end', winner: 'A', reason: 'ko' });
  window.__boutLog = L; window.__boutGuts = { 'sk-0401': 24, 'sk-0293': 19, 'sk-0405': 21, 'sk-0297': 30, 'sk-0404': 26, 'sk-0292': 23, 'sk-0403': 25, 'sk-0299': 36, 'sk-0414': 50 };
  if (window.__boutDist) { const q = L.slice(0, 3), g = L[3].guts; [0, 1, 2, 3].forEach((k) => q.push({ ...L[3], d: k, to: k, guts: g }, { ...L[3], ev: 'charge', d: k })); window.__boutLog = [...q, ...L.slice(-1)]; } // 4つの間合いを並べて見る(--dist)
  // 技の札に出す命中(見本の値)
  window.__boutPct = { もんた: 81, もちき: 78, ぺろりん: 71, さくら吹雪: 70, モッチ砲: 66, 超モッチ砲: 58, キック: 68, でこぴん: 64, アッパー: 58, のびーるパンチ: 55, 大でこぴん: 41 };
})();
// 1つの技だけの短い記録(全部の技を撮る時)。間合いは、その技が届く所
window.__boutOne = ({ sp, name, foe, res = 'hit' }) => { const T = ASSISTANT_MASMON_TECHS.species, t = (T[sp].techs || T[sp]).find((x) => x.name === name), d = [].concat(t.dist)[0], base = { r: 1, d, ga: 50, gb: 50 }, m = { ...t, dist: [].concat(t.dist) }; window.__boutLog = [{ ...base, ev: 'start', aHp: [1000], bHp: [1000], aMoves: [[m]], bMoves: [[]] }, { ...base, ev: 'enter', side: 'A', i: 0 }, { ...base, ev: 'tech', side: 'A', i: 0, ti: 0, move: t.id, name, kind: t.kind, p: 70, hit: res !== 'evade', guarded: res === 'guard', crit: false, dmg: 60 + t.rank * 45, foeHp: 800, why: 'pick' }, { ...base, ev: 'end', winner: 'A', reason: 'judge' }]; };
