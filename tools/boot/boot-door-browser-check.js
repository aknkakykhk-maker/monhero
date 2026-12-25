// 起動の画面「円盤石の扉」とロード画面「円盤石の輪」を、実ブラウザ(Chromium)で確かめる(2026-12-23)。
//
//   node tools/boot/boot-door-browser-check.js
//
//  ① 扉の形: 1回目「画面をタップ」(画面のどこでも)で音が解けてタイトルの曲が流れ、絵はそのまま。続けて押しても始まらない。
//     2回目「TAP TO START」で HOME へ着き、曲が HOME の曲へ替わり、扉の写しが残らない(縦390・縦320・横)
//  ② 設定の窓が開いている間は、押しても進まない。お知らせは開いて閉じても扉に残り、閉じた所を続けて押してもゲームが始まらない(r1223-178)
//  ③ 「タイトルへ戻る」のあとは、音がもう解けているので「TAP TO START」だけで入り直せる
//  ⑧ 音を切っている人は「画面をタップ」を挟まない。扉の設定から音を入れると曲が流れる。1回目でお知らせ・設定を押しても、音が解けて窓が開く
//  ④ はじめての人は、助手を選ぶ画面へ進む
//  ⑤ 本体が届かない時は、扉の形でも「もう1度読み込む」が画面の中に出る
//  ⑥ 今までの形: 扉は出ず、タイトル画面を挟む(公開の印が切の時だけ見る)
//  ⑦ 曲の前の幕に円盤石の輪が出て、進み具合が戻らず、閉じる
require('./first-tap').byHand(); // 1回目も、この検査が自分で押す
const { passTitle } = require('./pass-boot');
const { quietBootSeed } = require('./quiet-boot-seed');
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const RELEASED = /^var BOOT_DOOR_RELEASE = true;$/m.test(fs.readFileSync(path.join(ROOT, 'monster-hero/index.html'), 'utf8'));
let bad = 0;
const check = (name, ok, detail = '') => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${!ok && detail !== '' ? ' — ' + JSON.stringify(detail) : ''}`); };
const SIZES = [['縦390', 390, 844], ['縦320', 320, 568], ['横844', 844, 390]];

(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async (w, h, { door = true, fresh = false, broken = false, muted = false } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (broken) await ctx.route(/game-system\.compiled|\/monster-hero\/game\//, (r) => r.abort());
    await ctx.addInitScript(quietBootSeed());
    await ctx.addInitScript(([on, first, mute]) => {
      const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
      if (on) put('mh_home_refresh_preview_proto', 1);
      if (mute) put('mh_audio_muted', true);
      if (first) return;
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true);
      put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
    }, [door, fresh, muted]);
    const page = await ctx.newPage(); page.errs = []; page.on('pageerror', (e) => page.errs.push(e.message));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
    return page;
  };
  const start = (page) => page.getByRole('button', { name: 'TAP TO START' });
  const tap1 = (page) => page.getByRole('button', { name: '画面をタップ' });
  // 1回目を押して「TAP TO START」が出るまで
  const first1 = async (page) => { await tap1(page).waitFor({ timeout: 90000 }); await page.mouse.click(60, 120); await start(page).waitFor({ timeout: 5000 }); };
  // 本当に鳴っている曲(止まったままの出口で start しただけの物は数えない)
  const tune = (page, scene, timeout = 10000) => page.waitForFunction((k) => { const d = window.__mhAudioDebug && window.__mhAudioDebug(), want = window.__mhAudioExpectedSrc(k); return d && d.ctxState === 'running' && (d.playing || []).length === 1 && d.playing[0].src === want; }, scene, { timeout }).then(() => true, () => false);
  const left = (page) => page.evaluate(() => document.querySelectorAll('.is-door,.bd-rim').length);
  const home = (page) => page.locator('main.mh-home-scene').waitFor({ timeout: 30000 }).then(() => true, () => false);
  // 窓や案内を閉じる・押す(字がそのままの、いちばん手前のボタン)
  const tap = async (page, re, tries = 30) => { for (let i = 0; i < tries; i++) { if (await page.evaluate((s) => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && new RegExp(s).test((x.innerText || x.getAttribute('aria-label') || '').trim())).pop(); if (b) b.click(); return !!b; }, re.source)) return true; await page.waitForTimeout(200); } return false; };
  const closeAll = async (page) => { for (let i = 0; i < 10 && await tap(page, /^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む)$/, 3); i++) await page.waitForTimeout(250); };

  const doorWalk = async ([name, w, h]) => {
    const page = await open(w, h);
    // 静的な画面から本体の画面へ替わる時に、絵・円盤石が動かない。石の板は無く、絵の枠が画面の下まである(r1223-192)
    const still = page.evaluate(() => new Promise((done) => { const got = new Set(), t0 = Date.now(); const tick = () => { for (const root of document.querySelectorAll('#loading.is-door,#root .is-door')) { const v = ['.mhb-art', '.bd-disc', '.bd-ring'].map((q) => { const r = root.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); }); if (!v[0].endsWith(',0,0')) got.add(v.join(' ')); }
      if ((document.querySelector('#root .bd-tap') && !document.querySelector('#loading')) || Date.now() - t0 > 90000) { const art = document.querySelector('#root .bd-art').getBoundingClientRect(); done({ got: [...got], art: Math.round(art.bottom) === innerHeight, slab: getComputedStyle(document.querySelector('#root .bd-slab')).backgroundImage }); } else requestAnimationFrame(tick); }; tick(); }));
    // 輪と数字: 0〜100% を毎コマ控える(戻らない・飛ばない・100% になってから押せる)
    const seen = await page.evaluate(() => new Promise((done) => { const out = [], t0 = Date.now(); const tick = () => { const e = document.querySelector('.bd-pct'); if (e) { const n = parseInt(e.textContent, 10); if (Number.isFinite(n) && n !== out[out.length - 1]) out.push(n); } if (document.querySelector('.bd-start') || Date.now() - t0 > 90000) done(out); else requestAnimationFrame(tick); }; tick(); }));
    await tap1(page).waitFor({ timeout: 90000 });
    check(`${name}: 進み具合の数字が戻らず、100% になってから押せる`, seen.length > 8 && seen.every((v, i) => !i || v > seen[i - 1]) && seen[seen.length - 1] === 100, seen);
    const st = await still; check(`${name}: 読み込み中から押せる画面へ替わっても、絵と円盤石が動かない・絵が画面の下まである`, st.got.length === 1 && st.art && st.slab === 'none', st);
    check(`${name}: 押せる時は、輪が満ちている`, await page.evaluate(() => ['.r > i', '.l > i'].every((s) => { const m = getComputedStyle(document.querySelector('.bd-ring ' + s)).transform.match(/-?[\d.e-]+/g).map(Number); return Math.abs(m[0] - 1) < .01 && Math.abs(m[1]) < .01; })));
    // 1回目: 押す前は無音。絵の上を押すと音が解けて曲が流れ、続けて押しても始まらない
    const look = () => page.evaluate(() => { const r = document.querySelector('.bd-tap,.bd-start').getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, JSON.stringify(['.mhb-art', '.bd-disc'].map((s) => { const q = document.querySelector('#root ' + s).getBoundingClientRect(); return [q.x, q.y, q.width, q.height].map(Math.round); }))]; });
    const l1 = await look(); const quiet = await page.evaluate(() => (window.__mhAudioDebug().playing || []).length === 0);
    check(`${name}: 1回目の前は「画面をタップ」が画面の中に出て、音は鳴らず「TAP TO START」は無い`, l1[0] && quiet && await start(page).count() === 0, [l1, quiet]);
    const r0 = await tap1(page).boundingBox(); await page.mouse.click(60, h * 0.3); for (let i = 0; i < 3; i++) { await page.waitForTimeout(80); await page.mouse.click(r0.x + r0.width / 2, r0.y + r0.height / 2); }
    check(`${name}: 1回目に続けて押しても、始まらない`, await page.locator('.mh-boot-screen.is-door').count() === 1 && !await page.locator('[data-boot-door-opening]').count());
    await start(page).waitFor({ timeout: 5000 }); const l2 = await look();
    check(`${name}: 1回目で、タイトルの曲が流れる`, await tune(page, 'title'), await page.evaluate(() => window.__mhAudioDebug()));
    check(`${name}: 1回目のあとも、絵と円盤石はそのまま`, l2[1] === l1[1] && await tap1(page).count() === 0, [l1, l2]);
    const box = await page.evaluate(() => ['.bd-start', '.bd-disc', '.bd-btn.is-news', '.bd-btn.is-set'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    check(`${name}: 円盤石とボタンが画面の中にある`, box.every(Boolean), box);
    // お知らせ・設定は70の大きさ(r1223-188)。円盤石・TAP TO START・版の字に重ならず、未読の数の丸も画面の中
    const bad = await page.evaluate(() => { const R = (e) => e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.querySelector('.bd-ver')); const others = { 始める: R(document.querySelector('.bd-start')), 版: R(g) }, ring = R(document.querySelector('.bd-ring')), cx = (ring.left + ring.right) / 2, cy = (ring.top + ring.bottom) / 2, out = [];
      for (const e of document.querySelectorAll('.bd-btn,.bd-btn em')) { const q = R(e), n = e.textContent; if (e.matches('.bd-btn') && (Math.round(q.width) !== 70 || Math.round(q.height) !== 70)) out.push(n + ' 大きさ'); if (q.left < 0 || q.right > innerWidth || q.top < 0) out.push(n + ' 画面の外');
        if (Math.hypot(Math.max(q.left - cx, 0, cx - q.right), Math.max(q.top - cy, 0, cy - q.bottom)) < ring.width / 2) out.push(n + '×円盤石'); for (const [k, o] of Object.entries(others)) if (q.left < o.right && o.left < q.right && q.top < o.bottom && o.top < q.bottom) out.push(n + '×' + k); } return out; });
    check(`${name}: お知らせ・設定が70の大きさで、ほかと重ならない`, !bad.length, bad);
    if (w === 390) {
      await page.locator('.bd-btn.is-set').click(); await page.waitForTimeout(400);
      await start(page).first().dispatchEvent('pointerdown'); await page.waitForTimeout(600);
      check('設定の窓が開いている間は、押しても進まない', await page.locator('.mh-boot-screen.is-door').count() === 1 && !await page.locator('[data-boot-door-opening]').count());
      await tap(page, /^閉じる$/);
      const news = async () => { await page.locator('.bd-btn.is-news').click(); await page.locator('[data-news-board]').waitFor({ timeout: 10000 }); await page.waitForTimeout(300); };
      const onDoor = async () => await page.locator('.mh-boot-screen.is-door').count() === 1 && !await page.locator('[data-boot-door-opening],.mh-title-dialog--changelog').count();
      await news(); check('扉のお知らせには、行き先の無い下のメニューを出さない', await page.locator('.mh-notice-shared-nav').count() === 0);
      await tap(page, /^閉じる$/); await page.waitForTimeout(700); check('お知らせを閉じると、扉に戻る', await onDoor());
      await news(); await page.evaluate(() => { document.querySelector('.mh-title-dialog--changelog [data-mh-back]').click(); }); await start(page).first().dispatchEvent('pointerdown'); await page.waitForTimeout(700);
      check('閉じた指が続けて触れても、ゲームは始まらない', await onDoor());
    }
    await start(page).click(); const where = await passTitle(page);
    check(`${name}: 2回目で HOME へ着く`, where === 'game' && await home(page), where);
    check(`${name}: 扉の写しが残らない`, await left(page) === 0);
    check(`${name}: HOME に着くと、曲が HOME の曲へ替わる`, await page.waitForFunction(() => { const d = window.__mhAudioDebug(); return d.playing.length === 1 && d.playing[0].src !== window.__mhAudioExpectedSrc('title'); }, null, { timeout: 12000 }).then(() => true, () => false), await page.evaluate(() => window.__mhAudioDebug()));
    if (w === 390) {
      await closeAll(page);
      await tap(page, /^設定$/); await page.waitForTimeout(500); await tap(page, /^タイトルへ戻る$/); await page.waitForTimeout(500); await tap(page, /^タイトルへ戻る$/, 5);
      const back = await page.locator('.mh-boot-screen.is-door.is-ready').waitFor({ timeout: 10000 }).then(() => true, () => false);
      check('タイトルへ戻ると、扉の画面が出る', back);
      const again = await page.waitForFunction(() => Audio_.currentBgmKey() === titleBgmKeyOf(DEFAULT_BGM_ARRANGEMENT), null, { timeout: 8000 }).then(() => true, () => false);
      check('戻ったあとは、タイトルの曲が鳴る', again, await page.evaluate(() => [Audio_.currentBgmKey(), titleBgmKeyOf(DEFAULT_BGM_ARRANGEMENT)]));
      if (back) { await start(page).click(); await passTitle(page); check('戻ったあとは、「TAP TO START」だけで入り直せる', await home(page) && await left(page) === 0); }
    }
    check(`${name}: JS のエラーが無い`, !page.errs.length, page.errs); await page.context().close();
  };
  const ring = async () => {
    const page = await open(390, 844); await first1(page); await start(page).click(); await passTitle(page); await home(page); await closeAll(page);
    await page.locator('[data-home-fac="rhythm"]').first().evaluate((el) => el.click());
    await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-solo]').click());
    await page.waitForTimeout(1500); await closeAll(page);
    await page.evaluate(() => { window.__ring = []; const t = () => { const e = document.querySelector('[data-ring-load="beat"] .rl-pct'); if (e) window.__ring.push(parseInt(e.textContent, 10)); requestAnimationFrame(t); }; t(); });
    await tap(page, /^決定$/);
    const shown = await page.waitForSelector('[data-ring-load="beat"] .rl-pct', { timeout: 30000 }).then(() => true, () => false);
    check('曲の前の幕に、円盤石の輪が出る', shown);
    const gone = await page.waitForFunction(() => !document.querySelector('[data-rhythm-song-intro]'), null, { timeout: 15000 }).then(() => true, () => false);
    const seen = await page.evaluate(() => window.__ring);
    check('進み具合が戻らず、100% で閉じる', gone && seen.length > 5 && seen.every((v, i) => !i || v >= seen[i - 1]) && seen[seen.length - 1] === 100, [gone, seen.length, seen[seen.length - 1]]);
    check('曲の前の幕: JS のエラーが無い', !page.errs.length, page.errs); await page.context().close();
  };
  const first = async () => {
    const page = await open(390, 844, { fresh: true }); await first1(page); await start(page).click(); await passTitle(page);
    check('はじめての人は、助手を選ぶ画面へ進む', await page.getByText('助手を選ぶ').first().waitFor({ timeout: 15000 }).then(() => true, () => false));
    check('はじめての人も、助手を選ぶ画面でタイトルの曲が鳴る', await page.waitForFunction(() => Audio_.currentBgmKey() === titleBgmKeyOf(DEFAULT_BGM_ARRANGEMENT), null, { timeout: 8000 }).then(() => true, () => false)); await page.context().close();
  };
  // 音を切っている人・1回目でお知らせや設定を押した人
  const mute = async () => {
    const page = await open(390, 844, { muted: true }); await start(page).waitFor({ timeout: 90000 });
    check('音を切っている人は、「画面をタップ」を挟まない', await tap1(page).count() === 0);
    await page.locator('.bd-btn.is-set').click(); await tap(page, /音量設定/); await page.waitForTimeout(500);
    check('窓を開いても、音を切っている間は鳴らない', await page.evaluate(() => (window.__mhAudioDebug().playing || []).length === 0));
    await page.locator('[data-audio-mute-lamp]').first().click();
    check('扉の設定から音を入れると、タイトルの曲が流れる', await tune(page, 'title'), await page.evaluate(() => window.__mhAudioDebug()));
    await tap(page, /^(閉じる|戻る|← ?戻る)$/); await page.waitForTimeout(700);
    await start(page).click(); await passTitle(page); check('音を入れたあとも、HOME へ着く', await home(page)); await page.context().close();
    const off = await open(390, 844, { muted: true }); await start(off).click({ timeout: 90000 }); await passTitle(off);
    check('音を切ったままでも、1回押すだけで HOME へ着き、鳴らない', await home(off) && await off.evaluate(() => (window.__mhAudioDebug().playing || []).length === 0)); await off.context().close();
  };
  const viaButton = async () => {
    for (const [cls, sel, word] of [['is-news', '[data-news-board]', 'お知らせ'], ['is-set', '.mh-title-dialog', '設定']]) {
      const page = await open(390, 844); await tap1(page).waitFor({ timeout: 90000 }); await page.locator('.bd-btn.' + cls).click();
      const shown = await page.locator(sel).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
      check(`1回目に「${word}」を押しても、窓が開いて曲が流れる`, shown && await tune(page, 'title')); await page.waitForTimeout(700);
      await tap(page, /^閉じる$/); await page.waitForTimeout(700); await start(page).click({ timeout: 5000 }); await passTitle(page);
      check(`「${word}」を閉じたあと、「TAP TO START」で HOME へ着く`, await home(page)); await page.context().close();
    }
  };
  const broken = async ([name, w, h]) => {
    const page = await open(w, h, { broken: true }); const b = page.locator('[data-boot-retry]');
    const ok = await b.waitFor({ timeout: 60000 }).then(() => true, () => false), r = ok && await b.boundingBox();
    check(`${name}: 本体が届かない時に「もう1度読み込む」が画面の中に出る`, ok && r.y >= 0 && r.y + r.height <= h && r.x >= 0 && r.x + r.width <= w, r); await page.context().close();
  };
  const old = async () => {
    const page = await open(390, 844, { door: false }); await start(page).waitFor({ timeout: 90000 });
    const none = await left(page) === 0; await start(page).click(); const where = await passTitle(page, { timeout: 30000 });
    check('印が切の時は扉が出ず、今までどおりタイトル画面を挟んで HOME へ着く', none && where === 'title' && await home(page), [none, where]); await page.context().close();
  };
  try {
    // 重い端末でも時間切れにならないよう、3つずつ同時に進める
    const jobs = [...SIZES.map((s) => () => doorWalk(s)), ring, first, mute, viaButton, ...SIZES.map((s) => () => broken(s)), ...(RELEASED ? [] : [old])];
    const run = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j().catch((e) => check('最後まで進める', false, String(e.message).slice(0, 200))); };
    await Promise.all([run(), run(), run()]);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
  console.log(bad ? `\nNG: ${bad}件` : '\nOK: 円盤石の扉とロード画面'); process.exit(bad ? 1 : 0);
})();
