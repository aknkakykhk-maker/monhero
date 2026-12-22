// 大ムカデ(62話)と歯車(71・72話)を描く: node <ここ>/make.js → ../foes/art/{62,71,72}.webp
const { Scene, ramp, add, sub, mul, dot, cross, unit } = require('./solid.js'), path = require('path'); const OUT = (n) => path.join(__dirname, '../foes/art', n + '.webp');
const spline = (P, n = 24) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1, 2].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } } o.push(P[P.length - 1]); return o; };

const mukade = () => { const S = new Scene();
  const SHELL = ramp('#1b2338', '#202e50', '#324a78', '#4d70a6', '#97bbdd'), BELLY = ramp('#4a2b22', '#8a5138', '#c98a58', '#e9b983', '#f8dfb4'), LEG = ramp('#53240f', '#9c4418', '#dd7a2c', '#f2a04a', '#ffd08a'), HEAD = ramp('#4a1410', '#84261c', '#c04530', '#de6a4a', '#f7a582'), FANG = ramp('#5b4430', '#b39870', '#e8d5ac', '#f8ecd0', '#fffaf0');
  const g = (a, r) => [Math.cos(a * Math.PI / 180) * r, 24, Math.sin(a * Math.PI / 180) * r * .9];
  const P = [g(-42, 150), g(-8, 156), g(28, 156), g(64, 152), g(100, 148), g(136, 148), g(172, 144), g(208, 130), g(240, 108), [-6, 52, -78], [26, 100, -62], [30, 156, -42], [14, 212, -18], [4, 250, 8]];
  const C = spline(P), len = [0]; for (let i = 1; i < C.length; i++) len.push(len[i - 1] + Math.hypot(...sub(C[i], C[i - 1]))); const T = len[len.length - 1], at = (s) => { let i = len.findIndex((l) => l >= s); if (i < 1) i = 1; const t = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return [add(C[i - 1], sub(C[i], C[i - 1]), t), unit(sub(C[Math.min(C.length - 1, i + 3)], C[Math.max(0, i - 4)]))]; };
  let s = 14, n = 0; while (s < T - 14) { const u = s / T, w = 21 + 25 * Math.min(1, u * 1.9), [c, t] = at(s), rise = Math.max(0, Math.min(1, (u - .74) / .14)); let U = add(mul([0, 1, 0], 1 - rise), [0, .15, -1], rise); U = unit(sub(U, mul(t, dot(U, t)))); const V = cross(t, U), h = w * .66, L = w * .62;
    const ring = (d, k) => Array.from({ length: 10 }, (_, q) => { const a = (q + .5) / 10 * Math.PI * 2; return add(add(add(c, t, d * L), U, Math.cos(a) * h * k), V, Math.sin(a) * w * k); });
    for (const sd of [-1, 1]) { const w0 = Math.sin(n * 1.9 + sd) * .28, hip = add(add(c, V, sd * w * .86), U, -h * .2), knee = add(add(add(hip, V, sd * w * .78), U, h * (.4 + rise * .2)), t, w * w0), toe = add(add(add(knee, V, sd * w * .5), U, rise ? -h * .9 : 0), t, w * w0 * 1.4); if (!rise) toe[1] = Math.max(0, 3); else toe[1] -= w * .3; S.tube([hip, knee], [w * .17, w * .15], LEG, 5); S.tube([knee, add(knee, sub(toe, knee), .55), toe], [w * .16, w * .11, w * .02], LEG, 5); }
    S.loft([ring(-.95, .8), ring(-.7, .94), ring(.45, 1.05), ring(.85, .97)], (i, k) => k >= 0 && k >= 3 && k <= 6 ? BELLY : SHELL, { jit: .1 }); s += w * .98; n++; }
  // 尾の先の2本
  const [c0, t0] = at(8); for (const sd of [-1, 1]) { const V = cross(t0, [0, 1, 0]); S.tube([add(c0, V, sd * 6), add(add(add(c0, t0, -34), V, sd * 18), [0, 1, 0], 26), add(add(add(c0, t0, -52), V, sd * 14), [0, 1, 0], 62)], [8, 6, .6], LEG, 5); }
  // 頭
  const H = [2, 288, 36]; S.ball(H, [60, 49, 50], HEAD, { a: 6, b: 10, jit: .1 });
  S.ball(add(H, [0, 31, -4]), [43, 28, 38], HEAD, { a: 5, b: 8, jit: .1 });
  for (const sd of [-1, 1]) { S.tube(spline([add(H, [sd * 26, 40, 14]), add(H, [sd * 58, 78, 22]), add(H, [sd * 112, 84, 26]), add(H, [sd * 150, 48, 30])], 5), Array.from({ length: 16 }, (_, i) => 5.6 - i * .3), LEG, 5, { jit: .22 });
    S.tube(spline([add(H, [sd * 42, -20, 28]), add(H, [sd * 62, -46, 44]), add(H, [sd * 42, -72, 54]), add(H, [sd * 11, -72, 56])], 3), [13, 13.5, 13, 12, 11, 9.5, 8, 6, 4, .8], FANG, 6);
    const eye = ramp('#3a1a10', '#d99a1c', '#ffd84a', '#ffe97a', '#fff6c8'), e = (x, y, z = 47) => add(H, [sd * x, y, z]); S.poly([e(10, -4, 54), e(18, -15, 53), e(33, -13, 48), e(42, 13, 42), e(27, 6, 50)], eye, S.part(), { jit: 0, glow: 1 }); S.poly([e(20, -12, 56), e(26, -12, 55), e(29, 4, 54), e(22, 1, 56)], ramp('#2a0f0c', '#2a0f0c', '#2a0f0c', '#2a0f0c', '#2a0f0c'), S.part(), { jit: 0, glow: 1 }); }
  return S.render(OUT(62), { pitch: 27, yaw: -6, line: 2.4 }); };

const haguruma = (no, C) => { const S = new Scene(), BR = C.main, IRON = ramp('#2a3338', '#4c6068', '#7c969d', '#a9c1c5', '#e0eeee'), CU = ramp('#4d2214', '#8f4526', '#c8713f', '#e59a63', '#ffd0a0'), IN = ramp('#1d1510', '#2a1f18', '#3a2c21', '#4a392b', '#5d4a38');
  // 歯車: 輪かくを奥行きと角の落としつきで立ち上げる
  const gear = (o, R, D, n, th, col, { miss = -1, rot = 0, hole = 0, sx = 1 } = {}) => { const pts = (inset) => { const p = []; for (let i = 0; i < n; i++) for (const [a, r] of [[-.30, R], [-.19, R + D], [.19, R + D], [.30, R]]) { const q = (i + a) / n * Math.PI * 2 + rot; let rr = r - inset; if (i === miss && r > R) rr = R + D * (a < 0 ? .12 : .42) - inset; p.push([Math.cos(q) * rr, Math.sin(q) * rr]); } return p; };
    const lay = (z, i) => pts(i).map(([x, y]) => add(o, [x * sx, y, z])), id = S.part(), bv = D * .16, inner = (z, r) => pts(0).map(([x, y]) => { const q = Math.atan2(y, x); return add(o, [Math.cos(q) * r * sx, Math.sin(q) * r, z]); });
    S.loft([lay(-th, bv), lay(-th + bv, 0), lay(th - bv, 0), lay(th, bv)], col, { id, capB: false, jit: .1 });
    S.loft([lay(th, bv), inner(th, R * .93), inner(th, Math.max(1, hole + bv)), inner(th - bv * 1.4, Math.max(.5, hole))], col, { id, capA: false, capB: !hole, jit: .1 }); return id; };
  const Y = 232; gear([0, Y, 0], 108, 34, C.n, 24, BR, { miss: C.miss, rot: .16, hole: 70 });
  // 顔の皿
  S.loft([[-18, 74], [6, 74], [8, 68]].map(([z, r]) => Array.from({ length: 20 }, (_, k) => [Math.cos(k / 20 * 6.2832) * r, Y + Math.sin(k / 20 * 6.2832) * r, z])), IN, { jit: .03 });
  S.loft([[8, 74], [18, 76], [20, 70], [10, 66]].map(([z, r]) => Array.from({ length: 20 }, (_, k) => [Math.cos(k / 20 * 6.2832) * r, Y + Math.sin(k / 20 * 6.2832) * r, z])), IRON, { capA: false, capB: false, jit: .08 });
  const G = C.eye, gl = (p) => S.poly(p.map(([x, y]) => [x, Y + y, 14]), G, S.part(), { jit: 0, glow: 1 });
  for (const s of [-1, 1]) { gl([[s * 50, 26], [s * 12, 8], [s * 17, -5], [s * 32, -10], [s * 46, 0]]); S.poly([[s * 25, Y + 6, 15], [s * 31, Y + 9, 15], [s * 32, Y + 1, 15], [s * 26, Y - 1, 15]], ramp('#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'), S.part(), { jit: 0, glow: 1 }); }
  const m = [[-32, -30], [-20, -22], [-9, -32], [3, -22], [14, -32], [28, -22]]; for (let i = 0; i + 1 < m.length; i++) gl([m[i], m[i + 1], [m[i + 1][0], m[i + 1][1] - 6], [m[i][0], m[i][1] - 6]]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + .5, c = [Math.cos(a) * 91, Y + Math.sin(a) * 91]; S.loft([[22, 8], [30, 8], [33, 5]].map(([z, r]) => Array.from({ length: 6 }, (_, k) => [c[0] + Math.cos(k / 6 * 6.2832) * r, c[1] + Math.sin(k / 6 * 6.2832) * r, z])), IRON); }
  const wire = (P, r = 7.5) => { const q = spline(P, 6); S.tube(q, q.map((_, i) => r * (i % 2 ? 1.12 : .9)), CU, 7, { jit: .08 }); return q[q.length - 1]; };
  // 足(小さい歯車)と手(差し込みと、巻いた銅線)
  for (const s of [-1, 1]) { wire([[s * 44, Y - 96, -4], [s * 62, Y - 132, 6], [s * 44, Y - 158, 10], [s * 62, 34, 8]]); gear([s * 64, 30, 14], 22, 9, 8, 11, IRON, { rot: s * .3, hole: 0 }); S.loft([[24, 9], [30, 7]].map(([z, r]) => Array.from({ length: 8 }, (_, k) => [s * 64 + Math.cos(k / 8 * 6.2832) * r, 30 + Math.sin(k / 8 * 6.2832) * r, z])), BR); }
  wire([[106, Y + 4, -6], [152, Y - 14, 6], [176, Y + 24, 14], [170, Y + 70, 12]]); { const o = [170, Y + 74, 12], bx = (x, y, z, w, h, d, c) => S.loft([[0, .86], [.12, 1], [.88, 1], [1, .84]].map(([t, k]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(o, [x + a * w * k, y + h * t, z + b * d * k]))), c); bx(0, 0, 0, 21, 34, 14, IN.map((v, i) => i ? v.map((q) => Math.min(255, q * 1.7 + 14)) : v)); for (const s of [-1, 1]) bx(s * 9, 32, 0, 3.6, 24, 3.6, IRON); }
  wire([[-106, Y - 4, -6], [-150, Y + 14, 6], [-178, Y - 14, 14], [-170, Y - 52, 16], [-142, Y - 54, 18], [-138, Y - 30, 18], [-154, Y - 26, 19]]);
  return S.render(OUT(no), { pitch: 9, yaw: C.yaw, line: 2.4, size: .98 }); };
const eye1 = ramp('#1d4a55', '#4fc4d6', '#7be6f2', '#8df0fa', '#ffffff'), eye2 = ramp('#6b2a10', '#ff9a3c', '#ffb54a', '#ffc65c', '#ffffff');
(async () => { const t = Date.now(); await Promise.all([mukade(), haguruma(71, { main: ramp('#4a2d12', '#8a5a24', '#c98f3c', '#e8bd6a', '#fbe7b0'), n: 10, miss: 1, yaw: -20, eye: eye1 }), haguruma(72, { main: ramp('#1d3a3a', '#336463', '#569590', '#86c1b6', '#d0efe4'), n: 12, miss: -1, yaw: 20, eye: eye2 })]); console.log('描いた', Date.now() - t, 'ms'); })();
