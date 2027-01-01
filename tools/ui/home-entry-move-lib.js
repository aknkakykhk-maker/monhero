// HOME の入口の動きを見る道具の共通部分(home-entry-move-check.js・home-entry-move-frames.js)。通信は全部止める
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const quiet = require('../boot/quiet-boot-seed'), { passBoot } = require('../boot/pass-boot');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = (ROOT) => new Promise((done) => { const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); server.listen(0, () => done({ server, port: server.address().port })); });
const seed = () => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('hem')) return; sessionStorage.setItem('hem', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true);
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_card_battle_intro_seen_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3); put('mh_card_starter_v1', { kit: 'test', at: 1 });
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', ['Mocchi', 'Suezo'].map((b, i) => ({ id: `m${i}`, baseId: b, name: `テスト${i}`, bondXp: 9999, createdAt: i + 1 })));
};
const DOORS = { rhythm: ['.mh-hr-sign--rhythm', 'モンヒロビート'], battle: ['.mh-hr-sign--battle', 'モンヒロバトル'], success: ['.mh-home-success', 'サクセス'], case: ['.mh-hr-sign--case', '事件'], card: ['.mh-hr-sign--card', 'デッキ'] };
const boot = async (browser, port, { calm = false, noWave = false, block = null, w = 390, h = 844, dsf = 1, slow = 1, webkit = false } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, serviceWorkers: 'block', reducedMotion: calm ? 'reduce' : 'no-preference' }), page = await ctx.newPage();
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); if (block) await page.route(block, (r) => r.abort()); if (noWave) await page.route(/mua-wave\.webp/, (r) => r.abort());
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-hr-signs', { timeout: 40000 }); await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await page.waitForTimeout(250);
  if (slow > 1 && !webkit) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
  return page;
};
module.exports = { serve, boot, DOORS };
