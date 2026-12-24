// ── 合体技の場面 d04(モッチー + ハム) ──
// 話は1つ: ふくらんだモッチーのおなかで、走ってきた敵を受けて、来た方へはね返す。うしろで応援のはずのハムが、背中をおさえる
// カメラは、受けてからのびきるまで同じ。体は、立ち絵を網で曲げる(描き足さない)
// 絵を網で曲げて描く。us … 横の区切り(0〜1)・fx(u, v) と fy(v) … 行き先
const beatQuestMochiMesh = (g, im, us, n, fx, fy) => { const w = im.width, h = im.height, d = h / n; for (let i = 0; i < n; i++) { const y0 = fy(i / n), k = (fy((i + 1) / n) - y0) / d, v = i / n, e0 = fx(0, v), e1 = fx(1, v), L = us.every((u) => Math.abs(e0 + (e1 - e0) * u - fx(u, v)) < 0.3) ? [0, 1] : us; for (let j = 0; j < L.length - 1; j++) { const a = fx(L[j], v), b = fx(L[j + 1], v), c = L.length > 2 ? fx(L[j], (i + 1) / n) : a, z = (L[j + 1] - L[j]) * w; g.save(); g.transform((b - a) / z, 0, (c - a) / d, k, a, y0); const sx = L[j] * w, sy = i * d, p = Math.min(w - sx, z + 3), q = Math.min(h - sy, d + 3); g.drawImage(im, sx, sy, p, q, 0, 0, p, q); g.restore(); } } };
const BEAT_QUEST_SCENE_D04 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 'N', [0, 4700]], again: [0, 4700], key: [2350, 3650], hits: [2860],
  stage: {
    sheets: ['fire'], rigs: { Ham: BEAT_QUEST_HAM_RIG },
    tex: beatQuestCutTex(['M', 'O']).concat('d4Field', 'd4Dust0', 'd4Dust1'), team: [['im', 'day'], ['im', 'day']], foe: ['im', 'mid', 'hitO'],
    lit: { day: ['#fff2ec', '#fffbe0', 11, -7], mid: ['#e4e4dc', '#fff4d0', 10, -6], hitO: ['#ff9c70', '#ffe8b0', -13, -2] },
    warm: (X, A) => ['side', 'grit', 'gasp'].map((k) => () => beatQuestD10Face(X, A.team[1].art, 1, 'day', k)),
    make: (Q) => ({ // 若草の野: 桃色のモッチーがうき立つ色
      d4Field: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.7, Q.bg.naturalHeight * 0.7, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#5cb8dc'], [0.3, '#b8ece8'], [0.48, '#fffdf0'], [0.62, '#a8dca0'], [1, '#4ca47c']]); x.fillRect(0, 0, w, h); }) : null),
      d4Dust0: () => Q.puff(90, ['#b08a5e', '#dcbd90', '#fdf0d6']), d4Dust1: () => Q.puff(41, ['#b08a5e', '#dcbd90', '#fdf0d6']), ...beatQuestCutArt(Q, ['M', 'O']) }),
  },
  num: (t, wide) => (t < 3650 ? [wide ? 0.24 : 0.5, wide ? 0.24 : 0.925] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [900, 'mb-p-stretch', -3], [1130, 'mb-p-boing', -4], [1330, 'k-foot-1', -4], [1430, 'k-foot-2', -3], [1530, 'k-foot-1', -2], [1630, 'k-foot-2', -1], [1720, 'k-splat-1', 0], [1724, 'low-2', -3], [1800, 'mb-p-stretch', 0], [2150, 'mb-p-tense', -2], [2700, 'mb-p-squeeze', -3], [2860, 'mb-p-boing', 3], [2862, 'k-palm-1', 2], [2866, 'low-3', 0], [2900, 'k-gust-1', 0], [3720, 'mb-p-boing', -8], [4000, 'mb-p-boing', -11]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, X, A, cx, pic, light, body, limp } = K, C = beatQuestCutKit(K, t, ['M', 'O']), { M, ez, jolt, noFoe, cover, lines, shine, dirt } = C, { ham } = beatQuestHamKit(K), [mo, ha] = cap.map((q) => q.art), foe = A.foe;
    // ハム: 右(敵のいる方)を向く。push … うしろから両手でおさえる 0〜1
    const hare = (x, y, h, { look = 'side', skin = 'day', push = 0, pose = {}, ...o } = {}) => ham(ha, x, y, h, { skin, flip: true, swap: skin === 'day' ? beatQuestD10Face(X, ha, 1, skin, look) : null, pose, armL: { a: mix(0.35, 0.72, push), long: 1 + 0.1 * push, curl: 0.15 }, armR: push > 0.5 ? { a: -2.3, front: true, long: 1.05 } : { a: 0.4, curl: 0.2 }, ...o });
    // モッチー: 1枚に描いてから、網で曲げる。dent … 右のおなかのへこみ / bulge … 左へのふくらみ(どちらも高さとの比。マイナスで反対へ)
    const mochi = (x, foot, h, { dent = 0, bulge = 0, fat = 0, sq = 0, arms = 0.4, mouth = 0.4, leaf = 0, lean = 0, skin = 'day' } = {}) => { if (!mo) return; const c = mo.bent || (mo.bent = document.createElement('canvas')), q = c.getContext('2d'); if (c.width !== 1000) { c.width = 1000; c.height = 800; } q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, 1000, 800); beatQuestStageKit({ ...K0, g: q }).body(mo, 'Mocchi', 500, 780, 740, { skin, mouth, pose: { al: [arms], ar: [-arms], leaf: [leaf] } });
      const z = h / 740, belly = (v) => Math.exp(-(Math.abs((v - 0.66) / 0.17) ** 2.4)), side = (u) => cl((u - 0.3) / 0.4); beatQuestMochiMesh(g, c, [0, 0.22, 0.28, 0.34, 0.4, 0.46, 0.52, 0.58, 0.64, 0.7, 0.76, 1], dent || bulge ? 100 : 40, (u, v) => { const k = belly(v), s = side(u); return x + (u - 0.5) * 1000 * z * (1 + fat * (0.35 + 0.65 * k)) - h * k * mix(bulge, dent, s * s * (3 - 2 * s)) + h * lean * (0.98 - v) ** 2; }, (v) => foot - (780 - v * 800) * z * (1 - sq)); };
    const dusts = (x, y, n, s, a = 1) => { for (let i = 0; i < n; i++) { const v = (rnd(i + s) + t / 300) % 1; pic(`d4Dust${i % 2}`, x + M * (0.05 + 0.3 * v) * (i % 3 ? -1 : 0.5), y - M * 0.12 * v * rnd(i * 3 + s), M * (0.08 + 0.17 * v), 0, { a: 0.85 * a * (1 - v), rot: i + v * 2 }); } };

    if (t < 850) { C.open({ // A 開き: ふくらむモッチーと、先生のハム
      up: { at: [0.42, 0.3], h: 1.45, draw: ({ x, y, h, beat }) => mochi(x, y + h * 0.66, h, { fat: 0.1 + 0.06 * beat, arms: 0.5, mouth: 0.5 + 0.4 * beat }) },
      dn: { at: [0.55, 0.8], h: 1.7, draw: ({ x, y, h, beat }) => hare(x, y + h * 0.62, h, { flip: false, rot: -0.03, pose: { head: [0.03 * beat], el: [-0.08 * beat], er: [0.08 * beat] }, armL: { a: 0.4, curl: 0.2 }, armR: { a: 1.0 + 0.1 * beat, curl: 0.4 } }) } }); return; }

    const N = wide ? M * 1.25 : Math.min(M, H * 0.484), GY = H * (wide ? 0.95 : 0.83), MX = cx + N * 0.02, hm = N * (wide ? 0.98 : 1.2), HX = MX - N * 0.33, hh = N * 0.6, fh = N * 0.6, touch = MX + N * (wide ? 0.29 : 0.34); // touch … 敵がおなかにふれる所
    if (t < 2860) { // B〜D 同じカメラで: ふくらむ → 敵が走ってきて、おなかにめりこむ → のびきって、止まる
      const puff = back(seg(t, 900, 1150)), run = seg(t, 1080, 1720), near = ez(seg(t, 1330, 1720)), hit = t >= 1720, sink = hit ? out(seg(t, 1720, 2320)) : 0, kick = hit ? 1 - seg(t, 1720, 1920) : 0, hush = ez(seg(t, 2330, 2500)), wob = hit ? Math.sin((t - 1720) / 38) * (1 - seg(t, 1720, 2200)) : 0, z = mix(wide ? 0.8 : 0.66, 1, near) + (wide ? 0.08 : 0.1) * hush, pan = N * 0.24 * (1 - near), fx = hit ? touch - N * (wide ? 0.25 : 0.33) * sink : mix(MX + N * (wide ? 1.6 : 1.1), touch, run), slide = -N * 0.04 * sink, tr = Math.sin(t / 15) * N * 0.004 * hush;
      jolt(kick, 0.05); cover('d4Field', 1.2 + 0.18 * z, -pan * 0.3, -H * 0.03); g.save(); g.translate(MX, GY - hm * 0.2); g.scale(z, z); g.translate(-MX - pan, -(GY - hm * 0.2));
      K.shadow(HX + slide, hh * 0.3, 0.35, GY); K.shadow(MX + slide, hm * 0.34, 0.4, GY); if (!noFoe) K.shadow(fx + fh * 0.3, fh * 0.3, 0.4, GY + N * 0.02);
      const h = hm * mix(0.62, 1, puff); mochi(MX + slide + tr, GY, h, { fat: 0.08 * puff, dent: 0.27 * sink + 0.02 * wob, bulge: 0.17 * sink + 0.02 * wob, lean: 0.1 * sink, sq: 0.03 * kick, arms: mix(0.35, 1.05, puff) + 0.05 * wob, mouth: hit ? mix(0.15, 0.45, sink) : 0.35 * puff, leaf: 0.08 * wob });
      const push = hit ? 1 : 0; hare(HX + slide, GY + N * 0.02, hh, { look: hit ? (hush > 0.5 ? 'gasp' : 'grit') : 'side', push, rot: 0.16 * sink, pose: { el: [0.2 * sink], er: [0.2 * sink], hl: [0.25 * sink], hr: [-0.2 * sink] }, ...(hit ? {} : { armL: { a: 0.5 + 0.25 * Math.sin(T / 70), curl: 0.2 } }) });
      if (hit && hush < 1) dusts(HX + slide, GY + N * 0.02, 6, 4, 1 - hush);
      if (!noFoe && run > 0) { const st = Math.abs(Math.sin(t / 50)) * (hit ? 0 : 1); if (!hit) dusts(fx + fh * 0.4, GY + N * 0.02, 6, 9); limp(foe, fx + fh * 0.3, GY + N * 0.02 - st * fh * 0.08, fh, { skin: 'mid', rot: hit ? -0.3 : -0.16 + 0.05 * Math.sin(t / 50), bend: hit ? -0.1 - 0.1 * sink : -0.1, white: hit && t < 1770 ? 1 : 0 }); }
      if (hit && t < 1960) shine(touch - N * 0.05, GY - hm * 0.34, 12, 0.2, 0.7, kick, 0.05); if (hush > 0 && !noFoe) K.mark('…?', fx + fh * 0.42, GY - fh * 1.08, N * 0.13, { c: '#ffe04d', z: back(hush) });
      g.restore(); if (t > 930 && t < 1500) K.mark('ぷくーっ', W * (wide ? 0.24 : 0.36), H * (wide ? 0.2 : 0.13), M * 0.14, { c: '#ffffff', rot: -0.08, z: back(seg(t, 930, 1060)) }); if (hit) K.mark(t < 2080 ? 'ぽよん' : 'びよーん', W * (wide ? 0.24 : 0.36), H * (wide ? 0.2 : 0.13), M * 0.15, { c: '#ffffff', rot: -0.08, z: back(seg(t, t < 2080 ? 1720 : 2080, t < 2080 ? 1850 : 2210)) });
      if (hush > 0) K.fill('#0a2c30', 0.3 * hush); if (t < 910) K.fill('#ffffff', 0.7 * (1 - seg(t, 850, 910))); return; }

    if (t < 3650) { // E ぼよーん!! ハムが押し、おなかがはね返す
      const e = seg(t, 2860, 3650), kick = 1 - seg(t, 2860, 3080), stop = t < 2920, spring = Math.cos((t - 2860) / 62) * Math.exp(-(t - 2860) / 260), fly = seg(t, 2900, 3560), q = out(fly), iy = GY - hm * 0.36; jolt(kick, 0.13); K.fill('#4a0c30'); pic('fxPanM', MX, iy, C.D2() * 1.1, C.D2() * 1.1); lines(0, 8, 0.7, 1.8, 20); const z = mix(1.12, 0.94, out(e)); g.save(); g.translate(MX, GY); g.scale(z, z); g.translate(-MX, -GY); shine(MX + N * 0.2, iy, 18, 0.4 + 0.6 * e, 1.8, 1 - cl(e * 1.4), 0.08);
      K.shadow(MX, hm * 0.36, 0.35, GY); K.shadow(HX, hh * 0.3, 0.35, GY); mochi(MX + N * 0.04 * spring, GY, hm, { fat: 0.08, dent: -0.16 * spring, bulge: -0.1 * spring, lean: -0.05 * spring, arms: 1.1 + 0.2 * spring, mouth: 0.9, leaf: 0.12 * spring }); hare(HX + N * 0.06 * kick, GY + N * 0.02, hh, { look: 'yell', push: 1, rot: 0.1, pose: { el: [-0.2 * kick], er: [-0.2 * kick], hl: [0.25], hr: [-0.2] } });
      pic('fxBurstO', touch, iy, N * (0.7 + 0.6 * out(e)), 0, { rot: t / 300, a: 1 - cl(e * 1.8), op: 'lighter' });
      if (!noFoe || e < 0.9) { const k = 1 - 0.55 * q, x = mix(touch + fh * 0.2, W * (wide ? 0.9 : 0.85), q), y = mix(iy, H * (wide ? 0.2 : 0.17), q); g.save(); g.translate(x, y); g.rotate(0.2 + 9 * q); limp(foe, 0, fh * 0.5 * k, fh * k, { skin: 'hitO', bend: 0.12 * (1 - q), white: stop ? 1 : 0 }); g.restore(); }
      g.restore(); K.mark('ぼよーん!!', W * (wide ? 0.24 : 0.38), H * (wide ? 0.5 : 0.12), M * 0.15, { c: '#ffffff', rot: -0.08, z: back(seg(t, 2860, 2980)) }); if (stop) K.fill('#ffffff', 0.35); return; }

    // F 結び: おなかはまだ、ぽよぽよ。ハムは自分の手がらの顔。敵は、来た道のずっと先
    const y = H * (wide ? 0.93 : 0.84), jig = Math.sin(T / 75) * (0.35 + 0.65 * Math.exp(-(t - 3650) / 500)), nod = Math.max(0, Math.sin(T / 190)), mx = cx + N * (wide ? 0.3 : 0.15), hx = cx - N * (wide ? 0.42 : 0.27), hB = N * 1.02, hH = N * 0.8, bx = W * (wide ? 0.88 : 0.88), by = H * (wide ? 0.6 : 0.4), bh = N * 0.17; cover(A.bg, 1.45, 0, -H * 0.07);
    if (!noFoe) { K.shadow(bx, bh * 0.4, 0.3, by); g.save(); g.translate(bx, by - bh * 0.42); g.rotate(Math.PI + 0.08 * Math.sin(T / 120)); limp(foe, 0, bh * 0.45, bh, { skin: 'im' }); g.restore(); K.sp('acts', 'x-star5', bx + Math.cos(T / 170) * bh * 0.5, by - bh * 1.05, bh * 0.4, 0, 1, 'source-over'); }
    K.shadow(mx, hB * 0.3, 0.4, y); K.shadow(hx, hH * 0.28, 0.4, y + N * 0.03); mochi(mx, y, hB, { skin: 'im', fat: 0.04 + 0.025 * jig, dent: 0.03 * jig, bulge: 0.03 * jig, arms: 0.35 + 0.08 * jig, mouth: 0.6, leaf: 0.05 * jig }); hare(hx, y + N * 0.03, hH, { flip: false, rot: 0.02 * nod, pose: { head: [0.06 * nod], el: [0.05 * nod], er: [-0.05 * nod] }, armL: { a: 0.25 }, armR: { a: 1.0 + 0.08 * nod, curl: 0.4 } });
    if (t < 3730) K.fill('#ffffff', 0.8 * (1 - seg(t, 3650, 3730)));
  },
});
