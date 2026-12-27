// live.js <写し> <ok|full>: 本物の画面で、助手を呼んで1曲(full は2曲)最後まで遊び、節目の券・育ち・控えを端末の保存で見る(1曲 約200秒)
//   OUT=<置き場> node live.js <写し> ok   先に call.js(助手を選んで呼ぶ所)を <置き場> へ写す。結果は「◯曲目 結果」の行
const [, , ROOT, MODE] = process.argv; const path = require('path'), fs = require('fs'), http = require('http');
const playwright = require(path.join(ROOT, 'tools/node_modules/playwright')); const { passTitle } = require(path.join(ROOT, 'tools/boot/pass-boot'));
const src = fs.readFileSync(path.join(ROOT, 'tools/mode/rhythm-multi-no-song-check.js'), 'utf8');
const FAKE_WS = eval('(' + /const FAKE_WS = (\(\) => \{[\s\S]*?\n\});/.exec(src)[1] + ')');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a); const T0 = Date.now();
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } const st = fs.statSync(f), m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''); const h = { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' }; if (m) { const a = +m[1], b = m[2] ? +m[2] : st.size - 1; r.writeHead(206, { ...h, 'Content-Range': `bytes ${a}-${b}/${st.size}`, 'Content-Length': b - a + 1 }); fs.createReadStream(f, { start: a, end: b }).pipe(r); } else { r.writeHead(200, { ...h, 'Content-Length': st.size }); fs.createReadStream(f).pipe(r); } });
  await new Promise(r => server.listen(0, r)); const PORT = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route(u => !/^http:\/\/localhost/.test(u.href) && /^https?:/.test(u.protocol), r => r.abort());
  await ctx.addInitScript(FAKE_WS); await ctx.addInitScript(require(path.join(ROOT, 'tools/boot/quiet-boot-seed')).eventStorySeed());
  await ctx.addInitScript(() => { if (localStorage.getItem('seeded')) return; localStorage.setItem('seeded', '1'); const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', 'ためし'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_hell_story_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_level_cap_compensation_notice_seen_v1']) put(k, true);
    put('mh_assistant_selected_v1', 'mua'); put('mh_owned_items', { session_ticket: 4, buddy_trait_seed: 1 }); let e = 0; for (let l = 1; l < 35; l++) e += Math.round(6 + 1.2 * l); put('mh_rhythm_assistant_session_v1', { mons: { mua: { exp: e - 1 } }, talk: 'all' }); });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  const snap = () => page.evaluate(() => { const g = k => JSON.parse(localStorage.getItem(k) || 'null'); const it = g('mh_owned_items') || {}, s = ((g('mh_rhythm_assistant_session_v1') || {}).mons || {}).mua || {}, b = g('mh_rhythm_buddy_v1') || {}; return { 券: it.session_ticket, exp: s.exp, 印: s.rewarded, 曲数: s.lives, 控え: (b.calls || []).map(c => [c.kind, c.assistantId, c.paid, c.started]), 無料: b.used }; });
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`); await page.waitForFunction(() => document.body?.innerText.includes('TAP TO START'), null, { timeout: 60000 });
  await page.getByText('TAP TO START').click(); await page.waitForTimeout(2500); await passTitle(page); await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__iv = setInterval(() => { const d = document.querySelector('[role=dialog]'); if (!d || d.querySelector('[data-rhythm-buddy-sheet]') || d.closest('[data-rhythm-buddy-sheet]')) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]') || [...d.querySelectorAll('button')].find(x => /受け取|閉じる|とじる|OK|(?:始|はじ)める|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 250); });
  await page.waitForFunction(() => document.querySelector('button[data-home-fac="rhythm"]') && !document.querySelector('[role=dialog]'), null, { timeout: 40000 });
  await page.locator('button[data-home-fac="rhythm"]').click(); await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 }); await page.waitForTimeout(800); log('はじめ', JSON.stringify(await snap()));
  await page.evaluate(() => clearInterval(window.__iv));
  await page.locator('[data-rhythm-multi-free]').click(); await page.locator('[data-rhythm-multi-free-create]').click(); await page.waitForSelector('[data-rhythm-multi-room-code]', { timeout: 15000 });
  await page.waitForFunction(() => RHYTHM_MULTI.canSummon(), null, { timeout: 15000 }); await page.evaluate(() => { [...document.querySelectorAll('[data-rhythm-buddy-open]')].find(b => b.getClientRects().length).click(); }); await page.waitForTimeout(800);
  await page.screenshot({ path: `${process.env.OUT}/${MODE}-sheet.png` }); log('窓', (await page.evaluate(() => document.querySelector('[data-rhythm-buddy-sheet]')?.innerText || '')).replace(/\n/g, '|').slice(0, 300));
  if (process.env.STOP === 'sheet') { log(await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-buddy-sheet] button')].map(b => b.getAttributeNames().filter(n => /data|aria/.test(n)).map(n => n + '=' + b.getAttribute(n)).join(' ') + ':' + b.innerText.replace(/\n/g, '/')).join('\n'))); return browser.close(), server.close(); }
  await require(process.env.OUT + '/call.js')(page, log); await page.waitForTimeout(800); log('呼んだ', JSON.stringify(await snap()), JSON.stringify(await page.evaluate(() => RHYTHM_MULTI.view().myCpus)));
  let short = await page.evaluate(() => rhythmDemoSongs(RHYTHM_SONGS).map(s => [Number(s.playDurationMs) || Math.min(...Object.values(s.difficulties || {}).map(d => Number(d && d.durationMs) || 1e9)), s.songId]).filter(x => x[0] > 0 && x[0] < 1e9).sort((a, b) => a[0] - b[0])[0]); if (!short) short = [0, 'rose_short']; log('いちばん短い曲', short);
  const song = async (n, before) => {
    for (let i = 0; i < 80 && !(await page.locator('[data-rhythm-tap-test]').count()); i++) { await page.evaluate(id => { const v = RHYTHM_MULTI.view(); if (v && v.room.phase === 'select') { try { RHYTHM_MULTI.pick(id); } catch (_) {} } const c = s => document.querySelector(s)?.click(); c('[data-rhythm-demo-start]'); c('[data-rhythm-multi-ready]'); }, short[1]); await page.waitForTimeout(700); }
    log(n + '曲目 始まった', JSON.stringify(await page.evaluate(() => { const v = RHYTHM_MULTI.view(); return [v.room.phase, v.room.songId]; }))); await page.waitForTimeout(6000); log('控え', JSON.stringify((await snap()).控え)); if (before) await before();
    for (let i = 0; i < 60; i++) { if (await page.locator('[data-rhythm-multi-result-row]').count()) break; if (i % 3 === 0) { log('途中', JSON.stringify(await page.evaluate(() => [window.__mhTestHooks?.rhythmSongMs?.(), !!document.querySelector('[data-rhythm-tap-test]'), !!document.querySelector('[data-rhythm-result]'), [...document.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.innerText.trim().slice(0, 12)).filter(Boolean).slice(0, 8)]))); await page.screenshot({ path: `${process.env.OUT}/${MODE}-mid.png` }); }
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(x => x.offsetParent && /^(ルームへ戻る|ルームへ|みんなの結果|結果へ|みんなの結果へ|次へ)/.test(x.innerText.trim())); if (document.querySelector('[data-rhythm-result]') && b.length) b[0].click(); }); await page.waitForTimeout(4000); }
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${process.env.OUT}/${MODE}-result${n}.png` });
    log(n + '曲目 結果', JSON.stringify(await snap()), '札:', await page.evaluate(() => document.querySelector('[data-rhythm-assist-growth]')?.innerText.replace(/\n/g, ' ')), '知らせ:', await page.evaluate(() => document.querySelector('[data-storage-trouble]')?.innerText.replace(/\n/g, ' ')));
  };
  const next = async () => { await page.evaluate(() => document.querySelector('[data-rhythm-multi-result-next]')?.click()); await page.waitForTimeout(2500); };
  if (MODE === 'full') {
    await song(1, async () => { const n = await page.evaluate(() => { let s = 1 << 20, i = 0; while (s >= 1) { try { localStorage.setItem('zz_fill_' + i, 'x'.repeat(s)); i++; } catch (_) { s = Math.floor(s / 2); } } return i; }); log('いっぱいにした', n); });
    await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('zz_fill_')).forEach(k => localStorage.removeItem(k))); await page.evaluate(() => [...document.querySelectorAll('[data-storage-trouble] button')].find(b => /空き/.test(b.innerText))?.click()); await page.waitForTimeout(1500); log('空きを作るのあと', JSON.stringify(await snap()), '知らせ:', await page.evaluate(() => document.querySelector('[data-storage-trouble]')?.innerText));
    await next(); await song(2); await next();
  } else { await song(1); await next(); }
  await page.waitForTimeout(1500); log('次へのあと', JSON.stringify(await snap())); log('画面のエラー', errs.slice(0, 3)); await browser.close(); server.close();
})().catch(e => { console.log('NG', String(e).slice(0, 600)); process.exit(1); });
