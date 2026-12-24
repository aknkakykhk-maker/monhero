// ── ピクシーの切り分け(合体技の場面で共通) ── 使う組: d12 ほか、ピクシーのいる組
// 使い方:
//   stage.make: (Q) => ({ ...beatQuestPixieArt(Q, 組の中の番号, ['im', 'show']), … }) / stage.tex: ['pixie-im', 'pixie-show', …](光の名前は LIT か stage.lit の物)
//   draw の中: const pixie = beatQuestPixieKit(K); pixie(x, 足もと, 高さ, { skin: 'show', L: [肩, しなり], R: [肩, しなり], wing: 0.3, ll: [もも, ひざ], lr: [もも, ひざ] })
// 角度は左右とも、外へ上げる向きが正。腕: 下ろす [0, 0] / 横へ [1.2, 0.1] / 真上 [2.5, 0.2] / 腰に手 [0.75, -1.5]。翼: たたむ -0.35 / 広げる 0.55(羽ばたきは flap 0〜1 で横に細くなる)
// 切る形は 1024四方の立ち絵の座標。左だけ書き、右は x を裏返す(flip - x)。腕の後ろに隠れた翼の根もと・肩・ももの付け根・尾の途中は、立ち絵の色で補う
const BEAT_QUEST_PIXIE_RIG = Object.freeze({
  box: [276.5, 139.6, 495.4, 831.2], flip: 1013,
  head: [398, 218, 402, 190, 418, 162, 448, 152, 470, 138, 506, 134, 545, 138, 566, 152, 600, 160, 614, 190, 616, 218, 610, 226, 610, 300, 592, 338, 564, 338, 552, 327, 528, 324, 506, 325, 484, 324, 462, 329, 448, 338, 424, 336, 404, 300, 404, 226],
  torso: [492, 322, 523, 322, 527, 335, 546, 342, 552, 356, 548, 390, 549, 420, 554, 442, 561, 462, 577, 500, 585, 531, 555, 539, 531, 549, 514, 558, 500, 557, 482, 548, 458, 538, 430, 531, 440, 500, 456, 462, 462, 442, 465, 420, 466, 390, 461, 356, 468, 342, 488, 335],
  wing: [412, 292, 376, 322, 344, 366, 302, 444, 284, 490, 272, 546, 300, 520, 340, 468, 352, 506, 388, 470, 402, 456, 430, 404, 400, 414, 396, 340],
  arm: [482, 336, 462, 343, 449, 368, 422, 434, 396, 478, 352, 542, 346, 576, 352, 594, 376, 596, 404, 586, 416, 556, 424, 522, 455, 464, 460, 436, 466, 412, 468, 386, 484, 362],
  thigh: [430, 520, 470, 528, 499, 545, 501, 557, 495, 600, 490, 660, 486, 712, 429, 712, 427, 660, 424, 600, 427, 540],
  shin: [429, 700, 486, 700, 482, 750, 482, 850, 488, 900, 494, 945, 490, 975, 450, 975, 428, 955, 420, 900, 414, 850, 416, 790, 424, 745],
  tail: [591, 662, 700, 694, 730, 704, 780, 784, 690, 760, 640, 728, 600, 716, 591, 704],
  // 補う色を取る所
  pick: { skin: [462, 620], wingRed: [408, 424], wingIn: [404, 442], tail: [625, 714], neck: [506, 329] },
});
const beatQuestPixieBake = ({ team, make, skin }, at, skinName) => {
  const M = BEAT_QUEST_PIXIE_RIG, o = team[at].art, im = skin(o, skinName), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, nw = o.im.naturalWidth || o.im.width, q = M.box[2] / o.r[2], v = M.box[3] / o.r[3], dw = nw * q, dh = nw * ih / iw * v, z = Math.min(1, iw / nw / q), ix = M.box[0] - o.r[0] * q, iy = M.box[1] - o.r[1] * v;
  const tone = ([a, b], c) => { try { const d = make(1, 1, (x) => x.drawImage(im, ix - a, iy - b, dw, dh)).getContext('2d').getImageData(0, 0, 1, 1).data; return d[3] > 200 ? `rgb(${d[0]},${d[1]},${d[2]})` : c; } catch (_) { return c; } };
  const T = { skin: tone(M.pick.skin, '#fdf0ec'), red: tone(M.pick.wingRed, '#c22c4c'), mem: tone(M.pick.wingIn, '#8a5a8c'), tail: tone(M.pick.tail, '#c8385a'), neck: tone(M.pick.neck, '#d89a92') };
  const cut = (n, side = 1, { pre = null, box = null } = {}) => { const p = M[n].map((k, i) => (side < 0 && !(i % 2) ? M.flip - k : k)), fx = (x) => (side < 0 ? M.flip - x : x), all = box ? box.map((k, i) => (i % 2 ? k : fx(k))) : p, xs = [...p, ...all].filter((_, i) => !(i % 2)), ys = [...p, ...all].filter((_, i) => i % 2), a = Math.min(...xs) - 3, b = Math.min(...ys) - 3, w = Math.max(...xs) - a + 3, h = Math.max(...ys) - b + 3;
    return { b: [a, b, w, h], cv: make(w * z, h * z, (x) => { x.scale(z, z); x.translate(-a, -b); if (pre) pre(x, fx); x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.clip(); x.drawImage(im, ix, iy, dw, dh); }) }; };
  const poly = (x, p, c) => { x.fillStyle = c; x.beginPath(); p.forEach(([a, b]) => x.lineTo(a, b)); x.fill(); }, line = (x, p, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(...p[0]); if (p.length === 3) x.quadraticCurveTo(...p[1], ...p[2]); else x.lineTo(...p[1]); x.stroke(); };
  const P = { T, head: cut('head'), torso: cut('torso', 1, { box: [470, 300], pre: (x) => { poly(x, [[495, 300], [519, 300], [521, 340], [493, 340]], T.neck); } }), tail: cut('tail', 1, { box: [500, 550], pre: (x) => { line(x, [[509, 556], [528, 640], [592, 690]], T.tail, 13); } }) };
  for (const s of [1, -1]) { P[`wing${s}`] = cut('wing', s, { box: [492, 470], pre: (x, fx) => { poly(x, [[398, 424], [486, 388], [488, 452], [440, 456], [404, 466]].map(([a, b]) => [fx(a), b]), T.mem); line(x, [[fx(392), 424], [fx(440), 420], [fx(486), 390]], T.red, 17); } }); P[`thigh${s}`] = cut('thigh', s); P[`shin${s}`] = cut('shin', s);
    // 腕は肩から手への向きを縦にそろえて焼く(描く時に輪切りにして曲げる)
    const fx = (x) => (s < 0 ? M.flip - x : x), S = [fx(470), 364], F = [fx(374), 574], dir = Math.atan2(F[1] - S[1], F[0] - S[0]) - Math.PI / 2, p = M.arm; P[`arm${s}`] = { S, dir, w: 120, top: 40, len: 300, z, cv: make(120 * z, 300 * z, (x) => { x.scale(z, z); x.translate(60, 40); x.rotate(-dir); x.translate(-S[0], -S[1]); x.fillStyle = T.skin; x.beginPath(); x.arc(S[0] + s * 1, S[1] + 2, 17, 0, 7); x.fill(); x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(fx(p[i]), p[i + 1]); x.closePath(); x.clip(); x.drawImage(im, ix, iy, dw, dh); }) }; }
  return { width: 1024 * z, height: 1024 * z, P };
};
const beatQuestPixieArt = (Q, at, skins) => Object.fromEntries(skins.map((k) => [`pixie-${k}`, () => beatQuestPixieBake(Q, at, k)]));
const beatQuestPixieKit = (K) => {
  const { g, X } = K, M = BEAT_QUEST_PIXIE_RIG;
  // front … 体の前へ出す腕(1 … 画面の左 / -1 … 右)/ mid … 回す中心の高さ(0 足もと・1 頭)/ kx … 腕の長さの見え方(こちらへ突き出す時に短く)
  return (x, foot, h, { skin = 'im', L = [0, 0], R = [0, 0], ll = [0, 0], lr = [0, 0], wing = 0, wingR = wing, flap = 0, tail = 0, nod = 0, tilt = 0, rot = 0, sx = 1, sy = 1, flip = false, a = 1, mid = 0, front = [] } = {}) => { const r = X.tex(`pixie-${skin}`); if (!r || a <= 0) return; const P = r.P, z = h / M.box[3], put = (p) => g.drawImage(p.cv, ...p.b), fx = (s, v) => (s < 0 ? M.flip - v : v);
    g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot - h * mid); g.rotate(rot); g.translate(0, h * mid); g.scale((flip ? -1 : 1) * z * sx, z * sy); g.translate(-506.5, -970.8);
    const turn = (px, py, ro, kx = 1, ky = 1) => { g.translate(px, py); g.rotate(ro); g.scale(kx, ky); g.translate(-px, -py); };
    g.save(); turn(590, 688, tail); put(P.tail); g.restore();
    for (const [s, w] of [[1, wing], [-1, wingR]]) { g.save(); turn(fx(s, 474), 404, s * w, 1 - 0.55 * flap, 1 + 0.08 * flap); put(P[`wing${s}`]); g.restore(); }
    const dot = (px, py, q) => { g.fillStyle = P.T.skin; g.beginPath(); g.arc(px, py, q, 0, 7); g.fill(); };
    for (const [s, [hip = 0, knee = 0, kl = 1]] of [[1, ll], [-1, lr]]) { g.save(); turn(fx(s, 466), 566, s * hip, 1, kl); dot(fx(s, 466), 566, 30); put(P[`thigh${s}`]); g.save(); turn(fx(s, 457), 706, s * knee); dot(fx(s, 457), 706, 22); put(P[`shin${s}`]); g.restore(); g.restore(); }
    const arm = (s, [ro = 0, curl = 0, kx = 1]) => { const p = P[`arm${s}`], n = a === 1 && Math.abs(curl) > 0.02 ? 10 : 1, d = (p.len - p.top) / n; g.save(); g.translate(...p.S); g.rotate(p.dir + s * ro); g.scale(1, kx); for (let i = 0; i < n; i++) { const y0 = i ? -4 : -p.top, sy0 = (i ? p.top + d * i - 4 : 0) * p.z, sh = Math.min(p.cv.height - sy0, (d - y0) * p.z); if (sh > 0) g.drawImage(p.cv, 0, sy0, p.cv.width, sh, -p.w / 2, y0, p.w, sh / p.z); g.translate(0, d); g.rotate(s * curl / n); } g.restore(); };
    if (!front.includes(1)) arm(1, L); if (!front.includes(-1)) arm(-1, R); put(P.torso); g.save(); turn(506, 326, tilt); g.translate(0, nod); put(P.head); g.restore(); if (front.includes(1)) arm(1, L); if (front.includes(-1)) arm(-1, R); g.restore(); };
};
