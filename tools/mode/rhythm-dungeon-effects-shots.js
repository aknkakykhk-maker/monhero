// ダンジョン・無限回廊の効き目の見え方(2026-12-17 docs/progress/rhythm-dungeon-effects-2026-12-17)を止め絵に撮る。
//   node tools/mode/rhythm-dungeon-effects-shots.js [--out <フォルダ>] [--sizes 390x844,320x568,844x390]
// 撮る画面: 31-pop(演奏の中の札・ライフが戻ったとき) / 32-result(ダンジョンの階の結果) / 33-endless-result(無限回廊の階の結果)
// 1曲を早送り(音の時計を12倍)で流して結果まで行く。叩かないので全部 MISS(配る rhythm-mode.js のライフの減りだけ0にする)。
// 点数の倍率の内わけが出るように、潜りの中身(強化 点数 ×2・階ごとに回復・装備の点数 +3%)を撮るブラウザの中で差し替える。
// 演奏の中の札は、叩かないと出ないので、札を出す関数(rhythmDungeonShowPop)をその場で呼んで見た目だけ撮る。
// 保存データ(mh_*)は撮るブラウザの中だけ。ランキング・助手の通信は外へ出さない(空の返事・止める)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { SEED, openDungeon, screenIs, click, setRun, chooseSong, closeOverlays } = require('./rhythm-dungeon-wide-walk');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(argOf('--out', 'docs/progress/rhythm-dungeon-effects-2026-12-17'));
const SIZES = String(argOf('--sizes', '390x844,320x568,844x390')).split(',').map((s) => s.split('x').map(Number));
const SPEED = 12;
const LIFE_DELTA_FROM = 'BAD:-20, MISS:-50';
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.json': 'application/json', '.svg': 'image/svg+xml' };
const GEAR = { loot: [{ uid: 'fxshot01', base: 'tiger_claw', rarity: 'R', affixes: [{ k: 'score', v: 3 }], plus: 0 }], gear: { arm: 'fxshot01' } };

(async () => {
  let patched = false;
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    if (rel === 'monster-hero/data/rhythm-list.js') { const t = fs.readFileSync(f, 'utf8'); patched = t.includes(LIFE_DELTA_FROM); res.end(t.replace(LIFE_DELTA_FROM, 'BAD:0, MISS:0')); return; }
    fs.createReadStream(f).pipe(res);
  }).listen(0, () => r(s)); });
  const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--autoplay-policy=no-user-gesture-required'] });
  fs.mkdirSync(OUT, { recursive: true });
  let n = 0, miss = 0;
  const log = (s) => console.log(s);

  // 潜りを始めて、1曲目を演奏し、結果の画面まで行く。popShot … 演奏の中の札を撮るときの名前
  const playFloor = async (page, W, H, course, popShot, resultShot) => {
    await openDungeon(page, url, false);
    await click(page, `[data-rhythm-dungeon-course="${course}"]`);
    await page.waitForTimeout(300);
    await click(page, '[data-rhythm-dungeon-start]');
    if (!(await screenIs(page, 'map'))) { log(`NG 地図が開けなかった(${course} ${W}x${H})`); miss++; return; }
    await setRun(page, { boons: ['x2', 'heal80', 'marvheal'], ...GEAR, life: 620 });
    await page.waitForTimeout(300);
    await click(page, '[data-rhythm-dungeon-dive]');
    await page.waitForTimeout(400);
    if (await click(page, '[data-rhythm-dungeon-door]')) { await page.waitForTimeout(300); await click(page, '[data-rhythm-dungeon-enter]'); await page.waitForTimeout(300); }
    await chooseSong(page);
    if (!(await screenIs(page, 'reveal'))) { log(`NG 階の始まりが開けなかった(${course} ${W}x${H})`); miss++; return; }
    await page.waitForTimeout(400);
    await click(page, '[data-rhythm-dungeon-play]');
    const playing = await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }).then(() => true).catch(() => false);
    if (!playing) { log(`NG 演奏が始まらなかった(${course} ${W}x${H})`); miss++; return; }
    if (popShot) {
      // 曲の始まりの絵(LIVE START)が消えて、ノーツが流れはじめてから
      await page.waitForFunction(() => !/LIVE START/.test(document.body.innerText || ''), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(800);
      const shown = await page.evaluate(() => { const el = document.querySelector('[data-rhythm-dungeon-pop]'); if (!el || typeof rhythmDungeonShowPop !== 'function') return false; rhythmDungeonShowPop(el, '癒やしの MARVELOUS ライフ +10', 'heal'); return true; });
      await page.waitForTimeout(350);
      if (shown) { await page.screenshot({ path: path.join(OUT, `${popShot}-${W}x${H}-after.png`) }); n++; log(`撮った: ${popShot}-${W}x${H}-after.png`); }
      else { log(`NG 演奏の中の札の箱が無い(${W}x${H})`); miss++; }
    }
    const reached = await page.waitForSelector('[data-rhythm-result-scroll]', { timeout: 240000 }).then(() => true).catch(() => false);
    if (!reached) { log(`NG 結果の画面まで来なかった(${course} ${W}x${H})`); miss++; return; }
    await page.waitForTimeout(3500);
    for (let k = 0; k < 4; k++) { await page.mouse.click(Math.round(W / 2), Math.round(H / 3)); await page.waitForTimeout(500); }
    await closeOverlays(page);
    await page.evaluate(() => { const b = document.querySelector('[data-rhythm-result-scroll]'); if (b) b.scrollTop = 0; });
    await page.waitForTimeout(1500);
    const has = await page.$('[data-rhythm-dungeon-result-score]');
    await page.screenshot({ path: path.join(OUT, `${resultShot}-${W}x${H}-after.png`) }); n++;
    log(`撮った: ${resultShot}-${W}x${H}-after.png${has ? '' : '(結果の札が見つからない)'}`);
    if (!has) miss++;
  };

  for (const [W, H] of SIZES) {
    for (const [course, popShot, resultShot] of [['middle', '31-pop', '32-result'], ['endless', null, '33-endless-result']]) {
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
      page.on('pageerror', (e) => log(`ページのエラー: ${String(e).slice(0, 160)}`));
      try { await playFloor(page, W, H, course, popShot, resultShot); } catch (e) { log(`NG ${course} ${W}x${H}: ${String(e).slice(0, 160)}`); miss++; }
      await ctx.close();
    }
  }
  if (!patched) log(`注意: rhythm-mode.js の「${LIFE_DELTA_FROM}」が見つからない(ライフの減りを0にできていない)`);
  await browser.close(); server.close();
  console.log(`\n${n}枚 撮りました → ${OUT}${miss ? `(撮れなかった物 ${miss})` : ''}`);
  process.exit(miss ? 1 : 0);
})();
