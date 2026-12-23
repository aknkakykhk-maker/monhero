// star-long.js: スターバースト・ストリームの長い版の見本(本体には入れない)。bout-bench.js --demo "$(cat star-long.js); starLong('イ')"
//   速い所の速さは今のまま(前 0.873・後ろ 0.704)。holds = [振り付けの時刻, 幅, 足す本当のms]、n = 最後の一気に足す斬撃の数
function starLong(kind) {
  const T = MSX_FX_MOVES.kenshi['スターバースト・ストリーム'], O = {
    'イ': { lead: 400, after: 810, n: 8, gap: 24, holds: [[-565, 25, 50], [-470, 80, 220], [-240, 100, 130], [22, 10, 50], [156, 10, 50], [272, 12, 50], [404, 14, 50], [478, 10, 60], [574, 14, 60], ['m', 12, 60], [1020, 60, 60], [1366, 14, 90], [1572, 40, 90], [1835, 60, 60]] },
    'ウ': { lead: 700, after: 1510, n: 20, gap: 22, holds: [[-565, 25, 100], [-470, 80, 370], [-240, 100, 230], [22, 10, 80], [156, 10, 80], [272, 12, 80], [404, 14, 80], [478, 10, 90], [574, 14, 90], ['m', 12, 110], [1020, 60, 120], [1366, 14, 160], [1572, 40, 160], [1835, 60, 100]] },
  }[kind], X = T.X = O.n * O.gap, sh = (v, c = 926) => (v >= c ? v + X : v), str = (s) => s.split('|').map((g) => { const w = g.trim().split(/\s+/); w[0] = sh(+w[0]); return w.join(' '); }), H = msxHs;
  const m0 = T.m, extra = [...Array(O.n)].map((_, i) => 904 + O.gap * (i + 1)); T.m = [...m0.slice(0, 15), ...extra, ...m0.slice(15).map((v) => v + X)];
  const put = (a, f) => [...a.slice(0, 15), ...extra.map((_, i) => f(i)), a[15]];
  T.A = put(T.A, (i) => msxFr((i * 2.39996 + 0.5) / Math.PI) * Math.PI); T.O = put(T.O, (i) => (i % 2 ? 1 : -1) * (0.04 + 0.34 * H(i * 5 + 2))); T.D = put(T.D, () => 28); T.ord = null;
  T.sil = [...T.sil.slice(0, 4), ...extra.map((_, i) => i).filter((i) => i % 3 === 2).map((i) => [15 + i, (i % 2 ? 1 : -1) * (0.35 + 0.3 * H(i)), 0.1 + 0.6 * H(i * 3), (i % 2 ? -1 : 1) * 0.14, i % 2 ? 2.1 : -0.8, i % 2 ? -0.9 : 1.9]), [15 + O.n, ...T.sil[4].slice(1)]];
  T.k = str(T.k).join(' | '); T.cam = str(T.cam).join(' | ').replace('| 550 x.12 d.70 y.10 |', `| 550 x.12 d.72 y.10 | 660 x.13 d1.0 y.12 | ${904 + X} x.13 d1.0 y.12 |`); // 連撃が長いので、相手をまん中に置く
  const rx = str(T.rx), at = rx.findIndex((g) => +g.split(' ')[0] >= 926 + X); rx.splice(at, 0, ...extra.map((t, i) => `${t} r${i % 2 ? '-' : ''}.${i % 3 ? '09' : '12'} y.${25 + (i % 2)} l`)); T.rx = rx.join(' | ');
  for (const h of ['R', 'L']) T[h] = T[h].map((v) => [sh(v[0]), ...v.slice(1)]);
  T.marks = Object.fromEntries(Object.entries(T.marks).map(([k, v]) => [k, sh(v)])); T.len += X; T.night += X; T.lead = O.lead; window.__MSX_AFTER = O.after;
  // 振り付けの時刻 → 本当の時刻
  const h = O.holds.map(([q, w, ms]) => [q === 'm' ? 926 + X + 16 : q > 926 ? q + X : q, w, ms]), up = [[0, 3.4, 21.6], ...h.filter((x) => x[0] > 0)], dn = h.filter((x) => x[0] < 0).reverse(), P = [[0, 0]]; let r = 0, q = 0;
  for (const [a, w, ms] of up) { r += (a - q) * 0.704; if (a > q) P.push([a, r]); r += w * 0.704 + ms; q = a + w; P.push([q, r]); } P.push([T.len, r + (T.len - q) * 0.704]); r = 0; q = 0;
  for (const [a, w, ms] of dn) { r -= (q - a - w) * 0.873; P.unshift([a + w, r]); r -= w * 0.873 + ms; q = a; P.unshift([q, r]); } P.unshift([-960, r - (q + 960) * 0.873]); T.time = P;
  window.__STAR = { front: -P[0][1], back: P[P.length - 1][1], X };
}
