// ==================== モンヒロバトルの技の演出の強化: 技の組み立て(台帳 r1222-007) ====================
// 社長 OK の見本(15-v4-fire-thunder・17-floriel-flow-2)を、本物の戦いの画面へ移した物。共通の部品は 24-battle-fx-boost-gl.jsx、絵の表は 24-battle-fx-boost-sheets.jsx。
//   1つの技 = 層の重ね: 地面の跡 → 後ろの光 → 敵(照り返しつき) → 使う子 → ぽっけの絵の本体 → 芯の光 → 粒 → 煙 → にじみ
//   ★時刻 t(ms・×1 のとき)を渡せば同じ絵になる(乱数は種つき)。場所は敵の丸枠の幅を 168 とした長さ
//   ★使う子が右側の枠のときは、全体を左右に返して描く(組み立ては左側だけを考えればよい)。返してはいけない絵(敵・使う子・技の絵)だけ、もう一度返す
//   ★数字を出す時刻は I。次の行動までの長さ(T)は今までの待ち時間の合計と同じで、ここでは決めない(battleFxBoostPlanOf)
const BFB = (() => {
  const TAU = Math.PI * 2;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u;
  const prog = (t, at, len) => cl((t - at) / len), out3 = (u) => 1 - Math.pow(1 - u, 3), in3 = (u) => u * u * u;
  const back = (u) => 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2);
  const smooth = (u) => u * u * (3 - 2 * u);
  const env = (t, a, b, inn, out) => cl((t - a) / inn) * cl((b - t) / out); // 出て消える
  const noise = (t, s) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.9 + s * 2.1) * 0.3 + Math.sin(t * 5.3 + s * 0.7) * 0.2;
  const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
  return { TAU, cl, lerp, prog, out3, in3, back, smooth, env, noise, rnd };
})();

// 1つの組の絵を置く道具
const battleFxBoostKit = (c, set) => {
  const { cl } = BFB, get = (n) => (typeof n === 'string' ? c.sprite(set, n) : n);
  const K = {
    c, get,
    // 光る物(加算)。にじみのもとにもなる
    glow(f) { c.add = 1; f(); c.add = 0; },
    // 絵そのものを光らせる(同じ絵を加算でもう1回描くのと同じ見た目を、1回で塗る)
    hot(g, f) { c.hot = g; f(); c.hot = 0; },
    // 大きなぼんやりした光。小さな面に描いて広げるので軽い。いつも敵の後ろに出る
    haze(n, x, y, w, h, a, r = 0) { if (a < 0.04) return; c.add = 1; c.soft = true; K.spr(n, x, y, w, h, a, r); c.soft = false; c.add = 0; },
    // まんなかを x,y に。w × h
    spr(n, x, y, w, h, a = 1, r = 0) { const s = get(n); if (!s || a <= 0.004) return; c.save(); c.alpha = a; c.translate(x, y); if (r) c.rotate(r); c.draw(s, -w / 2, -h / 2, w, h); c.restore(); },
    // 基準点を x,y に。f = 元の絵からの倍率
    at(n, x, y, f, a = 1, r = 0, sx = 1, sy = 1) { const s = get(n); if (!s || a <= 0.004 || !f) return; c.save(); c.alpha = a; c.translate(x, y); if (r) c.rotate(r); c.scale(f * sx, f * sy); c.draw(s, -s.px, -s.py, s.w, s.h); c.restore(); },
    // 基準点を x,y に。h = 高さ
    pic(n, x, y, h, a = 1, r = 0, sx = 1) { const s = get(n); if (s && h > 0.5) K.at(s, x, y, h / s.h, cl(a), r, sx); },
    // 地面に置く光・影(つぶした円)
    floor(n, x, y, w, a, flat = 0.26) { K.spr(n, x, y, w, w * flat, a); },
    smoke(i, x, y, w, a, r, tint) { if (c.lite || a <= 0.004) return; c.tint = tint; K.spr(`s${Math.max(0, Math.min(11, Math.floor(i)))}`, x, y, w, w, a, r); c.tint = 0; },
    // 絵の上半分 / 下半分だけ(輪・風の帯の、後ろと手前)
    half(n, front) { const s = get(n); if (!s) return; if (front) c.draw(s, -s.px, 0, s.w, s.h - s.py, 0, s.py, s.w, s.h - s.py); else c.draw(s, -s.px, -s.py, s.w, s.py, 0, 0, s.w, s.py); },
    // 使う子・敵(左右を返して描いているときは、元の向きへ戻す)
    body(sp, x, y, s, r = 0, a = 1, tint = 0) { if (!sp || a <= 0.004) return; c.save(); c.alpha = a; c.tint = tint; c.translate(x, y); c.rotate(r); c.scale(c.mirror ? -1 : 1, 1); c.draw(sp, -s / 2, -s / 2, s, s); c.tint = 0; c.restore(); },
  };
  return K;
};

// ---- 炎(見本 fire2) ---- 渦をまとう → 炎の列が走る → はじけて爆炎がふくらむ → 岩が飛び、火柱が立つ → 残り火と煙
//   big = 必殺技(溜めが長く、ひと回り大きい) / v = 当たりの形(0 爆炎・1 火柱・2 炎の渦)
const battleFxBoostFire = ({ K, c, A, E, big, v, seed }) => {
  const { cl, lerp, prog, out3, in3, back, env, noise, rnd } = BFB;
  const wind = big ? 540 : 200, I = big ? 760 : 390, stop = big ? 100 : 80, base = E.y + 66, mx = A.x + 18, my = A.y - 18, G = big ? 1.22 : 1;
  const r0 = rnd(17 + seed), RK = Array.from({ length: big ? 18 : 13 }, (_, i, n = big ? 17 : 12) => ({ k: i % 6, a: -Math.PI / 2 + (i / n - 0.5) * 3.5 + (r0() - 0.5) * 0.3, v: (380 + r0() * 360) * G, z: (0.2 + r0() * 0.24) * (i % 6 > 3 ? 1.4 : 1), d: r0() * 40, l: 620 + r0() * 280 }));
  const tall = v === 1 ? 1.3 : 1, boom = (v === 1 ? 0.78 : v === 2 ? 0.86 : 1) * G;
  const PL = [[-70, 90, 132, 0.9], [68, 130, 146, 1], [0, 60, 215, 1.05], [-52, 300, 104, 0.85], [30, 350, 122, 0.85]].map(([x, d, h, w]) => [x * G, d, h * G * tall, w]);
  const warm = battleFxBoostTint('#5b4037');
  const path = (u) => [lerp(mx, E.x, u), lerp(my, E.y + 6, u) - Math.sin(Math.PI * u) * 34];
  const dir = (u) => { const a = path(Math.max(0, u - 0.02)), b = path(Math.min(1, u + 0.02)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  // 燃え上がる炎: 左右を返した絵を交ぜながら、すそを固定して揺らす
  const pillar = (o, i) => {
    const [dx, d, h, wd] = PL[i], k = o.q - d, l = i > 2 ? 560 : 760; if (k < 0 || k > l) return;
    const out = prog(k, l - 340, 340), a = 1 - out, H = h * back(cl(k / 190)) * (1 + 0.1 * out) * (1 + 0.05 * Math.sin(k / 47 + i)), sw = noise(k / 190, i) * 0.1, m = 0.5 + 0.5 * Math.sin(k / 58 + i * 2), y = base + (i > 2 ? 7 : -6);
    K.hot(0.36, () => { K.pic('b2', E.x + dx, y, H, a * (0.45 + 0.55 * m), sw, wd); if (m < 0.85) K.pic('b2', E.x + dx, y, H * (0.94 + 0.1 * (1 - m)), a * (1 - 0.55 * m) * cl((0.85 - m) * 5), -sw * 0.7, -wd); });
  };
  return {
    I, stop, len: I + 1110, push: big ? 30 : 24,
    shade: (t) => (big ? 0.74 : 0.62) * prog(t, 0, 200) * (1 - prog(t, I + 520, 420)),
    dark: (q) => 0.58 * env(q, -60, 1000, 60, 560),
    lit: (o) => [['#ff6a10', o.q < 0 ? 0.5 * prog(o.t, I - 110, 110) : (0.8 * Math.exp(-o.q / 460) + 0.2 * env(o.q, 0, 900, 10, 400)) * (0.85 + 0.15 * Math.sin(o.w / 27)), true], ['#ffb566', o.q < 0 ? 0 : 0.3 * Math.exp(-o.q / 70)]],
    bloom: (o) => (o.q < 0 ? 0.16 : 0.1 + 0.16 * Math.exp(-o.q / 130)),
    back(o) {
      const { q } = o;
      if (q > 0) {
        K.floor('g#120503', E.x, base - 2, 310 * G, 0.8 * env(q, 0, 1100, 40, 420)); K.floor('g#120503', E.x, base - 2, 240 * G, 0.8 * env(q, 0, 1100, 40, 420));
        K.glow(() => { K.floor('g#ff5a10', E.x, base - 2, 340 * G * out3(cl(q / 160)), 0.95 * env(q, 0, 950, 20, 600)); }); K.haze('g#ff5a10', E.x, E.y + 6, 480 * G, 480 * G, 0.5 * Math.exp(-q / 420));
      }
      for (let i = 0; i < 3; i++) pillar(o, i);
      if (v === 2 && q > 0 && q < 760) { const Z = 250 * G * back(cl(q / 260)), a = env(q, 0, 760, 60, 320); K.pic('b1', E.x, E.y + 4, Z, a, q / 110); }
    },
    ally(o) {
      const { t } = o, u = cl(t / wind), z = prog(t, I + stop + 60, 260); if (t < 0 || z >= 1) return false;
      const s = A.s * (1 + 0.5 * out3(u) - 0.5 * z), y = A.y - 12 * out3(u) * (1 - z), k = t > wind && t < I + 40 ? 1 : 0, vz = 1 - prog(t, wind - 10, 120);
      K.glow(() => K.spr('g#ff7a1a', A.x, A.y + 4, 170 * u, 170 * u, 0.8 * (1 - z)));
      if (vz > 0) { const Z = (big ? lerp(118, 158, u) : 128) * back(cl(t / 170)); K.hot(0.4, () => K.pic('b1', A.x + 4, y - 4, Z, vz, t / 95)); }
      o.me(A.x - k * 5 + (t < wind ? -4 * u : 0), y, s, t < wind ? -0.1 * u : k * 0.12);
      for (let i = 0; i < (big ? 10 : 5); i++) { const q = t - i * (big ? 48 : 26); if (q < 0 || q > 330) continue; const a = i * 1.26 + q / 190; K.pic('b0', A.x + Math.cos(a) * 34, A.y + 36 + Math.sin(a) * 8 - q * 0.06, 34 * back(cl(q / 110)), env(q, 0, 330, 40, 130), Math.sin(q / 60 + i) * 0.15, i % 2 ? 0.8 : -0.8); }
      if (t > wind - 90 && t < I) { const f = cl((t - wind + 90) / 90) * (1 - prog(t, wind + 40, 100)); K.pic('h0', mx + 6, my, 64 * G * f, f, t / 70); K.glow(() => K.spr('d#ffb050', mx + 6, my, 90 * f, 90 * f, 0.9 * f)); }
      return true;
    },
    front(o) {
      const { t, q } = o;
      if (t > wind && q < 60) { // 炎の列: 先頭は渦、うしろに尾を引く炎
        const p0 = prog(t, wind, I - wind), uh = in3(p0) * 0.35 + p0 * 0.65, al = 1 - prog(q, 0, 60);
        for (let i = 11; i >= 0; i--) {
          const u = uh - i * 0.062; if (u <= 0.01) continue;
          const p = path(u), a = dir(u), w = noise(t / 45, i) * 9 * (i / 11), z = lerp(104, 40, i / 11) * (0.8 + 0.35 * u) * G, x = p[0] - Math.sin(a) * w, y = p[1] + Math.cos(a) * w;
          K.pic('b0', x + Math.cos(a) * z * 0.3, y + Math.sin(a) * z * 0.3, z * 1.25, al * (1 - i / 15), a - Math.PI / 2 + noise(t / 38, i + 4) * 0.2, i % 2 ? 0.95 : -0.95); K.glow(() => K.spr('d#ff8a2a', x, y, z * 0.8, z * 0.8, 0.24 * al));
        }
        const p = path(uh), Z = (96 + 40 * uh) * G; K.hot(0.5, () => K.pic('b1', p[0], p[1], Z, al, t / 48));
        K.glow(() => {
          K.spr('d#ffd08a', p[0], p[1], 74, 74, 0.8 * al);
          const r = rnd(9); for (let i = 0; i < 34; i++) { const pp = r() * uh, e = path(pp), sp = (uh - pp) * 60, x = r(), y = r(), n = r(); if (c.lite && i % 2) continue; K.spr('d#ffb347', e[0] + (x - 0.5) * sp, e[1] + (y - 0.5) * sp + sp * 0.2, 4 + n * 6, 4 + n * 6, al * (1 - (uh - pp))); }
        });
      }
      if (q < 0) return;
      // 当たり: 爆炎がふくらむ(大小3つを時間差で)→ 光のとげ → 岩
      [[0, 0, 40, 300, 0, 1], [-44, -30, 95, 190, 2.1, -1], [48, 16, 140, 205, 4, 1], ...(big ? [[-10, -46, 250, 250, 1.1, -1]] : [])].forEach(([dx, dy, d, z, r1, sx]) => {
        const k = q - d; if (k < 0 || k > 460) return;
        const Z = z * boom * (0.36 + 0.64 * out3(cl(k / 200))) * (1 + k / 4200), a = env(k, 0, 460, 30, 250) * 0.97, rot = r1 + seed + k / 2600 * sx, y = E.y + 2 + dy - k * 0.028, x = E.x + dx * G;
        K.hot(0.6 * Math.exp(-k / 110), () => K.pic('h1', x, y, Z, a, rot, sx)); if (k < 260) K.pic('h1', x, y, Z * 0.7, a * (1 - prog(k, 60, 200)), -rot * 1.4 + 1, -sx);
      });
      if (q < 230) { const a = 1 - prog(q, 80, 150), Z = 330 * G * back(cl(q / 90)) * (1 + q / 900); K.hot(0.5, () => K.pic('h0', E.x, E.y + 4, Z, a, 0.2 + seed + q / 1500)); K.glow(() => K.spr('d#ffb050', E.x, E.y + 6, 230, 230, 0.8 * Math.exp(-q / 55))); }
      for (const L of RK) {
        const k = q - 50 - L.d; if (k < 0 || k > L.l) continue;
        const T = k / 1000, e = Math.exp(-2.6 * T), D = (1 - e) / 2.6 + 78 / L.v, x = E.x + Math.cos(L.a) * L.v * D, y = E.y + 6 + Math.sin(L.a) * L.v * D + 450 * T * T, m = K.get(`r${L.k}`); if (!m) continue;
        const a = (1 - prog(k, L.l - 200, 200)) * cl(k / 45); K.glow(() => K.spr('d#ff7a1a', x, y, 200 * L.z, 200 * L.z, 0.4 * a)); K.at(m, x, y, L.z, a, Math.atan2(Math.sin(L.a) * L.v * e + 900 * T, Math.cos(L.a) * L.v * e) - m.more[0]);
      }
      pillar(o, 3); pillar(o, 4);
      for (let i = 0; i < 5; i++) { const k = q - 320 - i * 60; if (k > 0 && k < 700) K.smoke(k / 60, E.x + (i - 2) * 38 + noise(k / 300, i) * 12, base - 56 - k * 0.13, 130 + k * 0.1, 0.34 * env(k, 0, 700, 150, 420), i, warm); }
      { const k = q - 60; if (k > 0 && k < 900) { const Z = (240 + 150 * out3(cl(k / 700))) * G, a = env(k, 0, 900, 60, 500); K.hot(0.5 * (0.6 + 0.4 * Math.sin(k / 33)), () => K.pic('h3', E.x, E.y - 6 - k * 0.05, Z, a, k / 5200)); } }
      [[-52, 430, 86, 1], [50, 500, 100, -1], [4, 580, 78, 1]].forEach(([dx, d, z, sx]) => { const k = q - d; if (k > 0 && k < 560) K.pic('b3', E.x + dx + noise(k / 260, dx) * 9, base - 34 - k * 0.1, z, 0.95 * env(k, 0, 560, 120, 300), noise(k / 300, d) * 0.14, sx); });
    },
  };
};

// ---- 雷(見本 thunder2) ---- 帯電 → 光が昇る → 本命の落雷 → 左右へもう2本(必殺技) → 電気の玉・地を這う電気・煙
//   v = 当たりの形(0 十字にはじける・1 電気の玉・2 一本の大きな落雷)
const battleFxBoostBolt = ({ K, c, A, E, W, big, v, seed }) => {
  const { cl, lerp, prog, out3, in3, back, env, noise, rnd } = BFB;
  const wind = big ? 560 : 230, I = big ? 760 : 390, stop = big ? 110 : 80, base = E.y + 66, G = big ? 1 : 0.84;
  const hits = big && v !== 2 ? [0, 190, 330] : [0], HX = [0, -66, 62], storm = battleFxBoostTint('#2b2350'), cold = battleFxBoostTint('#51609a');
  // 稲妻: 折れ線を何度も割って枝を付ける
  const cache = new Map();
  const line = (x0, y0, x1, y1, sd, br, rough) => {
    const key = `${x0 | 0},${y0 | 0},${x1 | 0},${y1 | 0},${sd}`; if (cache.has(key)) return cache.get(key); if (cache.size > 80) cache.clear();
    const r = rnd((sd + seed) * 7919 + 13), out = [];
    const make = (ax, ay, bx, by, w, d) => {
      let P = [[ax, ay], [bx, by]], off = Math.hypot(bx - ax, by - ay) * rough;
      for (let k = 0, n = Math.max(2, Math.min(d ? 4 : 6, Math.round(Math.log2(Math.hypot(bx - ax, by - ay) / 11)))); k < n; k++) { const N = [P[0]]; for (let i = 1; i < P.length; i++) { const [px, py] = P[i - 1], [qx, qy] = P[i], L = Math.hypot(qx - px, qy - py) || 1, s = (r() - 0.5) * 2 * off; N.push([(px + qx) / 2 - (qy - py) / L * s, (py + qy) / 2 + (qx - px) / L * s], P[i]); } P = N; off *= 0.52; }
      out.push([P, w, d]);
      if (d < 2) for (let i = 0; i < (d ? 1 : br); i++) { const p = P[Math.floor(P.length * (0.15 + r() * 0.7))], a = Math.atan2(by - ay, bx - ax) + (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.7), L = Math.hypot(bx - ax, by - ay) * (0.18 + r() * 0.24); make(p[0], p[1], p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L, w * 0.5, d + 1); }
    };
    make(x0, y0, x1, y1, 1, 0); cache.set(key, out); return out;
  };
  const drawLine = (L, w, a) => { const im = K.get('line'); for (const [P, k, d] of L) c.strip(im, P, w * k * 8.5 + 3, w * k * (d ? 2.5 : 7) + 2, a); };
  // まわりが明るくなるのは最初の1本だけ(強い点滅をくり返さない)
  const flick = (q) => (q < 0 ? 0 : Math.exp(-q / 95));
  const strike = (o, i) => {
    if (i >= hits.length) return; const q = o.q - hits[i]; if (q < -34 || q > 270) return;
    const x = E.x + HX[i], y = i ? base - 2 : E.y + 30, s = Math.floor((q + 40) / 52), fall = cl((q + 34) / 34), a = q < 80 ? 1 : 1 - (q - 80) / 190, H = (y + 30) * 0.62, wd = (i ? 0.72 : v === 2 ? 1.6 : 1.12 * G) * (s % 2 ? 1 : -1) * (0.55 + 0.45 * a), yy = lerp(-10, y, fall);
    K.glow(() => drawLine(line(x + 20 - i * 16, -70, x, yy, 31 + i * 17 + s, c.lite ? 2 : 4, 0.1), (i ? 2.4 : 4.4) * a, a));
    K.pic('b1', x + (s % 2 ? 5 : -5), yy - H * 0.74, H * 1.04, a, 0.03 * (s % 2 ? 1 : -1), -wd); K.hot(0.55, () => K.pic('b1', x, yy, H, a, 0, wd));
    K.glow(() => { K.spr('d#ffe066', x, y, i ? 90 : 170, i ? 70 : 120, 0.6 * a * fall); });
    if (q >= 0 && i) { const Z = 128 * back(cl(q / 80)); K.hot(0.4, () => K.pic('h0', x, y - 6, Z, a, i + q / 900)); }
  };
  const ring = (x, y, z, a, r, front) => { const m = K.get('b0'); if (!m || a <= 0) return; c.save(); c.alpha = a; c.translate(x, y); c.rotate(0.42); c.scale(1, 0.8 + 0.1 * Math.sin(r * 3)); c.rotate(-0.42); c.scale(z / m.w, z / m.w); const h = m.h / 2; if (front) c.draw(m, -m.w / 2, 0, m.w, h, 0, h, m.w, h); else c.draw(m, -m.w / 2, -h, m.w, h, 0, 0, m.w, h); c.restore(); };
  return {
    I, stop, len: I + 1190, push: big ? 30 : 22, hits,
    shade: (t) => (big ? 0.8 : 0.62) * prog(t, 0, big ? 260 : 160) * (1 - prog(t, I + 640, 420)) * (1 - 0.3 * flick(t - I)),
    dark: (q) => (q > 0 && q < 30 ? 0.92 : 0.55 * env(q, 0, 1000, 20, 460)),
    lit: (o) => [['#ffe066', flick(o.q) * 0.3, true], ['#8b7bff', o.q < 0 ? 0 : 0.42 * Math.exp(-o.q / 520) * (Math.floor(o.w / 50) % 2 ? 1 : 0.7)]],
    bloom: (o) => 0.1 + 0.06 * flick(o.q),
    back(o) {
      const { t, q } = o, f = flick(q), ca = env(t, big ? 120 : 30, I + 900, big ? 380 : 200, 420) * (big ? 0.8 : 0.6);
      if (ca > 0) { // 雷雲(中が光る)
        const n = Math.ceil(W / 84); for (let i = 0; i < n; i++) K.smoke(2 + (i % 4), ((i * 91 + t * 0.012 * (i % 2 ? 1 : -1)) % (W + 40)) - 14, 48 + (i * 29 % 46) + noise(t / 900, i) * 8, 250, ca, i * 0.8, storm);
        const s = Math.floor(t / 90); for (let i = 0; i < 3; i++) if (((s * 7 + i * 5) % 6) === 0 || f > 0.5) K.haze('g#8b7bff', 60 + ((s * 97 + i * 131) % Math.max(1, W - 110)), 60 + i * 14, 210, 120, (0.45 + f * 0.3) * ca); if (big && t > 300 && t < I && s % 3 === 0) K.glow(() => K.pic('b3', 90 + s * 71 % 220, 74, 34, 0.9, 0.1, s % 2 ? 1 : -1));
      }
      if (q >= 0) {
        const a = 0.8 * env(q, 0, 1050, 30, 420), e = out3(cl(q / 420)); K.floor('g#05030c', E.x, base, 300 * G, a); K.floor('g#05030c', E.x, base, 230 * G, a);
        K.glow(() => { K.floor('g#8b7bff', E.x, base, 430 * e * G, 0.95 * Math.exp(-q / 330)); }); K.haze('g#6d5bff', E.x, E.y, 560 * G, 560 * G, 0.5 * f);
        for (let i = 0; i < 6; i++) { const k = q - i * 45; if (k < 0 || k > 520) continue; const sd = i % 2 ? 1 : -1, e2 = out3(cl(k / 380)), s = Math.floor(k / 60); K.pic('b3', E.x + sd * (26 + 74 * e2) * G, base + (i - 2.5) * 5, (24 + 20 * e2) * (s % 2 ? 1 : 0.8), env(k, 0, 520, 20, 260) * ((s + i) % 4 ? 1 : 0.35), (i - 2.5) * 0.06 * sd, sd * (s % 2 ? 1.25 : 1)); }
      }
      strike(o, 1);
    },
    ally(o) {
      const { t } = o, u = cl(t / wind), z = prog(t, I + 230, 300); if (t < 0 || z >= 1) return false;
      const s = A.s * (1 + 0.6 * out3(cl(t / (big ? 300 : 180))) * (1 - z)), y = A.y - 14 * out3(u) * (1 - z), b = A.y + 30, on = u * (1 - prog(t, I - 40, 160)), st = Math.floor(t / 62);
      K.floor('g#05030c', A.x, b, 150, 0.8 * u * (1 - z), 0.3); K.glow(() => { K.floor('g#ffe066', A.x, b, 180 * u, 0.9 * (1 - z), 0.3); }); K.haze('g#7c6bff', A.x, y, 200 * u, 200 * u, 0.34 * (1 - z));
      const rings = (front) => [[30, 118, 0], [2, 138, 130], [-26, 104, 260]].forEach(([dy, zz, d], i) => { const k = t - d * (big ? 1 : 0.45); if (k < 0) return; const a = on * (((st + i) % 5) ? 1 : 0.4), Z = zz * (0.6 + 0.4 * out3(cl(k / 200))) * (1 + 0.05 * Math.sin(t / 40 + i)) * ((st + i) % 2 ? 1 : -1), yy = y + dy * (1 - 0.3 * u) - 3 * Math.sin(t / 90 + i); K.hot(0.45, () => ring(A.x, yy, Z, a, st + i, front)); });
      rings(false); o.me(A.x + (t < wind ? Math.sin(t / 17) * 1.6 * u : 0), y, s, t > wind && t < I ? 0.08 : 0); rings(true);
      if (t > wind * 0.2 && t < I) { const a = st * 2.3; K.pic('b2', A.x + Math.cos(a) * 18, y + Math.sin(a) * 22, 62, 0.95 * on * (st % 3 ? 1 : 0.3), a, st % 2 ? 1 : -1); }
      K.glow(() => { for (let i = 0; i < 26 && t < wind; i++) { if (c.lite && i % 2) continue; const p = (t / 300 + i * 0.113) % 1, a = i * 2.4, d = 124 * (1 - in3(p)); K.spr('d#ffe98a', A.x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 7, 7, p * u); } });
      if (t > wind - 60 && t < I + 60) { // 使う子から空へ昇る光
        const k = out3(prog(t, wind - 60, 110)), f2 = 1 - prog(t, I - 60, 120), H = (y + 60) * 0.9 * k;
        c.save(); c.translate(A.x, y - 16); c.scale(1, -1); K.pic('b1', 0, H, H, f2, 0, (st % 2 ? 0.62 : -0.62) * G); c.restore();
        K.glow(() => { drawLine(line(A.x, y - 20, A.x + 14, lerp(y, -60, k), 700 + st, c.lite ? 1 : 3, 0.1), 3.2, f2); K.spr('d#ffe98a', A.x, y - 14, 96 * f2, 96 * f2, 0.8 * f2); });
      }
      return true;
    },
    front(o) {
      const { q } = o;
      if (q >= 0) { // 敵を包む電気の玉
        const s = Math.floor(q / 58), k = q - (v === 1 ? 60 : 250), l = v === 1 ? 700 : 520;
        if (k > 0 && k < l) { const a = env(k, 0, l, 60, 240) * (s % 4 ? 0.72 : 0.5) * (v === 1 ? 1.2 : 1), Z = 190 * (v === 1 ? 1.2 : 1) * G * back(cl(k / 170)) * (1 + 0.03 * Math.sin(k / 30)); K.hot(0.14, () => K.pic('h2', E.x, E.y + 4, Z, a, s * 1.1)); }
      }
      strike(o, 0); strike(o, 2); if (q < 0) return;
      const pop = (key, d, z, l, r1, gl) => { const k = q - d; if (k < 0 || k > l) return; const Z = z * G * back(cl(k / 95)) * (1 + k / 1500), a = 1 - prog(k, l * 0.4, l * 0.6); K.hot(gl, () => K.pic(key, E.x, E.y + 6, Z, a, r1)); };
      pop('h1', 95, v === 1 ? 250 : 330, 250, 0.1 + seed * 0.3, 0.22); pop('h0', 0, v === 2 ? 400 : 330, 190, seed * 0.4, 0.14);
      K.glow(() => K.spr('d#fff3b0', E.x, E.y + 8, 150, 150, 0.6 * Math.exp(-q / 45)));
      { const s = Math.floor(q / 66), a0 = big ? 420 : 260; if (q > a0 && q < a0 + 580) for (let i = 0; i < 3; i++) { if ((s + i) % 3 === 0) continue; const a = s * 2.1 + i * 2.1; K.pic(i % 2 ? 'b3' : 'b2', E.x + Math.cos(a) * 46, E.y + 6 + Math.sin(a) * 50, i % 2 ? 22 : 60, 1 - prog(q, a0 + 180, 380), a, s % 2 ? 1 : -1); } }
      hits.forEach((h, i) => { const k = q - h - 20; if (k < 0 || k > 620) return; const Z = (150 + 250 * out3(cl(k / 420))) * [1, 0.8, 0.9][i] * G, a = env(k, 0, 620, 20, 380); K.hot(0.7 * (0.6 + 0.4 * Math.sin(k / 24)), () => K.pic('h3', E.x, E.y + k * 0.05, Z, a, i * 1.8)); });
      for (let i = 0; i < 7; i++) { const k = q - 330 - i * 45; if (k > 0 && k < 860) K.smoke(k / 70, E.x + (i - 3) * 38 + noise(k / 300, i) * 14, base - 14 - k * 0.07, 120 + k * 0.1, 0.36 * env(k, 0, 860, 140, 520), i * 0.9, cold); }
    },
  };
};

// ---- フロリエルの変身(見本 morph) ----
//   札の中の子のまわりに風と花びらが集まる → 札を越えてせり上がりながら花びらの中で姿が替わる → そのまま技へ → 元の場所で花びらを散らして戻る
//   U = 必殺技(豪華)。C = 変身した姿が現れる所 / D = 戻ってくる所
const battleFxBoostMorph = ({ K, c, A, H, W, U }) => {
  const { TAU, cl, lerp, prog, out3, in3, back, env, rnd } = BFB;
  const SW = U ? 470 : 320, S0 = 158, z0 = U ? 204 : 182;
  const C = { x: cl(A.x + (U ? 76 : 58), z0 * 0.5, W - z0 * 0.5), y: cl(A.y - (U ? 46 : 50), z0 * 0.5 + 8, Math.max(z0 * 0.5 + 8, H - z0 * 0.5 - 6)), s: z0 }, D = { x: A.x + 36, y: A.y - 20, s: 132 };
  const IDX = [11, 12, 10, 4, 0, 2, 11, 3, 12, 1, 5, 10], rs = rnd(23);
  const GA = Array.from({ length: U ? 46 : 26 }, (_, i) => ({ n: IDX[i % 12], a: i * 2.399, r: 190 + rs() * 150, d: rs() * (SW - 260), z: 0.55 + rs() * 0.45, p: rs() * 9 }));
  const BU = Array.from({ length: U ? 46 : 24 }, (_, i) => ({ n: [0, 11, 1, 12, 2, 10, 4, 11, 0, 3, 12, 5][i % 12], a: i * 2.399 + rs() * 0.5, v: (U ? 620 : 520) + rs() * (U ? 780 : 520), z: (U ? 0.8 : 0.66) + rs() * 0.5, r: (rs() - 0.5) * 0.016, p: rs() * 9, l: 430 + rs() * 330 }));
  const leaf = (n, x, y, z, rot, flip, a) => K.at(`leaf${n}`, x, y, z * 0.55, a, rot, 1, flip);
  const thin = (L) => (c.lite ? L.filter((_, i) => i % 2 === 0) : L);
  // 使う子の場所(変身するまで)
  const rise = (t) => {
    const u = prog(t, 30, SW - 70), v = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, w = t - SW;
    const s = w < 0 ? lerp(A.s, S0, v) * (1 - 0.07 * in3(prog(t, SW - 90, 90))) : C.s * (w < 70 ? lerp(0.8, 1.16, out3(w / 70)) : lerp(1.16, 1, out3(cl((w - 70) / 150))));
    return { x: lerp(A.x, C.x, v), y: lerp(A.y, C.y, v) - Math.sin(Math.PI * v) * 14, s, r: -0.05 * Math.sin(Math.PI * v) };
  };
  const gather = (t, P, front) => { if (t > SW + 20) return; for (const G of thin(GA)) { const u = prog(t, G.d, 260); if (u <= 0 || u >= 1) continue; const e = in3(u) * 0.6 + u * 0.4, a = G.a + e * 3.1, sy = Math.sin(a); if ((sy > 0) !== front) continue; const R = lerp(G.r, 22, e); leaf(G.n, P.x + Math.cos(a) * R, P.y + sy * R * 0.62, G.z * (G.n > 5 ? 1.25 : 0.85) * (1 - 0.35 * e), a + 1.9, 0.35 + 0.65 * Math.abs(Math.cos(a * 1.7 + G.p)), env(u, 0, 1, 0.2, 0.12)); } };
  // 風の帯。姿が替わった瞬間は、外へ広がって消える
  const wrap = (P, front, q, dir, dy, l, za, zb, rot = 0) => { const u = cl(q / l), a = 1 - prog(q, l, 170); if (u <= 0 || a <= 0) return; const f = lerp(za, zb, prog(q, 0, l + 170)) / 630; c.save(); c.alpha = a; c.translate(P.x, P.y + dy); c.scale(dir, 1); c.rotate(rot + q / 1000); c.scale(f, f); const m = K.get('ribbon'); if (m) { c.reveal = [m.px, m.py, 2.65, u >= 1 ? 9 : out3(u) * (TAU + 0.5)]; K.half(m, front); c.reveal = null; } c.restore(); };
  const wraps = (t, P, front) => { const k = Math.max(0.5, P.s / 176); wrap(P, front, t - 20, 1, 24, SW * 0.55, 210 * k, 250 * k); wrap(P, front, t - SW * 0.32, -1, -24, SW * 0.45, 250 * k, 200 * k); if (U) wrap(P, front, t - SW * 0.55, 1, 2, SW * 0.36, 300 * k, 190 * k, 0.5); const w = t - SW; if (w > -10) { wrap(P, front, w + 90, 1, 0, 120, 200, U ? 470 : 350); if (U) wrap(P, front, w + 40, -1, 4, 130, 160, 400, -0.3); } };
  // 後ろから放つ光: 風の刃の絵を放射に並べる
  const rays = (x, y, z, a, r, n) => { if (a > 0) K.glow(() => { for (let i = 0; i < n; i++) { const L = z * (i % 2 ? 0.8 : 1), an = r + i * TAU / n; K.at(`gust${i % 2 ? 1 : 2}`, x + Math.cos(an) * L * 0.42, y + Math.sin(an) * L * 0.42, L / 630, a, an); } }); };
  const ringPop = (x, y, q, za, zb, l, a0) => { if (q < 0 || q > l) return; const f = lerp(za, zb, out3(q / l)) / 630, a = a0 * (1 - prog(q, l * 0.35, l * 0.65)); K.hot(0.4, () => K.at('ring', x, y, f, a, q / 500)); };
  // 背中で開く花びら。技へ移るときに閉じる
  const WG = U ? [[0.42, 122, 0, 1], [0.8, 138, 24, 2], [1.17, 132, 48, 11], [1.54, 112, 72, 0], [1.92, 88, 96, 12]] : [[0.5, 104, 0, 1], [0.98, 104, 25, 11], [1.46, 84, 50, 12]];
  const wings = (t, P, off) => { const v = 1 - prog(t, off, 130); if (t < SW || v <= 0) return; WG.forEach(([an, hh, d, n], i) => { const g1 = cl((t - SW - d) / 150), m = K.get(`leaf${n}`); if (g1 <= 0 || !m) return; const e = back(g1) * v, k = P.s / C.s, h = hh * k, w = h * m.w / m.h; for (const sd of [-1, 1]) { const one = (al) => { c.save(); c.alpha = al; c.translate(P.x + sd * 8 * k, P.y - 6 * k); c.scale(sd, 1); c.rotate(an + (1 - e) * 0.9 + Math.sin(t / 120 + i) * 0.03); const y = h * (0.35 + 0.65 * e); c.draw(m, -w * 0.3, -y, w, y); c.restore(); }; K.hot(0.22 * Math.exp(-(t - SW) / 110), () => one(v)); } }); };
  return {
    SW, C, D, rise, leaf, thin,
    // 使う子と、後ろの層。RV = 元の姿に戻る時刻 / off = 背中の花びらを閉じる時刻
    ally(o, P, RV, off) {
      const { t } = o; if (t < 0 || P.done) return false;
      const w = t - SW, bk = t - RV, on = env(t, 0, RV + 330, 160, 200); K.haze('g#5fb8ff', P.x, P.y, P.s * 2.1, P.s * 2.1, 0.34 * on);
      const L = w < 0 ? in3(prog(t, SW - 130, 130)) : Math.exp(-w / (U ? 120 : 85)), hz = (U ? 330 : 260) * (0.4 + 0.6 * L);
      if (t < off) { rays(P.x, P.y, (U ? 400 : 290) * (0.55 + 0.45 * (w < 0 ? L : 1) + cl(w, 0, 300) / 900), 0.8 * L, 0.2 + t / 1500, U ? 10 : 8); K.haze('g#d8f1ff', P.x, P.y, hz, hz, 0.95 * L); }
      const LB = bk < 0 ? in3(prog(t, RV - 110, 110)) : Math.exp(-bk / 90); if (bk > -110) { rays(P.x, P.y, 210 + cl(bk, 0, 300) * 0.2, 0.7 * LB, 0.5 + bk / 1500, 8); K.haze('g#d8f1ff', P.x, P.y, 200, 200, 0.9 * LB); }
      gather(t, P, false); wraps(t, P, false); wrap(P, false, t - RV + 130, 1, 10, 170, 190, 250); wings(t, P, off);
      // 強い光の中で影になり、はじけた光の中から変身した姿が出る
      const im = w >= 0 && bk < 0 ? o.im2 : o.im, s = P.s * (1 + (bk > 0 ? 0.16 * Math.exp(-bk / 70) : 0)), r = P.r || 0;
      const sh = w < 0 ? prog(t, SW - 120, 80) : bk > -100 && bk < 0 ? prog(bk, -100, 70) : 0, wa = w >= 0 && w < 120 ? 1 - prog(w, 15, 100) : bk >= 0 ? 1 - prog(bk, 10, 110) : 0;
      o.me(P.x, P.y, s, r, im, 1, sh > 0 ? battleFxBoostTint('#142a6e', 0.94 * sh) : wa > 0 ? battleFxBoostTint('#eaf6ff', wa) : 0);
      return true;
    },
    // 手前の層。to = 変身の花びらが吸い込まれる所(蕾)
    front(o, P, RV, to) {
      const { t } = o; if (t < 0) return; gather(t, P, true); wraps(t, P, true); wrap(P, true, t - RV + 130, 1, 10, 170, 190, 250);
      const w = t - SW, bk = t - RV; ringPop(C.x, C.y, w, 90, U ? 400 : 300, U ? 420 : 320, U ? 1 : 0.85); if (U) ringPop(C.x, C.y, w - 70, 60, 290, 360, 0.7); ringPop(D.x, D.y, bk, 50, 190, 300, 0.8);
      K.glow(() => { const k = P.s / 176, r = rnd(4), e = env(t, 40, SW + 340, 120, 200); for (let i = 0; i < 34; i++) { const a = r() * TAU, d = (44 + r() * 100) * k, n = r(); if (e <= 0 || (c.lite && i % 2)) continue; K.spr(i % 4 ? 'd#bfeaff' : 'd#ffe9a8', P.x + Math.cos(a + t / 900) * d, P.y + Math.sin(a + t / 900) * d, 3 + n * 6, 3 + n * 6, e * (0.5 + 0.5 * Math.sin(t / 50 + i))); } });
      // 弾ける花びら: 顔の前を空けて、外へ大きく
      if (w >= 0) for (const L of thin(BU)) { if (w > L.l) continue; const T = w / 1000, d = 44 + L.v * (1 - Math.exp(-4.6 * T)) / 4.6; leaf(L.n, C.x + Math.cos(L.a) * d, C.y + Math.sin(L.a) * d * (Math.sin(L.a) < 0 ? 0.62 : 0.95) + 120 * T * T, L.z * (L.n > 5 ? 1.2 : 0.82), L.a + 1.57 + w * L.r, 0.4 + 0.6 * Math.abs(Math.cos(T * 7 + L.p)), env(w, 0, L.l, 15, 220)); }
      if (to) for (let i = 0; i < 24; i++) { const u = prog(t, to.t0 + i * 5 - 30, to.t1 - to.t0 - 60); if (u <= 0 || u >= 1) continue; const a = i * 2.4 + u * 4.4, d = 150 * (1 - in3(u)), v = u * u; leaf(IDX[i % 12], lerp(P.x, to.x, v) + Math.cos(a) * d, lerp(P.y, to.y, v) + Math.sin(a) * d * 0.8, 0.66 * (1 - 0.5 * u), a, 0.4 + 0.6 * Math.abs(Math.cos(a * 1.3)), env(u, 0, 1, 0.15, 0.1)); }
      // 元の姿へ: 光がほどけて、花びらが散る
      if (bk >= 0) for (let i = 0; i < 28; i++) { const l = 380 + i % 4 * 80; if (bk > l || (c.lite && i % 2)) continue; const T = bk / 1000, a = i * 2.4, d = 38 + (420 + i % 4 * 110) * (1 - Math.exp(-4.4 * T)) / 4.4; leaf([11, 12, 10, 1, 4, 3, 5][i % 7], D.x + Math.cos(a) * d, D.y + Math.sin(a) * d * 0.85 + 150 * T * T, (i % 7 === 3 ? 0.5 : 0.62) + i % 3 * 0.12, a + 1.57 + T * 5, 0.3 + 0.7 * Math.abs(Math.cos(T * 9 + i)), env(bk, 0, l, 15, 240)); }
    },
  };
};

// フロリエル「風花よ宵を斬り裂け」(見本 gust): 変身した勢いのまま、風になって敵を斬り抜ける → 遅れて風の刃が開く → 元の姿へ
const battleFxBoostGust = (P0) => {
  const { K, c, A, E, T } = P0, { cl, lerp, prog, out3, in3, smooth, env, rnd } = BFB;
  const M = battleFxBoostMorph({ ...P0, U: false }), wind = 540, I = 690, stop = 70, RV = Math.max(I + 400, T - 380), dx = Math.cos(-0.72), dy = Math.sin(-0.72), rs = rnd(17), back0 = I + 100, far = { x: E.x + 92, y: E.y - 84 };
  const LF = Array.from({ length: 34 }, (_, i) => ({ i: [11, 12, 10, 5, 3, 4, 11, 2][i % 8], a: -0.72 + (rs() - 0.5) * 1.5, v: 420 + rs() * 760, s: 0.45 + rs() * 0.45, p: rs() * 9, r: (rs() - 0.5) * 0.016, l: 520 + rs() * 460, o: (rs() - 0.5) * 170 }));
  const gust = (n, z, off, a, wid = 1) => K.at(`gust${n}`, E.x - dy * off, E.y + dx * off, z / 630, a, -0.785, 1, wid);
  const where = (t) => {
    const { C, D } = M, s1 = 116;
    if (t < wind) { const P = M.rise(t), u = Math.sin(Math.PI / 2 * prog(t, wind - 110, 110)); return { ...P, x: P.x - 12 * u, y: P.y + 10 * u, r: P.r - 0.12 * u }; }
    if (t < back0) { const u = prog(t, wind, I - wind - 10), v = smooth(u); return { x: lerp(C.x - 12, far.x, v), y: lerp(C.y + 10, far.y, v), s: lerp(C.s, s1, v), r: 0.24 * v, fast: u < 1 }; }
    const v = smooth(prog(t, back0, 270)), z = in3(prog(t, RV + 130, 220)); return { x: lerp(lerp(far.x, D.x, v), A.x, z) + Math.sin(Math.PI * v) * 36, y: lerp(lerp(far.y, D.y, v), A.y, z) - Math.sin(Math.PI * v) * 26 - Math.sin(Math.PI * z) * 14, s: lerp(lerp(s1, D.s, v), A.s, z), r: 0.24 * (1 - v), done: t > RV + 350 };
  };
  return {
    I, stop, len: RV + 480, push: 24, where,
    shade: (t) => 0.45 * prog(t, 0, 200) * (1 - prog(t, I + 480, 380)), dark: (q) => 0.45 * env(q, -60, 560, 60, 300),
    lit: (o) => [['#c4b5fd', o.q < 0 ? 0 : 0.5 * Math.exp(-o.q / 300)], ['#ffffff', o.q < 0 ? 0 : 0.3 * Math.exp(-o.q / 60)]], bloom: (o) => 0.1 + (o.q > 0 ? 0.2 * Math.exp(-o.q / 120) : 0),
    back(o) { if (o.q > -40) K.haze('g#6d5bff', E.x, E.y, 480, 480, 0.5 * env(o.q, -40, 700, 60, 520)); },
    ally(o) {
      const { t } = o, P = o.from(where(t)); if (t < 0 || P.done) return false;
      if (P.fast) for (let i = 6; i > 0; i--) { const b = where(Math.max(wind, t - i * 10)); K.glow(() => o.me(b.x, b.y, b.s, b.r, o.im2, 0.05 * (7 - i))); }
      if (t > wind && t < I + 120) { const b = where(Math.min(t, I - 10)), p = where(Math.max(wind, Math.min(t, I - 10) - 14)), m = K.get('trail'); if (m) { c.save(); c.alpha = env(t, wind, I + 120, 40, 120); c.translate(b.x, b.y); c.rotate(Math.atan2(b.y - p.y, b.x - p.x) + Math.PI / 2); c.scale(0.5, 0.72); c.draw(m, -m.w / 2, 0, m.w, m.h); c.restore(); } }
      return M.ally(o, P, RV, wind - 40);
    },
    front(o) {
      const { t, q } = o; M.front(o, where(t), RV);
      for (let i = 0; i < 26; i++) { const tb = wind + i * 5, k = t - tb, l = 420 + i % 5 * 60; if (k < 0 || k > l) continue; const b = where(tb), u = k / 1000, sd = i % 2 ? 1 : -1; M.leaf([11, 12, 10, 5, 3, 4, 1][i % 7], b.x + sd * (18 + i % 4 * 9) * out3(cl(k / 260)) + dx * 90 * u, b.y + sd * 14 + dy * 90 * u + 120 * u * u, 0.5 + i % 3 * 0.12, i + u * 6, 0.3 + 0.7 * Math.abs(Math.cos(u * 8 + i)), env(k, 0, l, 25, 260)); }
      // 風のすじ → 風の刃 → 平行に走る3すじ → 消えぎわ
      if (t > wind && q < 120) { const a = env(t, wind, I + 120, 60, 120); K.hot(0.6, () => gust(0, 400, 0, a)); }
      if (q < 0) return;
      const w0 = q < 40 ? q / 40 : 1, a = 1 - prog(q, 210, 200), z = 410 + 60 * out3(cl(q / 400)); K.hot(0.45 + 0.5 * Math.exp(-q / 70), () => gust(2, z, 0, a, 0.4 + 1.6 * w0 * (1 - 0.45 * prog(q, 120, 260))));
      K.glow(() => { K.spr('d#e4dcff', E.x, E.y, 210, 210, 0.8 * Math.exp(-q / 60)); });
      [[-44, 70, 0.8], [42, 125, 0.74], [-14, 185, 0.62]].forEach(([off, d, m]) => { const k = q - d; if (k < 0 || k > 300) return; const al = env(k, 0, 300, 20, 220); K.hot(0.7, () => gust(1, 420 * m + 80, off, al, 1.7)); });
      const e = q - 260; if (e > 0 && e < 420) gust(3, 430, e * 0.03, env(e, 0, 420, 60, 300));
      for (const L of M.thin(LF)) { if (q > L.l) continue; const u = q / 1000, D = (1 - Math.exp(-3 * u)) / 3; M.leaf(L.i, E.x - dy * L.o * 0.5 + Math.cos(L.a) * L.v * D, E.y + dx * L.o * 0.5 + Math.sin(L.a) * L.v * D + 90 * u * u + Math.sin(u * 8 + L.p) * 8, L.s, L.p + q * L.r, 0.3 + 0.7 * Math.abs(Math.cos(u * 7 + L.p)), env(q, 0, L.l, 20, 300)); }
      K.glow(() => { const r = rnd(6); for (let i = 0; i < 40; i++) { const an = -0.72 + (r() - 0.5) * 2, v = 260 + r() * 620, l = 300 + r() * 460, n = r(); if (q > l || (c.lite && i % 2)) continue; const u = q / 1000, D = (1 - Math.exp(-3.4 * u)) / 3.4, s = (4 + n * 8) * (1 - q / l); K.spr(i % 3 ? 'd#d9d0ff' : 'd#ffe9a8', E.x + Math.cos(an) * v * D, E.y + Math.sin(an) * v * D + 60 * u * u, s * 3, s, 1 - q / l, an); } });
    },
  };
};

// フロリエルのほかの技(見本 icebloom)。変身 → 花びらが蕾に集まる → 蕾が敵へ → 咲く → 砕けて花びらが舞う
//   U = 必殺技。art = その技の絵(♪ぽっけ♪の4コマ)。null は「幽幻なる氷華の大輪」で、花びらが1枚ずつ開く大輪にする
const battleFxBoostBloom = (P0) => {
  const { K, c, A, E, T, U, art, place } = P0, { TAU, cl, lerp, prog, out3, in3, back, smooth, env, noise, rnd } = BFB;
  const M = battleFxBoostMorph(P0), wind = U ? 810 : 500, fly = U ? 960 : 520, I = U ? 1190 : 710, stop = U ? 120 : 70, hold = U ? 560 : 250, RV = Math.max(I + stop + hold + 120, T - 400), base = E.y + 66, G = U ? 1 : 0.74, k0 = 300 / 630 * G;
  const B0 = { x: M.C.x + (U ? 88 : 62), y: M.C.y - 4 }, FC = { x: E.x, y: E.y + 2 }, order = [1, 0, 5, 4, 3, 2], seed = rnd(3), mist = battleFxBoostTint('#cfeaff');
  const LF = Array.from({ length: U ? 40 : 24 }, (_, i) => ({ i: [0, 1, 2, 3, 4, 5, 0, 7, 10, 11, 12, 1, 2][i % 13], a: i * 2.399 + seed() * 0.5, v: (330 + seed() * 620) * G, s: (i % 13 < 3 || i % 13 > 10 ? 0.95 : 0.6) + seed() * 0.4, r: (seed() - 0.5) * 0.011, p: seed() * 9, l: 560 + seed() * 420 }));
  const layer = (n, s, rot, a, dx = 0, dy = 0) => K.at(n, FC.x + dx, FC.y + dy, k0 * s, a, rot);
  const pt = (u) => ({ x: lerp(B0.x, FC.x, u) + Math.sin(Math.PI * u) * 16, y: lerp(B0.y, FC.y, u) - Math.sin(Math.PI * u) * 34 });
  const wind1 = (q, front) => { const m = K.get('ribbon'), u = cl(q / 300), out = cl((q - 300) / 300), a = 1 - out; if (!m || u <= 0 || a <= 0) return; const f = 330 * G * (1 + 0.12 * out) / 630; c.save(); c.alpha = a; c.translate(FC.x, FC.y + 6); c.rotate(out * 0.5); c.scale(f, f); c.reveal = [m.px, m.py, 2.65, u >= 1 ? 9 : out3(u) * (TAU + 0.5)]; K.half(m, front); c.reveal = null; c.restore(); };
  const where = (t) => { const { C, D } = M; if (t < wind - 40) return M.rise(t); const u = prog(t, wind - 40, 90), u2 = prog(t, wind + 50, 330), L = Math.sin(Math.PI / 2 * u) * (1 - u2), v = smooth(u2), z = in3(prog(t, RV + 150, 230)); return { x: lerp(lerp(C.x, D.x, v) + 30 * L, A.x, z), y: lerp(lerp(C.y, D.y, v) - 16 * L, A.y, z) - Math.sin(Math.PI * z) * 16, s: lerp(lerp(C.s, D.s, v) + 16 * L, A.s, z), r: 0.12 * L, done: t > RV + 380 }; };
  // その技の絵: 立ち上がり → ため → 着弾 → 余韻。1コマずつ、ふくらむ・回る・ほどける動きでつなぐ
  const size = art ? 168 * (place.size || 1.6) * (U ? 1.12 : 1) : 0, ax = E.x, ay = E.y + (place.y || 0) * 168;
  const cell = (i, z, a, r, glow) => { const m = K.get(art[i]); if (!m || a <= 0) return; const one = (al) => { c.save(); c.alpha = al; c.translate(ax, ay); c.rotate(r); c.scale(c.mirror ? -z / m.w : z / m.w, z / m.w); c.draw(m, -m.w / 2, -m.h / 2, m.w, m.h); c.restore(); }; K.hot(Math.max(0, glow), () => one(a)); };
  const bloomArt = (o) => {
    const q = o.q, a1 = -250, a2 = -110;
    cell(0, size * (0.6 + 0.35 * out3(prog(q, a1, 160))), env(q, a1, a2 + 40, 80, 60), 0, 0.3);
    cell(1, size * (0.85 + 0.15 * prog(q, a2, 110)), env(q, a2, 40, 50, 50), 0, 0.3 + 0.4 * prog(q, a2, 110));
    if (q >= -10) { const b = q - hold; cell(2, size * lerp(0.72, 1.06, back(cl((q + 10) / 150))) * (1 + 0.012 * Math.sin(q / 90)) * (1 + 0.1 * cl(b / 160)), 1 - prog(b, 0, 160), 0, 0.12 + 0.6 * Math.exp(-q / 100)); if (b > -40) cell(3, size * (1 + 0.22 * out3(cl(b / 520))), env(b, -40, 560, 120, 360), 0, 0.35); }
  };
  const flower = (o) => {
    const { q, w } = o, b = q - hold; if (q < -10 || b >= 60) return;
    const all = prog(q, 260, 90), br = 1 + 0.018 * Math.sin(w / 170), al = 1 - prog(b, 0, 60), rot = (1 - out3(cl(q / 420))) * -0.5;
    if (all < 1) order.forEach((n, i) => { const g1 = cl((q - i * 32) / 170); if (g1 > 0) layer(`petal${n}`, back(g1), rot + (1 - out3(g1)) * -0.5, 1); });
    if (all > 0) K.hot(0.42 * Math.exp(-Math.max(0, q - 260) / 150), () => layer('flower', br, rot, all * al)); if (all < 1) layer('core', back(cl((q + 10) / 150)) * br, rot, al);
    K.glow(() => { K.spr('d#bfeaff', FC.x, FC.y, 190, 190, 0.85 * Math.exp(-Math.max(0, q) / 75)); });
  };
  return {
    I, stop, len: RV + 560, push: 14, where, numDown: !art,
    shade: (t) => 0.5 * prog(t, 0, 260) * (1 - prog(t, I + hold + (U ? 420 : 260), 420)), dark: (q) => 0.5 * env(q, -200, hold + 420, 160, 380),
    lit: (o) => { const b = o.q - hold; return [['#4aa8ff', o.q < 0 ? 0.5 * env(o.t, fly, I + 60, 160, 60) : 0.6 * (1 - prog(o.q, hold, 420)), true], ['#bfeaff', o.q < 0 ? 0 : 0.3 * Math.exp(-o.q / 90) + (b > 0 ? 0.3 * Math.exp(-b / 130) : 0)]]; },
    bloom: (o) => { const b = o.q - hold; return (o.q > 160 && b < 0 ? 0.05 : 0.13) + (o.q > 0 ? 0.14 * Math.exp(-o.q / 140) + (b > 0 ? 0.12 * Math.exp(-b / 110) : 0) : 0); },
    back(o) {
      const { t, q } = o, ga = env(t, fly + 60, I + stop + hold + 700, 200, 500);
      if (ga > 0) { K.floor('g#06102a', E.x, base, 330 * G, 0.9 * ga, 0.27); K.glow(() => K.floor('g#66c7ff', E.x, base, 400 * G, 0.8 * ga, 0.27)); }
      if (q > -60) { const a = env(q, -60, hold + 260, 130, 260); K.haze('g#2f7bff', FC.x, FC.y, 560 * G, 560 * G, 0.5 * a); for (let i = 0; i < 9; i++) { const r = i * TAU / 9 + t / 5200, L = (190 + 46 * Math.sin(i * 2.7 + t / 330)) * G; K.haze('g#dff4ff', FC.x + Math.cos(r) * (30 + L / 2), FC.y + Math.sin(r) * (30 + L / 2), L, 30, 0.2 * a * (0.6 + 0.4 * Math.sin(i * 1.9 + t / 210)), r); } }
      if (!P0.boss) wind1(t - fly, false);
    },
    ally(o) { return M.ally(o, o.from(where(o.t)), RV, wind - 50); },
    front(o) {
      const { t, q } = o, b = q - hold; M.front(o, where(t), RV, { x: B0.x, y: B0.y, t0: wind - 170, t1: wind + 30 });
      // 蕾: 手もとで結ばれ、風と花びらを引いて敵へ
      if (t > wind - 220 && q < 40) {
        const g0 = back(cl((t - wind + 220) / 200)), t1 = U ? fly + 60 : I - 30, v = smooth(prog(t, wind, t1 - wind)), p = pt(v), gr = (1 + 0.75 * prog(t, t1, Math.max(1, I - t1))) * (U ? 1 : 0.8);
        K.haze('g#7fd4ff', p.x, p.y, 190 * g0 * gr, 190 * g0 * gr, 0.55); K.glow(() => { if (v > 0) for (let i = 1; i < 16; i++) { const e = pt(Math.max(0, v - i * 0.035)); K.spr('d#bfeaff', e.x, e.y, 34 - i * 1.7, 34 - i * 1.7, 0.5 * (1 - i / 16)); } });
        const m = K.get('trail'); if (v > 0 && v < 1 && m) { const d = pt(Math.min(1, v + 0.02)); c.save(); c.alpha = Math.sin(Math.PI * v); c.translate(p.x, p.y); c.rotate(Math.atan2(d.y - p.y, d.x - p.x) + Math.PI / 2); c.scale(0.36, 0.36 + 0.1 * Math.sin(Math.PI * v)); c.draw(m, -m.w / 2, 10, m.w, m.h); c.restore(); }
        const bs = 92 * g0 * gr * (1 + 0.05 * Math.sin(t / 40)), fade = art ? 1 - prog(q, -120, 100) : 1 - prog(q, 0, 40); K.hot(t > fly ? 0.5 * prog(t, I - 90, 90) : 0, () => K.pic('bud', p.x, p.y, bs, fade, Math.sin(t / 130) * 0.06 * (1 - v)));
      }
      if (art) { bloomArt(o); K.glow(() => K.spr('d#bfeaff', ax, ay, 190 * G, 190 * G, q < 0 ? 0 : 0.7 * Math.exp(-q / 75))); } else flower(o);
      // 金の輪: 走って閉じ、逆に回る
      if (U && q > 60 && b < 260) { const u = out3(cl((q - 60) / 340)), a = 1 - prog(b, 0, 260), s = 1.04 + 0.35 * out3(cl(b / 260)), m = K.get('ring'); if (m) { const one = (al) => { c.reveal = u >= 1 ? null : [m.px, m.py, -1.57, TAU * u + 0.3]; K.at(m, FC.x, FC.y + 13, k0 * s, al, -q / 2600); if (u >= 1) K.at(m, FC.x, FC.y + 13, k0 * s, al * 0.8, 0.62 - q / 2600); c.reveal = null; }; K.hot(0.16, () => one(a)); K.glow(() => { if (u < 1) { const e = -1.57 + TAU * u - q / 2600; K.spr('d#fff0c0', FC.x + Math.cos(e) * 130, FC.y + 13 + Math.sin(e) * 130, 40, 40, 0.9); } }); } }
      if (P0.boss) wind1(t - fly, false); // 体の大きいボスは、奥の半分が体に隠れて、渦がまっすぐ途切れて見える(2026-12-23 覚醒ムー)。輪を丸ごと手前に描く
      wind1(t - fly, true); if (t > fly && t < fly + 600) K.glow(() => { const a = 2.65 + out3(cl((t - fly) / 300)) * (TAU + 0.5); K.spr('d#9fe0ff', FC.x + Math.cos(a) * 130 * G, FC.y + Math.sin(a) * 92 * G, 46, 46, 1 - (t - fly) / 600); });
      // 砕ける: 花びらの板が飛び、本物の花びらが舞い落ちる
      if (b >= 0) {
        K.glow(() => K.spr('d#dff4ff', FC.x, FC.y, 250 * G, 250 * G, 0.55 * Math.exp(-b / 60)));
        if (!art && b < 110) order.forEach((n) => { const an = [-1.02, -0.13, 0.62, 1.72, 2.85, 3.86][n], d = 26 * out3(b / 110); layer(`petal${n}`, 1 + 0.06 * (b / 110), (n % 2 ? 1 : -1) * 0.1 * (b / 110), 1 - b / 110, Math.cos(an) * d, Math.sin(an) * d); });
        for (const L of M.thin(LF)) { if (b > L.l) continue; const u = b / 1000, D = (1 - Math.exp(-3 * u)) / 3; M.leaf(L.i, FC.x + Math.cos(L.a) * L.v * D + Math.sin(u * 5 + L.p) * 15, FC.y + Math.sin(L.a) * L.v * D * 0.85 + 95 * u * u + 16 * u, L.s * (U ? 1 : 0.8), L.p + b * L.r, 0.3 + 0.7 * Math.abs(Math.cos(u * 5.5 + L.p)), env(b, 0, L.l, 30, 450)); }
      }
      if (t > fly) K.glow(() => { const r = rnd(8), e = env(t, fly, I + stop + hold + 560, 260, 420), ex = b > 0 ? 1 + b / 700 : 1; for (let i = 0; i < (U ? 54 : 30); i++) { const a = r() * TAU, d = (40 + r() * 150) * G, sp = r(); if (e <= 0 || (c.lite && i % 2)) continue; K.spr(i % 4 ? 'd#bfeaff' : 'd#ffe9a8', FC.x + Math.cos(a + t / 2600) * d * ex, FC.y + Math.sin(a + t / 2600) * d * 0.9 * ex - (t - fly) * 0.02 * sp, 4 + sp * 9, 4 + sp * 9, e * (0.5 + 0.5 * Math.sin(t / (60 + sp * 90) + i))); } });
      if (U) for (let i = 0; i < 6; i++) { const a = env(t, I - 60 + i * 40, I + stop + hold + 520, 240, 420); if (a > 0) K.smoke(3 + (i % 5), E.x + (i - 2.5) * 48 + noise(t / 800, i) * 16, base + 2, 150, 0.26 * a, i, mist); }
    },
  };
};
