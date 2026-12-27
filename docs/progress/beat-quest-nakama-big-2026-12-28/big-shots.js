#!/usr/bin/env node
// ビートクエストの大きい見せ場(39-beat-quest-story-big.jsx)を、時間を決めて撮る。動きを止めて時刻を入れるので、重い時でも同じ絵になる
//   PICK=Tiger SIZES=844x390,390x844,320x568 AT=700,1400,2200,3300 OUT=<フォルダ> node docs/progress/beat-quest-nakama-big-2026-12-28/big-shots.js
//   FPS=30 を付けると、AT の代わりに頭から終わりまでの1コマずつ(動画用)。BIG=ep5:three のように場面をしぼれる。ROT=1 で回した横。NAME=<名前> で仲間に付けた名前を入れる
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../../..'), seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const E = process.env, OUT = E.OUT, PORT = Number(E.PORT) || 49251, SCALE = Number(E.SCALE) || 1;
const SIZES = (E.SIZES || '844x390,390x844,320x568').split(',').map((s) => s.split('x').map(Number)), AT = (E.AT || '700,1400,2200,3300').split(',').map(Number);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => server.listen(PORT, r)); fs.mkdirSync(OUT, { recursive: true });
  const { chromium } = require('playwright'), browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: { width: SIZES[0][0], height: SIZES[0][1] }, hasTouch: true, deviceScaleFactor: SCALE })).newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (t) => t.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1'); const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', 'ブリーダー'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1']) put(k, true);
      put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); localStorage.setItem('mh_beat_quest_preview_proto', '1'); });
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 100 && !(await page.locator('.mh-home-player').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 300 }).catch(() => {}); await page.waitForTimeout(200); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-hub]', { state: 'attached', timeout: 30000 });
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click()); await page.waitForSelector('[data-event-story]', { timeout: 30000 });
    await page.evaluate(() => Object.defineProperty(document, 'hidden', { get: () => !!window.__hold })); // 自分で次へ進むのを、撮る間だけ止める
    if (E.ROT) await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(90)); // 縦の端末のまま、ボタンで横に回した形
    const bad = [];
    for (const pick of (E.PICK || 'Tiger').split(',')) for (const spec of (E.BIG || 'ep3:join,ep5:three,ep5:join').split(',')) {
      const [ep, kind] = spec.split(':');
      await page.evaluate(([pick, ep, name]) => { window.__hold = true; const m = beatQuestStarterMatesOf(pick), st = BEAT_QUEST_STORE.get(); st.starter = { v: 1, pick, joined: ep === 'ep3' ? m.slice(0, 1) : m }; if (name) st.party = { ...st.party, look: Object.fromEntries([pick, ...m].map((sp) => [sp, { name }])) }; window.mhBeatQuestPlayStory(`bq_ch1_${ep}_end`); }, [pick, ep, E.NAME || '']);
      for (let i = 0; i < 90 && !(await page.locator(`[data-bq-big="${kind}"]`).count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].filter((x) => !/^スキップ/.test(x.textContent.trim())).pop(); if (b) b.click(); }); await page.waitForTimeout(40); }
      if (!(await page.locator(`[data-bq-big="${kind}"]`).count())) { bad.push(`${pick} ${spec} 出ない`); continue; }
      await page.waitForTimeout(250); // 絵が焼けるまで
      await page.evaluate(() => { window.__anims = document.querySelector('[data-event-story]').getAnimations({ subtree: true }); }); // 終わった動きは一覧から消えるので、先に全部つかんでおく
      const set = (ms) => page.evaluate((ms) => new Promise((ok) => { window.__anims.forEach((a) => { try { a.pause(); a.currentTime = ms; } catch (_) {} }); requestAnimationFrame(() => requestAnimationFrame(ok)); }), ms);
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
        const total = await page.evaluate((k) => BEAT_QUEST_BIG_MS[k], kind), list = E.FPS ? Array.from({ length: Math.round((total / 1000) * E.FPS) }, (_, i) => (i * 1000) / E.FPS) : AT;
        for (const [i, ms] of list.entries()) { await set(ms); await page.screenshot(E.FPS ? { path: `${OUT}/${w}-${pick}-${ep}-${kind}-f${String(i).padStart(4, '0')}.jpg`, quality: 92, type: 'jpeg' } : { path: `${OUT}/${w}-${pick}-${ep}-${kind}-${ms}.png` }); }
        await set(total); // 板の字が画面の中に収まっているか
        const r = await page.evaluate(() => { const p = document.querySelector('[data-bq-big] .sign p').getBoundingClientRect(), t = [...document.querySelectorAll('[data-bq-big] .sign span')].map((x) => x.getBoundingClientRect()); return { ok: p.left >= 0 && p.right <= innerWidth && p.top >= 0 && t.every((q) => q.left >= p.left + 8 && q.right <= p.right - 8), p: [p.left, p.top, p.right, p.bottom].map(Math.round), text: document.querySelector('[data-bq-big] .sign').innerText.replace(/\n/g, '/') }; });
        console.log(w, h, pick, spec, r.ok ? 'OK' : 'はみ出し', r.p.join(','), r.text); if (!r.ok) bad.push(`${w} ${pick} ${spec}`);
      }
    }
    console.log('エラー', errors.length, errors.slice(0, 2), '| 直す所', bad.length, bad.join(' / '));
  } finally { await browser.close(); server.close(); }
})();
