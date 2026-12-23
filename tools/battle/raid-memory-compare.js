#!/usr/bin/env node
// レイドの戦闘で、演出の一新(公開の印 BATTLE_FX_RENEW_PUBLIC_RELEASE)を「入れた」「切った」で、メモリを同じ手順で測って比べる
// (2026-12-07 r1207-028 テスターさん「今日のレイド3回やって3回とも落ちちゃった」の調べ)。
//   デバッグ画面の「黒いサンタの段階で戦う」から入り、AUTO で決めた秒数だけ戦わせ、決めた間隔で Chromium の中の内訳(memory-infra)を取る。
//   印を切った回は、配信する JS の中の印を読み込み時に false へ差し替える(ゲームのファイルは変えない)。通信は全部差し替える(本物へ書かない)。
//
//   node tools/battle/raid-memory-compare.js [--tier 5] [--secs 120] [--every 30] [--dpr 3] [--only on|off]
//   出力: 回ごとに 描画のプロセスの主な部品(MB)・一新の絵の数・いちばん大きい絵の帯の幅(端末の点) を1行ずつ。最後に前後の比べ
//   合格・不合格の検査ではなく、数字を出す道具
//   ★「音など(partition_alloc)」には、Playwright が必ず入れる開発者ツールの通信の記録が、取った中身を控える分が入る(上限まで約150MB・実機には無い)。
//     曲のファイルを取り直すたびに増えて見えるが、上限で止まる。増え続けを見るときは buffer 区画の大きな塊の数で見る(docs/progress/crash-hunt-2026-12-08/REPORT.md)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const { eventStorySeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8941;
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const TIER = opt('--tier', '5');
const SECS = Number(opt('--secs', '120'));
const EVERY = Number(opt('--every', '30'));
const DPR = Number(opt('--dpr', '3'));
const ONLY = opt('--only', '');
// --variants now,r9133,r9137,rboth: 12/6 の直し(#9133 先読みで絵を解かない・#9137 長い場面の曲を区切って鳴らす)を、読み込み時に戻した版と比べる
//   (印の入り切りの比べの代わりに回す。印は今のまま)。--gs でグランドスラム(B)の黒いサンタ、--fights <回> で続けて戦う回数
const VARIANTS = opt('--variants', '').split(',').filter(Boolean);
const GS = args.includes('--gs');
const FIGHTS = Math.max(1, Number(opt('--fights', '1')) || 1);
// --all: 比べる印を「全部の技へ広げた分」BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE にする(一新の印はそのまま入れておく)。
//   入れた回は読み込み時に true へ、切った回は false へ差し替える(r1207-014 公開の前に測る)
const ALL_FLAG = args.includes('--all');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };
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

const runOnce = async (playwright, on, variant = '') => {
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
    put('mh_unlocked_monsters', ['Mocchi', 'Mitarashi', 'Pixie', 'Mia', 'Pandora', 'Suezo', 'Ham', 'Zan', 'Tiger']);
    window.__mhSupabaseStubbed = true;
    // 一新の絵を数える: 出た種類・同時に出ていた最大の数・いちばん幅の広い帯(CSS px)
    window.__fx = { kinds: {}, maxLive: 0, maxStripCss: 0, maxImgs: 0 };
    const tick = () => {
      const live = document.querySelectorAll('[data-btfx]');
      if (live.length > window.__fx.maxLive) window.__fx.maxLive = live.length;
      const imgs = document.querySelectorAll('[data-btfx]>img,[data-btfx-glyph]>img');
      if (imgs.length > window.__fx.maxImgs) window.__fx.maxImgs = imgs.length;
      imgs.forEach((im) => { const w = im.getBoundingClientRect().width; if (w > window.__fx.maxStripCss) window.__fx.maxStripCss = Math.round(w); });
      document.querySelectorAll('[data-battle-fx-renew]').forEach((el) => { const k = el.getAttribute('data-battle-fx-renew'); window.__fx.kinds[k] = (window.__fx.kinds[k] || 0) + 1; });
    };
    setInterval(tick, 50);
  });
  await page.addInitScript(eventStorySeed());
  const rewrites = [];
  if (ALL_FLAG) rewrites.push(on ? [/BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE\s*=\s*(true|false)/, 'BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE = true'] : [/BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE\s*=\s*(true|false)/, 'BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE = false']);
  else if (!on) rewrites.push([/BATTLE_FX_RENEW_PUBLIC_RELEASE\s*=\s*true/, 'BATTLE_FX_RENEW_PUBLIC_RELEASE = false']);
  if (variant === 'r9133' || variant === 'rboth') rewrites.push(["if (!low && typeof image.decode === 'function')", "if (typeof image.decode === 'function')"]);
  if (variant === 'r9137' || variant === 'rboth') rewrites.push(['BGM_LONG_SEC = 50', 'BGM_LONG_SEC = 200']);
  // グランドスラム(B)の黒いサンタ: デバッグの「黒いサンタの段階で戦う」を B で始める(測るときだけ)
  if (GS) {
    rewrites.push(["if (onStartBattle) onStartBattle('a', pk ? RAID_XMAS_A_TIERS.length - 1 : fightTier - 1, {", "if (onStartBattle) onStartBattle(window.__mhGsKind || 'a', pk ? RAID_XMAS_A_TIERS.length - 1 : fightTier - 1, {"]);
    rewrites.push(["const xmasFight = !isB && !!opts && opts.ev === 'xmas';", "const xmasFight = !!opts && opts.ev === 'xmas';"]);
    await page.addInitScript(() => { window.__mhGsKind = 'b'; });
  }
  let rewriteMiss = [];
  if (rewrites.length) {
    await page.route('**/game-system.compiled.js*', async (route) => {
      const res = await route.fetch();
      let body = await res.text();
      for (const [a, b] of rewrites) { const before = body; body = body.replace(a, b); if (before === body) rewriteMiss.push(String(a).slice(0, 50)); }
      await route.fulfill({ response: res, body });
    });
  }
  await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (route) => route.fulfill({ status: route.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
  await passTitle(page, { timeout: 30000 });
  await page.getByRole('button', { name: 'モンヒロバトル' }).first().waitFor({ timeout: 30000 });
  for (let i = 0; i < 6; i++) {
    const btn = page.getByRole('button', { name: /閉じる|あとで|OK/ }).first();
    if (!(await btn.isVisible().catch(() => false))) break;
    await btn.dispatchEvent('click').catch(() => {});
    await page.waitForTimeout(250);
  }
  const flag = await page.evaluate((all) => (all ? (typeof BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE !== 'undefined' ? `全技 ${BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE}` : 'なし')
    : (typeof BATTLE_FX_RENEW_PUBLIC_RELEASE !== 'undefined' ? BATTLE_FX_RENEW_PUBLIC_RELEASE : 'なし')), ALL_FLAG);
  const rows = [];
  rows.push({ label: 'HOME', ...(await infraDump(browser)) });
  const enterDebugAndFight = async () => {
    // 前の戦いの結果の窓(data-raid-jack-result)が出ていれば、その中の「戻る」を押す(裏に戦いの画面が残っているので、ほかのボタンより先に)
    for (let i = 0; i < 4; i++) {
      const res = page.locator('[data-raid-jack-result] button').filter({ hasText: /戻る|HOME|閉じる/ }).first();
      if (!(await res.isVisible().catch(() => false))) break;
      await res.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(1200);
    }
    // 結果の「戻る」でレイドのデバッグ画面へ戻っていれば、HOME へ回らずそこから次の戦いを始める(「戻る」を押し続けるとほかのデバッグ画面へ行く)
    const onRaidDebug = await page.locator('[data-raid-fight-tier]').first().isVisible().catch(() => false);
    for (let i = 0; i < 12 && !onRaidDebug; i++) {
      if (await page.getByRole('button', { name: 'モンヒロバトル' }).first().isVisible().catch(() => false)) break;
      const btn = page.getByRole('button', { name: /HOME|ホーム|もどる|戻る|閉じる|あとで|OK|とじる/ }).first();
      if (await btn.isVisible().catch(() => false)) await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(700);
    }
    if (!onRaidDebug) {
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
    await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
    await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
    await page.locator('[data-raid-jack-debug]').waitFor({ timeout: 20000 });
    }
    await page.locator('[data-raid-fight-tier]').selectOption(TIER);
    await page.locator('[data-raid-xmas-fight-start]').dispatchEvent('click');
    await page.locator('[data-battle-controls]').waitFor({ timeout: 30000 });
    await page.waitForTimeout(1500);
  };
  const layerMax = { area: 0, w: 0, h: 0, count: 0, sumArea: 0 };
  const bigSeen = new Set(), bigLayers = new Map();
  const lcdp = await ctx.newCDPSession(page);
  let party = [];
  for (let fight = 1; fight <= FIGHTS; fight++) {
    try { await enterDebugAndFight(); } catch (e) {
      const shot = path.join(require('os').tmpdir(), `raid-mem-fail-${fight}.png`);
      await page.screenshot({ path: shot }).catch(() => {});
      const btns = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.textContent || '').trim().slice(0, 16)).slice(0, 30)).catch(() => []);
      console.log(`  ${fight}戦目に入れなかった(${String(e.message).split('\n')[0]})・画面 ${shot}・ボタン: ${btns.join(' | ')}`);
      break;
    }
    if (fight === 1) {
      // 描画の層(合成レイヤー)の大きさを見張る。Safari は動きのある層を丸ごと描いて持つので、層の外形の大きさがそのままメモリになる
      await lcdp.send('DOM.enable').catch(() => {});
      await lcdp.send('DOM.getDocument', { depth: 0 }).catch(() => {});
      await lcdp.send('LayerTree.enable').catch(() => {});
      lcdp.on('LayerTree.layerTreeDidChange', (e) => {
        const ls = (e.layers || []).filter((l) => l.drawsContent);
        let sum = 0;
        for (const l of ls) {
          const a = l.width * l.height; sum += a;
          if (a > layerMax.area) Object.assign(layerMax, { area: a, w: Math.round(l.width), h: Math.round(l.height) });
          // 大きい層(端末の点で丸ごと描くと 20MB 以上)は、どの部品かを控える
          if (a * DPR * DPR * 4 > 20 * 1048576 && l.backendNodeId && !bigSeen.has(l.backendNodeId)) {
            bigSeen.add(l.backendNodeId);
            lcdp.send('DOM.resolveNode', { backendNodeId: l.backendNodeId }).then(({ object }) => lcdp.send('Runtime.callFunctionOn', { objectId: object.objectId, returnByValue: true,
              functionDeclaration: 'function(){const d=(e)=>e?(e.tagName.toLowerCase()+(e.className&&typeof e.className==="string"?"."+e.className.trim().split(/\\s+/).slice(0,3).join("."):"")+[...e.attributes].filter(a=>a.name.startsWith("data-")).map(a=>"["+a.name+(a.value&&a.value.length<30?"="+a.value:"")+"]").join("")+(e.tagName==="IMG"?"{"+(e.getAttribute("src")||"").split("/").pop().split("?")[0]+"}":"")):"";return [d(this),d(this.parentElement),d(this.parentElement&&this.parentElement.parentElement)].join(" < ")}' })).then(({ result }) => {
              const tag = String(result.value || '');
              bigLayers.set(tag, Math.max(bigLayers.get(tag) || 0, Math.round(a * DPR * DPR * 4 / 1048576)));
            }).catch(() => {});
          }
        }
        if (ls.length > layerMax.count) layerMax.count = ls.length;
        if (sum > layerMax.sumArea) layerMax.sumArea = sum;
      });
      party = await page.evaluate(() => [...document.querySelectorAll('[data-slot-index] img')].map((im) => (im.getAttribute('src') || '').split('/').pop().split('?')[0]).slice(0, 8));
    }
    await page.locator('[data-battle-auto-button]').first().dispatchEvent('click').catch(() => {});
    const t0 = Date.now();
    let next = EVERY, peakRow = null;
    while ((Date.now() - t0) / 1000 < SECS) {
      await page.waitForTimeout(1000);
      const sec = Math.round((Date.now() - t0) / 1000);
      const inBattle = await page.locator('[data-battle-controls]').count().catch(() => 0);
      if (!inBattle) break;
      // 勝ち負けが決まると結果の窓が上に出る(戦いの画面は裏に残る)ので、それで終わりと見る
      if (await page.locator('[data-raid-jack-result]').first().isVisible().catch(() => false)) break;
      if (sec >= next) {
        next += EVERY;
        const d = await infraDump(browser);
        if (!peakRow || (d['(rss)'] || 0) > (peakRow['(rss)'] || 0)) peakRow = d;
      }
    }
    const secs = Math.round((Date.now() - t0) / 1000);
    if (args.includes('--show-end')) {
      await page.waitForTimeout(4000);
      const shot = path.join(require('os').tmpdir(), `raid-mem-end-${fight}.png`);
      await page.screenshot({ path: shot }).catch(() => {});
      const btns = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.textContent || '').trim().slice(0, 16)).slice(0, 30)).catch(() => []);
      console.log(`  ${fight}戦目の終わり(${secs}秒)・画面 ${shot}・ボタン: ${btns.join(' | ')}`);
    }
    if (peakRow) rows.push({ label: `${fight}戦目の途中の山`, ...peakRow });
    await page.waitForTimeout(3000);
    rows.push({ label: `${fight}戦目のあと(${secs}秒)`, ...(await infraDump(browser)) });
  }
  // 絵が出ている瞬間(または印を切った回は必殺技の溜めの瞬間)を狙って3回測る(--peak)
  if (args.includes('--peak')) {
    for (let n = 0; n < 3; n++) {
      const sel = on ? '[data-btfx]' : '[data-battle-fx-renew],.spm__flash,[data-skill-fx]';
      const hit = await page.locator(sel).first().waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
      if (!hit) break;
      await page.waitForTimeout(on ? 60 : 200);
      rows.push({ label: `技の瞬間${n + 1}`, ...(await infraDump(browser)) });
      await page.waitForTimeout(1500);
    }
  }
  const fx = await page.evaluate(() => window.__fx).catch(() => ({ kinds: {}, maxLive: 0, maxImgs: 0, maxStripCss: 0 }));
  fx.big = [...bigLayers.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  fx.layer = { ...layerMax, mbAtDpr: Math.round(layerMax.area * DPR * DPR * 4 / 1048576), sumMbAtDpr: Math.round(layerMax.sumArea * DPR * DPR * 4 / 1048576) };
  await browser.close();
  return { on, variant, flag, rows, fx, party, rewriteMiss, errors: errors.slice(0, 3) };
};

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が無い'); process.exit(0); }
  const server = await serve();
  const results = [];
  try {
    const plan = VARIANTS.length ? VARIANTS.map((v) => [true, v]) : [false, true].filter((on) => !(ONLY === 'on' && !on) && !(ONLY === 'off' && on)).map((on) => [on, '']);
    const VNAME = { now: '今のまま', r9133: '#9133 を戻した版(先読みで絵を解く)', r9137: '#9137 を戻した版(場面の曲を丸ごと解く)', rboth: '#9133・#9137 を両方戻した版' };
    for (const [on, variant] of plan) {
      const r = await runOnce(playwright, on, variant);
      results.push(r);
      console.log(`\n== ${variant ? VNAME[variant] || variant : `印を${on ? '入れた' : '切った'}`}(読み込んだ印: ${r.flag})・${GS ? 'グランドスラム' : 'レイドバトル'} 段階${TIER}・${FIGHTS}戦・端末の細かさ ${DPR}倍 ==`);
      if (r.rewriteMiss.length) console.log(`  ★書き換えが当たらなかった: ${r.rewriteMiss.join(' / ')}`);
      console.log(`  編成の絵: ${r.party.join(' ')}`);
      console.log(`  一新の絵: 出た種類 ${JSON.stringify(r.fx.kinds)} / 同時に出ていた最大 ${r.fx.maxLive} 枠・${r.fx.maxImgs} 枚 / いちばん広い帯 ${r.fx.maxStripCss}px(端末の点で ${r.fx.maxStripCss * DPR})`);
      console.log(`  描画の層: いちばん大きい層 ${r.fx.layer.w}×${r.fx.layer.h}(CSS px・丸ごと描くと ${r.fx.layer.mbAtDpr}MB)/ 層の数の最大 ${r.fx.layer.count} / 全部の層の面積の最大(丸ごと描くと ${r.fx.layer.sumMbAtDpr}MB)`);
      for (const [t, m] of r.fx.big) console.log(`    大きい層: ${t.slice(0, 160)} … ${m}MB`);
      for (const row of r.rows) console.log(`  ${row.label}: ${Object.entries(row).filter(([k]) => k !== 'label').map(([k, v]) => `${k} ${v}`).join(' / ')}`);
      if (r.errors.length) console.log(`  ページのエラー: ${r.errors.join(' | ').slice(0, 300)}`);
    }
  } finally { server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
