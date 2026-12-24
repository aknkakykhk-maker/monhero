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
      for (const [cx, cy, rx, ry, dx, dy = 0] of d.spots || []) { const x0 = Math.max(0, Math.floor((cx - rx - bx) * kx)), x1 = Math.min(w, Math.ceil((cx + rx - bx) * kx)), y0 = Math.max(0, Math.floor((cy - ry - by) * ky)), y1 = Math.min(h, Math.ceil((cy + ry - by) * ky)), W = x1 - x0, H = y1 - y0; if (W < 2 || H < 2) continue;
        const A = x.getImageData(x0, y0, W, H), a = A.data, B = x.createImageData(W, H), b = B.data;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = ((i + x0) / kx + bx - cx) / rx, v = ((j + y0) / ky + by - cy) / ry, q = 1 - u * u - v * v, k = q > 0 ? q * q : 0, fx = Math.max(0, Math.min(W - 1.001, i - dx * kx * k)), fy = Math.max(0, Math.min(H - 1.001, j - dy * ky * k)), ix = fx | 0, iy = fy | 0, m = fx - ix, n = fy - iy, t = (j * W + i) * 4; let r = 0, g = 0, l = 0, z = 0;
          for (const [e, f] of [[0, (1 - m) * (1 - n)], [4, m * (1 - n)], [W * 4, (1 - m) * n], [W * 4 + 4, m * n]]) { const c = (iy * W + ix) * 4 + e, y = a[c + 3] * f; r += a[c] * y; g += a[c + 1] * y; l += a[c + 2] * y; z += y; }
          if (z > 0) { b[t] = r / z; b[t + 1] = g / z; b[t + 2] = l / z; b[t + 3] = z; } }
        x.putImageData(B, x0, y0); }
      out[p.n] = cv; } catch (_) { /* 読めない時は、正面のまま */ } }
  return out;
};
