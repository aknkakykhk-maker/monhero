// ダンジョンの新しい階の数(社長 12/17 r1217-006 追記1: 階の数・各階の曲の3択・途中セーブ)の画面を、縦と横で止め絵に撮る。
//   node tools/mode/rhythm-dungeon-floors-shots.js --out docs/progress/rhythm-dungeon-select-2026-12-17
// 撮る画面: 21-choose(曲の3択) / 22-resume(続きから) / 23-stale-home(4時を過ぎた潜りを帰還したことにした結果)
// 新しい形は週の区切り(RHYTHM_DUNGEON_SHORT_AT)の前なので、デバッグの見る印 mh_rhythm_dungeon_short_preview_proto を撮るブラウザの中だけに入れる。
// 撮る大きさ(--sizes で替えられる): 縦 390x844 / 横 844x390・568x320。保存データ(mh_*)は撮るブラウザの中だけ。通信は外へ出さない
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { SEED, openDungeon, screenIs, click, setRun } = require('./rhythm-dungeon-wide-walk');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(argOf('--out', 'docs/progress/rhythm-dungeon-select-2026-12-17'));
const SIZES = String(argOf('--sizes', '390x844,844x390,568x320')).split(',').map((s) => s.split('x').map(Number));
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.json': 'application/json', '.svg': 'image/svg+xml' };
const PREVIEW = `(() => { try { localStorage.setItem('mh_rhythm_dungeon_short_preview_proto', '1'); } catch (_) {} })()`;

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
  let n = 0, miss = 0;
  for (const [W, H] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(SEED);
    await ctx.addInitScript(PREVIEW);
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    const page = await ctx.newPage();
    const shot = async (id, name) => {
      if (!(await screenIs(page, id))) { console.log(`開けなかった: ${name}(${id}) ${W}x${H}`); miss++; return; }
      await page.waitForTimeout(600);
      const file = path.join(OUT, `${name}-${W}x${H}-after.png`);
      await page.screenshot({ path: file });
      console.log(`撮った: ${path.relative(process.cwd(), file)}`); n++;
    };
    const go = () => openDungeon(page, url, false);
    await go();
    await click(page, '[data-rhythm-dungeon-course="middle"]');
    await click(page, '[data-rhythm-dungeon-start]');
    await screenIs(page, 'map');
    await click(page, '[data-rhythm-dungeon-dive]');
    await shot('choose', '21-choose');
    // 1階を越えて地図へ戻った所で止めた → 開き直す(同じ日)と、地図に「続きから」が出る
    await setRun(page, { next: null, choices: null, picksLeft: 0, offer: [], floor: 2, cleared: 1, score: 850000, life: 760, floors: [{ floor: 1, songId: 'shot', diffId: 'HARD', level: 9, score: 850000, cleared: true }] });
    await go();
    await shot('map', '22-resume');
    // 4時を過ぎた: 潜りの日付を前の日にして開き直すと、帰還したことにして結果を出す
    await setRun(page, { next: null, choices: null, picksLeft: 0, offer: [], day: '2000-01-01', startedAt: Date.now() - 86400e3 });
    await go();
    await shot('result', '23-stale-home');
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`\n${n}枚 撮りました → ${OUT}${miss ? `(開けなかった ${miss})` : ''}`);
  process.exit(miss ? 1 : 0);
})().catch((e) => { console.log('NG', e && e.stack); process.exit(1); });
