// フロリエルの染色マスクを、変身前(小動物)と変身後(花束)の2枚の絵それぞれに作る(2026-12-19)。
//
//   node image/make-floriel-dye-masks.js            … 2枚とも作って配信フォルダへ書き、images-ally.js のキャッシュキーを付け直す
//   node image/make-floriel-dye-masks.js --out <フォルダ>  … 配信フォルダへ書かずに試す(部位を色で塗った確認用の絵も書く)
//
// 【なぜ要るか】
// フロリエルは絵が2枚あり(変身前 floriel-base.png = 小動物 / 変身後 floriel.png = 花束を持つ戦う姿)、形がまったく違う。
// 色相のルール(MASU_COLOR_REGION_HUES)は種族に1つなので、2枚を同じ部位に分けられない。
// そこで絵ごとに配信マスク(赤=① 緑=② 青=③ 黄=④ マゼンタ=⑤ 水色=⑥ 橙=⑦)を作り、15-dye-and-art.jsx の EXACT_DYE_MASKS_BY_ART で
// 絵のパスからマスクを選ぶ。部位は社長の決め(2026-12-19 窓口経由):
//   変身後: ①髪 ②翼 ③うさ耳・光の輪・花の飾り ④服(上半身・袖・手袋) ⑤花束 ⑥スカート(白と金・水色のフリル・靴下)
//           ⑦裾(青い長い裾)・リボン(前の紺のリボン・靴)
//     2026-12-19 社長「スカートと裾が同じ色だとオリジナルとイメージが変わる」「服とスカートも1色だとしょぼく見える」で7部位に。
//     ①〜⑤の番号は前の5部位のまま(④は服だけに縮み、スカート・裾・リボンが⑥⑦へ分かれた)
//   変身前: ①体の毛 ②耳 ③翼 ④リボン・光の輪・花の輪 ⑤胸の金の模様(額の金の星も)
//   元の色のまま残る所は作らない。染めないのは肌と目だけ(変身前は肌が無いので目だけ)
//
// 【作り方】
//   ① おおまかな範囲(多角形・円)と色で、画素ごとに部位を決める(下の RULES。上から順に、最初に当たったもの)
//   ② 境目は仕上げの道具(tools/image/refine-dye-mask.js の refine)で、絵の線・色の変わり目へ寄せる
//   ③ 絵の外周の半透明のふちは、となりの部位で埋める(白や黒に染めたとき、ふちに元の色が残らないように)
// 絵そのものには手を入れない(資料の決まり「画像を新たに生成・加工して置き換えない」)。座標は 1024px の絵の画素
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { loadImage } = require('canvas');
const { getData, labelsToMaskCanvas, createCanvas } = require('./dye-mask-lib');
const { refine, DEFAULTS } = require('./refine-dye-mask');

const ROOT = path.resolve(__dirname, '..', '..');
const ALLY_IMAGES = path.join(ROOT, 'monster-hero/data/images/images-ally.js');

const inPoly = (x, y, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
};
const inEllipse = (x, y, [cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
// 左半分で測った多角形を、左右反対へ写す(絵はほぼ左右対称。ずれは②の仕上げで線へ寄る)
const mirror = (poly, W = 1024) => poly.map(([x, y]) => [W - 1 - x, y]);
const SKIP = -1;

// 変身後(floriel.png)
const AFTER_EYES = [[469, 386, 34, 33], [553, 386, 34, 33]];
const AFTER_FACE = [[428, 362], [596, 362], [612, 420], [585, 452], [545, 470], [480, 470], [440, 452], [412, 420]];
const AFTER_BOUQUET = [511, 548, 54, 34];
// スカート(白と金の上の段・金の模様の下の段・水色のフリル)。腰から水色のフリルの下のふちまで。境目は②の仕上げで絵の線へ寄る
// 上のふちは腰(手袋の下の細い腰の金のベルトの上 y≈652)。金のベルトはスカート側。左右はベルトの高さから肩へ向けて少し上がる
const AFTER_SKIRT = [[330, 700], [334, 740], [345, 762], [380, 776], [430, 782], [470, 786], [520, 790], [560, 786], [600, 780], [650, 772], [688, 758], [694, 700], [670, 672], [640, 660], [600, 651], [560, 650], [540, 652], [496, 652], [470, 650], [440, 645], [400, 648], [362, 668]];
const inSkirt = (x, y) => inPoly(x, y, AFTER_SKIRT);
// 靴下とガーター(白・金)。脚の間に見える裾(青)は色で外す
const inStocking = (x, y) => x > 438 && x < 588 && y > 776 && y < 985;
const isGold = (h, s) => h >= 36 && h <= 58 && s > 0.45;
// 袖の水色(肩の飾りの下に見える)。翼の範囲(x<400・x>624)に入るので、先に服④へ取る(2026-12-19 精度の直し)
const AFTER_SLEEVES = [[378, 548, 26, 22], [646, 548, 26, 22]];
// 絵の線(灰色がかった薄紫の輪郭)。仕上げのあと、周りの線でない画素の多い部位へ寄せる(髪の輪郭が翼に入っていた)
const isLineColor = (h, s, v) => (v < 0.84 && ((s < 0.34 && h >= 200 && h <= 345) || s < 0.1)) || (v < 0.78 && s < 0.42 && h <= 40);
const AFTER = {
  file: 'floriel.png', mask: 'floriel-dye-mask.PNG', constName: 'FLORIEL_DYE_MASK',
  rules: [
    { label: SKIP, why: '目', test: (x, y) => AFTER_EYES.some(e => inEllipse(x, y, e)) },
    { label: 4, why: '花束(花・葉・つぼみ)', test: (x, y) => inEllipse(x, y, AFTER_BOUQUET) },
    { label: 2, why: '頭の上の光の輪と花の飾り', test: (x, y) => y < 150 && x > 320 && x < 705 },
    { label: 2, why: '光の輪の下の金の星の先', test: (x, y, h, s) => y < 175 && x > 470 && x < 555 && isGold(h, s) },
    // 顔の中: 頬の金の星は飾り(③)、ほかは肌(染めない)
    { label: 2, why: '頬の金の星', test: (x, y, h, s) => x > 532 && x < 572 && y > 404 && y < 450 && h >= 38 && h <= 60 && s > 0.4 },
    // 顔のふちの淡い髪(黄みの画素)は彩度が低くても髪にする(肌として残すと、髪を染めたとき顔のまわりに元の色の線が出た)
    { label: SKIP, why: '顔の肌', test: (x, y, h, s) => inPoly(x, y, AFTER_FACE) && !(h >= 27 && h <= 64 && s >= 0.03) && !(h >= 170 && h <= 345 && s > 0.08) },
    // 肌は桃色がかった色(彩度 0.08 以上)。ガーターの白いフリル(ほぼ無彩色)は肌にしない
    { label: SKIP, why: '首と太ももの肌', test: (x, y, h, s, v) => ((y > 440 && y < 478 && x > 470 && x < 555) || (y > 770 && y < 790 && x > 455 && x < 505) || (y > 770 && y < 815 && x >= 505 && x < 580)) && (h <= 32 || h >= 340) && s >= 0.08 && s < 0.4 && v > 0.75 },
    { label: 3, why: '袖の水色', test: (x, y, h, s) => AFTER_SLEEVES.some(e => inEllipse(x, y, e)) && h >= 185 && h <= 225 && s > 0.3 },
    // 耳(うさ耳・付け根の白い毛玉と羽飾り)。頭の上で、髪の色でない所
    { label: 2, why: 'うさ耳', test: (x, y, h, s) => y < 315 && x > 385 && x < 640 && !(h >= 30 && h <= 62 && s >= 0.12) },
    // 前の紺のリボン(花束の下から右下へ垂れる)と靴・靴の上のリボンは⑦(裾と同じ組)
    { label: 6, why: '前の紺のリボン', test: (x, y, h, s, v) => y > 612 && y < 772 && x > 492 && x < 655 && h >= 205 && h <= 258 && s > 0.3 && v < 0.62 },
    { label: 5, why: '靴の口から見える白い靴下', test: (x, y, h, s, v) => y > 905 && y < 985 && x > 440 && x < 585 && s < 0.15 && v > 0.8 },
    { label: 6, why: '靴と靴の上のリボン', test: (x, y, h, s, v) => y > 905 && x > 420 && x < 602 && !(s < 0.15 && v > 0.8) && !(isGold(h, s) && y < 925) },
    // 金のふち・模様は、その服の部位へ(上半身④・スカート⑥・靴下のガーター⑥・裾のふち⑦)
    { label: 5, why: '靴下とガーター', test: (x, y, h, s, v) => inStocking(x, y) && ((s < 0.2 && v > 0.72) || isGold(h, s)) },
    // スカートの範囲の下のふちに入り込んだ裾(紫がかった青・明るさ0.65〜。フリルの陰の濃い紺は彩度0.58以上でスカートのまま)
    { label: 6, why: 'フリルの下に見える裾', test: (x, y, h, s, v) => y > 748 && inSkirt(x, y) && h >= 219 && h <= 242 && s < 0.52 && v > 0.65 && v < 0.86 },
    { label: 5, why: 'スカートの金のふち・模様', test: (x, y, h, s) => isGold(h, s) && inSkirt(x, y) },
    { label: 6, why: '裾の金のふち', test: (x, y, h, s) => isGold(h, s) && y > 760 },
    { label: 3, why: '服の金のふち', test: (x, y, h, s) => isGold(h, s) && ((x > 400 && x < 625 && y > 440) || y > 700) },
    // スカートの内側(左右の髪が垂れる外側を除く)は髪にしない。金縁の淡い画素が髪に取られていた
    { label: 5, why: 'スカートの内側', test: (x, y) => inSkirt(x, y) && x > 352 && x < 672 },
    // 顔のまわり(前髪の下・顔の左右)は、髪のふちの色相が少し赤みに寄る(24〜)。肌は顔の範囲で先に外してある
    { label: 0, why: '顔のまわりの髪のふち', test: (x, y, h, s, v) => y < 440 && x > 390 && x < 635 && h >= 24 && h <= 64 && s >= 0.06 && v > 0.5 },
    { label: 0, why: '髪', test: (x, y, h, s, v) => h >= 28 && h <= 64 && (s >= 0.1 || (y < 480 && s >= 0.06)) && v > 0.4 && y < 760 },
    { label: 1, why: '翼', test: (x, y) => y < 705 && (x < 400 || x > 624) },
    { label: 1, why: '顔と髪のすき間に見える翼', test: (x, y, h, s) => y < 500 && h >= 170 && h <= 345 && s > 0.08 },
    { label: 5, why: 'スカート(白・水色のフリル)', test: (x, y) => inSkirt(x, y) },
    { label: 6, why: '裾(青い長い裾)', test: (x, y) => y > 745 },
    { label: 3, why: '服(上半身・袖・手袋)', test: () => true },
  ],
  // 仕上げのあと、②の寄せ直しで取り違えやすい所を範囲で決め直す。
  //   服とスカートの境(腰)は白い所が続き、仕上げが線を探してさまよって境目がガタガタになったので、腰の帯は範囲で決める
  post: [
    { why: '腰の帯(服とスカートの境)は範囲で決める', test: (x, y) => y > 628 && y < 706 && x > 392 && x < 676,
      label: (x, y, cur) => ((cur === 3 || cur === 5) ? (inSkirt(x, y) ? 5 : 3) : cur) },
  ],
  lineColor: isLineColor,
  minIsland: 60,
};

// 変身前(floriel-base.png)
const BEFORE_EYES = [[435, 457, 42, 42], [588, 457, 42, 42]];
const BEFORE_EAR_L = [[372, 300], [345, 272], [300, 258], [235, 300], [190, 380], [152, 470], [122, 580], [95, 700], [78, 820], [82, 920], [122, 972], [180, 970], [214, 930], [230, 820], [246, 700], [266, 592], [290, 512], [312, 440], [335, 365], [360, 322]];
const BEFORE_WING_L = [[150, 535], [95, 590], [50, 680], [28, 770], [55, 840], [100, 830], [118, 720], [135, 610]];
const BEFORE_WING_IN_L = [[262, 540], [236, 620], [222, 720], [226, 790], [262, 798], [288, 760], [292, 680], [302, 610], [330, 566], [318, 545]];
const BEFORE_CHEST = [[400, 670], [620, 670], [620, 830], [400, 830]];
const BEFORE = {
  file: 'floriel-base.png', mask: 'floriel-base-dye-mask.PNG', constName: 'FLORIEL_BASE_DYE_MASK',
  rules: [
    { label: SKIP, why: '目', test: (x, y) => BEFORE_EYES.some(e => inEllipse(x, y, e)) },
    { label: 3, why: '花の輪と光の輪', test: (x, y) => y < 222 },
    { label: 4, why: '額の金の星', test: (x, y, h, s) => x > 470 && x < 550 && y > 365 && y < 440 && h >= 30 && h <= 60 && s > 0.45 },
    { label: 4, why: '胸の金の模様', test: (x, y, h, s) => inPoly(x, y, BEFORE_CHEST) && h >= 28 && h <= 60 && s > 0.45 },
    { label: 3, why: '頭のリボン', test: (x, y, h, s) => y < 345 && x > 355 && x < 670 && (h >= 320 || h <= 15) && s > 0.12 },
    { label: 1, why: '耳', test: (x, y) => inPoly(x, y, BEFORE_EAR_L) || inPoly(x, y, mirror(BEFORE_EAR_L)) },
    { label: 2, why: '翼', test: (x, y) => [BEFORE_WING_L, BEFORE_WING_IN_L].some(p => inPoly(x, y, p) || inPoly(x, y, mirror(p))) },
    { label: 0, why: '体の毛', test: () => true },
  ],
  post: [],
};

const hsv = (r, g, b) => {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn;
  let h = 0;
  if (dl) { if (mx === r) h = 60 * (((g - b) / dl) % 6); else if (mx === g) h = 60 * ((b - r) / dl + 2); else h = 60 * ((r - g) / dl + 4); }
  if (h < 0) h += 360;
  return [h, mx ? dl / mx : 0, mx];
};

async function build(spec) {
  const img = await loadImage(path.join(ROOT, 'monster-hero/images/monsters', spec.file));
  const W = img.width, H = img.height, N = W * H;
  const k = 1024 / W; // 座標は 1024px の絵で測った値
  const src = getData(img, W, H, false);
  const L = new Int8Array(N);
  for (let i = 0; i < N; i++) {
    if (src[i * 4 + 3] < 128) { L[i] = -2; continue; }
    const x = (i % W) * k, y = Math.floor(i / W) * k;
    const [h, s, v] = hsv(src[i * 4], src[i * 4 + 1], src[i * 4 + 2]);
    const rule = spec.rules.find(r => r.test(x, y, h, s, v));
    L[i] = rule ? rule.label : -1;
  }
  // 目は「染めない」のまま仕上げに入れると、②で周りの部位へ寄せられることがある。仕上げのあとで戻す
  const keepSkip = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (L[i] === SKIP) keepSkip[i] = 1;
  const r = refine(src, L, W, H, { ...DEFAULTS, ...(spec.refine || {}) });
  for (let i = 0; i < N; i++) if (keepSkip[i] && r.L[i] >= 0) r.L[i] = SKIP;
  // spec.post: 仕上げのあとに範囲で決め直す所
  for (const p of spec.post || []) {
    for (let i = 0; i < N; i++) {
      if (r.L[i] < 0) continue;
      const x = (i % W) * k, y = Math.floor(i / W) * k;
      if (p.test(x, y)) r.L[i] = p.label(x, y, r.L[i]);
    }
  }
  // 仕上げで部位が決まらなかった画素(線の切れ端・小さな点)は、となりの部位で埋める。染めないのは目と肌だけ
  for (let pass = 0; pass < 40; pass++) {
    const next = new Int8Array(r.L);
    let todo = 0;
    for (let i = 0; i < N; i++) {
      if (r.L[i] !== -1 || keepSkip[i]) continue;
      todo++;
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j >= 0 && j < N && r.L[j] >= 0) { next[i] = r.L[j]; break; }
      }
    }
    r.L.set(next);
    if (!todo) break;
  }
  // 絵の線(spec.lineColor)は、半径3の中で線でない画素がいちばん多い部位へ寄せる(境目の線がとなりの部位に取られないように)
  if (spec.lineColor) {
    const isLine = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (src[i * 4 + 3] < 128) continue;
      const [h, s, v] = hsv(src[i * 4], src[i * 4 + 1], src[i * 4 + 2]);
      if (spec.lineColor(h, s, v)) isLine[i] = 1;
    }
    const next = new Int8Array(r.L), R = 3, cnt = new Int32Array(16);
    for (let i = 0; i < N; i++) {
      if (!isLine[i] || r.L[i] < 0 || keepSkip[i]) continue;
      const x = i % W, y = Math.floor(i / W);
      cnt.fill(0);
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx;
        if (!isLine[j] && r.L[j] >= 0 && !keepSkip[j]) cnt[r.L[j]]++;
      }
      let best = -1, bc = 0;
      for (let k = 0; k < 16; k++) if (cnt[k] > bc) { bc = cnt[k]; best = k; }
      if (best >= 0) next[i] = best;
    }
    r.L.set(next);
  }
  // 小さな孤立した点(spec.minIsland 画素未満のつながり)は、まわりでいちばん多い部位にまとめる
  //   (髪のふちに水色・黄色の点が散っていた。2026-12-19 社長「もっと精度あげて」)
  if (spec.minIsland) {
    const seen = new Uint8Array(N), stack = new Int32Array(N), comp = [];
    for (let s0 = 0; s0 < N; s0++) {
      if (seen[s0] || r.L[s0] < 0 || keepSkip[s0]) continue;
      const lab = r.L[s0];
      let sp = 0; stack[sp++] = s0; seen[s0] = 1; comp.length = 0;
      const around = new Map();
      while (sp) {
        const i = stack[--sp]; comp.push(i);
        const x = i % W;
        for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
          if (j < 0 || j >= N) continue;
          const lj = r.L[j];
          if (lj === lab && !keepSkip[j]) { if (!seen[j]) { seen[j] = 1; stack[sp++] = j; } }
          else if (lj >= 0 && !keepSkip[j]) around.set(lj, (around.get(lj) || 0) + 1);
        }
      }
      if (comp.length >= spec.minIsland || !around.size) continue;
      let best = -1, bc = 0;
      for (const [k, c] of around) if (c > bc) { bc = c; best = k; }
      for (const i of comp) r.L[i] = best;
    }
  }
  // 絵の外周の半透明のふちを、となりの部位で埋める(refine-dye-mask.js の --apply と同じ)
  for (let pass = 0; pass < 3; pass++) {
    const next = new Int8Array(r.L);
    for (let i = 0; i < N; i++) {
      if (r.L[i] !== -2 || src[i * 4 + 3] < 20) continue;
      const x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j >= 0 && j < N && r.L[j] >= 0) { next[i] = r.L[j]; break; }
      }
    }
    r.L.set(next);
  }
  // 染めない所(目と肌)以外に、どの部位にも入らなかった画素が残っていないか数える
  let left = 0;
  for (let i = 0; i < N; i++) if (r.L[i] === -1 && !keepSkip[i] && src[i * 4 + 3] >= 128) left++;
  return { W, H, src, L: r.L, left, stats: r };
}

// 確認用: 部位を色で塗って絵に重ねた絵
function overlay({ W, H, src, L }) {
  const COLORS = [[230, 60, 60], [60, 200, 80], [60, 110, 240], [240, 210, 40], [220, 60, 220], [40, 210, 220], [245, 140, 30]];
  const c = createCanvas(W, H), x = c.getContext('2d'), id = x.createImageData(W, H), d = id.data;
  for (let i = 0; i < W * H; i++) {
    const a = src[i * 4 + 3];
    if (a < 20) { d[i * 4] = 60; d[i * 4 + 1] = 60; d[i * 4 + 2] = 60; d[i * 4 + 3] = 255; continue; }
    const col = L[i] >= 0 ? COLORS[L[i]] : null;
    for (let ch = 0; ch < 3; ch++) d[i * 4 + ch] = col ? Math.round(src[i * 4 + ch] * 0.45 + col[ch] * 0.55) : src[i * 4 + ch];
    d[i * 4 + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  return c;
}

if (require.main === module) (async () => {
  const args = process.argv.slice(2);
  const outDir = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
  let ally = fs.readFileSync(ALLY_IMAGES, 'utf8');
  for (const spec of [AFTER, BEFORE]) {
    const res = await build(spec);
    const png = labelsToMaskCanvas(res.L, res.W, res.H).toBuffer('image/png', { compressionLevel: 9 });
    console.log(`${spec.file}: 寄せた${res.stats.snapped} 残した${res.stats.kept} 部位の無い画素(目と肌を除く) ${res.left}`);
    if (outDir) {
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, spec.mask), png);
      fs.writeFileSync(path.join(outDir, spec.mask.replace(/[.]PNG$/, '-overlay.png')), overlay(res).toBuffer('image/png'));
      continue;
    }
    fs.writeFileSync(path.join(ROOT, 'monster-hero/images/monsters', spec.mask), png);
    const hash = crypto.createHash('sha256').update(png).digest('hex').slice(0, 12);
    const line = `const ${spec.constName} = "images/monsters/${spec.mask}?v=${hash}";`;
    const re = new RegExp(`^const ${spec.constName} = .*$`, 'm');
    if (re.test(ally)) ally = ally.replace(re, line);
    else ally = ally.replace(/^const FLORIEL_ICON = .*$/m, (m0) => `${m0}\n${line}`);
  }
  if (!outDir) { fs.writeFileSync(ALLY_IMAGES, ally); console.log('images-ally.js のキャッシュキーを付け直した'); }
})().catch((e) => { console.error(e); process.exit(1); });

module.exports = { AFTER, BEFORE, build };
