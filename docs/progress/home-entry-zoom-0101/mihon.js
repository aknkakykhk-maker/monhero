#!/usr/bin/env node
// HOME の入口へ入り込む動き(69-home-sign-dive.jsx)を、本体のまま1コマずつ止めて撮る。通信は全部止める
//   node mihon.js <出す場所> [--size 390x844] [--only rhythm,battle] [--plan A|B] [--dsf 1] [--land 330] [--webkit]
//   --movie を付けると、5つの入口を続けた動画(普通の速さ・6倍ゆっくり)を <出す場所>/<案>-<tate|yoko>-<futsuu|yukkuri>.mp4 に作る
//   コマの番号 = 押してからの 1/60 秒。land … 次の画面が出る時刻(測った数に合わせる)。その後は、上の絵が薄くなって消える所
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../../..'), { serve, boot, DOORS } = require(path.join(ROOT, 'tools/ui/home-entry-move-lib'));
const args = process.argv.slice(2), val = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const OUT = path.resolve(args[0]), [w, h] = val('--size', '390x844').split('x').map(Number), PLAN = val('--plan', 'A'), DSF = Number(val('--dsf', 1)), LAND = JSON.parse(val('--land', '400')), FRAME = 1000 / 60;
const film = async (browser, port, kind) => {
  const page = await boot(browser, port, { w, h, dsf: DSF }), sel = DOORS[kind][0], dir = path.join(OUT, `${PLAN}-${w}-${kind}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let n = 0; const shot = () => page.screenshot({ path: path.join(dir, `${String(n++).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 92 });
  await page.evaluate(([s, k, plan]) => { homeDivePlan = plan; readyHomeSign(document.querySelector(s)); return new Promise((r) => { const t = setInterval(() => { if (homeDiveArt[k]) { clearInterval(t); r(); } }, 20); }); }, [sel, kind, PLAN]);
  const ok = await page.evaluate(([s, k]) => { homeSignBusy = true; const sign = document.querySelector(s); document.getAnimations().forEach((a) => a.pause()); window.__was = new Set(document.getAnimations()); window.__undo = playHomeSign(sign, k); window.__dive = homeSignDive(sign, k); window.__a = document.getAnimations().filter((a) => !window.__was.has(a)); window.__a.forEach((a) => a.pause()); return !!window.__dive; }, [sel, kind]);
  if (!ok) throw new Error(`${kind}: 入り込む動きが作れない`);
  const land = typeof LAND === 'number' ? LAND : LAND[kind]; let t = 0;
  for (; t < land; t += FRAME) { await page.evaluate((x) => window.__a.forEach((a) => { a.currentTime = Math.min(x, a.effect.getTiming().duration - .1); }), t); await shot(); }
  // 次の画面を本当に開く(動きの道具を外して、すぐ開く道を通す)
  await page.evaluate((s) => { const sign = document.querySelector(s); sign.querySelector('.mh-hr-sign-pair').animate = null; homeSignBusy = false; sign.click(); }, sel);
  await page.waitForFunction((s) => !document.querySelector(s) || !!document.querySelector('.msx'), sel); await page.evaluate(() => { window.__dive.land(); document.getAnimations().forEach((a) => { if (!window.__a.includes(a)) { a.pause(); a.currentTime = 0; } }); });
  await page.waitForTimeout(250);
  const LEAVE = await page.evaluate(() => HOME_DIVE_LEAVE_MS);
  for (let s = 0; s < LEAVE + FRAME * 2; s += FRAME) {
    await page.evaluate(([x, all, leave]) => { window.__a.forEach((a) => { if (a.playState !== 'idle') a.currentTime = Math.min(x + all, a.effect.getTiming().duration - .1); }); document.getAnimations().forEach((a) => { if (!window.__a.includes(a)) { a.pause(); a.currentTime = x; } }); const b = document.querySelector('[data-home-dive]'); if (b) { const u = Math.min(1, Math.max(0, x - 17) / leave); b.style.opacity = String(1 - (1 - (1 - u) * (1 - u))); } }, [s, t, LEAVE]); await shot();
  }
  await page.evaluate(() => { const b = document.querySelector('[data-home-dive]'); if (b) b.remove(); window.__undo(); document.getAnimations().forEach((a) => a.play()); }); await page.waitForTimeout(700); await shot();
  if (page.errors.length) console.log(kind, 'エラー', page.errors[0]); console.log(`${kind} ${w}: ${n}コマ`); await page.context().close();
};
const ORDER = Object.keys(DOORS);
const movie = () => { for (const [name, rate] of [['futsuu', 1], ['yukkuri', 6]]) {
  // 1コマずつ番号を付けて並べ、60コマ/秒でつなぐ(長さの指定でつなぐと、1/60秒のコマが半分落ちる)
  const seq = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dive-')); let n = 0; const put = (p, times) => { for (let k = 0; k < times; k++) fs.symlinkSync(p, path.join(seq, `${String(n++).padStart(5, '0')}.jpg`)); };
  for (const kind of ORDER) { const dir = path.join(OUT, `${PLAN}-${w}-${kind}`), all = fs.readdirSync(dir).sort().map((f) => path.join(dir, f)); all.forEach((p, i) => put(p, i === 0 ? 36 : i === all.length - 1 ? 54 : rate)); }
  require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '60', '-i', path.join(seq, '%05d.jpg'), '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '29', '-movflags', '+faststart', path.join(OUT, `${PLAN}-${w > h ? 'yoko' : 'tate'}-${name}.mp4`)]); fs.rmSync(seq, { recursive: true });
} };
(async () => {
  const { server, port } = await serve(ROOT), browser = await (args.includes('--webkit') ? require('playwright').webkit.launch() : require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })), jobs = val('--only', '') ? val('--only').split(',').filter((k) => DOORS[k]) : Object.keys(DOORS);
  try { await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await film(browser, port, jobs.shift()); })); } finally { await browser.close(); server.close(); }
  if (args.includes('--movie')) movie();
})();
