#!/usr/bin/env node
// お知らせの新しい画面(51-news-board.jsx・印 homeRefreshOn が入の端末だけ)を、本物の画面で確かめて撮る(2026-12-23)。
//   node tools/changelog/news-board-check.js                       確かめるだけ(縦390・縦320・横844・横568 を同時に)
//   node tools/changelog/news-board-check.js --shots <フォルダ> [--old] [--sizes 390,320,844] [--dsf 2]   止め絵も撮る(--old は今の画面)
//   node tools/changelog/news-board-check.js --weight --sizes 390 [--old]   開く重さを測る
// 見ること: ① 前に見た時より新しい物が一番上に全部そろう ② 開いた時に描く数が今の画面より少ない ③ 押すと1つだけ開く
//   ④ 送り切ると全部の項目が出る(消えた物が無い) ⑤ 閉じると今までと同じ形で既読が残る ⑥ 44px・字の切れ・横はみ出し・絵の欠け
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { SCENES } = require('../browser/visual-scenes');
const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const OLD = args.includes('--old'), SHOTS = val('--shots', ''), OUT = path.resolve(SHOTS || path.join(ROOT, 'tools/out/news-board'));
process.env.SHOT_DSF = val('--dsf', '1');
const SIZE = { 390: [390, 844], 320: [320, 568], 844: [844, 390], 568: [568, 320] };
const LAST_SEEN = '2026-12-22 12:00'; // この時刻までのお知らせは見た人、として開く(昔の既読の形で入れて、読み替えも一緒に通す)
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
let bad = 0;
const check = (name, ok, note = '') => { if (!ok) bad += 1; console.log(`${ok ? 'OK' : 'NG'} ${name}${note ? ` … ${note}` : ''}`); };

async function run(tag, port) {
  const [w, h] = SIZE[tag];
  fs.mkdirSync(path.join(OUT, '_bot', tag), { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: path.join(OUT, '_bot', tag), rand: () => 0.4, persona: `news-${tag}`, report, viewport: { width: 390, height: 844 } });
  const p = s.page, errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(([old, seen]) => { try {
    localStorage.setItem('mh_changelog_timed_seen_fix_v1', 'true'); // 昔の一度きりの補正は済んだ人(まっさらだと、時刻で出る項目がまとめて未読へ戻る)
    if (!old) localStorage.setItem('mh_home_refresh_preview_proto', '1');
    if (!localStorage.getItem('__news_seeded')) for (const t of ['update', 'issue']) { localStorage.removeItem(`mh_changelog_seen_ids_${t}`); localStorage.setItem(`mh_changelog_seen_${t}`, JSON.stringify(seen)); localStorage.setItem('__news_seeded', '1'); }
  } catch (_) { /* 中の空の枠では保存が使えない */ } }, [OLD, LAST_SEEN]);
  const shot = async (name) => { if (!SHOTS) return; await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${OLD ? 'old' : 'new'}-${name}-${tag}.png`) }); };
  const measure = async (name) => {
    const r = await p.evaluate(() => {
      const root = document.querySelector('.mh-title-dialog--changelog'), small = [], cut = [];
      root.querySelectorAll('button,a').forEach(b => { const q = b.getBoundingClientRect(); if (q.width && (q.height < 43.5 || q.width < 43.5)) small.push(`${b.innerText.slice(0, 14)} ${Math.round(q.width)}×${Math.round(q.height)}`); });
      root.querySelectorAll('b,small,h3,h4,p,button,em,time').forEach(e => { if (!e.closest('.mh-changelog-tabs') && e.textContent.trim() && e.getClientRects().length && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1) cut.push(e.textContent.slice(0, 20)); });
      root.querySelectorAll('img').forEach(e => { if (e.style.display === 'none' || (e.complete && !e.naturalWidth && e.loading !== 'lazy')) cut.push(`絵が出ない ${e.src.split('/').pop()}`); });
      return { small, cut, wide: root.scrollWidth - root.clientWidth };
    });
    check(`${tag} ${name}: 押す所44px・字が切れない・はみ出さない・絵が出る`, !r.small.length && !r.cut.length && r.wide <= 0, [...r.small, ...r.cut].slice(0, 6).join(' / '));
  };
  const tab = async (label) => { await p.locator('.mh-changelog-tabs button', { hasText: label }).click(); await p.waitForTimeout(400); };
  try {
    await prepareVeteran(s); await s.backHome(); await s.dismissOverlays(10);
    const open = SCENES.find(x => x.id === 'home-changelog').go;
    const shown = () => p.locator('[data-changelog-list]').count();
    for (let i = 0; i < 4 && !(await shown()); i++) { await p.waitForTimeout(500); await s.dismissOverlays(10); await open(s).catch(() => {}); }
    if (!(await shown())) { await p.screenshot({ path: path.join(OUT, `_stop-${tag}.png`) }); check(`${tag} お知らせを開ける`, false); return; }
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700);
    const first = await p.evaluate(() => ({ nodes: document.querySelectorAll('[data-changelog-list] *').length, imgs: document.querySelectorAll('[data-changelog-list] img').length, board: document.querySelectorAll('[data-news-board]').length }));
    console.log(`   ${tag} 開いた時に描く物 ${first.nodes} 個・絵 ${first.imgs} 枚`);
    if (args.includes('--weight')) { // 開く重さ(CPU を4分の1に絞り、5回の真ん中)。前後は --old の有無で比べる
      const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const times = [];
      for (let i = 0; i < 5; i++) {
        await p.locator('.mh-title-dialog--changelog > .mh-dialog-close').click(); await p.waitForTimeout(600);
        times.push(await p.evaluate(async () => { const b = [...document.querySelectorAll('button')].find(e => /^(更新履歴|お知らせ)/.test((e.getAttribute('aria-label') || e.innerText || '').trim())); const t = performance.now(); b.click();
          while (!document.querySelector('[data-changelog-list]')) await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); return performance.now() - t; })); await p.waitForTimeout(500);
      }
      const px = await p.evaluate(() => [...new Map([...document.querySelectorAll('[data-changelog-list] img')].filter(i => i.complete && i.naturalWidth).map(i => [i.currentSrc, i.naturalWidth * i.naturalHeight * 4])).values()].reduce((a, b) => a + b, 0));
      await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize;
      console.log(`重さ ${tag} ${OLD ? '今' : '新'}: 開くまで ${Math.round(times.sort((a, b) => a - b)[2])}ミリ秒・JSのメモリ ${(heap / 1048576).toFixed(1)}MB・絵の展開 ${(px / 1048576).toFixed(1)}MB`); return;
    }
    await shot('1-top');
    if (OLD) {
      check(`${tag} 印が切: 今までの一覧のまま`, first.board === 0 && await p.locator('article[data-changelog-group]').count() > 0);
      await p.locator('[data-changelog-toggle]').first().click(); await shot('2-open'); await p.locator('[data-changelog-toggle]').first().click();
      await tab('イベント'); await shot('3-event'); await tab('不具合情報'); await shot('4-issue'); return;
    }
    const fresh = await p.evaluate((seen) => {
      const pinned = new Set(changelogPinnedEntries().map(e => e.id)), want = changelogEntriesOfTab('update').filter(e => e.date > seen && !pinned.has(e.id)).map(e => e.id).sort();
      const got = [...document.querySelectorAll('[data-news-fresh] [data-news-id]')].map(e => e.dataset.newsId).sort();
      const top = document.querySelector('[data-news-board]').firstElementChild.hasAttribute('data-news-fresh');
      const all = [...document.querySelectorAll('[data-news-id]')].map(e => e.dataset.newsId);
      return { same: want.join() === got.join(), n: got.length, want: want.length, top, twice: all.length - new Set(all).size };
    }, LAST_SEEN);
    check(`${tag} 前に見た時より新しい物が、一番上に全部ある・二重に出ない`, fresh.top && fresh.same && fresh.n > 0 && !fresh.twice, `${fresh.n}/${fresh.want}件`);
    check(`${tag} はじめに描くのは一部だけ`, first.nodes < 1500, `${first.nodes}個`);
    await measure('更新情報');
    const row = p.locator('[data-news-row] [data-changelog-toggle]').first(); await row.scrollIntoViewIfNeeded(); await row.click(); await p.waitForTimeout(200);
    check(`${tag} 1行を押すと説明が開く`, await p.locator('[data-news-row] [data-changelog-detail] p').count() > 0); await shot('2-open'); await measure('説明を開いた所');
    const big = p.locator('[data-news-big] [data-changelog-toggle]').first(); await big.scrollIntoViewIfNeeded(); await big.click(); await p.waitForTimeout(500);
    check(`${tag} 開くのはいつも1つ`, await p.locator('[data-changelog-detail]').count() === 1); await shot('2b-big');
    await p.locator('[data-changelog-fold-bottom]').click(); await p.waitForTimeout(200);
    check(`${tag} たたむと閉じる`, await p.locator('[data-changelog-detail]').count() === 0);
    if (SHOTS) { const day = p.locator('[data-changelog-day="2026-12-19"]'); for (let i = 0; i < 8 && !(await day.count()); i++) { await p.locator('[data-changelog-list]').evaluate(e => { e.scrollTop = 1e6; }); await p.waitForTimeout(150); }
      await day.evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top; }); await shot('5-past'); }
    if (tag === '390') {
      const left = await p.evaluate(async () => {
        const l = document.querySelector('[data-changelog-list]');
        for (let i = 0; i < 400 && !document.querySelector('[data-changelog-end]'); i++) { l.scrollTop = 1e7; await new Promise(r => setTimeout(r, 30)); }
        const got = new Set([...document.querySelectorAll('[data-news-id]')].map(e => e.dataset.newsId)), all = changelogEntriesOfTab('update');
        return { end: !!document.querySelector('[data-changelog-end]'), miss: all.filter(e => !got.has(e.id)).length, all: all.length };
      });
      check(`${tag} 下まで送ると、過去の分も全部出る`, left.end && !left.miss, `${left.all}件・出ない物 ${left.miss}件`);
      await p.locator('[data-changelog-to-top]').click(); await p.waitForFunction(() => document.querySelector('[data-changelog-list]').scrollTop < 50, null, { timeout: 8000 }).catch(() => {});
      check(`${tag} 「上へ」で頭へ戻る`, await p.locator('[data-changelog-list]').evaluate(e => e.scrollTop < 50));
    }
    await tab('イベント'); await shot('3-event'); await measure('イベント');
    await tab('不具合情報'); await shot('4-issue'); await measure('不具合情報');
    check(`${tag} 不具合情報は1行の一覧だけ(大きい札にしない)`, await p.locator('[data-news-big]').count() === 0 && await p.locator('[data-news-row]').count() > 0);
    await p.locator('.mh-title-dialog--changelog > .mh-dialog-close').click(); await p.waitForTimeout(500);
    const saved = await p.evaluate(() => ['update', 'issue'].map(t => { const v = JSON.parse(localStorage.getItem(`mh_changelog_seen_ids_${t}`)); const pinned = new Set(changelogPinnedEntries().map(e => e.id)); return Array.isArray(v) && v.every(x => typeof x === 'string') && changelogEntriesOfTab(t).every(e => pinned.has(e.id) || v.includes(e.id)); }));
    check(`${tag} 閉じると、今までと同じ形で既読が残る`, saved.every(Boolean));
    await open(s); await p.waitForTimeout(500);
    check(`${tag} 開き直すと「新しいお知らせ」は無い`, await p.locator('[data-news-board="update"]').count() === 1 && await p.locator('[data-news-fresh]').count() === 0);
    check(`${tag} JSのエラーが無い`, !errs.length, errs.slice(0, 2).join(' / '));
  } catch (e) { check(`${tag} 最後まで進む`, false, String(e.message || e).split('\n')[0]); await p.screenshot({ path: path.join(OUT, `_stop-${tag}.png`) }).catch(() => {}); } finally { await s.close?.().catch?.(() => {}); await s.browser?.close?.().catch?.(() => {}); }
}
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  await Promise.all(val('--sizes', '390,320,844,568').split(',').map(t => run(t, server.address().port)));
  server.close(); console.log(bad ? `NG ${bad}件` : 'OK 全部通りました'); process.exit(bad ? 1 : 0);
})();
