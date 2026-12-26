#!/usr/bin/env node
// 記憶が増えた変更の絞り込み(2026-12-07 r1207-028 社長「全体的におかしい。クリスマスイベント(事件簿・レイド)以降」)。
//   指定したコミットのゲームを git から直接配り(作業ツリーを増やさない)、同じ手順で記憶を測って並べる。
//   手順: 起動 → HOME(しばらく置く) → レイドのデバッグ画面からジャックと AUTO で数戦 → HOME → モンヒロビートを1曲(途中でやめる) → HOME
//   ジャックの戦い(data-raid-fight-start)はクリスマスより前から同じ形であるので、前と後で同じ戦いを比べられる。
//   測る物: JS の山(GC 後)・cc/image(絵)・partition_alloc(音など)・Renderer の RSS・DOM の数・イベントの監視の数
//   node tools/battle/memory-bisect-compare.js --rev <コミット>[,<コミット>...] [--cpu 4] [--fights 2] [--fight-secs 150] [--beat-secs 60] [--repeat 1] [--json <出力>] [--home-only]
//   ★部品を待つときは page.waitForSelector を使わない(返す「部品の握り」が画面を持ち続け、HOME へ戻っても DOM・監視が残って見える。
//     2026-12-08 ビート部: 「ビートを出ても DOM 約8,500・監視 約850 が残る」はこれの見かけだった)。locator(...).waitFor() で待つ
//   --rev . は今の作業ツリー。合格・不合格の検査ではなく、数字を出す道具。通信は全部差し替える(本物へ書かない)
//   ★「音など(partition_alloc)」には、Playwright が必ず入れる開発者ツールの通信の記録が、取った中身を控える分が入る(上限まで約150MB・実機には無い)。
//     曲のファイルを取り直すたびに増えて見えるが、上限で止まる。増え続けを見るときは buffer 区画の大きな塊の数で見る(docs/progress/crash-hunt-2026-12-08/REPORT.md)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const { spawn, execFileSync } = require('child_process');
const { eventStorySeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.MEM_BISECT_PORT || 8947);
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const REVS = opt('--rev', '.').split(',').filter(Boolean);
const CPU = Number(opt('--cpu', '4'));
const FIGHTS = Number(opt('--fights', '2'));
const FIGHT_SECS = Number(opt('--fight-secs', '150'));
const BEAT_SECS = Number(opt('--beat-secs', '60'));
const REPEAT = Number(opt('--repeat', '1'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };

let REV = '.';
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    if (rel.includes('..')) { res.writeHead(404); res.end(); return; }
    const type = MIME[path.extname(rel).toLowerCase()] || 'application/octet-stream';
    if (REV === '.') {
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': type }); fs.createReadStream(file).pipe(res); return;
    }
    // そのコミットの中身を git から出す
    const p = spawn('git', ['cat-file', 'blob', `${REV}:${rel}`], { cwd: ROOT });
    let started = false;
    p.stdout.on('data', (d) => { if (!started) { started = true; res.writeHead(200, { 'Content-Type': type }); } res.write(d); });
    p.on('close', (code) => { if (!started) { res.writeHead(code === 0 ? 200 : 404, { 'Content-Type': type }); } res.end(); });
    p.stderr.resume();
  });
  server.listen(PORT, () => resolve(server));
});

const KEYS = ['cc', 'cc/image_memory', 'partition_alloc', 'v8', 'blink_gc', 'malloc', 'gpu', '(rss)'];
const infraDump = async (browser) => {
  const cdp = await browser.newBrowserCDPSession();
  const events = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const ev of e.value || []) events.push(ev); });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }).catch(() => cdp.send('Tracing.requestMemoryDump'));
  await cdp.send('Tracing.end');
  await done;
  await cdp.detach().catch(() => {});
  const names = {};
  for (const ev of events) if (ev.ph === 'M' && ev.name === 'process_name' && ev.args) names[ev.pid] = ev.args.name;
  const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0;
  const per = {};
  for (const ev of events) {
    const al = ev.ph === 'v' && ev.args && ev.args.dumps && ev.args.dumps.allocators;
    if (!al) continue;
    const p = String(names[ev.pid] || ev.pid).replace(/\s+/g, '');
    const b = per[p] = per[p] || {};
    for (const k of KEYS) { const a = al[k]; if (a && a.attrs && a.attrs.size) b[k] = (b[k] || 0) + hex(a.attrs.size.value); }
    const totals = ev.args.dumps.process_totals;
    if (totals && totals.resident_set_bytes) b['(rss)'] = hex(totals.resident_set_bytes);
  }
  const mb = (v) => Math.round((v || 0) / 1048576);
  const r = per.Renderer || {};
  const out = {};
  for (const k of KEYS) if (r[k] != null) out[k] = mb(r[k]);
  return out;
};

const sample = async (browser, page, cdp, label) => {
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
  await page.waitForTimeout(300);
  const m = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) m[x.name] = x.value;
  const dc = await cdp.send('Memory.getDOMCounters').catch(() => ({}));
  const infra = await infraDump(browser).catch(() => ({}));
  const extra = await page.evaluate(() => ({ imgs: document.images.length, media: document.querySelectorAll('audio,video').length, anims: document.getAnimations ? document.getAnimations().filter((a) => a.playState === 'running').length : 0 })).catch(() => ({}));
  return { label, heap: Math.round((m.JSHeapUsedSize || 0) / 1048576), img: infra['cc/image_memory'], cc: infra.cc, pa: infra.partition_alloc, v8: infra.v8, blink: infra.blink_gc, malloc: infra.malloc, rss: infra['(rss)'],
    nodes: dc.nodes || m.Nodes, listeners: dc.jsEventListeners || m.JSEventListeners, script: m.ScriptDuration || 0, task: m.TaskDuration || 0, styleD: m.RecalcStyleDuration || 0, ...extra };
};

// 読み込んだ絵を、展開したときの大きさ(幅×高さ×4)の大きい順に(--images)
const imageList = (page) => page.evaluate(async () => {
  const urls = [...new Set(performance.getEntriesByType('resource').map((e) => e.name).filter((u) => /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(u)))];
  const out = await Promise.all(urls.map((u) => new Promise((r) => { const im = new Image(); im.onload = () => r([u, im.naturalWidth, im.naturalHeight]); im.onerror = () => r([u, 0, 0]); im.src = u; })));
  const tot = out.reduce((a, [, w, h]) => a + w * h * 4, 0);
  return { count: out.length, totalMB: Math.round(tot / 1048576), top: out.sort((a, b) => b[1] * b[2] - a[1] * a[2]).slice(0, 15).map(([u, w, h]) => `${(w * h * 4 / 1048576).toFixed(1)}MB ${w}x${h} ${u.split('/monster-hero/')[1] || u}`) };
}).catch((e) => ({ err: String(e) }));

const runOnce = async (playwright, rev) => {
  REV = rev;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [], notes = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  await page.addInitScript(() => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
    put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true); put('mh_intro_done', true);
    put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
    put('mh_unlocked_monsters', ['Mocchi', 'Mitarashi', 'Pixie', 'Mia', 'Pandora', 'Suezo', 'Ham', 'Zan', 'Tiger']);
    window.__mhSupabaseStubbed = true;
  });
  await page.addInitScript(eventStorySeed());
  await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (route) => route.fulfill({ status: route.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('HeapProfiler.enable').catch(() => {});
  const rows = [];
  const clickText = (src) => page.evaluate((s) => { const rx = new RegExp(s); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, src).catch(() => false);
  const closeAll = async () => { for (let i = 0; i < 10; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる)$'))) break; await page.waitForTimeout(300); } };
  const atHome = () => page.evaluate(() => !!document.querySelector('main.mh-home-scene') && !!document.querySelector('[data-home-fac="rhythm"]')).catch(() => false);
  const goHome = async () => {
    for (let i = 0; i < 20 && !(await atHome()); i++) {
      const res = page.locator('[data-raid-jack-result] button').filter({ hasText: /戻る|HOME|閉じる/ }).first();
      if (await res.isVisible().catch(() => false)) { await res.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(900); continue; }
      if (!(await clickText('^(HOME|ホーム|ホームへ|HOMEへ戻る|ホームに戻る)$'))) {
        if (!(await clickText('^(閉じる|とじる|OK|あとで)$')) && !(await clickText('^(← ?)?(戻る|もどる)$|^←$|^(モード選び|HOME|ホーム)へ戻る$'))) {
          // デバッグ画面などは左上の矢印だけ(字が無い)なので、画面の左上のボタンを押す
          await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled).map((x) => [x, x.getBoundingClientRect()]).filter(([, r]) => r.top < 120 && r.left < 120 && r.width > 0).sort((a, c) => a[1].top - c[1].top)[0]; if (b) b[0].click(); }).catch(() => {});
        }
      }
      await page.waitForTimeout(800);
    }
    await page.waitForTimeout(1500); await closeAll();
    if (!(await atHome())) notes.push(`HOME へ戻れない・ボタン: ${(await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 14)).slice(0, 25).join(' | ')).catch(() => '')).slice(0, 400)}`);
  };
  const busyOf = (a, b) => b && a ? Math.round(((b.script + b.task) - (a.script + a.task)) / Math.max(1, (b.t - a.t)) * 100) : null;
  const t0 = Date.now();
  const SHOT = opt('--shot', '');
  const mark = async (label) => { if (SHOT) await page.screenshot({ path: `${SHOT}-${rows.length}.png` }).catch(() => {}); const s = await sample(browser, page, cdp, label); s.t = (Date.now() - t0) / 1000; rows.push(s); return s; };

  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await passTitle(page, { timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 40000 });
  await page.waitForTimeout(2000); await closeAll();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await mark('HOME 起動直後');
  const homeA = rows[rows.length - 1];
  await page.waitForTimeout(20000);
  const homeB = await mark('HOME 20秒置く');
  homeB.busy = busyOf(homeA, homeB);
  if (args.includes('--home-only')) { await browser.close(); return { rev, rows, notes, errors: [...new Set(errors)].slice(0, 3) }; }

  // バトル: レイドのデバッグ画面からジャックと戦う(AUTO)
  try {
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
    await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
    await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
    for (let f = 1; f <= FIGHTS; f++) {
      await page.locator('[data-raid-fight-tier]').waitFor({ timeout: 30000 });
      await page.locator('[data-raid-fight-tier]').selectOption('1');
      await page.locator('[data-raid-fight-start]').dispatchEvent('click');
      await page.locator('[data-battle-controls]').waitFor({ timeout: 60000 });
      await page.waitForTimeout(1500);
      await page.locator('[data-battle-auto-button]').first().dispatchEvent('click').catch(() => {});
      const fs0 = Date.now(); let mid = false, done = false;
      while ((Date.now() - fs0) / 1000 < FIGHT_SECS) {
        if (await page.locator('[data-raid-jack-result]').first().isVisible().catch(() => false)) { done = true; break; }
        if (!mid && (Date.now() - fs0) / 1000 > Math.min(60, FIGHT_SECS / 2)) { mid = true; const a = rows[rows.length - 1]; const s = await mark(`${f}戦目の途中`); s.busy = busyOf(a, s); }
        await page.waitForTimeout(1500);
      }
      await page.waitForTimeout(2000);
      
      if (!done) {
        // 決めた秒数で終わらなければ降参する(設定 → あきらめる → 降参する)。前と後で戦う時間をそろえる
        await page.locator('[data-battle-menu-button]').first().dispatchEvent('click').catch(() => {});
        await page.waitForTimeout(700);
        await clickText('^あきらめる$'); await page.waitForTimeout(900);
        await clickText('^(あきらめる|降参する)$'); await page.waitForTimeout(2500);
        done = await page.locator('[data-raid-jack-result]').first().isVisible().catch(() => false);
        if (!done) notes.push(`${f}戦目は降参できなかった`);
      }
      await mark(`${f}戦目の結果`);
      if (args.includes('--release-test')) {
        // 試し: 戦いの終わりに、画面の絵(<img> と背景の絵)を外してから戻る。HOME の絵のメモリが減るかを見る
        await page.evaluate(() => { for (const im of document.querySelectorAll('img')) { if (!im.closest('[data-raid-jack-result]')) { im.removeAttribute('srcset'); im.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; } } for (const el of document.querySelectorAll('[style*="url("]')) el.style.backgroundImage = 'none'; }).catch(() => {});
        await page.waitForTimeout(1500);
        await mark(`${f}戦目の結果(絵を外した)`);
      }
      if (args.includes('--images') && f === 1) notes.push(`1戦目までに読んだ絵: ${JSON.stringify(await imageList(page), null, 1)}`);
      const back = page.locator('[data-raid-jack-result] button').filter({ hasText: /戻る|HOME|閉じる/ }).first();
      if (await back.isVisible().catch(() => false)) { await back.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(1500); }
      if (!done) break;
    }
  } catch (e) { notes.push(`バトルで止まった: ${String(e.message).split('\n')[0].slice(0, 120)}`); }
  await goHome();
  await page.waitForTimeout(5000);
  await mark('HOME(バトルのあと)');

  // モンヒロビート: ソロライブで今の曲を1曲(BEAT_SECS 秒でやめる)
  try {
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.locator('[data-rhythm-mode-select]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await closeAll();
    await clickText('ソロライブ');
    await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await closeAll();
    await page.evaluate(() => document.querySelector('[data-rhythm-event-notice-close]')?.click());
    await page.waitForTimeout(1500);
    await mark('ビートの曲選び');
    await page.evaluate(() => document.querySelector('[data-rhythm-demo-start]').click());
    await page.locator('[data-rhythm-song-intro]').first().waitFor({ timeout: 30000 });
    const b0 = Date.now(); let half = false;
    while ((Date.now() - b0) / 1000 < BEAT_SECS) {
      if (!half && (Date.now() - b0) / 1000 > BEAT_SECS / 2) { half = true; const a = rows[rows.length - 1]; const s = await mark('ビート演奏中'); s.busy = null; void a; }
      await page.waitForTimeout(1000);
    }
    await mark('ビート演奏の終わり');
    for (let i = 0; i < 5; i++) {
      await page.evaluate(() => document.querySelector('[data-rhythm-pause]')?.click());
      if (await page.locator('[data-rhythm-pause-menu]').first().waitFor({ timeout: 1500 }).then(() => true).catch(() => false)) break;
    }
    await page.evaluate(() => document.querySelector('[data-rhythm-pause-exit]')?.click());
    await page.waitForTimeout(2000); await closeAll();
  } catch (e) { notes.push(`ビートで止まった: ${String(e.message).split('\n')[0].slice(0, 120)}`); }
  if (args.includes('--images')) notes.push(`ビートまでに読んだ絵: ${JSON.stringify(await imageList(page), null, 1)}`);
  await goHome();
  await page.waitForTimeout(8000);
  const endA = await mark('HOME(最後)');
  await page.waitForTimeout(15000);
  const endB = await mark('HOME(最後+15秒)');
  endB.busy = busyOf(endA, endB);
  if (!(await atHome())) notes.push('最後に HOME へ戻れなかった');
  await browser.close();
  return { rev, rows, notes, errors: [...new Set(errors)].slice(0, 3) };
};

const describe = (rev) => { if (rev === '.') return '今の作業ツリー'; try { return execFileSync('git', ['log', '-1', '--format=%h %ad %s', '--date=format:%m/%d %H:%M', rev], { cwd: ROOT }).toString().trim().slice(0, 90); } catch (e) { return rev; } };

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無い'); return; }
  const server = await serve();
  const all = [];
  try {
    for (const rev of REVS) for (let k = 0; k < REPEAT; k++) {
      const r = await runOnce(playwright, rev);
      all.push(r);
      console.log(`\n== ${describe(rev)}${REPEAT > 1 ? ` (${k + 1}回目)` : ''}・CPU 1/${CPU} ==`);
      console.log('  場面                 | JS山 | 絵(cc/image) | cc  | 音など(PA) | v8  | blink | malloc | RSS  | DOM   | 監視 | img | 動き | 忙しさ');
      for (const x of r.rows) console.log(`  ${x.label.padEnd(18, '　').slice(0, 18)} | ${String(x.heap).padStart(4)} | ${String(x.img).padStart(12)} | ${String(x.cc).padStart(3)} | ${String(x.pa).padStart(10)} | ${String(x.v8).padStart(3)} | ${String(x.blink).padStart(5)} | ${String(x.malloc).padStart(6)} | ${String(x.rss).padStart(4)} | ${String(x.nodes).padStart(5)} | ${String(x.listeners).padStart(4)} | ${String(x.imgs).padStart(3)} | ${String(x.anims).padStart(4)} | ${x.busy == null ? '-' : x.busy + '%'}`);
      if (r.notes.length) console.log(`  メモ: ${r.notes.join(' / ')}`);
      if (r.errors.length) console.log(`  実行時エラー: ${r.errors.join(' / ')}`);
    }
  } finally { server.close(); }
  if (opt('--json', '')) fs.writeFileSync(opt('--json', ''), JSON.stringify(all, null, 1));
})();
