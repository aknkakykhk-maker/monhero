// ── ビートクエスト: 体験版の3体の持ち方(社長 r1223-638「3体の持ち方を作る」・r1223-637「持ち手がへんだね」) ──
// モッチー = 手で握る(腕を上げ、指が柄の手前へ回る)/ ライガー = 口でくわえる(下あごが開き、牙が柄の手前に来る)/ スエゾー = 舌で巻く(舌が柄を2周する)
// 元の絵は描き直さない・縮めない。足すのは小さい部品だけで、色はその子の絵(染めた時は染めた色)から取る
// 座標は、元の絵の画素のまま(絵の左が相手の側)。部品は用意の時に1度だけ焼き、毎コマは並べるだけ
const BEAT_QUEST_GRIP_KIDS = {
  // S 肩・H 手のひらの中心(元の絵の、腕を下げた形での場所)・arm 腕の形・rest 立っている時の腕の向き(度・0 = 相手の方・90 = 真下)
  Mocchi: {
    how: 'hand', box: [187, 52, 660, 903], iw: 1024, hw: 0.052, size: 1.0, S: [312, 412], H: [231, 640], rest: 48, foot: 953, mir: 1034, /* 左右の点の和(両手に持つ時、反対の腕も同じ形で上げる) */
    arm: [[323, 383], [312, 391], [298, 409], [279, 439], [257, 472], [235, 508], [215, 548], [200, 590], [190, 632], [187, 662], [191, 682], [203, 693], [224, 695], [243, 690], [252, 681], [267, 679], [278, 668], [280.5, 654], [279.5, 610], [280.5, 560], [286, 512], [293, 468], [300, 434], [311, 408], [324, 388]],
    // 腕を抜いた所の、胴の輪郭(元の絵の線の場所。左の腕・右の腕。右は左右を返した座標)。内側を元の絵へ戻し、線は引き直す
    edge: [[[323.6, 391], [317, 400], [312, 410], [307, 421], [302, 433], [297, 450], [293, 474], [289.5, 495], [286, 516], [283, 535], [281, 553], [280, 575], [280, 600], [280.7, 620], [281.5, 640], [281.8, 655], [283, 667], [284.5, 681], [286, 695], [287.5, 709]], [[324, 391], [319, 408], [312, 425], [309, 433], [303, 450], [298, 474], [293.5, 495], [289, 516], [285, 535], [283, 553], [282, 575], [281.3, 600], [281.5, 620], [282, 640], [283, 655], [284.5, 672], [286.5, 690], [289, 708]]],
    c: { base: [235, 600], hi: [232, 556], lo: [290, 440], ln: [188, 650] },
  },
  // M くわえる所・open 下あごの開き・chin 口の線と、あごの下の線(x, 線の y, あごの y)
  Tiger: {
    how: 'mouth', box: [254, 150, 739, 747], iw: 1024, hw: 0.045, size: 0.9, M: [505, 412], open: 28, half: 68, below: 404, foot: 895, line: 393, chin: 434,
    // 爪・手甲は、両方の前足にはめる。at 口の中心・r 足の太さの半分・leg 足の形(右の足は左右を返す)。足は、口の中へ入る所まで手前に重ねる
    paw: { how: 'paw', at: [[391, 752], [610, 752]], r: 38, up: 640, leg: [[336, 640], [450, 640], [436, 700], [430, 760], [424, 830], [356, 830], [350, 760], [343, 700]] },
    c: { base: [505, 378], hi: [440, 372], lo: [505, 424], ln: [505, 390] },
  },
  // T 舌の付け根・C 柄に巻く所(立っている時)
  Suezo: {
    how: 'tongue', box: [282, 261, 596, 775], iw: 1159, hw: 0.05, size: 0.92, T: [578, 682], lip: [[372, 640], [372, 640], [400, 657], [440, 672], [490, 682], [540, 687], [580, 688], [620, 687], [670, 682], [720, 671], [756, 656], [784, 640]], C: [226, 858], foot: 1034, wide: 160, thin: 56, crease: 0.45,
    c: { base: [540, 730], hi: [540, 730], lo: [470, 690], ln: [400, 660] },
    // しっぽ(下の1本足)で持つ時: 足を体から抜き、同じ付け根から地面をはって柄に巻く
    tail: { how: 'tail', T: [580, 772], C: [262, 915], wide: 172, mid: 114, thin: 110, crease: 0, c: { base: [560, 905], hi: [560, 950], lo: [521, 880], ln: [518, 900] }, arm: [[494, 812], [500, 822], [540, 829], [580, 831.5], [620, 829], [660, 822], [668, 812], [668, 1046], [494, 1046]] },
  },
};
const beatQuestGripKid = (sp, form) => { const K = BEAT_QUEST_GRIP_KIDS[sp]; const F = beatQuestGripForm(sp, form); return K.tail && F.tail ? { ...K, ...K.tail } : K.paw && F.how === 'wear' ? { ...K, ...K.paw } : K.how === 'hand' && beatQuestGripBoth(F) ? { ...K, two: true } : K; }; // その武器を持つ所の表
const BEAT_QUEST_GRIP_HOOK = 1; // しっぽの先の形
const beatQuestGripBoth = (F) => F.how === 'both' || F.how === 'wear';
const beatQuestGripCuts = (K) => K.how === 'hand' || K.how === 'tail'; // 体の一部を抜いて、動かした形に替える持ち方
const beatQuestGripWide = (K, v) => K.how === 'tail' ? K.thin + (K.mid - K.thin) * (1 - beatQuestGripEase((v - 0.62) / 0.38)) + (K.wide - K.mid) * Math.max(0, 1 - v / 0.5) ** 2 : K.thin + (K.wide - K.thin) * (1 - Math.max(0, Math.min(1, v))) ** 1.7; // 舌・しっぽの太さ(付け根 → 巻く所)
// 体から、上げる方の腕を抜く(まわりの線ごと消してから、胴だけを元の絵へ戻す)。pic(x) … 元の絵をもう1度描く
const beatQuestGripErase = (x, K, pic) => { if (K.how === 'tail') { x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(500, 819.5); x.quadraticCurveTo(580, 843, 660, 819.5); x.lineTo(664, 1050); x.lineTo(496, 1050); x.closePath(); x.fill(); x.restore(); return; } const flip = (P, m) => (m ? P.map(([a, b]) => [K.mir - a, b]) : P); for (const m of K.two ? [0, 1] : [0]) { x.save(); x.globalCompositeOperation = 'destination-out'; x.lineJoin = 'round'; x.lineWidth = 12; beatQuestGripLine(x, flip(K.arm, m), true); x.fill(); x.stroke(); x.restore(); } for (const m of K.two ? [0, 1] : [0]) { x.save(); beatQuestGripLine(x, flip([[326, 381], ...K.edge[m], [292, 740], [430, 740], [430, 381]], m), true); x.clip(); x.globalCompositeOperation = 'destination-over'; pic(x); x.restore(); } }; // 足りない所だけを埋める(重ね直すと、切り口に薄い線が出る)
const beatQuestGripEase = (v) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
// 爪・手甲の「筒の口」。直した絵(横の長さを300とした時)での [中心x, y, 半径(軸の向き), 半径(幅の向き), 傾き]。並びは絵の番号の順(ふつう・レア・エピック・伝説・装備ランク5〜14)
const BEAT_QUEST_GRIP_MOUTHS = {
  claw: [[31, 77, 19, 41, 10], [28, 80, 20, 41, 8], [37, 79, 24, 44, 6], [35, 77, 24, 43, 6], [33, 110, 20, 40, 18], [25, 115, 12, 46, 22], [32, 143, 16, 46, 25], [29, 137, 18, 40, 18], [34, 133, 18, 40, 20], [30, 134, 20, 40, 22], [34, 123, 22, 40, 24], [32, 120, 21, 39, 22], [34, 125, 22, 40, 20], [32, 132, 20, 41, 22]],
  gauntlet: [[38, 95, 28, 64, 5], [41, 93, 28, 64, 5], [42, 85, 30, 62, 4], [43, 90, 31, 63, 4], [37, 102, 28, 63, 4], [38, 102, 27, 57, 6], [32, 83, 18, 42, 18], [39, 100, 26, 48, 10], [57, 93, 20, 38, 15], [31, 113, 18, 46, 10], [31, 105, 19, 54, 5], [30, 113, 17, 54, 8], [31, 110, 22, 57, 6], [30, 138, 19, 47, 14]],
};
// はめる物: 口の幅が腕・足の太さ(lw)に合うように、幅だけを直す。戻り値 { cv, gx, gy … 口の中心, rx, ry, tilt }。口の中心を、腕・足に付ける点にする
const beatQuestGripMouth = (W, form, key, lw, k) => {
  const T = BEAT_QUEST_GRIP_MOUTHS[form], no = ['N', 'U', 'R', 'L'].indexOf(String(key).split('-').pop()), tier = Number((/-t(\d+)$/.exec(key) || [])[1]), e = T[no >= 0 ? no : tier >= 5 && tier <= 14 ? tier - 1 : 0], q = W.cv.width / 300, sy = Math.max(0.8, Math.min(1.8, lw * k / (e[3] * 2 * q * 0.92)));
  return { cv: beatQuestWieldCv(W.cv.width, W.cv.height * sy, (x) => x.drawImage(W.cv, 0, 0, W.cv.width, W.cv.height * sy)), gx: e[0] * q, gy: e[1] * q * sy, rx: e[2] * q / k, ry: e[3] * q / k, sy, tilt: -e[4] * Math.PI / 180 };
};
// 腕・足の、口の中へ入る形で切り抜く。口の手前のふち(武器の先の側)で終わる
const beatQuestGripInto = (x, M) => { x.save(); x.scale(1, M.sy); x.rotate(M.tilt); x.beginPath(); x.rect(-600, -600, 600, 1200); x.ellipse(-1, 0, M.rx * 0.84, M.ry * 1.05, 0, 0, 7); x.restore(); x.clip(); };
const beatQuestGripMix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
// 点の列を、なめらかな曲線で細かく取り直す
const beatQuestGripCurve = (P, n = 10) => { const R = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, u = t * t, v = u * t; R.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); } } R.push(P[P.length - 1]); return R; };
const beatQuestGripLine = (x, P, close) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (close) x.closePath(); };
// 丸い棒(指・舌)。P 中心の線・w(u) 太さ・C 色 { base, hi, lo, ln }・o.open = 根もとの側に線を引かない・o.crease 舌のまん中の筋
const beatQuestGripTube = (x, P0, w, C, o = {}) => {
  const P = o.even ? P0.P || P0 : beatQuestGripCurve(P0, 8), N = P.length, L = [], R = [], ang = []; for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, r = w(i / (N - 1)) / 2; ang.push(Math.atan2(b[1] - a[1], b[0] - a[0])); L.push([P[i][0] + nx * r, P[i][1] + ny * r]); R.push([P[i][0] - nx * r, P[i][1] - ny * r]); }
  if (P0.L) for (let i = 0; i < N; i++) { L[i] = P0.L[i]; R[i] = P0.R[i]; }
  const e = P[N - 1], er = w(1) / 2, ea = ang[N - 1], s = P[0], sr = w(0) / 2, sa = ang[0], path = (shut) => { x.beginPath(); L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (!o.both) x.arc(e[0], e[1], er, ea + Math.PI / 2, ea - Math.PI / 2, true); for (let i = N - 1; i >= 0; i--) x.lineTo(R[i][0], R[i][1]); if (shut) { x.arc(s[0], s[1], sr, sa - Math.PI / 2, sa - Math.PI * 1.5, true); x.closePath(); } };
  x.save(); x.lineJoin = x.lineCap = 'round'; path(!o.open); x.fillStyle = o.fill || C.base; x.fill(); x.save(); x.clip();
  const side = o.side || 1, S = side > 0 ? L : R, T = side > 0 ? R : L; const inner = (k) => P.map((p, i) => [p[0] + (S[i][0] - p[0]) * k, p[1] + (S[i][1] - p[1]) * k]); if (o.even) { x.fillStyle = C.lo; beatQuestGripLine(x, [...S, ...inner(1 - (o.shade || 0.42)).reverse()], true); x.fill(); } else { x.strokeStyle = C.lo; x.lineWidth = w(0.5) * (o.shade || 0.42); beatQuestGripLine(x, S); x.stroke(); } // かげ
  if (o.crease) { x.strokeStyle = C.lo; x.lineWidth = w(0.3) * 0.09; beatQuestGripLine(x, P.slice(0, Math.round(N * (o.crease === true ? 1 : o.crease)))); x.stroke(); }
  const hl = P.map((p, i) => [p[0] + (T[i][0] - p[0]) * 0.52, p[1] + (T[i][1] - p[1]) * 0.52]), h0 = Math.floor(N * (o.h0 || 0.18)), h1 = Math.ceil(N * (o.h1 || 0.8)); x.globalAlpha = o.ha || 0.85; if (o.even) { const at = (k) => P.map((p, i) => [p[0] + (T[i][0] - p[0]) * k, p[1] + (T[i][1] - p[1]) * k]); x.fillStyle = C.hi; beatQuestGripLine(x, [...at(0.67), ...at(0.37).reverse()], true); x.fill(); } else { x.strokeStyle = C.hi; x.lineWidth = w(0.5) * (o.hw || 0.2); beatQuestGripLine(x, hl.slice(h0, h1)); x.stroke(); } x.restore();
  if (o.both) { x.beginPath(); for (const Q of [L, R]) Q.slice(Q === L ? Math.round(N * (o.from || 0)) : 0).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); } else path(!o.open); x.strokeStyle = C.ln; x.lineWidth = o.lw || 3; x.stroke(); x.restore();
};
// 部品を1度だけ焼く。im 出す色の立ち絵・W 直した武器(beatQuestWieldStraight)・k 元の絵の1画素を何画素で焼くか
//   戻り値 { L: { 名前: { cv, x, y, w, h } }, K, F }。武器と一緒に回る部品(fist・coil)は、握る所を 0,0・先の方を右とした座標
const beatQuestGripParts = (im, sp, form, W0, k, key = '') => {
  const F0 = beatQuestGripForm(sp, form), K = beatQuestGripKid(sp, form), z = (im.naturalWidth || im.width) / K.iw, wear = F0.how === 'wear', W = wear ? beatQuestGripMouth(W0, form, key, K.how === 'paw' ? K.r * 2 : 84, k) : W0, L = {}, S = W0.k, T = Math.min(K.how === 'mouth' ? 44 : 60, W0.thick * K.box[3]); // S … 直した武器の1画素の細かさ
  const lay = (n, x0, y0, w, h, f) => { L[n] = { cv: beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(-x0, -y0); f(x); }), x: x0, y: y0, w: Math.ceil(w * k) / k, h: Math.ceil(h * k) / k }; }, pic = (x) => x.drawImage(im, 0, 0, K.iw, K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width));
  const g = beatQuestWieldCv(4, 4), gx = g.getContext('2d', { willReadFrequently: true }), at = ([x, y]) => { gx.clearRect(0, 0, 4, 4); gx.drawImage(im, (x - 2) * z, (y - 2) * z, 4 * z, 4 * z, 0, 0, 1, 1); return [...gx.getImageData(0, 0, 1, 1).data].slice(0, 3); }, cb = at(K.c.base), ch = at(K.c.hi), cl = at(K.c.lo), cn = at(K.c.ln), dark = (p) => beatQuestGripDark(im, p, K.iw) /* 近くのいちばん濃い点(輪郭の線) */, lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, line = (c, k = 0.5) => beatQuestGripMix(c, [70, 44, 52], lum(c) > 150 ? k : 0) /* 白に近い色に染めても線が消えないように */, far = (c, b) => (Math.abs(lum(c) - lum(b)) > 16 ? beatQuestGripMix(c, c, 0) : lum(b) > 110 ? beatQuestGripMix(b, [70, 60, 90], 0.24) : beatQuestGripMix(b, [0, 0, 0], 0.42)) /* かげも同じ */, wh = [255, 255, 255], bk = [40, 6, 20]; void S;
  if (K.how === 'hand') {
    // 線は元の絵の輪郭と同じ色と細さ(社長 r1223-656「丸い手に直す」)
    const [bx] = K.box, ln = dark(K.c.ln), C = { base: beatQuestGripMix(cb, cb, 0), lo: beatQuestGripMix(cb, cl, 0.55), ln: line(ln, 0.4), rim: beatQuestGripMix(cb, wh, 0.85), soft: beatQuestGripMix(cb, wh, 0.35), crease: beatQuestGripMix(cl, ln, 0.3) }, lw = 1.9, g0 = Math.atan2(K.H[1] - K.S[1], K.H[0] - K.S[0]), l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]);
    // 腕: 元の絵の腕を切り、体の後ろに隠れていて細く見えていた肩の側を、手首と同じくらいの太さまで広げる
    const X0 = -56, X1 = l + 4, HH = 76, w0 = X1 - X0, flat = beatQuestWieldCv(w0 * k, HH * 2 * k, (x) => { x.scale(k, k); x.translate(-X0, HH); x.rotate(-g0); x.translate(-K.S[0], -K.S[1]); beatQuestGripLine(x, K.arm, true); x.clip(); pic(x); }), D = flat.getContext('2d').getImageData(0, 0, flat.width, flat.height).data, FW = flat.width, FH = flat.height, span = (i) => { let p = -1, q = -1; for (let y = 0; y < FH; y++) if (D[(y * FW + i) * 4 + 3] > 128) { if (p < 0) p = y; q = y; } return p < 0 ? null : [p, q + 1]; };
    let first = 0; while (first < FW - 1 && !(span(first) && span(first)[1] - span(first)[0] > 26 * k)) first++;
    const up = [], lo = [], wide = beatQuestWieldCv(FW, FH, (x) => { for (let i = 0; i < FW; i++) { const j = Math.max(i, first), q = span(j); if (!q) continue; const u = X0 + i / k, v = Math.max(0, Math.min(1, (u + 10) / l)), wd = Math.max((q[1] - q[0]) / k, 66 + 28 * v), m = ((q[0] + q[1]) / 2 / k - HH) * (0.35 + 0.65 * v), end = Math.max(0, Math.min(1, (X1 - 6 - u) / 26)), t = m - wd / 2; x.globalAlpha = end; x.drawImage(flat, j, q[0], 1, q[1] - q[0], i, (t + HH) * k, 1, wd * k); if (end > 0.45) { up.push([u, t]); lo.push([u, t + wd]); } } }); // 列ごとに太さを直してから、まとめて回す(回しながら並べると、すき間が網目に見える)
    lay('arm', bx - 110, 300, 330, 460, (x) => {
      x.save(); x.translate(K.S[0], K.S[1]); x.rotate(g0);
      if (wear) { x.translate(l - 42, 0); x.scale(1, -1); beatQuestGripInto(x, W); x.scale(1, -1); x.translate(42 - l, 0); } /* 手首から先は、手甲の口の中 */
      x.save(); x.beginPath(); x.ellipse(l - 2, 0, 41, 43, 0, 0, 7); x.fillStyle = C.base; x.fill(); x.strokeStyle = C.rim; x.lineWidth = 6; x.stroke(); x.strokeStyle = C.ln; x.lineWidth = lw; x.stroke(); x.restore();
      x.drawImage(wide, X0, -HH, FW / k, FH / k);
      x.lineJoin = x.lineCap = 'round'; x.strokeStyle = C.ln; x.lineWidth = lw; const thin = (P) => P.filter((_, i) => i % Math.max(1, Math.round(12 * k)) === 0 || i === P.length - 1); for (const P of [up, lo]) { beatQuestGripLine(x, beatQuestGripCurve(thin(P), 6)); x.stroke(); } x.restore();
    }); flat.width = wide.width = 1;
    // 手: もちっとした丸い1つの形が、相手の側から柄の手前へ回る。指の切れ目は、短くうすい線を2本だけ
    const e = T / 2 + 27; if (F0.how !== 'wear') lay('fist', -72, -72, 150, 150, (x) => {
      const P = [[52, 6], [46, e * 0.72], [24, e + 6], [-6, e + 9], [-34, e + 1], [-51, e * 0.5], [-54, 0], [-47, -e * 0.62], [-32, -e + 7], [-17, -e + 13], [-1, -e + 4], [15, -e + 12], [31, -e + 6], [47, -e * 0.55]], Q = beatQuestGripCurve([P[P.length - 1], ...P, P[0], P[1]], 8).slice(8, -8), f = x.createRadialGradient(-6, -14, 8, 0, 6, 74); f.addColorStop(0, C.soft); f.addColorStop(0.5, C.base); f.addColorStop(1, C.lo);
      x.lineJoin = x.lineCap = 'round'; beatQuestGripLine(x, Q, true); x.fillStyle = f; x.fill(); x.save(); x.clip(); x.strokeStyle = C.rim; x.lineWidth = 7; x.stroke(); x.restore(); beatQuestGripLine(x, Q, true); x.strokeStyle = C.ln; x.lineWidth = lw; x.stroke();
      x.strokeStyle = C.crease; x.lineWidth = 2.6; x.globalAlpha = 0.75; for (const [u, d] of [[-17, 25], [15, 24]]) { x.beginPath(); x.moveTo(u, -e + 14); x.quadraticCurveTo(u + 2, -e + 14 + d * 0.5, u - 1, -e + 14 + d); x.stroke(); }
    });
  } else if (K.how === 'paw') {
    // 足が筒の中へ入って見えるように、はめ口から上の足を、元の絵のまま手前へ重ねる
    K.at.forEach(([x0, y0], i) => lay(`leg${i}`, x0 - 60, K.up, 120, y0 - K.up + 60, (x) => { x.translate(x0, y0); x.scale(-1, 1); x.rotate(F0.wd * Math.PI / 180); beatQuestGripInto(x, W); x.rotate(-F0.wd * Math.PI / 180); x.scale(-1, 1); x.translate(-x0, -y0); beatQuestGripLine(x, K.leg.map(([a, b]) => [i ? 1001 - a : a, b]), true); x.clip(); pic(x); }));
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
    const C = { base: beatQuestGripMix(cb, cb, 0), hi: beatQuestGripMix(ch, wh, 0.55), lo: far(cl, cb), ln: K.how === 'tail' ? line(dark(K.c.ln)) : line(cl.map((v, i) => v + ([54, 6, 18][i] - v) * 0.52)) }, w = K.thin, r = T / 2 + 6, p = w * 1.08, x0 = -p * 0.72, lw = 3.6; L.C = C; L.r = r; L.x0 = x0;
    // 柄に巻く帯(1周半)。柄を軸にしたらせんを横から見た形で、幅は軸の向きにそろえる(柄にぴったり沿う)。f … 巻いた角度(0 = 体の側・π = 相手の側)
    const X = (f) => x0 + (f < Math.PI ? p / 2 * ((1 - Math.cos(f)) / 2) ** 1.7 : p * f / (Math.PI * 2)), /* はじめは柄に直角(弧とつながる所に角を作らない) */ Y = (f) => -r * Math.cos(f), half = (f) => (w / 2) * (1 - 0.42 * beatQuestGripEase((f - Math.PI * 1.9) / (Math.PI * 1.1))), edge = (f0, f1, s) => { const P = []; for (let i = 0; i <= 14; i++) { const f = f0 + (f1 - f0) * i / 14; P.push([X(f) + s * half(f), Y(f)]); } return P; };
    const band = (x, f0, f1, o) => { // o.open 体の側の端をつながない・o.tip 先を丸く・o.side かげの側
      const A = edge(f0, f1, -1), B = edge(f0, f1, 1), y0 = Y(f0), y1 = Y(f1), g0 = Math.sign(y0), g1 = Math.sign(y1), h1 = half(f1), h0 = half(f0), run = () => { A.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); if (o.tip) { x.lineTo(X(f1) - h1 * 0.98, y1 + g1 * h1 * 0.22); x.bezierCurveTo(X(f1) - h1 * 0.92, y1 + g1 * h1 * 1.12, X(f1) + h1 * 0.92, y1 + g1 * h1 * 1.12, X(f1) + h1 * 0.98, y1 + g1 * h1 * 0.22); x.lineTo(X(f1) + h1, y1); } else x.bezierCurveTo(X(f1) - h1 * 0.7, y1 + g1 * 6, X(f1) + h1 * 0.7, y1 + g1 * 6, X(f1) + h1, y1); for (let i = B.length - 1; i >= 0; i--) x.lineTo(B[i][0], B[i][1]); };
      x.lineJoin = x.lineCap = 'round'; x.beginPath(); run(); if (!o.open) x.bezierCurveTo(X(f0) + h0 * 0.7, y0 + g0 * 6, X(f0) - h0 * 0.7, y0 + g0 * 6, X(f0) - h0, y0); x.closePath(); x.fillStyle = o.fill || C.base; x.fill(); x.save(); x.clip();
      if (!o.fill) { const S = o.side > 0 ? B : A, H = edge(f0, f1, -o.side * 0.52); x.strokeStyle = C.lo; x.lineWidth = w * 0.34; beatQuestGripLine(x, [[S[0][0], S[0][1] - 20], ...S]); if (o.tip) { const q = S[S.length - 1], t = Math.sign(q[0] - X(f1)) * h1; x.lineTo(X(f1) + t * 0.98, y1 + g1 * h1 * 0.22); x.quadraticCurveTo(X(f1) + t * 0.9, y1 + g1 * h1 * 0.8, X(f1) + t * 0.3, y1 + g1 * h1 * 0.95); } x.stroke(); x.globalAlpha = 0.85; x.strokeStyle = C.hi; x.lineWidth = w * 0.15; beatQuestGripLine(x, o.open ? [[H[0][0], H[0][1] - 20], ...H.slice(0, 9)] : H.slice(3, 9)); x.stroke(); x.globalAlpha = 1;
        const g = x.createLinearGradient(0, -r - 8, 0, r + 8), z = beatQuestGripMix(cl, bk, 0.25).replace('rgb', 'rgba'); g.addColorStop(0, z.replace(')', o.open ? ',0)' : ',0.5)')); g.addColorStop(0.3, z.replace(')', ',0)')); g.addColorStop(0.72, z.replace(')', ',0)')); g.addColorStop(1, z.replace(')', o.tip ? ',0)' : ',0.5)')); x.fillStyle = g; x.fillRect(-200, -r - 8, 400, r * 2 + 16); }
      x.restore(); x.beginPath(); run(); if (!o.open) { x.bezierCurveTo(X(f0) + h0 * 0.7, y0 + g0 * 6, X(f0) - h0 * 0.7, y0 + g0 * 6, X(f0) - h0, y0); x.closePath(); } x.strokeStyle = C.ln; x.lineWidth = lw; x.stroke();
    }, dk = beatQuestGripMix(cl, bk, 0.22), PI = Math.PI;
    if (K.how === 'tongue') lay('bed', 440, 690, 280, 66, (x) => { x.beginPath(); x.moveTo(466, 694); x.lineTo(692, 694); x.quadraticCurveTo(704, 722, 672, 738); x.quadraticCurveTo(628, 751.5, 580, 751.5); x.quadraticCurveTo(528, 751.5, 486, 738); x.quadraticCurveTo(456, 722, 466, 694); x.closePath(); x.fillStyle = beatQuestGripMix(cl, cl, 0); x.fill(); }); // 口の中に描いてある舌の先を、奥の色で平らにする(のびた舌と2枚に見えないように)
    if (K.how === 'tongue') lay('lip', 366, 636, 424, 60, (x) => { beatQuestGripLine(x, K.lip.slice(1), true); x.clip(); pic(x); }); // 上くちびる。舌の付け根の上へ重ね、口の中から出ているように見せる
    if (K.how === 'tail') {
      // しっぽは、向こう側で丸く折り返し、そのままの太さで続いて、先がふつうの丸で終わる(社長 r1223-675「しっぽの先端はふつうのまるにして」)
      //   hook 1 … 柄の後ろを通り、先が柄の手前にかぶさる / 2 … 柄の手前を通り、先が柄の後ろから横へ出る
      const two = (F0.hook || BEAT_QUEST_GRIP_HOOK) === 2, off = two ? 27 : F0.off == null ? 16 : F0.off, h = w / 2, yN = r - 12, yT = two ? -r - 30 : -r - 6, X = 2 * h + 2; L.x0 = -off; L.hook = two ? 2 : 1;
      const outer = (x) => { x.moveTo(-off - h, yN - 4); x.lineTo(-off - h, yN); x.bezierCurveTo(-off - h, r + 26, off + h, r + 34, off + h, yN - 12); x.lineTo(off + h, yT); x.bezierCurveTo(off + h, yT - h * 1.32, off - h, yT - h * 1.32, off - h, yT); }, piece = (sd) => (x) => { // sd … かげの側(1 = 武器の先の側)
        x.lineJoin = x.lineCap = 'round'; const all = () => { x.beginPath(); outer(x); x.lineTo(off - h, yN - 4); x.closePath(); }; all(); x.fillStyle = C.base; x.fill(); x.save(); x.clip();
        // かげ: 同じ形を少しずらした外側。しっぽのかげの帯(ふちから3分の1)と同じ幅で、先の丸までなめらかに細くなる
        shade(x, sd); const hx = off - sd * h * 0.52; x.globalAlpha = 0.85; x.strokeStyle = C.hi; x.lineWidth = h * 0.3; if (!two) { x.beginPath(); x.moveTo(hx, r - 6); x.lineTo(hx, yT + 4); x.quadraticCurveTo(hx, yT - h * 0.3, hx + sd * h * 0.2, yT - h * 0.52); x.stroke(); if (sd > 0) { x.lineCap = 'butt'; x.beginPath(); x.moveTo(-off - h * 0.52, yN - 5); x.lineTo(-off - h * 0.52, yN - 3); x.stroke(); x.beginPath(); x.arc(-off - h * 0.52, yN - 3, h * 0.15, 0, Math.PI); x.fillStyle = C.hi; x.fill(); } } x.restore();
        x.strokeStyle = C.ln; x.lineWidth = lw; x.beginPath(); outer(x); if (!two) { x.lineTo(off - h, r - 30); x.quadraticCurveTo(off - h, r - 12, off - h - 3, r - 4); } x.stroke();
      }, shade = (x, sd) => { // 外側のふちに沿うかげ
        x.beginPath(); x.rect(-150, -170, 300, 340); x.save(); x.translate(-sd * h * 0.34, h * 0.1);
        if (sd > 0) { x.moveTo(-off - h - X, yN - 60); x.lineTo(-off - h - X, r + 90); x.lineTo(off + h * 0.2, r + 90); outer(x); x.lineTo(off - h - X, yT); x.lineTo(off - h - X, yN - 4); }
        else { outer(x); x.quadraticCurveTo(off - h, yT + 26, off - h * 1.38, r - 16); x.lineTo(off - h * 1.38, r - 70); x.lineTo(-off - h, r - 70); }
        x.closePath(); x.restore(); x.fillStyle = C.lo; x.fill('evenodd');
      }, front = (sd) => (x) => { // 2 の時: 柄の手前を通る帯の、折り返しの手前側
        const t = -off + h, y0 = yN - 17; x.lineJoin = x.lineCap = 'round'; x.save(); x.beginPath(); outer(x); x.lineTo(off - h, yN - 4); x.closePath(); x.clip(); const body = () => { x.beginPath(); x.moveTo(-off - h, y0); x.lineTo(t, y0); x.lineTo(t, r - 8); x.quadraticCurveTo(t, r + 6, t - 12, r + 40); x.lineTo(-off - h - 20, r + 40); x.lineTo(-off - h - 20, y0); x.closePath(); }; body(); x.fillStyle = C.base; x.fill(); x.save(); x.clip();
        if (sd > 0) { x.fillStyle = C.lo; x.beginPath(); x.moveTo(t, y0); x.lineTo(t - h * 0.34, y0); x.quadraticCurveTo(t - h * 0.34, r - 6, t - 8, r + 16); x.lineTo(t + 4, r + 16); x.closePath(); x.fill(); } else { x.save(); x.beginPath(); x.rect(-150, -170, 150 - off - h * 0.3, 340); x.clip(); shade(x, sd); x.restore(); }
        const hx = -off - sd * h * 0.52; x.globalAlpha = 0.85; x.strokeStyle = C.hi; x.lineWidth = h * 0.3; x.beginPath(); x.moveTo(hx, y0 - 20); x.lineTo(hx, r - 8); x.stroke(); x.restore();
        x.strokeStyle = C.ln; x.lineWidth = lw; x.beginPath(); x.moveTo(t, y0); x.lineTo(t, r - 8); x.quadraticCurveTo(t, r + 4, t - 5, r + 12); x.stroke(); x.restore(); x.beginPath(); x.rect(-150, -170, 150 + t - 5, 340); x.clip(); x.strokeStyle = C.ln; x.lineWidth = lw; x.beginPath(); x.moveTo(-off - h, yN - 6); x.lineTo(-off - h, yN); x.bezierCurveTo(-off - h, r + 26, off + h, r + 34, off + h, yN - 12); x.stroke();
      };
      for (const [n, sd] of [['coilF', 1], ['coilR', -1]]) { lay(n, -120, -150, 240, 240, piece(sd)); if (two) lay(n.replace('coil', 'fold'), -120, -150, 240, 240, front(sd)); }
    } else {
    lay('coilB', -100, -80, 200, 160, (x) => band(x, PI, PI * 2, { fill: dk, side: 1 }));
    // F … かげが先の側・R … かげがお尻の側(巻く向きを返した時)
    for (const [n, side] of [['coilF', 1], ['coilR', -1]]) lay(n, -100, -80, 200, 160, (x) => { x.save(); x.beginPath(); x.rect(x0 + w / 2 - 1.5, -200, 400, 400); x.clip(); band(x, PI * 2, PI * 3, { tip: true, side }); x.restore(); /* 2周目が1周目の下に入る所の線は出さない */ band(x, 0, PI, { open: true, side }); });
    }
  }
  // 握った所・巻いた所のすぐ外に、薄い影を武器へ落とす
  const on = L.fist || (L.hook === 2 ? null : L.coilF); if (on) { const x = W.cv.getContext('2d'), m = beatQuestWieldCv(on.cv.width, on.cv.height, (y) => { y.drawImage(on.cv, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#1c0a14'; y.fillRect(0, 0, on.cv.width, on.cv.height); }); x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.13; for (const d of [2, 5, 8]) for (const e of [-1, 1]) x.drawImage(m, W.gx + (on.x + e * d) * k, W.gy + on.y * k); x.restore(); m.width = 1; }
  // 鞭: 振る時は、輪をほどいた縄を先へのばす(縄の色は鞭の絵から)
  if (form === 'whip') { const D = W.cv.getContext('2d').getImageData(0, 0, W.cv.width, W.cv.height).data, n = [0, 0, 0, 0]; for (let y = 0; y < W.cv.height; y += 2) for (let x = Math.round(W.cv.width * 0.5); x < W.cv.width; x += 2) { const i = (y * W.cv.width + x) * 4; if (D[i + 3] > 200) { n[3]++; for (let j = 0; j < 3; j++) n[j] += D[i + j]; } } const c = n.slice(0, 3).map((q) => q / (n[3] || 1)), hi = beatQuestGripMix(c, wh, 0.3), lo = beatQuestGripMix(c, [30, 14, 8], 0.62), cut = Math.min(W.cv.width, W.gx + Math.round(W.cv.width * 0.17)); L.len = (cut - W.gx) / k - 6;
    L.grip = { cv: beatQuestWieldCv(cut, W.cv.height, (x) => { x.drawImage(W.cv, 0, 0); x.globalCompositeOperation = 'destination-in'; x.fillRect(0, W.gy - T * k, cut, T * 2 * k); }), x: -W.gx / k, y: -W.gy / k, w: cut / k, h: W.cv.height / k };
    L.cord = { cv: beatQuestWieldCv(420 * k, 26 * k, (x) => { x.scale(k, k); x.fillStyle = lo; x.fillRect(0, 1, 420, 24); x.fillStyle = beatQuestGripMix(c, c, 0); x.fillRect(0, 4, 420, 18); x.lineCap = 'round'; for (let i = -1; i < 36; i++) { const u = i * 12; x.strokeStyle = lo; x.lineWidth = 2.2; x.beginPath(); x.moveTo(u, 4); x.quadraticCurveTo(u + 9, 8, u + 12, 13); x.moveTo(u + 6, 22); x.quadraticCurveTo(u + 10, 17, u + 18, 13); x.stroke(); x.strokeStyle = hi; x.lineWidth = 2; x.beginPath(); x.moveTo(u + 6, 7); x.lineTo(u + 11, 10); x.stroke(); } }) }; }
  L.wp = { cv: W.cv, x: -W.gx / k, y: -W.gy / k, w: W.cv.width / k, h: W.cv.height / k };
  L.form = form; g.width = 1; return L;
};
// 子ごと・武器ごとの、立っている時の持ち方の直し。wd 向き(0 = 相手の方・-90 = 真上)/ g 握る所 / len 長さ / sl 握る所のずらし。無い物は BEAT_QUEST_WIELD_FORMS のまま
const BEAT_QUEST_GRIP_FORMS = {
  Mocchi: {
    spear: { wd: -88, g: 0.27, neck: 0.36, len: 0.9 }, greatsword: { arm: 58, wd: -84, g: 0.12, len: 0.6, swing: 'chop' }, axe: { arm: 60, wd: -86, g: 0.22, len: 0.5, swing: 'chop' }, flute: { wd: -72, g: 0.3, len: 0.42, swing: 'wave' }, stick: { cut: [0.5, 0.52, 0.04, 0.17, 0.2], wd: -72, g: 0.2, len: 0.36, arm: 40, swing: 'drum' },
    chakram: { arm: 60, wd: -86, g: 0.07, len: 0.3 }, bell: { wd: 90, g: 0.09, len: 0.24, arm: 38, swing: 'ring' }, gauntlet: { len: 0.205, g: 0.5, arm: 44, swing: 'punch' }, hammer: { wd: -86, g: 0.2, len: 0.46, swing: 'smash' }, sword: { wd: -78, g: 0.115, len: 0.55 },
  },
  Tiger: { sword: { wd: 7, g: 0.105, len: 0.56 }, spear: { wd: 9, g: 0.27, neck: 0.36, len: 0.78 },
    katana: { wd: 7, g: 0.12, len: 0.6 }, dagger: { wd: 6, g: 0.18, len: 0.36 }, greatsword: { wd: 9, g: 0.12, len: 0.62 }, axe: { wd: 8, g: 0.2, len: 0.56 }, scythe: { wd: 6, g: 0.4, len: 0.74 },
    chakram: { wd: 44, g: 0.08, len: 0.34, swing: 'swing' }, bell: { wd: 90, g: 0.1, len: 0.24, swing: 'ring' }, claw: { wd: 72, len: 0.25 }, gauntlet: { wd: 80, len: 0.26 } },
  Suezo: {
    baton: { wd: -84, g: 0.13, len: 0.46 }, flute: { wd: -82, g: 0.26, len: 0.46 }, dagger: { wd: -84, g: 0.16, len: 0.36, swing: 'swing' }, fan: { wd: -74, g: 0.07, len: 0.29, C: [250, 858] }, bell: { wd: 92, g: 0.08, len: 0.26, C: [262, 800], swing: 'ring' }, tome: { a: 90, wd: -86, g: 0.05, len: 0.3, C: [254, 858] },
    sword: { tail: 1, C: [240, 915], wd: -90, g: 0.04, off: 8, len: 0.64, swing: 'swing' }, chakram: { tail: 1, C: [256, 915], wd: -90, g: 0.05, off: 8, len: 0.38, swing: 'swing' }, whip: { wd: 92, g: 0.17, len: 0.37, C: [236, 826], swing: 'lash' }, staff: { wd: -88, g: 0.3, len: 0.76 }, hammer: { tail: 1, wd: -88, g: 0.1, len: 0.46, swing: 'smash' }, spear: { tail: 1, C: [232, 915], wd: -90, g: 0.05, len: 0.82, swing: 'thrust' } },
};
// ほどいた鞭の形(握る所を 0,0・先の方を右とした座標)。柄の向きに出て、大きな弧で o.t の向き(0 = 相手の方)へ曲がる
const beatQuestGripLash = (x0, o) => { const N = 14, R = 620 * o.e / N, to = (o.t - o.w) * Math.PI / 180, P = [[x0, 0]]; for (let i = 0; i < N; i++) { const v = (i + 0.5) / N, g = to * beatQuestGripEase(v / 0.55) + Math.sin(v * 5 - (o.u - 0.9) * 10) * 0.35 * v * (o.u < 1.06 ? 1 : 0.4), q = P[i]; P.push([q[0] + Math.cos(g) * R, q[1] + Math.sin(g) * R]); } return P; };
const beatQuestGripForm = (sp, form) => ({ lim: 0.55, /* 飾りの多い絵でも、柄を細くしすぎない */ ...BEAT_QUEST_WIELD_FORMS[form], ...((BEAT_QUEST_GRIP_FORMS[sp] || {})[form] || {}) });
// 1コマを描く。c … img・save・translate・rotate・scale・bend を持つ物(舞台の面か、下の beatQuestGripPen)・key(名前) 絵の鍵・o ポーズ { a 腕の向き, w 武器の向き, x・y 舌の先のずれ }・body() その子の体
const beatQuestGripDraw = (c, sp, L, key, o, body) => {
  const K = beatQuestGripKid(sp, L.form), rad = Math.PI / 180, fy = (K.how === 'tongue' || K.how === 'tail') && o.w > -42 ? -1 : 1 /* 下げて持つ・前へ向ける時は、体の側から来るように巻く向きを返す */, put = (n) => { const p = L[n]; if (p) c.img(key(n), p.x, p.y, p.w, p.h); }, held = (G, back, front) => { c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); if (back) { c.save(); c.scale(1, fy); put(back); c.restore(); } if (o.sl) c.translate(o.sl, 0); if (o.e > 0.02 && L.cord) { c.cord(beatQuestGripLash(L.len, o)); put('grip'); } else put('wp'); c.restore(); return () => { c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); c.scale(1, fy); if (front) put(front); c.restore(); }; };
  if (K.how === 'hand') {
    const F = beatQuestGripForm(sp, L.form), wear = F.how === 'wear', g0 = Math.atan2(K.H[1] - K.S[1], K.H[0] - K.S[0]), l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]);
    const side = (m, aa, f) => { c.save(); if (m) { c.translate(K.mir, 0); c.scale(-1, 1); } const a = Math.PI - aa * rad; f(a, [K.S[0] + Math.cos(a) * l, K.S[1] + Math.sin(a) * l]); c.restore(); }, arm = (a) => { c.save(); c.translate(K.S[0], K.S[1]); c.rotate(a - g0); c.translate(-K.S[0], -K.S[1]); put('arm'); c.restore(); }, all = K.two ? [[1, o.b == null ? o.a : o.b, o.w2 == null ? o.w : o.w2], [0, o.a, o.w]] : [[0, o.a, o.w]], w0 = o.w;
    for (const [m, aa] of all) side(m, aa, (a, G) => { if (wear) { o.w = aa; held([K.S[0] + Math.cos(a) * (l - 42), K.S[1] + Math.sin(a) * (l - 42)], '', '')(); } arm(a); }); // 手甲は、腕の向きにはめる(腕が手前)
    body(); if (!wear) for (const [m, aa, w] of all) side(m, aa, (a, G) => { o.w = w; held(G, '', 'fist')(); }); o.w = w0;
  } else if (K.how === 'paw') { body(); K.at.forEach((p, i) => { held(p, '', ''); put(`leg${i}`); }); }
  else if (K.how === 'mouth') { body(); put('jaw'); held(K.M, '', ''); put('fang'); }
  else {
    // 舌・しっぽ: 付け根から柄まで、曲がりが1回だけの大きな弧(社長 r1223-663「もっとなめらかな曲線に」)。柄には直角に着き、そのまま巻く帯へ続く
    const C0 = o.C || K.C, G = [C0[0] + (o.x || 0), C0[1] + (o.y || 0)], C = Math.cos(o.w * rad), S = Math.sin(o.w * rad), to = (x, y) => [G[0] - (x * C - y * S), G[1] + x * S + y * C], E = to(L.x0, (K.how === 'tail' ? L.r - 17 : -L.r) * fy), d = ((k) => { const X = S * fy - C * k, Y = C * fy + S * k, n = Math.hypot(X, Y); return [X / n, Y / n]; })(fy < 0 && K.how === 'tail' ? 0.32 : 0) /* 前へ向けた時は、少しななめに着けて、先がかぎの形に曲がらないようにする */, D = Math.hypot(E[0] - K.T[0], E[1] - K.T[1]), q = Math.min(D * 0.5, 210), lean = Math.max(-0.7, Math.min(0.7, (E[0] - K.T[0]) / 900)), P = beatQuestGripArc(K.T, [K.T[0] + lean * D * 0.4, K.T[1] + Math.min(D * 0.42, 190, Math.max(70, (E[1] - K.T[1]) * 0.8)) + 120 * Math.max(0, -d[1])], [E[0] - d[0] * q, E[1] - d[1] * q], [E[0] + d[0] * 5, E[1] + d[1] * 5]);
    if (K.how !== 'tail') body(); c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); c.scale(1, fy); put('coilB'); c.restore(); const edges = beatQuestGripEdges(P, (v) => beatQuestGripWide(K, v), [-C, S]), arc = () => c.tongue(edges, K, L); const f = fy < 0 ? 'coilR' : 'coilF'; if (K.how === 'tail') { if (L.hook === 2) { held(G, f, '')(); arc(); body(); c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); c.scale(1, fy); put(f.replace('coil', 'fold')); c.restore(); } else { arc(); body(); held(G, '', f)(); } } else { const end = held(G, '', f); put('bed'); arc(); put('lip'); end(); }
  }
};
// 帯の両ふち。先の方では、切り口を柄の向きにそろえて、巻く帯とぴったりつなぐ(axis = 柄の先の向き)
const beatQuestGripEdges = (P, w, axis) => { const N = P.length - 1, L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = i / N, k = beatQuestGripEase((v - 0.55) / 0.45), h = w(v) / 2; let X = (b[1] - a[1]) / l, Y = -(b[0] - a[0]) / l; const s = X * axis[0] + Y * axis[1] < 0 ? -1 : 1; X += (axis[0] * s - X) * k; Y += (axis[1] * s - Y) * k; const z = 1 - beatQuestGripEase(v / 0.2); X += ((X < 0 ? -1 : 1) - X) * z; Y -= Y * z; /* 付け根の切り口は、いつも水平(口・体のかげに隠れる) */ const m = Math.hypot(X, Y) || 1; L.push([p[0] - X / m * h, p[1] - Y / m * h]); R.push([p[0] + X / m * h, p[1] + Y / m * h]); }); for (const Q of [L, R]) for (let i = N - 1; i >= 0; i--) if ((Q[i + 1][0] - Q[i][0]) * (P[i + 1][0] - P[i][0]) + (Q[i + 1][1] - Q[i][1]) * (P[i + 1][1] - P[i][1]) < 0) Q[i] = Q[i + 1]; /* 内側で折り返した点は、1つにまとめる(付け根に小さい輪が出る) */ for (const Q of [L, R]) for (let j = 0; j < 14; j++) { const c = Q.map((q) => [...q]); for (let i = 1; i < N - 2; i++) Q[i] = [0, 1].map((n) => (c[i - 1][n] + c[i][n] * 2 + c[i + 1][n]) / 4); } /* 角を取る */ return { P, L, R }; };
// 3次の曲線1本を、同じ間かくで取り直す
const beatQuestGripArc = (a, b, c, d, n = 40) => { const F = []; for (let i = 0; i <= 80; i++) { const t = i / 80, u = 1 - t; F.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } const S = [0]; for (let i = 1; i < F.length; i++) S.push(S[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1])); const R = []; for (let i = 0, j = 1; i <= n; i++) { const w = S[80] * i / n; while (j < 80 && S[j] < w) j++; const v = (w - S[j - 1]) / (S[j] - S[j - 1] || 1); R.push([F[j - 1][0] + (F[j][0] - F[j - 1][0]) * v, F[j - 1][1] + (F[j][1] - F[j - 1][1]) * v]); } return R; };
// 1枚の絵へ描く時の筆(舞台の面と同じ口)
const beatQuestGripPen = (x, L) => ({ img: (n, a, b, w, h) => x.drawImage(L[n].cv, a, b, w, h), save: () => x.save(), restore: () => x.restore(), translate: (a, b) => x.translate(a, b), rotate: (r) => x.rotate(r), scale: (a, b) => x.scale(a, b), cord: () => {}, tongue: (P, K) => beatQuestGripTube(x, P, (v) => beatQuestGripWide(K, v), L.C, { side: 1, shade: 0.34, lw: 3.6, open: true, both: true, crease: K.crease, h0: 0.02, h1: 1, hw: 0.15, even: true, from: K.how === 'tail' ? 0 : 0.2 }) });
// 武器の技の時の動き。u … 当たりが 1.06 の時刻(秒)。a 腕の向き・w 武器の向き・x・y 舌の先のずれ・sl くわえた武器の前後のすべり(どれも元の絵の画素か度)
const BEAT_QUEST_GRIP_MOVES = {
  hand: {
    thrust: { a: [[0.62, 62], [0.92, 74], [1.06, 14, 'i'], [1.18, 8, 'o'], [1.5, 20]], w: [[0.62, -10], [0.92, -2], [1.06, 2, 'i'], [1.5, 0]] },
    chop: { a: [[0.62, 0], [0.92, -46], [1.0, -30, 'i'], [1.06, 34, 'l'], [1.16, 52, 'o'], [1.5, 48]], w: [[0.62, -90], [0.92, -98], [1.0, -92, 'i'], [1.06, 6, 'l'], [1.15, 44, 'o'], [1.5, 36]] },
    wave: { a: [[0.62, 24], [0.84, 2], [1.06, 26, 'i'], [1.24, 4], [1.5, 24]], w: [[0.62, -86], [0.84, -98], [1.06, -58, 'i'], [1.24, -84], [1.5, -70]] },
    ring: { a: [[0.62, 6], [0.84, -14], [1.06, 14, 'i'], [1.24, -6], [1.5, 12]], w: [[0.62, 76], [0.84, 112], [1.06, 64, 'i'], [1.24, 114], [1.42, 78], [1.6, 98]] },
    drum: { a: [[0.62, -10], [0.92, -34], [1.06, 34, 'i'], [1.2, 0], [1.34, 34, 'i'], [1.5, 30]], b: [[0.62, 20], [0.92, 26], [1.0, -26], [1.2, 34, 'i'], [1.36, 6], [1.5, 30]], w: [[0.62, -86], [0.92, -100], [1.06, -26, 'i'], [1.2, -80], [1.34, -28, 'i'], [1.5, -46]], w2: [[0.62, -70], [0.92, -76], [1.0, -96], [1.2, -28, 'i'], [1.36, -74], [1.5, -56]] },
    punch: { a: [[0.62, 58], [0.92, 76], [1.06, 4, 'i'], [1.18, -4, 'o'], [1.5, 14]], b: [[0.62, 40], [0.92, 26], [1.06, 60], [1.5, 50]] },
    smash: { a: [[0.62, 0], [0.92, -48], [1.0, -30, 'i'], [1.06, 52, 'l'], [1.16, 74, 'o'], [1.5, 70]], w: [[0.62, -90], [0.92, -98], [1.0, -90, 'i'], [1.06, 52, 'l'], [1.14, 84, 'o'], [1.5, 80]] }, swing: { a: [[0.62, 2], [0.92, -38], [1.06, 26, 'i'], [1.16, 46, 'o'], [1.5, 40]], w: [[0.62, -92], [0.92, -106], [1.0, -96, 'i'], [1.06, -30, 'l'], [1.16, 8, 'o'], [1.5, 0]] },
  },
  paw: { swing: {} }, // 足にはめた物は、足と一緒に動く
  mouth: { ring: { w: [[0.62, 70], [0.84, 112], [1.06, 66, 'i'], [1.22, 108], [1.4, 80], [1.6, 96]] }, swing: { w: [[0.62, -4], [0.92, -11], [1.06, 20, 'i'], [1.16, 29, 'o'], [1.5, 22]], sl: [[0.62, -8], [0.92, -14], [1.06, 0, 'i'], [1.16, -6, 'o'], [1.5, -4]] /* 牙の間から柄が抜けない所まで */ }, thrust: { w: [[0.62, 2], [0.92, -2], [1.06, 3, 'i'], [1.5, 5]], sl: [[0.62, -30], [0.92, -52], [1.06, 26, 'i'], [1.18, 34, 'o'], [1.5, 18]] } },
  tail: {
    smash: { x: [[0.62, -20], [0.92, -30], [1.06, -100, 'i'], [1.5, -80]], y: [[0.62, -70], [0.92, -130], [1.06, -150, 'i'], [1.16, -130], [1.5, -120]], w: [[0.62, -88], [0.92, -94], [1.02, -92], [1.06, 0, 'l'], [1.14, 22, 'o'], [1.5, 14]] },
    swing: { x: [[0.62, -20], [0.92, -30], [1.06, -100, 'i'], [1.5, -70]], y: [[0.62, -60], [0.92, -110], [1.06, -150, 'i'], [1.5, -120]], w: [[0.62, -88], [0.92, -96], [1.02, -94], [1.06, -14, 'l'], [1.16, 12, 'o'], [1.5, 4]] },
    thrust: { x: [[0.62, -40], [0.92, -20], [1.06, -150, 'i'], [1.18, -165, 'o'], [1.5, -110]], y: [[0.62, -150], [0.92, -150], [1.06, -165, 'i'], [1.5, -140]], w: [[0.62, -8], [0.92, -4], [1.06, -2, 'i'], [1.5, -6]] },
  },
  tongue: {
    ring: { x: [[0.62, -16], [0.84, -6], [1.06, -40, 'i'], [1.24, -10], [1.42, -34]], y: [[0.62, -20], [0.84, -34], [1.06, -10, 'i'], [1.24, -30], [1.42, -8]], w: [[0.62, 78], [0.84, 112], [1.06, 66, 'i'], [1.24, 112], [1.42, 80], [1.6, 98]] },
    swing: { x: [[0.62, -10], [0.92, 0], [1.06, -110, 'i'], [1.18, -120, 'o'], [1.5, -70]], y: [[0.62, -70], [0.92, -120], [1.06, -50, 'i'], [1.18, -20, 'o'], [1.5, -14]], w: [[0.62, -88], [0.92, -98], [1.06, -60, 'i'], [1.16, -48, 'o'], [1.5, -58]] },
    lash: { x: [[0.62, -30], [0.92, -16], [1.06, -96, 'i'], [1.18, -110, 'o'], [1.5, -60]], y: [[0.62, -110], [0.92, -160], [1.06, -100, 'i'], [1.18, -80, 'o'], [1.5, -50]], w: [[0.62, -84], [0.92, -96], [1.06, -62, 'i'], [1.18, -54, 'o'], [1.46, -60], [1.7, 88]], e: [[0.84, 0], [0.96, 0.4], [1.06, 1, 'i'], [1.3, 0.96], [1.46, 0, 'i']], t: [[0.84, -130], [0.96, -120], [1.06, -4, 'i'], [1.2, 12, 'o'], [1.46, 30]] },
    cast: { x: [[0.62, -6], [0.92, -4], [1.06, -56, 'i'], [1.18, -64, 'o'], [1.5, -40]], y: [[0.62, -44], [0.92, -76], [1.06, -66, 'i'], [1.5, -44]], w: [[0.62, -90], [0.92, -93], [1.06, -64, 'i'], [1.18, -58, 'o'], [1.5, -66]] },
  },
};
const beatQuestGripPose = (sp, form, u) => { const K = beatQuestGripKid(sp, form), F = beatQuestGripForm(sp, form), M = BEAT_QUEST_GRIP_MOVES[K.how], m = u == null ? {} : M[F.swing] || M.swing, go = (n, v) => (m[n] ? beatQuestWieldTrack(u, [[0.36, v], ...m[n], [1.96, v]]) : v); const a0 = F.arm == null ? K.rest || 0 : F.arm, w0 = F.wd; return { a: go('a', a0), b: m.b ? go('b', a0) : null, w2: m.w2 ? go('w2', w0) : null, w: go('w', F.wd), x: go('x', 0), y: go('y', 0), sl: go('sl', 0), e: m.e ? go('e', 0) : 0, t: go('t', 0), u: u || 0, C: F.C }; };
// 立っている時の1枚。im 出す色の立ち絵。戻り値は beatQuestWieldBake と同じ形(場所と大きさは、立ち絵の中身の四角に対する割合)
const beatQuestGripBake = (im, sp, form, L, k) => {
  const K = beatQuestGripKid(sp, form), [bx, by, bw, bh] = K.box, pad = 0.4 * bh, w = bw + pad * 2, h = bh + pad * 2, cv = beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(pad - bx, pad - by); beatQuestGripDraw(beatQuestGripPen(x, L), sp, L, (n) => n, beatQuestGripPose(sp, form), () => { if (!beatQuestGripCuts(K)) return; const b = beatQuestGripBody(im, sp, k, form); x.globalCompositeOperation = 'destination-out'; x.drawImage(b, 0, 0, K.iw, K.iw * b.height / b.width); x.globalCompositeOperation = 'source-over'; b.width = 1; }); });
  const D = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let a = cv.width, b = cv.height, r = 0, q = 0; for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (D[(y * cv.width + x) * 4 + 3] > 6) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > q) q = y; }
  const out = beatQuestWieldCv(r - a + 1, q - b + 1, (x) => x.drawImage(cv, -a, -b)); cv.width = 1; return { cv: out, x: (a / k - pad) / bw, y: (b / k - pad) / bh, w: out.width / k / bw, h: out.height / k / bh };
};
// 上げる腕を抜いた体(元の絵と同じ場所・大きさ)
const beatQuestGripBody = (im, sp, k, form) => { const K = beatQuestGripKid(sp, form), ih = K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width), pic = (x) => x.drawImage(im, 0, 0, K.iw, ih); return beatQuestWieldCv(K.iw * k, ih * k, (x) => { x.scale(k, k); pic(x); if (!beatQuestGripCuts(K)) return; beatQuestGripErase(x, K, pic); if (!K.edge) return;
  const c = beatQuestGripDark(im, K.c.ln, K.iw), g = x.createLinearGradient(0, 388, 0, 712), rgb = c.map(Math.round).join(','); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.1, `rgba(${rgb},1)`); g.addColorStop(0.92, `rgba(${rgb},1)`); g.addColorStop(1, `rgba(${rgb},0)`); x.strokeStyle = g; x.lineWidth = 1.6; x.lineJoin = x.lineCap = 'round'; for (const m of K.two ? [0, 1] : [0]) { const P = beatQuestGripCurve(K.edge[m], 6); beatQuestGripLine(x, m ? P.map(([a, b]) => [K.mir - a, b]) : P); x.stroke(); }
}); };
// 近くのいちばん濃い点の色(輪郭の線)
const beatQuestGripDark = (im, [px, py], iw) => { const z = (im.naturalWidth || im.width) / iw, c = beatQuestWieldCv(1, 1), g = c.getContext('2d'); let m = null; for (let i = -8; i <= 8; i++) { g.clearRect(0, 0, 1, 1); g.drawImage(im, Math.round((px + i) * z), Math.round(py * z), 1, 1, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; if (d[3] > 200 && (!m || d[0] + d[1] + d[2] < m[0] + m[1] + m[2])) m = [d[0], d[1], d[2]]; } return m || [90, 40, 50]; };
const BEAT_QUEST_GRIP_PAD = 0.18; // 選ぶ画面の1枚の、左右に足す空き(絵の幅に対する割合。上は2倍)。出す時に同じだけ大きくするので、体の大きさは変わらない
const BEAT_QUEST_GRIP = {
  can: (sp, form) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp) && !!BEAT_QUEST_WIELD_FORMS[form] && (BEAT_QUEST_WIELD_FORMS[form].how !== 'wear' || !!BEAT_QUEST_GRIP_KIDS[sp].paw || BEAT_QUEST_GRIP_KIDS[sp].how === 'hand'),
  has: (sp) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp),
  parts(im, wim, arm, k) { const K = beatQuestGripKid(arm.sp, arm.form), W = beatQuestWieldStraight(wim, arm.form, K, K.box[3] * k, beatQuestGripForm(arm.sp, arm.form)); return beatQuestGripParts(im, arm.sp, arm.form, W, k, arm.key); },
  onBody(cv, arm, wim, iw, ih, z, x0, y0) { // z 元の絵の1画素の大きさ・x0,y0 絵の左上
    const K = beatQuestGripKid(arm.sp, arm.form), [bx, by, bw, bh] = K.box, art = beatQuestWieldCv(iw * z, ih * z, (x) => x.drawImage(cv, -x0, -y0)), L = this.parts(art, wim, arm, z), o = beatQuestGripBake(art, arm.sp, arm.form, L, z), p = Math.round(cv.width * BEAT_QUEST_GRIP_PAD), body = beatQuestGripCuts(K) ? beatQuestGripBody(art, arm.sp, z, arm.form) : null;
    const out = beatQuestWieldCv(cv.width + p * 2, cv.height + p * 2, (x) => { x.translate(p, p * 2); x.drawImage(body || cv, body ? x0 : 0, body ? y0 : 0); x.drawImage(o.cv, x0 + (bx + o.x * bw) * z, y0 + (by + o.y * bh) * z, o.w * bw * z, o.h * bh * z); }); art.width = o.cv.width = 1; return out;
  },
  stage(f, stand, t, A, wim, iw, ih, list) { // list へ面の絵を足す。t.im は、腕を上げる子だけ腕を抜く
    const K = beatQuestGripKid(A.sp, A.form), [bx, by, bw, bh] = K.box, [l, a, r, b] = t.box, W = (r - l) * iw, H = (b - a) * ih, k = t.h / H, L = this.parts(stand, wim, A, k), o = beatQuestGripBake(stand, A.sp, A.form, L, k), n = K.how;
    if (beatQuestGripCuts(K)) { const q = beatQuestGripBody(stand, A.sp, k, A.form), x = t.im.getContext('2d'); x.clearRect(0, 0, t.w, t.h); x.drawImage(q, -l * iw * k, -a * ih * k); q.width = 1; }
    const G = n === 'hand' ? K.S : n === 'mouth' ? K.M : n === 'paw' ? K.at[0] : K.T; f.arm = { sp: A.sp, form: A.form, grip: true, q: null, k: `${f.key}w`, x: (bx + o.x * bw - l * iw) / W, y: (by + o.y * bh - a * ih) / H, w: o.w * bw / W, h: o.h * bh / H, gx: (G[0] - l * iw) / W, gy: (G[1] - a * ih) / H }; list.push([f.arm.k, o.cv]);
    if (A.act) { if (L.C) L.tg = { cv: beatQuestWieldCv(460 * k, 84 * k, (x) => { x.scale(k, k); x.translate(0, 42); beatQuestGripTube(x, Array.from({ length: 21 }, (_, i) => [i * 23, 0]), () => 78, L.C, { even: true, both: true, open: true, from: K.how === 'tail' ? 0 : 0.2, side: 1, shade: 0.34, lw: 4.6, crease: K.crease && true, h0: 0, h1: 1, hw: 0.15 }); }) }; const p = {}; for (const [m, v] of Object.entries(L)) if (v && v.cv) { p[m] = { x: v.x, y: v.y, w: v.w, h: v.h }; list.push([`${f.key}q${m}`, v.cv]); } f.arm.act = { L: { ...p, form: A.form, x0: L.x0, r: L.r, hook: L.hook, len: L.len }, ox: -l * iw / W, oy: -a * ih / H, sx: 1 / W, sy: 1 / H }; f.arm.live = (c, x, y, w, h) => { c.save(); c.translate(x + w / 2, y + h); const on = this.act(c, f, w, h); c.restore(); return on; }; }
  },
  act(c, f, w, h) {
    const A = f.arm, S = A.act, u = 1.06 + A.q / 1000; if (!S || A.q == null || u < 0.36 || u > 1.96) return false; const key = (n) => `${f.key}q${n}`;
    const pen = { img: (k, x, y, a, b) => c.img(k, x, y, a, b), save: () => c.save(), restore: () => c.restore(), translate: (x, y) => c.translate(x, y), rotate: (r) => c.rotate(r), scale: (x, y) => c.scale(x, y), cord: (P) => c.bend(key('cord'), P, P.map((_, i) => 21 * (1 - 0.72 * i / (P.length - 1))), P.map((_, i) => i / (P.length - 1))), tongue: ({ L, R }) => { const N = L.length - 1, m = 42 / 39; /* 面の絵は線の太さの分だけ広い */ let q = null; for (let i = 0; i <= N; i++) { const X = (L[i][0] + R[i][0]) / 2, Y = (L[i][1] + R[i][1]) / 2, e = [[X + (R[i][0] - X) * m, Y + (R[i][1] - Y) * m], [X + (L[i][0] - X) * m, Y + (L[i][1] - Y) * m]]; if (q) c.quad(key('tg'), [q[0], e[0], e[1], q[1]], [(i - 1) / N, 0, i / N, 1]); q = e; } } };
    c.save(); c.translate(-w / 2 + S.ox * w, -h + S.oy * h); c.scale(S.sx * w, S.sy * h); beatQuestGripDraw(pen, A.sp, S.L, key, beatQuestGripPose(A.sp, A.form, u), () => { c.save(); c.translate(-S.ox / S.sx, -S.oy / S.sy); c.bare = true; c.img(f.key, 0, 0, 1 / S.sx, 1 / S.sy); c.bare = false; c.restore(); }); c.restore(); return true;
  },
};
