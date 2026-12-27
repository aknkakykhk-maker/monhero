// bq-start-count.js: 番の演奏を始めた回数と、音の出口を作り直した回数を数える。写しの tools/mode/ に置いて node で回し、終わったら消す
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
  let m, r, e;
  await ready('ally'); m = await zero(); await begin(ATK, '始める'); r = await watch(15000); e = await end(m); console.log('ふつう', r, '始めた回数/出口', e); must(r[0] === '始まる' && e[0] === 1 && e[1] === 0, 'ふつうの時は1回・出口は作らない'); await finish();
  await ready('ally'); m = await zero(); await ev(() => window.__clk.freeze(false)); await begin(ATK, '始める'); r = await watch(20000); e = await end(m); console.log('時計だけ停止', r, e); must(r[0] === '始まる' && e[0] === 2, '自動は1回だけ'); await ev(() => window.__clk.thaw()); await finish();
  await ready('ally'); m = await zero(); await ev(() => window.__clk.freeze(true)); await begin(ATK, '始める'); r = await watch(25000); e = await end(m); console.log('ずっと停止', r, e); must(r[0] === '窓' && e[0] === 2, 'だめなら2回で止まり窓が出る');
  m = await zero(); await click('[data-bq-audio-retry]'); await page.waitForTimeout(300); r = await watch(25000); e = await end(m); console.log('窓から押しても停止', r, e); must(r[0] === '窓' && e[0] <= 2, '押した後も2回までで窓に戻る');
  m = await zero(); await ev(() => window.__clk.thaw()); await click('[data-bq-audio-retry]'); await page.waitForTimeout(300); r = await watch(25000); e = await end(m); console.log('時計が戻ってから', r, e); must(r[0] === '始まる', '戻れば始まる'); await finish();
  // 始める途中で隠す → 戻す
  for (const at of [60, 400]) { await ready('ally'); m = await zero(); await begin(ATK, '始める'); await page.waitForTimeout(at); await ev(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(1500); await ev(() => { delete document.visibilityState; delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); await page.waitForTimeout(300); r = await watch(12000); e = await end(m); const ui = await ev(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.innerText.trim().slice(0, 12)).slice(0, 8)); console.log('途中で隠す', at, r, e, JSON.stringify(ui)); must(e[0] <= 2, '隠しても繰り返さない'); }
});
