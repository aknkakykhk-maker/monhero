// 撮影台: 本物のゲームを1回だけ起動し、曲えらび・結果を開いたままにして、見た目(CSS と飾りの部品)だけを差し替えて何度も撮る。
//   先に node tools/build.js。それから
//   REFRESH=0 CTRL=9777 node bench.js   本番の見た目 / REFRESH=1 CTRL=9787 node bench.js   新しい見た目(公開の印を入れた端末)
//   curl -s localhost:9787/shot -d '{"page":"songs","size":"tate","skin":"<このフォルダ>/b.js","out":"<出力>.png"}'
//   page = songs / result・size = tate(390×844) / yoko(844×390) / s320・state(結果) = record / fc / short / failed
//   "weigh":1 を付けると、写真の代わりに一覧を送る重さを測る(1コマあたりミリ秒)
// 保存はこのブラウザの中だけ。通信はにせの Supabase が受け止める(本番へは送らない)。
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const playwright = require('playwright');
const { openSession } = require(path.join(ROOT, 'tools/playbot/lib/session'));
const { prepareVeteran } = require(path.join(ROOT, 'tools/playbot/lib/seeds'));
const CTRL = Number(process.env.CTRL) || 9777, GAME = CTRL + 1;
const OUT = path.join(ROOT, 'tools', 'out', 'beat-bench', '_bot'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
const LIFE_FROM = 'BAD:-20, MISS:-50';
http.createServer((req, res) => {
  const r = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, r);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const type = MIME[path.extname(f)] || 'application/octet-stream';
  if (r === 'monster-hero/data/rhythm-list.js' || r === 'monster-hero/data/rhythm-mode.js') { res.writeHead(200, { 'Content-Type': type }); res.end(fs.readFileSync(f, 'utf8').replace(LIFE_FROM, 'BAD:0, MISS:0')); return; }
  res.writeHead(200, { 'Content-Type': type }); fs.createReadStream(f).pipe(res);
}).listen(GAME);

// 遊んでいる人に近い保存(曲ごとの点・ランク・印。マスモン4体・ビートP)
const seedPlayer = (refresh) => {
  try {
    if (refresh) localStorage.setItem('mh_home_refresh_preview_proto', '1');
    if (localStorage.getItem('__bench')) return; localStorage.setItem('__bench', '1');
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    const now = Date.now();
    const ids = [['Mocchi', 'モッチー'], ['Suezo', 'スエゾー'], ['Golem', 'ゴーレム'], ['Tiger', 'ライガー'], ['Ham', 'ハム'], ['Pixie', 'ピクシー']];
    put('mh_masu_mons', ids.map(([baseId, name], i) => ({ id: `shot-${i}`, baseId, name, bondXp: [900000, 400000, 120000, 60000, 30000, 9000][i], createdAt: now - i * 1000 })));
    put('mh_rhythm_monsters_v1', ['shot-0', 'shot-1', 'shot-2', 'shot-3']);
    put('mh_rhythm_event_points_v1', 12480);
    put('mh_player_rank_beat_v1', 0);
    const rec = (bestScore, maxCombo, o = {}) => ({ bestScore, maxCombo, played: true, clear: true, fullCombo: false, allExcellent: false, allMarvelous: false, ...o });
    const best = {
      mf_ichika_mix: { HARD: rec(931204, 412), EXPERT: rec(884310, 288) },
      monster_hero: { HARD: rec(988431, 655, { fullCombo: true }), EXPERT: rec(957120, 702, { fullCombo: true }), MASTER: rec(912450, 431) },
      six_eternel_beat: { HARD: rec(902115, 377), EXPERT: rec(861730, 240) },
      stay_with_me: { HARD: rec(1002340, 498, { fullCombo: true, allExcellent: true }), EXPERT: rec(966010, 611, { fullCombo: true }), MASTER: rec(889120, 350) },
      kiki_issen: { HARD: rec(947800, 420), EXPERT: rec(899310, 301) },
      kaze_ga_soyogu: { HARD: rec(812330, 190) },
      close_to_your_heart: { HARD: rec(955010, 520), EXPERT: rec(871200, 233) },
      dullahan: { HARD: rec(842110, 211) },
      journey: { HARD: rec(921100, 402), EXPERT: rec(903211, 388) },
      sheriruth: { HARD: rec(781200, 166) },
      only_my_railgun: { HARD: rec(990120, 601, { fullCombo: true }), EXPERT: rec(951200, 588) },
      crossing_field: { HARD: rec(911020, 377) },
    };
    put('mh_rhythm_best_v1', best); put('mh_rhythm_best_v2', best);
    put('mh_rhythm_select_v1', { sort: 'added', desc: false, noticeOpen: true, noticeOpenShort: false, noticeTouched: true, genre: 'all', favorites: ['stay_with_me', 'kiki_issen'] });
  } catch (e) {}
};
// 曲の時計を速める(結果の画面へ早く着く)
const clockInit = () => {
  const C = window.__vcClock = { speed: 1 };
  const P = (window.BaseAudioContext || window.AudioContext).prototype, d = Object.getOwnPropertyDescriptor(P, 'currentTime');
  if (d && d.get) Object.defineProperty(P, 'currentTime', { configurable: true, get() { return d.get.call(this) * C.speed; } });
};
const setResultState = (over) => {
  const el = document.querySelector('[data-rhythm-result-scroll]'); if (!el) return false;
  const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  for (let f = key && el[key]; f; f = f.return) {
    let h = f.memoizedState, n = 0;
    while (h && typeof h === 'object' && 'memoizedState' in h && n++ < 600) {
      const v = h.memoizedState;
      if (v && typeof v === 'object' && v.status === 'result' && v.result && h.queue && typeof h.queue.dispatch === 'function') {
        const base = window.__vcResult0 || (window.__vcResult0 = v);
        const next = { ...base, score: over.score, maxCombo: over.maxCombo, counts: { ...base.counts, ...over.judgments }, fast: over.fast, slow: over.slow, precise: over.precise, fastLow: over.fastLow || 0, slowLow: over.slowLow || 0,
          result: { ...base.result, ...over, judgments: { ...base.result.judgments, ...over.judgments }, recordFx: null, countAnim: false, liveLogPick: over.liveLog ? { downMs: null, early: false, worst: { index: 5, fromMs: 90000, toMs: 108000, count: 1 } } : base.result.liveLogPick } };
        h.queue.dispatch(next); return true;
      }
      h = h.next;
    }
  }
  return false;
};
const J = (a) => ({ MARVELOUS: a[0], EXCELLENT: a[1], GREAT: a[2], GOOD: a[3], BAD: a[4], MISS: a[5] });
const LOG = (r, b) => r.map((rate, i) => ({ fromMs: i * 18000, toMs: (i + 1) * 18000, total: 50, rate, bad: b[i], miss: 0 }));
const RESULTS = {
  record: { score: 962480, bestScore: 962480, previousBestScore: 931204, isNewRecord: true, cleared: true, fullCombo: false, allExcellent: false, allMarvelous: false, maxCombo: 412, fast: 62, slow: 48, precise: 214, judgments: J([318, 74, 9, 2, 1, 1]), tickShown: { just: 65, total: 66, miss: 1 }, liveLog: LOG([1, .98, .96, .9, .97, .86, .99, .97], [0, 0, 1, 0, 0, 1, 0, 0]) },
  fc: { score: 981200, bestScore: 981200, previousBestScore: 931204, isNewRecord: true, cleared: true, fullCombo: true, allExcellent: false, allMarvelous: false, maxCombo: 405, fast: 62, slow: 48, precise: 214, judgments: J([331, 68, 5, 1, 0, 0]), tickShown: { just: 66, total: 66, miss: 0 } },
  short: { score: 884310, bestScore: 931204, previousBestScore: 931204, isNewRecord: false, cleared: true, fullCombo: false, allExcellent: false, allMarvelous: false, maxCombo: 188, fast: 102, slow: 48, precise: 122, judgments: J([238, 122, 31, 8, 3, 3]) },
  failed: { score: 412300, bestScore: 931204, previousBestScore: 931204, isNewRecord: false, cleared: false, fullCombo: false, allExcellent: false, allMarvelous: false, maxCombo: 61, fast: 102, slow: 48, precise: 42, judgments: J([98, 82, 61, 38, 40, 86]) },
};
const SIZES = { tate: [390, 844], yoko: [844, 390], s320: [320, 568], ys: [568, 320] };
const FREEZE = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}';

async function open(kind, refresh) {
  process.env.SHOT_DSF = '2';
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  let seed = 7; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${GAME}/monster-hero/index.html`, port: GAME, out: OUT, rand, persona: kind, report, viewport: { width: 390, height: 844 } });
  const page = s.page;
  if (kind === 'result') await s.context.addInitScript(clockInit);
  await s.context.addInitScript(seedPlayer, refresh);
  await prepareVeteran(s);
  await s.boot(); await s.dismissOverlays(10);
  const click = (sel) => page.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, sel);
  const clickText = (p) => page.evaluate((src) => { const rx = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => rx.test((x.innerText || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, p);
  const closeAll = async () => { for (let i = 0; i < 10; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで読む|とじる)$'))) break; await page.waitForTimeout(250); } };
  await click('[data-home-fac="rhythm"]');
  await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 }); await page.waitForTimeout(800); await closeAll(); await s.dismissOverlays(6);
  await click('[data-rhythm-mode-solo]');
  await page.waitForSelector('[data-rhythm-demo-start]', { timeout: 30000 }); await page.waitForTimeout(700); await closeAll(); await s.dismissOverlays(6);
  for (let k = 0; k < 3 && (await s.tapLabel(/^この案内を閉じる$/, 400)); k++);
  if (kind === 'songs') {
    await click('[data-rhythm-song-row="stay_with_me"]'); await page.waitForTimeout(500);
    await click('[data-rhythm-difficulty="EXPERT"]'); await page.waitForTimeout(800);
    console.log('songs ready');
    return s;
  }
  await click('[data-rhythm-song-row="mf_ichika_mix"]'); await page.waitForTimeout(400);
  await click('[data-rhythm-difficulty="HARD"]'); await page.waitForTimeout(400);
  await page.evaluate(() => { window.__vcClock.speed = 30; document.querySelector('[data-rhythm-demo-start]').click(); });
  await page.waitForSelector('[data-rhythm-result-scroll]', { timeout: 150000 });
  await page.waitForTimeout(3500); await closeAll();
  await page.locator('[data-player-rank-xp-bar="beat"][data-player-rank-xp-bar-done="true"]').waitFor({ state: 'attached', timeout: 15000 }).catch(() => {});
  if (await page.locator('[data-player-rank-up="beat"]').count()) await page.locator('[data-player-rank-up-fx="beat"][data-player-rank-up-fx-stage="done"]').click({ timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(800);
  console.log('result ready', await page.evaluate(setResultState, RESULTS.record));
  return s;
}

// 見た目の差し替え: 皮のファイル(module.exports = { css, dress })。dress は画面の中で走る関数(飾りの部品だけを足す。.kx の印を付ける)
const undress = () => { document.querySelectorAll('.kx,#kx-css').forEach((e) => e.remove()); document.querySelectorAll('[data-kx]').forEach((e) => { e.removeAttribute('data-kx'); }); if (window.__kxUndo) { window.__kxUndo.reverse().forEach((f) => { try { f(); } catch (e) {} }); } window.__kxUndo = []; };
async function shot(S, o) {
  const s = S[o.page], page = s.page, [w, h] = SIZES[o.size || 'tate'];
  await page.evaluate(undress);
  const vp = page.viewportSize();
  if (vp.width !== w || vp.height !== h) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(900); }
  if (o.page === 'result' && o.state) { await page.evaluate(setResultState, RESULTS[o.state]); await page.waitForTimeout(500); }
  if (o.pre) { await page.evaluate(o.pre); await page.waitForTimeout(o.preWait || 500); }
  const before = Date.now();
  if (o.skin) {
    delete require.cache[require.resolve(o.skin)];
    for (const k of Object.keys(require.cache)) if (k.startsWith(path.dirname(o.skin))) delete require.cache[k];
    const skin = require(o.skin);
    await page.evaluate((css) => { const t = document.createElement('style'); t.id = 'kx-css'; t.textContent = css; document.head.appendChild(t); }, typeof skin.css === 'function' ? skin.css(o) : skin.css);
    if (skin.dress) await page.evaluate(`(${skin.dress.toString()})(${JSON.stringify(o)})`);
    await page.waitForTimeout(o.wait || 500);
  }
  if (o.freeze !== false) await page.addStyleTag({ content: FREEZE }).catch(() => {});
  if (o.scroll != null) await page.evaluate((v) => { const b = document.querySelector('[data-rhythm-result-scroll]') || document.querySelector('[data-rhythm-song-list]'); if (b) b.scrollTop = v; }, o.scroll);
  else if (o.page === 'result') await page.evaluate(() => { const b = document.querySelector('[data-rhythm-result-scroll]'); if (b) { b.scrollTop = 0; b.dispatchEvent(new Event('scroll')); } });
  await page.waitForTimeout(250);
  let extra = null;
  if (o.eval) extra = await page.evaluate(o.eval).catch((e) => String(e));
  if (o.out) { fs.mkdirSync(path.dirname(o.out), { recursive: true }); await page.screenshot({ path: o.out }); }
  return { ok: true, ms: Date.now() - before, extra };
}
// 重さ: 見た目を着せて、一覧を同じ速さで送る(結果の画面は中身を送る)。その間の作業の時間を足す
async function weigh(S, o) {
  await shot(S, { ...o, out: '', freeze: false });
  const page = S[o.page].page, cdp = S.cdp || (S.cdp = await page.context().newCDPSession(page));
  await page.evaluate(() => document.querySelectorAll('style').forEach((t) => { if (t.textContent.startsWith('*,*::before,*::after{animation:none')) t.remove(); }));
  await page.waitForTimeout(500);
  const ev = []; const on = (d) => ev.push(...d.value); cdp.on('Tracing.dataCollected', on);
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'cc'] } });
  const frames = await page.evaluate(async (sel) => { const el = document.querySelector(sel); const t0 = performance.now(); let n = 0; const base = el.scrollTop, max = el.scrollHeight - el.clientHeight; await new Promise((r) => { const f = (t) => { n++; const p = (performance.now() - t0) / 2400; if (p >= 1) return r(); el.scrollTop = base + Math.min(max - base, 2600) * (p < .5 ? p * 2 : 2 - p * 2); requestAnimationFrame(f); }; requestAnimationFrame(f); }); return n; }, o.page === 'songs' ? '[data-rhythm-song-list]' : '[data-rhythm-result-scroll]');
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done; cdp.off('Tracing.dataCollected', on);
  const sum = {}; const add = (k, d) => { sum[k] = (sum[k] || 0) + d / 1000; };
  for (const e of ev) if (e.ph === 'X' && e.dur) { if (['Layout', 'UpdateLayoutTree', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'FunctionCall', 'RasterTask', 'ImageDecodeTask', 'Decode Image', 'GPUTask', 'CompositeLayers'].includes(e.name)) add(e.name, e.dur); }
  const res = { frames, main: ['Layout', 'UpdateLayoutTree', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'FunctionCall'].reduce((a, k) => a + (sum[k] || 0), 0), raster: (sum.RasterTask || 0), gpu: sum.GPUTask || 0, decode: (sum['Decode Image'] || 0) + (sum.ImageDecodeTask || 0) };
  await cdp.send('LayerTree.enable').catch(() => {}); const layers = await new Promise((r) => { const h = (e) => { if (e.layers) { cdp.off('LayerTree.layerTreeDidChange', h); r(e.layers); } }; cdp.on('LayerTree.layerTreeDidChange', h); page.evaluate(() => { document.body.style.outline = '0px solid red'; document.body.offsetHeight; document.body.style.outline = ''; }); setTimeout(() => r([]), 1500); }); await cdp.send('LayerTree.disable').catch(() => {});
  res.layers = layers.filter((l) => l.drawsContent).length; res.layerMB = Math.round(layers.filter((l) => l.drawsContent).reduce((a, l) => a + l.width * l.height * 4 * 4, 0) / 1e5) / 10;
  res.art = await page.evaluate(async () => { let px = 0, n = 0; const seen = new Set(); document.querySelectorAll('img').forEach((i) => { if (i.naturalWidth && i.getAttribute('src') && !seen.has(i.src)) { seen.add(i.src); px += i.naturalWidth * i.naturalHeight; n++; } }); const urls = new Set(); document.querySelectorAll('style').forEach((t) => { if (t.media === 'not all') return; if (!t.matches('[data-rhythm-solo-picker-skin],[data-rhythm-solo-result-skin],#kx-css')) return; for (const m of t.textContent.matchAll(/url\(["']?((?:data:image\/webp|images\/)[^"')]+)/g)) urls.add(m[1]); }); let cssPx = 0; for (const u of urls) { const im = new Image(); im.src = u; await im.decode().catch(() => {}); cssPx += im.naturalWidth * im.naturalHeight; } return { imgs: n, imgMB: Math.round(px * 4 / 1e5) / 10, css: urls.size, cssMB: Math.round(cssPx * 4 / 1e5) / 10, nodes: document.querySelectorAll('*').length }; });
  for (const k of ['main', 'raster', 'gpu', 'decode']) res[k] = Math.round(res[k] / res.frames * 100) / 100;
  return res;
}
(async () => {
  const refresh = process.env.REFRESH === '1';
  const kinds = (process.env.PAGES || 'songs,result').split(',');
  const S = {};
  await Promise.all(kinds.map(async (k) => { S[k] = await open(k, refresh); }));
  let chain = Promise.resolve();
  http.createServer((req, res) => {
    let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => {
      chain = chain.then(async () => { try { const q = JSON.parse(b || '{}'); const r = q.weigh ? await weigh(S, q) : await shot(S, q); res.end(JSON.stringify(r) + '\n'); } catch (e) { res.end(JSON.stringify({ ok: false, error: String(e && e.stack || e).slice(0, 600) }) + '\n'); } });
    });
  }).listen(CTRL, () => console.log('BENCH READY'));
})().catch((e) => { console.log('BENCH FAILED', e); process.exit(1); });
