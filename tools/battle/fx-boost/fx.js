// モンヒロバトルの演出の強化の見本(2026-12-22・枝 claude/battle-fx-boost-proto だけ。ゲーム本体には入っていない)
// 時刻 t(ms)を渡すと、その瞬間の絵を1枚の canvas に描く。乱数は種つきなので、いつ描いても同じ絵になる。
//   作り: 技 = 属性(ELEM・当たりの形)× 動き方(move)× 強さ(power 1 ふつう / 2 必殺技 / 3 とどめ)の組み合わせ。技ごとに絵を作らない
//   光は全部この場で描く線と多角形(画像は今ある images/fx/battle/ の絵だけ)。画面全体のぼかしは使わない
(() => {
  const TAU = Math.PI * 2;
  const rnd = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const prog = (t, at, dur) => cl((t - at) / dur);
  const live = (t, at, dur) => t >= at && t < at + dur;
  const out3 = (u) => 1 - Math.pow(1 - u, 3);
  const in3 = (u) => u * u * u;
  const back = (u) => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
  // 属性の色 [芯, 主, 濃い所]
  const ELEM = {
    slash: ['#fff7ed', '#fb7185', '#881337'], strike: ['#fffbeb', '#fb923c', '#9a3412'], fire: ['#fef3c7', '#f97316', '#b91c1c'],
    bolt: ['#fefce8', '#facc15', '#7c3aed'], ice: ['#f0fdff', '#67e8f9', '#1d4ed8'], water: ['#eff6ff', '#38bdf8', '#1e40af'],
    dark: ['#f5d0fe', '#a855f7', '#1e0b36'], magic: ['#fff1f9', '#f472b6', '#86198f'], holy: ['#fffef0', '#fde68a', '#b45309'],
    // フロリエルの見本2案(花吹雪の剣舞 / 咲く氷の大輪)
    florA: ['#ffffff', '#f9a8d4', '#7c5cd6'], florB: ['#ffffff', '#a5e8ff', '#5b6fe0'],
  };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  let c;
  const add = (f) => { c.save(); c.globalCompositeOperation = 'lighter'; f(); c.restore(); };
  const poly = (pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
  // 先が細い線(根元 → 先)
  const taper = (x0, y0, x1, y1, w0, w1, fill) => { const a = Math.atan2(y1 - y0, x1 - x0), s = Math.sin(a), k = Math.cos(a);
    poly([[x0 - s * w0 / 2, y0 + k * w0 / 2], [x1 - s * w1 / 2, y1 + k * w1 / 2], [x1 + s * w1 / 2, y1 - k * w1 / 2], [x0 + s * w0 / 2, y0 - k * w0 / 2]], fill); };
  const glow = (x, y, r, col, a) => { if (r <= 0 || a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.4, rgba(col, a * .45)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  const ring = (x, y, r, w, col, a, ry = 1) => { if (w <= .2 || a <= 0) return; c.beginPath(); c.ellipse(x, y, r, r * ry, 0, 0, TAU); c.lineWidth = w; c.strokeStyle = rgba(col, a); c.stroke(); };
  // 三日月の斬り跡。u0〜u1 = 弧のうち見えている所
  const crescent = (x, y, R, rot, span, w, u0, u1, fill) => { if (u1 <= u0) return; const N = 22, A = [], B = [];
    for (let i = 0; i <= N; i++) { const u = lerp(u0, u1, i / N), a = rot + (u - .5) * span, v = Math.sin(Math.PI * (i / N)) * w; A.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); B.unshift([x + Math.cos(a) * (R - v), y + Math.sin(a) * (R - v)]); }
    poly(A.concat(B), fill); };
  const slashMark = (x, y, len, rot, w, p, col, bend = 1) => { // p 0→1: 走る → 細くなって消える
    const h = out3(cl(p / .35)), fade = 1 - cl((p - .35) / .65); if (fade <= 0) return; const R = len * .95, span = 1.15;
    const cx = x - Math.cos(rot) * R * bend, cy = y - Math.sin(rot) * R * bend;
    crescent(cx, cy, R * 1.03, rot, span * 1.06, w * 1.9 * fade, 0, h, rgba(col[2], .85));
    add(() => { crescent(cx, cy, R, rot, span, w * 1.25 * fade, 0, h, rgba(col[1], .95)); crescent(cx, cy, R * .995, rot, span * .94, w * .6 * fade, 0, h, col[0]); }); };
  // 稲妻(折れ線+枝)
  const bolt = (x0, y0, x1, y1, seed, w, col, a = 1, branch = 2) => { const r = rnd(seed); let pts = [[x0, y0], [x1, y1]]; let off = Math.hypot(x1 - x0, y1 - y0) * .16;
    for (let k = 0; k < 5; k++) { const n = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], q = (r() - .5) * 2 * off, d = Math.hypot(bx - ax, by - ay) || 1; n.push([(ax + bx) / 2 - (by - ay) / d * q, (ay + by) / 2 + (bx - ax) / d * q], pts[i]); } pts = n; off *= .52; }
    const line = (lw, st) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = lw; c.strokeStyle = st; c.lineJoin = 'miter'; c.stroke(); };
    add(() => { line(w * 3.4, rgba(col[2], .5 * a)); line(w * 1.6, rgba(col[1], .95 * a)); line(w * .6, rgba('#ffffff', a)); });
    for (let b = 0; b < branch; b++) { const p = pts[6 + Math.floor(r() * (pts.length - 12))], an = Math.atan2(y1 - y0, x1 - x0) + (r() - .5) * 2.2, L = Math.hypot(x1 - x0, y1 - y0) * (.16 + r() * .2); bolt(p[0], p[1], p[0] + Math.cos(an) * L, p[1] + Math.sin(an) * L, seed * 7 + b + 1, w * .5, col, a, 0); } };
  // 飛び散る火花・しずく・かけら(1つの線か多角形)
  const sparks = (x, y, w, n, seed, o) => { const r = rnd(seed), { v = 420, g = 500, life = 420, size = 4, col, kind = 'line', dir = null, arc = TAU, drag = 2.6 } = o;
    for (let i = 0; i < n; i++) { const a = dir == null ? r() * TAU : dir + (r() - .5) * arc, sp = v * (.35 + r() * .8), L = life * (.55 + r() * .6), s = size * (.5 + r()), spin = r() * 9; const p = w / L; if (p < 0 || p >= 1) { continue; }
      const T = w / 1000, k = (1 - Math.exp(-drag * T)) / drag, px = x + Math.cos(a) * sp * k, py = y + Math.sin(a) * sp * k + g * T * T / 2, vx = Math.cos(a) * sp * Math.exp(-drag * T), vy = Math.sin(a) * sp * Math.exp(-drag * T) + g * T;
      if (kind === 'line') add(() => { taper(px, py, px - vx * .05, py - vy * .05, s * (1 - p), 0, rgba(i % 3 ? col[1] : col[0], 1 - p * p)); });
      else if (kind === 'drop') { const an = Math.atan2(vy, vx); c.save(); c.translate(px, py); c.rotate(an); c.fillStyle = rgba(i % 3 ? col[1] : col[0], 1 - p); c.beginPath(); c.ellipse(0, 0, s * 1.5, s * .8, 0, 0, TAU); c.fill(); c.restore(); }
      else { c.save(); c.translate(px, py); c.rotate(spin + T * 7 * (i % 2 ? 1 : -1)); const q = s * 1.5; poly([[-q, 0], [-q * .2, -q * .7], [q, -q * .1], [q * .2, q * .8]], rgba(i % 3 ? col[1] : col[0], 1 - p * p)); c.restore(); } } };
  const star = (x, y, r0, r1, n, rot, fill, seed = 3) => { const r = rnd(seed), pts = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, R = i % 2 ? r0 : r1 * (.65 + r() * .5); pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); } poly(pts, fill); };
  // 画面のふちから中心へ向かう集中線
  const speedLines = (x, y, seed, n, inner, col, a) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const an = r() * TAU, L = inner * (.9 + r() * .7); taper(x + Math.cos(an) * 900, y + Math.sin(an) * 900, x + Math.cos(an) * L, y + Math.sin(an) * L, 16 + r() * 26, 0, rgba(col, a * (.5 + r() * .5))); } };
  const sheets = {};
  const sheet = (k, p, x, y, size, rot = 0, a = 1) => { const sh = BATTLE_FX_RENEW_SHEETS[k], im = sheets[k]; if (!im || p < 0 || p >= 1) return; const f = Math.min(sh.n - 1, Math.floor(p * sh.n)), w = im.naturalWidth / sh.n, h = im.naturalHeight; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); c.drawImage(im, f * w, 0, w, h, -size / 2, -size / 2 * h / w, size, size * h / w); c.restore(); };

  // ---- 属性ごとの当たりの形(w = 当たってからの ms・k = 大きさ) ----
  const IMPACT = {
    slash(x, y, w, k, S) { const col = ELEM.slash; [[-.42, -34], [-.42, 0], [-.42, 34]].forEach(([r, o], i) => { const p = (w - i * 26) / 340; if (p >= 0 && p < 1) slashMark(x + o * k * .82, y - o * k * .5, 150 * k, r + Math.PI, 10 * k, p, col); });
      sparks(x, y, w, 12 * k, S + 1, { col, v: 560 * k, dir: 2.5, arc: 1.3, life: 380, size: 5 }); },
    strike(x, y, w, k, S) { const col = ELEM.strike, p = w / 300; if (p < 1) { const s = out3(cl(p * 1.6)), f = 1 - cl((p - .3) / .7); star(x, y, 30 * k * s, 118 * k * s * (.4 + f * .6), 9, .3, rgba(col[2], f), S); star(x, y, 24 * k * s, 96 * k * s * (.4 + f * .6), 9, .3, rgba(col[1], f), S); star(x, y, 18 * k * s, 62 * k * s * f, 9, .3, rgba(col[0], f), S); }
      const q = cl(w / 420); ring(x, y, lerp(20, 135, out3(q)) * k, 15 * (1 - q) * k, col[1], 1 - q); sparks(x, y + 10, w, 13 * k, S + 2, { col: ['#fde68a', '#a16207', '#000000'], kind: 'shard', v: 430 * k, g: 900, life: 560, size: 6 }); },
    fire(x, y, w, k, S) { const col = ELEM.fire, p = w / 620; if (p < 1) { const up = out3(cl(p * 2.4)), f = 1 - cl((p - .45) / .55); add(() => glow(x, y, 135 * k * up, col[1], .55 * f));
      [[col[2], 1.12], [col[1], .9], ['#fbbf24', .62], [col[0], .34]].forEach(([cc, m], L) => { const r = rnd(S + 5), N = 7, W = 84 * k * m * (.7 + up * .3), H = 175 * k * m * up, base = y + 62 * k, pts = [[x - W, base]];
        for (let i = 0; i < N; i++) { const u = (i + .5) / N, wob = Math.sin(w / 55 + i * 2.1 + L) * 9 * k, mid = 1 - Math.pow(Math.abs(u - .5) * 2, 1.6) * .72; pts.push([x - W + u * 2 * W + wob * 1.2, base - H * mid * (.72 + r() * .4) * (.25 + f * .75)]); if (i < N - 1) pts.push([x - W + (i + 1) / N * 2 * W + wob * .4, base - H * mid * .38 * f]); } pts.push([x + W, base], [x + W * .5, base + 20 * k * m], [x - W * .5, base + 20 * k * m]); poly(pts, rgba(cc, f)); }); }
      sparks(x, y + 20 * k, w, 16 * k, S + 3, { col: [col[0], '#fbbf24'], v: 330 * k, g: -260, dir: -Math.PI / 2, arc: 2.2, life: 700, size: 4.5 }); },
    bolt(x, y, w, k, S) { const col = ELEM.bolt; [[0, 0, 0], [150, -46, 30], [270, 40, 14]].slice(0, k > 1.1 ? 3 : 1).forEach(([at, dx, dy], i) => { const v = w - at; if (v < 0 || v > 230) return; const a = v < 60 ? 1 : 1 - (v - 60) / 170, sd = S + i * 31 + Math.floor(v / 45); bolt(x + dx * 2.6 + 30, y - 330, x + dx, y + 26 + dy, sd, 6.5 * k * (.6 + a * .4), col, a, 3);
        const e = out3(cl(v / 120)); add(() => glow(x + dx, y + 26 + dy, 96 * k * e, col[1], .7 * a)); for (let j = 0; j < 5; j++) { const an = j * TAU / 5 + i + .4, L = (70 + (j * 37 + i * 23) % 50) * k * e; bolt(x + dx, y + 26 + dy, x + dx + Math.cos(an) * L, y + 26 + dy + Math.sin(an) * L * .8, sd * 3 + j, 2.6 * k, col, a, 0); } });
      if (w > 120 && w < 620) { const r = rnd(S + Math.floor(w / 60)); for (let j = 0; j < 3; j++) { const an = r() * TAU, R = 40 + r() * 36; bolt(x + Math.cos(an) * R, y + Math.sin(an) * R, x + Math.cos(an + .8) * R, y + Math.sin(an + .8) * R, S + j + Math.floor(w / 60) * 9, 1.8, col, 1 - (w - 120) / 500, 0); } }
      sparks(x, y + 20, w, 12 * k, S + 4, { col, v: 520 * k, life: 380, size: 4 }); },
    ice(x, y, w, k, S) { const col = ELEM.ice, hold = 330, r = rnd(S + 6), g = back(cl(w / 150)), br = w > hold; if (!br) { add(() => glow(x, y, 120 * k, col[1], .35 * g)); for (let i = 0; i < 11; i++) { const o = [0, 10, 1, 9, 2, 8, 3, 7, 4, 6, 5][i] - 5, an = -Math.PI / 2 + o * .17 + (r() - .5) * .1, L = (112 + r() * 34) * k * g * (1 - Math.abs(o) * .1), W = (15 + r() * 8) * k, bx = x + o * 8 * k, by = y + 58 * k, tx = bx + Math.cos(an) * L, ty = by + Math.sin(an) * L, s = Math.sin(an), q = Math.cos(an), mx = lerp(bx, tx, .62), my = lerp(by, ty, .62);
          poly([[bx, by], [mx - s * W, my + q * W], [tx, ty]], rgba('#c8f5ff', .62)); poly([[bx, by], [mx + s * W, my - q * W], [tx, ty]], rgba('#3b9be8', .55)); poly([[bx, by], [mx - s * 2, my + q * 2], [tx, ty], [mx + s * 2, my - q * 2]], 'rgba(255,255,255,.9)'); c.lineWidth = 1.6; c.strokeStyle = 'rgba(240,253,255,.85)'; c.beginPath(); c.moveTo(bx, by); c.lineTo(mx - s * W, my + q * W); c.lineTo(tx, ty); c.lineTo(mx + s * W, my - q * W); c.closePath(); c.stroke(); } }
      else { const v = w - hold; sparks(x, y - 10, v, 26 * k, S + 7, { col: [col[0], '#7dd3fc'], kind: 'shard', v: 520 * k, g: 760, life: 520, size: 8 }); const q = cl(v / 320); ring(x, y, lerp(40, 150, out3(q)) * k, 9 * (1 - q), col[0], 1 - q); } },
    water(x, y, w, k, S) { const col = ELEM.water, p = w / 540; if (p < 1) { const e = out3(cl(p * 1.9)), f = 1 - cl((p - .5) / .5), rise = Math.sin(Math.PI * cl(.16 + p * .8)), base = y + 60 * k; ring(x, base, lerp(20, 132, e) * k, 12 * f, col[0], f, .28);
      // 根元から左右へ巻き上がる波(三日月)を、濃い → 明るい → 白で重ねる
      add(() => glow(x, base - 40 * k, 120 * k * e, col[1], .3 * f)); [[92, 0, 26], [66, 1, 22], [44, 2, 17]].forEach(([R, j, th]) => { const q = cl((p - j * .05) * 2.1), RR = R * k * (.75 + .4 * e); [-1, 1].forEach((sd) => { const cx = x + sd * (RR - 6), rot = sd > 0 ? Math.PI * 1.33 : -Math.PI * .33, h0 = 0, h1 = out3(q); const go = (w0, fill) => (sd > 0 ? crescent(cx, base, RR, rot, 2.2, w0, h0, h1, fill) : crescent(cx, base, RR, rot, -2.2, w0, h0, h1, fill)); go(th * k * 1.5 * f + 2, rgba('#1d4ed8', .85 * f)); go(th * k * 1.05 * f, rgba(j === 1 ? '#7dd3fc' : '#0ea5e9', .95 * f)); go(th * k * .38 * f, `rgba(255,255,255,${.95 * f})`); }); }); }
      sparks(x, y + 20 * k, w, 24 * k, S + 8, { col, kind: 'drop', v: 500 * k, g: 1150, dir: -Math.PI / 2, arc: 2.2, life: 720, size: 6 }); },
    dark(x, y, w, k, S) { const col = ELEM.dark; if (w < 170) { const q = 1 - w / 170; ring(x, y, 145 * k * q + 10, 13 * (1 - q) + 4, col[1], 1 - q * .5); } const p = (w - 60) / 420; if (p > 0 && p < 1) { const f = 1 - p; c.fillStyle = rgba('#0b0414', .8 * f); c.beginPath(); c.arc(x, y, 74 * k * out3(cl(p * 3)), 0, TAU); c.fill(); [[.75, 0], [2.35, 45], [-.1, 90]].forEach(([r, at]) => { const v = (w - 60 - at) / 330; if (v >= 0 && v < 1) slashMark(x, y, 150 * k, r, 20 * k, v, ['#f0abfc', '#9333ea', '#12041f']); }); }
      sparks(x, y, w - 60, 14 * k, S + 9, { col: ['#e9d5ff', '#7e22ce'], kind: 'shard', v: 400 * k, g: -120, life: 560, size: 6 }); },
    magic(x, y, w, k, S) { const col = ELEM.magic, p = w / 480; if (p < 1) { const e = out3(p); add(() => { glow(x, y, 150 * k * e, col[1], .7 * (1 - p)); star(x, y, 9 * k, 120 * k * e, 4, Math.PI / 4 * 0, rgba(col[0], 1 - p), S); star(x, y, 9 * k, 74 * k * e, 4, Math.PI / 4, rgba(col[1], 1 - p), S); }); ring(x, y, 120 * k * e, 9 * (1 - p), col[1], 1 - p); ring(x, y, 82 * k * e, 5 * (1 - p), col[0], 1 - p); } const r = rnd(S + 10); for (let i = 0; i < 12 * k; i++) { const a = r() * TAU, R = (40 + r() * 110) * k * out3(cl(w / 600)), b = 1 - cl((w - r() * 180) / 480); if (b > 0) add(() => star(x + Math.cos(a) * R, y + Math.sin(a) * R, 2, 13 * b, 4, 0, rgba(i % 2 ? col[0] : col[1], b), i)); } },
  };
  IMPACT.holy = (x, y, w, k, S) => { const col = ELEM.holy, p = w / 480; if (p < 1) { const f = 1 - p; add(() => { taper(x, y - 420, x, y + 60 * k, 95 * k * f, 66 * k * f, rgba(col[1], .6 * f)); taper(x, y - 420, x, y + 60 * k, 40 * k * f, 24 * k * f, rgba(col[0], f)); }); ring(x, y + 56 * k, 130 * k * out3(p), 10 * f, col[0], f, .3); } sparks(x, y, w, 14 * k, S, { col, v: 380, g: -200, life: 600, size: 4 }); };

  // ---- 当たった一瞬の形(止めているあいだだけ)。属性ごとに別の形にする ----
  const FLASH = {
    slash(x, y, k, S) { [[-26, 0], [0, 1], [26, 0]].forEach(([o, m]) => { const L = (118 + m * 34) * k, dx = Math.cos(.95), dy = Math.sin(.95), px = x + o * k, py = y - o * .5 * k; const col = ELEM.slash; add(() => { poly([[px - dx * L, py - dy * L], [px - dy * 9, py + dx * 9], [px + dx * L, py + dy * L], [px + dy * 9, py - dx * 9]], rgba(col[1], .95)); }); poly([[px - dx * L * .9, py - dy * L * .9], [px - dy * 4, py + dx * 4], [px + dx * L * .9, py + dy * L * .9], [px + dy * 4, py - dx * 4]], '#fff7ed'); }); },
    strike(x, y, k, S) { const col = ELEM.strike; star(x, y, 34 * k, 135 * k, 8, .2, col[2], S); star(x, y, 30 * k, 112 * k, 8, .2, col[1], S); star(x, y, 22 * k, 74 * k, 8, .2, col[0], S); },
    fire(x, y, k, S) { const col = ELEM.fire; add(() => glow(x, y, 150 * k, col[1], .8)); [[92, 50, col[2]], [74, 40, col[1]], [54, 28, '#fbbf24'], [32, 16, col[0]]].forEach(([R, q, cc], i) => star(x, y, q * k, R * k, 11, i * .12, cc, S + 1)); },
    bolt(x, y, k, S) { const col = ELEM.bolt; add(() => glow(x, y, 120 * k, col[1], .85)); poly([[x + 16 * k, y - 92 * k], [x - 34 * k, y + 10 * k], [x - 4 * k, y + 6 * k], [x - 18 * k, y + 92 * k], [x + 38 * k, y - 16 * k], [x + 6 * k, y - 10 * k]], col[1]); poly([[x + 9 * k, y - 66 * k], [x - 22 * k, y + 3 * k], [x + 1 * k, y], [x - 9 * k, y + 64 * k], [x + 25 * k, y - 10 * k], [x + 1 * k, y - 4 * k]], '#fff'); },
    ice(x, y, k) { const col = ELEM.ice; add(() => glow(x, y, 110 * k, col[1], .6)); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.PI / 6, L = 84 * k; taper(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, 9 * k, 3, col[0]); [.5, .74].forEach((m) => [-.8, .8].forEach((d) => taper(x + Math.cos(a) * L * m, y + Math.sin(a) * L * m, x + Math.cos(a) * L * m + Math.cos(a + d) * 24 * k, y + Math.sin(a) * L * m + Math.sin(a + d) * 24 * k, 5 * k, 2, col[0]))); } },
    water(x, y, k, S) { const col = ELEM.water, r = rnd(S); add(() => glow(x, y, 120 * k, col[1], .7)); c.fillStyle = col[0]; c.beginPath(); c.arc(x, y, 26 * k, 0, TAU); c.fill(); for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + r() * .3, L = (62 + r() * 60) * k; taper(x + Math.cos(a) * L, y + Math.sin(a) * L, x, y, 13 * k, 3, i % 3 ? col[1] : col[0]); c.beginPath(); c.arc(x + Math.cos(a) * L, y + Math.sin(a) * L, 6.5 * k, 0, TAU); c.fillStyle = i % 3 ? col[1] : col[0]; c.fill(); } },
    dark(x, y, k) { c.fillStyle = 'rgba(8,2,18,.92)'; c.beginPath(); c.arc(x, y, 84 * k, 0, TAU); c.fill(); ring(x, y, 86 * k, 8, '#c084fc', 1); ring(x, y, 104 * k, 3, '#7e22ce', .9); taper(x - 96 * k, y + 60 * k, x + 100 * k, y - 66 * k, 3, 16 * k, '#e9d5ff'); },
    magic(x, y, k, S) { const col = ELEM.magic; add(() => { glow(x, y, 120 * k, col[1], .8); star(x, y, 11 * k, 150 * k, 4, 0, col[1], 1); }); star(x, y, 8 * k, 96 * k, 4, 0, '#fff', 1); ring(x, y, 60 * k, 5, col[0], .95); },
    holy(x, y, k) { const col = ELEM.holy; add(() => glow(x, y, 130 * k, col[1], .8)); taper(x, y - 200 * k, x, y + 90 * k, 6, 26 * k, col[0]); taper(x - 95 * k, y, x + 95 * k, y, 10, 10, col[0]); },
  };

  // ---- 溜め(使う子のまわりへ集まる)----
  const charge = (x, y, p, el, S) => { const col = ELEM[el]; if (p <= 0 || p >= 1) return; const r = rnd(S + 20); add(() => glow(x, y, 40 + 50 * p, col[1], .55 * p));
    for (let i = 0; i < 16; i++) { const a = r() * TAU, off = r(), u = (p * 1.7 + off) % 1; const R = lerp(135, 14, in3(u) * .5 + u * .5); add(() => taper(x + Math.cos(a) * R, y + Math.sin(a) * R, x + Math.cos(a) * (R + 30 * (1 - u * .4)), y + Math.sin(a) * (R + 30 * (1 - u * .4)), 5 * u + 1, 0, rgba(i % 3 ? col[1] : col[0], u))); }
    if (el === 'bolt') { const q = Math.floor(p * 13); for (let j = 0; j < 3; j++) { const a = (q * 1.7 + j * 2.1) % TAU; bolt(x + Math.cos(a) * 62, y + Math.sin(a) * 52, x + Math.cos(a + 2) * 34, y + Math.sin(a + 2) * 40, S + q * 5 + j, 2.6, col, .9, 1); } }
    ring(x, y + 34, lerp(86, 34, p), 4, col[1], p, .34); };
  // 残像つきで使う子を描く
  const body = (im, x, y, size, rot, a, tint) => { if (!im) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(rot); const h = size, w = size * im.naturalWidth / im.naturalHeight; if (tint) { c.globalCompositeOperation = 'lighter'; } c.drawImage(im, -w / 2, -h / 2, w, h); c.restore(); };

  // 時間の止め: [[当たる時刻, 止める長さ]] → 絵の時刻(止まっているあいだ進まない)
  const warp = (t, stops) => { let w = t; for (const [at, len, slow = 0] of stops) { if (t > at) w -= Math.min(t - at, len) * (1 - slow); } return w; };

  // ==== フロリエルの見本 ====
  // 花びら1枚(根元 → 先)
  const petal = (x, y, len, wid, rot, fill, line) => { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(wid, -len * .28, wid * .85, -len * .84, 0, -len); c.bezierCurveTo(-wid * .85, -len * .84, -wid, -len * .28, 0, 0); c.closePath(); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = Math.max(1.2, len * .018); c.strokeStyle = line; c.stroke(); c.beginPath(); c.moveTo(0, -len * .12); c.lineTo(0, -len * .82); c.lineWidth = Math.max(.8, len * .01); c.stroke(); } c.restore(); };
  // 舞う花びら(風に流れて回る)。dir … 吹く向き
  const petals = (x, y, w, n, seed, o) => { const r = rnd(seed), { v = 300, dir = null, arc = TAU, life = 800, size = 13, g = 60, cols } = o; for (let i = 0; i < n; i++) { const a = dir == null ? r() * TAU : dir + (r() - .5) * arc, sp = v * (.35 + r() * .8), L = life * (.6 + r() * .55), s = size * (.6 + r() * .8), ph = r() * 6, p = w / L; if (p <= 0 || p >= 1) continue; const T = w / 1000, k = (1 - Math.exp(-2.4 * T)) / 2.4, px = x + Math.cos(a) * sp * k + Math.sin(T * 7 + ph) * 9, py = y + Math.sin(a) * sp * k + g * T * T, flip = .35 + .65 * Math.abs(Math.cos(T * 8 + ph)); petal(px, py, s, s * .5 * flip, ph + T * 5, rgba(cols[i % cols.length], 1 - p * p)); } };
  const flower = (x, y, R, n, wid, rot, fills, line, a = 1) => { for (let i = 0; i < n; i++) { c.save(); c.globalAlpha = a; petal(x, y, R, wid, rot + i * TAU / n, fills[i % fills.length], line); c.restore(); } };
  // 案A 花吹雪の剣舞: 細い剣すじが風に乗って走り、花びらが斬った向きへ流れる。必殺技は五すじで星を描いてから散る
  FLASH.florA = (x, y, k) => { add(() => taper(x - 130 * k, y + 74 * k, x + 135 * k, y - 78 * k, 3, 13 * k, '#f9a8d4')); taper(x - 118 * k, y + 67 * k, x + 128 * k, y - 74 * k, 1, 6 * k, '#fff'); flower(x, y, 44 * k, 5, 15 * k, .2, ['#fff', '#fbcfe8'], '#f472b6'); };
  IMPACT.florA = (x, y, w, k, S) => { const big = k > 1.25, cuts = big ? 5 : 2, P = ['#ffffff', '#fbcfe8', '#f9a8d4', '#ddd6fe']; for (let i = 0; i < cuts; i++) { const q = (w - i * (big ? 62 : 90)) / 380; if (q < 0 || q >= 1) continue; if (big) { const a0 = 2.5 + i * Math.PI * 3 / 5, R = 138 * k * .8, h = out3(cl(q / .3)), f = 1 - cl((q - .45) / .55), x0 = x + Math.cos(a0) * R, y0 = y + Math.sin(a0) * R, x1 = lerp(x0, x - Math.cos(a0) * R, h), y1 = lerp(y0, y - Math.sin(a0) * R, h); taper(x1, y1, x0, y0, 17 * f, 3, rgba('#7c5cd6', .75)); add(() => taper(x1, y1, x0, y0, 10 * f, 2, '#f9a8d4')); taper(x1, y1, x0, y0, 4.5 * f, 1, '#fff'); } else slashMark(x, y, 170 * k, i ? 2.45 : .72, 9 * k, q, ['#ffffff', '#f9a8d4', '#7c5cd6']); }
    // 風の弧
    for (let i = 0; i < 3; i++) { const q = cl((w - i * 40) / 460); if (q > 0 && q < 1) crescent(x, y + 10, (78 + i * 26) * k, -.6 + q * 2.6 + i * 2, 1.7, 5 * k * (1 - q), 0, 1, `rgba(255,255,255,${.75 * (1 - q)})`); }
    petals(x - 20, y + 14, w, big ? 34 : 18, S, { v: 520 * k, dir: -.5, arc: 1.7, life: 900, size: 15, g: 90, cols: P }); if (big) { const b = w - 330; if (b > 0 && b < 420) { const e = out3(b / 420); flower(x, y, 118 * e * k * .8, 5, 34 * k * e, -.0, ['rgba(251,207,232,.9)', 'rgba(255,255,255,.9)'], '#f472b6', 1 - b / 420); petals(x, y, b, 26, S + 5, { v: 560, life: 800, size: 16, cols: P }); } } };
  // 案B 咲く氷の大輪: 敵の上で氷の花が1枚ずつ開き、止まって、花びらになって砕ける
  FLASH.florB = (x, y, k) => { add(() => glow(x, y, 130 * k, '#a5e8ff', .7)); flower(x, y, 52 * k, 6, 15 * k, 0, ['#e0faff'], '#7dd3fc'); c.beginPath(); c.arc(x, y, 9 * k, 0, TAU); c.fillStyle = '#fde68a'; c.fill(); };
  IMPACT.florB = (x, y, w, k, S) => { const big = k > 1.25, hold = big ? 640 : 350, L = big ? 3 : 2; if (w < hold) { const p = w / hold; add(() => glow(x, y, 150 * k, '#7dd3fc', .35)); const art = window.FBX.floArt; /* いまの4コマの絵の3コマ目を、開く・ゆっくり回るでつなぐ */ for (let j = L - 1; j >= (art ? (big ? 2 : 9) : 0); j--) { const n = 6 + (j === 2 ? 6 : 0), R = [66, 108, 142][j] * k * .86; for (let i = 0; i < n; i++) { const g = back(cl((w - (L - 1 - j) * 0 - j * (big ? 90 : 45) - i * 14) / 190)); if (g <= 0) continue; const rot = i * TAU / n + (j % 2 ? Math.PI / n : 0) + p * .12; petal(x, y, R * g, R * (j === 2 ? .2 : .3) * g, rot, ['rgba(255,240,250,.82)', 'rgba(186,236,255,.62)', 'rgba(129,160,245,.5)'][j], 'rgba(255,255,255,.9)'); } }
      if (art) { const im = art.im, fw = im.naturalWidth / 4, g = back(cl(w / 200)), z = (big ? 250 : 320) * k * .8 * g * (1 + p * .07); c.save(); c.translate(x, y); c.rotate(big ? (1 - g) * -.9 + p * .1 : (1 - g) * .25); if (big) c.drawImage(im, fw * 2, 0, fw, im.naturalHeight, -z / 2, -z / 2, z, z); else { const u = out3(cl(w / 150)); c.beginPath(); c.rect(-z, -z, z * 2, z * 2); c.rotate(-.75); c.beginPath(); c.rect(-z, -z, z * 2 * u, z * 2); c.clip(); c.rotate(.75); c.drawImage(im, fw * 2, 0, fw, im.naturalHeight, -z / 2, -z / 2, z, z); } c.restore(); }
      const r = rnd(S); c.fillStyle = '#fde68a'; for (let i = 0; i < (art ? 0 : 7); i++) { c.beginPath(); c.arc(x + Math.cos(i) * 8 * k * (i ? 1 : 0), y + Math.sin(i) * 8 * k * (i ? 1 : 0), 3.6 * k, 0, TAU); c.fill(); } const q = cl(w / 420); ring(x, y, lerp(20, 150, out3(q)) * k, 7 * (1 - q), '#e0faff', 1 - q); }
    else { const v = w - hold, q = cl(v / 380); ring(x, y, lerp(40, 175, out3(q)) * k, 10 * (1 - q), '#ffffff', 1 - q); petals(x, y, v, big ? 40 : 22, S + 3, { v: 560 * k, life: 820, size: 19, g: 120, cols: ['#e0faff', '#a5e8ff', '#fbe7f5', '#a5b4fc'] }); sparks(x, y, v, 14, S + 4, { col: ['#ffffff', '#7dd3fc'], kind: 'shard', v: 480 * k, g: 500, life: 560, size: 5 }); } };

  window.FBX = { petal, petals, flower, ELEM, IMPACT, FLASH, sheets, setCtx: (x) => { c = x; }, rnd, cl, lerp, prog, live, out3, in3, back, rgba, add, poly, taper, glow, ring, crescent, slashMark, bolt, sparks, star, speedLines, sheet, charge, body, warp, TAU };
})();
