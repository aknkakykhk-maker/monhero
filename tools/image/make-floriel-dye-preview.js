// 新モンスター「フロリエル」の実装予告に付ける「染色イメージ」の画像を作る(2026-12-19)。
//
//   MH_OPEN_FLAGS=FLORIEL_OPEN node image/make-floriel-dye-preview.js <太字フォントのパス>
//   (公開前は染色の表のフロリエルの行も印の内側なので、MH_OPEN_FLAGS で印を真にして読む。tools/harness.js)
//
// キュービ・オリヒメの染色イメージ(make-kyubi-orihime-dye-preview.js)を写して、1体と色・背景だけ差し替えた。
// 染めた姿は**ゲームと同じ処理で作る**(getDyeRegionMasks で部位マスクを作り、getRecoloredImage で
// 色を置き換えた絵をマスクで切り抜いて元絵へ重ねる。DyedMonsterImage と同じ重ね方)。手で塗らない。
// 部位(変身後の花束の絵・7部位・アストラ新案): ①髪 ②翼と耳 ③長い裾 ④ドレスの表地 ⑤花冠と花束のピンクの花びら ⑥包み紙 ⑦腰と靴のリボン
// 遊ぶ人が染色の画面でそのまま選べるよう、カスタムではなく色の札と濃さだけで染める。
// フロリエルは公開の印(FLORIEL_OPEN)が false の間 ALL_PLAYER_MONSTERS に居ないので、絵は FLORIEL_IMG を直に読む。
//
// 書き出すのは monster-hero/images/events/floriel-dye-preview.jpg(1000x幅・JPEG quality 80・mozjpeg)。
// 案を並べて選んでもらうとき: CANDIDATES=1 OUT_DIR=<フォルダ> を付けると、DYE_CANDIDATES の全部を Floriel-<案>.jpg で書く
// フォントは M PLUS Rounded 1c ExtraBold(リポジトリには入れない)。
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');
const { registerFont } = require('canvas');
const { loadDyeModule, decodeDataUrl, createCanvas, loadEmbeddedImages } = require('../harness');

const ROOT = path.resolve(__dirname, '..', '..');
const FONT = process.argv[2];
if (!FONT || !fs.existsSync(FONT)) { console.log('使い方: node image/make-floriel-dye-preview.js <太字フォントのパス>'); process.exit(1); }
registerFont(FONT, { family: 'MPR' });

// 配色の案(A〜D)。アストラ新案の4配色(カスタム色)。選ばれた案を CHOSEN に書く
const DYE_CANDIDATES = {
  Floriel: {
    A: { style: '森のいちご', colors: ['custom:24:50:46@95', 'custom:169:34:97@70', 'custom:176:65:46@83', 'custom:160:23:96@73', 'custom:348:81:92@91', 'custom:37:22:100@87', 'custom:345:84:56@94'], bg: ['#0c2a22', '#3f8f76', '#e4f7ee'], accent: '#e0fff2', dots: ['rgba(210,255,235,.6)', 'rgba(255,255,255,.5)', 'rgba(255,120,150,.35)'] },
    B: { style: '夜空のマリーゴールド', colors: ['custom:221:48:44@96', 'custom:203:34:99@74', 'custom:220:79:67@84', 'custom:217:73:53@95', 'custom:31:90:100@94', 'custom:213:23:100@74', 'custom:193:72:98@88'], bg: ['#05081e', '#1e3a8a', '#d8e4f8'], accent: '#e4ecff', dots: ['rgba(230,240,255,.65)', 'rgba(255,170,60,.45)', 'rgba(160,200,255,.4)'] },
    C: { style: '藤と桜', colors: ['custom:332:36:98@80', 'custom:281:31:100@55', 'custom:254:51:80@79', 'custom:331:28:100@77', 'custom:265:74:78@92', 'custom:268:29:92@85', 'custom:319:68:65@83'], bg: ['#1e1030', '#8a5cc0', '#f4e6ff'], accent: '#f6eaff', dots: ['rgba(255,220,240,.6)', 'rgba(200,170,255,.5)', 'rgba(255,255,255,.5)'] },
    D: { style: '真紅のノエル', colors: ['custom:49:13:100@94', 'custom:19:42:98@65', 'custom:349:81:50@80', 'custom:349:80:69@92', 'custom:2:78:93@95', 'custom:37:23:96@86', 'custom:229:46:32@99'], bg: ['#2a0610', '#a8203a', '#ffe8dc'], accent: '#ffe6e0', dots: ['rgba(255,210,200,.6)', 'rgba(255,90,90,.4)', 'rgba(255,255,255,.5)'] },
  },
};
// 予告に載せる配色(社長が選ぶまでは仮で A)
const CHOSEN = { Floriel: 'A' };
const NAMES = { Floriel: 'フロリエル' };
// 部位の名前。染色イメージの下の表に、この順で ①〜③ を並べる
const REGION_NAMES = {
  Floriel: ['①髪', '②翼と耳', '③長い裾', '④ドレスの表地', '⑤ピンクの花びら', '⑥包み紙', '⑦腰と靴のリボン'] /* ③は袖裏・胸の青い布・短いスカート下のフリルも、④はケープ・袖の白い布・短いスカート、⑤は花冠と花束のピンクの花びら */,
};
// 染色イメージの下に「どの色の札・どの濃さで染めたか」の表を描く(2026-10-27 社長「どの色と透明度とかわかるようにして」)。
// 値は手で書かず、染めるのに使った colors から出す。色の札の名前と見本の色はゲームの MASU_COLOR_LABELS・MASU_COLOR_SWATCH を
// そのまま読むので、染色の画面の呼び方と同じになる。スマホの更新履歴(幅340pxほど)でも読めるよう、字は大きめにする
const TABLE_HEAD = 190, TABLE_ROW = 136, TABLE_FOOT = 70;
const hsvHex = (h, s, v) => { const f = (n) => { const k = (n + h / 60) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); }; return '#' + [f(5), f(3), f(1)].map((n) => n.toString(16).padStart(2, '0')).join(''); };
// 色1つぶんの表の中身。2体とも同じ形にする(2026-10-27 社長「透明度どっち？ %が2つあるし。オリヒメにはないし」)。
//   色の列: 色の名前(カスタムなら「カスタム」)と、染色の画面のカスタムの色選びで「−」「＋」で合わせる数字(色相・彩度・明るさ。%は付けない)
//   濃さの列: 濃さ(透明度)だけ%を付ける。100%=透けない
// 名前の付いた色の数字は、カスタムで入れるとほぼ同じ色になる値にする。ゲームはカスタムの明るさ v を
// 下へ0.32・上へ0.24の幅にして染める(_resolveColorTarget)ので、色の札の幅の下の端(vMin)から v = vMin + 0.32 と逆に求める
const describeColor = (dye, colorId) => {
  if (!colorId) return { swatch: null, name: '元の色のまま', nums: '', alpha: null };
  const { base, alpha } = dye.splitColorAlpha(colorId);
  const m = /^custom:(\d+):(\d+):(\d+)$/.exec(base);
  if (m) return { swatch: hsvHex(+m[1], +m[2] / 100, +m[3] / 100), name: 'カスタム', nums: `色相${m[1]}・彩度${m[2]}・明るさ${m[3]}`, alpha };
  const t = dye.MASU_COLOR_TARGET[base];
  const nums = t ? `色相${Math.round(t.h)}・彩度${Math.round(t.s * 100)}・明るさ${Math.min(100, Math.round((t.vMin + 0.32) * 100))}` : '';
  return { swatch: dye.MASU_COLOR_SWATCH[base] || '#888888', name: dye.MASU_COLOR_LABELS[base] || base, nums, alpha };
};
// 行の高さ。変身前(5部位)も絵の大きさを変身後(7部位)とそろえるため、表の高さが同じになるよう行を高くする
const rowHeightOf = (p) => p.rowH || TABLE_ROW;
const regionNamesOf = (p) => REGION_NAMES[p.regionKey || p.baseId] || [];
const tableHeightOf = (p) => TABLE_HEAD + rowHeightOf(p) * regionNamesOf(p).length + TABLE_FOOT + (p.tableExtra || 0);
const drawDyeTable = (x, top, W, dye, p) => {
  const names = regionNamesOf(p);
  const TABLE_ROW = rowHeightOf(p);
  const h = tableHeightOf(p);
  const anyNamed = (p.colors || []).some((cid) => cid && !String(cid).startsWith('custom:'));
  x.fillStyle = '#16122a'; x.fillRect(0, top, W, h);
  x.lineWidth = 12; x.strokeStyle = p.accent; x.strokeRect(6, top - 6, W - 12, h);
  x.save(); x.textBaseline = 'middle';
  x.font = '58px MPR'; x.fillStyle = p.accent; x.fillText('染め方(染色の画面で選ぶ色と濃さ)', 60, top + 62);
  // 列の見出し
  x.font = '44px MPR'; x.fillStyle = 'rgba(255,255,255,.75)';
  x.fillText('部位', 60, top + 148); x.fillText('色', 890, top + 148);
  x.textAlign = 'right'; x.fillText('濃さ(透明度)', W - 60, top + 148); x.textAlign = 'left';
  x.restore();
  names.forEach((label, i) => {
    const y = top + TABLE_HEAD + i * TABLE_ROW + TABLE_ROW / 2;
    const d = describeColor(dye, p.colors[i]);
    if (i % 2 === 0) { x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(30, y - TABLE_ROW / 2, W - 60, TABLE_ROW); }
    x.save(); x.textBaseline = 'middle';
    x.font = '56px MPR'; x.fillStyle = '#ffffff'; x.fillText(label, 60, y);
    const y1 = y - 28;
    if (d.swatch) { x.fillStyle = d.swatch; x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 5; x.beginPath(); x.roundRect(890, y1 - 34, 68, 68, 12); x.fill(); x.stroke(); }
    x.font = '52px MPR'; x.fillStyle = '#fff6d8'; x.fillText(d.name, 976, y1);
    if (d.nums) { x.font = '46px MPR'; x.fillStyle = '#ffffff'; x.fillText(d.nums, 890, y + 34); }
    if (d.alpha !== null) { x.font = '60px MPR'; x.fillStyle = '#ffffff'; x.textAlign = 'right'; x.fillText(`${d.alpha}%`, W - 60, y); }
    x.restore();
  });
  x.save(); x.textBaseline = 'middle'; x.font = '34px MPR'; x.fillStyle = 'rgba(255,255,255,.7)';
  x.fillText(anyNamed ? '濃さ100%=透けない。名前の付いた色の数字は、カスタムで入れるとほぼ同じ色になる値です' : '濃さ100%=透けない。数字は染色の画面のカスタムの「−」「＋」で合わせる値です', 60, top + h - TABLE_FOOT / 2 - 6);
  x.restore();
  return h;
};
// 変身前(小動物)の染色イメージ(2026-12-19 社長「変身前と変身後の出した？」)。BEFORE=1 で書く。部位は変身前の5部位
REGION_NAMES.FlorielBefore = ['①体の毛', '②耳', '③翼', '④リボン・光の輪・花の輪', '⑤胸と額の金の模様'];
const BEFORE_CANDIDATES = {
  A: { style: '桜のうさぎ', colors: ['pink_light@90', 'pink@70', 'magenta_light@85', 'magenta@75', 'pink_light@85'], bg: ['#3a1024', '#c25a86', '#ffe4ee'], accent: '#ffe0ec', dots: ['rgba(255,210,230,.7)', 'rgba(255,255,255,.5)', 'rgba(255,150,200,.4)'] },
  B: { style: '月夜のうさぎ', colors: ['sky_light@60', 'purple@75', 'blue_light@80', 'blue@85', 'purple_light@85'], bg: ['#05081e', '#1e2a6a', '#d8e0f0'], accent: '#e4ecff', dots: ['rgba(230,240,255,.65)', 'rgba(160,180,255,.4)', 'rgba(255,255,255,.5)'] },
  C: { style: '若葉のうさぎ', colors: ['lime_light@85', 'green_light@85', 'teal_light@85', 'teal@80', 'yellow_light@85'], bg: ['#06200f', '#2f7a3f', '#e0f7b0'], accent: '#dcffc8', dots: ['rgba(220,255,190,.6)', 'rgba(255,255,255,.5)', 'rgba(255,240,150,.4)'] },
  D: { style: '夕やけのうさぎ', colors: ['orange_light@90', 'orange@70', 'yellow_light@85', 'red@80', 'pink_light@90'], bg: ['#2a0a14', '#b04a3a', '#ffd38a'], accent: '#ffe0b0', dots: ['rgba(255,210,150,.6)', 'rgba(255,150,120,.4)', 'rgba(255,255,255,.5)'] },
};
const BEFORE_CHOSEN = 'B'; // 元の絵の耳がもともと桃色なので、染めた違いがはっきり出る月夜(B)を予告に使う
const beforeEntry = (key, v) => ({ baseId: 'Floriel', art: 'FLORIEL_BASE_IMG', regionKey: 'FlorielBefore', rowH: Math.floor(TABLE_ROW * 7 / 5), tableExtra: TABLE_ROW * 7 - Math.floor(TABLE_ROW * 7 / 5) * 5, name: NAMES.Floriel, ...v, out: key ? `Floriel-before-${key}.jpg` : 'floriel-dye-preview-before.jpg' });
const PREVIEWS = [
  { baseId: 'Floriel', out: 'floriel-dye-preview.jpg', name: NAMES.Floriel, ...DYE_CANDIDATES.Floriel[CHOSEN.Floriel] },
];

const dyed = async (dye, url, baseId, colors) => {
  const src = await decodeDataUrl(url);
  const W = src.width, H = src.height;
  const c = createCanvas(W, H), x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  const masks = await dye.getDyeRegionMasks(baseId, url);
  for (let i = 0; i < colors.length; i++) {
    if (!colors[i]) continue;
    // 「濃さ」(色id の末尾 @NN)は、ゲームと同じく染め直した絵を重ねるときの不透明度にする
    // (DyedMonsterImage の opacity:alpha/100)。濃さを下げると元の絵の陰影や色味が少し透けてなじむ
    const at = colors[i].lastIndexOf('@');
    const base = at >= 0 ? colors[i].slice(0, at) : colors[i];
    const alpha = at >= 0 ? Math.max(0, Math.min(100, Number(colors[i].slice(at + 1)))) / 100 : 1;
    const [re, ma] = await Promise.all([decodeDataUrl(await dye.getRecoloredImage(url, base, baseId, i)), decodeDataUrl(masks[i])]);
    const t = createCanvas(W, H), tx = t.getContext('2d');
    tx.drawImage(re, 0, 0, W, H);
    tx.globalCompositeOperation = 'destination-in';
    tx.imageSmoothingEnabled = true;
    tx.drawImage(ma, 0, 0, W, H);
    x.save(); x.globalAlpha = alpha; x.drawImage(t, 0, 0); x.restore();
  }
  return { src, dyedCanvas: c };
};

(async () => {
  // 案を並べて選んでもらうとき(CANDIDATES=1): DYE_CANDIDATES の全部を OUT_DIR へ <ID>-<案>.jpg で書く
  const list = process.env.BEFORE
    ? (process.env.CANDIDATES ? Object.entries(BEFORE_CANDIDATES).map(([key, v]) => beforeEntry(key, v)) : [beforeEntry(null, BEFORE_CANDIDATES[BEFORE_CHOSEN])])
    : process.env.CANDIDATES ? Object.entries(DYE_CANDIDATES).flatMap(([baseId, set]) => Object.entries(set).map(([key, v]) =>
    ({ baseId, out: `${baseId}-${key}.jpg`, name: NAMES[baseId], ...v }))) : [...PREVIEWS];
  PREVIEWS.length = 0; PREVIEWS.push(...list);
  const dye = loadDyeModule();
  const images = loadEmbeddedImages();
  for (const p of PREVIEWS) {
    const url = images[p.art || 'FLORIEL_IMG'];
    const { src, dyedCanvas } = await dyed(dye, url, p.baseId, p.colors);
    const W = 2000, H = 1040;
    const c = createCanvas(W, H), x = c.getContext('2d');
    let seed = 928; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    // 背景: 斜めのグラデーションと集中線
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, p.bg[0]); g.addColorStop(.55, p.bg[1]); g.addColorStop(1, p.bg[2]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const cx0 = W * .68, cy0 = H * .5;
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2 + rnd() * .05, wd = .012 + rnd() * .02;
      x.beginPath(); x.moveTo(cx0, cy0);
      x.lineTo(cx0 + Math.cos(a - wd) * 2400, cy0 + Math.sin(a - wd) * 2400);
      x.lineTo(cx0 + Math.cos(a + wd) * 2400, cy0 + Math.sin(a + wd) * 2400);
      x.closePath(); x.fillStyle = `rgba(255,255,255,${.04 + rnd() * .06})`; x.fill();
    }
    x.restore();
    const halo = x.createRadialGradient(cx0, cy0, 40, cx0, cy0, 620);
    halo.addColorStop(0, 'rgba(255,255,240,.55)'); halo.addColorStop(1, 'rgba(255,255,240,0)');
    x.fillStyle = halo; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { x.fillStyle = p.dots[i % p.dots.length]; x.beginPath(); x.arc(rnd() * W, rnd() * H, 6 + rnd() * 16, 0, 7); x.fill(); }
    // 左: いつもの姿(丸枠)
    const lx = 400, ly = 640, lr = 250;
    x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 30;
    x.fillStyle = 'rgba(255,255,255,.92)'; x.beginPath(); x.arc(lx, ly, lr, 0, 7); x.fill(); x.restore();
    x.save(); x.beginPath(); x.arc(lx, ly, lr - 12, 0, 7); x.clip();
    const bgc = x.createRadialGradient(lx, ly, 20, lx, ly, lr); bgc.addColorStop(0, '#ffffff'); bgc.addColorStop(1, '#e6dcf2'); x.fillStyle = bgc; x.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
    const s1 = Math.min((lr * 1.75) / src.width, (lr * 1.8) / src.height);
    x.drawImage(src, lx - src.width * s1 / 2, ly - src.height * s1 / 2 + 10, src.width * s1, src.height * s1); x.restore();
    x.lineWidth = 12; x.strokeStyle = p.accent; x.beginPath(); x.arc(lx, ly, lr, 0, 7); x.stroke();
    const chip = (tx, ty, text, size, fill, color) => { x.save(); x.font = `${size}px MPR`; const tw = x.measureText(text).width; x.fillStyle = fill; x.beginPath(); x.roundRect(tx - tw / 2 - 30, ty - size * .78, tw + 60, size * 1.5, size * .75); x.fill(); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, tx, ty); x.restore(); };
    chip(lx, ly + lr + 20, 'いつもの姿', 50, 'rgba(20,20,20,.75)', '#ffffff');
    // 矢印
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    for (const [w, col] of [[40, '#ffffff'], [22, '#e2233a']]) {
      x.lineWidth = w; x.strokeStyle = col; x.beginPath(); x.moveTo(720, 470); x.bezierCurveTo(800, 360, 900, 380, 960, 440); x.stroke();
      x.fillStyle = col; x.beginPath(); x.moveTo(1010, 490); x.lineTo(915, 470); x.lineTo(975, 395); x.closePath(); x.fill();
    }
    x.restore();
    // 右: 染めた姿
    const dw = dyedCanvas.width, dh = dyedCanvas.height;
    const s2 = Math.min(820 / dw, 960 / dh);
    x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 40; x.shadowOffsetY = 16;
    x.drawImage(dyedCanvas, cx0 - dw * s2 / 2, H - 30 - dh * s2, dw * s2, dh * s2); x.restore();
    // 見出し
    chip(250, 110, '染色イメージ', 58, p.accent, '#3a1a08');
    x.save(); x.font = '112px MPR'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const title = `${p.style}`;
    x.lineWidth = 26; x.strokeStyle = '#2a0f06'; x.strokeText(title, 90, 240);
    x.lineWidth = 10; x.strokeStyle = '#fffaf0'; x.strokeText(title, 90, 240);
    const tg = x.createLinearGradient(0, 180, 0, 300); tg.addColorStop(0, '#fff6c8'); tg.addColorStop(1, p.accent); x.fillStyle = tg; x.fillText(title, 90, 240);
    x.restore();
    x.save(); x.font = '52px MPR'; x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 10; x.fillText(p.name, 96, 332); x.restore();
    x.save(); x.font = '34px MPR'; x.textAlign = 'right'; x.fillStyle = 'rgba(255,255,255,.85)'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 8;
    x.fillText('※「染色もどき」で部位ごとに染めた例です', W - 40, H - 36); x.restore();
    x.lineWidth = 12; x.strokeStyle = p.accent; x.strokeRect(6, 6, W - 12, H - 12);
    const outPath = path.join(process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(ROOT, 'monster-hero', 'images', 'events'), p.out);
    // 下に表の帯を足す(高さは部位の数で決まる)
    const tableH = tableHeightOf(p);
    const full = createCanvas(W, H + tableH), fx = full.getContext('2d');
    fx.drawImage(c, 0, 0);
    drawDyeTable(fx, H, W, dye, p);
    const info = await sharp(full.toBuffer('image/png')).resize(1000, Math.round((H + tableH) / 2)).jpeg({ quality: 80, mozjpeg: true }).toFile(outPath);
    console.log(`書き出しました: ${path.relative(ROOT, outPath)} (${Math.round(info.size / 1024)}KB)`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
