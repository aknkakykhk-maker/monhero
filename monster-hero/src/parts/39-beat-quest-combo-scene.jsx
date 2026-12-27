// ── 合体技の作り込んだ場面(社長 r1223-326〜339・場面案 docs/progress/beat-quest-mitra-2026-12-24/COMBO-SCENES.md) ──
// 仕掛ける子・つなぐ子・決める子に分かれ、敵も動く。ここにある組は 39-beat-quest-ex-show.jsx の「技→当たり」の代わりに、この場面が流れる。無い組は今までどおり。
// 1組 = { flow 初めての時の並び, again 2回目からの [始め, 終わり], key 決まる瞬間だけの [始め, 終わり](演出を「短く」にした時に使う・1.2〜2秒), hits 当たる時刻, se [時刻, 音, dB], draw(K, t) }。時刻 t は場面の中の ms。
//   flow の中身: 数 … 掛け合いの行(場面の前)/ 'N' … 名前と「編み出した!」/ [始め, 終わり, 行?, 長さ?] … 場面(行があれば、言い終わるまでその絵で待つ。長さを書くと、待たずにその長さで進む)
// K … 描く道具(39-beat-quest-ex-show.jsx の beatQuestExDraw の中の道具 + beatQuestSceneKit)。カメラの中は、画面のまん中の地面が原点・長さの単位は K.U
// 絵は今ある立ち絵だけ。のびる体・剣の刃・くし・皿は、ここで描く
const beatQuestSceneKit = (K, A) => {
  const { g, W, H, wide, U, cl, out, alpha, mon, rnd, tick, T } = K, GY = wide ? H * 0.88 : H * 0.7, S = wide ? 1.55 : 1.06, C = wide ? 1.12 : 1.34; // S … 左右の間 / C … 子の大きさ(縦の画面では大きく見せる)
  const seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, p) => a + (b - a) * p;
  // 背景: 戦いの絵を、カメラに合わせて動かす。横は裏返しをつないで、走る場面でも切れない
  const bg = (x = 0, y = 0, z = 1, dim = 0) => { const im = A.bg; if (!im) return; const k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * (1.09 + Math.max(0, z - 1) * 0.7), w = im.naturalWidth * k, h = im.naturalHeight * k, x0 = W / 2 - w / 2 - x * 0.55, y0 = Math.max(H * 1.035 - h, Math.min(-H * 0.035, (H - h) * 0.62 - y * 0.4));
    let i = Math.floor(-x0 / w); for (let q = x0 + i * w; q < W; q += w, i++) { g.save(); g.translate(q + (i % 2 ? w : 0), y0); g.scale(i % 2 ? -1 : 1, 1); g.drawImage(im, 0, 0, w + 1, h); g.restore(); } if (dim) K.fill('#0a0716', dim); };
  const cam = (x, y, z, roll, fn) => { g.save(); g.translate(W / 2, GY); g.rotate(roll || 0); g.scale(z, z); g.translate(-x, -y); fn(); g.restore(); };
  const shadow = (x, w, a = 0.3, y = 0) => alpha(a, () => { g.fillStyle = '#1b1206'; g.beginPath(); g.ellipse(x, y, Math.max(1, w), Math.max(1, w * 0.18), 0, 0, 7); g.fill(); });
  const dust = (x, y, p, n = 9, c = '#f3e3bd') => alpha(0.85 * (1 - p), () => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = -Math.PI * rnd(i * 3 + 1), r = U * (0.05 + 0.2 * out(p)) * (0.5 + rnd(i * 7)); g.beginPath(); g.arc(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r * 0.6, U * 0.035 * (1 - p * 0.5) * (0.6 + rnd(i * 5)), 0, 7); g.fill(); } });
  // 絵の一部(上から a〜b)を、まん中を基準に描く。h は全身の高さ
  const crop = (o, a, b, x, y, h, { rot = 0, sx = 1, sy = 1, flip = false, al = 1 } = {}) => { if (!o) return; const r = o.r, z = h / r[3]; alpha(al, () => { g.translate(x, y); g.rotate(rot); g.scale((flip ? -1 : 1) * z * sx, z * sy); g.drawImage(o.im, r[0], r[1] + r[3] * a, r[2], r[3] * (b - a), -r[2] / 2, -r[3] * (b - a) / 2, r[2], r[3] * (b - a)); }); };
  // のびた体: 足もと(x1,y1)から顔(x2,y2)まで。w … 太さ, lit … 0〜1 で光る線になる
  const stretch = (o, x1, y1, x2, y2, h, w, { lit = 0, wave = 0, sag = 0 } = {}) => { if (!o) return; const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, th = Math.atan2(dy, dx), n = 22, pt = (u) => { const b = Math.sin(u * Math.PI), q = Math.sin(u * 14 + T / 22) * wave * b + sag * b; return [x1 + dx * u + nx * q, y1 + dy * u + ny * q]; };
    const e1 = h * 0.4, wd = (u) => w + (h * 0.3 - w) * Math.max(0, 1 - u * 6) ** 2 + (e1 - w) * Math.max(0, u * 5 - 4) ** 1.5, path = (k) => { g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = pt(u); g.lineTo(x + nx * wd(u) * k, y + ny * wd(u) * k); } { const [x, y] = pt(1), q = wd(1) * k; g.arc(x, y, q, th + Math.PI / 2, th - Math.PI / 2, true); } for (let i = n; i >= 0; i--) { const u = i / n, [x, y] = pt(u); g.lineTo(x - nx * wd(u) * k, y - ny * wd(u) * k); } g.closePath(); };
    const [r, gg, b] = o.tone || [246, 188, 208], c = (k) => `rgb(${[r, gg, b].map((v) => Math.min(255, Math.round(v * k))).join()})`;
    crop(o, 0.74, 1, x1, y1, h * 0.8, { rot: th - Math.PI / 2 + Math.PI }); g.fillStyle = c(0.62); path(0.56); g.fill(); g.fillStyle = c(1); path(0.47); g.fill(); g.fillStyle = c(1.12); alpha(0.7, () => { g.translate(nx * -w * 0.16, ny * -w * 0.16); path(0.14); g.fill(); });
    if (lit) { alpha(lit * 0.35, () => { g.fillStyle = '#ff5fb8'; path(0.8); g.fill(); }, 'lighter'); alpha(lit * 0.85, () => { g.fillStyle = '#ff7cc6'; path(0.46); g.fill(); }); alpha(lit * 0.9, () => { g.fillStyle = '#fff0fb'; path(0.07); g.fill(); }); }
    crop(o, 0, 0.42, x2, y2 - h * 0.04, h * 1.08, { rot: Math.max(-0.5, Math.min(0.5, dy / len * 0.4)), sx: 0.95 }); return pt; };
  // まるまった体
  const ball = (o, x, y, r, rot = 0, sx = 1, sy = 1) => { if (!o) return; const [q, w, e] = o.tone || [246, 188, 208], c = (k) => `rgb(${[q, w, e].map((v) => Math.min(255, Math.round(v * k))).join()})`; alpha(1, () => { g.translate(x, y); g.scale(sx, sy); const f = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); f.addColorStop(0, c(1.16)); f.addColorStop(0.65, c(1)); f.addColorStop(1, c(0.78)); g.fillStyle = f; g.strokeStyle = c(0.5); g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.97, 0, 7); g.clip(); g.rotate(rot); crop(o, 0, 0.36, 0, -r * 0.12, r * 4.1); }); };
  const foe = (x, y, h, o = {}) => { shadow(x, h * 0.36, 0.28 * (y > -1 ? 1 : 0.6)); mon(A.foe, x, y, h, o); if (o.zap && A.foe && !A.calm && tick % 3 === 0) mon(A.foe, x, y, h, { ...o, skin: 'white', a: 0.75 }); };
  const mark = (s, x, y, size, o = {}) => K.text(s, x, y, size, { edge: '#2c1a0c', k: 0.26, max: 9e9, ...o });
  const stars = (x, y, r, a = 1) => { for (let i = 0; i < 4; i++) { const q = T / 260 + i * Math.PI / 2; K.sp('acts', 'x-star5', x + Math.cos(q) * r, y + Math.sin(q) * r * 0.32, U * 0.09, q, a, 'source-over'); } };
  // 剣: (x,y) が握り、a が刃先の向き(上が0)、len が全長。c 0 黒 / 1 水色
  const sword = (x, y, a, len, c, al = 1, sq = 1) => alpha(al, () => { const P = c ? ['#0b5668', '#22aac4', '#8fecf7', '#ffffff'] : ['#130f1c', '#35275e', '#7c68c9', '#ece4ff'], L = len, poly = (pts, f, s, lw = 0.012) => { g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px * L, py * L) : g.moveTo(px * L, py * L))); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = lw * L; g.lineJoin = 'round'; g.stroke(); } };
    g.translate(x, y); g.scale(sq, 1); g.rotate(a);
    poly([[-0.045, -0.1], [-0.05, -0.62], [0, -0.86], [0.05, -0.62], [0.045, -0.1]], P[1], '#0b0912', 0.02); poly([[0, -0.1], [0, -0.86], [0.05, -0.62], [0.045, -0.1]], P[0]); poly([[-0.045, -0.1], [-0.05, -0.62], [0, -0.86], [-0.022, -0.6], [-0.022, -0.1]], P[3]); poly([[-0.004, -0.12], [-0.004, -0.7], [0.012, -0.6], [0.012, -0.12]], P[2]);
    poly([[-0.15, -0.02], [-0.06, -0.1], [0, -0.15], [0.06, -0.1], [0.15, -0.02], [0.05, -0.04], [0, 0], [-0.05, -0.04]], P[1], '#0b0912', 0.016); poly([[-0.03, -0.075], [0, -0.115], [0.03, -0.075], [0, -0.035]], P[3]); poly([[-0.022, -0.03], [0.022, -0.03], [0.02, 0.12], [-0.02, 0.12]], c ? P[2] : '#2b2233', '#0b0912', 0.012); poly([[-0.03, 0.115], [0.03, 0.115], [0.042, 0.15], [0, 0.19], [-0.042, 0.15]], P[2], '#0b0912', 0.014); });
  // 二刀を手に持った剣士モッチー: aL・aR … 剣の向き。A.kenshi(背中の剣を外した体)が作れない時は、元の絵のまま剣を持つ
  const kenshi = (o, x, foot, h, { aL = -0.9, aR = 0.9, rot = 0, sx = 1, sy = 1, a = 1, len = 0.95, held = true } = {}) => { if (!o) return; const b = held && A.kenshi ? { ...o, im: A.kenshi } : o, w = h * o.r[2] / o.r[3], hx = w * 0.42, hy = -h * 0.375; alpha(a, () => { g.translate(x, foot); g.rotate(rot); g.scale(sx, sy); mon(b, 0, 0, h); if (!held) return; for (const [s, an, c] of [[-1, aL, 0], [1, aR, 1]]) { sword(s * hx, hy, an, h * len, c); g.fillStyle = '#26222b'; g.strokeStyle = '#0d0b11'; g.lineWidth = h * 0.008; g.beginPath(); g.ellipse(s * hx, hy + h * 0.012, h * 0.052, h * 0.045, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f2a3b4'; for (const q of [-0.6, 0.25]) { g.beginPath(); g.ellipse(s * hx + q * h * 0.036, hy + h * 0.035, h * 0.022, h * 0.017, 0, 0, 7); g.fill(); } } }); };
  // 斬った跡: 三日月。p 0〜1 で走って消える
  const slash = (x, y, r, rot, p, c = '#bff6ff', thick = 0.24) => { if (p <= 0 || p >= 1) return; const e = out(p * 1.8), al = 1 - cl((p - 0.35) / 0.65); for (const [k, col, a, op] of [[1.7, c, 0.55, 'lighter'], [1, '#ffffff', 1, 'source-over']]) alpha(al * a, () => { g.translate(x, y); g.rotate(rot); g.fillStyle = col; const a0 = -1.35, a1 = a0 + 2.7 * e, n = 18; g.beginPath(); for (let i = 0; i <= n; i++) { const q = a0 + (a1 - a0) * i / n; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } for (let i = n; i >= 0; i--) { const u = i / n, q = a0 + (a1 - a0) * u, z = r * (1 - thick * k * Math.sin(u * Math.PI)); g.lineTo(Math.cos(q) * z, Math.sin(q) * z); } g.fill(); }, op); };
  const boom = (x, y, r, p) => { if (p <= 0 || p >= 1) return; const L = A.look; K.sp(L.sheet, L.burst, x, y, r * 2 * (0.5 + 0.6 * out(p * 2)), p * 0.6, 1 - p ** 2); K.ring(x, y, r * 1.5 * out(p), L.hot, U * 0.03 * (1 - p), 1 - p); };
  return { ...K, A, GY, S, C, seg, mix, bg, cam, shadow, dust, crop, stretch, ball, foe, mark, stars, sword, kenshi, slash, boom, cap: A.team };
};

const BEAT_QUEST_COMBO_SCENES = Object.freeze({
  // モッチー + ライガー: 39-beat-quest-combo-s-d01.jsx
  d01: BEAT_QUEST_SCENE_D01,
  // ユグドラシル + メルホイップ: 39-beat-quest-combo-s-d34.jsx
  d34: BEAT_QUEST_SCENE_D34,
  // ゴーレム + ライガー: 39-beat-quest-combo-s-d08.jsx
  d08: BEAT_QUEST_SCENE_D08,
  // スエゾー + ゴーレム: 39-beat-quest-combo-s-d06.jsx
  d06: BEAT_QUEST_SCENE_D06,
  // モッチー + ゴーレム: 39-beat-quest-combo-s-d03.jsx
  d03: BEAT_QUEST_SCENE_D03,
  // スエゾー + ハム: 39-beat-quest-combo-s-d07.jsx
  d07: BEAT_QUEST_SCENE_D07,
  d13: BEAT_QUEST_SCENE_D13,
  // ゴーレム + ハム: 39-beat-quest-combo-s-d09.jsx
  d09: BEAT_QUEST_SCENE_D09,
  d10: BEAT_QUEST_SCENE_D10,
  // 剣士モッチー + ミタラシ: 39-beat-quest-combo-s-d15.jsx
  d15: BEAT_QUEST_SCENE_D15,
  // ミタラシ + メルホイップ: 39-beat-quest-combo-s-d16.jsx
  d16: BEAT_QUEST_SCENE_D16,
  d04: BEAT_QUEST_SCENE_D04,
  // モッチー + スエゾー: 39-beat-quest-combo-s-d02.jsx
  d02: BEAT_QUEST_SCENE_D02,
  // スエゾー + ミーア + ドリーミィ: 39-beat-quest-combo-s-t15.jsx
  t15: BEAT_QUEST_SCENE_T15,
  // ゴースト + スプーキー: 39-beat-quest-combo-s-d17.jsx
  d17: BEAT_QUEST_SCENE_D17,
  // ライガー + スエゾー: 39-beat-quest-combo-s-d05.jsx
  d05: BEAT_QUEST_SCENE_D05,
  // モッチー + ミタラシ + 剣士モッチー: 39-beat-quest-combo-s-t09.jsx
  t09: BEAT_QUEST_SCENE_T09,
  // スネグーラチカ + ウンディーネ: 39-beat-quest-combo-s-d25.jsx
  d25: BEAT_QUEST_SCENE_D25,
  // ウンディーネ + オボロゲソウ: 39-beat-quest-combo-s-d52.jsx
  d52: BEAT_QUEST_SCENE_D52,
  // スネグーラチカ + スプーキー: 39-beat-quest-combo-s-d59.jsx
  d59: BEAT_QUEST_SCENE_D59,
  // ウンディーネ + エイキ: 39-beat-quest-combo-s-d53.jsx
  d53: BEAT_QUEST_SCENE_D53,
  // ピクシー + クロミー: 39-beat-quest-combo-s-d12.jsx
  d12: BEAT_QUEST_SCENE_D12,
  // オボロゲソウ + ユグドラシル: 39-beat-quest-combo-s-d45.jsx
  d45: BEAT_QUEST_SCENE_D45,
  // ピクシー + ミーア: 39-beat-quest-combo-s-d11.jsx
  d11: BEAT_QUEST_SCENE_D11,
  // ゴースト + クロミー: 39-beat-quest-combo-s-d43.jsx
  d43: BEAT_QUEST_SCENE_D43,
  // ゴーレム + ウンディーネ + スネグーラチカ: 39-beat-quest-combo-s-t13.jsx
  t13: BEAT_QUEST_SCENE_T13,
  // モノリス + ザン: 39-beat-quest-combo-s-d28.jsx
  d28: BEAT_QUEST_SCENE_D28,
  // スプーキー + メルホイップ: 39-beat-quest-combo-s-d44.jsx
  d44: BEAT_QUEST_SCENE_D44,
  // 剣士モッチー + キュービ: 39-beat-quest-combo-s-d54.jsx
  d54: BEAT_QUEST_SCENE_D54,
  // モッチー + ライガー + スエゾー: 39-beat-quest-combo-s-t01.jsx
  t01: BEAT_QUEST_SCENE_T01,
});
// とどめの時は、敵は起き上がらない
const A_gone = (K) => !!K.A.kill;
// 剣士モッチーの、背中の剣を外した体(部品の型は待機の動きの物)。染めた色のまま使う
// 返す絵の .ken … 手に持つ二刀 [黒紫, 水色, 黒紫が燃えた時に足す光, 水色が燃えた時に足す光](つばと柄は、いつもの立ち絵から切り出した物。作り方は tools/mode/beat-quest-kenshi-sword/)
const beatQuestSceneKenshi = async (o, load) => { if (!o) return null; const [[m, ...cut], ken] = await Promise.all([Promise.all(['body', 'sword-l', 'sword-r'].map((k) => load(`images/monsters/idle/kenshi-mocchi-${k}.png`))), Promise.all(['images/beat-quest-scene/kenshi-sword-l.webp', 'images/beat-quest-scene/kenshi-sword-r.webp', 'images/beat-quest-scene/kenshi-sword-l-hot.webp', 'images/beat-quest-scene/kenshi-sword-r-hot.webp'].map((k) => load(k)))]); if (!m) return null; try { const c = document.createElement('canvas'); c.width = o.im.naturalWidth; c.height = o.im.naturalHeight; const g = c.getContext('2d'); /* 型は元の立ち絵(512四方なら透明でない所が 61,24.5〜451.5,491)の余白。戦いの絵は焼き直して余白が違うので、合わせて重ねる */ const kx = o.r[2] / 390.7, ky = o.r[3] / 466.7, at = [o.r[0] - 60.8 * kx, o.r[1] - 24.5 * ky, 512 * kx, 512 * ky]; g.drawImage(o.im, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, ...at); g.globalCompositeOperation = 'destination-out'; for (const x of cut) if (x) g.drawImage(x, ...at); if (ken.every(Boolean)) c.ken = ken; return c; } catch (_) { return null; } };
// 場面の並び。L … 掛け合いの行・len 名前の字数・fresh 初めてか。1つ = ['scene', 長さ, 行の番号 か -1, 始め, 終わり]
const beatQuestScenePhases = (sc, rows, fresh, size, nameLen) => {
  const talk = (k) => 900 + 95 * Array.from(rows[k][1]).length, scene = ([a, b, k, len]) => ['scene', len || (k === undefined ? b - a : Math.max(b - a + 300, talk(k))), k === undefined ? -1 : k, a, b];
  if (!fresh) return [scene(sc.again)];
  return [['dark', 700 + 480 * size], ['meet', 900], ...sc.flow.flatMap((x) => (x === 'N' ? [['name', 500 + 95 * nameLen], ['found', 0]] : Array.isArray(x) ? [scene(x)] : [['talk', talk(x), x]]))];
};
