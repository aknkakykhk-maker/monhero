#!/usr/bin/env node
// モンヒロビートのモード選び(新しい見た目)の、上の帯とソロライブの札の見張り(2026-12-23 社長の iPhone で2つ崩れていた)。
//   node tools/mode/rhythm-mode-top-check.js      (SHOT_DIR=<フォルダ> で、測った形を写す)
// ① iPhone の Safari だけで中身が縮む button が、モード選びに無い(lib/safari-button.js。ソロライブの絵と字が札の左半分に縮んでいた)
// ② ソロライブの絵と「ソロライブ」の行は、札いっぱい
// ③ 周回の札 6種(なし・周回中・追いつき中・再開・始め直す・止まった理由だけ)× 縦4つ・横・PC: 題が切れない・札の字が切れない・上の帯の物どうしが重ならない
//    周回中は、帯の高さが普段と同じ(札が増えて下の並びを押し下げない)
// ④ 切り欠きのある縦(390×844)と 320×568・375×667 で、練習中の助手 0・1・3人 × 周回中 あり/なし: 顔は絵の中・道具の列が最初から見える
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..'), SHOT_DIR = process.env.SHOT_DIR || '', NAME = '[data-rhythm-mode-select]';
const { passTitle } = require('../boot/pass-boot'), { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed'), { safariShrunkButtons } = require('./lib/safari-button');
let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch (_) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !d ? '' : ` — ${d}`}`); if (!ok) failed += 1; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
// 札の中身は本物の部品(RhythmQuickRunPill)で作る
const PILLS = [['なし', null], ['周回中', { wave: 1, loops: 4 }], ['追いつき中', { wave: 10, loops: 999, catchingUp: true }], ['再開', { finished: true, canResume: true, reason: '止まりました' }], ['始め直す', { finished: true, canRestart: true, reason: '終わりました' }], ['止まった理由', { finished: true, reason: 'アプリが裏に回ったので周回が止まりました（ふだんは戻ると自動で続きます）' }]];
const SIZES = [['縦390(切り欠き)', 390, 844, 47, 34], ['縦375', 375, 667, 0, 0], ['縦360', 360, 640, 0, 0], ['縦320', 320, 568, 0, 0], ['横', 844, 390, 0, 0], ['PC', 1280, 800, 0, 0]];
(async () => {
  const server = await new Promise((r) => { const s = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }); s.listen(0, '127.0.0.1', () => r(s)); });
  const BASE = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await page.route('**/*', (r) => { const u = r.request().url(); return u.startsWith(BASE) || /^(data|blob):/.test(u) ? r.continue() : r.abort(); });
    // 時計は夜9時にそろえる(夜中は助手が寝ていて「練習中」が出ない)
    await page.clock.install({ time: new Date('2026-12-23T21:00:00+09:00') });
    await page.addInitScript(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }; put('mh_breeder_name', 'けんさ'); put('mh_breeder_icon', 'Mocchi'); ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_assistant_unlock_seen_v1'].forEach((k) => put(k, true)); put('mh_assistant_selected_v1', 'atsu'); });
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
    await page.goto(`${BASE}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true }); await passTitle(page, { timeout: 60000 });
    const close = async () => { for (let i = 0; i < 30; i++) { const hit = await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /^(スキップ|受け取る|確認|閉じる|OK|あとで読む|あとで)$/.test((e.innerText || '').trim())); if (x) { x.click(); return true; } return false; }); if (!hit) break; await page.waitForTimeout(250); } };
    for (let i = 0; i < 40 && !(await page.$(`${NAME} [data-rhythm-mode-solo]`)); i++) { await close(); await page.evaluate(() => { const x = document.querySelector('button[data-home-fac="rhythm"]'); if (x && x.offsetParent) x.click(); }); await page.waitForTimeout(700); }
    await page.waitForSelector(`${NAME} [data-rhythm-mode-solo]`, { timeout: 30000 }); await page.waitForTimeout(1500); await close();
    if (!(await page.evaluate(() => !!document.querySelector('html[data-mh-refresh] [data-rhythm-mode-select].mhbr-refit')))) { console.log('SKIP: 新しい見た目の印が切なので、見る物がありません'); return; }
    check('モード選びが、部品の公開と一緒に読めている', await page.evaluate(() => typeof RhythmQuickRunPill === 'function' && typeof assistantLifeBeatIds === 'function'));
    const pill = (info) => page.evaluate((v) => {
      document.querySelectorAll('[data-check-pill]').forEach((e) => e.remove()); if (!v) return;
      const box = document.createElement('div'), root = ReactDOM.createRoot(box); ReactDOM.flushSync(() => root.render(React.createElement(RhythmQuickRunPill, { info: v, onRestart() {}, onResume() {}, widthClass: 'max-w-[42%]' })));
      const e = box.firstElementChild.cloneNode(true), head = document.querySelector('[data-rhythm-mode-select]>header'); e.setAttribute('data-check-pill', ''); head.insertBefore(e, head.lastElementChild); root.unmount();
    }, info);
    // 練習中の人を決めて、描き直させる(「コメント」を切って入れる)。いまの様子は画面を開くたびに作り直されるので、開いた後に置く
    const practice = (n) => page.evaluate(async (k) => {
      const life = ASSISTANT_LIFE_STORE.state.life, ids = ['mua', 'kiki', 'momosuke'].slice(0, k); life.abs = assistantLifeSlotAt().abs;
      life.groups = (life.groups || []).map((g) => ({ ...g, ids: g.ids.filter((id) => !ids.includes(id)) })).filter((g) => g.ids.length).map((g) => (g.doing === 'practice' ? { ...g, doing: 'snack', place: 'cafe' } : g));
      Object.keys(life.solo || {}).forEach((id) => { if (ids.includes(id)) delete life.solo[id]; else if (life.solo[id] && life.solo[id].doing === 'practice') life.solo[id] = { ...life.solo[id], doing: 'snack', place: 'cafe' }; });
      if (ids.length) life.groups.push({ ids, doing: 'practice', place: 'beat' });
      for (let i = 0; i < 2; i++) { document.querySelector('[data-rhythm-mode-toggle-comment]').click(); await new Promise((r) => setTimeout(r, 120)); }
      return document.querySelectorAll('[data-mode-v2-hero-visitors] [data-rhythm-beat-visitor]').length;
    }, n);
    const size = async ([, w, h, top, bottom]) => { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, topMax: top, bottom, bottomMax: bottom, left: 0, leftMax: 0, right: 0, rightMax: 0 } }); await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(450); };
    // ビートクエストの石がある時は、1段増えるぶん道具の列が下へ送られる(社長 12/27 r1226-227 の「石で1段」。送れば見える形で OK)。
    //   代わりに、石・4つの遊び方・ひとことが送らずに見える事と、いちばん下まで送れば道具の列が全部見える事を見る
    const measure = () => page.evaluate(() => {
      const hubSeen = (M, body) => {
        if (!M.querySelector('[data-rhythm-mode-hub]')) return { hub: false, first: [], dockEnd: 0 };
        const sc = M.querySelector('[data-mode-v2-body]'), box = [sc, ...sc.querySelectorAll('*')].find((e) => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) || sc;
        const first = Object.entries({ ビートクエスト: '[data-rhythm-mode-hub-open]', フリーマッチ: '[data-rhythm-multi-free]', プライベート: '[data-rhythm-mode-private]', ダンジョン: '[data-rhythm-mode-dungeon]', ランキング: '[data-rhythm-mode-ranking]', ひとこと: '[data-rhythm-mode-assistant-line]' }).filter(([, q]) => { const e = M.querySelector(q), r = e && e.getBoundingClientRect(); return !r || !r.height || r.bottom > body.b + 1 || r.top < body.t - 1; }).map(([k]) => k);
        const was = box.scrollTop; box.scrollTop = 1e6; const dockEnd = Math.round(M.querySelector('[data-mode-v2-dock]').getBoundingClientRect().bottom - body.b); box.scrollTop = was; return { hub: true, first, dockEnd };
      };
      const M = document.querySelector('[data-rhythm-mode-select]'), h = M.querySelector(':scope>header'), q = (s) => M.querySelector(s), R = (e) => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const box = { 戻る: q('[data-rhythm-back]'), 題: q('.mhms-title'), モード選び: q('.mhbr-subtitle'), ランクの札: q('[data-player-rank-badge]'), ランクの棒: q('header [role=progressbar]'), 次のランクまで: q('[data-player-rank-strip]>small'), 周回の札: q('[data-rhythm-multi-quick-run]'), 向き: q('[data-rhythm-orientation-toggle]') };
      const on = Object.entries(box).map(([k, e]) => [k, R(e)]).filter(([, r]) => r), hit = [];
      for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) { const [a, x] = on[i], [b, y] = on[j]; if (Math.min(x.r, y.r) - Math.max(x.l, y.l) > 1 && Math.min(x.b, y.b) - Math.max(x.t, y.t) > 1) hit.push(`${a}と${b}`); }
      const t = box.題, p = box.周回の札, card = R(q('[data-rhythm-mode-solo]')), body = R(q('[data-mode-v2-body]')), stage = R(q('.mhbr-stage')), line = R(q('.mhbr-entry-line')), dock = R(q('[data-mode-v2-dock]'));
      const face = [...M.querySelectorAll('[data-mode-v2-hero-visitors] [data-rhythm-beat-visitor]')].map(R).filter(Boolean);
      return { head: Math.round(R(h).h), over: hit, titleCut: t.scrollWidth - t.clientWidth, pillCut: p ? Math.max(p.scrollWidth - p.clientWidth, p.scrollHeight - p.clientHeight) : 0, stage: Math.round(card.w - stage.w), line: Math.round(card.w - line.w), faces: face.length, faceOut: face.filter((r) => !(r.l >= stage.l - 1 && r.r <= stage.r + 1 && r.t >= stage.t - 1 && r.b <= stage.b + 1)).length, dockOut: Math.round(dock.b - body.b), ...hubSeen(M, body) };
    });
    const shot = async (n) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${n}.png`) }); };
    for (const s of SIZES) {
      await size(s); await pill(null); const shrunk = await page.evaluate(safariShrunkButtons, NAME), base = await measure(), bad = [];
      check(`${s[0]}: iPhone の Safari だけで中身が縮むボタンが無い`, !shrunk.length, shrunk.join(' '));
      check(`${s[0]}: ソロライブの絵と字の行が、札いっぱい`, base.stage <= 6 && base.line <= 6, `絵は札より ${base.stage}px・行は ${base.line}px 狭い`);
      for (const [name, info] of PILLS) {
        await pill(info); const m = await measure(); await shot(`${s[1]}x${s[2]}-${name}`);
        if (m.over.length) bad.push(`${name}: ${m.over.join('・')}が重なる`); if (m.titleCut > 0) bad.push(`${name}: 題が ${m.titleCut}px 切れる`);
        if (s[1] < s[2] && m.pillCut > 1) bad.push(`${name}: 札の字が ${m.pillCut}px 切れる`); if (name === '周回中' && Math.abs(m.head - base.head) > 1) bad.push(`${name}: 帯の高さが ${base.head} → ${m.head}`);
      }
      check(`${s[0]}: 周回の札 6種で、題も札も切れず、帯の物が重ならない`, !bad.length, bad.join(' / '));
    }
    for (const s of SIZES.filter((x) => x[1] < x[2] && x[1] !== 360)) {
      await size(s); const bad = [];
      for (const n of [0, 1, 3]) {
        await pill(null); const seen = await practice(n); if (seen !== n) bad.push(`練習中 ${n}人のはずが、顔が ${seen}`); await page.waitForTimeout(150);
        for (const run of [0, 1]) { await pill(PILLS[run][1]); const m = await measure(), at = `練習中${n}人${run ? '・周回中' : ''}`; await shot(`${s[1]}x${s[2]}-練習${n}-周回${run}`); if (m.stage > 6 || m.line > 6) bad.push(`${at}: 絵が札より ${m.stage}px 狭い`); if (m.faceOut) bad.push(`${at}: 顔が ${m.faceOut}つ、絵の外`); if (!m.hub && m.dockOut > 1) bad.push(`${at}: 道具の列が ${m.dockOut}px 隠れる`); if (m.dockEnd > 1) bad.push(`${at}: 下まで送っても、道具の列が ${m.dockEnd}px 隠れる`); if (m.first.length) bad.push(`${at}: ${m.first.join('・')}が、送らないと見えない`); if (m.over.length) bad.push(`${at}: ${m.over.join('・')}が重なる`); }
      }
      check(`${s[0]}: 練習中 0・1・3人 × 周回中 あり/なし で、顔は絵の中・道具の列まで見える`, !bad.length, bad.join(' / '));
    }
    check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
})().then(() => { console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0); }).catch((e) => { console.log(`NG: 途中で止まりました — ${String(e).split('\n')[0]}`); process.exit(1); });
