// フロリエルの変身後の染色の塗り分けを、原寸の4倍の拡大で確かめる写真を撮る(2026-12-19 社長「ちゃんとアップにしてしっかり部位ワケして」「もっと精度上げて」)。
//
//   MH_OPEN_FLAGS=FLORIEL_OPEN node image/shoot-floriel-dye-zooms.js <出力フォルダ> [--singles]
//
// 書き出すもの(どれも幅384の列1本ぶん。案どうしを横に並べるのは make-floriel-dye-compare4.js):
//   full.png     … 元の全身 / 7部位を1色ずつ染めた全身 / 部位の色地図
//   z-<名>.png   … 境目の拡大(元・染めた・色地図を縦に)。どれも原寸のちょうど4倍・画素のまま(なめらかにしない。段や点がそのまま見える)
//   singles.png  … --singles のとき。1部位だけを染めた全身を7枚(ほかの部位へ色が出ていないかを見る)
// 染めた姿はゲームと同じ処理(getDyeRegionMasks → getRecoloredImage → マスクで切り抜いて重ねる。DyedMonsterImage と同じ)。
// 使う絵とマスクは、いま手元にある配信の物(images-ally.js の FLORIEL_IMG と、その絵のマスク)
const path = require('path');
const fs = require('fs');
const { loadDyeModule, decodeDataUrl, createCanvas, loadEmbeddedImages } = require('../harness');

const args = process.argv.slice(2);
const OUT = args.find((a) => !a.startsWith('--'));
if (!OUT) { console.log('使い方: MH_OPEN_FLAGS=FLORIEL_OPEN node image/shoot-floriel-dye-zooms.js <出力フォルダ> [--singles]'); process.exit(1); }
const FONT = '"IPAGothic", "Noto Sans CJK JP", sans-serif';
// 7部位を全部違う目立つ色に(色の札@濃さ)
const COLORS = ['red@100', 'green@100', 'blue@100', 'yellow@100', 'magenta@100', 'cyan@100', 'orange@100'];
const FLAT = ['#e63c3c', '#28c850', '#3c6ef0', '#f0d228', '#dc3cdc', '#28d2dc', '#f58c1e'];
const SCALE = 4, COL = 96 * SCALE;
// 境目(1024の絵の画素で [x, y, 幅96, 高さ])
const ZOOMS = [
  ['pom', '毛玉・うさ耳と髪', [392, 236, 96, 84]],
  ['bangs', '前髪と額・目', [440, 330, 96, 72]],
  ['cheek', '顔のふちと髪・髪のすき間の翼(左)', [388, 388, 96, 88]],
  ['sleeve', '袖・腕の肌と髪・翼(左)', [392, 512, 96, 84]],
  ['arm-r', '翼と腕・袖(右)', [548, 512, 96, 84]],
  ['bouquet-l', '花束の左(花・葉・包み紙・手袋)', [448, 522, 96, 92]],
  ['bouquet-r', '花束の右(花・葉・包み紙・金の帯)', [500, 522, 96, 92]],
  ['belt', '手袋と腰・スカートの境', [464, 610, 96, 64]],
  ['ribbon', 'リボンと手袋・スカート', [520, 626, 96, 72]],
  ['hair-skirt', '髪とスカートの金縁(左)', [330, 672, 96, 80]],
  ['frill-train', 'フリルの裏と裾・リボンの先(右)', [560, 736, 96, 64]],
  ['garter', 'フリルと太もも・ガーター・裾', [440, 752, 96, 80]],
  ['hem', '裾の金のふちと髪の先(左)', [330, 740, 96, 72]],
  ['shoes', '靴と靴下・裾', [432, 908, 96, 104]],
];

(async () => {
  const dye = loadDyeModule();
  const images = loadEmbeddedImages();
  if (!dye.MASU_COLOR_REGION_HUES.Floriel) throw new Error('染色の表にフロリエルが無い(MH_OPEN_FLAGS=FLORIEL_OPEN を付ける)');
  fs.mkdirSync(OUT, { recursive: true });
  const url = images.FLORIEL_IMG;
  const src = await decodeDataUrl(url);
  const W = src.width, H = src.height;
  const masks = await dye.getDyeRegionMasks('Floriel', url);
  const maskImgs = await Promise.all(masks.map((m) => (m ? decodeDataUrl(m) : null)));
  const layers = [];
  for (let i = 0; i < COLORS.length; i++) {
    if (!maskImgs[i]) { layers.push(null); continue; }
    const { base, alpha } = dye.splitColorAlpha(COLORS[i]);
    const re = await decodeDataUrl(await dye.getRecoloredImage(url, base, 'Floriel', i));
    const t = createCanvas(W, H), tx = t.getContext('2d');
    tx.drawImage(re, 0, 0, W, H);
    tx.globalCompositeOperation = 'destination-in';
    tx.drawImage(maskImgs[i], 0, 0, W, H);
    layers.push({ canvas: t, alpha: (alpha ?? 100) / 100 });
  }
  // 染めた全身(which = 染める部位の番号の一覧)
  const dyedOf = (which) => {
    const c = createCanvas(W, H), x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    for (const i of which) { if (!layers[i]) continue; x.save(); x.globalAlpha = layers[i].alpha; x.drawImage(layers[i].canvas, 0, 0); x.restore(); }
    return c;
  };
  const dyed = dyedOf(COLORS.map((_, i) => i));
  // 色地図(部位ごとの塗りつぶし。どの部位にも入らない所は灰色の元の絵)
  const map = createCanvas(W, H), mx = map.getContext('2d');
  mx.drawImage(src, 0, 0);
  const id = mx.getImageData(0, 0, W, H), d = id.data;
  for (let p = 0; p < W * H; p++) { const g = (d[p * 4] + d[p * 4 + 1] + d[p * 4 + 2]) / 3; d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = g * 0.55; }
  mx.putImageData(id, 0, 0);
  for (let i = 0; i < maskImgs.length; i++) {
    if (!maskImgs[i]) continue;
    const t = createCanvas(W, H), tx = t.getContext('2d');
    tx.fillStyle = FLAT[i]; tx.fillRect(0, 0, W, H);
    tx.globalCompositeOperation = 'destination-in';
    tx.drawImage(maskImgs[i], 0, 0, W, H);
    mx.drawImage(t, 0, 0);
  }
  const BG = '#262b40', CELL = '#39405e';
  // 全身
  {
    const lab = 26, c = createCanvas(COL, (COL + lab) * 3), x = c.getContext('2d');
    x.fillStyle = BG; x.fillRect(0, 0, c.width, c.height);
    [['元の全身', src], ['7部位を1色ずつ染めた全身', dyed], ['部位の色地図', map]].forEach(([t, im], k) => {
      const y0 = k * (COL + lab);
      x.fillStyle = '#fff'; x.font = `bold 16px ${FONT}`; x.fillText(t, 8, y0 + 19);
      x.fillStyle = CELL; x.fillRect(0, y0 + lab, COL, COL);
      x.drawImage(im, 0, y0 + lab, COL, COL);
    });
    fs.writeFileSync(path.join(OUT, 'full.png'), c.toBuffer('image/png'));
  }
  // 拡大(原寸の4倍・画素のまま)
  for (const [key, title, [zx, zy, zw, zh]] of ZOOMS) {
    const k = W / 1024, ch = zh * SCALE, lab = 22;
    const c = createCanvas(COL, 28 + (ch + lab) * 3), x = c.getContext('2d');
    x.fillStyle = BG; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#ffe08a'; x.font = `bold 15px ${FONT}`; x.fillText(`${title} ×4`, 8, 20);
    [['元', src], ['染めた', dyed], ['色地図', map]].forEach(([t, im], n) => {
      const y0 = 28 + n * (ch + lab);
      x.fillStyle = '#fff'; x.font = `bold 13px ${FONT}`; x.fillText(t, 8, y0 + 16);
      x.fillStyle = CELL; x.fillRect(0, y0 + lab, COL, ch);
      x.imageSmoothingEnabled = false;
      x.drawImage(im, zx * k, zy * k, zw * k, zh * k, 0, y0 + lab, COL, ch);
    });
    fs.writeFileSync(path.join(OUT, `z-${key}.png`), c.toBuffer('image/png'));
  }
  // 1部位だけ染めた全身(4列×2段。最後の1枠は元の絵)
  if (args.includes('--singles')) {
    const names = (() => { try { return require('./floriel-after-parts').PART_NAMES; } catch (_) { return COLORS.map((_, i) => `部位${i + 1}`); } })();
    const cell = 384, lab = 26, cols = 4, rows = 2;
    const c = createCanvas(cell * cols, (cell + lab) * rows), x = c.getContext('2d');
    x.fillStyle = BG; x.fillRect(0, 0, c.width, c.height);
    for (let n = 0; n < 8; n++) {
      const x0 = (n % cols) * cell, y0 = Math.floor(n / cols) * (cell + lab);
      x.fillStyle = '#fff'; x.font = `bold 15px ${FONT}`;
      x.fillText(n < 7 ? `${names[n]} だけ` : '元の絵', x0 + 8, y0 + 19);
      x.fillStyle = CELL; x.fillRect(x0 + 1, y0 + lab, cell - 2, cell);
      x.drawImage(n < 7 ? dyedOf([n]) : src, x0, y0 + lab, cell, cell);
    }
    fs.writeFileSync(path.join(OUT, 'singles.png'), c.toBuffer('image/png'));
  }
  fs.writeFileSync(path.join(OUT, 'order.json'), JSON.stringify(['full', ...ZOOMS.map((z) => `z-${z[0]}`)]));
  console.log(`書き出しました: ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });
