#!/usr/bin/env node
// ビートクエストの装備画面の、マスモンの「名前」「染める」の入口を撮る(r1218-004「名前と染色はビートクエスト内でいつでも変えられる」)。
//   node tools/mode/beat-quest-look-shots.js --out <フォルダ> --tag before|after [--sizes 390x844,320x568]
// 撮る物: 01 装備画面 / 02 名前の窓 / 03 染めの窓(入口が無い時は 01 だけ)。保存は撮るブラウザの中だけ・通信は止める。
// 本編の育てた子(mh_masu_mons)は書き換えないことも確かめる(染めて名前を変えた後に読み直して比べる)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'docs', 'progress', 'beat-quest-look-2026-12-18', 'raw')));
const TAG = argOf('--tag', 'after');
const SIZES = String(argOf('--sizes', '390x844,320x568')).split(',').map((s) => s.split('x').map(Number));
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const PORT = 8200 + Math.floor(Math.random() * 500);
fs.mkdirSync(OUT, { recursive: true });
const MASU = [{ id: 'mm_look_test', baseId: 'Mocchi', name: 'もちまる', createdAt: 1, masuColors: [] }];
const INIT = (masu) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  if (!localStorage.getItem('mh_masu_mons')) put('mh_masu_mons', masu);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }));
  if (!localStorage.getItem('mh_beat_quest_open_party_v2')) put('mh_beat_quest_open_party_v2', { members: [{ sp: 'Mocchi', exp: 400, from: 'mm_look_test', name: 'もちまる' }, { sp: 'Tiger', exp: 300 }, { sp: 'Suezo', exp: 300 }], bank: {} });
  if (!localStorage.getItem('mh_beat_quest_open_story_v2')) put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3] });
  if (!localStorage.getItem('mh_beat_quest_open_tutorial_v2')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','train','weekly'] }));
};
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    if (path.extname(f) === '.js') { const src = fs.readFileSync(f, 'utf8'); res.writeHead(200, { 'Content-Type': t }); res.end(src.replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;')); return; }
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていない'); process.exit(0); }
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = []; let bad = 0;
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String((e && e.message) || e).slice(0, 200)}`));
    await page.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT, MASU);
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    const clickText = (src) => page.evaluate((x) => { const rx = new RegExp(x); const b = [...document.querySelectorAll('button')].find((y) => y.offsetParent && rx.test((y.innerText || '').replace(/\s+/g, ' ').trim()) && !y.closest('[data-event-story]')); if (!b) return false; b.click(); return true; }, src);
    const waitSel = async (sel) => { for (let i = 0; i < 50 && !(await page.locator(sel).count()); i++) await page.waitForTimeout(300); if (!(await page.locator(sel).count())) { await page.screenshot({ path: path.join(OUT, 'debug.png') }); throw new Error('出ない: ' + sel); } };
    const shot = async (name) => { await page.waitForTimeout(700); const file = `${TAG}-${name}-${tag}.png`; await page.screenshot({ path: path.join(OUT, file) }); console.log(`  ${file}`); };
    const click = (sel) => page.evaluate((s) => { const x = document.querySelector(s); if (!x) throw new Error('無い: ' + s); x.click(); }, sel);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    // 案内の吹き出しは全部見たことにする(止め絵に重ねない。ビートクエストを開く前に書く)
    await page.evaluate(() => { try { localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: BEAT_QUEST_TUTORIAL_STEPS.map((x) => x.id) })); } catch (e) {} });
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await waitSel('[data-rhythm-mode-hub]');
    await click('[data-rhythm-mode-hub]'); await waitSel('[data-rhythm-hub-quest]');
    await click('[data-rhythm-hub-quest]'); await waitSel('[data-beat-quest-gear-open]');
    await page.evaluate(() => document.querySelector('.mh-screen-head button').click()); await waitSel('[data-rhythm-hub-status]'); await click('[data-rhythm-hub-status]'); await waitSel('[data-beat-quest-status]'); // 名前と染めは、ステータスから
    await shot('01-gear');
    const has = await page.evaluate(() => !!document.querySelector('[data-beat-quest-gear-look="name"]'));
    if (!has) { console.log(`  ${tag}: 装備画面に名前・染めの入口なし`); await page.close(); continue; }
    const masuBefore = await page.evaluate(() => localStorage.getItem('mh_masu_mons'));
    await click('[data-beat-quest-gear-look="name"]'); await page.waitForSelector('[data-beat-quest-look="name"]');
    await page.fill('[data-beat-quest-look-name]', 'しろもち');
    await shot('02-name');
    await click('[data-beat-quest-look-ok]'); await page.waitForSelector('[data-beat-quest-look="name"]', { state: 'detached' });
    await click('[data-beat-quest-gear-look="dye"]'); await page.waitForSelector('[data-dye-sheet]');
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-dye-sheet] .grid-cols-5>button')][3]; if (b) b.click(); });
    await shot('03-dye');
    await click('[data-beat-quest-look-ok]'); await page.waitForTimeout(500);
    await shot('04-after');
    const r = await page.evaluate(() => ({ masu: localStorage.getItem('mh_masu_mons'), name: document.querySelector('[data-beat-quest-gear-who] [aria-pressed="true"]')?.innerText || '' }));
    if (r.masu !== masuBefore) { bad += 1; console.log('  NG 本編の育てた子(mh_masu_mons)が書き換わった'); } else console.log('  本編の mh_masu_mons はそのまま');
    if (!/しろもち/.test(r.name)) { bad += 1; console.log(`  NG 名前が装備画面に出ない: ${r.name}`); }
    await page.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log('ページのエラー:\n  ' + errors.slice(0, 5).join('\n  ')); bad += errors.length; }
  console.log(bad ? `NG ${bad}` : 'OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
