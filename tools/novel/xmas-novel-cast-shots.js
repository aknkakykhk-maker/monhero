#!/usr/bin/env node
// 事件簿の登場人物の一覧の止め絵(r1201-018・作りから直す)。古い保存の cur.panel が物語と食い違ったまま panel 行を開き、
//   一覧と下の文が、いまの場所から求めた表(xmasNovelCastAt)どおりに出るかを撮る。スマホ縦 390×844
// 使い方: node tools/novel/xmas-novel-cast-shots.js [出力ディレクトリ]
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || 'shots-cast');
const PORT = 8000 + Math.floor(Math.random() * 900);
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT; this.castAt = xmasNovelCastAt;`, ctx);
const S = ctx.S;
const at = (rowId) => { for (const s of S.scenes) { const i = (s.rows || []).findIndex((r) => r.id === rowId); if (i >= 0) return { s, i }; } throw new Error(rowId); };
const readUpTo = (scene, idx) => S.scenes.slice(0, S.scenes.indexOf(scene) + 1).flatMap((s) => (s.rows || []).filter((r, j) => s !== scene || j < idx).map((r) => r.k)).filter(Boolean);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0; const errors = [];
  const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 });
  const open = async (save) => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((sv) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_xmas_novel_v1', sv);
    }, save);
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 });
    await page.locator('[data-xmas-novel-panel]').waitFor({ timeout: 10000 });
    await page.waitForTimeout(3500); // 人物紹介の動きが終わるまで
    return page;
  };
  // 古い保存の形(cur.panel が物語と食い違う)のまま、panel 行で「つづきから」を開く。一覧と文が表どおりかを撮る
  const CASES = [
    { name: '01-c3-kuroba', row: '3-1-17', flags: { f_A1: 1 }, ans: {}, panel: { atsu: 'dead', myua: 'santa' } },
    { name: '02-c10-end-6left', row: '10-4-7', flags: { f_A1: 2 }, ans: {}, panel: {} },
    { name: '03-endb-kiki', row: 'B-8', flags: { f_A1: 1 }, ans: { Q11a: { t: 1, f: false, done: true, pick: 'myua' } }, panel: { atsu: 'santa' } },
    { name: '04-endb-all', row: 'B-14', flags: { f_A1: 1 }, ans: { Q11a: { t: 1, f: false, done: true, pick: 'myua' } }, panel: {} },
    { name: '05-c1-intro', row: '1-6-4', flags: {}, ans: {}, panel: { kuroba: 'dead' } },
  ];
  const NAME = { atsu: 'あつ', myua: 'みゅあ', sorashido: 'ソラシド', kiki: 'きき', momosuke: 'ももすけ', dra: 'ドラ', kyuko: 'きゅうこ', erubin: 'えるびん', ichika: 'イチーカ', mochimaru: 'もちまる', kuroba: '黒羽', shirase: '白瀬' };
  try {
    for (const c of CASES) {
      const { s, i } = at(c.row);
      const cur = { scene: s.id, idx: i, flags: c.flags, clues: [], ans: c.ans, panel: c.panel };
      const page = await open({ v: 1, cur, read: readUpTo(s, i), endings: [], first: {}, snaps: {} });
      const got = await page.locator('[data-xmas-novel-panel] [data-xmas-novel-cast]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-xmas-novel-cast')}:${e.getAttribute('data-st') || ''}`));
      const text = await page.evaluate(() => (document.querySelector('.mh-nv-text') || {}).textContent || '');
      const want = ctx.castAt(S, cur);
      const wantList = Object.keys(NAME).map((id) => `${id}:${want[id] || ''}`);
      const ok = wantList.every((w) => got.includes(w)) && got.length === 12;
      console.log(`${ok ? 'OK' : 'NG'}: ${c.name} 一覧 ${got.filter((g) => !g.endsWith(':')).map((g) => `${NAME[g.split(':')[0]]}:${g.split(':')[1]}`).join(' ') || '全員ふつう'} / 文「${text.trim()}」`);
      if (!ok) bad += 1;
      await shot(page, c.name);
      await page.context().close();
    }
    if (errors.length) { bad += 1; console.log(`NG: エラー ${errors[0]}`); }
  } finally { await browser.close(); server.close(); }
  process.exit(bad ? 1 : 0);
})();
