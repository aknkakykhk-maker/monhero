// 新モンスター「フロリエル」実装予告の見出しの絵を、採用済みの絵2枚(変身前 flowers.webp・変身後 bouquet.webp)を並べて作る(2026-12-19)。
//
//   node image/make-floriel-lineage-notice.js <太字フォントのパス>
//   (OUT_DIR=<フォルダ> で書き出し先を替えられる。下書きを見せるとき用)
//   RELEASE=1 で本公開のお知らせ用(リボン「新モンスター 登場」・下の帯「新登場」)を floriel-release-notice.jpg へ書き出す(2026-12-19)
//
// 書き出すのは monster-hero/images/events/floriel-notice.jpg(880x880・JPEG quality 80・mozjpeg)。更新履歴の image 用。
// キュービ・オリヒメの予告(make-kyubi-orihime-lineage-notice.js)を写して、背景を雪の夜とクリスマスの色にし、
// 2体の代わりに変身前と変身後を矢印でつないだ。
// ★フロリエル本人の絵は描き直さない・作り変えない(資料の決まり)。採用済みの絵を縮めて置くだけ。
// 1760pxで描いてから半分へ縮めるので、文字のふちがなめらかになる。乱数は種を固定しているので毎回同じ絵になる。
// フォントは「M PLUS Rounded 1c」の ExtraBold(800)。Google Fonts から一時的に取ってきて使い、リポジトリには入れない。
const path = require('path');
const fs = require('fs');
const { createCanvas, loadImage, registerFont } = require('canvas');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..', '..');
const FONT = process.argv[2];
if (!FONT || !fs.existsSync(FONT)) { console.log('使い方: node image/make-floriel-lineage-notice.js <太字フォントのパス>'); process.exit(1); }
registerFont(FONT, { family: 'MPR' });
const OUT = path.join(process.env.OUT_DIR ? path.resolve(process.env.OUT_DIR) : path.join(ROOT, 'monster-hero', 'images', 'events'), process.env.RELEASE ? 'floriel-release-notice.jpg' : 'floriel-notice.jpg');
const RELEASE = !!process.env.RELEASE;
const ART = path.join(ROOT, 'monster-hero', 'images', 'xmas-special-2026');
const W = 1760, H = 1760;
const c = createCanvas(W, H), x = c.getContext('2d');
let seed = 20261219; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
// webp は canvas で読めないので、PNG にしてから読む(形式を変えるだけ)
const loadArt = async (file) => loadImage(await sharp(path.join(ART, file)).png().toBuffer());

(async () => {
  // 背景: 上は雪の夜の紺、下へ向かって花のピンク
  let g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a1430'); g.addColorStop(.42, '#24336e'); g.addColorStop(.74, '#8a6ab8'); g.addColorStop(.9, '#f6bcd8'); g.addColorStop(1, '#2a1a44');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // 左は雪明かり、右は花のにじみ
  let r = x.createRadialGradient(W * .26, 1000, 30, W * .26, 1000, 820);
  r.addColorStop(0, 'rgba(200,225,255,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, W, H);
  r = x.createRadialGradient(W * .74, 980, 40, W * .74, 980, 900);
  r.addColorStop(0, 'rgba(255,215,240,.6)'); r.addColorStop(.4, 'rgba(180,215,255,.25)'); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, W, H);
  // 雪(全体)と、花びらのきらめき
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 150; i++) {
    const px = rnd() * W, py = rnd() * H * .85, pr = 2 + rnd() * 5;
    const pg = x.createRadialGradient(px, py, 0, px, py, pr * 2.6); pg.addColorStop(0, 'rgba(255,255,255,.9)'); pg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = pg; x.beginPath(); x.arc(px, py, pr * 2.6, 0, 7); x.fill();
  }
  for (let i = 0; i < 36; i++) {
    const px = rnd() * W, py = 560 + rnd() * 900, pr = 6 + rnd() * 12;
    const pg = x.createRadialGradient(px, py, 0, px, py, pr * 3); pg.addColorStop(0, i % 2 ? 'rgba(255,190,225,.55)' : 'rgba(255,240,180,.5)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = pg; x.beginPath(); x.arc(px, py, pr * 3, 0, 7); x.fill();
  }
  x.restore();

  // 上のリボン「新モンスター 実装予告」(キュービ・オリヒメの予告と同じ形)
  const ribbon = (cy, w, h, text, size) => {
    x.save(); x.translate(W / 2, cy);
    x.font = `${size}px MPR`; const tm = x.measureText(text); w = Math.max(w, Math.ceil(tm.width + size * 1.2));
    x.fillStyle = '#7a4a12'; x.beginPath(); x.moveTo(-w / 2 - 70, -h / 2 + 18); x.lineTo(-w / 2 + 10, -h / 2 + 18); x.lineTo(-w / 2 + 10, h / 2 + 18); x.lineTo(-w / 2 - 70, h / 2 + 18); x.lineTo(-w / 2 - 40, 18); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(w / 2 + 70, -h / 2 + 18); x.lineTo(w / 2 - 10, -h / 2 + 18); x.lineTo(w / 2 - 10, h / 2 + 18); x.lineTo(w / 2 + 70, h / 2 + 18); x.lineTo(w / 2 + 40, 18); x.closePath(); x.fill();
    const rg = x.createLinearGradient(0, -h / 2, 0, h / 2); rg.addColorStop(0, '#fff3b0'); rg.addColorStop(.5, '#e7b43a'); rg.addColorStop(1, '#b87918');
    x.fillStyle = rg; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 22); x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff8d6'; x.stroke();
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#3d2305'; x.fillText(text, 0, (tm.actualBoundingBoxAscent - tm.actualBoundingBoxDescent) / 2); x.restore();
  };
  ribbon(150, 720, 120, RELEASE ? '新モンスター 登場' : '新モンスター 実装予告', 78);

  // 大見出し
  const title = (text, cy, size, from, to, stroke) => {
    x.save(); x.font = `${size}px MPR`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = size * .22; x.strokeStyle = stroke; x.strokeText(text, W / 2, cy);
    x.lineWidth = size * .09; x.strokeStyle = '#fffbe6'; x.strokeText(text, W / 2, cy);
    const tg = x.createLinearGradient(0, cy - size / 2, 0, cy + size / 2); tg.addColorStop(0, from); tg.addColorStop(1, to); x.fillStyle = tg; x.fillText(text, W / 2, cy); x.restore();
  };
  x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 30; x.shadowOffsetY = 10; title('フロリエル', 335, 170, '#ffffff', '#ffb8d8', '#22163e'); x.restore();
  x.save(); x.font = '62px MPR'; x.textAlign = 'center'; x.fillStyle = '#fffde8'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 14; x.fillText('雪うさぎのアークが、憧れの姿へ変身する', W / 2, 500); x.restore();

  // 変身前と変身後(採用済みの絵を縮めて置くだけ)
  const mon = async (im, cx, bottom, boxW, boxH, glow) => {
    const s = Math.min(boxW / im.width, boxH / im.height); const w = im.width * s, h = im.height * s;
    const gg = x.createRadialGradient(cx, bottom - h * .45, 20, cx, bottom - h * .45, Math.max(w, h) * .62); gg.addColorStop(0, glow); gg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gg; x.beginPath(); x.arc(cx, bottom - h * .45, Math.max(w, h) * .62, 0, 7); x.fill();
    x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(cx, bottom - 6, w * .4, 30, 0, 0, 7); x.fill();
    x.drawImage(im, cx - w / 2, bottom - h, w, h);
  };
  await mon(await loadArt('flowers.webp'), W * .27, 1380, 640, 640, 'rgba(255,220,240,.7)');
  await mon(await loadArt('bouquet.webp'), W * .72, 1400, 620, 860, 'rgba(200,225,255,.7)');
  // 変身の矢印
  x.save(); x.translate(W * .495, 1060);
  const ag = x.createLinearGradient(-90, 0, 90, 0); ag.addColorStop(0, '#ffe2f0'); ag.addColorStop(1, '#ffd36a');
  x.fillStyle = ag; x.strokeStyle = '#3a2058'; x.lineWidth = 10; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(-90, -30); x.lineTo(20, -30); x.lineTo(20, -70); x.lineTo(100, 0); x.lineTo(20, 70); x.lineTo(20, 30); x.lineTo(-90, 30); x.closePath(); x.stroke(); x.fill();
  x.font = '46px MPR'; x.textAlign = 'center'; x.fillStyle = '#fffbe6'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 12; x.fillText('変身', 0, -100);
  x.restore();

  // 名札(変身前・変身後)
  const plate = (cx, cy, name) => {
    x.save(); const w = 520, h = 104;
    x.fillStyle = 'rgba(28,20,58,.86)'; x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, 36); x.fill(); x.lineWidth = 6; x.strokeStyle = '#e7c45a'; x.stroke();
    x.font = '56px MPR'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fffbe0'; x.fillText(name, cx, cy + 2); x.restore();
  };
  plate(W * .27, 1470, '変身前');
  plate(W * .72, 1470, '変身後');

  // 下の帯
  const bg = x.createLinearGradient(0, 1540, 0, H); bg.addColorStop(0, 'rgba(40,24,70,.0)'); bg.addColorStop(.25, 'rgba(30,22,62,.9)'); bg.addColorStop(1, 'rgba(18,12,38,.95)');
  x.fillStyle = bg; x.fillRect(0, 1540, W, H - 1540);
  x.save(); x.font = '80px MPR'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#2c1450'; x.strokeText(RELEASE ? '新登場' : '近日実装', W / 2, 1652);
  const bt = x.createLinearGradient(0, 1614, 0, 1694); bt.addColorStop(0, '#fff6c2'); bt.addColorStop(1, '#f0b93a'); x.fillStyle = bt; x.fillText(RELEASE ? '新登場' : '近日実装', W / 2, 1652); x.restore();
  x.save(); x.font = '34px MPR'; x.textAlign = 'center'; x.fillStyle = '#ffe6f2'; x.fillText(RELEASE ? 'N E W   M O N S T E R' : 'C O M I N G   S O O N', W / 2, 1740); x.restore();
  // 外枠
  x.lineWidth = 14; x.strokeStyle = '#e7c45a'; x.strokeRect(7, 7, W - 14, H - 14);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const info = await sharp(c.toBuffer('image/png')).resize(880, 880).jpeg({ quality: 80, mozjpeg: true }).toFile(OUT);
  console.log(`書き出しました: ${path.relative(ROOT, OUT)} (${Math.round(info.size / 1024)}KB)`);
})();
