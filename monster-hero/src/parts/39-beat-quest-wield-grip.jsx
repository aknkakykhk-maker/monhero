// ── ビートクエスト: 体験版の3体の持ち方(社長 r1223-638「3体の持ち方を作る」・r1223-637「持ち手がへんだね」) ──
// モッチー = 手で握る(腕を上げ、指が柄の手前へ回る)/ ライガー = 口でくわえる(下あごが開き、牙が柄の手前に来る)/ スエゾー = 舌で巻く(舌が柄を2周する)
// 元の絵は描き直さない・縮めない。足すのは小さい部品だけで、色はその子の絵(染めた時は染めた色)から取る
// 座標は、元の絵の画素のまま(絵の左が相手の側)。部品は用意の時に1度だけ焼き、毎コマは並べるだけ
const BEAT_QUEST_GRIP_KIDS = {
  // S 肩・H 手のひらの中心(元の絵の、腕を下げた形での場所)・arm 腕の形・torso 腕を抜いた後に元の絵へ戻す胴・rest 立っている時の腕の向き(度・0 = 相手の方・90 = 真下)
  Mocchi: {
    how: 'hand', box: [187, 52, 660, 903], iw: 1024, hw: 0.052, size: 1.0, S: [312, 412], H: [231, 640], rest: 48, foot: 953,
    arm: [[323, 383], [312, 391], [298, 409], [279, 439], [257, 472], [235, 508], [215, 548], [200, 590], [190, 632], [187, 662], [191, 682], [203, 693], [224, 695], [243, 690], [252, 681], [267, 679], [278, 668], [280.5, 654], [279.5, 610], [280.5, 560], [286, 512], [293, 468], [300, 434], [311, 408], [324, 388]],
    cut: 648, torso: [[326, 381], [325, 388], [312, 407], [301, 433], [294, 468], [287, 512], [281.3, 560], [280.3, 610], [281.3, 655], [284, 690], [290, 740], [430, 740], [430, 381]],
    c: { base: [235, 600], hi: [232, 556], lo: [290, 440], ln: [188, 650] },
  },
  // M くわえる所・open 下あごの開き・chin 口の線と、あごの下の線(x, 線の y, あごの y)
  Tiger: {
    how: 'mouth', box: [254, 150, 739, 747], iw: 1024, hw: 0.045, size: 0.9, M: [505, 412], open: 28, half: 68, below: 404, foot: 895, line: 393, chin: 434,
    // 爪・手甲は、両方の前足にはめる。at 足首の場所・r 足の太さの半分・up ここから下の足を、はめ口の手前に重ねる
    paw: { how: 'paw', at: [[386, 840], [615, 840]], r: 31, up: 720 },
    c: { base: [505, 378], hi: [440, 372], lo: [505, 424], ln: [505, 390] },
  },
  // T 舌の付け根・C 柄に巻く所(立っている時)
  Suezo: {
    how: 'tongue', box: [282, 261, 596, 775], iw: 1159, hw: 0.05, size: 0.92, T: [578, 700], C: [214, 768], foot: 1034, wide: 164, thin: 66, turns: 2, crease: 0.6,
    c: { base: [540, 730], hi: [540, 730], lo: [470, 690], ln: [400, 660] },
    // しっぽ(下の1本足)で持つ時: 足を体から抜き、同じ付け根から地面をはって柄に巻く
    tail: { how: 'tail', T: [580, 800], C: [352, 936], wide: 146, thin: 70, turns: 2, crease: 0, c: { base: [560, 905], hi: [560, 950], lo: [521, 880], ln: [518, 900] }, arm: [[494, 812], [500, 822], [540, 829], [580, 831.5], [620, 829], [660, 822], [668, 812], [668, 1046], [494, 1046]] },
  },
};
const beatQuestGripKid = (sp, form) => { const K = BEAT_QUEST_GRIP_KIDS[sp]; const F = beatQuestGripForm(sp, form); return K.tail && F.tail ? { ...K, ...K.tail } : K.paw && F.how === 'wear' ? { ...K, ...K.paw } : K; }; // その武器を持つ所の表
const beatQuestGripCuts = (K) => K.how === 'hand' || K.how === 'tail'; // 体の一部を抜いて、動かした形に替える持ち方
const beatQuestGripWide = (K, v) => K.thin + (K.wide - K.thin) * Math.max(0, 1 - v / 0.75) ** 1.35; // 舌・しっぽの太さ(付け根 → 巻く所)
// 体から、上げる方の腕を抜く(まわりの線ごと消してから、胴だけを元の絵へ戻す)。pic(x) … 元の絵をもう1度描く
const beatQuestGripErase = (x, K, pic) => { if (K.how === 'tail') { x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(488, 816); x.quadraticCurveTo(580, 847, 674, 816); x.lineTo(674, 1050); x.lineTo(488, 1050); x.closePath(); x.fill(); x.restore(); return; } x.save(); x.globalCompositeOperation = 'destination-out'; x.lineJoin = 'round'; x.lineWidth = 12; beatQuestGripLine(x, K.arm, true); x.fill(); x.stroke(); x.restore(); x.save(); beatQuestGripLine(x, K.torso, true); x.clip(); x.globalCompositeOperation = 'destination-over'; pic(x); x.restore(); }; // 足りない所だけを埋める(重ね直すと、切り口に薄い線が出る)
const beatQuestGripMix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
// 点の列を、なめらかな曲線で細かく取り直す
const beatQuestGripCurve = (P, n = 10) => { const R = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, u = t * t, v = u * t; R.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); } } R.push(P[P.length - 1]); return R; };
const beatQuestGripLine = (x, P, close) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (close) x.closePath(); };
// 丸い棒(指・舌)。P 中心の線・w(u) 太さ・C 色 { base, hi, lo, ln }・o.open = 根もとの側に線を引かない・o.crease 舌のまん中の筋
const beatQuestGripTube = (x, P0, w, C, o = {}) => {
  const P = beatQuestGripCurve(P0, 8), N = P.length, L = [], R = [], ang = []; for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, r = w(i / (N - 1)) / 2; ang.push(Math.atan2(b[1] - a[1], b[0] - a[0])); L.push([P[i][0] + nx * r, P[i][1] + ny * r]); R.push([P[i][0] - nx * r, P[i][1] - ny * r]); }
  const e = P[N - 1], er = w(1) / 2, ea = ang[N - 1], s = P[0], sr = w(0) / 2, sa = ang[0], path = (shut) => { x.beginPath(); L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.arc(e[0], e[1], er, ea + Math.PI / 2, ea - Math.PI / 2, true); for (let i = N - 1; i >= 0; i--) x.lineTo(R[i][0], R[i][1]); if (shut) { x.arc(s[0], s[1], sr, sa - Math.PI / 2, sa - Math.PI * 1.5, true); x.closePath(); } };
  x.save(); x.lineJoin = x.lineCap = 'round'; path(!o.open); x.fillStyle = o.fill || C.base; x.fill(); x.save(); x.clip();
  const side = o.side || 1, S = side > 0 ? L : R, T = side > 0 ? R : L; x.strokeStyle = C.lo; x.lineWidth = w(0.5) * (o.shade || 0.42); beatQuestGripLine(x, S); x.stroke(); // かげ
  if (o.crease) { x.strokeStyle = C.lo; x.lineWidth = w(0.3) * 0.09; beatQuestGripLine(x, P.slice(0, Math.round(N * (o.crease === true ? 1 : o.crease)))); x.stroke(); }
  const hl = P.map((p, i) => [p[0] + (T[i][0] - p[0]) * 0.52, p[1] + (T[i][1] - p[1]) * 0.52]), h0 = Math.floor(N * (o.h0 || 0.18)), h1 = Math.ceil(N * (o.h1 || 0.8)); x.globalAlpha = o.ha || 0.85; x.strokeStyle = C.hi; x.lineWidth = w(0.5) * (o.hw || 0.2); beatQuestGripLine(x, hl.slice(h0, h1)); x.stroke(); x.restore();
  path(!o.open); x.strokeStyle = C.ln; x.lineWidth = o.lw || 3; x.stroke(); x.restore();
};
// 部品を1度だけ焼く。im 出す色の立ち絵・W 直した武器(beatQuestWieldStraight)・k 元の絵の1画素を何画素で焼くか
//   戻り値 { L: { 名前: { cv, x, y, w, h } }, K, F }。武器と一緒に回る部品(fist・coil)は、握る所を 0,0・先の方を右とした座標
const beatQuestGripParts = (im, sp, form, W, k) => {
  const K = beatQuestGripKid(sp, form), z = (im.naturalWidth || im.width) / K.iw, L = {}, S = W.k, T = Math.min(K.how === 'mouth' ? 44 : 60, W.thick * K.box[3]); // S … 直した武器の1画素の細かさ
  const lay = (n, x0, y0, w, h, f) => { L[n] = { cv: beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(-x0, -y0); f(x); }), x: x0, y: y0, w: Math.ceil(w * k) / k, h: Math.ceil(h * k) / k }; }, pic = (x) => x.drawImage(im, 0, 0, K.iw, K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width));
  const g = beatQuestWieldCv(4, 4), gx = g.getContext('2d', { willReadFrequently: true }), at = ([x, y]) => { gx.clearRect(0, 0, 4, 4); gx.drawImage(im, (x - 2) * z, (y - 2) * z, 4 * z, 4 * z, 0, 0, 1, 1); return [...gx.getImageData(0, 0, 1, 1).data].slice(0, 3); }, cb = at(K.c.base), ch = at(K.c.hi), cl = at(K.c.lo), cn = at(K.c.ln), dark = ([x, y]) => { let m = null; for (let i = -8; i <= 8; i++) { gx.clearRect(0, 0, 4, 4); gx.drawImage(im, Math.round((x + i) * z), Math.round(y * z), 1, 1, 0, 0, 1, 1); const d = gx.getImageData(0, 0, 1, 1).data; if (d[3] > 200 && (!m || d[0] + d[1] + d[2] < m[0] + m[1] + m[2])) m = [d[0], d[1], d[2]]; } return m || at([x, y]); } /* 近くのいちばん濃い点(輪郭の線) */, wh = [255, 255, 255], bk = [40, 6, 20]; void S;
  if (K.how === 'hand') {
    // 線は元の絵の輪郭と同じ色と細さ(社長 r1223-656「丸い手に直す」)
    const [bx] = K.box, ln = dark(K.c.ln), C = { base: beatQuestGripMix(cb, cb, 0), lo: beatQuestGripMix(cb, cl, 0.55), ln: beatQuestGripMix(ln, ln, 0), rim: beatQuestGripMix(cb, wh, 0.85), soft: beatQuestGripMix(cb, wh, 0.35), crease: beatQuestGripMix(cl, ln, 0.3) }, lw = 1.9, g0 = Math.atan2(K.H[1] - K.S[1], K.H[0] - K.S[0]), l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]);
    // 腕: 元の絵の腕を切り、体の後ろに隠れていて細く見えていた肩の側を、手首と同じくらいの太さまで広げる
    const X0 = -56, X1 = l + 4, HH = 76, w0 = X1 - X0, flat = beatQuestWieldCv(w0 * k, HH * 2 * k, (x) => { x.scale(k, k); x.translate(-X0, HH); x.rotate(-g0); x.translate(-K.S[0], -K.S[1]); beatQuestGripLine(x, K.arm, true); x.clip(); pic(x); }), D = flat.getContext('2d').getImageData(0, 0, flat.width, flat.height).data, FW = flat.width, FH = flat.height, span = (i) => { let p = -1, q = -1; for (let y = 0; y < FH; y++) if (D[(y * FW + i) * 4 + 3] > 128) { if (p < 0) p = y; q = y; } return p < 0 ? null : [p, q + 1]; };
    let first = 0; while (first < FW - 1 && !(span(first) && span(first)[1] - span(first)[0] > 26 * k)) first++;
    const up = [], lo = [], wide = beatQuestWieldCv(FW, FH, (x) => { for (let i = 0; i < FW; i++) { const j = Math.max(i, first), q = span(j); if (!q) continue; const u = X0 + i / k, v = Math.max(0, Math.min(1, (u + 10) / l)), wd = Math.max((q[1] - q[0]) / k, 66 + 28 * v), m = ((q[0] + q[1]) / 2 / k - HH) * (0.35 + 0.65 * v), end = Math.max(0, Math.min(1, (X1 - 6 - u) / 26)), t = m - wd / 2; x.globalAlpha = end; x.drawImage(flat, j, q[0], 1, q[1] - q[0], i, (t + HH) * k, 1, wd * k); if (end > 0.45) { up.push([u, t]); lo.push([u, t + wd]); } } }); // 列ごとに太さを直してから、まとめて回す(回しながら並べると、すき間が網目に見える)
    lay('arm', bx - 110, 300, 330, 460, (x) => {
      x.save(); x.translate(K.S[0], K.S[1]); x.rotate(g0);
      x.save(); x.beginPath(); x.ellipse(l + 1, 0, 50, 49, 0, 0, 7); x.fillStyle = C.base; x.fill(); x.strokeStyle = C.rim; x.lineWidth = 6; x.stroke(); x.strokeStyle = C.ln; x.lineWidth = lw; x.stroke(); x.restore();
      x.drawImage(wide, X0, -HH, FW / k, FH / k);
      x.lineJoin = x.lineCap = 'round'; x.strokeStyle = C.ln; x.lineWidth = lw; const thin = (P) => P.filter((_, i) => i % Math.max(1, Math.round(12 * k)) === 0 || i === P.length - 1); for (const P of [up, lo]) { beatQuestGripLine(x, beatQuestGripCurve(thin(P), 6)); x.stroke(); } x.restore();
    }); flat.width = wide.width = 1;
    // 手: もちっとした丸い1つの形が、相手の側から柄の手前へ回る。指の切れ目は、短くうすい線を2本だけ
    const e = T / 2 + 27;
    lay('fist', -72, -72, 150, 150, (x) => {
      const P = [[52, 6], [46, e * 0.72], [24, e + 6], [-6, e + 9], [-34, e + 1], [-51, e * 0.5], [-54, 0], [-47, -e * 0.62], [-32, -e + 7], [-17, -e + 13], [-1, -e + 4], [15, -e + 12], [31, -e + 6], [47, -e * 0.55]], Q = beatQuestGripCurve([P[P.length - 1], ...P, P[0], P[1]], 8).slice(8, -8), f = x.createRadialGradient(-6, -14, 8, 0, 6, 74); f.addColorStop(0, C.soft); f.addColorStop(0.5, C.base); f.addColorStop(1, C.lo);
      x.lineJoin = x.lineCap = 'round'; beatQuestGripLine(x, Q, true); x.fillStyle = f; x.fill(); x.save(); x.clip(); x.strokeStyle = C.rim; x.lineWidth = 7; x.stroke(); x.restore(); beatQuestGripLine(x, Q, true); x.strokeStyle = C.ln; x.lineWidth = lw; x.stroke();
      x.strokeStyle = C.crease; x.lineWidth = 2.6; x.globalAlpha = 0.75; for (const [u, d] of [[-17, 25], [15, 24]]) { x.beginPath(); x.moveTo(u, -e + 14); x.quadraticCurveTo(u + 2, -e + 14 + d * 0.5, u - 1, -e + 14 + d); x.stroke(); }
    });
  } else if (K.how === 'paw') {
    // 足が筒の中へ入って見えるように、はめ口から上の足を、元の絵のまま手前へ重ねる
    K.at.forEach(([x0, y0], i) => lay(`leg${i}`, x0 - K.r - 6, K.up, K.r * 2 + 12, y0 - K.up + 14, (x) => { x.beginPath(); x.moveTo(x0 - K.r - 5, K.up); x.lineTo(x0 + K.r + 5, K.up); x.lineTo(x0 + K.r + 5, y0 - 26); x.quadraticCurveTo(x0, y0 + 6, x0 - K.r - 5, y0 - 26); x.closePath(); x.clip(); pic(x); }));
  } else if (K.how === 'mouth') {
    const mx = K.M[0], hw = K.half, need = K.open + Math.max(0, T - 30), v = (x) => Math.max(0, 1 - ((x - mx) / hw) ** 2), op = (x) => need * v(x) ** 0.8, C = { ln: beatQuestGripMix(at(K.c.ln), [84, 52, 22], 0.6), in: '#4a1220', tooth: '#fbfdff' }, top = (x) => K.line - 3 + 8 * Math.min(1, Math.abs(x - mx) / hw) ** 1.6, bot = (x) => top(x) + (need + 7) * v(x) ** 0.62, row = (f, d = 0) => { const R = []; for (let u = mx - hw + d; u <= mx + hw - d; u += 3) R.push([u, f(u)]); return R; };
    // 開いた口: 元の絵のあごを、縦の細い帯ごとに下げる。まん中ほど大きく開き、端は元のまま。元の口の線(茶色)より下だけを使う
    lay('jaw', mx - hw - 26, 376, hw * 2 + 52, 112, (x) => {
      const far = hw + 22, sh = (u) => need * Math.max(0, 1 - ((u - mx) / far) ** 2) ** 1.5; for (let u = mx - far; u < mx + far; u++) { const y0 = Math.abs(u - mx) < hw ? K.below : K.below + 2, d0 = Math.abs(u - mx) < hw ? bot(u) - 1 : y0, d1 = K.chin + 8 + sh(u); x.drawImage(im, u * z, y0 * z, 1.6 * z, (K.chin + 8 - y0) * z, u, d0, 1.6, d1 - d0); }
      beatQuestGripLine(x, [...row(top), ...row(bot).reverse()], true); x.fillStyle = C.in; x.fill(); x.save(); x.clip(); x.fillStyle = '#c4506a'; x.beginPath(); x.ellipse(mx, bot(mx) + 5, hw * 0.55, 15, 0, 0, 7); x.fill(); x.restore(); x.strokeStyle = C.ln; x.lineWidth = 3.4; x.lineJoin = x.lineCap = 'round'; beatQuestGripLine(x, row(bot)); x.stroke();
    });
    // 牙と上くちびる: 柄の手前
    lay('fang', mx - hw - 26, 376, hw * 2 + 52, 112, (x) => {
      x.lineJoin = x.lineCap = 'round'; const th = Math.max(25, T * 0.86), tooth = (u, w, y, h) => { x.beginPath(); x.moveTo(u - w, y); x.quadraticCurveTo(u - w * 0.72, y + h * 0.6, u, y + h); x.quadraticCurveTo(u + w * 0.72, y + h * 0.6, u + w, y); x.closePath(); x.fillStyle = C.tooth; x.fill(); x.strokeStyle = C.ln; x.lineWidth = 2.4; x.stroke(); };
      for (const s of [-1, 1]) { tooth(mx + s * hw * 0.44, 9.5, top(mx + hw * 0.44), th); const u = mx + s * hw * 0.66; tooth(u, 6.5, bot(u), -Math.min(19, th * 0.66)); }
      beatQuestGripTube(x, row(top, 1).filter((_, i) => i % 4 === 0), (q) => 2.4 + 3.4 * Math.sin(Math.PI * q), { base: C.ln, hi: C.ln, lo: C.ln, ln: C.ln }, { lw: 0.6 });
    });
  } else {
    const C = { base: beatQuestGripMix(cb, cb, 0), hi: beatQuestGripMix(ch, wh, 0.55), lo: beatQuestGripMix(cl, cl, 0), ln: K.how === 'tail' ? beatQuestGripMix(dark(K.c.ln), bk, 0) : beatQuestGripMix(cn, bk, 0.2) }, w = K.thin, r = T / 2 + 9, st = w * 0.92, two = (beatQuestGripForm(sp, form).turns || K.turns) === 2, rows = two ? [-0.5, 0.5] : [-1, 0, 1]; L.C = C; L.st = two ? st * 0.5 : st; L.in = st * 0.4; L.r = r;
    lay('coilB', -110, -100, 230, 200, (x) => { for (const i of two ? [0] : [-0.5, 0.5]) beatQuestGripTube(x, [[(i - 0.42) * st, r - 4], [i * st, 0], [(i + 0.42) * st, -r + 4]], () => w * 0.86, { ...C, base: C.lo }, { shade: 0.2, ha: 0.01 }); });
    lay('coilF', -110, -100, 230, 200, (x) => { for (const i of rows) { const u = i * st, end = i === rows[rows.length - 1]; beatQuestGripTube(x, end ? [[u + st * 0.4, -r + 2], [u, 0], [u + 4, r + 4], [u + 26, r + 18]] : [[u + st * 0.4, -r], [u + st * 0.1, 0], [u - st * 0.3, r]], (v) => (end ? w - (w - 20) * v ** 1.6 : w), C, { side: 1, shade: 0.34, h0: 0.15, h1: 0.7 }); } });
  }
  // 握った所・巻いた所のすぐ外に、薄い影を武器へ落とす
  const on = L.fist || L.coilF; if (on) { const x = W.cv.getContext('2d'), m = beatQuestWieldCv(on.cv.width, on.cv.height, (y) => { y.drawImage(on.cv, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#1c0a14'; y.fillRect(0, 0, on.cv.width, on.cv.height); }); x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.13; for (const d of [2, 5, 8]) for (const e of [-1, 1]) x.drawImage(m, W.gx + (on.x + e * d) * k, W.gy + on.y * k); x.restore(); m.width = 1; }
  // 鞭: 振る時は、輪をほどいた縄を先へのばす(縄の色は鞭の絵から)
  if (form === 'whip') { const D = W.cv.getContext('2d').getImageData(0, 0, W.cv.width, W.cv.height).data, n = [0, 0, 0, 0]; for (let y = 0; y < W.cv.height; y += 2) for (let x = Math.round(W.cv.width * 0.5); x < W.cv.width; x += 2) { const i = (y * W.cv.width + x) * 4; if (D[i + 3] > 200) { n[3]++; for (let j = 0; j < 3; j++) n[j] += D[i + j]; } } const c = n.slice(0, 3).map((q) => q / (n[3] || 1)), hi = beatQuestGripMix(c, wh, 0.3), lo = beatQuestGripMix(c, [30, 14, 8], 0.62), cut = Math.min(W.cv.width, W.gx + Math.round(W.cv.width * 0.17)); L.len = (cut - W.gx) / k - 6;
    L.grip = { cv: beatQuestWieldCv(cut, W.cv.height, (x) => { x.drawImage(W.cv, 0, 0); x.globalCompositeOperation = 'destination-in'; x.fillRect(0, W.gy - T * k, cut, T * 2 * k); }), x: -W.gx / k, y: -W.gy / k, w: cut / k, h: W.cv.height / k };
    L.cord = { cv: beatQuestWieldCv(420 * k, 26 * k, (x) => { x.scale(k, k); x.fillStyle = lo; x.fillRect(0, 1, 420, 24); x.fillStyle = beatQuestGripMix(c, c, 0); x.fillRect(0, 4, 420, 18); x.lineCap = 'round'; for (let i = -1; i < 36; i++) { const u = i * 12; x.strokeStyle = lo; x.lineWidth = 2.2; x.beginPath(); x.moveTo(u, 4); x.quadraticCurveTo(u + 9, 8, u + 12, 13); x.moveTo(u + 6, 22); x.quadraticCurveTo(u + 10, 17, u + 18, 13); x.stroke(); x.strokeStyle = hi; x.lineWidth = 2; x.beginPath(); x.moveTo(u + 6, 7); x.lineTo(u + 11, 10); x.stroke(); } }) }; }
  L.wp = { cv: W.cv, x: -W.gx / k, y: -W.gy / k, w: W.cv.width / k, h: W.cv.height / k };
  L.form = form; g.width = 1; return L;
};
// 子ごと・武器ごとの、立っている時の持ち方の直し。wd 向き(0 = 相手の方・-90 = 真上)/ g 握る所 / len 長さ / sl 握る所のずらし。無い物は BEAT_QUEST_WIELD_FORMS のまま
const BEAT_QUEST_GRIP_FORMS = {
  Mocchi: { hammer: { wd: -86, g: 0.2, len: 0.46, swing: 'smash' }, sword: { wd: -78, g: 0.115, len: 0.55 } },
  Tiger: { sword: { wd: 7, g: 0.105, len: 0.56 }, spear: { wd: 9, g: 0.4, len: 0.86 },
    katana: { wd: 7, g: 0.12, len: 0.6 }, dagger: { wd: 6, g: 0.18, len: 0.36 }, greatsword: { wd: 9, g: 0.12, len: 0.62 }, axe: { wd: 8, g: 0.2, len: 0.56 }, scythe: { wd: 6, g: 0.4, len: 0.74 },
    chakram: { wd: 44, g: 0.08, len: 0.34, swing: 'swing' }, bell: { wd: 90, g: 0.1, len: 0.24, swing: 'ring' }, claw: { wd: 14, g: 0.24, len: 0.3 }, gauntlet: { wd: 62, g: 0.42, len: 0.2 } },
  Suezo: { whip: { wd: 96, g: 0.17, len: 0.37, turns: 2, C: [268, 800], swing: 'lash' }, staff: { wd: -84, g: 0.34, len: 0.76, C: [246, 776] }, hammer: { tail: 1, wd: -66, g: 0.24, len: 0.44, swing: 'smash' }, spear: { tail: 1, wd: -70, g: 0.2, len: 0.82, swing: 'thrust' } },
};
// ほどいた鞭の形(握る所を 0,0・先の方を右とした座標)。のびるほどまっすぐ、もどる時は波うつ
const beatQuestGripLash = (x0, o) => { const R = 560 * o.e, w = o.u < 1.06 ? 1 : 0.35, P = []; for (let i = 0; i <= 10; i++) { const v = i / 10; P.push([x0 + R * v, -Math.sin(v * 4.6 + (o.u - 0.9) * 9) * 74 * w * v * (1.1 - 0.4 * v)]); } return P; };
const beatQuestGripForm = (sp, form) => ({ ...BEAT_QUEST_WIELD_FORMS[form], ...((BEAT_QUEST_GRIP_FORMS[sp] || {})[form] || {}) });
// 1コマを描く。c … img・save・translate・rotate・scale・bend を持つ物(舞台の面か、下の beatQuestGripPen)・key(名前) 絵の鍵・o ポーズ { a 腕の向き, w 武器の向き, x・y 舌の先のずれ }・body() その子の体
const beatQuestGripDraw = (c, sp, L, key, o, body) => {
  const K = beatQuestGripKid(sp, L.form), rad = Math.PI / 180, fy = K.how === 'tongue' && o.w > 45 ? -1 : 1 /* 下げて持つ時は、舌が体の側から来るように巻く向きを返す */, put = (n) => { const p = L[n]; if (p) c.img(key(n), p.x, p.y, p.w, p.h); }, held = (G, back, front) => { c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); if (back) { c.save(); c.scale(1, fy); put(back); c.restore(); } if (o.sl) c.translate(o.sl, 0); if (o.e > 0.02 && L.cord) { c.cord(beatQuestGripLash(L.len, o)); put('grip'); } else put('wp'); c.restore(); return () => { c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); c.scale(1, fy); if (front) put(front); c.restore(); }; };
  if (K.how === 'hand') {
    const g0 = Math.atan2(K.H[1] - K.S[1], K.H[0] - K.S[0]), l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]), a = Math.PI - o.a * rad, G = [K.S[0] + Math.cos(a) * l, K.S[1] + Math.sin(a) * l]; c.save(); c.translate(K.S[0], K.S[1]); c.rotate(a - g0); c.translate(-K.S[0], -K.S[1]); put('arm'); c.restore(); body(); held(G, '', 'fist')();
  } else if (K.how === 'paw') { body(); K.at.forEach((p, i) => { held(p, '', ''); put(`leg${i}`); }); }
  else if (K.how === 'mouth') { body(); put('jaw'); held(K.M, '', ''); put('fang'); }
  else {
    const tail = K.how === 'tail'; if (!tail) body(); const C0 = o.C || K.C, G = [C0[0] + (o.x || 0), C0[1] + (o.y || 0)], end = tail ? null : held(G, 'coilB', 'coilF'), C = Math.cos(o.w * rad), S = Math.sin(o.w * rad), at = ([x, y0]) => [x, y0 * fy], to = ([x, y]) => [G[0] - (x * C - y * S), G[1] + x * S + y * C], P = tail ? [K.T, [K.T[0] - 2, K.T[1] + 90], [K.T[0] - 50, K.foot - 62], [(K.T[0] + G[0]) / 2 + 6, K.foot - 46], to(at([-L.st + L.in * 0.4 - 30 - 40 * Math.max(0, 1 - Math.abs(o.w) / 60), -L.r - 34 + 22 * Math.max(0, 1 - Math.abs(o.w) / 60)])), to(at([-L.st + L.in, -L.r + 4]))] : [K.T, [K.T[0] - 14, K.T[1] + 66], [K.T[0] - 130, K.T[1] + 112 + (o.y || 0) * 0.3], [(K.T[0] - 130 + G[0]) / 2 + 6, (fy < 0 ? G[1] + 34 : Math.max(K.T[1] + 100, G[1] + 62)) + (o.y || 0) * 0.1], to(at([-L.st + L.in * 0.4, -L.r - 30])), to(at([-L.st + L.in, -L.r + 4]))];
    c.tongue(P, K, L); if (tail) { body(); held(G, 'coilB', 'coilF')(); } else end();
  }
};
// 1枚の絵へ描く時の筆(舞台の面と同じ口)
const beatQuestGripPen = (x, L) => ({ img: (n, a, b, w, h) => x.drawImage(L[n].cv, a, b, w, h), save: () => x.save(), restore: () => x.restore(), translate: (a, b) => x.translate(a, b), rotate: (r) => x.rotate(r), scale: (a, b) => x.scale(a, b), cord: () => {}, tongue: (P, K) => beatQuestGripTube(x, P, (v) => beatQuestGripWide(K, v), L.C, { side: 1, shade: 0.34, lw: 4, open: true, crease: K.crease, h0: 0.1, h1: 0.9, hw: 0.16 }) });
// 武器の技の時の動き。u … 当たりが 1.06 の時刻(秒)。a 腕の向き・w 武器の向き・x・y 舌の先のずれ・sl くわえた武器の前後のすべり(どれも元の絵の画素か度)
const BEAT_QUEST_GRIP_MOVES = {
  hand: { smash: { a: [[0.62, 0], [0.92, -48], [1.0, -30, 'i'], [1.06, 52, 'l'], [1.16, 74, 'o'], [1.5, 70]], w: [[0.62, -90], [0.92, -98], [1.0, -90, 'i'], [1.06, 52, 'l'], [1.14, 84, 'o'], [1.5, 80]] }, swing: { a: [[0.62, 2], [0.92, -38], [1.06, 26, 'i'], [1.16, 46, 'o'], [1.5, 40]], w: [[0.62, -92], [0.92, -106], [1.0, -96, 'i'], [1.06, -30, 'l'], [1.16, 8, 'o'], [1.5, 0]] } },
  paw: { swing: { w: [[0.62, 4], [0.92, -16], [1.06, 22, 'i'], [1.18, 30, 'o'], [1.5, 20]] } },
  mouth: { ring: { w: [[0.62, 70], [0.84, 112], [1.06, 66, 'i'], [1.22, 108], [1.4, 80], [1.6, 96]] }, swing: { w: [[0.62, -4], [0.92, -11], [1.06, 26, 'i'], [1.16, 40, 'o'], [1.5, 28]], sl: [[0.62, -14], [0.92, -26], [1.06, 26, 'i'], [1.5, 10]] }, thrust: { w: [[0.62, 2], [0.92, -2], [1.06, 3, 'i'], [1.5, 5]], sl: [[0.62, -60], [0.92, -110], [1.06, 60, 'i'], [1.18, 74, 'o'], [1.5, 40]] } },
  tail: { smash: { x: [[0.62, -40], [0.92, -56], [1.06, -90, 'i'], [1.5, -70]], y: [[0.62, -60], [0.92, -120], [1.06, -20, 'i'], [1.5, -10]], w: [[0.62, -74], [0.92, -86], [1.06, 10, 'i'], [1.14, 30, 'o'], [1.5, 24]] }, swing: { x: [[0.62, -36], [0.92, -50], [1.06, -90, 'i'], [1.5, -60]], y: [[0.62, -50], [0.92, -96], [1.06, -40, 'i'], [1.5, -16]], w: [[0.62, -76], [0.92, -88], [1.06, -16, 'i'], [1.16, 14, 'o'], [1.5, 6]] }, thrust: { x: [[0.62, -70], [0.92, -62], [1.06, -170, 'i'], [1.18, -180, 'o'], [1.5, -100]], y: [[0.62, -44], [0.92, -40], [1.06, -56, 'i'], [1.5, -36]], w: [[0.62, -26], [0.92, -14], [1.06, -4, 'i'], [1.5, -6]] } },
  tongue: { swing: { x: [[0.62, 30], [0.92, 60], [1.06, -70, 'i'], [1.18, -96, 'o'], [1.5, -50]], y: [[0.62, -90], [0.92, -150], [1.06, -60, 'i'], [1.18, -10, 'o'], [1.5, -10]], w: [[0.62, -110], [0.92, -138], [1.06, -30, 'i'], [1.16, 8, 'o'], [1.5, -14]] }, lash: { x: [[0.62, -60], [0.92, -30], [1.06, -130, 'i'], [1.18, -150, 'o'], [1.5, -80]], y: [[0.62, -150], [0.92, -230], [1.06, -110, 'i'], [1.18, -70, 'o'], [1.5, -40]], w: [[0.62, -60], [0.92, -118], [1.0, -100, 'i'], [1.06, -12, 'l'], [1.16, 10, 'o'], [1.44, 14], [1.6, 60]], e: [[0.86, 0], [0.96, 0.32], [1.06, 1, 'i'], [1.3, 0.96], [1.46, 0, 'i']] }, cast: { x: [[0.62, 16], [0.92, 30], [1.06, -56, 'i'], [1.18, -66, 'o'], [1.5, -40]], y: [[0.62, -70], [0.92, -110], [1.06, -96, 'i'], [1.5, -70]], w: [[0.62, -94], [0.92, -106], [1.06, -46, 'i'], [1.18, -38, 'o'], [1.5, -48]] } },
};
const beatQuestGripPose = (sp, form, u) => { const K = beatQuestGripKid(sp, form), F = beatQuestGripForm(sp, form), M = BEAT_QUEST_GRIP_MOVES[K.how], m = u == null ? {} : M[F.swing] || M.swing, go = (n, v) => (m[n] ? beatQuestWieldTrack(u, [[0.36, v], ...m[n], [1.96, v]]) : v); return { a: go('a', K.rest || 0), w: go('w', F.wd), x: go('x', 0), y: go('y', 0), sl: go('sl', 0), e: m.e ? go('e', 0) : 0, u: u || 0, C: F.C }; };
// 立っている時の1枚。im 出す色の立ち絵。戻り値は beatQuestWieldBake と同じ形(場所と大きさは、立ち絵の中身の四角に対する割合)
const beatQuestGripBake = (im, sp, form, L, k) => {
  const K = beatQuestGripKid(sp, form), [bx, by, bw, bh] = K.box, pad = 0.4 * bh, w = bw + pad * 2, h = bh + pad * 2, cv = beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(pad - bx, pad - by); beatQuestGripDraw(beatQuestGripPen(x, L), sp, L, (n) => n, beatQuestGripPose(sp, form), () => { if (!beatQuestGripCuts(K)) return; const b = beatQuestGripBody(im, sp, k, form); x.globalCompositeOperation = 'destination-out'; x.drawImage(b, 0, 0, K.iw, K.iw * b.height / b.width); x.globalCompositeOperation = 'source-over'; b.width = 1; }); });
  const D = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let a = cv.width, b = cv.height, r = 0, q = 0; for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (D[(y * cv.width + x) * 4 + 3] > 6) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > q) q = y; }
  const out = beatQuestWieldCv(r - a + 1, q - b + 1, (x) => x.drawImage(cv, -a, -b)); cv.width = 1; return { cv: out, x: (a / k - pad) / bw, y: (b / k - pad) / bh, w: out.width / k / bw, h: out.height / k / bh };
};
// 上げる腕を抜いた体(元の絵と同じ場所・大きさ)
const beatQuestGripBody = (im, sp, k, form) => { const K = beatQuestGripKid(sp, form), ih = K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width), pic = (x) => x.drawImage(im, 0, 0, K.iw, ih); return beatQuestWieldCv(K.iw * k, ih * k, (x) => { x.scale(k, k); pic(x); if (beatQuestGripCuts(K)) beatQuestGripErase(x, K, pic); }); };
const BEAT_QUEST_GRIP_PAD = 0.18; // 選ぶ画面の1枚の、左右に足す空き(絵の幅に対する割合。上は2倍)。出す時に同じだけ大きくするので、体の大きさは変わらない
const BEAT_QUEST_GRIP = {
  can: (sp, form) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp) && !!BEAT_QUEST_WIELD_FORMS[form] && (BEAT_QUEST_WIELD_FORMS[form].how !== 'wear' || !!BEAT_QUEST_GRIP_KIDS[sp].paw),
  has: (sp) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp),
  parts(im, wim, arm, k) { const K = beatQuestGripKid(arm.sp, arm.form), W = beatQuestWieldStraight(wim, arm.form, K, K.box[3] * k, beatQuestGripForm(arm.sp, arm.form)); return beatQuestGripParts(im, arm.sp, arm.form, W, k); },
  onBody(cv, arm, wim, iw, ih, z, x0, y0) { // z 元の絵の1画素の大きさ・x0,y0 絵の左上
    const K = beatQuestGripKid(arm.sp, arm.form), [bx, by, bw, bh] = K.box, art = beatQuestWieldCv(iw * z, ih * z, (x) => x.drawImage(cv, -x0, -y0)), L = this.parts(art, wim, arm, z), o = beatQuestGripBake(art, arm.sp, arm.form, L, z), p = Math.round(cv.width * BEAT_QUEST_GRIP_PAD), body = beatQuestGripCuts(K) ? beatQuestGripBody(art, arm.sp, z, arm.form) : null;
    const out = beatQuestWieldCv(cv.width + p * 2, cv.height + p * 2, (x) => { x.translate(p, p * 2); x.drawImage(body || cv, body ? x0 : 0, body ? y0 : 0); x.drawImage(o.cv, x0 + (bx + o.x * bw) * z, y0 + (by + o.y * bh) * z, o.w * bw * z, o.h * bh * z); }); art.width = o.cv.width = 1; return out;
  },
  stage(f, stand, t, A, wim, iw, ih, list) { // list へ面の絵を足す。t.im は、腕を上げる子だけ腕を抜く
    const K = beatQuestGripKid(A.sp, A.form), [bx, by, bw, bh] = K.box, [l, a, r, b] = t.box, W = (r - l) * iw, H = (b - a) * ih, k = t.h / H, L = this.parts(stand, wim, A, k), o = beatQuestGripBake(stand, A.sp, A.form, L, k), n = K.how;
    if (beatQuestGripCuts(K)) { const q = beatQuestGripBody(stand, A.sp, k, A.form), x = t.im.getContext('2d'); x.clearRect(0, 0, t.w, t.h); x.drawImage(q, -l * iw * k, -a * ih * k); q.width = 1; }
    const G = n === 'hand' ? K.S : n === 'mouth' ? K.M : n === 'paw' ? K.at[0] : K.T; f.arm = { sp: A.sp, form: A.form, grip: true, q: null, k: `${f.key}w`, x: (bx + o.x * bw - l * iw) / W, y: (by + o.y * bh - a * ih) / H, w: o.w * bw / W, h: o.h * bh / H, gx: (G[0] - l * iw) / W, gy: (G[1] - a * ih) / H }; list.push([f.arm.k, o.cv]);
    if (A.act) { if (L.C) L.tg = { cv: beatQuestWieldCv(460 * k, 84 * k, (x) => { x.scale(k, k); x.translate(0, 42); beatQuestGripTube(x, [[-40, 0], [200, 0], [500, 0]], () => 78, L.C, { side: 1, shade: 0.34, lw: 5, crease: K.crease && true, h0: 0, h1: 1, hw: 0.16 }); }) }; const p = {}; for (const [m, v] of Object.entries(L)) if (v && v.cv) { p[m] = { x: v.x, y: v.y, w: v.w, h: v.h }; list.push([`${f.key}q${m}`, v.cv]); } f.arm.act = { L: { ...p, form: A.form, in: L.in, st: L.st, r: L.r, len: L.len }, ox: -l * iw / W, oy: -a * ih / H, sx: 1 / W, sy: 1 / H }; f.arm.live = (c, x, y, w, h) => { c.save(); c.translate(x + w / 2, y + h); const on = this.act(c, f, w, h); c.restore(); return on; }; }
  },
  act(c, f, w, h) {
    const A = f.arm, S = A.act, u = 1.06 + A.q / 1000; if (!S || A.q == null || u < 0.36 || u > 1.96) return false; const key = (n) => `${f.key}q${n}`;
    const pen = { img: (k, x, y, a, b) => c.img(k, x, y, a, b), save: () => c.save(), restore: () => c.restore(), translate: (x, y) => c.translate(x, y), rotate: (r) => c.rotate(r), scale: (x, y) => c.scale(x, y), cord: (P) => c.bend(key('cord'), P, P.map((_, i) => 21 * (1 - 0.72 * i / (P.length - 1))), P.map((_, i) => i / (P.length - 1))), tongue: (P, K) => { const Q = beatQuestGripCurve(P, 5), N = Q.length - 1; c.bend(key('tg'), Q, Q.map((_, i) => beatQuestGripWide(K, i / N) * 84 / 78), Q.map((_, i) => i / N)); } };
    c.save(); c.translate(-w / 2 + S.ox * w, -h + S.oy * h); c.scale(S.sx * w, S.sy * h); beatQuestGripDraw(pen, A.sp, S.L, key, beatQuestGripPose(A.sp, A.form, u), () => { c.save(); c.translate(-S.ox / S.sx, -S.oy / S.sy); c.bare = true; c.img(f.key, 0, 0, 1 / S.sx, 1 / S.sy); c.bare = false; c.restore(); }); c.restore(); return true;
  },
};
