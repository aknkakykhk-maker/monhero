#!/usr/bin/env node
// HOME・更新履歴・助手ライフの道順を10秒ごとに測る(2026-12-13 落ちる件の4本同時計測・担当 home)。数字を出すだけの台本。
//   node docs/progress/crash-routes-2026-12-13/home/home-route.js [--iphone] [--no-keep] [--json <出力>]
//   道順: HOME 30秒 → 更新履歴を開いて下へ送りながら60秒 → 閉じて HOME 30秒 → 助手ライフ 60秒 → 閉じて HOME 30秒 → 更新履歴 30秒 → 閉じて HOME 30秒
//   --iphone  … 390×844@3(既定は Android 707×739@2.63・Android 10 Chrome 158 の名乗り)
//   --no-keep … 画面に出た絵を握る仕組み(20-market-notices-help.jsx の IMAGE_KEEP_MAX = 300)を 0 にした版(tools/run/repeat-memory-measure.js --no-keep と同じ差し替え)
//   列: 秒・場面・JS(MB)・描画のプロセス全体(private footprint MB)・ほどいた絵(cc/image_memory MB)・GPU のプロセス(MB)・音(生きている AudioBuffer MB)・部品・<img> の数・JS が握る Image の数
//   GC はしない(ふだんの遊び方と同じ)。通信は全部差し替える(本物へ書かない)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const TOOL = fs.readFileSync(path.join(ROOT, 'tools/run/repeat-memory-measure.js'), 'utf8');
// 道具の pageCounters(AudioBuffer・Image・setInterval を数える仕掛け)をそのまま取り出して使う(道具は書き換えない)
const pageCounters = new Function(`return (${TOOL.slice(TOOL.indexOf('const pageCounters = () => {') + 'const pageCounters = '.length, TOOL.indexOf('\n};', TOOL.indexOf('const pageCounters = () => {')) + 2)});`)();
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const args = process.argv.slice(2);
const IPHONE = args.includes('--iphone'), NO_KEEP = args.includes('--no-keep'), NO_UA = args.includes('--no-android-ua'); // --no-android-ua … 画面は 707×739@2.63 のまま、名乗りだけ Android にしない(Android だけの軽い表示を外して比べる)
// --vp WxH@dpr … 画面の大きさと画素の密度を自由に(切り分け用) / --short … HOME 10秒 → 助手ライフ 30秒 → 閉じて HOME 10秒 だけ
const VP = args.includes('--vp') ? args[args.indexOf('--vp') + 1].match(/^(\d+)x(\d+)@([\d.]+)$/) : null, SHORT = args.includes('--short');
const JSON_OUT = args.includes('--json') ? args[args.indexOf('--json') + 1] : '';
const PORT = 8000 + Math.floor(Math.random() * 900);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'));
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(VP ? { viewport: { width: +VP[1], height: +VP[2] }, deviceScaleFactor: +VP[3], isMobile: true, hasTouch: true } : IPHONE ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 707, height: 739 }, deviceScaleFactor: 2.63, isMobile: true, hasTouch: true, ...(NO_UA ? {} : { userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' }) });
  const page = await ctx.newPage();
  let crashed = ''; const t0 = Date.now(); page.on('crash', () => { crashed = crashed || `${Math.round((Date.now() - t0) / 1000)}秒`; });
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  if (NO_KEEP) await page.route('**/game-system.compiled.js*', async (route) => { const res = await route.fetch(); const body = (await res.text()).replace('const IMAGE_KEEP_MAX = 300;', 'const IMAGE_KEEP_MAX = 0;'); route.fulfill({ response: res, body }); });
  // NOBAKE=1 … 染め絵・顔を canvas で焼く処理(15-dye-and-art.jsx の _bakeDyedLayers・顔の焼き)を止めた版(切り分け用)
  // NOPET=1 … 助手ライフの部屋の床を歩くマスモン(56-assistant-life-masmon.jsx の AssistantMasmonRoomPet)を出さない版(切り分け用)
  if (process.env.NOPET) await page.route('**/game/56-assistant-life-masmon.js*', async (route) => { const res = await route.fetch(); const body = (await res.text()).split('function AssistantMasmonRoomPet(').join('function AssistantMasmonRoomPet() { return null; }\nfunction __mhOldRoomPet('); route.fulfill({ response: res, body }); });
  // NOWORKER=1 … 染め直しを Worker でしない版(画面側で染め直す今までの道・切り分け用)
  if (process.env.NOBAKE || process.env.NOWORKER || process.env.NODYE) await page.route('**/game/15-dye-and-art.js*', async (route) => { const res = await route.fetch(); let body = await res.text();
    if (process.env.NOBAKE) body = body.split('const base = await _loadArtImage(').join('return null; const base = await _loadArtImage(');
    if (process.env.NOWORKER) body = body.split("typeof window.Worker !== 'function' ||").join("true ||");
    if (process.env.NODYE) body = body.split('const getRecoloredImage = (imgUrl, rawColorId, baseId, regionIdx) => {').join('const getRecoloredImage = (imgUrl, rawColorId, baseId, regionIdx) => { if (1) return null;');
    route.fulfill({ response: res, body }); });
  await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); window.__mhSupabaseStubbed = true; });
  for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await page.addInitScript(s);
  await page.addInitScript(pageCounters);
  // 道具(tools/run/repeat-memory-measure.js の infra)と同じ取り方: 測るたびに memory-infra を1回だけ取り、描画のプロセス(Renderer)を足す
  const infraNow = async () => {
    const cdp = await browser.newBrowserCDPSession(); const ev = [];
    cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value || []) ev.push(x); });
    const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
    await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
    await cdp.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'detailed' }).catch(() => {});
    await cdp.send('Tracing.end'); await done; await cdp.detach().catch(() => {});
    const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'process_name' && e.args) names[e.pid] = e.args.name;
    const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0;
    let img = 0, total = 0, gpu = 0;
    for (const e of ev) { const d = e.ph === 'v' && e.args && e.args.dumps; if (!d || !d.allocators) continue; const a = d.allocators; const pn = String(names[e.pid] || '');
      const pt = d.process_totals || {}; const rss = hex(pt.private_footprint_bytes || pt.resident_set_bytes || 0);
      if (/Renderer/.test(pn)) { img += a['cc/image_memory'] && a['cc/image_memory'].attrs ? hex(a['cc/image_memory'].attrs.size.value) : 0; total += rss;
        if (process.env.IMG_LIST) infraNow.list = Object.keys(a).filter((k) => /^cc\/image_memory\/.+/.test(k) && a[k].attrs && a[k].attrs.size).map((k) => [k, hex(a[k].attrs.size.value)]).sort((x, y) => y[1] - x[1]); }
      if (/GPU/.test(pn)) gpu += rss; }
    return { img: Math.round(img / 1048576), total: Math.round(total / 1048576), gpu: Math.round(gpu / 1048576) };
  };
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
  // HIDE=<CSS の選び方> … その部品を display:none にして測る(切り分け用)
  if (process.env.HIDE) await page.addStyleTag({ content: `${process.env.HIDE} { display: none !important; }` });
  const rows = [];
  const sample = async (label) => {
    const p = await page.evaluate(() => ({ js: Math.round(performance.memory.usedJSHeapSize / 1048576), n: document.getElementsByTagName('*').length, i: document.images.length,
      au: Math.round(((window.__mhLiveAudio || {}).bytes || 0) / 1048576), im: (window.__mhLiveImages || {}).n || 0 })).catch(() => null);
    const m = await infraNow().catch(() => ({}));
    rows.push({ t: Math.round((Date.now() - t0) / 1000), label, ...(p || {}), ...m });
    if (process.env.PROBE2 && /ライフ/.test(label) && !sample.p2) { sample.p2 = true; console.log('  PROBE2 ' + JSON.stringify(await page.evaluate(() => ({ iframe: document.querySelectorAll('iframe').length, canvas: [...document.querySelectorAll('canvas')].map((c) => `${c.width}x${c.height}`), video: document.querySelectorAll('video').length,
      svgImg: document.querySelectorAll('svg image').length, fixed: [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed').length, img: document.images.length, lifeW: Math.round((document.querySelector('[data-assistant-life-screen] > *') || document.body).getBoundingClientRect().width) })))); }
    if (process.env.KIDS && /ライフ/.test(label) && !sample.kids) { sample.kids = true; console.log('  KIDS ' + JSON.stringify(await page.evaluate((kroot) => { const r = document.querySelector(kroot); const walk = (el, d) => [...el.children].map((c) => { const b = c.getBoundingClientRect(); return { sel: c.tagName.toLowerCase() + (c.className && typeof c.className === 'string' ? '.' + c.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + [...c.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 2).map((a) => `[${a.name}]`).join(''), w: Math.round(b.width), h: Math.round(b.height), imgs: c.querySelectorAll('img').length, kids: d < 2 ? walk(c, d + 1) : undefined }; }); return r ? walk(r, 0) : []; }, process.env.KROOT || '.mhl-root'))); }
    if (process.env.ROOMIMG && /ライフ/.test(label) && !sample.ri) { sample.ri = true; console.log('  ROOMIMG ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-top-house] img, [data-assistant-life-top-house] [style*="url("]')].map((im) => { const r = im.getBoundingClientRect(); const cs = getComputedStyle(im); return `${im.tagName === "IMG" ? "" : "BG:" + (im.getAttribute("style") || "").slice(0, 60)} ${(im.currentSrc || im.src || "").split('/').slice(-2).join('/')} ${im.naturalWidth}x${im.naturalHeight}→${Math.round(r.width)}x${Math.round(r.height)} f=${cs.filter} t=${cs.transform} a=${cs.animationName}/${cs.animationPlayState} wc=${cs.willChange}`; })))); }
    if (process.env.PETS && /ライフ/.test(label) && !sample.pets) { sample.pets = true; console.log('  PETS ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-room-masmon-pet]')].map((p) => `${p.getAttribute('data-assistant-life-room-masmon-pet')}: ` + [...p.querySelectorAll('img')].map((im) => `${(im.currentSrc || im.src).split('/').slice(-1)[0].slice(0, 30)} ${im.naturalWidth}x${im.naturalHeight}`).join(' + '))))); }
    // DOM_LIST=1 … 助手ライフの中の絵(img と背景の絵)を、ほどいた大きさ(元の幅×高さ×4)の大きい順に1回だけ出す
    if (process.env.DOM_LIST && /ライフ/.test(label) && !sample.dom) { sample.dom = true; const L = await page.evaluate(() => { const host = document.querySelector('[data-assistant-life-screen]'); if (!host) return [];
      const out = new Map(); const add = (u, w, h, r) => { if (!u || u.startsWith('data:')) return; const k = u.split('/').slice(-2).join('/').split('?')[0]; const o = out.get(k) || { k, w, h, n: 0, shown: [] }; o.n++; o.shown.push(`${Math.round(r.width)}x${Math.round(r.height)}`); out.set(k, o); };
      host.querySelectorAll('img').forEach((im) => add(im.currentSrc || im.src, im.naturalWidth, im.naturalHeight, im.getBoundingClientRect()));
      host.querySelectorAll('*').forEach((el) => { const bg = getComputedStyle(el).backgroundImage; const m = bg && bg.match(/url\("?([^")]+)"?\)/); if (m) add(m[1], 0, 0, el.getBoundingClientRect()); });
      return [...out.values()]; });
      console.log(`  ${label} の絵 ${L.length} 種: ` + L.sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 14).map((o) => `${o.k} ${o.w}x${o.h}×${o.n}(${o.shown.slice(0, 3).join(',')})`).join(' / ')); }
    if (process.env.IMG_LIST && infraNow.list && /ライフ/.test(label) && !sample.shown) { sample.shown = true; const leaf = infraNow.list.filter(([k]) => /\/image_\d+_id_/.test(k)); const by = {}; leaf.forEach(([k, v]) => { const c = k.split('/')[1] + '/' + k.split('/')[2]; by[c] = by[c] || { n: 0, mb: 0 }; by[c].n++; by[c].mb += v / 1048576; });
      console.log(`  ${label} の置き場ごと: ` + Object.entries(by).map(([c, o]) => `${c} ${o.n}枚 ${o.mb.toFixed(0)}MB`).join(' / '));
      console.log(`  ${label} の絵の置き場(大きい順): ` + infraNow.list.slice(0, 12).map(([k, v]) => `${k.replace('cc/image_memory/', '')} ${(v / 1048576).toFixed(1)}MB`).join(' / ')); }
  };
  const stay = async (label, secs, step) => { const end = Date.now() + secs * 1000; while (Date.now() < end && !crashed) { if (step) await step().catch(() => {}); await page.waitForTimeout(Math.min(10000, end - Date.now())); await sample(label); } };
  const clickLabel = (lb) => page.evaluate((lb) => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && (x.getAttribute('aria-label') || x.innerText || '').trim().startsWith(lb)); if (b) { b.click(); return true; } return false; }, lb);
  const closeTop = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].reverse().find((x) => x.offsetParent && /^(閉じる|とじる|×|✕)$/.test((x.getAttribute('aria-label') || x.innerText || '').trim())); if (b) { b.click(); return true; } return false; });
  const scrollNotes = () => page.evaluate(() => { const l = document.querySelector('[data-changelog-list]'); if (l) l.scrollTop += Math.round(l.clientHeight * 0.9); });
  try {
    await sample('HOME 始め');
    if (SHORT) { await stay('HOME', 10); await page.evaluate(() => document.querySelector('[data-home-fac="life"]')?.click()); await page.waitForTimeout(1500); await stay('助手ライフ', 30); await closeTop(); await page.waitForTimeout(1000); await stay('HOME(ライフの後)', 10); throw new Error('短い道順おわり'); }
    await stay('HOME', 30);
    await clickLabel('更新履歴'); await page.waitForTimeout(1500);
    await stay('更新履歴(送る)', 60, scrollNotes);
    await closeTop(); await page.waitForTimeout(1000);
    await stay('HOME(更新履歴の後)', 30);
    await page.evaluate(() => document.querySelector('[data-home-fac="life"]')?.click()); await page.waitForTimeout(1500);
    await stay('助手ライフ', 60);
    await closeTop(); await page.waitForTimeout(1000);
    await stay('HOME(ライフの後)', 30);
    await clickLabel('更新履歴'); await page.waitForTimeout(1500);
    await stay('更新履歴(2回目)', 30, scrollNotes);
    await closeTop(); await page.waitForTimeout(1000);
    await stay('HOME(最後)', 30);
  } catch (e) { console.log(`止まった: ${String(e.message).split('\n')[0].slice(0, 120)}`); }
  console.log(`${VP ? VP[0] : IPHONE ? 'iPhone 390x844@3' : NO_UA ? '707x739@2.63(Android の名乗りなし)' : 'Android 707x739@2.63'}${NO_KEEP ? '・絵を握る仕組み 0' : ''}${crashed ? `・★落ちた ${crashed}` : ''}`);
  console.log('秒\t場面\tJS\t全体\t絵\tGPU\t音\t部品\timg\tImage');
  rows.forEach((r) => console.log(`${r.t}\t${r.label}\t${r.js}\t${r.total}\t${r.img}\t${r.gpu}\t${r.au}\t${r.n}\t${r.i}\t${r.im}`));
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ iphone: IPHONE, noKeep: NO_KEEP, crashed, rows }, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
