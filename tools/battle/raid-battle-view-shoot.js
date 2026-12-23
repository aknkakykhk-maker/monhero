#!/usr/bin/env node
// 黒いサンタのレイドバトルの戦闘画面を、実際のブラウザで止め絵にする(r1206-022 社長「画面がみづらい」)。
//   デバッグ画面の「黒いサンタの段階で戦う」から入り、オートで数ターン進めて(状態の印・強化・連携が付いた所で)止めて撮る。
//   通信は全部差し替える(本物へ書かない)。
//
//   node tools/battle/raid-battle-view-shoot.js <出力フォルダ> [--tag before] [--sizes 390x844,320x568,844x390] [--tier 3] [--secs 14]
//   出力: <出力フォルダ>/raid-<幅>x<高さ>-<tag>.png と、測った値(字の小ささ・切れ・はみ出し)を1行ずつ。最後の行に OK/NG
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const { eventStorySeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8937;
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : 'docs/progress/battle-readable-2026-12-06');
const TAG = opt('--tag', 'after');
const SIZES = opt('--sizes', '390x844,320x568,844x390').split(',').map((s) => s.split('x').map(Number));
const TIER = opt('--tier', '3');
const SECS = Number(opt('--secs', '14'));
// --film: オートで進めながら、ダメージ・回復・連撃などの数字が出ている瞬間だけを続けて撮る(<出力>/film-<幅>x<高さ>-<tag>-NN.png・1倍の解像度)
const FILM = args.includes('--film');
const FILM_MAX = Number(opt('--frames', '14'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が無い'); process.exit(0); }
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let ng = 0;
  try {
    for (const [w, h] of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.addInitScript(() => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
        put('mh_unlocked_monsters', ['Mocchi', 'Mitarashi', 'Pixie', 'Mia', 'Pandora', 'Suezo']);
        window.__mhSupabaseStubbed = true;
      });
      await page.addInitScript(eventStorySeed());
      await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
      await page.route('**/rest/v1/**', (route) => route.fulfill({ status: route.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル' }).first().waitFor({ timeout: 30000 });
      for (let i = 0; i < 6; i++) {
        const btn = page.getByRole('button', { name: /閉じる|あとで|OK/ }).first();
        if (!(await btn.isVisible().catch(() => false))) break;
        await btn.dispatchEvent('click').catch(() => {});
        await page.waitForTimeout(250);
      }
      await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
      await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
      await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
      await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
      await page.locator('footer button[aria-label=""]').dispatchEvent('click');
      await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
      await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
      await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
      await page.locator('[data-raid-jack-debug]').waitFor({ timeout: 20000 });
      await page.locator('[data-raid-fight-tier]').selectOption(TIER);
      await page.locator('[data-raid-xmas-fight-start]').dispatchEvent('click');
      await page.locator('[data-battle-controls]').waitFor({ timeout: 30000 });
      await page.locator('[data-raid-xmas-chain]').waitFor({ timeout: 30000 });
      await page.waitForTimeout(1500);
      if (FILM) {
        await page.locator('[data-battle-auto-button]').first().dispatchEvent('click').catch(() => {});
        let last = '', n = 0, hiddenTotal = 0; const t0 = Date.now();
        while (n < FILM_MAX && Date.now() - t0 < SECS * 1000) {
          const sig = await page.evaluate(() => [...document.querySelectorAll('[data-enemy-popup],[data-tactics-slot-fx] *,[data-tactics-slot-popups] > div,[data-tactics-board-popups] > div,[data-enemy-fx-chip]')]
            .filter((el) => el.children.length === 0 && (el.textContent || '').trim()).map((el) => el.textContent.trim()).join('|'));
          if (sig && sig !== last) {
            last = sig; n += 1;
            await page.screenshot({ path: path.join(OUT, `film-${w}x${h}-${TAG}-${String(n).padStart(2, '0')}.png`), scale: 'css' });
            // 数字がほかの物の裏に隠れていないか: 数字の真ん中でいちばん手前にある物を調べる(数字は押せない作りなので、その間だけ押せるようにして測る)
            const hidden = await page.evaluate(() => {
              const out = [];
              document.querySelectorAll('[data-enemy-popup],[data-tactics-slot-fx] span,[data-tactics-slot-popups] > div,[data-tactics-board-popups] > div,[data-enemy-fx-chip]').forEach((el) => {
                if (el.children.length && !el.matches('[data-tactics-slot-popups] > div')) return;
                const t = (el.textContent || '').trim(); if (!t) return;
                const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
                const chain = []; for (let x = el; x && x !== document.body; x = x.parentElement) { chain.push([x, x.style.pointerEvents]); x.style.pointerEvents = 'auto'; }
                const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 3, r.top + r.height / 2], [r.right - 3, r.top + r.height / 2]];
                const cover = pts.map(([x, y]) => (x < 0 || y < 0 || x > innerWidth || y > innerHeight) ? '画面の外' : (() => { const top = document.elementFromPoint(x, y); return !top || el.contains(top) || top.contains(el) ? null : (top.getAttribute('aria-label') || [...top.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name).join(',') || top.tagName + '.' + String(top.className).slice(0, 40)); })()).filter(Boolean);
                chain.forEach(([x, v]) => { x.style.pointerEvents = v; });
                if (cover.length) out.push(`「${t.slice(0, 12)}」← ${cover[0]}`);
              });
              return out;
            });
            console.log(`  ${n}: ${sig.slice(0, 90)}${hidden.length ? '  ★隠れ: ' + hidden.join(' / ').slice(0, 200) : ''}`);
            hiddenTotal += hidden.length;
          }
          await page.waitForTimeout(120);
        }
        console.log(`${w}x${h} ${TAG}: 数字が出た場面 ${n} 枚 / 裏に隠れた数字 ${hiddenTotal} / エラー ${errors.length}${errors.length ? ' ' + errors[0].slice(0, 160) : ''}`);
        if (errors.length) ng++;
        await ctx.close();
        continue;
      }
      // オートで進めて、状態の印・強化・連携が付いた所で止める
      await page.locator('[data-battle-auto-button]').first().dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(SECS * 1000);
      await page.locator('[data-battle-auto-button]').first().dispatchEvent('click').catch(() => {});
      // 自分の番(カードを選べる所)まで待つ
      for (let i = 0; i < 40; i++) {
        const idle = await page.evaluate(() => { const b = document.querySelector('[data-battle-action]'); return !!b && /カードを選ぶ/.test(b.textContent || '') && !!document.querySelector('[data-enemy-intent]') && !document.querySelector('[data-raid-growth-banner]'); });
        if (idle) break;
        await page.waitForTimeout(500);
      }
      await page.waitForTimeout(600);
      const file = path.join(OUT, `raid-${w}x${h}-${TAG}.png`);
      await page.screenshot({ path: file });
      // 測る: 見えている字のうち 10px 未満の数・枠で切れている字(省略の…を含む)・横のはみ出し
      const m = await page.evaluate(() => {
        const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden'; };
        let small = 0, clipped = 0; const smallEx = [], clipEx = [];
        document.querySelectorAll('[data-battle-header],[data-enemy-bar],[data-battle-field],[data-ally-status],[data-hand-area],[data-tactics-look]').forEach((root) => root.querySelectorAll('*').forEach((el) => {
          if (!vis(el)) return;
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
          if (!own) return;
          const fs = parseFloat(getComputedStyle(el).fontSize);
          if (fs < 9.9) { small++; if (smallEx.length < 8) smallEx.push(`${fs}px「${el.textContent.trim().slice(0, 10)}」`); }
          if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') { clipped++; if (clipEx.length < 8) clipEx.push(`「${el.textContent.trim().slice(0, 12)}」`); }
        }));
        return { small, smallEx, clipped, clipEx, overflowX: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      console.log(`${w}x${h} ${TAG}: 10px未満の字 ${m.small}(${m.smallEx.join(' ')}) / 切れている字 ${m.clipped}(${m.clipEx.join(' ')}) / 横はみ出し ${m.overflowX ? 'あり' : 'なし'} / エラー ${errors.length}${errors.length ? ' ' + errors[0].slice(0, 160) : ''}`);
      if (errors.length || m.overflowX) ng++;
      await ctx.close();
    }
  } catch (e) { console.log('NG: 通しで動かない — ' + String(e && e.message || e).slice(0, 300)); ng++; }
  finally { await browser.close(); server.close(); }
  console.log(ng ? `NG ${ng} 件` : 'OK');
  process.exit(ng ? 1 : 0);
})();
