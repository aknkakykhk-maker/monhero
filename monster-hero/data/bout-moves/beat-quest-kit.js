// ビートクエストの味方の技で共通に使う道具(強い星・輪・土煙・岩・雷・氷のかけら・横を向いた体)。モンスターごとの振り付け(beat-quest-tiger.js など)の前に読む(39-beat-quest-bout.jsx)。サクセスは使わない
//   絵は、合体技の強い絵(39-beat-quest-power-sheets.jsx)。技の行の sheets に、使う組を書く(hit 土煙・岩・橙の星と輪 / starV・starB 色ちがいの星と輪 / boltY・boltV 雷 / glassB かけら)
//   ms = その当たりからの本当の時間。最初の当たりは msOf(S, q)、2発目からは msOf(S, q, 当たりの時刻)。0〜80ms は絵が止まり、星だけがいちばん大きく見える
//   ★絵を置く面は 2048四方で、会場と2体が半分ほど使う。技の絵を入れすぎると、あふれた絵は何も出ない(エラーも出ない)。足したら、docs/progress/beat-quest-tiger-moves-2026-12-25/ の atlas.sh で「あふれ 0」を確かめる
//   絵の名前は、技の p の t に ...BQ_FX_KIT.need('star', 'dust' …) と書く
const BQ_FX_KIT = (() => {
  const H = msxFxRnd, TAU = MSX_FX_TAU, T = MSX_FX_TEX, STOP = 80;
  const pow = (k, w, h, f) => [w, h, (x) => { const v = beatQuestPowerPic(k); if (!v) return; x.imageSmoothingQuality = 'high'; x.drawImage(v.im, ...v.r, 0, 0, w, h); if (f) f(x, v, w, h); }];
  const put = (n, k, w, h) => { T[n] = pow(k, w, h); return n; }, list = (n, f) => Array.from({ length: n }, (_, i) => f(i)), G = {};
  for (const s of ['', 'V', 'B']) { G[`star${s}`] = [put(`bkStar${s}`, `pwStar${s}`, 236, 236)]; G[`ring${s}`] = [put(`bkRing${s}`, `pwShock${s}`, 236, 236)]; }
  G.dust = list(8, (i) => put(`bkDust${i}`, `pwDust${i}`, 188, 77)); G.rock = list(4, (i) => put(`bkRock${i}`, `pwRock${i}`, 66, 66));
  for (const s of ['Y', 'V']) { G[`bolt${s}`] = list(3, (i) => put(`bkBolt${s}${i}`, `pwBolt${s}${i}`, ...(s === 'Y' ? [172, 368] : [148, 318]))); G[`arc${s}`] = list(3, (i) => put(`bkArc${s}${i}`, `pwArc${s}${i}`, 86, 220)); G[`crawl${s}`] = list(3, (i) => put(`bkCrawl${s}${i}`, `pwCrawl${s}${i}`, 270, 95)); }
  G.shard = list(15, (i) => put(`bkShard${i}`, `pwShardB${i}`, 76, 76)); G.crack = list(3, (i) => put(`bkCrack${i}`, `pwCrackB${i}`, 230, 230));
  const need = (...a) => a.flatMap((k) => G[k] || [k]), WHOLE = [0, 0, 1, 1];
  // 絵1枚。傾けても継ぎ目に穴があかないように、升目に分けずに塗る
  const pic = (c, k, x, y, w, h, a = 1, r = 0, sx = 1, sy = 1, tint = '') => { if (a <= 0.01 || w < 1 || h < 1) return; c.save(); c.a *= Math.min(1, a); c.tint = msxFxTint(tint); c.translate(x, y); if (r) c.rotate(r); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.img(k, -w / 2, -h / 2, w, h, WHOLE); c.restore(); c.tint = 0; };
  const msOf = (S, q, m = 0) => (m ? q - m : S.nowR), live = (S) => S.res === 'hit' && !S.fin;
  // その子の姿勢1つ。(x, y) = 足もと。run0〜3 は 400×330、ほかの姿勢は 480×420 のうち、体のある所(box)だけ。焼くのは 39-beat-quest-bout.jsx の BEAT_QUEST_RUN_POSES
  const isRun = (n) => /^run\d$/.test(n), boxOf = (n) => (beatQuestPowerPic(n) || {}).box || [0, 0, 480, 420], SHRINK = 0.8;
  const POSE = (n) => { const k = `bkP_${n}`; if (T[k]) return k; T[k] = isRun(n) ? pow(n, 340, 281) : []; if (!isRun(n)) { for (const i of [0, 1]) Object.defineProperty(T[k], i, { get: () => Math.round(boxOf(n)[i + 2] * SHRINK) }); T[k][2] = (x) => { const v = beatQuestPowerPic(n); if (v) { x.imageSmoothingQuality = 'high'; x.drawImage(v.im, ...v.r, 0, 0, T[k][0], T[k][1]); } }; } return k; };
  const body = (c, S, n, x, y, { r = 0, sx = 1, sy = 1, a = 1, tint = '', z = 1, spin = 0, w = null } = {}) => { if (a <= 0.01) return; const k = S.ah * z / 280, up = S.ah * z * 0.42, [bx, by, W, h] = isRun(n) ? [0, 0, 400, 330] : boxOf(n), [px, py] = isRun(n) ? [205, 312] : [230, 390]; c.save(); c.a *= a; c.tint = msxFxTint(tint); c.translate(x, y - up); c.rotate((r + spin * TAU) * S.d); c.scale((S.d > 0 ? 1 : -1) * k * sx, k * sy); c.img(`bkP_${n}`, bx - px, 280 * 0.42 - py + by, W, h, WHOLE); const P = beatQuestPowerPic(n), H9 = BEAT_QUEST_HOLD.of(S); if (P && P.hm && H9 && H9.tech) { /* 口の武器 */ c.translate(-px, 280 * 0.42 - py); H9.head(c, P, w); } c.restore(); c.tint = 0; };
  // 体の道すじ。行 = [時刻, 姿勢, x, 地面からの高さ, 傾き, 横, 縦, つなぎ(i 速く・o 遅く・l 同じ・無し なめらか)、回る数]。姿勢は、その行から次の行まで
  const track = (K, q) => { let i = 0; while (i < K.length - 2 && q >= K[i + 1][0]) i++; const A = K[i], B = K[i + 1] || A, v = B === A ? 0 : msxPr(q, A[0], B[0] - A[0]), e = B[7], u = e === 'i' ? v * v * v : e === 'o' ? msxO3(v) : e === 'l' ? v : msxEz(v), g = (n, d) => msxLp(A[n] == null ? d : A[n], B[n] == null ? d : B[n], u); return { n: q >= B[0] ? B[1] : A[1], x: g(2, 0), y: g(3, 0), r: g(4, 0), sx: g(5, 1), sy: g(6, 1), spin: g(8, 0) }; };
  // 道すじどおりの体。ghost = [前の形をいくつ残すか, 間の ms, 色]
  const actor = (c, S, K, q, { a = 1, ghost = null, w = null /* 口の武器の向き: 時刻 → 度 */ } = {}) => { const p = track(K, q); msxPic(c, 'shad', p.x, S.G + 3, S.ah * 0.34 * Math.max(0.3, 1 - p.y / S.H * 1.4), a * 0.7); if (ghost) for (let j = ghost[0]; j > 0; j--) { const o = track(K, q - j * ghost[1]); if (Math.hypot(o.x - p.x, o.y - p.y) > S.ah * 0.05) body(c, S, o.n, o.x, S.G - o.y, { ...o, w: w && w(q - j * ghost[1]), a: a * (0.38 - 0.28 * j / (ghost[0] + 1)), tint: ghost[2] || '!#8a74ff' }); } body(c, S, p.n, p.x, S.G - p.y, { ...p, a, w: w && w(q) }); return p; };
  // まわりを一瞬暗くする(光だけが主役になる)
  const dim = (c, S, a, col = '#160a26') => { if (a > 0.01) msxPic(c, 'white', (S.ax + S.tx) / 2, S.G - S.H * 0.3, S.H * 2.2 / (S.cz || 1), a, 0, 2, 1, col); };
  // 当たりの星: 止まっている間いっぱいに見せ、そのあと広がって消える。体の奥に置くと、体の形がくっきり見える。k = '' 橙・'V' 紫・'B' 水色
  const star = (c, x, y, z, ms, { k = '', r = 0.3, n = 7, col = { '': '#ff9a2e', V: '#8a74ff', B: '#59b8ff' }[k], glow = 1 } = {}) => { if (ms < 0 || ms > 300) return; const e = Math.max(0, ms - STOP), f = 1 - msxPr(e, 0, 210); if (glow) { c.add = 1; msxPic(c, 'orb', x, y, z * 1.9, f * 0.7 * glow, 0, 1, 1, col); c.add = 0; } for (let i = 0; i < n; i++) { const o = 0.10 + 0.5 * (1 - f); msxNeedle(c, x, y, i / n * TAU + H(i + r * 9) * 0.5 + r, z * o, z * (o + 0.52 + 0.36 * H(i * 7 + r)), z * 0.024, f, col); } pic(c, `bkStar${k}`, x, y, z * (1.25 + 0.12 * Math.min(1, ms / STOP) + 0.5 * (1 - f)), z * (1.25 + 0.12 * Math.min(1, ms / STOP) + 0.5 * (1 - f)), Math.pow(f, 1.4), r); };
  // 当たった所の、小さく強い芯(体の手前に置く)
  const core = (c, x, y, z, ms, { k = '', r = 1 } = {}) => { const f = 1 - msxPr(ms, 55, 90); if (ms >= 0 && f > 0) pic(c, `bkStar${k}`, x, y, z, z, f, r); };
  // 衝撃の輪。flat = つぶす割合(1 = まる・0.35 = 立った輪)/ an = 進む向きに傾ける
  const ring = (c, x, y, z, ms, { k = '', flat = 1, an = 0, life = 300, wide = 1.45 } = {}) => { const v = (ms - STOP * 0.6) / life; if (v <= 0 || v >= 1) return; const s = z * (0.5 + wide * msxO3(v)); c.add = 1; pic(c, `bkRing${k}`, x, y, s, s, Math.pow(1 - v, 0.9), an, flat, 1); c.add = 0; };
  // 地面をはう土煙。w = いちばん広がった時の幅
  const dust = (c, S, x, w, ms, { a = 1, flip = false, y = 4, step = 95, wait = 50 } = {}) => { const f = Math.floor((ms - wait) / step); if (f < 0 || f > 7) return; pic(c, `bkDust${f}`, x, S.G + y - w * 0.17, w, w * 0.41, a, 0, flip ? -1 : 1); };
  // 飛び散る岩。dir = 飛ぶ向き(-π/2 = 真上)・sp = 広がり
  const rocks = (c, S, x, y, z, ms, { n = 9, dir = -Math.PI / 2, sp = 2.4, sd = 0, life = 760, s = 0.12 } = {}) => msxFly(c, S, n, ms - STOP * 0.7, { k: G.rock, x, y, an: dir, sp, v: z * 1.15, g: z * 1.15, s: z * s, life, sd, spin: 7 });
  const sparks = (c, S, x, y, z, ms, { n = 12, dir = -Math.PI / 2, sp = 5, sd = 3, col = '#ffc860', life = 520 } = {}) => msxFly(c, S, n, ms - 20, { k: ['dot'], x, y, an: dir, sp, v: z, g: z * 0.8, s: z * 0.055, life, sd, c: col });
  // 駆ける時に後ろへ流れる風の筋。(x0 → x1)
  const wind = (c, S, x0, x1, y, h, a, { n = 5, w = 0.05, col = '#cfc4ff', sd = 0 } = {}) => { if (a <= 0.01 || Math.abs(x1 - x0) < 4) return; for (let i = 0; i < n; i++) { const v = y - h * (i + 0.5 * H(i + sd)) / n, A = msxLp(x0, x1, H(i * 5 + sd) * 0.45), B = msxLp(x1, x0, H(i * 9 + sd) * 0.22), m = msxLp(A, B, 0.62), z = S.ah * w * (0.5 + H(i * 3 + sd)); for (const [k, q, al, t] of [['halo', 1, a, col], ['flat', 0.26, a * 0.8, '']]) { msxStrip(c, [[A, v], [m, v]], 0.3, z * q, k, 0, al, t); msxStrip(c, [[m, v], [B, v]], z * q, 0.2, k, al, 0, t); } } };
  // 雷1本 A → B。45ms ごとに形を替え、強い → 弱い → 強い → 細い余り、と消える。k = 'Y' 金・'V' 紫 / w = 太さ / arc = 細い絵 / keep = 消えずにまたたく
  const BEAT = [[0, 1, 1.12], [0, 1, 1], [1, 0.55, 0.7], [2, 1, 0.95], [2, 0.8, 0.8], [3, 0.4, 0.55], [4, 0.9, 0.7], [1, 0.35, 0.45], [3, 0.6, 0.45], [0, 0.25, 0.35]];
  const bolt = (c, A, B, w, ms, { k = 'Y', s = 0, arc = false, keep = false, slow = 1, a = 1 } = {}) => { if (ms < 0) return; const j0 = Math.floor(ms / 45 / slow), j = keep ? j0 % 7 : j0; if (j >= BEAT.length) return; const [f, al, th] = BEAT[j], L = G[`${arc ? 'arc' : 'bolt'}${k}`], l = Math.hypot(B[0] - A[0], B[1] - A[1]); if (l < 2) return; if (al < 0.75) c.add = 1; pic(c, L[(f + s) % L.length], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, w * (0.55 + 0.45 * th), l, al * a, Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.PI / 2, (j + s) % 2 ? -1 : 1); c.add = 0; };
  // 落ちた雷の、地面の照り返しと、はう雷
  const crawl = (c, S, x, w, ms, { k = 'Y' } = {}) => { const j = Math.floor(ms / 65), al = [1, 0.9, 0.6, 1, 0.45, 0.75, 0.3, 0.4, 0.15][j]; if (ms < 0 || !al) return; const f = 1 - msxPr(ms, 80, 560); c.add = 1; msxPic(c, 'orb', x, S.G + 2, w * 1.1, f, 0, 1.5, 0.3, k === 'Y' ? '#ffb02e' : '#7a5cff'); c.add = 0; const z = w * (0.65 + 0.35 * msxO3(ms / 200)); pic(c, G[`crawl${k}`][j % 3], x, S.G + 4, z, z * 0.35, al, 0, j % 2 ? -1 : 1); };
  // 空から落ちる雷ひとそろい(体の手前に置く)。w = 太さ・lean = 上のずれ・two = 重ねる2本目の色・arc = 細い雷の絵で描く。air は、まわりの空気が光る分(体の奥に置く)
  const strike = (c, S, x, y, w, ms, { k = 'Y', s = 0, lean = 0.1, two = '', slow = 1, arc = false } = {}) => { if (ms < 0) return; const top = S.G - S.H * 0.98 / (S.cz || 1); if (two) bolt(c, [x - w * lean, top], [x, y], w * 0.8, ms - 25, { k: two, s: s + 2, slow }); bolt(c, [x + w * lean, top], [x, y], arc ? w * 0.42 : w, ms, { k, s, slow, arc }); const f = 1 - msxPr(ms, 60, 200); c.add = 1; msxPic(c, 'orb', x, y - w * 0.05, w * 0.55 * (0.6 + 0.4 * f), f); c.add = 0; };
  const air = (c, S, x, y, z, ms, { k = 'Y', a = 1 } = {}) => { if (ms < 0) return; const f = [1, 1, 0.55, 0.9, 0.75, 0.4, 0.55, 0.3, 0.3, 0.18, 0.1][Math.floor(ms / 45)] || 0; if (!f) return; c.add = 1; msxPic(c, 'orb', x, y, z * 2.2, f * 0.62 * a, 0, 1, 1.35, k === 'Y' ? '#ffa62a' : '#7458ff'); c.add = 0; };
  // 体を走る電気
  const shocked = (c, x, y, h, ms, { k = 'Y', n = 3, dur = 620, s = 0 } = {}) => { if (ms < 0 || ms > dur) return; const j = Math.floor(ms / 70), a = 1 - msxPr(ms, dur * 0.55, dur * 0.45); for (let i = 0; i < n; i++) { const v = s + j * 13 + i * 5, a0 = H(v) * TAU, a1 = a0 + 1 + 1.2 * H(v + 1), r = h * (0.38 + 0.16 * H(v + 2)); bolt(c, [x + Math.cos(a0) * r * 0.8, y + Math.sin(a0) * r], [x + Math.cos(a1) * r * 0.8, y + Math.sin(a1) * r], h * 0.2, 60, { k, arc: true, s: v, a }); } };
  // 敵の今の場所 [x, 足もとの y]
  const foeAt = (S, q) => { const r = S.rx(q); return [S.tx + (r.x || 0), S.G + (r.y || 0)]; };
  // とどめの時: 敵は1発目で飛んでいくので、そのままだと、何度も当たる技の最後の一撃が空振りになる。構えから最後の一撃までを縮めて、最後の一撃を当たりに重ねる
  //   t0 = 縮め始める時刻(横を向く所)・at = 最後の一撃の時刻。音の時刻は、39-beat-quest-bout.jsx が row.ko を見て同じだけ動かす
  const finale = (row, t0, at) => { row.ko = [t0, at]; const w = row.koAt = (q) => (q <= t0 ? q : q >= 0 ? q + at : t0 + (q - t0) * (at - t0) / -t0), still = { x: 0, y: 0, sx: 1, sy: 1 }; for (const p of row.p) for (const k of ['b', 'f']) { const f = p[k]; if (f) p[k] = (c, S, q, ...a) => (S.fin && S.res === 'hit' ? f.call(p, c, { ...S, nowQ: w(q), nowR: w(q), rx: () => still }, w(q), ...a) : f.call(p, c, S, q, ...a)); } return row; };
  return { finale, H, TAU, STOP, need, pic, pow, msOf, live, POSE, body, track, actor, dim, star, core, ring, dust, rocks, sparks, wind, bolt, strike, air, crawl, shocked, foeAt };
})();
