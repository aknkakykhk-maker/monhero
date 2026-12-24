// 小さな立体描画: 面で割った形に光を当て、細い濃色の線を付けて絵にする(外の素材は使わない)
const path = require('path'), sharp = require(path.resolve(__dirname, '../../../../tools/node_modules/sharp'));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// 色は [線, 影, 中, 明, 光]
const ramp = (...c) => c.map(hex);
class Scene {
  constructor() { this.f = []; this.id = 0; this.seed = 7; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  part() { return ++this.id; }
  poly(pts, col, id, o = {}) { this.f.push({ pts, col, id, j: (this.rnd() - .5) * (o.jit ?? .14), glow: o.glow, soft: o.soft }); }
  // 輪(点の並び)をつないで面にする。colAt(輪の番号, 角の番号) で面ごとに色を変えられる
  loft(rings, col, o = {}) { const id = o.id || this.part(), n = rings[0].length, c = (i, k) => typeof col === 'function' ? col(i, k) : col;
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) { const a = rings[i][k], b = rings[i][(k + 1) % n], d = rings[i + 1][k], e = rings[i + 1][(k + 1) % n]; this.poly([a, b, e, d], c(i, k), id, o); }
    if (o.capA !== false) this.poly([...rings[0]].reverse(), c(0, -1), id, o); if (o.capB !== false) this.poly(rings[rings.length - 1], c(rings.length - 1, -2), id, o); return id; }
  // 折れ線に沿った角ばった管
  tube(ps, rs, col, sides = 6, o = {}) { let up = o.up || [0, 0, 1]; const rings = ps.map((p, i) => { const t = unit(sub(ps[Math.min(ps.length - 1, i + 1)], ps[Math.max(0, i - 1)])); let u = sub(up, mul(t, dot(up, t))); if (Math.hypot(...u) < .1) u = sub([1, 0, 0], mul(t, t[0])); u = unit(u); up = u; const s = cross(t, u); return Array.from({ length: sides }, (_, k) => { const a = (k + .5) / sides * Math.PI * 2; return add(add(p, u, Math.cos(a) * rs[i]), s, Math.sin(a) * rs[i]); }); }); return this.loft(rings, col, o); }
  ball(c, r, col, o = {}) { const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r], A = o.a || 5, B = o.b || 9, rings = []; for (let i = 1; i < A; i++) { const p = i / A * Math.PI; rings.push(Array.from({ length: B }, (_, k) => { const q = (k + (i % 2) * .5) / B * Math.PI * 2; return add(c, [Math.sin(p) * Math.cos(q) * rx, Math.cos(p) * ry, Math.sin(p) * Math.sin(q) * rz]); })); } return this.loft(rings, col, o); }
  async render(file, { pitch = 20, yaw = 0, light = [-.5, .75, .62], fit = [940, 910], size = 1, line = 2.6, quality = 90 } = {}) {
    const W = 2000, cp = Math.cos(pitch * Math.PI / 180), sp = Math.sin(pitch * Math.PI / 180), cy = Math.cos(yaw * Math.PI / 180), sy = Math.sin(yaw * Math.PI / 180);
    const cam = ([x, y, z]) => { const X = x * cy + z * sy, Z = -x * sy + z * cy; return [X, y * cp - Z * sp, y * sp + Z * cp]; };
    const L = unit(light), F = this.f.map((f) => ({ ...f, p: f.pts.map(cam) })); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const f of F) for (const [x, y] of f.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const k = Math.min(fit[0] / (x1 - x0), fit[1] / (y1 - y0)) * size * 2, ox = W / 2 - (x0 + x1) / 2 * k, oy = W * .96 + y0 * k;
    const zb = new Float32Array(W * W).fill(-1e9), ib = new Int32Array(W * W), rgb = new Float32Array(W * W * 3), lb = new Array(W * W), hgt = (y1 - y0);
    for (const f of F) { const q = f.p, nr = [0, 0, 0]; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; nr[0] += (a[1] - b[1]) * (a[2] + b[2]); nr[1] += (a[2] - b[2]) * (a[0] + b[0]); nr[2] += (a[0] - b[0]) * (a[1] + b[1]); } let N = unit(nr); if (N[2] < 0) N = mul(N, -1);
      let s = dot(N, L) * .66 + .25 + f.j; const C = f.col, v = Math.max(0, Math.min(2.999, s * 3)); let c = f.glow ? C[3] : mix(C[1 + Math.floor(v)] || C[4], C[Math.min(4, 2 + Math.floor(v))], Math.pow(v % 1, 1.6));
      const S = q.map(([x, y, z]) => [x * k + ox, oy - y * k, z]);
      for (let t = 1; t + 1 < S.length; t++) { const [a, b, d] = [S[0], S[t], S[t + 1]], ar = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]); if (Math.abs(ar) < 1e-6) continue; const X0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))), X1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], d[0]))), Y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))), Y1 = Math.min(W - 1, Math.ceil(Math.max(a[1], b[1], d[1])));
        for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const w1 = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / ar, w2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / ar; if (w1 < -.0005 || w2 < -.0005 || w1 + w2 > 1.0005) continue; const z = a[2] + (b[2] - a[2]) * w1 + (d[2] - a[2]) * w2, i = y * W + x; if (z <= zb[i]) continue; zb[i] = z; ib[i] = f.id; lb[i] = f; const tx = f.glow ? 1 : 1 + .016 * (Math.sin(x * .011 + 1.7 * Math.sin(y * .009)) + Math.sin(y * .017 + 1.9 * Math.sin(x * .013 + 2))) - .05 * (y / W - .5); rgb[i * 3] = c[0] * tx; rgb[i * 3 + 1] = c[1] * tx; rgb[i * 3 + 2] = c[2] * tx; } } }
    // 手前の物が落とす陰(重なりの下を少し暗く)と、細い線
    const out = Buffer.alloc(W * W * 4), R = Math.round(line / 2 * 2), gap = hgt * .035;
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!lb[i]) continue; let e = 0, oc = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) { const nx = Math.round(x + dx * R), ny = Math.round(y + dy * R); if (nx < 0 || ny < 0 || nx >= W || ny >= W) { e = 1; continue; } const n = ny * W + nx; if (!lb[n]) e = Math.max(e, 1); else if (ib[n] !== ib[i] && zb[n] > zb[i]) e = Math.max(e, .85); }
      for (const [dx, dy] of [[-9, -11], [-16, -20], [0, -20], [-22, -8]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0) continue; const n = ny * W + nx; if (lb[n] && ib[n] !== ib[i] && zb[n] - zb[i] > gap * .25) oc += .25; }
      const C = lb[i].col[0]; let c = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]; if (oc && !lb[i].glow) c = mix(c, mix(C, lb[i].col[1], .6), oc * .62); if (e) c = mix(c, C, e * .9); for (let q = 0; q < 3; q++) out[i * 4 + q] = Math.max(0, Math.min(255, c[q])); out[i * 4 + 3] = 255; }
    await sharp(out, { raw: { width: W, height: W, channels: 4 } }).resize(1000, 1000, { kernel: 'lanczos3' }).webp({ quality, alphaQuality: 95 }).toFile(file); }
}
module.exports = { Scene, ramp, add, sub, mul, dot, cross, unit };
