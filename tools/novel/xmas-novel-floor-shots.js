#!/usr/bin/env node
// 事件簿の「館の間取り」(r1202-018)を、進み具合ごとに撮り、伏せ方を確かめる
// 使い方: node tools/novel/xmas-novel-floor-shots.js <出力ディレクトリ>        縦 390×844・横 844×390・横小 667×375
//         node tools/novel/xmas-novel-floor-shots.js <出力ディレクトリ> --tate  縦だけ
//  確かめること(ネタバレの線): 未読では目次の「館の間取り」が押せない / 第五章までは壁の中の通り道を描かない /
//  第七章(1回目の推理)までは屋根裏が「？」/ 真エンドまで読むと屋根裏が開く。最後に読む画面の≡からも開けるか
//  読んだ印は保存の read(場面ID:行ID)。起動後に台本(XMAS_NOVEL_SCRIPT)から、読んだことにする章の行の印を作って入れる
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const PORT = 8000 + Math.floor(Math.random() * 900);
const snap = (id) => ({ scene: `${id}-1`, idx: 0, flags: {}, clues: [], ans: {}, panel: {} });
const upTo = (n) => Array.from({ length: n + 1 }, (_, i) => `C${i}`);
//  want: 通り道(passage)・屋根裏(attic)が出ているか。off: 目次が押せないはず
const STAGES = [
  { name: '0-none', save: {}, off: true },
  { name: '1-ch1', save: { snaps: { C1: snap('C1') } }, readTo: ['C0', 'C1'], want: { passage: false, attic: false } },
  { name: '2-ch5', save: {}, readTo: upTo(5), want: { passage: false, attic: false } },
  { name: '3-ch7', save: {}, readTo: upTo(7), want: { passage: true, attic: false } },
  { name: '4-true', save: { endings: ['END-G'] }, readTo: 'all', want: { passage: true, attic: true }, inRead: true },
];
const VIEWS = process.argv.includes('--tate') ? [['tate', { width: 390, height: 844 }]]
  : [['tate', { width: 390, height: 844 }], ['yoko', { width: 844, height: 390 }], ['yokosmall', { width: 667, height: 375 }]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  let pw; try { pw = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { pw = require('playwright'); }
  const { chromium } = pw;
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0;
  const ng = (m) => { console.log(`NG: ${m}`); bad += 1; };
  try {
    for (const st of STAGES) for (const [vn, vp] of VIEWS) {
      const page = await (await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript((seed) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        if (!localStorage.getItem('mh_xmas_novel_v1')) put('mh_xmas_novel_v1', seed);
      }, { cur: null, ...st.save });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      if (st.readTo) {
        await page.evaluate(({ readTo, inRead }) => {
          const sv = JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || '{}');
          const read = [];
          (XMAS_NOVEL_SCRIPT.scenes || []).forEach((sc) => { if (readTo === 'all' || readTo.includes(sc.chapter)) (sc.rows || []).forEach((r) => { if (r && r.k) read.push(r.k); }); });
          const cur = inRead ? { scene: 'C1-2', idx: 0, flags: {}, clues: [], ans: {}, panel: {} } : null;
          localStorage.setItem('mh_xmas_novel_v1', JSON.stringify({ ...sv, read, cur }));
        }, { readTo: st.readTo, inRead: !!st.inRead });
      }
      await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
      const btn = page.locator('[data-xmas-novel-floor-open]');
      await btn.waitFor({ timeout: 8000 });
      if (st.off) {
        if (!(await btn.isDisabled())) ng(`${st.name} ${vn} 未読なのに目次の「館の間取り」が押せる`);
        await page.screenshot({ path: path.join(OUT, `${st.name}-menu-${vn}.jpg`), type: 'jpeg', quality: 80 });
      } else {
        await btn.click();
        await page.locator('[data-xmas-novel-floor]').waitFor({ timeout: 5000 });
        await page.waitForTimeout(400);
        const has = async (sel) => (await page.locator(sel).count()) > 0;
        const passage = await has('[data-xmas-novel-floor-passage=""]');
        const attic = await has('[data-xmas-novel-floor-room="attic"][data-on]');
        if (passage !== st.want.passage) ng(`${st.name} ${vn} 通り道 ${passage}(見込み ${st.want.passage})`);
        if (attic !== st.want.attic) ng(`${st.name} ${vn} 屋根裏 ${attic}(見込み ${st.want.attic})`);
        await page.screenshot({ path: path.join(OUT, `${st.name}-top-${vn}.jpg`), type: 'jpeg', quality: 80 });
        if (vn === 'tate') {
          for (const sec of ['attic', '2f', '1f']) await page.locator(`[data-xmas-novel-floor-sec="${sec}"]`).screenshot({ path: path.join(OUT, `${st.name}-${sec}.png`) });
          await page.locator('[data-xmas-novel-floor-notes]').screenshot({ path: path.join(OUT, `${st.name}-notes.png`) }).catch(() => {});
        }
        await page.locator('[data-xmas-novel-floor-back]').click();
        await page.waitForTimeout(300);
        if (st.inRead && vn === 'tate') {
          await page.locator('[data-xmas-novel-continue]').click();
          await page.waitForTimeout(800);
          for (let i = 0; i < 4 && await page.locator('[data-xmas-novel-card]').count(); i += 1) { await page.locator('[data-xmas-novel-card]').first().click({ force: true }); await page.waitForTimeout(700); }
          await page.locator('[data-xmas-novel-menu]').click({ timeout: 8000 });
          await page.locator('[data-xmas-novel-menu-floor]').click({ timeout: 5000 });
          await page.locator('[data-xmas-novel-floor][data-in-read]').waitFor({ timeout: 5000 });
          await page.waitForTimeout(400);
          await page.screenshot({ path: path.join(OUT, `${st.name}-inread-${vn}.jpg`), type: 'jpeg', quality: 80 });
          await page.locator('[data-xmas-novel-floor-back]').click();
          await page.waitForTimeout(300);
          if (await page.locator('[data-xmas-novel-floor]').count()) ng(`${st.name} 読む画面で閉じても残る`);
        }
      }
      console.log(`${errors.length ? 'NG' : 'OK'}: ${st.name} ${vn}${errors.length ? ` エラー ${errors[0]}` : ''}`);
      if (errors.length) bad += 1;
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `NG ${bad} 件` : 'OK: 館の間取りの伏せ方と開き方');
  process.exit(bad ? 1 : 0);
})();
