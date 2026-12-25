// ── 合体技の場面で共通の、ハムの横を向いた顔と後ろ姿 ──
// beatQuestD10Face … side 閉じた口 / yell・grit 怒り / gasp おどろく(i 0 はライガー・1 はハム)。使う組: d04・d07・d09・d10
const beatQuestD10Face = (X, o, i, skin, k) => {
  const poly = (x, c, L) => { x.fillStyle = c; x.beginPath(); for (let n = 0; n < L.length; n += 2) x.lineTo(L[n], L[n + 1]); x.closePath(); x.fill(); }, oval = (x, c, a, b, p, q) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, p, q, 0, 0, 7); x.fill(); };
  // ハム: 前髪の色の太いまゆを内へ下げ、口は「への字」のまま開く(上がせまく、両はしが下がる)。上に歯
  const anger = (m) => (x, c) => { const hair = c(500, 350), fur = c(524, 400), pale = c(480, 470), dark = c(524, 450); for (const s of [1, -1]) { x.save(); if (s < 0) { x.translate(1049, 0); x.scale(-1, 1); } poly(x, fur, [440, 398, 502, 406, 502, 430, 440, 414]); poly(x, hair, [438, 396, 448, 391, 501, 418, 501, 431, 492, 430, 441, 407]); x.restore(); }
    x.filter = 'blur(1.5px)'; poly(x, pale, [498, 456, 551, 456, 551, 478, 498, 478]); x.filter = 'none'; const e = 474 + 14 * m, top = 457, p = new Path2D(`M${496 - 6 * m} ${e}Q${500 - 2 * m} ${top + 1} 524.5 ${top}Q${549 + 2 * m} ${top + 1} ${553 + 6 * m} ${e}Q524.5 ${e - 9} ${496 - 6 * m} ${e}Z`); x.fillStyle = dark; x.strokeStyle = dark; x.lineWidth = 4; x.lineJoin = 'round'; x.stroke(p); x.fill(p); x.save(); x.clip(p); x.fillStyle = pale; x.fillRect(480, top - 2, 90, 5 + 5 * m); if (m < 0.6) { x.fillRect(480, top, 90, 40); x.fillStyle = dark; x.fillRect(480, top + 10, 90, 2.5); for (const u of [508, 519, 530, 541]) x.fillRect(u - 1, top, 2.2, 40); } x.restore(); };
  // おどろく: 元の目の画素を上へのばし、口は小さい「お」。もう片方の目にも光を置く(社長 r1223-591。白い丸い目は描き足さない)
  const gasp = (x, c) => { const pale = c(480, 470), dark = c(524, 450); x.filter = 'blur(1.5px)'; poly(x, pale, [500, 459, 549, 459, 549, 476, 500, 476]); x.filter = 'none'; oval(x, dark, 524.5, 469.5, 5.5, 6.5); oval(x, '#fffdf8', 461.5, 435, 4.2, 4.8); };
  const wide = [[472, 418, 36, 30, 0, -12.2], [472, 449, 30, 14, 0, 3.4], [493, 418, 16, 18, 1, -9.5]], wideEyes = [...wide, ...wide.map(([a, b, p, q, u, v]) => [1049 - a, b, p, q, -u, v])];
  if (!i) return beatQuestTigerFace(X, o, skin, k);
  const paint = { yell: anger(1), grit: anger(0.4), gasp }[k];
  return beatQuestTurn(X, o, 'Ham', skin, k, { face: { paint: (x) => x.clearRect(0, 0, 1024, 1024) } /* まん中のつなぎの点が、横を向くと目の下に出る */, head: { paint, spots: [...(k === 'gasp' ? wideEyes : []), [524, 405, 120, 112, -48, 3], [478, 452, 72, 50, -15, 2]] }, body: { spots: [[524, 640, 128, 180, -46]] } });
};
// おどろいた時の体(社長 r1223-621): びくっと跳ねて、耳がぴんと立つ。その後は耳を立てたまま、小さくふるえる。ms … おどろいてからの時間 / up … 跳ねる高さ(体の高さに対して)/ k … おどろきの強さ 0〜1.2
const beatQuestHamStartle = (ms) => { if (ms < 0) return { up: 0, k: 0, pose: {} }; const c = (v) => Math.max(0, Math.min(1, v)), p = c(ms / 90), k = p * (1 + 0.25 * Math.sin(c(ms / 260) * Math.PI)), hop = Math.sin(c(ms / 240) * Math.PI), sh = 0.012 * Math.sin(ms / 17) * p;
  return { up: 0.085 * hop, k, pose: { el: [0.13 * k + sh, 0, -5 * k, 1 - 0.06 * k, 1 + 0.17 * k], er: [-0.13 * k + sh, 0, -5 * k, 1 - 0.06 * k, 1 + 0.17 * k], head: [0, 0, -7 * k], hl: [0.1 * hop], hr: [-0.1 * hop], fl: [0.16 * hop], fr: [-0.16 * hop] } }; };
// 後ろ姿のハム(大砲屁): 立ち絵のおなかと白い毛を、濃さを残したまま背中の毛の色へ替える。背の毛の房と、まるい尾を足す
const beatQuestD10Back = (X, o, skin) => {
  const box = X.turned || (X.turned = new Map()), id = `Ham:${skin}:back`; if (box.has(id)) return box.get(id);
  const out = {}; box.set(id, out); if (!o) return out;
  const parts = X.rig(X.bare(o, 'Ham'), 'Ham', skin), part = (n) => parts.find((p) => p.n === n), lum = (c) => c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15, gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const pick = (n, u, v, d) => { const p = part(n); try { const q = p.cv.getContext('2d').getImageData(Math.round((u - p.b[0]) * p.cv.width / p.b[2]), Math.round((v - p.b[1]) * p.cv.height / p.b[3]), 1, 1).data; return q[3] > 200 ? [q[0], q[1], q[2]] : d; } catch (_) { return d; } };
  const fur = pick('hl', 370, 780, [220, 139, 70]), low = pick('al', 420, 566, [176, 104, 72]), white = pick('body', 524, 640, [254, 243, 224]), rgb = (c, k = 1, a = 1) => `rgba(${c.map((q) => Math.round(Math.max(0, Math.min(255, q * k)))).join(',')},${a})`;
  for (const n of ['body', 'hl', 'hr', 'fl', 'fr']) { const p = part(n), w = p.cv.width, h = p.cv.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), kx = w / p.b[2], ky = h / p.b[3]; x.drawImage(p.cv, 0, 0);
    try { const D = x.getImageData(0, 0, w, h), d = D.data, lw = lum(white), foot = n[0] === 'f'; for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const c = [d[i], d[i + 1], d[i + 2]], v = (i / 4 / w | 0) / h; if (foot) { const l = lum(c), m = lum(low) * 0.62; if (l < m) { const q = Math.min(1, (m - l) / 26) * (v > 0.5 ? 1 : 0); for (let k = 0; k < 3; k++) d[i + k] = c[k] * (1 - q) + low[k] * 0.72 * q; } continue; }
      const a = gap(c, fur), b = gap(c, white), q = Math.max(0, Math.min(1, (a / (a + b + 1) - 0.27) * 6)), s = (lum(c) / lw) ** 1.6; for (let k = 0; k < 3; k++) d[i + k] = c[k] * (1 - q) + (fur[k] * (1 - 0.35 * v) + low[k] * 0.35 * v) * s * 1.03 * q; } x.putImageData(D, 0, 0); } catch (_) { /* 読めない時は、前向きの色のまま */ }
    if (n === 'body') { x.setTransform(kx, 0, 0, ky, -p.b[0] * kx, -p.b[1] * ky); x.globalCompositeOperation = 'source-atop'; // 背の毛の房: 立ち絵の胸の毛と同じ、下へとがる面を3段
      const tuft = (y, wd, n0, c0, c1) => { const f = x.createLinearGradient(0, y - 40, 0, y + 34); f.addColorStop(0, c0); f.addColorStop(1, c1); x.fillStyle = f; x.beginPath(); x.moveTo(524 - wd, y - 46); for (let i = 0; i <= n0; i++) { const u = 524 - wd + wd * 2 * i / n0; x.lineTo(u, y - 6 + 9 * Math.sin(i * 2.1)); if (i < n0) x.lineTo(u + wd / n0 * (0.9 + 0.3 * Math.sin(i * 3)), y + 24 + 10 * Math.sin(i * 1.7)); } x.lineTo(524 + wd, y - 46); x.fill(); };
      x.filter = 'blur(1px)'; tuft(712, 104, 6, rgb(fur, 1, 0), rgb(low, 1.02, 0.42)); tuft(632, 84, 5, rgb(fur, 1.05, 0), rgb(low, 1.05, 0.4)); tuft(560, 58, 4, rgb(fur, 1.08, 0), rgb(low, 1.08, 0.4)); x.filter = 'none';
      const sh = x.createRadialGradient(480, 600, 20, 524, 660, 190); sh.addColorStop(0, rgb([255, 226, 180], 1, 0.28)); sh.addColorStop(0.55, rgb(fur, 1, 0)); sh.addColorStop(1, rgb(low, 0.7, 0.5)); x.fillStyle = sh; x.fillRect(300, 440, 450, 460); }
    out[n] = cv; }
  // まるい尾: 立ち絵の白い毛の色。ふちは、毛先のぎざぎざ
  const z = 1.4, T = 150, tail = document.createElement('canvas'); tail.width = tail.height = T * z; { const x = tail.getContext('2d'); x.scale(z, z); x.translate(T / 2, T / 2); const ball = (r, n, c0, c1, dx, dy) => { const f = x.createLinearGradient(-r * 0.5, -r, r * 0.4, r); f.addColorStop(0, c0); f.addColorStop(1, c1); x.fillStyle = f; x.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * 6.283 - 1.2, w = 1 + 0.07 * Math.sin(i * 2.7); x.lineTo(dx + Math.cos(a) * r * 0.84, dy + Math.sin(a) * r * 0.84); x.quadraticCurveTo(dx + Math.cos(a + 0.2) * r * 1.04, dy + Math.sin(a + 0.2) * r * 1.04, dx + Math.cos(a + 0.42) * r * 1.08 * w, dy + Math.sin(a + 0.42) * r * 1.08 * w); } x.closePath(); x.fill(); };
    x.shadowColor = rgb(low, 0.45, 0.8); x.shadowBlur = 9; x.shadowOffsetY = 5; ball(62, 13, rgb(white, 0.96), rgb([232, 190, 146]), 0, 0); x.shadowColor = 'transparent'; ball(45, 11, rgb(white, 1.03), rgb(white, 0.93), -5, -8); ball(25, 9, '#ffffff', rgb(white), -9, -14); }
  out.tail = tail; return out;
};
// 雷を受けて黒こげの敵(目の場所は子によってちがうので、目は描き替えず、すすでかくす)
