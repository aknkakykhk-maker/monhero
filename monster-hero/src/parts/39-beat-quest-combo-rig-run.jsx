// ── 四つ足の子の、全力の走り(合体技の場面で共通) ──
// 正面だけの立ち絵から、横を向いた走りの体を組む。頭・耳・胸・尾・足の先は立ち絵の絵のまま。胴の横腹と、ももだけ、立ち絵の色で足す(染めた子にも合う)
// 1周(ph 0〜1): 後ろ足が着く 0.02 → ける 0.3 → のびて宙に浮く 0.39 → 前足が着く 0.5 → 抜く 0.76 → 縮んで宙に浮く 0.9。前の2本・後ろの2本は、少しだけずれて、ほぼ一緒に動く
// 使い方: const { run, feet } = beatQuestRunKit(K); run(o, 'Tiger', x, 地面, 高さ, ph, { look, skin, flip, rot, lag }) / 焼くのは stage の warm に beatQuestRunBake(X, o, 'Tiger', 光)
//   高さは body と同じ(立ち絵の背の高さ)。x は胴のまん中。flip: true で右を向く
const BEAT_QUEST_RUN = Object.freeze({
  Tiger: { ground: 893, cx: 610, S: [452, 640], P: [772, 618], leg: 'fl', legX: [392, 58], legTop: 625, cuff: [688, 726], white: [728, 838], whiteW: 88, chest: [505, 700], neck: [505, 420],
    fore: { len: [118, 116, 46], bend: 1 }, hind: { len: [118, 112, 78], bend: -1 } },
});
// 足の先の道。[1周の中の時, 付け根からの横(前が負), 地面からの高さ, 足先の向き(前が正)]
const BEAT_QUEST_RUN_PATH = Object.freeze({
  fore: [[0, -160, 0, 0.35], [0.12, -5, 0, 0], [0.24, 145, 0, -0.65], [0.36, 200, 90, -1.7], [0.52, 70, 135, -1.9], [0.68, -115, 140, -0.9], [0.85, -262, 105, 0.8]],
  hind: [[0, -170, 0, 0.55], [0.12, 0, 0, 0.35], [0.24, 175, 0, -0.45], [0.34, 285, 74, -1.15], [0.52, 205, 165, -1.15], [0.71, 0, 135, 0.1], [0.87, -175, 66, 0.75]],
});
const beatQuestRunAt = (path, q) => { const L = BEAT_QUEST_RUN_PATH[path], n = L.length; q -= Math.floor(q); let i = n - 1; while (L[i][0] > q) i--; const at = (j) => { const m = Math.floor(j / n), p = L[j - m * n]; return [p[0] + m, p[1], p[2], p[3]]; }, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), h = c[0] - b[0], u = (q - b[0]) / h, u2 = u * u, u3 = u2 * u, r = [0]; for (let k = 1; k < 4; k++) { const m0 = (c[k] - a[k]) / (c[0] - a[0]) * h, m1 = (d[k] - b[k]) / (d[0] - b[0]) * h; r[k] = (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1; } return [r[1], Math.max(0, r[2]), r[3]]; };
const beatQuestRunBake = (X, o, sp, skin) => {
  const box = X.turned || (X.turned = new Map()), id = `${sp}:${skin}:run`; if (box.has(id)) return box.get(id);
  const out = {}, R = BEAT_QUEST_RUN[sp]; box.set(id, out); if (!o || !R) return out;
  const parts = X.rig(X.bare(o, sp), sp, skin), part = (n) => parts.find((p) => p.n === n), z = 0.8, make = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); const x = c.getContext('2d'); x.scale(z, z); f(x, w, h); return c; };
  const pick = (n, u, v, d) => { const p = part(n); try { const q = p.cv.getContext('2d').getImageData(Math.round((u - p.b[0]) * p.cv.width / p.b[2]), Math.round((v - p.b[1]) * p.cv.height / p.b[3]), 1, 1).data; return q[3] > 200 ? [q[0], q[1], q[2]] : d; } catch (_) { return d; } };
  const rgb = (c, k = 1, a = 1) => `rgba(${c.map((q) => Math.round(Math.min(255, q * k))).join(',')},${a})`, poly = (x, c, L) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < L.length; i += 2) x.lineTo(L[i], L[i + 1]); x.closePath(); x.fill(); };
  const fur = pick('fl', 392, 640, [104, 84, 190]), furL = pick('fl', 350, 640, [92, 74, 175]), furR = pick('fl', 432, 640, [90, 72, 170]), top = pick('head', 505, 235, [134, 108, 214]), mane = pick('body', 480, 480, [92, 70, 176]), white = pick('body', 505, 620, [205, 220, 226]);
  // 足: 立ち絵の前足を、上(毛)・すね・先の3枚に分ける。上の下ふちは、立ち絵のぎざぎざの毛先。すねと先は、上の端をまるくして、重ねて曲げる
  // 横1列ずつ広さを変えて焼くので、ふちの線と丸みの影は立ち絵のまま残る
  const bell = (v, a, b) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); }, L0 = R.legX[0], LW = 150, LH = R.ground + 6 - R.legTop, gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const cutLeg = (keep) => make(LW, LH, (x) => { const p = part(R.leg); x.save(); x.translate(LW / 2 - L0, -R.legTop); x.drawImage(p.cv, ...p.b); x.restore(); try { const w = Math.ceil(LW * z), h = Math.ceil(LH * z), D = x.getImageData(0, 0, w, h), d = D.data, gate = (R.cuff[1] - R.legTop) * z; for (let i = 0; i < d.length; i += 4) { const y = (i / 4 / w) | 0, c = [d[i], d[i + 1], d[i + 2]], m = gap(c, fur), n = gap(c, white), k = y > gate ? 0 : Math.max(0, Math.min(1, (n / (m + n + 1) - 0.5) * 9)) * (y > gate - 46 * z ? Math.max(0, Math.min(1, (95 - m) / 30)) : 1) /* ふちの細い暗い線を、毛先の外へ残さない */, a = Math.max(0, Math.min(255, (d[i + 3] - 150) * 2.6)); /* うすい足もとの影は落とす */ d[i + 3] = keep ? a * k : a; } x.putImageData(D, 0, 0); } catch (_) { /* 読めない時は、そのまま */ } });
  const furry = cutLeg(true), plain = cutLeg(false), row = (x, c, y, sy, w, dx) => x.drawImage(c, 0, Math.max(0, Math.min(c.height - 1, Math.round(sy * z))), c.width, 1, dx - w / 2, y / z, w, 1.7 / z), rows = (h, f) => { for (let i = 0, n = Math.ceil(h * z); i < n; i++) f(i, i / z); };
  // もも・二の腕: 付け根が [100, 64]、ひじ(ひざ)が [100, 64 + 長さ]。上は毛の色で足す
  const upper = (len, wide) => make(200, 64 + len + 40, (x, w, h) => { const base = make(LW, h, (q) => { const at = 64 + len - (R.cuff[0] - R.legTop); q.drawImage(furry, 0, at, LW, LH); q.globalCompositeOperation = 'destination-over'; const f = q.createLinearGradient(LW / 2 - R.legX[1], 0, LW / 2 + R.legX[1], 0); f.addColorStop(0, rgb(furL)); f.addColorStop(0.5, rgb(fur)); f.addColorStop(1, rgb(furR)); q.fillStyle = f; q.fillRect(LW / 2 - R.legX[1], 0, R.legX[1] * 2, at + 3); }); rows(h, (i, y) => { const v = y / (64 + len), [k, dx] = wide(v), r = y < 64 ? Math.sqrt(Math.max(0.0001, 1 - ((64 - y) / 64) ** 2)) : 1; row(x, base, i, y, LW * k * r, 100 + dx); }); });
  // すね: 立ち絵の白い所を、上下の端をまるめてのばす
  const shin = (len, w0, w1) => make(120, len + 60, (x, w, h) => rows(h, (i, y) => { const v = Math.max(0, Math.min(1, (y - 30) / len)), W = w0 + (w1 - w0) * bell(v, 0, 0.85), r = W / 2, e = y < 30 ? Math.min(1, (30 - y) / r) : y > len + 30 ? Math.min(1, (y - len - 30) / r) : 0; row(x, plain, i, R.white[0] - R.legTop + (R.white[1] - R.white[0]) * v, W / R.whiteW * LW * Math.sqrt(1 - e * e), 60); }));
  // 足の先: 前へふくらむ
  const paw = (len, w0) => make(140, len + 36, (x, w, h) => rows(h, (i, y) => { const v = Math.max(0, (y - 30) / (len + 6)), r = w0 / 2, e = y < 30 ? Math.min(1, (30 - y) / r) : 0, k = bell(v, 0.35, 0.85); row(x, plain, i, R.white[1] - R.legTop + (R.ground + 4 - R.white[1]) * v, (w0 + 24 * k) / R.whiteW * LW * Math.sqrt(1 - e * e), 70 - 9 * k); }));
  const dark = (c) => { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const x = q.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#2a2070'; x.globalAlpha = 0.3; x.fillRect(0, 0, q.width, q.height); return q; };
  const melt = (c, a, b) => { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; const x = q.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'destination-out'; const f = x.createLinearGradient(0, a * z, 0, b * z); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); x.fillStyle = f; x.fillRect(0, 0, q.width, b * z); return q; };
  const set = (F, wide, w0, w1, w2) => { const [a, b, c] = R[F].len, U = upper(a, wide), S = shin(b, w0, w1), W = paw(c, w2); out[F] = [melt(U, 6, 92), S, melt(W, 8, 34)]; out[`${F}D`] = [dark(U), dark(S), dark(out[F][2])]; };
  set('fore', (v) => [1.25 - 0.4 * bell(v, 0.2, 0.95), 0], 84, 62, 66); set('hind', (v) => [1.62 - 0.78 * bell(v, 0.25, 0.92), 8 * bell(v, 0.1, 0.4) * (1 - bell(v, 0.5, 0.9))], 82, 56, 60);
  // 胴の横腹: 左が前。上は明るく、腹へ暗く。背と尻に、後ろへ流れる毛の房
  out.side = make(560, 330, (x) => { const g = x.createLinearGradient(0, 40, 0, 300); g.addColorStop(0, rgb(top, 1.02)); g.addColorStop(0.32, rgb(fur, 1.04)); g.addColorStop(0.75, rgb(fur, 0.84)); g.addColorStop(1, rgb(fur, 0.72));
    x.fillStyle = g; x.beginPath(); x.moveTo(96, 24); x.bezierCurveTo(112, 34, 130, 40, 150, 40); x.lineTo(212, 46); x.lineTo(290, 46); x.lineTo(362, 26); x.lineTo(350, 47); x.bezierCurveTo(420, 48, 476, 66, 500, 100); x.lineTo(552, 112); x.lineTo(518, 132); x.lineTo(556, 166); x.lineTo(522, 172); x.bezierCurveTo(520, 236, 478, 268, 420, 262); x.bezierCurveTo(340, 240, 250, 262, 180, 280); x.lineTo(60, 284); x.closePath(); x.fill();
    x.globalCompositeOperation = 'source-atop'; x.filter = 'blur(16px)'; x.fillStyle = rgb(top, 1.08, 0.45); x.beginPath(); x.ellipse(405, 112, 86, 40, 0.24, 0, 7); x.fill(); x.fillStyle = rgb(mane, 0.5, 0.6); x.beginPath(); x.ellipse(70, 170, 100, 170, 0, 0, 7); x.fill(); x.filter = 'none';
    // 横腹の毛の房: 立ち絵のたてがみと同じ、先のとがった面。下に、やわらかい影
    const tuft = (u, v, l, d, a) => { const p = [0, -d, l * 0.55, -d * 0.62, l, 0, l * 0.5, d * 0.5, 0, d]; x.save(); x.translate(u, v); x.rotate(a); x.save(); x.translate(-2, 9); x.filter = 'blur(7px)'; poly(x, rgb(mane, 0.62, 0.55), p); x.restore(); const q = x.createLinearGradient(0, -d, l * 0.2, d); q.addColorStop(0, rgb(v < 130 ? top : fur, 1.0)); q.addColorStop(1, rgb(fur, v < 130 ? 0.98 : 0.86)); poly(x, q, p); x.restore(); };
    for (const q of [[168, 196, 112, 30, 0.02], [150, 140, 118, 34, -0.02], [140, 92, 104, 30, -0.05]]) tuft(...q); x.globalCompositeOperation = 'source-over'; });
  // 胸: 立ち絵の胸の毛。足の付け根と、後ろのふちをとかして、横腹へつなぐ
  const chest = (swap) => { const p = part('body'); return { b: p.b, cv: make(p.b[2], p.b[3], (x, w, h) => { x.drawImage(swap || p.cv, 0, 0, w, h); x.globalCompositeOperation = 'destination-out'; x.translate(-p.b[0], -p.b[1]); const f = x.createLinearGradient(606, 0, 664, 0); f.addColorStop(0, '#0000'); f.addColorStop(1, '#000'); x.fillStyle = f; x.fillRect(600, 478, 200, 400); poly(x, '#000', [760, 360, 668, 360, 712, 392, 676, 400, 704, 430, 662, 436, 690, 470, 640, 478, 760, 480]); /* 足の付け根は、毛先の形に切る */ poly(x, '#000', [760, 536, 668, 544, 646, 604, 634, 574, 614, 650, 598, 612, 578, 684, 560, 640, 540, 720, 540, 900, 760, 900]); poly(x, '#000', [280, 584, 314, 590, 328, 640, 344, 690, 330, 740, 280, 740]); }) }; };
  // 尾: 切り口と、となりの後ろ足の白い所を落とす
  { const p = part('tail'); out.tail = make(p.b[2], p.b[3], (x, w, h) => { x.drawImage(p.cv, 0, 0, w, h); x.globalCompositeOperation = 'destination-out'; x.translate(-p.b[0], -p.b[1]); poly(x, '#000', [640, 588, 702, 604, 716, 660, 726, 720, 640, 720]); const f = x.createLinearGradient(692, 0, 702, 0); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); x.fillStyle = f; x.fillRect(640, 486, 90, 240); poly(x, '#000', [640, 380, 706, 380, 752, 452, 704, 462, 722, 487, 640, 487]); }); }
  out.pad = [rgb(fur, 0.9), rgb(fur, 0.72)];
  out.chest = chest(null); out.chestOf = (k, cv) => out[`c${k}`] || (out[`c${k}`] = chest(cv).cv);
  return out;
};
const beatQuestRunKit = (K) => { const { g } = K, X = K.X;
  // 曲がる帯: 縦の絵を、点の列に沿って輪切りで置く。曲がる所は、となりの輪切りとの境を角の2等分の線で切りそろえる(重なりも、すきまも出ない)。P … [[x, y, 絵の縦の所 0〜1, 太さ], …]
  const ribbon = (cv, w, h, P) => { const n = P.length - 1, an = [], kz = cv.height / h; for (let i = 0; i < n; i++) an[i] = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]) - Math.PI / 2; const wrap = (q) => Math.atan2(Math.sin(q), Math.cos(q));
    for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.01) continue; const k = (a[3] + b[3]) / 2, m = w * k / 2, t0 = i ? Math.tan(wrap(an[i - 1] - an[i]) / 2) : 0, t1 = i < n - 1 ? Math.tan(wrap(an[i + 1] - an[i]) / 2) : 0, e0 = i ? Math.abs(t0) * m + 1 : 0, e1 = i < n - 1 ? Math.abs(t1) * m + 2 : 0, sv = (b[2] - a[2]) * h / l, s0 = Math.max(0, a[2] * h - e0 * sv), s1 = Math.min(h, b[2] * h + e1 * sv);
      g.save(); g.translate(a[0], a[1]); g.rotate(an[i]); if (e0 || e1) { const y0 = i ? 0 : -9, y1 = i < n - 1 ? l + 0.9 : l + 9; g.beginPath(); g.moveTo(-m, y0 - t0 * m); g.lineTo(m, y0 + t0 * m); g.lineTo(m, y1 + t1 * m); g.lineTo(-m, y1 - t1 * m); g.closePath(); g.clip(); } g.drawImage(cv, 0, s0 * kz, cv.width, (s1 - s0) * kz, -m, (s0 / h - a[2]) * h / sv, w * k, (s1 - s0) / sv); g.restore(); } };
  // 付け根・ひじ(ひざ)・手首(かかと)・先の4点。先の向きを決め、残りの2本は長さから曲がりを出す
  const joints = (F, x, y, tx, ty, th) => { const [A, B, C] = F.len, wx = tx + Math.sin(th) * C, wy = ty - Math.cos(th) * C, dx = wx - x, dy = wy - y, d = Math.hypot(dx, dy), k = Math.max(1, d / (A + B) * 1.015), a = A * k, b = B * k, dd = Math.max(Math.abs(a - b) + 1, d), c = Math.max(-1, Math.min(1, (a * a + dd * dd - b * b) / (2 * a * dd))), an = Math.atan2(dy, dx) - F.bend * Math.acos(c); return [[x, y], [x + Math.cos(an) * a, y + Math.sin(an) * a], [wx, wy], [tx, ty]]; };
  // 足1本: 先 → すね → 上の順に重ねる
  const limb = ([U, S, W], J) => { const put = (c, a, b, x0, y0) => { const s = Math.hypot(b[0] - a[0], b[1] - a[1]), l = c === U ? c.height / Z8 - 104 : c === S ? c.height / Z8 - 60 : c.height / Z8 - 36; g.save(); g.translate(...a); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2); g.scale(1, s / l); g.drawImage(c, -x0, -y0, c.width / Z8, c.height / Z8); g.restore(); }, Z8 = 0.8; put(S, J[1], J[2], 60, 30); put(W, J[2], J[3], 70, 30); put(U, J[0], J[1], 100, 64); };
  // 1周の中の体の形
  const shape = (R, ph) => { const w = (c) => Math.cos((ph - c) * Math.PI * 2), e = w(0.39), up = w(0.17), fl = Math.cos((ph - 0.395) * Math.PI * 4), y = -20 - 26 * fl; return { e, up, fl, S: [R.S[0] - 26 * e, R.S[1] + y - 24 * up + 8 * e], P: [R.P[0] + 46 * e, R.P[1] + y + 26 * up + 6 * e], arch: -34 + 40 * e }; };
  const LEGS = [['hindD', 'hind', 0, -30, -4], ['foreD', 'fore', 0.47, -34, -6], ['hind', 'hind', 0.055, 0, 0], ['fore', 'fore', 0.525, 20, 0]];
  const run = (o, sp, x, foot, h, ph, { look = 'side', skin = 'im', flip = true, rot = 0, sx = 1, sy = 1, a = 1, lag = 0.09 } = {}) => { const R = BEAT_QUEST_RUN[sp]; if (!o || !R || a <= 0) return; ph -= Math.floor(ph); const A = beatQuestRunBake(X, o, sp, skin); if (!A.fore) return;
    const M = shape(R, ph), Z = shape(R, ph - lag), z = h / X.boxOf(sp)[3], swap = look && sp === 'Tiger' ? beatQuestTigerFace(X, o, skin, look) : {}, list = X.rig(X.bare(o, sp), sp, skin), part = (n) => list.find((p) => p.n === n);
    g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot); g.rotate(rot); g.scale((flip ? -1 : 1) * z * sx, z * sy); g.translate(-R.cx, -R.ground);
    const at = (p, to, r, kx, ky, cv) => { g.save(); g.translate(...to); g.rotate(r); g.scale(kx, ky); g.translate(-p.at[0], -p.at[1]); g.drawImage(cv || p.cv, ...p.b); g.restore(); };
    const leg = ([cv, F, off, dx, dy]) => { const f = R[F], [px, py, th] = beatQuestRunAt(F, ph - off), b = F === 'fore' ? M.S : M.P; limb(A[cv], joints(f, b[0] + dx, b[1] + dy, (F === 'fore' ? R.S : R.P)[0] + dx + px, R.ground - 6 + (dy < 0 ? -8 : 0) - py, th)); };
    const tl = part('tail'); at(tl, [M.P[0] + 26 - 12 * M.e, M.P[1] - 52 - 4 * M.e], -0.2 + 0.34 * Z.up - 0.14 * Z.e, 1.04 + 0.05 * Z.e, 0.92, A.tail);
    leg(LEGS[0]); leg(LEGS[1]);
    { // 奥の腹と腰: 足を大きく動かした時に、すきまから後ろの景色が透けないように
      const oval = (c, u, v, a0, b0, q = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(u, v, a0, b0, q, 0, 7); g.fill(); }; oval(A.pad[1], (M.S[0] + M.P[0]) / 2 - 10, (M.S[1] + M.P[1]) / 2 - 4 - 22 * M.e, (M.P[0] - M.S[0]) / 2, 54 - 12 * M.e, 0.05); oval(A.pad[0], M.P[0] + 8, M.P[1] + 2, 88, 78); }
    { // 胴: 背骨に沿って曲げる。のびると細く、縮むと太く
      const a0 = [M.S[0] - 70, M.S[1] - 60], b0 = [M.P[0] + 88, M.P[1] - 52], c0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2 + M.arch * 2], n = 14, P = []; for (let i = 0; i <= n; i++) { const u = i / n, m = 1 - u; P.push([m * m * a0[0] + 2 * m * u * c0[0] + u * u * b0[0], m * m * a0[1] + 2 * m * u * c0[1] + u * u * b0[1], u, 1.02 - 0.09 * M.e]); } ribbon(A.belly || (A.belly = turn90(A.side)), 330, 560, P); }
    leg(LEGS[2]); leg(LEGS[3]);
    { const p = A.chest, c = look && swap.body ? A.chestOf(look, swap.body) : p.cv; g.save(); g.translate(M.S[0] + 40, M.S[1] + 40); g.rotate(-0.05 - 0.06 * M.up); g.scale(0.84, 0.97 - 0.02 * M.e); g.translate(-R.chest[0], -R.chest[1]); g.drawImage(c, ...p.b); g.restore(); }
    { const N = [M.S[0] + 4 - 18 * M.e, M.S[1] - 232 + 16 * Z.fl], r = -0.05 - 0.12 * Z.up; g.save(); g.translate(...N); g.rotate(r); g.translate(-R.neck[0], -R.neck[1]); for (const [n, s] of [['el', 1], ['er', -1]]) { const p = part(n); at(p, p.at, s * 0.1 * Z.fl + 0.05, 1, 1); } const p = part('head'); g.drawImage(swap.head || p.cv, ...p.b); g.restore(); }
    g.restore(); };
  const turn90 = (c) => { const q = document.createElement('canvas'); q.width = c.height; q.height = c.width; const x = q.getContext('2d'); x.translate(q.width, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0); return q; };
  return { run, shape };
};
