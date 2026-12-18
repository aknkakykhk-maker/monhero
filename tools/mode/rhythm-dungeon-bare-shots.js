// ダンジョンで出した「装備・強化を除いた点」を曲のベストに残す(2026-12-19 社長 案A・docs/progress/beat-dungeon-hiscore-2026-12-18)の、
// 今(main)と直し(手元)の見た目を並べて撮る。
//   node tools/mode/rhythm-dungeon-bare-shots.js [--out <フォルダ>] [--sizes 390x844,320x568,844x390] [--base origin/main] [--only result|select]
// 撮る画面: 41-result(ダンジョンの階の結果) / 42-select(曲えらびのベスト)。それぞれ <名前>-<幅>x<高さ>-before.png(今)と -after.png(直し)
//   今の版は、作業ツリーと違う monster-hero/ のファイルだけを --base の版から取り出して配る(worktree を作らない)。
//   結果の画面は1曲を早送り(音の時計を12倍)で流して行く。叩かないので全部 MISS(配る rhythm-mode.js のライフの減りだけ0にする)。
//   叩かないと素の点が0になるので、直しの版だけ、結果へ入れる素の点を見本の数字(812,345)に差し替えて撮る(写真の中だけ・ゲームは変えない)。
//   曲えらびは、撮るブラウザの保存に、いつものベスト 780,000(MASTER クリア)と素の点 812,345 を全曲ぶん入れてから開く。
// 保存データ(mh_*)は撮るブラウザの中だけ。ランキング・助手の通信は外へ出さない(空の返事・止める)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const { openDungeon, screenIs, click, setRun, chooseSong, closeOverlays } = require('./rhythm-dungeon-wide-walk');
const { SEED } = require('./rhythm-dungeon-wide-walk');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(argOf('--out', 'docs/progress/beat-dungeon-hiscore-2026-12-18'));
const SIZES = String(argOf('--sizes', '390x844,320x568,844x390')).split(',').map((s) => s.split('x').map(Number));
const BASE = argOf('--base', 'origin/main');
const SPEED = 12;
const SAMPLE = 812345;
const ONLY = argOf('--only', ''); // result / select(片方だけ撮り直すとき)
const LIFE_DELTA_FROM = 'BAD:-20, MISS:-50';
const BARE_FROM = 'dungeonBare: rhythmDungeonBareResult(';
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.json': 'application/json', '.svg': 'image/svg+xml' };
const changed = new Set(execFileSync('git', ['diff', '--name-only', BASE, '--', 'monster-hero'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean));
const baseFile = (rel) => { try { return execFileSync('git', ['show', `${BASE}:${rel}`], { cwd: ROOT, maxBuffer: 256 * 1024 * 1024 }); } catch (_) { return null; } };

const serve = (variant) => new Promise((r) => {
  const s = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
    let body = null;
    if (variant === 'before' && changed.has(rel)) { body = baseFile(rel); if (!body) { res.writeHead(404); res.end(); return; } }
    else if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    if (rel === 'monster-hero/data/rhythm-mode.js') { const t = (body || fs.readFileSync(f)).toString('utf8'); res.end(t.replace(LIFE_DELTA_FROM, 'BAD:0, MISS:0')); return; }
    if (variant === 'after' && (rel === 'monster-hero/game/30-rhythm-play.js' || rel === 'monster-hero/game-system.compiled.js')) { const t = fs.readFileSync(f, 'utf8'); res.end(t.replace(BARE_FROM, `dungeonBare: ((b, a, o) => ({ ...rhythmDungeonBareResult(b, a, o), score: ${SAMPLE} }))(`)); return; }
    if (body) { res.end(body); return; }
    fs.createReadStream(f).pipe(res);
  }).listen(0, () => r(s));
});

(async () => {
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--autoplay-policy=no-user-gesture-required'] });
  fs.mkdirSync(OUT, { recursive: true });
  let n = 0, miss = 0;
  const log = (s) => console.log(s);
  const shot = async (page, name) => { await page.screenshot({ path: path.join(OUT, name) }); n++; log(`撮った: ${name}`); };

  const result = async (page, url, W, H, tag) => {
    await openDungeon(page, url, false);
    await click(page, '[data-rhythm-dungeon-course="middle"]');
    await page.waitForTimeout(300);
    await click(page, '[data-rhythm-dungeon-start]');
    if (!(await screenIs(page, 'map'))) { log(`NG 地図が開けなかった(${tag} ${W}x${H})`); miss++; return; }
    await setRun(page, { boons: ['wide', 'x2'], life: 800 });
    await page.waitForTimeout(300);
    await click(page, '[data-rhythm-dungeon-dive]');
    await page.waitForTimeout(400);
    await chooseSong(page);
    if (!(await screenIs(page, 'reveal'))) { log(`NG 階の始まりが開けなかった(${tag} ${W}x${H})`); miss++; return; }
    await click(page, '[data-rhythm-dungeon-play]');
    const reached = await page.waitForSelector('[data-rhythm-result-scroll]', { timeout: 240000 }).then(() => true).catch(() => false);
    if (!reached) { log(`NG 結果の画面まで来なかった(${tag} ${W}x${H})`); miss++; return; }
    await page.waitForTimeout(3500);
    for (let k = 0; k < 4; k++) { await page.mouse.click(Math.round(W / 2), Math.round(H / 3)); await page.waitForTimeout(500); }
    await closeOverlays(page);
    await page.evaluate(() => { const b = document.querySelector('[data-rhythm-result-scroll]'); const c = document.querySelector('[data-rhythm-dungeon-result-score]'); if (b) b.scrollTop = 0; if (c) c.scrollIntoView({ block: 'center' }); });
    await page.waitForTimeout(1500);
    if (tag === 'after' && !(await page.$('[data-rhythm-dungeon-bare]'))) { log(`NG 素の点の行が無い(${W}x${H})`); miss++; }
    await shot(page, `41-result-${W}x${H}-${tag}.png`);
  };

  const select = async (page, url, W, H, tag) => {
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => typeof RHYTHM_SONGS !== 'undefined' && typeof storeSet === 'function', null, { timeout: 60000 });
    await page.evaluate(async (sample) => {
      const rec = (score) => ({ bestScore: score, maxCombo: 400, played: true, clear: true, fullCombo: false, allExcellent: false, allMarvelous: false, judgments: { MARVELOUS: 300, EXCELLENT: 60, GREAT: 30, GOOD: 5, BAD: 3, MISS: 2 } });
      const diffs = ['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER'];
      const best = {}, bare = { v1: {}, v2: {} };
      for (const s of RHYTHM_SONGS) {
        best[s.songId] = Object.fromEntries(diffs.map((d) => [d, rec(d === 'MASTER' ? 780000 : 820000)]));
        bare.v1[s.songId] = { MASTER: { ...rec(sample), chart: '' } }; bare.v2[s.songId] = { MASTER: { ...rec(sample), chart: '' } };
      }
      await storeSet('mh_rhythm_best_v1', best, false); await storeSet('mh_rhythm_best_v2', best, false);
      await storeSet('mh_rhythm_dungeon_bare_best_v1', bare, false); await storeSet('mh_rhythm_last_difficulty_v1', 'MASTER', false);
    }, SAMPLE);
    await openDungeonLikeSolo(page, url);
    const ok = await page.waitForSelector('[data-rhythm-demo-best]', { timeout: 30000 }).then(() => true).catch(() => false);
    if (!ok) { log(`NG 曲えらびが開けなかった(${tag} ${W}x${H})`); miss++; return; }
    await page.waitForTimeout(1500);
    await closeOverlays(page);
    if (tag === 'after' && !(await page.$('[data-rhythm-demo-dungeon-best]'))) { log(`NG 「ダンジョン」の印が無い(${W}x${H})`); miss++; }
    await shot(page, `42-select-${W}x${H}-${tag}.png`);
  };
  // トップ → モンヒロビート → ソロ(曲えらび)
  const openDungeonLikeSolo = async (page, url) => {
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('TAP TO START')); b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    await page.waitForTimeout(2200);
    await page.evaluate(() => { document.querySelector('button[aria-label="トップ画面へ進む"]')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    await page.waitForTimeout(2200);
    await closeOverlays(page);
    await page.evaluate(() => document.querySelector('button[aria-label="モンヒロビート"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 30000 }).catch(() => {});
    await closeOverlays(page);
    await click(page, '[data-rhythm-mode-solo]');
    await page.waitForTimeout(1500);
    await closeOverlays(page);
  };

  for (const tag of ['before', 'after']) {
    const server = await serve(tag);
    const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
    for (const [W, H] of SIZES) {
      for (const which of [select, result].filter((f) => !ONLY || f.name === ONLY)) {
        const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true });
        await ctx.route('**/rest/v1/**', (r) => r.fulfill({ status: 201, contentType: 'application/json', body: '[]' }));
        await ctx.route('**/functions/v1/**', (r) => r.abort());
        await ctx.addInitScript(SEED);
        await ctx.addInitScript((speed) => {
          window.__mhSupabaseStubbed = true;
          const P = (window.BaseAudioContext || window.AudioContext).prototype, d = Object.getOwnPropertyDescriptor(P, 'currentTime');
          if (d && d.get) Object.defineProperty(P, 'currentTime', { configurable: true, get() { return d.get.call(this) * speed; } });
        }, SPEED);
        const page = await ctx.newPage();
        page.on('pageerror', (e) => log(`ページのエラー(${tag}): ${String(e).slice(0, 160)}`));
        try { await which(page, url, W, H, tag); } catch (e) { log(`NG ${which.name} ${tag} ${W}x${H}: ${String(e).slice(0, 160)}`); miss++; }
        await ctx.close();
      }
    }
    server.close();
  }
  await browser.close();
  console.log(`\n${n}枚 撮りました → ${OUT}${miss ? `(撮れなかった物 ${miss})` : ''}`);
  process.exit(miss ? 1 : 0);
})();
