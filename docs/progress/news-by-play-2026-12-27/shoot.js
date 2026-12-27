#!/usr/bin/env node
// お知らせを遊びごとの1枚にまとめた形(r1226-181)の、前と後の写真。通信はにせの Supabase が受け、本番へは送らない。
//   node docs/progress/news-by-play-2026-12-27/shoot.js <出力のフォルダ> <before|after> [many,few,zero] [tate,notch,yoko]
// before は、前の版の生成物を tools/out/news-before に置いておく(monster-hero/ から下を同じ形で)。その中の物を先に返す
// many=12/25 の昼から後を1つも見ていない人 / few=NEW が3件(モンヒロビート2・モンヒロバトル1) / zero=全部読んだ人
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../../..');
const [OUT, SIDE = 'after', KINDS = 'many,few,zero', SIZES = 'tate,notch,yoko'] = process.argv.slice(2);
const playwright = require('playwright');
process.env.SHOT_DSF = process.env.SHOT_DSF || '2';
const { openSession } = require(path.join(ROOT, 'tools/playbot/lib/session'));
const { prepareVeteran } = require(path.join(ROOT, 'tools/playbot/lib/seeds'));
const { SCENES } = require(path.join(ROOT, 'tools/browser/visual-scenes'));
const { setSafeArea } = require(path.join(ROOT, 'tools/browser/stable-shot'));
const SIZE = { tate: [390, 844, {}], notch: [390, 844, { top: 47, bottom: 34 }], yoko: [844, 390, {}], small: [320, 568, {}] };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
fs.mkdirSync(OUT, { recursive: true });
async function run(port, kind) {
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: path.join(ROOT, 'tools/out/news-play', SIDE, kind), rand: () => 0.4, persona: `news-play-${kind}`, report, viewport: { width: 390, height: 844 } });
  const p = s.page, errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(() => { try {
    if (localStorage.getItem('__seed181')) return; localStorage.setItem('__seed181', '1');
    localStorage.setItem('mh_changelog_timed_seen_fix_v1', 'true');
    localStorage.setItem('mh_login_bonus', JSON.stringify({ currentDay: 2, lastGrantedPeriod: new Date(Date.now() - 19 * 3600000).toISOString().slice(0, 10), totalLoginDays: 1 }));
  } catch (_) {} });
  const size = async (n) => { const [width, height, sa] = SIZE[n]; await p.setViewportSize({ width, height }); await setSafeArea(p.context(), p, sa); await p.waitForTimeout(350); };
  const shot = async (name, n) => { await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, `${SIDE}-${kind}-${name}-${n}.jpg`), type: 'jpeg', quality: 84 }); };
  const go = SCENES.find(x => x.id === 'home-changelog').go, shown = () => p.locator('[data-news-board]').count();
  const open = async () => { for (let i = 0; i < 5 && !(await shown()); i++) { await s.dismissOverlays(6); await go(s).catch(() => {}); await p.waitForTimeout(300); } };
  const top = () => p.locator('[data-changelog-list]').evaluate(e => { e.scrollTop = 0; });
  try {
    await prepareVeteran(s); await s.backHome(); await s.dismissOverlays(10);
    const n = await p.evaluate((k) => {
      const all = changelogReadAll(), pins = changelogPinnedEntries().map(e => e.id), plain = CHANGELOG_ENTRIES.filter(e => !changelogIsMinor(e) && !pins.includes(e.id));
      const of = (g, fix) => plain.filter(e => changelogGroupIdOf(e) === g && (e.type === 'fix') === fix).map(e => e.id);
      const want = new Set(k === 'zero' ? [] : k === 'few' ? [plain.find(e => String(e.image || '').includes('song-art')).id, of('rhythm', true)[0], of('battle', false)[0]] : CHANGELOG_ENTRIES.filter(e => CHANGELOG_OUT_AT.get(e.id) > '2026-12-25 12:00').map(e => e.id));
      const base = '2026-12-20 00:00';
      localStorage.setItem('mh_changelog_read_v1', JSON.stringify({ v: 1, base, ids: [...pins, ...CHANGELOG_ENTRIES.filter(e => CHANGELOG_OUT_AT.get(e.id) > base).map(e => e.id)].filter(id => !want.has(id)) }));
      return want.size;
    }, kind);
    await p.reload({ waitUntil: 'load' }); await s.backHome(); await s.dismissOverlays(10);
    const home = await p.locator('[data-changelog-entry-count]').first().getAttribute('data-changelog-entry-count').catch(() => '0');
    if (kind === 'many') for (const z of SIZES.split(',')) { await size(z); await shot('0home', z); }
    await size('tate'); await open();
    console.log(SIDE, kind, '置いた数', n, 'ホームの丸', home, '画面', await p.evaluate(() => ({ tab: document.querySelector('[data-news-board]')?.dataset.newsBoard, badges: [...document.querySelectorAll('.mh-changelog-tabs button')].map(b => b.textContent), cards: document.querySelectorAll('[data-news-item]').length })));
    for (const z of SIZES.split(',')) { await size(z); await top(); await shot('1open', z); }
    if (SIDE === 'after') {
      const card = p.locator(kind === 'zero' ? '[data-news-play]' : '[data-news-play="rhythm"]').first();
      await card.locator('.mhn-playhead').click();
      for (const z of SIZES.split(',')) { await size(z); await top(); await card.evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - 8; }); await shot('2card', z);
        await card.locator('.mhn-act').last().evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().bottom - l.getBoundingClientRect().bottom + 8; }); await shot('3end', z); }
      await size('tate');
      const row = card.locator('[data-news-row] [data-changelog-toggle]').first();
      if (await row.count()) { await row.click(); await shot('4detail', 'tate'); await card.locator('[data-changelog-fold-bottom]').first().click(); }
      if (kind !== 'zero') { // 中の題を3つだけ押した所(大きい知らせ・更新・直した所を1つずつ)
        const press = async (l) => { await l.click(); await p.waitForTimeout(150); await card.locator('[data-changelog-fold-bottom]').first().click(); await p.waitForTimeout(150); };
        await press(card.locator('[data-news-big] [data-changelog-toggle]').first());
        const fix = card.locator('[data-news-fixes]>button'); if (await fix.count()) { await fix.click(); await press(card.locator('[data-news-fixes] [data-news-row] [data-changelog-toggle]').first()); }
        for (const z of SIZES.split(',')) { await size(z); await top(); await card.evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - 8; }); await shot('8part', z);
          if (await fix.count()) { await fix.evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - l.clientHeight * .4; }); await shot('9partfix', z); } }
        await size('tate'); await card.locator('.mhn-playhead').click(); await top(); await shot('5after', 'tate'); }
    }
    if (kind !== 'zero') { await p.locator('.mh-changelog-tabs button', { hasText: '更新情報' }).click(); for (const z of SIZES.split(',')) { await size(z); await top(); await shot('6update', z); } }
    await size('tate'); await p.locator('.mh-changelog-tabs button', { hasText: '不具合情報' }).click(); await shot('7issue', 'tate');
    console.log(errs.length ? 'NG' : 'OK', kind, errs.slice(0, 2).join(' / ')); if (errs.length) process.exitCode = 1;
  } catch (e) { console.log('NG', kind, String(e.message || e).split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: path.join(OUT, `_stop-${SIDE}-${kind}.png`) }).catch(() => {}); process.exitCode = 1; }
  await s.browser?.close?.().catch?.(() => {});
}
(async () => {
  const over = SIDE === 'before' ? path.join(ROOT, 'tools/out/news-before') : null;
  const server = http.createServer((req, res) => { const rel = decodeURIComponent(req.url.split('?')[0]); let f = over ? path.join(over, rel) : ''; if (!f || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(ROOT, rel); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => server.listen(0, r));
  await Promise.all(KINDS.split(',').map(k => run(server.address().port, k)));
  server.close(); process.exit(process.exitCode || 0);
})();
