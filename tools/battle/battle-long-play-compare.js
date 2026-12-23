#!/usr/bin/env node
// 手で長く戦うと溜まる物を探す(2026-12-07 r1207-028 追記: テスターさん Android「フルオートなら行けた。時間経つといけないのかも」)。
//   レイドのデバッグ画面「黒いサンタの段階で戦う」から入り、AUTO と 手動(カードを選んで出す)で同じ秒数だけ戦い、
//   決めた間隔で 溜まる物 を測って並べる。CPU は弱い Android に合わせて絞る(--cpu 4 で 4分の1)。
//   測る物: JS の使用量(GC 後)・DOM の数・イベントの監視の数・生きているタイマー(setInterval / setTimeout)・
//           1秒あたりの requestAnimationFrame・作った監視(Mutation/Resize/Intersection Observer)・<img> の数・音の部品を作った数
//   node tools/battle/battle-long-play-compare.js [--secs 300] [--every 30] [--cpu 4] [--tier 1] [--gs] [--only auto|manual] [--keep-going]
//   --keep-going: 戦いが終わったら同じ段階で次の戦いを始めて、決めた秒数まで続ける
//   合格・不合格の検査ではなく、数字を出す道具。通信は全部差し替える(本物へ書かない)
//   ★「音など(partition_alloc)」には、Playwright が必ず入れる開発者ツールの通信の記録が、取った中身を控える分が入る(上限まで約150MB・実機には無い)。
//     曲のファイルを取り直すたびに増えて見えるが、上限で止まる。増え続けを見るときは buffer 区画の大きな塊の数で見る(docs/progress/crash-hunt-2026-12-08/REPORT.md)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const { eventStorySeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8946;
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const SECS = Number(opt('--secs', '300'));
const EVERY = Number(opt('--every', '30'));
const CPU = Number(opt('--cpu', '4'));
const TIER = opt('--tier', '1');
const GS = args.includes('--gs');
const ONLY = opt('--only', '');
const KEEP = args.includes('--keep-going');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ico': 'image/x-icon' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

const KEYS = ['cc', 'cc/image_memory', 'cc/tile_memory', 'discardable', 'partition_alloc', 'v8', 'blink_gc', 'malloc', 'gpu', '(rss)'];

const infraDump = async (browser) => {
  const cdp = await browser.newBrowserCDPSession();
  const events = [];
  const onData = (e) => { for (const ev of e.value || []) events.push(ev); };
  cdp.on('Tracing.dataCollected', onData);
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
  const g = per.GPUProcess || per.GPU || {};
  const out = {};
  for (const k of KEYS) if (r[k] != null) out[k] = mb(r[k]);
  out['GPU rss'] = mb(g['(rss)']);
  out['GPU gpu'] = mb(g.gpu);
  return out;
};

// ページの中で数える(読み込みより前に入れる)
const hookScript = () => {
  const W = window;
  const live = { iv: new Map(), to: new Map() };
  const stat = { raf: 0, obs: 0, obsOff: 0, audioNodes: 0, audioEls: 0, imgNew: 0 };
  W.__leak = { live, stat };
  const sI = W.setInterval, cI = W.clearInterval, sT = W.setTimeout, cT = W.clearTimeout;
  const where = () => { const s = (new Error().stack || '').split('\n').slice(3, 4).join('').trim(); return s.replace(/https?:\/\/[^/]+\//, '').replace(/\?[^:]*/, '').slice(0, 90); };
  W.setInterval = function (fn, ms, ...a) { const id = sI.call(this, fn, ms, ...a); live.iv.set(id, where() + ` ${ms}ms`); return id; };
  W.clearInterval = function (id) { live.iv.delete(id); return cI.call(this, id); };
  W.setTimeout = function (fn, ms, ...a) { let id; const f = typeof fn === 'function' ? function (...b) { live.to.delete(id); return fn.apply(this, b); } : fn; id = sT.call(this, f, ms, ...a); live.to.set(id, where()); return id; };
  W.clearTimeout = function (id) { live.to.delete(id); return cT.call(this, id); };
  const rAF = W.requestAnimationFrame;
  W.requestAnimationFrame = function (cb) { stat.raf++; return rAF.call(this, cb); };
  for (const n of ['MutationObserver', 'ResizeObserver', 'IntersectionObserver']) {
    const O = W[n]; if (!O) continue;
    W[n] = class extends O { constructor(...a) { super(...a); stat.obs++; } disconnect() { stat.obsOff++; return super.disconnect(); } };
  }
  const AC = W.AudioContext || W.webkitAudioContext;
  if (AC) for (const m of ['createBufferSource', 'createGain', 'createOscillator', 'createBiquadFilter']) {
    const f = AC.prototype[m]; if (f) AC.prototype[m] = function (...a) { stat.audioNodes++; return f.apply(this, a); };
  }
  const A = W.Audio; if (A) W.Audio = function (...a) { stat.audioEls++; return new A(...a); };
  const I = W.Image; if (I) W.Image = function (...a) { stat.imgNew++; return new I(...a); };
};

const sample = async (page, cdp) => {
  await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
  const m = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) m[x.name] = x.value;
  const dc = await cdp.send('Memory.getDOMCounters').catch(() => ({}));
  const inPage = await page.evaluate(() => {
    const L = window.__leak; const s = L.stat;
    const top = (map) => { const c = {}; for (const v of map.values()) c[v] = (c[v] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4); };
    return { iv: L.live.iv.size, to: L.live.to.size, raf: s.raf, obs: s.obs - s.obsOff, audioNodes: s.audioNodes, audioEls: s.audioEls, imgNew: s.imgNew,
      imgs: document.images.length, all: document.getElementsByTagName('*').length, ivTop: top(L.live.iv), toTop: top(L.live.to),
      turn: (document.querySelector('[data-battle-turn]') || {}).textContent || '' };
  }).catch(() => ({}));
  const infra = BROWSER ? await infraDump(BROWSER).catch(() => ({})) : {};
  return { cc: infra.cc, img: infra['cc/image_memory'], pa: infra.partition_alloc, rss: infra['(rss)'], heap: Math.round((m.JSHeapUsedSize || 0) / 1048576), nodes: dc.nodes || m.Nodes, listeners: dc.jsEventListeners || m.JSEventListeners,
    docs: dc.documents, script: m.ScriptDuration || 0, task: m.TaskDuration || 0, layoutD: m.LayoutDuration || 0, styleD: m.RecalcStyleDuration || 0, ...inPage };
};

let BROWSER = null;
const runOnce = async (playwright, mode) => {
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  BROWSER = browser;
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
    put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
    put('mh_unlocked_monsters', ['Mocchi', 'Mitarashi', 'Pixie', 'Mia', 'Pandora', 'Suezo', 'Ham', 'Zan', 'Tiger']);
    window.__mhSupabaseStubbed = true;
  });
  await page.addInitScript(hookScript);
  await page.addInitScript(eventStorySeed());
  if (GS) {
    await page.route('**/game-system.compiled.js*', async (route) => {
      const res = await route.fetch(); let body = await res.text();
      body = body.replace("if (onStartBattle) onStartBattle('a', pk ? RAID_XMAS_A_TIERS.length - 1 : fightTier - 1, {", "if (onStartBattle) onStartBattle('b', pk ? RAID_XMAS_A_TIERS.length - 1 : fightTier - 1, {")
        .replace("const xmasFight = !isB && !!opts && opts.ev === 'xmas';", "const xmasFight = !!opts && opts.ev === 'xmas';");
      await route.fulfill({ response: res, body });
    });
  }
  await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (route) => route.fulfill({ status: route.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
  await passTitle(page, { timeout: 30000 });
  await page.getByRole('button', { name: 'モンヒロバトル' }).first().waitFor({ timeout: 30000 });
  for (let i = 0; i < 6; i++) {
    const btn = page.getByRole('button', { name: /閉じる|あとで|OK/ }).first();
    if (!(await btn.isVisible().catch(() => false))) break;
    await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
  }
  await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
  await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
  await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
  await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
  await page.locator('footer button[aria-label=""]').dispatchEvent('click');
  await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
  await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
  await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
  const startFight = async () => {
    await page.locator('[data-raid-fight-tier]').waitFor({ timeout: 30000 });
    await page.locator('[data-raid-fight-tier]').selectOption(TIER);
    await page.locator('[data-raid-xmas-fight-start]').dispatchEvent('click');
    await page.locator('[data-battle-controls]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    if (mode === 'auto') await page.locator('[data-battle-auto-button]').first().dispatchEvent('click').catch(() => {});
    // 試し: 止まらないアニメーションを止める(--pause-anims all)・名前で選んで止める(--pause-anims mhShine,pulse)
    const pz = opt('--pause-anims', '');
    if (pz) await page.evaluate((names) => { const pick = names === 'all' ? null : new Set(names.split(',')); const go = () => { for (const a of document.getAnimations()) { const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : {}; if (t.iterations === Infinity && (!pick || pick.has(a.animationName))) a.pause(); } }; go(); window.__pzT = setInterval(go, 1000); }, pz).catch(() => {});
  };
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  await cdp.send('HeapProfiler.enable').catch(() => {});
  const home = await sample(page, cdp);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await startFight();
  const rows = [{ t: 0, ...(await sample(page, cdp)) }];
  const t0 = Date.now();
  let next = EVERY, fights = 1, taps = 0, ended = false, endPeak = null;
  let lastScript = rows[0].script + rows[0].task, lastT = 0;
  while ((Date.now() - t0) / 1000 < SECS) {
    const done = await page.locator('[data-raid-jack-result]').first().isVisible().catch(() => false);
    if (done) {
      // 結果の画面へ移った所を1回測る
      if (!endPeak) { await page.waitForTimeout(2500); endPeak = { t: Math.round((Date.now() - t0) / 1000), ...(await sample(page, cdp)) }; }
      if (!KEEP) { ended = true; break; }
      const back = page.locator('[data-raid-jack-result] button').filter({ hasText: /戻る|HOME|閉じる/ }).first();
      await back.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(1500);
      await startFight(); fights++;
      continue;
    }
    if (mode === 'manual') {
      // 手で遊ぶ: 出せるカードを1枚選ぶ → 置き場所を選ぶ → 「行動」が押せれば押す。出ている窓は閉じる
      const did = await page.evaluate(() => {
        const vis = (el) => el && el.offsetParent !== null && !el.disabled;
        const btns = [...document.querySelectorAll('button')].filter(vis);
        const ex = btns.find((b) => /EXスキルを使用/.test(b.textContent || '')); if (ex) { ex.click(); return 'ex'; }
        const shut = document.querySelector('[data-battle-unit-detail-close]') || btns.find((b) => /^(閉じる|とじる|OK)$/.test((b.textContent || '').trim()));
        if (vis(shut)) { shut.click(); return 'close'; }
        const act = document.querySelector('[data-battle-action]');
        if (vis(act)) { act.click(); return 'act'; }
        const pass = document.querySelector('[data-tactics-ex-pass]'); if (vis(pass)) { pass.click(); return 'pass'; }
        const cards = [...document.querySelectorAll('[data-hand-card]')].filter((c) => c.getAttribute('data-card-usable') === 'true' && vis(c));
        const at = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
        window.__tapN = (window.__tapN || 0) + 1;
        // 選んだカードがあれば置き場所(味方の枠)を、無ければ出せるカードを押す(押して離す。カードは pointer で選ぶ作り)
        if (window.__tapN % 2 === 0) { const slots = [...document.querySelectorAll('[data-slot-index]')].filter(vis); if (slots.length) return { tap: at(slots[Math.floor(Math.random() * slots.length)]), k: 'slot' }; }
        if (cards.length) return { tap: at(cards[Math.floor(Math.random() * cards.length)]), k: 'card' };
        const close = [...document.querySelectorAll('[role=dialog] button')].find((b) => vis(b) && /閉じる|OK|とじる|次へ/.test(b.textContent || b.getAttribute('aria-label') || ''));
        if (close) { close.click(); return 'close'; }
        return '';
      }).catch(() => '');
      if (did && did.tap) { await page.mouse.move(did.tap.x, did.tap.y); await page.mouse.down(); await page.waitForTimeout(60); await page.mouse.up(); }
      if (did) taps++;
      // 詳しく見る・説明の窓も時々開いて閉じる(手で遊ぶ人がするように)
      if (args.includes('--open-log') && taps % 15 === 7) {
        await page.locator('[data-battle-log-button]').first().dispatchEvent('click').catch(() => {});
        await page.waitForTimeout(600);
        await page.locator('[role=dialog] button').filter({ hasText: /閉じる|×/ }).first().dispatchEvent('click').catch(() => {});
      }
      await page.waitForTimeout(Number(opt('--pace', '450')));
    } else {
      await page.waitForTimeout(1000);
    }
    const sec = (Date.now() - t0) / 1000;
    if (sec >= next) {
      next += EVERY;
      const s = await sample(page, cdp);
      const busy = Math.round(((s.script + s.task) - lastScript) / (sec - lastT) * 100);
      lastScript = s.script + s.task; lastT = sec;
      const prev = rows[rows.length - 1];
      const pct = (k) => Math.round((s[k] - prev[k]) / (sec - (prev.t || 0)) * 100);
      rows.push({ t: Math.round(sec), busy, fights, taps, split: `JS ${pct('script')}%・形 ${pct('layoutD')}%・見た目 ${pct('styleD')}%`, ...s });
    }
  }
  if (args.includes('--anims')) {
    const list = await page.evaluate(() => {
      const COMP = new Set(['transform', 'opacity', 'translate', 'scale', 'rotate', 'offset', 'computedOffset', 'easing', 'composite']);
      const out = {};
      for (const a of document.getAnimations()) {
        if (a.playState !== 'running') continue;
        const el = a.effect && a.effect.target; const kf = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
        const props = [...new Set(kf.flatMap((k) => Object.keys(k)))].filter((k) => !COMP.has(k));
        const tag = el ? (el.tagName.toLowerCase() + [...el.attributes].filter((x) => x.name.startsWith('data-') || x.name === 'class').map((x) => x.name === 'class' ? '.' + String(x.value).split(/\s+/).filter((c) => /mh-|anim|shine|glow|pulse/.test(c)).slice(0, 3).join('.') : `[${x.name}]`).join('').slice(0, 90)) : '?';
        const k = `${a.animationName || a.id || 'anim'} {${props.join(',') || '合成だけ'}} ${tag}`;
        out[k] = (out[k] || 0) + 1;
      }
      return Object.entries(out).sort((x, y) => y[1] - x[1]);
    }).catch((e) => [[String(e), 0]]);
    console.log('  動き続けているアニメーション(合成だけで済まない物が見た目の計算し直しを起こす):');
    for (const [k, n] of list.slice(0, 40)) console.log(`    ${n}× ${k}`);
  }
  if (opt('--shot', '')) await page.screenshot({ path: `${opt('--shot', '')}-${mode}.png` }).catch(() => {});
  const out = { mode, home, rows, endPeak, fights, ended, errors: errors.slice(0, 3) };
  await browser.close();
  return out;
};

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無い'); return; }
  const server = await serve();
  try {
    const modes = ONLY ? [ONLY] : ['auto', 'manual'];
    for (const mode of modes) {
      const r = await runOnce(playwright, mode);
      console.log(`\n== ${mode === 'auto' ? 'フルオート' : '手動'}・${GS ? 'グランドスラム' : 'レイドバトル'} 段階${TIER}・CPU 1/${CPU}・${SECS}秒${KEEP ? '(続けて戦う)' : ''} ==`);
      console.log(`  HOME: JS ${r.home.heap}MB / DOM ${r.home.nodes} / 監視 ${r.home.listeners} / interval ${r.home.iv} / timeout ${r.home.to} / observer ${r.home.obs} / img ${r.home.imgs}`);
      let prevRaf = r.rows[0].raf, prevT = 0;
      for (const x of r.rows) {
        const rafPs = x.t > prevT ? Math.round((x.raf - prevRaf) / (x.t - prevT)) : 0; prevRaf = x.raf; prevT = x.t;
        console.log(`  ${String(x.t).padStart(4)}秒 ${x.turn ? `[${x.turn.replace(/\s+/g, '')}] ` : ''}cc ${x.cc} (絵 ${x.img}) / 音など ${x.pa} / JS ${x.heap}MB / DOM ${x.nodes} / 監視 ${x.listeners} / interval ${x.iv} / timeout ${x.to} / observer ${x.obs} / img ${x.imgs} / rAF ${rafPs}/秒 / 音の部品 ${x.audioNodes} / 忙しさ ${x.busy == null ? '-' : x.busy + '%'}${x.split ? `(${x.split})` : ''}${x.fights > 1 ? ` / ${x.fights}戦目` : ''}${mode === 'manual' ? ` / 操作 ${x.taps}` : ''}`);
      }
      const last = r.rows[r.rows.length - 1];
      if (last) console.log(`  生きている interval の多い所: ${JSON.stringify(last.ivTop)}\n  生きている timeout の多い所: ${JSON.stringify(last.toTop)}`);
      if (r.endPeak) console.log(`  結果の画面(${r.endPeak.t}秒): cc ${r.endPeak.cc} (絵 ${r.endPeak.img}) / 音など ${r.endPeak.pa} / JS ${r.endPeak.heap}MB / DOM ${r.endPeak.nodes} / 監視 ${r.endPeak.listeners} / interval ${r.endPeak.iv} / timeout ${r.endPeak.to} / img ${r.endPeak.imgs}`);
      if (r.errors.length) console.log(`  実行時エラー: ${r.errors.join(' / ').slice(0, 300)}`);
    }
  } finally { server.close(); }
})();
