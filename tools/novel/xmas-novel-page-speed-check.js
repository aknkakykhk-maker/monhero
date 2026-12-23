#!/usr/bin/env node
// 事件簿『聖夜の名探偵』の読む画面で、台詞を送る1回ごとの重さを測る(台帳 r1126-115 追記11③・社長「ページ送りごとに画像の読み込み？か、なんかで流れが悪い」)。
//   node tools/novel/xmas-novel-page-speed-check.js            (本番の台本・CPU を4倍遅く・縦のスマホ)
//   NV_TAPS=200 で送る回数を変える / NV_CPU=1 で遅くしない / NV_VERBOSE=1 で1回ごとの数を出す / NV_JSON=<file> で数を書き出す
//
//   測る物(送り1回ごと。押してから 700ms のあいだ)
//     ・押してから次の絵が出るまで(最初のコマ)の時間
//     ・いちばん長いコマの間(50ms を超えたら「もたつく送り」)
//     ・新しく作られた <img> の数・絵の取り直し(ネット/置き場)・decode の数
//   見る所: monster-hero/src/parts/79-screen-xmas-novel.jsx の xmasNovelWarm(絵の先読み)と、開いているあいだの印 mh-nv-open(下の画面のアニメを止める)
//   直す前(2026-11-28・CPU 4倍遅く・78回): コマの間の中央 50ms・もたつく送り 29 回。直した後: 33ms・9 回
//   見張り(NG になる物)
//     ・次に出る立ち絵・背景を先に読んで decode しておく: 出た立ち絵の8割以上が先読みずみ
//     ・事件簿のあいだ、下に隠れた画面(HOME など)のアニメが止まっている
//     ・もたつく送りが2割以下・コマの間の中央が 40ms 以下(CPU 4倍遅くのときだけ)
//   調べる用: NV_TRACE=1(描画の内訳) / NV_PROFILE=1(JS の重い関数) / NV_IDLE_TRACE=1(触らないときの再計算の元)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.PORT || 8973);
const TAPS = Number(process.env.NV_TAPS || 100);
const CPU = Number(process.env.NV_CPU || 4);
// 基準の機械(クラウドの作業機・4コア)で、事件簿を開いた画面の中で下の計算に掛かる時間(ms・35〜42)。これより遅い機械では遅くする倍率をそのぶん下げる
const BENCH_REF_MS = 40;
const say = (m) => { if (process.env.NV_VERBOSE) console.log(`… ${m}`); };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

// ページに入れる見張り。送りごとのコマの間・<img> の作り直し・decode を数える
const PROBE = () => {
  const P = window.__nvProbe = { frames: [], imgNew: 0, imgSrc: 0, imgs: new WeakSet(), fig: 0, figWarm: 0 };
  const fig = (i) => { if (!i.closest || !i.closest('.mh-nv-fig')) return; P.fig++; try { if (typeof xmasNovelWarmed !== 'undefined' && xmasNovelWarmed.has(i.getAttribute('src'))) P.figWarm++; } catch (e) { /* 数えられなくても測る */ } };
  const loop = (t) => { P.frames.push(t); if (P.frames.length > 4000) P.frames.splice(0, 2000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  const seen = (n) => { if (n && n.tagName === 'IMG' && !P.imgs.has(n)) { P.imgs.add(n); P.imgNew++; fig(n); } if (n && n.querySelectorAll) n.querySelectorAll('img').forEach((i) => { if (!P.imgs.has(i)) { P.imgs.add(i); P.imgNew++; fig(i); } }); };
  new MutationObserver((list) => { for (const m of list) { if (m.type === 'attributes') { if (m.target.closest && m.target.closest('[data-xmas-novel]')) P.imgSrc++; } else m.addedNodes.forEach((n) => { if (n.closest && n.nodeType === 1 && (n.closest('[data-xmas-novel]') || (n.querySelector && n.querySelector('[data-xmas-novel]')))) seen(n); }); } })
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
};

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  const out = { taps: [] };
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    // 開催中(11/28 12:00)に時計をずらす
    await page.addInitScript({ content: `(() => { const off = Date.parse('2026-11-28T12:00:00+09:00') - Date.now(); const RD = Date;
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
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    // 「ダウンロード済み」に近づける: 事件簿の絵を一度ぜんぶ取っておく(置き場/ブラウザのキャッシュに入る)。decode はしない
    const warmed = await page.evaluate(async () => {
      const urls = new Set(Object.values(typeof XMAS_NOVEL_BG_IMG !== 'undefined' ? XMAS_NOVEL_BG_IMG : {}));
      try { for (const s of XMAS_NOVEL_SCRIPT.scenes) for (const r of s.rows) if (r.t === 'line' && r.w) { const f = xmasNovelFigureSrc(r.w, r.e); if (f && f.src) urls.add(f.src); } } catch (e) { /* 台本が読めなくても測る */ }
      await Promise.all([...urls].map((u) => fetch(u).then((r) => r.blob()).catch(() => null)));
      return urls.size;
    });
    say(`絵を ${warmed} 枚取っておいた`);
    await page.evaluate(PROBE);
    const opened = await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    check('事件簿が開く', opened === true);
    await page.locator('[data-xmas-novel-new]').click({ timeout: 15000 });
    await page.waitForTimeout(1500);
    const cdp = await ctx.newCDPSession(page);
    // 遅くする倍率を機械の速さに合わせる(2026-12-08)。基準(BENCH_REF_MS)を測った機械より遅い機械では、そのぶん倍率を下げる。
    // CI の機械は手元より遅く、そこへ4倍をかけると「スマホ4倍遅く」より重い端末を測ることになり、ゲームが同じでも落ちていた
    // (夜の全検査 12/08。手元で単独に回すと もたつく送り 3/98・中央 33ms で通る)。速い機械では4倍のまま(基準をゆるめない)
    let rate = CPU;
    let benchNote = '';
    if (CPU > 1) {
      const benchMs = await page.evaluate(() => { const runs = []; for (let k = 0; k < 7; k++) { const t0 = performance.now(); let x = 0; const a = []; for (let i = 0; i < 8000000; i++) { x = (x * 31 + i) % 1000003; if ((i & 1023) === 0) a.push({ v: x, s: String(x) }); } a.sort((m, n) => m.v - n.v); runs.push(performance.now() - t0); } runs.sort((m, n) => m - n); return runs[3]; });
      // 基準より遅いぶんだけ、なめらかに下げる(2026-12-08 r1208)。前は「25%遅いまでは4倍のまま・超えたら急に下げる」段差があり、
      // 基準より 0〜25% 遅い機械(CI に多い)では基準の端末より最大25%重い物を測っていて、日によって通ったり落ちたりした。
      // 測る端末(基準の機械の4倍遅く)は変えない。基準より速い機械は4倍のまま(基準をゆるめない)
      rate = benchMs <= BENCH_REF_MS ? CPU : Math.max(1, Math.round((CPU * BENCH_REF_MS / benchMs) * 10) / 10);
      benchNote = `機械の速さ 計算 ${Math.round(benchMs)}ms(基準 ${BENCH_REF_MS}ms)・CPU ${rate}倍遅く`;
      console.log(`機械の速さ: 計算 ${Math.round(benchMs)}ms(基準 ${BENCH_REF_MS}ms) → CPU を ${rate}倍遅くして測る`);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    }
    const imgReq = [];
    page.on('requestfinished', async (req) => { if (req.resourceType() === 'image' && /story-bg|stand-santa|assistant|monster/.test(req.url())) imgReq.push(req.url()); });
    ctx.on('request', (req) => { if (process.env.NV_REQLOG && req.resourceType() === 'image') console.log('req', req.url().slice(-60), req.serviceWorker() ? 'sw' : ''); });
    const look = () => page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const at = (s, a) => { const e = q(s); return e ? e.getAttribute(a) : null; };
      const root = q('[data-xmas-novel]');
      return { end: at('[data-xmas-novel-ending-card]', 'data-xmas-novel-ending-card'), sheet: at('[data-xmas-novel-sheet]', 'data-xmas-novel-sheet'),
        card: at('[data-xmas-novel-card]', 'data-xmas-novel-card'), scene: root && root.getAttribute('data-scene'), row: root && root.getAttribute('data-row') };
    });
    // 1回送って 700ms のあいだを測る(読む人の速さ)
    const tapAndMeasure = (sel) => page.evaluate(async (s) => {
      const P = window.__nvProbe;
      const el = document.querySelector(s);
      if (!el) return null;
      const n0 = P.imgNew, s0 = P.imgSrc;
      const dec0 = performance.getEntriesByType('resource').length;
      const t0 = performance.now();
      el.click();
      const first = await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame((t) => r(performance.now() - t0))));
      await new Promise((r) => setTimeout(r, 700));
      const fr = P.frames.filter((t) => t >= t0);
      let gap = 0; for (let i = 1; i < fr.length; i++) gap = Math.max(gap, fr[i] - fr[i - 1]);
      if (fr.length) gap = Math.max(gap, fr[0] - t0);
      return { first: Math.round(first), gap: Math.round(gap), imgNew: P.imgNew - n0, imgSrc: P.imgSrc - s0, res: performance.getEntriesByType('resource').length - dec0 };
    }, sel);
    // 何もしないで 2 秒置いたときのコマの間(裏で動いている物の重さ)
    const idle = await page.evaluate(async () => { const P = window.__nvProbe; const t0 = performance.now(); await new Promise((r) => setTimeout(r, 2000)); const fr = P.frames.filter((t) => t >= t0); let g = 0, sum = 0; for (let i = 1; i < fr.length; i++) { g = Math.max(g, fr[i] - fr[i - 1]); } return { frames: fr.length, gap: Math.round(g) }; });
    console.log(`触らずに2秒: コマ ${idle.frames} 枚・最長の間 ${idle.gap}ms`);
    if (process.env.NV_IDLE_TRACE) {
      const evs = []; cdp.on('Tracing.dataCollected', (d) => evs.push(...d.value));
      const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.invalidationTracking', transferMode: 'ReportEvents' });
      await page.waitForTimeout(2000);
      await cdp.send('Tracing.end'); await done;
      const u = evs.filter((e) => e.name === 'UpdateLayoutTree' && e.ph === 'X');
      console.log(`触らずに2秒の再計算: ${u.length} 回・合計 ${Math.round(u.reduce((n, e) => n + e.dur, 0) / 1000)}ms`);
      const inv = new Map(); evs.filter((e) => /Invalidat/.test(e.name)).forEach((e) => { const d = e.args && e.args.data || {}; const k = `${e.name} ${d.nodeName || ''} ${d.reason || d.invalidatedSelectorId || d.changedClass || d.changedAttribute || d.changedPseudo || ''}`; inv.set(k, (inv.get(k) || 0) + 1); });
      [...inv.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, n]) => console.log(`  ×${n} ${k}`));
      evs.length = 0;
    }
    if (process.env.NV_PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
    let traceDone = null;
    if (process.env.NV_TRACE) {
      const evs = [];
      cdp.on('Tracing.dataCollected', (d) => evs.push(...d.value));
      traceDone = new Promise((r) => cdp.once('Tracing.tracingComplete', () => r(evs)));
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink,cc,gpu', transferMode: 'ReportEvents' });
    }
    for (let i = 0; i < TAPS; i++) {
      const s = await look();
      if (s.end) break;
      let sel = '.mh-nv-stage';
      if (s.sheet) {
        // 選ぶ所は測らない(1つ目を選んで決定)
        await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]'); if (e) e.click(); });
        await page.waitForTimeout(150);
        await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-decide]:not([disabled])'); if (e) e.click(); });
        await page.waitForTimeout(600);
        continue;
      }
      if (s.card) sel = '[data-xmas-novel-card]';
      const r0 = imgReq.length;
      const m = await tapAndMeasure(sel);
      if (!m) continue;
      m.urls = imgReq.slice(r0).map((u) => u.replace(/^.*\/monster-hero\//, '')); m.net = m.urls.length; m.at = `${s.scene}/${s.row}`; m.kind = s.card ? 'card' : 'line';
      out.taps.push(m);
      say(`${i}: ${m.at} 最初 ${m.first}ms 最長 ${m.gap}ms img新 ${m.imgNew} src替 ${m.imgSrc} 取得 ${m.net}`);
    }
    if (traceDone) {
      await cdp.send('Tracing.end');
      const evs = await traceDone;
      const tn = new Map(); evs.filter((e) => e.name === 'thread_name').forEach((e) => tn.set(`${e.pid}:${e.tid}`, e.args.name));
      const agg = new Map();
      for (const e of evs) { if (e.ph !== 'X' || !e.dur) continue; const th = tn.get(`${e.pid}:${e.tid}`) || '?'; if (!/CrRendererMain|Compositor|Raster|ImageDecode|VizCompositor|CrGpuMain/.test(th)) continue; const k = `${th.replace(/Thread.*$/, '')} ${e.name}`; const a = agg.get(k) || [0, 0]; a[0] += e.dur; a[1]++; agg.set(k, a); }
      const ult = evs.filter((e) => e.name === 'UpdateLayoutTree' && e.args && e.args.elementCount != null).map((e) => e.args.elementCount).sort((a, b) => a - b);
      if (ult.length) console.log(`スタイルの再計算 ${ult.length} 回・対象の要素 中央 ${ult[Math.floor(ult.length / 2)]}・90% ${ult[Math.floor(ult.length * 0.9)]}・最大 ${ult[ult.length - 1]}`);
      console.log('トレースの重い処理(合計 ms・回数):');
      [...agg.entries()].sort((a, b) => b[1][0] - a[1][0]).slice(0, 40).forEach(([k, [d, n]]) => console.log(`  ${Math.round(d / 1000)}ms ×${n} ${k}`));
    }
    if (process.env.NV_PROFILE) {
      const { profile } = await cdp.send('Profiler.stop');
      const self = new Map(); const byId = new Map(profile.nodes.map((n) => [n.id, n]));
      const dt = profile.timeDeltas; const cnt = new Map();
      profile.samples.forEach((id, i) => cnt.set(id, (cnt.get(id) || 0) + (dt[i] || 0)));
      for (const [id, us] of cnt) { const n = byId.get(id); const cf = n.callFrame; const k = `${cf.functionName || '(anon)'} ${String(cf.url).split('/').pop()}:${cf.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + us); }
      const total = [...self.values()].reduce((a, b) => a + b, 0);
      console.log(`JS の自分の時間 上位(全 ${Math.round(total / 1000)}ms):`);
      [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, Number(process.env.NV_PROFILE) > 1 ? Number(process.env.NV_PROFILE) : 25).forEach(([k, us]) => console.log(`  ${Math.round(us / 1000)}ms ${k}`));
    }
    if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const behind = await page.evaluate(() => {
      const host = document.querySelector('[data-xmas-novel-host]');
      const list = typeof document.getAnimations === 'function' ? document.getAnimations() : [];
      const outside = list.filter((a) => { const t = a.effect && a.effect.target; return t && host && !host.contains(t); });
      return { mark: document.documentElement.classList.contains('mh-nv-open'), outside: outside.length, running: outside.filter((a) => a.playState === 'running').length, fig: window.__nvProbe.fig, figWarm: window.__nvProbe.figWarm };
    });
    const lines = out.taps.filter((t) => t.kind === 'line');
    const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
    const p90 = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length * 0.9)] : 0; };
    const slow = lines.filter((t) => t.gap > 50).length;
    const sum = { taps: lines.length, firstMed: med(lines.map((t) => t.first)), firstP90: p90(lines.map((t) => t.first)), gapMed: med(lines.map((t) => t.gap)), gapP90: p90(lines.map((t) => t.gap)),
      slow, imgNew: lines.reduce((n, t) => n + t.imgNew, 0), net: lines.reduce((n, t) => n + t.net, 0) };
    out.sum = sum;
    console.log(`送り ${sum.taps} 回(CPU ${CPU}倍遅く): 最初のコマ 中央 ${sum.firstMed}ms / 90% ${sum.firstP90}ms ・ 最長のコマの間 中央 ${sum.gapMed}ms / 90% ${sum.gapP90}ms ・ もたつく送り(>50ms) ${slow} 回 ・ <img> を作った ${sum.imgNew} 回 ・ 絵を取りに行った ${sum.net} 回`);
    if (process.env.NV_JSON) fs.writeFileSync(process.env.NV_JSON, JSON.stringify(out, null, 1));
    check('送りを30回以上測れた', lines.length >= 30, `${lines.length} 回`);
    check('事件簿のあいだ、下に隠れた画面のアニメは止まっている(印 mh-nv-open)', behind.mark && behind.running === 0, `下のアニメ ${behind.outside} 個・動いている ${behind.running} 個`);
    // 立ち絵は、出す前に先読みしてある(読み始めの数行と、人が初めて出る行は除いて 8割以上)
    check('出た立ち絵の8割以上が、先に読んで decode してあった', behind.fig > 0 && behind.figWarm >= behind.fig * 0.8, `${behind.figWarm} / ${behind.fig}`);
    if (CPU === 4) {
      // 落ちたとき、機械の速さと倍率も出す(CI では OK/NG の行しか残らないため)
      check('もたつく送り(コマの間が 50ms 超え)が 2割以下(CPU 4倍遅く・直す前は 3〜4割)', slow <= lines.length * 0.2, `${slow} / ${lines.length}・${benchNote}`);
      check('コマの間の中央が 40ms 以下(CPU 4倍遅く・直す前は 50ms)', sum.gapMed <= 40, `${sum.gapMed}ms・${benchNote}`);
    }
    check('実行時エラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally {
    await browser.close(); server.close();
  }
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
