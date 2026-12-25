// ── ビートクエスト: 技の動きの中でも、装備した武器を持つ(社長 r1223-676・698。持ち方は 39-beat-quest-wield-grip.jsx のまま) ──
// 技の振り付け(data/bout-moves/beat-quest-*.js)が自分で体を描く間、立ち絵に付けた武器は一緒に消える。ここの口を使うと、動かした体の手・口・前足に、同じ武器を同じ持ち方で付けられる
//   const H = BEAT_QUEST_HOLD.of(S) … いま持っている武器。無ければ null(武器なし・印が切・サクセス・武器の子でない)
//   H.tech … 真 = 武器の技(この武器で当てる)/ 偽 = 体の技(武器は足もとに置いてある。振り付けの側は何もしなくてよい)
//   H.form 種類・H.how 'hand' 手・'mouth' 口・'paw' 前足・'tongue' 舌・'tail' しっぽ・H.two 両手・H.len 握る所から先まで・H.butt お尻まで(立ち絵の画素)
//   H.rest = { a 腕の向き, w 武器の向き } … 立っている時の持ち方(度)
// 向きは、どれも度で 0 = 相手の方・-90 = 真上・90 = 真下。座標は立ち絵のまま(絵の左が相手の側)。体の傾き・のび縮み・左右は、呼ぶ側の行列に乗る
//   H.put(c, x, y, w, { z 大きさ, hz 手の大きさ }) … 握る所を (x, y) に置いて、武器と、手前に来る指・牙を描く
//   H.draw(c, S, x, y, w, { z, hz }) … 同じ物を、画面の座標で(体が平たくのびる技は、こちら)
//   H.arm(c, V, { w, z, hz }) … 腕の折れ線 V(肩 → 手の先)の、手の所に付ける。w を書かなければ、腕の向きに合わせる
//   H.seam(q) → 0〜1 … 始まりと終わりに、腕と武器を H.rest へ寄せる割合。null の間は体を描かない(立ち絵が出ている)
//   H.spot(M0) → [x, y] … このコマで最後に描いた武器の、先のほうの場所。M0 = 描く前の行列([...c.M])。武器から音の輪を出す時など
//   H.tip(x, y, w, z) → [x, y] … 武器の先の場所(当たる所・振った跡に使う)
//   H.dock(S, x, y, w, z) → [[x, y], [向きx, 向きy]] … 舌・しっぽが柄に着く場所と、着く向き(画面の座標)。体 → H.draw({ part: 'back' }) → 舌 → 上くちびる → H.draw({ part: 'front' }) の順に重ねる
//   H.leg(c, S, P, u0, u1) … しっぽ(下の1本足)の帯を、線 P(beatQuestGripTail)にそって描く。しっぽ → 体 → H.draw() → H.leg(…, K.fold, 1)(先を柄の手前へ)の順。長さはいつもの絵のまま・柄は先といつも直角
//   H.head(c, 姿勢の絵, w) … 横を向いたライガーの口。姿勢の絵 = beatQuestPowerPic(名前)(beatQuestRunPics が、頭の行列 hm とくわえる所 M を一緒に覚える)
const BEAT_QUEST_HOLD = {
  of: (S) => (S && S.arm && S.arm.hold) || null,
  // 39-beat-quest-wield-grip.jsx の stage から。L 部品・k 細かさ・box 立ち絵の中身の四角 [左, 上, 幅, 高さ]・o0 立っている時の1枚(beatQuestGripBake)
  stage(f, A, L, k, box, im, o0, list) {
    const K = beatQuestGripKid(A.sp, A.form), F = beatQuestGripForm(A.sp, A.form), key = (n) => `${f.key}q${n}`, wear = F.how === 'wear', H = Object.assign(Object.create(BEAT_QUEST_HOLD), { sp: A.sp, form: A.form, how: K.how, tech: !!A.tech, two: beatQuestGripBoth(F), wear, box, K, F, L: {}, pre: f.key, len: L.wp.x + L.wp.w, butt: -L.wp.x, rest: beatQuestGripPose(A.sp, A.form), k0: '' });
    const add = (n, v) => { H.L[n] = [v.x, v.y, v.w, v.h]; list.push([key(n), v.cv]); };
    if (!wear) for (const n of K.how === 'hand' ? ['wp', 'fist'] : K.how === 'mouth' ? ['wp', 'jaw', 'fang'] : ['wp', 'grip', 'cord', 'coilF', 'coilR', 'backF', 'backR', 'leg']) if (L[n]) add(n, L[n]);
    if (K.how === 'tongue') H.knot = { x0: L.x0, yB: L.yB, sl: L.sl || 0, xr: L.xr || 0 };
    if (K.how === 'mouth' && H.tech) { const v = beatQuestPowerPic('run0'); if (v && v.fang) add('fangS', v.fang); } // 横を向いた顔の牙(rig で焼いて、姿勢の絵と一緒に覚えた物)
    if (wear && K.how === 'hand') add('glove', this.glove(K, L, k));
    if (!H.tech && !wear) { // 置いている間の立ち絵: 武器だけを抜いた1枚(手・しっぽは残す)。口・舌は、ふつうの立ち絵のまま
      if (beatQuestGripCuts(K)) { const { wp, ...rest } = L, q = beatQuestGripBake(im, A.sp, A.form, rest, k); H.k0 = key('none'); H.b0 = q; list.push([H.k0, q.cv]); } H.kw = f.arm.k; H.bw = o0; }
    f.arm.hold = H;
  },
  // 手甲: 筒の口へ腕が入って見えるように、口の少し上までの腕を一緒に焼く。腕の側のはしはとかして、動かした腕の絵へつなぐ
  glove(K, L, k) {
    const { wp, arm } = L, l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]), g0 = Math.atan2(K.H[1] - K.S[1], K.H[0] - K.S[0]), x0 = -92, y0 = Math.min(wp.y, -62), w = wp.x + wp.w - x0, h = Math.max(wp.y + wp.h, 62) - y0;
    return { x: x0, y: y0, w, h, cv: beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); x.translate(-x0, -y0); x.drawImage(wp.cv, wp.x, wp.y, wp.w, wp.h);
      const s = beatQuestWieldCv(w * k, h * k, (y) => { y.scale(k, k); y.translate(-x0, -y0); y.scale(-1, 1); y.translate(l - 42, 0); y.rotate(Math.PI - g0); y.translate(-K.S[0], -K.S[1]); y.drawImage(arm.cv, arm.x, arm.y, arm.w, arm.h); y.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); y.globalCompositeOperation = 'destination-in'; const g = y.createLinearGradient(-88, 0, -52, 0); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); y.fillStyle = g; y.fillRect(x0, y0, w, h); }); x.drawImage(s, x0, y0, w, h); s.width = 1; }) };
  },
  // ── 横を向いて走るライガー(39-beat-quest-combo-rig-run.jsx の run に hold で渡す)。炎撃・合体技 d08 でも使える ──
  //   口にくわえる武器 { face 口を開いた顔, fang 牙(武器の手前), M くわえる所 } / 前足にはめる武器 { paw 手前の前足, pawD 奥の前足 }。座標は立ち絵のまま。art = { im: 出す色の立ち絵 }・arm = BEAT_QUEST_WIELD.of の戻り値
  async rig(X, art, arm) {
    if (!arm || arm.sp !== 'Tiger' || !BEAT_QUEST_GRIP.can('Tiger', arm.form)) return null; const wim = await BEAT_QUEST_WIELD.img(arm.art); if (!wim) return null;
    const K = beatQuestGripKid('Tiger', arm.form), F = beatQuestGripForm('Tiger', arm.form), k = 0.6, L = BEAT_QUEST_GRIP.parts(art.im, wim, arm, k);
    if (F.how === 'wear') { const paw = L.wp, cv = beatQuestWieldCv(paw.cv.width, paw.cv.height, (x) => { x.drawImage(paw.cv, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#2a2070'; x.globalAlpha = 0.3; x.fillRect(0, 0, paw.cv.width, paw.cv.height); }); return { paw, pawD: { ...paw, cv } }; }
    const spots = [[505, 330, 245, 185, -100, 4], [408, 372, 135, 85, -30, 3]] /* beatQuestTigerFace の横向きと同じ寄せ方 */, face = beatQuestTurn(X, art, 'Tiger', 'im', `hold:${arm.key}`, { head: { paint: (x) => x.drawImage(L.jaw.cv, L.jaw.x, L.jaw.y, L.jaw.w, L.jaw.h), spots }, body: { spots: [[505, 520, 215, 160, -80]] } });
    const b = [240, 330, 420, 190], fang = beatQuestWieldCv(b[2] * k, b[3] * k, (x) => { x.scale(k, k); x.translate(-b[0], -b[1]); x.drawImage(L.fang.cv, L.fang.x, L.fang.y, L.fang.w, L.fang.h); }); beatQuestNudge(fang, b, spots);
    let M = [...K.M]; for (const [cx, cy, rx, ry, dx, dy] of spots) { let p = M; for (let i = 0; i < 12; i++) { const q = Math.max(0, 1 - ((p[0] - cx) / rx) ** 2 - ((p[1] - cy) / ry) ** 2) ** 2; p = [M[0] + dx * q, M[1] + dy * q]; } M = p; }
    return { face, fang: { cv: fang, x: b[0], y: b[1], w: fang.width / k, h: fang.height / k }, M, wp: L.wp, w: F.wd };
  },
  // 前足1本ぶん。J = [付け根, ひじ, 手首, 先]。筒の向きは、すねと足先の間
  paw(g, P, J) { const a = Math.atan2(J[3][1] - J[2][1], J[2][0] - J[3][0]), b = Math.atan2(J[2][1] - J[1][1], J[1][0] - J[2][0]), t = b + Math.atan2(Math.sin(a - b), Math.cos(a - b)) * 0.55; g.save(); g.translate(J[2][0] - Math.cos(b) * 4, J[2][1] + Math.sin(b) * 4); g.scale(-1, 1); g.rotate(t); g.drawImage(P.cv, P.x, P.y, P.w, P.h); g.restore(); },
  // 口の武器を、頭の座標のまま1枚の絵へ描く(合体技の場面から使う時。w = 武器の向き)
  bite(g, R, w = R.w) { g.save(); g.translate(...R.M); g.scale(-1, 1); g.rotate(w * Math.PI / 180); g.drawImage(R.wp.cv, R.wp.x, R.wp.y, R.wp.w, R.wp.h); g.restore(); g.drawImage(R.fang.cv, R.fang.x, R.fang.y, R.fang.w, R.fang.h); },
  key(n) { return `${this.pre}q${n}`; },
  one(c, n) { const p = this.L[n]; if (p) c.img(this.key(n), p[0], p[1], p[2], p[3]); },
  put(c, x, y, w, { z = 1, hz = 1, hand = true, part = '', bare = false /* 投げて、手に無い間 */, e = 0 /* 鞭のひもの長さ */, t = 0 /* ひもの先の向き */, u = 0, lash = 0 /* ひもの残像だけを描く時の濃さ */ } = {}) { if (this.knot) { this.loop(c, x, y, w, z, hz, part, bare, e, t, u, lash); return; } c.save(); c.translate(x, y); c.scale(-z, z); c.rotate(w * Math.PI / 180); { const m = c.M, L = this.len * 0.62; this.last = [m[4] + m[0] * L, m[5] + m[1] * L]; } if (!bare) this.one(c, this.wear ? 'glove' : 'wp'); if (hand && this.L.fist) { c.scale(hz / z, hz / z); this.one(c, 'fist'); } c.restore(); },
  leg(c, S, P, u0 = 0, u1 = 1) { beatQuestGripLeg(P, this.K.side * S.ah / this.box[3], S.d, u0, u1, (Q, U) => c.quad(this.key('leg'), Q, U)); },
  // 舌で巻いて持つ。巻く向きは、立っている時(39-beat-quest-wield-grip.jsx の beatQuestGripDraw)と同じ決め方
  loop(c, x, y, w, z, hz, part, bare, e, t, u, lash) { const f = w > -42 ? -1 : 1, n = f < 0 ? 'R' : 'F', coil = (k) => { c.save(); c.scale(hz / z, f * hz / z); this.one(c, k + n); c.restore(); }; /* 巻いた舌は hz、武器は z の大きさ */ c.save(); c.translate(x, y); c.scale(-z, z); c.rotate(w * Math.PI / 180); { const m = c.M, L = this.len * 0.62; this.last = [m[4] + m[0] * L, m[5] + m[1] * L]; } if (lash && !(e > 0.02 && this.L.cord && this.L.grip)) { c.restore(); return; } if (part !== 'front') { if (this.how === 'tongue' && !lash) coil('back'); if (e > 0.02 && this.L.cord && this.L.grip) { const P = beatQuestGripLash(this.L.grip[0] + this.L.grip[2] - 6, { e, t, w, u: 1.06 + u / 1000 }), N = P.length - 1; const t0 = c.tint, a0 = c.a, us = P.map((_, i) => i / N), line = (g) => c.bend(this.key('cord'), P, P.map((_, i) => g * (1 - 0.62 * i / N)), us); c.tint = msxFxTint('!#fff0b8'); if (lash) { c.a = a0 * lash; line(40); c.tint = t0; c.a = a0; c.restore(); return; } c.a = a0 * 0.85; line(52); c.tint = t0; c.a = a0; line(30); /* 細いひもが明るい所で消えないよう、明るいふちを付ける */ this.one(c, 'grip'); } else if (!bare) this.one(c, 'wp'); } if (part !== 'back') coil('coil'); c.restore(); },
  dock(S, x, y, w, z = 1) { const { x0, yB, sl, xr } = this.knot, f = w > -42 ? -1 : 1, r = w * Math.PI / 180, C = Math.cos(r), N = Math.sin(r), k = S.ah / this.box[3] * z, a = x0 - (f < 0 ? xr + 5 * sl : 0), b = (yB - 5) * f, e = f < 0 ? sl : 0, u = N * f - C * e, v = C * f + N * e, l = Math.hypot(u, v) || 1; return [[x + S.d * k * (a * C - b * N), y + k * (a * N + b * C)], [-S.d * u / l, v / l]]; },
  // 画面の座標で描く(体が平たくのびる技など、体の行列に乗せたくない時)。(x, y) = 握る所
  draw(c, S, x, y, w, o) { const k = S.ah / this.box[3]; c.save(); c.translate(x, y); c.scale(-S.d * k, k); this.put(c, 0, 0, w, o); c.restore(); },
  spot([a, b, d, e, x, y]) { if (!this.last) return null; const u = this.last[0] - x, v = this.last[1] - y, D = a * e - b * d || 1; return [(u * e - v * d) / D, (v * a - u * b) / D]; },
  tip(x, y, w, z = 1) { const r = w * Math.PI / 180, L = this.len * z; return [x - Math.cos(r) * L, y + Math.sin(r) * L]; },
  // 腕の折れ線の終わり → [握る所x, y, 腕の向き(度)]。back … 手の先から、握る所までの戻し
  grip(V, hz = 1) { const n = V.length, [x, y] = V[n - 1], [a, b] = V[n - 2], L = Math.hypot(x - a, y - b) || 1, u = (x - a) / L, v = (y - b) / L, d = (this.wear ? 96 : 47) * hz; return [x - u * d, y - v * d, Math.atan2(v, -u) * 180 / Math.PI]; },
  arm(c, V, { w = null, z = 1, hz = 1 } = {}) { const [x, y, a] = this.grip(V, hz), R = this.rest; this.put(c, x, y, this.wear ? a : w == null ? R.w + (a - R.a) * 0.8 : w, { z, hz }); return [x, y]; },
  // 姿勢の絵の上で、口にくわえる。hm = 姿勢の絵の中の頭の行列・M くわえる所(横を向いた頭の座標)
  head(c, { hm, M }, w) { c.save(); this.mul(c, hm); this.put(c, M[0], M[1], w == null ? this.rest.w : w, { hand: false }); const p = this.L.fangS; if (p) c.img(this.key('fangS'), p[0], p[1], p[2], p[3]); c.restore(); },
  // 立ち絵と、動かす体の境目: 始まりと終わりに、腕と武器を立っている時の形へ寄せる割合(1 = 立っている時のまま)。null = いまは立ち絵が出ているので、体を描かない
  seam(q, a = 170, b = 190) { const T = this.T; return !T ? 0 : q < T[0] || q >= T[1] ? null : Math.max(1 - msxEz(msxPr(q, T[0], a)), msxEz(msxPr(q, T[1] - b, b))); },
  // 行列を掛ける(姿勢の絵の中の、頭の場所)
  mul(c, [a, b, d, e, x, y]) { const m = c.M, [A, B, C, D] = m; m[4] += A * x + C * y; m[5] += B * x + D * y; m[0] = A * a + C * b; m[1] = B * a + D * b; m[2] = A * d + C * e; m[3] = B * d + D * e; },
  // 立ち絵の座標 → 画面の場所(その子が元の場所に立っている時)
  at(S, X, Y) { const [l, t, w, h] = this.box, k = S.ah / h; return [S.ax - S.d * (X - l - w / 2) * k, S.G + (Y - t - h) * k]; },
  // 立っている時の握る所(立ち絵の座標)
  hold0() { const K = this.K, R = this.rest; if (K.how === 'hand') { const a = Math.PI - R.a * Math.PI / 180, l = Math.hypot(K.H[0] - K.S[0], K.H[1] - K.S[1]); return [K.S[0] + Math.cos(a) * l, K.S[1] + Math.sin(a) * l]; } if (K.how === 'tail') { const [x, y] = beatQuestGripAt(beatQuestGripTail(K, -R.w), K.hold); return [x, y - K.lift]; } return K.how === 'mouth' ? K.M : R.C || K.C; },
  // 体の技: 始まりに武器を足もとへ置き、元の場所へ戻ってから拾う。振り付けの k の a0 / a1(立ち絵が消える・戻る時刻)に合わせて、舞台が毎コマ呼ぶ
  span(row) { if (this.row !== row) { this.row = row; const L = msxFxKeys(row.k || '0'), i = L.findIndex((x) => x.a != null && x.a < 0.5), j = L.findIndex((x, n) => n > i && x.a > 0.5); this.T = i < 0 ? null : [L[i].t, j < 0 ? 1e9 : L[j].t]; } return this.T; },
  LAY: 230, LIFT: [30, 210],
  // 立ち絵に付ける絵を、武器つき・武器なしで切り替える
  before(f, row, q) { const T0 = this.span(row), T = this.tech || this.wear ? null : T0, on = !!T && q >= T[0] && q < T[1] + this.LIFT[0] + this.LIFT[1], a = f.arm, b = on ? this.b0 : this.bw; if (!this.bw || a.laid === on) return; a.laid = on; a.off = on && !this.k0; if (on && this.k0) a.k = this.k0; else a.k = this.kw; if (b) { const [l, t, w, h] = this.box, [bx, by, bw, bh] = this.K.box; a.x = (bx + b.x * bw - l) / w; a.y = (by + b.y * bh - t) / h; a.w = b.w * bw / w; a.h = b.h * bh / h; } },
  ground(c, S, q, row) {
    const T = this.tech || this.wear ? null : this.span(row), [t0, t1] = this.LIFT; if (!T || q < T[0] || q >= T[1] + t0 + t1) return; const k = S.ah / this.box[3], p0 = this.at(S, ...this.hold0()), w0 = this.rest.w, d = S.d, x1 = S.ax + d * (S.ah * 0.06 + this.butt * k * 0.5), y1 = S.G + 8, w1 = 3;
    const v = msxCl((q - T[0]) / this.LAY), b = msxCl((q - T[1] - t0) / t1), u = b > 0 ? 1 - msxEz(b) : v * v * (1.6 - 0.6 * v), up = b > 0 ? S.ah * 0.12 * Math.sin(Math.PI * b) : S.ah * 0.10 * Math.sin(Math.PI * v), h = q - T[0] - this.LAY, hop = b > 0 || h < 0 || h > 150 ? 0 : S.ah * 0.035 * Math.sin(Math.PI * h / 150);
    if (u > 0.9) msxPic(c, 'shad', x1 + d * (this.len - this.butt) * k * 0.5, S.G + 9, (this.len + this.butt) * k * 0.36, 0.5, 0, 1, 0.6); if (h > 0 && h < 400) msxPuff(c, x1 + d * this.len * k * 0.4, S.G + 6, h, S.ah * 0.13, 0, 3);
    c.save(); c.translate(msxLp(p0[0], x1, u), msxLp(p0[1], y1, u) - up - hop); c.scale(-d * k, k); c.scale(-1, 1); c.rotate(msxLp(w0, w1, u) * Math.PI / 180); this.one(c, 'wp'); c.restore();
  },
};
