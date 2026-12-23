// 気のオーラ。1) 体に沿って立つ鋭い炎を白い形で置く 2) その形の中だけに、上へ流れる虹を塗る 3) 内側へ白い芯 4) 稲妻と光の粒
const KI = {
  // 立っている炎 [根元x(中心から), 根元y, 長さ, 太さ, 傾き(+で外へ), 反り]。右側だけ書き、左は写して長さを変える(x=0 は1本)
  A: { stand: [[.02, .66, .62, .20, -.02], [.085, .70, .52, .19, .02], [.14, .80, .50, .19, .05], [.165, .90, .46, .18, .10], [.13, .945, .36, .17, .24], [.09, .95, .20, .13, .62]], shed: 9, core: .5, coreA: .9, edge: 1, flick: .15, rate: 1, foot: .17 },
  B: { stand: [[.015, .68, .58, .13, -.02], [.055, .67, .53, .12, 0], [.1, .73, .52, .13, .02], [.15, .82, .48, .13, .045], [.17, .92, .40, .12, .10], [.14, .945, .33, .12, .22], [.11, .95, .24, .11, .42], [.08, .955, .14, .09, .75]], shed: 8, core: .42, coreA: .85, edge: .85, flick: .24, rate: 1.4, foot: .16 },
};
const kiFlame = (w, h, core) => { // 先の鋭い、少し反った炎1本。ぼかしは使わず、細くした形を重ねて縁をやわらげる
  const c = riteCanvas(w, h), x = c.getContext('2d'), n = core ? 9 : 5;
  for (let i = 0; i < n; i += 1) { const k = 1 - i / n * (core ? .8 : .28), W = w * .46 * k, H = h * (.985 - (1 - k) * .3), cx = w / 2, by = h * .985; x.globalAlpha = core ? .2 : [.22, .4, .7, 1, 1][i]; x.fillStyle = '#fff';
    x.beginPath(); x.moveTo(cx + w * .34, by - H); x.bezierCurveTo(cx + w * .2, by - H * .84, cx - W * .25, by - H * .74, cx - W * .74, by - H * .46); x.bezierCurveTo(cx - W * 1.1, by - H * .24, cx - W * .7, by, cx, by); x.bezierCurveTo(cx + W * .7, by, cx + W * 1.12, by - H * .22, cx + W * .9, by - H * .42); x.bezierCurveTo(cx + W * .7, by - H * .58, cx + w * .24, by - H * .74, cx + w * .34, by - H); x.fill(); }
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000'); g.addColorStop(.6, '#000'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, w, h); return c; };
const KI_HUE = [[255, 40, 96], [255, 128, 24], [255, 226, 44], [52, 236, 112], [40, 176, 255], [142, 70, 255]];
// Ⅰ〜Ⅳを同じ形にする時の色(今の炎の絵の色)と、段階ごとの大きさ
const KI_TONE = { 1: [[20, 80, 255], [60, 160, 255], [120, 225, 255], [60, 160, 255], [30, 100, 255], [20, 60, 220]], 2: [[255, 150, 0], [255, 200, 20], [255, 240, 110], [255, 205, 30], [255, 165, 0], [240, 125, 0]], 3: [[0, 170, 60], [40, 220, 80], [170, 255, 130], [60, 225, 90], [0, 185, 70], [0, 145, 70]], 4: [[220, 10, 20], [255, 50, 30], [255, 160, 60], [255, 70, 30], [230, 20, 25], [180, 0, 30]] };
const KI_SIZE = [0, .74, .82, .88, .95, 1];
const kiBank = (hue = KI_HUE) => { const strip = riteCanvas(48, 192), x = strip.getContext('2d'), d = x.createImageData(48, 192); // 縦に一巡する虹。左右で少しずらして、帯に見せない
  for (let j = 0; j < 192; j += 1) for (let i = 0; i < 48; i += 1) { const u = ((j / 192 + .09 * Math.sin(i / 48 * RITE_TAU) + .05 * Math.sin(i / 48 * RITE_TAU * 2 + 1)) % 1 + 1) % 1 * 6, a = hue[u | 0], b = hue[((u | 0) + 1) % 6], f = u % 1, q = (j * 48 + i) * 4; for (let c = 0; c < 3; c += 1) d.data[q + c] = a[c] + (b[c] - a[c]) * f; d.data[q + 3] = 255; }
  x.putImageData(d, 0, 0); const glow = riteCanvas(64), g = glow.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.45, '#fffb'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return { strip, glow, flame: kiFlame(72, 240, false), core: kiFlame(56, 200, true) }; };
const kiDraw = (x, W, b, t, seed, q, crown, stage = 5) => { const Z = KI_SIZE[stage];
  const T = t * q.rate, put = (img, cx, by, w, h, rot, bend, a) => { x.globalAlpha = a; x.save(); x.translate(cx * W, by * W); x.rotate(rot); x.transform(bend < 0 ? -1 : 1, 0, 0, 1, 0, 0); x.drawImage(img, -w * W / 2, -h * W, w * W, h * W); x.restore(); };
  const flick = (i, s) => q.flick * (.6 * Math.sin(T / 74 + i * 2.4 + s * 1.1 + seed * 9) + .4 * Math.sin(T / 41 + i * 5.1 + s * 2.3));
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, W); x.setTransform(1, 0, 0, Z, 0, W * .95 * (1 - Z));
  const all = (img, kw, kh, a) => q.stand.forEach(([px, py, len, wid, lean], i) => { for (const s of [-1, 1]) { const f = flick(i, s) + .16 * (riteRnd(i * 2 + (s > 0 ? 1 : 0) + 4) - .55); put(img, .5 + s * px, py, wid * kw * (1 - f * .5), len * kh * (1 + f), s * (lean + .025 * Math.sin(T / 130 + i * 1.7 + s)) , s, a); } });
  // ちぎれて昇る炎の先
  const shed = (img, kw, kh, a) => { for (let i = 0; i < q.shed; i += 1) { const p = ((T / (520 + (i * 67) % 260) + i * .381 + seed) % 1 + 1) % 1, s = i % 2 ? 1 : -1, r = (i * .618 + Math.floor(T / (520 + (i * 67) % 260) + i * .381 + seed) * .37) % 1, px = .03 + .2 * r, y0 = .34 + .4 * r, y = y0 - .36 * p; put(img, .5 + s * px * (1 - .3 * p), y, .1 * kw * (1 - .55 * p), (.15 + .1 * Math.sin(p * Math.PI)) * kh, s * .05, s, a * Math.min(1, p * 5) * Math.pow(1 - p, .7)); } };
  x.globalAlpha = q.edge; x.drawImage(b.glow, W * (.5 - q.foot * 1.5), W * .895, W * q.foot * 3, W * .085); x.globalAlpha = .5; x.drawImage(b.glow, W * .26, W * .2, W * .48, W * .78); all(b.flame, 1, 1, q.edge); shed(b.flame, 1, 1, q.edge);
  // 虹は1回だけ塗る。下から上へ流れて移り変わる
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; { const H = W * .95, o = (T / 1500 % 1) * H; for (const y of [-o, H - o]) x.drawImage(b.strip, 0, y, W, H + 1); }
  // 内側の白い芯
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = q.coreA * .8; x.drawImage(b.glow, W * (.5 - q.foot), W * .91, W * q.foot * 2, W * .055); x.globalAlpha = .55; x.drawImage(b.glow, W * .3, W * .36, W * .4, W * .6); all(b.core, q.core, .8, q.coreA); shed(b.core, q.core * .8, .7, q.coreA * .8);
  // 稲妻: ときどき、体の横を短く走る
  { const slot = Math.floor(t / 620 + seed * 3), k = t / 620 + seed * 3 - slot; if (stage > 3 && riteRnd(slot + 3) > .38 && k < .27) { const s = riteRnd(slot + 9) > .5 ? 1 : -1; let px = .5 + s * (.19 + .06 * riteRnd(slot)), y = .86 - .2 * riteRnd(slot + 5); x.beginPath(); x.moveTo(px * W, y * W); for (let i = 0; i < 7; i += 1) { px += s * (riteRnd(slot * 7 + i) - .5) * .085; y -= .03 + .035 * riteRnd(slot * 5 + i); x.lineTo(px * W, y * W); if (i === 3) { x.lineTo((px + s * .05) * W, (y - .035) * W); x.moveTo(px * W, y * W); } } x.lineJoin = 'miter'; x.globalAlpha = 1 - k * 2.4; x.strokeStyle = '#9fe2ff'; x.lineWidth = W * .014; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = W * .006; x.stroke(); } }
  // 足もとから舞い上がる光の粒
  for (let i = 0; i < 14; i += 1) { const p = ((t / (900 + i * 83) + i * .37 + seed) % 1 + 1) % 1, s = i % 2 ? 1 : -1, px = .5 + s * (.12 + .2 * ((i * .618) % 1)) * (1 + .15 * Math.sin(p * 7 + i)), y = .95 - .85 * p * p - .05 * p, r = W * (.005 + .005 * ((i * .37) % 1)) * (1.2 - .6 * p); x.globalAlpha = Math.sin(Math.PI * Math.min(1, p * 1.1)); x.fillStyle = stage === 5 ? RITE_RAINBOW[i % 5] : SOUL_AURA_TINT[stage]; riteShard(x, px * W, y * W, r * 1.5, 1.9); x.fillStyle = '#fff'; riteShard(x, px * W, y * W, r * .8, 1.9); }
  if (crown) { const cw = W * .23, ch = cw * crown.height / crown.width; x.globalAlpha = 1; x.drawImage(crown, (W - cw) / 2, W * ((window.__kiCrown ?? .265) + .006 * Math.sin(t / 800)), cw, ch); }
  x.globalAlpha = 1;
};
