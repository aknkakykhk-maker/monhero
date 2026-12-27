// 見本の写真を撮る道具の共通の部分(本物のゲームを開いて、入口・お話・戦いまで進める)
'use strict';
const { passTitle } = require('../../../../tools/boot/pass-boot'), { eventStorySeed } = require('../../../../tools/boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const argOf = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; }, ROOT = path.resolve(argOf('--root', path.join(__dirname, '..', '..', '..', '..')));
const farm = fs.readFileSync(path.join(ROOT, 'tools/mode/beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const TONE = fs.readFileSync(path.join(ROOT, 'tools', 'node_modules', 'tone', 'build', 'Tone.js'));
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPE[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const open = async (browser, size, seed) => {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
  await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/Tone\.js$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: TONE, headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(() => localStorage.setItem('mh_beat_quest_tutorial_v2', JSON.stringify({ v: 1, seen: ['drops','element','ep1-crit','ep1-exp','ep1-finish','ep1-guard','ep1-notes','ep1-pick','ep2-guts','ep2-map','ep2-order','ep3-techs','ex-full','ex-gauge','forge','gear','gear-slots','gear-sub','play-guard','play-guts','play-support','tech-wpn','train','weekly','wpn-drop','wpn-up', 'gear-slots', 'gear-sub'] }))); await page.addInitScript((s) => { localStorage.setItem('mh_beat_quest_story_v2', JSON.stringify({ v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] })); localStorage.setItem('mh_se_volume', '34'); localStorage.setItem('mh_bgm_volume', '38'); }, 0); await page.addInitScript(eventStorySeed());
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 60000 });
  await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  const closeAll = async () => { for (let i = 0; i < 12; i++) { if (!await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]') && x.getClientRects().length && /^(閉じる|とじる|OK|あとで|スキップ)$/.test(x.innerText.trim())); if (b) b.click(); return !!b; })) break; await page.waitForTimeout(200); } };
  const click = (s) => page.evaluate((x) => document.querySelector(x)?.click(), s); await closeAll();
  return { page, closeAll, click };
};
const toQuest = async (P) => { await P.click('[data-home-fac="rhythm"]'); await P.page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await P.closeAll(); await P.click('[data-rhythm-mode-hub]'); await P.page.waitForSelector('[data-rhythm-hub]'); await P.closeAll(); await P.click('[data-rhythm-hub-story]'); await P.page.waitForSelector('[data-beat-quest-map]'); await P.closeAll(); await P.page.waitForTimeout(900); };
module.exports = { open, toQuest, server, must, fs, path, ROOT };
