// フロリエルの染色の確認用の止め絵(部位分けの図・5色で染めた見本4配色)を、変身前と変身後の両方で作る(2026-12-19)。
//
//   MH_OPEN_FLAGS=FLORIEL_OPEN node image/make-floriel-dye-sheet.js <出力フォルダ>
//   (公開前は染色の表のフロリエルの行も印の内側なので、MH_OPEN_FLAGS で印を真にして読む。tools/harness.js)
//
// 染めた姿はゲームと同じ処理で作る(getDyeRegionMasks → getRecoloredImage → マスクで切り抜いて重ねる。DyedMonsterImage と同じ)。
// 書き出すもの: 4a-dye-regions.jpg(部位分けの図)/ 4b-dye-samples.jpg(4配色 × 変身後・変身前)
const path = require('path');
const fs = require('fs');
const { loadDyeModule, decodeDataUrl, createCanvas, loadEmbeddedImages } = require('../harness');

const OUT = process.argv[2];
if (!OUT) { console.log('使い方: MH_OPEN_FLAGS=FLORIEL_OPEN node image/make-floriel-dye-sheet.js <出力フォルダ>'); process.exit(1); }
const FONT = '"IPAGothic", "Noto Sans CJK JP", sans-serif';
const FORMS = [
  { key: 'FLORIEL_IMG', label: '変身後(花束)', regions: ['①髪', '②翼と耳', '③長い裾', '④ドレスの表地', '⑤ピンクの花びら', '⑥包み紙', '⑦腰と靴のリボン'] /* ③は袖裏・胸の青い布・短いスカート下のフリルも、④はケープ・袖の白い布・短いスカート、⑤は花冠と花束のピンクの花びら */ },
  { key: 'FLORIEL_BASE_IMG', label: '変身前(小動物)', regions: ['①体の毛', '②耳', '③翼', '④リボン・光の輪・花の輪', '⑤胸と額の金の模様'] },
];
// 見本の配色(色の id@濃さ。①から順)。変身後はアストラの4配色(A 森のいちご・B 夜空のマリーゴールド・C 藤と桜・D 真紅のノエル。カスタム色)、変身前は5部位。予告の見本(make-floriel-dye-preview.js)と同じ
const PALETTES = {
  A: { after: ['custom:24:50:46@95', 'custom:169:34:97@70', 'custom:176:65:46@83', 'custom:160:23:96@73', 'custom:348:81:92@91', 'custom:37:22:100@87', 'custom:345:84:56@94'], before: ['pink_light@90', 'pink@70', 'magenta_light@85', 'magenta@75', 'pink_light@85'] },
  B: { after: ['custom:221:48:44@96', 'custom:203:34:99@74', 'custom:220:79:67@84', 'custom:217:73:53@95', 'custom:31:90:100@94', 'custom:213:23:100@74', 'custom:193:72:98@88'], before: ['sky_light@60', 'purple@75', 'blue_light@80', 'blue@85', 'purple_light@85'] },
  C: { after: ['custom:332:36:98@80', 'custom:281:31:100@55', 'custom:254:51:80@79', 'custom:331:28:100@77', 'custom:265:74:78@92', 'custom:268:29:92@85', 'custom:319:68:65@83'], before: ['lime_light@85', 'green_light@85', 'teal_light@85', 'teal@80', 'yellow_light@85'] },
  D: { after: ['custom:49:13:100@94', 'custom:19:42:98@65', 'custom:349:81:50@80', 'custom:349:80:69@92', 'custom:2:78:93@95', 'custom:37:23:96@86', 'custom:229:46:32@99'], before: ['orange_light@90', 'orange@70', 'yellow_light@85', 'red@80', 'pink_light@90'] },
};
const REGION_COLORS = ['#e63c3c', '#3cc850', '#3c6ef0', '#f0d228', '#dc3cdc', '#28d2dc', '#f58c1e'];

const dyed = async (dye, url, colors) => {
  const src = await decodeDataUrl(url);
  const W = src.width, H = src.height;
  const c = createCanvas(W, H), x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  const masks = await dye.getDyeRegionMasks('Floriel', url);
  for (let i = 0; i < colors.length; i++) {
    if (!colors[i]) continue;
    const { base, alpha } = dye.splitColorAlpha(colors[i]);
    const [re, ma] = await Promise.all([decodeDataUrl(await dye.getRecoloredImage(url, base, 'Floriel', i)), decodeDataUrl(masks[i])]);
    const t = createCanvas(W, H), tx = t.getContext('2d');
    tx.drawImage(re, 0, 0, W, H);
    tx.globalCompositeOperation = 'destination-in';
    tx.drawImage(ma, 0, 0, W, H);
    x.save(); x.globalAlpha = (alpha ?? 100) / 100; x.drawImage(t, 0, 0); x.restore();
  }
  return c;
};
// 部位ごとの色で塗った図(染めない所は元の絵のまま)
const regionMap = async (dye, url) => {
  const src = await decodeDataUrl(url);
  const W = src.width, H = src.height;
  const c = createCanvas(W, H), x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  const masks = await dye.getDyeRegionMasks('Floriel', url);
  for (let i = 0; i < masks.length; i++) {
    if (!masks[i]) continue;
    const ma = await decodeDataUrl(masks[i]);
    const t = createCanvas(W, H), tx = t.getContext('2d');
    tx.fillStyle = REGION_COLORS[i]; tx.fillRect(0, 0, W, H);
    tx.globalCompositeOperation = 'destination-in';
    tx.drawImage(ma, 0, 0, W, H);
    x.save(); x.globalAlpha = 0.72; x.drawImage(t, 0, 0); x.restore();
  }
  return c;
};

(async () => {
  const dye = loadDyeModule();
  const images = loadEmbeddedImages();
  if (!dye.MASU_COLOR_REGION_HUES.Floriel) throw new Error('染色の表にフロリエルが無い(MH_OPEN_FLAGS=FLORIEL_OPEN を付ける)');
  fs.mkdirSync(OUT, { recursive: true });
  const CELL = 360, PAD = 20;
  // 部位分けの図: 左右に元の絵と部位の図、変身後・変身前の2段
  {
    const W = PAD + (CELL + PAD) * 2 + 470, H = PAD + (CELL + 140 + PAD) * FORMS.length;
    const c = createCanvas(W, H), x = c.getContext('2d');
    x.fillStyle = '#262b40'; x.fillRect(0, 0, W, H);
    for (const [r, f] of FORMS.entries()) {
      const y0 = PAD + r * (CELL + 140 + PAD);
      const src = await decodeDataUrl(images[f.key]);
      const map = await regionMap(dye, images[f.key]);
      x.fillStyle = '#fff'; x.font = `bold 28px ${FONT}`; x.fillText(f.label, PAD, y0 + 30);
      x.drawImage(src, PAD, y0 + 50, CELL, CELL);
      x.drawImage(map, PAD * 2 + CELL, y0 + 50, CELL, CELL);
      f.regions.forEach((name, i) => {
        const ly = y0 + 90 + i * 52;
        x.fillStyle = REGION_COLORS[i]; x.fillRect(PAD * 3 + CELL * 2, ly - 24, 32, 32);
        x.fillStyle = '#fff'; x.font = `bold 24px ${FONT}`; x.fillText(name, PAD * 3 + CELL * 2 + 44, ly);
      });
      x.fillStyle = '#ccc'; x.font = `20px ${FONT}`; x.fillText(f.key === 'FLORIEL_IMG' ? '染めない所: 肌・目・金飾り・白い花・葉・手袋・靴下・靴など' : '染めない所: 目', PAD * 3 + CELL * 2, y0 + 90 + f.regions.length * 52);
    }
    fs.writeFileSync(path.join(OUT, '4a-dye-regions.jpg'), c.toBuffer('image/jpeg', { quality: 0.88 }));
  }
  // 見本: 4配色 × 2段
  {
    const keys = Object.keys(PALETTES);
    const W = PAD + (CELL + PAD) * keys.length, H = PAD + (CELL + 50 + PAD) * FORMS.length + 40;
    const c = createCanvas(W, H), x = c.getContext('2d');
    x.fillStyle = '#262b40'; x.fillRect(0, 0, W, H);
    for (const [r, f] of FORMS.entries()) {
      const y0 = PAD + r * (CELL + 50 + PAD);
      for (const [k, key] of keys.entries()) {
        const img = await dyed(dye, images[f.key], PALETTES[key][f.key === 'FLORIEL_IMG' ? 'after' : 'before']);
        const x0 = PAD + k * (CELL + PAD);
        x.fillStyle = '#39405e'; x.fillRect(x0, y0 + 40, CELL, CELL);
        x.drawImage(img, x0, y0 + 40, CELL, CELL);
        x.fillStyle = '#fff'; x.font = `bold 26px ${FONT}`; x.fillText(`${key}  ${f.label}`, x0, y0 + 30);
      }
    }
    x.fillStyle = '#ccc'; x.font = `20px ${FONT}`;
    x.fillText('A 森のいちご / B 夜空のマリーゴールド / C 藤と桜 / D 真紅のノエル(変身後はアストラの配色・変身前は①〜⑤。ゲームと同じ処理)', PAD, H - 18);
    fs.writeFileSync(path.join(OUT, '4b-dye-samples.jpg'), c.toBuffer('image/jpeg', { quality: 0.88 }));
  }
  console.log(`書き出しました: ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });
