#!/usr/bin/env node
// 事件簿「綴じた結末」の「初めから通しで見る」(2026-12-23)を実ブラウザで確かめる。
//   ① 見た結末の頁にボタンが出て、押すとお話の初めから始まる ② 問いの窓で「この道」が光り、触らなくても自動で決まる
//   ③ 右上の札に今の章と何番目かが出て、押すと道筋の章だけの一覧が出る・章へ飛べる ④ 途中でやめると「通しの続きから」が出て、続きの章から始まる
//   ⑧ 途中でほかの結末を見始める・事件簿を閉じる・分岐図から飛ぶ、のどれで抜けても、読んでいた所が残る
//   ⑤ 最後まで見るとその結末に着き、続きは消える ⑥ 通しの間、ほかの保存(mh_xmas_novel_*)は1字も変わらない ⑦ 実行時エラーが無い
//   SHOT_DIR=<フォルダ> で止め絵(390・320・横)を残す。大きさごと(と、最後まで見る1本・途中で抜ける1本)を同時に回す
// 使い方: node tools/novel/xmas-novel-through-browser-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const ENDS = [...new Set(ctx.S.scenes.filter((s) => s.ending && s.ending.id).map((s) => s.ending.id))];
const READ = [...new Set(ctx.S.scenes.flatMap((s) => (s.rows || []).map((r) => r && r.k).filter(Boolean)))];
const LONG = 'END-G'; const SHORT = 'END-X6';
const SHOT_DIR = process.env.SHOT_DIR || '';
const KEY = 'mh_xmas_novel_through_v1';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let bad = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) bad += 1; };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });

const run = async (browser, port, w, h, short) => {
  const tag = `[${w}x${h}]`;
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: SHOT_DIR ? 2 : 1, hasTouch: true, isMobile: true })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.addInitScript((seed) => {
    if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
    put('mh_xmas_novel_v1', seed);
    put('mh_xmas_novel_through_v1', { v: 1, at: seed.__through }); delete seed.__through; put('mh_xmas_novel_v1', seed);
  }, { v: 1, first: {}, snaps: { C2: { scene: 'C2-1', idx: 0, flags: { f_A1: 1 }, clues: [], ans: {}, panel: {} } }, auto: 0, __through: short ? { [LONG]: { s: 'C4-1', i: 4, c: 'C4' } } : {}, cur: { scene: 'C3-1', idx: 4, flags: { f_A1: 1 }, clues: [], ans: {}, panel: {} }, endings: ENDS, read: READ, endAt: Object.fromEntries(ENDS.map((e) => [e, '2026-12-03T12:15:00.000Z'])) });
  for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await page.addInitScript(s);
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
  await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
  await page.locator('[data-xmas-novel-endings]').waitFor({ timeout: 15000 }); await page.waitForTimeout(900);
  // 書き直しで項目の並び順だけが替わることがあるので、項目を並べ替えて値を全部比べる
  const store = () => page.evaluate((k) => { const sort = (v) => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((x) => [x, sort(v[x])])) : v); return JSON.stringify(Object.keys(localStorage).filter((x) => x.startsWith('mh_xmas_novel') && x !== k).sort().map((x) => [x, JSON.stringify(sort(JSON.parse(localStorage.getItem(x))))])); }, KEY);
  // どのキーのどの項目が変わったか(NG の時に出す)
  const diff = (x, y) => { const m = (t) => Object.fromEntries(JSON.parse(t)); const [p, q] = [m(x), m(y)]; const out = []; [...new Set([...Object.keys(p), ...Object.keys(q)])].forEach((k) => { if (p[k] === q[k]) return; const [u, v] = [JSON.parse(p[k] || '{}'), JSON.parse(q[k] || '{}')]; [...new Set([...Object.keys(u), ...Object.keys(v)])].forEach((f) => { const [g, h2] = [JSON.stringify(u[f]), JSON.stringify(v[f])]; if (g !== h2) out.push(`${k}.${f}: ${String(g).slice(0, 160)} → ${String(h2).slice(0, 160)}`); }); }); return out.join(' | '); };
  const at = (id) => page.evaluate(([k, e]) => { const v = JSON.parse(localStorage.getItem(k) || 'null'); return (v && v.at && v.at[e]) || null; }, [KEY, id]);
  const tap = (sel) => page.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, sel);
  const has = (sel) => page.evaluate((q) => !!document.querySelector(q), sel);
  const shot = async (name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${name}-${w}x${h}.jpg`), type: 'jpeg', quality: 82 }); };
  const badge = () => page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-through-on]'); return e ? e.textContent : ''; });
  const openFile = async (id) => { await page.locator(`[data-xmas-novel-ending="${id}"][data-seen]`).click(); await page.waitForTimeout(350); };
  // 問いの窓は触らず待つ。台詞と札だけを送る
  const read = async (until, max = 1500) => { for (let i = 0; i < max; i += 1) { if (await until()) return true; if (!(await has('[data-xmas-novel-sheet]'))) { if (!(await tap('[data-xmas-novel-card]:not([data-xmas-novel-card="ending"])'))) await tap('.mh-nv-stage'); } await page.waitForTimeout(40); } return false; };
  const before = await store();
  const finish = async () => { check(`⑦ ${tag} 実行時エラーが無い`, errors.length === 0, errors[0] || ''); await page.context().close(); };
  if (short === 'exits') {
    const cur = async () => page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_xmas_novel_v1')).cur; return v ? `${v.scene}:${v.idx}` : ''; });
    const go = async (n) => { await read(async () => !(await has('[data-xmas-novel-card]')) && has('[data-xmas-novel-box]'), 200); for (let i = 0; i < n; i += 1) { await tap('.mh-nv-stage'); await page.waitForTimeout(100); } await page.waitForTimeout(600); };
    // 読んでいる途中 → 通し → 途中で別の結末の通し → 閉じる
    await page.locator('[data-xmas-novel-continue]').click(); await go(0); await page.waitForTimeout(1200);
    const base = await store(); const here = await cur();
    await tap('[data-xmas-novel-menu]'); await page.waitForTimeout(250); await tap('[data-xmas-novel-menu-endings]'); await page.waitForTimeout(400);
    await openFile(LONG); await tap(`[data-xmas-novel-through="${LONG}"]`); await page.waitForTimeout(700); await go(6);
    await tap('[data-xmas-novel-menu]'); await page.waitForTimeout(250); await tap('[data-xmas-novel-menu-endings]'); await page.waitForTimeout(400);
    await openFile(SHORT); await tap(`[data-xmas-novel-through="${SHORT}"]`); await page.waitForTimeout(700); await go(6);
    check(`⑧ ${tag} 別の結末を見始めても、ほかの保存は変わらず、両方の続きが残る`, (await store()) === base && !!(await at(LONG)) && !!(await at(SHORT)), diff(base, await store()));
    await tap('[data-xmas-novel-menu]'); await page.waitForTimeout(250); await tap('[data-xmas-novel-menu-title]'); await page.waitForTimeout(700);
    check(`⑧ ${tag} 別の結末を見始めてからタイトルへ戻っても、ほかの保存は変わらない`, (await store()) === base, diff(base, await store()));
    await page.locator('[data-xmas-novel-endings]').click(); await page.waitForTimeout(400); await openFile(LONG); await tap(`[data-xmas-novel-through-resume="${LONG}"]`); await page.waitForTimeout(700); await go(4);
    await tap('[data-xmas-novel-menu]'); await page.waitForTimeout(250); await tap('[data-xmas-novel-menu-close]'); await page.waitForTimeout(700);
    check(`⑧ ${tag} 閉じても、ほかの保存は変わらない`, !(await has('[data-xmas-novel-host]')) && (await store()) === base, diff(base, await store()));
    // 開き直して「つづきから」は元の所。もう一度通し → 分岐図から第二章へ飛ぶ → 元の続きが「読み直す前の続き」に残る
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' })); await page.locator('[data-xmas-novel-continue]').click({ timeout: 15000 }); await page.waitForTimeout(1500);
    check(`⑧ ${tag} 開き直した「つづきから」は、読んでいた所`, (await cur()) === here && (await page.getAttribute('[data-xmas-novel="read"]', 'data-scene')) === here.split(':')[0], here);
    await tap('[data-xmas-novel-menu]'); await page.waitForTimeout(250); await tap('[data-xmas-novel-menu-endings]'); await page.waitForTimeout(400);
    await openFile(LONG); await tap(`[data-xmas-novel-through="${LONG}"]`); await page.waitForTimeout(700); await go(6);
    await tap('[data-xmas-novel-open-map]'); await page.waitForTimeout(900); await tap('[data-xmas-novel-map-jump-chapter="C2"]'); await page.waitForTimeout(500);
    await tap('[data-xmas-novel-map-go]'); await page.waitForTimeout(1500);
    const kept = await page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_xmas_novel_route_v1')); return JSON.stringify(v && v.back); });
    check(`⑧ ${tag} 分岐図から飛ぶと通しが終わり、ふつうに第二章から読む`, /^C2-/.test(await cur()) && !(await has('[data-xmas-novel-through-on]')), await cur());
    check(`⑧ ${tag} 元の続きが「読み直す前の続き」に残る`, kept.includes(`"${here.split(':')[0]}"`), kept.slice(0, 160));
    await finish(); return;
  }
  if (short) {
    // 短い結末を最後まで(問いは全部自動)
    await page.locator('[data-xmas-novel-endings]').click(); await page.waitForTimeout(400);
    await openFile(SHORT); await page.locator(`[data-xmas-novel-through="${SHORT}"]`).click(); await page.waitForTimeout(900);
    await tap('[data-xmas-novel-through-on]'); await page.waitForTimeout(250); await tap('[data-xmas-novel-through-ch="C1"]'); await page.waitForTimeout(600);
    const done = await read(() => has('[data-xmas-novel-ending-card]'), 2500);
    const endId = done ? await page.getAttribute('[data-xmas-novel-ending-card]', 'data-xmas-novel-ending-card') : null;
    await page.waitForTimeout(700);
    check(`⑤ ${tag} 自動の答えだけで、その結末に着く`, endId === SHORT, String(endId));
    check(`⑤ ${tag} 見終えた結末の続きは消え、ほかの結末の続きは残る`, !(await at(SHORT)) && !!(await at(LONG)));
    await tap('[data-xmas-novel-to-endings]'); await page.waitForTimeout(600);
    check(`⑥ ${tag} 見終えても、ほかの保存は変わらない`, (await store()) === before, diff(before, await store()));
    await finish(); return;
  }

  await page.locator('[data-xmas-novel-endings]').click(); await page.waitForTimeout(400);
  await openFile(LONG); await shot('through-file');
  check(`① ${tag} 「初めから通しで見る」が出る`, await has(`[data-xmas-novel-through="${LONG}"]`));
  await page.locator(`[data-xmas-novel-through="${LONG}"]`).click(); await page.waitForTimeout(1200);
  check(`① ${tag} お話の初めから始まる`, (await page.getAttribute('[data-xmas-novel="read"]', 'data-scene')) === 'OUT-0-1');
  await read(async () => /第一章/.test(await badge()) && !(await has('[data-xmas-novel-card]')));
  await page.waitForTimeout(1200); await shot('through-read');
  check(`③ ${tag} 札に今の章と番号`, /第一章 \d+\/\d+/.test(await badge()), await badge());
  const asked = await read(() => has('[data-xmas-novel-sheet] [data-xmas-novel-guide-mark]'));
  await page.waitForTimeout(400); await shot('through-question');
  const qid = await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-question]'); return e ? e.getAttribute('data-xmas-novel-question') : ''; });
  await page.waitForFunction((x) => { const e = document.querySelector('[data-xmas-novel-question]'); return !e || e.getAttribute('data-xmas-novel-question') !== x; }, qid, { timeout: 9000 }).catch(() => {});
  check(`② ${tag} 「この道」が光り、触らずに自動で決まる`, asked && !(await has(`[data-xmas-novel-question="${qid}"]`)), qid);
  await tap('[data-xmas-novel-through-on]'); await page.waitForTimeout(400); await shot('through-chapters');
  const list = await page.evaluate(() => [...document.querySelectorAll('[data-xmas-novel-through-ch]')].map((e) => e.getAttribute('data-xmas-novel-through-ch')));
  check(`③ ${tag} 道筋の章だけの一覧`, list.join('>') === 'C0>OUT>C1>C2>C3>C4>C5>C6>C7>C8>C9>END', list.join('>'));
  // 手がかりを突きつける問い(長い一覧)でも、光る物が見える所に来る
  await tap('[data-xmas-novel-through-ch="C6"]'); await page.waitForTimeout(500);
  const present = await read(() => has('[data-xmas-novel-sheet="present"] [data-xmas-novel-guide-mark]'));
  const seenMark = await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-guide-mark]'); if (!e) return false; const r = e.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, Math.max(1, r.top + Math.min(20, r.height / 2))); return r.top >= 0 && r.top < innerHeight && !!hit && e.contains(hit); });
  await shot('through-present');
  check(`② ${tag} 手がかりの一覧でも、光る物が見える所に来る`, present && seenMark);
  await tap('[data-xmas-novel-through-on]'); await page.waitForTimeout(300);
  await tap('[data-xmas-novel-through-ch="C4"]'); await page.waitForTimeout(900);
  check(`③ ${tag} 第四章へ飛べる`, /第四章/.test(await badge()), await badge());
  await read(async () => !(await has('[data-xmas-novel-card]')), 60);
  for (let i = 0; i < 8; i += 1) { await tap('.mh-nv-stage'); await page.waitForTimeout(120); }
  await page.waitForTimeout(600);
  const mid = await at(LONG); const midRow = await page.getAttribute('[data-xmas-novel="read"]', 'data-row');
  await tap('[data-xmas-novel-menu]'); await page.waitForTimeout(250); await tap('[data-xmas-novel-menu-title]'); await page.waitForTimeout(700);
  check(`⑥ ${tag} 通しの間、ほかの保存は変わらない`, (await store()) === before, diff(before, await store()));
  await page.locator('[data-xmas-novel-endings]').click(); await page.waitForTimeout(400);
  await openFile(LONG); await shot('through-resume');
  await page.locator(`[data-xmas-novel-through-resume="${LONG}"]`).click(); await page.waitForTimeout(1200);
  const back = { s: await page.getAttribute('[data-xmas-novel="read"]', 'data-scene'), r: await page.getAttribute('[data-xmas-novel="read"]', 'data-row') };
  check(`④ ${tag} 続きから同じ行で始まる`, !!mid && mid.c === 'C4' && back.s === mid.s && back.r === midRow, `${JSON.stringify(mid)} ${midRow} → ${JSON.stringify(back)}`);
  await finish();
};
(async () => {
  let pw; try { pw = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { pw = require('playwright'); }
  const server = await serve(); const port = server.address().port;
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    await Promise.all([[390, 844], [320, 568], [844, 390], [360, 740, true], [375, 667, 'exits']].map(([w, h, short]) => run(browser, port, w, h, short).catch((e) => check(`[${w}x${h}] 最後まで動く`, false, String(e).split('\n')[0]))));
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `\n${bad}件のNGがあります` : '\nすべてOK');
  process.exit(bad ? 1 : 0);
})();
