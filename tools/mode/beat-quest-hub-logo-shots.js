#!/usr/bin/env node
// ビートクエストにまとめる入口(r1213-001 追記34)のロゴが出る所の止め絵: モード選びの帯・物語の始まりの題字(第1話)。
//   node tools/mode/beat-quest-hub-logo-shots.js --out <フォルダ> [--sizes 390x844,844x390,320x568]
// 入口の画面そのものは beat-quest-polish-shots.js(1-entry)で撮る。保存データは撮るブラウザの中だけ・Supabase へは送らない
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9419));
const SIZES = String(argOf('--sizes', '390x844,844x390,320x568')).split(',').map((s) => s.split('x').map(Number));
fs.mkdirSync(OUT, { recursive: true });
const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1']) put(k, true);
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
};
(async () => {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, u === '/' ? '/monster-hero/index.html' : u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String(e && e.message || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(INIT);
    const shot = async (name) => { await page.waitForTimeout(900); const f = path.join(OUT, `${name}-${tag}.png`); await page.screenshot({ path: f }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-quality', '82', f.replace(/\.png$/, '.webp')]); fs.unlinkSync(f); };
    const closeAll = async () => { for (let i = 0; i < 10; i++) { const c = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-rhythm-mode-select],[data-rhythm-hub]') && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) { b.click(); return true; } return false; }); if (!c) break; await page.waitForTimeout(350); } };
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    await closeAll();
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click() || document.querySelector('button[aria-label="モンヒロビート"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 });
    await closeAll();
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').scrollIntoView({ block: 'center' }));
    await shot('0-band');
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
    await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 });
    await closeAll();
    // 第1話の始まり(届いたソフト → 題字の帯)。題字の行まで送る
    await page.evaluate(() => window.mhBeatQuestPlayStory && window.mhBeatQuestPlayStory('bq_ch1_ep1_start'));
    let found = false;
    for (let i = 0; i < 60 && !found; i++) {
      found = await page.evaluate(() => !!document.querySelector('[data-story-banner-art]'));
      if (found) break;
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(次へ|▶|つぎへ)/.test((x.innerText || '').trim())); if (b) b.click(); else document.querySelector('[data-event-story]')?.click(); });
      await page.waitForTimeout(450);
    }
    await page.waitForTimeout(800);
    await shot('7-story-logo');
    if (!found) errors.push(`${tag} 題字のロゴが見つからない`);
    await page.close();
  }
  await browser.close(); server.close();
  console.log(errors.length ? `エラー:\n${errors.join('\n')}` : 'エラーなし');
})();
