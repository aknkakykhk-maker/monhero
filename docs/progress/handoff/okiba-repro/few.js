// 曲を外した公開物と、端末に残った古い版の組み合わせで、起動と演奏が固まらないかを見る。
// node repro.js <版の名前> <版のフォルダ> <新しい版のフォルダ> <sw|nosw> <open|oldhtml|update> [keep]
//   open: 古い版を開いたまま公開された / oldhtml: 古いHTMLが残り、ほかは新しい公開物 / update: 公開のあと新しいHTMLで開き直す
//   keep: 曲を外さない(比べるための手本)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [,, NAME, OLD, NEW, SWM, WHEN, KEEP] = process.argv;
const { passTitle } = require('/home/user/monhero/tools/boot/pass-boot');
const quiet = require('/home/user/monhero/tools/boot/quiet-boot-seed');
const STAY = new Set(['heroes-horizon-title','title','battle','result','game-over','enhance','profile','market','pandora-boss-remix','kaze-ga-soyogu-basho'].map(x => `audio/bgm-${x}.mp3`));
const cut = (rel) => /^audio\/(?!se-|voice-|jingle-).+\.mp3$/.test(rel) && !STAY.has(rel);
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const MAN = JSON.parse(fs.readFileSync(path.join(NEW, 'monster-hero/asset-manifest.json'))).files, far = [];
let published = false; const lost = [];
const srv = http.createServer((q, a) => {
  const rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\/monster-hero\//, '') || 'index.html';
  const dir = !published || WHEN === 'oldall' ? OLD : (WHEN === 'oldhtml' && rel === 'index.html' ? OLD : NEW);
  if (rel.startsWith('/store/')) { if (process.env.FAR === 'down') { if (process.env.HANG) return; a.destroy(); return; } const k = rel.slice(7).replace('.mp3', ''), hit = Object.entries(MAN).find(([p, e]) => p.startsWith('audio/') && e.v === k); if (!hit) { a.writeHead(400); a.end(); return; } far.push(hit[0]); a.writeHead(200, { 'content-type': 'audio/mpeg' }); fs.createReadStream(path.join(NEW, 'monster-hero', hit[0])).pipe(a); return; }
  const f = published && process.env.SWJS && rel === 'sw.js' ? process.env.SWJS : path.join(dir, 'monster-hero', rel);
  if ((published && !KEEP && cut(rel)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { if (published) lost.push(rel); a.writeHead(404, { 'content-type': 'text/html' }); a.end('<html>404</html>'); return; }
  if (rel === 'sw.js' && published && process.env.SWJS) { const b = fs.readFileSync(f, 'utf8').replace(/(\n\s*host: ')[^']+/, (m, x) => x + '127.0.0.1').replace(/(\n\s*base: ')[^']+/, `$1http://127.0.0.1:${srv.address().port}/store/`); a.writeHead(200, { 'content-type': 'text/javascript' }); a.end(b); return; }
  const st = fs.statSync(f); a.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'content-length': st.size, 'cache-control': 'no-cache' }); fs.createReadStream(f).pipe(a);
});
const SONG = 'evans', TITLE = process.env.TITLE || '';
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_rhythm_hell_story_seen_v1']) put(k, true);
  put('mh_rhythm_owned_songs_v1', ['${SONG}', 'lamia', 'nnrt']); if ('${TITLE}') put('mh_bgm_arrangement', { title: '${TITLE}', home: '${TITLE}' }); })()`;
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/monster-hero/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: SWM === 'sw' ? 'allow' : 'block' });
  if (process.env.FAR) await ctx.addInitScript((b) => { window.__mhAssetSourceTest = { mode: 'supabase', pages: 'few', host: '127.0.0.1', base: b, report: b + 'report' }; }, `http://127.0.0.1:${srv.address().port}/store/`);
  await ctx.addInitScript(seed); await ctx.addInitScript(quiet.eventStorySeed());
  const out = { FAR: (process.env.FAR || '') + (process.env.HANG ? '(返事なし)' : ''), TITLE, CLEAR: process.env.CLEAR || '', NAME, SWM, WHEN, KEEP: !!KEEP }; const errors = [];
  const text = (p, re) => p.evaluate((r) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(r).test(x.textContent.trim())); if (b) b.click(); return !!b; }, re);
  const click = (p, q) => p.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, q);
  const close = async (p) => { for (let i = 0; i < 8; i++) { if (!(await text(p, '^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await p.waitForTimeout(300); } };
  const boot = async (p) => { const t = Date.now(); await p.goto(base + 'index.html', { waitUntil: 'load', timeout: 60000 });
    await p.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 40000 }); const t1 = Date.now(); await passTitle(p, { timeout: 40000 });
    await p.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await p.waitForTimeout(1000); await close(p); return `押せる${((t1 - t) / 1000).toFixed(1)}秒・HOME${((Date.now() - t) / 1000).toFixed(1)}秒`; };
  const shot = (p, n) => p.screenshot({ path: path.join(__dirname, `${NAME}-${SWM}-${WHEN}${KEEP ? '-keep' : ''}-${n}.png`) }).catch(() => {});
  let page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e).slice(0, 160)));
  try {
    
    out.boot1 = await boot(page);
    if (SWM === 'sw') out.controlled = await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }).then(() => true, () => false);
    if (!published) { published = true; if (WHEN !== 'open') { await page.close(); if (process.env.CLEAR) { const q = await ctx.newPage(); const c = await ctx.newCDPSession(q); await c.send('Network.clearBrowserCache'); await q.goto(base + 'version.json'); await q.evaluate(async () => { for (const n of await caches.keys()) await caches.delete(n); }); await q.close(); } page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e).slice(0, 160))); out.boot2 = await boot(page); } }
    if (process.env.SWJS && SWM === 'sw' && WHEN === 'open') { out.swNew = await page.evaluate(async () => { const c = new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', () => r('替わった'), { once: true })); const g = await navigator.serviceWorker.getRegistration(); await g.update(); return Promise.race([c, new Promise(r => setTimeout(() => r('替わらない'), 10000))]); }); }
    out.date = await page.evaluate(() => window.__mhBuildDate);
    await click(page, '[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close(page);
    await click(page, '[data-rhythm-mode-solo]'); await page.waitForSelector('[data-rhythm-song-row]', { timeout: 15000 }); await page.waitForTimeout(600); await close(page);
    const name = await page.evaluate((id) => (RHYTHM_SONGS.find((s) => s.songId === id) || {}).displayName, SONG);
    await page.evaluate((nm) => { const r = [...document.querySelectorAll('[data-rhythm-song-row]')].find((x) => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(nm)); (r.matches('button') ? r : r.querySelector('button') || r).click(); }, name);
    await page.waitForTimeout(600); await text(page, '^(▶\\s*)?決定$'); await page.waitForSelector('[data-rhythm-play-area]', { timeout: 20000 });
    await page.waitForTimeout(14000);
    out.songMs = await page.evaluate(() => { try { return window.__mhTestHooks?.rhythmSongMs?.() ?? null; } catch (e) { return String(e); } });
    out.text = (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).slice(0, 160);
    out.wait = await page.evaluate(() => document.querySelector('[data-rhythm-audio-wait]')?.dataset.rhythmAudioWait || null);
    await shot(page, 'play');
    // 出られるか: 窓の「戻る」→ ポーズ → ポーズの中の「戻る」を、人が押すのと同じ位置で押す
    const press = async (q) => { const l = page.locator(q).first(); if (!(await l.count()) || !(await l.isVisible().catch(() => false))) return 'ない'; return l.click({ timeout: 3000 }).then(() => '押せた', () => '押せない'); };
    out.exit = await press('[data-rhythm-audio-exit]');
    if (out.exit !== '押せた') { out.pause = await press('[data-rhythm-pause]'); await page.waitForTimeout(900); out.pauseExit = await press('[data-rhythm-pause-exit]'); }
    await page.waitForTimeout(1500);
    out.left = await page.evaluate(() => !document.querySelector('[data-rhythm-play-area]'));
    if (!out.left) { await page.goBack({ timeout: 4000 }).catch(() => {}); await page.waitForTimeout(1500); out.leftByBack = await page.evaluate(() => !document.querySelector('[data-rhythm-play-area]')).catch(() => '画面が替わった'); }
    out.buttons = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 14)).slice(0, 10)).catch(() => null);
    await shot(page, 'after');
  } catch (e) { out.stop = String(e).split('\n')[0].slice(0, 200); await shot(page, 'stop'); }
  out.far = [...new Set(far)]; out.lost = [...new Set(lost)].slice(0, 8); out.errors = errors.slice(0, 3);
  console.log(JSON.stringify(out)); await browser.close(); srv.closeAllConnections(); srv.close();
})();
