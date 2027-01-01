// ── ビートクエスト: 防具・アクセをモンスターの見た目に重ねる(印は切。配信の parts.json にはまだ入れず、撮影するページだけが読む) ──
// 部品は3つ: 表 39-beat-quest-wear-gear.jsx → この部品(描き方) → 39-beat-quest-wear-kit.jsx(持ち物・表示の入切とのつなぎ)。入れる時は、武器の部品(39-beat-quest-wield-grip.jsx)より後に、この順で並べる
// 一覧用の絵は斜め向き・たたんだ形なので、そのまま貼らない。装備の目印(目の穴・背すじ・すそ…)を、体の目印(目・首・胴の輪かく…)へ
// なめらかに曲げて運び、体の前と後ろに分けて重ねる。モンスターの元の絵は1画素も変えない。
// 装備の表(39-beat-quest-wear-gear.jsx の GEAR)は「装備の絵の点 → 体のどこか(割合)」、体の表(KIDS)は「体のどこか → 元の絵の画素」。掛け合わせるので、体を1つ足せば全部の装備が付く。
const BEAT_QUEST_WEAR_ON = true;

// one … 目が1つ・足が1本の子。
// 元の絵の画素。face: 顔の軸x・目の横の離れ・目の高さ・目の半分の大きさ・目の高さでの顔の半幅・頭のてっぺん・あご / over: 装備の上に出し直す所(くちばしなど)
// torso: 胴の輪かく [y, 左, 右](上から順・首の付け根→すそ) / cape: 首・肩・外のすその角・背すじのすそ / chain・arm・pin は下 / neck: 肩を包むえりの上の縁・下の縁(真ん中→腕の外側) / chin: 首元の装備の上に出し直す、あごから上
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
    // 首飾りの鎖の両端と、いちばん下がる所
    chain: { x: 515, end: [716, 372], low: 486 },
    // 腕。S 肩・H 手のひら(絵の右の腕。左は mir - x)・w 腕の太さの半分(肩・手のひら)・shield 盾の真ん中(腕の割合)と倍率
    arm: { S: [722, 412], H: [803, 640], w: [36, 46], mir: 1034, shield: [0, 0.86, 1.1] },
    side: [[372, 218, 74, 66, -22], [648, 218, 84, 66, -36], [512, 300, 225, 92, -74]], // 横を向いた絵を作る時の寄せ方(beat-quest-mocchi.js の SIDE と同じ)
    // 形を変えずに付ける物の場所 [x, y, 倍率, 傾き(度)]
    pin: { flower: [676, 96, 1.08, 12], plume: [368, 128, -1, 6], bow: [520, 74, 0.98, 4], neck: [515, 474, 0.98, 0], hipR: [634, 738, 1, 0], hipL: [398, 738, 1, 0], hipM: [516, 762, 0.92, 0] },
    // 腰のひも(お守り・楽器を下げる)[左, 真ん中のいちばん下, 右]
    cord: [[277, 700], [515, 772], [757, 700]],
  },
  // 四つ足。胸と前足に付ける。耳・まゆと目・鼻先は、いつも装備の手前
  Tiger: {
    face: { x: 503, ex: 67, ey: 312, rx: 25, ry: 19, w: 176, top: 186, chin: 446 },
    over: [
      'M393 297L407 285L448 296L462 316L450 317V329H423L418 312ZM613 297L599 285L558 296L544 316L556 317V329H583L588 312Z',
      'M296 268L338 174L396 150L444 170L421 236L370 260L352 232ZM711 268L669 174L611 150L563 170L586 236L637 260L655 232Z',
      'M440 346C462 332 545 332 566 346L588 384C574 418 540 435 503 435C466 435 432 418 418 384Z',
    ],
    torso: [[424, 334, 672], [470, 322, 684], [520, 316, 690], [570, 314, 692], [620, 318, 688], [700, 326, 680]],
    chin: 'M240 130H770V416L660 396L645 398L590 425C560 437 450 437 416 425L362 398L345 396L240 416Z',
    cape: { x: 503, neck: 440, spine: 884, r: { shoulder: [694, 452], edge: [788, 660], hem: [836, 878] }, l: { shoulder: [312, 452], edge: [218, 668], hem: [176, 862] } },
    neck: { x: 503, top: [[503, 430], [588, 416], [676, 388], [716, 462]], bot: [[503, 552], [586, 560], [668, 566], [728, 552]] },
    chain: { x: 503, end: [668, 398], low: 506, z: 0.86 },
    arm: { S: [600, 600], H: [607, 820], w: [48, 40], mir: 1012, shield: [1.5, -0.10, 0.92] },
    pin: { flower: [664, 196, 0.86, 14], plume: [344, 210, -0.9, 6], bow: [504, 200, 0.84, 3], neck: [503, 504, 0.88, 0], chest: [612, 520, 0.86, 8], backR: [748, 318, 0.94, 0], backL: [258, 318, -0.94, 0], earR: [705, 264, 0.9, -6], earL: [302, 264, 0.9, 6], hipR: [584, 584, 0.74, 0], hipL: [422, 584, 0.74, 0], hipM: [503, 592, 0.70, 0] },
    pinOn: { 'chest-shield': { hipR: [508, 590, 0.74, 0], hipL: [406, 576, 0.74, 0], hipM: [356, 552, 0.70, 0] } },
    cord: [[317, 500], [503, 590], [690, 500]], cordRound: true, cordDim: true, // 右のわきのすぐ後ろがしっぽなので、ひもは胴の輪かくの中だけに描き、端は後ろへ回り込む形にする
  },
  // 目が1つ・一本足。仮面は大きな目の縁飾り、首から下の物は玉のすぐ下に付ける
  Suezo: {
    face: { one: true, x: 580, ex: 240, ey: 525, rx: 240, ry: 137, w: 290, top: 264, chin: 822 },
    over: ['M333 553C400 455 500 384 580 384C660 384 762 455 824 563C740 642 660 662 580 662C500 662 408 642 333 553Z', 'M322 560L338 600C398 720 480 766 580 766C690 766 772 716 812 612L842 578L822 566C762 652 690 682 580 682C470 682 398 652 336 574Z', 'M333 556C408 640 500 658 580 658C660 658 742 640 824 565L828 580C762 660 690 692 580 692C470 692 398 660 330 580Z'], // 目・口・その間のまぶた(口をあけた時に、細い帯が口の上に残らないように)
    torso: [[806, 496, 664], [850, 509, 648], [900, 520, 639], [950, 526, 633], [1000, 524, 636]],
    lip: [[318, 559], [336, 576], [358, 595], [387, 624], [422, 650], [474, 676], [510, 684], [540, 686], [580, 687], [620, 686], [670, 681], [720, 670], [756, 655], [784, 639]], // 上くちびるの線(beat-quest-suezo.js の LIP と同じ所)
    chin: 'M270 240H890V560C880 706 760 831 580 831C400 831 290 706 270 560Z',
    cape: { x: 580, neck: 770, spine: 1040, r: { shoulder: [792, 742], edge: [880, 868], hem: [926, 1012] }, l: { shoulder: [368, 742], edge: [280, 872], hem: [232, 1000] } },
    neck: { x: 580, top: [[580, 806], [622, 806], [668, 786], [726, 770]], bot: [[580, 896], [632, 900], [690, 892], [748, 850]], z: 0.66 },
    // 胴着は、玉を頭に見立てて、そのすぐ下に胴を着せる(舌に隠れる左より、少し右へ寄せる)。[y, 左, 右]
    vest: [[786, 460, 748], [830, 456, 752], [872, 468, 740], [918, 476, 732], [990, 446, 762]], vestZ: 0.46,
    // bib … 首飾りの上に出し直す、目と口
    bib: 'M318 240H842V572C800 692 702 768 580 768C458 768 360 692 318 572Z',
    chain: { x: 580, end: [852, 648], low: 800, z: 0.9, least: 104, ball: [580, 545, 289, 794] }, // ball … 鎖は玉の輪かくの中だけ [真ん中 x, y, 半径, どの高さより上か]
    // least … 飾りの真ん中を、鎖の下へ少なくともこれだけ離す(口に掛からないように)
    cord: [[308, 648], [580, 806], [852, 648]], cordDim: true,
    arm: { one: true, S: [580, 885], H: [580, 1005], w: [62, 60], mir: 1160, shield: [4.2, -1.16, 1.06], glove: [-92, 196, 50], low: 80 }, // low … 胴着の時、足の輪・布は、すその下に見える所まで下げる
    // glove … 足が短いので、手甲だけは [始まり, 長さ, 幅の半分] で長く取る
    pin: { flower: [764, 336, 1.3, 14], plume: [410, 330, -1.12, -26], bow: [586, 284, 1.06, 3], neck: [580, 884, 0.9, 0], chest: [708, 776, 0.74, 10], backR: [850, 316, 1.05, 0], backL: [310, 316, -1.05, 0], hipR: [690, 782, 0.84, 0], hipL: [796, 708, 0.84, 0], hipM: [592, 806, 0.74, 0] }, // 左は舌に隠れるので、下げる物は2つとも右へ
    pinOn: { 'chest-vest': { hipR: [704, 772, 0.72, 0] }, 'chest-shield': { hipR: [688, 786, 0.74, 0], hipL: [592, 806, 0.74, 0], hipM: [500, 796, 0.74, 0] } }, // 胴着・盾と一緒の時
  },
};

// read … 画素を読む面(端末の描画の部品を使わない)
const beatQuestWearCv = (w, h, read = false) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv.getContext('2d', read ? { willReadFrequently: true } : undefined); };
// なめらかに拾う時の重み(1画素を64に分けた場所ごと・4点)
const BEAT_QUEST_WEAR_CUB = Float32Array.from({ length: 65 * 4 }, (_, i) => { const t = (i >> 2) / 64; return [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2][i & 3]; });
// 装備の絵の画素と、濃さをならした物。1枚につき1回だけ
const BEAT_QUEST_WEAR_SRC = new WeakMap();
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
// 絵を曲げて、W×H の絵の上に置く1枚を作る(回りに M まではみ出してよい。頭上の飾りや広がった布のため)。戻り値 { cv, x, y, w, h }(元の絵の画素)。mirror があれば、その x を軸に右半分を左へ返す
function beatQuestWearWarp(im, part, pairs, W, H, M, mirror, K = 1) { // K … 焼く細かさ(1 = 元の絵の画素)
  const sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height, k = sw / 256;
  let src = BEAT_QUEST_WEAR_SRC.get(part) ;
  if (!src) {
    const s = beatQuestWearCv(sw, sh, true);
    if (part.keep) { s.beginPath(); part.keep.forEach(([x, y]) => s.lineTo(x * k, y * k)); s.closePath(); s.clip(); }
    s.drawImage(im, 0, 0);
    const D = s.getImageData(0, 0, sw, sh).data, A = new Float32Array(sw * sh * 4); // 透明の縁の色が混ざらないよう、濃さを掛けてから拾う
    for (let i = 0; i < D.length; i += 4) { const a = D[i + 3] / 255; A[i] = D[i] * a; A[i + 1] = D[i + 1] * a; A[i + 2] = D[i + 2] * a; A[i + 3] = D[i + 3]; }
    // 大きく引き伸ばすと縁が階段になるので、濃さだけ別にならしておき、写した先で引き締める
    let E = new Float32Array(sw * sh); for (let i = 0; i < E.length; i++) E[i] = D[i * 4 + 3];
    for (let n = 0; n < 4; n++) for (const d of [1, sw]) { const T = new Float32Array(E.length); for (let i = d; i < E.length - d; i++) T[i] = (E[i - d] + 2 * E[i] + E[i + d]) / 4; E = T; }
    BEAT_QUEST_WEAR_SRC.set(part, src = { A, E });
  }
  const { A, E } = src;
  const f = beatQuestWearBend(pairs.map(([u, v, x, y]) => [x, y, u, v]));
  // 目印のある範囲だけを計算する
  const xs = pairs.map(q => q[2]), ys = pairs.map(q => q[3]), far = 70, bx0 = Math.max(-M, Math.floor(mirror == null ? Math.min(...xs) : 2 * mirror - Math.max(...xs)) - far), bx1 = Math.min(W + M, Math.ceil(Math.max(...xs)) + far), by0 = Math.max(-M, Math.floor(Math.min(...ys)) - far), by1 = Math.min(H + M, Math.ceil(Math.max(...ys)) + far);
  const ox = mirror == null ? bx0 : mirror, bw = bx1 - bx0, bh = by1 - by0;
  const S = 8, dw = Math.round(bw * K), dh = Math.round(bh * K), gw = Math.ceil((bx1 - ox) / S) + 2, gh = Math.ceil(bh / S) + 2, G = new Float32Array(gw * gh * 2);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const o = f(ox + i * S, by0 + j * S); G[(j * gw + i) * 2] = o[0]; G[(j * gw + i) * 2 + 1] = o[1]; }
  const g = beatQuestWearCv(dw, dh), out = new window.ImageData(dw, dh), O = out.data; // 要る所だけの面(ためておいても重くならない)
  const C = BEAT_QUEST_WEAR_CUB, step = 1 / K / S;
  for (let y = 0; y < dh; y++) {
    const gy = (y + 0.5) * step, j = gy | 0, b = gy - j, b1 = 1 - b;
    for (let x = 0; x < dw; x++) {
      const ax = (x + 0.5) / K, gx = (mirror == null ? ax : Math.abs(bx0 + ax - mirror)) / S, i = gx | 0;
      if (i >= gw - 1) continue;
      const a = gx - i, a1 = 1 - a, q = (j * gw + i) * 2, r = q + gw * 2;
      const u = ((G[q] * a1 + G[q + 2] * a) * b1 + (G[r] * a1 + G[r + 2] * a) * b) * k - 0.5, v = ((G[q + 1] * a1 + G[q + 3] * a) * b1 + (G[r + 1] * a1 + G[r + 3] * a) * b) * k - 0.5;
      if (!(u >= 1 && v >= 1 && u < sw - 2 && v < sh - 2)) continue; // 絵の縁の2画素は、どの装備も透明
      const iu = u | 0, iv = v | 0, o = iv * sw + iu;
      if (E[o] + E[o + 1] + E[o + sw] + E[o + sw + 1] < 8) continue;
      const cu = ((u - iu) * 64 | 0) * 4, cv = ((v - iv) * 64 | 0) * 4;
      let c0 = 0, c1 = 0, c2 = 0, c3 = 0, e = 0;
      for (let m = 0; m < 4; m++) {
        const w = C[cv + m], n = o + (m - 1) * sw - 1;
        for (let l = 0; l < 4; l++) { const t = C[cu + l] * w, z = (n + l) * 4; c0 += A[z] * t; c1 += A[z + 1] * t; c2 += A[z + 2] * t; c3 += A[z + 3] * t; e += E[n + l] * t; }
      }
      e = (e - 127.5) * 3 + 127.5;
      if (c3 < 4 || e < 1) continue;
      const z = (y * dw + x) * 4, al = 255 / c3; O[z] = c0 * al; O[z + 1] = c1 * al; O[z + 2] = c2 * al; O[z + 3] = e;
    }
  }
  g.putImageData(out, 0, 0);
  return { cv: g.canvas, x: Math.round((bx0 + M) * K) / K - M, y: Math.round((by0 + M) * K) / K - M, w: dw / K, h: dh / K }; // 面の画素にそろえて置く(にじませない)
}

// 絵を縮めて写す時(体が小さい子)は、細かく作ってから縮める(縁が階段にならないように)
function beatQuestWearFineWarp(im, part, pairs, W, H, M, mirror, K) {
  const wide = (i) => { const v = pairs.map(q => q[i]); return Math.max(...v) - Math.min(...v); }, n = Math.min(3, Math.ceil((im.naturalWidth || im.width) / 256 * wide(1) / (wide(3) * K) * 0.8)); // 絵の1画素を、写した先の何画素に縮めるか(縦で見る。横は左右に返す物があるため)
  const v = beatQuestWearWarp(im, part, pairs, W, H, M, mirror, K * Math.max(1, n)); if (n <= 1) return v;
  const g = beatQuestWearCv(Math.max(1, Math.round(v.cv.width / n)), Math.max(1, Math.round(v.cv.height / n))); g.imageSmoothingQuality = 'high'; g.drawImage(v.cv, 0, 0, g.canvas.width, g.canvas.height); v.cv.width = 1; return { ...v, cv: g.canvas };
}

// 体の割合 → 元の絵の画素
const beatQuestWearSpots = {
  face: (K) => ([u, v, a, b, c]) => {
    const F = K.face;
    if (typeof a === 'string') return [u, v, F.x + (a === 'c' ? 0 : a === 'l' ? -F.ex : F.ex) + b * F.rx, F.ey + c * F.ry];
    const m = Math.abs(a), d = m <= 1 ? m * F.ex : F.ex + (m - 1) * (F.w - F.ex);
    return [u, v, F.x + Math.sign(a) * d, b < 0 ? F.ey + b * (F.ey - F.top) : F.ey + b * (F.chin - F.ey)];
  },
  torso: (K) => ([u, v, a, b]) => {
    const T = K.torso, y = T[0][0] + b * (T[T.length - 1][0] - T[0][0]);
    let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++;
    const t = Math.max(0, Math.min(1, (y - T[i][0]) / (T[i + 1][0] - T[i][0]))), l = T[i][1] + (T[i + 1][1] - T[i][1]) * t, r = T[i][2] + (T[i + 1][2] - T[i][2]) * t;
    return [u, v, (l + r) / 2 + a * (r - l) / 2, y];
  },
  vest: (K) => beatQuestWearSpots.torso({ torso: K.vest }),
  chain: (K, name, part) => ([u, v, a, b]) => { // 鎖は両端から垂れる弧
    const C = K.chain, y = C.low + (C.end[1] - C.low) * a * a, first = C.least ? part.at.find(p => p[0] === 'o')[5] : 0;
    return [u, v, C.x + (C.end[0] - C.x) * a, y + b * (C.fall || 1) + (b > 0 && C.least ? Math.max(0, C.least - first) : 0)];
  },
  arm: (K, name, rank) => ([u, v, a, b]) => { // 腕の座標。肩が 0, 0・手の方が下
    const q = /gauntlet|fingerless/.test(name) ? K.arm.glove : /bangle|armband|ring/.test(name) ? K.arm.cuff : null; // [始まり, 長さ, 幅の半分]。細長い腕で、手甲と腕輪が縦に伸びないように
    if (q) { const [y, len, w] = q; return [u, v, a * (rank === 't14' && name === 'arm-gauntlet' && K.z != null ? Math.min(w, len / 4.8) /* 翼が内側へのびないように */ : w), y + b * len]; }
    const { S, H, w } = K.arm, l = Math.hypot(H[0] - S[0], H[1] - S[1]), t = Math.max(0, Math.min(1, b));
    return [u, v, a * (w[0] + (w[1] - w[0]) * t), b * l];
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
// z … その子の体の大きさに合わせた倍率(モッチー = 1)
const beatQuestWearPairs = (at, spot, z = 1) => at.flatMap(p => {
  if (p[0] !== 'o' && p[0] !== 'h') return [spot(p)];
  const [, u, v, r, a, b, s, turn = 0] = p, [, , x, y] = spot([u, v, a, b]), C = Math.cos(turn) * r * s * z, S = Math.sin(turn) * r * s * z; // turn … 絵を回して置く(指輪)
  return [[0, 0], [1, 0], [0.7, 0.7], [0.7, -0.7], [0, 1], [0, -1], [0.45, 0], [0, 0.45], [0, -0.45], [-1, 0], [-0.7, 0.7], [-0.7, -0.7], [-0.45, 0]].slice(0, p[0] === 'h' ? 9 : 13).map(([i, j]) => [u + i * r, v + j * r, x + i * C - j * S, y + i * S + j * C]);
});

// 下げる物の絵のまん中の色から、ひもの色を作る。(寄せる明るさ, 割合) → 色
const beatQuestWearDye = (im) => { const t = beatQuestWearCv(1, 1); t.drawImage(im, 0, 0, 1, 1); const c = [...t.getImageData(0, 0, 1, 1).data].slice(0, 3); return (to, v) => `rgb(${c.map(q => Math.round(q + (to - q) * v)).join(',')})`; };
// 胴着の上に下げる時の付け根: びょうと、短いひも。x, y … 下げる点
function beatQuestWearLoop(g, im, x, y, z) {
  const mix = beatQuestWearDye(im), top = y - 24 * z;
  g.save(); g.lineCap = 'round';
  for (const [w, c, d] of [[15, mix(10, 0.72)], [10, mix(20, 0.25)], [10, mix(255, 0.42), [5, 13]]]) { g.setLineDash(d || []); g.lineWidth = w * z; g.strokeStyle = c; g.beginPath(); g.moveTo(x, top); g.lineTo(x, y + 8 * z); g.stroke(); }
  g.setLineDash([]);
  for (const [r, c, o] of [[14, mix(10, 0.78), 0], [10.5, mix(255, 0.45), 0], [5, mix(255, 0.85), -3]]) { g.fillStyle = c; g.beginPath(); g.arc(x + o * z, top + o * z, r * z, 0, Math.PI * 2); g.fill(); }
  g.restore();
}
const BEAT_QUEST_WEAR_KEPT = new Map();
// 曲げた1枚は、同じ子・同じ装備・同じ細かさなら使い回す(場面が替わるたびに計算し直さない)
const beatQuestWearKept = (id, make) => { const C = BEAT_QUEST_WEAR_KEPT; let v = C.get(id); if (v) C.delete(id); else v = make(); C.set(id, v); while (C.size > 32) C.delete(C.keys().next().value); return v; };
const beatQuestWearSpec = (gear, ranks, name) => (gear[name] && BEAT_QUEST_WEAR_GEAR[name]?.[ranks[name]]) || null;
// 付ける所。同じ所を使う物が重なったら、空いている所へ回す(アクセは3つまで付く)。{ 装備: K.pin の名前 }
const BEAT_QUEST_WEAR_MASK_LOW = new Set(['N', 'U', 'R', 'L', 't08']); // 頭のてっぺんのリボンが見える仮面
// リボンを付ける所 [x, y, 倍率, 傾き]。てっぺんの表が無い子と、てっぺんのほかは、花・羽・顔の表から作る
const beatQuestWearBow = (K, at) => { const { flower: f, plume: u } = K.pin, F = K.face, b = K.pin.bow || [F.x, F.top + (F.ey - F.top) * 0.12, Math.abs(f[2]) * 0.9, 3], z = b[2]; return at === 'bowR' ? [f[0], f[1] + 20 * z, z * 0.92, 28] : at === 'bowL' ? [u[0], u[1] + 20 * z, z * 0.92, -28] : at === 'bowS' ? [F.x - F.w * 0.98, F.ey + (F.chin - F.ey) * 0.45, z * 0.8, -62] : b; };
// 品ごとに付ける部位(社長 2027/1/1「アクセのパーツによって部位決めて作りたい」)。前から順に、空いている所へ付く
const BEAT_QUEST_WEAR_HIPS = ['hipR', 'hipL', 'hipM'];
const BEAT_QUEST_WEAR_SITES = {
  'kiki-ribbon': ['bow'], 'charm-flower': ['flower', 'plume', 'bow'], 'inst-feather': ['plume', 'flower', 'bow'], 'charm-feathercharm': ['plume', 'flower', 'bow'], 'charm-earring': ['ear'], // 頭
  'inst-bell': ['neck'], 'inst-twinbell': ['neck'], 'charm-jewel': ['chest'], // 首もと・胸
  'inst-drum': ['backR', 'backL'], 'inst-fork': ['backR', 'backL'], 'inst-staff': ['backR', 'backL'], // 背中
  'charm-horn': ['hipR'], 'charm-pouch': ['hipR'], 'charm-nut': ['hipR'], 'inst-gear': ['hipL'], // 腰
};
const beatQuestWearBase = (n) => n.replace('~2', '');
// { 装備: 付く所 }。1つの所に付くのは1つだけ。ふさがっていたら次の所、どこも無ければ腰の空いている所
function beatQuestWearPins(gear, ranks) {
  const out = {}, used = new Set(beatQuestWearSpec(gear, ranks, 'chest-pendant') ? ['neck'] : []), L = Object.keys(gear).filter(n => BEAT_QUEST_WEAR_GEAR[n]?.pin && beatQuestWearSpec(gear, ranks, n)); // 首飾りの時、首もとの鈴は腰へ
  const take = (n, at) => { if (!at || used.has(at)) return false; out[n] = at; used.add(at); return true; }, sites = (n) => [...BEAT_QUEST_WEAR_SITES[beatQuestWearBase(n)], ...BEAT_QUEST_WEAR_HIPS];
  for (const n of L.filter(n => !take(n, sites(n)[0]))) sites(n).some(at => take(n, at));
  // 頭のてっぺんの物(リボンなど): 上の飾りが高い仮面の時は、隠れないように仮面の手前へ出す。花のいない右(bowR)・羽のいない左(bowL)・どちらもいる時は左のほお(bowS)
  const top = L.find(n => out[n] === 'bow'); if (top && beatQuestWearSpec(gear, ranks, 'chest-mask') && !BEAT_QUEST_WEAR_MASK_LOW.has(ranks['chest-mask'])) out[top] = !used.has('flower') ? 'bowR' : !used.has('plume') ? 'bowL' : 'bowS';
  return out;
}
// 付く所 [x, y, 倍率, 傾き]。体の表(pin)に無い所は、首飾り・マント・顔の表から作る
const beatQuestWearPlace = (K, at) => {
  if (K.pin[at]) return K.pin[at]; if (at.startsWith('bow')) return beatQuestWearBow(K, at);
  const z = Math.abs(K.pin.hipR[2]), C = K.chain, F = K.face, r = K.cape.r.shoulder, l = K.cape.l.shoulder, side = (K.torso[1][2] - C.x) * 0.52;
  return at === 'neck' ? [C.x, C.low - 8 * z, z * 0.8, 0] : at === 'chest' ? [C.x + side, C.low + 8 * z, z, 8] : at === 'backR' ? [r[0] + 24 * z, r[1] - 96 * z, z, 0] : at === 'backL' ? [l[0] - 24 * z, l[1] - 96 * z, -z, 0]
    : at === 'earR' ? [F.x + F.w * 0.96, F.ey + (F.chin - F.ey) * 0.16, z, 0] : [F.x - F.w * 0.96, F.ey + (F.chin - F.ey) * 0.16, z, 0];
};
const beatQuestWearRoom = (W, K) => Math.round(Math.max(W * 0.12, (K && K.room) || 0)); // 体の絵の回りの余白。room … 絵が体でいっぱいの子
// 腕の付け根・向き(弧度)・長さの割合。side 1 = 絵の右の腕(表の S・H)/ 0 = 絵の左の腕(左右を返すか、左右で形がちがう子は arm.L)
const beatQuestWearArm = (K, side) => { const { S, H, mir, L } = K.arm, f = side ? [S, H] : L || [[mir - S[0], S[1]], [mir - H[0], H[1]]], len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]); return { S: f[0], H: f[1], a: Math.atan2(f[1][1] - f[0][1], f[1][0] - f[0][0]), z: !side && L ? len(...L) / len(S, H) : 1 }; };
const beatQuestWearFine = (sp) => BEAT_QUEST_WEAR_KIDS[sp].fine || BEAT_QUEST_WEAR_FINE;
// その武器の持ち方の表。武器を持つ絵がまだ無い子は空(体は動かないまま)
const beatQuestWearGrip = (sp, form) => (!Object.hasOwn(BEAT_QUEST_GRIP_KIDS, sp) ? {} : form ? beatQuestGripKid(sp, form) : BEAT_QUEST_GRIP_KIDS[sp]);
// その子がその装備を着ける時に曲げる絵の一覧 { 控えの名前: 作る関数 }。重いのはここだけ
function beatQuestWearMakes(sp, W, H, gear, ranks, k) {
  const K = BEAT_QUEST_WEAR_KIDS[sp], warp = K.z == null ? beatQuestWearWarp : beatQuestWearFineWarp, M = beatQuestWearRoom(W, K), A = Math.max(M, K.arm.room || 0) /* 腕の物を曲げる面の余白 */, out = {}, id = (name, where, side = '') => `${sp}|${k}|${name}|${ranks[name]}|${where}|${side}`;
  const size = { face: K.face.one ? 1 : K.face.ex / 139, torso: K.torsoZ || (K.torso[2][2] - K.torso[2][1]) / 458, vest: K.vestZ || 1, chain: K.chain.z || 1, neck: K.neck.z || 1, arm: K.arm.w[1] / 46, cape: 1 }, fat = (name) => (K.arm.cuff && /gauntlet|fingerless|bangle|band|ring/.test(name) ? K.arm.glove[2] / 46 : size.arm);
  // 残りの28体(K.z がある子)だけの直し: 胴着は、わきの点を布の内側から取る(幅の広い体で、わきに透けた穴があかないように)・翼の広い首飾りは、鎖の幅に収める
  const fit = (part, where) => {
    if (K.z == null || !/torso|vest/.test(where)) return part.at;
    const side = (p) => typeof p[0] === 'number' && Math.abs(p[2]) >= 1 && Math.abs(p[2]) <= 1.1 && p[3] > 0.45 && p[3] < 0.9, L = part.at.map(p => (side(p) ? [p[0] - Math.sign(p[2]) * 3, ...p.slice(1)] : p)), S = L.filter(side);
    const mid = part.at.map(p => (p[0] === 'o' ? [p[1], p[2], p[4], p[5]] : p)).filter(p => p[2] === 0).sort((a, b) => a[3] - b[3]); // 布の真ん中の線
    for (const p of S) { const i = Math.max(1, mid.findIndex(q => q[3] >= p[3])), a = mid[i - 1], b = mid[i]; if (!b) continue; const t = Math.max(0, Math.min(1, (p[3] - a[3]) / (b[3] - a[3] || 1))); L.push([(p[0] + a[0] + (b[0] - a[0]) * t) / 2, (p[1] + a[1] + (b[1] - a[1]) * t) / 2, p[2] / 2, p[3]]); } // 真ん中とわきの間
    return L;
  };
  const wide = (part, where) => (K.z != null && where === 'chain' && part.wide ? Math.min(size.chain, (K.chain.end[0] - K.chain.x) / 130) : size[where]);
  const add = (name, part, where, axis = null, side = '') => { out[id(name, where, side)] = () => warp(gear[name], part, beatQuestWearPairs(fit(part, where), beatQuestWearSpots[where](K, side, part), wide(part, where)), W, H, M, axis, k); };
  for (const name of Object.keys(gear)) {
    const G = beatQuestWearSpec(gear, ranks, name); if (!G) continue;
    if (name === 'chest-mantle') { add(name, G.back, 'cape', null, 'l'); add(name, G.back, 'cape', null, 'r'); add(name, G.front, 'neck', K.neck.x); }
    else if (name === 'chest-vest') add(name, G, K.vest ? 'vest' : 'torso');
    else if (name === 'chest-pendant') add(name, K.chain.least && G.wide ? (G.one ||= { ...G, at: G.at.filter((_, i) => !G.wide.includes(i)) }) : G, 'chain');
    else if (name === 'chest-mask') { const F = K.face.one ? G.one : G; add(name, F, 'face', F.mirror ? K.face.x : null); }
    else if (name.startsWith('arm-')) out[id(name, 'arm')] = () => warp(gear[name], G, beatQuestWearPairs(G.at, beatQuestWearSpots.arm(K, name, ranks[name]), fat(name) * (K.z != null && ranks[name] === 't14' && name === 'arm-gauntlet' && K.arm.glove ? Math.min(1, K.arm.glove[1] / 4.8 / K.arm.glove[2]) : 1)), A, A * 2.6, A, null, k);
  }
  return { out, id };
}
// 戦いの前の空き時間に、1枚ずつ手を返しながら作っておく
async function beatQuestWearBakeAhead(sp, base, gear, ranks) {
  const { out } = beatQuestWearMakes(sp, base.naturalWidth || base.width, base.naturalHeight || base.height, gear, ranks, beatQuestWearFine(sp));
  for (const [id, make] of Object.entries(out)) if (!BEAT_QUEST_WEAR_KEPT.has(id)) { beatQuestWearKept(id, make); await new Promise((ok) => setTimeout(ok)); }
}
const BEAT_QUEST_WEAR_FINE = 0.6; // 焼く細かさ(元の絵の1画素に対して)。選ぶ画面も技の舞台も同じ物を使い回す
// 腕に付ける物: 腕の座標で1枚だけ焼き、腕の向きに合わせて回して置く(技で腕を振る時も同じ1枚)。左の腕は左右に返す
function beatQuestWearLimbs(sp, W, H, gear, ranks, k) {
  const K = BEAT_QUEST_WEAR_KIDS[sp], { S, H: palm } = K.arm, A = beatQuestWearRoom(W, K), spec = (name) => beatQuestWearSpec(gear, ranks, name), Q = beatQuestWearMakes(sp, W, H, gear, ranks, k);
  const limb = Object.keys(gear).filter(n => n.startsWith('arm-') && spec(n)).map(n => {
    const v = beatQuestWearKept(Q.id(n, 'arm'), Q.out[Q.id(n, 'arm')]), low = spec('chest-vest') && !/gauntlet|fingerless/.test(n) && K.arm.low, q = low ? 0.8 : 1;
    return { both: !!spec(n).both, cv: v.cv, x: v.x * q, y: v.y * q + (low || 0), w: v.w * q, h: v.h * q };
  });
  // 腕の物が2つ以上の時は、手の先の側から順に間を空けて、肩の側へずらす
  const len9 = Math.hypot(palm[0] - S[0], palm[1] - S[1]), names = Object.keys(gear).filter(n => n.startsWith('arm-') && spec(n)); if (names.length > 1) { let edge = 9; const T = { 'arm-fingerless': [0.92, 0.40], 'arm-gauntlet': [0.9, 0.42], 'arm-bangle': [0.74, 0.22], 'arm-ring': [0.66, 0.16], 'arm-armband': [0.58, 0.22], 'arm-band': [0.36, 0.16] } /* [まん中, 半分の長さ](腕の割合) */; for (const n of [...names].sort((a, b) => T[b][0] - T[a][0])) { const [c, h] = T[n], to = Math.max(0.04, Math.min(c, edge - h)); limb[names.indexOf(n)].y += (to - c) * len9; edge = to - h; } }
  const shield = ['chest-shield', 'chest-towershield'].find(spec), G = shield && spec(shield); // 盾は、武器と反対の腕に。腕を下げた時にまっすぐ立つ向き
  if (G) {
    const im = gear[shield], z = 256 / (im.naturalWidth || im.width), n = Math.round(A * 3.4), g = beatQuestWearCv(n * 2 * k, n * 2 * k), l = Math.hypot(palm[0] - S[0], palm[1] - S[1]), [a, b, size] = K.arm.shield;
    g.imageSmoothingQuality = 'high'; g.scale(k, k); g.translate(n + a * K.arm.w[1], n + b * l); g.rotate(Math.PI / 2 - Math.atan2(palm[1] - S[1], palm[0] - S[0])); g.scale(G.s * size, G.s * size); g.translate(-G.c[0], -G.c[1]); g.scale(z, z); g.drawImage(im, 0, 0);
    limb.push({ both: false, shield: true, cv: g.canvas, x: -n, y: -n, w: n * 2, h: n * 2 });
  }
  return limb;
}
// 体の後ろ・前・腕に付ける物を作る。後ろと前は、元の絵の画素で、回りに m の余白がある(元の絵の左上 = 面の m, m)。印が切・表に無い子・装備なしは null
//   gear { 'chest-mask': 絵 }・ranks { 'chest-mask': 'U' } / posed … 武器を持たせた後の体(元の絵と同じ置き方)。腕を動かした後の形に影を落とす
//   split … 腕に付ける物を前の面へ焼かずに、limb のまま返す(技の舞台で、腕と一緒に動かす)
//   apart … 足が1本の子だけ。足(しっぽ)に付く物を、前の面と分けて leg に返す(しっぽを曲げる時に一緒に曲げる)
//   見せない部位の装備は、gear に入れないで渡す(39-beat-quest-wear-kit.jsx の of)
// 重いので、区切りごとに手を返せる形(yield)で書く。まとめて作る時は beatQuestWearLayers・空き時間に少しずつ作る時は beatQuestWearDressed
function* beatQuestWearLayersGo(sp, base, gear, ranks, { posed = base, arms = null, k = beatQuestWearFine(sp), split = false, apart = false } = {}) {
  const K = BEAT_QUEST_WEAR_KIDS[sp];
  if (!BEAT_QUEST_WEAR_ON || !K || !gear) return null;
  if (!Object.keys(gear).length) return null;
  const W = base.naturalWidth || base.width, H = base.naturalHeight || base.height, M = beatQuestWearRoom(W, K), Z = K.z || 1, V = W * Z; // V … 影・縁取りの太さのもと(体が小さい子は細く)
  const sheet = () => { const g = beatQuestWearCv(Math.round((W + M * 2) * k), Math.round((H + M * 2) * k)); g.scale(k, k); g.translate(M, M); return g; };
  const lay = (g, cv) => g.drawImage(cv, -M, -M, cv.width / k, cv.height / k); // 余白つきの面どうしを重ねる
  const back = sheet(), front = sheet(), leg = K.arm.one ? sheet() : front, head = K.bloom ? sheet() : front; // head … 花に付ける子の、仮面と頭の飾り
  const spec = (name) => beatQuestWearSpec(gear, ranks, name), Q = beatQuestWearMakes(sp, W, H, gear, ranks, k), warped = (...at) => beatQuestWearKept(Q.id(...at), Q.out[Q.id(...at)]);
  const bake = (...at) => { const v = warped(...at), g = sheet(); g.drawImage(v.cv, v.x, v.y, v.w, v.h); return g; }; // 使う側が上から描き足すので、写しを渡す
  const tint = (g, paint) => { g.save(); g.globalCompositeOperation = 'source-atop'; paint(g); g.restore(); };
  // 引き伸ばした縁を、なめらかな線で切りそろえて細い縁取りを付ける。line は切る線、corner はその外側を回る点。corner の側を消す
  const trim = (g, line, corner) => {
    const run = (more) => { g.beginPath(); line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); more?.forEach(p => g.lineTo(...p)); };
    g.save(); g.globalCompositeOperation = 'destination-out'; run(corner); g.closePath(); g.fill();
    g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,12,40,0.75)'; g.lineWidth = V * 0.006; run(); g.stroke(); g.restore();
  };
  const smooth = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  // 体に落ちる影。体の外(背景)には落とさない
  const drop = (cv, blur, dy, color, to = front) => {
    const s = sheet();
    s.shadowColor = color; s.shadowBlur = blur * k; s.shadowOffsetY = dy * k; lay(s, cv); s.shadowColor = 'transparent';
    s.globalCompositeOperation = 'destination-in'; s.drawImage(posed, 0, 0);
    lay(to, s.canvas);
  };

  // 元の絵のその所(顔・あご・目など)では、装備をくり抜いて体をそのまま見せる(くわえた武器や、開いた口も隠れない)。境には、装備へ落ちる影を付ける
  const again = (paths, to = front) => {
    const s = sheet(), path = new Path2D(), was = sheet();
    for (const d of paths) path.addPath(new Path2D(d));
    s.save(); s.clip(path); s.drawImage(base, 0, 0); s.restore();
    was.shadowColor = 'rgba(28,12,48,0.7)'; was.shadowBlur = V * 0.012 * k; was.shadowOffsetY = V * 0.004 * k; lay(was, s.canvas);
    tint(to, g => lay(g, was.canvas)); // 装備の無い所(素の体・背景)には何も足さない
    to.save(); to.globalCompositeOperation = 'destination-out'; lay(to, s.canvas); to.restore();
  };

  // 腰のひも。2色のより目。色は下げる物の絵から取る。着る物より先に描く(えり・首飾りの下を通る)。胴着の時は中に隠れるので描かない
  const at9 = beatQuestWearPins(gear, ranks), pins = Object.keys(at9), hung = pins.filter(n => at9[n].startsWith('hip'));
  const cord = () => {
    if (!hung.length || !K.cord) return;
    const mix = beatQuestWearDye(gear[hung[0]]), [a, b, d] = K.cord, s = sheet();
    const line = (w, color, dash, off = 0) => {
      s.beginPath();
      if (K.cordRound) s.ellipse((a[0] + d[0]) / 2, a[1], (d[0] - a[0]) / 2 + 12 * Z, b[1] - a[1], 0, Math.PI, 0, true); // 丸い胴を一周する輪の、手前の半分(胴より少し広くして、ななめのまま輪かくの外へ抜ける)
      else { if (K.cordFlat) s.moveTo(...a); else { s.moveTo(a[0] - 34 * Z, a[1] - 30 * Z); s.lineTo(...a); } s.quadraticCurveTo(b[0], b[1] * 2 - (a[1] + d[1]) / 2, ...d); if (!K.cordFlat) s.lineTo(d[0] + 34 * Z, d[1] - 30 * Z); }
      s.setLineDash((dash || []).map(q => q * Z)); s.lineDashOffset = off * Z; s.lineWidth = w * Z; s.strokeStyle = color; s.stroke();
    };
    line(17, mix(10, 0.72)); line(12, mix(20, 0.25)); line(12, mix(255, 0.42), [7, 9]); line(4, mix(255, 0.62), [6, 10], 1);
    if (K.cordDim) tint(s, g => { const p = g.createLinearGradient(a[0], 0, d[0], 0); for (const [t, v] of [[0, 0.72], [0.09, 0], [0.91, 0], [1, 0.72]]) p.addColorStop(t, `rgba(18,10,40,${v})`); g.fillStyle = p; g.fillRect(-M, -M, W + M * 2, H + M * 2); }); // 後ろへ回り込む所は陰になる
    // 端は体の輪かくまで。その先は後ろへ回って見えない
    s.globalCompositeOperation = 'destination-in';
    if (K.cordRound) { s.beginPath(); K.torso.forEach(t => s.lineTo(t[1], t[0])); [...K.torso].reverse().forEach(t => s.lineTo(t[2], t[0])); s.closePath(); s.fill(); }
    if (K.cordIn) s.fill(new Path2D(K.cordIn));
    s.drawImage(posed, 0, 0); s.globalCompositeOperation = 'source-over';
    drop(s.canvas, V * 0.008, V * 0.006, 'rgba(96,26,70,0.5)');
    lay(front, s.canvas);
  };
  // 首もとの鈴のひも(あごの下から胸へ)と、背中の物の肩ひも(右の肩から左のわきへ)。色は下げる物の絵から取る
  const string = (n, path, wide, edge) => {
    const mix = beatQuestWearDye(gear[n]), s = sheet(), q = Math.abs(K.pin.hipR[2]);
    for (const [w, c, d] of [[wide + 5, mix(10, 0.78)], [wide, mix(10, 0.48)], [wide, mix(255, 0.34), [8, 7]], [wide * 0.34, mix(255, 0.66), [6, 9]]] /* より目 */) { s.beginPath(); path(s); s.setLineDash((d || []).map(v => v * q)); s.lineWidth = w * q; s.strokeStyle = c; s.stroke(); }
    if (edge) { s.globalCompositeOperation = 'destination-in'; s.drawImage(posed, 0, 0); s.globalCompositeOperation = 'source-over'; }
    drop(s.canvas, V * 0.008, V * 0.006, 'rgba(96,26,70,0.5)'); lay(front, s.canvas);
  };
  const on9 = (at) => pins.find(n => at9[n] === at), packs = pins.filter(n => at9[n].startsWith('back'));
  const strap = () => { if (K.face.one || K.noStrap || spec('chest-mantle')) return; for (const n of packs) { const R = at9[n] === 'backR', a = K.cape[R ? 'r' : 'l'].shoulder, b = K.torso[2][R ? 1 : 2], x = K.cape.x; string(n, (g) => { g.moveTo(x + (a[0] - x) * 0.72, a[1] - 40 * Z); g.quadraticCurveTo(x + (a[0] - x) * 0.3, a[1] + (K.torso[2][0] - a[1]) * 0.9, b, K.torso[2][0] + 30 * Z); }, 15, true); } };
  // 形を変えずに付ける物。pinOn … 胴着・盾に隠れないように、一緒の時だけずらす
  const pinAt = (n) => Object.entries(K.pinOn || {}).reduce((v, [on, P]) => ((spec(on) || (on === 'chest-shield' && spec('chest-towershield'))) && P[n]) || v, beatQuestWearPlace(K, n));
  const pinned = (name, onto = null) => {
    const at = at9[name], ear = at === 'ear', box = at === 'chest' ? 'chest' : at.startsWith('back') ? 'back' : '';
    if (ear) { for (const side of ['earL', 'earR']) put9(name, side, onto); return; }
    put9(name, at, onto, box);
  };
  const put9 = (name, at, onto, box = '') => {
    let G = spec(name); if (box && G[box]) G = { c: G[box].c, s: G[box].s }; else if (at === 'earR') G = { c: G.r, s: G.s, keep: [[128, 0], [256, 0], [256, 256], [128, 256]] }; else if (at === 'earL') G = { c: G.c, s: G.s, keep: [[0, 0], [128, 0], [128, 256], [0, 256]] };
    if (K.face.one && at.startsWith('hip')) G = { ...G, ...BEAT_QUEST_WEAR_GEAR[name].one }; // 指揮棒と音叉は、持ち手をひもに結んで、まっすぐ下げる(口にも掛からず、先が外へ突き出ない)
    const s = sheet(), im = gear[name], z = 256 / (im.naturalWidth || im.width), [x, y0, size, turn] = pinAt(at), q = G.s * Math.abs(size), y = y0 + (at === 'neck' && spec('chest-mantle') ? 52 * q : 0) /* マントの留め具の下 */;
    s.imageSmoothingQuality = 'high'; // 倍率が負なら左右を返す
    s.translate(x, y); s.scale(Math.sign(size), 1); s.rotate((turn + (G.a || 0) + ((at.startsWith('hip') && K.pinTurn && K.pinTurn[name]) || 0)) * Math.PI / 180); s.scale(q, q); s.translate(-G.c[0], -G.c[1]);
    if (G.keep) { s.beginPath(); G.keep.forEach(q => s.lineTo(...q)); s.clip(); }
    s.scale(z, z); s.drawImage(im, 0, 0);
    if (spec('chest-vest') && !K.vest && !K.cordOut && hung.includes(name)) { const t = sheet(); beatQuestWearLoop(t, im, x, y, Math.abs(size)); lay(t, s.canvas); s.save(); s.resetTransform(); s.clearRect(0, 0, s.canvas.width, s.canvas.height); s.drawImage(t.canvas, 0, 0); s.restore(); }
    if (onto) { lay(onto, s.canvas); return; } const to = hung.includes(name) || ['neck', 'chest'].includes(at) ? front : head; drop(s.canvas, V * 0.014, V * 0.010, 'rgba(70,16,52,0.6)', to);
    lay(to, s.canvas);
  };
  if (!spec('chest-vest')) { cord(); strap(); }

  let G = spec('chest-mantle');
  if (G) {
    const cloth = sheet();
    for (const side of ['l', 'r']) { // 左右を別々に曲げて、背すじで合わせる(合わせ目は体の後ろ)
      const c = bake('chest-mantle', 'cape', side), x = Math.round(K.cape.x), [from, w] = side === 'l' ? [-M, x + M] : [x, W + M - x];
      const edge = beatQuestWearSpots.cape(K, side), far = side === 'l' ? -M : W + M, line = smooth(24, t => edge([0, 0, 1 + 0.5 * Math.max(0, t - 0.6) ** 2, t * 0.74]).slice(2));
      trim(c, line, [[far, line[24][1]], [far, -M], [line[0][0], -M]]);
      cloth.save(); cloth.beginPath(); cloth.rect(from, -M, w, H + M * 2); cloth.clip(); lay(cloth, c.canvas); cloth.restore();
    }
    // 体の影を布に落とす。体のすぐ後ろほど暗く、離れるほど明るい
    tint(cloth, g => { g.shadowColor = 'rgba(28,12,48,0.85)'; g.shadowBlur = V * 0.055 * k; g.shadowOffsetX = W * 4 * k; g.drawImage(posed, -W * 4, 0); }); // 影だけを落とす(体の色は写さない。後ろ姿では、この布が体の手前に来る)
    tint(cloth, g => { g.fillStyle = 'rgba(30,16,52,0.14)'; g.fillRect(-M, -M, W + M * 2, H + M * 2); });
    lay(back, cloth.canvas); yield;
    const clasp = bake('chest-mantle', 'neck');
    drop(clasp.canvas, V * 0.016, V * 0.010, 'rgba(96,26,70,0.55)');
    lay(front, clasp.canvas); yield;
  }
  G = spec('chest-vest');
  if (G) {
    const where = K.vest ? 'vest' : 'torso', T = K[where], vest = bake('chest-vest', where);
    for (const s of [-1, 1]) {
      const at = beatQuestWearSpots[where](K), line = smooth(24, t => at([0, 0, s * (1.03 + (G.flare || 0) * (Math.max(0, 0.18 - t) + Math.max(0, t - 0.88)) / 0.18), G.side[0] + (G.side[1] - G.side[0]) * t]).slice(2)), far = line[12][0] + s * W * 0.16;
      trim(vest, line, [[far, line[24][1]], [far, line[0][1]]]);
    }
    // 胴の丸み。両わきを暗く、少し左上を明るく
    const l = Math.min(...T.map(t => t[1])), r = Math.max(...T.map(t => t[2]));
    tint(vest, g => {
      const m = (r - l) * 0.25, p = g.createLinearGradient(l - m, 0, r + m, 0);
      for (const [t, a, w] of [[0, 0], [0.13, 0.20], [0.17, 0.38], [0.28, 0.08], [0.42, 0.08, 1], [0.70, 0.08], [0.83, 0.42], [0.87, 0.22], [1, 0]]) p.addColorStop(t, w ? `rgba(255,255,255,${a})` : `rgba(24,12,48,${a})`);
      g.fillStyle = p; g.fillRect(-M, -M, W + M * 2, H + M * 2);
    });
    drop(vest.canvas, V * 0.016, V * 0.010, 'rgba(96,26,70,0.55)');
    lay(front, vest.canvas); if (K.hug) again([K.hug]); yield; // 組んだ腕は、胴着の上へ出す
  }
  G = spec('chest-pendant');
  if (G) {
    const chain = bake('chest-pendant', 'chain');
    if (K.chain.ball) { // 端は玉の後ろへ回って見えない
      const [x, y, q, low] = K.chain.ball, p = new Path2D(); p.rect(-M, -M, W + M * 2, low + M); p.arc(x, y, q, 0, Math.PI * 2);
      chain.save(); chain.beginPath(); chain.rect(-M, -M, W + M * 2, low + M); chain.clip(); chain.globalCompositeOperation = 'destination-out'; chain.fill(p, 'evenodd'); chain.restore();
      tint(chain, g => { const e = K.chain.end[0], l = 2 * x - e, v = g.createLinearGradient(l, 0, e, 0); for (const [t, a] of [[0, 0.6], [0.12, 0], [0.88, 0], [1, 0.6]]) v.addColorStop(t, `rgba(18,10,40,${a})`); g.fillStyle = v; g.fillRect(-M, -M, W + M * 2, low + M); });
    }
    drop(chain.canvas, V * 0.012, V * 0.008, 'rgba(96,26,70,0.55)');
    lay(front, chain.canvas); yield;
  }
  if (spec('chest-vest')) strap();
  const bell = on9('neck'), brooch = on9('chest');
  if (bell && !spec('chest-mantle')) { const [x, y] = pinAt('neck'), e = K.chain.end; if (K.face.one) string(bell, (g) => { const [h, l, q] = K.torso[1]; g.moveTo(l - 20, h - 6); g.quadraticCurveTo(x, y * 2 - h, q + 20, h - 6); }, 13, true); /* 玉の子は、足の付け根に巻く */ else string(bell, (g) => { g.moveTo(2 * x - e[0], e[1]); g.quadraticCurveTo(x - (e[0] - x) * 0.5, y, x, y); g.quadraticCurveTo(x + (e[0] - x) * 0.5, y, ...e); }, 13); }
  if (bell) { pinned(bell); yield; }
  if (spec('chest-mantle') || spec('chest-vest') || bell || packs.length) again([K.chin]); else if (spec('chest-pendant')) again([K.bib || K.chin]); // あごを、えりや肩ひもの上へ
  if (brooch) { pinned(brooch); yield; }
  if (packs.length) { const s = sheet(); for (const n of packs) pinned(n, s); s.globalCompositeOperation = 'destination-over'; lay(s, back.canvas); back.save(); back.resetTransform(); back.clearRect(0, 0, back.canvas.width, back.canvas.height); back.drawImage(s.canvas, 0, 0); back.restore(); yield; } // 背中の物は、マントの布より体の側
  if (spec('chest-vest') && (K.vest || K.cordOut)) cord(); // 胴着が玉の下に来る子は、玉に巻いたひもが見える
  for (const name of pins) if (at9[name] === 'bow') { pinned(name); yield; } // リボンは、仮面の上の飾りと花・羽の後ろ
  if (spec('chest-mask')) {
    let mask = bake('chest-mask', 'face');
    if (K.face.tilt) { const g = sheet(); g.translate(K.face.x, K.face.ey); g.rotate(K.face.tilt * Math.PI / 180); g.translate(-K.face.x, -K.face.ey); lay(g, mask.canvas); mask = g; } // 首をかしげている子
    if (K.hat) { mask.save(); mask.globalCompositeOperation = 'destination-out'; mask.fill(new Path2D(K.hat)); mask.restore(); } // 帽子のつばから上へ、仮面の先を出さない
    drop(mask.canvas, V * 0.014, V * 0.008, 'rgba(96,26,70,0.55)', head);
    lay(head, mask.canvas); yield;
    again([...(K.eyes || []).map(([x, y, rx, ry]) => `M${x - rx} ${y}A${rx} ${ry} 0 1 0 ${x + rx} ${y}A${rx} ${ry} 0 1 0 ${x - rx} ${y}Z`), ...K.over], head); // 目・くちばし・鼻先
  }
  for (const name of pins) if (at9[name] !== 'bow' && name !== bell && name !== brooch && !packs.includes(name)) { pinned(name); yield; }
  const limb = beatQuestWearLimbs(sp, W, H, gear, ranks, k);
  // arms [左の腕の向き, 右の腕の向き](弧度・元の絵の向きは null)。武器を持って腕を上げた時に渡す
  if (limb.length && (!split || leg !== front)) {
    const s = sheet();
    for (const side of K.arm.one ? [1] : [0, 1]) for (const L of limb) {
      if ((!side && !L.both) || (leg !== front && L.shield)) continue;
      const q = beatQuestWearArm(K, side); s.save(); s.translate(...q.S); s.rotate((arms && arms[side] != null ? arms[side] : q.a) - Math.PI / 2); s.scale(side ? q.z : -q.z, q.z); s.drawImage(L.cv, L.x, L.y, L.w, L.h); s.restore();
    }
    drop(s.canvas, V * 0.010, V * 0.006, 'rgba(96,26,70,0.5)', leg);
    lay(leg, s.canvas);
    if (leg !== front && !split) for (const L of limb) if (L.shield) { const q = beatQuestWearArm(K, 1); front.save(); front.translate(...q.S); front.rotate(q.a - Math.PI / 2); front.drawImage(L.cv, L.x, L.y, L.w, L.h); front.restore(); }
  }
  if (leg !== front && !apart) { front.save(); front.globalCompositeOperation = 'destination-over'; lay(front, leg.canvas); front.restore(); } // 足に付く物は、胴の物の下
  let bare = null; if (head !== front) { if (split) { bare = sheet(); lay(bare, front.canvas); } lay(front, head.canvas); } // bare … 花を抜いた体に重ねる分
  return { bare: bare && bare.canvas, head: bare && head.canvas, back: back.canvas, front: front.canvas, leg: leg === front || !apart ? null : leg.canvas, limb: leg === front ? limb : limb.filter(q => q.shield), m: M, k };
}
const beatQuestWearLayers = (...at) => { const go = beatQuestWearLayersGo(...at); for (;;) { const v = go.next(); if (v.done) return v.value; } };
// 着せた形。同じ装備なら1度だけ作り、どの武器・どの場面でも使い回す。{ back, front, leg, limb }(どれも { cv, x, y, w, h }・元の絵の画素)
//   how … 影を落とす体の形: 'body' そのまま / 'one' 武器の腕を抜いた体 / 'two' 両腕を抜いた体(手で持つ子だけ)
const BEAT_QUEST_WEAR_DRESSED = new Map();
const beatQuestWearHow = (sp, form) => { const K = form && beatQuestWearGrip(sp, form); return K && K.how === 'hand' ? (K.two ? 'two' : 'one') : 'body'; };
function beatQuestWearDressed(w, form = '') {
  const how = beatQuestWearHow(w.sp, form), id = `${w.key}|${how}`, C = BEAT_QUEST_WEAR_DRESSED; let v = C.get(id); if (v) { C.delete(id); C.set(id, v); return v; }
  v = (async () => {
    const go = beatQuestWearLayersGo(w.sp, w.base, w.gear, w.ranks, { posed: how === 'body' ? w.base : beatQuestGripBody(w.base, w.sp, 1, form), split: true, apart: true }), rest = () => new Promise((ok) => setTimeout(ok));
    let L; for (;;) { const q = go.next(); if (q.done) { L = q.value; break; } await rest(); }
    const crop = (cv, m) => cv && beatQuestWearCrop(cv, L.k, m, L.k), out = { back: crop(L.back, L.m), front: crop(L.front, L.m), leg: crop(L.leg, L.m), bare: crop(L.bare, L.m), head: crop(L.head, L.m) }; await rest();
    out.limb = L.limb.map(q => { const c = crop(q.cv, 0), f = c && q.w / (q.cv.width / L.k); return c && { cv: c.cv, x: c.x * f + q.x, y: c.y * f + q.y, w: c.w * f, h: c.h * f, both: q.both, shield: q.shield }; }).filter(Boolean);
    if (id === `${w.key}|${how}`) { w.sized = out; if (how === 'body') w.dressed = out; } return out; // 絵を読み直して替わっていたら、古い方は覚えない
  })();
  C.set(id, v); v.catch(() => C.delete(id)); while (C.size > 8) C.delete(C.keys().next().value); return v;
}
// 変身後の姿(フロリエルの攻撃の間)に着せた前と後ろ。体の表は「種族+After」。src が変身後の絵でない・表が無い時は null。w に覚えて使い回す
const beatQuestWearAfterSrc = (sp) => (Object.hasOwn(BEAT_QUEST_WEAR_KIDS, `${sp}After`) && typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(sp) ? monsterAfterArtUrl(sp) : '');
const beatQuestWearAfter = (w, src) => (!w.gear || !beatQuestWearAfterSrc(w.sp) || !isMonsterAfterArt(w.sp, src) ? Promise.resolve(null) : (w.after ||= (async () => {
  const base = await msxFxLoadImg(src); if (!base) { w.after = null; return null; }
  await beatQuestWearBakeAhead(`${w.sp}After`, base, w.gear, w.ranks); const go = beatQuestWearLayersGo(`${w.sp}After`, base, w.gear, w.ranks); for (;;) { const q = go.next(); if (q.done) return { ...q.value, W: base.naturalWidth, H: base.naturalHeight }; await new Promise((ok) => setTimeout(ok)); }
})().catch(() => { w.after = null; return null; })));
// 体の絵 body(g) の後ろと前へ重ねる。g は元の絵の画素
const beatQuestWearAfterPut = (g, L, body) => { const lay = (cv) => g.drawImage(cv, -L.m, -L.m, cv.width / L.k, cv.height / L.k); g.imageSmoothingQuality = 'high'; lay(L.back); body(g); lay(L.front); };
// 1枚にまとめる(元の絵と同じ大きさ。はみ出した所は切れる)
function beatQuestWear(sp, base, gear, ranks) {
  const L = beatQuestWearLayers(sp, base, gear, ranks);
  if (!L) return base;
  const g = beatQuestWearCv(base.naturalWidth || base.width, base.naturalHeight || base.height);
  g.drawImage(L.back, -L.m, -L.m); g.drawImage(base, 0, 0); g.drawImage(L.front, -L.m, -L.m);
  return g.canvas;
}

// ── 技の舞台(56-monsuc-boutfx-stage.jsx)と、振り付けが自分で描く体(data/bout-moves/beat-quest-*.js)に付ける ──
// どれも、いま見せる装備 w を受け取る: { key 名札, ranks { 装備: 位 }, gear { 装備: 絵 }, base 元の絵 }。作るのは 39-beat-quest-wear-kit.jsx。絵が読めるまで gear は null
// 透明な所を落とし、面に置く大きさ z(元の絵の1画素に対して)へ縮める。戻り値 { cv, x, y, w, h }(元の絵の画素)。何も無ければ null。範囲は、小さく縮めた絵で探す
function beatQuestWearCrop(cv, k, m, z) {
  const n = 8, w = Math.ceil(cv.width / n), h = Math.ceil(cv.height / n), s = beatQuestWearCv(w, h, true);
  s.drawImage(cv, 0, 0, cv.width / n, cv.height / n);
  const D = s.getImageData(0, 0, w, h).data;
  let a = w, b = h, r = -1, q = -1;
  for (let i = 3; i < D.length; i += 4) if (D[i] > 1) { const x = (i >> 2) % w, y = (i >> 2) / w | 0; if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > q) q = y; }
  if (r < 0) return null;
  a = Math.max(0, a - 1) * n; b = Math.max(0, b - 1) * n; r = Math.min(cv.width, (r + 2) * n); q = Math.min(cv.height, (q + 2) * n);
  const f = Math.min(1, z / k), out = beatQuestWearCv(Math.ceil((r - a) * f), Math.ceil((q - b) * f));
  out.imageSmoothingQuality = 'high'; out.drawImage(cv, a, b, r - a, q - b, 0, 0, (r - a) * f, (q - b) * f);
  return { cv: out.canvas, x: a / k - m, y: b / k - m, w: out.canvas.width / f / k, h: out.canvas.height / f / k };
}
const BEAT_QUEST_WEAR_STAGED = new Map(), BEAT_QUEST_WEAR_AREA = { n: 0 }; // AREA … いまの舞台の面に置いた装備の絵の広さ(39-beat-quest-bout.jsx が、面が足りない時に見る)
// 舞台を組む前の見積もり: w の絵を、いつもの細かさで面に置いた時の広さ。まだ着せた形ができていない時は 0
const beatQuestWearSize = (w) => { const L = w && w.gear && w.sized; if (!L) return 0; if (!L.size) { const t = msxFxTrim(w.base), z = t.h / ((t.box[3] - t.box[1]) * w.base.naturalHeight); L.size = [L.back, L.front, L.leg, ...L.limb].reduce((n, v) => n + (v ? v.w * v.h : 0), 0) * z * z; } return L.size; };
// f 舞台の子・stand 立ち絵・t 切り出した体(msxFxTrim)・W m.wear・list 面へ置く絵
async function beatQuestWearStage(f, stand, t, m, list) {
  if (!m.wear.gear) return;
  const base = m.wear.base, W = base.naturalWidth, H = base.naturalHeight, [l, a, r, b] = t.box, // 染めた立ち絵は大きさが違うことがあるので、場所はいつも元の絵で数える
    bw = (r - l) * W, bh = (b - a) * H, z = t.h / bh, k = beatQuestWearFine(f.sp);
  if (f.after) { // 変身後の姿は、装備ごと1枚に焼き直す(絵の外へはみ出す分は切れる)
    const src = beatQuestWearAfterSrc(f.sp), q = list.find(v => v[0] === f.after), L = q && src ? await beatQuestWearAfter(m.wear, src) : null, box = L && msxFxTrim(await msxFxLoadImg(src))?.box;
    if (box) { const old = q[1], g = beatQuestWearCv(old.width, old.height), [l9, a9, r9, b9] = box; g.scale(old.width / ((r9 - l9) * L.W), old.height / ((b9 - a9) * L.H)); g.translate(-l9 * L.W, -a9 * L.H); beatQuestWearAfterPut(g, L, () => g.drawImage(old, l9 * L.W, a9 * L.H, (r9 - l9) * L.W, (b9 - a9) * L.H)); q[1] = g.canvas; old.width = old.height = 1; }
  }
  if (BEAT_QUEST_WEAR_KIDS[f.sp].forms && !m.plain) for (const [k, name] of Object.entries(BEAT_QUEST_WEAR_KIDS[f.sp].forms)) { // 技の間だけ別の絵になる姿(パンドラ): 装備を着せた絵を、その子だけの名前で置く(舞台はそちらを先に使う)
    const T = MSX_FX_TEX[k], src = MSX_FX_DYE[k] && MSX_FX_DYE[k].src, w = m.wear, C = w.forms ||= {}; if (!T || !src) continue;
    const L = C[k] || (C[k] = await (async () => { const base = await msxFxLoadImg(src); if (!base) return null; await beatQuestWearBakeAhead(name, base, w.gear, w.ranks); return { ...beatQuestWearLayers(name, base, w.gear, w.ranks), W: base.naturalWidth, H: base.naturalHeight, base }; })()); if (!L) continue;
    const im = f.colors ? await msxFxDyedImg(f.sp, src, f.colors) : L.base, g = beatQuestWearCv(L.W, L.H); beatQuestWearAfterPut(g, L, () => g.drawImage(im || L.base, 0, 0, L.W, L.H)); list.push([`${k}@${f.key.slice(1)}`, msxFxCanvas(T[0], T[1], (x) => T[2](x, g.canvas))]);
  }
  const K = BEAT_QUEST_WEAR_KIDS[f.sp], own = !!(m.arm && m.arm.own && (K.side || K.lip)), form = m.arm ? m.arm.form : '';
  // 面に置く大きさへ縮めた写し。同じ子が同じ装備・同じ持ち方で出る間は、2回目から作らない(面は受け取った絵を手放すので、写しを渡す)
  const fit = m.wearZ || 1 /* 面が足りない時だけ、少し粗い写しにする(39-beat-quest-bout.jsx の BEAT_QUEST_BOUT_FIT) */, id = JSON.stringify([m.wear.key, own, beatQuestWearHow(f.sp, form), Math.round(z * 1000), fit]), C = BEAT_QUEST_WEAR_STAGED;
  let made = C.get(id);
  if (made) C.delete(id);
  else {
    const L = await beatQuestWearDressed(m.wear, form), small = (v) => { if (!v) return null; const q = Math.min(1, z / k) * fit, g = beatQuestWearCv(Math.max(1, Math.round(v.cv.width * q)), Math.max(1, Math.round(v.cv.height * q))); g.imageSmoothingQuality = 'high'; g.drawImage(v.cv, 0, 0, g.canvas.width, g.canvas.height); return { ...v, cv: g.canvas }; };
    made = { B: small(L.back), F: small(L.front), D: small(L.leg), N: small(L.bare), H: small(L.head), limb: L.limb.map(small) };
    if (own && K.lip && made.F) { // 口をあけると頭が上がる子: 上くちびるから上だけの1枚
      const v = small(L.front), g = v.cv.getContext('2d'), far = W * 2, [a, b] = [K.lip[0], K.lip[K.lip.length - 1]]; g.scale(v.cv.width / v.w, v.cv.height / v.h); g.translate(-v.x, -v.y);
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-far, far); g.lineTo(-far, a[1]); K.lip.forEach(q => g.lineTo(...q)); g.lineTo(far, b[1]); g.lineTo(far, far); g.closePath(); g.fill(); made.U = v;
    }
    if (own && K.side && made.F) { const v = small(L.front); beatQuestNudge(v.cv, [v.x, v.y, v.w, v.h], K.side); made.S = v; } // 横を向く体(目とくちばしを相手の側へ寄せた絵)には、装備も同じだけ寄せた1枚を使う
  }
  C.set(id, made); while (C.size > 8) C.delete(C.keys().next().value);
  if (m.arm && f.arm && m.wear.gear['chest-mask'] && beatQuestWearGrip(f.sp, m.arm.form).how === 'tongue') {
    const q = list.find(v => v[0] === f.arm.k), o = f.arm; // 武器と舌の1枚。場所は体の四角に対する割合
    if (q) { const cv = q[1], b = beatQuestWearCv(cv.width, cv.height, true), kx = cv.width / o.w, ky = cv.height / o.h; b.drawImage(t.im, -o.x * kx, -o.y * ky, kx, ky); beatQuestWearClean(cv, b.canvas); }
  }
  const { S, H: palm } = K.arm, A0 = beatQuestWearArm(K, 0), down = beatQuestWearArm(K, 1).a, len = Math.hypot(palm[0] - S[0], palm[1] - S[1]);
  const add = (n, v) => { if (!v) return null; const key = `${f.key}W${n}`, g = beatQuestWearCv(v.cv.width, v.cv.height); BEAT_QUEST_WEAR_AREA.n += v.cv.width * v.cv.height; g.drawImage(v.cv, 0, 0); list.push([key, g.canvas]); return { k: key, x: v.x, y: v.y, w: v.w, h: v.h }; };
  const w = f.wear = { back: add('B', made.B), front: add('F', made.F), side: add('S', made.S), up: add('U', made.U), leg: add('D', made.D), bare: add('N', made.N), W, limb: made.limb.map((q, i) => ({ ...add(`L${i}`, q), both: q.both, shield: q.shield })) };
  // c 面・side 0=武器の腕(絵の左)/1=反対の腕・o 肩の場所と向き(弧度)。手の先で合わせる時は palm: true
  // 立ち絵と振り付けの体が入れ替わる間は、両方が半分ずつ透けて重なる。装備の下の体が透けて見えないように、装備は少し濃く出す
  const firm = (c) => { if (c.a < 1) c.a = 1 - (1 - c.a) ** 2.2; };
  w.rest = [S[0], S[1], down];
  w.arm = (c, side, x, y, a, z = 1, tip = 0, only = null /* 'shield' 盾だけ・'limb' 盾のほか */) => { for (const q of w.limb) if ((!only || (only === 'shield') === !!q.shield) && (side || (q.both && !K.arm.one))) { c.save(); firm(c); c.translate(x, y); c.rotate(a - Math.PI / 2); if (!side) c.scale(-A0.z, A0.z); if (tip) { c.scale(z, z); c.translate(0, -len - tip); } c.img(q.k, q.x, q.y, q.w, q.h); c.restore(); } };
  const put = w.put = (c, v) => { if (v) { c.save(); firm(c); c.img(v.k, v.x, v.y, v.w, v.h); c.restore(); } }, into = (c, x, y, w9, h9, f9) => { c.save(); c.translate(x, y); c.scale(w9 / bw, h9 / bh); c.translate(-l * W, -a * H); f9(); c.restore(); };
  // 武器の腕の向き。技で振っている間は、その時の向き
  const lift = () => { const A = f.arm; if (!A || beatQuestWearGrip(f.sp).how !== 'hand') return A0.a; const u = 1.06 + A.q / 1000, on = A.act && A.q != null && u >= 0.36 && u <= 1.96, o = beatQuestGripPose(A.sp, A.form, on ? u : null); return Math.PI - o.a * Math.PI / 180; };
  const how = beatQuestWearGrip(f.sp, m.arm ? m.arm.form : ''), tail = how.how === 'tail', rise = tail ? how.lift || 0 : 0; // しっぽで持つ子は、体ごと持ち上がる。足元の装備はしっぽの絵に焼いてある
  w.forms = !!K.forms; w.first = !tail && !!how.how && how.how !== 'hand'; // 口・舌でくわえる武器は、装備より手前
  w.under = (c, x, y, w9, h9) => into(c, x, y, w9, h9, () => { c.translate(0, -rise); put(c, w.back); });
  w.over = (c, x, y, w9, h9, cut) => into(c, x, y, w9, h9, () => { c.translate(0, -rise); if (!tail) put(c, w.leg); put(c, cut && K.bloom ? w.bare : w.front); if (!cut || K.bloom) w.arm(c, 0, ...A0.S, lift()); w.arm(c, 1, S[0], S[1], down); }); // cut … のばす腕を抜いた体(その腕の物は、腕の絵に焼いてある)
  // 体がへこむ時(くらった瞬間): 体と同じ曲げ方を、体に対する割合で当てる
  w.bend = (c, x, y, w9, h9, f9, back, cut) => {
    for (const v of back ? [w.back] : [tail ? null : w.leg, cut && K.bloom ? w.bare : w.front]) if (v) { const X = (v.x - l * W) / bw, Y = (v.y - rise - a * H) / bh, U = v.w / bw, V = v.h / bh; c.mesh(v.k, x + X * w9, y + Y * h9, U * w9, V * h9, (p, q) => f9(X + p * U, Y + q * V), 7, 9); }
    if (!back) into(c, x, y, w9, h9, () => { for (const side of cut && !K.bloom ? [1] : [0, 1]) { const [sx, sy] = side ? S : A0.S, ang = side ? down : lift(), px = sx + Math.cos(ang) * len * 0.7, py = sy + Math.sin(ang) * len * 0.7, [dx, dy] = f9((px - l * W) / bw, (py - a * H) / bh); w.arm(c, side, sx + dx * bw / w9, sy + dy * bh / h9, ang); } });
  };
  if (K.z == null) return; // ここから下は、残りの28体だけ(先の3体は、振り付けが自分で体を描く)
  w.side ||= w.front; // 横を向かない子(ミタラシ)の、専用の振り付け(beat-quest-mocchi.js)で使う
  // 体を切り分けて描く技がある子だけ: 装備まで焼いた体の1枚(面を節約して少し小さく)
  const flat = (key, side) => { const q = list.find(v => v[0] === key); if (!q || !K.flat || m.plain) return ''; const g = beatQuestWearCv(Math.round(t.w * 0.8), Math.round(t.h * 0.8)), s = z * 0.8; g.imageSmoothingQuality = 'high'; g.drawImage(q[1], 0, 0, g.canvas.width, g.canvas.height); g.scale(s, s); g.translate(-l * W, -a * H); const lay = (v) => { if (v) g.drawImage(v.cv, v.x, v.y, v.w, v.h); };
    lay(made.F); for (const n of side) for (const v of made.limb) if (v && (n || v.both)) { const A9 = beatQuestWearArm(K, n); g.save(); g.translate(...A9.S); g.rotate(A9.a - Math.PI / 2); g.scale(n ? A9.z : -A9.z, A9.z); lay(v); g.restore(); } list.push([`${key}Wf`, g.canvas]); return `${key}Wf`; };
  if (f.limb) { w.cut = K.arm.limb || K.bloom ? { ...w, over: (...v) => w.over(...v, true), bend: (...v) => w.bend(...v, true) } : { ...w }; if (K.flat === 'both') w.cut.flat = flat(f.cut, [0, 1]); if (K.arm.limb) beatQuestWearLimbArt(f, t, m, list, made.limb, z, [l * W, a * H]); else if (K.bloom && made.H) beatQuestWearBloom(f, t, m, list, made.H, z, [l * W, a * H]); }
  w.flat = flat(f.key, [0, 1]);
  w.at = { x: l * W, y: a * H, z, arms: [K.arm.one ? null : beatQuestWearArm(K, 0), beatQuestWearArm(K, 1)] }; // 体の形を動かす技(39-beat-quest-form.jsx)が、体と腕に合わせて装備を動かすための場所
  // 武器の技で曲げる腕(39-beat-quest-wield.jsx の act)。x, y 手の場所・ang 前腕の向き。反対の腕はそのまま
  w.fore = (c, x, y, ang) => { w.arm(c, 0, x, y, ang, 1, 0.01); w.arm(c, 1, S[0], S[1], down); };
  // 体を四角で切り分けて動かす技(56-monsuc-boutfx-moves.jsx の msxRig)。1枚のままなら、いつもと同じに後ろと前へ重ねる。切り分ける時は、装備を焼いた1枚(flat)から切るので、マントだけ後ろへ
  w.rig = (c, w9, h9, P, draw) => { const x = -w9 / 2, y = -h9, one = P.length === 1; w.under(c, x, y, w9, h9); const net = c.net; if (one) c.net = true; draw(); c.net = net; if (one) w.over(c, x, y, w9, h9); };
}
// のばす腕の絵(56-monsuc-boutfx-moves.jsx の msxFxCutLimb)に、その腕の装備を焼く。置き方は msxFxCutLimb と同じ(根もとが左・先が右)。幅だけ、装備がはみ出す分を広げる
function beatQuestWearLimbArt(f, t, m, list, limb, z, [bx, by]) {
  const q = list.find(v => v[0] === f.limb.k), L = (m && m.limbs) || MSX_FX_LIMBS[f.sp], G = limb.filter(v => v && v.both); if (!q || !L || !G.length) return;
  const old = q[1], w = t.w, h = t.h, pt = ([x, y]) => [(1 - x) * w, y * h], a = pt(L.o), b = pt(L.t), an = Math.atan2(b[1] - a[1], b[0] - a[0]), x0 = Math.min(...L.p.map(pt).map(([x, y]) => (x - a[0]) * Math.cos(an) + (y - a[1]) * Math.sin(an)));
  const pad = f.limb.kb ? 0 : Math.ceil(old.height * 0.35) /* ふくらむ手がある子は、手の大きさを腕の幅から決めているので広げない */, g = beatQuestWearCv(old.width, old.height + pad * 2), A = beatQuestWearArm(BEAT_QUEST_WEAR_KIDS[f.sp], 0); g.imageSmoothingQuality = 'high'; g.drawImage(old, 0, pad);
  g.translate(0, old.height + pad); g.scale(1, -1); g.translate(-x0 + 1, old.height / 2); g.rotate(-an); g.translate(-a[0], -a[1]); g.scale(z, z); g.translate(-bx, -by);
  for (const v of G) { g.save(); g.translate(...A.S); g.rotate(A.a - Math.PI / 2); g.scale(-A.z, A.z); g.drawImage(v.cv, v.x, v.y, v.w, v.h); g.restore(); }
  const raw = BEAT_QUEST_WEAR_KIDS[f.sp].arm.raw; if (raw) { f.limb.raw = { k: `${f.limb.k}r`, wid: f.limb.wid }; list.push([f.limb.raw.k, old]); } // 腕をつなぎ足してのばす子(ゴーレム)は、素の腕も置く
  f.limb.wid *= g.canvas.height / old.height; q[1] = g.canvas; if (!raw) old.width = old.height = 1;
}
// 茎がのびる花(data/bout-moves/plant.js の plantBloom)に重ねる、仮面と頭の飾りの1枚。向きは msxFxCutLimb と同じ(先が右)。花からはみ出す羽や角も切れないように、回りを広げる
//   limb.top … { k 絵, x・y 花の長さ・幅に対する、回りに広げた割合 }。技で一度に咲かせるほかの花には付かない
function beatQuestWearBloom(f, t, m, list, v, z, [bx, by]) {
  const L = (m && m.limbs) || MSX_FX_LIMBS[f.sp], q = list.find(p => p[0] === f.limb.k); if (!q || !L) return;
  const { width: w, height: h } = q[1], pt = ([x, y]) => [(1 - x) * t.w, y * t.h], a = pt(L.o), b = pt(L.t), an = Math.atan2(b[1] - a[1], b[0] - a[0]), x0 = Math.min(...L.p.map(pt).map(([x, y]) => (x - a[0]) * Math.cos(an) + (y - a[1]) * Math.sin(an)));
  const from = w * (1 - f.limb.e * (1 - f.limb.back)), long = w - from, pad = Math.ceil(long * 0.4), g = beatQuestWearCv(Math.ceil(long + pad * 2), h + pad * 2); g.imageSmoothingQuality = 'high';
  g.translate(pad - from, h + pad); g.scale(1, -1); g.translate(-x0 + 1, h / 2); g.rotate(-an); g.translate(-a[0], -a[1]); g.scale(z, z); g.translate(-bx, -by); g.drawImage(v.cv, v.x, v.y, v.w, v.h);
  const k = `${f.limb.k}t`; list.push([k, g.canvas]); f.limb.top = { k, x: pad / long, y: pad / h };
}
// 舌・口の部品には、元の顔の切れ端(唇・まぶた)も入っている。体と同じ色の所を落として、下の仮面を隠さないようにする。pic 部品だけの面・body 同じ置き方の体
function beatQuestWearClean(pic, body) {
  const w = pic.width, h = pic.height, g = pic.getContext('2d'), P = g.getImageData(0, 0, w, h), p = P.data, b = body.getContext('2d').getImageData(0, 0, w, h).data;
  const off = new Uint8Array(w * h), gap = (i) => (p[i + 3] > 8 && b[i + 3] > 200 ? Math.abs(p[i] - b[i]) + Math.abs(p[i + 1] - b[i + 1]) + Math.abs(p[i + 2] - b[i + 2]) : 999);
  for (let i = 0; i < off.length; i++) if (gap(i * 4) < 26) off[i] = 1;
  // 切れ端のふち(半分透けた細い線)も落とす
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (off[i] !== 1 && p[i * 4 + 3] > 0 && (off[i - 1] === 1 || off[i + 1] === 1 || off[i - w] === 1 || off[i + w] === 1 || off[i - 2] === 1 || off[i + 2] === 1 || off[i - 2 * w] === 1 || off[i + 2 * w] === 1) && (p[i * 4 + 3] < 235 || gap(i * 4) < 130)) off[i] = 2; }
  for (let i = 0; i < off.length; i++) if (off[i]) p[i * 4 + 3] = 0;
  g.putImageData(P, 0, 0);
}
// 選ぶ画面の1枚(39-beat-quest-wield-grip.jsx の onBody)へ重ねる2枚。z・x0・y0 は体の絵の置き方。body 武器を除いた体・pic 武器と手
async function beatQuestWearStill(arm, x, body, pic, iw, ih, z, x0, y0) {
  const w = arm.wear; if (!w) return false;
  await beatQuestWearReady(w); if (!w.gear) return false;
  const K9 = arm.bare ? {} : beatQuestWearGrip(arm.sp, arm.form), hand = K9.how === 'hand', tail = K9.how === 'tail', L = await beatQuestWearDressed(w, arm.form || '');
  const put = (v, up = 0) => { if (v) x.drawImage(v.cv, x0 + v.x * z, y0 + (v.y - up) * z, v.w * z, v.h * z); }, lift = tail ? K9.lift || 0 : 0;
  // 腕の物は、その腕の向きへ回して置く。左右の腕を上げる武器では両方
  const up = hand ? beatQuestGripPose(arm.sp, arm.form).a * Math.PI / 180 : null;
  const front = () => {
    if (!tail) put(L.leg); put(L.front, lift);
    for (const side of [0, 1]) for (const q of L.limb) if (side || q.both) { x.save(); x.translate(x0, y0 - lift * z); x.scale(z, z); const A9 = beatQuestWearArm(BEAT_QUEST_WEAR_KIDS[arm.sp], side); x.translate(...A9.S); x.rotate((up == null || (side && !K9.two) ? A9.a : side ? up : Math.PI - up) - Math.PI / 2); x.scale(side ? A9.z : -A9.z, A9.z); x.drawImage(q.cv, q.x, q.y, q.w, q.h); x.restore(); }
  };
  x.imageSmoothingQuality = 'high';
  put(L.back, lift); body(x); if (!hand && !tail) front();
  if (w.gear['chest-mask'] && K9.how === 'tongue') { const n = x.canvas, a = beatQuestWearCv(n.width, n.height, true), b = beatQuestWearCv(n.width, n.height, true), m = x.getTransform(); a.setTransform(m); b.setTransform(m); pic(a); body(b); beatQuestWearClean(a.canvas, b.canvas); x.save(); x.resetTransform(); x.drawImage(a.canvas, 0, 0); x.restore(); } else pic(x);
  if (hand || tail) front();
  return true;
}

// ── ライガーの横向きの体(39-beat-quest-tiger-side.jsx)に付ける。姿勢の絵を焼く時に1度だけ描く ──
// 右向き。胴は (t, s)= t 0 腰〜1 胸・s -1 背中〜1 お腹、頭は頭のまん中が原点。一覧用の斜め向きの絵が、横向きの体にはそのまま合う
//   絵の3点 → 体の3点 で置く。cape 留め具・後ろの布の先・下のすそ / vest 胴に巻く範囲 [左, 右, えり, すそ] / mask 目の穴・こめかみ・ほお と、使う範囲
const BEAT_QUEST_WEAR_SIDE = {
  'chest-mantle': { U: [[67, 78], [228, 140], [98, 222]], t08: [[60, 64], [240, 128], [136, 222]], t14: [[66, 66], [240, 96], [150, 210]] },
  'chest-vest': { U: [64, 180, 66, 230], t08: [62, 164, 46, 232], t14: [80, 176, 44, 240] },
  'chest-pendant': { U: [[44, 98], [212, 98], [128, 205]], t08: [[40, 64], [216, 64], [128, 172]], t14: [[38, 74], [218, 74], [128, 150]] },
  // 目・目の後ろ・目の下の3点。軸(鼻すじ)から目までは、横顔なので front の割合に縮める
  'chest-mask': {
    U: { at: [[143, 124], [196, 88], [143, 186]], to: [[100, -37], [-22, -92], [92, 52]], front: 0.34, keep: [[100, 0], [256, 0], [256, 256], [126, 226], [118, 156], [100, 144]] },
    t08: { at: [[118, 138], [156, 106], [118, 196]], to: [[100, -37], [-4, -92], [90, 50]], front: 0.42, keep: [[82, 0], [256, 0], [256, 256], [104, 256], [96, 156], [80, 150]] },
    t14: { at: [[158, 148], [204, 130], [158, 200]], to: [[100, -37], [-14, -66], [92, 50]], front: 0.34, keep: [[112, 160], [112, 0], [256, 0], [256, 256], [140, 256], [128, 176]] },
  },
};
// ほかの位は、正面の表の点から作る
(() => {
  const V = BEAT_QUEST_WEAR_SIDE, xy = (q) => [q[0], q[1]], lo = Math.min, hi = Math.max;
  for (const [r, v] of Object.entries(BEAT_QUEST_WEAR_CAPE)) V['chest-mantle'][r] = [xy(v.fr[0]), v.ed[4], v.sp[2]];
  for (const [r, v] of Object.entries(BEAT_QUEST_WEAR_VEST)) V['chest-vest'][r] = [lo(v.s[0][0], v.w[0][0]) - 2, hi(v.s[1][0], v.w[1][0]) + 2, v.f[1], v.t[1] - 6];
  for (const [r, v] of Object.entries(BEAT_QUEST_WEAR_CHAIN)) V['chest-pendant'][r] = [xy(v.ch[0]), xy(v.ch[v.ch.length - 1]), xy(v.o[v.o.length > 2 ? 1 : 0])];
  const face = (x, y, axis) => ({ at: [[x, y], [x + 42, y - 24], [x, y + 54]], to: [[100, -37], [-10, -82], [91, 50]], front: 0.38, keep: [[axis, 0], [256, 0], [256, 256], [axis, 256]] });
  for (const [r, v] of Object.entries(BEAT_QUEST_WEAR_MASK)) V['chest-mask'][r] = face((v.e[0][0] + v.e[1][0]) / 2, (v.e[0][1] + v.e[1][1]) / 2, v.e[0][0] - 10);
  for (const [r, v] of Object.entries(BEAT_QUEST_WEAR_MASK_FACE)) { const E = v.at.filter(q => q[2] === 'e'); V['chest-mask'][r] = face((E[0][0] + E[1][0]) / 2, (E[0][1] + E[1][1]) / 2, E[0][0] - 12); }
  for (const name of Object.keys(V)) for (const r of ['N', 'R', 'L']) { // U と同じ形
    const A = BEAT_QUEST_WEAR_BOX[name].U, Z = BEAT_QUEST_WEAR_BOX[name][r], X = (x) => Z[0] + (x - A[0]) * (Z[2] - Z[0]) / (A[2] - A[0]), Y = (y) => Z[1] + (y - A[1]) * (Z[3] - Z[1]) / (A[3] - A[1]), P = (L) => L.map(([x, y]) => [X(x), Y(y)]), U = V[name].U;
    V[name][r] = name === 'chest-vest' ? [X(U[0]), X(U[1]), Y(U[2]), Y(U[3])] : name === 'chest-mask' ? { ...U, at: P(U.at), keep: P(U.keep) } : P(U);
  }
})();
function beatQuestWearSide(sp, base, w) {
  if (!w || !w.gear) return null;
  const names = Object.keys(w.gear), has = (n) => w.gear[n], K = BEAT_QUEST_WEAR_KIDS[sp], pins = beatQuestWearPins(w.gear, w.ranks);
  const pick = (n) => BEAT_QUEST_WEAR_SIDE[n][w.ranks[n]];
  // 絵の3点 A を、体の3点 B へ
  const pin3 = (g, name, A, B, keep, cut) => {
    const im = w.gear[name], z = 256 / (im.naturalWidth || im.width), [[x0, y0], [x1, y1], [x2, y2]] = A, [[X0, Y0], [X1, Y1], [X2, Y2]] = B, d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    const a = ((X1 - X0) * (y2 - y0) - (X2 - X0) * (y1 - y0)) / d, c = ((X2 - X0) * (x1 - x0) - (X1 - X0) * (x2 - x0)) / d, b = ((Y1 - Y0) * (y2 - y0) - (Y2 - Y0) * (y1 - y0)) / d, e = ((Y2 - Y0) * (x1 - x0) - (Y1 - Y0) * (x2 - x0)) / d;
    g.save(); g.imageSmoothingQuality = 'high'; g.transform(a, b, c, e, X0 - a * x0 - c * y0, Y0 - b * x0 - e * y0);
    if (keep) { g.beginPath(); keep.forEach(q => g.lineTo(...q)); g.clip(); }
    if (cut) cut();
    g.scale(z, z); g.drawImage(im, 0, 0); g.restore();
  };
  // 形を変えない物。x, y へ、下げる点(または軸)を合わせる
  const pin1 = (g, name, x, y, size, turn = 0, flip = 1, box = '') => {
    const im = w.gear[name], G0 = BEAT_QUEST_WEAR_GEAR[name][w.ranks[name]], G = box === 'ear' ? { ...G0, keep: [[0, 0], [128, 0], [128, 256], [0, 256]] } : G0[box] || G0, z = 256 / (im.naturalWidth || im.width), q = G.s * size;
    g.save(); g.imageSmoothingQuality = 'high'; g.translate(x, y); g.scale(flip, 1); g.rotate((turn + (G.a || 0)) * Math.PI / 180); g.scale(q, q); g.translate(-G.c[0], -G.c[1]);
    if (G.keep) { g.beginPath(); G.keep.forEach(v => g.lineTo(...v)); g.clip(); }
    g.scale(z, z); g.drawImage(im, 0, 0); g.restore();
  };
  const legs = beatQuestWearLimbs(sp, base.naturalWidth, base.naturalHeight, w.gear, w.ranks, BEAT_QUEST_WEAR_FINE).filter(q => q.both), { S, H } = K.arm, len = Math.hypot(H[0] - S[0], H[1] - S[1]);
  const at = (n) => names.find(v => pins[v] === n); let face9; // 正面の頭の装備(1度だけ作る)
  return {
    leg(g, P) { const [, , a, b] = P; for (const q of legs) { g.save(); g.translate(...b); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2); g.scale(1.06, 1); g.translate(0, -len - 4); g.drawImage(q.cv, q.x, q.y, q.w, q.h); g.restore(); } },
    trunk(g, p, T) {
      const chest = T.at(0.98, 0.55);
      if (has('chest-vest')) { // えりが胸、すそが腰の側。胴の丸みに沿って、細い帯ごとに置く
        const [x0, x1, y0, y1] = pick('chest-vest'), im = w.gear['chest-vest'], z = (im.naturalWidth || im.width) / 256, n = 26;
        g.save(); g.imageSmoothingQuality = 'high';
        for (let i = 0; i < n; i++) {
          const t0 = 0.97 - 0.66 * i / n, t1 = 0.97 - 0.66 * (i + 1.35) / n, A = T.at(t0, -1.04), B = T.at(t0, 1.04), C = T.at(t1, -1.04), h = (y1 - y0) / n * 1.35;
          g.save(); g.transform((B[0] - A[0]) / (x1 - x0), (B[1] - A[1]) / (x1 - x0), (C[0] - A[0]) / h, (C[1] - A[1]) / h, A[0], A[1]); g.drawImage(im, x0 * z, (y0 + (y1 - y0) * i / n) * z, (x1 - x0) * z, h * z, 0, 0, x1 - x0, h); g.restore();
        }
        g.restore();
      }
      const packs = names.filter(n => (pins[n] || '').startsWith('back'));
      for (const n of packs) { const long = /fork|staff/.test(n), u = pins[n] === 'backR' ? (long ? 0.48 : 0.36) : 0.14; pin1(g, n, ...T.at(u, -1.24), 0.66, long ? 42 : -14, 1, 'back'); } // 背中の上に載せる(たてがみに隠れないように、腰寄り)
      const hr = at('hipR'), hl = at('hipL'), hm = at('hipM');
      if (hr || hl) { // 胴着の時は、ひもは中に隠れる
        const mix = beatQuestWearDye(w.gear[hr || hl]), A = T.at(0.44, -1.02), M = T.at(0.34, 0), B = T.at(0.46, 1.02), vest = has('chest-vest');
        if (!vest) for (const [lw, col, dash] of [[17, mix(10, 0.72)], [12, mix(20, 0.25)], [12, mix(255, 0.42), [7, 9]]]) { g.save(); g.lineWidth = lw; g.strokeStyle = col; g.setLineDash(dash || []); g.beginPath(); g.moveTo(...A); g.quadraticCurveTo(...M, ...B); g.stroke(); g.restore(); }
        for (const [n, at9] of [[hl, T.at(0.405, -0.42)], [hr, T.at(0.40, 0.30)], [hm, T.at(0.395, -0.06)]]) if (n) { if (vest) beatQuestWearLoop(g, w.gear[n], ...at9, 0.8); pin1(g, n, ...at9, 0.8); }
      }
      if (has('chest-pendant')) { const A = pick('chest-pendant'); pin3(g, 'chest-pendant', A, [T.at(0.70, -0.72), [chest[0] + 62, chest[1] - 96], [chest[0] + 26, chest[1] + 62]]); }
      if (has('chest-mantle')) { // 胸もとで留め、背中の線に沿って後ろへ流す
        const [x, y] = T.at(0.94, -0.30), [bx, by] = T.at(0.10, -0.30), l = Math.hypot(bx - x, by - y) || 1, u = (bx - x) / l, v = (by - y) / l, to = (d, h) => [x + u * d + v * h, y + v * d - u * h];
        pin3(g, 'chest-mantle', pick('chest-mantle'), [[x, y], to(430, -96), to(130, 205)]);
      }
      const sh = ['chest-shield', 'chest-towershield'].find(has); if (sh) pin1(g, sh, ...T.at(0.62, 0.05), 1.0, 0, -1);
    },
    head(g) {
      const top = names.find(n => (pins[n] || '').startsWith('bow')), b = top && pins[top], bow = { bow: [-26, -124, 0.78, -10], bowR: [-6, -126, 0.74, 16], bowL: [-62, -112, 0.74, -26], bowS: [-84, -30, 0.66, -60] }[b]; // ききのリボン(付け所は正面と同じ決まり)
      if (b === 'bow') pin1(g, top, ...bow);
      if (has('chest-mask')) { const m = pick('chest-mask'); const [E, B, D] = m.at, [e, b, d] = m.to, cut = (x0, x1) => { g.beginPath(); g.rect(x0, 0, x1 - x0, 256); g.clip(); };
        pin3(g, 'chest-mask', m.at, m.to, m.keep, () => cut(E[0] - 0.5, 256)); pin3(g, 'chest-mask', m.at, [e, [e[0] + (b[0] - e[0]) * m.front, e[1] + (b[1] - e[1]) * m.front], d], m.keep, () => cut(0, E[0] + 0.5)); }
      const f = at('flower'), u = at('plume');
      if (u) pin1(g, u, -56, -118, 0.95, 0, -1); if (f) pin1(g, f, -8, -136, 0.92, 8, 1);
      if (b && b !== 'bow') pin1(g, top, ...bow);
      const bell = at('neck'), pin = at('chest'), cape = has('chest-mantle'); // 首もとと胸の物は、たてがみの上に出す
      if (pin) pin1(g, pin, -66, 72, 0.74, 8, 1, 'chest'); if (bell) pin1(g, bell, 4, cape ? 128 : 108, 0.72);
      const ear = at('ear'); if (ear) pin1(g, ear, -66, -62, 0.8, 0, 1, 'ear'); // 手前の耳だけ
    },
    // 正面の頭(立ち絵との替わり目)。面は立ち絵の座標になっている
    face(g) { const v = {}; for (const n of names) if (n === 'chest-mask' || /^(flower|plume|bow|ear)/.test(pins[n] || '')) v[n] = w.gear[n]; if (face9 === undefined) { const q = face9 = Object.keys(v).length ? beatQuestWearLayers(sp, base, v, w.ranks) : null; if (q) { q.b = [-q.m, -q.m, q.front.width / q.k, q.front.height / q.k]; beatQuestNudge(q.front, q.b, [[505, 330, 245, 185, -100, 4], [408, 372, 135, 85, -30, 3]]); /* 顔の寄せ方は beatQuestTigerFace と同じ */ } } if (face9) g.drawImage(face9.front, ...face9.b); },
  };
}
// しっぽで持つ子の、しっぽの絵(39-beat-quest-wield-grip.jsx の beatQuestGripTailArt。左が付け根・右が先)に、足元の装備を焼き込む。曲げても振っても付いてくる
function beatQuestWearTail(cv, sp, K, k, arm) {
  const w = arm && arm.wear;
  if (!w || !w.gear || !BEAT_QUEST_WEAR_KIDS[sp]) return;
  const g = cv.getContext('2d'), v = w.dressed && w.dressed.leg; if (!v) return; // 着せた形は、絵を読む時に作ってある(beatQuestWearReady)
  g.save(); g.setTransform(0, k, k, 0, -K.T[1] * k, (K.side - K.T[0]) * k); g.imageSmoothingQuality = 'high'; g.drawImage(v.cv, v.x, v.y, v.w, v.h); g.restore();
}
