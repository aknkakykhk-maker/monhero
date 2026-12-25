// ── 合体技の場面 d09(ゴーレム + ハム) ──
// 話は1つ: こわがりの2体が、「せーの」で声を合わせて勇気を出し、大小2つのこぶしを同時に1発。敵は、まっすぐ奥の空へ
// 色は こわい時の青 → せーの、の後の金。ゴーレムは 39-beat-quest-combo-rig-golem.jsx、ハムは 39-beat-quest-combo-rig-ham.jsx
const BEAT_QUEST_SCENE_D09 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 'N', [0, 6100]], again: [0, 6100], key: [2600, 4300], hits: [3300],
  stage: {
    sheets: ['fire', ...beatQuestPowerSheets(['Y'], ['hit']), 'pw:starB'], rigs: { Ham: BEAT_QUEST_HAM_RIG }, tex: beatQuestCutTex(['B', 'O']).concat(...beatQuestPowerTex(['Y'], ['hit']), ...beatQuestPowerTex(['B'], ['star']), 'golem-im', 'golem-cold', 'golem-warm', 'd9Dusk'),
    team: [['im', 'cold', 'warm'], ['im', 'cold', 'warm']], foe: ['im', 'dark9', 'hitO'],
    lit: { cold: ['#a8bce8', '#cfe4ff', 11, -6], warm: ['#ffe8cc', '#ffd070', 11, -7], dark9: ['#7c80b8', '#ff9a70', -9, -5], hitO: ['#ff9c70', '#ffe8b0', -13, -2] },
    warm: (X, A) => ['gasp', 'yell'].map((k) => () => beatQuestD10Face(X, A.team[1].art, 1, k === 'gasp' ? 'im' : 'warm', k)),
    make: (Q) => ({ // こわい夕ぐれの野: 青むらさきの空と、低い赤
      d9Dusk: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.7, Q.bg.naturalHeight * 0.7, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#2c3c98'], [0.32, '#6474c8'], [0.48, '#e0a4b0'], [0.6, '#6c84bc'], [1, '#34468c']]); x.fillRect(0, 0, w, h); }) : null),
      ...beatQuestPowerCut(Q, ['Y', 'B']), ...beatQuestCutArt(Q, ['B', 'O']), ...beatQuestGolemArt(Q, 0, ['im', 'cold', 'warm']) }),
  },
  num: (t, wide) => (t < 4300 ? [wide ? 0.125 : 0.5, wide ? 0.17 : 0.925, wide ? 0.74 : 0.86] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [1060, 'low-2', -5], [1360, 'low-2', -3], [1660, 'low-2', -1], [2050, 'mb-p-tense', -4], [2600, 'mb-p-glint', 0], [2604, 'rise', -2], [2990, 'k-gust-2', -1], [3180, 'k-whip-1', 0], [3300, 'k-fist-2', 3], [3302, 'low-3', 1], [3304, 'k-palm-1', 1], [3500, 'k-gust-1', 1], [4060, 'mb-p-glint', -2], [4300, 'k-foot-1', -8], [4860, 'k-gust-2', -12], [5300, 'k-palm-1', -10]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, A, X, cx, pic, light, limp } = K, C = beatQuestCutKit(K, t, ['B', 'O']), { M, ez, jolt, noFoe, cover, lines, shine, dirt } = C, { golem, fistAt } = beatQuestGolemKit(K), { ham, punch } = beatQuestHamKit(K), ha = cap[1].art, foe = A.foe, P = beatQuestPowerKit(K), N = wide ? M * 1.25 : Math.min(M, H * 0.484);
    const hare = (x, y, h, { look = '', skin = 'im', ...o } = {}) => ham(ha, x, y, h, { skin, swap: look ? beatQuestD10Face(X, ha, 1, skin, look) : null, ...o });
    const HUG = [0.2, -1.25, 0.8, 1.1, 1], shiver = (k, s = 0) => Math.sin(t / 11 + s) * N * 0.008 * k; // HUG … 胸の前で手をちぢめる

    if (t < 850) { C.open({ // A 開き: もうこわがっているゴーレムと、すましたハム
      up: { at: [0.46, 0.3], h: 1.75, draw: ({ x, y, h, beat }) => golem(x + shiver(1), y + h * 0.78, h, { skin: 'cold', face: 'scared', nod: 0.5, look: 0.4, L: HUG, R: HUG }) },
      dn: { at: [0.52, 0.8], h: 1.7, draw: ({ x, y, h, beat }) => hare(x, y + h * 0.62, h, { skin: 'warm', pose: { head: [0.03 * beat], el: [-0.08 * beat], er: [0.08 * beat] }, armL: { a: 0.4, curl: 0.2 }, armR: { a: 1.0 + 0.1 * beat, curl: 0.4 } }) } }); return; }

    // B〜E: 1つの続いた画面。敵が迫る → くっついてふるえる → 顔を見合わせて「せーの…」→ 目つきが変わる → ならんで踏みこみ、大小2つのこぶしを同時に腹へ → 敵はまっすぐ奥の空へ → 自分たちで驚く → ほっとして、こぶしを合わせる。カメラだけが動く
    const SAY = 2050, GO = 2600, STEP = 2980, HIT = 3300, FLY = 3500, STAR = 4060, WOW = 4300, CALM = 4800, BUMP = 5300, FY = H * (wide ? 0.95 : 0.8), hit = t >= HIT, ms = t - HIT;
    const BX = cx + N * (wide ? 0.62 : 0.2), BY = FY - N * (wide ? 0.02 : 0.3), BH = N * (wide ? 1.12 : 0.92), RG = N * (wide ? 0.95 : 0.78), HH = N * (wide ? 0.52 : 0.46), PX = cx - N * (wide ? 0.62 : 0.2) /* くっついている所 */;
    const END = wide ? [1.5, 0.22, 0.95, 1.75, 1] : [2.15, 0.62, 0.95, 1.6, 1], HW = BH * Math.min(0.42, 0.5 * foe.r[2] / foe.r[3]) /* 敵の体の、半分の幅 */, tx = BX - HW * (wide ? 0.5 : 0.35), ty = BY - BH * (wide ? 0.66 : 0.44), [ox, oy] = fistAt(0, 0, RG, -1, END), GX1 = tx - ox - N * 0.03, HX1 = tx - N * (wide ? 0.36 : 0.16), ly = BY - BH * (wide ? 0.42 : 0.24) /* ハムのこぶしの高さ */;
    const on = t >= GO, pop = on ? back(seg(t, GO, GO + 140)) : 0, sepa = ez(seg(t, SAY, SAY + 260)), go = inn(seg(t, HIT - 150, HIT)), step = ez(seg(t, STEP, HIT)), calm = ez(seg(t, CALM, CALM + 260)), wow = t >= WOW && t < CALM, scare = t < GO ? 1 - 0.45 * sepa : 0, thud = [1060, 1360, 1660].map((q) => (t >= q ? 1 - seg(t, q, q + 190) : 0)), bump = Math.max(...thud), near = ez(seg(t, 900, 1060)) / 3 + ez(seg(t, 1200, 1360)) / 3 + ez(seg(t, 1500, 1660)) / 3;
    // カメラ
    const view = (x, foot, z) => [x, FY - (foot - 0.5) * H / z, z], CB = view(cx, wide ? 0.95 : 0.8, 1), CC = view(PX + N * (wide ? 0.34 : 0.12), wide ? 1.2 : 0.95, wide ? 1.42 : 1.3), CD = view(cx, wide ? 0.95 : 0.8, wide ? 1.04 : 0.88), CE = view(cx - N * (wide ? 0.24 : 0.04), wide ? 1.0 : 0.84, wide ? 1.22 : 0.96), mixC = (p, q, k) => p.map((v, i) => mix(v, q[i], k)), kc = ez(seg(t, SAY - 60, SAY + 340)), kd = ez(seg(t, STEP - 60, HIT - 60)), ke = ez(seg(t, STAR + 60, WOW + 60)), [ox0, oy0, z0] = mixC(mixC(mixC(CB, CC, kc), CD, kd), CE, ke), z = z0 * (1 + 0.05 * (on && t < STEP ? pop : 0));
    jolt(bump, 0.03); jolt(on && t < STEP ? 1 - seg(t, GO, GO + 200) : 0, 0.04);
    cover('d9Dusk', 1.35 + 0.3 * (z - 1), (cx - ox0) * 0.3, -H * 0.02); if (calm > 0) cover(A.bg, 1.35 + 0.3 * (z - 1), (cx - ox0) * 0.3, -H * 0.02, calm); if (hit) { P.quake(ms, 0.16); P.hush(ms, 0.4, '#240a3c', 150, 260); }
    if (on && t < HIT) { const w = pop * (1 - 0.5 * step); light('gO', W * 0.36, H * 0.5, N * 1.5, 0.6 * w); lines(0, 7, 0.55 * w, 2.2); }
    g.save(); g.translate(cx, H / 2); g.scale(z, z); g.translate(-ox0, -oy0);

    // 敵: 奥から、地ひびきを立てて迫る → おおいかぶさる → 腹に2発 → まっすぐ奥の空へ
    const fly = seg(t, FLY, STAR), fz = 1 - 0.94 * fly ** 0.8, SX = BX + N * (wide ? 0.12 : 0.12), SY = FY - N * (wide ? 1.0 : 1.55), eh = BH * mix(wide ? 0.34 : 0.4, 1, near), ex = mix(cx + N * (wide ? 1.05 : 0.3), BX, near) - N * 0.07 * (1 - go) * step, ey = mix(FY - N * (wide ? 0.42 : 0.75), BY, near) - eh * 0.07 * Math.abs(Math.sin(seg(t, 850, 1660) * Math.PI * 3)), roar = Math.sin(seg(t, 1700, 2050) * Math.PI);
    if (!noFoe || t < STAR) { if (fly < 0.2) K.shadow(ex, eh * 0.36, 0.5 * (1 - fly * 5), ey); }
    if (hit) { P.flare(tx + N * 0.05, ty, ms, { r: wide ? 1.3 : 0.9, s: 4 }); P.blow(tx + N * 0.1, mix(ty, ly, 0.4), FY, ms, { r: 0.9, n: 12, s: 71 }); }
    if (t < STAR && fly <= 0) limp(foe, ex, ey, eh * (1 + 0.05 * roar), { skin: hit ? 'hitO' : 'dark9', white: hit && ms < 36 ? 1 : 0, rot: hit ? 0.1 : -0.05 * roar - 0.08 * step, bend: hit ? 0.2 + 0.05 * Math.sin(ms / 22) : 0.04 * Math.sin(T / 200) - 0.1 * step, sx: hit ? P.squash(ms, 0.5)[1] : 1, sy: hit ? 1.03 : 1 });
    if (fly > 0 && fly < 1) { const q = 1 - (1 - fly) ** 1.5, x = mix(BX, SX, q), y = mix(BY - BH * 0.5, SY, q); for (let i = 0; i < 7; i++) K.needle(x, y, Math.atan2(BY - BH * 0.5 - y, BX - x) + (i - 3) * 0.07, eh * 0.3 * fz, N * (0.3 + 0.5 * rnd(i)) * (1 - q * 0.6), N * 0.05 * fz + 1, 0.8 * (1 - fly)); g.save(); g.translate(x, y); g.rotate(0.1 + 7 * fly); limp(foe, 0, eh * 0.5 * fz, eh * fz, { skin: 'hitO' }); g.restore(); }
    if (t >= STAR - 40 && t < STAR + 300) { K.sp('acts', 'x-glint', SX, SY, N * 0.5 * Math.sin(seg(t, STAR - 40, STAR + 300) * Math.PI), 0.4, 1); }

    // 2体
    const skin = calm > 0.5 ? 'im' : on ? 'warm' : 'cold', jump = scare * N * 0.03 * bump, sx = shiver(scare * (t < SAY ? 1.2 : 0.8)), hug = 1 - sepa;
    const gx = (t < CALM ? mix(PX, GX1, step) : mix(GX1, GX1 + N * 0.02, calm)) + sx, gy = FY - jump, rest = calm, bumpK = back(seg(t, BUMP - 160, BUMP));
    const wind = on ? pop : 0, back1 = [mix(0.2, wide ? 1.35 : 1.6, wind), mix(-1.25, 1.2, wind), mix(0.8, 0.9, wind), 1.25, 1], fistD = [0.62, 0.1, 1, 1.15, 1], [bx, by] = fistAt(GX1, FY, RG, -1, fistD, 0.4) /* 合わせるこぶし */, R0 = t < STEP ? (wind > 0 ? back1 : HUG) : back1.map((v, i) => (i < 4 ? mix(v, END[i], go) : 1)), R = calm > 0 ? R0.map((v, i) => (i < 4 ? mix(v, fistD[i], calm) : 1)) : R0;
    const holdL = [0.05, -0.75, 0.85, 1.15, 1], GP = { skin, face: calm > 0.3 ? 'smile' : wow ? 'oops' : on ? '' : 'scared', crouch: 0.75 * hug * (t < SAY ? 1 : hug) + 0.12 * Math.sin(step * Math.PI) + 0.4 * calm, nod: on ? (wow ? 0.35 : calm > 0 ? 0.35 : 0.1) : 0.6, look: on && t < WOW ? 0.45 : calm > 0 ? 0.6 : t < SAY ? 0.7 : mix(0.7, 0.85, sepa), rot: 0.07 * step * (1 - calm), L: t < SAY + 1 ? holdL : on ? [mix(0.3, 0.12, calm), mix(-1, 0, calm), mix(0.8, 1, calm), 1.15, calm > 0.5 ? 0 : 1] : HUG, R: t < SAY + 1 ? holdL : R };
    const st = beatQuestHamStartle(t - WOW), hx = t < SAY ? PX + sx : mix(mix(PX, PX + N * (wide ? 0.46 : 0.34), sepa), HX1, step) + sx + (bx + HH * 0.5 - HX1) * calm, hh = HH * mix(1, 1.12, sepa), leap = N * (wide ? 0.2 : 0.12) * Math.sin(go * Math.PI * 0.5) * (1 - ez(seg(t, FLY + 100, FLY + 300))), hy = FY + N * 0.05 - jump * 1.4 - leap - hh * st.up * (wow ? 1 : 0);
    K.shadow(gx, RG * 0.4, 0.45, FY); golem(gx, gy, RG, { ...GP, part: 'back' }); if (t < SAY) { /* だかれているハムは、腕の内がわ */ } else golem(gx, gy, RG, { ...GP, part: 'front' });
    K.shadow(hx, hh * 0.3, 0.4, FY + N * 0.05);
    const out1 = t >= HIT - 150 && calm < 0.4; if (out1) { const px = hx + hh * 0.06, py = hy - hh * 0.44, wx = tx + N * 0.02, wy = ly; punch(ha, px, py, mix(px + hh * 0.1, wx, go), mix(py, wy, go), hh * 0.24, N * mix(0.14, 0.32, go), { skin }); }
    hare(hx, hy, hh, { skin, look: calm > 0 ? '' : wow ? 'gasp' : on ? 'yell' : '', face: calm > 0.3 ? 'closed' : null, rot: 0.1 * step * (1 - calm), armL: { a: calm > 0 ? mix(0.3, 0.95, bumpK) : wow ? 0.6 : 0.3, curl: 0.3 }, armR: out1 ? { a: 0.25, z: 0.01 } : { a: calm > 0 ? 0.25 : on ? mix(0.35, 1.7, pop) : mix(0.35, 0.7, sepa), curl: 0.3 }, pose: t >= WOW && t < CALM ? st.pose : { head: [on ? 0 : -0.16 * sepa * (0.8 + 0.2 * Math.sin(T / 200))], el: [scare * 0.25 + 0.03 * Math.sin(T / 160)], er: [-scare * 0.25 - 0.03 * Math.sin(T / 160)] } });
    if (t < SAY) golem(gx, gy, RG, { ...GP, part: 'front' });
    if (hit && ms < 170) { const k = 1 - cl((ms - 90) / 80); pic('pwStar', tx, ty, N * 0.62, 0, { rot: 0.4, a: k }); pic('pwStarB', tx + N * 0.02, ly, N * 0.36, 0, { rot: -0.3, a: k }); } // 大きいこぶしに大きい星、小さいこぶしに小さい星
    if (hit && ms > 80) dirt(tx + N * 0.3, FY, 12, N * 1.0, seg(t, HIT + 80, HIT + 700), 30);
    if (t >= BUMP && t < BUMP + 200) pic('pwStar', bx + N * 0.05, by, N * 0.26, 0, { a: 1 - seg(t, BUMP + 60, BUMP + 200) });
    g.restore();
    const word = (s2, t0, x, y, size, c) => K.mark(s2, W * x, H * y, M * size, { c, rot: -0.06, z: back(seg(t, t0, t0 + 130)) });
    if (t > 950 && t < SAY) word('ぶるぶる', 950, wide ? 0.13 : 0.25, wide ? 0.16 : 0.3, wide ? 0.16 : 0.11, '#cfe4ff'); else if (t > SAY + 80 && !on) word('せーの…', SAY + 80, wide ? 0.13 : 0.3, wide ? 0.16 : 0.13, wide ? 0.18 : 0.13, '#ffffff'); else if (on && t < HIT - 160) word('せーのっ!!', GO, wide ? 0.145 : 0.38, wide ? 0.15 : 0.11, wide ? 0.19 : 0.13, '#ffe04d'); else if (wow) word('!?', WOW, wide ? 0.62 : 0.4, wide ? 0.2 : 0.32, wide ? 0.24 : 0.15, '#ffe04d'); else if (t >= CALM + 120 && t < BUMP) word('ほっ', CALM + 120, wide ? 0.68 : 0.72, wide ? 0.3 : 0.42, wide ? 0.18 : 0.13, '#ffffff'); else if (t >= BUMP) word('こつん', BUMP, wide ? 0.68 : 0.72, wide ? 0.3 : 0.42, wide ? 0.18 : 0.13, '#ffffff');
  },
});
