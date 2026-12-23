// ==================== 技の演出の強化: パンドラの大技「ダイスキライライ」(台帳 r1222-007・社長 2026-12-23「今すぐ直す」) ====================
//   鍵穴から光が噴き出す → 裂けて2人にはじける → 手を取り合う静かな一瞬 → 反発で端まで飛ぶ → 金と紫の雷が続けて太くなる → 2色がねじれた1本で地面が割れる
//   ・背景と2人の絵 … 画面の部品(transform と opacity だけを動かす)。canvas に塗らないので、絵がぼやけず、塗る面も増えない
//   ・光・雷・ひび … 今ある組の絵(acts)だけで描く。新しい絵は読まない
//   ・2人の絵が無い時(受け継いだほかの子・型の無い染色)は、使う子の姿を金と紫の光の影にして2つに分ける

// 分かれた2人の絵。手札に技が入った時に小さく焼いておき、戦いを出る時に手放す
const battleFxBoostTwins = (() => {
  const book = new Map(), SIZE = 320;
  const dyed = (m) => Array.isArray(m.colors) && m.colors.some(Boolean);
  return {
    get: (key) => { const v = book.get(key); return v && v.done ? v.art : null; },
    make(m) {
      if (!m || m.id !== 'Pandora' || typeof PANDORA_DEVIL_IMG === 'undefined') return;
      if (dyed(m) && !EXACT_DYE_MASKS_BY_ART.Pandora) return; // 染める型が無いうちは、色の食い違いを出さない
      const key = battleFxBoostActorKey(m); if (book.has(key)) return;
      const v = { done: false, art: null, dead: false }; book.set(key, v);
      Promise.all([PANDORA_DEVIL_IMG, PANDORA_ANGEL_IMG].map((src) => _bakeDyedMonsterCanvasRaw({ baseId: 'Pandora', src, masuColors: m.colors }, SIZE)))
        .then((L) => { if (v.dead || !L.every(Boolean)) { L.forEach((c) => { if (c) c.width = c.height = 1; }); return; } v.art = L; v.done = true; }).catch(() => {});
    },
    drop() { book.forEach((v) => { v.dead = true; if (v.art) v.art.forEach((c) => { c.remove(); c.width = c.height = 1; }); }); book.clear(); },
  };
})();

function battleFxBoostDaisuki(kit) {
  const { cl, lerp, prog, out3, in3, back, smooth, rnd, TAU } = BFB, c = kit.c;
  const GOLD = '#ffc23d', VIO = '#8b3dff', PALE = '#fff1c4', LILAC = '#d9c2ff', WHITE = '#ffffff';
  // 時刻(ms): 裂ける・手を取る・反発・最初の雷・最後の1本(当たりから)・2人が戻る
  const SP = 600, MEET = 1030, BOOM = 1235, HIT = 1290, HITS = [0, 120, 230, 330, 450], LAST = 450, RET = 1920, HOME = 2130, LEN = 2340, SHORT = 960;
  const EZ = { l: (u) => u, o: out3, i: in3, s: smooth };
  const keys = (L) => (v) => { let i = 0; while (i < L.length - 1 && v >= L[i + 1][0]) i += 1; const a = L[i], b = L[Math.min(i + 1, L.length - 1)], u = a === b ? 0 : EZ[a[5] || 's'](cl((v - a[0]) / (b[0] - a[0]))); return [1, 2, 3, 4].map((n) => lerp(a[n], b[n], u)); };
  const dot = () => kit.dot(WHITE);
  const tinted = (col, f, m = dot()) => { const r = kit.r, n = battleFxBoostTint(col); if (m) m.tint = n; if (r) r.tint = n; f(); if (m) m.tint = 0; if (r) r.tint = 0; }; // 絵は m.tint・帯は r.tint を見る
  const add = (f) => kit.glowPass(f);
  // まん中が白く、外へ色がにじむ光
  const glow = (x, y, z, col, a, core = 0.42) => { if (a <= 0.01) return; add(() => { tinted(col, () => kit.spr(c, dot(), x, y, z, z, a * 0.7)); if (core) kit.spr(c, dot(), x, y, z * core * 0.62, z * core * 0.62, a * 0.85); }); };
  // 細く長い鋭い筋。画面の向き an へ、x,y から d だけ離れて長さ L
  const ray = (x, y, an, d, L, h, col, a) => { if (a <= 0.01 || L < 2) return; c.save(); c.translate(x, y); c.rotate(an); tinted(col, () => { c.globalAlpha = Math.min(1, a); c.drawImage(dot(), d, -h * 1.3, L, h * 2.6); }); c.globalAlpha = Math.min(1, a); c.drawImage(dot(), d + L * 0.06, -h * 0.22, L * 0.7, h * 0.44); c.restore(); };
  // 稲妻1本: 広いにじみ → 色 → 白い芯
  const bolt = (B, w, col, a, tip = 0.8) => { if (a <= 0.01) return; const m = dot(); add(() => { for (const [P, n, d] of B) { const z = w * n; tinted(col, () => { c.strip(P, z * 9, z * (d ? 1 : 9 * tip), m, a * 0.5); c.strip(P, z * 3.6, z * (d ? 0.4 : 3.6 * tip), m, a); }); c.strip(P, z * 1.7, z * (d ? 0.2 : 1.7 * tip), m, a); } }); };

  return (sc, A, E) => {
    const S0 = sc.short ? SHORT : 0, sd = sc.mirror ? -1 : 1, crit = !!sc.crit, K = kit;
    const half = Math.min(sc.w ? (sc.mirror ? sc.w - E.x : E.x) : 195, 195), FAR = Math.max(92, Math.min(150, half - 42));
    const h = { x: A.x, y: A.y + 31 }, X = (dx) => E.x + sd * dx, fy = E.y + 74, R = rnd(907);
    const RAYS = Array.from({ length: 16 }, (_, i) => ({ a: i / 16 * TAU + (R() - 0.5) * 0.3, l: 0.6 + R() * 0.6, h: 3 + R() * 4, d: R() * 200 }));
    const MOTES = Array.from({ length: 14 }, () => ({ x: (R() - 0.5) * 190, y: -R() * 130, v: 14 + R() * 26, z: 4 + R() * 5, p: R() * 9 }));
    const ROCKS = Array.from({ length: 9 }, (_, i) => ({ k: `ks${[0, 1, 3][i % 3]}`, x: (R() - 0.5) * 120, vx: (R() - 0.5) * 420, vy: -260 - R() * 300, z: 9 + R() * 14, r: (R() - 0.5) * 0.02 }));
    const V = (w) => w + S0;
    // パンドラ(1人): 札から前へ出て、宙でこらえる。[時刻, 画面の横のずれ, 足もと, 大きさ, 傾き]
    const hx = (h.x - E.x) * sd, me = keys([[0, hx, h.y, 62, 0, 'o'], [70, hx, h.y + 4, 66, 0, 'o'], [300, 0, fy - 2, 132, 0, 's'], [540, 0, fy - 12, 140, 0, 'o'], [SP, 0, fy - 16, 150, 0]]);
    // 2人: [時刻, 中心からの離れ, 足もと, 大きさ, 傾き(外向き)]
    const tw = keys([[SP, 6, fy - 14, 128, 0, 'o'], [790, FAR * 0.8, fy - 22, 120, 0.34, 's'], [860, FAR * 0.82, fy - 16, 120, 0.2, 'i'], [MEET, 26, fy + 2, 134, -0.05, 'o'], [MEET + 60, 27.5, fy + 2, 134, 0, 's'], [BOOM, 26, fy + 1, 134, 0.02, 'o'], [BOOM + 90, FAR, fy - 22, 120, 0.42, 'o'], [HIT + LAST, FAR * 0.95, fy - 26, 120, 0.14, 'o'], [HIT + LAST + 80, FAR, fy - 30, 120, 0.3, 's'], [RET, FAR * 0.96, fy - 26, 118, 0.1, 'i'], [HOME, 0, h.y, 62, 0]]);
    const twin = (v, s) => { const [d, y, z, r] = tw(v), u = in3(prog(v, RET, HOME - RET)); return { x: s * d + hx * u, y: y - Math.sin(Math.PI * u) * 26, z, r: s * r, a: prog(v, SP - 4, 26) * (1 - prog(v, HOME - 50, 50)) }; };
    const hand = (v, s) => { const p = twin(v, s); return [X(p.x - s * p.z * 0.2), p.y - p.z * 0.45]; };
    const shake = (v) => (v > 300 && v < SP ? Math.sin(v / 9) * 3.4 * prog(v, 300, 260) : 0);
    // 敵へ落ちる雷。だんだん太く、最後の前は両側と空から
    const strike = (v, i) => {
      const q = v - HIT - HITS[i]; if (q < 0 || q > 150) return; const a = q < 70 ? 1 : 1 - prog(q, 70, 80), w = [3.2, 4.4, 5.4, 7][i] * (1 - 0.4 * prog(q, 30, 120)), s = i % 2 ? 1 : -1, seed = 11 + i * 7 + (q > 50 ? 3 : 0), ex = X((i % 2 ? 10 : -10)), ey = E.y + 6 - i * 6;
      for (const side of i < 2 ? [s] : [s, -s]) { const [x0, y0] = hand(v, side), col = side < 0 ? VIO : GOLD; bolt(K.bolt(x0, y0, ex, ey, seed + side, 3, 0.2), side === s ? w : w * 0.7, col, a); glow(x0, y0, 54 + w * 5, col, a); }
      if (i > 1) { bolt(K.bolt(X(-26 * s), -30, ex, fy - 8, seed + 5, 2, 0.12), w * 0.8, i % 2 ? VIO : GOLD, a); bolt(K.bolt(X(30 * s), -30, ex, fy - 8, seed + 9, 2, 0.12), w * 0.8, i % 2 ? GOLD : VIO, a); glow(ex, fy - 10, 74, i % 2 ? VIO : GOLD, a, 0.5); }
      const u = out3(q / 150); glow(ex, ey, 96 + 26 * i, i % 2 ? GOLD : VIO, a * 0.9, 0.4);
      add(() => { for (let n = 0; n < 9; n++) { const L = RAYS[(n + i * 5) % 16]; ray(ex, ey, L.a + i, 14 + 60 * u, (70 + 22 * i) * L.l * (1 - u * 0.5), L.h * 1.3, n % 2 ? GOLD : VIO, a); } });
    };
    // 最後の1本: 金と紫がねじれ合い、まん中で白く混ざる
    const pillar = (v) => {
      const q = v - HIT - LAST; if (q < 0 || q > 430) return; const g = out3(cl(q / 60)), a = 1 - prog(q, 190, 240), W = (crit ? 1.2 : 1) * (0.35 + 0.65 * g) * (1 - 0.75 * in3(prog(q, 130, 300))), top = -30, y1 = lerp(top, fy, cl(q / 34)), m = dot();
      const rope = (ph, amp) => { const P = []; for (let i = 0; i <= 22; i++) { const u = i / 22; P.push([X(Math.sin(u * 7.5 + ph) * amp * (0.6 + 0.4 * Math.sin(u * 3)) + (i % 2 ? 3.5 : -3.5)), lerp(top, y1, u)]); } return P; }, ph = q / 46, N = [[X(0), top], [X(0), y1]];
      add(() => {
        if (q < 230) { const e = 0.42 * (1 - prog(q, 130, 100)); tinted(VIO, () => c.strip([[X(-28), top], [X(-28), y1]], 130 * W, 110 * W, m, e)); tinted(GOLD, () => c.strip([[X(28), top], [X(28), y1]], 130 * W, 110 * W, m, e)); }
        c.strip(N, 34 * W, 24 * W, m, a * 0.55);
        for (const [p, col] of [[ph, GOLD], [ph + Math.PI, VIO]]) { const P = rope(p, 54 * W); tinted(col, () => { c.strip(P, 52 * W, 44 * W, m, a); }); c.strip(P, 9 * W, 7 * W, m, a); }
      });
      if (q > 40) glow(X(0), fy - 6, 150 * Math.max(W, 0.45), LILAC, a, 0.7); // 帯の切り口を光で包む
      const b = 1 - prog(q, 60, 210), u = out3(cl(q / 300)); glow(X(0), fy - 14, 290 * (0.6 + 0.4 * g), q % 60 < 30 ? VIO : GOLD, b * 0.7, 0.3);
      add(() => { for (let n = 0; n < 16; n++) { const L = RAYS[n], up = L.a % TAU, y = Math.sin(up); ray(X(0), fy - 12, up, 20 + 120 * u, (150 + 190 * g) * L.l * (1 - 0.6 * u), L.h * 2.2 * (y > 0.5 ? 0.6 : 1), Math.cos(up) * sd > 0 ? GOLD : VIO, b); } });
      // 地面を走る雷
      const gr = 1 - prog(q, 110, 150); for (let n = 0; n < 6; n++) { const s = n % 2 ? 1 : -1, L = (90 + 26 * n) * out3(cl(q / 110)); bolt(K.bolt(X(0), fy, X(s * L), fy + [-16, -10, 4, 10, 22, 26][n], 41 + n + (q > 90 ? 6 : 0), 1, 0.16), 2.8, s < 0 ? VIO : GOLD, gr, 0.06); }
    };
    return {
      act: true, unique: true, I: HIT - S0, wind: 300, len: LEN - S0, stop: 60, hits: HITS, push: 0, shake: crit ? 20 : 15, next: LEN - S0, near: [0, LEN], bloom: () => 0,
      shade: (t) => { const v = V(t); return 0.36 * prog(v, S0, 160) * (1 - prog(v, HIT + LAST + 260, 240)); },
      // 敵: 雷のたびに小さく跳ね、最後の1本で押しつぶされてから浮く
      react: (q) => { if (q < 0) return {}; const n = HITS.filter((t) => q >= t).length - 1, k = q - HITS[n]; if (n < 4) { const e = Math.exp(-k / 55), s = n % 2 ? -1 : 1; return { x: s * (8 + 3 * n) * e, y: -5 * e, r: s * 0.1 * e, sx: 1 - 0.07 * e, sy: 1 + 0.07 * e }; } const p = k < 90 ? out3(k / 90) : 1 - smooth(prog(k, 200, 200)), j = Math.exp(-k / 90) * Math.sin(k / 12); return { x: 6 * j, sx: 1 + 0.26 * p, sy: 1 - 0.34 * p }; },
      lit: () => [], // 敵の白い写しは使わない(待機の動きの途中で止まった敵と場所がずれ、二重に見えるため)。光は当たった所の光で見せる
      se: [[60, 'audio/se-bt-swing.mp3', 0.5], [320, 'audio/se-bt-elec-charge.mp3', 0.7], [SP, 'audio/se-bt-holy-hit.mp3', 0.8], [BOOM, 'audio/se-bt-swing.mp3', 0.8], [HIT, 'audio/se-bt-thunder.mp3', 0.9], [HIT + 230, 'audio/se-bt-thunder.mp3', 0.9], [HIT + LAST, 'audio/se-bt-thunder.mp3', 1], [HIT + LAST + 20, 'audio/se-bt-punch.mp3', 0.9]].filter(([t]) => t >= S0).map(([t, s, g]) => [t - S0, s, g]),
      back(o) {
        const v = V(o.w), q = v - HIT - LAST; if (v < SP) { const [x, , s] = me(v); K.shadow(X(x), v < 80 ? h.y : fy + 4, s, 0.6); }
        if (q > 0 && q < 640) { const z = 330 * back(cl(q / 80)), a = 1 - prog(q, 400, 240), m = K.X['crack']; tinted('#0a0414', () => K.spr(c, m, X(0), fy + 6, z, z * 0.36, a), m); if (q < 380) add(() => tinted(LILAC, () => K.spr(c, m, X(0), fy + 6, z, z * 0.36, 0.9 * (1 - prog(q, 80, 300))), m)); }
      },
      ally(o, im) {
        const v = V(o.w); if (v < S0) return false;
        if (v < SP) { const [x, y, s, r] = me(v); K.body(im, { x: X(x + shake(v)), y, s, r, sx: v < 80 ? 1.1 : 1, sy: v < 80 ? 0.9 : 1 }, 1); return true; }
        if (v < HOME) { // 2人の絵が無い時だけ、使う子の姿を光の影にして描く
          const g = K.ghost, r = K.r; if (r && !K.rec && g && !K.twinsOn) for (const s of [-1, 1]) { const p = twin(v, s); if (p.a <= 0.01) continue; r.save(); r.translate(X(p.x), p.y); r.rotate(sd * p.r); r.scale(sd, 1); r.alpha = p.a; r.tint = battleFxBoostTint(s < 0 ? '#4a14b0' : '#ffd873', 0.42); r.draw(g, -p.z / 2, -p.z * 0.96, p.z, p.z); r.add = 1; r.alpha = p.a * 0.3; r.tint = battleFxBoostTint(s < 0 ? LILAC : WHITE); r.draw(g, -p.z / 2, -p.z * 0.96, p.z, p.z, 0, 0, g.w, g.h, 0.1); r.add = 0; r.tint = 0; r.restore(); }
          return true;
        }
        const u = back(cl((v - HOME) / 120)); K.body(im, { x: h.x, y: h.y, s: 62 * lerp(0.86, 1, u) }, 1); return true;
      },
      front(o) {
        const v = V(o.w);
        if (v > 280 && v < SP) { // 鍵穴の光: 細い筋が1本ずつ増えて、はちきれる
          const [x, y, s] = me(v), kx = X(x + shake(v) + s * 0.02), ky = y - s * 0.46, u = prog(v, 280, SP - 280); glow(kx, ky, 26 + 90 * u * u, u > 0.5 ? PALE : LILAC, 0.5 + 0.5 * u, 0.5);
          add(() => { for (let n = 0; n < 16; n++) { const L = RAYS[n], g = prog(v, 290 + n * 17, 60); if (g > 0) ray(kx, ky, L.a + (v - 300) / 2600 * (n % 2 ? 1 : -1), 3, (40 + 170 * u) * L.l * g, L.h * (0.7 + 0.8 * u), Math.cos(L.a) * sd > 0 ? GOLD : VIO, 0.95); } });
        }
        if (v >= SP - 10 && v < SP + 260) { // 裂ける: 縦の割れ目と、横へ走る筋
          const q = v - SP, u = out3(cl(q / 220)), a = 1 - prog(q, 70, 190), y = fy - 72, m = dot(); glow(X(0), y, 230 * (0.5 + 0.5 * u), LILAC, a * 0.8, 0.45);
          add(() => { c.strip([[X(0), y - 170], [X(0), y], [X(0), y + 110]], 20 * a, 20 * a, m, a); for (let n = 0; n < 16; n++) { const L = RAYS[n]; ray(X(0), y, L.a, 26 + 150 * u, 210 * L.l * (1 - 0.7 * u), L.h * 1.7, Math.cos(L.a) * sd > 0 ? GOLD : VIO, a); } });
        }
        if (v >= SP && v < HOME) for (const s of [-1, 1]) { const p = twin(v, s); glow(X(p.x), p.y - p.z * 0.5, p.z * 1.25, s < 0 ? VIO : GOLD, (s < 0 ? 0.42 : 0.14) * p.a, 0); }
        if (v > MEET - 40 && v < BOOM) { // 手を取り合う: 音も動きも止まり、手の間にだけ小さな光
          const u = prog(v, MEET - 40, 90), y = fy - 60; glow(X(0), y, 34 + 14 * u, PALE, 0.9 * u, 0.5);
          add(() => { for (const L of MOTES) { const a = 0.8 * u * (0.5 + 0.5 * Math.sin(v / 70 + L.p)); tinted(L.x < 0 ? LILAC : PALE, () => K.spr(c, dot(), X(L.x), fy + L.y - (v - MEET) / 1000 * L.v, L.z, L.z, a)); } const t = in3(prog(v, BOOM - 70, 70)); if (t > 0) for (let n = 0; n < 16; n++) { const L = RAYS[n]; ray(X(0), y, L.a, 8 + 90 * (1 - t), 60 * L.l * t, 3, n % 2 ? GOLD : VIO, t); } });
        }
        if (v >= BOOM && v < BOOM + 240) { // 反発
          const q = v - BOOM, u = out3(cl(q / 200)), a = 1 - prog(q, 20, 150), y = fy - 60; glow(X(0), y, 300 * (0.4 + 0.6 * u), VIO, a * a, 0.42);
          add(() => { for (let n = 0; n < 16; n++) { const L = RAYS[n], side = n % 2 ? 0 : Math.PI, an = n < 10 ? side + (L.l - 0.9) * 0.7 : L.a; ray(X(0), y, an, 20 + 170 * u, 230 * L.l * (1 - 0.6 * u), L.h * 1.8, Math.cos(an) * sd > 0 ? GOLD : VIO, a); } });
        }
        for (let i = 0; i < 4; i++) strike(v, i);
        { const q = v - HIT - 330; if (q > 40 && q < 125) { const u = prog(q, 40, 80); glow(X(0), -6, 60 + 190 * u, LILAC, 0.9 * u, 0.5); add(() => c.strip([[X(0), -30], [X(0), fy]], 5 * u, 2, dot(), 0.9 * u)); } } // 落ちる前の一瞬の細い線
        pillar(v);
        { const q = v - HIT - LAST; if (q > 0 && q < 620) for (const L of ROCKS) { const t = q / 1000, m = K.X[L.k]; if (m) m.tint = battleFxBoostTint('#22123c', 0.8); K.pic(c, L.k, X(L.x + L.vx * t), fy - 6 + L.vy * t + 980 * t * t, L.z, 1 - prog(q, 440, 180), q * L.r); if (m) m.tint = 0; } }
        if (v > HOME - 40 && v < HOME + 170) glow(h.x, h.y - 28, 120, PALE, 1 - prog(v, HOME + 10, 150), 0.5);
      },
      // 背景(敵の後ろ)と、分かれた2人。返す物は、終わったら画面から外す
      mount({ shade, k, twins, run, later }) {
        // 面を持つ時間を短くする: 見えない間は display を切り、紫の闇は塗り分けに隠れたら外す
        const from = (e, v) => { if (v > S0) { e.style.display = 'none'; later(v - S0, () => { e.style.display = ''; }); } };
        const out = [], main = document.querySelector('[data-battle-stage]'), box = document.querySelector('[data-attack-target]'), px = (dx) => ((sc.mirror ? sc.w - E.x : E.x) + dx) * k;
        K.twinsOn = !!twins;
        if (main && box) {
          const a = main.getBoundingClientRect(), b = box.getBoundingClientRect(), turned = Math.abs(a.width - main.offsetWidth) > 2, cx = turned ? (b.top + b.height / 2 - a.top) : b.left + b.width / 2 - a.left, X0 = `${Math.round(cx)}px`;
          const layer = (bg, f, at = '50%') => { const e = document.createElement('i'); e.setAttribute('aria-hidden', 'true'); e.style.cssText = `position:absolute;inset:0;pointer-events:none;opacity:0;transform-origin:${X0} ${at};background:${bg}`; main.insertBefore(e, main.firstChild); out.push(e); run(e, (w) => f(V(w))); return e; };
          const off = (v) => 1 - prog(v, HIT + LAST + 330, 260);
          // 上に重なる順の逆に差し込む: 塗り分け → 紫の闇と筋
          from(layer(`linear-gradient(180deg,rgba(8,4,20,.9),transparent 26%,transparent 74%,rgba(8,4,20,.95)),linear-gradient(90deg,transparent calc(${X0} - 5px),rgba(240,225,255,.6) ${X0},transparent calc(${X0} + 5px)),linear-gradient(90deg,#14062e,#3b1187 calc(${X0} * .5),#a869ff ${X0},#ffd873 ${X0},#f7b637 calc(${X0} * 1.35),#c0760f)`, (v) => ({ opacity: prog(v, SP - 10, 20) * off(v), transform: `scaleX(${lerp(0.02, 1, out3(prog(v, SP - 10, 100))).toFixed(3)})` })), SP - 60);
          if (!S0) { const dark = layer(`repeating-conic-gradient(from 4deg at ${X0} 56%,rgba(190,150,255,.34) 0 .7deg,transparent 1.6deg 9deg,rgba(255,226,160,.26) 9.8deg 10.2deg,transparent 11.4deg 17deg),radial-gradient(120% 90% at ${X0} 56%,#5b23b8,#23094f 46%,#0a0418 88%)`, (v) => ({ opacity: prog(v, 110, 190), transform: 'scale(1)' })); later(SP + 170, () => dark.remove()); }
        }
        if (twins && shade) twins.forEach((cv, i) => {
          const s = i ? 1 : -1, H = 134 * k; cv.style.cssText = `position:absolute;left:0;top:0;width:${H}px;height:${H}px;opacity:0;transform-origin:50% 97%`; shade.parentNode.insertBefore(cv, shade.nextSibling); out.push(cv); from(cv, SP - 60);
          run(cv, (w) => { const p = twin(V(w), s); return { opacity: p.a, transform: `translate(${(px(p.x) - H / 2).toFixed(1)}px,${(p.y * k - H * 0.97).toFixed(1)}px) rotate(${(p.r * 180 / Math.PI).toFixed(1)}deg) scale(${(p.z / 134).toFixed(3)})` }; });
        });
        return out;
      },
    };
  };
}
