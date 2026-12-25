// ビートクエストだけの技の振り付け(敵の技と、サクセスに無い味方の技)と、演奏で張る守りの壁。その技を出す時だけ読む(39-beat-quest-bout.jsx)。書き方は 56-monsuc-boutfx-moves.jsx と同じ
// 技の名前は 'bq:' で始める(サクセスの技と重ならないように)。cut = 敵の立ち絵から切り出す持ち物(絵は描き足さない)/ glow = 目・ひび・輪が光る強さ / se = [技の瞬間, 音, dB, 高さ]
(() => {
  const H = msxFxRnd, TAU = MSX_FX_TAU, live = (S) => S.res === 'hit' && !S.fin, T = MSX_FX_TEX;
  // 夕やみ: 敵と技だけを目立たせる(敵の後ろに敷く)
  const dusk = (c, S, a, col) => { if (a > 0.01) msxPic(c, 'white', S.ax, S.G - S.ah, 4000, a, 0, 1, 1, col); };
  const oval = (c, x, y, h, a, tint, sx = 1, sy = 1, k = 'ring') => msxPic(c, k, x, y, h, a, 0, sx, sy, tint);

  // ---- 守りの壁: 五線と音符の光の玉。防げたら受け止めて押し返し、防げなかったら割れて散る ----
  T.bqWall = [300, 300, (x) => {
    const g = x.createRadialGradient(150, 150, 60, 150, 150, 146), P = new Path2D(); P.arc(150, 150, 144, 0, TAU); g.addColorStop(0, 'rgba(255,255,255,.03)'); g.addColorStop(0.62, 'rgba(255,255,255,.12)'); g.addColorStop(0.9, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,.8)'); x.fillStyle = g; x.fill(P); x.save(); x.clip(P); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2.6;
    for (let i = 0; i < 5; i++) { const y = 98 + i * 26, r = Math.sqrt(Math.max(0, 144 * 144 - (y - 150) ** 2)); x.beginPath(); x.ellipse(150, y, r, 20, 0, 0, Math.PI); x.stroke(); }
    x.fillStyle = '#fff'; for (const [a, b, z] of [[66, 136, 1.25], [122, 176, 1.5], [186, 150, 1.4], [236, 158, 1.2]]) { x.save(); x.translate(a, b); x.scale(z, z); x.beginPath(); x.ellipse(0, 0, 8, 6, -0.4, 0, TAU); x.fill(); x.fillRect(5.4, -32, 2.8, 32); x.beginPath(); x.moveTo(6, -32); x.quadraticCurveTo(10, -20, 19, -16); x.quadraticCurveTo(12, -16, 6, -20); x.fill(); x.restore(); } x.restore(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke(P);
    x.lineCap = 'round'; x.lineWidth = 9; x.strokeStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(150, 150, 128, Math.PI * 1.12, Math.PI * 1.36); x.stroke();
  }];
  T.bqBreak = [300, 300, (x) => { x.lineCap = 'round'; x.strokeStyle = '#fff'; for (let i = 0; i < 11; i++) { let px = 262, py = 150, b = Math.PI / 2 + (i / 10) * Math.PI + (H(i) - 0.5) * 0.3; for (let j = 0; j < 6; j++) { b += (H(i * 7 + j) - 0.5) * 0.9; const l = 20 + 26 * H(i + j * 3), nx = px + Math.cos(b) * l, ny = py + Math.sin(b) * l; if ((nx - 150) ** 2 + (ny - 150) ** 2 > 20000) break; x.lineWidth = 5.4 - j * 0.8; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; } } }];
  for (let k = 0; k < 3; k++) T[`bqShard${k}`] = [60, 72, (x) => { const P = new Path2D(['M8 10L50 4L40 66Z', 'M4 30L36 4L56 44L22 68Z', 'M10 60L22 4L54 38Z'][k]), g = x.createLinearGradient(0, 0, 60, 72); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,.8)'); x.fillStyle = g; x.fill(P); x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.stroke(P); }];
  // z = { q 当たってからのms, d 攻める向き, x, y 足もと, h 背の高さ, half 体の半分の幅, lv 0 割れる・1 受けた・2 みごとに受けた, multi 続けて当たる時刻 }
  MSX_FX_GUARD.bq = { t: ['bqWall', 'bqBreak', 'bqShard0', 'bqShard1', 'bqShard2'], draw: (c, z) => {
    const { q, d, lv } = z, col = lv > 1 ? '#ffd452' : lv ? '#5fd0ff' : '#9fb4d8', hot = lv > 1 ? '#fff0b0' : '#d8f6ff', h = Math.max(z.h * 1.16, z.half * 2.5), x = z.x, y = z.y - z.h * 0.5, up = msxO3((q + 420) / 200), end = lv ? 620 + (z.multi[z.multi.length - 1] || 0) : 60; if (q < -420) return;
    let kick = 0; for (const m of z.multi) if (q >= m) kick = Math.max(kick, Math.exp(-(q - m) / 110)); const a = lv ? msxEnv(q, -420, end, 120, 260) : q < 60 ? msxCl((q + 420) / 120) : 0, k = -d; // ひびの絵は右が割れ目。敵の側へ向ける
    if (a > 0) {
      const X = x + d * kick * h * 0.05, sx = 1 - 0.10 * kick, sy = 1 + 0.05 * kick; msxPic(c, 'orb', X, y, h * (1.25 + 0.3 * kick), a * (0.22 + 0.4 * kick), 0, 1, 1, col); msxPic(c, 'bqWall', X, y, h * up, a, 0, sx, sy, col); msxPic(c, 'bqWall', X, y, h * up, a * (0.25 + 0.6 * kick), 0, sx, sy, hot);
      msxPic(c, 'air', X, y, h * 1.03 * up, a * (0.55 + 0.45 * kick), d > 0 ? Math.PI : 0, sx, sy, hot); // 敵の側のふちが明るい
      if (!lv && q > -40) msxPic(c, 'bqBreak', X, y, h, a, 0, k, 1);
      const v = msxPr(q, -400, 300); if (v > 0 && v < 1) msxBox(c, 'streak', x - h * 0.4, y + h * (0.45 - 0.9 * v), h * 0.8, h * 0.04, 1 - v, 0, hot); // 張る時に、下から上へ光が走る
    }
    if (lv) for (const m of z.multi) { const v = q - m; if (v < 0 || v > 520) continue; const u = msxO3(v / 420), f = 1 - v / 520, ex = x - d * h * 0.47; for (let i = 0; i < 3; i++) { const w = msxPr(v, i * 60, 380); if (w > 0 && w < 1) msxPic(c, 'ring', ex - d * h * 0.05 * i, y, h * (0.25 + (0.85 + 0.25 * lv) * msxO3(w)), (1 - w) * (0.95 - 0.2 * i), 0, 0.34, 1, i ? col : hot); }
      msxPic(c, 'orb', ex, y, h * 0.7 * (1 - u * 0.4), Math.exp(-v / 90), 0, 1, 1, hot); msxPic(c, 'dot', ex, y, h * 0.2, Math.exp(-v / 60));
      for (let i = 0; i < 5 + 4 * lv; i++) { const b = (H(i * 3 + m) - 0.5) * 2.3, L = h * (0.35 + 0.75 * H(i * 5)) * (lv > 1 ? 1.35 : 1); msxNeedle(c, ex, y, (d > 0 ? Math.PI : 0) + b, L * msxEz(msxPr(v, 60, 260)), L * msxO3(v / 130), h * 0.016, f, col); }
      msxFly(c, { G: z.y }, lv > 1 ? 9 : 5, v, { k: ['note'], x: ex, y, an: d > 0 ? Math.PI : 0, sp: 1.9, v: h * (lv > 1 ? 1.0 : 0.65), g: h * 0.25, s: h * 0.12, life: 520, spin: 2, sd: 5 + m, c: hot }); }
    else if (q >= 40) { const v = q - 40; msxPic(c, 'orb', x - d * h * 0.4, y, h * 0.9, Math.exp(-v / 80)); for (let i = 0; i < 16; i++) { const b = i / 16 * TAU, R = h * (0.48 + 0.42 * msxO3(v / 420)), u = 1 - v / 460; if (u > 0) msxPic(c, `bqShard${i % 3}`, x + Math.cos(b) * R + d * h * 0.12 * msxO3(v / 400), y + Math.sin(b) * R + h * 0.3 * (v / 460) ** 2, h * 0.17 * (0.7 + 0.6 * H(i)), Math.min(1, u * 2), b + v / 200 * (H(i) - 0.5) * 4, 1, 1, '#bfe4ff'); } msxFly(c, { G: z.y }, 14, v, { k: ['bqShard0', 'bqShard1', 'bqShard2'], x: x - d * h * 0.35, y: y - h * 0.05, an: d > 0 ? -0.25 : Math.PI + 0.25, sp: 3.6, v: h * 0.95, g: h * 0.75, s: h * 0.15, life: 760, spin: 7, sd: 3, c: '#a9d8ff' }); }
  } };

  // ---- 大きなハム「横綱ドラゴンパンチ」: 四股をふみ、音符の焼き菓子をひとかじり。力がみなぎり、五線の竜をまとったこぶしを突き上げる。巨大な焼き菓子が相手を空へ運び、くだけて降ってくる ----
  const JAM = '#d05ad8', JAM2 = '#ffc8f4', GOLD = '#ffcf6a', crumbs = ['bqCookie', 'grit', 'grit'];
  // 五線の竜の道すじ: 相手のまわりを回りながらのぼる
  const staffAt = (S, u) => { const w = 0.4 + u * 8.2, R = S.th * (0.50 - 0.12 * u); return [S.tx + S.d * Math.cos(w) * R, S.G - S.th * (0.02 + 1.5 * u) + Math.sin(w) * R * 0.30, Math.sin(w) > 0]; };
  const staff = (c, S, q, front) => { const top = live(S) ? 1 : 0.42, hd = msxPr(q, -20, 620) * top, tl = Math.max(0, hd - 0.62), a = msxEnv(q, -20, 900, 50, 260), n = 34; if (a <= 0) return; const P = Array.from({ length: n + 1 }, (_, i) => staffAt(S, msxLp(tl, hd, i / n))), z = S.th * 0.052; for (let i = 0; i < n; i += 4) { const Q = P.slice(i, i + 5); if (Q.length < 2 || Q[2 < Q.length ? 2 : 0][2] !== front) continue; const w = Math.sin(Math.PI * Math.min(1, 0.12 + i / n * 0.8)); msxStrip(c, Q, z * 5.2 * w, z * 5.2 * w, 'halo', a * 0.55, a * 0.55, JAM); for (let l = -2; l <= 2; l++) msxStrip(c, Q.map(([x, y]) => [x, y + l * z * w]), z * 0.42, z * 0.42, 'flat', a, a, l % 2 ? JAM2 : '#ffffff'); }
    for (let i = 3; i < n; i += 5) if (P[i][2] === front) msxPic(c, 'note', P[i][0], P[i][1] - z * 1.2, z * 4.6 * Math.sin(Math.PI * i / n) + 4, a, Math.sin(q / 90 + i) * 0.3, 1, 1, i % 2 ? GOLD : JAM2); };
  const M = MSX_FX_MOVES.bqfoe = {};
  M['bq:横綱ドラゴンパンチ'] = {
    len: 1500, stop: 110, hy: 0.55, pw: 4, limb: [-120, 560], num: [0, 1], m: [0, 1010], gm: [0], marks: { stomp: [-820, -610], bite: -430, power: -330, rise: 0, crumble: 640, land: 1010 }, glow: (q) => msxEnv(q, -820, 500, 300, 300),
    cut: { bqCookie: { b: [0.595, 0.36, 0.89, 0.705], p: [[0.60, 0.40], [0.70, 0.36], [0.785, 0.36], [0.785, 0.53], [0.885, 0.58], [0.89, 0.66], [0.83, 0.705], [0.765, 0.695], [0.735, 0.64], [0.718, 0.57], [0.718, 0.48], [0.62, 0.50]] } },
    k: '-1000 | -900 d.03 r.20 y.10 w.97 h1.04 | -820 d0 y0 r0 w1.20 h.80 i | -710 d-.03 r-.20 y.10 w.97 h1.04 | -610 d0 y0 r0 w1.22 h.78 i | -470 w.98 h1.03 r-.04 | -410 w1.05 h.98 r.06 | -300 w1.16 h1.10 | -110 d-.08 w1.24 h.70 | -40 x.88 w1.14 h.76 i | 0 x.96 y.10 w.90 h1.18 l | 240 x.92 y.30 w.95 h1.08 o | 520 x.70 y0 i | 580 x.68 w1.12 h.86 | 760 x.5 | 1040 x0',
    rx: '-10 | 0 | 50 h1.12 w.90 y.08 l | 420 y.95 d.02 r-.22 o | 640 y1.10 d.04 r-.5 | 1010 y0 d.06 r-.16 w1.40 h.58 i | 1110 y.08 h1.02 | 1200 y0 | 1450 d0', cam: '-1000 x.10 d.20 | -430 x.44 d.02 y.05 | -300 x.46 d.04 y.05 | -100 x.36 d.5 | 0 x.38 d.72 y.05 i | 420 x.12 d.72 y.42 | 760 x.12 d.72 y.42 | 1010 x.26 d.78 y0 i | 1420 x0 d.5',
    p: [{ t: ['bqCookie', 'note'],
      b: (c, S, q) => { dusk(c, S, 0.44 * msxEnv(q, -520, 1240, 220, 320), '#1c0a2c'); const x = S.ax + S.pose(S.hit + q).x, e = msxEnv(q, -400, 30, 160, 60); if (e > 0) { msxPic(c, 'orb', x, S.G - S.ah * 0.45, S.ah * 2.0, e * 0.85, 0, 1, 1, JAM); msxPic(c, 'rays', x, S.G - S.ah * 0.45, S.ah * 2.4, e * 0.35, q / 500, 1, 1, JAM2); }
        for (const t of [-820, -610]) { msxQuake(c, x, S.G + 4, q - t, S.ah * 0.75, 520); const u = msxPr(q, t, 420); if (u > 0 && u < 1) oval(c, x, S.G + 3, S.ah * (0.4 + 1.5 * msxO3(u)), 0.8 * (1 - u), '#ffe2b0', 1, 0.22); }
        if (q > 0 && live(S)) staff(c, S, q, false); },
      f: (c, S, q) => { const x = S.ax + S.pose(S.hit + q).x; for (const t of [-820, -610]) for (const s of [-1, 1]) msxPuff(c, x + s * S.ah * 0.22, S.G + 3, q - t, S.ah * 0.26, s, 3);
        // かじる: 切り出した菓子を口もとへ。2口で小さくなり、かけらが散る
        const [mx, my] = S.pt(S.hit + q, 0.10, 0.57); if (q > -560 && q < -330) { const u = msxBk(msxPr(q, -560, 90)), b = q > -430; msxPic(c, 'bqCookie', mx + S.d * S.ah * (b ? 0.05 : 0.14), my + S.ah * 0.02, S.ah * 0.34 * u * (b ? 1 - msxEz(msxPr(q, -430, 90)) * 0.75 : 1), 1, -S.d * (0.5 - 0.3 * u), S.d < 0 ? 1 : -1, 1); }
        msxFly(c, S, 14, q + 430, { k: ['grit'], x: mx, y: my, an: S.d > 0 ? 0 : Math.PI, sp: 3.4, v: S.ah * 0.34, g: S.ah * 0.5, s: S.ah * 0.035, life: 520, c: '#e8b070', sd: 2 }); msxPic(c, 'orb', mx, my, S.ah * 0.5, msxEnv(q, -430, -250, 20, 150), 0, 1, 1, JAM2);
        // 力がみなぎる: 音符が体へ集まる
        const e = msxEnv(q, -380, -60, 80, 60); if (e > 0) for (let i = 0; i < 12; i++) { const v = msxFr(q / 300 + H(i)), an = i * 2.4 + q / 400, D = S.ah * 0.85 * (1 - v); msxPic(c, i % 3 ? 'dot' : 'note', x + Math.cos(an) * D, S.G - S.ah * 0.45 + Math.sin(an) * D * 0.8, S.ah * (i % 3 ? 0.03 : 0.10), e * msxEnv(v, 0, 1, 0.2, 0.2), 0, 1, 1, i % 2 ? JAM2 : GOLD); }
        if (q < 0) return; const f = S.rx(q), g = live(S), ty = S.G - S.th * 0.45 + f.y, tx = S.tx + (f.x || 0);
        if (g) staff(c, S, q, true); msxHit(c, S, q, S.tx - S.d * (g ? S.tw * 0.2 : S.th * 0.6), S.G - S.th * 0.5, { c1: JAM, c2: GOLD, t: 'blow' }); const fist = msxTip(S, q), pu = msxEnv(q, -20, 420, 20, 240); if (S.limb) { const o = S.pt(S.hit + q, (S.limb.o[0] - 0.5) * 2, 1 - S.limb.o[1]); msxLimb(c, S, q, [o[0] + S.d * S.ah * 0.20, o[1] - S.ah * (0.26 + 0.18 * msxO3(q / 90)) * (1 - msxEz(msxPr(q, 330, 200)))], 1 - msxEz(msxPr(q, 380, 160)), { hz: 1.2 }); } msxPic(c, 'orb', fist[0], fist[1] - S.ah * 0.3, S.ah * 0.5, pu, 0, 1, 1, JAM2);
        // 巨大な焼き菓子が下から相手を持ち上げ、てっぺんでくだける。守られた時は壁で割れる
        const end = g ? 640 : 110, z = S.th * (g ? 0.95 : 0.8) * msxBk(q / 110), cx = g ? tx + S.d * S.th * 0.05 : S.tx - S.d * S.th * 0.72, cy = g ? ty + S.th * 0.42 : S.G - S.th * 0.4; if (q < end) { msxPic(c, 'orb', cx, cy, z * 1.5, 0.7, 0, 1, 1, JAM); msxPic(c, 'bqCookie', cx, cy, z, 1, S.d * 0.25 * Math.sin(q / 150), S.d < 0 ? 1 : -1, 1); }
        const v = q - end; if (v >= 0) { msxImp(c, cx, cy, v, S.th * 0.95, GOLD, '#fff2cc', 0.4); msxFly(c, S, g ? 20 : 12, v, { k: crumbs, x: cx, y: cy, an: g ? -Math.PI / 2 : S.d > 0 ? Math.PI : 0, sp: g ? 5.2 : 2.4, v: S.th * (g ? 0.85 : 0.7), g: S.th * 1.9, s: S.th * 0.12, life: 900, spin: 8, sd: 11 }); }
        if (g && q > 1010) { msxQuake(c, tx, S.G + 4, q - 1010, S.th * 0.9, 480); for (const s of [-1, 1]) msxPuff(c, tx + s * 10, S.G + 3, q - 1010, S.th * 0.30, s, 5); const u = msxPr(q, 1010, 380); if (u < 1) oval(c, tx, S.G + 3, S.th * (0.4 + 1.6 * msxO3(u)), 0.8 * (1 - u), JAM2, 1, 0.22); } } }],
    se: [['stomp', 'mb-p-stomp', -5, 0.8], ['bite', 'mb-p-bite', -3], ['power', 'mb-p-gather-l', -5, 1.2], ['hit', 'mb-p-hit-l', -4, 0.9], ['rise', 'mb-x-mel-chord', -8], ['crumble', 'mb-p-crumble', -5, 1.3], ['land', 'mb-p-thud-l', -4]],
  };

  // ---- 太鼓の付喪神「大太鼓の一打」: ドン、ドン、とばちで自分の面をたたいて輪をためる。大きくそって、ドドン! 金の音の輪が、3つ続けて相手をつき抜ける ----
  const D1 = '#ffb52e', D2 = '#fff0b8';
  // 太鼓の面と同じ、太い輪と細い輪
  T.bqSound = [240, 240, (x) => { for (const [r, w, a] of [[104, 20, 0.28], [104, 9, 1], [80, 4, 0.9]]) { x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = w; x.beginPath(); x.arc(120, 120, r, 0, TAU); x.stroke(); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; x.fillStyle = '#fff'; x.beginPath(); x.arc(120 + Math.cos(a) * 92, 120 + Math.sin(a) * 92, 3.2, 0, TAU); x.fill(); } }];
  MSX_FX_LIMBS.BqDrum = { p: [[0.80, 0], [1, 0], [1, 0.46], [0.90, 0.50], [0.865, 0.47], [0.86, 0.38], [0.84, 0.30], [0.80, 0.28]], o: [0.875, 0.45], t: [0.83, 0.02], e: 0.6 };
  const BEATS = [-860, -620, -400], WAVES = [0, 190, 380];
  // ばちの先: beat のたびに、上から面へふり下ろす。角度 0 = 立ち絵のまま
  const stick = (q) => { let a = 0; for (const b of BEATS) a = Math.max(a, msxI3(msxPr(q, b - 90, 90)) * (1 - msxEz(msxPr(q, b + 40, 90)))); return a - 0.35 * msxEz(msxPr(q, -330, 160)) * (1 - msxPr(q, -70, 60)) + 1.15 * msxI3(msxPr(q, -80, 80)) * (1 - msxEz(msxPr(q, 420, 300))); };
  M['bq:大太鼓の一打'] = {
    far: 1, len: 1300, stop: 90, hy: 0.5, pw: 4, num: [0, 0], limb: [-990, 760], m: WAVES, marks: { beat: BEATS, lift: -300, boom: 0, wave: [190, 380] }, glow: (q) => Math.min(1, Math.max(...BEATS.map((b) => (q >= b ? Math.exp(-(q - b) / 130) : 0)), 0.25 * msxPr(q, -860, 300) + msxEnv(q, -330, 760, 220, 300))),
    k: '-1000 | -950 r.06 y.03 | -860 d.03 r-.06 w1.08 h.94 i | -780 y.05 | -620 d.03 r-.06 w1.10 h.92 i | -540 y.06 | -400 d.03 r-.06 w1.12 h.90 i | -300 y.04 | -110 d-.16 y.16 r.22 w.94 h1.08 o | -60 d-.16 y.16 r.24 w.94 h1.08 | 0 d.16 y0 r-.16 w1.20 h.84 i | 110 d.10 r-.05 w.96 h1.05 | 190 d.10 w1.10 h.92 | 290 w.98 h1.03 | 380 w1.08 h.94 | 560 | 760 d0',
    rx: '-10 | 0 | 60 d.10 r.10 w.86 h1.06 l | 185 d.13 r.05 | 190 d.13 r.05 | 250 d.24 r.16 w.86 h1.06 l | 375 d.26 r.08 | 380 d.26 r.08 | 440 d.42 y.10 r.30 w.84 l | 640 d.52 y0 r.12 w1.14 h.86 i | 800 d.52 | 1240 d0', cam: '-1000 x.22 d.12 y.06 | -400 x.34 d.06 y.06 | -110 x.40 d.06 y.10 | 0 x.14 d.5 i | 380 x.12 d.62 | 1200 x0 d.5',
    p: [{ t: ['bqSound', 'note'],
      b: (c, S, q) => { dusk(c, S, 0.40 * msxEnv(q, -900, 820, 420, 320), '#24100c'); const o = S.pose(S.hit + q), x = S.ax + o.x, y = S.G - S.ah * 0.5 + (o.y || 0), e = msxPr(q, -330, 260) * (q < 0 ? 1 : 0); if (e > 0) { msxPic(c, 'orb', x, y, S.ah * (1.4 + 0.8 * e), e * 0.9, 0, 1, 1, D1); for (let i = 0; i < 3; i++) { const v = msxFr(q / 200 + i / 3); msxPic(c, 'bqSound', x, y, S.ah * (2.2 - 1.3 * v), e * v * 0.9, 0, 1, 1, D1); } }
        for (const [i, w] of WAVES.entries()) { const v = msxPr(q, w - 40, 620); if (v > 0 && v < 1) { oval(c, S.ax + S.d * Math.abs(S.tx - S.ax) * 0.5, S.G + 3, S.th * (0.6 + (2.6 - 0.4 * i) * msxO3(v)), 0.75 * (1 - v), D2, 1.25, 0.24); } } },
      f: (c, S, q) => { const o = S.pose(S.hit + q), x = S.ax + o.x, y = S.G - S.ah * 0.50 + (o.y || 0), face = [x - S.d * -S.ah * 0.08, y];
        if (S.limb && q > -990 && q < 760) { const s = S.pt(S.hit + q, (S.limb.o[0] - 0.5) * 2, 1 - S.limb.o[1]), n = S.pt(S.hit + q, (S.limb.t[0] - 0.5) * 2, 1 - S.limb.t[1]), an = Math.atan2(n[1] - s[1], n[0] - s[0]) - S.d * 1.05 * stick(q), L = Math.hypot(n[0] - s[0], n[1] - s[1]); msxLimb(c, S, q, [s[0] + Math.cos(an) * L, s[1] + Math.sin(an) * L], 1, { mid: 0 }); }
        for (const [i, b] of BEATS.entries()) { const v = q - b; if (v < 0 || v > 420) continue; const u = msxO3(v / 380), f = 1 - v / 420; msxPic(c, 'bqSound', face[0], face[1], S.ah * (0.5 + (0.7 + 0.22 * i) * u), f, 0, 1, 1, i > 1 ? D1 : D2); msxPic(c, 'orb', face[0], face[1], S.ah * 0.6, Math.exp(-v / 80), 0, 1, 1, D2); for (const s of [-1, 1]) msxPuff(c, x + s * S.ah * 0.2, S.G + 3, v, S.ah * 0.14, s, 2); }
        if (q < 0) return; const x0 = S.ax + S.d * S.ah * 0.30, x1 = live(S) ? S.tx + S.d * S.th * 1.5 : S.tx - S.d * S.th * 0.62, yy = S.G - S.th * 0.52;
        msxImp(c, x0, S.G - S.ah * 0.5, q, S.ah * 0.9, D1, D2, 0.3);
        for (const [i, w] of WAVES.entries()) { const v = q - w + 60; if (v < 0) continue; const u = Math.min(1, v / (live(S) ? 420 : 150)), a = (live(S) ? 1 - msxPr(u, 0.55, 0.45) : 1 - msxPr(v, 130, 90)) * msxPr(v, 0, 40); if (a <= 0) continue; for (let k = 3; k >= 0; k--) { const uu = Math.max(0, u - k * 0.055), X = msxLp(x0, x1, uu), z = S.th * (0.62 + 0.95 * uu) * (1 + 0.14 * i); if (k) msxPic(c, 'bqSound', X, yy, z, a * 0.22, 0, 0.40, 1, D1); else { msxPic(c, 'orb', X, yy, z * 1.05, a * 0.45, 0, 0.45, 1, D1); msxPic(c, 'bqSound', X, yy, z * 1.05, a, 0, 0.42, 1, D1); msxPic(c, 'bqSound', X, yy, z, a, 0, 0.40, 1, i === 2 ? '#ffffff' : D2); } } msxPuff(c, msxLp(x0, x1, u), S.G + 4, v - 40, S.th * 0.26, S.d, 4); }
        if (live(S)) for (const [i, w] of WAVES.entries()) { msxHit(c, S, q - w, S.tx + S.rx(q).x, yy, { c1: D1, c2: D2, pw: i === 2 ? 4 : 2, t: 'blow' }); msxFeet(c, S, q - w, { pw: 1 + i, x: S.rx(q).x }); } } }],
    se: [['beat', 'su-drum', -7], ['beat', 'mb-p-stomp', -9, 1.1], ['lift', 'mb-p-swing-l', -9, 0.8], ['boom', 'su-drum', -1, 0.72], ['boom', 'mb-p-crash', -7, 0.8], ['wave', 'su-drum', -6, 0.85], ['wave', 'mb-p-through', -9, 0.8]],
  };

  // ---- 大岩のペザンテ「掌打」: 体のひびに火がともる。手のひらを大地へたたきつけると、赤いひびが相手の足もとまで走り、岩の柱が突き上げる ----
  const LAVA = '#ff7a1e', LAVA2 = '#ffd888', SLAM = -210;
  // 立ち絵と同じ色の岩の柱(左が明るい面・右が影の面・根もとに火のひび)
  for (let k = 0; k < 2; k++) T[`bqRock${k}`] = [130, 260, (x) => { const fc = (f, d) => { const p = new Path2D(d); x.fillStyle = x.strokeStyle = f; x.lineWidth = 1.2; x.fill(p); x.stroke(p); }; const [tx, ty] = k ? [78, 6] : [52, 4]; fc('#4a4034', `M6 260L18 120L${tx - 16} 38L${tx} ${ty}L${tx + 22} 46L112 130L124 260Z`); fc('#a39580', `M10 260L21 122L${tx - 14} 40L${tx - 1} ${ty + 5}L${tx + 4} 90L58 260Z`); fc('#c3b69d', `M21 122L${tx - 14} 40L${tx - 1} ${ty + 5}L${tx - 2} 84L36 132Z`); fc('#7d705e', `M${tx + 4} 90L${tx - 1} ${ty + 5}L${tx + 20} 48L92 128L84 260L58 260Z`); fc('#5d5244', `M${tx + 20} 48L110 131L121 260L84 260L92 128Z`); fc('#8f826e', 'M36 132L58 118L64 180L40 200Z'); x.lineCap = x.lineJoin = 'round'; for (const [w, s] of [[11, 'rgba(255,110,20,.45)'], [5.5, '#ff9a34'], [2.2, '#fff0b4']]) { x.strokeStyle = s; x.lineWidth = w; x.stroke(new Path2D(`M62 262L54 214L72 178L60 140L${tx + 4} 100M72 178L94 158M54 214L34 194`)); } }];
  const crackAt = (S, u) => { const x0 = S.ax + S.d * (S.reachX * 0.12 + S.ah * 0.34), x1 = S.tx + S.d * S.tw * 0.25; return [msxLp(x0, x1, u), S.G + 6 + (H(Math.round(u * 11) * 3 + 1) - 0.5) * S.th * 0.10]; };
  const ROCKS = [[-0.42, 0.62, 0, -0.30, 60], [0.40, 0.74, 1, 0.26, 40], [0.02, 1.0, 0, 0.03, 0], [-0.20, 0.52, 1, -0.14, 20], [0.24, 0.50, 0, 0.12, 30]];
  M['bq:掌打'] = {
    len: 1350, stop: 120, hy: 0.85, pw: 4, num: [0, 1], limb: [-960, 640], m: [0, 830], gm: [0], marks: { kindle: -940, lift: -480, slam: SLAM, run: -200, erupt: 0, crumble: 560, land: 830 }, glow: (q) => Math.min(1.6, 0.4 * msxPr(q, -960, 200) + 1.2 * msxEnv(q, -760, 760, 420, 400)),
    k: '-1000 | -760 w1.05 h.95 | -480 w1.02 h1.02 r.05 | -330 d-.06 y.02 r.14 w.96 h1.07 o | -290 d-.06 y.02 r.14 w.96 h1.07 | -210 x.12 r-.20 w1.18 h.80 i | 0 x.12 r-.20 w1.17 h.81 | 480 x.12 r-.18 w1.15 h.83 | 760 x.08 | 1060 x0',
    rx: '-200 | -190 y.01 r.03 | -90 y.01 r-.03 | 0 y0 | 60 y.30 h1.10 w.92 l | 330 y.92 r-.30 d.06 o | 480 y.92 r-.45 d.08 | 830 y0 d.14 r-.12 w1.40 h.58 i | 940 y.07 h1.02 | 1040 y0 | 1300 d0', cam: '-1000 x.24 d.06 y.10 | -480 x.40 d.04 y.10 | -290 x.36 d.08 y.10 | -210 x.24 d.25 i | -20 x.26 d.72 | 0 x.22 d.72 y.08 i | 330 x.10 d.7 y.25 | 830 x.24 d.78 y0 i | 1250 x0 d.5',
    p: [{ t: ['bqRock0', 'bqRock1'],
      b: (c, S, q) => { dusk(c, S, 0.46 * msxEnv(q, -960, 1080, 360, 340), '#1a0c10'); const x = S.ax + S.pose(S.hit + q).x, e = msxEnv(q, -900, -150, 420, 120); if (e > 0) { msxPic(c, 'orb', x, S.G - S.ah * 0.5, S.ah * 1.9, e * 0.8, 0, 1, 1, LAVA); for (let i = 0; i < 12; i++) { const v = msxFr(q / 700 + H(i)); msxPic(c, i % 3 ? 'dot' : `stone${i % 2}`, x + (H(i * 5) - 0.5) * S.ah * 1.1, S.G - v * S.ah * 0.95, S.ah * (i % 3 ? 0.028 : 0.07), e * msxEnv(v, 0, 1, 0.15, 0.4), i + q / 300, 1, 1, i % 3 ? LAVA2 : ''); } }
        // 走るひび: 黒い溝 → 火の色 → 白い芯
        const hd = msxPr(q, SLAM, -SLAM), a = msxEnv(q, SLAM, 1150, 10, 420); if (hd > 0 && a > 0) { const n = 11, P = []; for (let i = 0; i <= n; i++) if (i / n <= hd + 0.001) P.push(crackAt(S, i / n)); if (P.length > 1) for (const [k, w, t, al] of [['halo', 0.24, LAVA, 0.8], ['flat', 0.052, '#2a130a', 1], ['flat', 0.030, LAVA, 1], ['flat', 0.012, '#fff2c0', 1]]) msxStrip(c, P, S.th * w * 0.8, S.th * w, k, a * al, a * al, t); const h9 = P[P.length - 1]; if (hd < 1) { msxPic(c, 'orb', h9[0], h9[1], S.th * 0.5, 1, 0, 1, 1, LAVA2); } }
        const gl = msxEnv(q, -60, 900, 60, 400); if (gl > 0) { msxPic(c, 'crack', S.tx, S.G + 5, S.th * 0.46, gl); msxPic(c, 'orb', S.tx, S.G + 4, S.th * 1.7, gl * 0.95, 0, 1, 0.26, LAVA); }
        if (S.res !== 'evade') for (const [i, r] of ROCKS.entries()) if (i % 2 === 0) rock(c, S, q, r); },
      f: (c, S, q) => { if (S.limb && q > -960 && q < 640) { const s = S.pt(S.hit + q, (S.limb.o[0] - 0.5) * 2, 1 - S.limb.o[1]), up = msxEz(msxPr(q, -620, 260)), dn = msxI3(msxPr(q, SLAM - 80, 80)), bk = msxEz(msxPr(q, 420, 220)), t0 = msxTip(S, q), hi = [s[0] - S.d * S.ah * 0.02, s[1] - S.ah * 0.52], lo = [crackAt(S, 0)[0], S.G - S.ah * 0.06], u = up * (1 - dn), at = msxMix2(msxMix2(t0, hi, u), lo, dn * (1 - bk)); if (up > 0) msxLimb(c, S, q, at, 1, { hz: 1 + 0.30 * Math.max(u, dn * (1 - bk)) }); else msxLimb(c, S, q, t0, 1); msxPic(c, 'orb', at[0], at[1], S.ah * 0.42, msxEnv(q, -420, SLAM + 60, 180, 60) * 0.9, 0, 1, 1, LAVA); }
        const w = q - SLAM; if (w >= 0) { const [x, y] = crackAt(S, 0); msxImp(c, x, y - 6, w, S.ah * 0.62, LAVA, LAVA2, 0.3); for (const s of [-1, 1]) msxPuff(c, x, S.G + 4, w, S.ah * 0.24, s, 4); msxFly(c, S, 9, w, { k: ['stone0', 'stone1', 'stone2'], x, y, an: -Math.PI / 2, sp: 2.4, v: S.ah * 0.40, g: S.ah * 0.7, s: S.ah * 0.075, life: 620, spin: 5, sd: 4 }); for (let i = 1; i < 6; i++) { const [cx, cy] = crackAt(S, i / 6), v = w - i / 6 * -SLAM; if (v > 0 && v < 320) msxFly(c, S, 3, v, { k: ['stone1', 'grit'], x: cx, y: cy, an: -Math.PI / 2, sp: 1.2, v: S.th * 0.24, g: S.th * 0.5, s: S.th * 0.05, life: 420, spin: 5, sd: i * 7 }); } }
        if (q < 0) return; const g = live(S); for (const [i, r] of ROCKS.entries()) if (i % 2) rock(c, S, q, r); const z = g ? 1 : 0.7; msxHit(c, S, q, S.tx - (g ? 0 : S.d * S.th * 0.7), S.G - S.th * 0.25, { c1: LAVA, c2: LAVA2, t: 'blow' }); for (const s of [-1, 1]) msxPuff(c, S.tx + s * 12, S.G + 4, q, S.th * 0.34 * z, s, 5);
        msxFly(c, S, g ? 18 : 12, q, { k: ['stone0', 'stone1', 'stone2'], x: S.tx - (g ? 0 : S.d * S.th * 0.75), y: S.G - S.th * 0.1, an: -Math.PI / 2, sp: 2.2, v: S.th * 1.15 * z, g: S.th * 1.7, s: S.th * 0.13, life: 950, spin: 6, sd: 21 }); msxFly(c, S, 16, q, { k: ['dot'], x: S.tx, y: S.G - S.th * 0.1, an: -Math.PI / 2, sp: 1.8, v: S.th * 1.4 * z, g: S.th * 1.1, s: S.th * 0.035, life: 900, sd: 33, c: LAVA2 });
        if (g && q > 830) { msxQuake(c, S.tx + S.rx(q).x, S.G + 4, q - 830, S.th * 0.9, 480); for (const s of [-1, 1]) msxPuff(c, S.tx + S.rx(q).x + s * 10, S.G + 3, q - 830, S.th * 0.30, s, 5); } } }],
    se: [['kindle', 'mb-p-hum-quake', -9], ['lift', 'mb-p-swing-l', -9, 0.6], ['slam', 'mb-p-crater', -5, 1], ['run', 'mb-p-crack', -5, 0.95], ['erupt', 'mb-p-crash', -3, 0.75], ['erupt', 'mb-p-hit-rock', -4, 0.8], ['crumble', 'mb-p-crumble', -5, 0.85], ['land', 'mb-p-thud-l', -5]],
  };
  // ---- ライガー「炎撃」(味方の技。社長 r1223-692「炎を纏って体当たりの系の技」): 低く構えて炎を体の前まで纏い、横を向いて駆け出し、炎の尾を引いたまま体ごと敵へぶつかる。敵は炎といっしょに吹き飛ぶ。火の柱は立てない(主役は、ぶつかる体) ----
  // 走る体は、合体技の四つ足の走り(39-beat-quest-combo-rig-run.jsx)を、技を出す前に4つの姿勢だけ焼いた物(row.run・39-beat-quest-bout.jsx)。炎の絵は、合体技の強い炎(社長 OK・r1223-685)と同じ物(row.sheets)
  const FIRE = ['#e2301a', '#ff9426', '#fff0b4'], POW = (k, w, h, f) => [w, h, (x) => { const v = beatQuestPowerPic(k); if (!v) return; x.imageSmoothingQuality = 'high'; x.drawImage(v.im, ...v.r, 0, 0, w, h); if (f) f(x, v, w, h); }];
  for (let i = 0; i < 6; i++) T[`bqpFire${i}`] = POW(`pwFire${i * 2}`, 238, 280);
  // 体の前にかぶせる炎: 中を薄く、ふちを濃く残す(顔と体が透けて見える)
  for (let i = 0; i < 3; i++) T[`bqpRim${i}`] = POW(`pwFire${i * 4}`, 200, 235, (x, v, w, h) => { x.globalCompositeOperation = 'destination-out'; for (const [z, a] of [[0.92, 0.42], [0.80, 0.52], [0.66, 0.60]]) { x.globalAlpha = a; x.drawImage(v.im, ...v.r, w * (1 - z) / 2, h * (1 - z) * 0.78, w * z, h * z); } });
  for (let i = 0; i < 4; i++) T[`bqRun${i}`] = POW(`run${i}`, 400, 330);
  T.bqpHeat = POW('pwHeat', 96, 96); T.bqpSmoke = POW('pwSmoke0', 120, 120); T.bqpSpark = POW('pwSpark', 60, 12);
  const WHOLE = [0, 0, 1, 1]; // 絵を升目に分けずに1枚で塗る(傾けた時、升目の継ぎ目に点の穴があかないように)
  // 炎1つ: 根もと (x, y)・幅 w・高さ h・傾き r(0 = 真上)。sd で、コマの進みと左右の向きをずらす。rim … 体の前にかぶせる薄い炎
  const blaze = (c, x, y, w, h, a, q, sd = 0, r = 0, rim = false) => { if (a <= 0.01 || h < 4) return; c.save(); c.a *= Math.min(1, a); c.translate(x, y); if (r) c.rotate(r); if (H(sd * 7 + 2) > 0.5) c.scale(-1, 1); c.img(rim ? `bqpRim${Math.floor((q + 4000) / 90 + sd * 2.6) % 3}` : `bqpFire${Math.floor((q + 4000) / 78 + sd * 2.6) % 6}`, -w / 2, -h * 0.94, w, h, WHOLE); c.restore(); };
  const glow = (c, x, y, h, a, sx = 1, sy = 1) => { if (a <= 0.01) return; c.add = 1; msxPic(c, 'bqpHeat', x, y, h, a, 0, sx, sy); c.add = 0; };
  // 火の粉: 下から上へゆれて昇る
  const embers = (c, n, x, y, w, h, a, q, z, sd = 0) => { if (a <= 0.01) return; for (let i = 0; i < n; i++) { const v = msxFr(q / (520 + 420 * H(i + sd)) + H(i * 3 + sd)), sx = Math.sin(v * 8 + i); msxPic(c, 'bqpSpark', x + (H(i * 5 + sd) - 0.5) * w + sx * w * 0.07, y - v * h, z * (1.1 - 0.6 * v), a * msxEnv(v, 0, 1, 0.12, 0.5), -Math.PI / 2 + 0.5 * Math.cos(v * 8 + i)); } };
  const DASH = -200, TURN = -500, STAND = 620; // 横を向く・駆け出す・正面へ戻る
  // 炎の強さ(ためる間)・駆けている強さ
  const wrap = (q) => (0.5 * msxEz(msxPr(q, -860, 260)) + 0.5 * msxEz(msxPr(q, TURN - 60, 200))) * (1 - msxPr(q, 200, 260)), rush = (q) => msxEnv(q, DASH - 40, 330, 80, 230);
  // 横を向いた体 [姿勢, 傾き, 横の伸び, 縦の伸び]。低く構える → 縮む → のびて宙を飛ぶ → ぶつかる → 踏みとどまる
  const bodyAt = (q) => { if (q < TURN || q >= STAND) return null; if (q < DASH) { const v = msxEz(msxPr(q, TURN, 220)); return [0, 0.05 + 0.06 * v, 1 + 0.06 * v, 1 - 0.13 * v]; } if (q < DASH + 45) return [1, 0.02, 1.04, 0.98]; if (q < 330) { const v = msxPr(q, 0, 70), w = msxEz(msxPr(q, 150, 170)); return [2, 0.17 + 0.05 * v - 0.16 * w, 1.10 - 0.14 * v * (1 - w) - 0.08 * w, 0.95 + 0.09 * v * (1 - w)]; } return [3, 0.02, 1.02, 0.97]; };
  const runner = (c, S, x, y, q, a = 1, tint = '') => { const P = bodyAt(q); if (!P || a <= 0.01) return; const z = S.ah / 280; c.save(); c.a *= a; c.tint = msxFxTint(tint); c.translate(x, y - S.ah * 0.42); c.rotate(P[1] * S.d); c.scale((S.d > 0 ? 1 : -1) * z * P[2], z * P[3]); c.img(`bqRun${P[0]}`, -205, -312 + 280 * 0.42, 400, 330, WHOLE); c.restore(); c.tint = 0; };
  // 体の場所: 当たった所では、頭が敵の体のまん中へ入る
  const spot = (S, q) => { const o = S.pose(S.hit + q); return [S.ax + (o.x || 0) + S.d * S.ah * 0.10 * msxEz(msxPr(q, DASH, -DASH)) * (1 - msxEz(msxPr(q, 330, STAND - 330))), S.G + (o.y || 0) - S.ah * 0.10 * msxHop(q, DASH, -DASH + 260)]; };
  M['bq:炎撃'] = {
    len: 1300, stop: 130, hy: 0.5, pw: 4, ht: 'blow', num: [0, 1], m: [0], marks: { kindle: -860, clad: TURN, dash: DASH, land: 700 }, hue: 'fire', brief: true, lag: 740, sheets: ['fire'], run: 'Tiger',
    k: `-1000 | -860 w1.06 h.93 | -760 w.99 h1.01 | ${TURN - 1} d-.06 w1.12 h.86 | ${TURN} a0 d-.06 l | ${DASH - 60} d-.42 o | ${DASH} d-.44 l | 0 x1.0 d0 i | 130 x1.02 | 330 x1.04 o | ${STAND - 1} x.92 | ${STAND} a1 x.92 w1.08 h.90 l | 1000 x0 w1 h1 | 1080 x0 w1.04 h.96 | 1200`,
    rx: '-10 | 0 | 40 d.06 r.20 w.80 h1.06 l | 120 d.08 r.24 w.80 h1.05 | 400 d.14 y.72 r.70 w1 h1 o | 680 d.22 y0 r1.15 w1.1 h.86 i | 770 d.24 y.07 r.7 | 860 d.24 y0 r.10 w1.14 h.86 | 1000 d.22 r.02 | 1270 d.1 r0', cam: `-1000 x.20 d.10 y.06 | ${TURN} x.30 d-.05 y.08 | ${DASH} x.26 d.10 y.08 | 0 x.24 d.80 y.08 i | 120 x.27 d.80 y.08 | 300 x.10 d1.05 y.14 | 420 x.05 d1.20 y.22 o | 620 x.06 d1.20 y.14 | 720 x.08 d1.05 y.02 i | 1240 x0 d.6`,
    p: [{ t: [0, 1, 2, 3, 4, 5].map((i) => `bqpFire${i}`).concat('bqpRim0', 'bqpRim1', 'bqpRim2', 'bqRun0', 'bqRun1', 'bqRun2', 'bqRun3', 'bqpHeat', 'bqpSmoke', 'bqpSpark'),
      b: (c, S, q) => { dusk(c, S, 0.55 * msxEnv(q, -860, 1000, 340, 320), '#220806'); const [x, y] = spot(S, q), e = wrap(q), run = rush(q), h = S.ah, d = S.d;
        // 駆けた跡の火: 低く、順に消える
        const x0 = S.ax - d * h * 0.3, x1 = S.tx - d * S.tw * 0.2; for (let i = 0; i < 6; i++) { const f = msxCl((i + H(i * 9 + 4) * 0.7) / 6), t = DASH + 30 + f * -DASH, a = msxEnv(q, t, t + 460 + 420 * H(i * 13 + 2), 60, 280), z = h * (0.30 + 0.34 * H(i * 5 + 1)) * msxO3((q - t) / 160); if (a > 0) { const px = msxLp(x0, x1, f); glow(c, px, S.G, z * 1.3, a * 0.8, 1.3, 0.3); blaze(c, px, S.G + 5, z * 0.95, z, a, q, i * 1.7 + 3, -d * 0.12); } }
        if (e > 0) { const g = 0.5 + 0.5 * e, st = 1 - run; glow(c, x, y - h * 0.45, h * 2.4 * g, e * 0.8); glow(c, x, S.G, h * 2.3 * g, e * 0.9 * st, 1, 0.24);
          if (st > 0) { blaze(c, x - d * h * 0.42, y + 4, h * 1.15 * g, h * 1.35 * g, e * st * 1.3, q, 1.3, -d * 0.16); blaze(c, x + d * h * 0.34, y + 4, h * 1.0 * g, h * 1.10 * g, e * st * 1.3, q, 2.9, d * 0.05); blaze(c, x - d * h * 0.04, y + 4, h * 1.5 * g, h * 1.70 * g, e * st * 1.3, q, 0.4, -d * 0.05); }
          // 駆ける間: 鼻先から後ろへ、体の長さの2倍の尾を引く
          if (run > 0) { const nx = x + d * h * 0.74, L = h * (2.2 + 0.8 * run); glow(c, x, y - h * 0.46, h * 2.2, run, 1.3, 1); blaze(c, nx - d * h * 0.16, y - h * 0.16, h * 1.0, L * 0.82, run, q, 3.1, -d * 1.55); blaze(c, nx - d * h * 0.14, y - h * 0.80, h * 1.05, L * 0.90, run, q, 5.2, -d * 1.45); blaze(c, nx, y - h * 0.48, h * 1.55, L * 1.08, run, q, 0.7, -d * 1.50); } }
        if (q < 0) return; const g = live(S), z = g ? 1 : 0.65, hx = S.tx - d * (g ? S.tw * 0.1 : S.th * 0.6), hy = S.G - S.th * 0.46;
        // ぶつかった所ではじける炎(体の後ろ): 前と上へ大きくふき出し、吹き飛ぶ敵を追って消える
        const u = msxPr(q, 0, 460); if (u < 1) { const k = (0.62 + 0.38 * msxO3(q / 150)) * z, a = 1 - msxEz(msxPr(q, 230, 230)); glow(c, hx + d * S.th * 0.2, hy, S.th * 3.0 * k, a); for (const [r, l, sd] of [[-0.55, 1.15, 1.1], [0.35, 1.55, 0.2], [1.05, 1.60, 2.3], [1.75, 1.25, 4.6]]) blaze(c, hx - d * S.th * 0.1, hy + S.th * 0.10, S.th * l * 0.85 * k, S.th * l * 1.1 * k, a, q, sd, r * d); }
        // 吹き飛ぶ敵の尾の火
        const v = msxEnv(q, 170, 700, 80, 260); if (g && v > 0) { const r = S.rx(q); blaze(c, S.tx + (r.x || 0), S.G + (r.y || 0) - S.th * 0.35, S.th * 0.85, S.th * 1.25, v, q, 6.6, -d * msxLp(1.35, 0.2, msxPr(q, 200, 480))); }
        for (let i = 0; i < 2; i++) { const w = msxPr(q, 260 + i * 130, 620); if (g && w > 0 && w < 1) msxPic(c, 'bqpSmoke', hx + d * (0.1 + 0.5 * i) * S.th, hy - S.th * (0.2 + 0.8 * w), S.th * (0.7 + 0.8 * w), 0.4 * Math.sin(Math.PI * w), w); } },
      f: (c, S, q) => { const [x, y] = spot(S, q), e = wrap(q), run = rush(q), h = S.ah, d = S.d;
        // 駆ける体と、1つ前の形の残り(体は敵の手前に出る。止め絵では、頭が敵の体へめりこむ)
        if (q > DASH && q < 40) for (const [t, a] of [[60, 0.22], [30, 0.36]]) if (q - t > DASH) { const s = spot(S, q - t); runner(c, S, s[0], s[1], q - t, a, '#ff8a2a'); }
        const gone = 1 - msxPr(q, STAND - 60, 60); runner(c, S, x, y, q, q > STAND - 60 ? Math.max(0.01, gone) : 1);
        if (e > 0) { const g = 0.55 + 0.45 * e, st = 1 - run, side = msxPr(q, TURN - 60, 120);
          // ためる間: 足もとの炎と、体の前へ回りこむ薄い炎
          if (st > 0) { blaze(c, x - d * h * 0.44, y + 9, h * 0.62 * g, h * 0.60 * g, e * st * 1.2, q, 4.4, -d * 0.12); blaze(c, x + d * h * 0.50, y + 9, h * 0.48 * g, h * 0.42 * g, e * st * 1.2, q, 6.1, d * 0.12); blaze(c, x - d * h * 0.10, y + 10, h * 1.45, h * 1.28 * g, e * st * side * 0.85, q, 1.8, -d * 0.10, true); }
          // 駆ける間: 鼻先で割れて、体の上と下を後ろへ流れる薄い炎
          if (run > 0) { const nx = x + d * h * 0.78; blaze(c, nx, y - h * 0.44, h * 1.42, h * 2.15, run * 0.85, q, 0.9, -d * 1.52, true); blaze(c, nx - d * h * 0.18, y - h * 0.04, h * 0.60, h * 1.55, run, q, 2.2, -d * 1.54); if (q < 40) glow(c, nx - d * h * 0.06, y - h * 0.44, h * 1.0, run * 0.7, 0.5, 1); }
          embers(c, 14, x - d * run * h * 0.6, y, h * 1.5, h * 1.5, e, q, h * 0.045); }
        if (q < 0) return; const g = live(S), z = g ? 1 : 0.65, hx = S.tx - d * (g ? S.tw * 0.12 : S.th * 0.6), hy = S.G - S.th * 0.46;
        // ぶつかった瞬間の光は小さく短く。主役は、敵へ重なる体と、その先へ抜ける炎
        const nose = x + d * h * 0.60, ny = y - h * 0.44; msxHit(c, S, q, nose, ny, { c1: FIRE[1], c2: FIRE[2], t: 'blow', s: 0.30 }); const u = msxPr(q, 0, 330); if (u < 1) { const k = (0.6 + 0.4 * msxO3(q / 120)) * z, a = 1 - msxEz(msxPr(q, 170, 160)); for (const [r, l, sd, up] of [[0.62, 0.95, 5.1, -0.22], [2.35, 0.85, 3.3, 0.24]]) blaze(c, nose + d * S.th * 0.08, ny + up * S.th, S.th * l * 0.72 * k, S.th * l * k, a, q, sd, r * d); blaze(c, nose + d * S.th * 0.12, ny, S.th * 0.95 * k, S.th * 1.0 * k, a * 0.8, q, 1.4, 1.5 * d, true); }
        msxFly(c, S, g ? 18 : 8, q - 60, { k: ['dot'], x: nose + d * S.th * 0.2, y: ny, an: d > 0 ? -0.5 : Math.PI + 0.5, sp: 2.2, v: S.th * 1.6 * z, g: S.th * 0.9, s: S.th * 0.034, life: 760, sd: 14, c: '#ffd070' });
        for (let i = 0; i < 3; i++) { const t = 340 + i * 80; if (q > t) { const s = spot(S, t); msxPuff(c, s[0] + d * h * 0.3, S.G + 4, q - t, h * (0.26 - 0.03 * i), d, 3); } } // 踏みとどまる足もとの砂
        if (g && q > 700) for (const s of [-1, 1]) msxPuff(c, S.tx + S.rx(q).x + s * 12, S.G + 3, q - 700, S.th * 0.34, s, 4); } }],
    se: [['kindle', 'mb-p-fire-s', -7], ['clad', 'mb-p-fire-in', -5], ['dash', 'mb-p-swing-l', -6, 0.9], ['dash', 'mb-p-fire', -6], ['hit', 'mb-p-hit-l', -3, 0.9], ['hit', 'mb-p-fire-l', -4], ['hit', 'mb-p-boom', -8], ['land', 'mb-p-thud-l', -5]],
  };
  // 岩の柱1本: r = [横の位置, 高さ, 絵, 傾き, 出る時刻]。守られた時は低く・早くくずれる
  function rock(c, S, q, [dx, h, k, an, at]) { const g = live(S), up = msxBk(msxPr(q, at - 10, 110)), dn = msxI3(msxPr(q, g ? 560 : 260, 260)); if (q < at - 10 || dn >= 1) return; const z = S.th * h * (g ? 1.12 : 0.8), x = S.tx + dx * S.th * (g ? 0.62 : 0.42) - (g ? 0 : S.d * S.th * 0.78), y = S.G + 8 - z * 0.5 * up + z * dn; c.save(); msxPic(c, `bqRock${k}`, x, y, z * Math.max(0.05, up), 1 - dn, an, 1, 1); c.restore(); }
})();
