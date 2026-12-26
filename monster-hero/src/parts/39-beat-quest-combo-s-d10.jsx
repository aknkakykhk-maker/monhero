// ── 合体技の場面 d10(ライガー + ハム・社長 r1223-454 で作り直し) ──
// ハムの顔(beatQuestD10Face)と後ろ姿(beatQuestD10Back)は 39-beat-quest-combo-rig-hamx.jsx
// 雷を受けて黒こげの敵(目の場所は子によってちがうので、目は描き替えず、すすで目立たなくする)。体の面と、ふちの残り火は見えるようにして、だれが倒れているか分かる
const beatQuestD10Down = (X, o) => { if (!o) return o; const box = X.turned || (X.turned = new Map()); if (box.has('d10:down')) return box.get('d10:down').o; const im = X.skin(o, 'char'), w = im.width || im.naturalWidth, h = im.height || im.naturalHeight, u = w / (o.im.naturalWidth || o.im.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, h); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(58,42,42,.56)'; x.fillRect(0, 0, w, h); const lit = x.createLinearGradient(o.r[0] * u, 0, (o.r[0] + o.r[2]) * u, 0); lit.addColorStop(0, 'rgba(255,220,170,.2)'); lit.addColorStop(0.45, 'rgba(255,220,170,0)'); x.fillStyle = lit; x.fillRect(0, 0, w, h);
  const rim = document.createElement('canvas'), d = o.r[3] * u * 0.011; rim.width = w; rim.height = h; const y = rim.getContext('2d'); y.drawImage(im, 0, 0, w, h); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#ffb27a'; y.fillRect(0, 0, w, h); y.globalCompositeOperation = 'destination-out'; y.drawImage(im, d, d * 0.8, w, h); x.globalAlpha = 0.85; x.drawImage(rim, 0, 0); // ふちの残り火
  const down = { ...o, im: cv, r: o.r.map((v) => v * u) }; const keep = {}; Object.defineProperty(keep, 'o', { value: down }); keep.cv = cv; box.set('d10:down', keep); return down; };
// この組だけの絵: ひたいの光の槍・雷雲・星・すす・おならの雲
const beatQuestD10Art = ({ make, hs, puff }) => {
  // 光の槍: 右がとがった先。根もとは筆のかすれ
  const lance = () => make(1000, 300, (x, w, h) => { const c = h / 2, shape = (k, x0) => { x.beginPath(); x.moveTo(w * 0.985, c); x.bezierCurveTo(w * 0.84, c - 34 * k, w * 0.62, c - 82 * k, w * x0, c - 104 * k); for (let i = 1; i < 14; i++) x.lineTo(w * (x0 + (i % 2 ? 0.02 + 0.2 * hs(i * 3.1) : -0.04 * hs(i))), c + (-104 + 208 * i / 14) * k); x.lineTo(w * x0, c + 104 * k); x.bezierCurveTo(w * 0.62, c + 82 * k, w * 0.84, c + 34 * k, w * 0.985, c); };
    x.save(); x.shadowColor = '#2f8cff'; x.shadowBlur = 32; x.fillStyle = '#2f8cff'; x.globalAlpha = 0.8; shape(1.12, 0.1); x.fill(); x.restore(); x.globalAlpha = 1; const q = x.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#1433b800'); q.addColorStop(0.3, '#1c48d8'); q.addColorStop(0.7, '#2f8cff'); q.addColorStop(1, '#b6f0ff'); x.fillStyle = q; shape(1, 0.08); x.fill(); const q2 = x.createLinearGradient(0, 0, w, 0); q2.addColorStop(0.1, '#5fc4ff00'); q2.addColorStop(0.45, '#6fd0ff'); q2.addColorStop(1, '#ffffff'); x.fillStyle = q2; shape(0.66, 0.2); x.fill(); const q3 = x.createLinearGradient(0, 0, w, 0); q3.addColorStop(0.2, '#ffffff00'); q3.addColorStop(0.55, '#ffffff'); x.fillStyle = q3; shape(0.34, 0.26); x.fill();
    for (let i = 0; i < 70; i++) { const u = 0.08 + 0.66 * hs(i * 3.7), k = (1 - u) * 118 * (hs(i * 5.9) * 2 - 1), l = 60 + 190 * hs(i * 2.3); x.globalAlpha = 0.65; x.strokeStyle = i % 3 ? '#d4f6ff' : '#1433b8'; x.lineWidth = 1 + 4 * hs(i * 9.1); x.beginPath(); x.moveTo(w * u, c + k); x.lineTo(w * u + l, c + k * Math.max(0, 1 - l / (w * (1 - u)))); x.stroke(); } });
  const star = () => make(120, 120, (x) => { const path = (r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = r * (i % 2 ? 0.5 : 1); x.lineTo(60 + Math.cos(a) * k, 60 + Math.sin(a) * k); } x.closePath(); }; x.lineJoin = 'round'; const f = x.createLinearGradient(0, 14, 0, 104); f.addColorStop(0, '#fff6b0'); f.addColorStop(0.5, '#ffd23a'); f.addColorStop(1, '#f09a1a'); path(44); x.strokeStyle = '#b86410'; x.lineWidth = 14; x.stroke(); x.strokeStyle = f; x.lineWidth = 8; x.stroke(); x.fillStyle = f; x.fill(); });
  // おならの雲: くすんだ黄みどり〜黄土色のもこもこ。はしは薄くすける
  const gas = Object.fromEntries([[29, ['#a08430', '#dcc258', '#f8eaa8']], [47, ['#a87f34', '#dcb45a', '#f8e0a4']], [71, ['#98903c', '#c6c060', '#ece8a8']]].map(([seed, col], i) => [`gas${i}`, () => make(220, 220, (x) => { x.drawImage(puff(seed, col), 0, 0); x.globalCompositeOperation = 'destination-in'; const q = x.createRadialGradient(110, 110, 40, 110, 110, 104); q.addColorStop(0, '#000000f0'); q.addColorStop(0.5, '#000000d8'); q.addColorStop(0.8, '#00000070'); q.addColorStop(1, '#00000000'); x.fillStyle = q; x.fillRect(0, 0, 220, 220); })]));
  return { star, lance, thn0: () => puff(19, ['#23263c', '#4c5676', '#a8b2cc']), thn1: () => puff(83, ['#1c1f34', '#434d6c', '#97a2c0']), soot0: () => puff(41, ['#2a2228', '#5c5058', '#9c9098']), soot1: () => puff(77, ['#241d24', '#50454e', '#8c8088']), smk0: () => puff(31, ['#9a96a0', '#dcd8e0', '#ffffff']), smk1: () => puff(67, ['#8c8894', '#ccc8d2', '#ffffff']), ...gas };
};
// 立ち絵の色だけを使って、横を向いた時の後ろ脚と口元を整える。準備中に光・表情ごとに一度。
const beatQuestD10Tiger = (X, o, skin, look) => {
  const box = X.turned || (X.turned = new Map()), key = 'd10:' + skin + ':' + look;
  if (box.has(key)) return box.get(key).swap;
  if (!o || look === 'sulk') return beatQuestTigerFace(X, o, skin, look);
  const rig = X.rig(X.bare(o, 'Tiger'), 'Tiger', skin);
  let src = X;
  if (look === 'roar' || look === 'growl') {
    // 共通の口が線の色を拾う1画素 (456,395) は毛の色と混じる。
    // 下絵の写しで、開いた口に隠れるこの1点だけ口の内側の色に寄せる。顔や牙の輪郭はそのまま。
    const head = rig.find((q) => q.n === 'head'), [a, b, w, h] = head.b;
    const cv = document.createElement('canvas'); cv.width = head.cv.width; cv.height = head.cv.height;
    const g = cv.getContext('2d'), dx = (x) => Math.round((x - a) * cv.width / w), dy = (y) => Math.round((y - b) * cv.height / h);
    g.drawImage(head.cv, 0, 0);
    g.imageSmoothingEnabled = false; g.globalAlpha = 0.85;
    g.drawImage(head.cv, dx(503), dy(358), 1, 1, dx(456), dy(395), 1, 1);
    src = { ...X, rig: () => rig.map((q) => q === head ? { ...head, cv } : q) };
  }
  const face = beatQuestTigerFace(src, o, skin, look);
  // 横を向く時だけ、尾と脚に残った隣の部位を除き、腰から腿まで同じ毛並みをつなぐ。
  // 体の描き分けは顔と別なので、光ごとに一度だけ用意する。
  const pair = beatQuestTurn(X, o, 'Tiger', skin, 'd10legs', {
    tail: { paint: (g) => { g.globalCompositeOperation = 'destination-out'; g.fill(new Path2D('M668 576L686 576Q708 652 722 695H668Z')); } },
    br: { paint: (g) => {
      const { cv, b } = rig.find((q) => q.n === 'br');
      g.clearRect(640, 595, 70, 145);
      g.drawImage(cv, 0, (731 - b[1]) * cv.height / b[3], cv.width, 24 * cv.height / b[3], b[0], 635, b[2], 120);
    } },
  });
  if (!pair.body && face.body) {
    const { b } = rig.find((q) => q.n === 'body'), [a, y, w, h] = b;
    const cv = face.body, c = document.createElement('canvas');
    c.width = cv.width; c.height = cv.height;
    const g = c.getContext('2d'); g.scale(c.width / w, c.height / h); g.translate(-a, -y);
    g.clip(new Path2D('M290 374H697L691 484C717 537 715 583 704 640Q700 663 701 683Q682 678 670 699C648 653 621 669 590 665Q570 662 564 644L542 710H290Z'));
    g.drawImage(cv, ...b);
    // 胸毛を避けて、腰は横へ、腿は足の白い毛に重なる位置まで伸ばす。
    for (let j = Math.floor((487 - y) * c.height / h); j < c.height; j++) {
      const v = y + j * h / c.height, k = Math.min(1, Math.max(0, (v - 585) / 75)), u = 646 - 58 * k, r = 688 - 28 * k, t = v - 0.44 * Math.max(0, v - 597);
      g.drawImage(cv, (u - a) * cv.width / w, (t - y) * cv.height / h, (r - u) * cv.width / w, 2, u, v, 714 - u, 2 * h / c.height);
    }
    pair.body = c;
  }
  const swap = { ...face, ...pair };
  box.set(key, { swap });
  return swap;
};
const BEAT_QUEST_D10_FACES = Object.freeze([[0, 'cool', 'side'], [0, 'cool', 'roar'], [1, 'warm', 'side'], [1, 'warm', 'yell'], [1, 'warm', 'grit'], [0, 'im', 'roar'], [0, 'im', 'growl'], [1, 'im', 'side'], [1, 'im', 'gasp'], [1, 'im', 'yell'], [1, 'im', 'grit'], [0, 'im', 'sulk'], [0, 'zap', 'roar'], [0, 'zap', 'side']]);
const BEAT_QUEST_SCENE_D10 = Object.freeze({
flow: [0, 1, 2, 3, 'N', [0, 3800], [3800, 4860, 4, 1060], [4860, 5600, 5, 740], [5600, 8000], [8000, 8750, 6, 1650], [8750, 9550, 7, 1650]], again: [2600, 7750], key: [5600, 7560], hits: [1240, 2040, 3080, 6800],
  stage: {
    sheets: ['fire', ...beatQuestPowerSheets(['Y'], ['bolt', 'hit']), 'pw:starB'],
    tex: beatQuestCutTex(['B', 'O']).filter((k) => !/^(fx(Claw|Swirl|Ball)[BO]|bgO|bgD|wave|gL|gC)$/.test(k)) /* この話で使わない絵は作らない */.concat(...beatQuestPowerTex(['Y'], ['bolt', 'hit']), ...beatQuestPowerTex(['B'], ['star']), 'gC', 'gO', 'gas0', 'gas1', 'gas2', 'lance', 'star', 'thn0', 'thn1', 'gY', 'dust0', 'smk0', 'smk1', 'soot0', 'soot1'),
    rigs: { Ham: BEAT_QUEST_HAM_RIG }, team: [['im', 'cool'], ['im', 'warm']], foe: ['im', 'mid', 'hitB', 'hitO', 'char', 'gold', 'gas10'],
    lit: { cool: ['#c4c8ff', '#7fe4ff', -11, -5], warm: ['#ffdcc0', '#ffd060', -11, -5], mid: ['#b49ad8', '#ffd0a8', -7, -6], hitB: ['#9db4ff', '#c8f6ff', -13, -2], hitO: ['#ffb08a', '#fff0b0', -13, -2], char: ['#8d8092', '#ffe2a0', -8, -7], gold: ['#ffe9a0', '#ffffff', -10, -8], gas10: ['#e2d890', '#f4ecb4', -7, -6], zap: ['#c0b4ff', '#ffe27a', 9, -9] },
    warm: (X, A) => [() => beatQuestHamKit({ X, A, mix: (a, b, p) => a + (b - a) * p }).taper(A.team[1].art, 'warm', 1), ...BEAT_QUEST_D10_FACES.map(([i, skin, k]) => () => i ? beatQuestD10Face(X, A.team[i].art, i, skin, k) : beatQuestD10Tiger(X, A.team[i].art, skin, k)), () => beatQuestRunBake(X, A.team[0].art, 'Tiger', 'cool'), () => beatQuestD10Back(X, A.team[1].art, 'warm'), () => beatQuestD10Down(X, A.foe)],
    make: (Q) => ({ ...beatQuestPowerCut(Q, ['Y', 'B']), ...beatQuestCutArt(Q, ['B', 'O']), ...beatQuestD10Art(Q) }),
  },
  num: (t, wide) => (t < 1800 ? [wide ? 0.82 : 0.72, wide ? 0.82 : 0.7, 0.75] : t < 2600 ? [wide ? 0.14 : 0.3, wide ? 0.2 : 0.86, 0.75] : t < 6800 ? [wide ? 0.86 : 0.74, wide ? 0.38 : 0.88, 0.8] : [wide ? (t < 8000 ? 0.8 : 0.85) : 0.43 /* 右上の「飛ばす」に触れない所 */, wide ? (t < 8000 ? 0.82 : 0.26) : 0.12, wide && t >= 8000 ? 0.85 : 1.1]),
  // しーん(3800〜4860)は、音も止める
  se: [[0, 'k-gust-1', -2], [120, 'k-whip-1', -4], [300, 'mb-p-glint', -5], [610, 'k-gust-2', -2], [650, 'k-foot-1', -4], [820, 'k-foot-2', -4], [1010, 'k-foot-1', -4], [1110, 'k-whip-1', -1], [1240, 'k-thrust-2', 2], [1244, 'low-1', 0], [1960, 'k-gust-1', -1], [2040, 'k-fist-2', 2], [2044, 'low-2', 1], [2620, 'mb-p-charge-e', -3], [2790, 'mb-p-zap', -2], [3080, 'k-bolt-2', 3], [3082, 'low-1', 3], [4870, 'mb-p-boing', -2], [5420, 'mb-p-spin', -4], [5630, 'mb-p-breath-in', -2], [5900, 'mb-p-onara-s', 0], [6240, 'mb-p-onara-l', 2], [6800, 'mb-p-bonk', -3], [7540, 'mb-p-thud', 0], [8030, 'mb-p-stomp', -2], [8770, 'mb-p-leap-l', -4], [9010, 'k-body-1', -2]],
  draw: (K0, t) => {
    const K = beatQuestStageKit(K0), { g, W, H, wide, seg, mix, out, inn, light, back, cl, cap, T, rnd, X, cx, pic, limp, needle } = K, { ham, punch } = beatQuestHamKit(K), C = beatQuestCutKit(K, t, ['B', 'O']), { claws, impact, M, ez, jolt, noFoe, cover, dirt, comet, puffs } = C, { cat: tigerAt } = beatQuestTigerKit(K), { run, steps } = beatQuestRunKit(K), P = beatQuestPowerKit(K), I = BEAT_QUEST_COMBO_INKS, [ti, ha] = cap.map((q) => q.art), foe = K.A.foe;
    const cat = (x, y, h, o = {}) => {
      const swap = beatQuestD10Tiger(X, ti, o.skin || 'cool', o.look || 'side');
      tigerAt(ti, x, y, h, { skin: 'cool', ...o, swap });
    };
    const hare = (x, y, h, { look = 'side', skin = 'warm', flip = true, pose = {}, ...o } = {}) => ham(ha, x, y, h, { flip, skin, swap: look ? beatQuestD10Face(X, ha, 1, skin, look) : null, pose: look ? { ...pose, head: [(pose.head || [])[0] || 0, ((pose.head || [])[1] || 0) - 12, (pose.head || [])[2] || 0], el: [(pose.el || [])[0] || 0, -4, 0, 0.88, 1], er: [(pose.er || [])[0] || 0, -14, 0, 1, 1] } : pose, ...o });

    // A 開き: 青いライガーと橙のハムの顔。目が相手を見て、火花
    if (t < 600) { C.open({ end: 600, hit: 290,
      up: { at: [0.42, 0.275], h: 1.62, draw: ({ x, y, h, on, beat }) => cat(x - M * 0.1, y + h * 0.655, h, { look: on ? 'roar' : 'side', rot: 0.05 + 0.02 * Math.sin(t / 60), side: 0.6, pose: { head: [-0.03 * beat, 0, 6 * beat], el: [0.08 * Math.sin(t / 70)], er: [-0.08 * Math.sin(t / 70)] } }) },
      dn: { at: [0.56, 0.765], h: 2.0, draw: ({ x, y, h, on, beat }) => hare(x, y + h * 0.6, h, { flip: false, look: on ? 'yell' : 'side', rot: -0.05 - 0.02 * Math.sin(t / 60), pose: { head: [0.03 * beat] }, armL: { a: 0.5, curl: 0.2 }, armR: { a: 0.7, curl: 0.3 } }) } }); return; }

    // 敵を、まん中で回して描く(どの子が来ても、たおれる・起きる・飛ぶが同じ形になる)。fw … 横幅 ÷ 高さ
    const fw = foe ? Math.min(1.25, foe.r[2] / foe.r[3]) : 1, bad = (x, y, h, rot, o = {}) => { const { who = foe, ...q } = o; g.save(); g.translate(x, y); g.rotate(rot); limp(who, 0, h / 2, h, { skin: 'mid', ...q }); g.restore(); }, zap = (x1, y1, x2, y2, w, a, s = 0) => { const l = Math.hypot(x2 - x1, y2 - y1); pic(`pwArcY${Math.floor(rnd(K.tick * 3 + s) * 5)}`, (x1 + x2) / 2, (y1 + y2) / 2, Math.max(w, l * 0.3), l * 1.05, { a, op: a < 0.75 ? 'lighter' : undefined, rot: Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2, flip: rnd(K.tick + s * 7) > 0.5 }); }, horn = (x, y, r, a) => { light('gY', x, y, r * 0.9, 0.6 * a); for (let i = 0; i < 3; i++) zap(x - r, y + r * 0.1, x + r, y - r * 0.12 * i, r * 0.9, a, i); for (let i = 0; i < 4; i++) zap(x + (i % 2 ? 1 : -1) * r, y, x + (i % 2 ? 1 : -1) * r * (1.2 + 0.7 * rnd(K.tick + i)), y - r * (0.5 + 0.9 * rnd(K.tick + i * 5)), r * 0.5, a, i + 9); };

    if (t < 1800) { // B 走り → そのまま突き刺し: ひたいの角から、青い光の槍
      const HIT = 1240, hit = t >= HIT, leap = ez(seg(t, 1010, HIT)), q = seg(t, HIT, 1800), kick = hit ? 1 - seg(t, HIT, HIT + 200) : 0, stop = hit && t < HIT + 60, enter = out(seg(t, 600, 780)), gy = H * (wide ? 0.86 : 0.8), h = M * mix(0.98, wide ? 0.96 : 0.9, leap), n = Math.min((t - 640) / 370, 1.4), air = Math.sin(cl(leap * 0.8) * Math.PI * 0.55), ang = -0.42 * leap, dir = wide ? -0.3 : -0.6;
      const x = mix(-0.6 * W, wide ? cx - M * 0.3 : W * 0.46, enter) - M * 0.1 * leap + M * 0.05 * q, y = gy + H * 0.045 - H * 0.03 * air, ex = mix(W * 1.5, wide ? cx + M * 0.42 : W * 0.74, ez(seg(t, 900, 1200))) + M * 0.07 * q, ey = H * (wide ? 0.42 : 0.38) - H * 0.02 * q, ms = t - HIT, [qx, qy] = P.squash(ms, 0.5), tx = ex - Math.cos(dir) * M * 0.12, ty = ey - Math.sin(dir) * M * 0.12; P.quake(ms, 0.13); jolt(hit ? 0 : 1, 0.006);
      g.save(); g.translate(cx, H / 2); const z = 1 + 0.1 * kick + 0.05 * leap; g.scale(z, z); g.translate(-cx, -H / 2);
      C.rush({ t0: 600, gy, draw: () => { const hx = x + M * 0.14, hy = y - h * 1.0, L = M * mix(0.5, 1.55, leap), front = () => pic('lance', 0, 0, L, L * 0.3, { a: cl(leap * 1.6) * (1 - 0.5 * seg(q, 0.6, 1)) }), eh = M * 0.84;
        P.hush(ms, 0.42, '#0a0c34', 110, 220); comet('B', x - M * 0.3, y - h * 0.4, M * 1.1, 0.9); if (hit) P.flare(ex, ey, ms, { r: 0.9, c: 'B', s: 2 });
        const lx = mix(hx, ex + (M * 0.6 - L * 0.485) * Math.cos(dir), leap), ly = mix(hy, ey + (M * 0.6 - L * 0.485) * Math.sin(dir), leap); g.save(); g.translate(lx, ly); g.rotate(dir); front(); g.restore();
        if (hit) { const bx = ex + Math.cos(dir) * M * 0.3, by = ey + Math.sin(dir) * M * 0.3; if (ms > P.STOP) pic('fxBurstB', bx, by, M * (0.5 + 0.4 * out(q * 2)), 0, { rot: 0.4, a: 0.8 * (1 - cl(q * 1.6)), op: 'lighter' }); /* 槍が背中へぬけた光。当てた所の星より小さく */ for (let i = 0; i < 3; i++) { const p = out(cl(q * 1.4 - i * 0.12)); if (p > 0) { g.save(); g.translate(ex + Math.cos(dir) * M * (0.15 + 0.5 * p), ey + Math.sin(dir) * M * (0.15 + 0.5 * p)); g.rotate(dir); g.scale(0.36, 1); pic('fxRingB', 0, 0, M * (0.5 + 0.7 * p - 0.1 * i), 0, { a: 1 - p, op: 'lighter' }); g.restore(); } } }
        bad(ex, ey, eh, hit ? 0.5 - 0.1 * q : -0.05, { skin: hit ? 'hitB' : 'mid', white: hit && ms < 36 ? 1 : 0, bend: hit ? -0.55 + 0.15 * q : 0.05, wob: hit ? 0.25 * (1 - q) : 0.1, sx: hit ? 0.9 * qy : 1, sy: qx });
        if (!hit) K.mark('!', ex + eh * 0.1, ey - eh * 0.62, M * 0.17, { c: '#ffe04d', z: back(cl(seg(t, 1000, 1080))) });
        g.save(); g.translate(lx, ly); g.rotate(dir); g.beginPath(); g.rect(-L, -M, L + (hit ? L * 0.485 - M * 0.58 : L), M * 2); g.clip(); front(); g.restore(); if (hit) P.blow(tx, ty, gy, ms, { r: 0.8, c: 'B', n: 10, s: 9, ring: 'fxRingB' }); /* 輪は、ライガーの顔の後ろへ */
        g.save(); run(ti, 'Tiger', x, y, h, n, { skin: 'cool', look: leap > 0.2 ? 'roar' : 'side', rot: ang, ghost: 0.3 * (1 - leap) }); g.restore();
        if (leap < 0.2) for (const [u, age, F, k] of steps('Tiger', x, h, n)) { if (t - age * 370 < 600) continue; const p = cl(age / 0.9), e = out(p); for (let i = 0; i < 3; i++) pic(`${I.B.puff}${(i + k) & 1}`, u - M * (0.05 + 0.09 * i) * e, y - M * (0.03 + 0.12 * p * rnd(i + k * 3)), M * (0.1 + 0.2 * e), 0, { a: 0.9 * (1 - p), rot: i + p * 2 }); if (F === 'hind') dirt(u, y, 6, M * 0.5, p, k * 7); }
        if (hit) { if (ms < 160) pic('pwStarB', tx, ty, M * 0.95, 0, { rot: 0.5, a: 1 - cl((ms - 80) / 80) }); } } });
      g.restore(); return; }

    if (t < 2600) { // C ハムのパンチ: 飛んできた敵を、向こうから打ち返す
            C.strike({ t0: 1800, h0: 2040, t1: 2600, tilt: 0.06, power: 0.075, ink: 'O', foe: { at: wide ? [0.36, 0.9, 1.0] : [0.27, 0.735, 1.0], push: -0.06, shadow: false, pose: (s) => (s.hit ? { rot: -0.55 - 0.15 * s.q, bend: 0.5 - 0.1 * s.q, sx: (0.78 + 0.16 * s.q) * P.squash(t - 2040, 0.5)[1], sy: P.squash(t - 2040, 0.5)[0], wob: 0.3 * (1 - s.q) } : { rot: -1.2 + 0.7 * s.pre, bend: -0.2, skin: 'hitB' }) },
        back: () => { cover('fxPanO', 1.6, -W * 0.18, -H * 0.06); pic('turf', cx, H * 0.97, W * 1.6, H * 0.34); },
        act: (s) => { const { hit, pre, q, wind, go, ex, ey, eh } = s, x = (wide ? cx + M * 0.62 : W * 0.87) + M * 0.06 * wind - M * 0.06 * go + W * 0.3 * (1 - out(cl(pre * 4))), y = H * (wide ? 1.1 : 0.95), h = M * 1.5, sx = x - h * 0.13, sy = y - h * 0.44, fx = mix(sx, ex + M * 0.08, go), fy = mix(sy, ey - eh * 0.36, go);
          const ms = t - 2040; P.quake(ms, 0.15); P.hush(ms, 0.46, '#2a0a04', 130, 260); if (hit) P.flare(fx - M * 0.1, fy, ms, { r: 1.05, s: 4 }); g.save(); if (!hit) g.translate(-W * 0.5 * (1 - out(cl(pre * 1.6))), 0); s.bad(); g.restore(); if (go > 0) { g.save(); g.translate(x, 0); g.scale(-1, 1); comet('O', 0, y - h * 0.42, M * 1.0, 0.9 * (1 - 0.7 * q)); g.restore(); }
          if (hit) P.blow(fx - M * 0.14, fy, H * (wide ? 0.95 : 0.8), ms, { r: 0.95, n: 14, s: 30 }); /* 輪は、ハムの顔の後ろへ */
          hare(x, y, h, { flip: false, look: go > 0.2 || wind > 0.4 ? 'yell' : 'grit', rot: -0.13 * go + 0.2 * wind, sy: 1 - 0.06 * wind, pose: { hl: [-0.5 * go], hr: [0.6 * go], el: [-0.4 * go], er: [-0.45 * go], head: [-0.08 * go + 0.1 * wind] }, armL: go > 0.05 ? { a: 0.9, z: 0.01 } : { a: -0.2 - 0.3 * wind, curl: -0.3, front: true }, armR: { a: 0.4 + 0.7 * go, curl: 0.4 } });
          if (go > 0.05) { punch(ha, sx, sy, fx, fy, h * 0.22, M * mix(0.36, 1.05, go) * (1 - 0.08 * q), { skin: 'warm' }); if (hit) { if (ms < 160) pic('pwStar', fx - M * 0.14, fy, M * 1.05, 0, { rot: 0.3, a: 1 - cl((ms - 80) / 80) }); } } } }); return; }

    if (t < 3800) { // D 雷撃: 角の間に金の火花 → 雷雲から、太い稲妻が1本。大きい山
      const HIT = 3080, hit = t >= HIT, spark = ez(seg(t, 2600, 2760)), rise1 = out(seg(t, 2770, 2880)), up1 = rise1 * (1 - seg(t, 2960, 3060)), sky = seg(t, 2870, HIT) * (hit ? 0 : 1), pre = seg(t, 2600, HIT), q = seg(t, HIT, 3800), kick = hit ? 1 - seg(t, HIT, HIT + 320) : 0, stop = hit && t < HIT + 70, on = hit ? 1 - cl((q - 0.5) / 0.35) : 0, gy = H * (wide ? 0.84 : 0.8), ex = wide ? cx + M * 0.5 : W * 0.73, top = -H * 0.02, ms = t - HIT, my = gy - M * 0.4, [qx, qy] = P.squash(ms, 0.6); P.quake(ms, 0.19); g.save(); g.translate(cx, H / 2); const z = 1.03 + 0.12 * kick + 0.05 * pre; g.scale(z, z); g.translate(-cx, -H / 2);
      cover('bgB', 1.5, W * 0.05, -H * 0.06); K.fill('#080824', 0.62 - 0.16 * on); P.hush(ms, 0.4, '#04041a', 200, 320); if (on > 0 && ms > 200) { light('gY', ex, H * 0.36, M * 1.0, 0.34 * on); light('gY', ex, gy, M * 0.9, 0.5 * on, 0.4); }
      for (let i = 0; i < 15; i++) { const u = (i % 5 - 2) / 2, r = (i / 5) | 0; pic(`thn${i % 2}`, cx + M * 0.62 * u + M * 0.13 * (r % 2) + Math.sin(t / 300 + i) * M * 0.02, top + M * (0.02 + 0.13 * r) - M * 0.05 * rnd(i) - M * 0.3 * (1 - out(cl(pre * 3))), M * (0.62 + 0.18 * rnd(i * 3)), 0, { rot: 0.15 * Math.sin(i) }); } if (on > 0) light('gY', ex, top + M * 0.36, M * 0.42, 0.7 * on); if (hit) P.pool(ex, gy, ms, { r: 1.1 });
      if (sky > 0) { const u = mix(wide ? cx - M * 0.5 : W * 0.36, ex, ez(sky)); light('gY', u, top + M * 0.26, M * 0.55, 0.9); for (let i = 0; i < 3; i++) zap(u - M * 0.3 * rnd(K.tick + i), top + M * (0.2 + 0.12 * i), u + M * 0.3 * rnd(K.tick + i * 3), top + M * (0.26 + 0.1 * i), M * 0.16, 1, i * 4); }
      if (!hit) K.shadow(ex, M * 0.3, 0.5, gy); else { P.ground(ex, gy + M * 0.03, ms, { r: 1 }); P.flare(ex, my, ms, { r: 1.05, s: 1 }); }
      const fall = () => P.strike(ex, gy, ms, { w: 1.2, lean: 0.12, slow: 1.4, s: 1, star: false }); if (P.after(ms) > 0) fall(); /* 止まっている間は、雷が敵の前。動きだしたら、敵を前に出す */
      const drop = 1 - inn(cl(pre * 2.2));
      bad(ex, gy - M * 0.4 - H * 0.42 * drop, M * 0.8, hit ? 0.1 * Math.sin(t / 24) * on : 0.12 + 0.9 * drop, { who: hit && on <= 0.25 ? beatQuestD10Down(X, foe) : foe, skin: hit ? (on > 0.25 ? 'gold' : 'im') : 'mid', white: hit && ms < 36 ? 1 : 0, wob: hit ? 1.1 * on : 0.12, bend: hit ? 0.1 * Math.sin(t / 30) * on : 0.05, sx: qx, sy: hit ? (1 + 0.08 * on) * qy : 1 }); if (hit) { if (!P.after(ms)) fall(); if (ms < 160) pic('pwStar', ex, my, M * 1.15, 0, { rot: 0.2, a: 1 - cl((ms - 80) / 80) }); P.shocked(ex, my, M * 0.86, ms - 60, { n: 4, dur: 560 }); }
      if (hit) { P.blow(ex, gy - M * 0.1, gy, ms, { r: 1, n: 16, s: 44 }); P.veil(ex, gy, ms, { r: 1 }); }
      const h = M * (wide ? 1.05 : 1.12), x = wide ? cx - M * 0.55 : W * 0.33, y = H * (wide ? 1.0 : 0.985), up = ez(cl(pre * 1.6)); if (hit) light('gY', x + h * 0.3, y - h * 0.5, M * 0.5, 0.35 * on);
      cat(x, y, h, { skin: 'zap', look: hit || pre > 0.7 ? 'roar' : 'side', side: 0.7, rot: -0.2 * up - 0.06 * rise1 * (1 - sky) + 0.08 * kick, sy: 1 - 0.05 * Math.sin(pre * Math.PI), pose: { head: [0.1 * up, -4 * up, 2], tail: [-0.5 * up], fl: [0.25 * up], el: [0.12 * up], er: [0.1 * up] } }); horn(x + h * 0.055, y - h * (0.98 + 0.02 * up), h * 0.16, hit ? 0.6 * on : spark);
      if (up1 > 0) { const u = x + h * 0.055, y0 = y - h * 1.0, l = (y0 - top - M * 0.2) * rise1; P.bolt(u, y0, u + M * 0.05, y0 - l, t - 2770, { keep: true, w: 0.62, a: up1 }); light('gY', u, y0, M * 0.3, up1); }
      g.restore(); if (t < 2660) K.fill('#ffffff', 0.5 * (1 - seg(t, 2600, 2660))); return; }

    if (t < 8000) { // E 同じ草原で、しーん → むくっ → くるっ → ぷぅ〜・ぼふっ → 敵が包まれて、目を回して、ぱたん
      const low = !wide && H < W * 1.9 /* 背の低い画面では、字を小さく上へ */, calm = t < 4800, wake = t >= 4860, rise = ez(seg(t, 4860, 5080)), turn = seg(t, 5400, 5600), FIRE = 5900, hit = t >= FIRE, q = seg(t, FIRE, 6700), kick = hit ? 1 - seg(t, FIRE, FIRE + 300) : 0, gy = H * (wide ? 0.8 : 0.76), near = ez(seg(t, 4780, 4900)), butt = t >= 5400;
      const smoke = (x, y, s) => { for (let i = 0; i < 4; i++) { const v = (t / 1500 + i / 4) % 1; pic(`smk${i % 2}`, x - M * 0.02 + M * (0.05 * Math.sin(v * 5 + i) + 0.05 * (i - 1.5)), y - M * 0.42 * v, M * s * (0.07 + 0.12 * v), 0, { a: 0.8 * Math.sin(Math.PI * v), rot: i + v }); } };
      if (!butt) { // しーん / むくっ: 2体は背中を向けて、勝った気でいる。横は、2体を左・敵を右へ離す(重なると、だれが倒れているか分からない)
        const px = wide ? -M * 0.5 : 0, bx = wide ? M * 0.5 : 0, z = 1.05 + 0.02 * seg(t, 3800, 4800) + 0.09 * near; g.save(); g.translate(cx, H * 0.72); g.scale(z, z); g.translate(-cx, -H * 0.72); cover(K.A.bg, 1.45, 0, -H * 0.07); const fy = gy - H * 0.13, startle = back(seg(t, 5020, 5120)), hop = Math.sin(seg(t, 5020, 5200) * Math.PI) * M * 0.07;
        K.shadow(cx + px - M * 0.27, M * 0.24, 0.4, fy); K.shadow(cx + px + M * 0.29, M * 0.2, 0.4, fy);
        cat(cx + px - M * 0.22, fy + M * 0.01 - hop, M * 0.74, { skin: 'im', flip: startle > 0.4, look: startle > 0.4 ? 'growl' : 'sulk', side: startle > 0.4 ? 0.7 : 0.25, rot: 0, pose: { tail: [startle > 0.4 ? -0.9 : 0.1 * Math.sin(T / 240)], head: [0, 0, startle > 0.4 ? 4 : -5 + 2 * Math.sin(T / 300)], el: [0.3 * startle], er: [0.3 * startle] } });
        hare(cx + px + M * 0.26, fy - hop, M * (wide ? 0.82 : 0.9), { skin: 'im', flip: startle <= 0.4 !== wide, look: startle > 0.4 ? 'gasp' : 'side', pose: { head: [0, 0, -4 * startle + 2 * Math.sin(T / 280)], el: [-0.2 * startle], er: [0.2 * startle] }, armL: startle > 0.4 ? { a: 1.0, curl: 0.6 } : { a: -0.1, curl: -0.5, front: true }, armR: startle > 0.4 ? { a: 1.0, curl: 0.6 } : { a: -0.1, curl: -0.5, front: true } });
        const eh = M * 0.84, lie = eh * fw * 0.42, ang = mix(1.5, 0.66, rise) + 0.05 * Math.sin(t / 26) * (rise > 0 && rise < 1 ? 1 : 0), ex = cx + bx + M * mix(0.0, 0.06, rise), ey = gy + H * 0.05 - mix(lie, eh * 0.47, rise); pic('crack0', cx + bx, gy + H * 0.055, M * 1.1, M * 0.26); K.shadow(cx + bx, M * mix(0.42, 0.3, rise), 0.5, gy + H * 0.055); bad(ex, ey, eh, ang, { skin: wake ? 'char' : 'im', who: wake ? foe : beatQuestD10Down(X, foe), bend: mix(0, -0.22, rise) }); if (!wake) for (let i = 0; i < 4; i++) { const n = t / 330 + i * 1.571, u = Math.sin(n); pic('star', ex + eh * 0.36 + Math.cos(n) * M * 0.19, ey - eh * 0.4 * Math.max(0.8, fw) + u * M * 0.05, M * (0.12 + 0.03 * u), 0, { rot: n * 0.6 }); } if (wake) { const e = seg(t, 4860, 5260); /* すすが、ぱっと落ちる */ for (let i = 0; i < 12; i++) { const n = i / 12 * 6.283 + rnd(i); pic(`soot${i % 2}`, ex + Math.cos(n) * M * (0.2 + 0.36 * out(e)), ey + Math.sin(n) * M * (0.16 + 0.26 * out(e)), M * (0.1 + 0.14 * e), 0, { a: 0.9 * (1 - e), rot: i + e * 2 }); } }
        g.restore(); if (calm) { K.mark('しーん…', wide ? cx + M * 0.62 : low ? cx - W * 0.09 : cx, H * (wide ? 0.3 : low ? 0.065 : 0.15), M * (low ? 0.125 : 0.17), { c: '#ffffff', z: 1 }); if (t < 4050) K.fill('#ffffff', 1 - seg(t, 3800, 4050)); } else K.mark('むくっ', wide ? cx + M * 0.62 : W * 0.295, H * (wide ? 0.13 : 0.082), M * (wide ? 0.21 : 0.156), { c: '#ffe04d', z: back(cl((t - 4880) / 110)) }); return; }
      // くるっ(おしりを向ける)→ ぷぅ〜 → ぼふっ → 雲が敵を包む → 目を回して、ぱたん。HIT … 包まれた時 / FALL … たおれはじめる
      const HIT = 6800, FALL = 7360, spin = turn < 1 ? Math.cos(turn * Math.PI * 1.0) : -1, isBack = spin < 0, tail = beatQuestD10Back(X, ha, 'warm').tail, puffUp = ez(seg(t, 5620, 5860)) * (1 - 0.6 * seg(t, 6240, 6420)), poof = Math.sin(seg(t, 5900, 6060) * Math.PI) * 0.4 + Math.sin(seg(t, 6240, 6440) * Math.PI), far = ez(seg(t, 6350, 6900)), z = mix(1.08, wide ? 1 : 0.88, far), pan = wide ? 0 : -W * 0.075 * far; jolt(poof, 0.02); g.save(); g.translate(cx, H / 2); g.scale(z, z); g.translate(-cx + pan, -H / 2);
      const push = Math.min(1, poof), h = M * (wide ? 1.3 : 1.36), hx = (wide ? cx - M * 0.5 : W * 0.46) - M * 0.02 * push, hy = H * (wide ? 1.04 : 0.93), lean = isBack ? -0.2 * Math.min(1, -spin * 1.2) - 0.1 * puffUp - 0.06 * push : 0, fat = 1 + 0.16 * puffUp * (1 - 0.8 * push), ty = -h * 0.209, bx = hx - Math.sin(lean) * ty, by = hy + Math.cos(lean) * ty;
      const eh = M * 0.78, ex0 = wide ? cx + M * 0.62 : W * 0.8, ey0 = H * (wide ? 0.5 : 0.54), floor = ey0 + M * 0.38, fall = inn(seg(t, FALL, FALL + 190)), bounce = Math.sin(seg(t, FALL + 190, FALL + 330) * Math.PI), dizzy = seg(t, 6700, 6900), sway = Math.sin(t / 95) * dizzy * (1 - fall), ex = ex0 - M * (wide ? 0 : 0.13) * fall, ey = mix(ey0, ey0 + M * (mix(-0.02, 0.15, cl((fw - 0.6) / 0.4)) + (wide ? 0.04 : 0)), fall) /* たおれても、雲の上に顔が出る高さ(細い子ほど上) */ - M * 0.03 * bounce, rot = mix(0.42 - 0.12 * seg(t, 5400, 5700) - 0.25 * dizzy + 0.13 * sway, 1.5, fall);
      cover(K.A.bg, 1.9, -W * 0.1, -H * 0.16); K.fill('#b7a848', 0.2 * seg(t, 6300, 6900)); K.shadow(hx, M * 0.36, 0.45, hy); K.shadow(ex, M * mix(0.24, 0.36, fall), 0.45, floor);
      // 雲1つ: 丸いかたまりの寄せ集めが、ふわっと重たくふくらむ。born … 出た時刻 / (tx, ty) … ただよって行く先 / size … 大きさ / a … 濃さ
      const cloud = (born, tx, ty2, size, seed, a = 1) => { const v = (t - born) / 1000; if (v <= 0) return; const go = 1 - (1 - cl(v / 0.95)) ** 2.4, grow = 1 - (1 - cl(v / 0.8)) ** 3, x = mix(bx, tx, go) + M * 0.012 * Math.sin(T / 310 + seed), y = mix(by, ty2, go) + M * 0.05 * fall * (tx === ex0 + M * 0.02 ? 0 : 1) - M * 0.05 * Math.sin(go * Math.PI) + M * 0.012 * Math.cos(T / 270 + seed), rr = M * size * (0.18 + 0.82 * grow) * (1 + 0.03 * Math.sin(T / 190 + seed)), al = a * (1 - 0.45 * seg(t, 7500, 8000)); for (let i = 0; i < 7; i++) { const n = i / 6 * 6.283 + seed, d = i === 6 ? 0 : 0.5 + 0.12 * rnd(seed * 7 + i); pic(`gas${(i + Math.floor(seed)) % 3}`, x + Math.cos(n) * rr * d, y + Math.sin(n) * rr * d * 0.8, rr * (i === 6 ? 1.75 : 1.15 + 0.4 * rnd(seed * 3 + i)), 0, { a: al * (i === 6 ? 0.95 : 0.85), rot: n + 0.12 * Math.sin(T / 420 + i) }); } };
      const gasBack = () => { cloud(6240, ex0 + M * 0.02, ey0 - M * 0.12, 0.5, 1); cloud(6330, ex0 + M * 0.26, ey0 + M * 0.1, 0.36, 2.4); }, gasFront = () => { cloud(5900, ex0 - M * 0.27, ey0 + M * 0.3, 0.24, 3.1); cloud(6260, ex0 - M * 0.02, ey0 + M * 0.34, 0.3, 4.6, 0.95); cloud(6420, ex0 + M * 0.24, ey0 + M * 0.32, 0.24, 5.2, 0.95); cloud(6480, mix(bx, ex0, 0.42), mix(by, ey0 + M * 0.2, 0.42), 0.2, 6.3, 0.75); };
      // においの線: 3本だけ、ゆらゆらのぼる
      const smell = () => { const on = seg(t, 6750, 6950) * (1 - seg(t, 7820, 8000)); if (on <= 0) return; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; for (let i = 0; i < 3; i++) { const x0 = ex + M * (i - 1) * 0.2, y0 = ey0 - M * (i === 1 ? 0.5 : 0.38) + M * 0.1 * fall, l = M * 0.26; for (const [w, c] of [[0.034, '#4a4212'], [0.018, '#e4d878']]) { g.strokeStyle = c; g.lineWidth = M * w; g.globalAlpha = on; g.beginPath(); for (let j = 0; j <= 16; j++) { const u = j / 16; g.lineTo(x0 + M * 0.032 * Math.sin(u * 8 - t / 130 + i) * (0.4 + u), y0 - l * u - M * 0.02 * Math.sin(t / 300 + i)); } g.stroke(); } } g.restore(); };
      gasBack(); if (!noFoe || t < FALL + 400) bad(ex, ey, eh, rot, { skin: t < 6760 ? 'char' : 'gas10', bend: t < 6700 ? -0.12 : 0.14 * sway });
      if (dizzy > 0) for (let i = 0; i < 4; i++) { const n = t / 260 + i * 1.571, u = Math.sin(n), hr2 = rot - 0.05; pic('star', ex + Math.sin(hr2) * eh * 0.5 + Math.cos(n) * M * 0.2, ey - Math.cos(hr2) * eh * 0.5 + u * M * 0.055, M * (0.1 + 0.025 * u) * dizzy, 0, { rot: n * 0.6 }); }
      if (t > 5640 && t < 6240) K.mark('?', ex + M * 0.05, ey0 - M * 0.5, M * 0.17, { c: '#ffe04d', z: back(cl((t - 5640) / 100)) });
      const swap = { ...(isBack ? beatQuestD10Back(X, ha, 'warm') : {}), head: beatQuestD10Face(X, ha, 1, 'warm', isBack ? (t >= 5900 && t < 6440 ? 'grit' : 'side') : 'side').head }; if (isBack) delete swap.tail;
      // 半回転でも顔と胴の幅は保つ。両肩を中心に寄せ、近い腕と遠い腕の振りで向きを替える。
      const pivot = Math.sin(turn * Math.PI), nearArm = 1 - 0.34 * pivot, farArm = 1 - 0.76 * pivot;
      ham(ha, hx, hy, h, { skin: 'warm', flip: isBack, swap, rot: lean - 0.105 * pivot, sy: 1 - 0.05 * puffUp + 0.03 * push, pose: { body: [0, 0, 0, fat, 1], hl: [-0.12 * push, -10 * puffUp, 0, 1 + 0.08 * puffUp], hr: [0, 10 * puffUp, 0, 1 + 0.08 * puffUp], head: [isBack ? 0.22 + 0.14 * push : -0.13 * pivot, -6 - 30 * pivot, 6], el: [-0.2 * push], er: [-0.2 * push] }, armL: { a: (isBack ? 0.7 : 0.4) - 0.48 * pivot, curl: 0.4, dx: 43 * pivot, long: nearArm }, armR: { a: (isBack ? 0.8 : 0.4) + 0.42 * pivot, curl: 0.4, dx: -43 * pivot, long: farArm }, hold: { face: () => {}, front: () => { if (!isBack) return; const s = 128 * (1 + 0.2 * puffUp + 0.3 * push); g.save(); g.translate(500, 778 - 10 * puffUp); g.rotate(0.12 * Math.sin(t / 34) * puffUp); g.drawImage(tail, -s / 2, -s / 2, s, s); g.restore(); } } });
      gasFront(); smell();
      g.restore(); const say = (w2, at, u = 0.15) => K.mark(w2, wide ? cx + M * 0.12 : W * 0.73, H * (wide ? 0.9 : 0.86), M * u, { c: '#fff3b0', z: back(cl((t - at) / 110)) }); if (t >= FALL + 190) say('ぱたん', FALL + 190); else if (t >= 6240 && t < 6900) say('ぼふっ', 6240, 0.165); else if (t >= 5900 && t < 6240) say('ぷぅ〜', 5900); else if (t < 5900) K.mark('くるっ', cx, H * (wide ? 0.12 : 0.14), M * 0.21, { c: '#ffffff', z: back(cl((t - 5440) / 100)) }); return; }

    t -= 2250; // ここから先は前の版のまま(8000 → 5750)
    const rage = seg(t, 6500, 6590), butt = ez(seg(t, 6740, 6860));
    // 顔の大写し: 「食ってやるー!」→「なんですとー!」→ 額を押し合う
    const bite = back(seg(t, 5760, 5900)), shy = bite * (1 - rage), push = butt * (Math.sin(T / 330) * 0.05 + Math.sin(T / 61) * 0.007) * M, gab = Math.sin(T / 62) > -0.2, gab2 = Math.sin(T / 71 + 1) > -0.1, sway = Math.sin(T / 240) * 0.02, fy = H * (wide ? 0.42 : 0.42); jolt(1 - seg(t, 5760, 5860), 0.03); jolt(1 - Math.abs(seg(t, 6740, 6900) * 2 - 1), 0.03); jolt(rage < 1 && t > 6500 ? 1 : 0, 0.02);
    C.faces({ fy, cut: cx + M * mix(0.12, 0.06, rage) * (1 - 0.3 * butt) + push * 1.6 });
    // 2体の顔が、どちらも全部入る所まで引く。押し合う時は少し寄る
    const snap = shy * Math.max(0, Math.sin(T / 210)) ** 5, bump = butt * Math.max(0, Math.cos(T / 330)) ** 8; jolt(snap, 0.012); jolt(bump, 0.014);
    const vz = mix(0.8, 0.9, butt), hT = M * 1.36 * vz, hH = M * 1.92 * vz, xT = cx + M * (mix(-0.5, -0.53, butt) + 0.05 * shy + 0.07 * snap) + push, xH = cx + M * (mix(0.34, 0.385, butt) - 0.03 * shy + 0.05 * snap) + push, grab = ez(seg(t, 6560, 6720));
    const tiger = () => cat(xT, fy + hT * 0.67, hT, { skin: 'im', look: rage > 0.5 ? (Math.sin(T / 75) > 0.3 ? 'roar' : 'growl') : gab ? 'roar' : 'growl', rot: 0.08 * bite + 0.05 * butt + sway + 0.07 * snap, side: 0.8, pose: { head: [0.03 * Math.sin(T / 62), -18 * bite - 6 * butt, 8 * bite], el: [0.14 * Math.sin(T / 110)], er: [-0.14 * Math.sin(T / 110)], tail: [-1.1 + 0.15 * Math.sin(T / 130)], fl: [0.12 * Math.sin(T / 170)] } }), rabbit = () => hare(xH, fy + hH * 0.615 - M * 0.1 * Math.sin(seg(t, 6500, 6720) * Math.PI), hH, { flip: false, skin: 'im', look: rage > 0 ? (gab2 ? 'yell' : 'grit') : 'gasp', rot: 0.03 * shy + 0.07 * snap - 0.12 * rage - 0.05 * butt - sway + 0.012 * Math.sin(T / 40) * shy, pose: { head: [0.03 * shy - 0.05 * butt + 0.03 * Math.sin(T / 71), -10 * butt, 6 * shy], el: [-0.12 * shy + 0.25 * rage + 0.05 * Math.sin(T / 90)], er: [0.06 * shy + 0.16 * rage - 0.05 * Math.sin(T / 90)] }, armL: { a: mix(0.95 * shy + 0.15 * Math.sin(T / 70) * shy, -0.32 + 0.04 * Math.sin(T / 61), rage), curl: 0.5 * shy - 0.5 * grab }, armR: { a: mix(0.95 * shy + 0.15 * Math.sin(T / 64) * shy, 1.38 + 0.12 * Math.sin(T / 66), rage), curl: 0.4 + 0.45 * grab, dx: -26 * rage, dy: 6 * rage } });
    if (rage > 0) { tiger(); rabbit(); } else { rabbit(); tiger(); }
    if (shy > 0) { g.save(); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const v = (T / 330 + i / 3) % 1, r = M * (0.05 + 0.15 * v), ox = xT + hT * 0.36, oy = fy + hT * 0.09; g.globalAlpha = 0.9 * shy * Math.sin(v * Math.PI); g.strokeStyle = '#ffffff'; g.lineWidth = M * 0.011; g.beginPath(); g.arc(ox, oy, r, -0.5, 0.62); g.stroke(); } g.restore(); } // ほえ声: 口の先の細い弧だけ(顔に重ねない)
    if (butt > 0) { const ax = (xT + xH) / 2 + M * 0.06, ay = fy - M * 0.14, k = 0.85 + 0.25 * rnd(K.tick); pic('fxBurstB', ax, ay, M * 0.5 * k * butt, 0, { rot: T / 200, op: 'lighter' }); pic('fxBurstO', ax, ay, M * 0.42 * k * butt, 0, { rot: 1 - T / 170, op: 'lighter' }); for (let i = 0; i < 10; i++) { const v = (rnd(i * 3) + T / 300) % 1, a = -Math.PI / 2 + (i - 4.5) * 0.36; needle(ax, ay, a, M * 0.36 * v, M * (0.1 + 0.42 * v), M * 0.026, butt * (1 - v)); } }
  } });
