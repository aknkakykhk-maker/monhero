// ── 合体技の場面 d07(スエゾー + ハム) ──
// 話は1つ: 逃げるふりをして、追ってきた敵に、振り向きざまの一発。オチ … スエゾーは、本当に逃げていた
const BEAT_QUEST_D07_FACES = Object.freeze(['side', 'grit', 'yell', 'gasp']);
const BEAT_QUEST_SCENE_D07 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 'N', [0, 4300], [4300, 5000, 5], [5000, 5600, 6]], again: [0, 4300], key: [2550, 3650], hits: [2960],
  stage: {
    sheets: ['fire'], rigs: { Suezo: BEAT_QUEST_RIG_SUEZO, Ham: BEAT_QUEST_HAM_RIG },
    tex: beatQuestCutTex(['Y', 'O']), team: [['im', 'day'], ['im', 'day', 'warm']], foe: ['im', 'mid', 'hitO'],
    lit: { day: ['#fff4e4', '#fffbe0', 11, -7], warm: ['#ffdcc0', '#ffb050', -11, -5], mid: ['#f0dcd0', '#fff0c8', 10, -6], hitO: ['#ff9c70', '#ffe8b0', 13, -2] },
    warm: (X, A) => [...BEAT_QUEST_D07_FACES.map((k) => () => beatQuestD10Face(X, A.team[1].art, 1, 'warm', k)), () => beatQuestHamKit({ X, A, mix: (a, b, p) => a + (b - a) * p }).taper(A.team[1].art, 'warm', 1)],
    make: (Q) => beatQuestCutArt(Q, ['Y', 'O'], { sky: ['#2c94c0', '#8cd4e0', '#fff0b8', '#e8b468', '#8a5428'], sun: ['#041c30', '#1c4048', '#c89040', '#604018', '#000000'], soil: { base: ['#b8844000', '#a8743c', '#7c5028', '#4a2c14'], line: ['#ffe0a0', '#d8a45c', '#946434', '#5c381c', '#fff0c8'], near: ['#4c6c2c', '#3a5420', '#7c9c44', '#56762e'] } }),
  },
  num: (t, wide) => (t < 3650 ? [wide ? 0.72 : 0.5, wide ? 0.24 : 0.14] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [850, 'k-gust-2', -2], [900, 'k-foot-1', -3], [1030, 'k-foot-2', -4], [1160, 'k-foot-1', -3], [1290, 'k-foot-2', -4], [1420, 'k-foot-1', -3], [1550, 'k-foot-2', -4], [1680, 'k-foot-1', -3], [1810, 'k-foot-2', -4], [2000, 'mb-p-stomp', -3], [2080, 'k-whip-1', -2], [2560, 'mb-p-glint', -4], [2880, 'k-gust-1', 1], [2960, 'k-fist-2', 3], [2962, 'low-3', 1], [2966, 'k-palm-1', 1], [3060, 'k-gust-1', 0], [3700, 'k-foot-1', -9], [3850, 'k-foot-2', -9], [4000, 'k-foot-1', -10], [4150, 'k-foot-2', -10]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, X, A, cx, pic, light, limp } = K, C = beatQuestCutKit(K, t, ['Y', 'O']), { M, ez, jolt, noFoe, cover, lines, shine, dirt, puffs } = C, { ham, punch } = beatQuestHamKit(K), { suezo } = beatQuestSuezoKit(K), [su, ha] = cap.map((q) => q.art), foe = A.foe;
    const hare = (x, y, h, { look = '', skin = 'warm', pose = {}, ...o } = {}) => ham(ha, x, y, h, { skin, swap: look ? beatQuestD10Face(X, ha, 1, skin, look) : null, pose, ...o });
    // 走る体のはずみ。n … 歩の速さ
    const step = (n, o = 0) => Math.abs(Math.sin(t / n + o)), sweat = (x, y, h, s = 1) => { for (let i = 0; i < 3; i++) { const v = (i / 3 + t / 320) % 1; g.save(); g.translate(x - s * h * (0.1 + 0.42 * v), y - h * (0.12 * i + 0.16 * Math.sin(v * 3))); g.rotate(s * (1.1 - v)); g.globalAlpha *= 1 - v; g.fillStyle = '#9ce4ff'; g.beginPath(); g.moveTo(0, -h * 0.07); g.quadraticCurveTo(h * 0.05, h * 0.02, 0, h * 0.035); g.quadraticCurveTo(-h * 0.05, h * 0.02, 0, -h * 0.07); g.fill(); g.restore(); } };

    if (t < 850) { C.open({ // A 開き: ひや汗のスエゾーと、にやりのハム
      up: { at: [0.42, 0.28], h: 1.15, draw: ({ x, y, h, beat }) => { suezo(su, x, y + h * 0.62, h, { skin: 'day', look: [0.5 * Math.sin(t / 90), 0.1], iris: 0.72, sx: 1 + 0.03 * beat, rot: 0.02 * Math.sin(t / 24) }); sweat(x + h * 0.36, y - h * 0.1, h * 0.8, -1); } },
      dn: { at: [0.55, 0.8], h: 1.7, draw: ({ x, y, h, beat }) => hare(x, y + h * 0.62, h, { look: 'side', rot: -0.04, pose: { head: [0.03 * beat] }, armL: { a: 0.4, curl: 0.2 }, armR: { a: 0.5, curl: 0.2 } }) } }); return; }

    const foeRun = (x, y, h, o = {}) => limp(foe, x, y - step(62) * h * 0.09, h, { skin: 'mid', bend: 0.14 + 0.05 * Math.sin(t / 62), rot: 0.1, ...o });
    const GY = H * (wide ? 0.9 : 0.8);
    if (t < 2000) { // B 2体で逃げる。後ろから敵がせまる
      const p = seg(t, 850, 2000), near = ez(p), fh = M * mix(0.62, 0.86, near), fx = W * mix(wide ? 0.04 : -0.08, wide ? 0.22 : 0.17, near), hx = W * (wide ? 0.56 : 0.55), sx = W * (wide ? 0.8 : 0.86); jolt(1, 0.004); C.rush({ t0: 850, gy: GY, draw: () => {
        puffs('O', fx, GY, 3); if (!noFoe) { K.shadow(fx, fh * 0.3, 0.4, GY); foeRun(fx, GY, fh); }
        K.shadow(sx, M * 0.16, 0.4, GY - M * 0.04); puffs('Y', sx, GY - M * 0.02, 9); const sh = M * 0.5; suezo(su, sx, GY - M * 0.04 - step(46) * M * 0.08, sh, { skin: 'day', look: [-0.75, 0], iris: 0.7, rot: 0.16 + 0.06 * Math.sin(t / 46), sx: 1 - 0.05 * step(46), open: 0.5 }); sweat(sx - sh * 0.2, GY - sh * 0.8, sh);
        K.shadow(hx, M * 0.2, 0.4, GY + M * 0.04); puffs('O', hx, GY + M * 0.06, 17); const u = Math.sin(t / 58), hh = M * 0.78; hare(hx, GY + M * 0.05 - step(58) * M * 0.07, hh, { look: 'side', flip: true, rot: 0.13, pose: { hl: [0.55 * u], fl: [0.4 * u], hr: [-0.55 * u], fr: [-0.4 * u], el: [0.35 + 0.1 * u], er: [0.35 - 0.1 * u] }, armL: { a: 0.35 + 0.35 * u, curl: 0.3 }, armR: { a: 0.35 - 0.35 * u, curl: 0.3 } }); } }); return; }

    if (t < 2550) { // C まわれ右: ハムだけが止まって、振り向く。スエゾーは、そのまま行ってしまう
      const turn = ez(seg(t, 2040, 2200)), s = Math.cos(turn * Math.PI), wind = back(seg(t, 2200, 2360)), fx = W * mix(wide ? 0.22 : 0.17, wide ? 0.3 : 0.24, seg(t, 2000, 2550)), fh = M * 0.9, hx = W * (wide ? 0.62 : 0.66), hh = M * 0.98, sq = Math.sin(seg(t, 2000, 2120) * Math.PI) * 0.12, z = 1 + 0.06 * seg(t, 2000, 2550); cover('bgRush', 1.25, 0, -H * 0.02); pic('turf', cx, GY + H * 0.09, W * 2.2, H * 0.36); jolt(1 - seg(t, 2000, 2160), 0.04);
      g.save(); g.translate(cx, GY); g.scale(z, z); g.translate(-cx, -GY); { const q = out(seg(t, 2000, 2550)), sx = W * mix(wide ? 0.84 : 0.9, 1.25, q), sh = M * 0.42; puffs('Y', sx, GY - M * 0.2, 9); suezo(su, sx, GY - M * 0.2 - step(46) * M * 0.08, sh, { skin: 'day', look: [0.8, 0], iris: 0.7, rot: 0.2, open: 0.5 }); }
      if (!noFoe) { K.shadow(fx, fh * 0.3, 0.4, GY); foeRun(fx, GY, fh, { rot: mix(0.12, -0.1, wind), bend: mix(0.14, -0.16, wind) }); if (wind > 0) K.mark('!?', fx + fh * 0.16, GY - fh * 1.12, M * 0.18, { c: '#ffe04d', z: wind }); }
      K.shadow(hx, hh * 0.28, 0.45, GY + M * 0.03); for (let i = 0; i < 7; i++) { const v = seg(t, 2000 + i * 12, 2420); pic(`red${i % 2}`, hx + M * (0.05 + 0.4 * v * rnd(i * 3)), GY - M * 0.12 * v * rnd(i), M * (0.12 + 0.2 * v), 0, { a: 0.9 * (1 - v), rot: i + v * 2 }); }
      if (wind > 0) pic('fxRingO', hx + hh * 0.42, GY - hh * 0.42, M * 0.7 * wind, 0, { rot: t / 160, a: wind, op: 'lighter' }); hare(hx, GY + M * 0.04, hh, { look: s < 0 && wind > 0.3 ? 'grit' : 'side', flip: s > 0, sx: Math.max(0.12, Math.abs(s)) * (1 + sq), sy: 1 - sq, rot: 0.1 * wind, pose: { el: [0.2 * wind], er: [0.25 * wind], hl: [0.2 * wind], hr: [-0.25 * wind] }, armL: { a: 0.6 * wind, curl: 0.2 }, armR: { a: mix(0.3, 1.15, wind), curl: 0.5 * wind, z: 1 + 0.35 * wind } }); g.restore(); return; }

    if (t < 2860) { // D 静けさ: にやり
      const p = seg(t, 2550, 2860), h = M * 2.5, x = cx + W * 0.02, y = H * (wide ? 0.62 : 0.5); K.fill('#0c0404'); pic('fxPanO', x, y, C.D2(), C.D2(), { a: 0.75 }); shine(x, y, 10, 0.5, 1.6, 0.35, 0.05); hare(x, y + h * 0.66, h * (1 + 0.05 * p), { look: 'side', rot: 0.03, pose: { el: [0.05 * Math.sin(t / 40)], er: [-0.05 * Math.sin(t / 40)] } }); K.sp('acts', 'x-glint', x - M * 0.24, y - M * 0.12, M * 0.6 * Math.sin(seg(t, 2590, 2800) * Math.PI), 0.4, 1); if (t < 2600) K.fill('#000000', 1 - seg(t, 2550, 2600)); return; }

    if (t < 3650) { // E 敵が、自分からこぶしへ飛びこむ
      const hit = t >= 2960, go = hit ? 1 : inn(seg(t, 2860, 2950)), e = seg(t, 2960, 3650), kick = hit ? 1 - seg(t, 2960, 3200) : 0, stop = hit && t < 3050, fly = inn(seg(t, 3050, 3560)), fy = H * (wide ? 0.5 : 0.5), fh = M * 0.86, tx = W * (wide ? 0.38 : 0.34), hx = W * (wide ? 0.78 : 0.9), hy = H * (wide ? 1.16 : 0.92), hh = M * 1.35; jolt(kick, 0.13); K.fill('#1c0a04'); pic('fxPanO', tx, fy, C.D2() * 1.1, C.D2() * 1.1); lines(Math.PI, 8, 0.7, 1.8, 20); if (hit) { shine(tx, fy, 18, 0.4 + 0.6 * e, 1.8, 1 - cl(e * 1.4), 0.09); pic('fxBurstO', tx, fy, M * (0.9 + 0.7 * out(e)), 0, { rot: t / 300, a: 1 - cl(e * 1.6), op: 'lighter' }); }
      if (!noFoe || e < 0.9) { const bx = mix(-M * 0.35, tx - M * 0.06, hit ? 1 : go) - W * 0.9 * fly, by = fy + fh * 0.46 - H * 0.42 * fly; g.save(); g.translate(bx, by - fh * 0.5); g.rotate(hit ? -0.25 - fly * 7 : 0.2); limp(foe, 0, fh * 0.5, fh * (1 - 0.4 * fly), { skin: hit ? 'hitO' : 'mid', bend: hit ? -0.32 : 0.16, white: stop ? 1 : 0, sx: hit ? 1 - 0.14 * kick : 1 }); g.restore(); }
      hare(hx, hy, hh, { look: 'yell', rot: -0.12 - 0.05 * go, pose: { el: [-0.35 * go], er: [-0.4 * go] }, armL: { a: 0.9, z: 0.01 }, armR: { a: 0.6, curl: 0.4 } }); punch(ha, hx - hh * 0.07, hy - hh * 0.41, mix(hx - M * 0.32, tx + M * 0.1, go), mix(hy - hh * 0.36, fy + M * 0.06, go), hh * 0.22, M * mix(0.36, 0.98, go) * (1 - 0.06 * e), { skin: 'warm' });
      if (stop) K.fill('#ffffff', 0.3); dirt(tx, fy, 16, M * 1.1, e, 60); return; }

    // F 結び: ハムは決めたつもり。スエゾーは、もう豆つぶ
    const y = H * (wide ? 0.93 : 0.82), hh = M * (wide ? 1.0 : 0.98), far = ez(seg(t, 3650, 4300)), sx = W * mix(wide ? 0.3 : 0.12, wide ? 0.36 : 0.26, far), sy = H * mix(wide ? 0.66 : 0.6, wide ? 0.58 : 0.545, far), sh = M * mix(0.24, 0.13, far), late = t > 5000, hop = Math.abs(Math.sin(T / 60)); cover(A.bg, 1.45, 0, -H * 0.07); for (let i = 0; i < 4; i++) { const v = (i / 4 + T / 700) % 1; pic('lim0', sx - sh * (0.2 + 0.9 * v), sy + sh * (0.02 + 0.12 * v), sh * (0.25 + 0.35 * v), 0, { a: 0.8 * (1 - v), rot: i }); } suezo(su, sx, sy - hop * sh * 0.16, sh, { skin: 'im', look: [0.8, 0], iris: 0.7, rot: 0.2 }); sweat(sx - sh * 0.1, sy - sh * 0.8, sh);
    K.shadow(cx + M * 0.14, hh * 0.3, 0.45, y); hare(cx + M * 0.14, y, hh, { skin: 'warm', look: t < 4300 ? 'side' : late ? 'side' : 'gasp', flip: false, pose: { el: [0.06 * Math.sin(T / 260)], er: [-0.06 * Math.sin(T / 260)], head: [late ? 0.05 : 0] }, armL: { a: 0.3 }, armR: { a: late ? 0.9 : 0.35, curl: late ? 0.5 : 0 } }); if (t >= 4300 && !late) K.mark('!?', cx - M * 0.12, y - hh * 0.98, M * 0.15, { c: '#ffe04d', z: 1 });
    if (t < 3730) K.fill('#ffffff', 0.8 * (1 - seg(t, 3650, 3730)));
  },
});
