// ── 合体技の場面 d07(スエゾー + ハム) ──
// 話は1つ: 逃げるふりをして、追ってきた敵に、振り向きざまの一発。オチ … スエゾーは、本当に逃げていた
const BEAT_QUEST_D07_FACES = Object.freeze(['side', 'grit', 'yell', 'gasp']);
// 走り去るスエゾーの横向き: 立ち絵の目と口を、その子の体の色(染めた子は染めた色)のまるみで埋め、目だけを行く先のはしへ細く寄せて、1度だけ焼く
const beatQuestD07Side = (X, o, skin, tone) => {
  const box = X.turned || (X.turned = new Map()), id = `Suezo:${skin}:side`; if (box.has(id)) return box.get(id);
  const im = X.skin(o, skin), u = im.width ? im.width / (o.im.naturalWidth || o.im.width) : 1, B = BEAT_QUEST_RIG_SUEZO.box, z = 400 / B[3], cv = document.createElement('canvas'), c = (k, m = k) => beatQuestSuezoRgb(tone.skin, k, m); cv.width = Math.round(B[2] * z); cv.height = 400;
  const x = cv.getContext('2d'); x.drawImage(im, ...o.r.map((v) => v * u), 0, 0, cv.width, 400); x.scale(z, z); x.translate(-B[0], -B[1]); x.globalCompositeOperation = 'source-atop'; x.filter = 'blur(5px)';
  const q = x.createRadialGradient(440, 380, 20, 500, 470, 290); q.addColorStop(0, c(1.05)); q.addColorStop(0.5, c(1, 0.96)); q.addColorStop(1, beatQuestSuezoRgb(tone.dark)); x.fillStyle = q; x.beginPath(); x.ellipse(512, 480, 252, 236, 0, 0, 7); x.fill(); x.filter = 'none';
  x.translate(722, 6); x.scale(0.46, 1); x.translate(-513, 0); const eye = new Path2D(BEAT_QUEST_SUEZO_EYE); x.clip(eye); x.drawImage(im, ...o.r.map((v) => v * u), ...B); x.lineWidth = 14; x.strokeStyle = beatQuestSuezoRgb(tone.dark, 0.5, 0.36); x.stroke(eye); box.set(id, cv); return cv;
};
const BEAT_QUEST_SCENE_D07 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 'N', [0, 4300], [4300, 5000, 5], [5000, 5600, 6]], again: [0, 4300], key: [2550, 3650], hits: [2960],
  stage: {
    sheets: ['fire', ...beatQuestPowerSheets(['Y'], ['hit'])], rigs: { Suezo: BEAT_QUEST_RIG_SUEZO, Ham: BEAT_QUEST_HAM_RIG },
    tex: beatQuestCutTex(['Y', 'O']).concat('d7Dust0', 'd7Dust1', ...beatQuestPowerTex(['Y'], ['hit'])), team: [['im', 'day'], ['im', 'day', 'warm']], foe: ['im', 'mid', 'hitO'],
    lit: { day: ['#fff4e4', '#fffbe0', 11, -7], warm: ['#ffdcc0', '#ffb050', -11, -5], mid: ['#f0dcd0', '#fff0c8', 10, -6], hitO: ['#ff9c70', '#ffe8b0', 13, -2] },
    warm: (X, A) => [...BEAT_QUEST_D07_FACES.map((k) => () => beatQuestD10Face(X, A.team[1].art, 1, 'warm', k)), () => beatQuestHamKit({ X, A, mix: (a, b, p) => a + (b - a) * p }).taper(A.team[1].art, 'warm', 1)],
    make: (Q) => ({ d7Dust0: () => Q.puff(90, ['#b08a5e', '#dcbd90', '#fdf0d6']), d7Dust1: () => Q.puff(41, ['#b08a5e', '#dcbd90', '#fdf0d6']), ...beatQuestPowerCut(Q, ['Y']), ...beatQuestCutArt(Q, ['Y', 'O'], { sky: ['#2c94c0', '#8cd4e0', '#fff0b8', '#e8b468', '#8a5428'], sun: ['#041c30', '#1c4048', '#c89040', '#604018', '#000000'], soil: { base: ['#b8844000', '#a8743c', '#7c5028', '#4a2c14'], line: ['#ffe0a0', '#d8a45c', '#946434', '#5c381c', '#fff0c8'], near: ['#4c6c2c', '#3a5420', '#7c9c44', '#56762e'] } }) }), // d7Dust … 道の色の土ぼこり
  },
  num: (t, wide) => (t < 3650 ? [wide ? 0.86 : 0.5, wide ? 0.18 : 0.14, 1] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [850, 'k-gust-2', -2], [900, 'k-foot-1', -3], [1030, 'k-foot-2', -4], [1160, 'k-foot-1', -3], [1290, 'k-foot-2', -4], [1420, 'k-foot-1', -3], [1550, 'k-foot-2', -4], [1680, 'k-foot-1', -3], [1810, 'k-foot-2', -4], [2000, 'mb-p-stomp', -3], [2080, 'k-whip-1', -2], [2560, 'mb-p-glint', -4], [2880, 'k-gust-1', 1], [2960, 'k-fist-2', 3], [2962, 'low-3', 1], [2966, 'k-palm-1', 1], [3060, 'k-gust-1', 0], [3700, 'k-foot-1', -9], [3850, 'k-foot-2', -9], [4000, 'k-foot-1', -10], [4150, 'k-foot-2', -10]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, X, A, cx, pic, light, limp } = K, C = beatQuestCutKit(K, t, ['Y', 'O']), { M, ez, jolt, noFoe, cover, lines, shine, dirt } = C, { ham, punch } = beatQuestHamKit(K), { suezo, tone } = beatQuestSuezoKit(K), [su, ha] = cap.map((q) => q.art), foe = A.foe, P = beatQuestPowerKit(K), big = wide ? 1.38 : 1; // big … 横では、走る3体を大きく
    const hare = (x, y, h, { look = '', skin = 'warm', pose = {}, ...o } = {}) => ham(ha, x, y, h, { skin, swap: look ? beatQuestD10Face(X, ha, 1, skin, look) : null, pose, ...o });
    const dusts = (x, y, s) => { for (let i = 0; i < 6; i++) { const v = (rnd(i + s) + t / 300) % 1; pic(`d7Dust${i % 2}`, x - M * (0.08 + 0.6 * v), y - M * 0.14 * v * rnd(i * 3 + s), M * (0.1 + 0.2 * v), 0, { a: 0.85 * (1 - v), rot: i + v * 2 }); } };
    // 走る体のはずみ。n … 歩の速さ
    const step = (n, o = 0) => Math.abs(Math.sin(t / n + o)), sweat = (x, y, h, s = 1) => { for (let i = 0; i < 3; i++) { const v = (i / 3 + t / 320) % 1; g.save(); g.translate(x - s * h * (0.1 + 0.42 * v), y - h * (0.12 * i + 0.16 * Math.sin(v * 3))); g.rotate(s * (1.1 - v)); g.globalAlpha *= 1 - v; g.fillStyle = '#9ce4ff'; g.beginPath(); g.moveTo(0, -h * 0.07); g.quadraticCurveTo(h * 0.05, h * 0.02, 0, h * 0.035); g.quadraticCurveTo(-h * 0.05, h * 0.02, 0, -h * 0.07); g.fill(); g.restore(); } };

    if (t < 850) { C.open({ // A 開き: ひや汗のスエゾーと、にやりのハム
      up: { at: [0.42, 0.28], h: 1.15, draw: ({ x, y, h, beat }) => { suezo(su, x, y + h * 0.62, h, { skin: 'day', look: [0.5 * Math.sin(t / 90), 0.1], iris: 0.72, sx: 1 + 0.03 * beat, rot: 0.02 * Math.sin(t / 24) }); sweat(x + h * 0.36, y - h * 0.1, h * 0.8, -1); } },
      dn: { at: [0.55, 0.8], h: 1.7, draw: ({ x, y, h, beat }) => hare(x, y + h * 0.62, h, { look: 'side', rot: -0.04, pose: { head: [0.03 * beat] }, armL: { a: 0.4, curl: 0.2 }, armR: { a: 0.5, curl: 0.2 } }) } }); return; }

    const foeRun = (x, y, h, o = {}) => limp(foe, x, y - step(62) * h * 0.09, h, { skin: 'mid', bend: 0.14 + 0.05 * Math.sin(t / 62), rot: 0.1, ...o });
    const GY = H * (wide ? 0.9 : 0.8);
    if (t < 2000) { // B 2体で逃げる。後ろから敵がせまる
      const p = seg(t, 850, 2000), near = ez(p), fh = M * mix(0.56, 0.74, near) * big, fx = W * mix(wide ? 0.04 : -0.08, wide ? 0.24 : 0.27, near), hx = W * (wide ? 0.55 : 0.58), sx = W * (wide ? 0.82 : 0.82); jolt(1, 0.004); C.rush({ t0: 850, gy: GY, draw: () => {
        dusts( fx, GY, 3); if (!noFoe) { K.shadow(fx, fh * 0.3, 0.4, GY); foeRun(fx, GY, fh); }
        K.shadow(sx, M * 0.16, 0.4, GY - M * 0.04); dusts( sx, GY - M * 0.02, 9); const sh = M * 0.42 * big; suezo(su, sx, GY - M * 0.04 - step(46) * M * 0.08, sh, { skin: 'day', look: [-0.75, 0], iris: 0.7, rot: 0.16 + 0.06 * Math.sin(t / 46), sx: 1 - 0.05 * step(46), open: 0.5 }); sweat(sx - sh * 0.2, GY - sh * 0.8, sh);
        K.shadow(hx, M * 0.2, 0.4, GY + M * 0.04); dusts( hx, GY + M * 0.06, 17); const u = Math.sin(t / 58), hh = M * 0.72 * big; hare(hx, GY + M * 0.05 - step(58) * M * 0.07, hh, { look: 'side', flip: true, rot: 0.13, pose: { hl: [0.55 * u], fl: [0.4 * u], hr: [-0.55 * u], fr: [-0.4 * u], el: [0.35 + 0.1 * u], er: [0.35 - 0.1 * u] }, armL: { a: 0.35 + 0.35 * u, curl: 0.3 }, armR: { a: 0.35 - 0.35 * u, curl: 0.3 } }); } }); return; }

    if (t < 2550) { // C まわれ右: ハムだけが止まって、振り向く。スエゾーは、そのまま行ってしまう
      const turn = ez(seg(t, 2040, 2200)), s = Math.cos(turn * Math.PI), wind = back(seg(t, 2200, 2360)), fx = W * mix(wide ? 0.24 : 0.27, wide ? 0.32 : 0.31, seg(t, 2000, 2550)), fh = M * 0.78 * (wide ? 1.32 : 1), hx = W * (wide ? 0.68 : 0.67), hh = M * 0.92 * (wide ? 1.22 : 1), sq = Math.sin(seg(t, 2000, 2120) * Math.PI) * 0.12, z = 1 + 0.06 * seg(t, 2000, 2550); cover('bgRush', 1.25, 0, -H * 0.02); pic('turf', cx, GY + H * 0.09, W * 2.2, H * 0.36); jolt(1 - seg(t, 2000, 2160), 0.04);
      g.save(); g.translate(cx, GY); g.scale(z, z); g.translate(-cx, -GY); { const q = out(seg(t, 2000, 2550)), sx = W * mix(wide ? 0.84 : 0.9, 1.25, q), sh = M * 0.42 * big; dusts( sx, GY - M * 0.2, 9); suezo(su, sx, GY - M * 0.2 - step(46) * M * 0.08, sh, { skin: 'day', look: [0.8, 0], iris: 0.7, rot: 0.2, open: 0.5 }); }
      if (!noFoe) { K.shadow(fx, fh * 0.3, 0.4, GY); foeRun(fx, GY, fh, { rot: mix(0.1, -0.03, wind), bend: mix(0.14, -0.06, wind) }); if (wind > 0) K.mark('!?', fx + fh * (wide ? 0.42 : 0.16), GY - fh * (wide ? 0.98 : 1.12), M * (wide ? 0.24 : 0.18), { c: '#ffe04d', z: wind }); }
      K.shadow(hx, hh * 0.28, 0.45, GY + M * 0.03); for (let i = 0; i < 7; i++) { const v = seg(t, 2000 + i * 12, 2420); pic(`d7Dust${i % 2}`, hx + M * (0.05 + 0.4 * v * rnd(i * 3)), GY - M * 0.12 * v * rnd(i), M * (0.12 + 0.2 * v), 0, { a: 0.9 * (1 - v), rot: i + v * 2 }); }
      if (wind > 0) pic('fxRingO', hx + hh * 0.42, GY - hh * 0.42, M * 0.7 * wind, 0, { rot: t / 160, a: wind, op: 'lighter' }); hare(hx, GY + M * 0.04, hh, { look: s < 0 && wind > 0.3 ? 'grit' : 'side', flip: s > 0, sx: Math.max(0.12, Math.abs(s)) * (1 + sq), sy: 1 - sq, rot: 0.1 * wind, pose: { el: [0.2 * wind], er: [0.25 * wind], hl: [0.2 * wind], hr: [-0.25 * wind] }, armL: { a: 0.6 * wind, curl: 0.2 }, armR: { a: mix(0.3, 1.15, wind), curl: 0.5 * wind, z: 1 + 0.35 * wind } }); g.restore(); return; }

    // 走る道。C・D・E は同じ場所(地を替えない)
    const road = (z = 1.25, dx = 0) => { cover('bgRush', z, dx, -H * 0.02); pic('turf', cx + dx, GY + H * 0.09 * z / 1.25, W * 2.2, H * 0.36 * z / 1.25); };
    // 遠くへ逃げていくスエゾー(右の奥)。C で画面の外へ出たあとも、小さく見えつづける
    const away = (p, x0 = 0.9, x1 = 0.97) => { const sh = M * mix(0.3, 0.16, p), x = W * mix(x0, x1, p), y = GY - M * mix(wide ? 0.3 : 1.05, wide ? 0.42 : 1.15, p); dusts(x, y, 9); pic(beatQuestD07Side(X, su, 'im', tone(su, 'im')), x, y - sh * 0.5 - step(46) * sh * 0.2, sh * 527 / 685, sh, { rot: 0.14 }); };

    if (t < 2860) { // D 静けさ: 敵が追ってくる前で、ハムがにやり
      const p = ez(seg(t, 2550, 2700)), z = mix(1.06, wide ? 1.7 : 1.5, p) + 0.06 * seg(t, 2700, 2860), hx = W * (wide ? 0.68 : 0.67), hh = M * 0.92 * (wide ? 1.22 : 1), px = hx, py = GY - hh * 0.62, sx = mix(hx, W * (wide ? 0.66 : 0.58), p), sy = mix(py, H * (wide ? 0.55 : 0.48), p), fh = M * 0.78 * (wide ? 1.32 : 1), fx = W * mix(wide ? 0.32 : 0.31, wide ? 0.42 : 0.4, seg(t, 2550, 2860));
      road(1.25 + 0.25 * p, -W * 0.05 * p); K.fill('#1a0c04', 0.4 * p); g.save(); g.translate(sx, sy); g.scale(z, z); g.translate(-px, -py); if (!noFoe) { K.shadow(fx, fh * 0.3, 0.4, GY); foeRun(fx, GY, fh, { rot: 0.08 }); }
      K.shadow(hx, hh * 0.28, 0.45, GY + M * 0.03); pic('fxRingO', hx + hh * 0.42, GY - hh * 0.42, M * 0.7, 0, { rot: t / 160, op: 'lighter' }); hare(hx, GY + M * 0.04, hh, { look: 'side', rot: 0.1, pose: { el: [0.2], er: [0.25], hl: [0.2], hr: [-0.25] }, armL: { a: 0.6, curl: 0.2 }, armR: { a: 1.15, curl: 0.5, z: 1.35 } }); K.sp('acts', 'x-glint', hx - hh * 0.09, GY - hh * 0.6, M * 0.26 * Math.sin(seg(t, 2640, 2850) * Math.PI), 0.4, 1); g.restore(); return; }

    if (t < 3650) { // E 敵が、自分からこぶしへ飛びこむ
      const hit = t >= 2960, go = hit ? 1 : inn(seg(t, 2860, 2950)), e = seg(t, 2960, 3650), kick = hit ? 1 - seg(t, 2960, 3200) : 0, stop = hit && t < 3040, fly = ez(seg(t, 3140, 3620)), N = wide ? M : Math.min(M, H * 0.484), rise = out(seg(t, 3120, 3560)), hx = W * (wide ? 0.7 : 0.83), hy = H * (wide ? 1.12 : 0.92), hh = N * 1.3, fy = wide ? H * 0.56 : hy - hh * 0.36 - N * 0.4, fh = N * (wide ? 0.95 : 0.8), tx = W * (wide ? 0.4 : 0.38), ms = t - 2960, sx0 = tx + N * 0.02, sy0 = fy + N * (wide ? 0.02 : 0.25); P.quake(ms, 0.17); road(1.4, W * 0.02); away(seg(t, 2860, 3650)); light('gO', tx, fy, N * 1.3, 0.35); lines(Math.PI, 8, 0.7, 1.8, 20); K.shadow(hx, hh * 0.3, 0.4, H * (wide ? 1.02 : 0.93)); P.hush(ms, 0.45, '#1c0c20', 130, 260); if (hit) { P.flare(sx0, sy0, ms, { r: 1.3, s: 5 }); P.blow(sx0, sy0, H * 1.02, ms, { r: 1.2, n: 14, s: 83 }); }
      // 当たった一瞬は、敵の顔と体が全部見える所で止める。そのあと、空のかなたへ小さくなる
      if (!noFoe || e < 0.9) { const bx = mix(mix(W * (wide ? 0.2 : 0.02), tx - N * 0.06, hit ? 1 : go), W * (wide ? 0.13 : 0.17), rise), by = mix(fy + fh * (wide ? 0.52 : 0.42), H * (wide ? 0.48 : 0.31), rise), k = 1 - (wide ? 0.5 : 0.72) * rise; g.save(); g.translate(bx, by - fh * 0.5 * k); g.rotate(hit ? -0.12 * out(seg(t, 2960, 3040)) - fly * 11 : 0.14); limp(foe, 0, fh * 0.5 * k, fh * k, { skin: hit ? 'hitO' : 'mid', bend: hit ? -0.14 * (1 - fly) : 0.12, white: hit && ms < 40 ? 1 : 0, sx: P.squash(ms, 0.7)[1], sy: P.squash(ms, 0.7)[0] }); g.restore(); }
      punch(ha, hx - hh * 0.105, hy - hh * 0.425, mix(hx - N * 0.32, tx + N * 0.12, go), mix(hy - hh * 0.36, sy0, go), hh * 0.22, N * mix(0.34, 0.95, go) * (1 - 0.06 * e), { skin: 'warm' }); hare(hx, hy, hh, { look: 'yell', rot: -0.12 - 0.05 * go, pose: { el: [-0.35 * go], er: [-0.4 * go] }, armL: { a: 0.9, z: 0.01 }, armR: { a: 0.6, curl: 0.4 } }); // 腕は、ほかの腕と同じに胴の後ろから出す(付け根を胸の毛の下に入れ、肩につなげる)
      if (hit && ms < 160) pic('pwStar', sx0, sy0, N * 0.95, 0, { rot: 0.3, a: 1 - cl((ms - 80) / 80) }); if (!stop) dirt(tx, fy, 16, N * 1.1, e, 60); return; }

    // F 結び: ハムは決めたつもり。スエゾーは、もう豆つぶ
    const y = H * (wide ? 0.93 : 0.82), hh = M * (wide ? 1.0 : 0.98), at = (v) => { const q = Math.max(1 - (1 - (v - 3500) / 2100) ** 1.7, -0.6); return [W * mix(wide ? 0.27 : 0.3, wide ? 0.1 : 0.1, q), H * mix(wide ? 0.86 : 0.66, wide ? 0.62 : 0.5, q), M * mix(0.4, 0.16, q)]; }, [sx, sy, sh] = at(t), late = t > 5000, hop = Math.abs(Math.sin(T / 60)); g.save(); g.translate(W, 0); g.scale(-1, 1) /* 走ってきた向きとそろえる(スエゾーは、ずっと右へ逃げている) */; cover(A.bg, 1.45, wide ? -W * 0.04 : 0, -H * 0.07);
    // スエゾー: 背中を向けて、道の先へ走って小さくなる。土ぼこりは、通った道に残る
    for (let i = 6; i >= 0; i--) { const v = (i + (T / 110) % 1) / 7, [px, py, ph] = at(t - v * 900); pic(`d7Dust${i % 2}`, px + ph * (0.12 + 0.15 * v), py - ph * (0.04 + 0.14 * v), ph * (0.34 + 0.4 * v), 0, { a: 0.8 * (1 - v), rot: i + v }); }
    { const st = Math.sin(T / 52), up = Math.abs(st) * sh * 0.2; K.shadow(sx, sh * 0.26, 0.3, sy); pic(beatQuestD07Side(X, su, 'im', tone(su, 'im')), sx + st * sh * 0.03, sy - sh * 0.5 - up, sh * 527 / 685, sh, { rot: -0.12 - 0.14 * st, flip: true }); sweat(sx + sh * 0.1, sy - sh * 0.75 - up, sh, -1); }
    K.shadow(cx + M * 0.14, hh * 0.3, 0.45, y); const wow = late ? beatQuestHamStartle(-1) : beatQuestHamStartle(t - 4300); hare(cx + M * 0.14, y - hh * wow.up, hh, { skin: 'warm', look: t < 4300 ? 'side' : late ? 'side' : 'gasp', flip: false, pose: { el: [0.06 * Math.sin(T / 260)], er: [-0.06 * Math.sin(T / 260)], head: [late ? 0.05 : 0], ...wow.pose }, armL: { a: 0.3 + 0.45 * wow.k, curl: 0.35 * wow.k }, armR: { a: late ? 0.9 : 0.35 + 0.4 * wow.k, curl: late ? 0.5 : 0.35 * wow.k } }); g.restore(); if (t >= 4300 && !late) K.mark('!?', cx + M * 0.12, y - hh * 0.98, M * 0.15, { c: '#ffe04d', z: 1 });
  },
});
