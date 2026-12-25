// ── 合体技の場面 d13(ミーア + ドリーミィ) ──
// 話は1つ: ドリーミィが、針と糸で雲のスカートをぬって、ミーアに着せる。2体は、おそろい
// 衣装(スカート・足のふわふわ)と針は、描き足さずに、ドリーミィの立ち絵から切り取る(染めた子なら、衣装も染めた色になる)
const BEAT_QUEST_D13_CUT = Object.freeze({ // 名前: [左, 上, 幅, 高さ, 切り取る形(ドリーミィの rig の座標。立ち絵の輪郭の線にそわせる)]
  skirt: [252, 410, 424, 232, 'M394 446C398 436 408 430 420 429L432 430C436 414 452 416 462 417C490 412 510 424 518 436C524 430 536 427 541 428C562 431 585 442 600 460C612 468 624 476 630 484C640 495 643 508 642 516C652 512 664 516 664 530C664 538 658 544 652 547C662 554 672 572 673 590C673 600 671 604 670 606C674 616 668 630 655 636C640 642 605 640 590 628C570 626 548 620 535 604C515 604 500 600 492 592C486 586 484 582 484 580C460 586 432 580 419 562L395 558C386 580 362 596 322 595C292 594 262 582 255 556C252 530 270 500 320 489C324 466 340 450 365 443C376 441 388 443 394 446Z'],
  puffL: [368, 749, 114, 120, 'M381 781C377 765 380 752 389 751C400 752 408 764 413 773C418 762 432 760 440 764C452 770 457 780 459 785C463 780 470 782 473 790C477 798 476 808 473 815C478 816 480 819 480 822C481 836 480 846 478 854C470 860 460 853 452 858C446 862 444 864 442 867C428 866 412 858 402 846C388 838 376 822 371 808C368 795 370 786 381 781Z'],
  puffR: [479, 748, 112, 120, 'M481 822C484 816 488 817 487 815C482 803 482 788 492 786C496 786 498 788 499 790C503 770 518 761 530 762C538 764 543 770 544 773C548 760 555 749 562 750C571 752 574 766 572 779C580 776 588 788 588 800C587 820 578 834 565 846C556 858 545 862 535 866C525 864 515 856 505 855C498 854 490 856 484 858C482 846 481 834 481 822Z'],
  pin: [630, 60, 84, 52, 'M634 106L632 101L675 86C672 72 680 64 690 65C702 66 708 78 704 88C698 98 684 98 678 91Z'] });
const beatQuestD13Cut = (X, o, skin, k) => { const box = X.turned || (X.turned = new Map()), id = `Dreamy:${skin}:cut`; let m = box.get(id); if (!m) box.set(id, m = {}); if (m[k]) return m[k]; const [a, b, w, h, d] = BEAT_QUEST_D13_CUT[k], B = BEAT_QUEST_RIG_DREAMY.box, im = X.skin(o, skin), q = B[2] / o.r[2], v = B[3] / o.r[3], cv = document.createElement('canvas'), z = 1.2, p = new Path2D(d); cv.width = Math.round(w * z); cv.height = Math.round(h * z); const x = cv.getContext('2d'); x.scale(z, z); x.translate(-a, -b); x.save(); x.clip(p); x.drawImage(im, B[0] - o.r[0] * q, B[1] - o.r[1] * v, (o.im.naturalWidth || o.im.width) * q, (o.im.naturalHeight || o.im.height) * v); x.restore(); if (k !== 'pin') { x.strokeStyle = 'rgba(176,128,170,.6)'; x.lineWidth = 2; x.stroke(p); } return (m[k] = cv); };
// 着せるスカート: 切り取った雲は右下がりなので、水平に起こして、左右を返した物と重ねる(下の段と上の段)。まん中を軸に、左右の形がそろう
const BEAT_QUEST_D13_DRESS = [520, 330];
const beatQuestD13Dress = (X, o, skin) => { const c = beatQuestD13Cut(X, o, skin, 'skirt'), box = X.turned.get(`Dreamy:${skin}:cut`); if (box.dress) return box.dress; const [w, h] = BEAT_QUEST_D13_DRESS, z = 1.2, cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = w * z; cv.height = h * z; for (const [f, y, q, a] of [[-1, 205, 1.02, 0], [1, 205, 1.02, 0.12], [1, 118, 0.8, 0], [-1, 112, 0.74, 0]]) { x.setTransform(z, 0, 0, z, w / 2 * z, y * z); x.scale(f, 1); x.rotate(-0.16); x.drawImage(c, -212 * q, -116 * q, 424 * q, 232 * q); if (a) { /* 下の段は、少しかげらせる */ x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(120,90,170,${a})`; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over'; } } return (box.dress = cv); };
const BEAT_QUEST_SCENE_D13 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 5, 6, 'N', [0, 5700]], again: [0, 5700], key: [3080, 4700], hits: [4080],
  stage: {
    sheets: ['fire'], rigs: { Mia: BEAT_QUEST_RIG_MIA, Dreamy: BEAT_QUEST_RIG_DREAMY },
    tex: beatQuestCutTex(['M', 'I']).concat('d13Field'), team: [['im', 'day'], ['im', 'day']], foe: [],
    lit: { day: ['#fff4f4', '#fffbe8', 9, -6] },
    warm: (X, A) => Object.keys(BEAT_QUEST_D13_CUT).map((k) => () => beatQuestD13Cut(X, A.team[1].art, 'day', k)).concat(() => beatQuestD13Dress(X, A.team[1].art, 'day')),
    make: (Q) => ({ // 夜明けの野: 藤色の空と、もも色の地平
      d13Field: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.7, Q.bg.naturalHeight * 0.7, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#b8b0ff'], [0.3, '#ffdcf4'], [0.5, '#fffaf4'], [0.62, '#d8f0dc'], [1, '#8cbcac']]); x.fillRect(0, 0, w, h); }) : null), ...beatQuestCutArt(Q, ['M', 'I']) }),
  },
  num: () => [0.5, -2],
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [1000, 'mb-p-tense', -9], [1150, 'k-whip-1', -10], [1390, 'k-whip-1', -10], [1630, 'k-whip-1', -10], [2060, 'k-gust-2', -4], [2420, 'mb-p-boing', 0], [2640, 'mb-p-boing', -5], [2780, 'mb-p-boing', -5], [3080, 'k-gust-1', -3], [3700, 'k-gust-2', -4], [4080, 'mb-p-glint', 0], [4084, 'crit-ring', -3]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, X, A, cx, pic, light } = K, C = beatQuestCutKit(K, t, ['M', 'I']), { M, ez, jolt, cover, lines, shine } = C, [mi, dr] = cap.map((q) => q.art), miaOf = beatQuestMiaKit(K), dreamyOf = beatQuestDreamyKit(K), N = wide ? M * 1.3 : Math.min(M, H * 0.484);
    const cut = (k) => (k === 'dress' ? beatQuestD13Dress(X, dr, 'day') : beatQuestD13Cut(X, dr, 'day', k)), cloth = (k, x, y, w, o = {}) => pic(cut(k), x, y, w, 0, o);
    // ミーアと、着せた衣装。on … [スカート, 左足, 右足] の着た度合い(0 … まだ・1 … 着た。はずみで1を少し超える)
    const mia = (x, foot, h, { on = [0, 0, 0], sx = 1, rot = 0, flare = 0, ...o } = {}) => { const r = miaOf(mi, x, foot, h, { skin: 'day', sx, rot, ...o }); if (!dr) return r; const z = h / 972; g.save(); g.translate(x, foot); g.rotate(rot); g.scale(z * sx, z); g.translate(-512, -979); for (const [k, i, px, py, w] of [['puffL', 1, 446, 824, 124], ['puffR', 2, 578, 824, 124], ['dress', 0, 512, 584, 412]]) if (on[i] > 0.02) cloth(k, px, py, w * on[i] * (k === 'dress' ? 1 + flare : 1)); g.restore(); return r; };
    const dreamy = (x, foot, h, o = {}) => dreamyOf(dr, x, foot, h, { skin: 'day', ...o });
    // 針(まち針)と糸。(x, y) … 針の先 / an … 向き
    const needleAt = (x, y, l, an) => { g.save(); g.translate(x, y); g.rotate(an); cloth('pin', l * 0.5, 0, l, { rot: 0.45 }); g.restore(); }, thread = (pts, w = 0.008) => { g.save(); g.lineCap = g.lineJoin = 'round'; for (const [c, k] of [['#b03468', 1.9], ['#ff8cb8', 1]]) { g.strokeStyle = c; g.lineWidth = N * w * k; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); } g.restore(); };
    const curve = (a, c, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [a[0] * v * v + 2 * c[0] * u * v + b[0] * u * u, a[1] * v * v + 2 * c[1] * u * v + b[1] * u * u]; });

    if (t < 850) { C.open({ // A 開き
      up: { at: [0.44, 0.26], h: 1.9, draw: ({ x, y, h, beat }) => miaOf(mi, x, y + h * 0.72, h, { skin: 'day', L: 0.5 + 0.1 * beat, R: 0.5 + 0.1 * beat, wing: 0.3 * beat, sing: 0.5 * beat }) },
      dn: { at: [0.55, 0.77], h: 1.75, draw: ({ x, y, h, beat }) => { dreamy(x, y + h * 0.72, h, { L: 0.3, R: 0.6 + 0.1 * beat, beads: 0.05 * Math.sin(t / 60), head: [0.04 * beat, 0, 0] }); } } }); return; }

    if (t < 2000) { // B ちくちく: ドリーミィが、手元に持った1枚の雲のスカートをぬう(自分の服と重ねず、横へ離して持つ)
      const p = seg(t, 900, 1900), n = 6, u = p * n, i0 = Math.min(n - 1, Math.floor(u)), f = u - i0, h = N * (wide ? 1.12 : 1.36), dx = cx - N * (wide ? 0.3 : 0.13), y0 = H * (wide ? 0.55 : 0.55) + h * 0.5, sw = N * (wide ? 0.62 : 0.56), sx = cx + N * (wide ? 0.24 : 0.19), sy = y0 - h * (wide ? 0.42 : 0.41), z = 1.02 + 0.06 * p; K.fill('#062a5c'); pic('fxPanI', cx, H * 0.4, C.D2(), C.D2()); g.save(); g.translate(cx, sy); g.scale(z, z); g.translate(-cx, -sy);
      dreamy(dx, y0, h, { L: 0.18, R: 0.62 + 0.08 * Math.sin(f * 6.283), beads: 0.03 * Math.sin(t / 130), head: [0.08 + 0.04 * Math.sin(t / 240), 6, 8], shut: 0.35 });
      if (!C.lite) { g.save(); g.globalAlpha *= 0.4; g.filter = 'brightness(0) blur(6px)'; cloth('dress', sx + N * 0.02, sy + N * 0.045, sw * 1.02, { rot: 0.08 }); g.restore(); } cloth('dress', sx, sy, sw, { rot: 0.08 + 0.02 * Math.sin(t / 200) }); const at = (i) => [sx - sw * 0.33 + sw * 0.52 * i / n, sy + sw * 0.1 + sw * 0.05 * Math.sin(i / n * Math.PI) + sw * 0.04 * i / n], q = at(i0 + f), lift = Math.sin(f * Math.PI), tip = [q[0], q[1] - N * 0.13 * lift];
      // ぬい目: ドリーミィのぬい目と同じ、ばってん
      g.save(); g.lineCap = 'round'; for (let i = 0; i < i0 + (f > 0.6 ? 1 : 0); i++) { const [a, b] = at(i + 0.5), r = N * 0.024; for (const [c, w] of [['#ffffff', 0.02], ['#ff5c9c', 0.012]]) { g.strokeStyle = c; g.lineWidth = N * w; g.beginPath(); g.moveTo(a - r, b - r); g.lineTo(a + r, b + r); g.moveTo(a + r, b - r); g.lineTo(a - r, b + r); g.stroke(); } } g.restore();
      const last = at(Math.max(0, i0)); if (p < 1) { thread(curve(last, [(last[0] + tip[0]) / 2 - N * 0.1, tip[1] - N * 0.12], [tip[0] + N * 0.12, tip[1] - N * 0.14])); needleAt(tip[0], tip[1], N * 0.22, -0.85); } g.restore();
      K.mark('ちくちく', W * (wide ? 0.2 : 0.32), H * (wide ? 0.2 : 0.13), M * 0.14, { c: '#ffffff', rot: -0.08 + 0.02 * Math.sin(t / 60), z: back(seg(t, 930, 1060)) }); if (t < 910) K.fill('#ffffff', 0.7 * (1 - seg(t, 850, 910))); return; }

    const GY = H * (wide ? 0.95 : 0.85);
    if (t < 3080) { // C 着せる: 糸に引かれて、スカートがミーアの腰へ
      const fly = ez(seg(t, 2060, 2420)), got = t >= 2420, skirt = got ? 1 + 0.22 * Math.sin(seg(t, 2420, 2640) * Math.PI) : 0, pf = [2640, 2780].map((v) => (t < v ? 0 : 1 + 0.3 * Math.sin(seg(t, v, v + 160) * Math.PI))), kick = got ? 1 - seg(t, 2420, 2620) : 0, mh = N * (wide ? 1.12 : 1.42), dh = N * (wide ? 0.95 : 1.02), mx = cx + N * (wide ? 0.42 : 0.2), dx = cx - N * (wide ? 0.42 : 0.24), hop = Math.sin(seg(t, 2420, 2640) * Math.PI) * N * 0.05; jolt(kick, 0.03); cover('d13Field', 1.35, 0, -H * 0.03); K.shadow(mx, mh * 0.18, 0.35, GY); K.shadow(dx, dh * 0.3, 0.35, GY + N * 0.05);
      const arms = got ? 2.25 : 0.35 + 0.1 * Math.sin(t / 90), wx = mx, wy = GY - mh * 0.417 - hop, hand = [dx + dh * 0.23, GY - dh * 0.5]; mia(mx, GY - hop, mh, { on: [skirt, ...pf], L: arms, R: arms, wing: got ? 0.35 : 0.05, sing: got ? 0.8 : 0.2, head: [got ? 0 : 0.05, 0, got ? 0 : 6] });
      if (got) { pic('fxBurstM', wx, wy, N * 0.9 * (1 + 0.4 * (1 - kick)), 0, { a: kick, rot: t / 300, op: 'lighter' }); for (let i = 0; i < 2; i++) { const k = seg(t, [2640, 2780][i], [2640, 2780][i] + 200); if (k > 0 && k < 1) shine(mx + (i ? 1 : -1) * mh * 0.068, GY - mh * 0.16, 9, 0.08, 0.3, 1 - k, 0.03); } }
      const d = dreamy(dx, GY + N * 0.05, dh, { L: 0.2, R: mix(0.3, 0.95, fly) - 0.25 * seg(t, 2420, 2560), beads: 0.05 * Math.sin(t / 80), head: [0.07 * fly, 0, 0] }), hd = d ? d.R : hand;
      if (!got) { const at = (v) => { const w = 1 - v, p0 = [dx + dh * 0.34, GY - dh * 0.42], p1 = [cx + N * 0.12, GY - mh * 0.74]; return [p0[0] * w * w + 2 * p1[0] * v * w + wx * v * v, p0[1] * w * w + 2 * p1[1] * v * w + wy * v * v]; }, [sx0, sy0] = at(fly); thread(curve(hd, [(hd[0] + sx0) / 2, Math.min(hd[1], sy0) - N * 0.15], [sx0, sy0])); cloth('dress', sx0, sy0, mh * 400 / 972 * mix(0.55, 1, fly), { rot: 0.5 * Math.sin(fly * 3.14) }); }
      needleAt(hd[0], hd[1], N * 0.2, -1.1); if (got) K.mark('ぽんっ!', W * (wide ? 0.44 : 0.32), H * (wide ? 0.2 : 0.13), M * 0.16, { c: '#ffffff', rot: -0.08, z: back(seg(t, 2420, 2540)) }); if (t < 2050) K.fill('#ffffff', 0.5 * (1 - seg(t, 2000, 2050))); return; }

    if (t < 3800) { // D くるり: ミーアが1回まわって、よろこぶ
      const p = seg(t, 3120, 3640), s = Math.cos(ez(p) * 6.283), h = N * (wide ? 1.2 : 1.75), y = H * (wide ? 0.98 : 0.95), up = Math.sin(p * Math.PI), end = back(seg(t, 3600, 3740)); K.fill('#5c0a38'); pic('fxPanM', cx, y - h * 0.5, C.D2() * 1.05, C.D2() * 1.05); lines(-Math.PI / 2, 5, 0.5, 1.2); shine(cx, y - h * 0.5, 12, 0.6, 1.5, 0.35, 0.05); K.shadow(cx, h * 0.18, 0.35, y);
      mia(cx, y - N * 0.06 * up, h, { on: [1, 1, 1], sx: Math.sign(s || 1) * Math.max(0.3, Math.abs(s)), flare: 0.22 * up, L: 0.5 + 0.7 * up + 0.5 * end, R: 0.5 + 0.7 * up + 0.5 * end, wing: 0.3 * up + 0.3 * end, legL: 0.05 * up, sing: 0.7, shut: end > 0.3 ? 0.9 : 0 }); if (t < 3130) K.fill('#ffffff', 0.6 * (1 - seg(t, 3080, 3130))); return; }

    if (t < 4700) { // E おそろい!: 2体で同じ形に決める
      const e = seg(t, 4080, 4700), pre = ez(seg(t, 3800, 4060)), on = t >= 4080, kick = on ? 1 - seg(t, 4080, 4300) : 0, z = 1 + 0.08 * kick, mh = N * (wide ? 1.2 : 1.42), dh = N * (wide ? 1.0 : 1.0), y = H * (wide ? 0.97 : 0.88), a = mix(0.3, 2.3, pre) + 0.1 * kick, far = N * (wide ? 0.42 : 0.18) + N * 0.5 * (1 - pre); jolt(kick, 0.06); C.faces({ cut: cx, fy: H * 0.45 }); if (on) shine(cx, y - mh * 0.55, 20, 0.3 + 0.5 * e, 1.8, 1 - 0.7 * e, 0.07);
      g.save(); g.translate(cx, y); g.scale(z, z); g.translate(-cx, -y); K.shadow(cx + far, mh * 0.18, 0.4, y); K.shadow(cx - far, dh * 0.3, 0.4, y); mia(cx + far, y, mh, { on: [1, 1, 1], L: a, R: a, wing: 0.5 * pre, sing: on ? 1 : 0.3, rot: 0.04 * pre, head: [0.06 * pre, 0, 0] }); dreamy(cx - far, y + N * 0.02, dh, { L: Math.min(1.2, a), R: Math.min(1.2, a), rot: -0.04 * pre, beads: 0.08 * kick, head: [-0.06 * pre, 0, 0] }); g.restore();
      if (on) K.mark('おそろい!', cx * (wide ? 0.92 : 0.76), H * (wide ? 0.16 : 0.14), M * 0.155, { c: '#ffffff', rot: -0.05, z: back(seg(t, 4080, 4200)) }); if (on && t < 4140) K.fill('#ffffff', 0.4); return; }

    // F 結び: ねむってしまったドリーミィを、ミーアが翼でささえる
    const y = H * (wide ? 0.95 : 0.84), doze = ez(seg(t, 4850, 5250)), br = Math.sin(T / 420), mh = N * (wide ? 1.15 : 1.38), dh = N * (wide ? 1.0 : 1.12), mx = cx + N * (wide ? 0.24 : 0.2), dx = cx - N * (wide ? 0.3 : 0.24); cover(A.bg, 1.45, 0, -H * 0.07); K.shadow(mx, mh * 0.18, 0.4, y); K.shadow(dx, dh * 0.3, 0.4, y + N * 0.03);
    mia(mx, y, mh, { on: [1, 1, 1], L: 0.25 * doze, R: 0.05 * br, wing: 0.12 + 0.1 * doze + 0.03 * br, wingX: 1, head: [-0.1 * doze, 0, 0], sing: 0.25 + 0.15 * br }); dreamy(dx, y + N * 0.03, dh, { rot: 0.13 * doze, L: 0.05, R: 0.08, head: [0.16 * doze + 0.02 * br, 0, 6 * doze], shut: doze, beads: 0.03 * br });
    if (doze > 0.6) K.mark('すぅ…', W * (wide ? 0.26 : 0.2), y - dh * 1.08, M * 0.1, { c: '#ffffff', rot: -0.1, z: back(cl((doze - 0.6) / 0.4)) }); if (t < 4780) K.fill('#ffffff', 0.8 * (1 - seg(t, 4700, 4780)));
  },
});
