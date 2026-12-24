// ── クロミーの切り分け(合体技の場面で共通) ── 使う組: d12・d35 ほか、クロミーのいる組
// 使い方:
//   stage.make: (Q) => ({ ...beatQuestKuromyArt(Q, 組の中の番号, ['im', 'show']), … }) / stage.tex: ['kuromy-im', 'kuromy-show', …](光の名前は LIT か stage.lit の物)
//   draw の中: const kuromy = beatQuestKuromyKit(K); kuromy(x, 足もと, 高さ, { skin: 'show', ears: 0.2, hop: 20, lean: 0.1, para: 0.15 })
// 下の大きな子・上に乗った子・日がさを別々に動かす。下の子のつぶれは sq(0〜0.4)で、乗った子は形を変えずに一緒に下がる。hop … 乗った子がはね上がる高さ(立ち絵の単位)
// 切る形は、立ち絵を1024四方へのばした座標(横 0.5547・縦 0.8945 を掛けると元の絵の画素)
const BEAT_QUEST_KUROMY_RIG = Object.freeze({
  box: [0, 0, 568, 916], k: [0.5547, 0.8945],
  para: [-6, -6, 800, -6, 800, 262, 562, 262, 530, 270, 500, 258, 464, 247, 464, 224, 430, 211, 394, 216, 388, 246, 402, 256, 408, 262, 384, 335, 389, 350, 408, 400, 416, 430, 408, 450, 386, 450, 383, 430, 361, 318, 350, 311, 315, 311, 312, 278, 205, 318, 140, 312, -6, 290],
  grip: [350, 440, 363, 421, 395, 413, 432, 427, 440, 445, 470, 443, 484, 490, 470, 514, 452, 510, 452, 526, 432, 536, 402, 533, 395, 520, 385, 529, 355, 529, 343, 505, 330, 480, 333, 462, 355, 462],
  head: [386, 246, 393, 214, 430, 208, 464, 223, 467, 245, 566, 279, 568, 299, 620, 297, 700, 311, 716, 289, 870, 281, 884, 260, 915, 257, 944, 280, 937, 307, 902, 312, 847, 391, 806, 391, 807, 420, 792, 460, 757, 485, 700, 494, 600, 493, 520, 486, 480, 477, 455, 461, 440, 440, 430, 426, 404, 402, 404, 368, 424, 356, 388, 350, 388, 330, 418, 260, 394, 254],
  rider: [392, 572, 394, 548, 440, 529, 478, 530, 488, 522, 470, 510, 468, 484, 560, 478, 700, 478, 730, 490, 752, 504, 756, 520, 746, 532, 742, 540, 768, 545, 776, 575, 764, 597, 725, 602, 692, 593, 670, 586, 640, 588, 602, 578, 588, 566, 530, 567, 500, 581, 462, 596, 420, 596],
  ktail: [748, 540, 765, 525, 790, 513, 754, 504, 754, 495, 842, 468, 862, 533, 822, 526, 776, 570, 768, 545],
  earl: [130, 600, 146, 558, 230, 541, 312, 555, 372, 583, 398, 596, 366, 640, 322, 655, 260, 662, 180, 654], earr: [1006, 600, 988, 556, 915, 543, 838, 556, 788, 586, 748, 598, 790, 640, 828, 655, 880, 664, 962, 654],
  arml: [90, 800, 104, 750, 236, 655, 330, 640, 280, 735, 220, 792, 186, 836, 166, 870, 126, 858], armr: [1030, 800, 1022, 750, 890, 655, 810, 640, 850, 735, 908, 792, 944, 836, 968, 870, 1004, 858],
  legl: [96, 985, 112, 948, 134, 944, 148, 898, 166, 862, 186, 834, 220, 790, 270, 733, 340, 800, 380, 915, 386, 960, 382, 1004, 350, 1026, 180, 1026, 104, 1008], legr: [1024, 985, 1008, 948, 990, 944, 980, 898, 964, 862, 944, 834, 908, 790, 862, 733, 800, 800, 748, 915, 742, 960, 746, 1004, 780, 1026, 950, 1026, 1020, 1008],
  back: [380, 900, 748, 900, 748, 985, 640, 985, 640, 930, 480, 930, 480, 985, 380, 985],
  body: [264, 770, 274, 715, 300, 670, 340, 627, 392, 599, 440, 579, 565, 563, 700, 579, 752, 599, 800, 628, 836, 670, 862, 715, 870, 770, 863, 820, 832, 875, 790, 907, 730, 931, 640, 944, 565, 947, 480, 942, 400, 922, 345, 897, 298, 852, 267, 812],
  at: { para: [402, 445], head: [595, 488], ktail: [758, 552], earl: [372, 612], earr: [778, 612], arml: [300, 690], armr: [830, 690], seat: [580, 596] },
  pick: { fur: [560, 625], line: [268, 742], under: [600, 214], cape: [520, 340] },
});
const beatQuestKuromyBake = ({ team, make, skin }, at, skinName) => {
  const M = BEAT_QUEST_KUROMY_RIG, [kx, ky] = M.k, o = team[at].art, im = skin(o, skinName), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, nw = o.im.naturalWidth || o.im.width, q = M.box[2] / o.r[2], v = M.box[3] / o.r[3], dw = nw * q, dh = nw * ih / iw * v, z = Math.min(1, iw / nw / q), ix = -o.r[0] * q, iy = -o.r[1] * v;
  const tone = ([a, b], c, m = 1) => { try { const d = make(1, 1, (x) => x.drawImage(im, ix - a * kx, iy - b * ky, dw, dh)).getContext('2d').getImageData(0, 0, 1, 1).data; return d[3] > 200 ? `rgb(${[d[0], d[1], d[2]].map((n) => Math.round(n * m)).join()})` : c; } catch (_) { return c; } };
  const fur = tone(M.pick.fur, '#c4a4f8'), dark = tone(M.pick.fur, '#3a2070', 0.34), under = tone(M.pick.under, '#f3cfa0'), cape = tone(M.pick.cape, '#45434f');
  const trace = (x, p) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i] * kx, p[i + 1] * ky); x.closePath(); };
  const cut = (n, { pre = null, less = null, post = null } = {}) => { const p = M[n], xs = p.filter((_, i) => !(i % 2)).map((k) => k * kx), ys = p.filter((_, i) => i % 2).map((k) => k * ky), a = Math.min(...xs) - 3, b = Math.min(...ys) - 3, w = Math.max(...xs) - a + 3, h = Math.max(...ys) - b + 3;
    return { b: [a, b, w, h], cv: make(w * z, h * z, (x) => { const pic = make(w * z, h * z, (y) => { y.scale(z, z); y.translate(-a, -b); y.save(); trace(y, p); y.clip(); y.drawImage(im, ix, iy, dw, dh); y.restore(); if (less) { y.globalCompositeOperation = 'destination-out'; for (const l of less) { trace(y, M[l]); y.fill(); if (n === 'body') { y.lineWidth = 9; y.stroke(); } } } }); x.save(); x.scale(z, z); x.translate(-a, -b); if (pre) pre(x); x.restore(); x.drawImage(pic, 0, 0); if (post) { x.scale(z, z); x.translate(-a, -b); post(x); } }) }; };
  const G = (a, b) => [a * kx, b * ky], edge = (p) => (x) => { x.strokeStyle = dark; x.lineWidth = 4; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i] * kx, p[i + 1] * ky); x.stroke(); };
  const P = {
    // 日がさ: 乗った子の耳が重なっていた所は、かさの内側の色で補う
    para: cut('para', { pre: (x) => { x.fillStyle = under; x.beginPath(); for (const p of [[352, 200], [640, 190], [620, 236], [540, 252], [470, 262], [384, 272]]) x.lineTo(...G(...p)); x.fill(); } }),
    grip: cut('grip'), head: cut('head', { less: ['grip'] }), ktail: cut('ktail'), earl: cut('earl'), earr: cut('earr'), legl: cut('legl', { post: null }), legr: cut('legr'), back: cut('back'),
    arml: cut('arml', { post: edge([282, 733, 222, 791, 188, 835, 166, 866]) }), armr: cut('armr', { post: edge([848, 733, 906, 791, 942, 835, 964, 866]) }),
    rider: cut('rider', { less: ['grip'], pre: (x) => { x.fillStyle = cape; x.beginPath(); x.ellipse(...G(600, 492), 60, 9, 0, 0, 7); x.fill(); } }),
    // 下の子: 乗った子の足に隠れた頭の丸みを補う
    body: cut('body', { less: ['rider', 'grip'], pre: (x) => { x.fillStyle = fur; x.strokeStyle = dark; x.lineWidth = 4; x.beginPath(); x.moveTo(...G(392, 602)); x.quadraticCurveTo(...G(470, 571), ...G(570, 569)); x.quadraticCurveTo(...G(680, 571), ...G(764, 606)); x.stroke(); x.lineTo(...G(764, 650)); x.lineTo(...G(392, 650)); x.fill(); } }),
  };
  return { width: 568 * z, height: 916 * z, P };
};
const beatQuestKuromyArt = (Q, at, skins) => Object.fromEntries(skins.map((k) => [`kuromy-${k}`, () => beatQuestKuromyBake(Q, at, k)]));
const beatQuestKuromyKit = (K) => {
  const { g, X } = K, M = BEAT_QUEST_KUROMY_RIG, [kx, ky] = M.k, at = (n) => [M.at[n][0] * kx, M.at[n][1] * ky];
  // part … 'beast' は下の子だけ / 'rider' は乗った子だけ
  return (x, foot, h, { skin = 'im', sq = 0, ears = 0, arms = 0, legs = 0, hop = 0, slide = 0, lean = 0, para = 0, tilt = 0, tail = 0, rot = 0, sx = 1, sy = 1, flip = false, a = 1, mid = 0, part = '' } = {}) => { const r = X.tex(`kuromy-${skin}`); if (!r || a <= 0) return; const P = r.P, z = h / 916, put = (p) => g.drawImage(p.cv, ...p.b), turn = ([px, py], ro) => { g.translate(px, py); g.rotate(ro); g.translate(-px, -py); }, one = (n, ro) => { g.save(); if (ro) turn(at(n), ro); put(P[n]); g.restore(); };
    g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot - h * mid); g.rotate(rot); g.translate(0, h * mid); g.scale((flip ? -1 : 1) * z * sx, z * sy); g.translate(-314, -914);
    if (part !== 'rider') { g.save(); g.translate(314, 914); g.scale(1 + sq * 0.6, 1 - sq); g.translate(-314, -914); put(P.back); one('arml', arms); one('armr', -arms); g.save(); turn([150, 700], legs); put(P.legl); g.restore(); g.save(); turn([478, 700], -legs); put(P.legr); g.restore(); one('earl', ears); one('earr', -ears); put(P.body); g.restore(); }
    if (part !== 'beast') { g.save(); const seat = at('seat'); g.translate(slide, (914 - seat[1]) * sq - hop); turn(seat, lean); one('ktail', tail); one('para', para); put(P.rider); g.save(); turn(at('head'), tilt); put(P.head); g.restore(); put(P.grip); g.restore(); } g.restore(); };
};
