#!/usr/bin/env node
// 100コンボごとの大きな字(「500 COMBO」)が、判定の字に重ならないことを、本物の画面で確かめる(2026-12-22)。
//   node tools/mode/rhythm-combo-milestone-overlap-check.js      (MH_SHOT_DIR=<フォルダ> で止め絵。SONG=<曲> で曲を替える)
// 見るもの(横568・横667・横844・縦320・縦390・🔄横320。鑑賞の自動の手で実際に100コンボごとに出す):
//   ・大きな字(数字と COMBO)と、判定の字(地上・空中)が重ならない / 画面の中に収まる / 上から38%より下がらない(縦画面は前と同じ)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const SONG = process.env.SONG || 'zenbu_hissatsuwaza', DIFF = 'HELL', GPU = false, SHOT = null;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail && !ok ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const { chromium } = (() => { try { return require(path.join(ROOT, 'tools/node_modules/playwright')); } catch { return require('playwright'); } })();
const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed.js'));
const mime = f => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[path.extname(f)] || 'application/octet-stream';
const seed = (songId) => `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_rhythm_hell_story_seen_v1', true); put('mh_story_assistant_chat_seen_v1', true);
  put('mh_rhythm_owned_songs_v1', [${JSON.stringify(songId)}, ${JSON.stringify(songId.replace(/_short$/, ''))}]);   // 有料の曲も鑑賞できるように
  put('mh_rhythm_best_v1', { ${JSON.stringify(songId)}: Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])) });
})()`;

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', ...(GPU ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [])] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const sb = createFakeSupabase();
  await context.route('**/*', async (route) => {
    const req = route.request(), u = req.url();
    const m = u.match(/^https:\/\/sky\.test\/(.*)$/);
    if (m) {
      const f = path.join(ROOT, decodeURIComponent(m[1].split('?')[0]));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } });
    }
    if (/supabase\.co/.test(u)) return sb.handle(route);
    return route.abort();
  });
  await context.addInitScript(() => { window.__mhSupabaseStubbed = true; });
  await context.addInitScript(seed(SONG));
  if (GPU) await context.addInitScript(() => { try { localStorage.setItem('mh_rhythm_canvas_v1', 'webgl'); } catch (_) {} });
  await context.addInitScript(eventStorySeed());
  const page = await context.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  const clickText = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find(x => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
  const pointerDown = (sel) => page.evaluate((s) => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find(x => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; }, sel);
  const closeDialogs = async (n) => { for (let i = 0; i < n; i++) { if (!(await clickText('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(500); } };
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 }).catch(() => {});
  await pointerDown({ text: 'TAP TO START' }); await page.waitForTimeout(2500);
  await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 40000 });
  await pointerDown({ aria: 'トップ画面へ進む' }); await page.waitForTimeout(2500);
  await closeDialogs(12);
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(2500); await closeDialogs(6);
  await clickText('ソロライブ'); await page.waitForTimeout(2500); await closeDialogs(3);
  await page.evaluate((id) => {
    const head = typeof rhythmSongVersionHead === 'function' ? rhythmSongVersionHead(id) : id;
    (document.querySelector(`[data-rhythm-song-row="${id}"]`) || document.querySelector(`[data-rhythm-song-row="${head}"]`))?.click();
  }, SONG); await page.waitForTimeout(1200);
  await page.evaluate((id) => { const b = document.querySelector(`[data-rhythm-song-version="${id}"]`); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }, SONG); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('[data-rhythm-song-art-zoom]')?.click()); await page.waitForTimeout(1000);
  const picked = await page.evaluate((d) => { const b = document.querySelector(`[data-rhythm-listen-diff="${d}"]`); if (!b) return false; b.click(); return true; }, DIFF);
  if (!picked) { const have = await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-listen-diff]')].map(b => b.getAttribute('data-rhythm-listen-diff')).join(',') + ' / ' + (document.querySelector('[data-rhythm-listen-panel]')?.parentElement?.innerText || '').slice(0, 80)); throw new Error(`鑑賞の難易度 ${DIFF} を選べない(選べるのは ${have})`); }
  await page.waitForTimeout(400);
  // 直前の曲で演出を軽くした状態から鑑賞を開始。以前は最初のスライドの前に傾きが止まっていた。
  await page.evaluate(() => {
    rhythmAutoEffectMemory.level = 1;
    document.querySelector('[data-rhythm-listen-start]')?.click();
  });
  await page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 0, null, { timeout: 40000, polling: 100 });
  const click = (s) => page.evaluate((s) => { const e = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().width > 0); if (e) e.click(); return !!e; }, s);
  const resume = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^再開/.test(x.textContent.trim())); if (b) b.click(); });
  await click('[data-rhythm-listen-hide]'); await page.waitForTimeout(500);
  // 大きな字が出たコマで、置き場所を見る(弾む動きで大きさが変わるので、字の箱は動く前の大きさ offset で見る)
  await page.evaluate(() => { window.__ms = []; setInterval(() => {
    const m = document.querySelector('[data-rhythm-combo-milestone]'), area = document.querySelector('[data-rhythm-play-area]'); if (!m || !area) return;
    const top = m.offsetTop, bottom = top + m.offsetHeight, words = [...area.querySelectorAll('[data-rhythm-judgment-display],[data-rhythm-sky-judgment-display]')].map((e) => { const k = parseFloat(getComputedStyle(e).scale) || 1, b = e.offsetTop + e.offsetHeight; return { n: e.hasAttribute('data-rhythm-sky-judgment-display') ? '空中' : '地上', t: Math.round(b - e.offsetHeight * k), b: Math.round(b) }; });
    window.__ms.push({ text: m.textContent, top, bottom, H: area.offsetHeight, words, hit: words.filter((w) => top < w.b && w.t < bottom).map((w) => `${w.n}と ${Math.min(bottom, w.b) - Math.max(top, w.t)}px`) }); }, 100); });
  for (const [w, h, rot, lab] of [[568, 320, 0, '横568'], [667, 375, 0, '横667'], [844, 390, 0, '横844'], [320, 568, 0, '縦320'], [390, 844, 0, '縦390'], [320, 568, 90, '🔄横320']]) {
    await page.setViewportSize({ width: w, height: h }); await page.evaluate(d => { try { RHYTHM_VIEW_ROTATION.set(d); } catch (_) {} }, rot);
    await page.waitForTimeout(900); await resume(); await page.waitForFunction(() => !document.querySelector('[data-rhythm-combo-milestone]'), null, { timeout: 10000 }).catch(() => {}); await page.evaluate(() => { window.__ms = []; });
    const seen = await page.waitForFunction(() => window.__ms.length > 1, null, { timeout: 45000, polling: 60 }).then(() => true, () => false);
    if (process.env.MH_SHOT_DIR && seen) await page.screenshot({ path: path.join(process.env.MH_SHOT_DIR, `${lab}.png`) });
    const r = await page.evaluate(() => window.__ms[window.__ms.length - 1] || null);
    check(`${lab}: 大きな字が出て、判定の字に重ならず、画面に収まる`, !!r && !r.hit.length && r.top >= 0 && r.top <= Math.ceil(r.H * .38) + 1, JSON.stringify(r));
    if (r) console.log(`   ${r.text} 上端 ${r.top}〜${r.bottom} / 判定の字 ${r.words.map((x) => `${x.n} ${x.t}〜${x.b}`).join('・')}(高さ ${r.H})`);
  }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  await context.close(); await browser.close();
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('NG: 検査が途中で止まった — ' + String(e && e.message || e).slice(0, 300)); process.exit(1); });
