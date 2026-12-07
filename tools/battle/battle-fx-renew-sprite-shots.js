#!/usr/bin/env node
// モンヒロバトルの技の一新の絵(24-battle-fx-renew.jsx の BattleFxRenewSprite・BattleFxRenewGlyph)を、8種類ぜんぶ同じ時刻で止めて撮り、1枚に並べる。
//   コマ送りの作りを替えたとき(r1207-028 帯を背景の位置で送る)に、前と後で見た目が同じかを比べる道具。音は鳴らさない。時刻は document.getAnimations() で合わせる
//
//   node tools/battle/battle-fx-renew-sprite-shots.js <出力の jpg>
//   最後の行に OK/NG(実行時エラー・絵が1枚も見えない種類があれば NG)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8943;
const OUTFILE = path.resolve(process.argv[2] || path.join(require('os').tmpdir(), 'btfx-sprites.jpg'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ng = 0;
  try {
    const ctx = await browser.newContext({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof BattleFxRenewSprite === 'function' && typeof BATTLE_FX_RENEW_SHEETS === 'object', null, { timeout: 60000 });
    const keys = await page.evaluate(() => Object.keys(BATTLE_FX_RENEW_SHEETS));
    // 種類ごとに1行: 左から 0・20・45・70・95% の時刻の絵(大きさ 120px)と、右端に絵文字の代わりの絵(BattleFxRenewGlyph)
    await page.evaluate((keys) => {
      const stage = document.createElement('div');
      stage.id = 'btfx-stage';
      stage.style.cssText = 'position:fixed;inset:0;z-index:60000;background:#151025;';
      document.body.appendChild(stage);
      const root = ReactDOM.createRoot(stage);
      const kids = [React.createElement('style', { key: 'css' }, BATTLE_FX_RENEW_CSS)];
      keys.forEach((k, row) => {
        [0, 1, 2, 3, 4].forEach((col) => kids.push(React.createElement(BattleFxRenewSprite, { key: `${k}-${col}`, k, x: 60 + col * 110, y: 55 + row * 110, size: 100, delay: 0, dur: 1000, loop: false, rot: 0 })));
        kids.push(React.createElement('div', { key: `${k}-g`, style: { position: 'absolute', left: 580, top: 30 + row * 110, fontSize: 28 } }, React.createElement(BattleFxRenewGlyph, { emoji: Object.keys(BATTLE_FX_RENEW_EMOJI_SHEET).find((e) => BATTLE_FX_RENEW_EMOJI_SHEET[e] === k) || '💥' })));
      });
      root.render(kids);
    }, keys);
    await page.waitForTimeout(800);
    // 列ごとに時刻を変えて止める(外の枠の見える・消えるは 0〜88% は見える)
    await page.evaluate(() => {
      const fr = [0.01, 0.2, 0.45, 0.7, 0.86];
      const sprites = [...document.querySelectorAll('#btfx-stage [data-btfx]')];
      sprites.forEach((el, i) => {
        const col = i % 5;
        el.getAnimations({ subtree: true }).forEach((a) => { a.pause(); a.currentTime = 1000 * fr[col]; });
      });
      document.querySelectorAll('#btfx-stage [data-btfx-glyph]').forEach((el) => el.getAnimations({ subtree: true }).forEach((a) => { a.pause(); a.currentTime = 200; }));
    });
    await page.waitForTimeout(300);
    const empty = await page.evaluate(() => {
      const out = [];
      const rows = {};
      document.querySelectorAll('#btfx-stage [data-btfx]').forEach((el) => { const k = el.getAttribute('data-btfx'); rows[k] = (rows[k] || 0) + (Number(getComputedStyle(el).opacity) > 0.05 ? 1 : 0); });
      for (const [k, v] of Object.entries(rows)) if (!v) out.push(k);
      return out;
    });
    await page.screenshot({ path: OUTFILE, type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: 640, height: 900 } });
    console.log(`止め絵: ${path.relative(ROOT, OUTFILE)}`);
    if (empty.length) { ng++; console.log(`NG: 見えない種類 ${empty.join(', ')}`); }
    if (errors.length) { ng++; console.log(`NG: 実行時エラー ${errors[0].slice(0, 200)}`); }
  } finally { await browser.close(); server.close(); }
  console.log(ng ? 'NG' : 'OK');
  process.exit(ng ? 1 : 0);
})();
