#!/usr/bin/env node
// 「TAP TO START」を押した後、HOME の見えている絵がそろってから扉が開くかを実ブラウザで見る(2027-01-01 r1226-783 社長「その画面になってなにもうつらないの微妙」)。
//   node tools/boot/home-door-art-check.js
//  ① 絵が遅い(1枚0.5秒)時: 扉が開いた時に、見えている <img> が全部描けている
//  ② 絵がいつまでも届かない時: 閉じ込めない。押してから7秒以内に扉が開いて HOME を使える
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let mode = 'fast'; const slow = /images\/(home-refresh\/home|home-expedition|story-bg)\//;
const server = http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, rel), go = () => { if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); };
  if (!slow.test(rel) || mode === 'fast') return go(); if (mode === 'slow') setTimeout(go, 500); // 'never' は返事をしない
});
let bad = 0; const check = (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); };
const seed = () => { if (localStorage.getItem('mh_breeder_name')) return; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true); };
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await playwright.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    for (const [m, name] of [['slow', '絵が遅い時'], ['never', '絵が届かない時']]) {
      mode = m; const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', isMobile: true, hasTouch: true }); await ctx.route((u) => u.origin !== origin, (r) => r.abort()); await ctx.addInitScript(seed);
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(`${origin}/monster-hero/index.html`, { waitUntil: 'commit' });
      const btn = (re) => page.locator('button', { hasText: re }).first(); await btn(/画面をタップ/).click({ timeout: 90000, force: true }); await btn(/TAP TO START/).waitFor({ timeout: 20000 });
      await page.evaluate(() => { const t0 = performance.now(); window.__d = null; let had = false; const see = () => { const door = document.querySelector('[data-boot-door-opening]'), opened = door ? door.style.clipPath : had; if (door) had = true; if (had && opened) { const miss = [...document.querySelectorAll('#root img')].filter((e) => { const r = e.getBoundingClientRect(); return e.src && r.width > 4 && r.bottom > 0 && r.top < innerHeight && !(e.complete && e.naturalWidth); }); window.__d = { at: Math.round(performance.now() - t0), miss: miss.map((e) => e.src.split('/').pop().split('?')[0]), home: !!document.querySelector('.mh-home-refresh-nav') }; } else requestAnimationFrame(see); }; see(); });
      await btn(/TAP TO START/).dispatchEvent('pointerdown'); await page.waitForFunction(() => window.__d, null, { timeout: 15000 }).catch(() => {}); const d = await page.evaluate(() => window.__d);
      if (m === 'slow') check(`${name}: 見えている絵がそろってから扉が開く`, !!d && d.home && !d.miss.length, d ? `押して ${d.at}ms・足りない絵 ${d.miss.length}枚 ${d.miss.slice(0, 4)}` : '開かない');
      else check(`${name}: 7秒以内に扉が開き、HOME を使える`, !!d && d.home && d.at < 7000, d ? `押して ${d.at}ms` : '開かない');
      if (m === 'slow') {
        // 見た目の上書きの順番: tailwind.css → 最初に描く分 → 大きい style → ゲームが後から足した物。body に大きい style が残っていると逆になる(2027-01-01)
        const order = await page.evaluate(() => { const all = [...document.querySelectorAll('link[rel=stylesheet],style')], at = (e) => all.indexOf(e), big = all.filter((e) => e.tagName === 'STYLE').sort((a, b) => b.textContent.length - a.textContent.length).find((e) => /共通の視覚言語/.test(e.textContent)), first = document.getElementById('mh-boot-first-css'), added = [...document.head.querySelectorAll('style')].filter((e) => e !== big && e !== first); return { parent: big && big.parentNode.tagName, tail: at(document.querySelector('link[href^="tailwind.css"]')), first: at(first), big: at(big), added: added.length, early: added.filter((e) => at(e) < at(big)).length }; });
        check('見た目の上書きの順番が、tailwind → 最初に描く分 → 正本 → ゲームが後から足す物', order.parent === 'HEAD' && order.tail < order.first && order.first < order.big && order.added > 0 && !order.early, JSON.stringify(order));
      }
      check(`${name}: エラーが出ない`, !errs.length, errs.slice(0, 2).join(' / ')); await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `NG ${bad} 件` : 'すべてOK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
