// フロリエルの変身後の染色マスク(配信マスク floriel-dye-mask.PNG)がきれいに塗り分けられているかを見張る(2026-12-19)。
//
//   node monster/floriel-dye-mask-check.js
//
// 社長「マスク汚くない？」「花束の花とか袋の部分とかまぜないようにね」「もっと精度上げて」。見るもの:
//  ・配信マスクは道具(image/floriel-after-parts.js)で作り直した物と1画素も違わない(手で塗り足していない)
//  ・色は決まりの7色と透明だけ(にじんだ色が無い)
//  ・孤立した小さな点が0(部位ごとのかたまりがどれも 60 画素以上)
//  ・1画素の出っ張りが0(まわり8画素に同じ部位が2つ未満の画素が無い)
//  ・目印の点が決めた部位に入っている(花と葉は⑤・包み紙は⑥・肌と目は染めない など)
//  ・花束の葉(緑)と桃色の花びらが、1画素も包み紙や服へ入っていない / 肌の色の画素が染まる部位へ入っていない
const path = require('path');
const { loadImage, createCanvas } = require('canvas');
const { buildAfterParts, eachComponent, PART_NAMES, SMALL, DUST_ALPHA } = require('../image/floriel-after-parts');
const { MASK_COLORS } = require('../image/dye-mask-lib');

const ROOT = path.resolve(__dirname, '..', '..');
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng++; };
const pixels = async (rel) => {
  const img = await loadImage(path.join(ROOT, rel));
  const c = createCanvas(img.width, img.height), x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.drawImage(img, 0, 0);
  return { W: img.width, H: img.height, d: x.getImageData(0, 0, img.width, img.height).data };
};
const hsv = (r, g, b) => {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0;
  if (mx > mn) { if (mx === r) h = ((g - b) / (mx - mn)) % 6; else if (mx === g) h = (b - r) / (mx - mn) + 2; else h = (r - g) / (mx - mn) + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? (mx - mn) / mx : 0, mx / 255];
};

// 目印 [x, y, 部位(0 = ① / -1 = 染めない), 何の点か]。原画を拡大して決めた
const MARKS = [
  [500, 340, 0, '前髪'], [370, 520, 0, '左のツインテール'], [650, 520, 0, '右のツインテール'], [360, 700, 0, '左の後ろ髪の先'], [670, 700, 0, '右の後ろ髪の先'],
  [300, 400, 1, '左の翼'], [740, 400, 1, '右の翼'], [300, 600, 1, '左の翼の下'], [418, 430, 1, '顔の左の髪のすき間の翼'], [596, 430, 1, '顔の右の髪のすき間の翼'],
  [440, 200, 2, '左のうさ耳'], [590, 200, 2, '右のうさ耳'], [430, 285, 2, '左の毛玉'], [580, 285, 2, '右の毛玉'], [512, 60, 2, '光の輪の花'], [512, 22, 2, '光の輪の星'], [552, 432, 2, '頬の金の星'],
  [512, 500, 3, 'ケープの金の飾り'], [470, 500, 3, 'ケープの白'], [432, 548, 3, '左の袖'], [590, 548, 3, '右の袖'], [450, 600, 3, '左の手袋'], [580, 600, 3, '右の手袋'], [512, 630, 3, '組んだ手'],
  [498, 534, 4, '白い花'], [528, 534, 4, '白い花(右)'], [498, 559, 4, '大きい白い花の芯'], [475, 546, 4, '桃色の花'], [530, 557, 4, '桃色の花(右)'], [472, 565, 4, '左の葉'], [515, 545, 4, '花の間の葉'],
  [500, 594, 5, '包み紙'], [540, 585, 5, '包み紙の金の帯'], [459, 561, 5, '包み紙の左の端'], [480, 700, 5, 'スカートの白'], [450, 722, 5, 'スカートの金の模様'], [450, 752, 5, '水色のフリル'], [420, 770, 5, 'フリルの裏'],
  [480, 795, 5, 'ガーターの金具'], [470, 870, 5, '左の靴下'], [545, 870, 5, '右の靴下'], [480, 965, 5, '靴の口の靴下'],
  [575, 650, 6, 'リボンの結び目'], [560, 720, 6, 'リボンの垂れ'], [492, 645, 6, '手の左下のリボンの端'], [420, 850, 6, '左の裾'], [620, 850, 6, '右の裾'], [512, 850, 6, '脚の間の裾'], [420, 795, 6, '裾の金のふち'],
  [480, 1000, 6, '左の靴'], [545, 1000, 6, '右の靴'], [478, 935, 6, '靴の星'], [450, 935, 6, '靴のリボン'],
  [500, 420, -1, '顔の肌'], [470, 392, -1, '左の目'], [553, 392, -1, '右の目'], [452, 566, -1, '左の腕の肌'], [576, 566, -1, '右の腕の肌'], [470, 772, -1, '左の太ももの肌'], [555, 780, -1, '右の太ももの肌'],
];

(async () => {
  const art = await pixels('monster-hero/images/monsters/floriel.png');
  const mask = await pixels('monster-hero/images/monsters/floriel-dye-mask.PNG');
  const { W, H } = art, N = W * H;
  check('マスクは絵と同じ大きさ', mask.W === W && mask.H === H, `${mask.W}×${mask.H}`);
  // 配信マスク → 部位図(-2 透明 / -1 染めない / 0〜6)
  const L = new Int8Array(N);
  let odd = 0;
  for (let i = 0; i < N; i++) {
    if (art.d[i * 4 + 3] < DUST_ALPHA) { L[i] = -2; if (mask.d[i * 4 + 3]) odd++; continue; } // ほとんど透明なちりには色を置かない
    if (!mask.d[i * 4 + 3]) { L[i] = -1; continue; }
    const k = MASK_COLORS.findIndex((c) => c[0] === mask.d[i * 4] && c[1] === mask.d[i * 4 + 1] && c[2] === mask.d[i * 4 + 2]);
    if (k < 0 || mask.d[i * 4 + 3] !== 255) odd++;
    L[i] = k;
  }
  check('色は決まりの7色と透明だけ(絵の外・まわりのちりへはみ出さない)', odd === 0, `外れた画素 ${odd}`);
  // 道具で作り直した物と同じ
  const built = buildAfterParts(art.d, W, H).L;
  let diff = 0;
  for (let i = 0; i < N; i++) if (built[i] !== L[i]) diff++;
  check('配信マスクは道具で作り直した物と同じ', diff === 0, `違う画素 ${diff}`);
  // 孤立した小さな点
  let small = 0, smallPx = 0;
  const comps = new Array(PART_NAMES.length).fill(0);
  eachComponent(L, W, H, (mem, k) => {
    if (k >= 0) comps[k]++;
    if (mem.length >= SMALL) return;
    // 絵から離れたちり(どの部位にも接していない・染めない)は数えない
    const touches = mem.some((p) => [p - 1, p + 1, p - W, p + W].some((t) => t >= 0 && t < N && L[t] !== k && L[t] !== -2));
    if (k >= 0 || touches) { small++; smallPx += mem.length; }
  });
  check(`孤立した小さな点(${SMALL}画素未満のかたまり)が無い`, small === 0, `${small}個・${smallPx}画素`);
  // 1画素の出っ張り
  let spur = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, k = L[i];
    if (k === -2 || art.d[i * 4 + 3] < 200) continue;
    let same = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && L[i + dy * W + dx] === k) same++;
    if (same < 2) spur++;
  }
  check('1画素の出っ張りが無い', spur === 0, `${spur}画素`);
  // 目印
  const miss = MARKS.filter(([x, y, want]) => L[y * W + x] !== want).map(([x, y, want, name]) => `${name}(${x},${y}) が ${L[y * W + x] < 0 ? '染めない' : PART_NAMES[L[y * W + x]]}(決めは ${want < 0 ? '染めない' : PART_NAMES[want]})`);
  check(`目印 ${MARKS.length} 点が決めた部位に入っている`, miss.length === 0, miss.slice(0, 5).join(' / '));
  // 色でたしかに分かる画素の入り先
  let leaf = 0, leafOut = 0, petal = 0, petalOut = 0, skin = 0, skinDyed = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (art.d[i * 4 + 3] < 250) continue;
    const [h, s, v] = hsv(art.d[i * 4], art.d[i * 4 + 1], art.d[i * 4 + 2]);
    if (x >= 455 && x <= 598 && y >= 518 && y <= 600) {
      if (h >= 80 && h <= 145 && s > 0.35) { leaf++; if (L[i] !== 4) leafOut++; }
      if (h >= 315 && h <= 348 && s > 0.2 && v > 0.85) { petal++; if (L[i] !== 4) petalOut++; }
    }
    const inFace = x >= 445 && x <= 556 && y >= 400 && y <= 440; // 右の頬の端は髪の房が重なり、房の間に肌が4画素だけ見える(孤立した点になるので髪に入れた)。そこは数えない
    const inArm = (x >= 446 && x <= 458 && y >= 556 && y <= 572) || (x >= 570 && x <= 582 && y >= 558 && y <= 572);
    if ((inFace || inArm) && (h <= 30 || h >= 350) && s >= 0.06 && s <= 0.25 && v > 0.9) { skin++; if (L[i] !== -1) skinDyed++; }
  }
  check('花束の葉(緑)は全部 ⑤(包み紙・服へ入らない)', leaf > 300 && leafOut === 0, `葉 ${leaf} 画素のうち外れ ${leafOut}`);
  check('桃色の花びらは全部 ⑤', petal > 300 && petalOut === 0, `花びら ${petal} 画素のうち外れ ${petalOut}`);
  check('顔と腕の肌の色は染まる部位へ入らない', skin > 2000 && skinDyed === 0, `肌 ${skin} 画素のうち染まる ${skinDyed}`);
  console.log(`部位ごとのかたまりの数: ${PART_NAMES.map((n, k) => `${n} ${comps[k]}`).join(' / ')}`);
  console.log(ng ? `\nNG ${ng}件` : '\nすべてOK');
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
