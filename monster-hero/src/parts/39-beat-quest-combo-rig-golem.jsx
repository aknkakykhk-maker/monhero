// ── ゴーレムの切り分け(合体技の場面で共通) ── 使う組: d03 ほか、ゴーレムのいる組
// 使い方:
//   stage.make: (Q) => ({ ...beatQuestGolemArt(Q, 組の中の番号, ['im', 'dusk']), … }) / stage.tex: ['golem-im', 'golem-dusk', 'gO', …](光の名前は LIT か stage.lit の物)
//   draw の中: const { golem, fistAt } = beatQuestGolemKit(K); golem(x, 足もと, 高さ, { skin: 'dusk', L: [肩, 肘], R: [肩, 肘] })
// 腕の形の例([肩, 肘]。左右とも、外へ上げる向きが正): 下ろす [0, 0] / 横へ [1.5, 0] / 真上 [2.45, 0.75] / 両手を頭の上で組む [2.9, 1.28] / 体の前へ打ち下ろす [-0.3, -0.55, 1, 1.2, 1] / 体の前で受ける [0.2, -1.25, 0.8, 1.1, 1]
// ゴーレムの切り分け: 1066四方の立ち絵の座標。左の腕だけ書き、右は x を裏返す(flip - x)。肩と肘のすきまは、奥に置いた暗い石で埋める
const BEAT_QUEST_GOLEM_RIG = Object.freeze({
  box: [135, 54, 796, 911], flip: 1066, shoulder: [262, 300], elbow: [275, 480], wrist: [232, 700],
  leg: [412, 505, 470, 520, 520, 575, 512, 600, 500, 700, 501, 900, 504, 942, 470, 962, 300, 952, 322, 880, 330, 865, 346, 700, 374, 668],
  torso: [346, 216, 440, 196, 626, 196, 714, 214, 738, 262, 777, 335, 774, 365, 736, 452, 692, 472, 678, 480, 670, 505, 626, 524, 614, 562, 587, 588, 478, 588, 446, 562, 434, 522, 390, 502, 376, 474, 325, 454, 288, 362, 288, 332, 330, 268],
  head: [446, 125, 448, 56, 610, 56, 624, 180, 630, 264, 600, 264, 564, 297, 498, 297, 462, 264, 428, 264],
  pad: [156, 330, 238, 222, 354, 216, 344, 266, 292, 332, 292, 362, 334, 458, 262, 464, 210, 458, 178, 362],
  fore: [206, 448, 262, 462, 348, 453, 342, 540, 347, 545, 324, 694, 318, 714, 160, 714, 158, 694, 144, 664, 190, 495],
  fist: [158, 690, 240, 694, 320, 690, 328, 772, 294, 802, 250, 827, 190, 836, 146, 814, 134, 784],
});
const beatQuestGolemBake = ({ team, make, skin }, at, skinName) => {
  const M = BEAT_QUEST_GOLEM_RIG, o = team[at].art, im = skin(o, skinName), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, nw = o.im.naturalWidth || o.im.width, q = M.box[2] / o.r[2], v = M.box[3] / o.r[3], dw = nw * q, dh = nw * ih / iw * v, z = Math.min(1, iw / nw / q), ix = M.box[0] - o.r[0] * q, iy = M.box[1] - o.r[1] * v;
  let tone = [190, 170, 145]; try { const d = make(1, 1, (x) => x.drawImage(im, ix - 430, iy - 380, dw, dh)).getContext('2d').getImageData(0, 0, 1, 1).data; if (d[3] > 200) tone = [d[0], d[1], d[2]]; } catch (_) { /* 読めない時は石の色 */ }
  const cut = (n, side) => { const p = M[n].map((k, i) => (side < 0 && !(i % 2) ? M.flip - k : k)), xs = p.filter((_, i) => !(i % 2)), ys = p.filter((_, i) => i % 2), a = Math.min(...xs) - 2, b = Math.min(...ys) - 2, w = Math.max(...xs) - a + 2, h = Math.max(...ys) - b + 2;
    const draw = (x) => { x.scale(z, z); x.translate(-a, -b); x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.clip(); x.drawImage(im, ix, iy, dw, dh); };
    // 焼けた鉄の色(こぶしほど白い)
    const hot = n === 'fore' || n === 'fist' ? make(w * z, h * z, (x) => { x.save(); draw(x); x.restore(); x.setTransform(z, 0, 0, z, -a * z, -b * z); x.globalCompositeOperation = 'source-atop'; const f = x.createLinearGradient(0, 470, 0, 830); f.addColorStop(0, '#ff4a1200'); f.addColorStop(0.35, '#ff5a18a0'); f.addColorStop(0.66, '#ff8a2ee0'); f.addColorStop(1, '#fff0b8f0'); x.fillStyle = f; x.fillRect(a, b, w, h); }) : null;
    return { cv: make(w * z, h * z, draw), hot, b: [a, b, w, h] }; };
  const P = { torso: cut('torso', 1), head: cut('head', 1), tone: tone.map((k) => Math.round(k * 0.42)).join() }; for (const n of ['leg', 'pad', 'fore', 'fist']) { P[`${n}1`] = cut(n, 1); P[`${n}-1`] = cut(n, -1); }
  return { width: 1066 * z, height: 1066 * z, P };
};
// 場面の stage.make へ入れる絵。at … 組の中のゴーレムの番号(0 から)/ skins … 使う光
const beatQuestGolemArt = (Q, at, skins) => Object.fromEntries(skins.map((k) => [`golem-${k}`, () => beatQuestGolemBake(Q, at, k)]));
const beatQuestGolemKit = (K) => {
  const { g, X, light } = K, GR = BEAT_QUEST_GOLEM_RIG;
  // ゴーレム。L・R … 腕 [肩, 肘, 腕の長さの見え方, こぶしの大きさ, 手前に描く]。part … 'back' は手前の腕の外、'front' は手前の腕だけ(間にもちをはさむ)/ both … 両手が焼ける / grip … { 1: (g) => 描く, '-1': … } こぶしに持つ物。原点がこぶしのまん中で、腕と一緒に回る(長さの単位は立ち絵の1066四方)。肩と肘は、上げる向きが正。crouch … 足をまげる / heat … こぶしが焼ける / nod … 頭
  const golem = (x, foot, h, { skin = 'dusk', L = [0, 0], R = [0, 0], crouch = 0, twist = 0, rot = 0, heat = 0, nod = 0, sx = 1, sy = 1, a = 1, part = '', both = false, glow = 'gO', grip = {} } = {}) => { const r = X.tex(`golem-${skin}`); if (!r || a <= 0) return; const P = r.P, z = h / GR.box[3], dy = crouch * 130, put = (p) => g.drawImage(p.cv, ...p.b); g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot); g.rotate(rot); g.scale(z * sx, z * sy); g.translate(-533, -962);
    const back0 = part !== 'front', front0 = part !== 'back'; if (back0) for (const s of [1, -1]) { g.save(); g.translate(533, 962); g.scale(1 + 0.12 * crouch, 1 - 0.29 * crouch); g.translate(-533, -962); put(P[`leg${s}`]); g.restore(); }
    const hub = (px, py, q) => { g.fillStyle = `rgb(${P.tone})`; g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(px + Math.cos(i * 0.9) * q, py + Math.sin(i * 0.9) * q); g.fill(); };
    const arm = (s, [sh = 0, el = 0, len = 1, big = 1, fr = 0]) => { const hotA = s < 0 || both ? heat : 0; const fl = (p) => (s < 0 ? [GR.flip - p[0], p[1]] : p), S0 = fl(GR.shoulder), E = fl(GR.elbow), F = fl(GR.wrist); g.save(); if (!fr) hub(S0[0] + s * 34, S0[1] + 22, 66); g.translate(...S0); g.rotate(s * sh); g.translate(-S0[0], -S0[1]); hub(E[0], E[1] - 26, 58); put(P[`pad${s}`]); g.translate(...E); g.rotate(s * el); g.scale(1, len); g.translate(-E[0], -E[1]); hub(E[0], E[1], 58); const f = P[`fore${s}`], k = P[`fist${s}`], one = (p) => { put(p); if (hotA > 0) { g.save(); g.globalAlpha *= Math.min(1, hotA); g.drawImage(p.hot, ...p.b); g.restore(); } }; one(f); g.translate(...F); g.scale(big, big / len); g.translate(-F[0], -F[1]); one(k); if (hotA > 0) light(glow, F[0] - s * 4, F[1] + 60, 210, hotA * 0.75); if (grip[s]) { g.save(); g.translate(F[0] - s * 4, F[1] + 80); grip[s](g); g.restore(); } g.restore(); };
    g.translate(0, dy); g.translate(533, 580); g.rotate(twist); g.translate(-533, -580); if (back0) { if (!L[4]) arm(1, L); if (!R[4]) arm(-1, R); g.fillStyle = `rgb(${P.tone})`; g.fillRect(450, 210, 166, 70); put(P.torso); g.save(); g.translate(533, 270 + nod * 26); g.rotate(-twist * 0.7); g.translate(-533, -270); put(P.head); g.restore(); } if (front0) { if (L[4]) arm(1, L); if (R[4]) arm(-1, R); } g.restore(); };
  // こぶしの場所(s 1 … 画面の左の腕 / -1 … 右)
  const fistAt = (x, foot, h, s, [sh, el, len = 1], crouch = 0) => { const v = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)], a = v([13, 180], sh), b = v([-50, 300 * len], sh + el), z = h / GR.box[3]; return [x + s * (262 + a[0] + b[0] - 533) * z, foot + (300 + a[1] + b[1] + crouch * 130 - 962) * z]; };
  return { golem, fistAt };
};
