// 「重ねる」/「限界突破」の画面を、本物の画面で撮る。先に node tools/build.js。 node shots.js 出す先 390x844,320x568,844x390 [武器のuid,…]   保存は撮るブラウザの中だけ
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '../../..'), { passTitle } = require(ROOT + '/tools/boot/pass-boot'), Z = require(ROOT + '/tools/boot/quiet-boot-seed'), { chromium } = require('playwright');
const [OUT, SIZES, UIDS = 'm1'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const SEED = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), all = [1, 2, 3, 4, 5, 6, 7, 8];
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  put('mh_beat_quest_open_party_v2', { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_open_story_v2', { v: 1, started: all, cleared: all }); put('mh_beat_quest_open_guide_v1', { v: 1, stop: true }); put('mh_beat_quest_open_farm_v1', { v: 1, shard: 1284, owed: [], mats: { stone: 31, skin: 8, straw: 20, vane: 12, note: 34, grass: 9 } });
  const w = (uid, form, rarity, tier, plus, dup, o = {}) => ({ uid, form, rarity, tier, plus, dup, ...o });
  put('mh_beat_quest_open_weapons_v3', { v: 3, gifts: ['1:spear', '2:bell', '3:axe', '3:greatsword', '4:fan', '5:gauntlet', '6:sword', '6:katana', '7:flute', '8:hammer'], items: [
    w('m1', 'greatsword', 'N', 2, 12, 2), w('a1', 'greatsword', 'N', 2, 0, 0), w('a2', 'greatsword', 'U', 2, 4, 0), w('a3', 'greatsword', 'N', 1, 0, 0), w('a4', 'greatsword', 'R', 2, 0, 0, { lock: true }), w('a5', 'greatsword', 'N', 3, 0, 0),
    w('m2', 'bell', 'L', 4, 16, 0, { lock: true }), w('b1', 'bell', 'R', 4, 0, 0), w('b2', 'bell', 'L', 2, 0, 0), w('m3', 'hammer', 'R', 3, 24, 10), w('m4', 'claw', 'L', 4, 93, 9), w('c1', 'claw', 'L', 4, 0, 0), w('s1', 'spear', 'N', 4, 16, 0), w('s2', 'sword', 'N', 1, 3, 0)] });
  put('mh_beat_quest_open_wield_v3', { Mocchi: ['m1', 'm2', null, null], Tiger: ['m3', 'm4', null, null], Suezo: ['s1', 's2', null, null] });
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok)); const br = await chromium.launch();
  await Promise.all(SIZES.split(',').map(async (size) => {
    const [width, height] = size.split('x').map(Number), cx = await br.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await cx.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); const p = await cx.newPage(); p.on('pageerror', (e) => console.log('NG 画面のエラー', String(e).slice(0, 300)));
    for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed', 'beatQuestTutorialAllSeed']) await p.addInitScript(Z[f]()); await p.addInitScript(SEED);
    await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await p.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(p, { timeout: 30000 }); await p.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    const need = async (q) => { await p.waitForSelector(q, { timeout: 15000 }); await p.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (b) b.click(); }, q); await p.waitForTimeout(300); };
    for (let i = 0; i < 12 && await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|あとで引く|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await p.waitForTimeout(250);
    await need('[data-home-fac="rhythm"]'); await need('[data-rhythm-mode-hub]'); await p.waitForSelector('[data-rhythm-hub]'); await p.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await need('[data-rhythm-hub-gear]'); await need('[data-beat-quest-farm-open]'); await p.waitForSelector('.bqg-c', { timeout: 15000 });
    await need('[data-beat-quest-grow-tab="dup"]');
    for (const u of UIDS.split(',')) { const tab = u.endsWith('+') ? 'plus' : 'dup'; await need(`[data-beat-quest-grow-tab="${tab}"]`); await need(`[data-beat-quest-farm-arm="${u.replace('+', '')}"]`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${u}-${size}.jpg`), type: 'jpeg', quality: 86 });
      const over = await p.evaluate(() => [...document.querySelectorAll('.mhqg *')].filter((e) => { if (e.closest('.ms') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) return false; const g = document.createRange(); g.selectNodeContents(e); const b = g.getBoundingClientRect(); return b.width && (b.right > innerWidth + 1 || b.left < -1 || b.bottom > innerHeight + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.closest('.bqg-pick,.ms')); }).map((e) => e.textContent.slice(0, 16)).slice(0, 6)); if (over.length) console.log('はみ出し', size, u, over.join(' / ')); }
    await cx.close();
  })); await br.close(); srv.close();
})().catch((e) => { console.error(String(e).slice(0, 500)); process.exit(1); });
