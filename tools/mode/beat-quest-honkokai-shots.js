#!/usr/bin/env node
// ビートクエストの本公開の形(全部入り・31体・第3章まで)で、入口を1つずつ開き、止め絵と「案内が出たか」を控える。
//   node tools/mode/beat-quest-honkokai-shots.js --state <beat-quest-playthrough.js の state-*.json> --out <フォルダ> [--size 390x844] [--scale 1] [--scene hub,tavern,weekly,gear,awake,forge,lap,rank,status] [--trial] [--old] [--mas N]
//   --trial … 体験版の形のまま開く(前後を比べる時) / --like-real … まだ開けない物(今週のボス・覚醒・進化)を閉じた、本公開と同じ見え方 / --old … 新しい案内を見た事にして、足す前の画面を撮る / --mas N … 本編のマスモンを N 体持っている端末にする / --next … 出た案内を「次へ」と本物のボタンで進め、1枚ずつ撮る
//   保存は撮るブラウザの中だけ。外の網は全部切る(本番の Supabase へは1件も送らない)。公開の印は触らない
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), seeds = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const [W, H] = opt('--size', '390x844').split('x').map(Number), tag = `${W}x${H}`, SCALE = Number(opt('--scale', '1')), TRIAL = args.includes('--trial'), NEXT = args.includes('--next');
const OUT = path.resolve(opt('--out', path.join(ROOT, 'tools', 'out', 'bq-honkokai'))), SCENES = opt('--scene', 'hub,tavern,weekly,gear,awake,forge,lap,status').split(','), MAS = Number(opt('--mas', '0'));
const STATE = JSON.parse(fs.readFileSync(opt('--state', ''), 'utf8'));
fs.mkdirSync(OUT, { recursive: true });
let playwright; try { playwright = require('playwright'); } catch (_) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
// 新しい案内の id(--old … 見た事にして、足す前の画面を撮る)と、この写真に関係のない、途中までの案内
const FULL_IDS = [...fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-guide-full.jsx'), 'utf8').matchAll(/^ {2}\{ id: '([^']+)'/gm)].map((m) => m[1]);
const BASE_IDS = ['later-gear', 'later-weapon', 'later-upgrade', 'later-train', 'hub-open', 'gear', 'gear-slots', 'gear-sub', 'ep3-techs', 'rank', 'mine', 'insc', 'shared-exp', 'forge', 'map-rec', 'status-tech', 'status-exp', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go'];
const log = []; const say = (x) => { console.log(x); log.push(x); };
const run = async (browser, scene) => {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: SCALE, serviceWorkers: 'block' }), page = await ctx.newPage(); let n = 0;
  page.on('pageerror', (e) => say(`[${scene}] ★画面のエラー ${String(e).slice(0, 200)}`));
  await page.route((u) => !/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && /^https?:$/.test(u.protocol), (r) => (/supabase\.co$/.test(new URL(r.request().url()).hostname) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
  await page.addInitScript(([st, trial, seen, mas, like]) => {
    if (!trial) { window.__mhBeatQuestFull = true; window.__mhBeatQuestPortTry = true; window.__mhBeatQuestIslandTry = true; window.__mhBeatQuestAll31 = true; if (like) window.__mhBeatQuestLikeReal = true; }
    window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('mh_hk')) return;
    for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v);
    if (trial) localStorage.removeItem('mh_beat_quest_preview_proto'); else localStorage.setItem('mh_beat_quest_preview_proto', '1');
    if (seen) { const t = JSON.parse(localStorage.getItem('mh_beat_quest_open_tutorial_v2') || '{"v":1,"seen":[]}'); t.seen = [...new Set([...(t.seen || []), ...seen])]; localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify(t)); }
    if (mas) localStorage.setItem('mh_masu_mons', JSON.stringify(['Pixie', 'Plant', 'Zan', 'Mia', 'Kyubi', 'Ham'].slice(0, mas).map((id, i) => ({ id: `mas-${i}`, baseId: id, name: '', level: 10 }))));
    sessionStorage.setItem('mh_hk', '1');
  }, [STATE, TRIAL, args.includes('--old') ? [...FULL_IDS, ...BASE_IDS] : BASE_IDS, MAS, args.includes('--like-real')]);
  for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await page.addInitScript(s);
  const ev = (f, a) => page.evaluate(f, a).catch(() => null), wait = (ms) => page.waitForTimeout(ms);
  const click = (s) => ev((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.getClientRects().length && !e.disabled); if (!b) return false; for (const t of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(t, { bubbles: true })); b.click(); return true; }, s);
  const press = (rx, root = '') => ev(([src, w]) => { const r = w ? document.querySelector(w) : document, re = new RegExp(src), b = r && [...r.querySelectorAll('button')].find((x) => x.getClientRects().length && !x.disabled && re.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, [rx, root]);
  const has = async (s) => (await page.locator(s).count()) > 0;
  const coachNow = () => ev(() => { const c = [...document.querySelectorAll('[data-beat-quest-coach],[data-rhythm-hub-intro],[data-beat-quest-train-intro],[data-bq-unlock-scene]')].find((e) => e.getClientRects().length || e.querySelector('.mhbq-coach-ring,.box')); return c ? `${c.getAttribute('data-beat-quest-coach') || c.getAttributeNames().find((x) => /^data-/.test(x))}|${(c.innerText || '').replace(/\s+/g, ' ').slice(0, 120)}` : ''; });
  const shot = async (nm) => { n += 1; await page.screenshot({ path: path.join(OUT, `${scene}-${String(n).padStart(2, '0')}-${nm}-${tag}.png`) }).catch(() => {}); };
  // 1つの画面: 落ち着くまで待ち、撮り、案内があれば控える(--next なら1つずつ進めて撮る)
  const look = async (nm) => {
    await wait(1300); const c = await coachNow(); await shot(nm); say(`[${scene}] ${nm}: ${c ? `案内 ${c}` : '案内なし'}`); const words = await ev(() => { const r = [...document.querySelectorAll('[role=dialog],[data-mh-screen]')].filter((e) => e.getClientRects().length).pop(); return r ? r.innerText.replace(/\s+/g, ' ').slice(0, 260) : ''; }); say(`    字: ${words}`);
    for (let i = 0, now = c; NEXT && now && i < 8; i++) { const ok = await click('[data-beat-quest-coach-next],[data-rhythm-hub-intro-ok]'); if (!ok) { const at = await ev(() => { const r = document.querySelector('.mhbq-coach-ring')?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null; }); if (!at) break; await page.mouse.click(at[0], at[1]); } await wait(1000); now = await coachNow(); if (now) { await shot(`${nm}-next${i + 1}`); say(`[${scene}] ${nm} の次: 案内 ${now}`); } }
  };
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  for (let i = 0; i < 90 && !(await has('main.mh-home-scene')); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 600 }).catch(() => {}); await wait(300); }
  for (let i = 0; i < 16; i++) { if (!(await press('^(確認|受け取る|閉じる|OK|あとで読む|次へ|とじる|今は見ない)$'))) break; await wait(300); }
  for (let i = 0; i < 24 && !(await has('[data-rhythm-hub-story]')); i++) { if (!(await click('[data-rhythm-mode-hub]'))) await click('[data-home-fac="rhythm"]'); await wait(800); }
  if (!(await has('[data-rhythm-hub-story]'))) { await shot('no-hub'); say(`[${scene}] ★入口へ着けない`); await ctx.close(); return; }
  if (scene !== 'hub') { await click('[data-rhythm-hub-intro-ok]'); await wait(300); }
  const doneMap = async () => { await click('[data-rhythm-hub-story]'); await wait(1800); };
  if (scene === 'hub') await look('hub');
  if (scene === 'tavern') { await click('[data-rhythm-hub-masmon]'); await look('tavern'); await press('^本編のマスモン', '[data-beat-quest-pick]'); await look('tavern-main'); if (await click('[data-beat-quest-tavern-list] button')) await look('tavern-detail'); }
  if (scene === 'weekly') { await click('[data-rhythm-hub-boss-tile]'); await look('weekly'); if (await press('ランキング|順位')) await look('rank'); }
  if (scene === 'gear') { await click('[data-rhythm-hub-gear]'); await look('gear'); await click('[data-beat-quest-farm-open]'); await look('grow'); }
  if (scene === 'awake') { await click('[data-rhythm-hub-gear]'); await wait(1000); await click('[data-beat-quest-awake-open]'); await look('awake'); }
  if (scene === 'forge') { await click('[data-rhythm-hub-gear]'); await wait(1000); await click('[data-beat-quest-gear-inv-open]'); await look('inv'); await press('^(防具|アクセ)', '[data-beat-quest-gear-tabs]'); await wait(500); await click('.mhqg-grid .mhqg-tile'); await look('item'); await press('強化|鍛える|鍛冶'); await look('forge-plus'); for (const t of ['進化', '限界突破', '継承', '作り直し']) if (await press(`^${t}$`)) await look(`forge-${t}`); }
  if (scene === 'lap') { await doneMap(); await look('map'); await click('[data-beat-quest-map-ch="1"]'); await wait(900); await click('[data-beat-quest-story-ep][data-done="1"]'); await wait(900); if (!(await has('[data-beat-quest-lap]'))) await click('[data-beat-quest-lap-open]'); await look('lap'); if (await click('[data-beat-quest-rush-go]')) { await wait(1500); await look('rush-songs'); } }
  if (scene === 'status') { await click('[data-rhythm-hub-status]'); await look('status'); }
  await ctx.close();
};
(async () => {
  await new Promise((r) => server.listen(0, r)); const browser = await playwright.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), q = SCENES.slice();
  await Promise.all([0, 1].map(async () => { while (q.length) { const s = q.shift(); await run(browser, s).catch((e) => say(`[${s}] ★${String(e).slice(0, 200)}`)); } }));
  fs.writeFileSync(path.join(OUT, `log-${tag}.txt`), log.join('\n')); await browser.close(); server.close();
})();
