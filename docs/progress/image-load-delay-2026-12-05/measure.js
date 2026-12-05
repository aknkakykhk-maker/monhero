// 画面切り替え後の絵の遅れを測る(4G相当に絞った手元配信・iPhone 相当)
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '../../..'); const TMP = require('os').tmpdir();
const { chromium, devices } = require(root + '/tools/node_modules/playwright');
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(root + '/tools/boot/quiet-boot-seed');
const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, finishTalk } = require(root + '/tools/assistant/life-browser-shared');
const RTT = Number(process.env.RTT || 170), BPS = Number(process.env.BPS || 9e6 / 8); // 往復170ms・下り9Mbps
const PORT = 8931;
// 全部の応答で帯域を分け合う(1本の細い回線)
let busyUntil = 0;
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  const buf = fs.readFileSync(file);
  const now = Date.now(); const start = Math.max(now + RTT, busyUntil); const dur = buf.length / BPS * 1000; busyUntil = start + dur;
  setTimeout(() => { res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); res.end(buf); }, start + dur - now);
});
(async () => {
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  await page.addInitScript(() => { window.__mhSupabaseStubbed = ['assistant_life_friend']; localStorage.setItem('mh_assistant_life_ui_v2', 'true'); });
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(oneTimeNoticeSeed());
  await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false, bondAll: null });
  const pending = new Map(); const done = [];
  const isImg = (r) => /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(r.url());
  ctx.on('request', r => { if (isImg(r)) pending.set(r, Date.now()); });
  const fin = (r) => { if (pending.has(r)) { const t0 = pending.get(r); pending.delete(r); done.push({ url: r.url().replace(/^.*monster-hero\//, '').replace(/\?.*/, ''), t0, t1: Date.now(), sw: r.serviceWorker ? 1 : 0 }); } };
  ctx.on('requestfinished', fin); ctx.on('requestfailed', fin);
  const sizeOf = (u) => { try { return fs.statSync(path.join(root, 'monster-hero', u)).size; } catch { return 0; } };
  const waitImgs = async (t0) => {
    let quietSince = 0, visMs = -1;
    for (;;) {
      const st = await page.evaluate(() => { const H = innerHeight, W = innerWidth; const im = [...document.images].filter(i => { const r = i.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < H && r.left < W; }); return { n: im.length, notDone: im.filter(i => !i.complete).length }; });
      if (!st.notDone && visMs < 0 && Date.now() - t0 > 150) visMs = Date.now() - t0;
      if (visMs >= 0 && Date.now() - t0 > 20000) return { ms: -1, visMs, n: st.n, timeout: true };
      const pend = [...pending.values()].filter(t => t >= t0 - 50).length;
      if (!st.notDone && !pend) { if (!quietSince) quietSince = Date.now(); if (Date.now() - quietSince > 400) return { ms: quietSince - t0, visMs, n: st.n }; }
      else quietSince = 0;
      if (Date.now() - t0 > 60000) return { ms: -1, visMs, n: st.n, timeout: true };
      await page.waitForTimeout(40);
    }
  };
  const out = [];
  const measure = async (label, go) => {
    const t0 = Date.now(); const k = done.length;
    try { await go(); } catch (e) { out.push({ label, err: String(e.message).split('\n')[0].slice(0, 90) }); return; }
    const r = await waitImgs(t0);
    const got = done.slice(k).filter(d => d.t0 >= t0 - 50);
    const uniq = [...new Map(got.map(d => [d.url, d])).values()];
    const bytes = uniq.reduce((a, d) => a + sizeOf(d.url), 0);
    const slow = uniq.map(d => ({ u: d.url, ms: d.t1 - t0, kb: Math.round(sizeOf(d.url) / 1024) })).sort((a, b) => b.ms - a.ms).slice(0, 5);
    out.push({ label, visMs: r.visMs, ms: r.ms, imgs: r.n, fetched: uniq.length, kb: Math.round(bytes / 1024), slow });
    console.log(JSON.stringify(out[out.length - 1]));
  };
  const click = (s) => page.locator(s).first().click({ timeout: 8000 });
  const esc = async () => { for (let i = 0; i < 3; i++) { await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(150); } };
  const homeBtn = async () => { await esc(); for (let i = 0; i < 4 && !(await page.locator('.mh-home-player:visible').count()); i++) { const b = page.locator('button:visible').filter({ hasText: /^\s*(←\s*)?(戻る|HOME|ホーム|閉じる|家へ戻る)\s*$/ }).first(); if (await b.count()) await b.click({ timeout: 1500 }).catch(() => {}); else await page.locator('[data-assistant-life-close]:visible').first().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(500); } };
  const pass = async (tag) => {
    await measure(`${tag} HOME(起動から)`, async () => { await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await toHome(page); await finishTalk(page); });
    await measure(`${tag} 助手ライフの家`, () => click('[data-home-assistant-life]'));
    await measure(`${tag} 助手ライフの部屋(あつ)`, () => click('[data-assistant-life-room="atsu"]'));
    await homeBtn();
    await measure(`${tag} HOMEへ戻る`, async () => {});
    await measure(`${tag} 更新履歴`, () => click('button[aria-label="更新履歴"]'));
    await homeBtn();
    await measure(`${tag} モンサク`, () => click('[data-home-monhero-success]'));
    await page.screenshot({ path: `${TMP}/${tag}-monsuc.png` });
    await homeBtn();
    await measure(`${tag} M/B管理`, () => click('[data-home-fac="management"]'));
    await page.screenshot({ path: `${TMP}/${tag}-mb.png` });
    await homeBtn();
  };
  await pass('初回');
  await pass('2回目');
  fs.writeFileSync(path.join(TMP, 'imgdelay.json'), JSON.stringify({ out, all: done.map(d => ({ ...d, kb: Math.round(sizeOf(d.url) / 1024) })) }, null, 1));
  await browser.close(); server.close();
})();
