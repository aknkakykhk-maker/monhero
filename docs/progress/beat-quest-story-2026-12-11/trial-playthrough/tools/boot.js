// 起動と HOME までの共通部品(既存の flow-shots と同じ手順)
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = '/home/user/monhero';
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
exports.serve = (port) => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(port, () => r(s)); });
exports.chromium = () => require(path.join(ROOT, 'tools', 'node_modules', 'playwright')).chromium;
exports.prep = async (ctx, { reset = true } = {}) => {
  const sent = [];
  await ctx.route(/supabase\.co|functions\/v1/, (route) => { sent.push(route.request().method() + ' ' + route.request().url()); route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); });
  await ctx.addInitScript((reset) => {
    if (sessionStorage.getItem('mh_check_seeded')) return;
    if (!reset && localStorage.getItem('mh_onboarded')) return;
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
    put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
    put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
    localStorage.setItem('mh_beat_quest_preview_proto', '1');
    localStorage.removeItem('mh_beat_quest_story_v1');
  }, reset);
  await ctx.addInitScript(seeds.eventStorySeed()); await ctx.addInitScript(seeds.updateNoticeSeed());
  await ctx.addInitScript(seeds.loginBonusDoneSeed()); await ctx.addInitScript(seeds.oneTimeNoticeSeed());
  await ctx.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
  return sent;
};
exports.clickText = (page, s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
exports.home = async (page, port) => {
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 80; i++) {
    if (await page.locator('.mh-home-player').count()) break;
    await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
    await page.waitForTimeout(500);
  }
  for (let i = 0; i < 10; i++) { if (!(await exports.clickText(page, '^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
};
exports.toQuest = async (page) => {
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
  for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
  for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-quest]').count()); i++) await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
  for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-story-open]').count()); i++) await page.waitForTimeout(300);
};
