#!/usr/bin/env node
// ダンジョン・無限回廊の全部の画面を、縦と横の大きさで止め絵に撮る(社長 12/17 ダンジョンの直し 1〜4 の「直す前と後」の写真)。
//   node tools/mode/rhythm-dungeon-turn-shots.js --out docs/progress/rhythm-dungeon-select-2026-12-17 --tag after
//   node tools/mode/rhythm-dungeon-turn-shots.js --out docs/progress/rhythm-dungeon-select-2026-12-17 --tag before --root <main を置いたフォルダ>
// 撮る大きさ(--sizes で替えられる): 縦 390x844・320x568 / 横 844x390・568x320
//   横は「端末が横」で撮る。--rotate を付けると、縦の大きさで開いて縦横ボタンで横にした形(端末は縦のまま絵を回す)も撮る(名前に -turn)
// 名前は <番号-画面>-<幅x高さ>[-turn]-<tag>.png。--root … 撮る中身のフォルダ(既定はこのリポジトリ。直す前は main を別のフォルダに出して渡す)
// 保存データ(mh_*)は撮るブラウザの中だけ。通信は外へ出さない(自分で立てた入れ物だけ)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { SEED, walk } = require('./rhythm-dungeon-wide-walk');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(argOf('--root', path.resolve(__dirname, '..', '..')));
const OUT = path.resolve(argOf('--out', 'docs/progress/rhythm-dungeon-select-2026-12-17'));
const TAG = argOf('--tag', 'after');
const SIZES = String(argOf('--sizes', '390x844,320x568,844x390,568x320')).split(',').map((s) => s.split('x').map(Number));
const ROTATE = args.includes('--rotate');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.json': 'application/json', '.svg': 'image/svg+xml' };

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  }).listen(0, () => r(s)); });
  const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  fs.mkdirSync(OUT, { recursive: true });
  const jobs = [];
  for (const [W, H] of SIZES) {
    jobs.push({ W, H, rotate: false });
    if (ROTATE && H > W) jobs.push({ W, H, rotate: true });
  }
  let n = 0;
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.W, height: j.H }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(SEED);
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); // 外(ランキングの表など)へは出さない
    const page = await ctx.newPage();
    const size = `${j.W}x${j.H}${j.rotate ? '-turn' : ''}`;
    await walk(page, { url, rotate: j.rotate, log: (m) => console.log(`  (${size}) ${m}`), visit: async (name) => {
      const file = path.join(OUT, `${name}-${size}-${TAG}.png`);
      await page.screenshot({ path: file }); n++;
      console.log(`撮った: ${path.relative(process.cwd(), file)}`);
    } });
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${n}枚 撮りました → ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });
