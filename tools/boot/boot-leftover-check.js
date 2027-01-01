// 起動の画面が片づいた後に、起動で作った動きが残っていないか(2027-01-02)。
//   画面から外れた要素で、くり返し無限の動きが回り続けると、ゲームを閉じるまで毎コマ画面の計算が走る(熱・電池に効く)。見た目には何も出ないので、数えないと気づけない。
//   扉の円盤石(21-boot-door.jsx。支度が遅い時だけ、ゆっくり回して待つ)がそうなっていた
//
//   node tools/boot/boot-leftover-check.js [--list(HOME に残っている物を名前で全部出す)]
//
//  起動が速い時・絵が遅い時・絵が届かない時・同じ端末で2回目に開いた時・端末が遅い時の、どれでも
//   ① 外れた要素の動きが残っていない ② 扉の写しが残っていない ③ 起動の画面の時計(豆知識)が止まっている
require('./first-tap').byHand();
const { quietBootSeed } = require('./quiet-boot-seed'), path = require('path'), fs = require('fs'), http = require('http'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), LIST = process.argv.includes('--list'); let bad = 0;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const check = (name, ok, detail) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${!ok ? ` — ${JSON.stringify(detail)}` : ''}`); };
// ページの中で、動き・時計・毎コマの呼び出しを控える
const watch = () => {
  const A = window.__left = { anims: [], timers: new Map(), raf: new Map() }, an = Element.prototype.animate, si = window.setInterval, ci = window.clearInterval, ra = window.requestAnimationFrame;
  Element.prototype.animate = function (...x) { const a = an.apply(this, x); A.anims.push(a); return a; };
  window.setInterval = (f, ms, ...r) => { const id = si.call(window, f, ms, ...r); A.timers.set(id, `${ms}ms ${String(f).replace(/\s+/g, ' ').slice(0, 90)}`); return id; }; window.clearInterval = (id) => { A.timers.delete(id); ci.call(window, id); };
  window.requestAnimationFrame = (f) => { const k = String(f).replace(/\s+/g, ' ').slice(0, 90); A.raf.set(k, (A.raf.get(k) || 0) + 1); return ra.call(window, f); };
  window.__leftName = (e) => (e ? `${e.tagName.toLowerCase()}.${String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className).trim().split(/\s+/).join('.')}` : '?');
};
const look = async () => {
  const A = window.__left, name = window.__leftName; A.raf.clear(); await new Promise((ok) => setTimeout(ok, 1000)); const run = (a) => a.playState === 'running' && a.effect, endless = (a) => a.effect.getComputedTiming().endTime === Infinity;
  return { gone: A.anims.filter((a) => run(a) && a.effect.target && !a.effect.target.isConnected).map((a) => `${name(a.effect.target)}${endless(a) ? '(くり返し無限)' : ''}`), door: document.querySelectorAll('.is-door,.bd-rim,[data-boot-door-opening]').length, tip: [...A.timers.values()].filter((t) => /__mhBootTip/.test(t)),
    here: document.getAnimations({ subtree: true }).filter((a) => run(a) && endless(a)).map((a) => `${name(a.effect.target)}${a.effect.pseudoElement || ''}:${a.animationName || 'js'}`), timers: [...A.timers.values()], raf: [...A.raf].filter(([, n]) => n > 20).map(([k, n]) => `${n}回/秒 ${k}`) };
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((ok) => srv.listen(0, ok));
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const boot = async (page) => { await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'commit' }); await page.getByRole('button', { name: '画面をタップ' }).waitFor({ timeout: 120000 }); await page.mouse.click(60, 120); await page.getByRole('button', { name: 'TAP TO START' }).waitFor({ timeout: 10000 }); page.opened = true; await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true }); await page.locator('main.mh-home-scene').waitFor({ timeout: 60000 }); await page.waitForFunction(() => !document.querySelector('[data-boot-door-opening],.bd-rim'), null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(1200); };
  // 途中で失敗した道の検査のため、扉が回り始めた数も数える
  const one = async ([name, { slow = 0, lost = false, cpu = 1, again = false, spun = false }]) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), page = await ctx.newPage(); page.opened = false;
    try {
      await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' })); if (slow || lost) await page.route(/\.(webp|png|jpe?g)(\?|$)/i, async (r) => { if (!page.opened) return r.continue(); if (lost) return r.abort(); await new Promise((ok) => setTimeout(ok, slow)); return r.continue().catch(() => {}); });
      await ctx.addInitScript(quietBootSeed()); await ctx.addInitScript(watch); await ctx.addInitScript(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }; put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true); put('mh_assistant_selected_v1', 'mua'); });
      if (cpu > 1) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: cpu });
      await boot(page); if (again) { page.opened = false; await boot(page); }
      const r = await page.evaluate(look), n = await page.evaluate(() => window.__left.anims.filter((a) => a.effect && a.effect.target && /bd-disc/.test(a.effect.target.className) && a.effect.getComputedTiming().endTime === Infinity).length);
      check(`${name}: 外れた要素の動きが残っていない(扉が待って回った数 ${n})`, !r.gone.length, r.gone); check(`${name}: 扉の写しと豆知識の時計が残っていない`, !r.door && !r.tip.length, { 写し: r.door, 時計: r.tip }); if (spun) check(`${name}: 待っている間の円盤石が、ちゃんと回っている(この検査が見たい形になっている)`, n > 0, n);
      if (LIST) console.log(JSON.stringify({ 画面の中のくり返しの動き: r.here, 時計: r.timers, 毎コマの呼び出し: r.raf }, null, 1));
    } catch (e) { check(`${name}: HOME まで進む`, false, String(e).split('\n')[0]); } finally { await ctx.close(); }
  };
  const Q = [['起動が速い時', {}], ['絵が遅い時', { slow: 1500, spun: true }], ['絵が届かない時', { lost: true }], ['2回目に開いた時', { again: true, slow: 800 }], ['端末が遅い時', { cpu: 6, spun: true }]];
  await Promise.all([0, 1].map(async () => { while (Q.length) await one(Q.shift()); })); await br.close(); srv.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
})();
