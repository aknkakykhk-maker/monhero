// ── 合体技の場面 d09(ゴーレム + ハム) ──
// 話は1つ: こわがるゴーレムが、ハムと「せーの」で、同時に1発。飛びかかってきた敵を、2つのこぶしが下から突き上げる
// 色は こわい時の青 → せーの、の後の金。ゴーレムは 39-beat-quest-combo-rig-golem.jsx、ハムは 39-beat-quest-combo-rig-ham.jsx
const BEAT_QUEST_SCENE_D09 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 'N', [0, 5000]], again: [0, 5000], key: [2600, 3950], hits: [3300],
  stage: {
    sheets: ['fire', ...beatQuestPowerSheets(['Y'], ['hit']), 'pw:starB'], rigs: { Ham: BEAT_QUEST_HAM_RIG }, tex: beatQuestCutTex(['B', 'O']).concat(...beatQuestPowerTex(['Y'], ['hit']), ...beatQuestPowerTex(['B'], ['star']), 'golem-im', 'golem-cold', 'golem-warm', 'd9Dusk'),
    team: [['im', 'cold', 'warm'], ['im', 'cold', 'warm']], foe: ['im', 'dark9', 'hitO'],
    lit: { cold: ['#a8bce8', '#cfe4ff', 11, -6], warm: ['#ffe8cc', '#ffd070', 11, -7], dark9: ['#7c80b8', '#ff9a70', -9, -5], hitO: ['#ff9c70', '#ffe8b0', -13, -2] },
    warm: (X, A) => ['gasp', 'yell'].map((k) => () => beatQuestD10Face(X, A.team[1].art, 1, k === 'gasp' ? 'im' : 'warm', k)),
    make: (Q) => ({ // こわい夕ぐれの野: 青むらさきの空と、低い赤
      d9Dusk: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.7, Q.bg.naturalHeight * 0.7, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#2c3c98'], [0.32, '#6474c8'], [0.48, '#e0a4b0'], [0.6, '#6c84bc'], [1, '#34468c']]); x.fillRect(0, 0, w, h); }) : null),
      ...beatQuestPowerCut(Q, ['Y', 'B']), ...beatQuestCutArt(Q, ['B', 'O']), ...beatQuestGolemArt(Q, 0, ['im', 'cold', 'warm']) }),
  },
  num: (t, wide) => (t < 3950 ? [wide ? 0.17 : 0.54, wide ? 0.19 : 0.925, 0.86] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [900, 'low-2', -4], [1000, 'k-foot-1', -9], [1160, 'k-foot-1', -9], [1320, 'k-foot-1', -9], [2050, 'mb-p-tense', -4], [2600, 'mb-p-glint', 0], [2604, 'rise', -2], [2980, 'k-gust-2', -1], [3220, 'k-whip-1', 0], [3300, 'k-fist-2', 3], [3302, 'low-3', 1], [3304, 'k-palm-1', 1], [3420, 'k-gust-1', 0], [4400, 'k-foot-1', -10], [4560, 'k-foot-1', -10]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, A, X, cx, pic, light, limp } = K, C = beatQuestCutKit(K, t, ['B', 'O']), { M, ez, jolt, noFoe, cover, lines, shine, dirt } = C, { golem, fistAt } = beatQuestGolemKit(K), { ham, punch } = beatQuestHamKit(K), ha = cap[1].art, foe = A.foe, P = beatQuestPowerKit(K), N = wide ? M * 1.25 : Math.min(M, H * 0.484);
    const hare = (x, y, h, { look = '', skin = 'im', ...o } = {}) => ham(ha, x, y, h, { skin, swap: look ? beatQuestD10Face(X, ha, 1, skin, look) : null, ...o });
    const HUG = [0.2, -1.25, 0.8, 1.1, 1], shiver = (k, s = 0) => Math.sin(t / 11 + s) * N * 0.008 * k; // HUG … 胸の前で手をちぢめる

    if (t < 850) { C.open({ // A 開き: もうこわがっているゴーレムと、すましたハム
      up: { at: [0.46, 0.3], h: 1.75, draw: ({ x, y, h, beat }) => golem(x + shiver(1), y + h * 0.78, h, { skin: 'cold', face: 'scared', nod: 0.5, look: 0.4, L: HUG, R: HUG }) },
      dn: { at: [0.52, 0.8], h: 1.7, draw: ({ x, y, h, beat }) => hare(x, y + h * 0.62, h, { skin: 'warm', pose: { head: [0.03 * beat], el: [-0.08 * beat], er: [0.08 * beat] }, armL: { a: 0.4, curl: 0.2 }, armR: { a: 1.0 + 0.1 * beat, curl: 0.4 } }) } }); return; }

    if (t < 2050) { // B こわがる: 大きいゴーレムが、小さいハムを前にかかえて、かくれたつもりでふるえる。奥から敵がにらむ
      const p = seg(t, 850, 2050), gy = H * (wide ? 0.96 : 0.86), gh = N * (wide ? 0.95 : 1.02), gx = cx - N * (wide ? 0.62 : 0.14), hh = N * 0.5, hx = gx, ex = cx + N * (wide ? 0.72 : 0.2), ey = H * (wide ? 0.8 : 0.5), eh = N * (wide ? 0.86 : 0.8) * (1 + 0.06 * p), roar = Math.sin(seg(t, 950, 1350) * Math.PI); jolt(roar, 0.012); g.save(); g.translate(cx, H * 0.6); g.scale(1 + 0.05 * p, 1 + 0.05 * p); g.translate(-cx, -H * 0.6); cover('d9Dusk', 1.35, 0, -H * 0.02);
      if (!noFoe) { light('gR', ex, ey - eh * 0.5, eh * 0.75, 0.5); K.shadow(ex, eh * 0.32, 0.5, ey); limp(foe, ex, ey, eh * (1 + 0.06 * roar), { skin: 'dark9', bend: 0.05 * Math.sin(T / 200) }); }
      const G = { skin: 'cold', face: 'scared', crouch: 0.75, nod: 0.6, look: 0.5, L: [0.05, -0.75, 0.85, 1.15, 1], R: [0.05, -0.75, 0.85, 1.15, 1] }, sx = shiver(1); K.shadow(gx, gh * 0.4, 0.5, gy); golem(gx + sx, gy, gh, { ...G, part: 'back' }); K.shadow(hx, hh * 0.3, 0.4, gy + N * 0.05); hare(hx + sx, gy + N * 0.05, hh, { skin: 'cold', armL: { a: 0.35, curl: 0.2 }, armR: { a: 0.35, curl: 0.2 }, pose: { el: [0.03 * Math.sin(T / 160)], er: [-0.03 * Math.sin(T / 160)] } }); golem(gx + sx, gy, gh, { ...G, part: 'front' });
      g.restore(); K.mark('ぶるぶる', W * (wide ? 0.14 : 0.25) + shiver(1.5, 2), H * (wide ? 0.2 : 0.39), M * (wide ? 0.16 : 0.11), { c: '#cfe4ff', rot: -0.08, z: back(seg(t, 930, 1060)) }); return; }

    if (t < 2940) { // C せーの: ならんで、息を合わせる。せーのっ! で、ゴーレムの顔と体が変わる
      const on = t >= 2600, w = ez(seg(t, 2100, 2500)), pop = on ? back(seg(t, 2600, 2740)) : 0, kick = on ? 1 - seg(t, 2600, 2800) : 0, skin = on ? 'warm' : 'cold', z = 1 + 0.04 * w + 0.07 * pop, gh = N * (wide ? 1.35 : 1.3), gx = cx - N * (wide ? 0.4 : 0.16), gy = H * (wide ? 1.3 : 0.9) + N * (0.06 - 0.08 * pop), hh = N * (wide ? 0.86 : 0.8), hx = cx + N * (wide ? 0.42 : 0.25), hy = H * (wide ? 1.12 : 0.93); jolt(kick, 0.05); K.fill('#060c2c'); pic(on ? 'fxPanO' : 'fxPanB', cx, H * 0.4, C.D2(), C.D2()); if (on) { lines(-Math.PI / 2, 7, 0.6, 1.6); shine(cx, H * 0.4, 16, 0.5, 1.8, 0.35 + 0.5 * kick, 0.06); }
      g.save(); g.translate(cx, H * 0.6); g.scale(z, z); g.translate(-cx, -H * 0.6); const up = [mix(0.2, wide ? 1.7 : 2.45, pop), mix(-1.25, wide ? 1.25 : 0.6, pop), mix(0.8, wide ? 0.8 : 0.95, pop), 1.2, pop < 0.3 ? 1 : 0], fist = [0.35, -1.1, 0.8, 1.2, 1]; // せーのっ! で、2体ともこぶしを上げる
      golem(gx + shiver(on ? 0 : 1 - 0.4 * w), gy, gh, { skin, face: on ? '' : 'scared', nod: on ? 0.15 : 0.55, look: on ? 0 : 0.7 * (1 - 0.4 * w), crouch: on ? 0 : 0.3, L: on ? fist : HUG, R: on ? up : HUG });
      hare(hx, hy, hh, { skin, look: on ? 'yell' : '', armL: { a: 0.3, curl: 0.3 }, armR: { a: on ? mix(1.1, 1.8, pop) : mix(0.35, 1.1, w), curl: on ? 0.1 : 0.4 }, pose: { head: [0.05 * Math.sin(w * Math.PI)] } }); g.restore();
      if (!on) K.mark('せーの…', W * (wide ? 0.2 : 0.3), H * (wide ? 0.2 : 0.13), M * (wide ? 0.18 : 0.13), { c: '#ffffff', rot: -0.08, z: back(seg(t, 2130, 2260)) }); else K.mark('せーのっ!', W * (wide ? 0.2 : 0.36), H * (wide ? 0.2 : 0.11), M * (wide ? 0.24 : 0.15), { c: '#ffe04d', rot: -0.08, z: pop }); if (t < 2110) K.fill('#000000', 0.8 * (1 - seg(t, 2050, 2110))); return; }

    if (t < 3950) { // D 同時の1発: 飛びかかる敵を、2つのこぶしが下から突き上げる。小さいハムは、跳んで同じ高さへ
      const hit = t >= 3300, e = seg(t, 3300, 3950), kick = hit ? 1 - seg(t, 3300, 3540) : 0, stop = hit && t < 3380, go = inn(seg(t, 3150, 3300)), fall = seg(t, 2960, 3300), gy = H * (wide ? 1.1 : 0.88), gh = N * (wide ? 0.98 : 1), hh = N * (wide ? 0.72 : 0.64), END = wide ? [1.62, 0.42, 0.85, 1.7] /* 横は、ななめ上へ。敵をまん中ではさむ */ : [2.5, 1.15, 1, 1.5], R = [mix(0.5, END[0], go), mix(-1, END[1], go), mix(0.8, END[2], go), mix(1.2, END[3], go)], ms = t - 3300, [ox, oy] = fistAt(0, 0, gh, -1, END), tx = cx + N * (wide ? 0 : 0.09), ty = gy + oy - N * 0.08, side = N * (wide ? 0.25 : 0.15) /* こぶしと、敵のまん中のあいだ */, low = wide ? N * 0.32 : 0, gx = tx - side - ox, eh = N * (wide ? 0.66 : 0.6), fly = wide ? ez(seg(t, 3400, 3860)) : out(seg(t, 3460, 4100)), rise = (1 - go) * N * 0.06; jolt(kick, 0.13);
      cover('bgO', 1.4 + 0.1 * kick); light('gO', tx, ty, N * 1.1, 0.7); P.hush(ms, 0.46, '#240a3c', 130, 260); P.quake(ms, 0.17); if (!hit) lines(Math.PI / 2, 6, 0.6, 1.8); else { P.flare(tx, ty, ms, { r: 1.35, s: 4 }); P.blow(tx, ty, H * 1.05, ms, { r: 1.15, n: 12, s: 71 }); }
      const hx = tx + N * (wide ? 0.66 : 0.27), hy = mix(wide ? H * 1.0 : gy, ty + N * (wide ? 0.42 : 0.82), go) + N * 0.05 * e; K.shadow(gx, gh * 0.42, 0.4, gy); K.shadow(hx, hh * 0.26, 0.3, gy + N * 0.02);
      if (hit) { const v = 0.7 + 0.6 * out(e), al = P.stopped(ms) ? 0 : 0.7 * (1 - cl(e * 2.2)); pic('fxBurstB', tx - N * 0.14, ty, N * v, 0, { rot: t / 300, a: al, op: 'lighter' }); pic('fxBurstO', tx + N * 0.14, ty, N * v, 0, { rot: -t / 300, a: al, op: 'lighter' }); }
      // 敵: 奥の野から、体を傾けて跳びこんでくる(顔はいつも見える)→ 2つのこぶしの真ん中で受けて、空へ
      const near = ez(fall), ex = tx + N * (hit ? (wide ? 0 : 0.08) : mix(wide ? 0.14 : 0.2, wide ? 0 : 0.08, near)), ey = low * (hit ? 1 - fly : near) + (hit ? mix(ty + N * 0.05, -N * (wide ? 0.4 : 0.25), fly) : mix(H * (wide ? 0.56 : 0.44), ty + N * 0.03, near) - N * (wide ? 0.1 : 0.16) * Math.sin(near * Math.PI)), es = hit ? 1 - 0.35 * fly : mix(0.3, 1, near); if (!noFoe || e < 0.9) { g.save(); g.translate(ex, ey - eh * 0.36 * es); g.rotate(hit ? 5 * fly - 0.1 : mix(-0.6, -0.34, near)); limp(foe, 0, eh * 0.5 * es, eh * es, { skin: hit ? 'hitO' : 'dark9', white: hit && ms < 40 ? 1 : 0, bend: hit ? 0 : -0.18, sy: hit ? P.squash(ms, 0.7)[1] : 1.06, sx: hit ? P.squash(ms, 0.7)[0] : 0.97 }); g.restore(); }
      golem(gx, gy + rise, gh, { skin: 'warm', R, L: [0.4, -1, 0.8, 1.1, 1], nod: -0.2, look: 0.5, crouch: 0.35 * (1 - go) });
      const sx = hx - hh * 0.1, sy = hy - hh * 0.42; punch(ha, sx, sy, mix(sx - hh * 0.25, tx + (wide ? side : N * 0.17), go), mix(sy + hh * 0.05, ty - N * 0.05, go), hh * 0.24, N * mix(0.18, 0.44, go), { skin: 'warm' }); hare(hx, hy, hh, { skin: 'warm', look: 'yell', rot: -0.14 * go, armL: { a: 0.3, z: 0.01 }, armR: { a: 0.6, curl: 0.4 }, pose: { el: [0.3 * go], er: [0.3 * go], hl: [0.3 * go], fl: [0.5 * go], hr: [0.1 * go], fr: [0.35 * go] } });
      if (hit) { if (ms < 160) for (const [d, k, w] of [[-1, 'pwStarB', 0.52], [1, 'pwStar', 0.52]]) pic(k, tx + side * 0.86 * d, ty - N * 0.02, N * w, 0, { rot: d * 0.4, a: 1 - cl((ms - 80) / 80) }); /* こぶし1つに、星1つ */ if (!stop) dirt(tx, ty, 14, N * 1.1, e, 30); K.sp('acts', 'x-glint', tx + N * 0.1, N * 0.16, N * 0.5 * Math.sin(seg(t, 3700, 3930) * Math.PI), 0.4, 1); } return; }

    // E 結び: もうこわくないゴーレムと、今になって足がふるえるハム
    const y = H * (wide ? 0.95 : 0.85), gh = N * (wide ? 1.02 : 1.12), gx = cx - N * (wide ? 0.32 : 0.14), hh = N * (wide ? 0.66 : 0.66), hx = cx + N * (wide ? 0.36 : 0.29), sh = seg(t, 4300, 4400), wow = beatQuestHamStartle(t - 4300); cover(A.bg, 1.45, wide ? -W * 0.04 : 0, -H * 0.07); K.shadow(gx, gh * 0.4, 0.4, y); K.shadow(hx, hh * 0.3, 0.4, y + N * 0.03);
    golem(gx, y, gh, { skin: 'im', face: 'smile', nod: 0.1 + 0.06 * Math.sin(T / 260), look: 0.4, L: [0.1, 0.1], R: [0.1, 0.1] }); hare(hx + Math.sin(T / 11) * N * 0.007 * sh, y + N * 0.03 - hh * wow.up, hh, { look: sh > 0 ? 'gasp' : '', armL: { a: 0.3 + 0.35 * wow.k, curl: 0.3 * wow.k }, armR: { a: 0.3 + 0.35 * wow.k, curl: 0.3 * wow.k }, pose: { ...wow.pose, hl: [wow.pose.hl ? wow.pose.hl[0] + 0.05 * Math.sin(T / 12) * sh : 0], hr: [wow.pose.hr ? wow.pose.hr[0] - 0.05 * Math.sin(T / 12) * sh : 0] } });
    if (sh > 0) K.mark('ぶるぶる', hx + N * (wide ? 0.46 : -0.02) + Math.sin(T / 11) * N * 0.01, wide ? y - hh * 0.7 : y + N * 0.17, M * (wide ? 0.15 : 0.1), { c: '#cfe4ff', rot: 0.06, z: back(sh) });
  },
});
