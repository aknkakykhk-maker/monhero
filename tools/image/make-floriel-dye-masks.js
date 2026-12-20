// フロリエルの染色マスクを、変身前(小動物)と変身後(花束)の2枚の絵それぞれに作る(2026-12-19)。
//
//   node image/make-floriel-dye-masks.js            … 変身前のマスクを作って配信フォルダへ書き、images-ally.js のキャッシュキーを付け直す
//   node image/make-floriel-dye-masks.js --after    … 変身後(花束)のマスクも書く。今の変身後はアストラのマスク(2026-12-19 社長の決め・
//                                                     境目の配分を α に書いてある)なので、この道具で上書きしない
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
// 変身前は原寸の曲線と画素から境目の割合を求め、αに書き込む。
// 【変身後の旧案の作り方】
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
const SKIP = -1;

// 変身後(floriel.png)
const AFTER_EYES = [[469, 386, 34, 33], [553, 386, 34, 33]];
const AFTER_FACE = [[428, 362], [596, 362], [612, 420], [585, 452], [545, 470], [480, 470], [440, 452], [412, 420]];
const AFTER_BOUQUET = [511, 548, 54, 34];
// スカート(白と金の上の段・金の模様の下の段・水色のフリル)。腰から水色のフリルの下のふちまで。境目は②の仕上げで絵の線へ寄る
const AFTER_SKIRT = [[330, 700], [334, 740], [345, 762], [380, 776], [430, 782], [470, 786], [520, 790], [560, 786], [600, 780], [650, 772], [688, 758], [694, 700], [664, 672], [610, 652], [560, 642], [500, 642], [440, 648], [380, 664]];
const inSkirt = (x, y) => inPoly(x, y, AFTER_SKIRT);
// 靴下とガーター(白・金)。脚の間に見える裾(青)は色で外す
const inStocking = (x, y) => x > 438 && x < 588 && y > 776 && y < 962;
const isGold = (h, s) => h >= 36 && h <= 58 && s > 0.45;
const AFTER = {
  file: 'floriel.png', mask: 'floriel-dye-mask.PNG', constName: 'FLORIEL_DYE_MASK',
  rules: [
    { label: SKIP, why: '目', test: (x, y) => AFTER_EYES.some(e => inEllipse(x, y, e)) },
    { label: 4, why: '花束(花・葉・つぼみ)', test: (x, y) => inEllipse(x, y, AFTER_BOUQUET) },
    { label: 2, why: '頭の上の光の輪と花の飾り', test: (x, y) => y < 150 && x > 320 && x < 705 },
    // 顔の中: 頬の金の星は飾り(③)、ほかは肌(染めない)
    { label: 2, why: '頬の金の星', test: (x, y, h, s) => x > 532 && x < 572 && y > 404 && y < 450 && h >= 38 && h <= 60 && s > 0.4 },
    { label: SKIP, why: '顔の肌', test: (x, y, h, s) => inPoly(x, y, AFTER_FACE) && !(h >= 33 && h <= 64 && s >= 0.08) && !(h >= 170 && h <= 345 && s > 0.08) },
    { label: SKIP, why: '首と太ももの肌', test: (x, y, h, s, v) => ((y > 440 && y < 478 && x > 470 && x < 555) || (y > 770 && y < 815 && x > 455 && x < 580)) && (h <= 32 || h >= 340) && s < 0.4 && v > 0.75 },
    // 耳(うさ耳・付け根の白い毛玉と羽飾り)。頭の上で、髪の色でない所
    { label: 2, why: 'うさ耳', test: (x, y, h, s) => y < 315 && x > 385 && x < 640 && !(h >= 30 && h <= 62 && s >= 0.12) },
    // 前の紺のリボン(花束の下から右下へ垂れる)と靴・靴の上のリボンは⑦(裾と同じ組)
    { label: 6, why: '前の紺のリボン', test: (x, y, h, s, v) => y > 612 && y < 772 && x > 492 && x < 655 && h >= 205 && h <= 258 && s > 0.3 && v < 0.62 },
    { label: 6, why: '靴と靴の上のリボン', test: (x, y, h, s, v) => y > 905 && x > 420 && x < 602 && !(s < 0.15 && v > 0.8) && !(isGold(h, s) && y < 925) },
    // 金のふち・模様は、その服の部位へ(上半身④・スカート⑥・靴下のガーター⑥・裾のふち⑦)
    { label: 5, why: '靴下とガーター', test: (x, y, h, s, v) => inStocking(x, y) && ((s < 0.2 && v > 0.72) || isGold(h, s)) },
    { label: 5, why: 'スカートの金のふち・模様', test: (x, y, h, s) => isGold(h, s) && inSkirt(x, y) },
    { label: 6, why: '裾の金のふち', test: (x, y, h, s) => isGold(h, s) && y > 760 },
    { label: 3, why: '服の金のふち', test: (x, y, h, s) => isGold(h, s) && ((x > 400 && x < 625 && y > 440) || y > 700) },
    { label: 0, why: '髪', test: (x, y, h, s, v) => h >= 28 && h <= 64 && (s >= 0.1 || (y < 480 && s >= 0.06)) && v > 0.4 && y < 760 },
    { label: 1, why: '翼', test: (x, y) => y < 705 && (x < 400 || x > 624) },
    { label: 1, why: '顔と髪のすき間に見える翼', test: (x, y, h, s) => y < 500 && h >= 170 && h <= 345 && s > 0.08 },
    { label: 5, why: 'スカート(白・水色のフリル)', test: (x, y) => inSkirt(x, y) },
    { label: 6, why: '裾(青い長い裾)', test: (x, y) => y > 745 },
    { label: 3, why: '服(上半身・袖・手袋)', test: () => true },
  ],
  // 仕上げのあと、②の寄せ直しで取り違えやすい所を範囲で決め直す
  post: [],
};

// 変身前。下絵の線の中央を原寸でたどる。左右で頬の毛・耳の傾き・翼の付け根が違う。
const BEFORE = { file: 'floriel-base.png', mask: 'floriel-base-dye-mask.PNG', constName: 'FLORIEL_BASE_DYE_MASK' };

function beforeLayers(W, H) {
  if (W !== 1024 || H !== 1024) throw new Error('フロリエル変身前の原画サイズが変わりました。輪郭を確認してください');
  // 作業用の黒地に奥から描く。RGB の各チャンネルが耳・翼・飾りの面積、残りが毛。
  const ctx = createCanvas(W, H).getContext('2d');
  ctx.fillRect(0, 0, W, H);
  const trace = (color, x, y, ...segments) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (const p of segments) {
      if (p.length === 2) ctx.lineTo(...p);
      else ctx.bezierCurveTo(...p);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  // 翼。首の下から前足を回り込み、耳の外の羽先まで。
  trace('#0f0', 0, 530, [299, 530], [335, 546], [372, 562], [383, 564], [402, 569],
    [353, 597, 319, 641, 295, 684], [285, 704, 278, 725, 279, 740],
    [270, 753], [262, 785], [140, 853], [0, 853]);
  trace('#0f0', W, 530, [719, 530], [684, 546], [648, 562], [636, 564], [618, 569],
    [667, 599, 699, 641, 722, 684], [732, 705, 737, 725, 737, 739],
    [745, 751], [756, 790], [885, 850], [W, 850]);

  // 耳。内側はリボンの下から頬の毛の先を経て翼の上へ。
  trace('#f00', 221, 250, [418, 250], [361, 349],
    [339, 378, 325, 412, 325, 449], [309, 442, 290, 424, 290, 454],
    [290, 470, 300, 484, 313, 490], [295, 490, 294, 499, 305, 512],
    [306, 520], [294, 546], [287, 550],
    [260, 617, 242, 679, 233, 741], [230, 764], [239, 772], [250, 819],
    [272, 980], [41, 980], [77, 838], [86, 815], [103, 738, 124, 641, 146, 569],
    [111, 549], [97, 334]);
  trace('#f00', 803, 250, [605, 250], [659, 349],
    [682, 378, 695, 413, 695, 449], [711, 442, 730, 424, 730, 454],
    [730, 470, 720, 484, 706, 490], [723, 490, 725, 499, 712, 512],
    [710, 518], [723, 546], [729, 550],
    [755, 615, 771, 676, 780, 741], [783, 766], [773, 774], [762, 825],
    [753, 980], [983, 980], [945, 838], [936, 814], [918, 740, 888, 631, 870, 566],
    [911, 544], [930, 334]);

  // 花の輪・光の輪・リボン。前髪は結び目のすぐ下まで見える。
  trace('#00f', 330, 0, [687, 0], [687, 249], [669, 264], [656, 270],
    [652, 280, 646, 290, 636, 295], [655, 306, 678, 327, 688, 348],
    [676, 350, 661, 349, 648, 348], [645, 360, 636, 373, 628, 381],
    [611, 350, 589, 327, 572, 312], [565, 297, 550, 287, 528, 284],
    [495, 284], [472, 287, 456, 296, 445, 315],
    [425, 335, 406, 358, 394, 382], [385, 374, 377, 361, 373, 348],
    [359, 349, 344, 350, 333, 348], [344, 327, 366, 306, 388, 295],
    [378, 287, 372, 279, 368, 269], [356, 260], [330, 249]);
  return ctx.getImageData(0, 0, W, H).data;
}

// 正は額・胸の金模様の割合、負は染めない瞳・まつ毛の割合。残りは体の毛。
function faceShares(x, y, r, b) {
  if ((x >= 480 && x <= 542 && y >= 380 && y <= 436) ||
      (x >= 412 && x <= 607 && y >= 668 && y <= 825)) {
    // 毛から金へ変わる縁の赤と青の差。模様の細い隙間も残す。
    return Math.max(0, Math.min(1, (r - b - 32) / 152));
  }
  if (y < 410 || y > 498) return 0;
  const dx = Math.abs(x - 511) - 77;
  if (dx < -44 || dx > 51) return 0;
  // 瞳の内側は星・白いハイライトも含めて保護。外周だけ線画の濃さを読む。
  if (dx * dx + (y - 455) ** 2 < 39 ** 2) return -1;
  return -Math.max(0, Math.min(1, (235 - r) / (y < 478 ? 127 : 145)));
}

// 15-dye-and-art.jsx の _weightedExactMaskShares と同じ 1/32 単位で境界を記録。
// 外周の透明度はゲームが元絵から掛けるので、ここでは部位の割合だけを書く。
function buildBefore(src, W, H) {
  const layers = beforeLayers(W, H);
  const L = new Int8Array(W * H).fill(-2);
  const alpha = new Uint8Array(L.length);
  let blended = 0;
  for (let i = 0; i < L.length; i++) {
    const o = i * 4;
    if (src[o + 3] < 20) continue;
    const detail = faceShares(i % W, Math.floor(i / W), src[o], src[o + 2]);
    if (detail < 0) {
      const w = Math.round((1 + detail) * 32);
      L[i] = w ? 0 : SKIP;
      alpha[i] = w === 32 ? 255 : w ? 64 + w : 0;
      continue;
    }
    // 線の太さより狭い範囲で面積を平均。三部位の交点では大きい二つを残す。
    const shares = [1 - detail, 0, 0, 0, detail];
    for (let k = 1; k <= 3; k++) {
      const p = o + k - 1, row = W * 4;
      const f = (4 * layers[p] + layers[p - 4] + layers[p + 4] + layers[p - row] + layers[p + row]) / (8 * 255);
      shares[k] = f;
      shares[0] -= f;
    }
    let main = 0, sub = 1;
    for (let k = 1; k < shares.length; k++) {
      if (shares[k] > shares[main]) { sub = main; main = k; }
      else if (shares[k] > shares[sub]) sub = k;
    }
    const w = Math.round(32 * shares[sub] / (shares[main] + shares[sub]));
    L[i] = main;
    alpha[i] = w ? 255 - sub * 16 - w : 255;
    if (w) blended++;
  }
  return { W, H, src, L, alpha, blended };
}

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
  if (spec === BEFORE) return buildBefore(src, W, H);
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
  for (const spec of (args.includes('--after') || outDir ? [AFTER, BEFORE] : [BEFORE])) {
    const res = await build(spec);
    const png = labelsToMaskCanvas(res.L, res.W, res.H, res.alpha).toBuffer('image/png', { compressionLevel: 9 });
    if (res.alpha) console.log(`${spec.file}: 部位間の混色 ${res.blended}画素`);
    else console.log(`${spec.file}: 寄せた${res.stats.snapped} 残した${res.stats.kept} 部位の無い画素(目と肌を除く) ${res.left}`);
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
