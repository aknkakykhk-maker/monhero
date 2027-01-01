#!/usr/bin/env node
// ビートクエストの戦い(演奏の外)で、50msより長い仕事が何回あるかを数える。1回 約1分。
//   node tools/mode/beat-quest-long-task-measure.js [--gpu] [--old] [--turns 4] [--ep 8] [--cpu 4] [--size 390x844] [--seed 20261225] [--root <版の置き場>] [--json <出力>]
//   --gpu … GPU に近い設定で描く。付けないと、検査機は舞台の絵(WebGL)を CPU で描き、塗り終わりを待つ時間が画面側の仕事に数えられる(実機には無い待ち)。GPU に近い設定も CPU で動くまねなので、実機の重さではない
//   --old … 新しい技の舞台を使わず、前の場面で測る(配る JS の中だけ差し替える。ファイルは書き換えない)
//   --root … ほかの版の置き場(monster-hero の親)
//   終わり方: 0 測れた / 2 測れない(--json には ok:false と理由。回数は書かない)。画面のエラーがあっても測れれば 0 で、pageErrors に入れる
// 始まりの準備(演奏の部品の温め・最初の4手)を済ませてから数える。揺れが大きいので(2026-12-25 GPU に近い設定で 15回・34回・43回)、数字を並べて見るだけにし、合否には使わない。ほかの重い処理と同時に回さない
// 保存データ(mh_*)は測るブラウザの中だけ。通信は全部止める
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed, beatQuestTutorialAllSeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; }, has = (k) => args.includes(k);
const EP = Number(opt('--ep', 8)), TURNS = Number(opt('--turns', 4)), CPU = Number(opt('--cpu', 4)), SEED_NO = Number(opt('--seed', 20261225)), GPU = has('--gpu'), OLD = has('--old'), WARM_TURNS = 4;
const [W, H] = opt('--size', '390x844').split('x').map(Number), ROOT = path.resolve(opt('--root', path.join(__dirname, '..', '..'))), JSON_OUT = opt('--json', '');
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const STAGE = ["BEAT_QUEST_FX_TRIAL.pick === 'old' ? null : beatQuestBoutOf(", 'true ? null : beatQuestBoutOf('];
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
(async () => {
  let swapped = 0, code = 0; const pageErrors = [], name = { draw: GPU ? 'GPUに近い設定' : 'CPUで描く', stage: OLD ? '前の場面' : '新しい舞台' }, save = (o) => { if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ ...name, ...o, pageErrors })); };
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(f).toLowerCase(); res.writeHead(200, { 'Content-Type': TYPE[ext] || 'application/octet-stream' }); if (ext !== '.js') { fs.createReadStream(f).pipe(res); return; }
    let s = fs.readFileSync(f, 'utf8').replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;'); if (OLD && s.includes(STAGE[0])) { swapped++; s = s.replace(STAGE[0], STAGE[1]); } res.end(s);
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const { chromium } = require('playwright'), browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(GPU ? ['--use-vulkan=swiftshader', '--enable-features=Vulkan', '--enable-gpu-rasterization'] : [])] });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }); page.on('pageerror', (e) => pageErrors.push(String((e && e.message) || e).slice(0, 200)));
    await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => r.abort()); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null });
    await page.addInitScript(() => { const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: all, cleared: all.slice(0, 9) })); }); await page.addInitScript(eventStorySeed()); await page.addInitScript(beatQuestTutorialAllSeed()); /* 案内は全部見た事に・入口の題の画面は出さない(残ると入口まとめが開かず、夜に毎回 測れない で終わった・2027-01-02) */
    await page.addInitScript((n) => { let a = n >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, SEED_NO); // 乱数の種を固定する
    const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 20000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(200); } };
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await closeAll(); await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll(); await click('[data-rhythm-hub-story]'); await wait('[data-beat-quest-map],[data-beat-quest]'); await closeAll(); // 物語から地図へ。体験版には「今週のボス」の札(data-rhythm-hub-quest)が無い
    if (OLD && !swapped) throw new Error('舞台を切る所が見つからない(39-beat-quest-bout.jsx の of)');
    const settle = async () => { for (let i = 0; i < 40 && await page.$('[data-bq-scene-wait]'); i++) await page.waitForTimeout(300); };
    // 1手進める。技は順番に替える。演奏はしないで、成績だけを渡す
    const turn = (n) => ev(async (k) => { const b = BEAT_QUEST_STORE.get().battle; if (!b || b.over) return 'over'; const now = beatQuestTurnNow(b); let techId = null; if (now.who === 'ally') { const m = b.members[now.i], L = m.techs.map((id) => beatQuestTechById(m.sp, id, m)).filter((t) => t && beatQuestTechCost(t) <= m.guts); techId = L.length ? L[k % L.length].id : null; if (!techId) { await beatQuestTurnRest(); return 'rest'; } } await beatQuestTurnDone({ judgments: { MARVELOUS: k % 3 ? 24 : 40, GREAT: 6, MISS: k % 3 ? 10 : 0 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId }); return 'ok'; }, n);
    const play = async (max) => { let n = 0; for (let i = 0; i < max * 4 && n < max; i++) { await settle(); const r = await turn(n); if (r === 'over') break; if (r === 'ok') n++; await page.waitForTimeout(400); } await settle(); return n; };
    await ev((n) => { beatQuestStoryBegin(n, 2, true); }, EP); await wait('[data-beat-quest-battle]'); await page.waitForTimeout(2500);
    await page.waitForFunction(() => BEAT_QUEST_WARM.done, null, { timeout: 25000 }); await play(WARM_TURNS);
    await ev(() => {
      const L = window.__lt = { long: [], ph: [] }; new PerformanceObserver((l) => l.getEntries().forEach((e) => L.long.push([e.startTime, e.duration]))).observe({ type: 'longtask' });
      let cur = ''; const look = () => { const s = document.querySelector('.bqbout-still') ? '用意' : document.querySelector('.bqbout canvas') || document.querySelector('[data-bq-scene-wait]') ? '場面' : 'ほか'; if (s !== cur) { L.ph.push([performance.now(), s]); cur = s; } };
      new MutationObserver(look).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); look();
    });
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const turns = await play(TURNS), L = await ev(() => window.__lt), phase = (t) => { let s = 'ほか'; for (const [x, v] of L.ph) if (x <= t) s = v; return s; }, by = {};
    for (const [s, d] of L.long) { const k = phase(s + d / 2), o = by[k] = by[k] || { n: 0, ms: 0, max: 0 }; o.n++; o.ms += Math.round(d); o.max = Math.max(o.max, Math.round(d)); }
    if (turns < TURNS) throw new Error(`${TURNS}手のうち ${turns}手しか進まない(途中で戦いが終わった)`);
    const out = { ok: true, turns, n: L.long.length, ms: Math.round(L.long.reduce((s, x) => s + x[1], 0)), by }; save(out);
    console.log(`${name.draw}・${name.stage}: ${turns}手で長い仕事 ${out.n}回(合計 ${out.ms}ms)` + Object.entries(by).map(([k, o]) => ` / ${k} ${o.n}回・最大${o.max}ms`).join('') + ` / 画面のエラー ${pageErrors.length}件${pageErrors.length ? ' ' + pageErrors[0] : ''}`);
  } catch (e) { code = 2; const why = String((e && e.message) || e).replace(/\u001b\[\d+m/g, '').replace(/\s+/g, ' ').slice(0, 400); save({ ok: false, why }); console.log(`測れない(${name.draw}・${name.stage}): ${why}`); } finally { await browser.close(); server.close(); process.exit(code); }
})();
