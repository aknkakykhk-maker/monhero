// ── プラントの切り分けと、花の体を動かす道具(合体技の場面で共通) ── 使う組: d30・t12 ほか、プラント・オボロゲソウのいる組
// 3つの花・2枚の葉・根・胴に分ける。花のくきは切り抜かず、胴の中から花のうらまで毎回描くので、のばしても曲げても付け根が切れない。色は立ち絵の画素から取る(染めた子は、染めた色)
// 使い方:
//   stage.make: (Q) => ({ ...beatQuestBloomArt(Q, 'plant', 組の中の番号, ['im', 'gold']), … }) / stage.tex: ['plant-im', 'plant-gold', …](光の名前は LIT か stage.lit の物)
//   draw の中: const { bloom } = beatQuestBloomKit(K); bloom('plant', x, 足もと, 高さ, { skin: 'gold', T: [横, 縦, 回す, 大きさ], L: […], R: […], leaf: [左, 右], root: [左, 右], b: [胴の横のび, 縦のび] })
//   T … 上の花 / L・R … 左右の花(元の場所からのずれ。1024四方の長さ)。leaf・root は、どちらも上げる向きが正。返り値は花3つの場所(渡した x・足もとと同じ座標)
// lid … 花びらの下にかくれていた葉(うめる形・上のふち)/ fill … うめる色を取る所(左・右)/ vein … 葉のすじ
// 左だけ書いた物は、右を裏返し(1024 - x)で作る
const BEAT_QUEST_PLANT_RIG = Object.freeze({
  box: [51, 142, 922, 740], foot: 874,
  body: 'M512 550L494 551L478 559L468 567L470 590L456 600L446 612L430 634L425 642L405 659L390 681L380 705L374 730L376 750L384 772L391 785L410 805L440 821L465 832L512 839',
  leaf: 'M40 720V676L130 570L191 562L286 560L314 568L340 581L360 588L390 603L432 632L414 654L380 640L330 720Z', leafAt: [420, 643], stub: [404, 630, 452, 668, 17], fill: [[172, 604], [306, 616]], vein: 'M160 652Q238 604 330 594', lid: ['M166 579Q235 558 308 571L302 640L250 652L190 628Z', 'M166 579Q235 558 308 571'], leafTone: [306, 616],
  roots: [['M328 806V768H388L395 790L434 814L424 825L392 824L368 806Z', [408, 802], [400, 806]], ['M298 886V826H378L424 819L432 812L470 826L466 842L444 872L400 888Z', [446, 826], [440, 838]]],
  flowers: { T: { at: [512, 325], cut: 'M335 130H690V385H575C570 420 545 455 512 482C478 455 455 420 450 385H335Z' },
    L: { at: [223, 495], cut: 'M85 345H360L356 463C345 480 335 500 318 513C300 528 280 529 261 520C277 531 286 548 286 565C285 590 268 610 254 633C225 616 203 600 194 582C189 565 192 550 197 540C185 553 168 566 148 566C125 563 105 555 85 548Z' }, R: null },
  stem: { T: [[512, 590], [512, 520], [512, 440], 27, 26], L: [[486, 584], [388, 600], [345, 535], 25, 27] },
  tones: { near: [440, 584], far: [338, 548], lit: [372, 566], top: [505, 535], topFar: [512, 494] },
});
const BEAT_QUEST_BLOOM_RIGS = { plant: BEAT_QUEST_PLANT_RIG };
const beatQuestBloomFlip = (d) => { const p = new Path2D(); p.addPath(new Path2D(d), { a: -1, b: 0, c: 0, d: 1, e: 1024, f: 0 }); return p; };
const beatQuestBloomBake = ({ team, make, skin }, who, at, skinName) => {
  const M = BEAT_QUEST_BLOOM_RIGS[who], o = team[at].art, im = skin(o, skinName), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, nw = o.im.naturalWidth || o.im.width, q = M.box[2] / o.r[2], v = M.box[3] / o.r[3], dw = nw * q, dh = nw * ih / iw * v, z = Math.min(1, iw / nw / q), ix = M.box[0] - o.r[0] * q, iy = M.box[1] - o.r[1] * v;
  const lay = (x, a = 0, b = 0) => x.drawImage(im, ix + a, iy + b, dw, dh);
  const tone = ([a, b], c = [90, 160, 80]) => { try { const d = make(1, 1, (x) => lay(x, -a, -b)).getContext('2d').getImageData(0, 0, 1, 1).data; return d[3] > 200 ? [d[0], d[1], d[2]] : c; } catch (_) { return c; } };
  const part = (a, b, w, h, fn) => ({ b: [a, b, w, h], cv: make(w * z, h * z, (x) => { x.scale(z, z); x.translate(-a, -b); fn(x); }) });
  const path = (d, s) => (s < 0 ? beatQuestBloomFlip(d) : new Path2D(d)), flower = (n) => { const f = M.flowers[n]; return f ? { at: f.at, p: new Path2D(f.cut) } : { at: [1024 - M.flowers.L.at[0], M.flowers.L.at[1]], p: beatQuestBloomFlip(M.flowers.L.cut) }; };
  const F = {}; for (const n of ['T', 'L', 'R']) { const f = flower(n), [a, b] = f.at; F[n] = { at: f.at, ...part(a - 206, b - 206, 412, 412, (x) => { x.clip(f.p); lay(x); }) }; }
  const T = Object.fromEntries(Object.entries(M.tones).map(([k, p]) => [k, tone(p)]));
  // 葉: 花びらの下にかくれていた所は、左右の葉の色でうめて、すじをつなぐ
  const leaf = (s) => { const p = path(M.leaf, s), petal = flower(s < 0 ? 'R' : 'L').p, fx = (x) => (s < 0 ? 1024 - x : x), c = tone([fx(M.leafTone[0]), M.leafTone[1]]), own = make(1024 * z, 1024 * z, (x) => { x.scale(z, z); x.save(); x.clip(p); lay(x); x.restore(); x.globalCompositeOperation = 'destination-out'; x.fill(petal); x.lineWidth = 5; x.stroke(petal); });
    return { at: [fx(M.leafAt[0]), M.leafAt[1]], ...part(s < 0 ? 580 : 34, 550, 410, 250, (x) => { x.strokeStyle = `rgb(${c})`; x.lineWidth = M.stub[4]; x.lineCap = 'round'; x.beginPath(); x.moveTo(fx(M.stub[0]), M.stub[1]); x.lineTo(fx(M.stub[2]), M.stub[3]); x.stroke(); const lid = path(M.lid[0], s), d = tone([fx(M.leafTone[0]), M.leafTone[1]]); x.save(); x.clip(lid); const [l0, l1] = M.fill.map((q) => tone([fx(q[0]), q[1]])), q = x.createLinearGradient(fx(M.fill[0][0]), 0, fx(M.fill[1][0]), 0); q.addColorStop(0, `rgb(${l0})`); q.addColorStop(1, `rgb(${l1})`); x.fillStyle = q; x.fillRect(0, 0, 1024, 1024); if (M.vein) { x.strokeStyle = `rgb(${l0.map((v) => Math.round(v * 0.72))})`; x.lineWidth = 7; x.stroke(path(M.vein, s)); } x.restore(); x.strokeStyle = `rgb(${d.map((v) => Math.round(v * 0.55))})`; x.lineWidth = 3; x.stroke(path(M.lid[1], s)); x.drawImage(own, 0, 0, 1024, 1024); }) }; };
  const root = ([d, pv, tn], s) => { const p = path(d, s), fx = (x) => (s < 0 ? 1024 - x : x), c = tone([fx(tn[0]), tn[1]]); return { at: [fx(pv[0]), pv[1]], ...part(s < 0 ? 560 : 240, 760, 230, 200, (x) => { x.fillStyle = `rgb(${c})`; x.beginPath(); x.ellipse(fx(pv[0] + 4), pv[1] - 10, 20, 24, 0, 0, 7); x.fill(); x.clip(p); lay(x); }) }; };
  const body = part(330, 520, 364, 400, (x) => { const p = new Path2D(M.body); p.lineTo(512, 520); x.beginPath(); const c = new Path2D(); const h = `${M.body}V${M.body.slice(1).split('L')[0].split(' ')[1]}Z`; c.addPath(new Path2D(h)); c.addPath(beatQuestBloomFlip(h)); x.clip(c, 'nonzero'); lay(x); });
  return { width: 1024 * z, height: 1400 * z, rootC: tone(M.roots[1][2]), P: { F, T, body, leaf1: leaf(1), 'leaf-1': leaf(-1), root1: M.roots.map((r) => root(r, 1)), 'root-1': M.roots.map((r) => root(r, -1)) } };
};
const beatQuestBloomArt = (Q, who, at, skins) => Object.fromEntries(skins.map((k) => [`${who}-${k}`, () => beatQuestBloomBake(Q, who, at, k)]));
const beatQuestBloomKit = (K) => {
  const { g, X } = K, rgb = (c, k = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * k)))})`;
  // くき・根: 点の列に沿って、太さの変わる帯。ふち → 地の色(先へ向けて変わる)→ 明るいすじ
  const vine = (pts, w0, w1, near, far, { edge = 0.55, hi = 1.35, line = 3, shine = 0.24 } = {}) => { const n = pts.length - 1; if (n < 1) return; const nor = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), wd = (i) => (w0 + (w1 - w0) * i / n) / 2;
    const band = (e, k = 1, off = 0) => { g.beginPath(); for (let i = 0; i <= n; i++) { const w = wd(i) * k + e, o = wd(i) * off; g.lineTo(pts[i][0] + nor[i][0] * (w + o), pts[i][1] + nor[i][1] * (w + o)); } for (let i = n; i >= 0; i--) { const w = wd(i) * k + e, o = wd(i) * off; g.lineTo(pts[i][0] - nor[i][0] * (w - o), pts[i][1] - nor[i][1] * (w - o)); } g.closePath(); g.fill(); if (!off) { g.beginPath(); g.arc(...pts[n], wd(n) * k + e, 0, 7); g.fill(); } };
    const f = (a) => { const q = g.createLinearGradient(...pts[0], ...pts[n]); q.addColorStop(0, rgb(near, a)); q.addColorStop(1, rgb(far, a)); return q; }; g.fillStyle = f(edge); band(line / 2); g.fillStyle = f(1); band(0); if (shine) { g.fillStyle = f(hi); band(0, shine, -0.34); g.fillStyle = f(0.8); band(0, 0.2, 0.72); } };
  const curve = (a, b, c, d, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
  const bloom = (who, x, foot, h, { skin = 'im', T = [], L = [], R = [], leaf = [0, 0], root = [0, 0], b = [1, 1], rot = 0, sx = 1, sy = 1, a = 1, hop = 0, draw = true } = {}) => { const M = BEAT_QUEST_BLOOM_RIGS[who], c = X.tex(`${who}-${skin}`); if (!c || a <= 0) return null; const P = c.P, z = h / M.box[3], spots = {}, base = M.foot - 30;
    const bend = ([px, py]) => [512 + (px - 512) * b[0], base + (py - base) * b[1]], put = (p) => g.drawImage(p.cv, ...p.b); g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot); g.rotate(rot); g.scale(z * sx, z * sy); g.translate(-512, -M.foot - hop);
    if (draw) { g.save(); g.translate(512, base); g.scale(...b); g.translate(-512, -base); for (const s of [1, -1]) { const p = P[`leaf${s}`]; g.save(); g.translate(...p.at); g.rotate(s * leaf[s > 0 ? 0 : 1]); g.translate(-p.at[0], -p.at[1]); put(p); g.restore(); }
      for (const s of [1, -1]) P[`root${s}`].forEach((p, i) => { g.save(); g.translate(...p.at); g.rotate(s * root[s > 0 ? 0 : 1] * (i ? 1 : 0.7)); g.translate(-p.at[0], -p.at[1]); put(p); g.restore(); }); g.restore(); }
    const all = [['T', T], ['L', L], ['R', R]].map(([n, [dx = 0, dy = 0, ro = 0, k = 1]]) => { const s = n === 'R' ? -1 : 1, fl = (p) => (s < 0 ? [1024 - p[0], p[1]] : p), S = M.stem[n === 'R' ? 'L' : n], f = P.F[n], p0 = bend(fl(S[0])), sh = [p0[0] - fl(S[0])[0], p0[1] - fl(S[0])[1]], mv = (p, q) => [p[0] + sh[0] + dx * q, p[1] + sh[1] + dy * q], end = mv(f.at, 1); if (draw) { const t = n === 'T' ? [P.T.top, P.T.topFar] : [P.T.near, P.T.far]; vine(curve(p0, mv(fl(S[1]), 0.18), mv(fl(S[2]), 0.72), end), S[3], S[4], t[0], t[1], { hi: 1.25 }); } const u = (end[0] - 512) * z * sx, w = (end[1] - M.foot - hop) * z * sy; spots[n] = [x + u * Math.cos(rot) - w * Math.sin(rot), foot + u * Math.sin(rot) + w * Math.cos(rot)]; return [f, end, ro, k]; });
    if (draw) { g.save(); g.translate(512, base); g.scale(...b); g.translate(-512, -base); put(P.body); g.restore(); for (const [f, end, ro, k] of [all[1], all[2], all[0]]) { g.save(); g.translate(...end); g.rotate(ro); g.scale(k, k); g.translate(-f.at[0], -f.at[1]); put(f); g.restore(); } } g.restore(); return spots; };
  return { bloom, vine, curve, toneOf: (who, skin, k) => (X.tex(`${who}-${skin}`) || { P: { T: {} } }).P.T[k] || [120, 90, 60] };
};
