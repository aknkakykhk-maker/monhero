#!/usr/bin/env node
// 「お知らせの NEW は、開くまで残す」(r1223-828)の前後の写真。通信はにせの Supabase が受け、本番へは送らない。
//   node docs/progress/news-read-until-open-2026-12-25/shoot.js <版の置き場(monster-hero の親)> <出力のフォルダ> <before|after> [390,320,844]
// two=2週間ぶりの人 / top30=2週間ぶりの人の NEW を、タブごとに新しい30件までにした案(TOP30=<mh_changelog_read_v1 の中身の json>) / first=初めての人
// NEW の数え方: few=いちばん新しい3件より前まで読んだ人 / many=12/19 まで読んだ人 / all=全部開いた人
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '../../..');
const [ROOT, OUT, TAG, SIZES = '390,320,844', KINDS = 'few,many,all'] = process.argv.slice(2);
process.env.SHOT_DSF = '2';
const playwright = require('playwright');
const { openSession } = require(path.join(REPO, 'tools/playbot/lib/session'));
const { prepareVeteran } = require(path.join(REPO, 'tools/playbot/lib/seeds'));
const { SCENES } = require(path.join(REPO, 'tools/browser/visual-scenes'));
const SIZE = { 390: [390, 844], 320: [320, 568], 844: [844, 390] };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
fs.mkdirSync(OUT, { recursive: true });
async function run(port, kind) {
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: path.join(REPO, 'tools/out/news-read', TAG + kind), rand: () => 0.4, persona: `news-${kind}`, report, viewport: { width: 390, height: 844 } });
  const p = s.page;
  await p.addInitScript(([k, top30]) => { try {
    if (localStorage.getItem('__seed828')) return; localStorage.setItem('__seed828', '1');
    localStorage.setItem('mh_changelog_timed_seen_fix_v1', 'true');
    localStorage.setItem('mh_login_bonus', JSON.stringify({ currentDay: 2, lastGrantedPeriod: new Date(Date.now() - (k === 'two' ? 14 * 24 : 19) * 3600000).toISOString().slice(0, 10), totalLoginDays: 1 }));
    for (const t of ['update', 'issue']) { localStorage.removeItem(`mh_changelog_seen_ids_${t}`); localStorage.setItem(`mh_changelog_seen_${t}`, JSON.stringify({ many: '2026-12-19 23:10', two: '2026-12-11 20:41', top30: '2026-12-11 20:41', first: '' }[k] ?? '2099-01-01 00:00')); }
    if (k === 'top30') localStorage.setItem('mh_changelog_read_v1', top30);
  } catch (_) {} }, [kind, kind === 'top30' ? fs.readFileSync(process.env.TOP30, 'utf8') : '']);
  // few: いちばん新しい3件だけを未読にする(前の版・新しい版のどちらの既読でも同じ物が残る)
  if (kind === 'few') await p.route(/\/data\/changelog-list\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: `${fs.readFileSync(path.join(ROOT, 'monster-hero/data/changelog-list.js'), 'utf8')}
;(() => { try { if (localStorage.getItem('__few')) return; localStorage.setItem('__few', '1'); const d = CHANGELOG.filter(e => !e.dev && !e.visibleFrom && !e.minor).map(e => e.date).sort().reverse(); for (const t of ['update', 'issue']) localStorage.setItem('mh_changelog_seen_' + t, JSON.stringify(d[3])); } catch (_) {} })();` }));
  const shot = async (name, size) => { await p.waitForTimeout(450); await p.screenshot({ path: path.join(OUT, `${kind}-${name}-${size}-${TAG}.jpg`), type: 'jpeg', quality: 82 }); };
  const size = async (n) => { await p.setViewportSize({ width: SIZE[n][0], height: SIZE[n][1] }); await p.waitForTimeout(500); };
  const go = SCENES.find(x => x.id === 'home-changelog').go, shown = () => p.locator('[data-news-board]').count();
  const open = async () => { await size(390); for (let i = 0; i < 5 && !(await shown()); i++) { await s.dismissOverlays(6); await go(s).catch(() => {}); await p.waitForTimeout(400); } };
  const close = async () => { await p.locator('.mh-title-dialog--changelog [data-mh-back]').click(); await p.waitForTimeout(500); };
  try {
    await prepareVeteran(s); await s.backHome(); await s.dismissOverlays(10);
    if (kind === 'all') { // 残っているイベントも開いて、全部開いた形にする
      await open(); await p.locator('.mh-changelog-tabs button', { hasText: 'イベント' }).click(); await p.waitForTimeout(400);
      for (const id of await p.evaluate(() => [...document.querySelectorAll('[data-news-id]')].map(e => e.dataset.newsId))) { await p.locator(`[data-news-id="${id}"] [data-changelog-toggle]`).click(); await p.waitForTimeout(120); }
      await close();
    }
    const sizes = SIZES.split(',');
    for (const n of sizes) { await size(n); await shot('1home', n); }
    if (TAG === 'after' && kind === 'many') { // 入口の印の3案(字だけ差しかえて撮る)
      await size(390); const em = p.locator('.mh-hr-header .mh-home-update em'), before = await em.innerText();
      for (const [name, text] of [['badgeA', '99+'], ['badgeB', '9+'], ['badgeC', '']]) { await em.evaluate((e, t) => { e.textContent = t; e.style.cssText = t ? (t.length > 2 ? 'left:auto!important;right:-3px' : '') : 'min-width:0;width:12px;height:12px;padding:0;border-radius:50%;left:34px'; }, text); await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, `${name}-390.jpg`), type: 'jpeg', quality: 88, clip: { x: 0, y: 0, width: 390, height: 230 } }); }
      await em.evaluate((e, t) => { e.textContent = t; e.style.cssText = ''; }, before);
    }
    await open(); for (const n of sizes) { await size(n); await shot('2news', n); }
    if (kind !== 'all') {
      if (TAG === 'after' && kind === 'many') { for (const n of sizes) { await size(n); await p.locator('[data-news-read-all]').click(); await shot('5ask', n); await p.locator('[data-news-read-all-ask] [data-mh-back]').click(); await p.waitForTimeout(200); } }
      await size(390); await close(); await open(); for (const n of sizes) { await size(n); await shot('3reopen', n); }
      await size(390); await close(); await size(390); await shot('4home-after-close', 390);
    }
    console.log('OK', TAG, kind);
  } catch (e) { console.log('NG', TAG, kind, String(e.message || e).split('\n')[0]); await p.screenshot({ path: path.join(OUT, `_stop-${kind}-${TAG}.png`) }).catch(() => {}); process.exitCode = 1; }
  await s.close?.().catch?.(() => {}); await s.browser?.close?.().catch?.(() => {});
}
(async () => {
  const server = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => server.listen(0, r));
  await Promise.all(KINDS.split(',').map(k => run(server.address().port, k)));
  server.close(); process.exit(process.exitCode || 0);
})();
