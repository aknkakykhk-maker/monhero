// 作業用の撮影台(使い捨て)。画面を開いたまま、HTTP で送った命令を実行する。
//   node lab.js --port 9444 --w 390 --h 844 --dpr 2 [--local '{"…":"…"}'] [--rot] [--site <前の版>]
//   curl -s --data-binary @cmd.js localhost:9444   … cmd.js は async 関数の中身(page, context, cdp, H が使える)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = '/home/user/monhero';
const arg = (n, d = '') => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'));
const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed.js'));
const PORT = +arg('port', 9444), W = +arg('w', 390), H0 = +arg('h', 844), DPR = +arg('dpr', 2), SONG = arg('song', 'almagest'), SITE = arg('site'), LOCAL = JSON.parse(arg('local', '{}')), SETTINGS = JSON.parse(arg('settings', '{}'));
const mime = (f) => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream');
const cap = fs.readFileSync(path.join(ROOT, 'tools/promo/beat-stage-capture.js'), 'utf8');
const slowClockSrc = cap.slice(cap.indexOf('const slowClock = () => {') + 'const slowClock = '.length, cap.indexOf('\n(async () => {')).trim().replace(/;$/, '');
const seed = `(() => { const put=(k,v)=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));};
  put('mh_breeder_name','モンヒロ太郎');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);
  for(const k of ['mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_rhythm_hell_story_seen_v1','mh_story_assistant_chat_seen_v1'])put(k,true);
  put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);put('mh_rhythm_owned_songs_v1',['${SONG}']);
  put('mh_masu_mons',[['promo-mocchi','Mocchi','モッチー'],['promo-golem','Golem','ゴーレム'],['promo-suezo','Suezo','スエゾー'],['promo-tiger','Tiger','タイガー']].map(([id,baseId,name])=>({id,baseId,name,createdAt:1767225600000})));
  put('mh_rhythm_monsters_v1',['promo-mocchi','promo-suezo','promo-golem','promo-tiger']);
  put('mh_rhythm_settings_v1',Object.assign(${JSON.stringify(SETTINGS)},{noteSpeed:9.5}));
  put('mh_rhythm_best_v1',{'${SONG}':Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'].map(d=>[d,{bestScore:930000,maxCombo:310,played:true,clear:true}]))});
  const raw=${JSON.stringify(LOCAL)};for(const k in raw)localStorage.setItem(k,raw[k]);})()`;
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', `--force-device-scale-factor=${DPR}`] });
  let context, page, cdp, errors = [];
  const H = { ROOT, fs, path, W, H: H0, DPR, errors: () => errors.splice(0), log: [] };
  H.open = async (over = {}) => {
    if (context) await context.close().catch(() => {});
    context = await browser.newContext({ viewport: { width: W, height: H0 }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true });
    const sb = createFakeSupabase();
    await context.route('**/*', (route) => {
      const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (!m) return /supabase\.co/.test(u) ? sb.handle(route) : route.abort();
      const rel = decodeURIComponent(m[1].split('?')[0]);
      for (const base of [SITE, ROOT].filter(Boolean)) { const f = path.join(base, rel); if (f.startsWith(base) && fs.existsSync(f) && !fs.statSync(f).isDirectory()) return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } }); }
      return route.fulfill({ status: 404, body: '' });
    });
    await context.addInitScript(() => { window.__mhSupabaseStubbed = true; }); await context.addInitScript(`(${slowClockSrc})()`); await context.addInitScript(seed); await context.addInitScript(eventStorySeed());
    if (over.local) await context.addInitScript((v) => { for (const k in v) localStorage.setItem(k, v[k]); }, over.local);
    page = await context.newPage(); page.on('pageerror', (e) => errors.push(String(e).slice(0, 300))); cdp = await context.newCDPSession(page);
    H.page = page; H.cdp = cdp; H.context = context;
    const click = H.click = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    const down = (s) => page.evaluate((s) => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true })); }, s);
    const shut = async (n) => { for (let i = 0; i < n; i++) { if (!(await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(200); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 }); await down({ text: 'TAP TO START' });
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 60000 }); await down({ aria: 'トップ画面へ進む' });
    await page.waitForSelector('[data-home-fac="rhythm"]', { timeout: 40000 }); await page.waitForTimeout(1200); await shut(12);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(1500); await shut(6);
    await click('ソロライブ'); await page.waitForTimeout(1500); await shut(3);
    if (process.argv.includes('--rot')) { await page.evaluate(() => document.querySelector('[data-rhythm-orientation-toggle]')?.click()); await page.waitForTimeout(1000); }
    await page.evaluate((s) => document.querySelector(`[data-rhythm-song-row="${s}"]`)?.click(), SONG); await page.waitForTimeout(900);
    await page.evaluate((d) => document.querySelector(`[data-rhythm-difficulty="${d}"]`)?.click(), over.diff || 'HELL'); await page.waitForTimeout(500);
    return 'ok';
  };
  H.rate = async (k) => { await page.evaluate((x) => window.__promoSetRate(x), k); await cdp.send('Animation.enable').catch(() => {}); await cdp.send('Animation.setPlaybackRate', { playbackRate: Math.max(k, 0.0001) }).catch(() => {}); };
  H.start = () => H.click('^(▶\\s*)?決定$');
  H.shot = (name) => page.screenshot({ path: name });
  H.hands = (diff = 'HELL') => page.evaluate(([id, d]) => { const area = document.querySelector('[data-rhythm-play-area]'), song = RHYTHM_SONGS.find((s) => s.songId === id); window.__promoStop = rhythmPreviewHandsStart(area, { notes: song.difficulties[d].notes }); }, [SONG, diff]);
  H.songMs = () => page.evaluate(() => window.__mhTestHooks?.rhythmSongMs?.() ?? null);
  H.until = async (ms, limit = 120000) => { await page.waitForFunction((m) => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) >= m, ms, { timeout: limit, polling: 30 }); return H.songMs(); };
  http.createServer((req, res) => {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', async () => {
      const t = Date.now();
      try { const fn = new (Object.getPrototypeOf(async function () {}).constructor)('H', 'page', 'context', 'cdp', b); const r = await fn(H, page, context, cdp); res.end(`${typeof r === 'string' ? r : JSON.stringify(r, null, 1)}\n(${Date.now() - t}ms)${errors.length ? '\nERR ' + errors.splice(0).join(' / ') : ''}\n`); }
      catch (e) { res.statusCode = 500; res.end('NG ' + String(e && e.stack || e).slice(0, 900) + (errors.length ? '\nERR ' + errors.splice(0).join(' / ') : '') + '\n'); }
    });
  }).listen(PORT, () => console.log('lab on ' + PORT));
})();
