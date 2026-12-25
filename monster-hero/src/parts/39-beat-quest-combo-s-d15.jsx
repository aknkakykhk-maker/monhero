// ── 合体技の場面 d15(剣士モッチー + ミタラシ) ──
// 話は1つ: どっちが先か競って走る2体が、敵の横を通りすぎる。止まってから、敵が斬れている。オチは、剣の先の分だけの差
// 色は 青(剣士)と 溶岩の赤(ミタラシ)。斬った跡は、青いくし1本(剣士)と、丸い炎3つ(ミタラシ)で、くし団子の形
const BEAT_QUEST_SCENE_D15 = Object.freeze({
  // 6連の一撃: 丸い炎が1つにつき2回(つく・ふくらむ)。数字も、それに合わせて6回で増える
  flow: [0, 1, 2, 3, 4, 'N', [0, 5480]], again: [0, 5480], key: [2350, 4130], hits: [3080, 3190, 3310, 3420, 3540, 3670],
  stage: {
    sheets: ['fire'], tex: beatQuestCutTex(['B', 'L']).concat('d15Dusk'), team: [['im', 'dusk15'], ['im', 'dusk15']], foe: ['im', 'mid', 'hitL'],
    lit: { dusk15: ['#ffe4d4', '#ffd48c', 11, -6], mid: ['#dcc8d4', '#ffd4a0', 10, -6], hitL: ['#ff9470', '#ffe0a0', -13, -2] },
    make: (Q) => ({ // 夕方の野: 橙の空と、暗い緑
      d15Dusk: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.7, Q.bg.naturalHeight * 0.7, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#7c6cc0'], [0.3, '#f0a4a0'], [0.48, '#ffe0a8'], [0.6, '#c8b088'], [1, '#6c6c80']]); x.fillRect(0, 0, w, h); }) : null), ...beatQuestCutArt(Q, ['B', 'L']) }),
  },
  num: (t, wide) => (t < 4130 ? [wide ? 0.77 : 0.5, wide ? 0.27 : 0.9, wide ? 0.72 : 1] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], ...Array.from({ length: 9 }, (_, i) => [880 + i * 115, i % 2 ? 'k-foot-1' : 'k-foot-2', -5 + (i % 3)]), [1980, 'k-gust-2', 0], [2110, 'k-whip-1', 2], [2114, 'mb-p-glint', -2], [2360, 'k-foot-1', -6], [2960, 'k-whip-1', 1], [2962, 'low-3', -2], ...[3080, 3310, 3540].map((x) => [x, 'bt2-h-fire', -4]), [3670, 'k-splat-2', 1], [3672, 'low-3', 0], [3800, 'k-gust-1', 0], [4180, 'k-foot-2', -4], [4630, 'mb-p-glint', -4]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, A, X, cx, pic, light, limp, body, sword } = K, C = beatQuestCutKit(K, t, ['B', 'L']), { M, ez, jolt, noFoe, cover, lines, shine, dirt, puffs } = C, [ke, mi] = cap.map((q) => q.art), foe = A.foe, N = wide ? M * 1.25 : Math.min(M, H * 0.484);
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
      goal(); for (const k of lead > 0 ? [1, 0] : [0, 1]) one(k); K.mark('だだだだっ', W * (wide ? 0.2 : 0.38), H * (wide ? 0.18 : 0.13), M * 0.13, { c: '#ffffff', rot: -0.08 + 0.02 * st, z: back(seg(t, 900, 1030)) }); if (t < 910) K.fill('#ffffff', 0.7 * (1 - seg(t, 850, 910))); return; }

    const FX = cx, FY = H * (wide ? 0.86 : 0.6), FH = N * (wide ? 0.62 : 0.62);
    // 斬った跡: まっすぐな青いくし1本(剣士)に、丸い炎が3つ(ミタラシ)。p … くしののび / bs … 炎3つの大きさ / al … 濃さ
    const kushi = (x, y, h, p, bs, al) => { if (p <= 0 || al <= 0) return; g.save(); g.translate(x, y - h * 0.47); g.rotate(-0.2); g.globalAlpha *= al; const L = Math.min(h * 1.7, W * 0.98); for (const [w, c, a] of [[0.05, '#1c5cd8', 0.75], [0.026, '#7cd0ff', 1], [0.01, '#ffffff', 1]]) { g.save(); g.globalAlpha *= a; g.fillStyle = c; g.beginPath(); g.moveTo(-L / 2, -h * w * 0.5); g.lineTo(-L / 2 + L * p * 0.94, -h * w * 0.5); g.lineTo(-L / 2 + L * p, 0); g.lineTo(-L / 2 + L * p * 0.94, h * w * 0.5); g.lineTo(-L / 2, h * w * 0.5); g.fill(); g.restore(); } for (let i = 0; i < 3; i++) { const q = bs[i]; if (q > 0) pic('fxBallL', (i - 1) * h * 0.27, 0, h * 0.31 * q * (1 + 0.05 * Math.sin(t / 40 + i)), 0, { rot: t / 260 + i }); } g.restore(); };

    if (t < 2350) { // C 通りすぎる: 敵の前を、2すじの影がかけぬける
      const p = seg(t, 1980, 2240), z = 1 + 0.05 * seg(t, 1950, 2350), at = (d) => mix(-0.55, 1.65, cl(p * 1.15 - d)) * W, on = seg(t, 2110, 2200); jolt(on > 0 ? 1 - seg(t, 2110, 2230) : 0, 0.04); g.save(); g.translate(cx, FY); g.scale(z, z); g.translate(-cx, -FY); cover('d15Dusk', 1.35, 0, -H * 0.02); if (!noFoe) { K.shadow(FX, FH * 0.34, 0.45, FY); limp(foe, FX, FY, FH, { skin: 'mid', bend: 0.12 * Math.sin(on * Math.PI) }); if (t < 2110) K.mark('!?', FX + FH * 0.42, FY - FH * 1.08, N * 0.14, { c: '#ffe04d', z: back(seg(t, 1960, 2040)) }); }
      const y1 = FY + N * (wide ? 0.06 : 0.16), y2 = FY + N * (wide ? 0.14 : 0.42), h = N * 0.78; for (let i = 3; i >= 0; i--) { const a = i ? 0.3 - 0.07 * i : 1; ken(at(0.02 + i * 0.045), y1, h, { rot: 0.24, aL: 0.3, aR: 0.9, sL: 2.2, sR: 1.45, a, ...(i ? { len: 0 } : {}) }); } pic('fxTailL', at(0.12) - h * 0.75, y2 - h * 0.42, h * 1.5, h * 0.7, { a: p > 0 && p < 1 ? 0.9 : 0, op: 'lighter' }); for (let i = 2; i >= 0; i--) mita(at(0.08 + i * 0.045), y2, h, { rot: 0.24, L: 0.9, R: 0.9, a: i ? 0.25 - 0.08 * i : 1 });
      if (on > 0) { const f = 1 - seg(t, 2200, 2340); g.save(); g.globalAlpha *= f; for (const [y, c] of [[FY - FH * 0.46, '#d8f6ff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(-9, y); g.quadraticCurveTo(cx, y - N * 0.018, W * 1.1 * on, y); g.quadraticCurveTo(cx, y + N * 0.018, -9, y); g.fill(); } g.restore(); } g.restore(); if (t < 2000) K.fill('#ffffff', 0.5 * (1 - seg(t, 1950, 2000))); return; }

    if (t < 2960) { // D 静けさ: 通りすぎた2体。後ろの敵は、まだ気づいていない
      const p = seg(t, 2350, 2960), z = 1 + 0.06 * p, y = H * (wide ? 1.1 : 0.98), h = N * (wide ? 0.98 : 0.78), fy = H * (wide ? 0.62 : 0.5), fh = N * 0.4; g.save(); g.translate(cx, H * 0.5); g.scale(z, z); g.translate(-cx, -H * 0.5); cover('d15Dusk', 1.35, 0, -H * 0.02); if (!noFoe) { K.shadow(cx, fh * 0.34, 0.4, fy); limp(foe, cx, fy, fh, { skin: 'mid' }); K.mark('…?', cx + fh * 0.5, fy - fh * 1.05, N * 0.12, { c: '#ffe04d', z: back(seg(t, 2560, 2680)) }); } g.restore(); K.fill('#1c1030', 0.35 * ez(seg(t, 2350, 2500)));
      const s = out(seg(t, 2350, 2520)), kx = cx - N * (wide ? 0.62 : 0.21) - N * 0.3 * (1 - s), mx = cx + N * (wide ? 0.62 : 0.26) + N * 0.3 * (1 - s); ken(kx, y, h, { aL: 0.1, aR: 0.1, sL: 2.6, sR: 2.6 }); mita(mx, y + N * 0.02, h, { L: 0.7, R: 0.7 }); if (t < 2390) K.fill('#ffffff', 0.3 * (1 - seg(t, 2350, 2390))); return; }

    if (t < 4130) { // E 斬れている: くしの1本が光り、丸い炎が1つずつつく(つく → ふくらむ)。3つそろって、飛んでいく
      const hs = [3080, 3190, 3310, 3420, 3540, 3670], k = hs.filter((x) => t >= x).length, last = k ? hs[k - 1] : 2960, big = k === 6, kick = (1 - seg(t, last, last + (big ? 260 : 100))) * (big || !k ? 1 : 0.4), stop = t < 3040, fy = H * (wide ? 0.8 : 0.66), fh = N * (wide ? 0.8 : 0.86), fly = inn(seg(t, 3820, 4130)), e = seg(t, 2960, 3700), e2 = seg(t, 3670, 4130); jolt(kick, 0.12); K.fill('#2c0406'); pic('fxPanL', cx, fy - fh * 0.5, C.D2() * 1.05, C.D2() * 1.05); shine(cx, fy - fh * 0.45, 18, 0.45 + 0.6 * (big ? e2 : e), 1.8, 1 - cl((big ? e2 : e) * 1.4), 0.08); K.shadow(cx, fh * 0.36 * (1 - 0.5 * fly), 0.4, fy);
      if (!noFoe || t < 4050) { g.save(); g.translate(cx + N * 0.5 * fly + N * 0.018 * kick * (k % 2 ? 1 : -1), fy - fh * 0.45 - H * 0.55 * fly); g.rotate(4 * fly + 0.1 * Math.sin(t / 22) * kick); limp(foe, 0, fh * 0.45, fh * (1 - 0.5 * fly), { skin: 'hitL', white: stop ? 1 : 0, bend: 0.12 * kick * (k % 2 ? 1 : -1) }); g.restore(); }
      kushi(cx, fy, fh, out(seg(t, 2920, 3010)), [0, 1, 2].map((i) => (0.72 * back(seg(t, hs[i * 2], hs[i * 2] + 70)) + 0.28 * back(seg(t, hs[i * 2 + 1], hs[i * 2 + 1] + 90))) * (1 + 0.16 * (big ? kick : 0))), 1 - seg(t, 3880, 4040)); dirt(cx, fy, 14, N * 1.1, big ? e2 : 0, 40); if (stop) K.fill('#ffffff', 0.25); return; }

    // F 結び: 線の前で、ならんでぴたり。どちらの足も線の手前、でも剣の先だけが、線をこえている
    t -= 380; const s = out(seg(t, 3750, 4050)), h = N * (wide ? 0.88 : 0.8) * mix(0.6, 1, s), y = GY - N * 0.06 - N * 0.3 * (1 - s), kx = cx - N * (wide ? 0.42 : 0.24), mx = cx + N * (wide ? 0.42 : 0.27), late = seg(t, 4320, 4450), poke = back(seg(t, 4100, 4230)), sl = 0.72; cover(A.bg, 1.45, 0, -H * 0.07); goal();
    K.shadow(mx, h * 0.36, 0.4, y); mita(mx, y, h, { skin: 'im', L: 0.5, R: 0.5, wing: 0.1 * Math.sin(T / 90) }); K.shadow(kx, h * 0.4, 0.4, y); ken(kx, y, h, { skin: 'im', aL: 0.1, aR: 0.1 + 0.15 * poke, sL: 2.6, sR: mix(0.9, 2.75, poke), len: sl }); if (s < 1) { puffs('L', mx + N * 0.3, y, 3); puffs('B', kx + N * 0.3, y, 5); }
    K.sp('acts', 'x-glint', kx + h * 0.56, GY + N * 0.045, N * 0.34 * Math.sin(seg(t, 4170, 4480) * Math.PI), 0.4, 1);
    if (late > 0) K.mark('!?', mx + h * (wide ? 0.4 : 0.14), y - h * (wide ? 1.04 : 1.1), N * 0.14, { c: '#ffe04d', z: back(late) }); if (t < 3830) K.fill('#ffffff', 0.8 * (1 - seg(t, 3750, 3830)));
  },
});
