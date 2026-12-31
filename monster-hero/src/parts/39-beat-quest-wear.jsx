// ── ビートクエスト: 防具・アクセをモンスターの見た目に重ねる(見本。配信の parts.json には入れず、撮影するページだけが読む) ──
// 一覧用の絵は斜め向き・たたんだ形なので、そのまま貼らない。装備の目印(目の穴・背すじ・すそ…)を、体の目印(目・首・胴の輪かく…)へ
// なめらかに曲げて運び、体の前と後ろに分けて重ねる。モンスターの元の絵は1画素も変えない。
// 装備の表(GEAR)は「装備の絵の点 → 体のどこか(割合)」、体の表(KIDS)は「体のどこか → 元の絵の画素」。掛け合わせるので、体を1つ足せば全部の装備が付く。
const BEAT_QUEST_WEAR_ON = false;

// 元の絵の画素。face: 顔の軸x・目の横の離れ・目の高さ・目の半分の大きさ・目の高さでの顔の半幅・頭のてっぺん・あご / over: 装備の上に出し直す所(くちばしなど)
// torso: 胴の輪かく [y, 左, 右](上から順・首の付け根→すそ) / cape: 首・肩・外のすその角・背すじのすそ / neck: 肩を包むえりの上の縁・下の縁(真ん中→腕の外側) / chin: 首元の装備の上に出し直す、あごから上
const BEAT_QUEST_WEAR_KIDS = {
  Mocchi: {
    face: { x: 510, ex: 139, ey: 219, rx: 29, ry: 31, w: 236, top: 48, chin: 402 },
    eyes: [[371.5, 219, 29, 31], [649.5, 219, 29, 31]],
    over: ['M320 298C324 283 350 283 376 281C420 276 446 249 512 249C580 249 602 277 648 282C680 285 702 284 703 299C702 318 650 351 512 351C376 351 324 318 320 298Z'],
    torso: [[384, 322, 707], [430, 304, 728], [500, 288, 746], [600, 281, 753], [700, 285, 750], [850, 312, 726]],
    chin: 'M280 300C284 338 300 364 323 383C392 421 638 421 707 383C730 364 742 336 745 300Z',
    // 左右それぞれ(絵の左・右)。少しだけ左右で変えて、左右に返しただけに見えないようにする
    cape: { x: 515, neck: 392, spine: 946, r: { shoulder: [764, 430], edge: [892, 640], hem: [950, 866] }, l: { shoulder: [266, 430], edge: [144, 650], hem: [90, 846] } },
    neck: { x: 515, top: [[515, 400], [612, 388], [722, 352], [810, 436]], bot: [[515, 524], [618, 536], [722, 566], [830, 560]] },
  },
};

// 装備の絵(256角)の点と、体の割合の組。keep は絵から使う範囲。mirror は右半分だけを使って左右に返す
//   face の割合: 横 0=軸 1=目 2=顔の端 / 縦 -1=頭のてっぺん 0=目 1=あご。'e' は目の中心から、目の大きさの何倍か
//   torso の割合: 横 -1/1=胴の左右の輪かく / 縦 0=首の付け根 1=すそ
//   cape の割合: 横 0=背すじ 1=外の縁 / 縦 0=肩 1=すそ  ・ neck の割合: 横 0=真ん中 1=腕の外側 / 縦 -1=上の縁 1=下の縁
const BEAT_QUEST_WEAR_GEAR = {
  'chest-mask': {
    U: { mirror: true, at: [
      [148, 17, 0, -1.02], [111, 50, 0, -0.66], [103, 80, 0, -0.40], [101, 104, 0, -0.12], [100, 122, 0, 0.06], [95, 172, 0, 0.42], [97, 205, 0, 0.72], [98, 237, 0, 1.0],
      [112, 139, 'e', -2.0, 0.75], [168, 112, 'e', 2.05, -0.75], [139, 114, 'e', 0.1, -1.5], [146, 135, 'e', 0.1, 1.45],
      [183, 32, 1.35, -0.90], [195, 76, 1.86, -0.44], [211, 77, 2.1, -0.42], [204, 110, 2.1, 0.02], [193, 146, 2.03, 0.34], [170, 190, 1.6, 0.74], [128, 222, 0.7, 0.96],
    ] },
    t08: { mirror: true, at: [
      [102, 48, 0, -1.0], [97, 76, 0, -0.78], ['h', 84, 106, 13, 0, -0.42, 2.7], [79, 135, 0, 0.02], [78, 160, 0, 0.34], [79, 205, 0, 0.72], [80, 233, 0, 1.0], [108, 66, 0.16, -0.84], [122, 80, 0.62, -0.72],
      [90, 146, 'e', -1.8, 0.8], [147, 128, 'e', 2.0, -0.7], [118, 127, 'e', 0, -1.5], [117, 149, 'e', 0.1, 1.45],
      [152, 106, 1.62, -0.56], [118, 16, 1.20, -1.62], [170, 60, 1.72, -1.10], [205, 65, 2.42, -1.06], [216, 90, 2.5, -0.54], [193, 138, 2.42, 0.02], [163, 182, 2.15, 0.52], [146, 194, 1.75, 0.74], [128, 196, 1.3, 0.84],
    ] },
    t14: { at: [
      ['o', 130, 95, 22, 0, -0.72, 2.2], [120, 128, 0, -0.30], [117, 150, 0, 0.02], [114, 172, 0, 0.36], [111, 205, 0, 0.72], [109, 239, 0, 1.06], [148, 14, 0.22, -1.72], [120, 40, -0.2, -1.40], [184, 28, 1.0, -1.52],
      [60, 138, 'l', -2.05, -0.7], [106, 157, 'l', 2.0, 0.8], [82, 138, 'l', 0, -1.45], [82, 158, 'l', 0, 1.45],
      [130, 158, 'e', -2.0, 0.8], [186, 139, 'e', 2.05, -0.7], [156, 138, 'e', 0, -1.45], [158, 158, 'e', 0, 1.45],
      [46, 132, -2.05, -0.14], [202, 132, 2.05, -0.14], [14, 100, -2.62, -0.56], [241, 98, 2.62, -0.56], [66, 25, -1.75, -1.55], [224, 42, 2.1, -1.42],
      [70, 192, -1.5, 0.66], [184, 192, 1.5, 0.66],
    ] },
  },
  'chest-mantle': {
    U: { back: { keep: [[66, 84], [80, 84], [110, 88], [135, 74], [165, 112], [212, 112], [240, 138], [215, 172], [206, 196], [152, 220], [94, 228]], at: [
      [70, 90, 0, 0.0], [82, 140, 0, 0.40], [98, 222, 0.04, 1.0], [133, 82, 1.06, 0.0], [146, 106, 1.06, 0.22], [168, 116, 1.06, 0.43], [205, 119, 1.02, 0.74], [231, 139, 1.0, 1.0],
      [201, 166, 0.80, 1.0], [203, 183, 0.70, 1.05], [150, 214, 0.36, 1.05], [157, 193, 0.42, 0.93],
    ] }, front: { keep: [[67, 60], [78, 60], [100, 44], [123, 38], [138, 62], [134, 80], [108, 91], [84, 91], [74, 88], [67, 90]], at: [
      ['h', 67, 78, 8, 0, 0.10, 4.2], [80, 61, 0.24, -0.95], [100, 47, 0.62, -1.0], [122, 41, 1.0, -1.0], [131, 58, 1.03, 0.1], [133, 74, 1.02, 0.86], [112, 88, 0.72, 0.98], [88, 87, 0.32, 0.98], [96, 68, 0.48, 0.0],
    ] } },
    t08: { back: { keep: [[64, 78], [80, 74], [110, 90], [126, 88], [150, 106], [176, 102], [168, 78], [200, 62], [246, 90], [246, 160], [228, 196], [180, 212], [140, 226], [90, 180], [70, 140]], at: [
      [66, 84, 0, 0.0], [72, 140, 0, 0.42], [86, 176, 0.03, 0.80], [136, 222, 0.16, 1.05], [128, 90, 1.06, 0.0], [148, 104, 1.06, 0.26], [176, 102, 1.05, 0.55], [192, 94, 0.99, 0.72], [205, 82, 1.0, 0.88], [172, 76, 1.10, 0.66], [221, 80, 1.05, 0.98], [237, 130, 0.90, 1.05],
      [208, 178, 0.62, 1.04], [168, 206, 0.36, 1.03],
    ] }, front: { keep: [[60, 46], [66, 57], [70, 50], [80, 43], [93, 36], [98, 34], [97, 47], [104, 50], [107, 55], [106, 48], [126, 47], [126, 54], [115, 62], [115, 69], [138, 86], [136, 92], [130, 95], [132, 87], [116, 88], [103, 85], [95, 85], [84, 80], [76, 78], [72, 79], [65, 78], [60, 81]], at: [
      ['h', 60, 64, 12, 0, 0.05, 3.9], [68, 50, 0.16, -0.95], [96, 36, 0.62, -1.05], [98, 47, 0.72, -1.0], [107, 56, 0.88, -1.0], [122, 50, 1.04, -1.05], [114, 64, 1.0, -0.2], [135, 88, 1.03, 0.98], [116, 86, 0.82, 0.98], [96, 83, 0.58, 0.98], [80, 76, 0.30, 0.86], [90, 62, 0.50, 0.0],
    ] } },
    t14: { back: { keep: [[62, 96], [100, 104], [124, 100], [128, 74], [150, 74], [176, 62], [200, 46], [232, 50], [226, 80], [246, 92], [246, 168], [200, 236], [140, 236], [70, 232]], at: [
      [66, 104, 0, 0.0], [70, 160, 0, 0.45], [74, 226, 0.04, 1.0], [132, 78, 1.07, 0.0], [152, 77, 1.07, 0.20], [172, 69, 1.07, 0.42], [190, 57, 1.05, 0.62], [206, 50, 1.02, 0.78], [227, 60, 1.06, 0.92], [214, 84, 0.93, 0.90], [238, 94, 0.98, 1.04],
      [212, 160, 0.66, 1.0], [170, 204, 0.36, 1.02], [168, 232, 0.36, 1.10], [228, 160, 0.76, 1.09],
    ] }, front: { keep: [[66, 14], [100, 26], [103, 46], [118, 50], [119, 57], [106, 58], [111, 66], [130, 76], [160, 81], [160, 86], [152, 95], [140, 98], [145, 101], [131, 109], [120, 108], [122, 112], [104, 111], [100, 115], [87, 109], [84, 114], [73, 105], [70, 109], [66, 100]], at: [
      ['h', 66, 65, 16, 0, 0.0, 3.4], [66, 20, 0, -1.7], [98, 34, 0.42, -1.45], [66, 92, 0, 1.05], [116, 54, 0.74, -1.30], [112, 68, 0.84, -0.98], [130, 78, 1.0, -0.86], [159, 84, 1.06, 0.72], [143, 101, 0.90, 1.20], [119, 110, 0.64, 1.30], [84, 111, 0.28, 1.30], [100, 82, 0.50, 0.1],
    ] } },
  },
  'chest-vest': {
    U: { side: [0.16, 1.3], keep: [[70, 80], [76, 56], [84, 38], [98, 27], [110, 26], [104, 46], [93, 63], [104, 69], [122, 70], [139, 66], [146, 46], [156, 28], [178, 26], [166, 48], [158, 80], [162, 104], [170, 120], [172, 160], [184, 172], [200, 206], [110, 236], [56, 210], [60, 90]], at: [
      [98, 30, -0.60, -0.06], [168, 29, 0.62, -0.06], ['o', 81, 70, 7, -0.70, 0.17, 3.8], ['o', 146, 74, 7, 0.70, 0.17, 3.8], [112, 71, 0, 0.13], [66, 96, -1.08, 0.29], [160, 102, 1.02, 0.29], ['o', 104, 114, 14, 0, 0.37, 4.3], [102, 139, 0, 0.56],
      [76, 132, -1.09, 0.54], [172, 126, 1.09, 0.52], [80, 156, -1.09, 0.68], [170, 154, 1.09, 0.68], [72, 176, -1.09, 0.80], [181, 176, 1.09, 0.80], ['o', 106, 186, 13, 0, 0.84, 3.0], [61, 206, -1.09, 0.97], [192, 203, 1.09, 0.97], [106, 229, 0, 1.08],
    ] },
    t08: { side: [0.29, 0.90], flare: 0.22, keep: [[30, 100], [48, 40], [88, 28], [92, 48], [100, 30], [106, 36], [112, 34], [116, 43], [130, 39], [152, 30], [156, 42], [172, 44], [172, 14], [200, 14], [226, 100], [160, 82], [152, 100], [152, 118], [164, 128], [164, 142], [210, 176], [210, 226], [102, 240], [38, 214], [46, 172], [74, 150], [78, 134], [60, 108], [60, 90]], at: [
      [101, 34, -0.50, -0.06], [152, 30, 0.52, -0.06], [111, 50, 0, 0.09], ['o', 103, 92, 22, 0, 0.35, 4.3], [101, 145, 0, 0.67], [101, 170, 0, 0.82], ['o', 101, 220, 9, 0, 1.06, 2.4],
      [65, 92, -1.08, 0.34], [150, 92, 1.08, 0.34], [70, 118, -1.08, 0.52], [152, 118, 1.08, 0.52], [80, 140, -1.08, 0.66], [160, 138, 1.08, 0.66],
      [42, 93, -1.56, 0.26], [82, 34, -1.16, -0.20], [50, 54, -1.40, -0.02], [214, 94, 1.56, 0.26], [176, 22, 1.16, -0.20], [212, 54, 1.40, -0.02], [80, 56, -0.86, 0.06], [160, 54, 0.86, 0.06],
      [43, 208, -1.20, 1.0], [204, 202, 1.20, 1.0], ['o', 84, 161, 6, -0.52, 0.76, 3.0], ['o', 140, 161, 6, 0.52, 0.76, 3.0], [54, 181, -1.14, 0.87], [194, 180, 1.14, 0.87],
    ] },
    t14: { side: [0.53, 0.80], flare: 0.12, keep: [[8, 100], [20, 30], [66, 10], [72, 32], [84, 30], [100, 40], [100, 18], [112, 30], [128, 42], [144, 30], [156, 18], [156, 40], [172, 30], [184, 32], [190, 10], [236, 30], [248, 100], [236, 134], [198, 136], [178, 116], [168, 132], [176, 148], [226, 234], [128, 246], [30, 234], [80, 148], [88, 132], [78, 116], [58, 136], [20, 134]], at: [
      [101, 20, -0.62, -0.14], [155, 20, 0.62, -0.14], [128, 44, 0, 0.09], ['o', 128, 78, 26, 0, 0.32, 3.9], [128, 122, 0, 0.60], ['o', 128, 152, 13, 0, 0.77, 3.3], [128, 238, 0, 1.12],
      [82, 100, -1.0, 0.42], [174, 100, 1.0, 0.42], [90, 130, -1.03, 0.63], [166, 130, 1.03, 0.63], ['o', 98, 148, 5, -0.58, 0.74, 3.2], ['o', 158, 148, 5, 0.58, 0.74, 3.2],
      [84, 40, -0.98, 0.03], [172, 40, 0.98, 0.03], [18, 95, -1.62, 0.22], [238, 95, 1.62, 0.22], [64, 16, -1.22, -0.22], [192, 16, 1.22, -0.22], [30, 128, -1.46, 0.42], [226, 128, 1.46, 0.42],
      [38, 228, -1.24, 1.05], [218, 228, 1.24, 1.05], [52, 180, -1.16, 0.85], [204, 180, 1.16, 0.85],
    ] },
  },
};

const beatQuestWearCv = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv.getContext('2d', { willReadFrequently: true }); };
// 点の組をなめらかに結ぶ曲げ方(薄い板を曲げる式)。[x, y] → [u, v]
function beatQuestWearBend(pairs) {
  const n = pairs.length, N = n + 3, M = [];
  const U = (dx, dy) => { const r = dx * dx + dy * dy; return r ? r * Math.log(r) : 0; };
  const s = 1 / 256; // けた落ちしないように小さくして解く
  const P = pairs.map(([x, y, u, v]) => [x * s, y * s, u, v]);
  for (let i = 0; i < n; i++) M.push([...P.map(q => U(P[i][0] - q[0], P[i][1] - q[1])), 1, P[i][0], P[i][1], P[i][2], P[i][3]]);
  for (let k = 0; k < 3; k++) M.push([...P.map(q => [1, q[0], q[1]][k]), 0, 0, 0, 0, 0]);
  for (let c = 0; c < N; c++) {
    let p = c;
    for (let r = c + 1; r < N; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < N; r++) if (r !== c) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k < N + 2; k++) M[r][k] -= f * M[c][k]; }
  }
  const w = M.map((r, i) => [r[N] / r[i], r[N + 1] / r[i]]);
  return (x, y) => {
    x *= s; y *= s;
    const o = [0, 1].map(k => w[n][k] + w[n + 1][k] * x + w[n + 2][k] * y);
    for (let i = 0; i < n; i++) { const t = U(x - P[i][0], y - P[i][1]); o[0] += w[i][0] * t; o[1] += w[i][1] * t; }
    return o;
  };
}
// 絵を曲げて、回りに M の余白を付けた W×H の面へ(頭上の飾りや広がった布が、元の絵の縁で切れないように)。mirror があれば、その x を軸に右半分を左へ返す
function beatQuestWearWarp(im, part, pairs, W, H, M, mirror) {
  const sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height, k = sw / 256;
  const s = beatQuestWearCv(sw, sh);
  if (part.keep) { s.beginPath(); part.keep.forEach(([x, y]) => s.lineTo(x * k, y * k)); s.closePath(); s.clip(); }
  s.drawImage(im, 0, 0);
  const D = s.getImageData(0, 0, sw, sh).data, A = new Float32Array(sw * sh * 4); // 透明の縁の色が混ざらないよう、濃さを掛けてから拾う
  for (let i = 0; i < D.length; i += 4) { const a = D[i + 3] / 255; A[i] = D[i] * a; A[i + 1] = D[i + 1] * a; A[i + 2] = D[i + 2] * a; A[i + 3] = D[i + 3]; }
  // 大きく引き伸ばすと縁が階段になるので、濃さだけ別にならしておき、写した先で引き締める
  let E = new Float32Array(sw * sh); for (let i = 0; i < E.length; i++) E[i] = D[i * 4 + 3];
  for (let n = 0; n < 4; n++) for (const d of [1, sw]) { const T = new Float32Array(E.length); for (let i = d; i < E.length - d; i++) T[i] = (E[i - d] + 2 * E[i] + E[i + d]) / 4; E = T; }
  const f = beatQuestWearBend(pairs.map(([u, v, x, y]) => [x, y, u, v]));
  // 目印のある範囲だけを計算する
  const xs = pairs.map(q => q[2]), ys = pairs.map(q => q[3]), far = 70, bx0 = Math.max(-M, Math.floor(mirror == null ? Math.min(...xs) : 2 * mirror - Math.max(...xs)) - far), bx1 = Math.min(W + M, Math.ceil(Math.max(...xs)) + far), by0 = Math.max(-M, Math.floor(Math.min(...ys)) - far), by1 = Math.min(H + M, Math.ceil(Math.max(...ys)) + far);
  const ox = mirror == null ? bx0 : mirror, bw = bx1 - bx0, bh = by1 - by0;
  const S = 8, gw = Math.ceil((bx1 - ox) / S) + 2, gh = Math.ceil(bh / S) + 2, G = new Float32Array(gw * gh * 2);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const o = f(ox + i * S, by0 + j * S); G[(j * gw + i) * 2] = o[0]; G[(j * gw + i) * 2 + 1] = o[1]; }
  const g = beatQuestWearCv(W + M * 2, H + M * 2), out = g.createImageData(bw, bh), O = out.data;
  const cub = t => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2];
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const px = mirror == null ? x + 0.5 : Math.abs(bx0 + x + 0.5 - mirror), gx = px / S, gy = (y + 0.5) / S, i = gx | 0, j = gy | 0;
    if (i >= gw - 1) continue;
    const a = gx - i, b = gy - j, q = (j * gw + i) * 2, r = q + gw * 2;
    const at = o => (G[q + o] * (1 - a) + G[q + 2 + o] * a) * (1 - b) + (G[r + o] * (1 - a) + G[r + 2 + o] * a) * b;
    const u = at(0) * k - 0.5, v = at(1) * k - 0.5;
    if (!(u > -1 && v > -1 && u < sw && v < sh)) continue;
    const iu = Math.floor(u), iv = Math.floor(v), cu = cub(u - iu), cv = cub(v - iv), c = [0, 0, 0, 0]; let e = 0;
    for (let m = 0; m < 4; m++) { const yy = iv + m - 1; if (yy < 0 || yy >= sh) continue;
      for (let l = 0; l < 4; l++) { const xx = iu + l - 1; if (xx < 0 || xx >= sw) continue; const t = cu[l] * cv[m], z = (yy * sw + xx) * 4; c[0] += A[z] * t; c[1] += A[z + 1] * t; c[2] += A[z + 2] * t; c[3] += A[z + 3] * t; e += E[z >> 2] * t; } }
    e = (e - 127.5) * 3 + 127.5;
    if (c[3] < 4 || e < 1) continue;
    const z = (y * bw + x) * 4, al = c[3] / 255; O[z] = c[0] / al; O[z + 1] = c[1] / al; O[z + 2] = c[2] / al; O[z + 3] = e;
  }
  g.putImageData(out, bx0 + M, by0 + M); g.translate(M, M);
  return g;
}

// 体の割合 → 元の絵の画素
const beatQuestWearSpots = {
  face: (K) => ([u, v, a, b, c]) => {
    const F = K.face;
    if (typeof a === 'string') return [u, v, F.x + (a === 'l' ? -F.ex : F.ex) + b * F.rx, F.ey + c * F.ry];
    const m = Math.abs(a), d = m <= 1 ? m * F.ex : F.ex + (m - 1) * (F.w - F.ex);
    return [u, v, F.x + Math.sign(a) * d, b < 0 ? F.ey + b * (F.ey - F.top) : F.ey + b * (F.chin - F.ey)];
  },
  torso: (K) => ([u, v, a, b]) => {
    const T = K.torso, y = T[0][0] + b * (T[T.length - 1][0] - T[0][0]);
    let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++;
    const t = Math.max(0, Math.min(1, (y - T[i][0]) / (T[i + 1][0] - T[i][0]))), l = T[i][1] + (T[i + 1][1] - T[i][1]) * t, r = T[i][2] + (T[i + 1][2] - T[i][2]) * t;
    return [u, v, (l + r) / 2 + a * (r - l) / 2, y];
  },
  cape: (K, side) => ([u, v, a, b]) => {
    const C = K.cape, [[x0, y0], [x1, y1], [x2, y2]] = [C[side].shoulder, C[side].edge, C[side].hem];
    // 外の縁は 肩→edge→すその角 を通る曲線
    const cx = 2 * x1 - (x0 + x2) / 2, cy = 2 * y1 - (y0 + y2) / 2, q = 1 - b;
    const ex = q * q * x0 + 2 * q * b * cx + b * b * x2, ey = q * q * y0 + 2 * q * b * cy + b * b * y2;
    const iy = C.neck + (C.spine - C.neck) * b;
    return [u, v, C.x + (ex - C.x) * a, iy + (ey - iy) * a * a];
  },
  // 首の前から肩を越えて、腕の外側まで包む
  neck: (K) => ([u, v, a, b]) => {
    const { top, bot } = K.neck, n = top.length - 1, on = (L) => {
      const i = Math.min(n - 1, Math.floor(a * n)), t = a * n - i;
      return [L[i][0] + (L[i + 1][0] - L[i][0]) * t, L[i][1] + (L[i + 1][1] - L[i][1]) * t];
    };
    const [x0, y0] = on(top), [x1, y1] = on(bot), t = (b + 1) / 2;
    return [u, v, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  },
};
// 'o' は、宝石や紋の形がつぶれないように、その回りだけ同じ倍率で写す印(中心・半径・置く所・倍率)。'h' は左右に返す絵の軸の上に置く時(右半分だけ)
const beatQuestWearPairs = (at, spot) => at.flatMap(p => {
  if (p[0] !== 'o' && p[0] !== 'h') return [spot(p)];
  const [, u, v, r, a, b, s] = p, [, , x, y] = spot([u, v, a, b]);
  return [[0, 0], [1, 0], [0.7, 0.7], [0.7, -0.7], [0, 1], [0, -1], [0.45, 0], [0, 0.45], [0, -0.45], [-1, 0], [-0.7, 0.7], [-0.7, -0.7], [-0.45, 0]].slice(0, p[0] === 'h' ? 9 : 13).map(([i, j]) => [u + i * r, v + j * r, x + i * r * s, y + j * r * s]);
});

// 体の後ろと前の2枚を作る。どちらも元の絵の画素で、回りに m の余白がある(元の絵の左上 = 面の m, m)。印が切・表に無い子・装備なしは null
//   gear { 'chest-mask': 絵 }・ranks { 'chest-mask': 'U' } / posed … 武器を持たせた後の体(元の絵と同じ置き方)。腕を動かした後の形に影を落とす
//   hide … 見せない部位の id の並び(装備の枠と同じ 'arm' 腕・'chest' 胸・'charm' お守り・'inst' 楽器。社長「部位ごとのオンオフ機能も忘れずに」)。見た目だけで、効果はそのまま
function beatQuestWearLayers(sp, base, gear, ranks, posed = base, hide = []) {
  const K = BEAT_QUEST_WEAR_KIDS[sp];
  if (!BEAT_QUEST_WEAR_ON || !K || !gear) return null;
  gear = Object.fromEntries(Object.entries(gear).filter(([name]) => !hide.includes(name.split('-')[0])));
  if (!Object.keys(gear).length) return null;
  const W = base.naturalWidth || base.width, H = base.naturalHeight || base.height, M = Math.round(W * 0.12);
  const sheet = () => { const g = beatQuestWearCv(W + M * 2, H + M * 2); g.translate(M, M); return g; };
  const lay = (g, cv) => g.drawImage(cv, -M, -M); // 余白つきの面どうしを重ねる
  const back = sheet(), front = sheet();
  const spec = (name) => gear[name] && BEAT_QUEST_WEAR_GEAR[name]?.[ranks[name]];
  const bake = (name, part, where, axis, side) => beatQuestWearWarp(gear[name], part, beatQuestWearPairs(part.at, beatQuestWearSpots[where](K, side)), W, H, M, axis);
  const tint = (g, paint) => { g.save(); g.globalCompositeOperation = 'source-atop'; paint(g); g.restore(); };
  // 引き伸ばした縁を、なめらかな線で切りそろえて細い縁取りを付ける。line は切る線、corner はその外側を回る点。corner の側を消す
  const trim = (g, line, corner) => {
    const run = (more) => { g.beginPath(); line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); more?.forEach(p => g.lineTo(...p)); };
    g.save(); g.globalCompositeOperation = 'destination-out'; run(corner); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,12,40,0.75)'; g.lineWidth = W * 0.006; run(); g.stroke(); g.restore();
  };
  const smooth = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  // 体に落ちる影。体の外(背景)には落とさない
  const drop = (cv, blur, dy, color) => {
    const s = sheet();
    s.shadowColor = color; s.shadowBlur = blur; s.shadowOffsetY = dy; lay(s, cv); s.shadowColor = 'transparent';
    s.globalCompositeOperation = 'destination-in'; s.drawImage(posed, 0, 0);
    lay(front, s.canvas);
  };

  // 元の絵のその所だけを、そのまま装備の上に出し直す。境には下の装備へ落ちる影を付ける
  const again = (paths) => {
    const s = sheet(), path = new Path2D(), was = sheet();
    for (const d of paths) path.addPath(new Path2D(d));
    s.save(); s.clip(path); s.drawImage(base, 0, 0); s.restore();
    was.shadowColor = 'rgba(28,12,48,0.7)'; was.shadowBlur = W * 0.012; was.shadowOffsetY = W * 0.004; lay(was, s.canvas);
    tint(front, g => lay(g, was.canvas)); // 装備の無い所(素の体・背景)には何も足さない
  };

  let G = spec('chest-mantle');
  if (G) {
    const cloth = sheet();
    for (const side of ['l', 'r']) { // 左右を別々に曲げて、背すじで合わせる(合わせ目は体の後ろ)
      const c = bake('chest-mantle', G.back, 'cape', null, side), x = Math.round(K.cape.x), [from, w] = side === 'l' ? [-M, x + M] : [x, W + M - x];
      const edge = beatQuestWearSpots.cape(K, side), far = side === 'l' ? -M : W + M, line = smooth(24, t => edge([0, 0, 1 + 0.5 * Math.max(0, t - 0.6) ** 2, t * 0.74]).slice(2));
      trim(c, line, [[far, line[24][1]], [far, -M], [line[0][0], -M]]);
      cloth.drawImage(c.canvas, from + M, 0, w, H + M * 2, from, -M, w, H + M * 2);
    }
    // 体の影を布に落とす。体のすぐ後ろほど暗く、離れるほど明るい
    tint(cloth, g => { g.shadowColor = 'rgba(28,12,48,0.85)'; g.shadowBlur = W * 0.055; g.drawImage(posed, 0, 0); });
    tint(cloth, g => { g.fillStyle = 'rgba(30,16,52,0.14)'; g.fillRect(-M, -M, W + M * 2, H + M * 2); });
    lay(back, cloth.canvas);
    const clasp = bake('chest-mantle', G.front, 'neck', K.neck.x);
    drop(clasp.canvas, W * 0.016, W * 0.010, 'rgba(96,26,70,0.55)');
    lay(front, clasp.canvas);
  }
  G = spec('chest-vest');
  if (G) {
    const vest = bake('chest-vest', G, 'torso');
    for (const s of [-1, 1]) {
      const at = beatQuestWearSpots.torso(K), line = smooth(24, t => at([0, 0, s * (1.03 + (G.flare || 0) * (Math.max(0, 0.18 - t) + Math.max(0, t - 0.88)) / 0.18), G.side[0] + (G.side[1] - G.side[0]) * t]).slice(2)), far = line[12][0] + s * W * 0.16;
      trim(vest, line, [[far, line[24][1]], [far, line[0][1]]]);
    }
    // 胴の丸み。両わきを暗く、少し左上を明るく
    const l = Math.min(...K.torso.map(t => t[1])), r = Math.max(...K.torso.map(t => t[2]));
    tint(vest, g => {
      const m = (r - l) * 0.25, p = g.createLinearGradient(l - m, 0, r + m, 0);
      for (const [t, a, w] of [[0, 0], [0.13, 0.20], [0.17, 0.38], [0.28, 0.08], [0.42, 0.08, 1], [0.70, 0.08], [0.83, 0.42], [0.87, 0.22], [1, 0]]) p.addColorStop(t, w ? `rgba(255,255,255,${a})` : `rgba(24,12,48,${a})`);
      g.fillStyle = p; g.fillRect(-M, -M, W + M * 2, H + M * 2);
    });
    drop(vest.canvas, W * 0.016, W * 0.010, 'rgba(96,26,70,0.55)');
    lay(front, vest.canvas);
  }
  if (spec('chest-mantle') || spec('chest-vest')) again([K.chin]); // あごを、えりや肩ひもの上へ
  G = spec('chest-mask');
  if (G) {
    const mask = bake('chest-mask', G, 'face', G.mirror ? K.face.x : null);
    drop(mask.canvas, W * 0.014, W * 0.008, 'rgba(96,26,70,0.55)');
    lay(front, mask.canvas);
    again([...K.eyes.map(([x, y, rx, ry]) => `M${x - rx} ${y}A${rx} ${ry} 0 1 0 ${x + rx} ${y}A${rx} ${ry} 0 1 0 ${x - rx} ${y}Z`), ...K.over]); // 目・くちばし・鼻先
  }
  return { back: back.canvas, front: front.canvas, m: M };
}
// 1枚にまとめる(元の絵と同じ大きさ。はみ出した所は切れる)
function beatQuestWear(sp, base, gear, ranks, hide = []) {
  const L = beatQuestWearLayers(sp, base, gear, ranks, base, hide);
  if (!L) return base;
  const g = beatQuestWearCv(base.naturalWidth || base.width, base.naturalHeight || base.height);
  g.drawImage(L.back, -L.m, -L.m); g.drawImage(base, 0, 0); g.drawImage(L.front, -L.m, -L.m);
  return g.canvas;
}
