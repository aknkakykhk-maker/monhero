// 儀式の演出が、終わった後に何も残さないことを確かめる(2026-12-22 社長「その時だけならいいよ。影響ないよね？」)
//   始まる前と、10回見た後(半分は最後まで・半分は途中で飛ばす)で、CPU・JS のメモリ・画面の部品の数・canvas の画素を比べる。演出の途中で部品ごと外れた時も見る
//   使い方: node tools/masu/rite-after-check.js [now|new]  … now は印を切った今までの演出(比べる用。合否は出さない)
//   裏の自動ダウンロード(起動の45秒後に始まる・25-asset-cache.jsx)は、この検査の間だけ切る。測っている途中で始まると、その見張りのタイマー(1秒に約6回)を儀式の残りと数えて赤になった(2027-01-03)
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const ROOT = path.join(__dirname, '..', '..'), look = process.argv[2] || 'new';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session'), { prepareVeteran } = require('../playbot/lib/seeds');
let ng = 0; const ck = (name, ok, more) => { const judge = look === 'new'; console.log(`${!judge ? '値' : ok ? 'OK' : 'NG'}: ${name} — ${more}`); if (judge && !ok) ng += 1; };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); s.listen(0, () => ok(s)); });
(async () => {
  const server = await serve(), port = server.address().port, out = fs.mkdtempSync(path.join(os.tmpdir(), 'rite-after-')), report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: { chromium }, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => .3, persona: 'rite-after', report }), { page } = s;
  try {
    await prepareVeteran(s);
    await page.addInitScript((on) => { try { if (on) localStorage.setItem('mh_home_refresh_preview_proto', '1'); if (localStorage.getItem('mh_rite_after')) return; localStorage.setItem('mh_rite_after', '1'); localStorage.setItem('mh_gold', '99999999'); localStorage.setItem('mh_masu_mons', '[]'); localStorage.setItem('mh_asset_prefetch_v1', JSON.stringify({ auto: false })); } catch (_) { /* 種が無ければ下で止まる */ }
      const raf = window.requestAnimationFrame.bind(window); window.__raf = 0; window.__tm = 0; window.requestAnimationFrame = (f) => raf((t) => { window.__raf += 1; f(t); }); for (const k of ['setInterval', 'setTimeout']) { const o = window[k].bind(window); window[k] = (f, ms, ...r) => o(typeof f === 'function' ? (...x) => { window.__tm += 1; f(...x); } : f, ms, ...r); }
      const made = window.__cv = [], create = document.createElement.bind(document); document.createElement = (n, o) => { const e = create(n, o); if (String(n).toLowerCase() === 'canvas') made.push(new WeakRef(e)); return e; }; }, look === 'new');
    await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    const tap = async (re) => { for (let i = 0; i < 30; i += 1) { if (await page.evaluate((src) => { const q = new RegExp(src), b = [...document.querySelectorAll('button')].find((e) => !e.disabled && e.getClientRects().length && [e.getAttribute('aria-label'), e.innerText].some((t) => q.test((t || '').replace(/\s+/g, ' ').trim()))); if (!b) return false; b.click(); return true; }, re.source)) return true; await page.waitForTimeout(150); } throw new Error(`押せない ${re}`); };
    /* waitForSelector が返す取っ手は、閉じた札をつかんだまま残す(測る側の漏れになる)。受け取ってすぐ手放す */
    const seen = async (sel, o) => { const h = await page.waitForSelector(sel, o); await h.dispose(); };
    const bs = await page.context().browser().newBrowserCDPSession(), pc = await page.context().newCDPSession(page), ready = await pc.send('Performance.enable'), cpu = async () => (await bs.send('SystemInfo.getProcessInfo')).processInfo.reduce((n, p) => n + p.cpuTime, 0);
    /* 続けて見た直後の約10秒は、ブラウザの後片付けで新旧とも6前後まで上がり、そのあと2前後へ落ち着く。残った仕事と分けるため、落ち着いてから測る(quick は CPU を見ない所) */
    const state = async (quick = !!process.env.RITE_LEFT) => { await page.waitForTimeout(quick ? 300 : 12000); for (let i = 0; i < 2; i += 1) { await pc.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(300); } /* 後片付け(GC)が測っている間に走ると、残っている仕事と見分けが付かない。先に済ませる */ const met = async () => Object.fromEntries((await pc.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])), m0 = await met(), loads = [], raf0 = await page.evaluate(() => [window.__raf, window.__tm]), t0all = Date.now(); for (let i = 0; i < (quick ? 1 : 4); i += 1) { const c0 = await cpu(), t0 = Date.now(); await page.waitForTimeout(1500); loads.push((await cpu() - c0) / (Date.now() - t0) * 1e5); } const load = loads.sort((a, b) => a - b).slice(0, 2).pop(), [ticks, timers] = (await page.evaluate(() => [window.__raf, window.__tm])).map((v, i) => (v - raf0[i]) / (Date.now() - t0all) * 1000), m1 = await met(), part = Object.fromEntries(['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'].map((k) => [k, (m1[k] - m0[k]) / (m1.Timestamp - m0.Timestamp) * 100])), live = await page.evaluate(() => [document.querySelectorAll('*').length, document.getAnimations().filter((a) => a.playState === 'running').length]); /* 1.5秒を4回。たまに走るほかの仕事に引かれないよう、小さい方から2番目を取る */ await pc.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(200); await pc.send('HeapProfiler.collectGarbage'); const h = await pc.send('Runtime.getHeapUsage'), d = await pc.send('Memory.getDOMCounters'), px = await page.evaluate(() => window.__cv.reduce((n, r) => { const c = r.deref(); return n + (c ? c.width * c.height * 4 : 0); }, 0) / 1e6); return { load, loads, ticks, timers, part, live, heap: h.usedSize / 1e6, nodes: d.nodes, px }; };
    const show = (x) => `CPU ${x.load.toFixed(1)}(${x.loads.map((v) => v.toFixed(1)).join(' ')})・動きの時計 1秒に${x.ticks.toFixed(1)}回・タイマー ${x.timers.toFixed(1)}回・メモリ ${x.heap.toFixed(1)}MB・部品 ${x.nodes}(いま画面にあるのは ${x.live[0]}・動いている飾り ${x.live[1]})・canvas ${x.px.toFixed(1)}MB・画面の仕事 ${x.part.TaskDuration.toFixed(2)}%(計算 ${x.part.ScriptDuration.toFixed(2)}・見た目 ${x.part.RecalcStyleDuration.toFixed(2)}・配置 ${x.part.LayoutDuration.toFixed(2)})`;
    for (const re of [/^神殿$/, /^再生 /, /^モッチーの再生詳細を見る$/]) { await tap(re); await page.waitForTimeout(600); await s.dismissOverlays(3); }
    const once = async (skip) => { await tap(/を再生する$/); if (look === 'new') { await seen('.mh-rite[data-ready]', { timeout: 8000 }); if (skip) { await page.waitForTimeout(400); await page.click('.mh-rite', { position: { x: 60, y: 90 } }); } } else await seen('.mh-regeneration-animation'); await page.waitForTimeout(skip ? 300 : 400); await tap(/^一覧へ戻る$/); await page.waitForTimeout(250); await tap(/^モッチーの再生詳細を見る$/); await page.waitForTimeout(350); };
    await once(false); const first = await state(); console.log('1回見た後:', show(first));
    for (let i = 0; i < 4; i += 1) await once(i % 2 === 1); const five = await state(); /* 10回目と同じだけ待ってから測る(前は5回目だけ待ちが短く、その差の約0.7MBが「増えた」と出ていた。2026-12-23) */ console.log('5回見た後:', show(five));
    for (let i = 0; i < 5; i += 1) await once(i % 2 === 1); if (process.env.RITE_BREAK) await page.evaluate((k) => { const c = document.createElement('canvas').getContext('2d'); const f = () => { c.fillRect(0, 0, 200, 200); if (k === 'raf') requestAnimationFrame(f); }; if (k === 'raf') f(); else setInterval(f, 33); }, process.env.RITE_BREAK); /* わざと仕事を残して、この検査が気づくかを見る */
    const ten = await state(); console.log('10回見た後:', show(ten));
    if (process.env.RITE_LONG) { for (let i = 0; i < 10; i += 1) await once(i % 2 === 1); console.log('20回見た後:', show(await state())); }
    if (process.env.RITE_LEFT) { // 画面から外れたのに残っている部品を、種類ごとに数える
      const { result: proto } = await pc.send('Runtime.evaluate', { expression: 'Element.prototype' }), { objects } = await pc.send('Runtime.queryObjects', { prototypeObjectId: proto.objectId });
      const { result: left } = await pc.send('Runtime.callFunctionOn', { objectId: objects.objectId, returnByValue: true, functionDeclaration: `function () { const n = {}; for (const e of this) { try { if (e.isConnected) continue; } catch (_) { continue; } let r = e; while (r.parentElement) r = r.parentElement; const k = r.tagName + '.' + String(r.getAttribute('class') || '').slice(0, 60) + ' > ' + e.tagName + '.' + String(e.getAttribute('class') || '').slice(0, 50) + (e.src ? ' ' + String(e.src).slice(-40) : ''); n[k] = (n[k] || 0) + 1; } return Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 45); }` });
      for (const [k, n] of left.value) console.log(`  残り ${n} ${k}`);
    }
    // 全体の CPU は、ブラウザの後片付けのせいで本番(now)でも 2.0〜7.3 を行き来する。1回目との差では合否にできないので、
    // 演出が仕事を残したかは「画面の仕事の中身(計算・見た目・配置)」「動きの時計」「飾り」で決め、全体の CPU は本番の幅を超えないことだけを見る
    const work = (x) => x.part.ScriptDuration + x.part.LayoutDuration + x.part.RecalcStyleDuration, calm = (x) => work(x) < work(first) + .3 && x.load < 8;
    ck('終わった後に仕事が残らない', calm(ten), `画面の仕事 ${work(first).toFixed(2)}% → ${work(ten).toFixed(2)}%・全体の CPU ${first.load.toFixed(1)} → ${ten.load.toFixed(1)}`);
    ck('終わった後に動いている飾りが無い', ten.live[1] <= first.live[1], `${first.live[1]} → ${ten.live[1]}`);
    const still = (x) => x.ticks <= first.ticks + .5 && x.timers <= first.timers + 5; // タイマーはゲーム自身の物が本番でも1秒に9〜11回ある
    ck('終わった後、動きの時計が残らない', still(ten), `描く時計 1秒に ${first.ticks.toFixed(1)}回 → ${ten.ticks.toFixed(1)}回・タイマー ${first.timers.toFixed(1)}回 → ${ten.timers.toFixed(1)}回`);
    ck('10回見ても、メモリが増え続けない', ten.heap - five.heap < 1, `5回後 ${five.heap.toFixed(1)}MB → 10回後 ${ten.heap.toFixed(1)}MB`);
    ck('10回見ても、画面の部品が増え続けない', ten.nodes - five.nodes < 60, `${five.nodes} → ${ten.nodes}`);
    ck('10回見ても、canvas が残らない', ten.px - first.px < 1, `${first.px.toFixed(1)}MB → ${ten.px.toFixed(1)}MB`);
    if (look === 'new') { // 最高速で回っている途中に、結果を待たず閉じる(飛ばす → 戻る を続けて)。動きの時計が残らないか
      await tap(/を再生する$/); await seen('.mh-rite[data-ready]'); await page.waitForTimeout(1300); await page.click('.mh-rite', { position: { x: 60, y: 90 } }); await tap(/^一覧へ戻る$/); const cut = await state(); ck('途中で飛ばして閉じても、仕事も canvas も残らない', calm(cut) && still(cut) && cut.px - first.px < 1, show(cut));
      await tap(/^神殿へ戻る|戻る/); await page.waitForTimeout(600); const away = await state(true); ck('神殿の中の画面を離れると、下ごしらえも手放す', away.px < first.px, `canvas ${first.px.toFixed(1)}MB → ${away.px.toFixed(1)}MB`);
    }
  } catch (e) { ck('最後まで進めた', false, e.message.split('\n')[0]); } finally { await s.close().catch(() => {}); server.close(); fs.rmSync(out, { recursive: true, force: true }); }
  process.exit(ng ? 1 : 0);
})();
