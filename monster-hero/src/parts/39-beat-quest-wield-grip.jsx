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
    how: 'tongue', box: [282, 261, 596, 775], iw: 1159, hw: 0.05, size: 0.92, T: [578, 682], lip: [[318, 560], [336, 583], [358, 613], [387, 635], [400, 643], [422, 655], [445, 666], [474, 676], [510, 684], [540, 687], [580, 688], [620, 687], [670, 682], [720, 671], [756, 656], [784, 640]], C: [226, 858], foot: 1034, wide: 196, thin: 136,
    c: { base: [540, 730], hi: [540, 730], lo: [470, 690], ln: [400, 660] },
    // しっぽ(下の1本足)で持つ時: 足を体から抜き、同じ付け根から地面をはって柄に巻く
    tail: { how: 'tail', T: [580, 772], C: [300, 912], wide: 172, mid: 116, thin: 108, c: { base: [560, 905], hi: [560, 950], lo: [521, 880], ln: [518, 900] }, arm: [[494, 812], [500, 822], [540, 829], [580, 831.5], [620, 829], [660, 822], [668, 812], [668, 1046], [494, 1046]] },
  },
};
const beatQuestGripKid = (sp, form) => { const K = BEAT_QUEST_GRIP_KIDS[sp]; const F = beatQuestGripForm(sp, form); return K.tail && F.tail ? { ...K, ...K.tail } : F.tw ? { ...K, tip: F.tw } : K.paw && F.how === 'wear' ? { ...K, ...K.paw } : K.how === 'hand' && beatQuestGripBoth(F) ? { ...K, two: true } : K; }; // その武器を持つ所の表
const beatQuestGripBoth = (F) => F.how === 'both' || F.how === 'wear';
const beatQuestGripCuts = (K) => K.how === 'hand' || K.how === 'tail'; // 体の一部を抜いて、動かした形に替える持ち方
const beatQuestGripWide = (K, v) => K.how === 'tail' ? K.thin + (K.mid - K.thin) * (1 - beatQuestGripEase((v - 0.62) / 0.38)) + (K.wide - K.mid) * Math.max(0, 1 - v / 0.5) ** 2 : K.thin + (K.wide - K.thin) * (1 - Math.max(0, Math.min(1, v))) ** 1.4 - (K.thin - (K.tip || K.thin)) * beatQuestGripEase((v - 0.5) / 0.5); // 舌・しっぽの太さ(付け根 → 持つ所)。tip … 細い物を持つ時の舌の先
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
  const side = o.side || 1, S = side > 0 ? L : R, T = side > 0 ? R : L; const inner = (k) => P.map((p, i) => [p[0] + (S[i][0] - p[0]) * k, p[1] + (S[i][1] - p[1]) * k]); if (o.even) { x.fillStyle = C.side || C.lo; beatQuestGripLine(x, [...S, ...inner(1 - (o.shade || 0.42)).reverse()], true); x.fill(); } else { x.strokeStyle = C.lo; x.lineWidth = w(0.5) * (o.shade || 0.42); beatQuestGripLine(x, S); x.stroke(); } // かげ
  if (o.crease) { x.strokeStyle = C.lo; x.lineWidth = o.even ? 6 : w(0.3) * 0.09; beatQuestGripLine(x, P.slice(0, Math.round(N * (o.crease === true ? 1 : o.crease)))); x.stroke(); }
  const hl = P.map((p, i) => [p[0] + (T[i][0] - p[0]) * 0.52, p[1] + (T[i][1] - p[1]) * 0.52]), h0 = Math.floor(N * (o.h0 || 0.18)), h1 = Math.ceil(N * (o.h1 || 0.8)); x.globalAlpha = o.ha || 0.85; if (o.even) { const at = (k) => P.map((p, i) => [p[0] + (T[i][0] - p[0]) * k, p[1] + (T[i][1] - p[1]) * k]); x.fillStyle = C.hi; beatQuestGripLine(x, [...at((o.gloss || [0, 0.67])[1]), ...at((o.gloss || [0.37])[0]).reverse()], true); x.fill(); } else { x.strokeStyle = C.hi; x.lineWidth = w(0.5) * (o.hw || 0.2); beatQuestGripLine(x, hl.slice(h0, h1)); x.stroke(); } x.restore();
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
    const C = { base: beatQuestGripMix(cb, cb, 0), hi: beatQuestGripMix(ch, wh, 0.55), lo: far(cl, cb), ln: K.how === 'tail' ? line(dark(K.c.ln)) : line(cl.map((v, i) => v + ([54, 6, 18][i] - v) * 0.52)) }, w = K.tip || K.thin, r = T / 2 + 6, lw = 3.6; C.side = K.how === 'tongue' ? beatQuestGripMix(cl, dark(K.c.ln), 0.3) : C.lo; C.gl = beatQuestGripMix(cb, ch.map((v) => v + (255 - v) * 0.55), 0.85); L.C = C; L.r = r;
    if (K.how === 'tongue') lay('bed', 440, 690, 280, 66, (x) => { x.beginPath(); x.moveTo(466, 694); x.lineTo(692, 694); x.quadraticCurveTo(704, 722, 672, 738); x.quadraticCurveTo(628, 751.5, 580, 751.5); x.quadraticCurveTo(528, 751.5, 486, 738); x.quadraticCurveTo(456, 722, 466, 694); x.closePath(); x.fillStyle = beatQuestGripMix(cl, cl, 0); x.fill(); }); // 口の中に描いてある舌の先を、奥の色で平らにする(のびた舌と2枚に見えないように)
    if (K.how === 'tongue') lay('lip', 280, 490, 510, 206, (x) => { beatQuestGripLine(x, [[318, 490], ...K.lip, [784, 490]], true); x.clip(); pic(x); }); // 上くちびる。舌の付け根の上へ重ね、口の中から出ているように見せる
    if (K.how === 'tail') {
      // しっぽ: 柄の後ろを通り、武器の先の側へくるっと巻いて、少しふくらんだ丸い玉で柄を抱える(社長 r1223-681)。1本の線に沿って、手前ほど後に描く
      const a = 62, R0 = 56, y1 = 2, yS = y1 - 64, TH = 4.1, N = 72, B = w * 0.6, M = N + 22, D = y1 - yS, sl9 = 0.34; L.x0 = -a; L.yB = yS + 5; L.sl = sl9; L.xr = sl9 * D / 2;
      const make = (sl, dx, dy, gloss) => {
        const P = [], far9 = [0]; for (let i = -8; i < 14; i++) { const y = yS + D * i / 14; P.push([-a - sl * (y1 - y) ** 2 / (2 * D), y]); } for (let i = 0; i <= N; i++) { const t = TH * i / N, q = R0 * (1 - 0.46 * beatQuestGripEase((t - 1.7) / (TH - 1.7))); P.push([-a + R0 - Math.cos(t) * q, y1 + Math.sin(t) * q]); }
        for (let i = M; i > 0; i--) far9.unshift(far9[0] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const half = (i) => { const neck = w / 2 - 5 * beatQuestGripEase(i / M / 0.7), d = far9[i], ball = d < B ? Math.sqrt(B * B - d * d) : 0; return (Math.max(neck, ball) + 4 * Math.max(0, 1 - Math.abs(neck - ball) / 12) ** 2) / Math.hypot(1, sl * Math.max(0, y1 - P[i][1]) / D * (i < 22 ? 0.45 : 0)); /* 弧の切り口は柄の向きにそろっている */ };
        const E = P.map((p, i) => { const u = P[Math.max(0, i - 1)], v = P[Math.min(M, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, h = half(i), nx = -(v[1] - u[1]) / l * h, ny = (v[0] - u[0]) / l * h; return [[p[0] + nx, p[1] + ny], [p[0] - nx, p[1] - ny], Math.atan2(v[1] - u[1], v[0] - u[0])]; });
        for (const n of [0, 1]) for (let i = M - 1; i >= 0; i--) if ((E[i + 1][n][0] - E[i][n][0]) * (P[i + 1][0] - P[i][0]) + (E[i + 1][n][1] - E[i][n][1]) * (P[i + 1][1] - P[i][1]) < 0) E[i][n] = E[i + 1][n]; // 内側で折り返した点は、1つにまとめる
        const run = (x, i0, i1, open) => { for (let i = i0; i <= i1; i++) x[i > i0 ? 'lineTo' : 'moveTo'](E[i][0][0], E[i][0][1]); if (i1 === M) x.arc(P[M][0], P[M][1], half(M), E[M][2] + Math.PI / 2, E[M][2] - Math.PI / 2, true); else if (open) x.moveTo(E[i1][1][0], E[i1][1][1]); for (let i = i1; i >= i0; i--) x.lineTo(E[i][1][0], E[i][1][1]); };
        return (x) => { x.lineJoin = x.lineCap = 'round'; for (const [i0, i1] of [[sl ? 2 : 8, 60], [48, M]]) {
          x.beginPath(); run(x, i0, i1); x.closePath(); x.fillStyle = C.base; x.fill(); x.save(); x.clip(); x.fillStyle = C.lo; x.fillRect(-300, -300, 600, 600);
          x.beginPath(); x.save(); x.translate(dx, dy); run(x, Math.max(0, i0 - 8), i1 === M ? M : i1 + 20); x.closePath(); x.restore(); x.fillStyle = C.base; x.fill(); // 少しずらした同じ形の外側が、かげになる
          for (const n of [36, 40, 44, 50]) { x.beginPath(); x.arc(E[n][1][0], E[n][1][1], i0 > 8 ? 18 : 30, 0, 7); x.fill(); }
          if (i0 > 8 && !sl) { x.beginPath(); x.arc(P[M][0], P[M][1], half(M) + 3, 0, 7); x.fill(); const O = [], I = []; let n0 = 49; while (n0 < M && Math.hypot(E[n0 + 1][1][0] - E[n0][1][0], E[n0 + 1][1][1] - E[n0][1][1]) < 0.4) n0++; for (let i = n0; i <= M + 20; i++) { const a = E[M][2] - Math.PI / 2 + Math.PI * (i - M) / 20, q = i <= M ? E[i][1] : [P[M][0] + Math.cos(a) * half(M), P[M][1] + Math.sin(a) * half(M)], f = beatQuestGripEase((i - n0) / 16); O.push(q); I.unshift([q[0] + dx * f, q[1] + dy * f]); } x.fillStyle = C.lo; beatQuestGripLine(x, [...O, ...I], true); x.fill(); } // 玉のかげは、巻きこんだ所から少しずつ太く
          x.restore();
          if (i0 > 8) { const [u, v] = E[i0], at = (t) => [v[0] + (u[0] - v[0]) * t, v[1] + (u[1] - v[1]) * t]; x.strokeStyle = C.base; x.lineWidth = 3; x.lineCap = 'butt'; x.beginPath(); x.moveTo(...at(0.03)); x.lineTo(...at(0.8)); x.stroke(); x.lineCap = 'round'; } // 重ねた所の、細い線を消す
          x.beginPath(); run(x, i0, i1, true); x.strokeStyle = C.ln; x.lineWidth = lw; x.stroke(); if (i0 > 8) continue;
          x.strokeStyle = C.gl; x.lineWidth = w * 0.15; x.beginPath(); for (let i = 0; i < 24; i++) { const n = dx > 0 ? 1 : 0; x[i ? 'lineTo' : 'moveTo'](P[i][0] + (E[i][n][0] - P[i][0]) * 0.52, P[i][1] + (E[i][n][1] - P[i][1]) * 0.52); } x.stroke();
          x.save(); x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, yS, 0, yS + 5); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-200, yS - 90, 300, 95); x.restore(); } // 弧と重なる所は、だんだん出す(切り口の細い線を見せない)
          x.strokeStyle = C.gl; x.lineWidth = w * 0.15; x.beginPath(); x.arc(P[M][0], P[M][1], B * 0.6, gloss, gloss + 1.25); x.stroke(); };
      };
      lay('coilF', -145, -110, 275, 250, make(0, w * 0.17, -5, -0.5)); lay('coilR', -145, -110, 275, 250, make(sl9, -w * 0.17, 8, 1.3));
    } else {
      // 舌: 広い舌が柄の手前を通り、丸くて太い先が向こうへ回りこんで、のり巻きのように1回くるむ。下の縁に厚み、まん中に浅いみぞ(社長 r1223-681)
      const h = w / 2, y0 = -r - 26, x0 = F0.x0 || 0, y1 = r + h * 0.42; L.x0 = x0; L.yB = y0 + 5; L.sl = 0;
      const lobe = (sd) => (x) => { // 向こうへ回った先(舌の裏側)
        const e = [x0 - sd * (h * 0.92), -r - h * 0.36], q = h * 0.62, sp = () => { x.beginPath(); x.moveTo(x0, y1 - 6); x.bezierCurveTo(x0 - sd * h * 1.1, y1 - 2, x0 - sd * h * 1.52, r, x0 - sd * h * 1.56, -r * 0.4); x.bezierCurveTo(x0 - sd * h * 1.58, e[1] - q * 0.7, x0 - sd * h * 0.9, e[1] - q * 0.86, x0 - sd * h * 0.5, e[1] + 4); x.lineTo(x0, 0); x.closePath(); };
        x.lineJoin = x.lineCap = 'round'; sp(); x.fillStyle = beatQuestGripMix(cb, cl, 0.55); x.fill(); x.save(); x.clip(); x.strokeStyle = C.side; x.lineWidth = h * 0.22; x.beginPath(); x.moveTo(x0 - sd * h, y1); x.lineTo(x0 - sd * h, e[1] + 10); x.stroke(); x.restore(); x.strokeStyle = C.ln; x.lineWidth = lw; sp(); x.stroke();
      };
      const front = (sd) => (x) => { // 手前の先。sd … 厚みの側(-1 = 武器のお尻の側)
        const rim = (a = 0) => { x.moveTo(x0 - h, y0 - a); x.lineTo(x0 - h, y1 - h * 0.86); x.bezierCurveTo(x0 - h, y1 - h * 0.2, x0 - h * 0.6, y1, x0, y1); x.bezierCurveTo(x0 + h * 0.6, y1, x0 + h, y1 - h * 0.2, x0 + h, y1 - h * 0.86); x.lineTo(x0 + h, y0 - a); };
        x.lineJoin = x.lineCap = 'round'; x.beginPath(); rim(); x.closePath(); x.fillStyle = C.base; x.fill(); x.save(); x.clip();
        x.beginPath(); x.rect(-300, -300, 600, 600); x.save(); x.translate(-sd * h * 0.3, -h * 0.1); rim(60); x.closePath(); x.restore(); x.fillStyle = C.side; x.fill('evenodd');
        x.strokeStyle = C.lo; x.lineWidth = 6; x.beginPath(); x.moveTo(x0, y0 - 10); x.lineTo(x0, y1 - h * 0.95); x.stroke();
        x.strokeStyle = C.gl; x.lineWidth = h * 0.2; x.beginPath(); x.moveTo(x0 - sd * h * 0.52, y0 - 10); x.lineTo(x0 - sd * h * 0.52, y1 - h * 0.92); x.quadraticCurveTo(x0 - sd * h * 0.5, y1 - h * 0.56, x0 - sd * h * 0.26, y1 - h * 0.4); x.stroke(); x.restore();
        x.strokeStyle = C.ln; x.lineWidth = lw; x.beginPath(); rim(); x.stroke();
        x.save(); x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, y0, 0, y0 + 5); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-300, y0 - 6, 600, 11); x.restore(); // 弧と重なる所は、だんだん出す(切り口の細い線を見せない)
      };
      lay('coilF', -130, -90, 260, 200, front(-1)); lay('coilR', -130, -90, 260, 200, front(1)); lay('backF', -130, -130, 260, 230, lobe(-1)); lay('backR', -130, -130, 260, 230, lobe(1));
    }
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
  Mocchi: {
    spear: { wd: -88, g: 0.27, neck: 0.36, len: 0.9 }, greatsword: { arm: 58, wd: -84, g: 0.12, len: 0.6, swing: 'chop' }, axe: { arm: 60, wd: -86, g: 0.22, len: 0.5, swing: 'chop' }, flute: { wd: -72, g: 0.3, len: 0.42, swing: 'wave' }, stick: { cut: [0.5, 0.52, 0.04, 0.17, 0.2], wd: -72, g: 0.2, len: 0.36, arm: 40, swing: 'drum' },
    chakram: { arm: 60, wd: -86, g: 0.07, len: 0.3 }, bell: { wd: 90, g: 0.09, len: 0.24, arm: 38, swing: 'ring' }, gauntlet: { len: 0.205, g: 0.5, arm: 44, swing: 'punch' }, hammer: { wd: -86, g: 0.2, len: 0.46, swing: 'smash' }, sword: { wd: -78, g: 0.115, len: 0.55 },
  },
  Tiger: { sword: { wd: 7, g: 0.105, len: 0.64 }, spear: { wd: 9, g: 0.27, neck: 0.36, len: 0.78 },
    katana: { wd: 7, g: 0.12, len: 0.64 }, dagger: { wd: 6, g: 0.18, len: 0.48 }, greatsword: { wd: 9, g: 0.12, len: 0.70 }, axe: { wd: 8, g: 0.2, len: 0.56 }, scythe: { wd: 6, g: 0.4, len: 0.74 },
    chakram: { wd: 44, g: 0.08, len: 0.34, swing: 'swing' }, bell: { wd: 90, g: 0.1, len: 0.24, swing: 'ring' }, claw: { wd: 72, len: 0.25 }, gauntlet: { wd: 80, len: 0.26 } },
  Suezo: {
    baton: { tw: 92, wd: -84, g: 0.13, len: 0.46 }, flute: { tw: 92, wd: -82, g: 0.26, len: 0.46 }, dagger: { tw: 92, wd: -84, g: 0.16, len: 0.36, swing: 'swing' }, fan: { tw: 96, wd: -74, g: 0.07, len: 0.29, C: [250, 858] }, bell: { tw: 96, wd: 92, g: 0.08, len: 0.26, C: [262, 800], swing: 'ring' }, tome: { a: 90, wd: -86, g: 0.05, len: 0.3, C: [288, 852] },
    sword: { tail: 1, C: [286, 912], wd: -90, g: -0.05, len: 0.64, swing: 'swing' }, chakram: { tail: 1, C: [300, 912], wd: -90, g: -0.06, len: 0.38, swing: 'swing' }, whip: { wd: 92, g: 0.17, len: 0.37, C: [244, 800], swing: 'lash' }, staff: { wd: -88, g: 0.3, len: 0.76, C: [240, 858] }, hammer: { tail: 1, wd: -88, g: 0.1, len: 0.46, swing: 'smash' }, spear: { tail: 1, C: [286, 912], wd: -90, g: 0.05, len: 0.82, swing: 'thrust' } },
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
    const C0 = o.C || K.C, G = [C0[0] + (o.x || 0), C0[1] + (o.y || 0)], C = Math.cos(o.w * rad), S = Math.sin(o.w * rad), to = (x, y) => [G[0] - (x * C - y * S), G[1] + x * S + y * C], E = to(L.x0 - (fy < 0 ? (L.xr || 0) + 5 * L.sl : 0), (L.yB - 5) * fy), d = ((k) => { const X = S * fy - C * k, Y = C * fy + S * k, n = Math.hypot(X, Y); return [X / n, Y / n]; })(fy < 0 ? L.sl : 0) /* 前へ向けた時は、少しななめに着けて、先がかぎの形に曲がらないようにする */, D = Math.hypot(E[0] - K.T[0], E[1] - K.T[1]), q = Math.min(D * 0.5, 210), lean = Math.max(-0.7, Math.min(0.7, (E[0] - K.T[0]) / 900)), P = beatQuestGripArc(K.T, [K.T[0] + lean * D * 0.4, K.T[1] + Math.min(D * 0.42, 190, Math.max(70, (E[1] - K.T[1]) * 0.8)) + 120 * Math.max(0, -d[1])], [E[0] - d[0] * q, E[1] - d[1] * q], [E[0] + d[0] * 5, E[1] + d[1] * 5]);
    const edges = beatQuestGripEdges(P, (v) => beatQuestGripWide(K, v), [-C, S], 0), arc = () => c.tongue(edges, K, L); const f = fy < 0 ? 'coilR' : 'coilF'; if (K.how === 'tail') { arc(); body(); held(G, '', f)(); } else { body(); const end = held(G, f.replace('coil', 'back'), f); put('bed'); arc(); put('lip'); end(); }
  }
};
// 帯の両ふち。先の方では、切り口を柄の向きにそろえて、巻く帯とぴったりつなぐ(axis = 柄の先の向き)
const beatQuestGripEdges = (P, w, axis, end = 2) => { const N = P.length - 1, L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = i / N, k = beatQuestGripEase((v - 0.55) / 0.45), h = w(v) / 2; let X = (b[1] - a[1]) / l, Y = -(b[0] - a[0]) / l; const s = X * axis[0] + Y * axis[1] < 0 ? -1 : 1; X += (axis[0] * s - X) * k; Y += (axis[1] * s - Y) * k; const z = 1 - beatQuestGripEase(v / 0.2); X += ((X < 0 ? -1 : 1) - X) * z; Y -= Y * z; /* 付け根の切り口は、いつも水平(口・体のかげに隠れる) */ const m = Math.hypot(X, Y) || 1; L.push([p[0] - X / m * h, p[1] - Y / m * h]); R.push([p[0] + X / m * h, p[1] + Y / m * h]); }); for (const Q of [L, R]) for (let i = N - 1; i >= 0; i--) if ((Q[i + 1][0] - Q[i][0]) * (P[i + 1][0] - P[i][0]) + (Q[i + 1][1] - Q[i][1]) * (P[i + 1][1] - P[i][1]) < 0) Q[i] = Q[i + 1]; /* 内側で折り返した点は、1つにまとめる(付け根に小さい輪が出る) */ for (const Q of [L, R]) for (let j = 0; j < 14; j++) { const c = Q.map((q) => [...q]); for (let i = 1; i < N - end; i++) Q[i] = [0, 1].map((n) => (c[i - 1][n] + c[i][n] * 2 + c[i + 1][n]) / 4); } /* 角を取る */ return { P, L, R }; };
// 3次の曲線1本を、同じ間かくで取り直す
const beatQuestGripArc = (a, b, c, d, n = 40) => { const F = []; for (let i = 0; i <= 80; i++) { const t = i / 80, u = 1 - t; F.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } const S = [0]; for (let i = 1; i < F.length; i++) S.push(S[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1])); const R = []; for (let i = 0, j = 1; i <= n; i++) { const w = S[80] * i / n; while (j < 80 && S[j] < w) j++; const v = (w - S[j - 1]) / (S[j] - S[j - 1] || 1); R.push([F[j - 1][0] + (F[j][0] - F[j - 1][0]) * v, F[j - 1][1] + (F[j][1] - F[j - 1][1]) * v]); } return R; };
const beatQuestGripSkin = (K) => ({ even: true, both: true, open: true, side: -1, ...(K.how === 'tail' ? { shade: 0.34, from: 0 } : { shade: 0.3, crease: true, gloss: [0.42, 0.62] }) }); // 弧の塗り方(光は上から。下の縁がかげ)
// 1枚の絵へ描く時の筆(舞台の面と同じ口)
const beatQuestGripPen = (x, L) => ({ img: (n, a, b, w, h) => x.drawImage(L[n].cv, a, b, w, h), save: () => x.save(), restore: () => x.restore(), translate: (a, b) => x.translate(a, b), rotate: (r) => x.rotate(r), scale: (a, b) => x.scale(a, b), cord: () => {}, tongue: (P, K) => beatQuestGripTube(x, P, (v) => beatQuestGripWide(K, v), L.C, { ...beatQuestGripSkin(K), lw: 3.6 }) });
// 武器の技の時の動き。u … 当たりが 1.06 の時刻(秒)。a 腕の向き・w 武器の向き・x・y 舌の先のずれ・sl くわえた武器の前後のすべり(どれも元の絵の画素か度)
const BEAT_QUEST_GRIP_MOVES = {
  hand: {
    thrust: { a: [[0.62, 62], [0.92, 74], [1.06, 14, 'i'], [1.18, 8, 'o'], [1.5, 20]], w: [[0.62, -10], [0.92, -2], [1.06, 2, 'i'], [1.5, 0]] },
    chop: { a: [[0.62, 0], [0.92, -46], [1.0, -30, 'i'], [1.06, 34, 'l'], [1.16, 52, 'o'], [1.5, 48]], w: [[0.62, -90], [0.92, -98], [1.0, -92, 'i'], [1.06, 6, 'l'], [1.15, 44, 'o'], [1.5, 36]] },
    wave: { a: [[0.62, 24], [0.84, 2], [1.06, 26, 'i'], [1.24, 4], [1.5, 24]], w: [[0.62, -86], [0.84, -98], [1.06, -58, 'i'], [1.24, -84], [1.5, -70]] },
    ring: { a: [[0.62, 6], [0.84, -14], [1.06, 14, 'i'], [1.24, -6], [1.5, 12]], w: [[0.62, 76], [0.84, 112], [1.06, 64, 'i'], [1.24, 114], [1.42, 78], [1.6, 98]] },
    drum: { a: [[0.62, -10], [0.92, -34], [1.06, 34, 'i'], [1.2, 0], [1.34, 34, 'i'], [1.5, 30]], b: [[0.62, 20], [0.92, 26], [1.0, -26], [1.2, 34, 'i'], [1.36, 6], [1.5, 30]], w: [[0.62, -86], [0.92, -100], [1.06, -26, 'i'], [1.2, -80], [1.34, -28, 'i'], [1.5, -46]], w2: [[0.62, -70], [0.92, -76], [1.0, -96], [1.2, -28, 'i'], [1.36, -74], [1.5, -56]] },
    punch: { a: [[0.62, 58], [0.92, 76], [1.06, 4, 'i'], [1.18, -4, 'o'], [1.5, 14]], b: [[0.62, 40], [0.92, 26], [1.06, 60], [1.5, 50]] },
    /* 頭の上へ振りかぶる。s … 体を武器と反対の側へ寄せる(倍にふくらむ技で、大槌が画面の外へ出ないように) */ smash: { a: [[0.62, -4], [0.76, -34], [0.92, -42], [1.0, -26, 'i'], [1.06, 52, 'l'], [1.16, 74, 'o'], [1.5, 70]], w: [[0.62, -96], [0.76, -130], [0.92, -138], [1.0, -116, 'i'], [1.06, 52, 'l'], [1.14, 84, 'o'], [1.5, 80]], s: [[0.5, 0], [0.76, 0.17], [1.56, 0.17], [1.9, 0]] }, swing: { a: [[0.62, 2], [0.92, -38], [1.06, 26, 'i'], [1.16, 46, 'o'], [1.5, 40]], w: [[0.62, -92], [0.92, -106], [1.0, -96, 'i'], [1.06, -30, 'l'], [1.16, 8, 'o'], [1.5, 0]] },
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
    lash: { x: [[0.62, -30], [0.92, -16], [1.06, -96, 'i'], [1.18, -110, 'o'], [1.5, -60]], y: [[0.62, -56], [0.92, -76], [1.06, -48, 'i'], [1.18, -40, 'o'], [1.5, -30]], w: [[0.62, -84], [0.92, -96], [1.06, -62, 'i'], [1.18, -54, 'o'], [1.46, -60], [1.7, 88]], e: [[0.84, 0], [0.96, 0.4], [1.06, 1, 'i'], [1.3, 0.96], [1.46, 0, 'i']], t: [[0.84, -130], [0.96, -120], [1.06, -4, 'i'], [1.2, 12, 'o'], [1.46, 30]] },
    cast: { x: [[0.62, -6], [0.92, -4], [1.06, -56, 'i'], [1.18, -64, 'o'], [1.5, -40]], y: [[0.62, -44], [0.92, -76], [1.06, -66, 'i'], [1.5, -44]], w: [[0.62, -90], [0.92, -93], [1.06, -64, 'i'], [1.18, -58, 'o'], [1.5, -66]] },
  },
};
const beatQuestGripPose = (sp, form, u) => { const K = beatQuestGripKid(sp, form), F = beatQuestGripForm(sp, form), M = BEAT_QUEST_GRIP_MOVES[K.how], m = u == null ? {} : M[F.swing] || M.swing, go = (n, v) => (m[n] ? beatQuestWieldTrack(u, [[0.36, v], ...m[n], [1.96, v]]) : v); const a0 = F.arm == null ? K.rest || 0 : F.arm, w0 = F.wd; return { a: go('a', a0), b: m.b ? go('b', a0) : null, w2: m.w2 ? go('w2', w0) : null, w: go('w', F.wd), x: go('x', 0), y: go('y', 0), sl: go('sl', 0), s: go('s', 0), e: m.e ? go('e', 0) : 0, t: go('t', 0), u: u || 0, C: F.C }; };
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
// 横の画面だけ: 武器の技の間、体と武器が画面から出る分だけ、描く場所を戻す(高く跳ぶ技で大槌が上へ・駆け抜けた後に剣の先が右へ出ていた)。当たって0.6秒からは元の動きへ戻す
//   c 舞台の筆(行列が画面の座標に合っている所で呼ぶ)・draw(筆) 同じ物を描く。はかるだけの筆で1度なぞり、[横, 縦] にずらす量を返す
const beatQuestGripFit = (c, q, draw, body) => {
  const v = Math.max(0, Math.min(1, (700 - q) / 140)), k = v * v * (3 - 2 * v); if (!(c.W > c.H) || k <= 0) return null; let M = [...c.M], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const st = [], at = (x, y) => { const X = M[0] * x + M[2] * y + M[4], Y = M[1] * x + M[3] * y + M[5]; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }, box = (x, y, w, h) => { at(x, y); at(x + w, y); at(x, y + h); at(x + w, y + h); };
  draw({ img: (n, x, y, w, h) => box(x, y, w, h), save: () => st.push([...M]), restore: () => { M = st.pop(); }, translate: (x, y) => { M[4] += M[0] * x + M[2] * y; M[5] += M[1] * x + M[3] * y; }, rotate: (r) => { const C = Math.cos(r), S = Math.sin(r), [a, b, d, e] = M; M[0] = a * C + d * S; M[1] = b * C + e * S; M[2] = d * C - a * S; M[3] = e * C - b * S; }, scale: (x, y) => { M[0] *= x; M[1] *= x; M[2] *= y; M[3] *= y; }, cord: () => {}, tongue: ({ L, R }) => [...L, ...R].forEach((p) => at(p[0], p[1])) }, () => box(...body));
  const g = 6, dx = x1 - x0 > c.W - g * 2 ? 0 : Math.min(0, c.W - g - x1) + Math.max(0, g - x0), dy = Math.min(Math.max(0, g - y0), Math.max(0, c.H - g - y1)); return dx || dy ? [dx * k, dy * k] : null;
};
const BEAT_QUEST_GRIP = {
  can: (sp, form) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp) && !!BEAT_QUEST_WIELD_FORMS[form] && (BEAT_QUEST_WIELD_FORMS[form].how !== 'wear' || !!BEAT_QUEST_GRIP_KIDS[sp].paw || BEAT_QUEST_GRIP_KIDS[sp].how === 'hand'),
  has: (sp) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp),
  parts(im, wim, arm, k) { const K = beatQuestGripKid(arm.sp, arm.form), W = beatQuestWieldStraight(wim, arm.form, K, K.box[3] * k, beatQuestGripForm(arm.sp, arm.form)); return beatQuestGripParts(im, arm.sp, arm.form, W, k, arm.key); },
  async onBody(cv, arm, wim, iw, ih, z, x0, y0) { // z 元の絵の1画素の大きさ・x0,y0 絵の左上。部品ごとに画面へ手を返す(まとめて焼くと、入口が一瞬引っかかる)
    const rest = () => new Promise((ok) => setTimeout(ok)), K = beatQuestGripKid(arm.sp, arm.form), [bx, by, bw, bh] = K.box, art = beatQuestWieldCv(iw * z, ih * z, (x) => x.drawImage(cv, -x0, -y0)), L = this.parts(art, wim, arm, z); await rest();
    const o = beatQuestGripBake(art, arm.sp, arm.form, L, z), p = Math.round(cv.width * BEAT_QUEST_GRIP_PAD); await rest();
    const body = beatQuestGripCuts(K) ? beatQuestGripBody(art, arm.sp, z, arm.form) : null;
    const out = beatQuestWieldCv(cv.width + p * 2, cv.height + p * 2, (x) => { x.translate(p, p * 2); x.drawImage(body || cv, body ? x0 : 0, body ? y0 : 0); x.drawImage(o.cv, x0 + (bx + o.x * bw) * z, y0 + (by + o.y * bh) * z, o.w * bw * z, o.h * bh * z); }); art.width = o.cv.width = 1; return out;
  },
  stage(f, stand, t, A, wim, iw, ih, list) { // list へ面の絵を足す。t.im は、腕を上げる子だけ腕を抜く
    const K = beatQuestGripKid(A.sp, A.form), [bx, by, bw, bh] = K.box, [l, a, r, b] = t.box, W = (r - l) * iw, H = (b - a) * ih, k = t.h / H, L = this.parts(stand, wim, A, k), o = beatQuestGripBake(stand, A.sp, A.form, L, k), n = K.how;
    if (beatQuestGripCuts(K)) { const q = beatQuestGripBody(stand, A.sp, k, A.form), x = t.im.getContext('2d'); x.clearRect(0, 0, t.w, t.h); x.drawImage(q, -l * iw * k, -a * ih * k); q.width = 1; }
    const G = n === 'hand' ? K.S : n === 'mouth' ? K.M : n === 'paw' ? K.at[0] : K.T; f.arm = { sp: A.sp, form: A.form, grip: true, q: null, k: `${f.key}w`, x: (bx + o.x * bw - l * iw) / W, y: (by + o.y * bh - a * ih) / H, w: o.w * bw / W, h: o.h * bh / H, gx: (G[0] - l * iw) / W, gy: (G[1] - a * ih) / H }; list.push([f.arm.k, o.cv]);
    if (A.own) { BEAT_QUEST_HOLD.stage(f, A, L, k, [l * iw, a * ih, W, H], stand, o, list); return; } // ビートクエストだけの振り付け: 体は振り付けの側が描く
    if (A.act) { if (L.C) L.tg = { cv: beatQuestWieldCv(460 * k, 84 * k, (x) => { x.scale(k, k); x.translate(0, 42); beatQuestGripTube(x, Array.from({ length: 21 }, (_, i) => [i * 23, 0]), () => 78, L.C, { ...beatQuestGripSkin(K), lw: 4.6 }); }) }; const p = {}; for (const [m, v] of Object.entries(L)) if (v && v.cv) { p[m] = { x: v.x, y: v.y, w: v.w, h: v.h }; list.push([`${f.key}q${m}`, v.cv]); } f.arm.act = { L: { ...p, form: A.form, x0: L.x0, r: L.r, yB: L.yB, sl: L.sl, xr: L.xr, len: L.len }, ox: -l * iw / W, oy: -a * ih / H, sx: 1 / W, sy: 1 / H }; f.arm.live = (c, x, y, w, h) => { c.save(); c.translate(x + w / 2, y + h); const on = this.act(c, f, w, h); c.restore(); return on; }; }
  },
  act(c, f, w, h) {
    const A = f.arm, S = A.act, u = 1.06 + A.q / 1000; if (!S || A.q == null || u < 0.36 || u > 1.96) return false; const key = (n) => `${f.key}q${n}`;
    const pen = { img: (k, x, y, a, b) => c.img(k, x, y, a, b), save: () => c.save(), restore: () => c.restore(), translate: (x, y) => c.translate(x, y), rotate: (r) => c.rotate(r), scale: (x, y) => c.scale(x, y), cord: (P) => c.bend(key('cord'), P, P.map((_, i) => 21 * (1 - 0.72 * i / (P.length - 1))), P.map((_, i) => i / (P.length - 1))), tongue: ({ L, R }) => { const N = L.length - 1, m = 42 / 39; /* 面の絵は線の太さの分だけ広い */ let q = null; for (let i = 0; i <= N; i++) { const X = (L[i][0] + R[i][0]) / 2, Y = (L[i][1] + R[i][1]) / 2, e = [[X + (R[i][0] - X) * m, Y + (R[i][1] - Y) * m], [X + (L[i][0] - X) * m, Y + (L[i][1] - Y) * m]]; if (q) c.quad(key('tg'), [q[0], e[0], e[1], q[1]], [(i - 1) / N, 0, i / N, 1]); q = e; } } };
    const o = beatQuestGripPose(A.sp, A.form, u); c.save(); c.translate(-w / 2 + (S.ox + o.s) * w, -h + S.oy * h); c.scale(S.sx * w, S.sy * h); const fit = c.M && beatQuestGripFit(c, A.q, (z, b) => beatQuestGripDraw(z, A.sp, S.L, key, o, b), [-S.ox / S.sx, -S.oy / S.sy, 1 / S.sx, 1 / S.sy]); if (fit) { c.M[4] += fit[0]; c.M[5] += fit[1]; } beatQuestGripDraw(pen, A.sp, S.L, key, o, () => { c.save(); c.translate(-S.ox / S.sx, -S.oy / S.sy); c.bare = true; c.img(f.key, 0, 0, 1 / S.sx, 1 / S.sy); c.bare = false; c.restore(); }); c.restore(); return true;
  },
};
