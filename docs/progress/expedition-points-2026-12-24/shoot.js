// 見本を撮る: node docs/progress/expedition-points-2026-12-24/shoot.js [screens|result]
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..', '..'), what = process.argv[2] || 'screens';
const mock = fs.readFileSync(path.join(__dirname, 'mock.jsx'), 'utf8'), out = (n) => path.join(__dirname, `${n}.jpg`);
const run = (file, code) => { const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(code, file); };
global.__xpOut = out; global.__xpMock = mock;
if (what === 'screens') {
  process.env.PORT = '8931';
  const f = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'); let s = fs.readFileSync(f, 'utf8').replace(/^#!.*\n/, '');
  s = s.slice(0, s.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
  run(f, s + `
  (async () => { const server = await serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { const { page, fatal, closePopups } = await boot(browser, true, { width: 390, height: 844 }, 'Beginner');
    const snap = (n) => page.screenshot({ path: __xpOut(n), type: 'jpeg', quality: 82 }), size = async (l) => { await page.setViewportSize(l ? { width: 844, height: 390 } : { width: 390, height: 844 }); await page.waitForTimeout(1200); };
    await page.evaluate(__xpMock);
    const chip = () => page.evaluate(() => { clearInterval(window.__xpT); const f = () => { const e = document.querySelector('[data-quick-anywhere]'); if (e) e.innerHTML = '<span style="font-size:10px;font-weight:700">遠征</span><span style="font-size:13px;font-weight:900;color:#fde047">12,340</span>'; }; f(); window.__xpT = setInterval(f, 30); });
    await page.waitForSelector('[data-quick-anywhere]', { timeout: 20000 }); await chip();
    for (const l of [0, 1]) { await size(l); await closePopups(); await page.waitForTimeout(500); await snap('1-ホーム-' + (l ? '横' : '縦')); }
    for (const [k, n] of [['get', '4-受け取り-育成'], ['psyche', '5-受け取り-プシュケー'], ['auto', '6-分ける-おまかせ'], ['one', '7-分ける-1体に全部'], ['many', '8-分ける-均等に10体'], ['over', '9-分ける-上限で余り']]) { await page.evaluate((x) => __xp.show(x), k);
      for (const l of [0, 1]) { await size(l); await snap(n + '-' + (l ? '横' : '縦'));
        const over = await page.evaluate(() => [...document.querySelectorAll('.xp *')].filter((e) => e.children.length === 0 && e.textContent.trim() && (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 || e.getBoundingClientRect().right > innerWidth + 1 || (e.getBoundingClientRect().bottom > innerHeight + 1 && !e.closest('.list')))).map((e) => e.textContent.slice(0, 20))); console.log(n, l ? '横' : '縦', 'はみ出し', JSON.stringify(over)); } }
    await page.evaluate(() => __xp.hide()); await size(0);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 20000 }); await closePopups(); await page.evaluate(() => document.querySelector('[data-rhythm-mode-solo]').click());
    await page.waitForSelector('[data-rhythm-demo-start]', { timeout: 30000 }); await page.waitForTimeout(1500); await closePopups();
    console.log('帯', await page.evaluate(() => [...document.querySelectorAll('[data-quick-run-progress-header],[data-quick-run-progress]')].map((e) => e.outerHTML.slice(0, 700)).join('\\n---\\n')));
    await page.evaluate(() => { const f = () => { const w = document.createTreeWalker(document.body, 4); let t; while ((t = w.nextNode())) if (/WAVE \\d+\\/10 ・ \\d+周目/.test(t.data)) t.data = '遠征 12,340ポイント(1,234周ぶん)'; document.querySelectorAll('[data-quick-run-progress-header] span,[data-quick-run-progress] span').forEach((e) => { if (e.children.length === 0 && /周回中|回しています|クイック/.test(e.textContent)) e.textContent = '遠征'; }); }; f(); setInterval(f, 30); });
    for (const l of [0, 1]) { await size(l); await closePopups(); await page.waitForTimeout(500); await snap('2-曲選び-' + (l ? '横' : '縦')); }
    console.log('エラー', fatal);
  } finally { await browser.close(); server.close(); } })().catch((e) => { console.error(e); process.exit(1); });`);
} else {
  const f = path.join(ROOT, 'tools/ui/rhythm-result-landscape-check.js'); let s = fs.readFileSync(f, 'utf8').replace(/^#!.*\n/, '');
  s = s.replace(/const SIZES = .*;/, 'const SIZES = [[390, 844], [844, 390]];').replace('viewport: { width: 390, height: 844 } }', 'viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }')
    .replace("if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${W}x${H}.png` });", `await page.evaluate((land) => { document.getElementById('xp-r')?.remove(); const box = document.querySelector('[data-rhythm-result-scroll]'); const d = document.createElement('div'); d.id = 'xp-r';
      d.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0;padding:8px 12px;border-radius:16px;border:1px solid rgba(253,224,71,.6);background:#1b1a2e;text-align:left"><div><div style="font-size:13px;font-weight:900">遠征ポイント</div><div style="font-size:11px;font-weight:700;color:#cbd5e1">4周ぶん・合計 12,340</div></div><b style="font-size:24px;font-weight:900;color:#fde047">+40</b></div>';
      const a = land ? document.querySelector('[data-player-rank-gain="beat"]') : document.querySelector('[data-rhythm-result-score]'); let p = a; while (!land && p.parentElement !== box && p.parentElement.children.length === 1) p = p.parentElement; p.after(d); d.scrollIntoView({ block: land ? 'nearest' : 'center' }); }, W > H); await page.waitForTimeout(300); await page.screenshot({ path: __xpOut('3-曲リザルト-' + (W > H ? '横' : '縦')), type: 'jpeg', quality: 82 });`);
  run(f, s);
}
