// ── 合体技の場面 d15(剣士モッチー + ミタラシ) ──
// 話は1つ: どっちが先か競って走る2体が、敵の前を斬りながら走りぬける。止まってから、敵に斬った跡がうかぶ。オチは、剣の先の分だけの差
// 色は 青(剣士)と 溶岩の赤(ミタラシ)。斬った跡は、青いくし1本(剣士)と、丸い炎3つ(ミタラシ)で、くし団子の形
const BEAT_QUEST_SCENE_D15 = Object.freeze({
  // 6連の一撃: 丸い炎が1つにつき2回(つく・ふくらむ)。数字も、それに合わせて6回で増える
  flow: [0, 1, 2, 3, 4, 'N', [0, 5880]], again: [0, 5690], key: [2700, 4530], hits: [3480, 3590, 3710, 3820, 3940, 4070],
  stage: {
    sheets: ['fire', ...beatQuestPowerSheets(['Y'], ['hit']), 'pw:starB'], tex: beatQuestCutTex(['B', 'L']).concat('d15Dusk', ...beatQuestPowerTex(['Y'], ['hit']), ...beatQuestPowerTex(['B'], ['star'])), team: [['im', 'dusk15'], ['im', 'dusk15']], foe: ['im', 'mid', 'hitL'],
    lit: { dusk15: ['#ffe4d4', '#ffd48c', 11, -6], mid: ['#dcc8d4', '#ffd4a0', 10, -6], hitL: ['#ff9470', '#ffe0a0', -13, -2] },
    make: (Q) => ({ // 夕方の野: 橙の空と、暗い緑
      d15Dusk: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.7, Q.bg.naturalHeight * 0.7, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#7c6cc0'], [0.3, '#f0a4a0'], [0.48, '#ffe0a8'], [0.6, '#c8b088'], [1, '#6c6c80']]); x.fillRect(0, 0, w, h); }) : null), ...beatQuestPowerCut(Q, ['Y', 'B']), ...beatQuestCutArt(Q, ['B', 'L']) }),
  },
  num: (t, wide) => (t < 4530 ? [wide ? 0.75 : 0.5, wide ? 0.17 : 0.13, wide ? 0.78 : 1] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], ...Array.from({ length: 9 }, (_, i) => [880 + i * 115, i % 2 ? 'k-foot-1' : 'k-foot-2', -5 + (i % 3)]), [1980, 'k-gust-2', 0], [2230, 'k-whip-1', 2], [2234, 'mb-p-glint', -2], [2620, 'k-foot-1', -4], [3360, 'k-whip-1', 1], [3362, 'low-3', -2], ...[3480, 3710, 3940].map((x) => [x, 'bt2-h-fire', -4]), [4070, 'k-splat-2', 1], [4072, 'low-3', 0], [4220, 'k-gust-1', 0], [4580, 'k-foot-2', -4], [5030, 'mb-p-glint', -4]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, A, X, cx, pic, light, limp, body, sword } = K, C = beatQuestCutKit(K, t, ['B', 'L']), { M, ez, jolt, noFoe, cover, lines, shine, dirt, puffs } = C, [ke, mi] = cap.map((q) => q.art), foe = A.foe, P = beatQuestPowerKit(K), N = wide ? M * 1.25 : Math.min(M, H * 0.484);
    // 剣士モッチー。aL・aR … 腕 / sL・sR … 剣の向き(0 真上・1.57 真横・2.4 ななめ下) / len … 剣の長さ
    const ken = (x, foot, h, { aL = 0.1, aR = 0.1, sL = 0.9, sR = 0.9, len = 0.95, skin = 'dusk15', a = 1, ...o } = {}) => { const one = (side, s, q) => () => { if (A.kenshi && len > 0.02) sword(side < 0 ? 206 : 818, 624, side * (s + q), 930 * len, side < 0 ? 0 : 1, a); }; body(ke, 'KenshiMocchi', x, foot, h, { skin, a, ...o, pose: { al: [aL], ar: [-aR] }, hold: { al: one(-1, sL, aL), ar: one(1, sR, aR) } }); };
    const mita = (x, foot, h, { L = 0.2, R = 0.2, step = 0, wing = 0, skin = 'dusk15', ...o } = {}) => body(mi, 'Mitarashi', x, foot, h, { skin, ...o, pose: { al: [L], ar: [-R], wl: [wing], wr: [-wing], ll: [0.1 * step, 0, -26 * Math.max(0, step)], lr: [0.1 * step, 0, -26 * Math.max(0, -step)] } });

    // ゴールの線: 地面に棒で引いた、土のみぞ。走る所と結びで、同じ場所
    const GY = H * (wide ? 0.9 : 0.85), goal = () => { const n = 26, L = N * 0.017, ln = (dy, k, c, a) => { g.save(); g.globalAlpha *= a; g.fillStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(-W * 0.05 + W * 1.1 * i / n, GY + dy - L * k * (0.5 + 0.7 * rnd(i * 3))); for (let i = n; i >= 0; i--) g.lineTo(-W * 0.05 + W * 1.1 * i / n, GY + dy + L * k * (0.5 + 0.7 * rnd(i * 5 + 2))); g.fill(); g.restore(); }; ln(L * 0.9, 1.5, '#f0d8a4', 0.75); ln(0, 1, '#4a3018', 0.9); };

    if (t < 850) { C.open({ // A 開き
      up: { at: [0.44, 0.27], h: 1.7, draw: ({ x, y, h, beat }) => ken(x, y + h * 0.7, h, { aL: 0.15 + 0.1 * beat, aR: 0.15 + 0.1 * beat }) },
      dn: { at: [0.55, 0.78], h: 1.7, draw: ({ x, y, h, beat }) => mita(x, y + h * 0.68, h, { L: 0.5 + 0.2 * beat, R: 0.5 + 0.2 * beat, wing: 0.2 * Math.sin(t / 60) }) } }); return; }

    if (t < 1950) { // B どっちが先か: こちらへ走ってくる2体。前へ出たり、抜き返したり
      const p = seg(t, 850, 1950), come = mix(0.74, 1, p), lead = Math.sin(seg(t, 1000, 1950) * Math.PI * 2), st = Math.sin(t / 37), hop = Math.abs(st), z = 1.25 + 0.25 * p, hz = H * 0.46; jolt(1 - hop, 0.012); cover('d15Dusk', z, 0, H * 0.03 * p); g.save(); g.globalAlpha *= 0.35; cover('d15Dusk', z * (1.04 + 0.05 * hop), 0, H * 0.03 * p); g.restore(); for (let i = 0; i < 26; i++) { const v = (rnd(i) + t / 300) % 1, a = i / 26 * 6.283 + rnd(i * 7) * 0.2; K.needle(cx, hz, a, M * (0.45 + 0.9 * v), M * (0.75 + 1.7 * v), M * (0.012 + 0.035 * v), 0.75 * Math.sin(v * Math.PI)); }
      const one = (k) => { const q = k ? -lead : lead, h = N * (wide ? 0.8 : 0.8) * (1 + 0.2 * q) * come, x = cx + (k ? 1 : -1) * N * (wide ? 0.42 : 0.24) * come, y = GY - N * (0.05 + 0.35 * (1 - p) + 0.09 * (1 - q)); for (let i = 0; i < 5; i++) { const v = (rnd(i + k * 9) + t / 260) % 1; pic(`${k ? 'lav' : 'blu'}${i % 2}`, x + (i % 2 ? 1 : -1) * N * (0.12 + 0.2 * v), y - N * 0.06 * v, N * (0.1 + 0.2 * v), 0, { a: 0.8 * (1 - v), rot: i + v }); }
        if (k) { for (const s of [-1, 1]) pic('fxFlameL', x + s * h * 0.26, y - h * 0.5, h * 0.62 * (0.95 + 0.08 * Math.sin(t / 31 + s)), 0, { flip: s > 0, a: 0.8, op: 'lighter' }); mita(x, y - hop * N * 0.05, h, { L: 0.45 + 0.5 * st, R: 0.45 - 0.5 * st, step: st, wing: 0.25 * st, rot: 0.06 * st }); } else ken(x, y - (1 - hop) * N * 0.05, h, { aL: 0.35 + 0.3 * st, aR: 0.35 - 0.3 * st, sL: 2.5, sR: 2.5, rot: -0.06 * st }); };
      goal(); for (const k of lead > 0 ? [1, 0] : [0, 1]) one(k); K.mark('だだだだっ', W * (wide ? 0.16 : 0.38), H * (wide ? 0.18 : 0.13), M * (wide ? 0.2 : 0.13), { c: '#ffffff', rot: -0.08 + 0.02 * st, z: back(seg(t, 900, 1030)) }); return; }

    const FY = H * (wide ? 0.86 : 0.6), FH = N * (wide ? 0.84 : 0.62);
    // 斬った跡: まっすぐな青いくし1本(剣士)に、丸い炎が3つ(ミタラシ)。p … くしののび / bs … 炎3つの大きさ / al … 濃さ
    const kushi = (x, y, h, p, bs, al) => { if (p <= 0 || al <= 0) return; g.save(); g.translate(x, y - h * 0.47); g.rotate(-0.2); g.globalAlpha *= al; const L = Math.min(h * (wide ? 2.1 : 1.7), W * 0.98); for (const [w, c, a] of [[0.085, '#1c5cd8', 0.75], [0.045, '#7cd0ff', 1], [0.02, '#ffffff', 1]]) { g.save(); g.globalAlpha *= a; g.fillStyle = c; g.beginPath(); g.moveTo(-L / 2, -h * w * 0.5); g.lineTo(-L / 2 + L * p * 0.94, -h * w * 0.5); g.lineTo(-L / 2 + L * p, 0); g.lineTo(-L / 2 + L * p * 0.94, h * w * 0.5); g.lineTo(-L / 2, h * w * 0.5); g.fill(); g.restore(); } for (let i = 0; i < 3; i++) { const q = bs[i]; if (q > 0) pic('fxBallL', (i - 1) * h * 0.36, 0, h * 0.44 * q * (1 + 0.05 * Math.sin(t / 40 + i)), 0, { rot: t / 260 + i }); } g.restore(); };

    // C〜E: 1つの続いた画面。2体が、敵の前を斬りながら走りぬける → カメラが追い、2体は右の手前でぴたり → 後ろの敵に、斬った跡がうかぶ。地は替えず、カメラだけが横へ動く
    const CUT = 2230, STOP = 2640, HS = [3480, 3590, 3710, 3820, 3940, 4070], SHOW = 3360, FLY = 4220, OUT = 4530;
    const pan = ez(seg(t, CUT + 60, STOP)), fx = mix(cx, W * (wide ? 0.32 : 0.5), pan), fy = FY - H * (wide ? 0.0 : 0.04) * pan, fh = FH * mix(1, wide ? 1.12 : 1.1, ez(seg(t, SHOW - 160, SHOW))), k = HS.filter((x) => t >= x).length, big = k === 6, ms = t - HS[5], m0 = t - SHOW, last = k ? HS[k - 1] : SHOW, kick = t < SHOW ? 0 : (1 - seg(t, last, last + (big ? 260 : 100))) * (big || !k ? 1 : 0.4), fly = inn(seg(t, FLY, OUT)), bend0 = 0.1 * Math.sin(seg(t, CUT, CUT + 260) * Math.PI);
    if (t < OUT) {
      jolt(t >= CUT && t < CUT + 160 ? 1 - seg(t, CUT, CUT + 160) : 0, 0.05); jolt(big ? 0 : kick, 0.1); P.quake(ms, 0.17); cover('d15Dusk', 1.5, (cx - W * 0.5) + W * (0.1 - 0.2 * pan), -H * 0.02);
      const calm = ez(seg(t, STOP, STOP + 160)) * (1 - seg(t, SHOW - 40, SHOW)); if (calm > 0) K.fill('#1c1030', 0.35 * calm); if (t >= SHOW) K.fill('#2c0a18', 0.3); P.hush(m0, 0.35, '#080c30', 120, 240); P.hush(ms, 0.42, '#2c0406', 130, 260);
      const by = fy - fh * 0.47, ball = (i) => [fx + (i - 1) * fh * 0.36 * Math.cos(-0.2), by + (i - 1) * fh * 0.36 * Math.sin(-0.2)] /* 火の玉のまん中 */;
      if (t >= SHOW) { P.flare(fx, by, m0, { r: 1.0, c: 'B', s: 2 }); /* 斬れた一瞬は、剣の青い光 */ P.flare(fx, by, ms, { r: 1.35, s: 5 }); P.blow(fx, by, fy, ms, { r: 1.1, n: 14, s: 27, ring: 'fxRingL' }); }
      if (!noFoe || t < OUT - 80) { K.shadow(fx, fh * 0.34 * (1 - 0.5 * fly), 0.45, fy); g.save(); g.translate(fx - N * 0.2 * fly + N * 0.018 * kick * (k % 2 ? 1 : -1), fy - fh * 0.45 - H * (wide ? 0.85 : 0.55) * fly); g.rotate(-4 * fly + 0.1 * Math.sin(t / 22) * kick); limp(foe, 0, fh * 0.45, fh * (1 - 0.5 * fly), { skin: t >= SHOW ? 'hitL' : 'mid', white: (m0 >= 0 && m0 < 36) || (ms >= 0 && ms < 36) ? 1 : 0, sx: P.squash(ms, 0.5)[0], sy: P.squash(ms, 0.5)[1], bend: bend0 + 0.12 * kick * (k % 2 ? 1 : -1) }); g.restore(); }
      if (t < CUT) K.mark('!?', fx + fh * 0.42, fy - fh * (wide ? 0.95 : 1.08), N * 0.14, { c: '#ffe04d', z: back(seg(t, 1960, 2040)) }); else if (t > 2860 && t < SHOW) K.mark('…?', fx + fh * 0.42, fy - fh * (wide ? 0.95 : 1.08), N * 0.14, { c: '#ffe04d', z: back(seg(t, 2860, 2980)) });
      // 斬った跡(剣の1すじ)。走りぬける時に光り、いったん消えて、あとから くし団子の形でうかぶ
      { const on = out(seg(t, CUT - 30, CUT + 60)), f = 1 - seg(t, CUT + 120, CUT + 330); if (on > 0 && f > 0) kushi(fx, fy, fh * 1.15, on, [0, 0, 0], f); }
      if (t >= SHOW - 40) { kushi(fx, fy, fh, out(seg(t, SHOW - 40, SHOW + 50)), [0, 1, 2].map((i) => (0.72 * back(seg(t, HS[i * 2], HS[i * 2] + 70)) + 0.28 * back(seg(t, HS[i * 2 + 1], HS[i * 2 + 1] + 90))) * (1 + 0.16 * (big ? kick : 0))), 1 - seg(t, FLY + 60, FLY + 220)); for (let i = 0; i < 6; i++) { const d = t - HS[i], [px, py] = ball(i >> 1); if (d >= 0 && d < 130) pic('pwStar', px, py, N * (i % 2 ? 0.62 : 0.44), 0, { rot: i, a: 1 - cl((d - 50) / 80) }); if (i % 2) P.sparks(px, py, d, N * 0.4, { n: 8, s: i * 9 }); } if (big && !P.stopped(ms)) dirt(fx, fy, 14, N * 1.1, seg(t, HS[5], OUT), 40); }
      // 2体: 左から走りこむ → 敵の前で斬る(止まって見える一瞬)→ 走りぬけて、右の手前でぴたり
      const run = (d) => { const q = t - d; return q < CUT ? mix(-0.55, 0.42, inn(seg(q, 1960, CUT)) * 0.35 + 0.65 * seg(q, 1960, CUT)) : q < CUT + 90 ? mix(0.42, 0.58, seg(q, CUT, CUT + 90)) : null; }, side = (d, to) => { const q = t - d, v = run(d); return (v === null ? mix(0.58, to, out(seg(q, CUT + 90, STOP))) : v) * W; };
      const stay = ez(seg(t, CUT + 120, STOP)), kh = N * mix(0.9, wide ? 1.0 : 0.72, stay), kx = side(0, wide ? 0.6 : 0.27), mx = side(110, wide ? 0.85 : 0.76), ky = mix(FY + N * (wide ? 0.08 : 0.2), H * (wide ? 1.12 : 0.97), stay), cut = t < CUT + 200 ? ez(seg(t, CUT - 90, CUT + 40)) : 1 - stay, moving = 1 - seg(t, STOP - 120, STOP), st = Math.sin(t / 37) * moving, jy = -N * 0.02 * kick;
      if (moving > 0) for (let i = 2; i > 0; i--) { ken(side(i * 34, wide ? 0.6 : 0.27), ky, kh, { rot: 0.2 * moving, aL: 0.3, aR: 0.9, a: 0.22 * moving, len: 0 }); mita(side(110 + i * 34, wide ? 0.85 : 0.76), ky + N * 0.06, kh, { rot: 0.2 * moving, L: 0.9, R: 0.9, a: 0.2 * moving }); }
      if (moving > 0) pic('fxTailL', mx - kh * 0.7, ky - kh * 0.4, kh * 1.5, kh * 0.7, { a: 0.9 * moving, op: 'lighter' });
      ken(kx, ky - Math.abs(st) * N * 0.04 + jy, kh, { rot: 0.2 * moving, aL: 0.1 + 0.2 * moving, aR: mix(0.1, 1.05, cut), sL: 2.6, sR: mix(2.6, mix(0.5, 1.75, cut), cut) }); mita(mx, ky + N * (wide ? 0.03 : 0.05) - Math.abs(st) * N * 0.04 + jy, kh, { rot: 0.2 * moving, L: 0.7 + 0.3 * st + 0.4 * kick, R: 0.7 - 0.3 * st + 0.4 * kick, step: st, wing: 0.15 * kick });
      if (t > CUT + 200 && t < STOP + 300) { const q = seg(t, STOP - 160, STOP + 300); for (let i = 0; i < 6; i++) pic(`${i % 2 ? 'lav' : 'blu'}${i % 3 ? 0 : 1}`, (i % 2 ? mx : kx) - N * (0.15 + 0.35 * q * rnd(i)), H * (wide ? 0.98 : 0.96) - N * 0.12 * q * rnd(i * 3), N * (0.14 + 0.2 * q), 0, { a: 0.8 * (1 - q), rot: i + q }); }
      return; }

    // F 結び: 線の前で、ならんでぴたり。どちらの足も線の手前、でも剣の先だけが、線をこえている
    t -= 780; const s = out(seg(t, 3750, 4050)), h = N * (wide ? 0.88 : 0.8) * mix(0.6, 1, s), y = GY - N * 0.06 - N * 0.3 * (1 - s), kx = cx - N * (wide ? 0.42 : 0.24), mx = cx + N * (wide ? 0.42 : 0.27), late = seg(t, 4320, 4450), poke = back(seg(t, 4100, 4230)), sl = 0.72; cover(A.bg, 1.45, wide ? -W * 0.04 : 0, -H * 0.07); goal();
    K.shadow(mx, h * 0.36, 0.4, y); mita(mx, y, h, { skin: 'im', L: 0.5, R: 0.5, wing: 0.1 * Math.sin(T / 90) }); K.shadow(kx, h * 0.4, 0.4, y); ken(kx, y, h, { skin: 'im', aL: 0.1, aR: 0.1 + 0.15 * poke, sL: 2.6, sR: mix(0.9, 2.75, poke), len: sl }); if (s < 1) { puffs('L', mx + N * 0.3, y, 3); puffs('B', kx + N * 0.3, y, 5); }
    K.sp('acts', 'x-glint', kx + h * 0.56, GY + N * 0.045, N * 0.34 * Math.sin(seg(t, 4170, 4480) * Math.PI), 0.4, 1);
    if (late > 0) K.mark('!?', mx + h * (wide ? 0.4 : 0.14), y - h * (wide ? 1.04 : 1.1), N * 0.14, { c: '#ffe04d', z: back(late) });
  },
});
