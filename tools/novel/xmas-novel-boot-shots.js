#!/usr/bin/env node
// 事件簿の起動画面と「綴じた結末」を、見た結末・一発正解の数を変えて撮る(台帳 r1126-112 追記4・追記5 の見せ用)
// 使い方: node tools/novel/xmas-novel-boot-shots.js <出力ディレクトリ> [--only <語>]
//   保存(mh_xmas_novel_v1)の endings と first だけを入れて開く(続きは無し)。縦 390×844・横 844×390・横小 667×375、2倍
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const PORT = 8000 + Math.floor(Math.random() * 900);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const ENDS = ctx.S.scenes.filter((s) => s.ending).map((s) => s.ending.id || s.id);
const GROUPS = [];
ctx.S.scenes.forEach((s) => (s.rows || []).forEach((r) => { if (r && r.t === 'q' && r.score) { const g = r.group || r.id; let h = GROUPS.find((x) => x.id === g); if (!h) { h = { id: g, qs: [] }; GROUPS.push(h); } h.qs.push(r.id); } }));
const KEYS = ctx.S.scenes.flatMap((s) => (s.rows || []).filter((r) => r && r.k).map((r) => r.k));
const C1KEYS = ctx.S.scenes.filter((s) => s.chapter === 'C0' || s.chapter === 'C1').flatMap((s) => (s.rows || []).filter((r) => r && r.k).map((r) => r.k)).slice(0, 60);
const firstOf = (n) => Object.fromEntries(GROUPS.flatMap((g, i) => g.qs.map((q) => [q, { f: i < n }])));
const VP = { tall: { width: 390, height: 844 }, land: { width: 844, height: 390 }, small: { width: 667, height: 375 } };
const SHOTS = [
  { name: 'boot-0-tall', vp: 'tall', ends: 0, perfect: 0, label: 'はじめて開いたとき(背表紙は白・鍵は全部消えている)' },
  { name: 'boot-few-tall', vp: 'tall', ends: 6, perfect: 2, label: '少し見たとき(結末6・鍵2)' },
  { name: 'boot-half-tall', vp: 'tall', ends: 28, perfect: 5, label: '半分ほど(結末28・鍵5)' },
  { name: 'boot-all-tall', vp: 'tall', ends: ENDS.length, perfect: GROUPS.length, label: '全部(背表紙が真っ赤・鍵が全部灯る)' },
  { name: 'boot-half-land', vp: 'land', ends: 28, perfect: 5, label: '横(結末28・鍵5)' },
  { name: 'boot-half-small', vp: 'small', ends: 28, perfect: 5, label: '横の小さい画面(結末28・鍵5)' },
  { name: 'ends-few-tall', vp: 'tall', ends: 6, perfect: 2, open: '[data-xmas-novel-endings]', label: '綴じた結末の中(いまの一覧・数はここで出す)' },
  { name: 'read-menu-tall', vp: 'tall', ends: 6, perfect: 2, read: true, label: '読んでいる途中のメニュー(今の形)' },
  { name: 'prof-list-tall', vp: 'tall', ends: 0, perfect: 0, read: false, readKeys: 'C1', open: '[data-xmas-novel-profile-open]', label: '人物調書の一覧(第1章の途中まで)' },
  { name: 'prof-list-all', vp: 'tall', ends: 57, perfect: 7, readAll: true, open: '[data-xmas-novel-profile-open]', label: '人物調書の一覧(全部読んだ)' },
  { name: 'prof-kyuko', vp: 'tall', ends: 57, perfect: 7, readAll: true, open: '[data-xmas-novel-profile-open]', pick: 'kyuko', label: '人物調書 きゅうこ(全部読んだ)' },
  { name: 'prof-momosuke', vp: 'tall', ends: 6, perfect: 2, readAll: true, open: '[data-xmas-novel-profile-open]', pick: 'momosuke', label: '人物調書 ももすけ(結末少し)' },
  { name: 'prof-kyuko-open', vp: 'tall', ends: 57, perfect: 7, readAll: true, open: '[data-xmas-novel-profile-open]', pick: 'kyuko', seal: 'secret', label: '人物調書 きゅうこ(秘密の窓を開けた)' },
  { name: 'prof-kuroba-c1', vp: 'tall', ends: 0, perfect: 0, readKeys: 'C1', open: '[data-xmas-novel-profile-open]', pick: 'kuroba', label: '人物調書 黒羽(第1章の途中・まだ会っていない)' },
  { name: 'rank-tall', vp: 'tall', ends: 6, perfect: 2, open: '[data-xmas-novel-ranking]', label: 'ほかの探偵たち(見出し)' },
];
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] || '' : '';
const LIST = ONLY ? SHOTS.filter((x) => x.name.includes(ONLY)) : SHOTS;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0;
  try {
    for (const sh of LIST) {
      const page = await (await browser.newContext({ viewport: VP[sh.vp], hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      const endings = ENDS.slice(0, sh.ends);
      await page.addInitScript((seed) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        put('mh_xmas_novel_v1', seed);
      }, { cur: sh.read ? { scene: 'C1-1', idx: 2, flags: {}, clues: [], ans: {}, panel: {} } : null, endings, endAt: Object.fromEntries(endings.map((e) => [e, '2026-12-03T12:15:00.000Z'])), first: firstOf(sh.perfect), read: sh.readAll ? KEYS : sh.readKeys ? C1KEYS : [], snaps: sh.readAll ? Object.fromEntries(['C1','C2','C3','C4','C5','C6','C7','C8','C9'].map((k) => [k, { scene: ctx.S.scenes.find((x) => x.chapter === k).id, idx: 0, flags: {}, clues: [], ans: {}, panel: {} }])) : sh.ends ? { C1: { scene: 'C1-1', idx: 0, flags: {}, clues: [], ans: {}, panel: {} } } : {} });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
      await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 8000 });
      if (sh.open) await page.locator(sh.open).click({ timeout: 8000 });
      if (sh.pick) { await page.locator(`[data-xmas-novel-profile-pick="${sh.pick}"]`).click({ timeout: 8000 }); await page.waitForTimeout(600); }
      if (sh.seal) { await page.locator(`[data-xmas-novel-profile-seal="${sh.seal}"]`).click({ timeout: 8000 }); await page.waitForTimeout(400); }
      if (sh.read) { await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 }); await page.waitForTimeout(2500); await page.locator('[data-xmas-novel-menu]').click({ timeout: 8000 }); }
      await page.waitForTimeout(1800);
      const info = await page.evaluate(() => { const s = document.querySelector('[data-xmas-novel-spine]'); const k = document.querySelector('[data-xmas-novel-keys]'); return `背表紙 ${s ? s.getAttribute('data-xmas-novel-spine') : '-'}% / 鍵 ${k ? k.getAttribute('data-xmas-novel-keys') : '-'}`; });
      await page.screenshot({ path: path.join(OUT, `${sh.name}.jpg`), type: 'jpeg', quality: 82 });
      console.log(`${errors.length ? 'NG' : 'OK'}: ${sh.name} ${sh.label} — ${info}${errors.length ? ` エラー ${errors[0]}` : ''}`);
      if (errors.length) bad += 1;
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`結末 ${ENDS.length} 個・推理の問いのまとまり ${GROUPS.length} 個`);
  process.exit(bad ? 1 : 0);
})();
