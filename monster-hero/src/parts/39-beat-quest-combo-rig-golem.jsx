// ── 合体技の場面の体: ゴーレム(ゴーレムの入る組で使い回す) ──
// 岩の継ぎ目で切り分ける。奥から: 前腕 → 上腕 → すね → もも → 胴 → 頭。前腕は上腕に、すねはももに付いて動く
// 使い方: 場面の stage に rigs: { Golem: BEAT_QUEST_GOLEM_RIG }。描く時は beatQuestGolemKit(K).golem(o, x, foot, h, 指定)。右は x を裏返す(1026 - x)
const BEAT_QUEST_GOLEM_RIG = (() => {
  const flip = (p) => p.map((v, i) => (i % 2 ? v : 1026 - v)), L = {
    fore: [185, 479, 200, 469, 238, 519, 320, 501, 331, 520, 304, 660, 314, 737, 286, 749, 282, 772, 240, 797, 178, 802, 138, 780, 130, 752, 154, 657, 139, 638],
    arm: [226, 214, 332, 213, 322, 231, 300, 264, 284, 292, 276, 318, 280, 324, 280, 346, 318, 431, 336, 438, 327, 466, 321, 502, 236, 520, 200, 472, 199, 420, 152, 317],
    shin: [364, 641, 376, 645, 452, 679, 456, 677, 480, 707, 482, 842, 474, 846, 482, 862, 485, 904, 464, 920, 404, 923, 300, 914, 290, 906, 310, 846, 326, 840, 317, 830, 334, 673],
    thigh: [396, 500, 420, 496, 520, 540, 492, 562, 478, 660, 475, 674, 455, 680, 361, 643],
  };
  return Object.freeze({ box: [132, 55, 763, 868], parts: [
    ['gl', L.fore, [262, 505], 'al'], ['gr', flip(L.fore), [764, 505], 'ar'], ['al', L.arm, [268, 306]], ['ar', flip(L.arm), [758, 306]],
    ['sl', L.shin, [408, 664], 'll'], ['sr', flip(L.shin), [618, 664], 'lr'], ['ll', L.thigh, [446, 530]], ['lr', flip(L.thigh), [580, 530]],
    ['body', [336, 205, 417, 190, 609, 190, 690, 205, 704, 231, 726, 264, 742, 292, 750, 318, 746, 324, 746, 346, 708, 431, 692, 438, 652, 452, 640, 484, 604, 500, 588, 540, 560, 562, 466, 562, 438, 540, 422, 500, 386, 484, 362, 452, 334, 438, 318, 431, 280, 346, 280, 324, 276, 318, 284, 292, 300, 264, 322, 231], [513, 540]],
    ['head', [430, 56, 596, 56, 606, 170, 612, 240, 584, 256, 556, 258, 546, 284, 480, 286, 472, 262, 436, 254, 410, 236, 420, 170], [513, 262]]] });
})();
const beatQuestGolemKit = (K) => {
  const { g, A, X, body } = K, keep = A.golemTone || (A.golemTone = new Map());
  // 岩の色5つ(ふち・明るい・ふつう・暗い・みぞ)。立ち絵の画素から取るので、染めた子でも合う
  const tones = (o, skin = 'im') => { if (!keep.has(skin)) { const list = X.rig(o, 'Golem', skin), at = (n, x, y, c) => { const p = list.find((q) => q.n === n); try { const d = p.cv.getContext('2d').getImageData(Math.round((x - p.b[0]) * p.cv.width / p.b[2]), Math.round((y - p.b[1]) * p.cv.height / p.b[3]), 1, 1).data; return d[3] > 200 ? [d[0], d[1], d[2]] : c; } catch (_) { return c; } }; const mid = at('body', 400, 360, [193, 172, 151]), hi = at('body', 420, 278, [229, 212, 194]), dark = at('al', 240, 400, [139, 122, 102]), s = (c, k = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * k))).join()})`; keep.set(skin, { rim: s(hi, 1.06), hi: s(hi, 0.95), mid: s(mid), low: s(mid, 0.86), dark: s(dark), deep: s(dark, 0.42) }); } return keep.get(skin); };
  const poly = (p, f, line, w) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = f; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } };
  // 肩: 胴の後ろに隠れていた岩の角を補う(腕を上げても、付け根がやせない)
  const pad = (o, skin, side) => { const c = tones(o, skin), f = (p) => (side > 0 ? p.map((v, i) => (i % 2 ? v : 1026 - v)) : p); poly(f([236, 216, 336, 212, 372, 262, 376, 340, 336, 420, 290, 428, 220, 400, 200, 300]), c.low, c.deep, 4); poly(f([246, 222, 334, 218, 364, 264, 366, 300, 240, 300]), c.mid); poly(f([240, 356, 366, 336, 332, 414, 290, 422]), c.dark); };
  // ゴーレム1体。arm … { al, gl, ar, gr } などの pose。hide で片腕を消せる(正面へつき出すこぶしを別に描く時)
  const golem = (o, x, foot, h, { skin = 'im', pose = {}, hold, ...q } = {}) => body(o, 'Golem', x, foot, h, { skin, pose, hold: { al: () => pad(o, skin, -1), ar: () => pad(o, skin, 1), ...hold }, ...q });
  // こちらへつき出したこぶし(正面)。(x,y) まん中・r 半分の幅。heat 0〜1 で、みぞが熱く光る
  const fist = (o, x, y, r, { skin = 'im', rot = 0, heat = 0, flip = false, a = 1 } = {}) => { if (!o || a <= 0) return; const c = tones(o, skin); g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(flip ? -r : r, r); const w = 0.022;
    poly([-1.04, -0.5, -0.86, -0.82, -0.3, -0.96, 0.4, -0.95, 0.92, -0.76, 1.08, -0.42, 1.1, 0.3, 0.86, 0.72, 0.2, 0.9, -0.56, 0.88, -0.98, 0.56], c.deep, c.deep, 0.05);
    if (heat > 0) { g.save(); g.globalAlpha *= heat; g.fillStyle = '#ff9a3c'; g.fillRect(-0.96, -0.62, 1.94, 1.3); g.restore(); }
    const X4 = [-1.0, -0.5, 0.02, 0.54, 1.03], T4 = [-0.76, -0.92, -0.91, -0.74], M4 = [-0.4, -0.5, -0.49, -0.38], B4 = [0.2, 0.26, 0.27, 0.2];
    for (let i = 0; i < 4; i++) { const l = X4[i] + 0.025, e = X4[i + 1] - 0.025, s = (i - 1.5) * 0.03; poly([l + 0.07 - s, T4[i] + (i < 1 ? 0.09 : 0.01), e - 0.05 - s, T4[i] + (i > 2 ? 0.1 : 0), e, M4[i], l, M4[i]], i < 2 ? c.hi : c.mid, c.rim, w); poly([l, M4[i] + 0.02, e, M4[i] + 0.02, e - 0.02, B4[i], l + 0.03, B4[i]], i < 2 ? c.mid : c.low, c.rim, w); poly([e - 0.12, M4[i] + 0.03, e, M4[i] + 0.03, e - 0.02, B4[i], e - 0.09, B4[i]], c.dark); poly([l + 0.03, B4[i] + 0.02, e - 0.02, B4[i] + 0.02, e - 0.08, B4[i] + 0.2, l + 0.1, B4[i] + 0.2], c.dark); }
    poly([0.2, 0.5, 0.98, 0.34, 0.8, 0.68, 0.24, 0.82], c.dark, c.deep, w); poly([-1.0, 0.24, -0.5, 0.12, 0.34, 0.3, 0.46, 0.5, 0.22, 0.74, -0.5, 0.8, -0.94, 0.54], c.mid, c.rim, w); poly([-1.0, 0.24, -0.5, 0.12, 0.34, 0.3, 0.1, 0.4, -0.5, 0.3, -0.92, 0.38], c.hi); poly([0.46, 0.5, 0.22, 0.74, 0.02, 0.62, 0.1, 0.4, 0.34, 0.3], c.low); poly([-0.94, 0.54, -0.5, 0.64, 0.02, 0.62, 0.22, 0.74, -0.5, 0.8], c.dark);
    g.restore(); };
  // 肩からこぶしへ、こちらに向かって太くなる前腕
  const reach = (o, x0, y0, r0, x1, y1, r1, { skin = 'im' } = {}) => { const c = tones(o, skin), an = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(an), ny = Math.cos(an), P = (u, v) => { const r = r0 + (r1 - r0) * u; return [x0 + (x1 - x0) * u + nx * v * r, y0 + (y1 - y0) * u + ny * v * r]; }, q = (l) => l.flatMap(([u, v]) => P(u, v)), w = r1 * 0.03; poly(q([[0, -0.9], [0.5, -0.86], [1, -0.8], [1, 0.8], [0.5, 0.9], [0, 0.9]]), c.dark, c.deep, w * 2); poly(q([[0, -0.86], [0.42, -0.84], [0.42, 0.2], [0, 0.3]]), c.low, c.rim, w); poly(q([[0.48, -0.86], [1, -0.78], [1, 0.3], [0.48, 0.24]]), c.mid, c.rim, w); };
  return { tones, golem, fist, reach, poly };
};
