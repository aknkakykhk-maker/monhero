// bq-start-hide.js: 番の演奏を始める途中で画面を隠して戻す。写しの tools/mode/ に置いて回す。--cases [[時計を止めるか,押してから隠すまでms,隠す長さms],…]
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, begin, fresh, until, HANDS, ATK, DEF, argOf }) => {
  await ev(() => {
    const P = BaseAudioContext.prototype, clock = Object.getOwnPropertyDescriptor(P, 'currentTime'), T = window.__clk = { held: new Map(), dead: false }; const all = new Set();
    Object.defineProperty(P, 'currentTime', { configurable: true, get() { const t = clock.get.call(this); if (this instanceof OfflineAudioContext) return t; if (!all.has(this)) { all.add(this); if (T.dead) T.held.set(this, t); } return T.held.has(this) ? T.held.get(this) : t; } });
    T.freeze = (dead) => { T.dead = !!dead; for (const c of all) T.held.set(c, clock.get.call(c)); }; T.thaw = () => { T.dead = false; T.held.clear(); };
    window.__runs = []; const push = MH_SCREEN_TRAIL.push; MH_SCREEN_TRAIL.push = function (a, b) { if (a === 'play' && String(b).startsWith('start:')) window.__runs.push(Math.round(performance.now())); return push.apply(this, arguments); };
  });
  const ready = async (who) => { await fresh(); await until(who); await ev(async () => { for (let i = 0; i < 100 && !(BEAT_QUEST_DRAW.next && BEAT_QUEST_DRAW.next.state === 'ok'); i++) await new Promise((r) => setTimeout(r, 100)); }); await page.waitForTimeout(400); };
  const songMs = () => ev(() => (window.__mhTestHooks.rhythmSongMs ? window.__mhTestHooks.rhythmSongMs() : null));
  const watch = async (ms) => { let a = null; const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !!document.querySelector('[data-bq-audio-error]'))) return ['窓', Date.now() - t0]; const z = await songMs(); if (z !== null) { if (a === null) a = z; else if (z > a + 600) return ['始まる', Date.now() - t0]; } await page.waitForTimeout(100); } return ['止まったまま', ms]; };
  const zero = () => ev(() => { window.__runs = []; return Audio_.outletMade(); });
  const end = async (m) => { await page.waitForTimeout(4000); return ev((m) => [window.__runs.length, Audio_.outletMade() - m], m); };
  const finish = async () => { await ev(HANDS, [0, await ev(() => JSON.parse(JSON.stringify(window.__mhTestHooks.rhythmNotes())))]); await wait('[data-beat-quest-battle]', 60000); };
  let m, r, e; const hide = (on) => ev((on) => { if (on) { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); } else { delete document.visibilityState; delete document.hidden; } document.dispatchEvent(new Event('visibilitychange')); }, on);
  const ui = () => ev(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.trim().slice(0, 14)).filter(Boolean).slice(0, 7));
  const state = async () => { const w = await watch(6000); return w[0]; };
  for (const [frozen, at, gap] of JSON.parse(argOf('--cases', '[[false,0,1500],[false,120,1500],[true,0,1500],[true,250,1500],[true,500,1500],[true,900,1500],[true,250,100]]'))) {
    await ready('ally'); m = await zero(); if (frozen) await ev(() => window.__clk.freeze(false));
    await click(ATK); await page.waitForTimeout(at); await hide(true); await page.waitForTimeout(gap); await hide(false); await page.waitForTimeout(400);
    const a = await ui(); r = await state(); e = await ev((m) => [window.__runs.length, Audio_.outletMade() - m], m); await ev(() => window.__clk.thaw());
    // 出ている物を押して先へ進めるか: 再開 → 進む / やり直す → 進む / 始まっている
    let act = 'そのまま', z = r; if (r !== '始まる') { act = await ev(() => { const x = document.querySelector('[data-bq-audio-retry]'); if (x) { x.click(); return 'やり直す'; } const b = [...document.querySelectorAll('button')].find((b) => b.getClientRects().length && b.innerText.trim() === '再開'); if (b) { b.click(); return '再開'; } return '押す物が無い'; }); await page.waitForTimeout(300); z = (await watch(15000))[0]; }
    console.log(JSON.stringify({ 時計停止: frozen, 隠す: at, 間: gap, 戻った後: r, 始めた回数と出口: e, 押した物: act, その後: z, 出ていた物: a })); must(e[0] <= 2 && z === '始まる', '先へ進める'); if (z !== '始まる') return; await finish();
  }
});
