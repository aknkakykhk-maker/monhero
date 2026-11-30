// 事件簿を序章から読み進めて、行ごとに「鳴らした音の部品」を記録する(r1130 社長「いびき音みたいのがところどころにはいってる。ちゃんと点検してなおして」)。
//   node tools/novel/xmas-novel-sound-trace.js [手数(既定 120)] [出力(既定 一時置き場の trace.json)]
//   (Tone.js が cdnjs から読めない環境では TONE_JS=<Tone.js のパス> を渡す)
// 記録するもの: 場面・行・その行で鳴らした 環境音の種類(nvAmbient)/ 曲(playBGM・fadeToBGM)/ 合成の効果音(fgSe.*)/
//   素材庫の合成(MH_SE_SYNTH.play)/ 音のファイル(fgPlaySeFile・playSeFile)と、その行の間の口ごとの大きさ(nvMeter)。耳では探さない
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const ROOT = path.resolve(__dirname, '..', '..');
const STEPS = Number(process.argv[2]) || 120;
const OUT = process.argv[3] || path.join(os.tmpdir(), 'xmas-novel-sound-trace.json');
const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
(async () => {
  const PORT = 8971;
  const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
  const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] } : {});
  const rows = [];
  try {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (process.env.TONE_JS && fs.existsSync(process.env.TONE_JS)) await page.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\//, (route) => route.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, path: process.env.TONE_JS }));
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_se_volume', 100); put('mh_bgm_volume', 100); localStorage.removeItem('mh_xmas_novel_volume_v1');
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => {
      const log = (window.__sndLog = []);
      const wrap = (obj, key, tag) => { const f = obj && obj[key]; if (typeof f !== 'function' || f.__w) return; const g = function (...a) { log.push(`${tag}:${key}${a.length && typeof a[0] !== 'object' ? `(${String(a[0]).slice(0, 40)})` : ''}`); return f.apply(this, a); }; g.__w = true; obj[key] = g; };
      ['nvAmbient', 'playBGM', 'fadeToBGM', 'fadeOutBGM', 'stopBGM', 'fgPlaySeFile', 'playSeFile'].forEach((k) => wrap(Audio_, k, 'au'));
      Object.keys(Audio_.fgSe || {}).forEach((k) => wrap(Audio_.fgSe, k, 'fg'));
      Object.keys(Audio_.se || {}).forEach((k) => wrap(Audio_.se, k, 'se'));
      const lib = window.MH_SE_SYNTH; if (lib) { const p = lib.play; lib.play = (id, ...a) => { log.push(`lib:${id}`); return p(id, ...a); }; }
    });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 10000 });
    await page.locator('[data-xmas-novel-new]').click();
    const look = () => page.evaluate(() => {
      const q = (s) => document.querySelector(s); const at = (s, a) => { const e = q(s); return e ? e.getAttribute(a) : null; };
      const root = q('[data-xmas-novel]');
      return { sheet: at('[data-xmas-novel-sheet]', 'data-xmas-novel-sheet'), card: at('[data-xmas-novel-card]', 'data-xmas-novel-card'), end: at('[data-xmas-novel-ending-card]', 'data-xmas-novel-ending-card'),
        scene: root && root.getAttribute('data-scene'), row: root && root.getAttribute('data-row'), text: ((q('.mh-nv-text') || q('.mh-nv-band') || {}).textContent || '').slice(0, 40) };
    });
    const tap = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);
    for (let i = 0; i < STEPS; i += 1) {
      const s = await look();
      if (s.end) break;
      // 行に着いてから 2.4 秒、口ごとの大きさを測りつつ待つ(環境音のときどき鳴る音も拾う)
      const m = await page.evaluate(async () => {
        const out = { se: 0, amb: 0, clock: 0, bgm: 0 }; const t0 = performance.now();
        while (performance.now() - t0 < 2400) { ['se', 'amb', 'clock', 'bgm'].forEach((k) => { const v = Audio_.nvMeter ? Audio_.nvMeter(k) : 0; if (Number.isFinite(v)) out[k] = Math.max(out[k], v); }); await new Promise((r) => setTimeout(r, 40)); }
        const log = window.__sndLog.splice(0); return { out, log };
      });
      rows.push({ i, scene: s.scene, row: s.row, text: s.text, sheet: s.sheet || s.card || '', calls: m.log, peak: Object.fromEntries(Object.entries(m.out).map(([k, v]) => [k, v > 0 ? Math.round(20 * Math.log10(v) * 10) / 10 : null])) });
      if (s.sheet) { await tap('[data-xmas-novel-option]'); await tap('[data-xmas-novel-present]'); await tap('[data-xmas-novel-person]'); await page.waitForTimeout(60); await tap('[data-xmas-novel-decide]'); }
      else if (s.card) await tap('[data-xmas-novel-card]');
      else { await tap('.mh-nv-stage'); await page.waitForTimeout(60); const s2 = await look(); if (s2.row === s.row && s2.scene === s.scene) await tap('.mh-nv-stage'); }
      await page.waitForTimeout(80);
    }
  } finally { await br.close(); server.close(); }
  fs.writeFileSync(OUT, JSON.stringify(rows, null, 1));
  console.log(`${rows.length}行を記録: ${OUT}`);
})();
