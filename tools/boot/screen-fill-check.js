// iPhone のホーム画面のアイコンから開いた時の「画面を下まで使う」(配る HTML の __mhFill・2026-12-27)を、実ブラウザ(Chromium)で見張る。
//
//   node tools/boot/screen-fill-check.js
//
// 【なぜ要るか】iOS 26 から、アイコンから開くと 100svh・100dvh・innerHeight・position:fixed の下の端が、時計の帯のぶん短く返る(844 の画面が 797)。
//   社長の実機(iOS 27.2.1・390×844)の写真で、下の黒い帯が縦81(=47+34)・🔄横47ポイント。手元の Chromium では起きないので、svh と innerHeight を短くして再現する。
// 見ること:
//  ① 直しが切の時は、社長の写真と同じ帯(81)が再現できている(= この検査が、本当の不具合を見ている)。何も変えていない
//  ② 直しが入なら、短く返っても正しく返っても、途中で変わっても、画面・重ね・🔄横の器・タイトルが下の端(844)まで届き、行き過ぎない
//  ③ 下の案内のボタンは、ホームへ戻る棒(34)に重ならない
//  ④ Android・ブラウザの中・切り欠きの無い端末・古いアイコン(時計の帯の下から始まる形)では、直しが入でも高さが変わらない(Android の下のボタンが切れた 2026-09-05 を戻さない)
//  ⑤ 設定の「画面を下まで使う」が、アイコンから開いた時だけ1番上に出て、その場で切り替わり、開き直しても残る
//  ⑥ デバッグの「画面の高さを測る」に、写真1枚で要る数字がそろい、閉じられる
// 実機の WebKit が、短く返した所の外を本当に描くか・押せるかは、ここでは分からない(⑥の板で見る)
require('./first-tap').byHand();
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const { quietBootSeed } = require('./quiet-boot-seed');
const { setSafeArea } = require('../browser/stable-shot');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let bad = 0;
const check = (name, ok, detail) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); };
const IPHONE = { w: 390, H: 844, top: 47, bottom: 34, app: true };
const CASES = [
  { name: 'iPhone・短く返る・切', ...IPHONE, h: 797, on: false, body: 797, end: 763 },
  { name: 'iPhone・短く返る・入', ...IPHONE, h: 797, on: true, body: 844, end: 844, change: true, sheet: true },
  { name: 'iPhone・正しく返る・入', ...IPHONE, h: 844, on: true, body: 844, end: 844 },
  { name: '大きい iPhone・短く返る・入', w: 430, H: 932, top: 59, bottom: 34, app: true, h: 873, on: true, body: 932, end: 932 },
  { name: '切り欠きの無い iPhone・入', w: 375, H: 667, top: 0, bottom: 0, app: true, h: 667, on: true, body: 667, end: 667 },
  { name: '古いアイコン(時計の下から)・入', w: 390, H: 844, top: 0, bottom: 34, app: true, h: 797, on: true, body: 797, end: 797 },
  { name: 'iPhone のブラウザの中・入', w: 390, H: 844, top: 0, bottom: 0, app: false, h: 700, on: true, off: true, body: 700, end: 700 },
  { name: 'innerHeight が値だけの iPhone・入', ...IPHONE, h: 797, on: true, body: 844, end: 844, plain: true },
  { name: 'Android・入', w: 360, H: 800, top: 0, bottom: 0, app: false, h: 740, on: true, off: true, body: 740, end: 740 },
];
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    let body = fs.readFileSync(f);
    // svh を、あとから変えられる値に差し替える。html は短い箱にして、fixed の基準も短くする(実機と同じ)
    if (/monster-hero\/index\.html$/.test(f)) body = String(body).replace(/100svh(?=[ ;])/g, 'var(--sim-svh)').replace('</head>', '<style>html{height:var(--sim-svh)!important;contain:layout}</style></head>');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(body);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const one = async (c) => {
    const ctx = await browser.newContext({ viewport: { width: c.w, height: c.H }, screen: { width: c.w, height: c.H }, hasTouch: true, serviceWorkers: 'block' });
    const out = [], say = (n, ok, d) => out.push([`${c.name}: ${n}`, ok, d]);
    try {
      await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
      await ctx.addInitScript(quietBootSeed());
      await ctx.addInitScript(([app, h, on, plain]) => {
        if (app) Object.defineProperty(navigator, 'standalone', { value: true, configurable: true });
        const d = Object.getOwnPropertyDescriptor(window, 'innerHeight'); window.__simH = h;
        Object.defineProperty(window, 'innerHeight', plain ? { configurable: true, enumerable: true, writable: true, value: h } : { configurable: true, enumerable: true, set: d.set, get: () => window.__simH });
        const put = () => document.documentElement && document.documentElement.style.setProperty('--sim-svh', window.__simH + 'px'); put(); if (!document.documentElement) document.addEventListener('readystatechange', put);
        window.__simSet = (v) => { window.__simH = v; put(); window.dispatchEvent(new Event('resize')); };
        const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        save('mh_breeder_name', 'テスト'); save('mh_breeder_icon', 'Mocchi'); save('mh_onboarded', true); save('mh_intro_done', true); save('mh_tutorial_seen_v1', true); save('mh_masu_migrated', true); save('mh_first_battle_done_v1', true); save('mh_assistant_selected_v1', 'mua');
        localStorage.setItem('mh_debug_entry_v1', '1'); if (!on) localStorage.setItem('mhdev_screen_fill_v1', 'off'); // 既定は入
      }, [c.app, c.h, c.on, !!c.plain]);
      const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
      await setSafeArea(ctx, page, { top: c.top, bottom: c.bottom });
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
      await page.locator('#root .bd-tap').waitFor({ timeout: 30000 });
      const door = await page.evaluate(() => ({ b: document.querySelector('#root .is-door .bd-art').getBoundingClientRect().bottom, gap: document.documentElement.style.getPropertyValue('--mh-gap') }));
      if (c.app && c.top) say('タイトルの絵が下の端まで(行き過ぎない)', Math.abs(door.b - c.H) < 1, door);
      await page.mouse.click(c.w / 2, c.h * 0.3); // 扉の1回目(音が解ける)。2回目の「TAP TO START」で始まる
      await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 20000 });
      await page.locator('main.mh-home-scene').waitFor({ state: 'attached', timeout: 20000 });
      const measure = () => page.evaluate(() => {
        const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;inset:0;visibility:hidden'; document.body.appendChild(probe);
        const R = (e) => { const r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom) }; };
        RHYTHM_VIEW_ROTATION.set(90); const frame = RHYTHM_VIEW_ROTATION.frameStyle().width; RHYTHM_VIEW_ROTATION.set(0);
        const nav = [...document.querySelectorAll('.mh-home-refresh-nav button')].map(R), m = { on: document.documentElement.hasAttribute('data-mh-fill'), body: R(document.body), app: R(document.querySelector('.mh-app')), home: R(document.querySelector('main.mh-home-scene')), fixed: R(probe), ih: innerHeight, frame, nav: Math.max(...nav.map((x) => x.b)) };
        probe.remove(); return m;
      });
      const judge = (m, label, body, end) => {
        say(`${label}画面の器が ${body}・画面の下の端が ${end}`, m.body.b === body && m.app.b === end, m);
        if (c.plain) say(`${label}重ねの画面が ${body}(読み替えはしない)`, m.fixed.b === body && m.ih === c.h, m); // 起動して HOME まで来られる事が、ここの主な見どころ
        else say(`${label}重ねの画面・innerHeight・🔄横の器が ${body}`, m.fixed.b === body && m.ih === body && m.frame === `${body}px`, m);
        if (c.bottom && c.on) say(`${label}案内のボタンが、ホームへ戻る棒に重ならない`, m.nav <= body - c.bottom + 0.5 && m.home.b === body, m);
      };
      let m = await measure();
      say(`直しが${c.on && !c.off ? '効く' : '効かない'}`, m.on === (c.on && !c.off), m);
      judge(m, '', c.body, c.end);
      if (c.change) for (const v of [c.H, c.h]) { await page.evaluate((x) => window.__simSet(x), v); await page.waitForTimeout(200); judge(await measure(), `開いたまま ${v} に変わった後、`, c.body, c.end); }
      if (c.sheet) { // 短く返っている間に、ページが指で動いてしまっても戻る
        const moved = await page.evaluate(() => { document.documentElement.style.setProperty('height', '1200px', 'important'); window.scrollTo(0, 40); return window.scrollY; }); // 見張りがすぐ戻すので、動かした同じ時に読む
        await page.waitForFunction(() => window.scrollY === 0, null, { timeout: 3000 }).then(() => say('ページがずれても0へ戻る', moved > 0, moved), () => say('ページがずれても0へ戻る', false, moved));
        await page.evaluate(() => { document.documentElement.style.removeProperty('height'); });
        await page.evaluate(() => { const h = document.createElement('div'); h.id = 'sheet-host'; document.body.appendChild(h); ReactDOM.createRoot(h).render(React.createElement(ScreenHeightPanel)); });
        await page.locator('[data-screen-height-open]').evaluate((b) => b.click());
        const s = await page.evaluate(() => ({ rows: Object.fromEntries([...document.querySelectorAll('[data-screen-height-row]')].map((e) => [e.dataset.screenHeightRow, e.querySelector('dd').textContent])), log: document.querySelector('[data-screen-height-log]').textContent, b: document.querySelector('[data-screen-height-sheet]').getBoundingClientRect().bottom }));
        say('「画面の高さを測る」に、素の値と直した高さ・余白・移り変わりが出る', s.rows.innerHeight === '797' && s.rows['ゲームの高さ'] === '844' && s.rows['上の余白'] === '47' && s.rows['下の余白'] === '34' && /390×797.*390×844.*390×797/.test(s.log) && s.b === 844, s);
        await page.locator('[data-screen-height-tap]').click(); say('下の端の「ここを押す」が数えられる', /1回/.test(await page.locator('[data-screen-height-tap]').textContent()));
        await page.locator('[data-screen-height-close]').click(); say('板を閉じられる', (await page.locator('[data-screen-height-sheet]').count()) === 0);
      }
      // 設定の入り切り
      await page.evaluate(() => { const h = document.createElement('div'); h.id = 'set-host'; h.style.cssText = 'position:fixed;left:0;top:60px;width:300px;z-index:300000'; document.body.appendChild(h); ReactDOM.createRoot(h).render(React.createElement(React.Fragment, null, React.createElement(ScreenFillToggle), React.createElement('i', { id: 'set-mark' }))); });
      const lamp = page.locator('#set-host [data-screen-fill]');
      await page.locator('#set-mark').waitFor({ state: 'attached', timeout: 15000 }); // 一緒に置いた目印が出てから数える(出ないはずの場面でも、描き終わりが分かる)
      const shown = await lamp.count();
      say(`設定の「画面を下まで使う」が${c.app ? '出る' : '出ない'}`, shown === (c.app ? 1 : 0), shown);
      if (c.app && c.top) {
        const size = () => page.evaluate(() => ({ b: document.body.getBoundingClientRect().height, save: localStorage.getItem('mhdev_screen_fill_v1') })), first = await lamp.getAttribute('aria-pressed');
        await lamp.click(); const a = await size(), pa = await lamp.getAttribute('aria-pressed'); await lamp.click(); const b = await size();
        const on = c.H, off = c.h; // 切なら短く返った高さのまま
        say('押すとその場で切り替わり、もう一度押すと戻る', first === String(c.on) && pa === String(!c.on) && a.b === (c.on ? off : on) && a.save === (c.on ? 'off' : 'on') && b.b === (c.on ? on : off), { first, pa, a, b });
      }
      say('実行時エラーが出ない', errors.length === 0, errors);
    } catch (e) { say('最後まで見られた', false, String(e).slice(0, 300)); }
    await ctx.close(); return out;
  };
  // 2件ずつ並べて見る(4件だと混んだ台で起動が間に合わない)
  const results = []; let next = 0;
  await Promise.all([0, 1].map(async () => { while (next < CASES.length) { const i = next++; results[i] = await one(CASES[i]); } }));
  results.forEach((r) => r.forEach((x) => check(...x)));
  await browser.close(); server.close();
  console.log(bad ? `\nNG が ${bad} 件` : '\nすべてOK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
