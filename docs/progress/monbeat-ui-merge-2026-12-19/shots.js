#!/usr/bin/env node
// モンヒロビートの画面の作り直し4件(ぽっけ・社長 12/19 OK)を本体に入れる前後で、同じ画面を同じ条件で撮る。
//   node docs/progress/monbeat-ui-merge-2026-12-19/shots.js --out <フォルダ> [--sizes 390x844,320x568,844x390] [--which mode,picker,options,result]
//   モード選び → ソロの曲選び → 設定(曲選びの歯車)→ 1曲(音を止めた時計を終わりまで進めて)結果。保存は撮るブラウザの中だけ。Supabase は空の返事
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const seeds = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', 'tmp-shots')); fs.mkdirSync(OUT, { recursive: true });
const SIZES = opt('--sizes', '390x844,320x568,844x390').split(',').map((s) => s.split('x').map(Number));
const WHICH = opt('--which', 'mode,picker,options,result').split(',');
const PORT = 8100 + Math.floor(Math.random() * 800);
let playwright; try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const INIT = () => {
  if (sessionStorage.getItem('mh_ms_seeded')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_intro_done', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_dungeon_intro_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
  put('mh_rhythm_hell_story_seen_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
  window.__mhSupabaseStubbed = true; sessionStorage.setItem('mh_ms_seeded', '1');
};
// 曲の時計: 鳴り始めた曲を覚え、あとで終わりまで進める(結果の画面を早く出すため。点はノーツを叩かないので MISS ばかり)
const CLOCK = () => {
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const r = desc.get.call(this); const f = window.__mhSkip; return f && f.ctx === this ? r + f.add : r; } });
  const st = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 20 && document.querySelector('[data-rhythm-play-area]')) window.__mhSongCtx = this.context; return st.apply(this, a); };
};
(async () => {
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  let bad = 0;
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.route(/supabase\.co|functions\/v1|rest\/v1/, (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(INIT); await page.addInitScript(CLOCK);
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    const ev = (fn, a) => page.evaluate(fn, a).catch(() => null);
    const clickText = (s) => ev((src) => { const rx = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, s);
    const shot = (nm) => page.screenshot({ path: path.join(OUT, `${nm}-${tag}.png`) });
    const wait = (sel, ms = 20000) => page.locator(sel).first().waitFor({ timeout: ms }).then(() => true).catch(() => false);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    for (let i = 0; i < 120; i++) { if (await page.locator('main.mh-home-scene').count()) break; await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(500); }
    await page.waitForTimeout(2000);
    for (let i = 0; i < 12; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    await ev(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    const ok1 = await wait('[data-rhythm-mode-select]', 40000); await page.waitForTimeout(2500);
    if (WHICH.includes('mode')) await shot('mode');
    console.log(`${tag} モード選び: ${ok1 ? 'OK' : '★出ない'}`);
    await ev(() => document.querySelector('[data-rhythm-mode-solo]')?.click());
    const ok2 = await wait('main[data-rhythm-demo-home]', 20000); await page.waitForTimeout(2500);
    for (let i = 0; i < 6; i++) { if (!(await clickText('^(閉じる|OK|次へ|とじる|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    if (WHICH.includes('picker')) await shot('picker');
    console.log(`${tag} 曲選び: ${ok2 ? 'OK' : '★出ない'}`);
    if (WHICH.includes('options')) {
      await ev(() => document.querySelector('[data-rhythm-demo-options]')?.click());
      await page.waitForTimeout(2000); await shot('options');
      // 4層の確かめ: 中だけを巻き、上の見出し・タブ・下のボタンが動かないか
      const layer = await ev(async () => { const q = (s) => document.querySelector(s); const r = (s) => { const e = q(s); return e ? Math.round(e.getBoundingClientRect().top) : null; };
        const sc = q('[data-rhythm-options-scroll]'); if (!sc) return 'スクロールの層なし';
        const before = [r('[data-rhythm-options-bar]'), r('[data-rhythm-options-tabs]'), r('[data-rhythm-options-actions]')];
        const canScroll = sc.scrollHeight > sc.clientHeight + 4; sc.scrollTop = 400; await new Promise((x) => setTimeout(x, 300)); const moved = Math.round(sc.scrollTop);
        const after = [r('[data-rhythm-options-bar]'), r('[data-rhythm-options-tabs]'), r('[data-rhythm-options-actions]')];
        const foot = q('[data-rhythm-options-actions]').getBoundingClientRect(); const docScroll = document.scrollingElement.scrollTop;
        const ok = canScroll && moved > 0 && JSON.stringify(before) === JSON.stringify(after) && Math.abs(foot.bottom - innerHeight) <= 2 && docScroll === 0;
        sc.scrollTop = 0; return `${ok ? '4層OK' : '★4層でない'} 巻ける=${canScroll} 巻いた=${moved} 上と下の位置 ${JSON.stringify(before)}→${JSON.stringify(after)} 下のボタンの下端=${Math.round(foot.bottom)}/${innerHeight} 画面全体の巻き=${docScroll}`; });
      console.log(`${tag} 設定の4層: ${layer}`);
      const tabs = await ev(() => [...document.querySelectorAll('[role="tab"], [data-rhythm-options-tab]')].filter((b) => b.offsetParent).map((b) => (b.innerText || '').trim()));
      console.log(`${tag} 設定: タブ ${JSON.stringify(tabs)}`);
      for (let i = 1; i < Math.min(4, (tabs || []).length); i++) { await ev((k) => [...document.querySelectorAll('[role="tab"], [data-rhythm-options-tab]')].filter((b) => b.offsetParent)[k]?.click(), i); await page.waitForTimeout(800); await shot(`options-tab${i}`); }
      if (!(await clickText('^(← ?)?(戻る|もどる|保存せずに戻る|閉じる)$'))) await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(1200); for (let i = 0; i < 3; i++) { if (!(await clickText('^(保存しないで戻る|破棄|戻る)$'))) break; await page.waitForTimeout(600); }
      await wait('main[data-rhythm-demo-home]', 10000); await page.waitForTimeout(1200);
    }
    if (WHICH.includes('result')) {
      // 今選ばれている曲で始める(決定)→ 曲が鳴ったら時計を終わりへ進める
      await ev(() => { const b = document.querySelector('[data-rhythm-demo-play], [data-rhythm-song-play]') || [...document.querySelectorAll('main[data-rhythm-demo-home] button')].find((x) => /^(決定|PLAY|プレイ|演奏する|スタート)/.test((x.innerText || '').trim())); b?.click(); });
      for (let i = 0; i < 10 && !(await page.locator('[data-rhythm-play-area]').count()); i++) { await page.waitForTimeout(800); await clickText('^(はじめる|スタート|OK|決定|演奏する|プレイ)'); }
      const playing = await wait('[data-rhythm-play-area]', 20000);
      for (let i = 0; i < 60 && !(await ev(() => !!window.__mhSongCtx)); i++) await page.waitForTimeout(300);
      await page.waitForTimeout(2500);
      await ev(() => { if (window.__mhSongCtx) window.__mhSkip = { ctx: window.__mhSongCtx, add: 600 }; });
      const res = await wait('[data-rhythm-result]', 60000); await page.waitForTimeout(6000);
      for (let i = 0; i < 20; i++) { const sk = await ev(() => { const b = document.querySelector('[data-rhythm-result-skip]') || [...document.querySelectorAll('[data-rhythm-result] button')].find((x) => /^(スキップ|SKIP|タップで)/.test((x.innerText || '').trim())); if (b) { b.click(); return true; } return false; }); if (!sk) break; await page.waitForTimeout(500); }
      await page.waitForTimeout(2500); await shot('result');
      const sc = await ev(() => (document.querySelector('[data-rhythm-result-score]') || {}).textContent || '');
      console.log(`${tag} 結果: 演奏 ${playing ? 'OK' : '★入れない'}・結果 ${res ? 'OK' : '★出ない'}・点 ${sc}・ソロの札 ${await ev(() => document.querySelector('[data-rhythm-result]')?.getAttribute('data-mb-ticket') || 'なし')}`);
      if (!res) bad += 1;
    }
    if (errors.length) { console.log(`${tag} ★エラー: ${errors.slice(0, 2).join(' / ')}`); bad += 1; }
    await ctx.close();
  }
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
})();
