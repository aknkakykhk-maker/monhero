// ── 合体技の場面 d08(ゴーレム + ライガー・社長 r1223-550 で、d10 の型から作り直し) ──
// 色は 氷の青(ライガー)と 溶岩の赤(ゴーレム)。5場面は 39-beat-quest-combo-cuts.jsx の型。ここにあるのは、氷の塊・凍っていく敵・割れる世界と、2体の動き
// 走る場面専用。共通の走りと同じ骨格を使い、毛の一枚ずつには白いふちを付けない。
// 氷の光が当たった立ち絵から胸の房を取り、脚の切り口が入らないように一度だけ抜く。
const beatQuestD08Coat = (X, o) => {
  const side = beatQuestTigerSide, base = side.kitOf(X, o, 'Tiger', 'ice');
  const key = 'd08:coat';
  if (X.turned.has(key)) return X.turned.get(key);
  const kit = { ...base, rim: 'transparent', pics: new Map() };
  const body = X.rig(X.bare(o, 'Tiger'), 'Tiger', 'ice').find((q) => q.n === 'body');
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = body.cv.width; c.height = body.cv.height;
  x.scale(c.width / 416, c.height / 330);
  x.clip(new Path2D('M127 3H306L360 89L343 112L370 170L323 150L339 220L289 201L252 326H155L109 186L53 221L78 164L65 99L37 104Q44 85 84 69L52 70Q73 44 127 3Z'));
  x.drawImage(body.cv, 0, 0, 416, 330);
  // 首の後ろは立ち絵の肩の毛を使い、背の上でまっすぐ切れないように毛先の形で抜く。
  const fringe = new Path2D('M-90 -76Q-246 -103 -341 -12L-280 -19Q-326 -2 -356 42Q-325 28 -295 35Q-314 42 -349 89Q-270 59 -209 102L-83 86Z');
  // 共通のたてがみの左上は頭から (-360, -270)。描画倍率が変わっても胸の位置をそろえる。
  for (const z of [0.38, 0.55, 0.75, 1]) {
    const mane = document.createElement('canvas');
    mane.width = Math.ceil(528 * z); mane.height = Math.ceil(628 * z);
    const m = mane.getContext('2d'); m.scale(z, z); m.translate(360, 270);
    m.drawImage(c, -354, -22, 517, 371);
    m.globalCompositeOperation = 'destination-in';
    const fade = m.createLinearGradient(0, -22, 0, 45);
    fade.addColorStop(0, '#0000'); fade.addColorStop(1, '#000');
    m.fillStyle = fade; m.fillRect(-360, -24, 540, 380);
    m.globalCompositeOperation = 'source-over';
    m.save(); m.clip(fringe); m.drawImage(body.cv, -539, -107, 616, 571); m.restore();
    kit.pics.set(`mane@${z}`, mane);
  }
  // 腰の毛の照りも一度だけ焼く。背の反りと腰の向きは毎コマ骨格から取る。
  const g = document.createElement('canvas').getContext('2d'), { C } = kit;
  g.canvas.width = 460; g.canvas.height = 270; g.translate(90, 160);
  const light = g.createRadialGradient(134, -154, 8, 130, -125, 260);
  [C.p0, C.e2, C.p2, C.p3].forEach((s, i) => light.addColorStop(i / 3, s));
  g.fillStyle = light;
  g.fill(new Path2D('M-82 -49Q0 -124 76 -146Q180 -151 312 -145Q362 -95 360 -30L340 39Q263 14 202 62L218 35Q166 48 139 72L151 49Q99 56 59 104L74 68Q46 92 10 101L22 56Q-8 50 -73 26Q-13 25 17 -3L-61 5L-17 -22Z'));
  const shade = g.createLinearGradient(66, -90, 92, 104);
  shade.addColorStop(0, C.p1 + '00'); shade.addColorStop(1, C.p4 + '90');
  g.fillStyle = shade; g.fill(new Path2D('M-40 -37Q39 -99 123 -91Q69 -54 39 -2L65 -20Q19 41 -56 32L-8 17L-38 10L-5 -6Z'));
  for (const [dx, dy, r] of [[4, -74, 0.25], [77, -111, 0.13], [126, -61, 0.16], [197, -104, 0.04]]) {
    g.save(); g.translate(dx, dy); g.rotate(-r);
    const sheen = g.createLinearGradient(4, -28, 100, 18);
    sheen.addColorStop(0, C.p0 + 'd8'); sheen.addColorStop(1, C.p1 + '00');
    g.fillStyle = sheen; g.fill(new Path2D('M-23 12Q25 -30 110 -14Q46 -10 22 26L30 8Z')); g.restore();
  }
  kit.back = g.canvas;
  side.warm(kit, ['side', 'roar']);
  X.turned.set(key, kit);
  return kit;
};
const beatQuestD08Run = (K, o, x, y, h, n, leap) => {
  const { X, g } = K, kit = beatQuestD08Coat(X, o), look = leap > 0 ? 'roar' : 'side';
  const p = beatQuestRunPose(n - Math.floor(n), { look }), z = h / X.boxOf('Tiger')[3];
  g.save(); g.translate(x, y); g.rotate(-0.17 * leap); g.scale(z, z); g.translate(28, 0);
  // 背と腰には続いた照りを置き、付け根の外へも毛先を流す。色は染めた子に合わせる。
  const coat = (T) => {
    const [a, b] = T.at(0.07, 0.2), [u, v] = T.at(0.63, -0.05);
    g.save(); g.translate(a, b); g.rotate(Math.atan2(v - b, u - a)); g.scale(Math.hypot(u - a, v - b) / 300, 1);
    g.drawImage(kit.back, -90, -160, 460, 270);
    g.restore();
  };
  beatQuestTigerSide.draw(g, kit, p, { look, rider: (T) => ({ leg: () => coat(T) }) });
  g.restore();
};
const BEAT_QUEST_D08_FACES = Object.freeze([['ice', 'side'], ['ice', 'roar'], ['ice', 'growl'], ['icy', 'sulk']]);
const BEAT_QUEST_SCENE_D08 = Object.freeze({
  flow: [0, 1, 2, 'N', [0, 5950], [5950, 6700, 3], [6700, 7500, 4]], again: [0, 5950], key: [4250, 5900], hits: [2350, 3950, 4680],
  stage: {
    sheets: ['fire', ...beatQuestPowerSheets(['Y'], ['hit']), 'pw:starB'],
    tex: beatQuestCutTex(['I', 'L']).concat('fxStormI', 'bgWorld', 'glacier', 'ice0', 'ice1', 'ice2', 'shard0', 'shard1', 'shard2', 'golem-lava', 'golem-glow', 'golemFist', ...beatQuestPowerTex(['Y'], ['hit']), ...beatQuestPowerTex(['B'], ['star'])),
    team: [['im', 'lava', 'glow'], ['im', 'ice', 'icy']], foe: ['im', 'mid', 'cold', 'frozen', 'hitI', 'hitL'],
    lit: { ice: ['#d8e0ff', '#d8faff', -13, -6], icy: ['#eef2ff', '#c8f6ff', -11, -5], glow: ['#ffdccc', '#ff9040', 13, -5], lava: ['#ffc4a4', '#ffa040', -11, -5], mid: ['#b49ad8', '#ffd0a8', -7, -6], cold: ['#a4c0f4', '#dcf8ff', -9, -4], frozen: ['#4c9cf4', '#ffffff', 0, -7, 1], hitI: ['#7cb8ff', '#e8fcff', -13, -2], hitL: ['#ff9470', '#ffe0a0', -13, -2] },
    warm: (X, A) => [...BEAT_QUEST_D08_FACES.map(([skin, k]) => () => beatQuestTigerFace(X, A.team[1].art, skin, k)), () => beatQuestD08Coat(X, A.team[1].art)],
    make: (Q) => { const { make, lin, hs, bg } = Q;
      const facet = (x, p, f) => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.closePath(); x.fillStyle = f; x.fill(); };
      // 氷の柱1本: 根もと (a,b)・長さ l・幅 w・かたむき r。左が明るく右が暗い面、まん中に光る稜線
      const spike = (x, a, b, l, w, r) => { x.save(); x.translate(a, b); x.rotate(r); const s = w * 0.5, k = w * 0.1, sh = [-s, 0, -s * 0.9, -l * 0.7, -s * 0.2, -l * 0.95, 0, -l, s * 0.3, -l * 0.92, s * 0.88, -l * 0.64, s, 0]; facet(x, sh, x.lg('#eefbff', '#6fbbec', '#16428f', l)); x.save(); x.beginPath(); for (let i = 0; i < sh.length; i += 2) x.lineTo(sh[i], sh[i + 1]); x.clip(); const q = x.createLinearGradient(-s, 0, s, 0); q.addColorStop(0, '#ffffffcc'); q.addColorStop(0.2, '#ffffff22'); q.addColorStop(0.5, '#bfeaff55'); q.addColorStop(0.56, '#0c2f7a66'); q.addColorStop(0.9, '#0c2f7a99'); q.addColorStop(1, '#8fdcffaa'); x.fillStyle = q; x.fillRect(-s, -l, w, l); x.save(); x.shadowColor = '#ccf7ff'; x.shadowBlur = Math.max(1, w * 0.07); x.strokeStyle = '#ffffffaa'; x.lineWidth = w * 0.05; for (let i = 0; i < 4; i++) { const u = hs(a + i * 3.7), v = hs(l + i * 5.1); x.beginPath(); x.moveTo((u - 0.5) * w * 0.8, -l * (0.1 + 0.3 * v)); x.lineTo((u - 0.4) * w * 0.7, -l * (0.4 + 0.45 * v)); x.stroke(); } x.restore(); x.restore(); const e = x.createLinearGradient(0, -l, 0, 0); e.addColorStop(0, '#ffffff'); e.addColorStop(0.6, '#d8f4ffaa'); e.addColorStop(1, '#d8f4ff00'); x.strokeStyle = e; x.lineWidth = Math.max(0.8, w * 0.03); x.lineJoin = 'round'; x.beginPath(); x.moveTo(-s, 0); x.lineTo(-s * 0.9, -l * 0.7); x.lineTo(-s * 0.2, -l * 0.95); x.lineTo(0, -l); x.lineTo(k, -l * 0.6); x.stroke(); x.restore(); };
      const withLg = (x) => { x.lg = (a, b, c, l) => { const q = x.createLinearGradient(0, -l, 0, 0); q.addColorStop(0, a); q.addColorStop(0.45, b); q.addColorStop(1, c); return q; }; return x; };
      const ice = (seed, n) => make(220, 260, (x) => { withLg(x); const list = []; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - 0.5 : 0; list.push([110 + u * 120, 258, (150 + 96 * hs(seed + i * 3)) * (1 - 0.95 * u * u), 46 + 24 * hs(seed + i * 5), u * 0.62 + (hs(seed + i * 7) - 0.5) * 0.16]); } list.sort((p, q) => q[2] - p[2]); for (const p of list) spike(x, ...p); });
      const shard = (seed) => make(120, 120, (x) => { const p = [], n = 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + hs(seed + i) * 0.8, r = 24 + 32 * hs(seed + i * 3); p.push(60 + Math.cos(a) * r * 0.62, 60 + Math.sin(a) * r * 1.04); } const m = [60 + 12 * (hs(seed) - 0.5), 60 + 12 * (hs(seed + 2) - 0.5)], c = ['#f6feff', '#a9e0ff', '#4d9ce4', '#2a62b8', '#7cc6f6']; for (let i = 0; i < n; i++) facet(x, [...m, p[i * 2], p[i * 2 + 1], p[(i * 2 + 2) % (n * 2)], p[(i * 2 + 3) % (n * 2)]], c[i]); x.strokeStyle = '#ffffff'; x.lineWidth = 2.4; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < n; i++) x.lineTo(p[i * 2], p[i * 2 + 1]); x.closePath(); x.stroke(); });
      return { ...beatQuestPowerCut(Q, ['Y', 'B']), ...beatQuestCutArt(Q, ['I', 'L'], { sky: ['#1c1470', '#4a50d0', '#a0e4ff', '#50a0e0', '#142c70'], sun: ['#100844', '#3c2c9c', '#78e0ff', '#1c6098', '#000000'], soil: { base: ['#2c5c9c00', '#28548c', '#163464', '#0a1838'], line: ['#d4f4ff', '#6cb4e4', '#2c64a8', '#102c60', '#a4e0ff'], near: ['#0c2454', '#081838', '#2c64a0', '#143468'] } }), ...beatQuestGolemArt(Q, 0, ['lava', 'glow']), ...beatQuestGolemFistArt(Q, 'lava'),
        // 敵を閉じこめる大きな氷: 面ごとに濃さと色がちがう。奥の面 → 中のひび → ふちの光
        glacier: () => make(720, 860, (x) => { const O = [[150, 60], [360, 12], [560, 70], [690, 280], [706, 560], [600, 800], [350, 850], [110, 806], [14, 560], [26, 260]], I = [[230, 170], [370, 120], [500, 190], [560, 380], [548, 600], [452, 716], [330, 736], [214, 690], [160, 520], [170, 310]], n = O.length, tone = ['#f4fdff', '#d2f1ff', '#9fd6fb', '#5ea9ea', '#2f73c8', '#1f56a6', '#2a66ba', '#6ab2ee', '#a8dcfc', '#dff6ff'], al = [0.8, 0.62, 0.5, 0.56, 0.66, 0.74, 0.7, 0.55, 0.46, 0.6]; x.lineJoin = 'round'; const face = (P, c0, c1, a) => { const q = x.createLinearGradient(P[0][0], P[0][1], P[2][0], P[2][1]); q.addColorStop(0, c0); q.addColorStop(1, c1); x.globalAlpha = a; x.fillStyle = q; x.beginPath(); P.forEach((p) => x.lineTo(...p)); x.closePath(); x.fill(); };
          face(I, '#bfeaff', '#3f8ddc', 0.3); for (let i = 0; i < n; i++) { const j = (i + 1) % n; face([O[i], O[j], I[j], I[i]], tone[i], tone[(i + 3) % n], al[i]); } const V = [365, 430]; for (const [i, a] of [[0, 0.24], [2, 0.12], [5, 0.2], [7, 0.1], [8, 0.2]]) face([I[i], I[(i + 1) % n], V], i < 3 || i > 7 ? '#ffffff' : '#1f56a6', '#9fd6fb', a); // 中の白いひびと、あわ
          x.lineCap = 'round'; for (let i = 0; i < 16; i++) { let a = 60 + 600 * hs(i * 3), b = 80 + 700 * hs(i * 5), d = hs(i * 7) * 6.283; x.globalAlpha = 0.3 + 0.4 * hs(i); x.strokeStyle = '#ffffff'; x.lineWidth = 1 + 2.4 * hs(i * 9); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 4; k++) { d += (hs(i * 11 + k) - 0.5) * 1.2; a += Math.cos(d) * 32; b += Math.sin(d) * 32; x.lineTo(a, b); } x.stroke(); } for (let i = 0; i < 40; i++) { x.globalAlpha = 0.5; x.fillStyle = '#ffffff'; x.beginPath(); x.arc(90 + 540 * hs(i * 4.3), 90 + 700 * hs(i * 6.1), 1 + 4 * hs(i * 8.7) ** 2, 0, 7); x.fill(); }
          for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = i < 3 || i > 7; x.strokeStyle = '#ffffff'; x.globalAlpha = k ? 0.95 : 0.4; x.lineWidth = k ? 5 : 3; x.beginPath(); x.moveTo(...O[i]); x.lineTo(...O[j]); x.stroke(); x.globalAlpha = k ? 0.6 : 0.25; x.lineWidth = 2.4; x.beginPath(); x.moveTo(...O[i]); x.lineTo(...I[i]); x.lineTo(...I[j]); x.stroke(); } x.globalAlpha = 0.75; x.save(); x.shadowColor = '#ccf7ff'; x.shadowBlur = 6; for (const P of [[[196, 250], [232, 214], [206, 420], [182, 440]], [[250, 200], [268, 186], [248, 330], [234, 342]]]) { x.fillStyle = '#ffffff'; x.beginPath(); P.forEach((p) => x.lineTo(...p)); x.fill(); } x.restore(); }),
        // 割れる前の、凍りついた世界: 左は氷の青、右は溶岩の赤に照らされる
        bgWorld: () => (bg ? make(bg.naturalWidth * 0.6, bg.naturalHeight * 0.6, (x, w, h) => { x.drawImage(bg, 0, 0, w, h); x.globalCompositeOperation = 'saturation'; x.fillStyle = 'rgba(100,110,130,.85)'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.fillStyle = lin(x, h, [[0, '#1c4ca4'], [0.45, '#7cb8ec'], [0.6, '#b4dcfc'], [1, '#2c64b0']]); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; const q = x.createLinearGradient(w * 0.32, 0, w * 0.68, 0); q.addColorStop(0, '#0c5cb4'); q.addColorStop(0.45, '#0c3c7400'); q.addColorStop(0.55, '#74200800'); q.addColorStop(1, '#d83c14'); x.fillStyle = q; x.fillRect(0, 0, w, h); }) : null),
        ice0: () => ice(3, 5), ice1: () => ice(21, 4), ice2: () => ice(47, 6), shard0: () => shard(5), shard1: () => shard(19), shard2: () => shard(37) }; },
  },
  num: (t, wide) => (wide ? t < 2800 ? [0.09, 0.12, 0.62] : [t < 4680 ? 0.115 : 0.17, 0.17, 0.75] /* 左上: 氷の塊・ゴーレムの頭・「飛ばす」に重ならない所 */ : [0.5, t < 4680 ? 0.91 : 0.13, t < 3950 ? 0.72 : 0.85]),
  se: [[0, 'k-gust-1', -2], [180, 'k-whip-1', -4], [420, 'mb-p-glint', -5], [850, 'k-gust-2', -2], [900, 'k-foot-1', -4], [1080, 'k-foot-2', -5], [1281, 'k-foot-1', -5], [1420, 'mb-p-leap', -2], [1660, 'mb-p-breath-in-l', 0], [1860, 'mb-p-roar', -1], [1900, 'bt2-b-ice', -5], [2350, 'mb-p-ice-hit', -1], [2354, 'mb-p-ice-in', 0], [2360, 'k-body-2', -2], [2820, 'low-2', -4], [3000, 'mb-p-stomp', -2], [3480, 'k-gust-1', -1], [3620, 'k-whip-1', 0], [3950, 'k-fist-2', 2], [3954, 'low-2', 0], [4040, 'mb-p-crack', -4], [4530, 'k-gust-1', 1], [4600, 'mb-p-crack', -3], [4680, 'k-palm-1', 1], [4682, 'k-fist-2', 2], [4684, 'low-3', 1], [4740, 'k-blast-1', -1], [4800, 'mb-p-ice-hit', -2], [5500, 'mb-p-stomp', -1], [5530, 'mb-p-glint', -4], [5990, 'k-gust-1', -6], [6960, 'mb-p-stomp', -2]],
  draw: (K0, at) => {
    const t = at < 4250 ? at : at - 200; // 3950〜4250 は、こぶしが当たるカット。その後(D・E)の時刻は、200 引いた数で書いてある
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, back, cl, cap, T, rnd, X, cx, pic, light, limp, needle } = K, C = beatQuestCutKit(K, t, ['I', 'L']), { storm, breakWorld, M, D2, ez, jolt, noFoe, cover, lines, shine, dirt, comet, puffs, lite } = C, { cat: tigerAt } = beatQuestTigerKit(K), { steps } = beatQuestRunKit(K), { golem, fistAt, jab: fist } = beatQuestGolemKit(K), P = beatQuestPowerKit(K), [, ti] = cap.map((q) => q.art), foe = K.A.foe;
    // 傾いた拳を縮める時に、石の面の間の線を飛び飛びに拾わない。
    const jab = (...args) => { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; fist(...args); g.restore(); };
    const cat = (x, y, h, o = {}) => tigerAt(ti, x, y, h, { skin: 'ice', ...o }), rock = (x, y, h, o = {}) => golem(x, y, h, { skin: 'lava', ...o }), mouthOf = (x, y, h) => [x + h * 0.27, y - h * 0.63];
    // 地面から生える氷
    const grow = (i, x, y, w, p, o = {}) => { if (p > 0) { const h = w * 1.18 * back(cl(p)); pic(`ice${i % 3}`, x, y - h / 2 + w * 0.05, w, h, { flip: i % 2 > 0, ...o }); } };
    // 足から凍っていく敵。k 0〜1 … 凍った高さ。境い目は、ぎざぎざの霜
    const freeze = (x, y, h, k, o = {}) => { limp(foe, x, y, h, { skin: 'mid', ...o }); if (k <= 0) return; g.save(); if (k < 1) { g.beginPath(); g.moveTo(x - h, y + h * 0.1); for (let i = 0; i <= 14; i++) g.lineTo(x + (i / 14 - 0.5) * h * 2, y - h * k - h * 0.07 * (i % 2 ? 1 : -0.6) * (0.5 + rnd(i))); g.lineTo(x + h, y + h * 0.1); g.clip(); } limp(foe, x, y, h, { skin: 'frozen', ...o, white: Math.max(o.white || 0, 0.3) }); pic('glacier', x + h * 0.02, y - h * 0.5, h * 1.0, h * 1.2, { a: 0.9 }); g.restore(); if (k < 1) { light('gI', x, y - h * k, h * 0.5, 0.9, 0.3); for (let i = 0; i < 6; i++) pic(`shard${i % 3}`, x + (i - 2.5) * h * 0.15 + Math.sin(t / 40 + i) * h * 0.02, y - h * k - h * 0.05 * rnd(i + K.tick), h * (0.07 + 0.05 * rnd(i)), 0, { rot: t / 80 + i }); } };
    // 大きな氷に閉じこめられた敵
    const iced = (x, y, h, s = 1, w = 0, spikes = 5) => { limp(foe, x, y, h, { skin: 'frozen', bend: 0.05, rot: 0.03, white: 0.25 }); pic('glacier', x + h * 0.02, y - h * 0.5, h * 1.12 * s, h * 1.3 * s, { a: 0.92 }); if (w > 0) pic('glacier', x + h * 0.02, y - h * 0.5, h * 1.12 * s, h * 1.3 * s, { a: w, op: 'lighter' }); for (let i = 0; i < spikes; i++) grow(i, x + (i - 2) * h * 0.24, y + h * 0.12, h * (0.36 + 0.1 * rnd(i)), 1, { rot: (i - 2) * 0.14 }); };

    // 殴られた氷のひび: 当てた所から、氷の上を枝分かれして走る。中から溶岩の色がもれる。eh … 敵の高さ / p … のびた長さ
    const cracks = (x, y, eh, p, al = 1) => { if (p <= 0) return; const L = Array.from({ length: lite ? 5 : 7 }, (_, i) => { const an = Math.PI + (i - (lite ? 2 : 3)) * 0.42 + 0.2 * (rnd(i) - 0.5), l = eh * (0.42 + 0.4 * rnd(i * 3 + 1)) * p, a = [[x, y]]; for (let k = 1; k <= 5; k++) { const u = k / 5, j = (k % 2 ? 1 : -1) * eh * 0.035 * (0.5 + rnd(i * 7 + k)); a.push([x + Math.cos(an) * l * u - Math.sin(an) * j, y + Math.sin(an) * l * u + Math.cos(an) * j]); } return a; });
      g.save(); g.globalAlpha *= al; for (const [c, w] of [['#c42a0c', 0.024], ['#ffb04a', 0.014], ['#fff6dc', 0.006]]) { g.fillStyle = c; for (const a of L) { const n = a.length - 1, [ex, ey] = a[n], d = Math.hypot(ex - x, ey - y) || 1, nx = -(ey - y) / d, ny = (ex - x) / d, side = (m) => a.map(([u, v], k) => { const q = m * eh * w * (1 - k / n) * (k % 2 ? 1.25 : 0.8); return [u + nx * q, v + ny * q]; }); g.beginPath(); for (const v of [...side(1), ...side(-1).reverse()]) g.lineTo(...v); g.fill(); } } g.restore(); }; // 先へ行くほど細い面

    // A 開き: 氷の青のライガーと、溶岩の赤のゴーレム
    if (t < 850) { C.open({
      // 技名の下へ顔を出す。横は左上と右下、縦は中央で上下に向き合う。
      up: { at: [wide ? 0.38 : 0.42, 0.32], h: wide ? 1.24 : Math.min(1, H * 0.48 / M), draw: ({ x, y, h, on, beat }) => cat(x - (wide ? W * 0.245 : 0) - M * 0.1, y + h * 0.655, h, { look: on ? 'growl' : 'side', rot: 0.05 + 0.02 * Math.sin(t / 60), side: 0.6, pose: { head: [-0.03 * beat, 0, 6 * beat], el: [0.08 * Math.sin(t / 70)], er: [-0.08 * Math.sin(t / 70)] } }) },
      dn: { at: [wide ? 0.68 : 0.55, 0.77], h: 1.95, draw: ({ x, y, h, beat }) => { const hot = seg(t, 250, 420), fx = x + M * 0.2, fy = y + M * mix(0.75, 0.24, back(seg(t, 200, 380))) - M * 0.03 * beat; rock(x - M * 0.06, y + h * 0.8 + M * 0.02 * beat, h, { look: -0.6, nod: 0.25 + 0.2 * beat, rot: -0.03 - 0.012 * Math.sin(t / 60) });
        // 胸の前へ突き上げた、焼けたこぶし
        pic('fxRingL', fx, fy, M * 0.95 * hot, 0, { rot: t / 160, a: hot, op: 'lighter' }); jab(x + M * 0.6, y + M * 1.05, fx, fy, M * (0.62 + 0.05 * beat), { flip: true });  } } }); return; }

    if (t < 1650) { // B ライガーが、凍る草原を横から跳びこんでくる
      // 体は 39-beat-quest-combo-rig-run.jsx。1周 0.38 秒。4回目に地面をけった形(のびきった体)のまま、斜め上へ跳ぶ
      const gy = H * (wide ? 0.88 : 0.82), enter = out(seg(t, 850, 1080)), leap = ez(seg(t, 1380, 1650)), n = t < 1384 ? (t - 890) / 380 : 1.3 + 0.13 * out(seg(t, 1384, 1650)), h0 = wide ? M * 0.96 : Math.min(M * 0.80, H * 0.54) /* 背の低い画面でも、頭が上で切れない */, h = h0 * (1 + 0.06 * leap), up = wide ? M * 0.08 : Math.min(M * 0.3, Math.max(0, gy - h0 * 1.14 + M * 0.04)), x = W * (mix(-0.75, wide ? 0.46 : 0.345, enter) + (wide ? 0.12 : 0.0) * inn(leap)), y = gy + H * 0.02 - up * 0.62 * Math.sin(leap * Math.PI * 0.6), S = t < 1700 ? steps('Tiger', x, h0, (t - 890) / 380, { keep: 1.5 }).filter(([, age]) => t - age * 380 > 850 && t - age * 380 < 1384) : []; jolt(1, 0.006 + 0.014 * Math.max(0, 1 - Math.min(9, ...S.map((q) => q[1])) * 5));
      C.rush({ t0: 850, gy, draw: () => { pic('gI', W * 0.86, H * 0.42, M * 1.5, 0, { a: 0.8, op: 'lighter' });
        for (let i = 0; i < 3; i++) pic('fxFlameI', x - M * (0.5 + 0.2 * i), y - h * (0.3 + 0.08 * i), M * (0.95 - 0.12 * i), 0, { rot: -1.15 + 0.12 * Math.sin(t / 50 + i), a: 0.7 * enter, op: 'lighter' }); comet('I', x - M * 0.3, y - h * 0.36, M * 1.35, 0.95);
        // けった足の所から、氷の柱が後ろへ生える
        const iceAt = (u, age, F, k, back2) => { for (let i = 0; i < 5; i++) if ((i < 3) === back2) grow(i + k, u - M * (0.04 + 0.13 * (i % 3) + (i > 2 ? 0.05 : 0)), gy + H * (back2 ? 0.02 : 0.05), M * (back2 ? 0.4 + 0.24 * rnd(i + k * 3) : 0.2 + 0.12 * rnd(i + k * 3)) * (F === 'hind' ? 1.1 : 0.9), cl((age - 0.05 * i) * 7), { rot: 0.34 - 0.1 * i, a: 1 - cl((age - 1.1) / 0.4) }); };
        for (const [u, age, F, k] of S) iceAt(u, age, F, k, true);
        for (let i = 0; i < 8; i++) { const e = t - 1384 - 14 * i; if (e > 0) grow(i, x + M * (0.42 - 0.2 * i) - e * M * 0.0016, gy + H * (0.03 + 0.03 * rnd(i * 3)), M * (0.44 + 0.34 * rnd(i * 5 + 1)), cl(e / 70), { rot: 0.36 - 0.05 * i }); } // 跳ぶ瞬間: けった力で、地面から氷が突き上がる
        beatQuestD08Run(K, ti, x, y, h, n, leap);
        for (const [u, age, F, k] of S) { iceAt(u, age, F, k, false); const p = cl(age / 0.8), q = out(p); if (p < 1) { for (let i = 0; i < 3; i++) pic(`${BEAT_QUEST_COMBO_INKS.I.puff}${(i + k) & 1}`, u - M * (0.04 + 0.12 * i) * q, y - M * (0.03 + 0.14 * p * rnd(i + k * 3)), M * (0.12 + 0.22 * q), 0, { a: 0.85 * (1 - p), rot: i + p * 2 }); for (let i = 0; i < 5; i++) { const b = -0.5 - 2.2 * rnd(i * 3 + k); pic(`shard${i % 3}`, u + Math.cos(b) * M * 0.45 * q, y + Math.sin(b) * M * 0.42 * q + M * 0.4 * p * p, M * (0.04 + 0.06 * rnd(i * 7 + k)), 0, { rot: i + p * 7, a: 1 - p ** 3 }); } } }
        for (let i = 0; i < (lite ? 7 : 14); i++) { const v = (rnd(i) + t / 420) % 1; pic(`shard${i % 3}`, W * (1.15 - 1.35 * v), H * (0.12 + 0.8 * rnd(i * 7)), M * (0.03 + 0.12 * rnd(i * 3) ** 2), 0, { rot: t / 90 + i }); } } }); return; }

    if (t < 2800) { // C1 上から跳びこみざまに、口から太い氷の嵐。敵は足から凍って、がちんと固まる
      const blow = seg(t, 1850, 1930) * (1 - seg(t, 2350, 2450)), reach = out(seg(t, 1850, 1990)), inh = ez(seg(t, 1660, 1830)) * (1 - seg(t, 1850, 1900)), k = ez(seg(t, 1980, 2330)), shut = back(seg(t, 2330, 2400));
      C.strike({ t0: 1650, h0: 2350, t1: 2800, tilt: wide ? -0.03 : -0.07, power: 0.07, ink: 'I',
        back: () => { const e = out(seg(t, 2560, 2700)) + 0.12 * seg(t, 2640, 2800); if (e > 0) { const z = 1 + (wide ? 0.25 : 0.55) * e, fx = W * (wide ? 0.72 : 0.63), fy = H * (wide ? 0.6 : 0.7); g.translate(mix(fx, cx + M * 0.02, e), fy - H * (wide ? 0 : 0.17) * e); g.rotate(0.07 * e); g.scale(z, z); g.translate(-fx, -fy); } /* 固まった氷へ寄る */ cover('bgI', 1.5, -W * 0.08, -H * 0.05); if (blow > 0) lines(wide ? Math.PI : Math.PI + 0.9, lite ? 4 : 8, 0.6 * blow, 2.2); },
        foe: { at: wide ? [0.72, 0.86, 1.0] : [0.63, 0.9, 0.86], push: 0.02, mark: t < 1840 ? '!' : '', pose: () => ({}), draw: (s) => { const h = s.eh, sh = Math.sin(t / 28); g.translate(0, h * 0.5); if (!s.hit) freeze(0, 0, h, k, { bend: 0.1 + 0.22 * blow + 0.04 * sh * blow, rot: 0.03 + 0.06 * blow, wob: 0.15 * blow }); else iced(0, 0, h, 0.7 + 0.3 * shut, s.kick * 0.8); } },
        act: (s) => { const rot = (wide ? 0.04 : 0.3) * (0.4 + 0.6 * reach) - 0.1 * inh, h = M * (wide ? 1.1 : 0.98), x = W * (wide ? 0.24 : 0.31) - M * 0.06 * inh + M * 0.03 * blow - W * 0.5 * (1 - out(seg(t, 1650, 1760))) - (wide ? W * 0.75 : M * 1.35) * inn(seg(t, 2540, 2660)), y = wide ? H * 0.9 : Math.max(H * 0.53, M * 1.06), rx = h * 0.27, ry = -h * 0.61, mx = x + rx * Math.cos(rot) - ry * Math.sin(rot), my = y + rx * Math.sin(rot) + ry * Math.cos(rot), tx = s.ex, ty = s.ey - s.eh * (0.2 + 0.4 * k), an = Math.atan2(ty - my, tx - mx), len = Math.hypot(W, H) * (wide ? 0.8 : 0.9);
          for (let i = 0; i < 6; i++) grow(i, s.ex + (i - 2.5) * M * 0.2, s.ey + M * 0.1, M * (0.22 + 0.16 * rnd(i)), seg(t, 1980 + 50 * i, 2150 + 50 * i)); s.dim(); const gust = (al) => storm(mx, my, len, an, reach, blow * al, { c: 'I', w: wide ? 0.8 : 1 }); gust(1); s.bad(); // 敵は嵐の手前。足から凍るのが見える
          if (inh > 0) for (let i = 0; i < 18; i++) { const v = 1 - ((rnd(i) + t / 260) % 1), e = an + (rnd(i * 3) - 0.5) * 2; needle(mx, my, e, M * 0.8 * v, M * (0.8 * v + 0.25), M * 0.03, inh * (1 - v)); }
          comet('I', x - M * 0.2, y - h * 0.5, M * 1.1, 0.9 * (1 - cl(s.q * 2)));
          pic('gW', x + h * 0.02, y - h * 0.55, h * 1.7, h * 1.5, { a: 0.4, op: 'lighter' });
          cat(x, y, h, { look: 'roar', rot: rot + 0.012 * Math.sin(t / 15), sy: 1 + 0.04 * inh - 0.03 * blow, pose: { head: [0.05 * blow - 0.12 * inh, -16 * blow + 14 * inh, 0], ...(wide ? { fl: [0.3], bl: [-0.35], br: [-0.25] } : { fl: [1.2, -10, -20], fr: [0.7], bl: [-0.9], br: [-0.6] }), tail: [-0.3 + 0.1 * Math.sin(t / 50)], el: [0.45 * blow], er: [0.4 * blow] } });
          light('gW', mx, my, M * 0.12, blow); if (blow > 0.5 && t > 1960) { for (let i = 0; i < 8; i++) { const v = (rnd(i) + t / 260) % 1, e = -0.4 - 2.4 * rnd(i * 3); pic(`icy${i % 2}`, tx + Math.cos(e) * M * (0.3 + 0.5 * v), ty + M * 0.2 + Math.sin(e) * M * 0.35 * v, M * (0.12 + 0.24 * v), 0, { a: 0.8 * (1 - v), rot: i + v * 2 }); } }
          if (s.hit) { pic('fxRingI', s.ex, s.ey - s.eh * 0.5, M * (0.9 + 1.4 * out(s.q * 1.6)), 0, { a: 0.8 * (1 - cl(s.q * 1.8)), op: 'lighter' }); shine(s.ex, s.ey - s.eh * 0.5, 14, 0.5 + 0.4 * s.q, 1.4, 1 - cl(s.q * 2), 0.06); dirt(s.ex, s.ey - s.eh * 0.3, 18, M * 1.1, s.q, 40, 'shard'); } } }); return; }

    if (t < 3500) { // C2 ゴーレムが、ひざを沈めて体ごとひねる。こぶしが赤く焼ける
      const e = seg(t, 2800, 3500), sink = ez(seg(t, 2790, 3040)), tw = ez(seg(t, 2880, 3230)), pull = ez(seg(t, 2830, 3060)), z = mix(2.3, 1.04, pull) + 0.1 * e, h = M * (wide ? 1.0 : 1.2), x = W * mix(0.5, 0.4, tw), y = H * (wide ? 0.98 : 0.86), R = [mix(0.35, 2.5, tw), mix(-1.3, 0.72, tw), mix(0.8, 1, tw), mix(1.5, 1.55, tw), tw < 0.5 ? 1 : 0], rot = -0.1 * tw, [ax, ay] = fistAt(0, 0, h, -1, R, sink), fx = x + ax * Math.cos(rot - 0.04 * tw) - ay * Math.sin(rot - 0.04 * tw), fy = y + ax * Math.sin(rot - 0.04 * tw) + ay * Math.cos(rot - 0.04 * tw); jolt(tw, 0.007); jolt(1 - Math.abs(seg(t, 2990, 3140) * 2 - 1), 0.03);
      const hot = Math.max(tw, seg(t, 2800, 2880) * 0.7); g.save(); g.translate(cx, H * mix(0.52, 0.55, pull)); g.rotate(mix(-0.16, 0.05, pull)); g.scale(z, z); g.translate(-mix(fx - M * 0.08, cx, pull), -mix(fy - M * 0.1, H * 0.55, pull)); cover('bgL', 1.6, -W * 0.05, -H * 0.02); pic('fxPanL', fx, fy, D2() * 1.1, D2() * 1.1, { a: 0.75 * hot });
      for (let i = 0; i < (lite ? 8 : 18); i++) { const v = 1 - ((rnd(i) + t / 420) % 1); needle(fx, fy, i / 18 * 6.283 + 1.2 * v, M * 0.9 * v + M * 0.12, M * (0.9 * v + 0.4), M * 0.045, hot * (1 - v)); }
      pic('fxFlameL', x - M * 0.42, y - M * 0.42, M * 1.2, 0, { a: 0.9 * hot, op: 'lighter' }); pic('fxFlameL', x + M * 0.42, y - M * 0.36, M * 1.05, 0, { a: 0.8 * hot, op: 'lighter', flip: true }); K.shadow(x, h * 0.36, 0.5, y);
      pic('fxSwirlL', fx, fy, M * (0.6 + 0.4 * tw), 0, { rot: -t / 120, a: hot, op: 'lighter' }); pic('fxFlameL', fx, fy - M * 0.16, M * 0.6 * hot, 0, { a: hot, op: 'lighter' });
      rock(x, y, h, { crouch: 0.85 * sink, twist: -0.04 * tw, rot, heat: 0.5 * hot, look: 0.7 * tw, nod: 0.35 * tw, L: [mix(0.1, 0.15, tw), mix(-0.6, -1.3, tw), mix(1, 0.75, tw), 1.15, 1], R });
      light('gO', fx, fy, M * 0.3 * hot, 0.6); dirt(x, y, 14, M * 1.0, seg(t, 2990, 3500), 20); for (let i = 0; i < 8; i++) { const v = seg(t, 2990, 3350); if (v > 0) pic(`lav${i % 2}`, x + (i - 3.5) * M * 0.22 * (0.6 + v), y - M * 0.04 * v, M * (0.18 + 0.3 * v), 0, { a: 0.9 * (1 - v), rot: i }); } g.restore(); if (t < 2850) K.fill('#ffc08a', 0.7 * (1 - seg(t, 2800, 2850))); return; }

    if (at >= 3950 && at < 4250) { // C4 こぶしが、氷の敵へ横からめりこむ。氷にひびが走る(割れるのは、次のとどめ)
      const ms = at - 3950, q = ms / 300, kick = 1 - cl(ms / 200), [qx, qy] = P.squash(ms, 0.3), gy = H * (wide ? 0.95 : 0.55), eh = M * (wide ? 0.86 : 0.6), ex = W * (wide ? 0.4 : 0.29) - M * 0.07 * out(P.after(ms) / 200), h = M * (wide ? 1.3 : 0.92), x = W * (wide ? 0.72 : 0.85), y = H * (wide ? 1.08 : 0.87) /* 縦は、下から突き上げる */, tx = ex + eh * 0.44, ty = gy - eh * 0.52, z = 1.04 + 0.12 * kick;
      P.quake(ms, 0.16); g.save(); g.translate(cx, H / 2); g.rotate(-0.03); g.scale(z, z); g.translate(-cx, -H / 2); cover('bgL', 1.6, W * 0.06, -H * 0.03); P.hush(ms, 0.4, '#240208', 110, 260);
      K.shadow(ex, eh * 0.4, 0.5, gy + M * 0.03); K.shadow(x, h * 0.36, 0.5, y); P.flare(tx, ty, ms, { r: 1.15, s: 3 }); P.blow(tx, ty, gy, ms, { r: 0.68, n: 8, s: 21, ring: 'fxRingL' }); /* 輪は、敵とゴーレムの後ろへ(氷が白く飛ばない) */
      g.save(); g.translate(ex, gy); g.rotate(-0.07 * out(ms / 60)); g.scale(qy, qx); iced(0, 0, eh, 1, P.stopped(ms) ? 0.3 : 0, 5); g.restore();
      cracks(tx - M * 0.05, ty, eh, out(cl((ms - 20) / 150)));
      dirt(tx - M * 0.1, ty, 20, M * 1.15, q * 0.8, 40, 'shard');
      pic('fxFlameL', x + M * 0.36, y - M * 0.5, M * 1.1, 0, { a: 0.85, op: 'lighter', flip: true });
      rock(x, y, h, { look: -0.8, nod: 0.3, rot: -0.12, twist: -0.1, heat: 0.4, L: [0.4, 0.2, 0.3, 0.4], R: [0.5, -1.2, 0.8, 1.1, 1] }); jab(x - h * 0.3, y - h * 0.72, tx + M * 0.05, ty, M * (wide ? 0.56 : 0.37), {});
      if (ms < 160) pic('pwStar', tx - M * 0.02, ty, M * 1.05, 0, { rot: 0.3, a: 1 - cl((ms - 80) / 80) }); g.restore(); return; }

    if (t < 4050) { // C3 体ごとひねって打つ。こぶしが手前へ迫って、画面を覆う
      const p = seg(t, 3500, 3985), sw = out(cl(p / 0.16)), go = cl((p - 0.14) / 0.8) ** 1.6, h = M * mix(1.25, 1.5, go), x = W * mix(0.4, 0.34, go), y = H * mix(wide ? 1.0 : 0.86, wide ? 1.05 : 0.84, go), big = mix(1.55, 2.2, sw) + (wide ? 3.0 : 2.35) * go ** 1.5, rot = mix(-0.1, 0.2, sw) - 0.06 * go, P = [mix(2.5, 0.5, sw), mix(0.72, -1.35, sw), mix(1, 0.4, sw), big, 1], [ax, ay] = fistAt(0, 0, h, -1, P, 0.15), hx = x + ax * Math.cos(rot) - ay * Math.sin(rot) - h * 0.043 * big, hy = y + ax * Math.sin(rot) + ay * Math.cos(rot); jolt(1, 0.008 + 0.035 * go); g.save(); g.translate(cx, H / 2); g.rotate(0.05 + 0.1 * sw); g.scale(1 + 0.15 * go, 1 + 0.15 * go); g.translate(-cx, -H / 2); const hide = go > 0.93 /* こぶしが画面を覆ったら、奥は描かない */; cover('fxPanL', 1.5, W * 0.12, H * 0.06); if (!hide) shine(hx, hy, lite ? 9 : 12, 0.4, 1.9, 0.8, 0.1);
      if (!hide) { pic('fxFlameL', x - M * 0.45, y - M * 0.5, M * 1.3, 0, { a: 0.9, op: 'lighter' }); pic('fxFlameL', x + M * 0.5, y - M * 0.45, M * 1.2, 0, { a: 0.8, op: 'lighter', flip: true }); }
      P[2] = 0.3; P[3] = 0.4; if (!hide) rock(x, y, h, { rot, twist: mix(-0.04, 0.1, sw), heat: mix(0.55, 0.42, sw), look: 0.5, nod: 0.4, crouch: 0.6 * (1 - sw) + 0.15, L: [mix(0.15, 2.1, sw), mix(-1.3, 1.1, sw), mix(0.75, 1, sw), 1.1], R: P });
      if (sw > 0.5) { K.fill('#2c0406', 0.3 + 0.35 * go); const r = h * 0.235 * big, fx = mix(hx - M * 0.06, wide ? hx : W * 0.52, go), fy = mix(hy, H * 0.55, go); if (go < 0.62) pic('fxRingL', fx, fy, r * (1.7 + 0.5 * go), 0, { a: 0.95, op: 'lighter', rot: t / 90 }); for (let i = 0; i < 12; i++) needle(fx, fy, i / 12 * 6.283 + rnd(i + K.tick), r * 0.45, r * 1.25, M * 0.07, 0.95); jab(mix(x + h * 0.27, fx + r * 0.42, go), mix(y - h * 0.62, fy - r * 1.2, go), fx, fy, r * 1.12, { flip: true }); if (go > 0.15 && go < 0.7) for (let i = 0; i < 4; i++) { const e = -0.6 + i * 1.25 + rnd(i), v = (t / 260 + rnd(i * 3)) % 1; pic('fxTailL', fx + Math.cos(e) * r * (0.5 + 0.2 * v), fy + Math.sin(e) * r * (0.45 + 0.2 * v), r * 0.4, 0, { rot: e - 0.8, a: 0.8 * (1 - v), op: 'lighter' }); } } g.restore(); return; }

    if (t < 5250) { // D とどめ: 青と赤の割れ目がぶつかり、世界ごと割れる
      const by = H * (wide ? 0.5 : 0.44), eh = M * 0.72, HIT = 4480;
      const world = () => { cover('bgWorld', 1.35, 0, -H * 0.04); light('gW', cx, by, M * 0.6, 0.35); iced(cx, by + eh * 0.55, eh, 1, 0, 0); cracks(cx + eh * 0.38, by + eh * 0.03, eh, 1); for (let i = 0; i < 6; i++) grow(i + 1, W * (0.04 + 0.184 * i), H * (0.9 + 0.12 * Math.abs(i / 2.5 - 1) + 0.03 * rnd(i * 5)), M * (0.5 + 0.36 * Math.abs(i / 2.5 - 1) + 0.12 * rnd(i * 7)), 1); };
      // 割れ目: 左から青、右から赤。ぎざぎざに裂けながら進み、まん中でぶつかる
      const rift = (p) => { for (const [c, m, i0] of [['I', -1, 0], ['L', 1, 40]]) { const ink = BEAT_QUEST_COMBO_INKS[c], N = 16, n = p * N, dx = -m * W * 0.78, dy = -m * M * 0.22, L = Math.hypot(dx, dy) * 1.04, th = Math.atan2(dy, dx), Z = M * 0.6, zig = (k) => (k % 2 ? 1 : -1) * M * 0.03 * (0.4 + rnd(i0 + k * 5)) * (k >= N ? 0 : 1);
        const pt = (v) => { const k = Math.min(N - 1, Math.floor(v)), u = v / N, px = L * u, py = (0.116 - 0.221 * Math.sin(Math.PI * u)) * Z + mix(zig(k), zig(k + 1), v - k); return [cx - dx + px * Math.cos(th) - py * Math.sin(th), by - dy + px * Math.sin(th) + py * Math.cos(th)]; }, hd = pt(n);
        const gash = (w, col, sd) => { const up = [], dn = []; for (let k = 0; k <= Math.ceil(n * 2); k++) { const v = Math.min(k / 2, n), [px, py] = pt(v), q = M * w * (0.12 + 0.88 * (1 - v / (n + 0.6)) ** 0.7) * (0.8 + 0.4 * rnd(i0 + sd + k * 3)); up.push([px, py - q]); dn.unshift([px, py + q * (0.8 + 0.4 * rnd(i0 + k * 7))]); } g.fillStyle = col; g.beginPath(); for (const v of [...up, ...dn]) g.lineTo(...v); g.fill(); };
        light(ink.glow === 'gF' ? 'gO' : 'gI', mix(cx + m * W * 0.6, cx, p * 0.6), by + m * M * 0.1, M * 0.6, 0.9);
        for (let k = 2; k < n - 1; k += 2) { const [px, py] = pt(k), d = k % 4 ? 1 : -1, l = M * (0.14 + 0.2 * rnd(i0 + k * 11)); for (const [col, w, z] of [[ink.claw[1], 0.024, 1], ['#ffffff', 0.012, 0.92]]) { g.fillStyle = col; g.beginPath(); g.moveTo(px - M * w, py); g.lineTo(px + M * w, py); g.lineTo(px - m * l * 0.3 + M * w * 0.7, py + d * l * 0.5 * z); g.lineTo(px - m * l * 0.22, py + d * l * z); g.lineTo(px - m * l * 0.3 - M * w * 0.7, py + d * l * 0.55 * z); g.fill(); } }
        const im = X.tex(`fxClaw${c}`); if (im) { g.save(); g.translate(cx - dx, by - dy); g.rotate(th); for (const [z, al, op] of [[0.9, 0.45, 'lighter'], [0.6, 1, 'source-over'], [0.6, 0.5, 'lighter']]) { g.globalAlpha = al; g.globalCompositeOperation = op; g.drawImage(im, 0, 0, im.width * p, im.height, 0, -M * z * 0.42, L * p, M * z); } g.restore(); } // d10 の X と同じ、太い光の線
        gash(0.085, ink.claw[0], 0); gash(0.055, '#05020f', 9); // その芯が、暗く裂ける
        for (let k = 0; k < 7; k++) { const v = (rnd(k + i0) + t / 170) % 1; pic(`${c === 'I' ? 'shard' : 'stone'}${k % 3}`, hd[0] + m * M * 0.45 * v, hd[1] - M * (0.05 + 0.35 * rnd(k * 3)) * v + M * 0.2 * v * v, M * 0.07, 0, { rot: t / 60 + k, a: 1 - v }); } if (p < 1) { light('gW', hd[0], hd[1], M * 0.2, 1); shine(hd[0], hd[1], 9, 0.04, 0.4, 0.9, 0.05); } } };
      C.finish({ t0: 4050, go: 4330, hit: HIT, t1: 5250, by, pop: 0, rays: false, swirl: 0.45 * seg(t, HIT + 250, HIT + 430) /* 光のすじは P.flare が出す。うずは、世界の破片が開いてから */,
        hush: ({ q, eye }) => { const f = H * (wide ? 0.97 : 0.82), cz = wide ? 1.0 : 0.8, ry = wide ? 1.12 : 0.86; for (const [c, u] of [['gI', 0.18], ['gF', 0.82], ['gI', 0.5]]) pic(c, W * u, f, M * 1.5, M * 0.5, { a: 0.75, op: 'lighter' }); const iy = wide ? H * 0.88 : by + M * 0.04, ih = M * (wide ? 0.74 : 0.6); iced(cx, iy, ih); cracks(cx + ih * 0.38, iy - ih * 0.52, ih, 1, 0.8 + 0.2 * Math.sin(t / 45)); cat(W * mix(0.14, 0.2, q), f, M * cz, { look: 'side', rot: -0.14 * eye, sy: 1 - 0.1 * eye, pose: { head: [0.1, -10, 12 * eye], fl: [0.3], tail: [-0.4] } }); rock(W * mix(0.86, 0.79, q), f + H * 0.01, M * ry, { look: -0.8, nod: 0.35, crouch: 0.75 * eye, rot: -0.05 * eye, heat: 0.5, L: [0.1, -1.35, 0.75, 1.25, 1], R: [0.1, -1.2, 0.75, 1.15, 1] }); },
        late: true,
        boom: (s) => { breakWorld('d08', () => { world(); rift(1); }, cx, by, -1); },
        cross: (s) => { if (s.hit) { breakWorld('d08', world, cx, by, s.still ? 0 : out(seg(t, HIT + 90, 5100)) * 0.7 + 0.3 * seg(t, HIT + 90, 5100)); dirt(cx, by + M * 0.15, 26, M * 1.5, s.e, 90, 'shard'); const ms = t - HIT; P.hush(ms, 0.46, '#0c1488', 120, 220); P.flare(cx + M * 0.05, by, ms, { r: 0.95, s: 2 }); pic('pwStarB', cx - M * 0.3, by, M * 1.5, 0, { rot: 0.4, a: 1 - cl((ms - 80) / 160) }); return; } /* 左から青、右から橙の星が、敵の所で重なる */ world(); rift(ez(s.draw)); if (s.draw > 0.75) light('gW', cx, by, M * 0.5 * (s.draw - 0.75) * 4, 1); },
        draw: ({ hit, land, e }) => { if (!hit) return; const ms = t - HIT; if (ms < 160) pic('pwStar', cx, by + M * 0.06, M * 0.44, 0, { rot: 0.2, a: 1 - cl((ms - 80) / 80) }); const y = H * (wide ? 1.0 : 0.88), r = land, sq = 0.08 * Math.sin(land * Math.PI); cat(W * mix(-0.1, 0.2, out(r)), y, M * 0.78, { look: 'roar', rot: 0.2 * (1 - r), sy: 1 - sq, pose: { fl: [0.9 * (1 - r) + 0.2], bl: [-0.6 * (1 - r)], tail: [-0.5], el: [0.4 * (1 - e)], er: [0.35 * (1 - e)] } }); rock(W * mix(1.2, 0.8, out(r)), y + H * 0.005, M * 0.86, { look: -0.7, rot: -0.12 * (1 - r), twist: -0.1, sy: 1 - sq, heat: 0.4 * (1 - e), L: [mix(1.2, 0.35, r), mix(0.2, -1.45, r), 0.6, mix(1.2, 2.1, Math.sin(cl(r * 1.4) * 1.57)), 1], R: [0.5, 0.3] }); } }); return; }

    // E 結び
    if (t <= 5750 /* 台詞を待つ間は、区切りちょうどの絵で待つ */) { C.stance({ t0: 5250, t1: 5750, glint: [W * 0.82, H * 0.27], shadow: [[-0.23, 0.25], [0.1, 0.34]], draw: ({ y, hop, duo, gust, flap, land, br }) => { const sq = 0.05 * Math.sin(land * Math.PI);
      rock(cx + M * 0.15, y - hop - H * 0.01, M * 1.2, { rot: -0.05, sy: 1 + 0.01 * br - sq, look: 0.45 * duo, heat: 0.5 * duo, L: [mix(0.4, 2.5, duo), mix(-0.6, 1.25, duo), 1, 1.3], R: [0.25, 0.1] }); cat(cx - M * 0.24, y + H * 0.02 - hop, M * 0.84, { flip: false, look: 'side', rot: 0.05, sy: 1 + 0.015 * br - sq, pose: { head: [0.1 * duo, -8, -8 * duo], tail: [-0.28 + 0.12 * flap], fl: [0.35 * duo, 0, -10 * duo], el: [0.18 * gust + 0.08 * flap], er: [0.2 * gust + 0.07 * flap] } }); } }); return; }
    { // 割った面: そっぽを向くライガー「……ふん」→ 大きくうなずくゴーレム「……うむ」
      const fy = H * 0.42, sn = back(seg(t, 5770, 5930)), dip = seg(t, 6560, 7060), nod = Math.sin(dip * Math.PI) ** 0.7, say = ez(seg(t, 6500, 6620)), br = Math.sin(T / 260), top = H * (wide ? 0.02 : 0.15), hT = M * mix(1.34, 1.04, say), hG = M * mix(1.5, 1.95, say), xT = cx - M * mix(0.08, 0.2, say), xG = cx + M * mix(0.3, 0.17, say), thud = Math.sin(seg(t, 6780, 6920) * Math.PI); jolt(1 - seg(t, 5760, 5860), 0.03); jolt(thud, 0.03);
      C.faces({ fy, cut: cx + M * mix(0.12, -0.06, say) });
      if (thud > 0) shine(xG, fy, 12, 0.7, 1.4, 0.7 * thud, 0.05);
      rock(xG, top + hG * 0.99 + M * mix(0.05, 0, say) + M * 0.06 * nod, hG, { skin: 'glow', look: -0.35 * (1 - say), nod: 2.4 * nod, rot: 0.03 * nod, sy: 1 + 0.008 * br - 0.02 * nod, L: [-0.12, -1.5, 1.2, 1.05, 1], R: [0.02, -1.5, 1.15, 1.05, 1] });
      cat(xT, H * (wide ? 1.12 : mix(0.98, 1.0, say)), hT, { skin: 'icy', flip: false, look: 'sulk', side: 0.7, rot: -0.04 * sn, sy: 1 + 0.012 * br, pose: { head: [0.13 * sn + 0.02 * br, -4 * sn, -14 * sn], tail: [-0.35 + 0.3 * Math.sin(T / 170)], el: [0.1 * Math.sin(T / 190)], er: [-0.08 * Math.sin(T / 190)] } });
      for (const [c, u] of [['I', 0], ['L', 1]]) for (let i = 0; i < (lite ? 1 : 2); i++) pic(`fxFlame${c}`, u ? W * (1.03 - 0.12 * i) : W * (-0.03 + 0.12 * i), H * (0.7 + 0.08 * i), M * (0.62 + 0.05 * Math.sin(T / 80 + i + u)), 0, { a: 0.95, op: 'lighter', flip: u > 0 }); // 足もとから上がる、青と赤の炎
      if (sn > 0 && say < 1) { const huff = seg(t, 5880, 6300), y = H * (wide ? 1.12 : 0.98) - hT * 0.6; for (let i = 0; i < 7; i++) { const v = huff > 0 && huff < 1 ? cl(huff * 1.3 - 0.05 * i) : (T / 900 + i / 7) % 1, q = huff > 0 && huff < 1 ? 1 : 0.45; pic(`icy${i % 2}`, xT - hT * (0.24 + 0.3 * out(v) * (0.5 + 0.5 * rnd(i))), y + hT * (0.05 * rnd(i * 3) + 0.1 * v), M * (0.08 + 0.24 * v) * (0.6 + 0.6 * q), 0, { a: q * (1 - v) * (1 - say), rot: i + v }); } } // 鼻を鳴らす息
      if (dip > 0) for (let i = 0; i < (lite ? 10 : 22); i++) { const v = cl(seg(t, 6700, 7250) * 1.25 - 0.012 * i); if (v > 0 && v < 1) { const sd = i % 2 ? 1 : -1, u = sd * (0.2 + 0.24 * rnd(i)); pic(`stone${i % 3}`, xG + u * hG * (1 + 0.35 * v), top + hG * (0.2 + 0.06 * rnd(i * 3)) + M * (0.8 * v * v - 0.16 * v), M * (0.04 + 0.08 * rnd(i * 7) ** 2), 0, { rot: i + v * 6, a: 1 - v ** 3 }); } } // うなずくと、肩から石の粉
    }
  } });
