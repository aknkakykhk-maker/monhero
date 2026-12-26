#!/usr/bin/env node
// モンヒロビートの広い画面(タブレット・折りたたみ・パソコン)で、1人の曲選び・待ち合わせ・難易度選び・みんなの結果が、幅いっぱいに出て崩れないかを見張る(2026-12-26 r1226-051)。
//   node tools/ui/rhythm-wide-screens-check.js      (SHOT_DIR=<フォルダ> で止め絵も撮る)
// 見ること: 左右に黒い帯が出ない(幅1280まで)・ボタンが画面の外へ出ない・王冠と「i」が顔のふちに付く・「順位」が「準備完了」の右・
//           いちばん長い曲名でも重ならない・結果の名前と点が重ならない・版が3つある曲でも「決定」が見える・スマホの大きさでは広い並びにならない
'use strict';
const { passTitle } = require('../boot/pass-boot');
const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const fs = require('fs'); const path = require('path'); const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOT_DIR = process.env.SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const WIDE = [[860, 1000], [1000, 860], [653, 760], [1280, 800]];
const MEASURE = (step) => {
  const bad = []; const R = (e) => e && e.getBoundingClientRect(); const q = (s) => document.querySelector(s); const all = (s) => [...document.querySelectorAll(s)];
  const over = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const main = R(q(step === 'solo' ? 'main[data-rhythm-demo-home]' : 'main[data-rhythm-multi]'));
  if (main.width < Math.min(innerWidth, 1280) - 1) bad.push(`幅が${Math.round(main.width)}しか使われていない(画面${innerWidth})`);
  const list = q('[data-rhythm-song-list]');
  all('main button').forEach((b) => { if (list && list.contains(b)) return; const r = R(b); if (r.width > 0 && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1)) bad.push(`「${(b.innerText || '').trim().slice(0, 8)}」が画面の外`); });
  if (step === 'room' || step === 'ready') all('[data-rhythm-multi-member]').forEach((c) => {
    const span = c.querySelector(':scope > span.shrink-0'); const f = R(span.firstElementChild); const cx = (f.left + f.right) / 2, cy = (f.top + f.bottom) / 2, rad = f.width / 2; const cr = R(c);
    if (f.left < cr.left - 1 || f.right > cr.right + 1) bad.push('顔が札からはみ出す');
    [...span.children].slice(1).forEach((m) => { const r = R(m); const d = Math.hypot((r.left + r.right) / 2 - cx, (r.top + r.bottom) / 2 - cy); if (d > rad + 12 || d < rad - 16) bad.push(`王冠か「i」が顔のふちから離れる(${Math.round(d - rad)}px)`); });
    const nm = c.querySelector('[data-rhythm-multi-member-name]'); if (nm && over(f, R(nm))) bad.push('顔と名前が重なる');
  });
  if (step === 'ready') {
    const go = R(q('[data-rhythm-multi-ready]')), rank = R(q('[data-rhythm-multi-drawn-box] button[data-rhythm-multi-ranking]') || q('[data-rhythm-multi-drawn-box]>.shrink-0:last-child button'));
    if (!rank || rank.left < go.right - 1 || rank.left - go.right > 24 || rank.top > go.bottom || rank.bottom < go.top) bad.push('「順位」が「準備完了」の右に無い');
    const box = [['ジャケット', q('[data-rhythm-multi-drawn-box]>span:first-child')], ['曲名', q('[data-rhythm-multi-drawn]')], ['演出', q('[data-rhythm-multi-light-look]')], ['みんなのスコア', q('[data-rhythm-multi-live-toggle]')], ['難易度', q('[data-rhythm-multi-difficulties]')], ['準備完了', q('[data-rhythm-multi-ready]')], ['参加者', q('[data-rhythm-multi-cards]')]].filter((x) => x[1]);
    box.forEach(([n, e], i) => box.slice(i + 1).forEach(([m, g]) => { if (over(R(e), R(g))) bad.push(`${n}と${m}が重なる`); }));
    const looks = all('[data-rhythm-multi-look]').map((e) => Math.round(R(e).top)); if (new Set(looks).size > 1) bad.push('演出のボタンが2行に分かれる');
  }
  if (step === 'result') all('[data-rhythm-multi-result-row]').forEach((c) => {
    const row = [R(c.querySelector(':scope > span.shrink-0').firstElementChild), ...[':scope > span.truncate', '[data-rhythm-multi-fc-label]', '[data-rhythm-multi-score]'].map((s) => c.querySelector(s)).filter((e) => e && e.innerText.trim()).map(R)];
    row.forEach((r, i) => { if (i && r.top < row[i - 1].bottom - 1) bad.push(`結果の${i + 1}段目が上の段に重なる(${Math.round(row[i - 1].bottom - r.top)}px)`); });
    if (row[row.length - 1].bottom > R(c).bottom + 1) bad.push('点が札の外');
  });
  if (step === 'solo') {
    const l = R(list), d = R(q('[data-rhythm-song-detail]')), a = R(q('[data-rhythm-song-act]')), g = R(q('[data-rhythm-difficulty-row]'));
    if (l.right > d.left + 1) bad.push('一覧が、右の選んだ曲の欄に重なる');
    if (a.bottom > d.bottom + 1 || a.width < 100) bad.push('「決定」が欄の外');
    if (over(a, g)) bad.push('「決定」が難易度に重なる');
  }
  return [...new Set(bad)].join(' / ');
};
(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
    // 本番へはつながない(ページの外への通信は全部止める)
    await page.route((u) => !String(u).startsWith(base + '/'), (r) => r.abort());
    await page.addInitScript(() => { class FakeWS { constructor() { this.readyState = 0; this.topic = null; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen({}); }, 0); } deliver(obj) { const data = JSON.stringify(obj); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); } send(raw) { let m = null; try { m = JSON.parse(raw); } catch (_) { return; } if (m.event === 'phx_join') { this.topic = m.topic; this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }); return; } if (m.event !== 'broadcast') return; this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: m.payload && m.payload.payload } }); } close() { this.readyState = 3; setTimeout(() => this.onclose && this.onclose({}), 0); } } window.WebSocket = FakeWS; });
    await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'けんさ'); put('mh_rhythm_best_v2', { mf_ichika_mix: Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map((d) => [d, { bestScore: 950000, maxCombo: 400, played: true, clear: true, fullCombo: true }])) }); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_rhythm_tutorial_seen_v1', true); });
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
    await page.goto(`${base}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), undefined, { timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true });
    await passTitle(page, { timeout: 30000 }); await page.waitForTimeout(2500);
    for (let i = 0; i < 12; i++) { const hit = await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /^(スキップ|受け取る|閉じる|OK)$/.test((e.innerText || '').trim())); if (x) { x.click(); return true; } return false; }); if (!hit) break; await page.waitForTimeout(400); }
    await page.evaluate(() => document.querySelector('button[data-home-fac="rhythm"]').click());
    await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 }); await page.waitForTimeout(800);
    return page;
  };
  const look = async (page, step, label) => {
    for (const [w, h] of WIDE) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(600);
      let bad = await page.evaluate(MEASURE, step);
      if (step === 'ready') { // いちばん長い曲名でも(測ったら元へ戻す)
        const was = await page.evaluate(() => { const t = document.querySelector('[data-rhythm-multi-drawn]'); const w0 = t.textContent; t.textContent = [...RHYTHM_SONGS].map((x) => rhythmSongFullName(x)).sort((a, b) => b.length - a.length)[0]; return w0; });
        const long = await page.evaluate(MEASURE, step); if (long && long !== bad) bad = `${bad ? bad + ' / ' : ''}長い曲名: ${long}`;
        await page.evaluate((t) => { document.querySelector('[data-rhythm-multi-drawn]').textContent = t; }, was);
      }
      if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${step}-${w}x${h}.png`) }); }
      check(`${label}(${w}×${h}): 幅いっぱいに出て、崩れない`, !bad, bad);
    }
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
  };
  const step = (page, name, ms) => page.waitForFunction((n) => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === n, name, { timeout: ms });
  const solo = async () => {
    const page = await open();
    await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-mode-select] button')].find((e) => /ソロライブ/.test(e.innerText)).click());
    await page.waitForSelector('[data-rhythm-song-detail]', { timeout: 30000 }); await page.waitForTimeout(800);
    await look(page, 'solo', '1人の曲選び');
    const three = await page.evaluate(() => { const e = [...document.querySelectorAll('[data-rhythm-song-row]')].find((x) => Number(x.getAttribute('data-rhythm-song-row-versions')) >= 3); if (e) e.click(); return !!e; });
    check('1人の曲選び: 版が3つある曲を選べた', three); await page.waitForTimeout(500);
    await look(page, 'solo', '1人の曲選び・版が3つある曲');
    check('1人の曲選び(390×844): スマホでは広い並びにならない', await page.evaluate(() => !document.querySelector('main[data-rhythm-demo-home]').hasAttribute('data-mls')));
    await page.close();
  };
  const multi = async () => {
    const page = await open();
    await page.evaluate(() => document.querySelector('[data-rhythm-multi-free]').click()); await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelector('[data-rhythm-multi-free-create]').click());
    await step(page, 'matching', 30000); await page.waitForTimeout(1200);
    await page.evaluate(() => { for (const id of ['erubin', 'kiki', 'momosuke']) { const w = assistantById(id); RHYTHM_MULTI.summon({ masuId: `as:${id}`, assistantId: id, name: w ? w.name : id, level: 1, baseId: '', colors: null }); } });
    await page.waitForTimeout(2500); await look(page, 'room', '待ち合わせ');
    await page.evaluate(() => document.querySelector('[data-rhythm-multi-confirm]')?.click()); await step(page, 'select', 20000); await page.waitForTimeout(1000);
    await page.locator('[data-rhythm-multi-omakase]').click({ force: true });
    await step(page, 'ready', 60000); await page.waitForSelector('[data-rhythm-multi-ready]', { timeout: 20000 }); await page.waitForTimeout(600);
    await look(page, 'ready', '難易度選び');
    await page.locator('[data-rhythm-multi-ready]').click({ force: true });
    await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]'), null, { timeout: 90000 });
    await page.evaluate(() => RHYTHM_MULTI.reportResult(RHYTHM_MULTI.view().room.round, { score: 987654, cleared: true, fullCombo: true, allMarvelous: false, allExcellent: false, maxCombo: 431, judgments: { MARVELOUS: 400, EXCELLENT: 25, GREAT: 6, GOOD: 0, BAD: 0, MISS: 0 }, fast: 12, slow: 7 }, false, { diffId: 'HELL' }));
    for (let i = 0; i < 6; i++) { if (!(await page.evaluate(() => !!document.querySelector('[data-rhythm-play-area]')))) break; await page.evaluate(() => document.querySelector('[data-rhythm-pause]')?.click()); await page.waitForTimeout(700); await page.locator('[data-rhythm-pause-exit]').click({ force: true, timeout: 3000 }).catch(() => {}); await page.waitForTimeout(1000); }
    await step(page, 'result', 40000);
    const allIn = await page.waitForFunction(() => { const v = RHYTHM_MULTI.view(); return v && v.members.every((m) => m.res && m.res.startId === v.room.round); }, null, { timeout: 60000 }).then(() => true, () => false);
    check('みんなの結果がそろう', allIn); await page.waitForTimeout(2500);
    await look(page, 'result', 'みんなの結果');
    await page.close();
  };
  try { const done = await Promise.allSettled([solo(), multi()]); done.forEach((d) => { if (d.status === 'rejected') check('最後まで通る', false, String(d.reason && d.reason.message || d.reason).slice(0, 300)); }); check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / ')); }
  finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
