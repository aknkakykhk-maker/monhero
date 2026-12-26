#!/usr/bin/env node
// モンヒロ事件簿のボタンを、押す所がある画面ごとに撮る(社長 r1226-018「事件簿のボタン古いね」「事件簿らしくしてね」)。
//   前と後を同じ場面で比べるための道具。保存は試しのブラウザの中だけ(手元・本番のセーブデータには触れない)。
// --measure で、字のはみ出し・44px に足りない押す所も書き出す
// 使い方: node tools/novel/casebook-button-shots.js <出力ディレクトリ> [--only 名前,名前] [--sizes 844x390,390x844] [--css 差し込む見た目.css] [--scale 2]
//   --list で場面の名前を出す / --css は、まだ組み込んでいない見た目を差し込んで撮る(見本用)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : path.join(ROOT, 'tools/out/casebook-buttons'));
const SIZES = opt('--sizes', '844x390,390x844').split(',').map((s) => s.split('x').map(Number));
const ONLY = opt('--only', '').split(',').filter(Boolean);
const CSS = opt('--css', '') ? fs.readFileSync(opt('--css'), 'utf8') : '';
const SCALE = Number(opt('--scale', '2'));
const ISO = opt('--at', '2026-12-26T12:00:00+09:00');

const P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const box = vm.createContext({});
vm.runInContext(`${P('79-xmas-novel-engine.jsx')}\n${P('79-xmas-novel-script.jsx')}\nthis.E={S:XMAS_NOVEL_SCRIPT,N:xmasNovelNormalize};`, box);
const { S, N } = box.E;
const plain = (o) => JSON.parse(JSON.stringify(o));
const readOf = (sc) => (sc.rows || []).filter((r) => r.id).map((r) => `${sc.id}:${r.id}`);
const early = S.scenes.filter((s) => ['C0', 'C1', 'C2', 'C3', 'C4'].includes(s.chapter) && !s.ending && !s.jumpOnly);
const allClues = [1, 2, 3, 4, 5, 6].map((n) => ({ n: `見本の手がかり ${n}`, d: 'ここに手がかりの説明が入ります(写真に物語の中身を写さないための見本の文)' }));
const at = (id) => { const sc = S.scenes.find((s) => (s.rows || []).some((r) => r.id === id)); return { sc, i: sc.rows.findIndex((r) => r.id === id) }; };
const saveAt = (sc, idx, o = {}) => plain(N({ cur: { scene: sc.id, idx, flags: { f_A1: 1 }, clues: o.clues || [], ans: {}, panel: {} }, read: early.flatMap(readOf), endings: ['END-G', 'END-M1'], endAt: { 'END-G': '2026-12-20T12:00:00.000Z' }, ...o.top }, S));
// 問い(形ごとに1つずつ): 台本から探す
const askOf = (fn) => { for (const sc of S.scenes) { if (sc.jumpOnly) continue; const i = (sc.rows || []).findIndex((r) => r.t === 'q' || r.kind || r.options || r.q ? fn(r) : false); if (i >= 0) return { sc, i }; } return null; };

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const clock = (iso) => `(()=>{const RD=Date,off=RD.parse(${JSON.stringify(iso)})-RD.now();class D extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}D.parse=RD.parse;D.UTC=RD.UTC;window.Date=D})()`;

const a1 = at('A1');
let line = a1.i - 3; while (line > 0 && a1.sc.rows[line].t && a1.sc.rows[line].t !== 'line') line -= 1;
const present = askOf((r) => r.t === 'present' || r.kind === 'present' || r.q === 'present');
const NOVEL = '[data-xmas-novel-host] [data-xmas-novel]';
// 場面: open … 開き方 / act … 開いたあとの操作
const go = (save, page = 'continue') => ({ save, page });
let fileOpen = () => async (p) => { if (!(await p.locator('[data-casebook="file"]').count())) await click('[data-casebook-case]')(p); };
const click = (q) => async (page) => { await page.locator(q).first().click({ timeout: 6000 }); await page.waitForTimeout(500); };
const SCENES = {
  list: { home: true },
  file: { home: true, act: (p) => fileOpen()(p) },
  'file-end': { home: true, act: async (p) => { await fileOpen()(p); await p.locator('[data-casebook="file"] .mh-scroll').evaluate((e) => { e.scrollTop = 1e6; }); } },
  prologue: { home: true, act: async (p) => { await fileOpen()(p); await click('[data-casebook-prologue]')(p); await p.locator('[data-story-opening]').click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(2600); for (let i = 0; i < 14 && !(i >= 5 && (await p.locator('[data-story-banner]').count()) === 0); i++) { await p.locator('[data-story-buttons] button').last().click(); await p.waitForTimeout(900); } } },
  cover: go(saveAt(a1.sc, line), ''),
  read: go(saveAt(a1.sc, line, { clues: allClues })),
  'read-auto': { ...go(saveAt(a1.sc, line, { clues: allClues })), act: async (p) => { await click('[data-xmas-novel-auto]')(p); } },
  ask: go(saveAt(a1.sc, a1.i)),
  'ask-pick': { ...go(saveAt(a1.sc, a1.i)), act: async (p) => { await p.locator('[data-xmas-novel-option]').first().evaluate((e) => e.setAttribute('data-pick', '')); await p.waitForTimeout(400); } },
  menu: { ...go(saveAt(a1.sc, line, { clues: allClues })), act: click('[data-xmas-novel-menu]') },
  // 押せる・押した・選んだ・押せない を並べた板(--css の見た目の確かめ用)
  states: { ...go(saveAt(a1.sc, line)), act: async (p) => { await click('[data-xmas-novel-menu]')(p); await p.evaluate(() => {
    const row = (t, h) => `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 26px;white-space:nowrap;margin:6px 6px 12px 18px">${h}</div>`;
    const lb = ['そのまま', '押したとき', '選んだ・入れた', '押せない'].map((x) => `<small style="font-size:11px;color:#a59c87">${x}</small>`).join('');
    const btn = (a, x) => `<button type="button" class="mh-nv-btn wide mh-nv-serif ${a === 'p' ? 'is-pressed' : ''}" ${a === 'o' ? 'data-on=""' : a === 'd' ? 'disabled' : ''}>${x}</button>`;
    const ch = (a, x) => `<button type="button" class="mh-nv-choice mh-nv-serif ${a === 'p' ? 'is-pressed' : ''}" ${a === 'o' ? 'data-pick=""' : ''} ${a === 'd' ? 'disabled style="visibility:hidden"' : ''}>${x}</button>`;
    const svg = document.querySelector('[data-xmas-novel-auto]').innerHTML, tl = (a) => `<span><button type="button" class="mh-nv-btn tool ${a === 'p' ? 'is-pressed' : ''}" ${a === 'o' ? 'data-on=""' : a === 'd' ? 'disabled style="visibility:hidden"' : ''}>${a === 'o' ? svg.replace(/<i class=""/, '<i class="on"') : svg}</button></span>`;
    document.querySelector('.mh-nv-sheet .mh-nv-panel').innerHTML = row('', lb + ['', 'p', 'o', 'd'].map((a) => btn(a, '分岐図')).join('')) + row('', ['', 'p', 'o', 'd'].map((a) => ch(a, 'あつ')).join('')) + row('', ['', 'p', 'o', 'd'].map(tl).join(''));
  }); } },
  book: { ...go(saveAt(a1.sc, line, { clues: allClues })), act: click('[data-xmas-novel-open-book]') },
  log: { ...go(saveAt(a1.sc, line, { clues: allClues })), act: click('[data-xmas-novel-log]') },
  map: { ...go(saveAt(a1.sc, line, { clues: allClues })), act: click('[data-xmas-novel-open-map]') },
  volume: { ...go(saveAt(a1.sc, line)), act: click('[data-xmas-novel-volume-open]') },
  ends: go(saveAt(a1.sc, line), 'endings'),
  'end-one': { ...go(saveAt(a1.sc, line), 'endings'), act: click('[data-xmas-novel-ending][data-seen]') },
  deaths: go(saveAt(a1.sc, line), 'deaths'),
  floor: go(saveAt(a1.sc, line), 'floor'),
  profile: go(saveAt(a1.sc, line), 'profile'),
  ranking: go(saveAt(a1.sc, line), 'ranking'),
  bookmarks: go(saveAt(a1.sc, line), 'bookmarks'),
  'new-confirm': { ...go(saveAt(a1.sc, line), ''), act: click('[data-xmas-novel-new]') },
};
if (present) { SCENES.present = { ...go(saveAt(present.sc, present.i, { clues: allClues })), act: async (p) => { await p.locator('[data-xmas-novel-present-view="all"]').click({ timeout: 1500 }).catch(() => {}); await p.locator('[data-xmas-novel-present]').first().click({ timeout: 3000 }); await p.evaluate(() => { const q = document.querySelector('[data-xmas-novel-question]'); if (q) q.textContent = '(見本)手がかりを1つ選んで、突きつけよう'; }); await p.waitForTimeout(400); } }; }
if (args.includes('--list')) { console.log(Object.keys(SCENES).join(' ')); process.exit(0); }

(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
  fs.mkdirSync(OUT, { recursive: true });
  const port = await new Promise((r) => server.listen(0, () => r(server.address().port)));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0;
  const names = Object.keys(SCENES).filter((k) => !ONLY.length || ONLY.includes(k));
  // 1つの組 = 1つの画面。起動は組ごとに1回(HOME から開く場面だけ、その都度やり直す)。組は同時に3つまで
  const jobs = SIZES.flatMap((size) => { const nv = names.filter((n) => !SCENES[n].home), hm = names.filter((n) => SCENES[n].home), mid = Math.ceil(nv.length / 2); return [hm, nv.slice(0, mid), nv.slice(mid)].filter((x) => x.length).map((list) => [size, list]); });
  const worker = async ([[w, h], list]) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: SCALE, serviceWorkers: 'block' });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
    await page.addInitScript(clock(ISO));
    await page.addInitScript((save) => {
      if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1');
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣');
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
      put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_xmas_novel_v1', save);
    }, saveAt(a1.sc, line));
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    const boot = async () => {
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 });
      await page.locator('.mh-home-player').waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
      for (let i = 0; i < 8; i++) { const b = page.getByRole('button', { name: /受け取る|^閉じる$|(?:始|はじ)める|^OK$/ }).first(); if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
      if (CSS) await page.evaluate((t) => { const el = document.createElement('style'); el.id = 'mock-css'; el.textContent = t; document.body.appendChild(el); }, CSS);
    };
    let up = false;
    for (const n of list) {
      const s = SCENES[n];
      try {
        if (!up) { await boot(); up = true; }
        if (s.home && !(await page.locator('[data-casebook]').count())) { await page.locator('[data-hr-case],[data-home-casebook]').first().click(); await page.locator('[data-casebook-case]').waitFor({ timeout: 8000 }); await page.waitForTimeout(800); }
        else if (!s.home) {
          await page.evaluate(([sv, pg]) => { localStorage.setItem('mh_xmas_novel_v1', JSON.stringify(sv)); if (xmasNovelHost) { xmasNovelHost.root.unmount(); xmasNovelHost.el.remove(); xmasNovelHost = null; } openXmasNovel({ force: true, playerName: 'テスト', page: pg }); }, [s.save, s.page]);
          await page.locator(NOVEL).waitFor({ state: 'attached', timeout: 8000 }); await page.waitForTimeout(s.page === 'continue' ? 3800 : 1600);
        }
        if (s.act) await s.act(page);
        await page.waitForTimeout(400);
        if (args.includes('--measure')) {
          const m = await page.evaluate(() => {
            const root = document.querySelector('[data-xmas-novel-host]') || document.querySelector('[data-event-story]') || document.querySelector('[data-casebook]'), out = [];
            root.querySelectorAll('button').forEach((b) => {
              const r = b.getBoundingClientRect(); if (!r.width || getComputedStyle(b).visibility === 'hidden') return;
              const name = (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 16), g = document.createRange(); g.selectNodeContents(b);
              const t = [...g.getClientRects()].filter((x) => x.width > 1), right = Math.max(0, ...t.map((x) => x.right)), left = Math.min(1e9, ...t.map((x) => x.left));
              if (r.height < 43.5) out.push(`低い ${name} ${Math.round(r.height)}`);
              if (right > r.right + 1 || left < r.left - 1 || b.scrollWidth > b.clientWidth + 1) out.push(`はみ出し ${name} ${Math.round(right - r.right)}`);
              if (r.right > innerWidth + 1 || r.left < -1) out.push(`画面の外 ${name}`);
            });
            return [...new Set(out)];
          });
          if (m.length) console.log(`  測: ${n} ${w}x${h} ${m.join(' / ')}`);
        }
        await page.screenshot({ path: path.join(OUT, `${n}-${w}x${h}.png`) });
        console.log(`OK: ${n} ${w}x${h}`);
      } catch (e) { bad += 1; console.log(`NG: ${n} ${w}x${h} — ${String(e).split('\n')[0]}`); await page.screenshot({ path: path.join(OUT, `NG-${n}-${w}x${h}.png`) }).catch(() => {}); }
    }
    if (errors.length) { bad += 1; console.log(`NG: エラー ${w}x${h} ${errors[0]}`); }
    await ctx.close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await worker(jobs.shift()); }));
  await browser.close(); server.close();
  process.exit(bad ? 1 : 0);
})();
