// 絵の画素を、だ円の中だけ、なめらかに寄せる(線も質感も元のまま)。spots … [中心x, 中心y, 半径x, 半径y, 動かす横, 縦](立ち絵の座標)
const beatQuestNudge = (cv, [bx, by, bw, bh], spots) => { const x = cv.getContext('2d'), w = cv.width, h = cv.height, kx = w / bw, ky = h / bh;
  for (const [cx, cy, rx, ry, dx, dy = 0] of spots) { const x0 = Math.max(0, Math.floor((cx - rx - bx) * kx)), x1 = Math.min(w, Math.ceil((cx + rx - bx) * kx)), y0 = Math.max(0, Math.floor((cy - ry - by) * ky)), y1 = Math.min(h, Math.ceil((cy + ry - by) * ky)), W = x1 - x0, H = y1 - y0; if (W < 2 || H < 2) continue;
    const A = x.getImageData(x0, y0, W, H), a = A.data, B = x.createImageData(W, H), b = B.data; b.set(a);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = ((i + x0) / kx + bx - cx) / rx, v = ((j + y0) / ky + by - cy) / ry, q = 1 - u * u - v * v; if (q <= 0) continue; const k = q * q, fx = Math.max(0, Math.min(W - 1.001, i - dx * kx * k)), fy = Math.max(0, Math.min(H - 1.001, j - dy * ky * k)), ix = fx | 0, iy = fy | 0, m = fx - ix, n = fy - iy, t = (j * W + i) * 4, p0 = (iy * W + ix) * 4, p2 = p0 + W * 4, w0 = a[p0 + 3] * (1 - m) * (1 - n), w1 = a[p0 + 7] * m * (1 - n), w2 = a[p2 + 3] * (1 - m) * n, w3 = a[p2 + 7] * m * n, z = w0 + w1 + w2 + w3;
      if (z > 0) for (let c = 0; c < 3; c++) b[t + c] = (a[p0 + c] * w0 + a[p0 + 4 + c] * w1 + a[p2 + c] * w2 + a[p2 + 4 + c] * w3) / z; b[t + 3] = z; }
    x.putImageData(B, x0, y0); } };
// ── 合体技の場面の体: 横を向く(正面だけの立ち絵を、斜め横向きに焼き直す。どの子でも使う) ──
// 立ち絵の線と色はそのままに、目・鼻・口・胸の毛だけを向く側へ寄せる。輪郭は動かさないので、切り分けの継ぎ目はずれない
// 使い方: const swap = beatQuestTurn(X, o, 種族, 光の名前, 呼び名, { head: { spots, paint }, body: { spots } }) → body(…, { swap }) に渡す
//   spots … [[まん中x, まん中y, 横の広さ, 縦の広さ, 横のずれ, 縦のずれ], …](1024四方の立ち絵の座標。ずれは横の広さの半分まで。それより大きいと絵が折れる)
//   paint … (x, pick) => … ずらす前に、口や目を描き足す。pick(横, 縦, 読めない時の色) … 立ち絵のその場所の色(染めた子にも合う)
// 焼くのは1度だけ。場面の stage に warm: (X, A) => [() => beatQuestTurn(…), …] を書くと、始まる前に焼いておける
const beatQuestTurn = (X, o, sp, skin, name, defs) => {
  const box = X.turned || (X.turned = new Map()), id = `${sp}:${skin}:${name}`; if (box.has(id)) return box.get(id);
  const out = {}; box.set(id, out); if (!o) return out;
  for (const p of X.rig(X.bare(o, sp), sp, skin)) { const d = defs[p.n]; if (!d || !p.cv) continue;
    const [bx, by, bw, bh] = p.b, cv = document.createElement('canvas'), w = cv.width = p.cv.width, h = cv.height = p.cv.height, x = cv.getContext('2d'), kx = w / bw, ky = h / bh;
    try { x.drawImage(p.cv, 0, 0);
      const src = x.getImageData(0, 0, w, h), s = src.data, pick = (u, v, c = 'rgb(70,40,35)') => { const i = (Math.round((v - by) * ky) * w + Math.round((u - bx) * kx)) * 4; return s[i + 3] > 200 ? `rgb(${s[i]},${s[i + 1]},${s[i + 2]})` : c; };
      if (d.paint) { x.save(); x.scale(kx, ky); x.translate(-bx, -by); d.paint(x, pick); x.restore(); }
      if (d.spots) beatQuestNudge(cv, p.b, d.spots);
      out[p.n] = cv; } catch (_) { /* 読めない時は、正面のまま */ } }
  return out;
};

// ── ライガーの横向き(d08・d10 で共通) ──
// beatQuestTigerFace(X, o, 光, 'side' 閉じた口 | 'growl' 小さくほえる | 'sulk' 目をとじてすます | 'roar' 大きくほえる)… 焼く(stage の warm に書く)
// beatQuestTigerKit(K).cat(o, x, 足もと, 高さ, { look, skin, flip, side, pose, … }) … 描く。flip: true で右を向く。look: null で正面 / side 0〜1 … 4つ足を横向きに開く分。pose の回す向きは、左を向いた絵で考える(前足を前へ = 正)
const beatQuestTigerFace = (X, o, skin, k) => {
  const poly = (x, c, L) => { x.fillStyle = c; x.beginPath(); for (let n = 0; n < L.length; n += 2) x.lineTo(L[n], L[n + 1]); x.closePath(); x.fill(); };
  // 口: 元の口の線の色と、牙。m … 開き
  const snarl = (m) => (x, c) => { const dark = c(503, 358), fur = c(500, 374), line = c(456, 395), w = c(500, 330), b = 402 + 28 * m; x.filter = 'blur(2px)'; poly(x, fur, [440, 384, 503, 378, 566, 384, 562, 404, 503, 402, 446, 404]); x.filter = 'none'; poly(x, line, [440, 392, 470, 381, 503, 378, 536, 381, 566, 392, 552, b, 503, b + 8, 454, b]); poly(x, dark, [449, 393, 473, 386, 503, 383, 533, 386, 557, 393, 546, b - 4, 503, b + 3, 460, b - 4]); for (const u of [468, 538]) poly(x, w, [u - 8, 388, u + 8, 386, u, 388 + 21 * m]); for (const u of [483, 523]) poly(x, w, [u - 6, b + 1, u + 6, b + 1, u, b - 13 * m]); };
  // 目をとじて、すました顔(「……ふん」)。目の所を毛の色でうめ、まぶたを額の色で下ろし、まゆの色で、とじた目の線を1本
  const sulk = (x, c) => { const line = c(430, 297); for (const s of [0, 1]) { x.save(); if (s) { x.translate(1005, 0); x.scale(-1, 1); } const fur = x.createLinearGradient(0, 306, 0, 334); fur.addColorStop(0, c(s ? 548 : 459, 318)); fur.addColorStop(1, c(s ? 1005 - 436 : 436, 340)); poly(x, fur, [414, 304, 430, 304, 455, 311, 458, 322, 456, 334, 419, 334]); const lid = x.createLinearGradient(0, 296, 0, 330); lid.addColorStop(0, c(s ? 535 : 470, 292)); lid.addColorStop(1, c(s ? 1005 - 388 : 388, 296)); poly(x, lid, [406, 299, 425, 299, 460, 308, 461, 317, 456, 322, 445, 327, 431, 326, 418, 319, 409, 311]); /* まぶた: まゆから目の線まで、額の毛の色で全部ふさぐ(白が残ると白目に見える) */ x.fillStyle = line; x.beginPath(); x.moveTo(413, 312); x.quadraticCurveTo(434, 336, 457, 322); x.quadraticCurveTo(434, 326, 418, 309); x.fill(); x.restore(); } };
  return beatQuestTurn(X, o, 'Tiger', skin, k, { head: { paint: { sulk, roar: snarl(1.1), growl: snarl(0.55) }[k], spots: [[505, 330, 245, 185, -100, 4], [408, 372, 135, 85, -30, 3]] }, body: { spots: [[505, 520, 215, 160, -80]] } });
};
const beatQuestTigerKit = (K) => ({ cat: (o, x, y, h, { look = 'side', skin = 'im', flip = true, side = 1, pose = {}, ...q } = {}) => {
  const add = (p = [], v) => [p[0] || 0, (p[1] || 0) + v[0] * side, (p[2] || 0) + (v[1] || 0) * side, (p[3] || 1) * (1 + (v[2] || 0) * side), p[4] || 1];
  K.body(o, 'Tiger', x, y, h, { flip, skin, swap: look ? beatQuestTigerFace(K.X, o, skin, look) : null, pose: { ...pose, body: add(pose.body, [14, 0, 0.1]), head: add(pose.head, [-34, 4]), fl: add(pose.fl, [-30]), fr: add(pose.fr, [-44]), bl: add(pose.bl, [96]), br: add(pose.br, [50]), tail: add(pose.tail, [18]), el: add(pose.el, [0, 0, -0.12]), er: add(pose.er, [-16]) }, ...q });
} });
