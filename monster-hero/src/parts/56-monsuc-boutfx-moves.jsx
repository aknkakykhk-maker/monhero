// ===== モンサクの試合の新しい演出: 1技ずつ作り込んだ振り付けと絵 =====
// 社長 12/23「手を抜かないでほしい」: 技の名前とその子の体から、構え・当たり方・相手の飛び方・見せ場を1つずつ変える。色と大きさだけ違う同じ技にしない
//   k 攻め手の振り付け / rx 相手の振り付け / cam カメラ(x 寄り・d 見る所 0 攻め手〜1 相手・y 高さ)/ m 続けて当たる時刻 / p 絵 / len 当たりからの長さ / far その場から出す技。書き方は 56-monsuc-boutfx-show.jsx の「振り付け」
//   どれも当たり(ダメージの数字)が 0。違う所の1行は、頭の // に書く
const msxHs = msxFxRnd;
// ---- 立ち絵の腕をのばす ----
// その子の立ち絵から、相手の側の腕だけを切り出し(p = 輪郭)、肩(o)から先(t)へのばす。体のほうは腕を抜いた絵にするので、つなぎ目が出ない。絵は描き直さない
//   座標は、空きを切った立ち絵(相手=右向きに返した形)の左上から 0〜1 / e = 手の所(ここから先はのばさない。先からの割合)
const MSX_FX_LIMBS = {
  Ham: { p: [[0.625, 0.512], [0.7, 0.522], [0.8, 0.548], [0.9, 0.592], [0.99, 0.65], [1, 0.69], [0.975, 0.718], [0.9, 0.716], [0.845, 0.695], [0.79, 0.668], [0.735, 0.64], [0.68, 0.612], [0.635, 0.6]], o: [0.66, 0.556], t: [0.985, 0.688], e: 0.42 },
  Ghost: { p: [[0.60, 0.57], [0.69, 0.585], [0.74, 0.612], [0.80, 0.618], [0.87, 0.655], [0.88, 0.75], [0.81, 0.815], [0.715, 0.805], [0.65, 0.78], [0.622, 0.738], [0.612, 0.69], [0.612, 0.645]], o: [0.64, 0.615], t: [0.775, 0.755], e: 0.72, big: ['#fff3d2', '#e6cf96', '#b8934a'] },
  Illumine: { p: [[0.545, 0.36], [0.572, 0.352], [0.6, 0.43], [0.628, 0.505], [0.618, 0.535], [0.592, 0.53], [0.57, 0.49], [0.552, 0.43]], o: [0.558, 0.375], t: [0.612, 0.53], e: 0.3 },
};
// ほかの子の分は、なかまのファイルの頭で MSX_FX_LIMBS.Tiger = { … } のように足す
// 腕の絵(根もとが左・先が右の横長)と、腕を抜いた体の絵を作る。im = 空きを切った立ち絵(もとの左向き)
const msxFxCutLimb = (im, L) => {
  const W = im.width, H = im.height, pt = ([x, y]) => [(1 - x) * W, y * H], Q = L.p.map(pt), a = pt(L.o), b = pt(L.t), an = Math.atan2(b[1] - a[1], b[0] - a[0]), C = Math.cos(an), Z = Math.sin(an), R = Q.map(([x, y]) => [(x - a[0]) * C + (y - a[1]) * Z, -(x - a[0]) * Z + (y - a[1]) * C]), x0 = Math.min(...R.map((v) => v[0])), x1 = Math.max(...R.map((v) => v[0])), hh = Math.max(...R.map((v) => Math.abs(v[1]))) + 2, path = (x) => { x.beginPath(); Q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); };
  const only = msxFxCanvas(W, H, (x) => { x.filter = 'blur(1px)'; path(x); x.fill(); x.filter = 'none'; x.globalCompositeOperation = 'source-in'; x.drawImage(im, 0, 0); });
  // もとは左向きなので、軸を右へそろえると上下が逆になる。逆さにして戻す
  const arm = msxFxCanvas(Math.ceil(x1 - x0) + 2, Math.ceil(hh * 2), (x) => { x.translate(0, hh * 2); x.scale(1, -1); x.translate(-x0 + 1, hh); x.rotate(-an); x.translate(-a[0], -a[1]); x.drawImage(only, 0, 0); }), body = msxFxCanvas(W, H, (x) => { x.drawImage(im, 0, 0); x.globalCompositeOperation = 'destination-out'; x.filter = 'blur(1px)'; path(x); x.fill(); }); only.width = only.height = 1;
  // ふくらませる手は、その子の手と同じ形・色で大きく描き、小さいうちは立ち絵の手に重ねて替える
  const big = L.big ? msxFxRelief(msxFxCanvas(340, 260, (x) => { const g = x.createRadialGradient(170, 90, 10, 190, 130, 170); g.addColorStop(0, '#fffdf0'); g.addColorStop(0.55, L.big[0]); g.addColorStop(1, L.big[1]); x.lineJoin = x.lineCap = 'round'; const P = new Path2D('M4 104C30 96 48 92 66 78C80 34 126 10 176 12C214 8 252 18 270 40C304 44 324 70 318 98C336 116 336 146 316 162C318 192 294 214 264 214C244 240 196 250 156 240C108 238 78 212 68 180C48 166 28 160 4 156Z'); x.fillStyle = g; x.fill(P); x.strokeStyle = L.big[2]; x.lineWidth = 4.5; x.stroke(P); x.lineWidth = 4; for (const d of ['M270 40C250 48 238 58 232 74', 'M318 98C292 96 268 100 250 110', 'M316 162C292 156 268 156 250 160', 'M96 150C112 118 148 108 178 122C200 134 196 160 172 164C156 168 146 164 138 176']) x.stroke(new Path2D(d)); }), 'balloon') : null;
  return { arm, big, body, len: (x1 - x0) / H, back: -x0 / (x1 - x0), wid: hh * 2 / H, o: L.o, t: L.t, e: L.e };
};
// 腕を肩から to までのばして描く。hz = 手の大きさ(1 = もとのまま)/ sag = たるみ / u = のび具合(0 = 立ち絵のまま)
const msxLimb = (c, S, q, to, u, o = {}) => {
  const L = S.limb; if (!L) return null; const t = S.hit + q, s = S.pt(t, (L.o[0] - 0.5) * 2, 1 - L.o[1]), n = S.pt(t, (L.t[0] - 0.5) * 2, 1 - L.t[1]), e = [msxLp(n[0], to[0], u), msxLp(n[1], to[1], u)], hz = o.hz || 1, D0 = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1, len = L.len * S.ah * (1 - L.back), full = L.e * len * hz, D = o.mid ? Math.max(full * 1.04, D0 + full * 0.5) : D0, hand = o.mid ? full : Math.min(D * 0.8, full), wid = L.wid * S.ah, an = Math.atan2(e[1] - s[1], e[0] - s[0]), sag = (o.sag || 0) * S.ah, P = [], W2 = [], U = [], N = 9;
  const CA = Math.cos(an), SA = Math.sin(an), o0 = o.mid ? [e[0] + CA * (full * 0.5 - D), e[1] + SA * (full * 0.5 - D)] : s, at = (f) => [o0[0] + CA * D * f - SA * sag * Math.sin(Math.PI * f), o0[1] + SA * D * f + CA * sag * Math.sin(Math.PI * f)], bk = L.back * L.len * S.ah / D; P.push(at(-bk)); W2.push(wid); U.push(0);
  for (let i = 0; i <= N; i++) { const f = i / N * (1 - hand / D); P.push(at(f)); U.push(L.back + (1 - L.back) * (1 - L.e) * i / N); W2.push(wid * msxLp(1, o.thin || 1, Math.sin(Math.PI * i / N / 2)) * msxLp(1, hz, msxPr(i / N, 0.75, 0.25))); }
  for (let i = 1; i <= 5; i++) { P.push(at(1 - hand / D * (1 - i / 5))); U.push(L.back + (1 - L.back) * (1 - L.e + L.e * i / 5)); W2.push(wid * hz); }
  const a0 = o.a == null ? 1 : o.a, kb = L.kb ? msxPr(hz, 1.15, 0.5) : 0; c.tint = msxFxTint(o.tint);
  if (kb > 0) { // ふくらんだ手: 手だけ向き(o.an)を決めて置き、手首まで腕をつなぐ
    const w9 = L.wid * S.ah * hz, l9 = w9 * 1.31, na = o.an == null ? an : o.an, X = Math.cos(na), Y = Math.sin(na), wr = [e[0] - X * l9 * 0.46, e[1] - Y * l9 * 0.46]; c.bend(L.k, [s, [(s[0] + wr[0]) / 2, (s[1] + wr[1]) / 2 + 5], wr], [wid * 0.8, wid * 0.7, w9 * 0.2], [L.back, 0.42, 0.6], a0); c.a *= 1; msxPic(c, L.kb, e[0], e[1], w9, a0 * kb, na, 1, X < 0 ? -1 : 1); if (kb < 1) c.bend(L.k, P, W2, U, a0 * (1 - kb)); msxLimbOver(c, S, t, a0); c.tint = 0; return e;
  }
  c.bend(L.k, P, W2, U, a0); msxLimbOver(c, S, t, a0); c.tint = 0; return e;
};
// 腕の付け根の手前に来る、体の一部(肩の板など)を、体と同じ動きで重ねる。渡された時だけ(ビートクエストの28体の技。39-beat-quest-bout.jsx の BEAT_QUEST_BOUT_LIMBS)。L.over = { k 絵の名前, box [左, 上, 右, 下] 立ち絵の中の割合 }
const msxLimbOver = (c, S, t, a) => { const V = S.limb && S.limb.over, m = V && c.size(S.limb.k.slice(0, -1)); if (!m) return; const o = S.pose(t), h = S.ah, w = h * m.w / m.h, [x0, y0, x1, y1] = V.box; c.save(); c.a = a; c.translate(S.ax + (o.x || 0), S.G + (o.y || 0)); if (o.spin) { c.translate(0, -h / 2); c.rotate(o.spin); c.translate(0, h / 2); } if (o.r) c.rotate(o.r); c.scale((S.d > 0 ? -1 : 1) * (o.sx || 1), o.sy || 1); c.img(V.k, (x0 - 0.5) * w, (y0 - 1) * h, (x1 - x0) * w, (y1 - y0) * h); c.restore(); };
// ---- 立ち絵を四角で切り分け、付け根で回して描く(脚を上げる・首をふる。ワザオくんの pixie.js から)----
// P = [{ r: [左, 上, 右, 下], j: [付け根の x, y], an 角度, sx, sy }…](座標は MSX_FX_LIMBS と同じ、右向きの 0〜1)。o = S.pose(…) の値。使う間は k の a0 で元の体を消す。MSX_FX_LIMBS にその子の腕が要る
const msxRig = (c, S, o, P, a = 1, tint = '') => { const k = S.limb && S.limb.k.slice(0, -1), m = k && c.size(k); if (!m || a <= 0.01) return; const h = S.ah, w = h * m.w / m.h; c.save(); c.a = a; c.tint = msxFxTint(tint); c.translate(S.ax + (o.x || 0), S.G + (o.y || 0)); if (o.spin) { c.translate(0, -h / 2); c.rotate(o.spin); c.translate(0, h / 2); } if (o.r) c.rotate(o.r); c.scale((S.d > 0 ? -1 : 1) * (o.sx || 1), o.sy || 1); const draw = () => { for (const p of P) { c.save(); if (p.j) { const x = w / 2 - p.j[0] * w, y = -h + p.j[1] * h; c.translate(x, y); c.rotate(p.an || 0); c.scale(p.sx || 1, p.sy || 1); c.translate(-x, -y); } const [x0, y0, x1, y1] = p.r, a0 = 1 - x1, a1 = 1 - x0; c.img(k, -w / 2 + a0 * w, -h + y0 * h, (a1 - a0) * w, (y1 - y0) * h, [a0, y0, a1, y1]); c.restore(); } }; if (S.wear && S.wear.rig) S.wear.rig(c, w, h, P, draw); /* 装備の見た目(ビートクエストだけ) */ else draw(); c.restore(); c.tint = 0; };
// ---- 当たり: 強さ pw(1〜4)で大きさと長さが決まり、種類 t で形が変わる。止め・体のへこみ・カメラの寄りは舞台の側が pw で付ける ----
//   t = blow 打撃(押した側へ短い放射・立った衝撃の輪)/ cut 斬撃(細い筋1本・an で向き)/ stab 突き(一直線に抜ける)/ heavy 重い物(光は小さく、地面の輪・ひび・はねる砂)。技の行に ht: 'cut' と書くか、呼ぶ時に t を渡す
//   窓口 12/23: 小技で画面の半分が白くかすみ、2体が見えなくなっていた。光は当たった所だけ・顔の側(攻め手の側)へは広げない
const MSX_HIT_Z = [0, 0.28, 0.36, 0.50, 0.66], MSX_HIT_L = [0, 150, 180, 230, 300];
// 両端がとがった細い光の筋。bow = 反り(長さの割合)
const msxBlade = (c, A, B, w, a, tint, bow = 0) => { if (a <= 0.01) return; const mx = (A[0] + B[0]) / 2 + (B[1] - A[1]) * bow, my = (A[1] + B[1]) / 2 - (B[0] - A[0]) * bow, g = (u) => { const v = 1 - u; return [v * v * A[0] + 2 * v * u * (2 * mx - (A[0] + B[0]) / 2) + u * u * B[0], v * v * A[1] + 2 * v * u * (2 * my - (A[1] + B[1]) / 2) + u * u * B[1]]; }, P = [g(0), g(0.25), g(0.5)], Q = [g(0.5), g(0.75), g(1)]; for (const [k, z, t] of [['halo', 4, tint], ['halo', 1.5, ''], ['flat', 0.36, '']]) { msxStrip(c, P, 0.4, w * z, k, a, a, t); msxStrip(c, Q, w * z, 0.4, k, a, a, t); } };
const msxHit = (c, S, q0, x, y, o = {}) => {
  let q = q0; if (q < 0 || S.res === 'evade' || (S.fin && S.nowQ - q0 > 260)) return; /* よけられた時・とどめで飛んだ後に始まる当たりは出さない */ const h0 = S.stop * 0.1; q = q < h0 ? Math.min(55, q * 10) : 55 + (q - h0) * 1.25; // 止まっている間に、いちばん大きく見せ切る
  const p = o.pw || S.pw, k = o.t || S.ht, z = S.th * MSX_HIT_Z[p] * (o.s || 1), L = MSX_HIT_L[p], c1 = o.c1 || '#ff8a2c', H = msxFxRnd, sd = Math.round((o.r || 0.3) * 97) % 61, g = msxO3(q / 55), f = 1 - msxPr(q, L * 0.35, L * 0.65), an = o.an == null ? (k === 'cut' ? -S.d * (0.55 + 0.3 * H(sd)) : S.d > 0 ? 0 : Math.PI) : o.an, X = Math.cos(an), Z = Math.sin(an);
  if (S.star) { msxImpStar(c, x, y, q, S.th * [0, 0.58, 0.72, 0.9, 1.08][p] * (o.s || 1), c1, o.c2 || '#ffe9a8', o.r || 0.3); return; } if (q > L * 1.7) return;
  const core = (w) => { if (f <= 0) return; msxPic(c, 'orb', x, y, z * 1.7 * w * g, f * 0.6, 0, 1, 1, c1); msxPic(c, 'orb', x, y, z * 0.95 * w * g, f); msxPic(c, 'dot', x, y, z * 0.34 * w * g, f); };
  const ring = (t0, r, a) => { const u = (q - t0) / (L * 1.2); if (u > 0 && u < 1) msxPic(c, 'ring', x + X * z * (0.15 + 1.5 * msxO3(u)), y + Z * z * (0.15 + 1.5 * msxO3(u)), z * r * (0.7 + 0.9 * msxO3(u)), a * (1 - u), an, 0.32, 1, o.c2 || ''); };
  const cone = (n, sp, r, w) => { for (let i = 0; i < n; i++) { const b = (n > 1 ? i / (n - 1) - 0.5 : 0) * 2 * sp + (H(i + sd) - 0.5) * sp * 0.5, R = z * r * (0.62 + 0.6 * H(i * 3 + sd)) * (0.6 + 0.4 * Math.cos(b)), u0 = msxEz(msxPr(q, 45, L * 0.9)); if (g - u0 > 0.03) msxNeedle(c, x, y, an + b, R * (0.22 + 0.78 * u0), R * (0.22 + 0.78 * g), z * w * (i % 2 ? 0.7 : 1), 1, c1); } };
  const bits = (n, sp, v) => { const u = q / (L * 1.6); if (u < 1) for (let i = 0; i < n; i++) { const b = an + (H(i * 5 + sd) - 0.5) * 2 * sp, R = z * v * (0.4 + 0.9 * H(i * 7 + sd)) * msxO3(u); msxPic(c, 'dot', x + Math.cos(b) * R, y + Math.sin(b) * R + z * 0.5 * u * u, z * 0.13 * (1 - u) * (0.6 + 0.8 * H(i)), 1, 0, 1, 1, i % 2 ? c1 : ''); } };
  if (k === 'cut') { const u = msxPr(q, 0, 50), w = 1 - msxEz(msxPr(q, 60, L)), R = z * 2.1, A = [x - X * R, y - Z * R], B = [x + X * R, y + Z * R]; msxBlade(c, A, msxMix2(A, B, msxO3(u)), z * 0.085 * w, w > 0 ? 1 : 0, c1, 0.06 * S.d); if (p > 2) { const v = msxPr(q, 70, 50), w2 = 1 - msxEz(msxPr(q, 130, L)); if (v > 0) msxBlade(c, [A[0] + Z * z * 0.3, A[1] - X * z * 0.3], msxMix2([A[0] + Z * z * 0.3, A[1] - X * z * 0.3], [B[0] + Z * z * 0.3, B[1] - X * z * 0.3], msxO3(v)), z * 0.045 * w2, w2 > 0 ? 1 : 0, c1, 0.06 * S.d); } msxPic(c, 'orb', x, y, z * 0.9 * g, f * 0.8, 0, 1, 1, c1); msxPic(c, 'dot', x, y, z * 0.24 * g, f); bits(3 + p * 2, 1.4, 1.5); }
  else if (k === 'stab') { const u0 = msxEz(msxPr(q, 50, L)); core(0.75); if (g - u0 > 0.03) { msxNeedle(c, x, y, an, z * (-1.1 + 3.6 * u0), z * (-1.1 + 3.6 * g), z * 0.12, 1, c1); } cone(2 + p, 0.34, 2.0, 0.045); ring(0, 0.75, 0.8); ring(50, 0.5, 0.7); }
  else if (k === 'heavy') { const u = q / (L * 2); msxPic(c, 'orb', x, y, z * 1.3 * g, f * 0.75, an, 1, 1, c1); msxPic(c, 'dot', x, y, z * 0.36 * g, f * 0.9); cone(3 + p, 1.1, 1.2, 0.05); if (u < 1) msxPic(c, 'ring', x, S.G + 3, z * (1.2 + 2.6 * msxO3(u)), 0.75 * (1 - u), 0, 1, 0.24, '#f0d2a0'); }
  else { core(1); cone(4 + p * 2, 1.15, 1.75, 0.055); ring(0, 1, 0.85); if (p > 2) ring(70, 1.35, 0.7); bits(2 + p * 2, 1.2, 1.9); }
};
const msxFeet = (c, S, q, o = {}) => { // 足もとの砂と石(相手が押された側へ)
  if (q < 0 || S.res === 'evade' || (S.fin && S.nowQ - q > 260)) return; const p = o.pw || S.pw, x = S.tx + (o.x || 0), H = msxFxRnd; for (let i = 0; i < 2 + p; i++) msxPuff(c, x + S.d * (4 + i * 9), S.G + 4, q - i * 26, S.th * (0.20 + 0.055 * p), S.d, 3); if (p > 1) msxPuff(c, x - S.d * 6, S.G + 4, q - 30, S.th * (0.14 + 0.05 * p), -S.d, 3);
  msxFly(c, S, 3 + p * 5, q, { k: ['stone0', 'grit', 'stone1', 'grit', 'stone2'], x: x + S.d * 6, y: S.G - 3, an: -Math.PI / 2 + S.d * (0.75 - 0.1 * p), sp: 1.3 + 0.25 * p, v: S.th * (0.35 + 0.24 * p), g: 170 + 30 * p, s: S.th * (0.05 + 0.022 * p), life: 520 + 90 * p, sd: 11 + p, spin: 7 }); if (p >= 3) msxQuake(c, x, S.G + 4, q, S.th * (0.5 + 0.3 * p), 620);
};
// 腕を伸ばして拳などを出す。a = 肩、b = 拳の場所
const msxArm = (c, a, b, w, c1, c2, k, z, r = 0, fx = 1) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; msxStrip(c, [a, m, b], w * 1.25, w * 1.1, 'flat', 1, 1, c2); msxStrip(c, [a, m, b], w * 0.95, w * 0.8, 'flat', 1, 1, c1); if (k) { msxPic(c, k, b[0], b[1], z * 1.12, 1, r, fx, 1, c2); msxPic(c, k, b[0], b[1], z, 1, r, fx, 1, c1); } };
// 体のまわりを横に回る筋(手前だけ・奥だけに分けて描ける)。u0 → u1 = 回った所(回)
const msxOrbit = (c, x, y, rx, ry, u0, u1, w, a, tint, front) => { const P = [], n = 16; for (let i = 0; i <= n; i++) { const an = msxLp(u0, u1, i / n) * MSX_FX_TAU, s = Math.sin(an); if (front == null || (s >= 0) === front) P.push([x + Math.cos(an) * rx, y + s * ry]); else if (P.length > 1) { msxStrip(c, P, 2, w, 'wind', a, a, tint); P.length = 0; } else P.length = 0; } if (P.length > 1) msxStrip(c, P, 2, w, 'wind', a * 0.4, a, tint); };
// 頭の上を回る星(目を回す)
const msxDizzy = (c, S, q, a, b, k = 'star') => { const e = msxEnv(q, a, b, 120, 200), p = S.rx(q); if (e > 0) for (let i = 0; i < 4; i++) { const an = q / 170 + i * MSX_FX_TAU / 4; msxPic(c, k, S.tx + p.x + Math.cos(an) * S.th * 0.3, S.G + p.y - S.th * (0.98 * p.sy + 0.05) + Math.sin(an) * S.th * 0.08, S.th * (0.13 + 0.03 * Math.sin(an)), e, an); } };
// 地面をすべった跡
const msxSkid = (c, S, q, a, b) => { const e = 1 - msxPr(q, b + 250, 300), x = S.rx(Math.min(q, b)).x; if (q < a || e <= 0 || Math.abs(x) < 4) return; for (const s of [-0.2, 0.22]) msxStrip(c, [[S.tx + s * S.th * 0.8, S.G + 4 + s * 6], [S.tx + s * S.th * 0.8 + x, S.G + 4 + s * 6]], 3, 8, 'flat', 0.15 * e, 0.6 * e, '#3a2216'); };
const msxAirBack = (c, S, q, y, z, n = 3, sp = 1, tint = '') => { for (let i = 0; i < n; i++) { const k = q - i * 55; if (k > 0 && k < 420) msxPic(c, 'air', S.tx + S.d * (S.tw * 0.4 + S.th * 1.15 * sp * msxO3(k / 420)), y, z * (0.35 + 0.9 * msxO3(k / 360)), (1 - i * 0.14) * (1 - msxPr(k, 170, 240)), S.d > 0 ? 0 : Math.PI, 0.3, 1, tint); } };

// 技の振り付けは、子のなかまごとのファイル data/bout-moves/<なかま>.js に置き、試合を開いた時に、出る子の分だけ読む。名前が同じ技でも、なかまが違えば別に作れる
// 大きな技を作り直した5系統。この子たちの技は、大会の試合では曲がった黒いひび(crack)を描かない(宙に浮いて虫の足のように見えるため)。ビートクエストは前のまま
const MSX_FX_NO_CRACK = new Set(['golem', 'plant', 'undine', 'eiki', 'ham']);
const MSX_FX_FAMILY = Object.freeze({ Mocchi: 'mocchi', Mitarashi: 'mocchi', KenshiMocchi: 'kenshi', Suezo: 'suezo', Golem: 'golem', Tiger: 'tiger', Ham: 'ham', Pixie: 'pixie', Mia: 'pixie', Pandora: 'pandora', Monol: 'monol', Oboro: 'plant', Plant: 'plant', Zan: 'zan', Ark: 'ark', Iblis: 'ark', Floriel: 'floriel', Snegurochka: 'undine', Undine: 'undine', Yaobikuni: 'undine', Yggdrasil: 'yggdrasil', MelWhip: 'yggdrasil', Ghost: 'ghost', Spooky: 'ghost', Illumine: 'illumine', Dreamy: 'illumine', Kyubi: 'kyubi', Orihime: 'kyubi', Eiki: 'eiki', Melody: 'melody', Kuromy: 'kuromy' });
// まだ作り込みの終わっていないなかま。この子が1体でも出る試合は、画面は新しいまま、技だけ今の演出で見せる(下書きの絵を出さない)。全部の技がそろったら、ここから消す(消し忘れ・早すぎは bout-techs-check.js が止める)
const MSX_FX_DRAFT_FAMS = Object.freeze([]);
const msxFxTeamsReady = (teams) => (typeof window !== 'undefined' && window.__MSX_BOUT_KEEP === true) || !['A', 'B'].some((sd) => ((teams && teams[sd] && teams[sd].members) || []).some((m) => m && (!MSX_FX_FAMILY[m.species] || MSX_FX_DRAFT_FAMS.includes(MSX_FX_FAMILY[m.species]))));
const MSX_FX_MOVES = {}; // { なかま: { 技の名前: 振り付け } }
const MSX_FX_MOVE_LOADS = {};
// ---- 体の一部・持ち物として描いた絵を、その子の染めた色にそろえる(社長 12/23「染色したらどうなるの」→「それで」)----
// なかまのファイルの頭で MSX_FX_DYE.golemPalm = 0 のように、絵の名前 → 染色の部位の番号(0 はじまり。MASU_COLOR_REGION_HUES と同じ順)を書く。子ごとに違う時は { Golem: 0 }。
//   公式の絵をそのまま使う物は { src: 絵のパス }(その絵の染め分けで染め、MSX_FX_TEX の描く関数の2つ目に渡す)。{ src: 絵のパス, r: 部位の番号 } = 染め分けず、絵まるごとをその部位の色にする。光・炎・雷・背景は書かない(染めても色を変えない)
// 色の計算は体と同じ物(_dyedColorsOf・_recolorImageData・colorAlphaOf)。染めていない子では、何も作らず今までの絵のまま
const MSX_FX_DYE = {};
// 技の間に出ている体の絵。変身前の姿がある子(フロリエル)は変身後(染める色と部位の番号も、変身後の並び)
const msxFxDyeSrc = (sp) => (typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(sp) ? monsterAfterArtUrl(sp, mscMonImg(sp)) : msaStandSrc(sp));
const msxFxDyeOn = (sp, colors, src) => { try { return _dyedColorsOf(sp, colors, src).some(Boolean); } catch (_) { return false; } };
const msxFxDyeTex = (k, sp, colors, src) => {
  const D = MSX_FX_DYE[k], s = MSX_FX_TEX[k]; if (D == null || !s || D.src) return null;
  try { const r = typeof D === 'object' ? D[sp] : D, col = Number.isInteger(r) ? _dyedColorsOf(sp, colors, src)[r] : null; if (!col) return null; const base = msxFxTex(k), top = msxFxCanvas(base.width, base.height, (x) => x.drawImage(base, 0, 0)), x = top.getContext('2d'), I = x.getImageData(0, 0, top.width, top.height); _recolorImageData(I.data, col, sp, r); x.putImageData(I, 0, 0); const b = base.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = colorAlphaOf(col) / 100; b.drawImage(top, 0, 0); top.width = top.height = 1; return base; } catch (_) { return null; }
};
const msxFxDyeArt = async (k, sp, colors) => { const D = MSX_FX_DYE[k], s = MSX_FX_TEX[k]; if (!D || !D.src || !s) return null; let im = null; if (Number.isInteger(D.r)) { const col = _dyedColorsOf(sp, colors, msxFxDyeSrc(sp))[D.r], b = col ? await msxFxLoadImg(D.src) : null; if (!b) return null; try { const w = b.naturalWidth, h = b.naturalHeight, top = msxFxCanvas(w, h, (x) => { x.drawImage(b, 0, 0); const I = x.getImageData(0, 0, w, h); _recolorImageData(I.data, col, sp, D.r); x.putImageData(I, 0, 0); }); im = msxFxCanvas(w, h, (x) => { x.drawImage(b, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = colorAlphaOf(col) / 100; x.drawImage(top, 0, 0); }); top.width = top.height = 1; } catch (_) { return null; } } else im = await msxFxDyedImg(sp, D.src, colors); return im ? msxFxCanvas(s[0], s[1], (x) => s[2](x, im)) : null; };
// 'bq:' で始まる名前は、ビートクエストの敵だけの技(data/bout-moves/beat-quest-foes.js)。サクセスは使わない
const msxFxMoveOf = (sp, name) => { const f = MSX_FX_MOVES[String(name).startsWith('bq:') ? 'bqfoe' : MSX_FX_FAMILY[sp]]; return f && Object.prototype.hasOwnProperty.call(f, name) ? f[name] : null; };
// 守った時の盾を、外から渡した絵に替える(ビートクエスト)。{ 名前: { t 使う絵, draw(c, z) } }
const MSX_FX_GUARD = {};
// なかまのファイルが、絵の読み終わりなどを待ってほしい時に置く約束(MSX_FX_WAIT.pandora = Promise)。4秒で待つのをやめる
const MSX_FX_WAIT = {};
// 大技の長さを延ばす: 技の行の lead = 当たりの前(1200 まで)/ after = 当たりの後ろ(1600 まで)。ms・×1 の時の長さ。
// 新しい演出が描いている間だけ効く(56-monhero-success-arena.jsx の msaFxOf・msaStepMs が足す)。延びるのは見せる時間だけで、試合の記録・点・ラウンドの数え方は変わらない(試合は先に計算が済んでいて、画面はそれを順に見せている)
let msxFxLiveN = 0;
// 後ろを全部延ばすのは、当たった時だけ。守られた時・よけられた時は、余韻の絵が出ないので空きになる。最後の一撃まで見せるのに要る分だけ足す(続けて当たる技が途中で縮まないように)。show(打ち上げ・空から放つ)の後の時刻は、相手が落ちる時の物なので足さない
const msxFxLastOf = (r) => { const m = r.m && r.m.length ? r.m[r.m.length - 1] : 0, T = r.time; if (!T || !m) return m; let i = 0; while (i < T.length - 2 && m >= T[i + 1][0]) i++; const [a, x] = T[i], [b, y] = T[i + 1]; return x + (m - a) * (y - x) / (b - a); };
const msxFxExtOf = (e, k, max) => { if (!e || !(msxFxLiveN > 0 || (typeof window !== 'undefined' && window.__MSX_BOUT_KEEP === true))) return 0; let v = 0; for (const f in MSX_FX_MOVES) { const r = Object.prototype.hasOwnProperty.call(MSX_FX_MOVES[f], e.name) ? MSX_FX_MOVES[f][e.name] : null; if (r && r[k] > 0) v = Math.max(v, k !== 'after' || (e.hit && !e.guarded) ? r[k] : r.show ? 0 : Math.min(r[k], Math.max(0, msxFxLastOf(r) + 700 - (e.hit ? 1400 : 950)))); } return Math.min(max, v); };
const msxFxLeadOf = (e) => msxFxExtOf(e, 'lead', 1200), msxFxAfterOf = (e) => msxFxExtOf(e, 'after', 1600);
// 読めなくても試合は続ける(下書きの組み立てで描く)
const msxFxLoadFile = (f) => { if (!MSX_FX_MOVE_LOADS[f]) MSX_FX_MOVE_LOADS[f] = new Promise((ok) => { const s = document.createElement('script'); s.src = `data/bout-moves/${f}.js`; s.onload = () => ok(true); s.onerror = () => { delete MSX_FX_MOVE_LOADS[f]; ok(false); }; document.head.appendChild(s); }); return MSX_FX_MOVE_LOADS[f]; };
const msxFxLoadMoves = (sp) => {
  const f = MSX_FX_FAMILY[sp]; if (!f || MSX_FX_MOVES[f] || typeof document === 'undefined') return Promise.resolve();
  // 共通の道具箱(common.js)を先に読む。なかまのファイルは、読んだその場で道具箱を使ってよい
  return msxFxLoadFile('common').then(() => msxFxLoadFile(f)).then(() => (MSX_FX_WAIT[f] ? Promise.race([Promise.resolve(MSX_FX_WAIT[f]).catch(() => {}), new Promise((ok) => setTimeout(ok, 4000))]) : undefined));
};
// 腕の先の、立ち絵のままの場所
const msxTip = (S, q) => (S.limb ? S.pt(S.hit + q, (S.limb.t[0] - 0.5) * 2, 1 - S.limb.t[1]) : S.at(S.hit + q, 'h'));
const msxMix2 = (a, b, u) => [msxLp(a[0], b[0], u), msxLp(a[1], b[1], u)];
