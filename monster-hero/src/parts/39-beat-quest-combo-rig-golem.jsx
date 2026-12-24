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
  const pick = (x, y, c) => { try { const d = make(1, 1, (q) => q.drawImage(im, ix - x, iy - y, dw, dh)).getContext('2d').getImageData(0, 0, 1, 1).data; return d[3] > 200 ? [d[0], d[1], d[2]] : c; } catch (_) { return c; } };
  const P = { torso: cut('torso', 1), head: cut('head', 1), tone: tone.map((k) => Math.round(k * 0.42)).join(), ramp: [pick(330, 536, [62, 50, 42]), pick(262, 425, [139, 121, 103]), pick(420, 380, [193, 172, 151]), pick(170, 600, [226, 206, 187]), pick(400, 284, [233, 215, 197])] }; for (const n of ['leg', 'pad', 'fore', 'fist']) { P[`${n}1`] = cut(n, 1); P[`${n}-1`] = cut(n, -1); }
  return { width: 1066 * z, height: 1066 * z, P };
};
// 場面の stage.make へ入れる絵。at … 組の中のゴーレムの番号(0 から)/ skins … 使う光
const beatQuestGolemArt = (Q, at, skins) => Object.fromEntries(skins.map((k) => [`golem-${k}`, () => beatQuestGolemBake(Q, at, k)]));
const beatQuestGolemKit = (K) => {
  const { g, X, light } = K, GR = BEAT_QUEST_GOLEM_RIG;
  // 角度の限り: 肩 -0.7〜2.5・ひじ -1.5〜1.3。これを超える動きは、体の傾き(rot・twist)で出す
  const limit = (sh, el) => { const a = Math.max(-0.7, Math.min(2.5, sh)); return [a, Math.max(-1.5, Math.min(1.3, el))]; };
  // ゴーレム。L・R … 腕 [肩, 肘, 腕の長さの見え方, こぶしの大きさ, 手前に描く]。part … 'back' は手前の腕の外、'front' は手前の腕だけ(間にもちをはさむ)/ both … 両手が焼ける / grip … { 1: (g) => 描く, '-1': … } こぶしに持つ物。原点がこぶしのまん中で、腕と一緒に回る(長さの単位は立ち絵の1066四方)。肩と肘は、上げる向きが正。crouch … 足をまげる / heat … こぶしが焼ける / nod … 頭を下げる / look … 頭を横へ(-1 左〜1 右)
  const golem = (x, foot, h, { skin = 'dusk', L = [0, 0], R = [0, 0], crouch = 0, twist = 0, rot = 0, heat = 0, nod = 0, look = 0, sx = 1, sy = 1, a = 1, part = '', both = false, glow = 'gO', grip = {} } = {}) => { const r = X.tex(`golem-${skin}`); if (!r || a <= 0) return; const P = r.P, z = h / GR.box[3], dy = crouch * 130, put = (p) => g.drawImage(p.cv, ...p.b); g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot); g.rotate(rot); g.scale(z * sx, z * sy); g.translate(-533, -962);
    const back0 = part !== 'front', front0 = part !== 'back'; if (back0) for (const s of [1, -1]) { g.save(); g.translate(533, 962); g.scale(1 + 0.12 * crouch, 1 - 0.29 * crouch); g.translate(-533, -962); put(P[`leg${s}`]); g.restore(); }
    // 腕の石: 面ごとに、いまの向きで光を計算して塗る(上と外が明るく、下と内が暗い)。左の腕の座標で書き、右は裏返す
    const RAMP = [[0, P.ramp[0]], [0.26, P.ramp[1]], [0.55, P.ramp[2]], [0.86, P.ramp[3]], [1, P.ramp[4]]], shade = (v) => { const q = Math.max(0, Math.min(1, v)); let i = 1; while (i < RAMP.length - 1 && q > RAMP[i][0]) i++; const [a0, c0] = RAMP[i - 1], [a1, c1] = RAMP[i], k = (q - a0) / (a1 - a0); return `rgb(${c0.map((c, n) => Math.round(c + (c1[n] - c) * k)).join()})`; };
    const lum = (an, tilt) => 0.55 + tilt * (-0.3 * Math.sin(an) - 0.3 * Math.cos(an)); // an … 面の向き(胴の座標)。外は左(-1, 0)
    const face = (pts, v) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = shade(v); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1.2; g.stroke(); };
    const rim = (pts, c, w, al) => { g.save(); g.globalAlpha *= al; g.strokeStyle = shade(c); g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); g.restore(); };
    // 多角の岩: まん中の面と、まわりの面。turn … この岩がいま回っている角度
    const boulder = (o, q, cx, cy, turn) => { const n = o.length / 2, at = (p, i) => [p[(i % n) * 2], p[(i % n) * 2 + 1]]; for (let i = 0; i < n; i++) { const a = at(o, i), b = at(o, i + 1); face([...a, ...b, ...at(q, i + 1), ...at(q, i)], lum(Math.atan2((a[1] + b[1]) / 2 - cy, (a[0] + b[0]) / 2 - cx) + turn, 1.05)); } face(q, 0.56); rim([...q, q[0], q[1]], 0.95, 2.4, 0.55); rim([...o, o[0], o[1]], 0.1, 2.8, 0.75); };
    // 光のふち: 立ち絵に付く光の線(stage の lit)と同じ向き・同じ色を、腕の石の外がわにも付ける。turn … この石の回った角度 / m … 裏返し
    const LT = X.lit && X.lit[skin], glint = (pts, turn, m) => { if (!LT || skin === 'im') return; const all = LT[4], q = Math.atan2(LT[3], LT[2]) - rot - twist, dx = Math.cos(q) * m, dy = Math.sin(q), n = pts.length / 2, cx = pts.reduce((t, v, i) => t + (i % 2 ? 0 : v), 0) / n, cy = pts.reduce((t, v, i) => t + (i % 2 ? v : 0), 0) / n, c = Math.cos(turn), k = Math.sin(turn), w = 4.2; g.fillStyle = LT[1]; for (let i = 0; i < n; i++) { const a = [pts[i * 2], pts[i * 2 + 1]], b = [pts[(i + 1) % n * 2], pts[(i + 1) % n * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; if (nx * ((a[0] + b[0]) / 2 - cx) + ny * ((a[1] + b[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; } const lit = all ? 1 : (nx * c - ny * k) * dx + (nx * k + ny * c) * dy; if (lit < 0.25) continue; const v = w * Math.min(1, lit * 1.3); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(b[0] - nx * v * 2, b[1] - ny * v * 2); g.lineTo(a[0] - nx * v * 2, a[1] - ny * v * 2); g.fill(); } };
    // 落ちる影: 上に重なる岩のふちに沿って、下の石を暗くする
    const cast = (x, y, q, al, area) => { const c = g.createRadialGradient(x, y, q * 0.6, x, y, q); c.addColorStop(0, `rgba(${P.tone},${al})`); c.addColorStop(1, `rgba(${P.tone},0)`); g.fillStyle = c; g.beginPath(); for (let i = 0; i < area.length; i += 2) g.lineTo(area[i], area[i + 1]); g.fill(); };
    const SH = [158, 330, 238, 222, 352, 216, 384, 292, 332, 404, 226, 424], SHq = [184, 354, 250, 228, 340, 226, 362, 290, 306, 374, 236, 380], EL = [204, 492, 236, 444, 330, 440, 356, 492, 316, 546, 246, 548], ELq = [222, 494, 254, 456, 322, 452, 336, 492, 292, 528, 256, 534];
    const arm = (s, [sh0 = 0, el0 = 0, len = 1, big = 1], upper, lower) => { const hotA = s < 0 || both ? heat : 0, [sh, el] = limit(sh0, el0), S0 = GR.shoulder, E = GR.elbow, F = GR.wrist, turnTo = (q, a) => { g.translate(...q); g.rotate(a); g.translate(-q[0], -q[1]); }; g.save(); if (s < 0) { g.translate(GR.flip, 0); g.scale(-1, 1); }
      const lift = Math.max(0, Math.min(1, (Math.abs(sh) - 0.15) / 0.9)), a2 = sh + el;
      if (upper) { g.save(); turnTo(S0, sh); { const v0 = 0.3 + 0.24 * lift, UP = [194, 300, 346, 300, 346, 500, 212, 500]; face([194, 300, 216, 300, 232, 500, 212, 500], lum(Math.PI + sh, 1)); face([212, 300, 318, 300, 316, 500, 232, 500], v0); face([318, 300, 346, 300, 344, 500, 316, 500], lum(sh, 1)); rim([212, 300, 232, 500], 0.95, 2.2, 0.5 * lift); rim([318, 300, 316, 500], 0.95, 2, 0.35 * lift); rim([194, 300, 212, 500], 0.1, 2.6, 0.6); rim([346, 300, 344, 500], 0.1, 2.6, 0.6); cast(S0[0], S0[1] + 10, 168, 0.8, UP); cast(E[0], E[1] + 14, 100, 0.6, UP); glint([194, 330, 346, 330, 346, 470, 212, 470], sh, s); } g.restore(); }
      const top = () => { if (upper) { g.save(); turnTo(S0, sh * 0.68); boulder(SH, SHq, 264, 306, sh * 0.68); glint(SH, sh * 0.68, s); g.restore(); } }; if (!lower) { top(); g.restore(); return; }
      g.save(); turnTo(S0, sh); turnTo(E, el); g.translate(0, E[1]); g.scale(1, len); g.translate(0, -E[1]);
      // 前腕: 外の細い面・表・内の面
      const FO = [212, 470, 196, 500, 150, 664, 176, 706, 272, 712, 318, 694, 343, 545, 340, 470]; face([...FO], 0.5); face([212, 470, 196, 500, 150, 664, 176, 706, 208, 500], lum(Math.PI + a2 + 0.2, 1)); face([208, 470, 208, 500, 176, 708, 272, 712, 300, 572, 262, 470], 0.56); face([262, 470, 300, 572, 272, 712, 318, 694, 343, 545, 340, 470], lum(a2, 1)); rim([208, 500, 176, 704], 0.95, 2.4, 0.6); rim([262, 500, 300, 572, 272, 708], 0.95, 2.4, 0.6); rim(FO, 0.1, 2.6, 0.7); cast(E[0], E[1] + 12, 104, 0.42, FO); glint([196, 500, 150, 664, 176, 706, 318, 694, 343, 545], a2, s);
      if (hotA > 0) { g.save(); g.globalAlpha *= Math.min(1, hotA); const f = g.createLinearGradient(0, 470, 0, 830); f.addColorStop(0, '#ff4a1200'); f.addColorStop(0.35, '#ff5a18a0'); f.addColorStop(0.66, '#ff8a2ee0'); g.fillStyle = f; g.beginPath(); for (let i = 0; i < FO.length; i += 2) g.lineTo(FO[i], FO[i + 1]); g.fill(); g.restore(); }
      g.save(); g.translate(...F); g.scale(big, big / len); g.translate(-F[0], -F[1]); { const k = P[`fist${s}`]; g.save(); if (s < 0) { g.translate(GR.flip, 0); g.scale(-1, 1); } put(k); if (hotA > 0) { g.save(); g.globalAlpha *= Math.min(1, hotA); g.drawImage(k.hot, ...k.b); g.restore(); } g.restore(); } if (hotA > 0) light(glow, F[0] - 4, F[1] + 60, 210, hotA * 0.75); if (grip[s]) { g.save(); if (s < 0) { g.translate(2 * (F[0] - 4), 0); g.scale(-1, 1); } g.translate(F[0] - 4, F[1] + 80); grip[s](g); g.restore(); } g.restore(); g.restore();
      // ひじの岩は、二の腕と前腕のまん中の向き。すきまを両方からかくす
      g.save(); turnTo(S0, sh); turnTo(E, el * 0.5); g.translate(E[0], E[1]); g.scale(1, Math.max(0.8, len)); g.translate(-E[0], -E[1]); boulder(EL, ELq, 278, 496, sh + el * 0.5); g.restore();
      // 肩の岩は、腕の7割だけ回る。いつも二の腕の付け根と胸のはしに重なる
      top(); g.restore(); };
    g.translate(0, dy); g.translate(533, 580); g.rotate(twist); g.translate(-533, -580); if (back0) { arm(1, L, true, !L[4]); arm(-1, R, true, !R[4]); g.fillStyle = `rgb(${P.tone})`; g.fillRect(450, 210, 166, 70); put(P.torso); g.save(); g.translate(533 + look * 30, 270 + nod * 26 + Math.abs(look) * 5); g.rotate(-twist * 0.7 + look * 0.19); g.translate(-533, -270); put(P.head); g.restore(); } if (front0) { if (L[4]) arm(1, L, false, true); if (R[4]) arm(-1, R, false, true); } g.restore(); };
  // こぶしの場所(s 1 … 画面の左の腕 / -1 … 右)
  const fistAt = (x, foot, h, s, [sh0, el0, len = 1], crouch = 0) => { const [sh, el] = limit(sh0, el0), v = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)], a = v([13, 180], sh), b = v([-50, 300 * len], sh + el), z = h / GR.box[3]; return [x + s * (262 + a[0] + b[0] - 533) * z, foot + (300 + a[1] + b[1] + crouch * 130 - 962) * z]; };
  return { golem, fistAt, limit };
};
