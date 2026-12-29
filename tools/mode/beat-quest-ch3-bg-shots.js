#!/usr/bin/env node
// ビートクエスト第3章の背景(ぽっけの絵)が出る場面を撮る(2026-12-19 浜・浜の林・鈴の通りの差し替え)。
//   node tools/mode/beat-quest-ch3-bg-shots.js --out <フォルダ> [--sizes 390x844,320x568,844x390] [--before] [--only ep5-herb-hill,ep6-island-inn]
// 第1話(浜)・第2話(浜の林)・第3話(鈴の通り)・第4話(岬)・第5話(薬草畑)・第6話(島の宿・荷揚げ場)・第7話(倉庫)の始まりと第10話の終わり(色の戻った岬)のお話を流し、その背景が出た所で止めて撮る。<話>-<幅>x<高さ>-<before|after>.png
// --before … 配る台本(data/assistants.js)の当て先だけを前の仮の絵(第2章の絵)に戻して撮る(ファイルは書き換えない)
// 保存データは撮るブラウザの中だけ。Supabase は空で返す
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), BEFORE = args.includes('--before');
const ONLY = String(argOf('--only', '')).split(',').filter(Boolean); // 撮る場面を絞る(tag の並び)
const SIZES = String(argOf('--sizes', '390x844,320x568,844x390')).split(',').map((s) => s.split('x').map(Number));
const PORT = 8970 + Math.floor(Math.random() * 200);
// 撮る話: お話の id と、その背景の名前(差し替え後)・前の仮の名前
const EPS = [
  { tag: 'ep1-beach', id: 'bq_ch3_ep1_start', key: 'island_beach', bg: 'bq3_beach', old: 'bq2_breakwater_dawn' },
  { tag: 'ep2-grove', id: 'bq_ch3_ep2_start', key: 'island_grove', bg: 'bq3_grove', old: 'bq2_fog_bridge' },
  { tag: 'ep3-bell-town', id: 'bq_ch3_ep3_start', key: 'bell_town', bg: 'bq3_bell_town', old: 'bq2_harbor_clear' },
  { tag: 'ep5-herb-hill', id: 'bq_ch3_ep5_start', key: 'herb_hill', bg: 'bq3_herb_hill', old: 'bq2_fog_bridge' },
  { tag: 'ep6-island-inn', id: 'bq_ch3_ep6_start', key: 'island_inn', bg: 'bq3_island_inn', old: 'bq2_harbor_inn' },
  { tag: 'ep4-cape', id: 'bq_ch3_ep4_start', key: 'chest_cape', bg: 'bq3_chest_cape', old: 'bq2_lighthouse_day' },
  { tag: 'ep6-quay', id: 'bq_ch3_ep6_start', key: 'island_quay', bg: 'bq3_island_quay', old: 'bq2_pier' },
  { tag: 'ep7-storehouse', id: 'bq_ch3_ep7_start', key: 'chest_storehouse', bg: 'bq3_storehouse', old: 'bq2_library' },
  { tag: 'ep10-cape-color', id: 'bq_ch3_ep10_end', key: 'chest_cape_color', bg: 'bq3_chest_cape_color', old: 'bq2_harbor_clear' },
].filter((e) => !ONLY.length || ONLY.includes(e.tag));
// --before: 台本の当て先 '<名前・仮>': 'bq3_*' を前の仮の絵へ戻す
const toBefore = (src) => EPS.reduce((t, e) => t.replace(`'<${e.key}・仮>': '${e.bg}'`, `'<${e.key}・仮>': '${e.old}'`), src);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const type = TYPES[path.extname(f)] || 'application/octet-stream';
    if (BEFORE && f.endsWith(path.join('data', 'assistants.js'))) { res.writeHead(200, { 'Content-Type': type }); res.end(toBefore(fs.readFileSync(f, 'utf8'))); return; }
    res.writeHead(200, { 'Content-Type': type }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていない'); process.exit(0); }
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  let bad = 0; const errors = [];
  for (const [W, H] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${W}x${H} ${String(e).slice(0, 160)}`));
    await page.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }));
      const upTo20 = Array.from({ length: 20 }, (_, i) => i + 1);
      put('mh_beat_quest_open_story_v2', { v: 1, started: upTo20, cleared: upTo20 });
    });
    await page.addInitScript(() => { window.__mhBeatQuestAllChapters = true; });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    // ビートクエストの部品を読み込む(モードごとに分けて読む)
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-quest]').count()); i++) await page.waitForTimeout(300);
    for (const ep of EPS) {
      await page.evaluate((id) => window.mhBeatQuestPlayStory && window.mhBeatQuestPlayStory(id), ep.id);
      for (let i = 0; i < 30 && !(await page.locator(`[data-event-story="${ep.id}"]`).count()); i++) await page.waitForTimeout(200);
      const want = BEFORE ? ep.old : ep.bg;
      let bg = '';
      for (let k = 0; k < 140; k++) {
        bg = await page.evaluate(() => document.querySelector('[data-event-story] [data-story-bg]')?.getAttribute('data-story-bg') || '');
        if (bg === want) break;
        await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^次へ$/.test((x.innerText || '').trim())); if (b) b.click(); });
        await page.waitForTimeout(450);
      }
      await page.waitForTimeout(1500);
      const ok = bg === want; if (!ok) bad += 1;
      const file = `${ep.tag}-${W}x${H}-${BEFORE ? 'before' : 'after'}.png`;
      await page.screenshot({ path: path.join(OUT, file) });
      console.log(`${ok ? 'OK' : 'NG'}: ${file} 背景 ${bg || '(なし)'}${ok ? '' : ` ← ${want} が出ない`}`);
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
      for (let i = 0; i < 30 && (await page.locator('[data-event-story]').count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); }); await page.waitForTimeout(250); }
    }
    await ctx.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log('ページのエラー:\n  ' + errors.slice(0, 5).join('\n  ')); bad += errors.length; }
  console.log(bad ? `NG ${bad}` : 'OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
