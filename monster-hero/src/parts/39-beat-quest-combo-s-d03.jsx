// ── 合体技の場面 d03(モッチー + ゴーレム) ──
// 話は1つ: もちつき。ゴーレムがモッチーを3回つく。1回ごとに大きくなり、3回目は敵の上で、敵がぺったんこ
// 色は 桃色(モッチー)と 溶岩の赤(ゴーレム)。開きの型は 39-beat-quest-combo-cuts.jsx、ゴーレムは 39-beat-quest-combo-rig-golem.jsx
const BEAT_QUEST_SCENE_D03 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 'N', [0, 5950]], again: [0, 5950], key: [3750, 5250], hits: [1450, 2350, 4210],
  stage: {
    sheets: ['fire'], tex: beatQuestCutTex(['S', 'L']).concat('golem-im', 'golem-lava', 'golem-glow', 'golemFist', 'd3Dawn'),
    team: [['im', 'rose'], ['im', 'lava', 'glow']], foe: ['im', 'mid', 'hitL'],
    lit: { rose: ['#fff0f4', '#ffe2b0', 11, -6], lava: ['#ffc4a4', '#ffa040', -11, -5], glow: ['#ffdccc', '#ff9040', 13, -5], mid: ['#c49ac8', '#ffd0a8', -7, -6], hitL: ['#ff9470', '#ffe0a0', -13, -2] },
    make: (Q) => ({ // 夜明け前の野: 紺の空と、地平線の金(社長 r1223-442 で、夕焼けから替えた色)
      d3Dawn: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.6, Q.bg.naturalHeight * 0.6, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(90,100,130,.6)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#0e1c56'], [0.36, '#34549c'], [0.5, '#a49cc0'], [0.6, '#5a74b0'], [1, '#1c2c60']]); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; const q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, '#f0a040'); q.addColorStop(0.4, '#a0602866'); q.addColorStop(1, '#40200000'); x.translate(w / 2, h * 0.49); x.scale(w * 0.62, h * 0.13); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); }) : null),
      ...beatQuestCutArt(Q, ['S', 'L']), ...beatQuestGolemArt(Q, 1, ['im', 'lava', 'glow']), ...beatQuestGolemFistArt(Q, 'lava') }),
  },
  num: (t, wide) => (t < 4210 ? [wide ? 0.76 : 0.72, wide ? 0.44 : 0.88, 0.8] : t < 4900 ? [wide ? 0.79 : 0.5, wide ? 0.24 : 0.945] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [850, 'k-gust-2', -4], [1300, 'k-gust-1', -4], [1390, 'k-palm-1', 0], [1394, 'low-2', -4], [1560, 'k-splat-2', -3], [2170, 'k-gust-1', -2], [2290, 'k-fist-2', 0], [2294, 'low-2', -1], [2480, 'k-splat-1', -2], [2950, 'rise', -4], [3750, 'mb-p-glint', -5], [4110, 'k-gust-1', 0], [4210, 'k-fist-2', 3], [4212, 'low-3', 2], [4216, 'k-splat-1', 1], [4220, 'k-quake-1', 1], [5010, 'k-foot-1', -6], [5150, 'k-whip-1', -6], [5400, 'crit-ring', -8]],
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
    const N = wide ? M : Math.min(M, H * 0.484), GX = W * (wide ? 0.4 : 0.36), FY = H * (wide ? 0.95 : 0.78), GHT = N * (wide ? 1.12 : 1.22), big = [0.42, 0.68, wide ? 0.88 : 1];
    if (t < 2950) { const n = t < 1750 ? 0 : 1, t0 = [850, 1750][n], hit = [1390, 2290][n], end = [1750, 2950][n], wind = ez(seg(t, t0, t0 + 240)), sw = inn(seg(t, hit - 90, hit)), on = t >= hit, stop = on && t < hit + 60, kick = on ? 1 - seg(t, hit, hit + 200) : 0, pop = back(seg(t, hit + 170, hit + 360)), h0 = N * big[n], h1 = N * big[n + 1], h = mix(h0, h1, pop), sq = on ? Math.max(1 - seg(t, hit + 130, hit + 230), 0) + 0.14 * Math.sin((t - hit) / 34) * (1 - seg(t, hit + 200, end)) : 0.05 * Math.sin(T / 90), z = 1 + 0.05 * wind + 0.08 * kick - 0.04 * pop; jolt(kick, 0.05 + 0.04 * n);
      const arm = on ? (pop > 0 ? [mix(-0.3, 0.55, pop), mix(-0.55, 0.2, pop)] : hammer(1)) : sw > 0 ? hammer(sw) : [mix(0.5, UP[0], wind), mix(0.2, UP[1], wind)], aside = 0;
      g.save(); g.translate(GX, FY); g.scale(z, z); g.translate(-GX, -FY); cover('d3Dawn', 1.35, 0, -H * 0.02); light('gF', GX, FY - GHT * 0.6, N * 0.8, 0.45); K.shadow(GX, N * 0.42, 0.5, FY);
      // 敵: 横へ広がったもちに、はじき飛ばされる(1回目ははね上がる・2回目は高く1回転)
      const eh = N * 0.4, hitAt = hit + 60, struck = t >= hitAt, fly = seg(t, hitAt, hitAt + [270, 340][n]), up = Math.sin(fly * Math.PI) * N * [0.26, 0.5][n], ex = GX + N * (0.46 + (struck ? 0.03 * Math.sin(fly * Math.PI) : 0)), ey = FY - N * 0.02, scare = n * seg(t, hitAt + 340, hitAt + 440);
      if (!noFoe) K.shadow(ex, eh * 0.34 * (1 - 0.4 * up / M), 0.4, ey);
      const G = { L: arm, R: arm, both: true, heat: n ? Math.max(wind * (on ? 1 - pop : 1), 0) : 0.4 * wind, crouch: 0.35 * sw * (1 - pop), nod: 0.3 * wind, rot: 0 }; rock(GX + aside, FY - N * 0.05, GHT, { ...G, part: 'back' }); mochi(GX, FY + N * 0.03, h, { sq, fat: 0.1 * (n + pop) + [0.95, 0.3][n] * Math.sin(seg(t, hit, hit + 190) * Math.PI), mouth: pop > 0 ? 0.7 : on ? 0 : 0.25, arms: 0.3 * pop }); if (sw > 0 && pop <= 0) rock(GX + aside, FY - N * 0.05, GHT, { ...G, part: 'front' });
      if (!noFoe) { g.save(); g.translate(ex, ey - up - eh * 0.45); g.rotate(struck ? (n ? -6.283 * ez(fly) : -0.55 * Math.sin(fly * Math.PI)) : 0); limp(foe, 0, eh * 0.45 - Math.abs(Math.sin(T / 60)) * N * 0.03 * scare, eh, { skin: struck && fly < 1 ? 'hitL' : 'mid', white: struck && t < hitAt + 50 ? 1 : 0, bend: struck && fly < 1 ? 0.25 * Math.sin(fly * Math.PI) : 0.05 * Math.sin(T / 190) }); g.restore(); }
      if (on) { const py = FY - h0 * 0.4; if (stop) shine(GX, py, 16, 0.3, 1.1, 1, 0.06); pic('fxRingL', GX, py, N * (0.5 + 1.2 * out(seg(t, hit, hit + 260))), N * (0.16 + 0.4 * out(seg(t, hit, hit + 260))), { a: kick, op: 'lighter' }); dirt(GX, FY + N * 0.04, 6 + 6 * n, N * (0.6 + 0.3 * n), seg(t, hit, hit + 420), n * 20); }
      if (!noFoe && scare > 0) K.mark('!?', ex, FY - eh * 1.32, N * 0.15, { c: '#ffe04d', z: back(scare) });
      g.restore(); if (on) K.mark('ぺったん!', W * (wide ? 0.68 : 0.42), H * (wide ? 0.16 : 0.12), N * (0.13 + 0.03 * n), { c: '#ffffff', rot: -0.08, z: back(seg(t, hit, hit + 130)) }); if (t < t0 + 50) K.fill('#ffd9b0', 0.6 * (1 - seg(t, t0, t0 + 50))); return; }

    if (t < 3750) { // D 3回目は敵の上: 空から大きなおなか。敵は見上げるだけ
      const p = seg(t, 2950, 3750), dn = inn(seg(t, 3010, 3750)), ey = H * (wide ? 0.95 : 0.88), eh = M * 0.46, hh = M * 1.95, my = mix(-H * 0.02, ey - eh * 1.12, dn); cover('d3Dawn', 1.3, 0, -H * 0.04 * p); g.save(); g.globalAlpha *= 0.35 + 0.3 * p; g.fillStyle = '#1c0420'; g.beginPath(); g.ellipse(cx, ey, M * mix(0.2, 0.62, p), M * mix(0.05, 0.15, p), 0, 0, 7); g.fill(); g.restore(); if (!noFoe) { limp(foe, cx + Math.sin(T / 24) * M * 0.012 * p, ey, eh, { skin: 'mid', sy: 1 - 0.1 * p }); K.mark('!?', cx + M * 0.3, ey - eh * 0.8, M * 0.16, { c: '#ffe04d', z: back(cl(p * 5)) }); }
      lines(Math.PI / 2, 6, 0.6, 1.6); mochi(cx, my, hh, { fat: 0.25, sq: -0.04, mouth: 0.8, arms: 0.7 }); if (t < 3000) K.fill('#ffffff', 0.6 * (1 - seg(t, 2950, 3000))); return; }

    if (t < 4210) { // E 静けさ: もちの上のゴーレムが、両手を振りかぶる
      const p = seg(t, 3750, 4210), sw = inn(seg(t, 4140, 4210)), wind = ez(seg(t, 3750, 3930)), hot = seg(t, 3810, 4010), gy = H * (wide ? 0.78 : 0.63), gh = Math.min(M, H * 0.484) * 1.12 * (wide ? 0.9 : 1), z = 1 + 0.07 * p; g.save(); g.translate(cx, gy); g.scale(z, z); g.translate(-cx, -gy); K.fill('#0a0310'); pic('fxPanL', cx, gy - gh * 0.8, C.D2(), C.D2(), { a: 0.55 + 0.45 * hot }); shine(cx, gy - gh * 1.15, 12, 0.35, 1.5, 0.35 * hot, 0.05);
      const a = sw > 0 ? hammer(sw) : [mix(1.2, UP[0], wind), mix(0.4, UP[1], wind) + 0.012 * Math.sin(t / 13)], G = { L: a, R: a, both: true, heat: hot, nod: 0.5, crouch: 0.2 * wind, skin: 'glow' }; rock(cx, gy, gh, { ...G, part: 'back' }); mochi(cx, gy + M * 2.0 * 0.93, M * 2.0, { fat: 0.3, sq: 0.06 * wind, mouth: 0.15 }); rock(cx, gy, gh, { ...G, part: sw > 0 ? 'front' : 'none' }); if (sw <= 0) { const [hx, hy] = fistAt(cx, gy, gh, 1, a); pic('fxRingL', cx, hy, M * 0.9 * hot, 0, { rot: t / 160, a: hot, op: 'lighter' }); } g.restore(); if (t < 3800) K.fill('#000000', 1 - seg(t, 3750, 3800)); return; }

    if (t < 4950) { // F ぺったん! 敵の上で
      const e = seg(t, 4210, 4950), kick = 1 - seg(t, 4210, 4490), stop = t < 4300, fy = H * (wide ? 0.82 : 0.755), sq = mix(1, 0.85, seg(t, 4300, 4550)) + 0.12 * Math.sin((t - 4300) / 36) * (1 - seg(t, 4300, 4750)), hh = N * 1.2, top = fy - hh * (1 - 0.55 * sq) * 0.93; jolt(kick, 0.14); cover('d3Dawn', 1.4 + 0.1 * kick); light('gF', cx, fy, N * 1.3, 0.9); light('gO', cx, fy, N * 0.9, 0.7); pic('crackN', cx, fy + N * 0.04, N * 2.0, N * 0.56); shine(cx, fy - N * 0.3, 20, 0.5 + 0.8 * e, 1.8, 1 - cl(e * 1.5), 0.09); for (let i = 0; i < 10; i++) { const d = i % 2 ? 1 : -1, v = out(e); pic(`${i % 4 > 1 ? 'lav' : BEAT_QUEST_COMBO_INKS.S.puff}${i % 3 ? 0 : 1}`, cx + d * N * (0.45 + 0.6 * v * rnd(i * 3)), fy - N * 0.25 * v * rnd(i * 5), N * (0.24 + 0.26 * v), 0, { a: 0.95 * (1 - e ** 2), rot: i + v }); }
      if (!noFoe) { g.save(); g.translate(cx, fy - N * 0.38); g.rotate(Math.PI); limp(foe, 0, 0, N * 0.95, { skin: 'hitL', sy: 0.68, sx: 1.1, wob: 0.5, white: stop ? 1 : 0 }); g.restore(); } // 敵はもちの下。頭と耳だけが、手前へはみ出す
      rock(cx, top + N * 0.06, N * 0.7, { L: hammer(1), R: hammer(1), both: true, heat: 1 - seg(t, 4550, 4850), crouch: 0.4 * (1 - seg(t, 4550, 4850)), nod: 0.6, part: 'back' }); mochi(cx, fy, hh, { sq, fat: 0.15, mouth: stop ? 0 : 0.9, arms: 0.7 }); rock(cx, top + N * 0.06, N * 0.7, { L: hammer(1), R: hammer(1), both: true, heat: 1 - seg(t, 4550, 4850), crouch: 0.4 * (1 - seg(t, 4550, 4850)), part: 'front' });
      pic('fxRingL', cx, fy, N * (0.6 + 1.9 * out(e)), N * (0.16 + 0.5 * out(e)), { a: 1 - e, op: 'lighter' }); dirt(cx, fy, 12, N * 1.3, e, 60); K.mark('ぺったん!!', W * (wide ? 0.22 : 0.42), H * (wide ? 0.16 : 0.095), N * 0.17, { c: '#ffffff', rot: -0.06, z: back(seg(t, 4210, 4330)) }); if (stop) K.fill('#ffffff', 0.35); return; }

    // G 結び: 敵は、のしもち。小さくもどったモッチーは、ゴーレムの手のひらの上
    const p = seg(t, 4950, 5950), y = H * (wide ? 0.93 : 0.75), gh = M * (wide ? 1.3 : 1.35), gx = cx - M * 0.02, L0 = [0.2, -1.25, 0.8, 1.1, 1], hop = Math.abs(Math.sin(T / 170)), pat = back(seg(t, 5010, 5200)); cover(A.bg, 1.45, 0, -H * 0.07); light('gO', cx, H * 0.3, M * 1.2, 0.4); K.shadow(gx, gh * 0.4, 0.45, y);
    golem(gx, y, gh, { skin: 'im', L: [0.05, 0], R: L0, nod: 0.6, look: 0.5, part: 'back' }); const [hx, hy] = fistAt(gx, y, gh, -1, L0); mochi(hx, hy + M * 0.02 - hop * M * 0.05, M * 0.46 * pat, { skin: 'im', mouth: 0.8, arms: 0.5, sq: 0.1 * (1 - hop) }); golem(gx, y, gh, { skin: 'im', L: [0.05, 0], R: L0, part: 'front' });
    { const fx = cx + M * (wide ? 1.0 : 0), fy = H * (wide ? 0.97 : 0.93), wv = 0.03 * Math.sin(T / 120); light('gW', fx, fy - M * 0.1, M * 0.6, 0.35); K.shadow(fx, M * 0.4, 0.22, fy); limp(foe, fx, fy, M * 0.8, { skin: 'im', sy: 0.31 + wv, sx: 1.5 - wv, wob: 0.3 }); K.sp('acts', 'x-star5', fx + Math.cos(T / 170) * M * 0.2, fy - M * 0.33, M * 0.1, 0, 1, 'source-over'); }
    if (t < 5030) K.fill('#ffffff', 0.8 * (1 - seg(t, 4950, 5030)));
  },
});
