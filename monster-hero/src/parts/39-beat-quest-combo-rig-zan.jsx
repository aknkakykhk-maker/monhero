// ── 合体技の体: ザン(ほかの組でも使う) ──
// 立ち絵(染めた色のまま)を、体・足・左右の大きなかま(ひじから先)に分ける。二の腕は、体の板のうしろに隠れているので、立ち絵の色を拾って描き足す。腕を組んで立つ姿は、切らない立ち絵をそのまま使う。顔は描き直さない
// 座標は 1024四方の立ち絵。左(画面の左)の腕だけ書き、右は x を裏返す(1023 - x)
//   beatQuestZanRig(X, art).draw(g, x, 足もと, 高さ, { arms: [[肩, ひじ], [肩, ひじ]](画面の左・右。どちらも、外へ上げる向きが正。ひじから先の長さは変えない), leg 足をふる, rot, sx, sy, flip, a, tone 'im'|'ink'(影) }) → { claw: [左の爪の先, 右の爪の先], head, eyes }
//   .eyes(g, x, 足もと, 高さ, 開き 0〜1, 濃さ) … 赤い目だけ(暗い石の奥など)
const BEAT_QUEST_ZAN_RIG = Object.freeze({
  box: [76, 49, 871, 926], flip: 1023, S: [326, 226], E: [233, 343], tip: [318, 860],
  low: [193, 330, 212, 304, 235, 309, 249, 327, 267, 345, 269, 366, 254, 386, 243, 430, 243, 495, 259, 591, 247, 626, 251, 657, 256, 679, 277, 697, 321, 698, 309, 725, 276, 740, 232, 727, 244, 746, 278, 806, 324, 860, 299, 868, 244, 855, 154, 786, 80, 678, 67, 603, 79, 528, 122, 420],
  bone: [[208, 330, 268, 362, 304, 298, 272, 269], [275, 250, 289, 217, 308, 198, 330, 184, 329, 208, 333, 232, 344, 246, 300, 252]],
  leg: [396, 494, 628, 494, 664, 560, 660, 700, 640, 800, 640, 985, 390, 985, 384, 800, 364, 700, 360, 560], hip: [512, 520],
  eye: [425, 204, 432, 206, 465, 260, 440, 254, 427, 233],
});
const beatQuestZanRig = (X, art) => {
  if (!art) return null; const R = BEAT_QUEST_ZAN_RIG, store = X.turned || (X.turned = new Map()), r = art.r, key = 'zan', q = R.box[2] / r[2], v = R.box[3] / r[3], nw = art.im.naturalWidth || art.im.width, nh = art.im.naturalHeight || art.im.height, Z = Math.min(1, 0.72);
  const make = (w, h, fn) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); fn(c.getContext('2d')); return c; }, poly = (x, L, f) => { x.beginPath(); for (let i = 0; i < L.length; i += 2) x.lineTo(f ? R.flip - L[i] : L[i], L[i + 1]); x.closePath(); };
  const parts = (tone) => { const id = `${key}:${tone}`; if (store.has(id)) return store.get(id); const im = X.skin(art, tone === 'ink' ? 'im' : tone), whole = (x) => { x.imageSmoothingQuality = 'high'; x.drawImage(im, R.box[0] - r[0] * q, R.box[1] - r[1] * v, nw * q, nh * v); }, ink = (x, w, h) => { if (tone !== 'ink') return; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(10,9,18,.94)'; x.fillRect(0, 0, w, h); };
    const piece = (b, fn) => { const [a, t, w, h] = b, cv = make(w * Z, h * Z, (x) => { x.scale(Z, Z); x.translate(-a, -t); fn(x); ink(x, w * Z, h * Z); }); return { cv, b }; };
    const P = { all: piece([60, 30, 904, 960], whole), leg: piece([350, 484, 324, 506], (x) => { poly(x, R.leg); x.clip(); whole(x); }), low: [0, 1].map((f) => piece(f ? [R.flip - 340, 296, 290, 580] : [50, 296, 290, 580], (x) => { poly(x, R.low, f); x.clip(); whole(x); })),
      body: piece([180, 30, 664, 520], (x) => { x.save(); x.beginPath(); x.rect(0, 0, 1024, 508); x.clip(); whole(x); x.restore(); x.globalCompositeOperation = 'destination-out'; for (const f of [0, 1]) { poly(x, R.low, f); x.lineWidth = 6; x.stroke(); x.fill(); for (const b of R.bone) { poly(x, b, f); x.lineWidth = 3; x.stroke(); x.fill(); } } }),
      eyes: piece([400, 190, 224, 90], (x) => { x.beginPath(); for (const f of [0, 1]) { for (let i = 0; i < R.eye.length; i += 2) { const u = f ? R.flip - R.eye[i] : R.eye[i]; i ? x.lineTo(u, R.eye[i + 1]) : x.moveTo(u, R.eye[i + 1]); } x.closePath(); } x.clip(); if (tone === 'ink') return; whole(x); }) };
    const pick = (a, b, c) => { try { const d = make(1, 1, (x) => { x.translate(-a, -b); whole(x); }).getContext('2d').getImageData(0, 0, 1, 1).data; return d[3] > 200 ? `rgb(${d[0]},${d[1]},${d[2]})` : c; } catch (_) { return c; } }; P.c = tone === 'ink' ? ['#0d0c16', '#0d0c16', '#0d0c16', '#0d0c16'] : [pick(300, 226, '#636a92'), pick(258, 320, '#35336a'), pick(236, 318, '#6d95dc'), pick(327, 226, '#121318')]; store.set(id, P); return P; };
  const rotAt = (p, o, a) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; };
  const draw = (g, x, foot, h, { arms = null, leg = 0, rot = 0, sx = 1, sy = 1, flip = false, a = 1, tone = 'im' } = {}) => { const P = parts(tone), z = h / R.box[3], put = (p) => g.drawImage(p.cv, ...p.b), A = arms || [[0, 0], [0, 0]]; const out = (p) => { const u = (p[0] - 511.5) * z * sx * (flip ? -1 : 1), w = (p[1] - 975) * z * sy; return [x + u * Math.cos(rot) - w * Math.sin(rot), foot + u * Math.sin(rot) + w * Math.cos(rot)]; }, claw = [];
    g.save(); g.globalAlpha *= a; g.translate(x, foot); g.rotate(rot); g.scale((flip ? -1 : 1) * z * sx, z * sy); g.translate(-511.5, -975); g.imageSmoothingQuality = 'high'; if (!arms && !leg) { put(P.all); g.restore(); return { claw: [out(R.tip), out([R.flip - R.tip[0], R.tip[1]])], head: out([512, 190]), eyes: out([512, 236]) }; }
    for (const f of [0, 1]) { const [up, el] = A[f], m = f ? -1 : 1, mx = (p) => (f ? [R.flip - p[0], p[1]] : p), S = mx(R.S), E0 = mx(R.E), E = rotAt(E0, S, up * m), an = Math.atan2(E[1] - S[1], E[0] - S[0]), len = Math.hypot(E[0] - S[0], E[1] - S[1]), tot = (up + el) * m;
      // 肩の黒い玉 → 二の腕(太いそで + 細い骨) → ひじから先
      g.save(); g.translate(E[0], E[1]); g.rotate(tot); g.translate(-E0[0], -E0[1]); put(P.low[f]); g.restore();
      g.fillStyle = P.c[3]; g.beginPath(); g.arc(S[0], S[1], 24, 0, 7); g.fill(); g.save(); g.translate(...S); g.rotate(an); const bone = (x0, x1, w0, w1, c, e) => { const k = g.createLinearGradient(0, -w0, 0, w0); k.addColorStop(0, f ? c : e); k.addColorStop(0.3, c); k.addColorStop(0.7, c); k.addColorStop(1, f ? e : c); g.fillStyle = k; g.strokeStyle = '#16152e'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x0, -w0); g.lineTo(x1, -w1); g.quadraticCurveTo(x1 + w1 * 0.6, 0, x1, w1); g.lineTo(x0, w0); g.quadraticCurveTo(x0 - w0 * 0.6, 0, x0, -w0); g.closePath(); g.fill(); g.stroke(); }; bone(len * 0.35, len - 3, 18, 19, P.c[1], P.c[2]); bone(10, len * 0.5, 27, 22, P.c[0], tone === 'ink' ? P.c[0] : '#aab4d8'); g.restore();
      claw[f] = out(rotAt([mx(R.tip)[0] - E0[0] + E[0], R.tip[1] - E0[1] + E[1]], E, tot)); }
    g.save(); g.translate(...R.hip); g.rotate(leg); g.translate(-R.hip[0], -R.hip[1]); put(P.leg); g.restore(); put(P.body); g.restore(); return { claw, head: out([512, 190]), eyes: out([512, 236]) }; };
  // 赤い目だけ。open … 上下に開く
  const eyes = (g, x, foot, h, open = 1, a = 1) => { if (open <= 0 || a <= 0) return; const P = parts('im'), z = h / R.box[3]; g.save(); g.globalAlpha *= a; g.translate(x, foot - (975 - 236) * z); g.scale(z, z * open); g.translate(-511.5, -236); g.drawImage(P.eyes.cv, ...P.eyes.b); g.restore(); };
  return { draw, eyes, parts };
};
