#!/usr/bin/env node
// 曲鑑賞の画面の入/切を、本物の画面で押して確かめる(2026-11-24 r1119-162 社長「判定とかコンボの入りきりをひとにまとめないで」
// 「横向きだけど動画用にも使いたいから実際は演奏するときと同じ表示にもできるように秒数すすめる戻るもいりきりほしい」)。
//   node tools/mode/rhythm-listen-toggles-check.js      (MH_SHOT_DIR=<フォルダ> で止め絵も撮る)
// 見るもの(縦390・縦320・横844・小さい横568・🔄横):
//   ・判定とコンボのボタンが別々にあり、押すと片方だけが切れる(覚え先は新しいキー mh_rhythm_listen_judge_v1・mh_rhythm_listen_combo_v1。前のキー mh_rhythm_listen_hud_v1 は書かない)
//   ・下の操作のボタン(-10秒・止める・+10秒・判定・コンボ・隠す)が画面に収まり、重ならない
//   ・操作を隠したとき、残り時間(経過時間の箱)が両わきのマスモン・スコア・ライフ・コンボ数に重ならない(2026-12-22)。
//   ・歌詞のある曲だけ、帯に「歌詞 入/切」が出て、押すと歌詞が消える・戻る。覚え先は鑑賞のオプションの lyricsDisplay(新しいキーは作らない)(2027-01-01 r1226-838)
//   ・「操作を隠す」で操作・✕・鑑賞の札が消え、上の表示がふつうに遊ぶ時と同じ形(スコア・ライフ・ポーズ)になる。画面を叩くと操作が戻る
const { passTitle, waitTitle } = require('../boot/pass-boot');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
// 月蝕の傾きは、空中ノーツのある譜面だけで動く(#10564)。画面の並びは空中のある曲で見て、空中の無い曲では傾かないことも確かめる
const SONG = 'almagest', GROUND_SONG = 'zenbu_hissatsuwaza', LYRIC_SONG = 'you_shall_rise', GPU = false, SHOT = null;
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
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_migrated', true); put('mh_masu_mons', ['Suezo', 'Golem', 'Tiger', 'Mocchi'].map((b, i) => ({ id: 'm' + (i + 1), baseId: b, name: '検査' + (i + 1), bondXp: 5000, createdAt: i + 1 }))); put('mh_rhythm_monsters_v1', ['m1', 'm2', 'm3', 'm4']);   // 両わきにマスモンを出す
  put('mh_rhythm_hell_story_seen_v1', true); put('mh_story_assistant_chat_seen_v1', true);
  put('mh_rhythm_owned_songs_v1', [${JSON.stringify(songId)}, ${JSON.stringify(songId.replace(/_short$/, ''))}]);   // 有料の曲も鑑賞できるように
  put('mh_rhythm_best_v1', { ${JSON.stringify(songId)}: Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])) });
})()`;

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', ...(GPU ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [])] });
  // 曲を選んで鑑賞を始めるところまで(演出を自動で軽くした状態を引き継いで始める)
  const openListen = async (SONG, DIFF = 'HELL') => {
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
  await waitTitle(page, { timeout: 40000 });
  await passTitle(page, { by: 'pointerdown' }); await page.waitForTimeout(2500);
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
  return { context, page, errors };
  };
  // sky … 空中のある譜面だけに出る、空中の判定の字の置き場所があるか
  const tiltState = (page) => page.evaluate(() => ({ level: rhythmAutoEffectMemory.level, area: !!document.querySelector('[data-rhythm-play-area]'), move: !!document.querySelector('[data-rhythm-play-area][data-eclipse-move="1"]'), sky: !!document.querySelector('[data-rhythm-sky-judgment-display]') }));
  // 空中ノーツの無い譜面では、傾かない
  {
    const g = await openListen(GROUND_SONG), t = await tiltState(g.page);
    check('空中ノーツの無い譜面では、月蝕でも傾かない', t.area && !t.move && !t.sky && g.errors.length === 0, JSON.stringify([t, g.errors.slice(0, 2)]));
    await g.context.close();
  }
  const { context, page, errors } = await openListen(SONG);
  const tilt = await tiltState(page);
  check('演出の自動調整を引き継いでも月蝕の傾きは有効', tilt.level > 0 && tilt.move && tilt.sky, JSON.stringify(tilt));
  const SIZES = [[390, 844, 0, '縦390'], [320, 568, 0, '縦320'], [844, 390, 0, '横844'], [568, 320, 0, '小さい横568'], [390, 844, 90, '🔄横390'], [667, 375, 0, '横667'], [320, 568, 90, '🔄横320']];
  const vis = (pg = page) => pg.evaluate(() => {
    const box = s => { const e = [...document.querySelectorAll(s)].find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(x).visibility !== 'hidden' && getComputedStyle(x).display !== 'none'; }); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const btns = [...document.querySelectorAll('[data-rhythm-listen-bar] button')].filter(b => b.getBoundingClientRect().width > 0).map(b => { const r = b.getBoundingClientRect(); return { n: (b.getAttribute('aria-label') || b.textContent).slice(0, 14), l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height, clip: b.scrollWidth > b.clientWidth + 1 }; });
    const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
    const over = []; for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) if (hit(btns[i], btns[j])) over.push(`${btns[i].n}×${btns[j].n}`);
    const out = btns.filter(b => b.l < -1 || b.t < -1 || b.r > innerWidth + 1 || b.b > innerHeight + 1).map(b => b.n);
    const small = btns.filter(b => Math.min(b.w, b.h) < 36).map(b => `${b.n}(${Math.round(b.w)}×${Math.round(b.h)})`);
    const clip = btns.filter(b => b.clip).map(b => b.n);
    return { bar: !!box('[data-rhythm-listen-bar]'), close: !!box('[data-rhythm-listen-close]'), badge: !!box('[data-rhythm-listen-badge]'), reveal: !!box('[data-rhythm-listen-reveal]'),
      judge: !!box('[data-rhythm-listen-toggle="judge"]'), combo: !!box('[data-rhythm-listen-toggle="combo"]'), lyrics: !!box('[data-rhythm-listen-toggle="lyrics"]'), hide: !!box('[data-rhythm-listen-hide]'),
      hudRight: !!box('[data-rhythm-hud-right]'), pauseHud: !!box('[data-rhythm-pause]'), comboShown: !!box('[data-rhythm-combo-box]'),
      hideCss: [...document.querySelectorAll('style')].some(s => s.textContent.includes('[data-rhythm-pace],[data-rhythm-timing-meter]')),
      n: btns.length, over, out, small, clip,
      keys: { judge: localStorage.getItem('mh_rhythm_listen_judge_v1'), combo: localStorage.getItem('mh_rhythm_listen_combo_v1'), hud: localStorage.getItem('mh_rhythm_listen_hud_v1') } };
  });
  // 残り時間の箱と、まわりの物の重なり(絵の透明な余白は数えないよう、マスモンは枠の内側7割で見る)
  const clockHits = () => page.evaluate(() => {
    const rc = (e, k = 0) => { const r = e.getBoundingClientRect(), x = r.width * k, y = r.height * k; return { l: r.left + x, t: r.top + y, r: r.right - x, b: r.bottom - y, w: r.width }; };
    const clock = document.querySelector('[data-rhythm-song-clock]'); if (!clock || !clock.getBoundingClientRect().width || getComputedStyle(clock).visibility === 'hidden') return { clock: false, mons: 0, hits: [] };
    const c = rc(clock), mons = [...document.querySelectorAll('[data-rhythm-side-monster]')].filter((e) => e.getBoundingClientRect().width > 0), hits = [];
    const see = (e, n, k) => { const b = rc(e, k), w = Math.min(c.r, b.r) - Math.max(c.l, b.l), h = Math.min(c.b, b.b) - Math.max(c.t, b.t); if (w > 1 && h > 1) hits.push(`${n} ${Math.round(w)}×${Math.round(h)}`); };
    mons.forEach((e) => see(e, `マスモン${e.dataset.rhythmSideMonster}`, .15)); for (const [q, n] of [['[data-rhythm-hud-left]>div', 'スコア'], ['[data-rhythm-hud-right]>div', 'ライフ'], ['[data-rhythm-combo-box]', 'コンボ']]) document.querySelectorAll(q).forEach((e) => { if (e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden') see(e, n, 0); });
    return { clock: true, mons: mons.length, hits };
  });
  const resume = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^再開/.test(x.textContent.trim())); if (b) b.click(); });
  const shot = async (name) => { if (process.env.MH_SHOT_DIR) await page.screenshot({ path: path.join(process.env.MH_SHOT_DIR, `listen-${name}.png`) }); };
  const click = (s) => page.evaluate((s) => { const e = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().width > 0); if (e) e.click(); return !!e; }, s);
  for (const [w, h, rot, lab] of SIZES) {
    await page.setViewportSize({ width: w, height: h }); await page.evaluate(d => { try { RHYTHM_VIEW_ROTATION.set(d); } catch (_) {} }, rot);
    await page.waitForTimeout(1300); await resume(); await page.waitForTimeout(1500);
    // 既定(どれも入)
    let g = await vis();
    check(`${lab}: 判定・コンボ・操作を隠すのボタンが別々にある`, g.judge && g.combo && g.hide, JSON.stringify(g));
    check(`${lab}: 歌詞の無い曲では「歌詞」のボタンを出さない`, !g.lyrics, JSON.stringify(g));
    check(`${lab}: 操作のボタン(${g.n}個)が画面に収まり、重ならず、押せる大きさで、字が切れない`, g.n >= 6 && !g.over.length && !g.out.length && !g.small.length && !g.clip.length, JSON.stringify({ over: g.over, out: g.out, small: g.small, clip: g.clip }));
    check(`${lab}: 鑑賞の見た目(スコア・ライフは隠す)`, g.hideCss && g.close, JSON.stringify(g));
    await shot(`${lab}-1-既定`);
    // 判定だけ切る → コンボだけ切る
    await click('[data-rhythm-listen-toggle="judge"]'); await page.waitForTimeout(1500);
    g = await vis();
    check(`${lab}: 判定を切ると判定だけ切れて、コンボは入のまま(新しいキーに覚える・前のキーは書かない)`, g.keys.judge === '0' && g.keys.combo !== '0' && g.keys.hud === null, JSON.stringify(g.keys));
    await shot(`${lab}-2-判定切`);
    await click('[data-rhythm-listen-toggle="judge"]'); await click('[data-rhythm-listen-toggle="combo"]'); await page.waitForTimeout(1500);
    g = await vis();
    check(`${lab}: コンボを切るとコンボ数が消え、判定は入に戻る`, g.keys.judge === '1' && g.keys.combo === '0' && !g.comboShown, JSON.stringify({ k: g.keys, combo: g.comboShown }));
    await shot(`${lab}-3-コンボ切`);
    await click('[data-rhythm-listen-toggle="combo"]'); await page.waitForTimeout(300);
    // 操作を隠す → 演奏する時と同じ形 → 叩くと戻る
    await click('[data-rhythm-listen-hide]'); await page.waitForTimeout(1500);
    g = await vis();
    check(`${lab}: 操作を隠すと、操作・✕・鑑賞の札が消える`, !g.bar && !g.close && !g.badge, JSON.stringify(g));
    check(`${lab}: 隠したあとは、上の表示がふつうに遊ぶ時と同じ形(スコア・ライフ・ポーズが出る)`, !g.hideCss && g.hudRight && g.pauseHud, JSON.stringify(g));
    check(`${lab}: 隠したあと、戻すための受け口(画面を叩く)がある`, g.reveal, JSON.stringify(g));
    const ch = await clockHits(); check(`${lab}: 操作を隠しても、残り時間がマスモン・スコア・ライフ・コンボ数に重ならない(マスモン${ch.mons}体)`, ch.clock && ch.mons > 0 && !ch.hits.length, ch.hits.join(' / ') || JSON.stringify(ch));
    await shot(`${lab}-4-操作を隠す`);
    await page.mouse.click(Math.round(w / 2), Math.round(h / 3)); await page.waitForTimeout(800);
    g = await vis();
    check(`${lab}: 画面を叩くと操作が戻る`, g.bar && g.close && g.hideCss && !g.reveal, JSON.stringify(g));
  }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  await context.close();
  // 歌詞のある曲(r1226-838)
  {
    const l = await openListen(LYRIC_SONG, 'MASTER'), p = l.page;
    const press = (q) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().width > 0); if (e) e.click(); return !!e; }, q);
    const line = () => p.evaluate(() => { const e = document.querySelector('[data-rhythm-lyrics]'), b = document.querySelector('[data-rhythm-listen-bar]'); if (!e) return null;
      const r = (e.firstElementChild || e).getBoundingClientRect(), k = b && b.getBoundingClientRect();
      return { text: (e.querySelector('[data-rhythm-lyric-now]') || e).textContent, out: r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1, hit: !!k && r.left < k.right - 1 && k.left < r.right - 1 && r.top < k.bottom - 1 && k.top < r.bottom - 1 }; });
    const opt = () => p.evaluate(() => (JSON.parse(localStorage.getItem('mh_rhythm_view_options_v1') || '{}') || {}).lyricsDisplay);
    const keys = () => p.evaluate(() => Object.keys(localStorage).filter(k => /lyric/i.test(k)));
    const snap = async (n) => { if (process.env.MH_SHOT_DIR) await p.screenshot({ path: path.join(process.env.MH_SHOT_DIR, `lyrics-${n}.png`) }); };
    for (const [w, h, rot, lab] of SIZES) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(d => { try { RHYTHM_VIEW_ROTATION.set(d); } catch (_) {} }, rot);
      await p.waitForTimeout(1300); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^再開/.test(x.textContent.trim())); if (b) b.click(); }); await p.waitForTimeout(1200);
      // 歌が続く所(0:26〜0:50)へ合わせる
      for (let i = 0; i < 12; i++) { const ms = await p.evaluate(() => window.__mhTestHooks?.rhythmSongMs?.() ?? 0); if (ms > 25000 && ms < 44000) break; await press(`[data-rhythm-listen-seek="${ms < 26000 ? '10000' : '-10000'}"]`); await p.waitForTimeout(700); }
      await p.waitForFunction(() => !!document.querySelector('[data-rhythm-lyric-now]'), null, { timeout: 8000 }).catch(() => {});
      await p.waitForTimeout(700);
      const g = await vis(p), on = await line();
      check(`${lab}: 歌詞のある曲では「歌詞」のボタンが判定・コンボといっしょに出る`, g.lyrics && g.judge && g.combo && g.hide, JSON.stringify(g));
      check(`${lab}: 「歌詞」を足しても操作のボタン(${g.n}個)が画面に収まり、重ならず、押せる大きさで、字が切れない`, g.n >= 7 && !g.over.length && !g.out.length && !g.small.length && !g.clip.length, JSON.stringify({ over: g.over, out: g.out, small: g.small, clip: g.clip }));
      check(`${lab}: 歌詞が出て、画面からはみ出さず、操作の帯に重ならない`, !!on && !!on.text && !on.out && (rot || !on.hit), JSON.stringify(on));
      await snap(`${lab}-入`);
      await press('[data-rhythm-listen-toggle="lyrics"]'); await p.waitForTimeout(900);
      const off = await line(), saved = await opt(), st = await p.evaluate(() => document.querySelector('[data-rhythm-listen-toggle="lyrics"]')?.dataset.state);
      check(`${lab}: 「歌詞」を切ると歌詞が消え、鑑賞のオプションの「歌詞」に覚える(新しいキーは作らない)`, !off && saved === false && st === 'off' && !(await keys()).length, JSON.stringify({ off, saved, st, keys: await keys() }));
      await snap(`${lab}-切`);
      await press('[data-rhythm-listen-toggle="lyrics"]'); await p.waitForTimeout(900);
      check(`${lab}: もう1度押すと戻る`, (await opt()) === true && (await p.evaluate(() => document.querySelector('[data-rhythm-listen-toggle="lyrics"]')?.dataset.state)) === 'on', JSON.stringify(await opt()));
    }
    check('歌詞のある曲でもページのエラーが出ない', l.errors.length === 0, l.errors.slice(0, 3).join(' / '));
    await l.context.close();
  }
   await browser.close();
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.log('NG: 検査が途中で止まった — ' + String(e && e.message || e).slice(0, 300)); process.exit(1); });
