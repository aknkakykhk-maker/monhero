// bq-tap-mix.js: 番の演奏を始める途中・演奏中・終わった後に、画面を続けて触った時、音の出口の直し(#11192・#11197・#11200)が二重に働かないかを数える。
//   写しの tools/mode/ に置いて node で回し、終わったら消す。--cases plain,frozen,dead,mid,load,ios で分けて並べられる
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, begin, fresh, until, HANDS, ATK, DEF, argOf }) => {
  const CASES = argOf('--cases', 'plain,frozen,dead,mid,load').split(',');
  await ev(() => {
    const P = BaseAudioContext.prototype, clock = Object.getOwnPropertyDescriptor(P, 'currentTime'), T = window.__clk = { held: new Map(), dead: false, tone: 0 }; const all = new Set();
    Object.defineProperty(P, 'currentTime', { configurable: true, get() { const t = clock.get.call(this); if (this instanceof OfflineAudioContext) return t; if (!all.has(this)) { all.add(this); if (T.dead) T.held.set(this, t); } return T.held.has(this) ? T.held.get(this) : t; } });
    T.freeze = (dead) => { T.dead = !!dead; for (const c of all) T.held.set(c, clock.get.call(c)); }; T.thaw = () => { T.dead = false; T.held.clear(); };
    T.live = () => [...all].filter((c) => c.state !== 'closed').length;
    window.__runs = []; const push = MH_SCREEN_TRAIL.push; MH_SCREEN_TRAIL.push = function (a, b) { if (a === 'play' && String(b).startsWith('start:')) window.__runs.push(Math.round(performance.now())); return push.apply(this, arguments); };
    // 触る手: ゲームの部品には当てず、書類そのものへ合図だけを送る
    window.__tap = (every) => { clearInterval(window.__tapT); if (!every) return; const f = () => { for (const t of ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'click']) document.documentElement.dispatchEvent(new Event(t, { bubbles: true })); }; f(); window.__tapT = setInterval(f, every); };
  });
  const ready = async (who) => { await fresh(); await until(who); await ev(async () => { for (let i = 0; i < 100 && !(BEAT_QUEST_DRAW.next && BEAT_QUEST_DRAW.next.state === 'ok'); i++) await new Promise((r) => setTimeout(r, 100)); }); await page.waitForTimeout(300); };
  const songMs = () => ev(() => (window.__mhTestHooks.rhythmSongMs ? window.__mhTestHooks.rhythmSongMs() : null));
  const watch = async (ms) => { let a = null; const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !!document.querySelector('[data-bq-audio-error]'))) return ['窓', Date.now() - t0]; const z = await songMs(); if (z !== null) { if (a === null) a = z; else if (z > a + 600) return ['始まる', Date.now() - t0]; } await page.waitForTimeout(100); } return ['止まったまま', ms]; };
  const zero = () => ev(() => { window.__runs = []; return Audio_.outletMade(); }), count = (m) => ev((m) => [window.__runs.length, Audio_.outletMade() - m, window.__clk.live()], m);
  const finish = async () => { await ev(HANDS, [0, await ev(() => JSON.parse(JSON.stringify(window.__mhTestHooks.rhythmNotes())))]); await wait('[data-beat-quest-battle]', 60000); };
  const tap = (n) => ev((n) => window.__tap(n), n); let m, r, e;
  const line = (name, ...x) => console.log(name, JSON.stringify(x));
  if (CASES.includes('plain')) for (const every of [150, 700]) { await ready('ally'); m = await zero(); await tap(every); await begin(ATK, '始める'); r = await watch(15000); await page.waitForTimeout(1500); e = await count(m); await tap(0); line(`元気・${every}msごとに触る`, r, e); must(r[0] === '始まる' && e[0] === 1 && e[1] === 0, '元気な時は、触り続けても作り直さない・1回で始まる'); await finish(); }
  if (CASES.includes('frozen')) for (const every of [150, 700]) { await ready('ally'); m = await zero(); await ev(() => window.__clk.freeze(false)); await tap(every); await begin(ATK, '始める'); r = await watch(20000); await page.waitForTimeout(1500); e = await count(m); await tap(0); await ev(() => window.__clk.thaw()); line(`時計が停止・${every}msごとに触る`, r, e); must(r[0] === '始まる' && e[0] <= 2 && e[1] <= 2, '触り続けても、始まる・始めた回数は2回まで'); if (r[0] !== '始まる') return; await finish(); }
  if (CASES.includes('dead')) { await ready('ally'); m = await zero(); await ev(() => window.__clk.freeze(true)); await tap(400); await begin(ATK, '始める'); r = await watch(20000); await page.waitForTimeout(12000); e = await count(m); line('ずっと停止・400msごとに触る', r, e); must(r[0] === '窓' && e[0] <= 2 && e[1] <= 7, '作り直しは続かない・窓が出る');
    m = await zero(); await ev(() => window.__clk.thaw()); await click('[data-bq-audio-retry]'); await page.waitForTimeout(300); r = await watch(20000); e = await count(m); await tap(0); line('時計が戻ってから、やり直す(触り続けたまま)', r, e); must(r[0] === '始まる', '戻れば始まる'); if (r[0] !== '始まる') return; await finish(); }
  if (CASES.includes('mid')) { await ready('ally'); await begin(ATK, '始める'); r = await watch(15000); m = await zero(); await tap(200); await page.waitForTimeout(1500); await ev(() => window.__clk.freeze(false)); await page.waitForTimeout(2500); e = await count(m); line('演奏の途中で時計が止まる・触る', r, e); must(e[0] === 0 && e[1] === 0, '演奏の間は、出口を替えない'); await ev(() => window.__clk.thaw()); await tap(0); await finish(); await page.waitForTimeout(1500);
    await until('ally'); await page.waitForTimeout(500); m = await zero(); await begin(ATK, '次の番'); r = await watch(15000); e = await count(m); line('次の番', r, e); must(r[0] === '始まる' && e[0] === 1, '次の番もふつうに始まる'); await finish(); }
  if (CASES.includes('load')) for (const frozen of [false, true]) { // 曲を先に読めていない時(読み込みに2.5秒)に、触り続ける
    await ready('ally'); let slow = 2500; const isSong = (u) => u.hostname === 'localhost' && /\.(mp3|m4a)$/i.test(u.pathname), late = async (q) => { await new Promise((z) => setTimeout(z, slow)); await q.fallback().catch(() => {}); }; await page.route(isSong, late);
    await ev(() => { beatQuestSongLeave(); Audio_.dropQuestParts(); }); m = await zero(); if (frozen) await ev(() => window.__clk.freeze(false)); await tap(300); await begin(ATK, '始める'); r = await watch(30000); await page.waitForTimeout(1500); e = await count(m); await tap(0); await ev(() => window.__clk.thaw()); line(`曲の読み込み中に触る・時計の停止=${frozen}`, r, e); must(r[0] === '始まる' && e[0] <= 2 && (frozen || e[1] === 0), '読み込みの途中でも、始まる'); slow = 0; if (r[0] !== '始まる') return; await finish(); }
});
