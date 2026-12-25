// ビートクエストの物語のボスの、体の部品(腕・茎など)。ボスの絵ごとに、付け根の場所と、奥に隠れていた所の絵を持つ(社長 r1223-809「付け根とか色々変」)
//   サクセスの型(MSX_FX_LIMBS)は元の種族の絵に合わせた物で、ボスの絵とはずれる。ここの型は、技の行の limbs でその技にだけ渡す。beat-quest-foes.js の後に読む
//   座標は、ボスの絵の 1000 四方(もとの左向きのまま)。角度は 0 = 立ち絵のまま・+ は時計回り(腕を相手の側から上へ上げる向き)
(() => {
  const M = MSX_FX_MOVES.bqfoe, KIT = M && M.kit; if (!KIT) return; const TAU = MSX_FX_TAU, near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const path = (x, P) => { x.beginPath(); P.forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](v[0], v[1])); x.closePath(); };
  // 時刻の並び [時刻, 値…, 速さ i だんだん速く・o だんだん遅く] から、今の値
  const track = (q, K) => { const v = (r) => r.filter((n) => typeof n === 'number').slice(1); if (q <= K[0][0]) return v(K[0]); let i = 0; while (i < K.length - 1 && q >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1]; if (!b) return v(a); const u = (q - a[0]) / (b[0] - a[0]), e = b[b.length - 1], k = e === 'i' ? u * u * u : e === 'o' ? msxO3(u) : msxEz(u), A = v(a); return v(b).map((n, j) => msxLp(A[j], n, k)); };
  const mix = (a, b, u) => a.map((v, i) => msxLp(v, b[i], u));
  // 1枚の絵の、体の中の座標。box = 立ち絵の空きを切った四角(0〜1)
  const frame = (S, q) => { const L = S.limb, o = S.pose(S.hit + q), [l, t, r, b] = L.box, h = S.ah, w = h * ((r - l) / (b - t)), f = S.d > 0 ? -1 : 1, k = h / ((b - t) * 1000), X = (x) => (x / 1000 - l) / (r - l) * w - w / 2, Y = (y) => (y / 1000 - b) / (b - t) * h;
    return { o, k, X, Y, on: (c) => { if (S.bqM) { c.M = [...S.bqM]; return; } /* 体を描いた時の置き方(息づかいの伸び縮みも入る) */ c.translate(S.ax + (o.x || 0), S.G + (o.y || 0)); if (o.r) c.rotate(o.r); c.scale(f * (o.fl ? -1 : 1) * (o.sx || 1), o.sy || 1); },
      // 画面の場所 → 絵の座標
      in: ([x, y]) => { const C = Math.cos(o.r || 0), Z = Math.sin(o.r || 0), dx = x - S.ax - (o.x || 0), dy = y - S.G - (o.y || 0), u = (dx * C + dy * Z) / (f * (o.sx || 1)), v = (-dx * Z + dy * C) / (o.sy || 1); return [((u + w / 2) / w * (r - l) + l) * 1000, (v / h * (b - t) + b) * 1000]; } }; };
  // 体から腕を抜いた絵を作る型。hole = 抜く形・under(面, 写す関数) = 抜いた所の奥に描く物
  const limbs = ({ hole, under, o, t, e = 0.3 }) => ({ o: [0.5, 0.5], t: [0.5, 0.9], e, cut(im, L, box) {
    const [l, a, r, b] = box, k = im.width / ((r - l) * 1000), at = ([x, y]) => [1 - (x / 1000 - l) / (r - l), (y / 1000 - a) / (b - a)], arm = msxFxCanvas(2, 2, () => {});
    const body = msxFxCanvas(im.width, im.height, (x) => { x.drawImage(im, 0, 0); x.setTransform(k, 0, 0, k, -l * 1000 * k, -a * 1000 * k); x.globalCompositeOperation = 'destination-out'; path(x, hole); x.fill(); x.globalCompositeOperation = 'destination-over'; if (under) under(x, (sx, sy, z, dx, dy, dz) => x.drawImage(im, (sx - l * 1000) * k, (sy - a * 1000) * k, z * k, z * k, dx, dy, dz, dz)); });
    return { arm, big: null, body, len: 0.5, back: 0, wid: 0.1, o: at(o), t: at(t), e, box };
  } });
  // 立ち絵から、形のとおりに切り出した部品。more = 上に描き足す・base = 下に描き足す
  const Z0 = 0.62, piece = (n, src, P, { base, pad = 2 } = {}) => { const xs = P.map((v) => v[0]), ys = P.map((v) => v[1]), x0 = Math.floor(Math.min(...xs)) - pad, y0 = Math.floor(Math.min(...ys)) - pad, w = Math.ceil(Math.max(...xs)) + pad - x0, h = Math.ceil(Math.max(...ys)) + pad - y0;
    return { n, b: [x0, y0, w, h], art: { [n]: { src, size: [Math.round(w * Z0), Math.round(h * Z0)], draw: (x, [im]) => { const k = (im.naturalWidth || im.width) / 1000; x.setTransform(Z0, 0, 0, Z0, -x0 * Z0, -y0 * Z0); if (base) base(x, im, k); x.save(); path(x, P); x.clip(); x.drawImage(im, 0, 0, 1000, 1000); x.restore(); } } } }; };
  const put = (c, F, p, [px, py]) => { const [x, y, w, h] = p.b; c.img(p.n, (x - px) * F.k, (y - py) * F.k, w * F.k, h * F.k); };
  // 技の行へ、型と腕の描き方をかぶせる。元の振り付けが腕を描く所(c.bend で S.limb の絵を曲げる所)で、代わりに draw を1回だけ呼ぶ
  const wrap = (name, { limbs: L, art, tex, draw, near = null }) => { const key = `bq:${name}`, d = Object.getOwnPropertyDescriptor(M, key); if (!d) return; const old = () => (d.get ? d.get.call(M) : d.value);
    Object.defineProperty(M, key, { enumerable: false, configurable: true, get() { const g = old(); if (!g) return undefined;
      const over = (f) => f && ((c, S, q) => { if (!S.limb || !S.limb.box) { f(c, S, q); return; } const bend = c.bend; let done = false; c.bend = function (k, P, W, U, al = 1) { if (k !== S.limb.k) { bend.call(c, k, P, W, U, al); return; } if (done || al < 0.9) return; done = true; const t = c.tint; c.tint = 0; draw(c, S, q); c.tint = t; }; try { f(c, S, q); } finally { c.bend = bend; } });
      // 体を描く時の置き方を1コマごとに覚える。near = [始まり, 終わり] … この間は、守りの玉より手前に体を描き直す(腕と体を同じ面に置く)
      const see = { t: tex, b: (c, S) => { S.bqM = null; if (!S.limb || !S.limb.box || c.bqImg) return; const im = c.img, k9 = S.limb.k.slice(0, -1); c.bqImg = im; c.img = function (k, ...v) { if (k === `${k9}c` && !S.bqM && this.a > 0.9) S.bqM = [...this.M]; return im.call(this, k, ...v); }; }, f: (c, S, q) => { if (c.bqImg) { c.img = c.bqImg; c.bqImg = null; } if (near && S.bqM && q > near[0] && q < near[1]) { const F = frame(S, q), [l, t, rr, b] = S.limb.box; c.save(); F.on(c); c.img(`${S.limb.k.slice(0, -1)}c`, F.X(l * 1000), F.Y(t * 1000), F.X(rr * 1000) - F.X(l * 1000), F.Y(b * 1000) - F.Y(t * 1000)); c.restore(); } } };
      const row = { ...g, limbs: L, art: { ...g.art, ...art }, p: [see, ...g.p.map((p) => (Array.isArray(p) ? p : { ...p, names: undefined, t: [...msxFxTexIn(p), ...tex], b: over(p.b), f: over(p.f) }))] }; Object.defineProperty(M, key, { value: row, enumerable: true, configurable: true }); return row; } }); };

  // ==== 第10話 大岩のペザンテ ==== 腕 = 肩の岩(苔と花ごと)・ひじの上・ひじから先の3つ。付け根は、胸の岩との合わせ目
  const PZ = () => [BEAT_QUEST_STORY_BOSS_ART[10].body], SKIN = [[322, 712, 118], [572, 716, 118]], O = [216, 346], E = [240, 512], H = [165, 770], CAP = [228, 330];
  // 岩の丸い軸(奥に隠れている所)。立ち絵の岩の肌に、奥ほど暗い陰
  const knob = (x, paste, cx, cy, r, dark, n = 0) => { const P = Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU + 0.3, k = r * (0.93 + 0.09 * msxFxRnd(i * 7 + n)); return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; }), s = SKIN[n % 2]; x.save(); path(x, P); x.fillStyle = '#4a3a2c'; x.fill(); x.clip(); paste(...s, cx - r, cy - r, r * 2);
    const g = x.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.1, cx, cy, r * 1.05); g.addColorStop(0, `rgba(30,20,12,${dark * 0.5})`); g.addColorStop(1, `rgba(24,15,8,${dark})`); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.strokeStyle = 'rgba(20,12,6,.6)'; x.lineWidth = 5; path(x, P); x.stroke(); x.restore(); };
  const pasteOf = (x, im, k) => (sx, sy, z, dx, dy, dz) => x.drawImage(im, sx * k, sy * k, z * k, z * k, dx, dy, dz, dz);
  const pzCap = piece('bqPzCap', PZ, [[320, 214], [303, 236], [287, 262], [271, 295], [262, 332], [266, 364], [252, 406], [160, 375], [128, 335], [128, 280], [160, 180], [260, 178], [300, 205]]);
  const pzUp = piece('bqPzUp', PZ, [[162, 367], [250, 398], [264, 376], [302, 448], [320, 452], [312, 484], [300, 526], [210, 543], [176, 499], [168, 470], [176, 445]], { pad: 40, base: (x, im, k) => { knob(x, pasteOf(x, im, k), O[0] + 4, O[1] + 5, 58, 0.50, 1); knob(x, pasteOf(x, im, k), E[0] + 3, E[1] + 6, 48, 0.62, 0); } });
  const pzLow = piece('bqPzLow', PZ, [[160, 488], [177, 499], [210, 543], [300, 526], [314, 542], [277, 690], [287, 766], [250, 832], [130, 842], [66, 792], [88, 660]]);
  const pzLimbs = limbs({ o: O, t: H, hole: [[314, 206], [297, 234], [280, 261], [264, 294], [254, 332], [257, 360], [293, 452], [322, 456], [312, 490], [318, 545], [280, 690], [292, 770], [255, 840], [120, 850], [55, 800], [80, 640], [120, 340], [120, 270], [160, 170], [300, 170]], under: (x, paste) => { knob(x, paste, 262, 338, 66, 0.72, 0); } });
  const L1 = Math.hypot(E[0] - O[0], E[1] - O[1]), L2 = Math.hypot(H[0] - E[0], H[1] - E[1]), A1 = Math.atan2(E[1] - O[1], E[0] - O[0]), A2 = Math.atan2(H[1] - E[1], H[0] - E[0]);
  // 手を画面の場所 to へ届かせる角度 [肩, ひじ, 腕ののび]
  const pzIk = (S, q, to) => { const T = frame(S, q).in(to), vx = T[0] - O[0], vy = T[1] - O[1], D0 = Math.hypot(vx, vy) || 1, D = msxLp(0, 1, Math.min(L1 + L2 - 1, Math.max((L1 + L2) * 0.52, D0))), a = Math.atan2(vy, vx), al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), t1 = a - al, ex = Math.cos(t1) * L1, ey = Math.sin(t1) * L1, t2 = Math.atan2(vy / D0 * D - ey, vx / D0 * D - ex); let s = near(t1 - A1); if (s < -1.2) s += TAU; return [s, near(t2 - A2 - s), Math.max(1, Math.min(1.5, D0 / (L1 + L2)))]; };
  const pzArm = (c, S, q, [a, e, st = 1], al = 1) => { const F = frame(S, q), cap = Math.max(-0.06, Math.min(0.62, a * 0.24)) /* 肩の岩は、腕より小さく回る */; c.save(); c.a *= al; F.on(c);
    const J = [F.X(O[0]), F.Y(O[1])]; c.save(); c.translate(...J); c.rotate(a); const dx = (E[0] - O[0]) * F.k, dy = (E[1] - O[1]) * F.k; if (st > 1) { c.rotate(A1); c.scale(st, 1); c.rotate(-A1); } put(c, F, pzUp, O); c.translate(dx, dy); if (st > 1) { c.rotate(A1); c.scale(1 / st, 1); c.rotate(-A1); } c.rotate(e); if (st > 1) { c.rotate(A2); c.scale(st, 1); c.rotate(-A2); } put(c, F, pzLow, E); c.restore();
    if (al > 0.9) { c.save(); c.translate(F.X(CAP[0]), F.Y(CAP[1])); c.rotate(cap); put(c, F, pzCap, CAP); c.restore(); } c.restore(); };
  // 振りの残像つきで描く。tr = 残像を出す時刻
  const pzHandAt = (S, q, [a, e, st = 1]) => { const F = frame(S, q), o = F.o, ex = O[0] + Math.cos(A1 + a) * L1 * st, ey = O[1] + Math.sin(A1 + a) * L1 * st, x = F.X(ex + Math.cos(A2 + a + e) * L2 * st) * (S.d > 0 ? -1 : 1) * (o.sx || 1), y = F.Y(ey + Math.sin(A2 + a + e) * L2 * st) * (o.sy || 1), C = Math.cos(o.r || 0), Z = Math.sin(o.r || 0); return [S.ax + (o.x || 0) + x * C - y * Z, S.G + (o.y || 0) + x * Z + y * C]; };
  const pzDraw = (pose, tr) => (c, S, q) => { S.bqHand = pzHandAt(S, q, pose(S, q)); /* 手の光を、手の場所へ */ if (tr && q > tr[0] && q < tr[1]) for (let i = 4; i > 0; i--) pzArm(c, S, q, pose(S, q - i * 13), 0.17); pzArm(c, S, q, pose(S, q)); };
  const REST = [0, 0, 1], pz = (name, pose, tr) => wrap(name, { limbs: pzLimbs, art: { ...pzCap.art, ...pzUp.art, ...pzLow.art }, tex: [pzCap.n, pzUp.n, pzLow.n], draw: pzDraw(pose, tr) });
  pz('大ハエタタキ', (S, q) => track(q, [[-820, 0, 0, 1], [-520, 2.80, 0.30, 1], [-110, 2.92, 0.42, 1], [0, 1.20, 0.05, 1, 'i'], [560, 1.16, 0.05, 1], [840, 0, 0, 1]]), [-110, 30]);
  // 大でこぴん: 前腕を水平に前へ。手の絵(大きな手)は、この手の場所に重なる
  pz('大でこぴん', (S, q) => { const k = track(q, [[-780, 0], [-600, 1], [240, 1], [700, 0]])[0], j = track(q, [[-200, 0], [-130, 1, 'o'], [240, 0]])[0], p = mix(REST, [0.16, 1.14, 1], k); return [p[0] + 0.12 * j, p[1] - 0.10 * j, 1]; });
  const slam = (S) => [S.ax + S.d * (S.reachX * 0.12 + S.ah * 0.34), S.G - S.ah * 0.06];
  pz('掌打', (S, q) => { const up = mix(REST, [2.92, 0.34, 1], msxEz(msxPr(q, -620, 260))), dn = msxI3(msxPr(q, -290, 80)), g = pzIk(S, q, slam(S)); return mix(mix(up, g, dn), REST, msxEz(msxPr(q, 420, 220))); }, [-290, -190]);
  // 岩の手のひら: サクセスと同じ形・同じ面を、体と同じ岩の肌で
  const finger = (cx, w, y0, y1, k = 0) => { const at = (u) => [cx + k * u, y0 + (y1 - y0) * u], seg = (a, b, w0, w1, tip) => { const [xa, ya] = at(a), [xb, yb] = at(b), P = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`, i = 0.5; return [[0, `M${P(xa - w0, ya)}L${P(xb - w1, yb)}L${P(xb - w1 * i, yb - tip)}L${P(xa - w0 * i, ya - 3)}Z`], [1, `M${P(xa - w0 * i, ya - 3)}L${P(xb - w1 * i, yb - tip)}L${P(xb + w1 * i, yb - tip)}L${P(xa + w0 * i, ya - 3)}Z`], [3, `M${P(xa + w0 * i, ya - 3)}L${P(xb + w1 * i, yb - tip)}L${P(xb + w1, yb)}L${P(xa + w0, ya)}Z`]]; }; return [...seg(0, 0.52, w, w * 0.96, 2), ...seg(0.55, 0.95, w * 0.92, w * 0.72, 7)]; };
  const pzPalm = { bqPzPalm: KIT.pzPart(240, 280, 1.6, [[4, 'M72 280L66 226L176 226L170 280Z'], [3, 'M88 280L84 232L140 232L140 280Z'], ...finger(62, 19, 126, 34, -10), ...finger(101, 21, 120, 12, -3), ...finger(142, 21, 120, 16, 5), ...finger(181, 18, 128, 46, 13), [2, 'M44 150L8 116L4 88L22 78L42 96L62 134Z'], [0, 'M8 116L4 88L22 78L28 104Z'], [4, 'M42 176L60 134L44 150Z'], [0, 'M42 146L66 118L184 116L204 144L184 156L64 158Z'], [1, 'M64 158L184 156L172 214L78 216Z'], [0, 'M42 146L64 158L78 216L80 238L54 216Z'], [3, 'M204 144L184 156L172 214L164 238L190 214Z'], [4, 'M78 216L172 214L164 238L80 238Z'], [2, 'M124 157L184 156L172 214L128 215Z']]) };
  KIT.lend('ハエたたき', 'golem', 'ハエたたき', { map: { ...KIT.PZ_MAP, golemPalm: 'bqPzPalm' }, over: { art: { ...KIT.pzHand, ...pzPalm }, glow: (q) => 1.2 * msxEnv(q, -620, 700, 300, 300) } });
  pz('ハエたたき', (S, q) => { const up = [S.ax + S.d * S.ah * 0.16, S.G - S.ah * 1.24], dn = [S.tx, S.G - S.th * 0.14], u = msxI3(msxPr(q, -110, 110)), to = [msxLp(up[0], dn[0], msxO3(u)), msxLp(up[1], dn[1], u * u)], sh = S.pt(S.hit + q, (S.limb.o[0] - 0.5) * 2, 1 - S.limb.o[1]); const p = mix(REST, pzIk(S, q, msxMix2(sh, to, 0.9)), msxEz(msxPr(q, -600, 260))); return mix(p, REST, msxEz(msxPr(q, 440, 330))); }, [-110, 20]);

  // ==== 第7話 太鼓の付喪神 ==== 腕の根もとは胴に残し、ひじ(J)から先(手とばち)だけを回す。ひじの奥には、同じ肌の玉
  const DJ = [111, 467], DR = 41, DT = [211, 137], arc = Array.from({ length: 13 }, (_, i) => { const a = -0.54 + 2.9 * i / 12; return [DJ[0] + Math.cos(a) * DR, DJ[1] + Math.sin(a) * DR]; });
  const DP = [[234, 120], [60, 120], [20, 380], [20, 512], [72, 512], [80, 486], ...arc.slice().reverse(), [149, 432], [143, 421], [149, 403], [139, 376], [234, 170]];
  const drArm = piece('bqDrArm', () => [BEAT_QUEST_STORY_BOSS_ART[7].body], DP);
  const drLimbs = limbs({ o: DJ, t: DT, hole: DP, under: (x) => { const g = x.createLinearGradient(DJ[0] + 18, DJ[1] - 38, DJ[0] - 14, DJ[1] + 38); g.addColorStop(0, '#e2b49a'); g.addColorStop(0.45, '#c08f80'); g.addColorStop(1, '#96605c'); x.fillStyle = g; x.strokeStyle = '#6b322c'; x.lineWidth = 3; x.beginPath(); x.arc(...DJ, DR - 2.5, 0, TAU); x.fill(); x.stroke(); } });
  // a = 回す角度(+ は自分の面の側・- は相手の側)/ aim = [当てる所, 0〜1] … ばちの先がそこを向く
  KIT.drum = (c, S, q, a, aim) => { const F = frame(S, q); let an = a; if (aim && aim[1]) { const p = F.in(aim[0]), d = near(Math.atan2(p[1] - DJ[1], p[0] - DJ[0]) - Math.atan2(DT[1] - DJ[1], DT[0] - DJ[0])); an = a * (1 - aim[1]) + (d > 0.6 ? d - TAU : d) * aim[1]; } c.save(); F.on(c); c.translate(F.X(DJ[0]), F.Y(DJ[1])); c.rotate(an); put(c, F, drArm, DJ); c.restore(); };
  for (const [n, near] of [['どんどこ連打', [-880, 1290]], ['大太鼓の一打', null]]) wrap(n, { limbs: drLimbs, art: drArm.art, tex: [drArm.n], draw: () => {}, near });
})();
