// 本番で「曲を読み込んでいます」の窓の数字と棒を見る。書き込みは全部止める(読むだけ・使い捨てのブラウザ)
const { chromium } = require('playwright'); const DIR = __dirname, SONG = process.argv[2] || 'lamia', KBPS = +(process.argv[3] || 250);
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const errs = [], got = []; let stopped = 0;
  await c.routeWebSocket(/.*/, () => {});
  await c.route('**/*', r => { const q = r.request(), u = new URL(q.url()), pages = u.hostname === 'aknkakykhk-maker.github.io', store = u.pathname.startsWith('/storage/v1/object/public/');
    if (!['GET', 'HEAD'].includes(q.method()) || (!pages && !store && /supabase/.test(u.hostname))) { stopped++; return r.abort(); } return r.continue(); });
  await c.addInitScript((ids) => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
    put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_rhythm_hell_story_seen_v1']) put(k, true);
    put('mh_rhythm_owned_songs_v1', ids); }, [SONG]);
  const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  p.on('response', r => { if (/bgm-|\/storage\//.test(r.url())) got.push([r.status(), new URL(r.url()).pathname.startsWith('/storage') ? '置き場' : 'Pages', r.headers()['content-length'] || '大きさなし']); });
  const text = (re) => p.evaluate((x) => { const e = [...document.querySelectorAll('button')].find(y => new RegExp(x).test(y.textContent)); if (e) e.click(); return !!e; }, re);
  const click = (q) => p.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, q);
  const close = async () => { for (let i = 0; i < 10; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await p.waitForTimeout(300); } };
  try {
    await p.goto('https://aknkakykhk-maker.github.io/monhero/monster-hero/', { waitUntil: 'load', timeout: 60000 });
    console.log('build', await p.evaluate(async () => (await (await fetch('version.json', { cache: 'no-store' })).json()).build));
    for (const s of ['.bd-tap', '.bd-start']) await p.click(s, { timeout: 20000 }).catch(() => console.log('押せず ' + s));
    await p.waitForSelector('[data-home-fac="rhythm"]', { timeout: 40000 }); await p.waitForTimeout(1500); await close();
    await click('[data-home-fac="rhythm"]'); await p.waitForSelector('[data-rhythm-mode-solo]', { timeout: 20000 }); await p.waitForTimeout(600); await close();
    await click('[data-rhythm-mode-solo]'); await p.waitForSelector('[data-rhythm-song-row]', { timeout: 20000 }); await p.waitForTimeout(1500); await close();
    const cdp = await c.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: KBPS * 1024, uploadThroughput: 1e6 }); got.length = 0;
    const nm = await p.evaluate((id) => (RHYTHM_SONGS.find(s => s.songId === id) || {}).displayName, SONG);
    const hit = await p.evaluate((n) => { const r = [...document.querySelectorAll('[data-rhythm-song-row]')].find(x => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(n)); if (!r) return false; (r.matches('button') ? r : r.querySelector('button') || r).click(); return true; }, nm);
    console.log('曲', SONG, hit); await p.waitForTimeout(500); await text('^(▶\\s*)?決定$'); await p.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
    const see = () => p.evaluate(() => { const w = document.querySelector('[data-rhythm-audio-wait]'), x = document.querySelector('[data-rhythm-load-bar]'), f = x && x.querySelector('[data-rhythm-load-fill]'); return { 窓: w ? w.innerText.replace(/\s+/g, ' ') : null, 棒: x ? { 種類: x.dataset.rhythmLoadBar, 割合: Math.round(f.getBoundingClientRect().width / f.parentElement.getBoundingClientRect().width * 100) } : null, 鳴り: Object.keys(window.__mhAudioDebug ? window.__mhAudioDebug().playing.map(y => y.key) : []).length }; });
    const T = Date.now(); let last = '', shot = 0, opened = false;
    while (Date.now() - T < 60000) { const v = await see(), k = JSON.stringify(v); if (k !== last && (v.窓 || opened)) { console.log(((Date.now() - T) / 1000).toFixed(1) + '秒', k); last = k; } if (v.窓) { opened = true; if (!shot++) { await p.waitForTimeout(800); await p.screenshot({ path: (process.env.OUT||'/tmp') + '/prodbar-' + SONG + '.png' }); } } else if (opened) break; await p.waitForTimeout(1500); }
    await p.waitForTimeout(4000); console.log('窓が閉じたあと', JSON.stringify(await see())); await p.screenshot({ path: (process.env.OUT||'/tmp') + '/prodbar-' + SONG + '-after.png' });
    console.log('取り寄せ', JSON.stringify(got));
  } catch (e) { console.log('NG', e.message.slice(0, 300)); await p.screenshot({ path: (process.env.OUT||'/tmp') + '/prodbar-ng.png' }); }
  console.log('画面の誤り', JSON.stringify(errs), '止めた通信', stopped); await b.close();
})();
