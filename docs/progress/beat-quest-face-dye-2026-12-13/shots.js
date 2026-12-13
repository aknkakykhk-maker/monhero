#!/usr/bin/env node
// ビートクエストのマスモンの絵(選ぶ窓の札・入口の立ち絵と枠の顔・戦いの画面)を撮り、選ぶ窓を開いた前後のメモリを測る
// (2026-12-13 社長「モンスターが全身だったり顔アイコンだったり／染色が反映されてない」)
//   node docs/progress/beat-quest-face-dye-2026-12-13/shots.js --out <フォルダ> [--sizes 390x844,320x568,844x390] [--tag before|after] [--battle]
// 計測用のブラウザの中だけに、見る印と、全種族ぶんの染めた育てたマスモン(社長のマスモンのまね)と、染めた子3体の隊を入れる
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const pw = require(path.join(ROOT, 'tools/node_modules/playwright'));
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', 'shots')); const TAG = opt('--tag', 'now');
const SIZES = opt('--sizes', '390x844,320x568,844x390').split(',').map((s) => s.split('x').map(Number));
const BATTLE = args.includes('--battle');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8000 + Math.floor(Math.random() * 900);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '')); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });

// 社長の写真の名前に寄せた育てたマスモン(種族はまね)。色は部位ごとに(custom:色相:彩度:明るさ。15-dye-and-art.jsx の色id)
const MASU = [['Tiger', 'ライガー', ['custom:217:76:96', 'custom:50:72:99', null]], ['Pixie', 'ピクシー', ['custom:329:53:96', null, 'custom:255:44:98']], ['Mocchi', 'モッチー', ['custom:142:83:77', 'custom:25:91:98', null]],
  ['Golem', 'ゴーレム', ['custom:215:28:55', null, 'custom:0:72:94']], ['Suezo', 'スエゾー', ['custom:271:66:97', 'custom:50:72:99', null]], ['Ham', 'ハム', ['custom:215:44:22', 'custom:38:96:96', null]], ['Mia', 'もも', ['custom:351:55:98', null, null]],
  ['Ham', 'ダークハム', ['custom:221:56:15', 'custom:262:76:93', 'custom:218:11:69']], ['Mocchi', '赤カマ', ['custom:0:83:86', 'custom:0:82:60', null]], ['Pandora', 'ムラサキ', ['custom:262:76:93', 'custom:270:48:99', null, 'custom:50:72:99', null]],
  ['Zan', 'いっちゃん', ['custom:199:94:91', 'custom:350:74:96', null]], ['KenshiMocchi', 'ネオかどみうむ', ['custom:23:90:57', 'custom:22:88:47', 'custom:43:86:98', null, null]],
  ['Kyubi', 'キュービ', ['custom:38:96:96', 'custom:33:7:100', null, null, null]], ['Melody', 'メロディー', ['custom:330:69:93', null, null, null, null]], ['Undine', 'ウンディーネ', ['custom:189:97:83', null, null]]];
const INIT = (masu) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_rhythm_dungeon_intro_seen_v1', true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_masu_mons', masu.map(([sp, name, colors], k) => ({ id: `mm-shot-${k}`, baseId: sp, name, colors, createdAt: 100 - k })));
  // 隊: 社長の写真と同じく ザン・ライガー・ピクシー を、育てたマスモンから連れてきた子(染めた色)で
  const pick = (k) => ({ sp: masu[k][0], from: `mm-shot-${k}`, name: masu[k][1], colors: masu[k][2], exp: 0 });
  put('mh_beat_quest_party_v1', { members: [pick(10), pick(0), pick(1)], bank: {} });
  window.__mhSupabaseStubbed = true;
};

const infra = async (browser) => {
  const cdp = await browser.newBrowserCDPSession(); const ev = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value || []) ev.push(x); });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }).catch(() => {});
  await cdp.send('Tracing.end'); await done; await cdp.detach().catch(() => {});
  const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'process_name') names[e.pid] = e.args.name;
  const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0; const o = { pf: 0, buf: 0, img: 0, canvas: 0, malloc: 0 };
  for (const e of ev) { const d = e.ph === 'v' && e.args && e.args.dumps; if (!d || !/Renderer/.test(String(names[e.pid]))) continue; const a = d.allocators || {}; const sz = (k) => (a[k] && a[k].attrs && a[k].attrs.size ? hex(a[k].attrs.size.value) : 0);
    o.buf += sz('partition_alloc/partitions/buffer'); o.img += sz('cc/image_memory'); o.canvas += sz('canvas'); o.malloc += sz('malloc'); if (d.process_totals) o.pf += hex(d.process_totals.private_footprint_bytes || 0); }
  for (const k of Object.keys(o)) o[k] = Math.round(o[k] / 1048576);
  o.real = o.pf - o.buf; return o;
};

server.listen(PORT, async () => {
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  const notes = [];
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: W > H ? 2 : 3, hasTouch: true, isMobile: true });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(INIT, MASU); await page.addInitScript(eventStorySeed());
    const cdp = await ctx.newCDPSession(page);
    const gc = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(500); await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(500); };
    const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    const closeOver = async () => { for (let i = 0; i < 16; i++) { const c = await page.evaluate(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select],[role=dialog] [data-beat-quest-pick],[data-rhythm-play-area]'); const d = document.querySelector('[role="dialog"]'); if (d && !d.querySelector('[data-beat-quest-pick]') && !mine(d)) { const b = [...d.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ|次へ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())) || [...d.querySelectorAll('button')].pop(); if (b) { b.click(); return true; } } const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) { b.click(); return true; } return false; }); if (!c) break; await page.waitForTimeout(350); } };
    const shot = async (name) => { const f = path.join(OUT, `${TAG}-${name}-${tag}.png`); await page.screenshot({ path: f }); return f; };
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.locator('[data-rhythm-mode-hub]').first().waitFor({ timeout: 30000 }); await closeOver();
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
    await page.locator('[data-rhythm-hub]').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(2500); await closeOver();
    await page.waitForTimeout(2000);
    await shot('hub');
    await gc(); const m0 = await infra(browser);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-slot="0"]').click());
    await page.locator('[data-beat-quest-pick]').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(4000);
    await shot('pick');
    await page.evaluate(() => { const s = document.querySelector('[data-beat-quest-pick]'); s && s.scrollIntoView({ block: 'start' }); });
    await page.waitForTimeout(800); await shot('pick-species');
    await gc(); const m1 = await infra(browser);
    await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())); if (b) b.click(); });
    await page.waitForTimeout(1500); await gc(); const m2 = await infra(browser);
    const line = `${tag}: 選ぶ窓 前 描画の実 ${m0.real}MB(絵 ${m0.img}・canvas ${m0.canvas}・malloc ${m0.malloc})→ 開く ${m1.real}MB(絵 ${m1.img}・canvas ${m1.canvas}・malloc ${m1.malloc})→ 閉じる ${m2.real}MB(絵 ${m2.img}・canvas ${m2.canvas}・malloc ${m2.malloc})`;
    console.log(line); notes.push(line);
    if (BATTLE) {
      await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]').click());
      await page.locator('[data-beat-quest]').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(2500); await closeOver();
      await shot('quest');
      // 技セットの窓: 3体それぞれ・技の札を押した後(説明)
      if (await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-techs-open]'); if (!b) return false; b.click(); return true; })) {
        await page.locator('[data-beat-quest-tech-sheet]').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(2500);
        for (let k = 0; k < 3; k++) {
          await page.evaluate((i) => { const x = [...document.querySelectorAll('[data-beat-quest-tech-sheet] .who button')][i]; if (x) x.click(); }, k);
          await page.waitForTimeout(1500); await shot(`tech-${k}`);
        }
        await page.evaluate(() => { const x = [...document.querySelectorAll('[data-beat-quest-tech-sheet] .mhqb-tech')].pop(); if (x) x.click(); });
        await page.waitForTimeout(800); await shot('tech-detail');
        await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())); if (b) b.click(); });
        await page.waitForTimeout(600);
      }
      // 戦いを始める(一番上の主ボタン)
      const started = await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-start],[data-beat-quest-go]') || [...document.querySelectorAll('[data-beat-quest] button')].find((x) => /出発|はじめる|戦う|バトル|▶/.test(x.innerText || '')); if (!b) return false; b.click(); return true; });
      if (started) { await page.waitForTimeout(5000); await closeOver(); await shot('battle'); }
    }
    if (errors.length) console.log(`  実行時エラー: ${[...new Set(errors)].slice(0, 3).join(' / ')}`);
    await ctx.close();
  }
  fs.writeFileSync(path.join(OUT, `${TAG}-memory.txt`), notes.join('\n') + '\n');
  await browser.close(); server.close();
});
