// ── ザンとモノリスの切り分け(合体技の場面で共通) ── 使う組: t02・d28 ほか、2体のいる組
// 使い方(ゴーレムの 39-beat-quest-combo-rig-golem.jsx と同じ形):
//   stage.make: (Q) => ({ ...beatQuestZanArt(Q, 組の中の番号, ['im']), ...beatQuestMonolArt(Q, 組の中の番号, ['im']), … }) / stage.tex: ['zan-im', 'monol-im', …]
//   draw の中: const { zan, zanEyes } = beatQuestZanKit(K), { monol } = beatQuestMonolKit(K);
// ザンの腕の形の例([肩, ひじ]。左右とも、外へ上げる向きが正): 下ろす [0, 0] / 横へ広げる [0.9, 0.5] / 頭の上 [1.7, 0.8] / 体の前で交わす [-0.5, -0.75]
const BEAT_QUEST_ZAN_RIG = Object.freeze({
  box: [76, 49, 871, 926], flip: 1023, shoulder: [326, 218], elbow: [234, 342], neck: [512, 312], hip: [512, 520], knee: [512, 722], eye: [446, 236],
  head: [366, 44, 440, 100, 512, 112, 584, 100, 658, 44, 646, 150, 624, 214, 598, 272, 560, 300, 512, 324, 464, 300, 426, 272, 400, 214, 378, 150],
  torso: [344, 178, 318, 194, 312, 224, 322, 242, 300, 249, 244, 249, 262, 270, 300, 302, 334, 336, 318, 384, 312, 440, 326, 474, 352, 487, 404, 502, 420, 508, 512, 582, 604, 508, 620, 502, 672, 487, 698, 474, 712, 440, 706, 384, 690, 336, 724, 302, 762, 270, 780, 249, 724, 249, 702, 242, 712, 224, 706, 194, 680, 178, 640, 214, 598, 262, 512, 300, 426, 262, 384, 214],
  thigh: [398, 506, 440, 500, 512, 578, 584, 500, 626, 506, 632, 600, 600, 712, 594, 742, 430, 742, 424, 712, 392, 600],
  shin: [430, 722, 594, 722, 586, 780, 552, 890, 590, 960, 545, 980, 480, 955, 436, 948, 484, 880, 440, 780],
  blade: [196, 312, 226, 308, 242, 326, 264, 354, 264, 378, 242, 402, 238, 500, 254, 596, 244, 640, 242, 666, 314, 700, 314, 712, 252, 736, 226, 728, 314, 854, 304, 864, 200, 836, 96, 722, 66, 600, 100, 470],
});
// 立ち絵の光をあてた絵を、切り分けの座標へ重ねる道具
const beatQuestRigCut = ({ team, make, skin }, at, skinName, box, side) => {
  const o = team[at].art, im = skin(o, skinName), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, nw = o.im.naturalWidth || o.im.width, q = box[2] / o.r[2], v = box[3] / o.r[3], dw = nw * q, dh = nw * ih / iw * v, z = Math.min(1, iw / nw / q), ix = box[0] - o.r[0] * q, iy = box[1] - o.r[1] * v;
  const tone = (a, b, c) => { try { const d = make(1, 1, (x) => x.drawImage(im, ix - a, iy - b, dw, dh)).getContext('2d').getImageData(0, 0, 1, 1).data; return d[3] > 200 ? [d[0], d[1], d[2]] : c; } catch (_) { return c; } };
  const cut = (pts, flip = 0) => { const p = pts.map((k, i) => (flip && !(i % 2) ? flip - k : k)), xs = p.filter((_, i) => !(i % 2)), ys = p.filter((_, i) => i % 2), a = Math.min(...xs) - 2, b = Math.min(...ys) - 2, w = Math.max(...xs) - a + 2, h = Math.max(...ys) - b + 2; return { b: [a, b, w, h], cv: make(w * z, h * z, (x) => { x.scale(z, z); x.translate(-a, -b); x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.clip(); x.drawImage(im, ix, iy, dw, dh); }) }; };
  return { tone, cut, side, width: side * z, height: side * z };
};
const beatQuestZanArt = (Q, at, skins) => Object.fromEntries(skins.map((k) => [`zan-${k}`, () => { const M = BEAT_QUEST_ZAN_RIG, c = beatQuestRigCut(Q, at, k, M.box, 1024), P = { tube: c.tone(262, 312, [58, 53, 104]), lit: c.tone(292, 218, [92, 98, 136]) }; for (const n of ['head', 'torso', 'thigh', 'shin']) P[n] = c.cut(M[n]); P.blade1 = c.cut(M.blade); P['blade-1'] = c.cut(M.blade, M.flip); return { width: c.width, height: c.height, P }; }]));
const beatQuestZanKit = (K) => {
  const { g, X, light } = K, M = BEAT_QUEST_ZAN_RIG, css = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join()})`;
  // L・R … 腕 [肩, ひじ, 手前に描く] / legs … [もも, すね] / head … 首のかたむき / eyes … 目の光(0〜1)
  const zan = (x, foot, h, { skin = 'im', L = [0, 0], R = [0, 0], legs = [0, 0], head = 0, nod = 0, rot = 0, mid = 0, sx = 1, sy = 1, flip = false, a = 1, eyes = 0, glow = 'gR' } = {}) => { const r = X.tex(`zan-${skin}`); if (!r || a <= 0) return; const P = r.P, z = h / M.box[3], put = (p) => g.drawImage(p.cv, ...p.b);
    g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot - h * mid); g.rotate(rot); g.translate(0, h * mid); g.scale((flip ? -1 : 1) * z * sx, z * sy); g.translate(-512, -975);
    const arm = (s, [sh = 0, el = 0]) => { const fl = (p) => (s < 0 ? [M.flip - p[0], p[1]] : p), A0 = fl(M.shoulder), E = fl(M.elbow); g.save(); g.translate(...A0); g.rotate(s * sh); g.translate(-A0[0], -A0[1]); g.lineCap = 'round'; for (const [c, w] of [['#17142a', 54], [css(P.tube), 46]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...A0); g.lineTo(...E); g.stroke(); } g.strokeStyle = css(P.lit); g.lineWidth = 14; g.beginPath(); g.moveTo(A0[0] - s * 12, A0[1] - 6); g.lineTo(E[0] - s * 4, E[1] - 22); g.stroke();
      g.translate(...E); g.rotate(s * el); g.translate(-E[0], -E[1]); g.fillStyle = '#121119'; g.beginPath(); g.arc(E[0], E[1], 27, 0, 7); g.fill(); put(P[`blade${s}`]); g.restore(); };
    if (!L[2]) arm(1, L); if (!R[2]) arm(-1, R); g.save(); g.translate(...M.hip); g.rotate(legs[0]); g.translate(-M.hip[0], -M.hip[1]); g.save(); g.translate(...M.knee); g.rotate(legs[1]); g.translate(-M.knee[0], -M.knee[1]); put(P.shin); g.restore(); put(P.thigh); g.restore(); put(P.torso);
    g.save(); g.translate(M.neck[0], M.neck[1] + nod * 20); g.rotate(head); g.translate(-M.neck[0], -M.neck[1]); put(P.head); if (eyes > 0) for (const s of [0, 1]) light(glow, s ? M.flip - M.eye[0] : M.eye[0], M.eye[1], 74, eyes, 0.7); g.restore(); if (L[2]) arm(1, L); if (R[2]) arm(-1, R); g.restore(); };
  // 目の場所(光の筋を引く時に使う)
  const zanEyes = (x, foot, h) => { const z = h / M.box[3]; return [-1, 1].map((s) => [x + s * 66 * z, foot - (975 - M.eye[1]) * z]); };
  return { zan, zanEyes };
};
// モノリス: 厚みのある石の板。割れ目の形は、いつも同じ
const BEAT_QUEST_MONOL_RIG = Object.freeze({ box: [209, 46, 606, 932],
  shards: [[205, 40, 520, 40, 470, 250, 205, 330], [520, 40, 820, 40, 820, 230, 640, 330, 470, 250], [205, 330, 470, 250, 500, 420, 390, 520, 205, 480], [470, 250, 640, 330, 620, 470, 500, 420], [640, 330, 820, 230, 820, 540, 700, 560, 620, 470], [205, 480, 390, 520, 420, 700, 205, 760], [390, 520, 500, 420, 620, 470, 580, 640, 420, 700], [620, 470, 700, 560, 820, 540, 820, 800, 660, 760, 580, 640], [205, 760, 420, 700, 500, 850, 440, 985, 205, 985], [420, 700, 580, 640, 660, 760, 500, 850], [500, 850, 660, 760, 820, 800, 820, 985, 440, 985]] });
const beatQuestMonolArt = (Q, at, skins) => Object.fromEntries(skins.map((k) => [`monol-${k}`, () => { const M = BEAT_QUEST_MONOL_RIG, c = beatQuestRigCut(Q, at, k, M.box, 1024), dark = c.tone(500, 600, [30, 36, 50]), edge = c.tone(560, 93, [200, 90, 140]); return { width: c.width * 2, height: c.height, P: { all: c.cut([205, 40, 820, 40, 820, 985, 205, 985]), shards: M.shards.map((p) => c.cut(p)), dark, edge } }; }]));
const beatQuestMonolKit = (K) => {
  const { g, X, light, rnd, cl } = K, M = BEAT_QUEST_MONOL_RIG, css = (c, k = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * k))).join()})`;
  // yaw … 横を向く(厚みが見える。正で右の横面)/ crack … ひび 0〜1 / burst … くだけて散る 0〜1(1→0 で元に集まる)/ lit … ひびの中の光 / edge … ふちの光
  const monol = (x, foot, h, { skin = 'im', rot = 0, yaw = 0, sx = 1, sy = 1, a = 1, crack = 0, burst = 0, lit = 0, edge = 0, glow = 'gR', far = 900 } = {}) => { const r = X.tex(`monol-${skin}`); if (!r || a <= 0) return; const P = r.P, z = h / M.box[3], c = Math.cos(yaw), d = Math.sin(yaw) * 150;
    g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot); g.rotate(rot); g.scale(z * sx, z * sy);
    if (burst > 0) { M.shards.forEach((p, i) => { const mx = p.filter((_, k) => !(k % 2)).reduce((q, v) => q + v, 0) / (p.length / 2) - 512, my = p.filter((_, k) => k % 2).reduce((q, v) => q + v, 0) / (p.length / 2) - 978, b = cl(burst * 1.25 - rnd(i * 3) * 0.25), s = P.shards[i]; g.save(); g.translate(mx + (mx * 1.6 + (rnd(i) - 0.5) * 300) / 460 * far * b, my + (my + 470) / 470 * far * 0.6 * b - Math.sin(b * Math.PI) * far * 0.25); g.rotate((rnd(i * 7) - 0.5) * 7 * b); g.translate(-mx - 512, -my - 978); g.drawImage(s.cv, ...s.b); g.restore(); }); g.restore(); return; }
    if (Math.abs(d) > 2) { const w = 299 * c, s = Math.sign(d); g.fillStyle = css(P.dark, 0.55); g.beginPath(); g.moveTo(s * w, -888); g.lineTo(s * w + d, -866); g.lineTo(s * w + d, -24); g.lineTo(s * w, -2); g.fill(); g.strokeStyle = css(P.edge, 0.7); g.lineWidth = 5; g.beginPath(); g.moveTo(s * w + d, -866); g.lineTo(s * w + d, -24); g.stroke(); }
    g.save(); g.scale(c, 1); g.translate(-512, -978); g.drawImage(P.all.cv, ...P.all.b); if (edge > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha *= edge; g.strokeStyle = css(P.edge, 1.3); g.lineWidth = 9; g.strokeRect(217, 92, 590, 876); }
    if (crack > 0) { g.globalCompositeOperation = 'source-over'; g.lineJoin = 'round'; M.shards.forEach((p, i) => { if (rnd(i * 5) > crack * 1.4) return; for (const [col, w] of lit > 0 ? [['#0b0610', 15], [`rgba(255,60,50,${lit})`, 10], [`rgba(255,225,200,${lit})`, 4]] : [['#06070c', 9], ['#8b93a8', 2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(Math.max(217, Math.min(807, p[k])), Math.max(92, Math.min(968, p[k + 1]))); g.closePath(); g.stroke(); } }); if (lit > 0) light(glow, 512, 440, 330, lit * 0.6); } g.restore(); g.restore(); };
  return { monol };
};
