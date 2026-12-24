// ── ビートクエスト: 体験版の3体の持ち方(社長 r1223-638「3体の持ち方を作る」・r1223-637「持ち手がへんだね」) ──
// モッチー = 手で握る(腕を上げ、指が柄の手前へ回る)/ ライガー = 口でくわえる(下あごが開き、牙が柄の手前に来る)/ スエゾー = 舌で巻く(舌が柄を2周する)
// 元の絵は描き直さない・縮めない。足すのは小さい部品だけで、色はその子の絵(染めた時は染めた色)から取る
// 座標は、元の絵の画素のまま(絵の左が相手の側)。部品は用意の時に1度だけ焼き、毎コマは並べるだけ
const BEAT_QUEST_GRIP_KIDS = {
  // S 肩・H 手のひらの中心(元の絵の、腕を下げた形での場所)・arm 腕の形・torso 腕を抜いた後に元の絵へ戻す胴・rest 立っている時の腕の向き(度・0 = 相手の方・90 = 真下)
  Mocchi: {
    how: 'hand', box: [187, 52, 660, 903], iw: 1024, hw: 0.052, size: 1.0, S: [312, 412], H: [231, 640], rest: 48, foot: 953,
    arm: [[323, 383], [312, 391], [298, 409], [279, 439], [257, 472], [235, 508], [215, 548], [200, 590], [190, 632], [187, 662], [191, 682], [203, 693], [224, 695], [243, 690], [252, 681], [267, 679], [278, 668], [280.5, 654], [279.5, 610], [280.5, 560], [286, 512], [293, 468], [300, 434], [311, 408], [324, 388]],
    cut: 648, torso: [[326, 381], [325, 388], [312, 407], [301, 433], [294, 468], [287, 512], [281.3, 560], [280.3, 610], [281.3, 655], [284, 690], [290, 740], [430, 740], [430, 381]],
    c: { base: [235, 600], hi: [232, 556], lo: [290, 440], ln: [297, 398] },
  },
  // M くわえる所・open 下あごの開き・chin 口の線と、あごの下の線(x, 線の y, あごの y)
  Tiger: {
    how: 'mouth', box: [254, 150, 739, 747], iw: 1024, hw: 0.045, size: 0.9, M: [505, 412], open: 28, half: 68, below: 404, foot: 895, line: 393, chin: 434,
    c: { base: [505, 378], hi: [440, 372], lo: [505, 424], ln: [505, 390] },
  },
  // T 舌の付け根・C 柄に巻く所(立っている時)
  Suezo: {
    how: 'tongue', box: [282, 261, 596, 775], iw: 1159, hw: 0.05, size: 0.92, T: [578, 722], C: [188, 742], foot: 1034, wide: 74, thin: 46,
    c: { base: [540, 730], hi: [540, 730], lo: [470, 690], ln: [400, 660] },
  },
};
// 体から、上げる方の腕を抜く(まわりの線ごと消してから、胴だけを元の絵へ戻す)。pic(x) … 元の絵をもう1度描く
const beatQuestGripErase = (x, K, pic) => { x.save(); x.globalCompositeOperation = 'destination-out'; x.lineJoin = 'round'; x.lineWidth = 12; beatQuestGripLine(x, K.arm, true); x.fill(); x.stroke(); x.restore(); x.save(); beatQuestGripLine(x, K.torso, true); x.clip(); x.globalCompositeOperation = 'destination-over'; pic(x); x.restore(); }; // 足りない所だけを埋める(重ね直すと、切り口に薄い線が出る)
const beatQuestGripMix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
// 点の列を、なめらかな曲線で細かく取り直す
const beatQuestGripCurve = (P, n = 10) => { const R = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, u = t * t, v = u * t; R.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); } } R.push(P[P.length - 1]); return R; };
const beatQuestGripLine = (x, P, close) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (close) x.closePath(); };
// 丸い棒(指・舌)。P 中心の線・w(u) 太さ・C 色 { base, hi, lo, ln }・o.open = 根もとの側に線を引かない・o.crease 舌のまん中の筋
const beatQuestGripTube = (x, P0, w, C, o = {}) => {
  const P = beatQuestGripCurve(P0, 8), N = P.length, L = [], R = [], ang = []; for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, r = w(i / (N - 1)) / 2; ang.push(Math.atan2(b[1] - a[1], b[0] - a[0])); L.push([P[i][0] + nx * r, P[i][1] + ny * r]); R.push([P[i][0] - nx * r, P[i][1] - ny * r]); }
  const e = P[N - 1], er = w(1) / 2, ea = ang[N - 1], s = P[0], sr = w(0) / 2, sa = ang[0], path = (shut) => { x.beginPath(); L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.arc(e[0], e[1], er, ea + Math.PI / 2, ea - Math.PI / 2, true); for (let i = N - 1; i >= 0; i--) x.lineTo(R[i][0], R[i][1]); if (shut) { x.arc(s[0], s[1], sr, sa - Math.PI / 2, sa - Math.PI * 1.5, true); x.closePath(); } };
  x.save(); x.lineJoin = x.lineCap = 'round'; path(true); x.fillStyle = o.fill || C.base; x.fill(); x.save(); x.clip();
  const side = o.side || 1, S = side > 0 ? L : R, T = side > 0 ? R : L; x.strokeStyle = C.lo; x.lineWidth = w(0.5) * (o.shade || 0.42); beatQuestGripLine(x, S); x.stroke(); // かげ
  if (o.crease) { x.strokeStyle = C.lo; x.lineWidth = w(0.3) * 0.09; beatQuestGripLine(x, P.slice(0, Math.round(N * (o.crease === true ? 1 : o.crease)))); x.stroke(); }
  const hl = P.map((p, i) => [p[0] + (T[i][0] - p[0]) * 0.52, p[1] + (T[i][1] - p[1]) * 0.52]), h0 = Math.floor(N * (o.h0 || 0.18)), h1 = Math.ceil(N * (o.h1 || 0.8)); x.globalAlpha = o.ha || 0.85; x.strokeStyle = C.hi; x.lineWidth = w(0.5) * (o.hw || 0.2); beatQuestGripLine(x, hl.slice(h0, h1)); x.stroke(); x.restore();
  path(!o.open); x.strokeStyle = C.ln; x.lineWidth = o.lw || 3; x.stroke(); x.restore();
};
// 部品を1度だけ焼く。im 出す色の立ち絵・W 直した武器(beatQuestWieldStraight)・k 元の絵の1画素を何画素で焼くか
//   戻り値 { L: { 名前: { cv, x, y, w, h } }, K, F }。武器と一緒に回る部品(fist・coil)は、握る所を 0,0・先の方を右とした座標
const beatQuestGripParts = (im, sp, form, W, k) => {
  const K = BEAT_QUEST_GRIP_KIDS[sp], z = (im.naturalWidth || im.width) / K.iw, L = {}, S = W.k, T = W.thick * K.box[3]; // S … 直した武器の1画素の細かさ
  const lay = (n, x0, y0, w, h, f) => { L[n] = { cv: beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(-x0, -y0); f(x); }), x: x0, y: y0, w: Math.ceil(w * k) / k, h: Math.ceil(h * k) / k }; }, pic = (x) => x.drawImage(im, 0, 0, K.iw, K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width));
  const g = beatQuestWieldCv(4, 4), gx = g.getContext('2d', { willReadFrequently: true }), at = ([x, y]) => { gx.clearRect(0, 0, 4, 4); gx.drawImage(im, (x - 2) * z, (y - 2) * z, 4 * z, 4 * z, 0, 0, 1, 1); return [...gx.getImageData(0, 0, 1, 1).data].slice(0, 3); }, cb = at(K.c.base), ch = at(K.c.hi), cl = at(K.c.lo), cn = at(K.c.ln), wh = [255, 255, 255], bk = [40, 6, 20]; void S;
  if (K.how === 'hand') {
    const C = { base: beatQuestGripMix(cb, cb, 0), hi: beatQuestGripMix(ch, wh, 0.72), lo: beatQuestGripMix(cb, cl, 0.62), ln: beatQuestGripMix(cl, [96, 8, 34], 0.66) }, [bx, by] = K.box, R = 47;
    // 腕: 元の絵の腕をそのまま切り、手首から先だけを丸いこぶしへ替える
    lay('arm', bx - 6, 376, 150, 330, (x) => { x.save(); beatQuestGripLine(x, K.arm, true); x.clip(); x.beginPath(); x.rect(0, 0, 1024, K.cut); x.clip(); pic(x); beatQuestGripLine(x, K.arm, true); x.strokeStyle = C.ln; x.lineWidth = 5.2; x.lineJoin = 'round'; x.stroke(); x.restore(); x.globalCompositeOperation = 'destination-out'; const f = x.createLinearGradient(0, K.cut - 34, 0, K.cut - 2); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000'); x.fillStyle = f; x.beginPath(); x.rect(196, K.cut - 40, 78, 60); x.fill(); x.globalCompositeOperation = 'destination-over'; x.beginPath(); x.ellipse(K.H[0] + 2, K.H[1] + 4, R + 1, R - 2, 0, 0, 7); x.fillStyle = C.base; x.fill(); x.strokeStyle = C.ln; x.lineWidth = 5.2; x.globalCompositeOperation = 'destination-over'; x.stroke(); });
    // こぶし: 指3本が相手の側から柄の手前へ回り、指先が手のひらに着く。親指は上から重なる
    const fw = 31, len = T / 2 + 25;
    lay('fist', -66, -72, 132, 144, (x) => {
      for (const i of [-1, 0, 1]) { const u = i * fw - 3, q = i === 0 ? 4 : 0; beatQuestGripTube(x, [[u + 1, len + q - 6], [u, 6], [u - 1, -len + 13 - q]], (v) => fw + 3 - 3 * v, C, { side: -1, shade: 0.3, lw: 2.6, hw: 0.2, h0: 0.12, h1: 0.62 }); }
      beatQuestGripTube(x, [[fw * 1.34, -len + 9], [fw * 1.5, -len * 0.3], [fw * 1.52, len * 0.1], [fw * 1.38, len * 0.6]], (v) => 35 - 6 * v, C, { side: -1, shade: 0.26, lw: 2.6, hw: 0.2, h0: 0.2, h1: 0.7 });
    });
  } else if (K.how === 'mouth') {
    const mx = K.M[0], hw = K.half, need = K.open + Math.max(0, T - 30), v = (x) => Math.max(0, 1 - ((x - mx) / hw) ** 2), op = (x) => need * v(x) ** 0.8, C = { ln: beatQuestGripMix(at(K.c.ln), [84, 52, 22], 0.6), in: '#4a1220', tooth: '#fbfdff' }, top = (x) => K.line - 3 + 8 * Math.min(1, Math.abs(x - mx) / hw) ** 1.6, bot = (x) => top(x) + (need + 7) * v(x) ** 0.62, row = (f, d = 0) => { const R = []; for (let u = mx - hw + d; u <= mx + hw - d; u += 3) R.push([u, f(u)]); return R; };
    // 開いた口: 元の絵のあごを、縦の細い帯ごとに下げる。まん中ほど大きく開き、端は元のまま。元の口の線(茶色)より下だけを使う
    lay('jaw', mx - hw - 26, 376, hw * 2 + 52, 112, (x) => {
      const far = hw + 22, sh = (u) => need * Math.max(0, 1 - ((u - mx) / far) ** 2) ** 1.5; for (let u = mx - far; u < mx + far; u++) { const y0 = Math.abs(u - mx) < hw ? K.below : K.below + 2, d0 = Math.abs(u - mx) < hw ? bot(u) - 1 : y0, d1 = K.chin + 8 + sh(u); x.drawImage(im, u * z, y0 * z, 1.6 * z, (K.chin + 8 - y0) * z, u, d0, 1.6, d1 - d0); }
      beatQuestGripLine(x, [...row(top), ...row(bot).reverse()], true); x.fillStyle = C.in; x.fill(); x.save(); x.clip(); x.fillStyle = '#c4506a'; x.beginPath(); x.ellipse(mx, bot(mx) + 5, hw * 0.55, 15, 0, 0, 7); x.fill(); x.restore(); x.strokeStyle = C.ln; x.lineWidth = 3.4; x.lineJoin = x.lineCap = 'round'; beatQuestGripLine(x, row(bot)); x.stroke();
    });
    // 牙と上くちびる: 柄の手前
    lay('fang', mx - hw - 26, 376, hw * 2 + 52, 112, (x) => {
      x.lineJoin = x.lineCap = 'round'; const th = Math.max(25, T * 0.86), tooth = (u, w, y, h) => { x.beginPath(); x.moveTo(u - w, y); x.quadraticCurveTo(u - w * 0.72, y + h * 0.6, u, y + h); x.quadraticCurveTo(u + w * 0.72, y + h * 0.6, u + w, y); x.closePath(); x.fillStyle = C.tooth; x.fill(); x.strokeStyle = C.ln; x.lineWidth = 2.4; x.stroke(); };
      for (const s of [-1, 1]) { tooth(mx + s * hw * 0.44, 9.5, top(mx + hw * 0.44), th); const u = mx + s * hw * 0.66; tooth(u, 6.5, bot(u), -Math.min(19, th * 0.66)); }
      beatQuestGripTube(x, row(top, 1).filter((_, i) => i % 4 === 0), (q) => 2.4 + 3.4 * Math.sin(Math.PI * q), { base: C.ln, hi: C.ln, lo: C.ln, ln: C.ln }, { lw: 0.6 });
    });
  } else {
    const C = { base: beatQuestGripMix(cb, cb, 0), hi: beatQuestGripMix(ch, wh, 0.55), lo: beatQuestGripMix(cl, cl, 0), ln: beatQuestGripMix(cn, bk, 0.2) }, w = K.thin, r = T / 2 + 9, st = w * 0.92, two = beatQuestGripForm(sp, form).turns === 2, rows = two ? [-0.5, 0.5] : [-1, 0, 1]; L.C = C; L.st = two ? st * 0.5 : st; L.in = st * 0.4; L.r = r;
    lay('coilB', -90, -80, 190, 160, (x) => { for (const i of two ? [0] : [-0.5, 0.5]) beatQuestGripTube(x, [[(i - 0.42) * st, r - 4], [i * st, 0], [(i + 0.42) * st, -r + 4]], () => w * 0.86, { ...C, base: C.lo }, { shade: 0.2, ha: 0.01 }); });
    lay('coilF', -90, -80, 190, 160, (x) => { for (const i of rows) { const u = i * st, end = i === rows[rows.length - 1]; beatQuestGripTube(x, end ? [[u + st * 0.4, -r + 2], [u, 0], [u + 4, r + 4], [u + 26, r + 18]] : [[u + st * 0.4, -r], [u + st * 0.1, 0], [u - st * 0.3, r]], (v) => (end ? w - (w - 20) * v ** 1.6 : w), C, { side: 1, shade: 0.34, h0: 0.15, h1: 0.7 }); } });
  }
  // 握った所・巻いた所のすぐ外に、薄い影を武器へ落とす
  const on = L.fist || L.coilF; if (on) { const x = W.cv.getContext('2d'), m = beatQuestWieldCv(on.cv.width, on.cv.height, (y) => { y.drawImage(on.cv, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#1c0a14'; y.fillRect(0, 0, on.cv.width, on.cv.height); }); x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.13; for (const d of [2, 5, 8]) for (const e of [-1, 1]) x.drawImage(m, W.gx + (on.x + e * d) * k, W.gy + on.y * k); x.restore(); m.width = 1; }
  // 鞭: 振る時は、輪をほどいた縄を先へのばす(縄の色は鞭の絵から)
  if (form === 'whip') { const D = W.cv.getContext('2d').getImageData(0, 0, W.cv.width, W.cv.height).data, n = [0, 0, 0, 0]; for (let y = 0; y < W.cv.height; y += 2) for (let x = Math.round(W.cv.width * 0.5); x < W.cv.width; x += 2) { const i = (y * W.cv.width + x) * 4; if (D[i + 3] > 200) { n[3]++; for (let j = 0; j < 3; j++) n[j] += D[i + j]; } } const c = n.slice(0, 3).map((q) => q / (n[3] || 1)), hi = beatQuestGripMix(c, wh, 0.3), lo = beatQuestGripMix(c, [30, 14, 8], 0.62), cut = Math.min(W.cv.width, W.gx + Math.round(W.cv.width * 0.17)); L.len = (cut - W.gx) / k - 6;
    L.grip = { cv: beatQuestWieldCv(cut, W.cv.height, (x) => { x.drawImage(W.cv, 0, 0); x.globalCompositeOperation = 'destination-in'; x.fillRect(0, W.gy - T * k, cut, T * 2 * k); }), x: -W.gx / k, y: -W.gy / k, w: cut / k, h: W.cv.height / k };
    L.cord = { cv: beatQuestWieldCv(420 * k, 26 * k, (x) => { x.scale(k, k); x.fillStyle = lo; x.fillRect(0, 1, 420, 24); x.fillStyle = beatQuestGripMix(c, c, 0); x.fillRect(0, 4, 420, 18); x.lineCap = 'round'; for (let i = -1; i < 36; i++) { const u = i * 12; x.strokeStyle = lo; x.lineWidth = 2.2; x.beginPath(); x.moveTo(u, 4); x.quadraticCurveTo(u + 9, 8, u + 12, 13); x.moveTo(u + 6, 22); x.quadraticCurveTo(u + 10, 17, u + 18, 13); x.stroke(); x.strokeStyle = hi; x.lineWidth = 2; x.beginPath(); x.moveTo(u + 6, 7); x.lineTo(u + 11, 10); x.stroke(); } }) }; }
  L.wp = { cv: W.cv, x: -W.gx / k, y: -W.gy / k, w: W.cv.width / k, h: W.cv.height / k };
  g.width = 1; return L;
};
// 子ごと・武器ごとの、立っている時の持ち方の直し。wd 向き(0 = 相手の方・-90 = 真上)/ g 握る所 / len 長さ / sl 握る所のずらし。無い物は BEAT_QUEST_WIELD_FORMS のまま
const BEAT_QUEST_GRIP_FORMS = {
  Mocchi: { hammer: { wd: -86, g: 0.2, len: 0.46, swing: 'smash' }, sword: { wd: -78, g: 0.115, len: 0.55 } },
  Tiger: { sword: { wd: 7, g: 0.105, len: 0.56 }, spear: { wd: 9, g: 0.4, len: 0.86 } },
  Suezo: { whip: { wd: 96, g: 0.17, len: 0.37, turns: 2, C: [268, 800], swing: 'lash' }, staff: { wd: -84, g: 0.34, len: 0.76, C: [262, 768] } },
};
// ほどいた鞭の形(握る所を 0,0・先の方を右とした座標)。のびるほどまっすぐ、もどる時は波うつ
const beatQuestGripLash = (x0, o) => { const R = 560 * o.e, w = o.u < 1.06 ? 1 : 0.35, P = []; for (let i = 0; i <= 10; i++) { const v = i / 10; P.push([x0 + R * v, -Math.sin(v * 4.6 + (o.u - 0.9) * 9) * 74 * w * v * (1.1 - 0.4 * v)]); } return P; };
const beatQuestGripForm = (sp, form) => ({ ...BEAT_QUEST_WIELD_FORMS[form], ...((BEAT_QUEST_GRIP_FORMS[sp] || {})[form] || {}) });
// 1コマを描く。c … img・save・translate・rotate・scale・bend を持つ物(舞台の面か、下の beatQuestGripPen)・key(名前) 絵の鍵・o ポーズ { a 腕の向き, w 武器の向き, x・y 舌の先のずれ }・body() その子の体
const beatQuestGripDraw = (c, sp, L, key, o, body) => {
  const K = BEAT_QUEST_GRIP_KIDS[sp], rad = Math.PI / 180, fy = K.how === 'tongue' && o.w > 45 ? -1 : 1 /* 下げて持つ時は、舌が体の側から来るように巻く向きを返す */, put = (n) => { const p = L[n]; if (p) c.img(key(n), p.x, p.y, p.w, p.h); }, held = (G, back, front) => { c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); if (back) { c.save(); c.scale(1, fy); put(back); c.restore(); } if (o.sl) c.translate(o.sl, 0); if (o.e > 0.02 && L.cord) { c.cord(beatQuestGripLash(L.len, o)); put('grip'); } else put('wp'); c.restore(); return () => { c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(o.w * rad); c.scale(1, fy); if (front) put(front); c.restore(); }; };
  if (K.how === 'hand') {
    const g0 = Math.atan2(K.H[1] - K.S[1], K.H[0] - K.S[0]), l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]), a = Math.PI - o.a * rad, G = [K.S[0] + Math.cos(a) * l, K.S[1] + Math.sin(a) * l]; c.save(); c.translate(K.S[0], K.S[1]); c.rotate(a - g0); c.translate(-K.S[0], -K.S[1]); put('arm'); c.restore(); body(); held(G, '', 'fist')();
  } else if (K.how === 'mouth') { body(); put('jaw'); held(K.M, '', ''); put('fang'); }
  else {
    body(); const C0 = o.C || K.C, G = [C0[0] + (o.x || 0), C0[1] + (o.y || 0)], end = held(G, 'coilB', 'coilF'), C = Math.cos(o.w * rad), S = Math.sin(o.w * rad), at = ([x, y0]) => [x, y0 * fy], to = ([x, y]) => [G[0] - (x * C - y * S), G[1] + x * S + y * C], P = [K.T, [K.T[0] - 40, K.T[1] + 62], [K.T[0] - 150, K.T[1] + 118 + (o.y || 0) * 0.3], [(K.T[0] - 150 + G[0]) / 2 + 10, (fy < 0 ? G[1] + 34 : Math.max(K.T[1] + 90, G[1] + 74)) + (o.y || 0) * 0.1], to(at([-L.st + L.in * 0.4, -L.r - 30])), to(at([-L.st + L.in, -L.r + 4]))];
    c.tongue(P, K, L); end();
  }
};
// 1枚の絵へ描く時の筆(舞台の面と同じ口)
const beatQuestGripPen = (x, L) => ({ img: (n, a, b, w, h) => x.drawImage(L[n].cv, a, b, w, h), save: () => x.save(), restore: () => x.restore(), translate: (a, b) => x.translate(a, b), rotate: (r) => x.rotate(r), scale: (a, b) => x.scale(a, b), cord: () => {}, tongue: (P, K) => beatQuestGripTube(x, P, (v) => K.wide + (K.thin - K.wide) * Math.min(1, v * 1.25), L.C, { side: 1, shade: 0.34, lw: 4, open: true, crease: 0.62, h0: 0.1, h1: 0.9, hw: 0.16 }) });
// 武器の技の時の動き。u … 当たりが 1.06 の時刻(秒)。a 腕の向き・w 武器の向き・x・y 舌の先のずれ・sl くわえた武器の前後のすべり(どれも元の絵の画素か度)
const BEAT_QUEST_GRIP_MOVES = {
  hand: { smash: { a: [[0.62, 0], [0.92, -48], [1.0, -30, 'i'], [1.06, 52, 'l'], [1.16, 74, 'o'], [1.5, 70]], w: [[0.62, -90], [0.92, -98], [1.0, -90, 'i'], [1.06, 52, 'l'], [1.14, 84, 'o'], [1.5, 80]] }, swing: { a: [[0.62, 2], [0.92, -38], [1.06, 26, 'i'], [1.16, 46, 'o'], [1.5, 40]], w: [[0.62, -92], [0.92, -106], [1.0, -96, 'i'], [1.06, -30, 'l'], [1.16, 8, 'o'], [1.5, 0]] } },
  mouth: { swing: { w: [[0.62, -4], [0.92, -11], [1.06, 26, 'i'], [1.16, 40, 'o'], [1.5, 28]], sl: [[0.62, -14], [0.92, -26], [1.06, 26, 'i'], [1.5, 10]] }, thrust: { w: [[0.62, 2], [0.92, -2], [1.06, 3, 'i'], [1.5, 5]], sl: [[0.62, -60], [0.92, -110], [1.06, 60, 'i'], [1.18, 74, 'o'], [1.5, 40]] } },
  tongue: { swing: { x: [[0.62, 30], [0.92, 60], [1.06, -70, 'i'], [1.18, -96, 'o'], [1.5, -50]], y: [[0.62, -90], [0.92, -150], [1.06, -60, 'i'], [1.18, -10, 'o'], [1.5, -10]], w: [[0.62, -110], [0.92, -138], [1.06, -30, 'i'], [1.16, 8, 'o'], [1.5, -14]] }, lash: { x: [[0.62, -60], [0.92, -30], [1.06, -130, 'i'], [1.18, -150, 'o'], [1.5, -80]], y: [[0.62, -150], [0.92, -230], [1.06, -110, 'i'], [1.18, -70, 'o'], [1.5, -40]], w: [[0.62, -60], [0.92, -118], [1.0, -100, 'i'], [1.06, -12, 'l'], [1.16, 10, 'o'], [1.44, 14], [1.6, 60]], e: [[0.86, 0], [0.96, 0.32], [1.06, 1, 'i'], [1.3, 0.96], [1.46, 0, 'i']] }, cast: { x: [[0.62, 16], [0.92, 30], [1.06, -56, 'i'], [1.18, -66, 'o'], [1.5, -40]], y: [[0.62, -70], [0.92, -110], [1.06, -96, 'i'], [1.5, -70]], w: [[0.62, -94], [0.92, -106], [1.06, -46, 'i'], [1.18, -38, 'o'], [1.5, -48]] } },
};
const beatQuestGripPose = (sp, form, u) => { const K = BEAT_QUEST_GRIP_KIDS[sp], F = beatQuestGripForm(sp, form), M = BEAT_QUEST_GRIP_MOVES[K.how], m = u == null ? {} : M[F.swing] || M.swing, go = (n, v) => (m[n] ? beatQuestWieldTrack(u, [[0.36, v], ...m[n], [1.96, v]]) : v); return { a: go('a', K.rest || 0), w: go('w', F.wd), x: go('x', 0), y: go('y', 0), sl: go('sl', 0), e: m.e ? go('e', 0) : 0, u: u || 0, C: F.C }; };
// 立っている時の1枚。im 出す色の立ち絵。戻り値は beatQuestWieldBake と同じ形(場所と大きさは、立ち絵の中身の四角に対する割合)
const beatQuestGripBake = (im, sp, form, L, k) => {
  const K = BEAT_QUEST_GRIP_KIDS[sp], [bx, by, bw, bh] = K.box, pad = 0.4 * bh, w = bw + pad * 2, h = bh + pad * 2, cv = beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(pad - bx, pad - by); beatQuestGripDraw(beatQuestGripPen(x, L), sp, L, (n) => n, beatQuestGripPose(sp, form), () => { if (K.how !== 'hand') return; const b = beatQuestGripBody(im, sp, k); x.globalCompositeOperation = 'destination-out'; x.drawImage(b, 0, 0, K.iw, K.iw * b.height / b.width); x.globalCompositeOperation = 'source-over'; b.width = 1; }); });
  const D = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let a = cv.width, b = cv.height, r = 0, q = 0; for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (D[(y * cv.width + x) * 4 + 3] > 6) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > q) q = y; }
  const out = beatQuestWieldCv(r - a + 1, q - b + 1, (x) => x.drawImage(cv, -a, -b)); cv.width = 1; return { cv: out, x: (a / k - pad) / bw, y: (b / k - pad) / bh, w: out.width / k / bw, h: out.height / k / bh };
};
// 上げる腕を抜いた体(元の絵と同じ場所・大きさ)
const beatQuestGripBody = (im, sp, k) => { const K = BEAT_QUEST_GRIP_KIDS[sp], ih = K.iw * (im.naturalHeight || im.height) / (im.naturalWidth || im.width), pic = (x) => x.drawImage(im, 0, 0, K.iw, ih); return beatQuestWieldCv(K.iw * k, ih * k, (x) => { x.scale(k, k); pic(x); if (K.how === 'hand') beatQuestGripErase(x, K, pic); }); };
const BEAT_QUEST_GRIP_PAD = 0.18; // 選ぶ画面の1枚の、左右に足す空き(絵の幅に対する割合。上は2倍)。出す時に同じだけ大きくするので、体の大きさは変わらない
const BEAT_QUEST_GRIP = {
  has: (sp) => Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp),
  parts(im, wim, arm, k) { const K = BEAT_QUEST_GRIP_KIDS[arm.sp], W = beatQuestWieldStraight(wim, arm.form, K, K.box[3] * k, beatQuestGripForm(arm.sp, arm.form)); return beatQuestGripParts(im, arm.sp, arm.form, W, k); },
  onBody(cv, arm, wim, iw, ih, z, x0, y0) { // z 元の絵の1画素の大きさ・x0,y0 絵の左上
    const K = BEAT_QUEST_GRIP_KIDS[arm.sp], [bx, by, bw, bh] = K.box, art = beatQuestWieldCv(iw * z, ih * z, (x) => x.drawImage(cv, -x0, -y0)), L = this.parts(art, wim, arm, z), o = beatQuestGripBake(art, arm.sp, arm.form, L, z), p = Math.round(cv.width * BEAT_QUEST_GRIP_PAD), body = K.how === 'hand' ? beatQuestGripBody(art, arm.sp, z) : null;
    const out = beatQuestWieldCv(cv.width + p * 2, cv.height + p * 2, (x) => { x.translate(p, p * 2); x.drawImage(body || cv, body ? x0 : 0, body ? y0 : 0); x.drawImage(o.cv, x0 + (bx + o.x * bw) * z, y0 + (by + o.y * bh) * z, o.w * bw * z, o.h * bh * z); }); art.width = o.cv.width = 1; return out;
  },
  stage(f, stand, t, A, wim, iw, ih, list) { // list へ面の絵を足す。t.im は、腕を上げる子だけ腕を抜く
    const K = BEAT_QUEST_GRIP_KIDS[A.sp], [bx, by, bw, bh] = K.box, [l, a, r, b] = t.box, W = (r - l) * iw, H = (b - a) * ih, k = t.h / H, L = this.parts(stand, wim, A, k), o = beatQuestGripBake(stand, A.sp, A.form, L, k), n = K.how;
    if (n === 'hand') { const q = beatQuestGripBody(stand, A.sp, k), x = t.im.getContext('2d'); x.clearRect(0, 0, t.w, t.h); x.drawImage(q, -l * iw * k, -a * ih * k); q.width = 1; }
    const G = n === 'hand' ? K.S : n === 'mouth' ? K.M : K.T; f.arm = { sp: A.sp, form: A.form, grip: true, q: null, k: `${f.key}w`, x: (bx + o.x * bw - l * iw) / W, y: (by + o.y * bh - a * ih) / H, w: o.w * bw / W, h: o.h * bh / H, gx: (G[0] - l * iw) / W, gy: (G[1] - a * ih) / H }; list.push([f.arm.k, o.cv]);
    if (A.act) { if (L.C) L.tg = { cv: beatQuestWieldCv(460 * k, 84 * k, (x) => { x.scale(k, k); x.translate(0, 42); beatQuestGripTube(x, [[-40, 0], [200, 0], [500, 0]], () => 78, L.C, { side: 1, shade: 0.34, lw: 5, crease: true, h0: 0, h1: 1, hw: 0.16 }); }) }; const p = {}; for (const [m, v] of Object.entries(L)) if (v && v.cv) { p[m] = { x: v.x, y: v.y, w: v.w, h: v.h }; list.push([`${f.key}q${m}`, v.cv]); } f.arm.act = { L: { ...p, in: L.in, st: L.st, r: L.r, len: L.len }, ox: -l * iw / W, oy: -a * ih / H, sx: 1 / W, sy: 1 / H }; f.arm.live = (c, x, y, w, h) => { c.save(); c.translate(x + w / 2, y + h); const on = this.act(c, f, w, h); c.restore(); return on; }; }
  },
  act(c, f, w, h) {
    const A = f.arm, S = A.act, u = 1.06 + A.q / 1000; if (!S || A.q == null || u < 0.36 || u > 1.96) return false; const key = (n) => `${f.key}q${n}`;
    const pen = { img: (k, x, y, a, b) => c.img(k, x, y, a, b), save: () => c.save(), restore: () => c.restore(), translate: (x, y) => c.translate(x, y), rotate: (r) => c.rotate(r), scale: (x, y) => c.scale(x, y), cord: (P) => c.bend(key('cord'), P, P.map((_, i) => 21 * (1 - 0.72 * i / (P.length - 1))), P.map((_, i) => i / (P.length - 1))), tongue: (P, K) => { const Q = beatQuestGripCurve(P, 5), N = Q.length - 1; c.bend(key('tg'), Q, Q.map((_, i) => (K.wide + (K.thin - K.wide) * Math.min(1, i / N * 1.25)) * 84 / 74), Q.map((_, i) => i / N)); } };
    c.save(); c.translate(-w / 2 + S.ox * w, -h + S.oy * h); c.scale(S.sx * w, S.sy * h); beatQuestGripDraw(pen, A.sp, S.L, key, beatQuestGripPose(A.sp, A.form, u), () => { c.save(); c.translate(-S.ox / S.sx, -S.oy / S.sy); c.bare = true; c.img(f.key, 0, 0, 1 / S.sx, 1 / S.sy); c.bare = false; c.restore(); }); c.restore(); return true;
  },
};
