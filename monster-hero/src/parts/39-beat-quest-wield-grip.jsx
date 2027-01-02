// ── ビートクエスト: 体験版の3体の持ち方(社長 r1223-638「3体の持ち方を作る」・r1223-637「持ち手がへんだね」) ──
// モッチー = 手で握る(腕を上げ、指が柄の手前へ回る)/ ライガー = 口でくわえる(下あごが開き、牙が柄の手前に来る)/ スエゾー = 舌で巻く(舌が柄を2周する)
// 元の絵は描き直さない・縮めない。足すのは小さい部品だけで、色はその子の絵(染めた時は染めた色)から取る
// 座標は、元の絵の画素のまま(絵の左が相手の側)。部品は用意の時に1度だけ焼き、毎コマは並べるだけ
// 装備の見た目(39-beat-quest-wear.jsx)の差し込み口。部品が入っていない間・印が切の間は空で、描き方は何も変わらない
//   of(隊員) 見せる装備 / still 選ぶ画面の1枚 / stage 技の舞台 / side ライガーの横向き / tail スエゾーのしっぽ
const BEAT_QUEST_WEAR_IN = {};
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
    // しっぽ(下の1本足)で持つ時: 元の絵のしっぽを、長さ・太さ・丸い先のまま曲げて、先の折り目に柄をはさむ(社長 r1223-777・778「しっぽはのびない」)
    //   T 付け根(体のかげ)・y1 先・cut 体の下の線(ここから先が見える)・cap 丸い先の段の線 [左x, 左y, 右x, 右y, まん中の引く点のy]・side 帯の幅の半分・fold 折り目・hold 柄の来る所(付け根から先までの割合)
    tail: { how: 'tail', T: [580, 774], y1: 1042, cut: 846, side: 96, cap: [523, 948, 634, 950, 921], fold: 0.59, hold: 0.622, long: 1.35, bow: 0.45, c: { base: [560, 905], hi: [560, 950], lo: [521, 880], ln: [518, 900] } },
  },
};
// しっぽの長さ。見えている所(cut から先)を long 倍にする。のばすのは途中だけで、先(fold から)の形と大きさ・太さは変えない
//   len 線の長さ・fold と hold は、のばした線の上の割合に直す
const beatQuestGripLong = (K) => { const l = K.y1 - K.T[1], add = (K.y1 - K.cut) * (K.long - 1), len = l + add, b = 1 - (1 - K.fold) * l / len; return { ...K, len, cp: 1 - b + 14 / len, fold: b, hold: 1 - (1 - K.hold) * l / len }; };
// 長くした分だけ、体を持ち上げる(立っている時、先が地面にもぐらない)
const beatQuestGripLift = (K, wd) => { const low = (o) => Math.max(...beatQuestGripTail(K, -wd, o).map((p) => p[1])), l = K.y1 - K.T[1]; return { ...K, lift: Math.max(0, low({}) - low({ len: l, bow: 0 })) }; };
const beatQuestGripKid = (sp, form) => { const K = BEAT_QUEST_GRIP_KIDS[sp]; const F = beatQuestGripForm(sp, form); return K.tail && F.tail ? beatQuestGripLift(beatQuestGripLong({ ...K, ...K.tail }), F.wd) : F.tw ? { ...K, tip: F.tw } : K.paw && F.how === 'wear' ? { ...K, ...K.paw, at: F.at || K.paw.at } : K.how === 'hand' && beatQuestGripBoth(F) ? { ...K, two: true } : K; }; // その武器を持つ所の表
const beatQuestGripBoth = (F) => F.how === 'both' || F.how === 'wear';
const beatQuestGripCuts = (K) => K.how === 'hand' || K.how === 'tail'; // 体の一部を抜いて、動かした形に替える持ち方
const beatQuestGripWide = (K, v) => K.thin + (K.wide - K.thin) * (1 - Math.max(0, Math.min(1, v))) ** 1.4 - (K.thin - (K.tip || K.thin)) * beatQuestGripEase((v - 0.5) / 0.5); // 舌の太さ(付け根 → 持つ所)。tip … 細い物を持つ時の舌の先
// 体から、上げる方の腕を抜く(まわりの線ごと消してから、胴だけを元の絵へ戻す)。pic(x) … 元の絵をもう1度描く
const beatQuestGripErase = (x, K, pic) => { if (K.how === 'tail') { x.save(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(486, 823); x.lineTo(500, 819.5); x.quadraticCurveTo(580, 843, 660, 819.5); x.lineTo(676, 823); x.lineTo(676, 1050); x.lineTo(486, 1050); x.closePath(); x.fill(); x.restore(); return; } const flip = (P, m) => (m ? P.map(([a, b]) => [K.mir - a, b]) : P); for (const m of K.two ? [0, 1] : [0]) { x.save(); x.globalCompositeOperation = 'destination-out'; x.lineJoin = 'round'; x.lineWidth = 12; beatQuestGripLine(x, flip(K.arm, m), true); x.fill(); x.stroke(); x.restore(); } for (const m of K.two ? [0, 1] : [0]) { x.save(); beatQuestGripLine(x, flip([[326, 381], ...K.edge[m], [292, 740], [430, 740], [430, 381]], m), true); x.clip(); x.globalCompositeOperation = 'destination-over'; pic(x); x.restore(); } }; // 足りない所だけを埋める(重ね直すと、切り口に薄い線が出る)
const beatQuestGripEase = (v) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
// 爪・手甲の「筒の口」。直した絵(横の長さを300とした時)での [中心x, y, 半径(軸の向き), 半径(幅の向き), 傾き]。並びは絵の番号の順(ふつう・レア・エピック・伝説・装備ランク5〜14)
const BEAT_QUEST_GRIP_MOUTHS = {
  knuckle: [[55, 180, 68, 84, 0]], // どのランクも同じ、指を通す輪のまん中
  claw: [[31, 77, 19, 41, 10], [28, 80, 20, 41, 8], [37, 79, 24, 44, 6], [35, 77, 24, 43, 6], [33, 110, 20, 40, 18], [25, 115, 12, 46, 22], [32, 143, 16, 46, 25], [29, 137, 18, 40, 18], [34, 133, 18, 40, 20], [30, 134, 20, 40, 22], [34, 123, 22, 40, 24], [32, 120, 21, 39, 22], [34, 125, 22, 40, 20], [32, 132, 20, 41, 22]],
  gauntlet: [[38, 95, 28, 64, 5], [41, 93, 28, 64, 5], [42, 85, 30, 62, 4], [43, 90, 31, 63, 4], [37, 102, 28, 63, 4], [38, 102, 27, 57, 6], [32, 83, 18, 42, 18], [39, 100, 26, 48, 10], [57, 93, 20, 38, 15], [31, 113, 18, 46, 10], [31, 105, 19, 54, 5], [30, 113, 17, 54, 8], [31, 110, 22, 57, 6], [30, 138, 19, 47, 14]],
};
// はめる物: 口の幅が腕・足の太さ(lw)に合うように、幅だけを直す。戻り値 { cv, gx, gy … 口の中心, rx, ry, tilt }。口の中心を、腕・足に付ける点にする
const beatQuestGripMouth = (W, form, key, lw, k) => {
  const T = BEAT_QUEST_GRIP_MOUTHS[form], no = ['N', 'U', 'R', 'L'].indexOf(String(key).split('-').pop()), tier = Number((/-t(\d+)$/.exec(key) || [])[1]), e = T[no >= 0 ? no : tier >= 5 && tier <= T.length ? tier - 1 : 0] || T[0], q = W.wide / 300, sy = Math.max(0.8, Math.min(1.8, lw * k / (e[3] * 2 * q * 0.92)));
  return { cv: beatQuestWieldCv(W.cv.width, W.cv.height * sy, (x) => x.drawImage(W.cv, 0, 0, W.cv.width, W.cv.height * sy)), gx: e[0] * q + W.left, gy: (e[1] * q + W.top) * sy, rx: e[2] * q / k, ry: e[3] * q / k, sy, tilt: -e[4] * Math.PI / 180 };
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
// しっぽの横向きの帯(付け根 → 先。上のふち = 相手の側)。丸い先は、元の絵のまま。そこまでの茎は、丸い筒に見えるように塗る(社長 r1223-801「板みたい」)
//   明るい所 → 黄 → 橙 と、曲がりにそって回りこむかげ。下のふちに照り返し・上にひとすじのつや。太さは、根もとが太く、先の手前で細く、丸い先でふくらむ。頭のかげは、根もとだけにぼかす
const beatQuestGripTailArt = (im, K, k) => {
  const z = (im.naturalWidth || im.width) / K.iw, g0 = beatQuestWieldCv(4, 4).getContext('2d', { willReadFrequently: true }), px = ([x, y]) => { g0.clearRect(0, 0, 4, 4); g0.drawImage(im, (x - 2) * z, (y - 2) * z, 4 * z, 4 * z, 0, 0, 1, 1); return [...g0.getImageData(0, 0, 1, 1).data].slice(0, 3); }, C = { base: px(K.c.base), hi: px(K.c.hi), lo: px(K.c.lo), ln: beatQuestGripDark(im, K.c.ln, K.iw) }, pic = (x) => x.drawImage(im, 0, 0, K.iw, K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width));
  const d = K.side, w = Math.ceil(K.len * k), w2 = Math.ceil((K.len * (1 + K.cp) + 10) * k), h = Math.ceil(d * 2 * k), at = K.y1 - K.cap[1], E = K.len - at, S0 = K.cut - K.T[1] - 22, st = (v, a, b) => beatQuestGripEase((v - a) / (b - a)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), deep = mix(C.lo, C.ln, 0.30), lit = mix(C.hi, [255, 255, 255], 0.55), warm = mix(C.base, C.lo, 0.42), dim = mix(C.lo, C.ln, 0.18);
  const cv = beatQuestWieldCv(w2, h, (x) => {
    const D = x.createImageData(w, h), A = D.data, c = [0, 0, 0], on = (q, t) => { if (t > 0.002) for (let m = 0; m < 3; m++) c[m] += (q[m] - c[m]) * t; }; // 1画素ごとに配列を作らない(技の用意が遅くなる)
    for (let i = 0; i < w; i++) {
      const s = i / k, u = Math.max(0, Math.min(1, (s - S0) / (E - S0))), half = 46 + 36 * (1 - beatQuestGripEase(u * 0.94)) ** 1.25 + 7 * st(s, E - 44, E + 2); if (s > E + 12) break;
      for (let j = 0; j < h; j++) {
        const v = j / k - d, e = half - Math.abs(v), n = (Math.max(0, Math.min(1, e * k + 0.5))); if (n <= 0) continue;
        const t = v / half, lw = t < 0 ? 2.6 + 1.6 * (1 - u) : 4.2 + 2.2 * Math.sin(Math.PI * Math.min(1, u + 0.12)); c[0] = C.base[0]; c[1] = C.base[1]; c[2] = C.base[2]; on(C.hi, 0.75 * (1 - st(t, -0.80, -0.05))); on(warm, st(t, -0.05, 0.42)); on(C.lo, st(t, 0.34, 0.72)); on(deep, st(t, 0.66, 0.90) * 0.8); on(warm, 0.62 * Math.exp(-(((t - 0.90) / 0.05) ** 2))); /* 照り返し */ on(C.lo, 0.75 * (1 - st(t, -0.98, -0.80)));
        const g = Math.exp(-(((t + 0.44 - 0.10 * u) / 0.13) ** 2)) * st(u, 0.24, 0.42) * (1 - st(u, 0.74, 0.92)); on(lit, 0.92 * st(g, 0.25, 0.75)); /* つや */
        const sh = 1 - st(s + 9 * t * t - (K.cut - K.T[1]), -6, 62); on(dim, 0.78 * sh); /* 頭のかげ */ const cr = 1 - st(E - 7 * (1 - (v / 53) ** 2) + 4 - s, 0, 20); on(C.lo, 0.6 * cr); /* 丸い先のすぐ手前のかげ */
        on(C.ln, Math.max(0, Math.min(1, (lw - e) * k + 0.5))); const o = (j * w + i) * 4; A[o] = c[0]; A[o + 1] = c[1]; A[o + 2] = c[2]; A[o + 3] = 255 * n;
      }
    }
    x.putImageData(D, 0, 0);
    // 丸い先: 元の絵の、段の線から下。右の余りに、柄の手前へ重ねる分(丸い先だけ)をもう1つ描く
    for (const o of [0, K.len * K.cp]) { x.save(); x.setTransform(0, k, k, 0, (E - K.cap[1] + o) * k, (d - K.T[0]) * k); const [l, t, r, b, m] = K.cap, top = () => { x.moveTo(l + 3.5, t + 15); x.quadraticCurveTo(l + 4, t + 1, l + 12, t - 3); x.quadraticCurveTo((l + r) / 2, m + 5, r - 12, b - 3); x.quadraticCurveTo(r - 4, b + 1, r - 3.5, b + 15); }; x.save(); x.beginPath(); top(); x.lineTo(K.T[0] + 70, b + 20); x.lineTo(K.T[0] + 70, K.y1 + 8); x.lineTo(K.T[0] - 70, K.y1 + 8); x.lineTo(K.T[0] - 70, t + 20); x.closePath(); x.clip(); pic(x); x.restore(); x.beginPath(); top(); x.strokeStyle = `rgb(${C.ln.join(',')})`; x.lineWidth = 4; x.lineCap = 'round'; x.stroke(); x.restore(); }
  }); return { cv, x: 0, y: 0, w: w2 / k, h: h / k };
};
const beatQuestGripParts = (im, sp, form, W0, k, key = '', dress = null /* 装備の見た目 */) => {
  const F0 = beatQuestGripForm(sp, form), K = beatQuestGripKid(sp, form), z = (im.naturalWidth || im.width) / K.iw, wear = F0.how === 'wear', W = wear ? beatQuestGripMouth(W0, form, key, K.how === 'paw' ? K.r * 2 : 84, k) : W0, L = {}, S = W0.k, T = Math.min(K.how === 'mouth' ? 44 : 60, W0.thick * K.box[3]); // S … 直した武器の1画素の細かさ
  const lay = (n, x0, y0, w, h, f) => { L[n] = { cv: beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(-x0, -y0); f(x); }), x: x0, y: y0, w: Math.ceil(w * k) / k, h: Math.ceil(h * k) / k }; }, pic = (x) => x.drawImage(im, 0, 0, K.iw, K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width));
  const g = beatQuestWieldCv(4, 4), gx = g.getContext('2d', { willReadFrequently: true }), at = ([x, y]) => { gx.clearRect(0, 0, 4, 4); gx.drawImage(im, (x - 2) * z, (y - 2) * z, 4 * z, 4 * z, 0, 0, 1, 1); return [...gx.getImageData(0, 0, 1, 1).data].slice(0, 3); }, cb = at(K.c.base), ch = at(K.c.hi), cl = at(K.c.lo), cn = at(K.c.ln), dark = (p) => beatQuestGripDark(im, p, K.iw) /* 近くのいちばん濃い点(輪郭の線) */, lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, line = (c, k = 0.5) => beatQuestGripMix(c, [70, 44, 52], lum(c) > 150 ? k : 0) /* 白に近い色に染めても線が消えないように */, far = (c, b) => (Math.abs(lum(c) - lum(b)) > 16 ? beatQuestGripMix(c, c, 0) : lum(b) > 110 ? beatQuestGripMix(b, [70, 60, 90], 0.24) : beatQuestGripMix(b, [0, 0, 0], 0.42)) /* かげも同じ */, wh = [255, 255, 255], bk = [40, 6, 20]; void S;
  if (K.how === 'hand') {
    // 線は元の絵の輪郭と同じ色と細さ(社長 r1223-656「丸い手に直す」)
    const [bx] = K.box, ln = dark(K.c.ln), C = { base: beatQuestGripMix(cb, cb, 0), lo: beatQuestGripMix(cb, cl, 0.55), ln: line(ln, 0.4), rim: beatQuestGripMix(cb, wh, Math.min(0.85, 44 / Math.max(1, 255 - lum(cb)))) /* 濃い色に染めた手だけ白いふちが目立たないように、明るさの差を元の絵の手と同じくらいまでにする(r1226-255) */, soft: beatQuestGripMix(cb, wh, 0.35), crease: beatQuestGripMix(cl, ln, 0.3) }, lw = 1.9, g0 = Math.atan2(K.H[1] - K.S[1], K.H[0] - K.S[0]), l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]);
    // 腕: 元の絵の腕を切り、体の後ろに隠れていて細く見えていた肩の側を、手首と同じくらいの太さまで広げる
    const X0 = -56, X1 = l + 4, HH = 76, w0 = X1 - X0, flat = beatQuestWieldCv(w0 * k, HH * 2 * k, (x) => { x.scale(k, k); x.translate(-X0, HH); x.rotate(-g0); x.translate(-K.S[0], -K.S[1]); beatQuestGripLine(x, K.arm, true); x.clip(); pic(x); }), D = flat.getContext('2d').getImageData(0, 0, flat.width, flat.height).data, FW = flat.width, FH = flat.height, span = (i) => { let p = -1, q = -1; for (let y = 0; y < FH; y++) if (D[(y * FW + i) * 4 + 3] > 128) { if (p < 0) p = y; q = y; } return p < 0 ? null : [p, q + 1]; };
    let first = 0; while (first < FW - 1 && !(span(first) && span(first)[1] - span(first)[0] > 26 * k)) first++;
    const up = [], lo = [], wide = beatQuestWieldCv(FW, FH, (x) => { for (let i = 0; i < FW; i++) { const j = Math.max(i, first), q = span(j); if (!q) continue; const u = X0 + i / k, v = Math.max(0, Math.min(1, (u + 10) / l)), wd = Math.max((q[1] - q[0]) / k, 66 + 28 * v), m = ((q[0] + q[1]) / 2 / k - HH) * (0.35 + 0.65 * v), end = Math.max(0, Math.min(1, (X1 - 6 - u) / 26)), t = m - wd / 2; x.globalAlpha = end; x.drawImage(flat, j, q[0], 1, q[1] - q[0], i, (t + HH) * k, 1, wd * k); if (end > 0.45) { up.push([u, t]); lo.push([u, t + wd]); } } }); // 列ごとに太さを直してから、まとめて回す(回しながら並べると、すき間が網目に見える)
    lay('arm', bx - 110, 300, 330, 460, (x) => {
      x.save(); x.translate(K.S[0], K.S[1]); x.rotate(g0);
      if (wear) { x.translate(l - 42, 0); x.scale(1, -1); beatQuestGripInto(x, W); x.scale(1, -1); x.translate(42 - l, 0); } /* 手首から先は、手甲の口の中 */
      x.save(); x.beginPath(); x.ellipse(l - 2, 0, 41, 43, 0, 0, 7); x.fillStyle = C.base; x.fill(); x.strokeStyle = C.rim; x.lineWidth = 6; x.stroke(); x.strokeStyle = C.ln; x.lineWidth = lw; x.stroke(); x.restore();
      x.drawImage(wide, X0, -HH, FW / k, FH / k);
      x.lineJoin = x.lineCap = 'round'; x.strokeStyle = C.ln; x.lineWidth = lw; const thin = (P) => P.filter((_, i) => i % Math.max(1, Math.round(12 * k)) === 0 || i === P.length - 1); for (const P of [up, lo]) { beatQuestGripLine(x, beatQuestGripCurve(thin(P), 6)); x.stroke(); }
      // 拳当ては筒に通さず、指の輪を手の上に重ねて見せる。
      if (form === 'knuckle') { x.translate(l - 42, 0); x.scale(1, -1); x.globalCompositeOperation = 'source-atop'; x.drawImage(W.cv, -W.gx / k, -W.gy / k, W.cv.width / k, W.cv.height / k); }
      x.restore();
    }); flat.width = wide.width = 1;
    // 手: もちっとした丸い1つの形が、相手の側から柄の手前へ回る。指の切れ目は、短くうすい線を2本だけ
    const e = T / 2 + 27; if (F0.how !== 'wear') lay('fist', -72, -72, 150, 150, (x) => {
      const P = [[52, 6], [46, e * 0.72], [24, e + 6], [-6, e + 9], [-34, e + 1], [-51, e * 0.5], [-54, 0], [-47, -e * 0.62], [-32, -e + 7], [-17, -e + 13], [-1, -e + 4], [15, -e + 12], [31, -e + 6], [47, -e * 0.55]], Q = beatQuestGripCurve([P[P.length - 1], ...P, P[0], P[1]], 8).slice(8, -8), f = x.createRadialGradient(-6, -14, 8, 0, 6, 74); f.addColorStop(0, C.soft); f.addColorStop(0.5, C.base); f.addColorStop(1, C.lo);
      x.lineJoin = x.lineCap = 'round'; beatQuestGripLine(x, Q, true); x.fillStyle = f; x.fill(); x.save(); x.clip(); x.strokeStyle = C.rim; x.lineWidth = 7; x.stroke(); x.restore(); beatQuestGripLine(x, Q, true); x.strokeStyle = C.ln; x.lineWidth = lw; x.stroke();
      x.strokeStyle = C.crease; x.lineWidth = 2.6; x.globalAlpha = 0.75; for (const [u, d] of [[-17, 25], [15, 24]]) { x.beginPath(); x.moveTo(u, -e + 14); x.quadraticCurveTo(u + 2, -e + 14 + d * 0.5, u - 1, -e + 14 + d); x.stroke(); }
    });
  } else if (K.how === 'paw') {
    // 足が筒の中へ入って見えるように、はめ口から上の足を、元の絵のまま手前へ重ねる
    if (form !== 'knuckle') K.at.forEach(([x0, y0], i) => lay(`leg${i}`, x0 - 60, K.up, 120, y0 - K.up + 60, (x) => { x.translate(x0, y0); x.scale(-1, 1); x.rotate(F0.wd * Math.PI / 180); beatQuestGripInto(x, W); x.rotate(-F0.wd * Math.PI / 180); x.scale(-1, 1); x.translate(-x0, -y0); beatQuestGripLine(x, K.leg.map(([a, b]) => [i ? 1001 - a : a, b]), true); x.clip(); pic(x); }));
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
      L.leg = beatQuestGripTailArt(im, K, k); if (BEAT_QUEST_WEAR_IN.tail) BEAT_QUEST_WEAR_IN.tail(L.leg.cv, sp, K, k, { sp, form, wear: dress }); // 足元の装備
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
  // しっぽ: 柄は、段の線の上に横たえて、丸い先が手前から半分かぶる。かぶった所のすぐ外の柄に、かげを落とす
  if (L.leg) { const x = W.cv.getContext('2d'); x.save(); x.globalCompositeOperation = 'source-atop'; x.translate(W.gx, W.gy); x.scale(k, k); x.translate(0, 8); x.scale(1, 0.5); const g = x.createRadialGradient(0, 0, 30, 0, 0, 82); g.addColorStop(0, 'rgba(40,12,8,.6)'); g.addColorStop(0.55, 'rgba(40,12,8,.38)'); g.addColorStop(1, 'rgba(40,12,8,0)'); x.fillStyle = g; x.fillRect(-90, -90, 180, 180); x.restore(); }
  // 握った所・巻いた所のすぐ外に、薄い影を武器へ落とす
  if (F0.lift) W.gy += F0.lift * k; // 大砲の底を手で支え、後ろを肩に乗せる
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
    cannon: { arm: 4, wd: -9, g: 0.56, len: 0.6, lift: 76 }, knuckle: { len: 0.17, arm: 44 },
    spear: { wd: -88, g: 0.27, neck: 0.36, len: 0.9 }, greatsword: { arm: 58, wd: -84, g: 0.12, len: 0.6, swing: 'chop' }, axe: { arm: 60, wd: -86, g: 0.22, len: 0.5, swing: 'chop' }, flute: { wd: -72, g: 0.3, len: 0.42, swing: 'wave' }, stick: { cut: [0.5, 0.52, 0.04, 0.17, 0.2], wd: -72, g: 0.2, len: 0.36, arm: 40, swing: 'drum' },
    chakram: { arm: 60, wd: -86, g: 0.07, len: 0.3 }, bell: { wd: 90, g: 0.09, len: 0.24, arm: 38, swing: 'ring' }, gauntlet: { len: 0.205, g: 0.5, arm: 44, swing: 'punch' }, hammer: { wd: -86, g: 0.2, len: 0.46, swing: 'smash' }, sword: { wd: -78, g: 0.115, len: 0.55 },
  },
  Tiger: { flag: { wd: -20, g: 0.05, len: 0.72 }, knuckle: { wd: 90, len: 0.205, at: [[391, 782], [610, 782]] }, sword: { wd: 7, g: 0.105, len: 0.64 }, spear: { wd: 9, g: 0.27, neck: 0.36, len: 0.78 },
    hammer: { wd: 8, g: 0.12, len: 0.58, sl: 14, swing: 'smash' } /* 頭が大きいので、水平より下げて、目と眉にかけない */, katana: { wd: 7, g: 0.12, len: 0.64 }, dagger: { wd: 6, g: 0.18, len: 0.48 }, greatsword: { wd: 9, g: 0.12, len: 0.70 }, axe: { wd: 8, g: 0.2, len: 0.56 }, scythe: { wd: 6, g: 0.4, len: 0.74 },
    chakram: { wd: 44, g: 0.08, len: 0.34, swing: 'swing' }, bell: { wd: 90, g: 0.1, len: 0.24, swing: 'ring' }, claw: { wd: 72, len: 0.25 }, gauntlet: { wd: 80, len: 0.26 } },
  Suezo: {
    cannon: { tw: 96, C: [356, 826], len: 0.56 }, mirror: { tw: 92, C: [252, 858], wd: -78, len: 0.42 },
    baton: { tw: 92, wd: -84, g: 0.13, len: 0.46 }, flute: { tw: 92, wd: -82, g: 0.26, len: 0.46 }, dagger: { tw: 92, wd: -84, g: 0.16, len: 0.36, swing: 'swing' }, fan: { tw: 96, wd: -74, g: 0.07, len: 0.29, C: [250, 858] }, bell: { tw: 96, wd: 92, g: 0.08, len: 0.26, C: [262, 800], swing: 'ring' }, tome: { a: 90, wd: -86, g: 0.05, len: 0.3, C: [288, 852] },
    scythe: { g: 0.27, C: [232, 858], true: 1 } /* 石突きが、足もとより下へ出ない */, bow: { tw: 92, len: 0.66, C: [226, 800] } /* 細い舌先で、まん中の握りだけを巻く */,
    sword: { tail: 1, wd: -42, g: 0.07, len: 0.78, swing: 'swing' }, chakram: { tail: 1, wd: -38, g: 0.05, len: 0.48, swing: 'swing' }, whip: { wd: 92, g: 0.17, len: 0.37, C: [244, 800], swing: 'lash' }, staff: { wd: -88, g: 0.3, len: 0.76, C: [240, 858] }, hammer: { tail: 1, wd: -24, g: 0.13, len: 0.66, swing: 'smash' }, spear: { tail: 1, wd: -38, g: 0.13, len: 1.02, swing: 'thrust' } },
};
// ほどいた鞭の形(握る所を 0,0・先の方を右とした座標)。柄の向きに出て、大きな弧で o.t の向き(0 = 相手の方)へ曲がる
const beatQuestGripLash = (x0, o) => { const N = 14, R = 620 * o.e / N, to = (o.t - o.w) * Math.PI / 180, P = [[x0, 0]]; for (let i = 0; i < N; i++) { const v = (i + 0.5) / N, g = to * beatQuestGripEase(v / 0.55) + Math.sin(v * 5 - (o.u - 0.9) * 10) * 0.35 * v * (o.u < 1.06 ? 1 : 0.4), q = P[i]; P.push([q[0] + Math.cos(g) * R, q[1] + Math.sin(g) * R]); } return P; };
const beatQuestGripForm = (sp, form) => ({ lim: 0.55, /* 飾りの多い絵でも、柄を細くしすぎない */ ...BEAT_QUEST_WIELD_FORMS[form], ...((BEAT_QUEST_GRIP_FORMS[sp] || {})[form] || {}) });
// 1コマを描く。c … img・save・translate・rotate・scale・bend を持つ物(舞台の面か、下の beatQuestGripPen)・key(名前) 絵の鍵・o ポーズ { a 腕の向き, w 武器の向き, x・y 舌の先のずれ }・body() その子の体
const beatQuestGripDraw = (c, sp, L, key, o, body) => {
  const K = beatQuestGripKid(sp, L.form), rad = Math.PI / 180, fy = K.how === 'tongue' && o.w > -42 ? -1 : 1 /* 下げて持つ・前へ向ける時は、体の側から来るように巻く向きを返す */, put = (n) => { const p = L[n]; if (p) c.img(key(n), p.x, p.y, p.w, p.h); }, held = (G, back, front) => { c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); if (back) { c.save(); c.scale(1, fy); put(back); c.restore(); } if (o.sl) c.translate(o.sl, 0); if (o.e > 0.02 && L.cord) { c.cord(beatQuestGripLash(L.len, o)); put('grip'); } else put('wp'); c.restore(); return () => { c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); c.scale(1, fy); if (front) put(front); c.restore(); }; };
  if (K.how === 'hand') {
    const F = beatQuestGripForm(sp, L.form), wear = F.how === 'wear', g0 = Math.atan2(K.H[1] - K.S[1], K.H[0] - K.S[0]), l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]);
    const side = (m, aa, f) => { c.save(); if (m) { c.translate(K.mir, 0); c.scale(-1, 1); } const a = Math.PI - aa * rad; f(a, [K.S[0] + Math.cos(a) * l, K.S[1] + Math.sin(a) * l]); c.restore(); }, arm = (a) => { c.save(); c.translate(K.S[0], K.S[1]); c.rotate(a - g0); c.translate(-K.S[0], -K.S[1]); put('arm'); c.restore(); }, all = K.two ? [[1, o.b == null ? o.a : o.b, o.w2 == null ? o.w : o.w2], [0, o.a, o.w]] : [[0, o.a, o.w]], w0 = o.w;
    for (const [m, aa] of all) side(m, aa, (a, G) => { if (wear) { o.w = aa; held([K.S[0] + Math.cos(a) * (l - 42), K.S[1] + Math.sin(a) * (l - 42)], '', '')(); } arm(a); }); // 手甲は、腕の向きにはめる(腕が手前)
    body(); if (!wear) for (const [m, aa, w] of all) side(m, aa, (a, G) => { o.w = w; held(G, '', 'fist')(); }); o.w = w0;
  } else if (K.how === 'paw') { body(); K.at.forEach((p, i) => { held(p, '', ''); put(`leg${i}`); }); }
  else if (K.how === 'mouth') { body(); put('jaw'); held(K.M, '', ''); put('fang'); }
  else if (K.how === 'tail') { // しっぽ: 柄は、しっぽの先といつも直角。武器の向きで、しっぽの曲がりが決まる(長さは変わらない)。武器を置いている間は、いつもの立ち姿
    const P = beatQuestGripTail(K, L.wp ? -o.w : 0), G = beatQuestGripAt(P, K.hold); c.save(); if (L.wp) c.translate(0, -K.lift); c.leg(P, K, 0, 1); body(); if (L.wp) { held(G, '', '')(); c.leg(P, K, K.fold, 1); } c.restore();
  } else {
    // 舌: 付け根から柄まで、曲がりが1回だけの大きな弧(社長 r1223-663「もっとなめらかな曲線に」)。柄には直角に着き、そのまま巻く帯へ続く
    const C0 = o.C || K.C, G = [C0[0] + (o.x || 0), C0[1] + (o.y || 0)], C = Math.cos(o.w * rad), S = Math.sin(o.w * rad), to = (x, y) => [G[0] - (x * C - y * S), G[1] + x * S + y * C], E = to(L.x0 - (fy < 0 ? (L.xr || 0) + 5 * L.sl : 0), (L.yB - 5) * fy), d = ((k) => { const X = S * fy - C * k, Y = C * fy + S * k, n = Math.hypot(X, Y); return [X / n, Y / n]; })(fy < 0 ? L.sl : 0) /* 前へ向けた時は、少しななめに着けて、先がかぎの形に曲がらないようにする */, D = Math.hypot(E[0] - K.T[0], E[1] - K.T[1]), q = Math.min(D * 0.5, 210), lean = Math.max(-0.7, Math.min(0.7, (E[0] - K.T[0]) / 900)), P = beatQuestGripArc(K.T, [K.T[0] + lean * D * 0.4, K.T[1] + Math.min(D * 0.42, 190, Math.max(70, (E[1] - K.T[1]) * 0.8)) + 120 * Math.max(0, -d[1])], [E[0] - d[0] * q, E[1] - d[1] * q], [E[0] + d[0] * 5, E[1] + d[1] * 5]);
    const edges = beatQuestGripEdges(P, (v) => beatQuestGripWide(K, v), [-C, S], 0), arc = () => c.tongue(edges, K, L); const f = fy < 0 ? 'coilR' : 'coilF'; body(); const end = held(G, f.replace('coil', 'back'), f); put('bed'); arc(); put('lip'); end();
  }
};
// しっぽの線。curl 先の曲がり(度。0 = まっすぐ下・90 = 相手の方)・turn 付け根の向き・len 長さ。戻り値 = [x, y, 向き(弧度)] の並び。真ん中から先が、なめらかに曲がる
const beatQuestGripTail = (K, curl, { T = K.T, turn = 0, len = K.len, bow = K.bow, d = -1 /* 相手の側(画面の左 -1・右 1) */, n = 32 } = {}) => { const R = Math.PI / 180, an = (v) => (turn + curl * (beatQuestGripEase((v - 0.12 - 0.2 * bow) / (0.72 - 0.2 * bow)) - bow * Math.sin(Math.PI * Math.min(1, v / 0.8)))) * R, P = [[T[0], T[1], an(0)]]; for (let i = 1; i <= n; i++) { const a = an((i - 0.5) / n), q = P[i - 1]; P.push([q[0] + d * Math.sin(a) * len / n, q[1] + Math.cos(a) * len / n, an(i / n)]); } P.cap = K.cp; P.full = 1 + K.cp + 10 / K.len; return P; };
const beatQuestGripAt = (P, u) => { const v = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(v)), t = v - i; return [0, 1, 2].map((k) => P[i][k] + (P[i + 1][k] - P[i][k]) * t); };
// しっぽの帯を、線にそって貼る四角の並び。f([左上, 右上, 右下, 左下], [u0, v0, u1, v1])。side 帯の幅の半分
const beatQuestGripLeg = (P, side, d, u0, u1, f) => { const n = P.length - 1, tx = (u) => (u + (u0 > 0 ? P.cap : 0)) / P.full /* u0 > 0 … 柄の手前に重ねる、丸い先だけの絵 */, m = 3, E = P.map(([x, y, a]) => Array.from({ length: m + 1 }, (_, j) => { const s = (j / m * 2 - 1) * side; return [x - d * Math.cos(a) * s, y + Math.sin(a) * s]; })); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; if (b <= u0 + 1e-6 || a >= u1) continue; const c = Math.max(a, u0), t = (c - a) / (b - a); for (let j = 0; j < m; j++) { const A = [0, 1].map((k) => E[i][j][k] + (E[i + 1][j][k] - E[i][j][k]) * t), D = [0, 1].map((k) => E[i][j + 1][k] + (E[i + 1][j + 1][k] - E[i][j + 1][k]) * t); f([A, E[i + 1][j], E[i + 1][j + 1], D], [tx(c), j / m, tx(b), (j + 1) / m]); } } };
// 1枚の絵へ描く時の、四角の貼り方(三角2つ。すき間が出ないよう、少しだけ重ねる)
const beatQuestGripQuad = (x, cv, Q, [u0, v0, u1, v1]) => { const W = cv.width, H = cv.height, S = [[u0 * W, v0 * H], [u1 * W, v0 * H], [u1 * W, v1 * H], [u0 * W, v1 * H]], t9 = x.getTransform(), e = 1.3 / (Math.hypot(t9.a, t9.b) || 1); for (const [i, j, l] of [[0, 1, 2], [0, 2, 3]]) { const [a, b, c] = [S[i], S[j], S[l]], T = [Q[i], Q[j], Q[l]], [p, q, r] = T, D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-6) continue; const M = [0, 1].map((k) => [((q[k] - p[k]) * (c[1] - a[1]) - (r[k] - p[k]) * (b[1] - a[1])) / D, ((r[k] - p[k]) * (b[0] - a[0]) - (q[k] - p[k]) * (c[0] - a[0])) / D]), gx = (p[0] + q[0] + r[0]) / 3, gy = (p[1] + q[1] + r[1]) / 3; x.save(); x.beginPath(); T.forEach(([X, Y], n) => { const l9 = Math.hypot(X - gx, Y - gy) || 1; x[n ? 'lineTo' : 'moveTo'](X + (X - gx) / l9 * e, Y + (Y - gy) / l9 * e); }); x.closePath(); x.clip(); x.transform(M[0][0], M[1][0], M[0][1], M[1][1], p[0] - M[0][0] * a[0] - M[0][1] * a[1], p[1] - M[1][0] * a[0] - M[1][1] * a[1]); x.drawImage(cv, 0, 0); x.restore(); } };
// 帯の両ふち。先の方では、切り口を柄の向きにそろえて、巻く帯とぴったりつなぐ(axis = 柄の先の向き)
const beatQuestGripEdges = (P, w, axis, end = 2) => { const N = P.length - 1, L = [], R = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = i / N, k = beatQuestGripEase((v - 0.55) / 0.45), h = w(v) / 2; let X = (b[1] - a[1]) / l, Y = -(b[0] - a[0]) / l; const s = X * axis[0] + Y * axis[1] < 0 ? -1 : 1; X += (axis[0] * s - X) * k; Y += (axis[1] * s - Y) * k; const z = 1 - beatQuestGripEase(v / 0.2); X += ((X < 0 ? -1 : 1) - X) * z; Y -= Y * z; /* 付け根の切り口は、いつも水平(口・体のかげに隠れる) */ const m = Math.hypot(X, Y) || 1; L.push([p[0] - X / m * h, p[1] - Y / m * h]); R.push([p[0] + X / m * h, p[1] + Y / m * h]); }); for (const Q of [L, R]) for (let i = N - 1; i >= 0; i--) if ((Q[i + 1][0] - Q[i][0]) * (P[i + 1][0] - P[i][0]) + (Q[i + 1][1] - Q[i][1]) * (P[i + 1][1] - P[i][1]) < 0) Q[i] = Q[i + 1]; /* 内側で折り返した点は、1つにまとめる(付け根に小さい輪が出る) */ for (const Q of [L, R]) for (let j = 0; j < 14; j++) { const c = Q.map((q) => [...q]); for (let i = 1; i < N - end; i++) Q[i] = [0, 1].map((n) => (c[i - 1][n] + c[i][n] * 2 + c[i + 1][n]) / 4); } /* 角を取る */ return { P, L, R }; };
// 3次の曲線1本を、同じ間かくで取り直す
const beatQuestGripArc = (a, b, c, d, n = 40) => { const F = []; for (let i = 0; i <= 80; i++) { const t = i / 80, u = 1 - t; F.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } const S = [0]; for (let i = 1; i < F.length; i++) S.push(S[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1])); const R = []; for (let i = 0, j = 1; i <= n; i++) { const w = S[80] * i / n; while (j < 80 && S[j] < w) j++; const v = (w - S[j - 1]) / (S[j] - S[j - 1] || 1); R.push([F[j - 1][0] + (F[j][0] - F[j - 1][0]) * v, F[j - 1][1] + (F[j][1] - F[j - 1][1]) * v]); } return R; };
const beatQuestGripSkin = () => ({ even: true, both: true, open: true, side: -1, shade: 0.3, crease: true, gloss: [0.42, 0.62] }); // 弧の塗り方(光は上から。下の縁がかげ)
// 1枚の絵へ描く時の筆(舞台の面と同じ口)
const beatQuestGripPen = (x, L) => ({ img: (n, a, b, w, h) => x.drawImage(L[n].cv, a, b, w, h), save: () => x.save(), restore: () => x.restore(), translate: (a, b) => x.translate(a, b), rotate: (r) => x.rotate(r), scale: (a, b) => x.scale(a, b), cord: () => {}, tongue: (P, K) => beatQuestGripTube(x, P, (v) => beatQuestGripWide(K, v), L.C, { ...beatQuestGripSkin(K), lw: 3.6 }), leg: (P, K, a, b) => beatQuestGripLeg(P, K.side, -1, a, b, (Q, U) => beatQuestGripQuad(x, L.leg.cv, Q, U)) });
// 武器の技の時の動き。u … 当たりが 1.06 の時刻(秒)。a 腕の向き・w 武器の向き・x・y 舌の先のずれ・sl くわえた武器の前後のすべり(どれも元の絵の画素か度)
const BEAT_QUEST_GRIP_MOVES = {
  hand: {
    // 肩の高さで構え、撃った反動で砲口を跳ね上げる
    fire: { a: [[0.62, -10], [0.96, 0], [1.06, 0], [1.13, -20, 'o'], [1.46, -4]], w: [[0.62, -14], [0.96, 0], [1.06, 0], [1.13, -26, 'o'], [1.46, -4]] },
    thrust: { a: [[0.62, 62], [0.92, 74], [1.06, 14, 'i'], [1.18, 8, 'o'], [1.5, 20]], w: [[0.62, -10], [0.92, -2], [1.06, 2, 'i'], [1.5, 0]] },
    chop: { a: [[0.62, 0], [0.92, -46], [1.0, -30, 'i'], [1.06, 34, 'l'], [1.16, 52, 'o'], [1.5, 48]], w: [[0.62, -90], [0.92, -98], [1.0, -92, 'i'], [1.06, 6, 'l'], [1.15, 44, 'o'], [1.5, 36]] },
    wave: { a: [[0.62, 24], [0.84, 2], [1.06, 26, 'i'], [1.24, 4], [1.5, 24]], w: [[0.62, -86], [0.84, -98], [1.06, -58, 'i'], [1.24, -84], [1.5, -70]] },
    ring: { a: [[0.62, 6], [0.84, -14], [1.06, 14, 'i'], [1.24, -6], [1.5, 12]], w: [[0.62, 76], [0.84, 112], [1.06, 64, 'i'], [1.24, 114], [1.42, 78], [1.6, 98]] },
    drum: { a: [[0.62, -10], [0.92, -34], [1.06, 34, 'i'], [1.2, 0], [1.34, 34, 'i'], [1.5, 30]], b: [[0.62, 20], [0.92, 26], [1.0, -26], [1.2, 34, 'i'], [1.36, 6], [1.5, 30]], w: [[0.62, -86], [0.92, -100], [1.06, -26, 'i'], [1.2, -80], [1.34, -28, 'i'], [1.5, -46]], w2: [[0.62, -70], [0.92, -76], [1.0, -96], [1.2, -28, 'i'], [1.36, -74], [1.5, -56]] },
    punch: { a: [[0.62, 58], [0.92, 76], [1.06, 4, 'i'], [1.18, -4, 'o'], [1.5, 14]], b: [[0.62, 40], [0.92, 26], [1.06, 60], [1.5, 50]] },
    /* 頭の上へ振りかぶる。s … 体を武器と反対の側へ寄せる(倍にふくらむ技で、大槌が画面の外へ出ないように) */ smash: { a: [[0.62, -4], [0.76, -34], [0.92, -42], [1.0, -26, 'i'], [1.06, 52, 'l'], [1.16, 74, 'o'], [1.5, 70]], w: [[0.62, -96], [0.76, -130], [0.92, -138], [1.0, -116, 'i'], [1.06, 52, 'l'], [1.14, 84, 'o'], [1.5, 80]], s: [[0.5, 0], [0.76, 0.17], [1.56, 0.17], [1.9, 0]] }, swing: { a: [[0.62, 2], [0.92, -38], [1.06, 26, 'i'], [1.16, 46, 'o'], [1.5, 40]], w: [[0.62, -92], [0.92, -106], [1.0, -96, 'i'], [1.06, -30, 'l'], [1.16, 8, 'o'], [1.5, 0]] },
  },
  paw: { swing: {} }, // 足にはめた物は、足と一緒に動く
  mouth: {
    raise: { w: [[0.65, -82], [0.92, -79], [1.06, -92, 'i'], [1.16, -95, 'o'], [1.5, -88]] },
    ring: { w: [[0.62, 70], [0.84, 112], [1.06, 66, 'i'], [1.22, 108], [1.4, 80], [1.6, 96]] }, swing: { w: [[0.62, -4], [0.92, -11], [1.06, 20, 'i'], [1.16, 29, 'o'], [1.5, 22]], sl: [[0.62, -8], [0.92, -14], [1.06, 0, 'i'], [1.16, -6, 'o'], [1.5, -4]] /* 牙の間から柄が抜けない所まで */ }, /* 大槌: 振りかぶりは水平まで(目にかけない)。柄の尻が口の角からはみ出さないように、前へ寄せてくわえる */ smash: { w: [[0.62, 5], [0.92, 2], [1.06, 17, 'i'], [1.16, 21, 'o'], [1.5, 17]], sl: [[0.62, 12], [0.92, 8], [1.06, 26, 'i'], [1.16, 28, 'o'], [1.5, 24]] }, thrust: { w: [[0.62, 2], [0.92, -2], [1.06, 3, 'i'], [1.5, 5]], sl: [[0.62, -30], [0.92, -52], [1.06, 26, 'i'], [1.18, 34, 'o'], [1.5, 18]] } },
  tail: { // 向きだけを動かす(しっぽが曲がって、先の武器が振られる)
    smash: { w: [[0.62, -70], [0.92, -118], [1.02, -112], [1.06, -6, 'l'], [1.14, 14, 'o'], [1.5, 4]] },
    swing: { w: [[0.62, -60], [0.92, -112], [1.02, -106], [1.06, -8, 'l'], [1.16, 16, 'o'], [1.5, 0]] },
    thrust: { w: [[0.62, -20], [0.92, -28], [1.06, -4, 'i'], [1.18, 0, 'o'], [1.5, -10]] },
  },
  tongue: {
    fire: { x: [[0.65, -16], [1.06, -50], [1.13, 28, 'o'], [1.46, -8]], y: [[0.65, -34], [1.06, -58], [1.13, -76, 'o'], [1.46, -42]], w: [[0.65, -12], [1.06, 0], [1.13, -22, 'o'], [1.46, -5]] },
    ring: { x: [[0.62, -16], [0.84, -6], [1.06, -40, 'i'], [1.24, -10], [1.42, -34]], y: [[0.62, -20], [0.84, -34], [1.06, -10, 'i'], [1.24, -30], [1.42, -8]], w: [[0.62, 78], [0.84, 112], [1.06, 66, 'i'], [1.24, 112], [1.42, 80], [1.6, 98]] },
    swing: { x: [[0.62, -10], [0.92, 0], [1.06, -110, 'i'], [1.18, -120, 'o'], [1.5, -70]], y: [[0.62, -70], [0.92, -120], [1.06, -50, 'i'], [1.18, -20, 'o'], [1.5, -14]], w: [[0.62, -88], [0.92, -98], [1.06, -60, 'i'], [1.16, -48, 'o'], [1.5, -58]] },
    lash: { x: [[0.62, -30], [0.92, -16], [1.06, -96, 'i'], [1.18, -110, 'o'], [1.5, -60]], y: [[0.62, -56], [0.92, -76], [1.06, -48, 'i'], [1.18, -40, 'o'], [1.5, -30]], w: [[0.62, -84], [0.92, -96], [1.06, -62, 'i'], [1.18, -54, 'o'], [1.46, -60], [1.7, 88]], e: [[0.84, 0], [0.96, 0.4], [1.06, 1, 'i'], [1.3, 0.96], [1.46, 0, 'i']], t: [[0.84, -130], [0.96, -120], [1.06, -4, 'i'], [1.2, 12, 'o'], [1.46, 30]] },
    cast: { x: [[0.62, -6], [0.92, -4], [1.06, -56, 'i'], [1.18, -64, 'o'], [1.5, -40]], y: [[0.62, -44], [0.92, -76], [1.06, -66, 'i'], [1.5, -44]], w: [[0.62, -90], [0.92, -93], [1.06, -64, 'i'], [1.18, -58, 'o'], [1.5, -66]] },
  },
};
const beatQuestGripPose = (sp, form, u) => { const K = beatQuestGripKid(sp, form), F = beatQuestGripForm(sp, form), M = BEAT_QUEST_GRIP_MOVES[K.how], m = u == null ? {} : M[F.swing] || M.swing, go = (n, v) => (m[n] ? beatQuestWieldTrack(u, [[0.36, v], ...m[n], [1.96, v]]) : v); const a0 = F.arm == null ? K.rest || 0 : F.arm, w0 = F.wd; return { a: go('a', a0), b: m.b ? go('b', a0) : null, w2: m.w2 ? go('w2', w0) : null, w: go('w', F.wd), x: go('x', 0), y: go('y', 0), sl: go('sl', 0), s: go('s', 0), e: m.e ? go('e', 0) : 0, t: go('t', 0), u: u || 0, C: F.C }; };
// はかるだけの筆: draw(筆) が描く物の四角を、本当には描かずになぞる。M はじめの行列。戻り値 [左, 上, 右, 下]
const beatQuestGripSpan = (M0, draw) => {
  let M = [...M0], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const st = [], at = (x, y) => { const X = M[0] * x + M[2] * y + M[4], Y = M[1] * x + M[3] * y + M[5]; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }, box = (x, y, w, h) => { at(x, y); at(x + w, y); at(x, y + h); at(x + w, y + h); };
  const pen = { canvas: { width: 1, height: 1 }, img: (n, x, y, w, h) => box(x, y, w, h), drawImage: (im, x, y, w = im.width, h = im.height) => box(x, y, w, h), save: () => st.push([...M]), restore: () => { M = st.pop(); }, translate: (x, y) => { M[4] += M[0] * x + M[2] * y; M[5] += M[1] * x + M[3] * y; }, rotate: (r) => { const C = Math.cos(r), S = Math.sin(r), [a, b, d, e] = M; M[0] = a * C + d * S; M[1] = b * C + e * S; M[2] = d * C - a * S; M[3] = e * C - b * S; }, scale: (x, y) => { M[0] *= x; M[1] *= x; M[2] *= y; M[3] *= y; }, resetTransform: () => { M = [1, 0, 0, 1, 0, 0]; }, getTransform: () => ({ a: M[0], b: M[1], c: M[2], d: M[3], e: M[4], f: M[5] }), setTransform: (m) => { M = [m.a, m.b, m.c, m.d, m.e, m.f]; }, cord: () => {}, tongue: ({ L, R }) => [...L, ...R].forEach((p) => at(p[0], p[1])), leg: (P, K, a, b) => beatQuestGripLeg(P, K.side * 0.6, -1, a, b, (Q) => Q.forEach((p) => at(p[0], p[1]))) };
  const go = draw(pen, box), out = () => [x0, y0, x1, y1]; return go && go.then ? go.then(out) : out();
};
// 立っている時の1枚。im 出す色の立ち絵。戻り値は beatQuestWieldBake と同じ形(場所と大きさは、立ち絵の中身の四角に対する割合)
const beatQuestGripBake = (im, sp, form, L, k) => {
  const K = beatQuestGripKid(sp, form), [bx, by, bw, bh] = K.box, pad = 0.4 * bh, S = beatQuestGripSpan([1, 0, 0, 1, 0, 0], (c) => beatQuestGripDraw(c, sp, L, (n) => n, beatQuestGripPose(sp, form), () => {})), more = (v) => pad + Math.max(0, Math.ceil((v + 8 - pad) * k)) / k /* 旗・鎌は、いつもの空きより長く出る。その辺だけ、1画素きざみで広げる */, pl = more(bx - S[0]), pt = more(by - S[1]), w = bw + pl + more(S[2] - bx - bw), h = bh + pt + more(S[3] - by - bh), cv = beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(pl - bx, pt - by); beatQuestGripDraw(beatQuestGripPen(x, L), sp, L, (n) => n, beatQuestGripPose(sp, form), () => { if (!beatQuestGripCuts(K)) return; const b = beatQuestGripBody(im, sp, k, form); if (K.how !== 'tail') x.globalCompositeOperation = 'destination-out'; x.drawImage(b, 0, 0, K.iw, K.iw * b.height / b.width); x.globalCompositeOperation = 'source-over'; b.width = 1; }); });
  const D = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let a = cv.width, b = cv.height, r = 0, q = 0; for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (D[(y * cv.width + x) * 4 + 3] > 6) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > q) q = y; }
  const out = beatQuestWieldCv(r - a + 1, q - b + 1, (x) => x.drawImage(cv, -a, -b)); cv.width = 1; return { cv: out, x: (a / k - pl) / bw, y: (b / k - pt) / bh, w: out.width / k / bw, h: out.height / k / bh };
};
// 武器の1枚の下に敷く体。しっぽで持つ子は、体ごと1枚に焼いてある(長くした分だけ持ち上げる)ので、何も描かない
// 腕を抜いた体が、描けずに空か(メモリが足りない時)。しっぽで持つ子は、体ごと上の1枚に焼くので、下の体はわざと空 = 数えない
const beatQuestGripBare = (q, sp, form) => beatQuestGripKid(sp, form).how !== 'tail' && !SURE_ART.inked(q);
const beatQuestGripUnder = (im, sp, k, form) => { const q = beatQuestGripBody(im, sp, k, form); if (beatQuestGripKid(sp, form).how === 'tail') q.getContext('2d').clearRect(0, 0, q.width, q.height); return q; };
// 腕を抜いた体のふちに残る、腕の染め色の細い線を消す(社長 r1226-255「変な縁」)。染める部位の境目は、体の線よりお腹の側に少しはみ出ている。ふちの細い帯だけを、すぐ内側の体の色で置きかえる(形と線は変えない)
const BEAT_QUEST_GRIP_RIM = 16; // 帯の幅(元の絵の画素)
// 腕とお腹の色が、はっきり違うか(染め分けた時だけ帯を置きかえる。元の色のままの絵は変えない)
const beatQuestGripTwoTone = (im, K) => { const z = (im.naturalWidth || im.width) / K.iw, c = beatQuestWieldCv(1, 1), g = c.getContext('2d', { willReadFrequently: true }), at = ([x, y]) => { g.clearRect(0, 0, 1, 1); g.drawImage(im, (x - 2) * z, (y - 2) * z, 4 * z, 4 * z, 0, 0, 1, 1); return g.getImageData(0, 0, 1, 1).data; }, a = [...at(K.c.base)], b = at([K.mir / 2, 600]); return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 90; };
const beatQuestGripRim = (x, K, pic, k, ih) => { for (const m of K.two ? [0, 1] : [0]) {
  const w = BEAT_QUEST_GRIP_RIM, flip = (P) => (m ? P.map(([a, b]) => [K.mir - a, b]) : P), E = [[326, 382], ...beatQuestGripCurve(K.edge[m], 6)];
  const c = beatQuestWieldCv(K.iw * k, ih * k, (y) => { y.scale(k, k); y.lineWidth = w * 2; y.lineCap = 'butt'; y.lineJoin = 'round'; beatQuestGripLine(y, flip(E)); y.stroke(); y.globalCompositeOperation = 'source-in'; y.save(); y.translate(m ? w : -w, 0); pic(y); y.restore(); });
  x.save(); beatQuestGripLine(x, flip([...E, [430, 709], [430, 382]]), true); x.clip(); x.globalCompositeOperation = 'source-atop'; x.drawImage(c, 0, 0, K.iw, ih); x.restore(); c.width = 1;
} };
// 上げる腕を抜いた体(元の絵と同じ場所・大きさ)
const beatQuestGripBody = (im, sp, k, form) => { const K = beatQuestGripKid(sp, form), ih = K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width), pic = (x) => x.drawImage(im, 0, 0, K.iw, ih); return beatQuestWieldCv(K.iw * k, ih * k, (x) => { x.scale(k, k); pic(x); if (!beatQuestGripCuts(K)) return; beatQuestGripErase(x, K, pic); if (!K.edge) return; if (beatQuestGripTwoTone(im, K)) beatQuestGripRim(x, K, pic, k, ih);
  const c = beatQuestGripDark(im, K.c.ln, K.iw), g = x.createLinearGradient(0, 388, 0, 712), rgb = c.map(Math.round).join(','); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.1, `rgba(${rgb},1)`); g.addColorStop(0.92, `rgba(${rgb},1)`); g.addColorStop(1, `rgba(${rgb},0)`); x.strokeStyle = g; x.lineWidth = 1.6; x.lineJoin = x.lineCap = 'round'; for (const m of K.two ? [0, 1] : [0]) { const P = beatQuestGripCurve(K.edge[m], 6); beatQuestGripLine(x, m ? P.map(([a, b]) => [K.mir - a, b]) : P); x.stroke(); }
}); };
// 近くのいちばん濃い点の色(輪郭の線)
const beatQuestGripDark = (im, [px, py], iw) => { const z = (im.naturalWidth || im.width) / iw, c = beatQuestWieldCv(1, 1), g = c.getContext('2d'); let m = null; for (let i = -8; i <= 8; i++) { g.clearRect(0, 0, 1, 1); g.drawImage(im, Math.round((px + i) * z), Math.round(py * z), 1, 1, 0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; if (d[3] > 200 && (!m || d[0] + d[1] + d[2] < m[0] + m[1] + m[2])) m = [d[0], d[1], d[2]]; } return m || [90, 40, 50]; };
const BEAT_QUEST_GRIP_PAD = 0.3; // 武器と装備を着けた1枚の、左右に足す空き(絵の幅に対する割合。上は2倍)。1番長い大鎌が体の左へ 0.29 出る。出す時に同じだけ大きくするので、体の大きさは変わらない
// 体の絵から、描く物が出る長さ [左, 上, 右, 下]。空き room に入る時は null(ふつうの組は、四角をなぞるだけで何も描かない)
//   W・H 体の絵の大きさ・draw(筆) 体の絵の左上を 0,0 として全部を描く・arm(筆) 武器だけ・k 焼く時の、1あたりの画素
const beatQuestGripRoom = async (W, H, room, draw, arm = null, k = 1) => {
  const out = ([a, b, c, d]) => [-a, -b, c - W, d - H], over = (V, e) => V.some((v, i) => v > room[i] + e), S = await beatQuestGripSpan([1, 0, 0, 1, 0, 0], async (x) => { await draw(x); if (arm) arm(x); }); if (!over(out(S), 0.5 / k)) return null;
  // 四角には、絵の透明なふちも入っている。小さく1度描いて、色のある所だけで測り直す
  const q = k / 4, x0 = Math.floor(Math.min(0, S[0])), y0 = Math.floor(Math.min(0, S[1])), c = beatQuestWieldCv((Math.max(W, S[2]) - x0) * q, (Math.max(H, S[3]) - y0) * q, (x) => { x.scale(q, q); x.translate(-x0, -y0); }); await draw(c.getContext('2d'));
  const w = c.width, h = c.height, D = c.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, r = 0, d = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (D[(y * w + x) * 4 + 3] > 24) { if (x < a) a = x; if (x >= r) r = x + 1; if (y < b) b = y; if (y >= d) d = y + 1; } c.width = 1;
  const V = out([a / q + x0, b / q + y0, r / q + x0, d / q + y0]); return over(V, 2 / k) ? V.map((v, i) => Math.ceil(v + (i === 3 && v <= 2 / k ? 0 : 4 / k))) : null;
};
// 体の絵(1辺 W の正方形)に武器と装備を着けた1枚の枠。{ side 1辺・x, y 体の絵の左上・at [横のずれ, 下の空き](39-beat-quest-body-place.jsx が、出す時に戻す) }
//   はみ出す時は、まず反対側の余った空きを回す(絵の大きさは変わらない)。足りない分だけ大きくする
const beatQuestGripFrame = async (W, draw, arm = null) => {
  const p = Math.round(W * BEAT_QUEST_GRIP_PAD), V = await beatQuestGripRoom(W, W, [p, p * 2, p, 0], draw, arm); if (!V) return { side: W + p * 2, x: p, y: p * 2, at: [0, 0] };
  const [l, t, r, b] = V.map((v) => Math.max(0, v)), n = Math.max(W + p * 2, W + l + r, W + t + b), side = n + (n - W) % 2, x = Math.max(l, Math.min(p, side - W - r)); return { side, x, y: side - W - b, at: [(side - W) / 2 - x, b] };
};
//   lid … 高い仮面を着けた時だけ、体の大きさを決める高さ(39-beat-quest-body-place.jsx の fit)
const beatQuestGripSheet = (F, lid = 0) => { const c = beatQuestWieldCv(F.side, F.side, (x) => x.translate(F.x, F.y)); c.bqAt = F.at && [...F.at, lid]; return c; };
// 横の画面だけ: 武器の技の間、体と武器が画面から出る分だけ、描く場所を戻す(高く跳ぶ技で大槌が上へ・駆け抜けた後に剣の先が右へ出ていた)。当たって0.6秒からは元の動きへ戻す
//   c 舞台の筆(行列が画面の座標に合っている所で呼ぶ)・draw(筆) 同じ物を描く。はかるだけの筆で1度なぞり、[横, 縦] にずらす量を返す
const beatQuestGripFit = (c, q, draw, body) => {
  const v = Math.max(0, Math.min(1, (700 - q) / 140)), k = v * v * (3 - 2 * v); if (!(c.W > c.H) || k <= 0) return null; const [x0, y0, x1, y1] = beatQuestGripSpan(c.M, (pen, box) => { draw(pen, () => box(...body)); });
  const g = 6, dx = x1 - x0 > c.W - g * 2 ? 0 : Math.min(0, c.W - g - x1) + Math.max(0, g - x0), dy = Math.min(Math.max(0, g - y0), Math.max(0, c.H - g - y1)); return dx || dy ? [dx * k, dy * k] : null;
};
const BEAT_QUEST_GRIP = {
  can: (sp, form) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp) && !!BEAT_QUEST_WIELD_FORMS[form] && (BEAT_QUEST_WIELD_FORMS[form].how !== 'wear' || !!BEAT_QUEST_GRIP_KIDS[sp].paw || BEAT_QUEST_GRIP_KIDS[sp].how === 'hand'),
  has: (sp) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp),
  parts(im, wim, arm, k) { const K = beatQuestGripKid(arm.sp, arm.form), W = beatQuestWieldStraight(wim, arm.form, K, K.box[3] * k, beatQuestGripForm(arm.sp, arm.form)); return beatQuestGripParts(im, arm.sp, arm.form, W, k, arm.key, arm.wear || null); },
  async onBody(cv, arm, wim, iw, ih, z, x0, y0) { // z 元の絵の1画素の大きさ・x0,y0 絵の左上。部品ごとに画面へ手を返す(まとめて焼くと、入口が一瞬引っかかる)
    const rest = () => new Promise((ok) => setTimeout(ok)), K = beatQuestGripKid(arm.sp, arm.form), [bx, by, bw, bh] = K.box, art = beatQuestWieldCv(iw * z, ih * z, (x) => x.drawImage(cv, -x0, -y0)), L = this.parts(art, wim, arm, z); await rest();
    const o = beatQuestGripBake(art, arm.sp, arm.form, L, z); await rest();
    const body = beatQuestGripCuts(K) ? beatQuestGripUnder(art, arm.sp, z, arm.form) : null; if (body && beatQuestGripBare(body, arm.sp, arm.form)) { art.width = o.cv.width = body.width = 1; return null; } // 腕を抜いた体が空(メモリが足りない時)。焼き直す
    const base9 = (x) => x.drawImage(body || cv, body ? x0 : 0, body ? y0 : 0), arm9 = (x) => x.drawImage(o.cv, x0 + (bx + o.x * bw) * z, y0 + (by + o.y * bh) * z, o.w * bw * z, o.h * bh * z), draw = async (x) => { if (!(BEAT_QUEST_WEAR_IN.still && await BEAT_QUEST_WEAR_IN.still(arm, x, base9, arm9, iw, ih, z, x0, y0))) { base9(x); arm9(x); } }, lid = BEAT_QUEST_WEAR_IN.lid ? BEAT_QUEST_WEAR_IN.lid(arm.wear, iw, z, y0, cv.width) : 0, out = beatQuestGripSheet(await beatQuestGripFrame(cv.width, draw, arm9), lid && Math.max(lid, 1 - (y0 + (by + o.y * bh) * z) / cv.width)); await draw(out.getContext('2d')); /* 装備の見た目(39-beat-quest-wear.jsx) */ art.width = o.cv.width = 1; return out;
  },
  stage(f, stand, t, A, wim, iw, ih, list) { // list へ面の絵を足す。t.im は、腕を上げる子だけ腕を抜く
    const K = beatQuestGripKid(A.sp, A.form), [bx, by, bw, bh] = K.box, [l, a, r, b] = t.box, W = (r - l) * iw, H = (b - a) * ih, k = t.h / H, L = this.parts(stand, wim, A, k), o = beatQuestGripBake(stand, A.sp, A.form, L, k), n = K.how;
    if (beatQuestGripCuts(K)) { const q = beatQuestGripBody(stand, A.sp, k, A.form); if (!SURE_ART.inked(q)) { q.width = o.cv.width = 1; f.bare = true; return; } /* 腕を抜いた体が空。舞台を使わない */ const x = t.im.getContext('2d'); x.clearRect(0, 0, t.w, t.h); if (n === 'tail') { if (A.act) L.body = { cv: beatQuestWieldCv(t.w, t.h, (y) => y.drawImage(q, -l * iw * k, -a * ih * k)), x: l * iw, y: a * ih, w: W, h: H }; } else x.drawImage(q, -l * iw * k, -a * ih * k); q.width = 1; }
    const G = n === 'hand' ? K.S : n === 'mouth' ? K.M : n === 'paw' ? K.at[0] : K.T; f.arm = { sp: A.sp, form: A.form, grip: true, q: null, k: `${f.key}w`, x: (bx + o.x * bw - l * iw) / W, y: (by + o.y * bh - a * ih) / H, w: o.w * bw / W, h: o.h * bh / H, gx: (G[0] - l * iw) / W, gy: (G[1] - a * ih) / H }; list.push([f.arm.k, o.cv]);
    if (n !== 'tail' /* しっぽで持つ子は、体ごと1枚 */) { const m = f.arm, w = Math.ceil(o.cv.width * 0.4), h = Math.ceil(o.cv.height * 0.4); m.lit = [`${f.key}wg`, m.k, beatQuestWieldCv(w, h, (x) => { x.imageSmoothingQuality = 'high'; x.drawImage(o.cv, 0, 0, w, h); x.globalCompositeOperation = 'destination-out'; x.drawImage(t.im, -m.x / m.w * w, -m.y / m.h * h, w / m.w, h / m.h); })]; } // 体を1色で光らせる時の、体からはみ出した武器・舌・手だけの絵(56-monsuc-boutfx-gl.jsx の img)。面が足りない時に技の絵を押し出さないよう、置くのは最後(56-monsuc-boutfx-stage.jsx の load)
    if (A.own) { BEAT_QUEST_HOLD.stage(f, A, L, k, [l * iw, a * ih, W, H], stand, o, list); return; } // ビートクエストだけの振り付け: 体は振り付けの側が描く
    if (A.act) { if (L.C && !L.leg) L.tg = { cv: beatQuestWieldCv(460 * k, 84 * k, (x) => { x.scale(k, k); x.translate(0, 42); beatQuestGripTube(x, Array.from({ length: 21 }, (_, i) => [i * 23, 0]), () => 78, L.C, { ...beatQuestGripSkin(K), lw: 4.6 }); }) }; const p = {}; for (const [m, v] of Object.entries(L)) if (v && v.cv) { p[m] = { x: v.x, y: v.y, w: v.w, h: v.h }; list.push([`${f.key}q${m}`, v.cv]); } f.arm.act = { L: { ...p, form: A.form, x0: L.x0, r: L.r, yB: L.yB, sl: L.sl, xr: L.xr, len: L.len }, ox: -l * iw / W, oy: -a * ih / H, sx: 1 / W, sy: 1 / H }; f.arm.live = (c, x, y, w, h) => { c.save(); c.translate(x + w / 2, y + h); const on = this.act(c, f, w, h); c.restore(); return on; }; }
  },
  act(c, f, w, h) {
    const A = f.arm, S = A.act, u = 1.06 + A.q / 1000; if (!S || A.q == null || u < 0.36 || u > 1.96) return false; const key = (n) => `${f.key}q${n}`;
    const pen = { img: (k, x, y, a, b) => c.img(k, x, y, a, b), save: () => c.save(), restore: () => c.restore(), translate: (x, y) => c.translate(x, y), rotate: (r) => c.rotate(r), scale: (x, y) => c.scale(x, y), cord: (P) => c.bend(key('cord'), P, P.map((_, i) => 21 * (1 - 0.72 * i / (P.length - 1))), P.map((_, i) => i / (P.length - 1))), tongue: ({ L, R }) => { const N = L.length - 1, m = 42 / 39; /* 面の絵は線の太さの分だけ広い */ let q = null; for (let i = 0; i <= N; i++) { const X = (L[i][0] + R[i][0]) / 2, Y = (L[i][1] + R[i][1]) / 2, e = [[X + (R[i][0] - X) * m, Y + (R[i][1] - Y) * m], [X + (L[i][0] - X) * m, Y + (L[i][1] - Y) * m]]; if (q) c.quad(key('tg'), [q[0], e[0], e[1], q[1]], [(i - 1) / N, 0, i / N, 1]); q = e; } }, leg: (P, K, a, b) => beatQuestGripLeg(P, K.side, -1, a, b, (Q, U) => c.quad(key('leg'), Q, U)) };
    const o = beatQuestGripPose(A.sp, A.form, u); c.save(); c.translate(-w / 2 + (S.ox + o.s) * w, -h + S.oy * h); c.scale(S.sx * w, S.sy * h); const fit = c.M && beatQuestGripFit(c, A.q, (z, b) => beatQuestGripDraw(z, A.sp, S.L, key, o, b), [-S.ox / S.sx, -S.oy / S.sy, 1 / S.sx, 1 / S.sy]); if (fit) { c.M[4] += fit[0]; c.M[5] += fit[1]; } beatQuestGripDraw(pen, A.sp, S.L, key, o, () => { c.save(); c.translate(-S.ox / S.sx, -S.oy / S.sy); c.bare = true; c.img(S.L.body ? key('body') : f.key, 0, 0, 1 / S.sx, 1 / S.sy); c.bare = false; if (f.wear && f.wear.first) f.wear.over(c, 0, 0, 1 / S.sx, 1 / S.sy); c.restore(); }); c.restore(); return true;
  },
};
