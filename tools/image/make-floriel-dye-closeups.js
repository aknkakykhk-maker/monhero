// フロリエルの変身後の染色の「部位分け」を確かめる絵を作る(2026-12-19 社長「部位ずれしてる。ちゃんとアップにしてしっかり部位ワケして」)。
//
//   MH_OPEN_FLAGS=FLORIEL_OPEN node image/make-floriel-dye-closeups.js <出力フォルダ>
//
// 書き出すもの(どれも幅390の列1本ぶん。左右に並べるのは compose の役目):
//   full.png      … 元の全身 / 部位ごとに1色ずつ染めた全身(ゲームと同じ処理)/ 部位の色地図(塗りつぶし)
//   zoom-<名>.png … 大事な境目の拡大(元・染めた絵・色地図を縦に並べる)
// 染めた姿はゲームと同じ処理で作る(getDyeRegionMasks → getRecoloredImage → マスクで切り抜いて重ねる。DyedMonsterImage と同じ)。
// 使う絵とマスクは今の配信の物(images-ally.js の FLORIEL_IMG・FLORIEL_DYE_MASK)。案ごとに撮って並べる(並べるのは make-floriel-dye-compare.js)
const path = require('path');
const fs = require('fs');
const { loadDyeModule, decodeDataUrl, createCanvas, loadEmbeddedImages } = require('../harness');

const OUT = process.argv[2];
if (!OUT) { console.log('使い方: MH_OPEN_FLAGS=FLORIEL_OPEN node image/make-floriel-dye-closeups.js <出力フォルダ>'); process.exit(1); }
const FONT = '"IPAGothic", "Noto Sans CJK JP", sans-serif';
// 7部位を全部違う目立つ色に(色の札@濃さ)
const COLORS = ['red@100', 'green@100', 'blue@100', 'yellow@100', 'magenta@100', 'cyan@100', 'orange@100'];
const FLAT = ['#e63c3c', '#28c850', '#3c6ef0', '#f0d228', '#dc3cdc', '#28d2dc', '#f58c1e'];
// 大事な境目(1024の絵の画素で [x, y, 幅, 高さ])
const ZOOMS = [
  ['hair-skirt', '髪とスカートの金縁(左)', [318, 640, 130, 150]],
  ['top-skirt', '服とスカート・リボン', [420, 600, 190, 120]],
  ['skirt-train', 'スカートと裾・靴下', [440, 740, 200, 130]],
  ['face-hair', '顔のふちと髪・翼', [380, 300, 160, 190]],
  ['sleeve', '袖と髪・翼(左)', [340, 500, 110, 110]],
  ['shoes', '靴と靴下・裾', [420, 880, 190, 140]],
  ['bouquet', '花束(花と葉・包み紙)', [440, 500, 150, 120]],
  ['train', '裾(右)', [560, 760, 170, 220]],
];
// もう一段大きい拡大(境目の画素が見える大きさ)
const ZOOMS_BIG = [
  ['hair-skirt', '髪とスカートの金縁(左・大)', [340, 680, 64, 64]],
  ['belt', '服とスカートの境・金のベルト(大)', [462, 628, 80, 56]],
  ['ribbon', 'リボンとスカート(大)', [540, 660, 70, 60]],
  ['bangs', '前髪と額(大)', [450, 336, 80, 44]],
  ['frill-train', 'フリルと裾(右・大)', [596, 744, 72, 52]],
  ['sleeve', '袖と髪(左・大)', [356, 524, 64, 56]],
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
  // 染めた全身
  const dyed = createCanvas(W, H), dx = dyed.getContext('2d');
  dx.drawImage(src, 0, 0);
  for (let i = 0; i < COLORS.length; i++) {
    if (!maskImgs[i]) continue;
    const { base, alpha } = dye.splitColorAlpha(COLORS[i]);
    const re = await decodeDataUrl(await dye.getRecoloredImage(url, base, 'Floriel', i));
    const t = createCanvas(W, H), tx = t.getContext('2d');
    tx.drawImage(re, 0, 0, W, H);
    tx.globalCompositeOperation = 'destination-in';
    tx.drawImage(maskImgs[i], 0, 0, W, H);
    dx.save(); dx.globalAlpha = (alpha ?? 100) / 100; dx.drawImage(t, 0, 0); dx.restore();
  }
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
  const COL = 390;
  // 全身: 元 / 染めた / 色地図 を縦に
  {
    const cell = COL, lab = 26;
    const c = createCanvas(COL, (cell + lab) * 3), x = c.getContext('2d');
    x.fillStyle = '#262b40'; x.fillRect(0, 0, c.width, c.height);
    [['元の全身', src], ['部位ごとに1色ずつ染めた全身', dyed], ['部位の色地図', map]].forEach(([t, im], k) => {
      const y0 = k * (cell + lab);
      x.fillStyle = '#fff'; x.font = `bold 16px ${FONT}`; x.fillText(t, 8, y0 + 19);
      x.fillStyle = '#39405e'; x.fillRect(0, y0 + lab, cell, cell);
      x.drawImage(im, 0, y0 + lab, cell, cell);
    });
    fs.writeFileSync(path.join(OUT, 'full.png'), c.toBuffer('image/png'));
  }
  // 拡大: 元 / 染めた / 色地図 を縦に(幅390)
  for (const [key, title, [zx, zy, zw, zh], big] of [...ZOOMS, ...ZOOMS_BIG.map((z) => [...z, true])]) {
    const k = W / 1024, sx = zx * k, sy = zy * k, sw = zw * k, sh = zh * k;
    const ch = Math.round(COL * zh / zw), lab = 24;
    const c = createCanvas(COL, 30 + (ch + lab) * 3), x = c.getContext('2d');
    x.fillStyle = '#262b40'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#ffe08a'; x.font = `bold 17px ${FONT}`; x.fillText(title, 8, 21);
    [['元', src], ['染めた', dyed], ['色地図', map]].forEach(([t, im], n) => {
      const y0 = 30 + n * (ch + lab);
      x.fillStyle = '#fff'; x.font = `bold 14px ${FONT}`; x.fillText(t, 8, y0 + 17);
      x.fillStyle = '#39405e'; x.fillRect(0, y0 + lab, COL, ch);
      // 元と染めた絵はなめらかに引き伸ばす(画面で大きく出したときと同じ)。色地図は画素のまま(境目の位置が分かるように)
      x.imageSmoothingEnabled = im !== map;
      x.drawImage(im, sx, sy, sw, sh, 0, y0 + lab, COL, ch);
    });
    fs.writeFileSync(path.join(OUT, `${big ? 'big' : 'zoom'}-${key}.png`), c.toBuffer('image/png'));
  }
  console.log(`書き出しました: ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });

module.exports = { ZOOMS, ZOOMS_BIG };
