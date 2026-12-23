#!/usr/bin/env node
// 主人公の切り替え(〔主人公:…〕)と白い静寂(〔白い静寂〕)の止め絵を撮る(2026-12-02・亡霊ルートの「きゅうこへの切り替え」)。スマホ縦 390×844。
//   ① 台本でいちばん初めの〔白い静寂〕の行に「つづきから」で着き、白に溶けた所・無音の拍の最中を撮る
//   ② ひとりでに次の行(〔主人公:…〕の行)へ進むのを待ち、名札が替わる最中・替わったあとを撮る(画面の印 data-xmas-novel-pov が付くか)
//   ③ 主人公が替わった状態(f_pov)のまま、そのあとの最初の選択肢を撮る(枠の色)
//   台本にまだ〔白い静寂〕〔主人公:…〕の行が無いときは、そう言って止まる(失敗にしない)
// 使い方: node tools/novel/xmas-novel-pov-shots.js [出力ディレクトリ](既定: docs/progress/xmas-main-story-review/pov-shots)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/progress/xmas-main-story-review/pov-shots'));
const PORT = 8000 + Math.floor(Math.random() * 900);
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT; this.POV = XMAS_NOVEL_POV_IDS;`, ctx);
const S = ctx.S;
const find = (fn) => { for (const s of S.scenes) { const i = (s.rows || []).findIndex(fn); if (i >= 0) return { s, i }; } return null; };
const readUpTo = (scene, idx) => S.scenes.slice(0, S.scenes.indexOf(scene) + 1).flatMap((s) => (s.rows || []).filter((r, j) => s !== scene || j < idx).map((r) => r.k)).filter(Boolean);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

const white = find((r) => r.ws);
const pov = find((r) => typeof r.pov === 'string' && r.pov);
if (!white || !pov) { console.log('台本にまだ〔白い静寂〕〔主人公:…〕の行がありません(撮るものなし)'); process.exit(0); }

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
    return page;
  };
  const attr = (page, sel, a) => page.evaluate(([q, k]) => { const e = document.querySelector(q); return e ? e.getAttribute(k) : null; }, [sel, a]);
  try {
    // ①② 白い静寂 → 主人公の切り替え
    {
      const { s, i } = white;
      const page = await open({ v: 1, cur: { scene: s.id, idx: i, flags: { f_A1: 1 }, clues: [], ans: {}, panel: {} }, read: readUpTo(s, i), endings: ['END-G'], first: {}, snaps: {} });
      await page.waitForTimeout(700);
      await shot(page, '01-white-in');
      await page.waitForTimeout(1300);
      const quiet = await attr(page, '[data-xmas-novel-snowwhite]', 'data-xmas-novel-snowwhite');
      const box = await page.locator('[data-xmas-novel-box]').count();
      await shot(page, '02-white-silence');
      const okQ = quiet === 'quiet' && box === 0;
      console.log(`${okQ ? 'OK' : 'NG'}: ${s.rows[i].id} 白い静寂(白: ${quiet} / 文字の窓: ${box ? 'ある' : 'なし'})`);
      if (!okQ) bad += 1;
      // ひとりでに次の行へ(タップしない)
      await page.waitForFunction((id) => { const e = document.querySelector('.mh-nv[data-xmas-novel="read"]'); return e && e.getAttribute('data-row') !== id; }, s.rows[i].id, { timeout: 9000 });
      await page.waitForTimeout(450); // 名札が替わる最中(〔間〕の白が戻る間)
      await shot(page, '03-pov-swap');
      await page.waitForTimeout(1800);
      await shot(page, '04-pov-after');
      const now = await attr(page, '.mh-nv[data-xmas-novel="read"]', 'data-xmas-novel-pov');
      const tag = await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-povswap] .to') || document.querySelector('.mh-nv-name'); return e ? e.textContent : ''; });
      const want = (S.scenes.flatMap((x) => x.rows || []).find((r) => r.pov === pov.s.rows[pov.i].pov) || {}).pov;
      const okP = now === want && /きゅうこ/.test(tag);
      console.log(`${okP ? 'OK' : 'NG'}: ${pov.s.rows[pov.i].id} 主人公の切り替え(画面の印 ${now} / 名札「${tag}」)`);
      if (!okP) bad += 1;
      await page.context().close();
    }
    // ③ 替わったあとの選択肢
    {
      const after = find((r, j) => r.t === 'q') && (() => { const sc = pov.s; for (let k = S.scenes.indexOf(sc); k < S.scenes.length; k += 1) { const x = S.scenes[k]; const j = (x.rows || []).findIndex((r, n) => r.t === 'q' && (x !== sc || n > pov.i)); if (j >= 0) return { s: x, i: j }; } return null; })();
      if (after) {
        const { s, i } = after;
        const page = await open({ v: 1, cur: { scene: s.id, idx: i, flags: { f_A1: 1, f_pov: ctx.POV.indexOf(pov.s.rows[pov.i].pov) }, clues: [{ n: '母の手紙', d: '' }], ans: {}, panel: {} }, read: readUpTo(s, i + 1), endings: ['END-G'], first: {}, snaps: {} });
        await page.waitForTimeout(2500);
        for (let g = 0; g < 6 && !(await page.locator('[data-xmas-novel-question]').count()); g += 1) { await page.locator('.mh-nv-text').first().click({ force: true }).catch(() => {}); await page.waitForTimeout(500); }
        await shot(page, '05-pov-choice');
        const now = await attr(page, '.mh-nv[data-xmas-novel="read"]', 'data-xmas-novel-pov');
        console.log(`${now ? 'OK' : 'NG'}: ${s.rows[i].id} 替わったあとの選択肢(画面の印 ${now})`);
        if (!now) bad += 1;
        await page.context().close();
      }
    }
    if (errors.length) { bad += 1; console.log(`NG: エラー ${errors[0]}`); }
  } finally { await browser.close(); server.close(); }
  console.log(`止め絵: ${path.relative(ROOT, OUT)}`);
  process.exit(bad ? 1 : 0);
})();
