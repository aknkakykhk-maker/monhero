// フロリエルの変身後(floriel.png・花束を持つ戦う姿)の染色の部位分け(2026-12-19 作り直し)。
//
// 社長「どっちも染色精度悪い」「ちゃんとアップにしてしっかり部位ワケして」「花束の花とか袋の部分とかまぜないようにね」
// 「マスク汚くない？」「もっと精度上げて」「7色の部位はズカンくんのセンスでやらせて」。
//
// 【作り方】範囲(多角形)で大まかに切ってから線へ寄せる前の作りをやめ、「種を置いて、原画の線まで広げる」にした。
//   ① 種: 色と場所の両方ではっきり決まる画素だけに、細かい区分(髪・翼・頭の飾り・服・花・包み紙・スカート・裾の組・染めない)を置く。
//        線の上・色の変わり目(半径2の中に別の種や種でない画素がある所)には置かない
//   ② 広げる: 種の無い画素は、となりの画素との色の差を道のりにして、いちばん近い種の区分にする(ダイクストラ)。
//        色がいちばん大きく変わる所 = 原画の輪郭線の中で境目が止まる。輪郭線は、その線の色に近い側(髪の茶色の線は髪)へ入る
//   ③ 仕上げ: 絵の外周の半透明のふちは内側の部位に合わせる・小さな孤立した点はまわりの部位へ・1画素の出っ張りをならす
// 絵そのものには手を入れない。座標は 1024px の絵の画素。
// 確かめ: MH_OPEN_FLAGS=FLORIEL_OPEN node image/shoot-floriel-dye-zooms.js <フォルダ>(ゲームと同じ処理で染めた全身と境目の4倍の拡大)
//         node monster/floriel-dye-mask-check.js(孤立した点・1画素の出っ張り・花と包み紙の混ざりが0か)

// 細かい区分
const C = { NONE: -1, NODYE: 0, HAIR: 1, WING: 2, HEAD: 3, TOP: 4, FLOWER: 5, PAPER: 6, SKIRT: 7, LOWER: 8 };
// 細かい区分 → 染色の部位(0 = ①)。-1 は染めない(肌・目)。
//   ①髪 ②翼 ③頭の飾り(うさ耳・毛玉・光の輪の花と星・頬の星) ④服(ケープ・袖・手袋) ⑤花束の花と葉
//   ⑥スカート(白と金・水色のフリル)・靴下とガーター・花束の包み紙 ⑦裾・紺のリボン・靴
// 包み紙の入れ先は、この表の PAPER の1行を変えるだけで変えられる(④服 = 3 / ⑦ = 6)
const PART_OF = { [C.NODYE]: -1, [C.HAIR]: 0, [C.WING]: 1, [C.HEAD]: 2, [C.TOP]: 3, [C.FLOWER]: 4, [C.PAPER]: 5, [C.SKIRT]: 5, [C.LOWER]: 6 };
const PART_NAMES = ['①髪', '②翼', '③頭の飾り(うさ耳・光の輪)', '④服(ケープ・袖・手袋)', '⑤花束の花と葉', '⑥スカート・靴下・包み紙', '⑦裾・リボン・靴'];

const inPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
};
const inBox = (x, y, [x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const inDisc = (x, y, [cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
const hsv = (r, g, b) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0;
  if (mx > mn) { if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? (mx - mn) / mx : 0, mx / 255];
};

// 場所(原画を4倍に拡大して測った。種を置く範囲なので、線より内側にあればよい)
const P = {
  eyes: [[470, 392, 24], [553, 392, 24]],
  lashBox: [428, 360, 585, 402],
  cheekStar: [536, 412, 568, 450],
  face: [[440, 352], [585, 352], [602, 400], [592, 440], [520, 464], [445, 440], [432, 400]],
  faceWide: [[425, 340], [600, 340], [615, 400], [600, 455], [520, 475], [440, 455], [420, 400]],
  chinShadow: [450, 440, 560, 470],
  skinBoxes: [[425, 540, 472, 592], [558, 540, 606, 592], [440, 764, 588, 802]],
  bouquetBox: [455, 518, 598, 600],
  flowerDiscs: [[498, 534, 8], [528, 534, 8], [550, 545, 7], [475, 546, 7], [530, 557, 8], [498, 559, 9]],
  paper: [[458, 562], [466, 570], [482, 580], [500, 584], [520, 580], [548, 570], [566, 560], [562, 576], [548, 592], [520, 600], [495, 605], [488, 600], [470, 580]],
  torso: [[462, 470], [560, 470], [600, 512], [604, 528], [575, 526], [556, 520], [540, 524], [484, 524], [470, 520], [450, 526], [420, 528], [424, 512]],
  topBlueBox: [416, 522, 614, 612],
  gloves: [[428, 580], [470, 592], [500, 612], [540, 612], [570, 596], [602, 584], [606, 600], [560, 624], [540, 650], [500, 650], [480, 626], [430, 604]],
  skirt: [[455, 640], [490, 650], [560, 650], [600, 660], [690, 728], [690, 760], [640, 772], [560, 778], [470, 778], [400, 772], [340, 755], [340, 728], [400, 672]],
  garterBox: [440, 772, 518, 818],
  garterFrill: [445, 780, 520, 826],
  stockingBox: [448, 790, 585, 960],
  stockingInner: [440, 772, 590, 965],
  noHair: [[455, 470], [565, 470], [612, 530], [612, 610], [560, 650], [640, 690], [690, 730], [690, 770], [340, 770], [340, 730], [440, 650], [412, 610], [412, 530]],
  wingPeek: [[[404, 385], [432, 385], [432, 475], [404, 475]], [[584, 385], [612, 385], [612, 475], [584, 475]], [[398, 500], [422, 500], [422, 610], [398, 610]], [[596, 500], [625, 500], [625, 610], [596, 610]]],
  // 色では決められない所に手で置く種 [x, y, 半径, 区分]
  manual: [
    [478, 452, 2, 'NODYE'], [545, 452, 2, 'NODYE'], // あごの下の影(半透明)
    [467, 588, 1, 'TOP'], [477, 598, 1, 'TOP'], [555, 590, 1, 'TOP'], [547, 600, 1, 'TOP'], // 包み紙の両わきに見える服の青い陰(細いくさび)
    [452, 547, 3, 'TOP'], [568, 547, 3, 'TOP'], // 袖の内側の白
    [459, 561, 1, 'PAPER'], [562, 560, 1, 'PAPER'], // 包み紙の両端のとがった所
    [492, 645, 2, 'LOWER'], // 手の左下に見える紺のリボンの端
  ],
};

// ① 種。色と場所の両方ではっきり決まる画素だけ(上から順に、最初に当たったもの)
const seedOf = (x, y, r, g, b) => {
  const [h, s, v] = hsv(r, g, b);
  const gold = h >= 34 && h <= 58 && s > 0.5 && v > 0.6;
  const white = s < 0.1 && v > 0.85;
  const hairC = h >= 30 && h <= 62 && s >= 0.1 && s <= 0.5 && v > 0.72;
  const navy = h >= 229.5 && h <= 250 && s > 0.38 && v < 0.62; // リボン・靴の紺(フリルの裏の青より紫寄り)
  const blue = h >= 195 && h <= 235 && s > 0.3;
  if (y < 170) return C.HEAD; // 光の輪(花・星)とうさ耳の先
  for (const d of P.eyes) if (inDisc(x, y, d)) return C.NODYE;
  if (inBox(x, y, P.lashBox) && v < 0.45) return C.NODYE; // まつ毛
  if (inBox(x, y, P.cheekStar) && gold) return C.HEAD; // 頬の金の星
  const skinC = (h <= 32 || h >= 345) && s >= 0.05 && s <= 0.3 && v > 0.85;
  if (skinC && (inPoly(x, y, P.face) || P.skinBoxes.some((bx) => inBox(x, y, bx)))) return C.NODYE; // 顔・腕・太ももの肌
  if (y < 318 && x > 385 && x < 640 && !(h >= 28 && h <= 64 && s >= 0.08) && (white || blue || (h >= 200 && h <= 290))) return C.HEAD; // うさ耳・毛玉
  if (inBox(x, y, P.bouquetBox)) {
    if (h >= 75 && h <= 150 && s > 0.25) return C.FLOWER; // 葉
    if (h >= 310 && h <= 352 && s > 0.12 && v > 0.8) return C.FLOWER; // 桃色の花びら
    for (const d of P.flowerDiscs) if (inDisc(x, y, d)) return C.FLOWER; // 花の芯のまわり(白い花びらは色で包み紙と分けられない)
  }
  if (inPoly(x, y, P.paper) && (white || gold)) return C.PAPER; // 包み紙と金の帯
  if (gold) { // 金のふち・模様は、付いている服の部位へ
    if (inPoly(x, y, P.torso)) return C.TOP;
    if (inPoly(x, y, P.skirt) || inBox(x, y, P.garterBox)) return C.SKIRT;
    if (y > 760) return C.LOWER; // 裾の金のふち・靴の星
    return C.NONE;
  }
  if (navy && x > 465 && x < 705 && y > 625 && y < 780) return C.LOWER; // 前の紺のリボン
  if (navy && y > 905 && x > 430 && x < 600) return C.LOWER; // 靴
  if (inBox(x, y, P.topBlueBox) && h >= 195 && h <= 240 && s > 0.25) return C.TOP; // 袖・袖の裏の青
  if (inPoly(x, y, P.torso) && white) return C.TOP;
  if (inPoly(x, y, P.gloves) && white) return C.TOP;
  if (inBox(x, y, P.garterFrill) && white) return C.SKIRT;
  if (y >= 742 && y <= 786 && x > 338 && x < 694 && h >= 205 && h < 229.5 && s > 0.5 && v < 0.72) return C.SKIRT; // フリルの裏の濃い青
  if (inPoly(x, y, P.skirt)) {
    if (white || (s < 0.2 && v > 0.8 && h >= 200 && h <= 300)) return C.SKIRT; // 白と、白の陰
    if (h >= 195 && h <= 235 && s > 0.2 && v > 0.6 && y > 730) return C.SKIRT; // 水色のフリル
  }
  if (inBox(x, y, P.stockingBox) && white) return C.SKIRT; // 靴下
  const hairZone = y > 250 && y < 770 && !inPoly(x, y, P.noHair);
  if (hairC && hairZone) return C.HAIR;
  if (h >= 15 && h <= 45 && s >= 0.14 && s <= 0.5 && v >= 0.5 && v <= 0.86 && hairZone && !inPoly(x, y, P.faceWide)) return C.HAIR; // 髪の輪郭線の茶色
  if (y < 705 && (x < 412 || x > 612) && h >= 160 && h <= 350 && s > 0.06 && !inPoly(x, y, P.skirt)) return C.WING;
  for (const pl of P.wingPeek) if (inPoly(x, y, pl) && h >= 195 && h <= 300 && s > 0.1) return C.WING; // 髪のすき間に見える翼
  if (y > 776 && inBox(x, y, P.stockingInner) && h >= 222 && h <= 240 && s >= 0.3 && s <= 0.55 && v >= 0.5) return C.LOWER; // 脚の間・脚のわきに見える裾
  if (y > 755 && h >= 222 && h <= 262 && s >= 0.15 && s <= 0.47 && v > 0.66 && !inBox(x, y, P.stockingInner)) return C.LOWER; // 裾
  if (y > 800 && h >= 215 && h <= 262 && s > 0.15 && !inBox(x, y, P.stockingInner)) return C.LOWER;
  return C.NONE;
};

// 2分木の山(道のりの小さい順に取り出す)
const makeHeap = () => {
  let cost = new Float64Array(1 << 16), idx = new Int32Array(1 << 16), n = 0;
  return {
    get size() { return n; },
    push(c, i) {
      if (n === cost.length) { const c2 = new Float64Array(n * 2), i2 = new Int32Array(n * 2); c2.set(cost); i2.set(idx); cost = c2; idx = i2; }
      let k = n++;
      while (k > 0) { const p = (k - 1) >> 1; if (cost[p] <= c) break; cost[k] = cost[p]; idx[k] = idx[p]; k = p; }
      cost[k] = c; idx[k] = i;
    },
    pop() {
      const rc = cost[0], ri = idx[0];
      const c = cost[--n], i = idx[n];
      let k = 0;
      for (;;) { let a = 2 * k + 1; if (a >= n) break; if (a + 1 < n && cost[a + 1] < cost[a]) a++; if (cost[a] >= c) break; cost[k] = cost[a]; idx[k] = idx[a]; k = a; }
      cost[k] = c; idx[k] = i;
      return [rc, ri];
    },
  };
};

// つながったかたまりを数える(斜めも含む8方向)。fn(メンバーの配列, 部位) を呼ぶ
const eachComponent = (L, W, H, fn) => {
  const N = W * H, seen = new Uint8Array(N), stack = [];
  for (let s = 0; s < N; s++) {
    if (seen[s] || L[s] === -2) continue;
    const k = L[s], mem = [s];
    seen[s] = 1; stack.push(s);
    while (stack.length) {
      const p = stack.pop(), px = p % W;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || px + dx < 0 || px + dx >= W) continue;
        const q = p + dy * W + dx;
        if (q < 0 || q >= N || seen[q] || L[q] !== k) continue;
        seen[q] = 1; mem.push(q); stack.push(q);
      }
    }
    fn(mem, k);
  }
};

const DUST_ALPHA = 16;
const LINE_COST = 60; // 輪郭線の上を1画素進むごとに足す道のり(線の強さ1のとき)
const SMALL = 60; // これより小さい孤立したかたまりは、まわりの部位へ

// 部位図を作る: -2 = 透明 / -1 = 染めない(肌・目) / 0〜6 = 部位
function buildAfterParts(src, W, H) {
  if (W !== 1024 || H !== 1024) throw new Error(`変身後の絵は 1024×1024 の前提(いま ${W}×${H})。座標を測り直す`);
  // 絵のまわりに散っている、ほとんど透明なちり(アルファ16未満)は透明として扱う(マスクに点を残さない。染めても見えない)
  const N = W * H, A = (i) => (src[i * 4 + 3] < DUST_ALPHA ? 0 : src[i * 4 + 3]);
  // ① 種
  const raw = new Int8Array(N).fill(C.NONE);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (A(i) >= 200) raw[i] = seedOf(x, y, src[i * 4], src[i * 4 + 1], src[i * 4 + 2]); }
  const seed = new Int8Array(N).fill(C.NONE), R = 2;
  for (let y = R; y < H - R; y++) for (let x = R; x < W - R; x++) {
    const i = y * W + x, k = raw[i];
    if (k < 0) continue;
    let ok = true;
    for (let dy = -R; dy <= R && ok; dy++) for (let dx = -R; dx <= R; dx++) if (raw[i + dy * W + dx] !== k) { ok = false; break; }
    if (ok) seed[i] = k;
  }
  // 小さい種は捨てる(金と白のにじみが髪の色に見える所など)。髪は大きなかたまりだけ
  {
    const tmp = new Int8Array(N);
    for (let i = 0; i < N; i++) tmp[i] = seed[i] < 0 ? -2 : seed[i];
    eachComponent(tmp, W, H, (mem, k) => { if (mem.length < (k === C.HAIR ? 120 : 12)) for (const p of mem) seed[p] = C.NONE; });
  }
  for (const [mx, my, r, name] of P.manual) {
    for (let y = my - r; y <= my + r; y++) for (let x = mx - r; x <= mx + r; x++) if ((x - mx) ** 2 + (y - my) ** 2 <= r * r && A(y * W + x) > 0) seed[y * W + x] = C[name];
  }
  // 線の強さ: まわり7×7でいちばん明るい画素より、どれだけ暗いか(0〜1)。輪郭線の上を進む道のりを高くして、
  // 同じ色の線づたいに遠くの部位が伸びてくるのを止める(毛玉の灰色の線づたいに、髪のふちの線が頭の飾りになっていた)
  const lum = new Float32Array(N), line = new Float32Array(N);
  for (let i = 0; i < N; i++) lum[i] = A(i) ? (0.3 * src[i * 4] + 0.59 * src[i * 4 + 1] + 0.11 * src[i * 4 + 2]) / 255 : 0;
  {
    const rowMax = new Float32Array(N);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let dx = -3; dx <= 3; dx++) { const xx = x + dx; if (xx >= 0 && xx < W && lum[y * W + xx] > m) m = lum[y * W + xx]; } rowMax[y * W + x] = m; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0; for (let dy = -3; dy <= 3; dy++) { const yy = y + dy; if (yy >= 0 && yy < H && rowMax[yy * W + x] > m) m = rowMax[yy * W + x]; } line[y * W + x] = Math.min(1, Math.max(0, m - lum[y * W + x] - 0.08)); }
  }
  // ② 色の道のりで広げる
  const dist = new Float64Array(N).fill(Infinity), cls = new Int8Array(N).fill(C.NONE), heap = makeHeap();
  for (let i = 0; i < N; i++) if (seed[i] >= 0) { dist[i] = 0; cls[i] = seed[i]; heap.push(0, i); }
  const NB = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [1, 1, Math.SQRT2]];
  while (heap.size) {
    const [cst, i] = heap.pop();
    if (cst > dist[i]) continue;
    const x = i % W, y = (i / W) | 0;
    for (const [dx, dy, len] of NB) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const q = yy * W + xx;
      if (!A(q)) continue;
      const dr = src[i * 4] - src[q * 4], dg = src[i * 4 + 1] - src[q * 4 + 1], db = src[i * 4 + 2] - src[q * 4 + 2], da = (A(i) - A(q)) * 0.5;
      const nc = cst + (Math.sqrt(dr * dr + dg * dg + db * db + da * da) + 0.3 + LINE_COST * line[q]) * len;
      if (nc < dist[q]) { dist[q] = nc; cls[q] = cls[i]; heap.push(nc, q); }
    }
  }
  // 色ではっきり花束の花と葉と分かる画素(葉の緑・桃色の花びら)は、広げた結果より色を優先する(花びらの下に少しだけ見える葉の先など)
  for (let y = P.bouquetBox[1]; y <= P.bouquetBox[3]; y++) for (let x = P.bouquetBox[0]; x <= P.bouquetBox[2]; x++) {
    const i = y * W + x;
    if (A(i) < 200) continue;
    const [h, s, v] = hsv(src[i * 4], src[i * 4 + 1], src[i * 4 + 2]);
    if ((h >= 75 && h <= 150 && s > 0.3) || (h >= 312 && h <= 350 && s > 0.18 && v > 0.82)) cls[i] = C.FLOWER;
  }
  // 部位へ
  const L = new Int8Array(N);
  for (let i = 0; i < N; i++) L[i] = !A(i) ? -2 : (cls[i] < 0 ? -3 : PART_OF[cls[i]]); // -3 = まだ決まらない(絵から離れた半透明の点)
  // ③-1 絵の外周の半透明のふち(と絵から離れた点)は、いちばん近い不透明な画素の部位に合わせる。あごの下の影は染めない
  {
    const near = new Int32Array(N).fill(-1), q = [];
    for (let i = 0; i < N; i++) if (A(i) >= 200 && L[i] > -2) { near[i] = i; q.push(i); }
    for (let h = 0; h < q.length; h++) {
      const p = q[h], px = p % W;
      for (const t of [px > 0 ? p - 1 : -1, px < W - 1 ? p + 1 : -1, p - W, p + W]) if (t >= 0 && t < N && near[t] < 0 && A(t)) { near[t] = near[p]; q.push(t); }
    }
    for (let i = 0; i < N; i++) {
      if (!A(i) || A(i) >= 200) continue;
      if (inBox(i % W, (i / W) | 0, P.chinShadow)) { L[i] = -1; continue; }
      L[i] = near[i] >= 0 ? L[near[i]] : -1;
    }
    for (let i = 0; i < N; i++) if (L[i] === -3) L[i] = -1;
  }
  // ③-1b 白い物(靴下・手袋・ケープ・包み紙・白い花びら・毛玉)の輪郭線は、その白い物の部位へ。
  //   白い物の線は灰色がかった紫で、後ろの裾や髪の色に近いと後ろ側へ入ってしまう(後ろを染めると白い物のふちに色が出る)。
  //   線の色の画素を、3画素以内でいちばん近い白い画素の部位にする(染めない所は変えない)
  {
    const from = new Int32Array(N).fill(-1), depth = new Uint8Array(N), q = [];
    const isWhite = (i) => { const [, s, v] = hsv(src[i * 4], src[i * 4 + 1], src[i * 4 + 2]); return s < 0.1 && v > 0.85; };
    const isLine = (i) => { const [h, s, v] = hsv(src[i * 4], src[i * 4 + 1], src[i * 4 + 2]); return h >= 235 && h <= 300 && s >= 0.05 && s <= 0.3 && v >= 0.55 && v <= 0.9; };
    for (let i = 0; i < N; i++) if (A(i) >= 200 && L[i] >= 0 && isWhite(i)) { from[i] = i; q.push(i); }
    for (let h = 0; h < q.length; h++) {
      const p = q[h], px = p % W;
      if (depth[p] >= 3) continue;
      for (const t of [px > 0 ? p - 1 : -1, px < W - 1 ? p + 1 : -1, p - W, p + W]) if (t >= 0 && t < N && from[t] < 0 && A(t) >= 200 && isLine(t)) { from[t] = from[p]; depth[t] = depth[p] + 1; q.push(t); }
    }
    const next = new Int8Array(L);
    for (let i = 0; i < N; i++) if (from[i] >= 0 && from[i] !== i && L[i] >= 0 && L[i] !== PART_OF[C.FLOWER]) next[i] = L[from[i]]; // 花びらの桃色がかった線は花のまま
    L.set(next);
  }
  // 足元(裾のふちと、その下の薄い影)は裾の組。靴下は残す
  for (let y = 972; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (A(i) && L[i] !== PART_OF[C.SKIRT]) L[i] = PART_OF[C.LOWER]; }
  // ③-2 小さな孤立した点を、まわりでいちばん長く接している部位へ。どこにも接していない点(絵から離れたちり)は染めない
  let merged = 0, smoothed = 0;
  const mergeSmall = () => {
    eachComponent(L, W, H, (mem, k) => {
      if (mem.length >= SMALL) return;
      const touch = new Map();
      for (const p of mem) {
        const px = p % W;
        for (const t of [px > 0 ? p - 1 : -1, px < W - 1 ? p + 1 : -1, p - W, p + W]) if (t >= 0 && t < N && L[t] !== k && L[t] !== -2) touch.set(L[t], (touch.get(L[t]) || 0) + 1);
      }
      let best = -1, bc = 0;
      for (const [lab, c] of touch) if (c > bc) { bc = c; best = lab; }
      if (best === k) return;
      for (const p of mem) L[p] = best;
      merged += mem.length;
    });
  };
  // ③-3 1画素の出っ張りをならす(まわり8画素に同じ部位が1つ以下ならいちばん多い部位へ、2つなら6つ以上そろった部位へ)
  const despur = () => {
    let changed = 0;
    const next = new Int8Array(L), cnt = new Map();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, k = L[i];
      if (k === -2) continue;
      cnt.clear();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const t = L[i + dy * W + dx]; if (t !== -2) cnt.set(t, (cnt.get(t) || 0) + 1); }
      const same = cnt.get(k) || 0;
      if (same >= 3) continue;
      let best = k, bc = same < 2 ? 0 : 5;
      for (const [lab, c] of cnt) if (lab !== k && c > bc) { bc = c; best = lab; }
      if (best !== k) { next[i] = best; changed++; }
    }
    L.set(next);
    smoothed += changed;
    return changed;
  };
  for (let round = 0; round < 8; round++) {
    const before = merged;
    mergeSmall();
    const ch = despur();
    if (!ch && merged === before) break;
  }
  return { L, merged, smoothed };
}

module.exports = { buildAfterParts, eachComponent, C, PART_OF, PART_NAMES, SMALL, DUST_ALPHA };
