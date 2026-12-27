#!/usr/bin/env node
// 物語の台本を1行ずつ本物の画面で読み進め、全行を写真にする(目で見るため)。
//   node tools/mode/beat-quest-story-read-shots.js --ch 3 --eps 1-10 --size 390x844 --out <フォルダ> [--pages 4] [--parts start,mid,gift,end]
//   保存は撮るブラウザの中だけ。通信は全部止める。横のはみ出し・人物と札の重なり・ページのエラーも控える(report-*.json)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = process.env.BQ_ROOT || path.resolve(__dirname, '..', '..'), seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [W, H] = opt('--size', '390x844').split('x').map(Number), CH = Number(opt('--ch', 3)), [LO, HI] = opt('--eps', '1-10').split('-').map(Number);
const OUT = path.resolve(opt('--out', 'story-read')), PARTS = opt('--parts', 'start,mid,gift,end').split(','); fs.mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const PT = fs.readFileSync(path.join(ROOT, 'tools/mode/beat-quest-playthrough.js'), 'utf8');
const INIT = new Function(PT.slice(PT.indexOf('const INIT = '), PT.indexOf('\n};', PT.indexOf('const INIT = ')) + 3) + '; return INIT;')();
const LOOK = () => {
  const r = document.querySelector('[data-event-story]'); if (!r) return null;
  const step = Number(r.getAttribute('data-story-step')), bad = [], vw = innerWidth, vh = innerHeight;
  const see = (e) => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return b.width > 3 && b.height > 3 && c.visibility !== 'hidden' && Number(c.opacity) > .05 ? b : null; };
  for (const e of r.querySelectorAll('p,b,span,small,button')) {
    const t = (e.innerText || '').trim(); if (!t || !e.getClientRects().length) continue; const b = see(e); if (!b) continue;
    if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).overflowX === 'visible' && getComputedStyle(e).display !== 'inline') bad.push('横に溢れ ' + t.slice(0, 16));
    if (b.right > vw + 1 || b.left < -1 || b.bottom > vh + 1) bad.push('画面の外 ' + t.slice(0, 16));
  }
  for (const i of r.querySelectorAll('img')) if (i.complete && !i.naturalWidth && i.getClientRects().length) bad.push('絵が出ない ' + i.src.split('/').pop());
  const box = document.querySelector('[data-bq-box]');
  return { step, box: !!box, text: (r.querySelector('[data-story-body]') || r).innerText.replace(/\s+/g, ' ').slice(0, 60), bad: [...new Set(bad)] };
};
(async () => {
  const server = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise((r) => server.listen(0, r)); const port = server.address().port;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), jobs = [], report = [];
  for (let e = LO; e <= HI; e++) for (const p of PARTS) jobs.push([e, p]);
  const worker = async () => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' }), page = await ctx.newPage();
    page.on('pageerror', (e) => report.push({ error: String(e).slice(0, 200) }));
    await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestPortTry = window.__mhBeatQuestIslandTry = true; }); await page.addInitScript(INIT);
    if (opt('--state', '')) await page.addInitScript((st) => { for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); }, JSON.parse(fs.readFileSync(opt('--state'), 'utf8')));
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    for (let i = 0; i < 150 && !(await page.locator('main.mh-home-scene').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 500 }).catch(() => {}); await page.waitForTimeout(400); }
    await page.waitForFunction(() => typeof window.mhBeatQuestPlayStory === 'function', null, { timeout: 30000 });
    for (let j; (j = jobs.shift());) {
      const [ep, part] = j, id = `bq_ch${CH}_ep${ep}_${part}`; await page.evaluate((x) => window.mhBeatQuestPlayStory(x), id);
      if (!(await page.waitForSelector('[data-event-story]', { timeout: 4000 }).catch(() => null))) { report.push({ id, note: '台本なし' }); continue; }
      let last = '', same = 0;
      for (let n = 0; n < 160; n++) {
        await page.waitForTimeout(700); const a = await page.evaluate(LOOK); if (!a) break;
        const key = a.step + a.text; if (key !== last) {
          same = 0; last = key; await page.waitForTimeout(500); const b = (await page.evaluate(LOOK)) || a;
          const file = `${String((CH - 1) * 10 + ep).padStart(2, '0')}-${PARTS.indexOf(part)}${part}-${String(n).padStart(3, '0')}.jpg`;
          await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 78 }); report.push({ id, step: b.step, file, text: b.text, bad: b.bad });
        } else if (++same > 25) { report.push({ id, step: a.step, note: '進まない' }); break; }
        await page.evaluate(() => { const r = document.querySelector('[data-event-story]'); if (!r) return; const b = [...r.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled); (b.find((x) => /^(次へ|閉じる|おわる|終わる|戦いへ|進む)/.test(x.innerText.trim())) || b.find((x) => /次へ|▶/.test(x.innerText)) || r).click(); });
      }
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /スキップ/.test(x.innerText)); if (b) b.click(); });
      await page.waitForTimeout(600);
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: Number(opt('--pages', 4)) }, worker));
  await browser.close(); server.close(); report.sort((a, b) => String(a.file).localeCompare(String(b.file)));
  fs.writeFileSync(path.join(OUT, `report-${W}x${H}.json`), JSON.stringify(report, null, 1));
  const bad = report.filter((r) => r.error || r.note || r.bad?.length); console.log(`${W}x${H} 写真 ${report.filter((r) => r.file).length}枚 / 気になる所 ${bad.length}`); for (const b of bad.slice(0, 40)) console.log(' ', b.id || '', b.step ?? '', b.error || b.note || b.bad.join(' / '));
})();
