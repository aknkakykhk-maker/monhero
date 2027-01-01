#!/usr/bin/env node
// ホーム画面に追加した iPhone・iPad で、開いた瞬間(ゲームがまだ何も描いていない間)に出す絵(apple-touch-startup-image)を作る(2027-01-01 社長「最初はなにもうつってない」)。
//   node tools/boot/startup-images.js --write [--only 390x844@3]   monster-hero/icons/startup/ の絵と、tools/site-source.html の <link> を作り直す
//   node tools/boot/startup-images.js --check                       絵の大きさと <link> が下の表と合っているかだけ見る
//
// 絵は「暗い地 + ゲームの題字 + 円盤石」。円盤石は、本物の起動の画面(#loading・円盤石の扉)をその端末の大きさで描いて撮るので、続けて出る起動の画面と同じ場所にある。
// 季節で替わる絵は使わない(題字は、ふだんのタイトルの絵から切り出す)。iPhone は縦だけ、iPad は縦と横。
// iOS は、画面の大きさ(ポイント)× 倍率 とぴったり同じ大きさの絵だけを使う。新しい大きさの端末が出たら DEVICES に足して --write
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const sharp = require('sharp');
const ROOT = path.resolve(__dirname, '..', '..'), GAME = path.join(ROOT, 'monster-hero'), DIR = path.join(GAME, 'icons/startup'), SOURCE = path.join(ROOT, 'tools/site-source.html');
// [幅, 高さ, 倍率, 下の丸みの帯(ポイント), 横も作るか]
const DEVICES = [
  [320, 568, 2, 0], [375, 667, 2, 0], [414, 736, 3, 0], // SE(1)・SE(2・3)/8・8 Plus
  [375, 812, 3, 34], [414, 896, 2, 34], [414, 896, 3, 34], // X/11 Pro/13 mini・XR/11・11 Pro Max
  [390, 844, 3, 34], [428, 926, 3, 34], [393, 852, 3, 34], [430, 932, 3, 34], // 12〜14/16e・14 Plus・15/16・15 Pro Max/16 Plus
  [402, 874, 3, 34], [420, 912, 3, 34], [440, 956, 3, 34], // 16 Pro/17・Air・16/17 Pro Max
  [744, 1133, 2, 20, 1], [768, 1024, 2, 0, 1], [810, 1080, 2, 0, 1], [820, 1180, 2, 20, 1], [834, 1112, 2, 0, 1], // iPad mini・9.7・10.2・10/Air・10.5
  [834, 1194, 2, 20, 1], [834, 1210, 2, 20, 1], [1024, 1366, 2, 20, 1], [1032, 1376, 2, 20, 1], // Pro 11・11(M4)・12.9・13(M4)
];
const LIST = DEVICES.flatMap(([w, h, d, sb, side]) => [{ w, h, d, sb, land: false }, ...(side ? [{ w, h, d, sb, land: true }] : [])])
  .map((x) => ({ ...x, pw: (x.land ? x.h : x.w) * x.d, ph: (x.land ? x.w : x.h) * x.d })).map((x) => ({ ...x, file: `${x.pw}x${x.ph}.jpg` }));
const OPEN = '<!-- ホーム画面から開いた時の最初の絵: ここから(tools/boot/startup-images.js が作る) -->', CLOSE = '<!-- ホーム画面から開いた時の最初の絵: ここまで -->';
const links = () => [OPEN, ...LIST.map((x) => `<link rel="apple-touch-startup-image" media="(device-width:${x.w}px) and (device-height:${x.h}px) and (-webkit-device-pixel-ratio:${x.d}) and (orientation:${x.land ? 'landscape' : 'portrait'})" href="icons/startup/${x.file}">`), CLOSE].join('\n');
const block = (html) => { const i = html.indexOf(OPEN), j = html.indexOf(CLOSE); return i < 0 || j < 0 ? '' : html.slice(i, j + CLOSE.length); };

async function check() {
  const bad = []; if (block(fs.readFileSync(SOURCE, 'utf8')) !== links()) bad.push('site-source.html の <link> が表と違います');
  let size = 0;
  for (const x of LIST) { const f = path.join(DIR, x.file); if (!fs.existsSync(f)) { bad.push(`${x.file} がありません`); continue; } const m = await sharp(f).metadata(); size += fs.statSync(f).size; if (m.width !== x.pw || m.height !== x.ph) bad.push(`${x.file} の大きさが違います(${m.width}x${m.height})`); }
  for (const f of fs.existsSync(DIR) ? fs.readdirSync(DIR) : []) if (!LIST.some((x) => x.file === f)) bad.push(`${f} は表に無い絵です`);
  if (bad.length) { console.error(`NG: ${bad.join(' / ')}\n  node tools/boot/startup-images.js --write`); process.exit(1); }
  console.log(`OK: ホーム画面から開いた時の最初の絵 ${LIST.length} 枚(合計 ${(size / 1024 / 1024).toFixed(2)}MB)`);
}

// 題字: ふだんのタイトルの絵から切り出し、まわりを暗い地へ溶かす
async function logo() {
  const W = 760, H = 380, src = sharp(path.join(GAME, 'data/images/title-screen-clean.jpg')).extract({ left: 90, top: 662, width: W, height: H });
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><filter id="b"><feGaussianBlur stdDeviation="17"/></filter></defs><path filter="url(#b)" fill="#fff" d="M${MASK}Z"/></svg>`);
  const alpha = await sharp(mask).extractChannel(3).raw().toBuffer(), rgb = await src.removeAlpha().raw().toBuffer();
  return sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).joinChannel(alpha, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer();
}
const MASK = '70 120 L300 70 L385 20 L460 70 L690 120 L640 215 L625 250 L640 318 L470 335 L385 360 L300 335 L125 318 L140 250 L125 215';

async function write() {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
  const { chromium } = require('playwright'); fs.mkdirSync(DIR, { recursive: true });
  const art = `data:image/png;base64,${(await logo()).toString('base64')}`;
  const server = http.createServer((q, r) => { const f = path.join(GAME, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(GAME) || !fs.existsSync(f) || !fs.statSync(f).isFile() || /title-screen|\.js$/.test(f)) { r.writeHead(404); r.end(); return; }
    let b = fs.readFileSync(f); const html = f.endsWith('.html'); if (html) b = Buffer.from(b.toString('utf8').replace(/<script src="vendor\/react[\s\S]*$/, '</body></html>')); // 起動の画面だけを描く(本体は読まない)
    r.writeHead(200, { 'Content-Type': html ? 'text/html; charset=utf-8' : f.endsWith('.css') ? 'text/css' : 'image/webp' }); r.end(b); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    for (const x of LIST) {
      if (only && only !== `${x.w}x${x.h}@${x.d}`) continue;
      const vw = x.land ? x.h : x.w, vh = x.land ? x.w : x.h, page = await browser.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: x.d, serviceWorkers: 'block' });
      const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: x.sb } });
      await page.goto(`http://127.0.0.1:${server.address().port}/index.html`, { waitUntil: 'load' });
      await page.evaluate(({ src, land }) => {
        const l = document.getElementById('loading'), st = document.createElement('style'); st.textContent = '#loading :is(.bd-art,.bd-label,.bd-pct,.bd-tip,.bd-ver){visibility:hidden!important}#loading .bd-ring>span{display:none!important}#loading *{animation:none!important}#loading.mhb{background:radial-gradient(ellipse 90% 42% at 50% 40%,#1d3440,#0a1512 78%)!important}';
        document.head.appendChild(st); const im = document.createElement('img'), w = Math.min(innerWidth * (land ? .46 : .92), 620); im.src = src; im.style.cssText = `position:absolute;left:50%;top:${land ? 34 : 40}%;width:${w}px;transform:translate(-50%,-50%)`; l.insertBefore(im, l.firstChild); return im.decode();
      }, { src: art, land: x.land });
      await page.waitForTimeout(250);
      const shot = await page.screenshot(); await sharp(shot).jpeg({ quality: 82, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(path.join(DIR, x.file)); await page.close();
    }
  } finally { await browser.close(); server.close(); }
  let html = fs.readFileSync(SOURCE, 'utf8'); const now = block(html), anchor = '<link rel="apple-touch-icon" sizes="180x180" href="icons/icon-180.png">\n';
  html = now ? html.replace(now, () => links()) : html.replace(anchor, () => `${anchor}${links()}\n`); fs.writeFileSync(SOURCE, html);
}
module.exports = { LIST };
if (require.main === module) (process.argv.includes('--write') ? write().then(check) : check()).catch((e) => { console.error(e); process.exit(1); });
