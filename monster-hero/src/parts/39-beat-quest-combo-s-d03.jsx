// ── 合体技の場面 d03(モッチー + ゴーレム) ──
// 話は1つ: もちつき。ゴーレムがモッチーを3回つく。1回ごとに大きくなり、3回目は敵の上で、敵がぺったんこ
// 色は 桃色(モッチー)と 溶岩の赤(ゴーレム)。開きの型は 39-beat-quest-combo-cuts.jsx、ゴーレムは 39-beat-quest-combo-rig-golem.jsx
const BEAT_QUEST_SCENE_D03 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 'N', [0, 5700]], again: [0, 5700], key: [3500, 5000], hits: [1390, 2290, 3960],
  stage: {
    sheets: ['fire'], tex: beatQuestCutTex(['S', 'L']).concat('golem-im', 'golem-lava', 'golem-glow', 'golemFist', 'd3Dawn'),
    team: [['im', 'rose'], ['im', 'lava', 'glow']], foe: ['im', 'mid', 'hitL'],
    lit: { rose: ['#fff0f4', '#ffe2b0', 11, -6], lava: ['#ffc4a4', '#ffa040', -11, -5], glow: ['#ffdccc', '#ff9040', 13, -5], mid: ['#c49ac8', '#ffd0a8', -7, -6], hitL: ['#ff9470', '#ffe0a0', -13, -2] },
    make: (Q) => ({ // 夜明け前の野: 紺の空と、地平線の金(社長 r1223-442 で、夕焼けから替えた色)
      d3Dawn: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.6, Q.bg.naturalHeight * 0.6, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(90,100,130,.6)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#0e1c56'], [0.36, '#34549c'], [0.5, '#a49cc0'], [0.6, '#5a74b0'], [1, '#1c2c60']]); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; const q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, '#f0a040'); q.addColorStop(0.4, '#a0602866'); q.addColorStop(1, '#40200000'); x.translate(w / 2, h * 0.49); x.scale(w * 0.62, h * 0.13); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); }) : null),
      ...beatQuestCutArt(Q, ['S', 'L']), ...beatQuestGolemArt(Q, 1, ['im', 'lava', 'glow']), ...beatQuestGolemFistArt(Q, 'lava') }),
  },
  num: (t, wide) => (t < 3960 ? [wide ? 0.86 : 0.5, wide ? 0.24 : 0.92, 0.8] : t < 4650 ? [wide ? 0.86 : 0.5, wide ? 0.24 : 0.92] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [850, 'k-gust-2', -4], [1300, 'k-gust-1', -4], [1390, 'k-palm-1', 0], [1394, 'low-2', -4], [1560, 'k-splat-2', -3], [2170, 'k-gust-1', -2], [2290, 'k-fist-2', 0], [2294, 'low-2', -1], [2480, 'k-splat-1', -2], [2700, 'rise', -4], [3500, 'mb-p-glint', -5], [3860, 'k-gust-1', 0], [3960, 'k-fist-2', 3], [3962, 'low-3', 2], [3966, 'k-splat-1', 1], [3970, 'k-quake-1', 1], [4760, 'k-foot-1', -6], [4900, 'k-whip-1', -6], [5150, 'crit-ring', -8]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, tick, A, X, cx, pic, light, limp, needle, body } = K, C = beatQuestCutKit(K, t, ['S', 'L']), { M, ez, jolt, noFoe, cover, lines, shine, dirt, lite } = C, { golem, fistAt, jab } = beatQuestGolemKit(K), [mo] = cap.map((q) => q.art), foe = A.foe;
    // モッチー: 足もと (x, y)・高さ h。sq … つぶれ(1で半分の高さ) / fat … 横のふくらみ
    const mochi = (x, y, h, { sq = 0, fat = 0, skin = 'rose', mouth = 0, arms = 0, ...o } = {}) => body(mo, 'Mocchi', x, y, h, { skin, mouth, sx: (1 + fat) * (1 + 0.5 * sq), sy: 1 - 0.55 * sq, pose: { L: arms, R: arms, armL: arms, armR: arms }, ...o });
    const rock = (x, y, h, o = {}) => golem(x, y, h, { skin: 'lava', ...o });
    // 両手のつち。q 0 … 頭の上 / 1 … もちの上まで振り下ろした
    const UP = [2.9, 1.28], hammer = (q) => (q < 0.5 ? [mix(2.9, 1.7, q * 2), mix(1.28, 0.6, q * 2), mix(1, 0.4, q * 2), mix(1, 1.9, q * 2), 1] : [mix(0.7, -0.3, q * 2 - 1), mix(-0.3, -0.55, q * 2 - 1), mix(0.4, 1, q * 2 - 1), mix(1.9, 1.35, q * 2 - 1), 1]);

    if (t < 850) { C.open({ // A 開き
      up: { at: [0.42, 0.3], h: 1.5, draw: ({ x, y, h, beat }) => mochi(x, y + h * 0.66, h, { fat: 0.05 * beat, sq: 0.05 * Math.sin(t / 50), mouth: 0.5 + 0.4 * beat, arms: 0.3 }) },
      dn: { at: [0.55, 0.77], h: 1.95, draw: ({ x, y, h, beat }) => { const hot = seg(t, 250, 420), fx = x + M * 0.2, fy = y + M * mix(0.75, 0.24, back(seg(t, 200, 380))) - M * 0.03 * beat; rock(x - M * 0.06, y + h * 0.8 + M * 0.02 * beat, h, { look: -0.6, nod: 0.25 + 0.2 * beat, rot: -0.03 }); pic('fxRingL', fx, fy, M * 0.95 * hot, 0, { rot: t / 160, a: hot, op: 'lighter' }); jab(x + M * 0.6, y + M * 1.05, fx, fy, M * (0.62 + 0.05 * beat), { flip: true }); } } }); return; }

    // B・C ぺったん1回目・2回目: カメラは同じ。ちがうのは、もちの大きさだけ
    const GX = W * (wide ? 0.4 : 0.36), FY = H * (wide ? 0.95 : 0.78), GHT = M * (wide ? 1.25 : 1.12), big = [0.42, 0.72, 1.28];
    if (t < 2700) { const n = t < 1750 ? 0 : 1, t0 = [850, 1750][n], hit = [1390, 2290][n], end = [1750, 2700][n], wind = ez(seg(t, t0, t0 + 240)), sw = inn(seg(t, hit - 90, hit)), on = t >= hit, stop = on && t < hit + 60, kick = on ? 1 - seg(t, hit, hit + 200) : 0, pop = back(seg(t, hit + 170, hit + 360)), h0 = M * big[n], h1 = M * big[n + 1], h = mix(h0, h1, pop), sq = on ? Math.max(1 - seg(t, hit + 130, hit + 230), 0) + 0.14 * Math.sin((t - hit) / 34) * (1 - seg(t, hit + 200, end)) : 0.05 * Math.sin(T / 90), z = 1 + 0.05 * wind + 0.08 * kick - 0.04 * pop; jolt(kick, 0.05 + 0.04 * n);
      const arm = on ? (pop > 0 ? [mix(-0.3, 0.55, pop), mix(-0.55, 0.2, pop)] : hammer(1)) : sw > 0 ? hammer(sw) : [mix(0.5, UP[0], wind), mix(0.2, UP[1], wind)], aside = -M * 0.1 * n * pop;
      g.save(); g.translate(GX, FY); g.scale(z, z); g.translate(-GX, -FY); cover('d3Dawn', 1.35, 0, -H * 0.02); light('gF', GX, FY - GHT * 0.6, M * 0.8, 0.45); K.shadow(GX, M * 0.42, 0.5, FY);
      const ex = W * (wide ? 0.78 : 0.86), eh = M * 0.42, scare = n * seg(t, hit + 200, hit + 330); if (!noFoe) { K.shadow(ex, eh * 0.34, 0.4, FY - M * 0.06); limp(foe, ex, FY - M * 0.06 - Math.abs(Math.sin(T / 60)) * M * 0.03 * scare, eh, { skin: 'mid', bend: 0.05 * Math.sin(T / 190) + 0.1 * scare }); }
      const G = { L: arm, R: arm, both: true, heat: n ? Math.max(wind * (on ? 1 - pop : 1), 0) : 0.4 * wind, crouch: 0.35 * sw * (1 - pop), nod: 0.3 * wind, rot: 0 }; rock(GX + aside, FY - M * 0.05, GHT, { ...G, part: 'back' }); mochi(GX - M * 0.07 * n * pop, FY + M * 0.03, h, { sq, fat: 0.12 * (n + pop), mouth: pop > 0 ? 0.7 : on ? 0 : 0.25, arms: 0.3 * pop }); if (sw > 0 && pop <= 0) rock(GX + aside, FY - M * 0.05, GHT, { ...G, part: 'front' });
      if (on) { const py = FY - h0 * 0.4; if (stop) shine(GX, py, 16, 0.3, 1.1, 1, 0.06); pic('fxRingL', GX, py, M * (0.5 + 1.2 * out(seg(t, hit, hit + 260))), M * (0.16 + 0.4 * out(seg(t, hit, hit + 260))), { a: kick, op: 'lighter' }); dirt(GX, FY + M * 0.04, 6 + 6 * n, M * (0.6 + 0.3 * n), seg(t, hit, hit + 420), n * 20); }
      if (!noFoe && (n ? scare > 0 : on)) K.mark(n ? '!?' : '?', ex, FY - eh * (n ? 1.32 : 1.25), M * 0.15, { c: '#ffe04d', z: back(n ? scare : seg(t, hit + 200, hit + 330)) });
      g.restore(); if (on) K.mark('ぺったん!', W * (wide ? 0.62 : 0.6), H * (wide ? 0.24 : 0.17), M * (0.13 + 0.04 * n), { c: '#ffffff', rot: -0.08, z: back(seg(t, hit, hit + 130)) }); if (t < t0 + 50) K.fill('#ffd9b0', 0.6 * (1 - seg(t, t0, t0 + 50))); return; }

    if (t < 3500) { // D 3回目は敵の上: 空から大きなおなか。敵は見上げるだけ
      const p = seg(t, 2700, 3500), dn = inn(seg(t, 2760, 3500)), ey = H * (wide ? 0.95 : 0.88), eh = M * 0.46, hh = M * 1.95, my = mix(-H * 0.02, ey - eh * 1.12, dn); cover('d3Dawn', 1.3, 0, -H * 0.04 * p); g.save(); g.globalAlpha *= 0.35 + 0.3 * p; g.fillStyle = '#1c0420'; g.beginPath(); g.ellipse(cx, ey, M * mix(0.2, 0.62, p), M * mix(0.05, 0.15, p), 0, 0, 7); g.fill(); g.restore(); if (!noFoe) { limp(foe, cx + Math.sin(T / 24) * M * 0.012 * p, ey, eh, { skin: 'mid', sy: 1 - 0.1 * p }); K.mark('!?', cx + M * 0.3, ey - eh * 0.8, M * 0.16, { c: '#ffe04d', z: back(cl(p * 5)) }); }
      lines(Math.PI / 2, 6, 0.6, 1.6); mochi(cx, my, hh, { fat: 0.25, sq: -0.04, mouth: 0.8, arms: 0.7 }); if (t < 2750) K.fill('#ffffff', 0.6 * (1 - seg(t, 2700, 2750))); return; }

    if (t < 3960) { // E 静けさ: もちの上のゴーレムが、両手を振りかぶる
      const p = seg(t, 3500, 3960), sw = inn(seg(t, 3890, 3960)), wind = ez(seg(t, 3500, 3680)), hot = seg(t, 3560, 3760), gy = H * (wide ? 0.78 : 0.63), gh = M * (wide ? 1.0 : 1.12), z = 1 + 0.07 * p; g.save(); g.translate(cx, gy); g.scale(z, z); g.translate(-cx, -gy); K.fill('#0a0310'); pic('fxPanL', cx, gy - gh * 0.8, C.D2(), C.D2(), { a: 0.55 + 0.45 * hot }); shine(cx, gy - gh * 1.15, 12, 0.35, 1.5, 0.35 * hot, 0.05);
      const a = sw > 0 ? hammer(sw) : [mix(1.2, UP[0], wind), mix(0.4, UP[1], wind) + 0.012 * Math.sin(t / 13)], G = { L: a, R: a, both: true, heat: hot, nod: 0.5, crouch: 0.2 * wind, skin: 'glow' }; rock(cx, gy, gh, { ...G, part: 'back' }); mochi(cx, gy + M * 2.0 * 0.93, M * 2.0, { fat: 0.3, sq: 0.06 * wind, mouth: 0.15 }); rock(cx, gy, gh, { ...G, part: sw > 0 ? 'front' : 'none' }); if (sw <= 0) { const [hx, hy] = fistAt(cx, gy, gh, 1, a); pic('fxRingL', cx, hy, M * 0.9 * hot, 0, { rot: t / 160, a: hot, op: 'lighter' }); } g.restore(); if (t < 3550) K.fill('#000000', 1 - seg(t, 3500, 3550)); return; }

    if (t < 4700) { // F ぺったん! 敵の上で
      const e = seg(t, 3960, 4700), kick = 1 - seg(t, 3960, 4240), stop = t < 4050, fy = H * (wide ? 0.95 : 0.84), sq = mix(1, 0.72, seg(t, 4050, 4300)) + 0.12 * Math.sin((t - 4050) / 36) * (1 - seg(t, 4050, 4500)), hh = M * 1.5, top = fy - hh * (1 - 0.55 * sq) * 0.93; jolt(kick, 0.14); cover('d3Dawn', 1.4 + 0.1 * kick); light('gF', cx, fy, M * 1.3, 0.9); light('gO', cx, fy, M * 0.9, 0.7); pic('crackN', cx, fy + M * 0.04, M * 2.0, M * 0.56); shine(cx, fy - M * 0.3, 20, 0.5 + 0.8 * e, 1.8, 1 - cl(e * 1.5), 0.09); for (let i = 0; i < 10; i++) { const d = i % 2 ? 1 : -1, v = out(e); pic(`${i % 4 > 1 ? 'lav' : BEAT_QUEST_COMBO_INKS.S.puff}${i % 3 ? 0 : 1}`, cx + d * M * (0.45 + 0.6 * v * rnd(i * 3)), fy - M * 0.25 * v * rnd(i * 5), M * (0.24 + 0.26 * v), 0, { a: 0.95 * (1 - e ** 2), rot: i + v }); }
      if (!noFoe) limp(foe, cx, fy + M * 0.09, M * 0.62, { skin: 'hitL', sy: 0.16, sx: 1.7, white: stop ? 1 : 0 }); rock(cx, top + M * 0.06, M * 0.85, { L: hammer(1), R: hammer(1), both: true, heat: 1 - seg(t, 4300, 4600), crouch: 0.4 * (1 - seg(t, 4300, 4600)), nod: 0.6, part: 'back' }); mochi(cx, fy, hh, { sq, fat: 0.3, mouth: stop ? 0 : 0.9, arms: 0.7 }); rock(cx, top + M * 0.06, M * 0.85, { L: hammer(1), R: hammer(1), both: true, heat: 1 - seg(t, 4300, 4600), crouch: 0.4 * (1 - seg(t, 4300, 4600)), part: 'front' });
      pic('fxRingL', cx, fy, M * (0.6 + 1.9 * out(e)), M * (0.16 + 0.5 * out(e)), { a: 1 - e, op: 'lighter' }); dirt(cx, fy, 22, M * 1.3, e, 60); K.mark('ぺったん!!', cx, H * (wide ? 0.16 : 0.1), M * 0.185, { c: '#ffffff', rot: -0.06, z: back(seg(t, 3960, 4080)) }); if (stop) K.fill('#ffffff', 0.35); return; }

    // G 結び: 敵は、のしもち。小さくもどったモッチーは、ゴーレムの手のひらの上
    const p = seg(t, 4700, 5700), y = H * (wide ? 0.93 : 0.78), gh = M * (wide ? 1.3 : 1.35), gx = cx - M * 0.02, L0 = [0.2, -1.25, 0.8, 1.1, 1], hop = Math.abs(Math.sin(T / 170)), pat = back(seg(t, 4760, 4950)); cover(A.bg, 1.45, 0, -H * 0.07); light('gO', cx, H * 0.3, M * 1.2, 0.4); K.shadow(gx, gh * 0.4, 0.45, y);
    golem(gx, y, gh, { skin: 'im', L: [0.05, 0], R: L0, nod: 0.6, look: 0.5, part: 'back' }); const [hx, hy] = fistAt(gx, y, gh, -1, L0); mochi(hx, hy + M * 0.02 - hop * M * 0.05, M * 0.46 * pat, { skin: 'im', mouth: 0.8, arms: 0.5, sq: 0.1 * (1 - hop) }); golem(gx, y, gh, { skin: 'im', L: [0.05, 0], R: L0, part: 'front' });
    { const fx = cx + M * (wide ? 0.95 : 0.02), fy = y + H * (wide ? 0.01 : 0.1), wv = 0.03 * Math.sin(T / 120); K.shadow(fx, M * 0.42, 0.35, fy); limp(foe, fx, fy, M * 0.7, { skin: 'im', sy: 0.2 + wv, sx: 1.5 - wv, wob: 0.3 }); K.sp('acts', 'x-star5', fx + Math.cos(T / 170) * M * 0.16, fy - M * 0.2, M * 0.09, 0, 1, 'source-over'); }
    if (t < 4780) K.fill('#ffffff', 0.8 * (1 - seg(t, 4700, 4780)));
  },
});
