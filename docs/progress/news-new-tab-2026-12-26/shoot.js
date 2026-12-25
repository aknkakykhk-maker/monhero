#!/usr/bin/env node
// お知らせの「NEW」のタブ(r1223-864)の写真と動画。通信はにせの Supabase が受け、本番へは送らない。
//   node docs/progress/news-new-tab-2026-12-26/shoot.js <出力のフォルダ> [three,thirty,zero] [390,320,844]     MOVIE=1 で thirty の動画も撮る
// three=NEW が3件(更新・イベント・不具合が1つずつ) / thirty=30件(留める物と開催中のイベントを含む新しい方から) / zero=0件
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..');
const [OUT, KINDS = 'three,thirty,zero', SIZES = '390,320,844'] = process.argv.slice(2);
const playwright = require('playwright');
process.env.SHOT_DSF = process.env.SHOT_DSF || '2';
const { openSession } = require(path.join(ROOT, 'tools/playbot/lib/session'));
const { prepareVeteran } = require(path.join(ROOT, 'tools/playbot/lib/seeds'));
const { SCENES } = require(path.join(ROOT, 'tools/browser/visual-scenes'));
const SIZE = { 390: [390, 844], 320: [320, 568], 844: [844, 390], 568: [568, 320], 360: [360, 640] };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
fs.mkdirSync(OUT, { recursive: true });
async function run(port, kind) {
  const work = path.join(ROOT, 'tools/out/news-new', kind), report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: work, rand: () => 0.4, persona: `news-new-${kind}`, report, viewport: { width: 390, height: 844 } });
  const p = s.page, errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  // NEW の数をそろえる: 一覧を読んだ直後(本体が動き出す前)に、既読の印を作って置く
  await p.addInitScript((k) => { try {
    if (localStorage.getItem('__seed864')) return; localStorage.setItem('__seed864', '1'); localStorage.setItem('__kind864', k);
    localStorage.setItem('mh_changelog_timed_seen_fix_v1', 'true');
    localStorage.setItem('mh_login_bonus', JSON.stringify({ currentDay: 2, lastGrantedPeriod: new Date(Date.now() - 19 * 3600000).toISOString().slice(0, 10), totalLoginDays: 1 }));
  } catch (_) {} }, kind);
  const shot = async (name, n) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${kind}-${name}-${n}.jpg`), type: 'jpeg', quality: 84 }); };
  const size = async (n) => { await p.setViewportSize({ width: SIZE[n][0], height: SIZE[n][1] }); await p.waitForTimeout(350); };
  const go = SCENES.find(x => x.id === 'home-changelog').go, shown = () => p.locator('[data-news-board]').count();
  const open = async () => { for (let i = 0; i < 5 && !(await shown()); i++) { await s.dismissOverlays(6); await go(s).catch(() => {}); await p.waitForTimeout(300); } };
  const close = async () => { await p.locator('.mh-title-dialog--changelog [data-mh-back]').click(); await p.waitForTimeout(400); };
  const seed = () => p.evaluate((k) => {
    const all = changelogReadAll(), pins = changelogPinnedEntries().map(e => e.id), plain = CHANGELOG_ENTRIES.filter(e => !changelogIsMinor(e) && !pins.includes(e.id));
    const pick = k === 'zero' ? [] : k === 'three' ? [plain.find(e => CHANGELOG_TAB_OF_ID.get(e.id) === 'update').id, plain.find(e => CHANGELOG_TAB_OF_ID.get(e.id) === 'issue').id, pins[0] || plain[5].id]
      : [...new Set([...pins, ...plain.filter(e => newsPinned(e, Date.now())).map(e => e.id), ...plain.map(e => e.id)])].slice(0, 30);
    const want = new Set(pick), oldest = CHANGELOG_ENTRIES.filter(e => want.has(e.id)).map(e => CHANGELOG_OUT_AT.get(e.id)).sort()[0] || '9', base = oldest <= all.base ? changelogJstStamp(Date.parse(oldest.replace(' ', 'T') + ':00+09:00') - 60000) : all.base;
    localStorage.setItem('mh_changelog_read_v1', JSON.stringify({ v: 1, base, ids: [...pins, ...CHANGELOG_ENTRIES.filter(e => CHANGELOG_OUT_AT.get(e.id) > base).map(e => e.id)].filter(id => !want.has(id)) })); return pick.length;
  }, kind);
  try {
    await prepareVeteran(s); await s.backHome(); await s.dismissOverlays(10);
    const n = await seed(); await p.reload({ waitUntil: 'load' }); await s.backHome(); await s.dismissOverlays(10); await open();
    console.log(kind, '置いた数', n, '画面', await p.evaluate(() => ({ tab: document.querySelector('[data-news-board]')?.dataset.newsBoard, left: document.querySelector('[data-news-left]')?.dataset.newsLeft })));
    for (const z of SIZES.split(',')) { await size(z); await shot('1open', z); }
    if (kind !== 'zero') {
      const heads = p.locator('[data-news-item] [data-changelog-toggle]');
      for (const z of SIZES.split(',')) {
        await size(z); const i = kind === 'three' ? 0 : 2; await heads.nth(i).scrollIntoViewIfNeeded(); await heads.nth(i).click(); await shot('2detail', z);
        await p.locator('[data-news-next],[data-news-last]').first().scrollIntoViewIfNeeded(); await shot('3next', z); await p.locator('[data-changelog-fold-bottom]').click();
        await p.locator('[data-changelog-list]').evaluate(e => { e.scrollTop = 0; }); await shot('4after', z);
      }
      if (kind === 'three') { for (let i = 0; i < 3; i++) { await heads.nth(i).click(); await p.waitForTimeout(120); } await heads.nth(2).click(); await p.locator('[data-changelog-list]').evaluate(e => { e.scrollTop = 0; }); for (const z of SIZES.split(',')) { await size(z); await shot('5allread', z); } }
      if (kind === 'thirty' && process.env.MOVIE) await movie(p, size, close, open, seed, s);
    }
    console.log(errs.length ? 'NG' : 'OK', kind, errs.slice(0, 2).join(' / ')); if (errs.length) process.exitCode = 1;
  } catch (e) { console.log('NG', kind, String(e.message || e).split('\n')[0]); await p.screenshot({ path: path.join(OUT, `_stop-${kind}.png`) }).catch(() => {}); process.exitCode = 1; }
  await s.close?.().catch?.(() => {}); await s.browser?.close?.().catch?.(() => {});
}
// 押して進む動画(縦390)。押した所に輪を出す
async function movie(p, size, close, open, seed, s) {
  await size(390); await close(); await seed(); await p.reload({ waitUntil: 'load' }); await s.backHome(); await s.dismissOverlays(10);
  await p.addStyleTag({ content: '.__tap{position:fixed;z-index:2147483647;width:44px;height:44px;margin:-22px;border:4px solid #fff;border-radius:50%;box-shadow:0 0 0 2px #000,inset 0 0 0 2px #000;pointer-events:none;transition:opacity .45s;}' });
  await p.evaluate(() => addEventListener('pointerdown', e => { const d = document.createElement('i'); d.className = '__tap'; d.style.left = `${e.clientX}px`; d.style.top = `${e.clientY}px`; document.body.append(d); setTimeout(() => { d.style.opacity = 0; }, 250); setTimeout(() => d.remove(), 750); }, true));
  const dir = path.join(ROOT, 'tools/out/news-new/frames'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await p.context().newCDPSession(p), frames = [];
  cdp.on('Page.screencastFrame', f => { const file = path.join(dir, `${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(file, Buffer.from(f.data, 'base64')); frames.push({ file, at: f.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 780, maxHeight: 1688 });
  const wait = (ms) => p.waitForTimeout(ms), tap = async (sel, i = 0) => { const l = p.locator(sel).nth(i); await l.evaluate(e => { const box = document.querySelector('[data-changelog-list]'), q = e.getBoundingClientRect(), b = box.getBoundingClientRect(); if (box.contains(e) && (q.bottom > b.bottom - 6 || q.top < b.top)) box.scrollTo({ top: box.scrollTop + q.bottom - b.bottom + 60, behavior: 'smooth' }); }); await wait(700); const q = await l.boundingBox(); await p.mouse.click(q.x + q.width / 2, q.y + Math.min(q.height / 2, 40)); };
  await wait(700); await open(); await wait(1500);
  await tap('[data-news-item] [data-changelog-toggle]', 1); await wait(1400);
  for (let i = 0; i < 3; i++) { await tap('[data-news-next]'); await wait(1300); }
  await tap('[data-changelog-fold-bottom]'); await wait(1000); await p.locator('[data-changelog-list]').evaluate(e => e.scrollTo({ top: 0, behavior: 'smooth' })); await wait(1500);
  await p.locator('.mh-changelog-tabs button', { hasText: '更新情報' }).click(); await wait(1200); await p.locator('.mh-changelog-tabs button', { hasText: 'NEW' }).click(); await wait(1300);
  await tap('[data-news-read-all]'); await wait(1200); await tap('[data-news-read-all-yes]'); await wait(1500);
  await close(); await wait(700); await open(); await wait(1500); await cdp.send('Page.stopScreencast'); const end = Date.now() / 1000;
  const list = path.join(dir, 'list.txt'); fs.writeFileSync(list, frames.map((f, i) => `file '${f.file}'\nduration ${Math.max(0.01, (frames[i + 1] ? frames[i + 1].at : Math.max(end, f.at + 0.5)) - f.at).toFixed(3)}`).join('\n') + `\nfile '${frames[frames.length - 1].file}'\n`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-vf', 'fps=30,scale=780:-2,format=yuv420p', '-c:v', 'libx264', '-crf', '27', '-movflags', '+faststart', path.join(OUT, 'movie-390.mp4')]);
}
(async () => {
  const server = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => server.listen(0, r));
  await Promise.all(KINDS.split(',').map(k => run(server.address().port, k)));
  server.close(); process.exit(process.exitCode || 0);
})();
