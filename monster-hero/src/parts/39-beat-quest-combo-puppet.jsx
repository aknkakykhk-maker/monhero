// ── 合体技の場面: 曲線で切り分けた体(羽・長い髪・耳のある子)の道具 ──
// 形は SVG の線で書く(1024四方の立ち絵の座標)。隠れていた所(腕の後ろの羽など)は、立ち絵の画素の色で先に塗ってから、見えている絵を重ねる。染めた子でも色が合う
// 部品 … { n 名前, at 付け根, up 親(親の動きに付いていく), d 切り出す形, box [x, y, 幅, 高さ], under(x, c) 先に塗る, cut 消す形, over(x, c) 後から塗る } / c.t(x, y, 予備, 明るさ) … その場所の色
//   beatQuestPuppetBake(S, art, 光の名前, 体の箱, 部品) → 焼いた部品の並び(場面の stage.make の中で呼ぶ)/ beatQuestPuppet(K) → 描く関数
const beatQuestPuppetTone = (S, lay) => { let data = null; return (x, y, d = '#cfd8ff', m = 1, a = 1) => { try { data = data || S.make(512, 512, (g) => { g.scale(0.5, 0.5); lay(g); }).getContext('2d', { willReadFrequently: true }).getImageData(0, 0, 512, 512).data; const i = ((y >> 1) * 512 + (x >> 1)) * 4; if (data[i + 3] < 150) return d; return `rgba(${[0, 1, 2].map((j) => Math.min(255, Math.round(data[i + j] * m))).join()},${a})`; } catch (_) { return d; } }; };
const beatQuestPuppetLay = (S, o, k, box) => { const im = S.skin(o, k), iw = o.im.naturalWidth || o.im.width, ih = o.im.naturalHeight || o.im.height, q = box[2] / o.r[2], v = box[3] / o.r[3]; return { z: Math.min(1, (im.width || iw) / iw / q), lay: (x) => x.drawImage(im, box[0] - o.r[0] * q, box[1] - o.r[1] * v, iw * q, ih * v) }; };
const beatQuestPuppetBake = (S, o, k, box, parts) => {
  const { lay, z } = beatQuestPuppetLay(S, o, k, box), c = { t: beatQuestPuppetTone(S, lay) };
  return { box, list: parts.map((p) => { const b = p.box; return { n: p.n, at: p.at, up: p.up, b, cv: S.make(b[2] * z, b[3] * z, (x) => { x.scale(z, z); x.translate(-b[0], -b[1]); x.lineJoin = 'round'; if (p.under) { x.save(); p.under(x, c); x.restore(); } x.save(); x.clip(new Path2D(p.d)); lay(x); x.restore(); if (p.cut) { x.save(); x.globalCompositeOperation = 'destination-out'; x.fill(new Path2D(p.cut)); x.restore(); } if (p.over) { x.save(); p.over(x, c); x.restore(); } }) }; }) };
};
// pose … { 名前: [回す, 横, 縦, 横のび, 縦のび] }(false で描かない)/ mid … 回す所の高さ(0 足もと〜1 頭)/ cx … まん中にする x / between … { 名前: その部品の直前に描く物 }
const beatQuestPuppet = (K) => (P, x, foot, h, { pose = {}, rot = 0, sx = 1, sy = 1, flip = false, a = 1, mid = 0, cx = 512, only = null } = {}) => {
  if (!P || !P.list || a <= 0.004) return; const { g } = K, r = P.box, z = h / r[3], by = new Map(P.list.map((p) => [p.n, p]));
  g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot - h * mid); g.rotate(rot); g.translate(0, h * mid); g.scale((flip ? -1 : 1) * z * sx, z * sy); g.translate(-cx, -(r[1] + r[3]));
  const put = (p) => { if (p.up) put(by.get(p.up)); const q = pose[p.n]; if (q) { const [ro = 0, dx = 0, dy = 0, kx = 1, ky = 1] = q; g.translate(p.at[0] + dx, p.at[1] + dy); g.rotate(ro); g.scale(kx, ky); g.translate(-p.at[0], -p.at[1]); } };
  for (const p of P.list) { if (pose[p.n] === false || (only && !only.includes(p.n))) continue; g.save(); put(p); g.drawImage(p.cv, ...p.b); g.restore(); } g.restore();
};
