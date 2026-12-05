#!/usr/bin/env node
// 事件簿の字送り中の描き直しを測る(2026-12-05 社長「事件簿の文字の流れもカクつく」)。
//   node docs/progress/xmas-novel-typing-perf-2026-12-05/measure.js [ラベル]   (縦のスマホ・CPU を4倍遅く)
//   新しく始めて、同じ順に台詞を送る(1回ごとに字送りが終わるまで待つ)。字送り中だけのトレースを足して、
//   1秒あたりの Recalc Style(UpdateLayoutTree)・Layout・Paint・JS(TimerFire = setTimeout からの描き直し)の時間と回数を出す。
//   NV_TAPS=送る回数(既定 24) / NV_CPU=遅くする倍率(既定 4) / NV_SHOT=<dir> で字送りの途中と終わりの止め絵を撮る
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const seeds = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const PORT = 8000 + Math.floor(Math.random() * 900);
const TAPS = Number(process.env.NV_TAPS || 24);
const CPU = Number(process.env.NV_CPU || 4);
const LABEL = process.argv[2] || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
  const server = await serve();
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript({ content: `(() => { const off = Date.parse('2026-12-05T12:00:00+09:00') - Date.now(); const RD = Date;
      class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
      D.parse = RD.parse; D.UTC = RD.UTC; window.Date = D; })();` });
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    const opened = await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    if (opened !== true) throw new Error('事件簿が開かない');
    await page.locator('[data-xmas-novel-new]').click({ timeout: 15000 });
    await page.waitForTimeout(2500);
    // 字送り中かどうかとコマの記録
    await page.evaluate(() => {
      const P = window.__tp = { typing: 0, since: 0, frames: [], spans: [] };
      const loop = (t) => { const on = !!document.querySelector('[data-typing]'); if (on && !P.since) { P.since = t; console.timeStamp('nv-typing-on'); } if (!on && P.since) { console.timeStamp('nv-typing-off'); P.spans.push([P.since, t]); P.typing += t - P.since; P.since = 0; } if (on) P.frames.push(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    });
    const cdp = await ctx.newCDPSession(page);
    const evs = [];
    cdp.on('Tracing.dataCollected', (d) => evs.push(...d.value));
    const traceDone = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline' + (process.env.NV_INV ? ',disabled-by-default-devtools.timeline.invalidationTracking' : ''), transferMode: 'ReportEvents' });
    const rows = [];
    const shotDir = process.env.NV_SHOT ? path.resolve(process.env.NV_SHOT) : '';
    if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
    for (let i = 0; i < TAPS; i++) {
      const s = await page.evaluate(() => { const q = (x) => document.querySelector(x); const root = q('[data-xmas-novel]');
        return { sheet: !!q('[data-xmas-novel-sheet]'), card: !!q('[data-xmas-novel-card]'), row: root && root.getAttribute('data-row'), typing: !!q('[data-typing]') }; });
      if (s.sheet) {
        await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]'); if (e) e.click(); });
        await page.waitForTimeout(200);
        await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-decide]:not([disabled])'); if (e) e.click(); });
        await page.waitForTimeout(800); continue;
      }
      await page.evaluate((sel) => { const e = document.querySelector(sel); if (e) e.click(); }, s.card ? '[data-xmas-novel-card]' : '.mh-nv-stage');
      rows.push(s.row);
      if (shotDir && process.env.NV_FREEZE) {
        // 字送りの途中で止め、出たばかりの字のアニメを決まった時刻(NV_FREEZE ms)にそろえて撮る(にじみの見え方の見比べ用)
        await page.waitForTimeout(200);
        if (process.env.NV_DEBUG) console.error(JSON.stringify(await page.evaluate(() => { const sp = [...document.querySelectorAll('.mh-nv-ink')]; const an = document.getAnimations().map((x) => [x.animationName, x.effect && x.effect.target && x.effect.target.className, x.effect && x.effect.pseudoElement, x.playState]).filter((x) => /ink/.test(x[0])); const e = sp[sp.length - 1]; return { spans: sp.length, an: an.slice(0, 6), nAn: an.length, op: e && getComputedStyle(e).opacity, anim: e && getComputedStyle(e).animationName, after: e && getComputedStyle(e, '::after').content, fill: e && getComputedStyle(e, '::after').webkitTextFillColor, pos: e && getComputedStyle(e, '::after').position, sop: e && getComputedStyle(e).opacity + '/' + getComputedStyle(e, '::after').opacity, r: e && JSON.stringify(e.getBoundingClientRect()), txt: e && e.textContent }; })));
        await page.evaluate((ms) => { window.__frz = true; document.getAnimations().forEach((an) => { const t = an.effect && an.effect.target; const ink = t && t.classList && t.classList.contains('mh-nv-ink'); const pseudo = an.effect && an.effect.pseudoElement; if (ink || pseudo === '::after' && t.classList.contains('mh-nv-ink')) { an.pause(); an.currentTime = ms; } }); }, Number(process.env.NV_FREEZE));
        await page.locator('.mh-nv-box').screenshot({ path: path.join(shotDir, `${String(i).padStart(2, '0')}-freeze.png`) });
        await page.evaluate(() => document.getAnimations().forEach((an) => { if (an.playState === 'paused') an.play(); }));
      } else if (shotDir) { await page.waitForTimeout(260 * CPU / 4 + 120); await page.screenshot({ path: path.join(shotDir, `${String(i).padStart(2, '0')}-mid.png`) }); }
      await page.waitForFunction(() => !document.querySelector('[data-typing]'), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(400);
      if (shotDir) await page.screenshot({ path: path.join(shotDir, `${String(i).padStart(2, '0')}-end.png`) });
      if (shotDir && process.env.NV_INKCARD && !s.card) {
        // にじみの見え方の見比べ: 字送りが終わった文の窓に、出たばかりの字を24字並べ、1字ずつ 18ms ずらした時刻で止めて撮る
        const ok = await page.evaluate(() => {
          const t = document.querySelector('.mh-nv-text'); if (!t) return false;
          const c = t.cloneNode(false); c.removeAttribute('data-typing'); c.setAttribute('data-nv-inkcard', '');
          const str = '雪の夜、古い屋敷で事件は起きた。扉の向こうに誰かいる';
          [...str].forEach((ch) => { const sp = document.createElement('span'); sp.className = 'mh-nv-ink'; sp.dataset.c = ch; sp.textContent = ch; c.appendChild(sp); });
          t.style.display = 'none'; t.parentNode.insertBefore(c, t);
          const sp = [...c.querySelectorAll('.mh-nv-ink')];
          document.getAnimations().forEach((an) => { const tg = an.effect && an.effect.target; const k = sp.indexOf(tg); if (k < 0) return; an.pause(); an.currentTime = Math.max(0, (sp.length - 1 - k) * 18); });
          return true;
        });
        if (ok) {
          await page.waitForTimeout(150);
          await page.locator('[data-nv-inkcard]').screenshot({ path: path.join(shotDir, `${String(i).padStart(2, '0')}-ink.png`) });
          await page.evaluate(() => { const c = document.querySelector('[data-nv-inkcard]'); if (c) { c.nextSibling.style.display = ''; c.remove(); } });
        }
      }
    }
    await cdp.send('Tracing.end'); await traceDone;
    if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const P = await page.evaluate(() => window.__tp);
    // 字送り中(ページの時計)だけを数える。トレースの ts(μs)とページの時計を、最初の rAF 印で合わせる代わりに
    // 「字送り中の区間」の ts を TimeStamp で取らず、描画の側の印 data-typing の切り替わりで合わせるのは難しいので、
    // ここでは字送り中の区間の合計で割る(送り以外の待ちは 400ms ずつで同じ)。
    const tn = new Map(); evs.filter((e) => e.name === 'thread_name').forEach((e) => tn.set(`${e.pid}:${e.tid}`, e.args.name));
    const main = (e) => /CrRendererMain/.test(tn.get(`${e.pid}:${e.tid}`) || '');
    const agg = {};
    const add = (k, e) => { const a = agg[k] || (agg[k] = { ms: 0, n: 0 }); a.ms += e.dur / 1000; a.n++; };
    // 字送り中の区間(ページの印 nv-typing-on / off)にかかる物だけを数える
    const marks = evs.filter((e) => e.name === 'TimeStamp' && e.args && e.args.data && /^nv-typing-/.test(e.args.data.message)).sort((a, b) => a.ts - b.ts);
    const wins = []; let on = null;
    for (const m of marks) { if (m.args.data.message === 'nv-typing-on') on = m.ts; else if (on != null) { wins.push([on, m.ts]); on = null; } }
    const inWin = (ts) => wins.some(([a, b]) => ts >= a && ts <= b);
    const winSec = wins.reduce((n, [a, b]) => n + (b - a), 0) / 1e6;
    for (const e of evs) {
      if (e.ph !== 'X' || !e.dur || !main(e) || !inWin(e.ts)) continue;
      if (e.name === 'FunctionCall') add('JS(FunctionCall)', e);
      if (e.name === 'UpdateLayoutTree') add('RecalcStyle', e);
      else if (e.name === 'Layout') add('Layout', e);
      else if (e.name === 'Paint') add('Paint', e);
      else if (e.name === 'PrePaint') add('PrePaint', e);
      else if (e.name === 'TimerFire') add('JS(TimerFire)', e);
      else if (e.name === 'FireAnimationFrame') add('JS(rAF)', e);
      else if (e.name === 'Layerize' || e.name === 'UpdateLayer' || e.name === 'CompositeLayers') add('Composite', e);
    }
    if (process.env.NV_INV) {
      const inv = new Map(); evs.filter((e) => /Invalidat|ScheduleStyleRecalculation/.test(e.name) && inWin(e.ts)).forEach((e) => { const d = (e.args && e.args.data) || {}; const k = `${e.name} ${d.nodeName || ''} ${d.reason || d.invalidatedSelectorId || d.changedClass || d.changedAttribute || d.changedPseudo || d.changedId || ''}`; inv.set(k, (inv.get(k) || 0) + 1); });
      [...inv.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([k, n]) => console.error(`  ×${n} ${k}`));
      const ult = evs.filter((e) => e.name === 'UpdateLayoutTree' && inWin(e.ts) && e.args && e.args.elementCount != null).map((e) => e.args.elementCount).sort((a, b) => a - b);
      if (ult.length) console.error(`再計算の対象の要素 中央 ${ult[Math.floor(ult.length / 2)]}・90% ${ult[Math.floor(ult.length * 0.9)]}`);
    }
    const typingSec = winSec || P.typing / 1000;
    let gap = []; for (let i = 1; i < P.frames.length; i++) { const d = P.frames[i] - P.frames[i - 1]; if (d < 1000) gap.push(d); }
    gap.sort((a, b) => a - b);
    const res = { label: LABEL, cpu: CPU, taps: rows.length, typingSec: +typingSec.toFixed(2), rows: rows.slice(0, 40), perTypingSec: {}, total: {},
      frameGap: gap.length ? { median: +gap[Math.floor(gap.length / 2)].toFixed(1), p90: +gap[Math.floor(gap.length * 0.9)].toFixed(1), max: +gap[gap.length - 1].toFixed(1), frames: gap.length } : null, errors };
    for (const [k, v] of Object.entries(agg)) { res.total[k] = { ms: Math.round(v.ms), n: v.n }; res.perTypingSec[k] = { ms: +(v.ms / typingSec).toFixed(1), n: +(v.n / typingSec).toFixed(1) }; }
    console.log(JSON.stringify(res, null, 1));
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
