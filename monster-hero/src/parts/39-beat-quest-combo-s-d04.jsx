// ── 合体技の場面 d04(モッチー + ハム) ──
// 話は1つ: ふくらんだモッチーのおなかで、走ってきた敵を受けて、来た方へはね返す。うしろで応援のはずのハムが、背中をおさえる
// カメラは、受けてからのびきるまで同じ。体は、立ち絵を網で曲げる(描き足さない)
// 絵を網で曲げて描く。us … 横の区切り(0〜1)・fx(u, v) と fy(v) … 行き先
const beatQuestMochiMesh = (g, im, us, n, fx, fy, from = 0 /* ここより上の行は描かない */) => { const w = im.width, h = im.height, d = h / n; for (let i = Math.floor(from * n); i < n; i++) { const y0 = fy(i / n), k = (fy((i + 1) / n) - y0) / d, v = i / n, e0 = fx(0, v), e1 = fx(1, v), L = us.every((u) => Math.abs(e0 + (e1 - e0) * u - fx(u, v)) < 0.3) ? [0, 1] : us; for (let j = 0; j < L.length - 1; j++) { const a = fx(L[j], v), b = fx(L[j + 1], v), c = L.length > 2 ? fx(L[j], (i + 1) / n) : a, z = (L[j + 1] - L[j]) * w; if (b - a < 0.05) continue; g.save(); g.transform((b - a) / z, 0, (c - a) / d, k, a, y0); const sx = L[j] * w, sy = i * d, p = Math.min(w - sx, z + Math.max(3, 2 * z / (b - a))), q = Math.min(h - sy, d + 3); g.drawImage(im, sx, sy, p, q, 0, 0, p, q); g.restore(); } } };
// 背中を押す時だけ、腕の丸い補いを使わず、元の右腕の毛並みを肩から胸のふちまでつなぐ。
// 手の向きと長さはハムの腕と同じ。立ち絵ごとに1枚だけ作り、体の傾きは共通の部品に任せる。
const beatQuestD04Press = (X, o) => {
  if (!o || X.d4Press) return X.d4Press;
  const p = X.rig(o, 'Ham', 'day').find((m) => m.n === 'ar'), dir = Math.atan2(115, 146) - Math.PI / 2;
  const c = document.createElement('canvas'); c.width = 306; c.height = 162;
  const q = c.getContext('2d'); q.translate(-342, -488);
  q.clip(new Path2D('M343 488 H560 C578 525 609 539 609 582 Q600 603 577 606 L470 648 H343 Z'));
  q.save(); q.translate(...p.at); q.rotate(dir + 2.3); q.scale(1, 1.05); q.rotate(-dir); q.translate(-p.at[0], -p.at[1]);
  q.drawImage(p.cv, ...p.b); q.restore();
  q.clip(new Path2D('M511 559 Q551 544 570 535 Q591 523 608 518 L628 615 Q601 602 546 577 L525 576 Z'));
  q.translate(633, 510); q.scale(-1, 1);
  const w = p.cv.width, h = p.cv.height; q.drawImage(p.cv, w * 0.17, h * 0.22, w * 0.34, h * 0.16, 0, 0, 123, 106);
  X.d4Press = c; return c;
};
const BEAT_QUEST_SCENE_D04 = Object.freeze({
  flow: [0, 1, 2, 3, 4, 'N', [0, 4700]], again: [0, 4700], key: [2350, 3650], hits: [2860],
  stage: {
    sheets: ['fire', ...beatQuestPowerSheets(['Y'], ['hit']), 'pw:starM'], rigs: { Ham: BEAT_QUEST_HAM_RIG },
    tex: beatQuestCutTex(['M', 'O']).concat('d4Field', 'd4Shade', 'd4Dust0', 'd4Dust1', ...beatQuestPowerTex(['Y'], ['hit']), ...beatQuestPowerTex(['M'], ['star'])), team: [['im', 'day'], ['im', 'day']], foe: ['im', 'mid', 'hitO'],
    lit: { day: ['#fff2ec', '#fffbe0', 11, -7], mid: ['#e4e4dc', '#fff4d0', 10, -6], hitO: ['#ff9c70', '#ffe8b0', -13, -2] },
    warm: (X, A) => ['side', 'grit', 'gasp'].map((k) => () => beatQuestD10Face(X, A.team[1].art, 1, 'day', k)).concat(() => beatQuestD04Press(X, A.team[1].art)),
    make: (Q) => ({ // 若草の野: 桃色のモッチーがうき立つ色
      d4Field: () => (Q.bg ? Q.make(Q.bg.naturalWidth * 0.7, Q.bg.naturalHeight * 0.7, (x, w, h) => { x.drawImage(Q.bg, 0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = Q.lin(x, h, [[0, '#7cccf4'], [0.3, '#c8f2f4'], [0.48, '#fffdf0'], [0.62, '#dcf6b8'], [1, '#8cd08c']]); x.fillRect(0, 0, w, h); }) : null),
      // 両足の間を横切る影の上端だけを薄くする。影の大きさと位置はそのまま。
      d4Shade: () => Q.make(320, 58, (x, w, h) => { x.fillStyle = Q.lin(x, h, [[0, '#1b120600'], [0.27, '#1b1206']]); x.beginPath(); x.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 7); x.fill(); }),
      d4Dust0: () => Q.puff(90, ['#b08a5e', '#dcbd90', '#fdf0d6']), d4Dust1: () => Q.puff(41, ['#b08a5e', '#dcbd90', '#fdf0d6']), ...beatQuestPowerCut(Q, ['Y', 'M']), ...beatQuestCutArt(Q, ['M', 'O']) }),
  },
  num: (t, wide) => (t < 3650 ? [wide ? 0.24 : 0.5, wide ? 0.24 : 0.925] : [0.5, -2]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [900, 'mb-p-stretch', -3], [1130, 'mb-p-boing', -4], [1330, 'k-foot-1', -4], [1430, 'k-foot-2', -3], [1530, 'k-foot-1', -2], [1630, 'k-foot-2', -1], [1720, 'k-splat-1', 0], [1724, 'low-2', -3], [1800, 'mb-p-stretch', 0], [2150, 'mb-p-tense', -2], [2700, 'mb-p-squeeze', -3], [2860, 'mb-p-boing', 3], [2862, 'k-palm-1', 2], [2866, 'low-3', 0], [2900, 'k-gust-1', 0], [3720, 'mb-p-boing', -8], [4000, 'mb-p-boing', -11]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, X, A, cx, pic, light, body, limp } = K, C = beatQuestCutKit(K, t, ['M', 'O']), { M, ez, jolt, noFoe, cover, lines, shine, dirt } = C, { ham } = beatQuestHamKit(K), [mo, ha] = cap.map((q) => q.art), foe = A.foe, P = beatQuestPowerKit(K);
    // ハム: 右(敵のいる方)を向く。push … うしろから両手でおさえる 0〜1
    const hare = (x, y, h, { look = 'side', skin = 'day', push = 0, pose = {}, ...o } = {}) => ham(ha, x, y, h, { skin, flip: true, swap: skin === 'day' ? beatQuestD10Face(X, ha, 1, skin, look) : null, pose, armL: { a: mix(0.35, 0.72, push), long: 1 + 0.1 * push, curl: 0.15 }, armR: push > 0.5 ? { front: true } : { a: 0.4, curl: 0.2 }, hold: push > 0.5 ? { front: () => g.drawImage(beatQuestD04Press(X, ha), 342, 488) } : undefined, ...o });
    // モッチー: 1枚に描いてから、網で曲げる。round … おなかだけ横へまん丸に(顔・葉っぱ・足はそのまま)/ dent … 右のおなかのへこみ / bulge … 左へのふくらみ(高さとの比)
    // layer … 'back' は、へこみの奥のかべ(敵より先に描く。色を暗く)・'front' は、敵へかぶさる手前のもち
    const mochi = (x, foot, h, { dent = 0, bulge = 0, round = 0, sq = 0, arms = 0.4, mouth = 0.4, leaf = 0, lean = 0, skin = 'day', layer = '' } = {}) => { if (!mo) return; const id = layer === 'back' ? 'bentB' : 'bent', c = mo[id] || (mo[id] = document.createElement('canvas')), q = c.getContext('2d'); if (c.width !== 1000) { c.width = 1000; c.height = 800; } q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 1000, 800); beatQuestStageKit({ ...K0, g: q }).body(mo, 'Mocchi', 500, 780, 740, { skin, mouth, pose: { al: [arms], ar: [-arms], leaf: [leaf] } });
      const tone = mo.tone || (mo.tone = (() => { try { const d = q.getImageData(500, 590, 1, 1).data; return [d[0], d[1], d[2]]; } catch (_) { return [255, 190, 210]; } })()), css = (k, al) => `rgba(${tone.map((v, i) => Math.round(Math.min(255, v * k[i]))).join()},${al})`, dark = (k) => [0.8 * k, 0.5 * k, 0.62 * k], spot = (u, v, rx, ry, c0, c1) => { q.save(); q.translate(u * 1000, v * 800); q.scale(rx, ry); const l = q.createRadialGradient(0, 0, 0, 0, 0, 1); l.addColorStop(0, c0); l.addColorStop(1, c1); q.fillStyle = l; q.fillRect(-1, -1, 2, 2); q.restore(); };
      // 網で広げる前に、足の内側に残った立ち絵の地面を抜く。背景と影はそのまま透ける。
      q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000'; q.fill(mo.d4Gap || (mo.d4Gap = new Path2D('M477 680 Q497 683 518 680 L528 717 H466 Z')));
      q.globalCompositeOperation = 'source-atop'; const w = [255, 255, 255];
      if (layer === 'back') { q.fillStyle = css(dark(0.92), 0.86); q.fillRect(0, 380, 1000, 420); } else if (round > 0 || dent > 0) { // まん丸の、下のかげと上のつや
        const R = cl(round * 1.2); spot(0.5, 0.9, 240, 120, css(dark(1.08), 0.42 * R), css(dark(1.08), 0)); spot(0.41, 0.57, 70, 44, `rgba(${w},${0.6 * R})`, `rgba(${w},0)`); if (dent > 0) { const D = cl(dent * 5); spot(0.7, 0.665, 74, 90, css(dark(0.98), 0.8 * D), css(dark(0.98), 0)); spot(0.63, 0.53, 54, 26, `rgba(${w},${0.7 * D})`, `rgba(${w},0)`); spot(0.63, 0.81, 54, 26, `rgba(${w},${0.45 * D})`, `rgba(${w},0)`); } }
      q.globalCompositeOperation = 'source-over';
      const z = h / 740, B = 0.185, ball = (v) => Math.sqrt(Math.max(0, 1 - ((v - 0.68) / 0.25) ** 2)), bowl = (v) => Math.exp(-(Math.abs((v - 0.675) / 0.128) ** 3.2)), swell = (v) => Math.exp(-(Math.abs((v - 0.67) / 0.19) ** 2.6)), side = (u) => cl((u - 0.36) / 0.3), sm = (s) => s * s * (3 - 2 * s), P = (u, v) => { const d = u - 0.5, k = ball(v), s = sm(side(u)); return x + (d + Math.max(-B, Math.min(B, d)) * round * k) * 1000 * z - h * (bulge * (1 - s) * swell(v) + dent * s * bowl(v)) + h * lean * (0.98 - v) ** 2; };
      const y = (v) => foot - (780 - v * 800) * z * (1 - sq); if (layer) { g.save(); if (layer === 'back') { g.beginPath(); g.rect(x - h * 0.25, y(0.4), h * 2, h); g.clip(); } } beatQuestMochiMesh(g, c, [0, 0.3, 0.36, 0.42, 0.47, 0.52, 0.56, 0.6, 0.64, 0.7, 1], layer === 'back' ? 44 : 78 /* 行を増やすと、のびた時だけ重い */, P, y, layer === 'back' ? 0.36 : 0); if (layer) g.restore(); };
    const dusts = (x, y, n, s, a = 1) => { for (let i = 0; i < n; i++) { const v = (rnd(i + s) + t / 300) % 1; pic(`d4Dust${i % 2}`, x + M * (0.05 + 0.3 * v) * (i % 3 ? -1 : 0.5), y - M * 0.12 * v * rnd(i * 3 + s), M * (0.08 + 0.17 * v), 0, { a: 0.85 * a * (1 - v), rot: i + v * 2 }); } };

    if (t < 850) { C.open({ // A 開き: ふくらむモッチーと、先生のハム
      up: { at: [wide ? 0.38 : 0.46, 0.33], h: wide ? 1.08 : Math.min(1.08, H * 0.45 / M), draw: ({ x, y, h, beat }) => mochi(x - (wide ? W * 0.277 : 0), y + h * 0.66, h, { round: 0.12 + 0.08 * beat, arms: 0.5, mouth: 0.5 + 0.4 * beat }) },
      dn: { at: [wide ? 0.68 : 0.55, 0.8], h: 1.7, draw: ({ x, y, h, beat }) => hare(x, y + h * 0.62, h, { flip: false, rot: -0.03, pose: { head: [0.03 * beat], el: [-0.08 * beat], er: [0.08 * beat] }, armL: { a: 0.4, curl: 0.2 }, armR: { a: 1.0 + 0.1 * beat, curl: 0.4 } }) } }); return; }

    const N = wide ? M * 1.25 : Math.min(M, H * 0.484), GY = H * (wide ? 0.95 : 0.8), hm = N * (wide ? 0.88 : 0.8), MX = cx + N * 0.09, hh = N * 0.56, fh = N * (wide ? 0.54 : 0.42), RD = 0.6, ZC = wide ? 1.18 : 1.36, edge = hm * 0.25 * (1 + RD), iy = GY - hm * 0.335, HX = MX - edge - N * 0.03; // edge … まん丸のおなかの、まん中から端まで / iy … へこむ高さ
    // 敵がめりこんだ絵: 奥のかべ → 敵 → 手前のもち。in0 … めりこみ 0〜1
    const sunk = (x, in0, o, foeAt) => { const dent = 0.42 * in0; if (in0 > 0) mochi(x, GY, hm, { ...o, dent: dent * 0.62, bulge: 0.2 * in0, layer: 'back' }); foeAt(); mochi(x, GY, hm, { ...o, dent, bulge: 0.2 * in0, layer: 'front' }); };
    if (t < 2860) { // B〜D 同じカメラで: まん丸にふくらむ → 敵が走ってきて、おなかにめりこむ → のびきって、止まる
      const puff = back(seg(t, 900, 1150)), run = seg(t, 1080, 1720), near = ez(seg(t, 1330, 1720)), hit = t >= 1720, sink = hit ? out(seg(t, 1720, 2320)) : 0, kick = hit ? 1 - seg(t, 1720, 1920) : 0, hush = ez(seg(t, 2330, 2500)), wob = hit ? Math.sin((t - 1720) / 38) * (1 - seg(t, 1720, 2200)) : 0, near2 = t >= 2290, cam = ez(seg(t, 2290, 2520)), z0 = mix(0.94, 1, near), z = mix(z0, ZC, cam), pan = N * (0.02 * (1 - near) - 0.05 * sink), slide = -N * 0.03 * sink, tr = Math.sin(t / 15) * N * 0.004 * hush, mx = MX + slide + tr, touch = MX + edge + fh * 0.3, fx = hit ? touch - N * 0.27 * sink : mix(MX + N * (wide ? 1.7 : 0.88), touch, run), back0 = N * 0.13 * sink;
      jolt(kick, 0.05); cover('d4Field', 1.2 + mix(0.18, 0.45, cam) * z, -pan * 0.3, -H * 0.03); g.save(); /* 寄り: 引きの画から、止まらずにつながる */ g.translate(mix(MX + z0 * (N * 0.1 - pan), cx, cam), mix(GY - hm * (0.2 + 0.3 * z0), H * 0.56, cam)); g.scale(z, z); g.translate(-(MX + N * 0.1), -(GY - hm * 0.5));
      if (sink > 0) for (const v of [-0.16, 0.13]) { g.save(); g.globalAlpha *= 0.4; g.fillStyle = '#3c2a12'; g.beginPath(); g.ellipse(HX + hh * v - back0 / 2, GY + N * (v > 0 ? 0.004 : 0.012), back0 / 2 + hh * 0.05, N * 0.011, 0, 0, 7); g.fill(); g.restore(); }
      K.shadow(HX - back0, hh * 0.3, 0.35, GY); pic('d4Shade', mx, GY, hm * 0.84, hm * 0.84 * 0.18, { a: 0.4 }); if (!noFoe) K.shadow(fx, fh * 0.34, 0.4, GY + N * 0.01);
      const foeAt = () => { if (noFoe || run <= 0) return; const st = hit ? 0 : Math.abs(Math.sin(t / 50)); if (!hit) dusts(fx + fh * 0.3, GY + N * 0.01, 6, 9); limp(foe, fx + fh * 0.12 * (hit ? 1 : 0), GY + N * 0.01 - st * fh * 0.08 - fh * 0.05 * sink, fh, { skin: 'mid', rot: hit ? -0.16 + 0.02 * sink : -0.16 + 0.05 * Math.sin(t / 50), bend: -0.1, white: hit && t < 1770 ? 1 : 0 }); };
      sunk(mx, hit ? 0.12 + 0.88 * sink + 0.05 * wob : 0, { round: RD * puff, lean: 0.05 * sink, sq: mix(0.12, 0, puff) + 0.03 * kick, arms: mix(0.35, 1.0, puff) + 0.05 * wob, mouth: hit ? mix(0.15, 0.45, sink) : 0.35 * puff, leaf: 0.08 * wob }, foeAt);
      const push = hit ? 1 : 0, wow = beatQuestHamStartle(t - 2130); if (wide || cam < 1) hare(HX - back0 - (wide ? 0 : N * 0.1 * cam), GY + N * 0.01 - hh * wow.up, hh, { look: hit ? (t >= 2130 ? 'gasp' : 'grit') : 'side', push, rot: 0.2 * sink, pose: { el: [0.2 * sink], er: [0.2 * sink], hl: [0.25 * sink], hr: [-0.2 * sink], ...wow.pose }, ...(hit ? {} : { armL: { a: 0.5 + 0.25 * Math.sin(T / 70), curl: 0.2 } }) });
      if (hit && hush < 1) dusts(HX - back0, GY + N * 0.02, 6, 4, 1 - hush);
      if (hit && t < 1960) shine(MX + edge, iy, 12, 0.2, 0.7, kick, 0.05); if (hush > 0 && !noFoe) K.mark('…?', fx + fh * 0.52, GY - fh * 1.05, N * 0.075, { c: '#ffe04d', z: back(seg(t, 2470, 2600)) });
      g.restore(); if (t > 930 && t < 1500) K.mark('ぷくーっ', W * (wide ? 0.19 : 0.40), H * (wide ? 0.35 : 0.275), M * 0.14, { c: '#ffffff', rot: -0.08, z: back(seg(t, 930, 1060)) }); if (hit && !near2) K.mark(t < 2080 ? 'ぽよん' : 'びよーん', W * (wide ? 0.24 : 0.36), H * (wide ? 0.2 : 0.13), M * 0.15, { c: '#ffffff', rot: -0.08, z: back(seg(t, t < 2080 ? 1720 : 2080, t < 2080 ? 1850 : 2210)) });
      if (hush > 0) K.fill('#0a2c30', 0.3 * hush);  return; }

    if (t < 3650) { // E ぼよーん!! ハムが押し、おなかがはね返す
      const e = seg(t, 2860, 3650), kick = 1 - seg(t, 2860, 3080), stop = t < 2920, spring = Math.cos((t - 2860) / 62) * Math.exp(-(t - 2860) / 260), fly = seg(t, 2900, 3560), q = out(fly); const ms = t - 2860, land = [W * (wide ? 0.88 : 0.86), H * (wide ? 0.6 : 0.355)]; P.quake(ms, 0.16); cover('d4Field', 1.2 + 0.45 * mix(ZC, 0.94, ez(seg(t, 2920, 3260))), N * 0.015, -H * 0.03) /* 地は替えない。のびた時と同じ野原 */; P.hush(ms, 0.34, '#3a0c34', 120, 260); lines(0, 5, 0.7, 1.8, 20); const zo = ez(seg(t, 2920, 3260)), z = mix(ZC, 0.96, zo), mx = MX - N * 0.02; g.save(); g.translate(mix(cx, MX, zo), mix(H * 0.56, GY - hm * 0.5, zo)); g.scale(z, z); g.translate(-mix(MX + N * 0.1, MX, zo), -(GY - hm * 0.5)); P.flare(mx + edge, iy, ms, { r: wide ? 1.15 : 0.8, s: 5, c: 'M' }); P.blow(mx + edge, iy, GY, ms, { r: 0.95, n: 10, s: 33, c: 'M', ring: 'fxRingM' });
      pic('d4Shade', mx, GY, hm * 0.84, hm * 0.84 * 0.18, { a: 0.35 }); K.shadow(HX, hh * 0.3, 0.35, GY); mochi(mx + N * 0.03 * spring, GY, hm, { round: RD, dent: -0.1 * spring, bulge: -0.08 * spring, lean: -0.05 * spring, arms: 1.1 + 0.2 * spring, mouth: 0.9, leaf: 0.12 * spring }); hare(HX - N * 0.05 + N * 0.03 * kick - (wide ? 0 : N * 0.16 * (1 - zo)), GY + N * 0.01, hh, { look: 'yell', push: 1, rot: 0.1, pose: { el: [-0.2 * kick], er: [-0.2 * kick], hl: [0.25], hr: [-0.2] } });
      const tip = [mx + edge * 1.02, iy]; if (ms < 160) pic('pwStarM', tip[0], tip[1], N * 0.62, 0, { rot: 0.3, a: 1 - cl((ms - 80) / 80) });
      g.restore();
      // 敵: 来た道を、大きく弧をえがいて、はるか先へ。結びで落ちている所まで、画面の中を飛ぶ
      if (!noFoe || e < 0.9) { const q2 = seg(t, 2940, 3640), z0 = ZC, sx0 = cx + (MX + edge + fh * 0.24 - (MX + N * 0.1)) * z0, sy0 = H * 0.56 + (iy - (GY - hm * 0.5)) * z0, hs = mix(fh * z0, N * (wide ? 0.17 : 0.16), ez(q2)), x = mix(Math.min(sx0, W - fh * z0 * 0.46), land[0], q2 ** 0.8), y = mix(sy0, land[1] - hs * 0.42, q2) - H * (wide ? 0.42 : 0.2) * Math.sin(q2 * Math.PI) ** 0.9 * (1 - 0.25 * q2); if (q2 > 0.3 && q2 < 0.75) for (let i = 0; i < 6; i++) K.needle(x, y, Math.PI + 0.25 + (i - 2.5) * 0.08 - 1.4 * q2, hs * 0.35, hs * (0.8 + 0.6 * rnd(i)), hs * 0.06, 0.7 * (1 - q2 / 0.7)); g.save(); g.translate(x, y); g.rotate(-0.3 + (Math.PI * 5 + 0.3) * ez(q2)); limp(foe, 0, hs * 0.5, hs, { skin: 'hitO', bend: 0.12 * (1 - q2), white: ms < 40 ? 1 : 0, sx: P.squash(ms, 0.5)[1], sy: P.squash(ms, 0.5)[0] }); g.restore(); }
      K.mark('ぼよーん!!', W * (wide ? 0.19 : 0.38), H * (wide ? 0.26 : 0.13), M * 0.13, { c: '#ffffff', rot: -0.08, z: back(seg(t, 2860, 2980)) }); return; }

    // F 結び: おなかはまだ、ぽよぽよ。ハムは自分の手がらの顔。敵は、来た道のずっと先
    const y = H * (wide ? 0.93 : 0.84), jig = Math.sin(T / 75) * (0.35 + 0.65 * Math.exp(-(t - 3650) / 500)), nod = Math.max(0, Math.sin(T / 190)), mx = cx + N * (wide ? 0.3 : 0.15), hx = cx - N * (wide ? 0.42 : 0.27), hB = N * (wide ? 1.02 : 0.95), hH = N * 0.8, bx = W * (wide ? 0.88 : 0.86), by = H * (wide ? 0.6 : 0.355), bh = N * (wide ? 0.17 : 0.16); cover(A.bg, 1.45, 0, -H * 0.07);
    if (!noFoe) { K.shadow(bx, bh * 0.4, 0.3, by); g.save(); g.translate(bx, by - bh * 0.42); g.rotate(Math.PI + 0.08 * Math.sin(T / 120)); limp(foe, 0, bh * 0.45, bh, { skin: 'im' }); g.restore(); K.sp('acts', 'x-star5', bx + Math.cos(T / 170) * bh * 0.5, by - bh * 1.05, bh * 0.4, 0, 1, 'source-over'); }
    K.shadow(mx, hB * 0.3, 0.4, y); K.shadow(hx, hH * 0.28, 0.4, y + N * 0.03); mochi(mx, y, hB, { skin: 'im', round: 0.3 + 0.08 * jig, bulge: 0.02 * jig, arms: 0.35 + 0.08 * jig, mouth: 0.6, leaf: 0.05 * jig }); hare(hx, y + N * 0.03, hH, { flip: false, rot: 0.02 * nod, pose: { head: [0.06 * nod], el: [0.05 * nod], er: [-0.05 * nod] }, armL: { a: 0.25 }, armR: { a: 1.0 + 0.08 * nod, curl: 0.4 } });
  },
});
