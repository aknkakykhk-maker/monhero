#!/usr/bin/env node
// 事件簿「綴じた結末」の「分かれ道の手前から見返す」(r1204-043)を実ブラウザで確かめる。
//   あつ派の続きを持った保存で、ききの周でしか着かない「線を引いた頁」(END-DKN1)を見返す。
//   ① 頁の窓に「分かれ道の手前から見返す」が出る ② 押すと第九章の2回目の推理の少し手前から読み始め、選択の窓で
//      この結末へ続く選択にだけ「この道」の光が付く ③ ほかを選ぶと「いまは見返しの途中です」の窓で選べない
//   ④ 光る選択で最後まで読むと END-DKN1 に着く(推理を引っ張る人が合う)
//   ⑤ 見返しの間も、事件簿の保存(mh_xmas_novel_*)は1字も変わらない ⑥「読んでいた所へ戻る」で見返す前の続きへ ⑦ 実行時エラーが無い
//   SHOT_DIR=<フォルダ> で幅390・320の止め絵を残す
// 使い方: node tools/novel/xmas-novel-replay-browser-check.js
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
let PORT = 0; // 配信を始める時に、空いている番号を自動で取る(番号を決めたりくじで選んだりすると、同じ台のほかの検査とぶつかる)
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const where = (id) => { for (const sc of ctx.S.scenes) { const i = (sc.rows || []).findIndex((r) => r.id === id); if (i >= 0) return { scene: sc.id, idx: i }; } return null; };
const ENDS = [...new Set(ctx.S.scenes.filter((s) => s.ending && s.ending.id).map((s) => s.ending.id))].filter((e) => e !== 'END-KG4');
const TARGET = 'END-DKN1';
const SHOT_DIR = process.env.SHOT_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });
let bad = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) bad += 1; };

(async () => {
  let pw; try { pw = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { pw = require('playwright'); }
  const server = await serve();
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const at = where('3-1-5') || { scene: 'C3-1', idx: 4 };
  const cur = { scene: at.scene, idx: at.idx, flags: { f_A1: 1 }, clues: ['c_test'], ans: {}, panel: {} };
  const open = async (endings, width = 390) => {
    const page = await (await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true })).newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((seed) => {
      if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_xmas_novel_v1', seed);
    }, { cur, endings, endAt: Object.fromEntries(endings.map((e) => [e, '2026-12-03T12:15:00.000Z'])) });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.waitForTimeout(1200);
    return { page, errors };
  };
  const saved = (page) => page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || 'null'); return v && v.cur ? { scene: v.cur.scene, idx: v.cur.idx, side: v.cur.flags && v.cur.flags.f_A1, clues: (v.cur.clues || []).length } : null; });
  const tap = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, sel);

  const store = (page) => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith('mh_xmas_novel')).sort().map((k) => [k, localStorage.getItem(k)])));
  const shot = async (page, name, w) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${name}-${w}x844.jpg`), type: 'jpeg', quality: 82 }); };
  try {
    for (const w of [390, 320]) {
      const { page, errors } = await open(ENDS, w);
      await page.locator('[data-xmas-novel-continue]').click(); await page.waitForTimeout(3000);
      const beforeAll = await store(page);
      const before = await saved(page);
      await page.locator('[data-xmas-novel-menu]').click(); await page.waitForTimeout(300);
      await page.locator('[data-xmas-novel-menu-endings]').click(); await page.waitForTimeout(500);
      await page.locator(`[data-xmas-novel-ending="${TARGET}"][data-seen]`).click(); await page.waitForTimeout(300);
      check(`① [${w}] 頁の窓に「分かれ道の手前から見返す」`, (await page.locator(`[data-xmas-novel-replay-branch="${TARGET}"]`).count()) === 1);
      await shot(page, 'replay-file', w);
      await page.locator(`[data-xmas-novel-replay-branch="${TARGET}"]`).click();
      await page.waitForTimeout(2500);
      await shot(page, 'replay-start', w);
      const startTxt = await page.evaluate(() => document.body.innerText.slice(0, 2000));
      let qOk = false; let midOk = true;
      for (let i = 0; i < 300; i += 1) {
        if (await page.evaluate(() => !!document.querySelector('[data-xmas-novel-guide-mark]'))) { qOk = true; break; }
        if (i % 20 === 5 && (await store(page)) !== beforeAll) midOk = false;
        if (!(await tap(page, '[data-xmas-novel-card]'))) await tap(page, '.mh-nv-stage');
        await page.waitForTimeout(120);
      }
      check(`② [${w}] 選択の窓で、この結末へ続く選択に光が付く`, qOk);
      const tagTxt = await page.evaluate(() => [...document.querySelectorAll('[data-xmas-novel-guide-tag]')].map((e) => e.textContent).join(','));
      const badge = await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-guide-on]'); return e ? e.textContent : ''; });
      check(`② [${w}] 光の札は「この道」、画面の札は「見返し中」`, /この道/.test(tagTxt) && badge === '見返し中', `${tagTxt} / ${badge}`);
      const guided = await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-person][data-xmas-novel-guide-mark]'); return e ? e.getAttribute('data-xmas-novel-person') : null; });
      check(`② [${w}] 2回目の推理の名指しの窓(きゅうこが光る)`, guided === 'kyuko', String(guided));
      await shot(page, 'replay-question', w);
      if (w === 390) {
        await tap(page, '[data-xmas-novel-person]:not([data-xmas-novel-guide-mark])'); await page.waitForTimeout(150);
        await tap(page, '[data-xmas-novel-decide]'); await page.waitForTimeout(300);
        const offTxt = await page.locator('[data-xmas-novel-guide-off]').innerText().catch(() => '');
        check('③ ほかを選ぶと「いまは見返しの途中です」で選べない', /いまは見返しの途中です/.test(offTxt) && (await page.locator('[data-xmas-novel-guide-off-go]').count()) === 0, offTxt.replace(/\s+/g, ' '));
        await shot(page, 'replay-off', w);
        await tap(page, '[data-xmas-novel-guide-off-back]'); await page.waitForTimeout(200);
        await tap(page, '[data-xmas-novel-person="kyuko"]'); await page.waitForTimeout(150);
        await tap(page, '[data-xmas-novel-decide]'); await page.waitForTimeout(300);
        let endId = null;
        for (let i = 0; i < 600; i += 1) {
          endId = await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-ending-card]'); return e ? e.getAttribute('data-xmas-novel-ending-card') : null; });
          if (endId) break;
          if (await page.evaluate(() => !!document.querySelector('[data-xmas-novel-guide-mark]'))) {
            await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-guide-mark]'); if (e) e.click(); });
            await page.waitForTimeout(150); await tap(page, '[data-xmas-novel-decide]');
          } else if (!(await tap(page, '[data-xmas-novel-card]'))) await tap(page, '.mh-nv-stage');
          if (i % 30 === 5 && (await store(page)) !== beforeAll) midOk = false;
          await page.waitForTimeout(90);
        }
        check('④ 光る選択で読み進めると「線を引いた頁」に着く', endId === TARGET, String(endId));
        await page.waitForTimeout(1500);
        await shot(page, 'replay-end', w);
        check('⑤ 見返しの間、事件簿の保存は変わらない', midOk && (await store(page)) === beforeAll);
        await tap(page, '[data-xmas-novel-replay-back]'); await page.waitForTimeout(2500);
        const after = await saved(page);
        check('⑥「読んでいた所へ戻る」で見返す前の続きへ', JSON.stringify(after) === JSON.stringify(before), `前 ${JSON.stringify(before)} 後 ${JSON.stringify(after)}`);
        check('⑥ 戻ったあと「見返し中」の札は消える', (await page.locator('[data-xmas-novel-guide-on]').count()) === 0);
      }
      check(`⑦ [${w}] 実行時エラーが無い`, errors.length === 0, errors[0] || '');
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `\n${bad}件のNGがあります` : '\nすべてOK');
  process.exit(bad ? 1 : 0);
})();
