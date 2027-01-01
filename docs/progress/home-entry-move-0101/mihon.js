#!/usr/bin/env node
// HOME の入口の動きの見本を撮る・測る。本体は変えず、ugoki.js をページに差し込む。通信は全部止める
//   node mihon.js <monhero のフォルダ> shoot tate|yoko … 動画(普通の速さ・ゆっくり)   / measure … 待ち時間・コマ落ち・二度押し・「動きを減らす」
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const ROOT = path.resolve(process.argv[2]), MODE = process.argv[3], SIDE = process.argv[4], HERE = __dirname;
const quiet = require(path.join(ROOT, 'tools/boot/quiet-boot-seed')), { passBoot } = require(path.join(ROOT, 'tools/boot/pass-boot')), { chromium } = require('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const WAVE = `data:image/webp;base64,${fs.readFileSync(path.join(HERE, 'mua-te.webp')).toString('base64')}`, CODE = fs.readFileSync(path.join(HERE, 'ugoki.js'), 'utf8');
const KINDS = ['rhythm', 'battle', 'success', 'case', 'card'], JA = { rhythm: 'ビート', battle: 'バトル', success: 'サクセス', case: '事件簿', card: 'カード' };
const seed = () => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('hem')) return; sessionStorage.setItem('hem', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true);
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_card_battle_intro_seen_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3); put('mh_card_starter_v1', { kit: 'test', at: 1 });
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', ['Mocchi', 'Suezo', 'Golem'].map((b, i) => ({ id: `m${i}`, baseId: b, name: `テスト${i}`, bondXp: 9999, createdAt: i + 1 })));
};
const open = async (browser, port, w, h, { dsf = 1, move = true, calm = false, slow = 1 } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf, serviceWorkers: 'block', reducedMotion: calm ? 'reduce' : 'no-preference' }), page = await ctx.newPage();
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-hr-signs', { timeout: 40000 }); await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await page.waitForTimeout(250);
  if (move) { await page.evaluate((x) => { window.__entryWave = x; }, WAVE); await page.addScriptTag({ content: CODE }); await page.waitForTimeout(300); }
  if (slow > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow }); }
  return page;
};
const SEL = { rhythm: '.mh-hr-sign--rhythm', battle: '.mh-hr-sign--battle', success: '.mh-home-success', case: '.mh-hr-sign--case', card: '.mh-hr-sign--card' };
const shoot = async (browser, port) => {
  const [w, h] = SIDE === 'yoko' ? [844, 390] : [390, 844], dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'hem-')), list = { futsuu: [], yukkuri: [] };
  await Promise.all([0, 1].map(async (lane) => { for (const [i, kind] of KINDS.entries()) { if (i % 2 !== lane) continue;
    const page = await open(browser, port, w, h, { dsf: 2 }); if (!(await page.$(SEL[kind]))) { console.log(`入口が無い: ${kind}`); await page.context().close(); continue; }
    const shot = async (n) => { const p = path.join(dir, `${i}-${n}.jpg`); await page.screenshot({ path: p, type: 'jpeg', quality: 90 }); return p; };
    const rows = [[await shot('00'), .6]];
    await page.evaluate(([s, k]) => { document.getAnimations().forEach((a) => a.pause()); window.__a = window.__entryMove.play(document.querySelector(s), k); window.__a.forEach((a) => a.pause()); }, [SEL[kind], kind]);
    for (let t = 1000 / 60, n = 1; t <= 281; t += 1000 / 60, n++) { await page.evaluate((x) => window.__a.forEach((a) => { a.currentTime = Math.min(x, 279.9); }), t); rows.push([await shot(String(n).padStart(2, '0')), 1 / 60]); }
    if (SIDE !== 'yoko' || kind === 'battle') fs.copyFileSync(path.join(dir, `${i}-10.jpg`), path.join(HERE, `koma-${SIDE}-${kind}.jpg`));
    await page.evaluate(() => { document.querySelectorAll('[data-entry-fx]').forEach((x) => x.remove()); document.getAnimations().forEach((a) => a.play()); });
    await page.evaluate((s) => document.querySelector(s).click(), SEL[kind]); await page.waitForTimeout(2600); rows.push([await shot('99'), 1]);
    list.futsuu[i] = rows; list.yukkuri[i] = rows.map(([p, d], k) => [p, k && k < rows.length - 1 ? d * 7 : d]); if (page.errors.length) console.log(kind, page.errors[0]); await page.context().close(); } }));
  for (const [name, all] of Object.entries(list)) {
    const flat = all.filter(Boolean).flat(), txt = path.join(dir, `${name}.txt`); fs.writeFileSync(txt, flat.map(([p, d]) => `file '${p}'\nduration ${d}`).join('\n') + `\nfile '${flat[flat.length - 1][0]}'\n`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', txt, '-vf', 'fps=60,format=yuv420p', '-c:v', 'libx264', '-crf', '23', '-movflags', '+faststart', path.join(HERE, `${SIDE}-${name}.mp4`)]);
  }
};
const measure = async (browser, port) => {
  const time = (page, kind) => page.evaluate(async (s) => { const gaps = []; let last = performance.now(), run = true; const tick = (t) => { const n = performance.now(); gaps.push([n, n - last]); last = n; if (run) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    const sign = document.querySelector(s), at = performance.now(); sign.click(); const gone = () => !document.contains(sign) || [...document.querySelectorAll('.msx')].some((x) => x.offsetParent || x.getBoundingClientRect().height > 100);
    while (!gone() && performance.now() - at < 15000) await new Promise((r) => requestAnimationFrame(r)); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const end = performance.now(); run = false;
    return { ms: Math.round(end - at), gap: Math.round(Math.max(0, ...gaps.filter(([n]) => n > at && n < at + 275).map(([, g]) => g))) }; }, SEL[kind]);
  const out = {};
  for (const slow of [1, 6]) for (const kind of KINDS) { const a = [], b = [], g = [];
    for (let n = 0; n < (slow === 1 ? 2 : 1); n++) { let p = await open(browser, port, 390, 844, { move: false, slow }); a.push((await time(p, kind)).ms); await p.context().close(); p = await open(browser, port, 390, 844, { slow }); const r = await time(p, kind); b.push(r.ms); g.push(r.gap); await p.context().close(); }
    const mid = (x) => Math.round(x.reduce((s, v) => s + v, 0) / x.length); out[`${JA[kind]}${slow > 1 ? '(6倍遅い端末)' : ''}`] = { 今: mid(a), 見本: mid(b), 増えた待ち: mid(b) - mid(a), 動きの間の一番長いコマ: Math.max(...g) }; }
  console.table(out);
  const p = await open(browser, port, 390, 844); await p.evaluate(() => { const b = (s) => document.querySelector(s); b('.mh-hr-sign--battle').click(); b('.mh-hr-sign--battle').click(); b('.mh-hr-sign--rhythm').click(); }); await p.waitForTimeout(1500);
  const twice = await p.evaluate(() => window.__entryMove.log); console.log(twice.length === 1 && twice[0].kind === 'battle' ? 'OK: 続けて3回押しても、開くのは最初の1つだけ' : `NG: 二度押し ${JSON.stringify(twice)}`);
  const c = await open(browser, port, 390, 844, { calm: true }); const fx = await c.evaluate(() => { document.querySelector('.mh-hr-sign--battle').click(); return document.querySelectorAll('[data-entry-fx]').length; }); const cl = await c.evaluate(() => window.__entryMove.log); console.log(fx === 0 && cl.length === 1 && cl[0].calm ? 'OK: 「動きを減らす」の人は、動かずにすぐ開く' : `NG: 動きを減らす ${fx} ${JSON.stringify(cl)}`);
};
(async () => { await new Promise((r) => server.listen(0, r)); const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); try { await (MODE === 'shoot' ? shoot : measure)(browser, server.address().port); } finally { await browser.close(); server.close(); } })();
