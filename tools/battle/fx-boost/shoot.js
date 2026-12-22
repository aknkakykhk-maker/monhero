#!/usr/bin/env node
// 演出の強化の見本を撮る。1コマずつ時刻を送って撮るので、撮る機械の速さでコマ落ちしない。
//   node tools/battle/fx-boost/shoot.js plans|skills <作業フォルダ> [--fps 30] [--only p2:1]
//   出す物: <作業フォルダ>/<id>/00000.jpg… と <id>.json(長さ・当たる時刻・数字の時刻・音)
'use strict';
const fs = require('fs'), path = require('path');
const { serve, loadPlaywright } = require('../lib/tactics-battle-page');
const { plans, skills, floriel, v3, flow, v4, elems, ten, acts, chk, names, foes, onBoss } = require('./scenes');
const ROOT = path.resolve(__dirname, '../../..');
const [, , mode, out] = process.argv, opt = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const FPS = Number(opt('--fps', 30)), ONLY = opt('--only', null), WORK = Number(opt('--jobs', 4)), DPR = Number(opt('--dpr', 2));
const jobs = (mode === 'foes' ? foes : mode === 'onboss' ? onBoss : mode === 'names' ? names : mode === 'chk' ? chk : mode === 'acts' ? acts : mode === 'ten' ? ten : mode === 'elems' ? elems : mode === 'v4' ? v4 : mode === 'flow' ? flow : mode === 'v3' ? v3 : mode === 'floriel' ? floriel : mode === 'plans' ? plans.flatMap((p) => p.scenes.map((s, i) => ({ id: `${p.id}-${i}`, sc: s }))) : skills.flatMap((s, i) => [{ id: `k${i}-now`, sc: { ...s, v: 'now' } }, { id: `k${i}-after`, sc: { ...s, v: 'after' } }])).filter((j) => !ONLY || ONLY.split(',').some((o) => j.id.startsWith(o)));
const [VW, VH] = opt('--size', '390x844').split('x').map(Number); // 320x568 / 844x390 は、その大きさで写した別の画面を使う
async function openStage(browser, dpr = DPR, clock = true) {
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: dpr });
  const page = await ctx.newPage(); page.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 300)));
  await page.route(/supabase\.co|cdnjs|googleapis/, (r) => r.abort());
  if (clock) await page.clock.install();
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof BattleFxRenewLayer === 'function' && typeof BattleHitFeel === 'function' && typeof ALL_PLAYER_MONSTERS === 'object' && !!document.querySelector('[data-mh-portrait-layout], #root > *'), null, { timeout: 60000 });
  await page.evaluate(([w, h]) => { window.__fbW = w; window.__fbH = h; }, [VW, VH]); await page.addScriptTag({ path: path.join(__dirname, 'fx.js') }); if (clock) await page.evaluate(() => { window.__fxKeep = true; }); await page.addScriptTag({ path: path.join(__dirname, 'gl.js') }); await page.addScriptTag({ path: path.join(__dirname, 'fx2.js') }); await page.addScriptTag({ path: path.join(__dirname, 'acts.js') }); await page.addScriptTag({ path: path.join(__dirname, 'foe.js') }); await page.addScriptTag({ path: path.join(__dirname, 'stage.js') });
  await page.evaluate((d) => window.__stage.init(d), fs.readFileSync(path.join(__dirname, VW === 390 ? 'stage-dom.html' : `stage-dom-${VW}.html`), 'utf8'));
  return page;
}
let PORT = 8995 + (process.pid % 90);
module.exports = { openStage, setPort: (p) => { PORT = p; }, ROOT };
if (require.main === module) (async () => {
  const server = await serve(ROOT, PORT), browser = await loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const queue = [...jobs].sort((a, b) => (b.sc.unique ? 1 : 0) - (a.sc.unique ? 1 : 0));
  await Promise.all(Array.from({ length: Math.min(WORK, queue.length) }, async () => {
    const page = await openStage(browser);
    await page.clock.pauseAt(new Date(Date.now() + 60000));
    for (let j; (j = queue.shift());) {
      const dir = path.join(out, j.id); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      const info = await page.evaluate((s) => window.__stage.open(s), j.sc); await page.clock.runFor(1);
      const sp = j.sc.speed || 1; if (sp !== 1) { info.len = 300 + (info.len - 300) / sp; info.se = info.se.map(([t, x, g]) => [300 + (t - 300) / sp, x, g]); } const n = Math.round(info.len / 1000 * FPS);
      for (let f = 0; f < n; f++) { await page.evaluate((t) => window.__stage.seek(t), f * 1000 / FPS); await page.clock.runFor(Math.round((f + 1) * 1000 / FPS) - Math.round(f * 1000 / FPS)); await page.evaluate(([t, k]) => window.__stage.anim(t < 300 ? t : 300 + (t - 300) * k), [f * 1000 / FPS, sp]); await page.screenshot({ path: path.join(dir, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
      fs.writeFileSync(path.join(out, `${j.id}.json`), JSON.stringify({ ...info, n, skill: j.sc.skill, tag: j.sc.tag })); console.log(j.id, n, info.hit, info.number, Math.round(info.next));
    }
  }));
  await browser.close(); server.close();
})();
