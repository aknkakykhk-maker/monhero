// 本番で「代わりの曲→選んだ曲へ戻る」を見る。書き込みと数の知らせは全部止める(読むだけ)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  const p = await c.newPage(); const errs = [], stopped = [], song = []; let cut = true; const held = []; const open = () => { cut = false; for (const r of held.splice(0)) r.continue().catch(() => {}); };
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await c.routeWebSocket(/.*/, () => {});
  await c.route('**/*', r => {
    const q = r.request(), u = new URL(q.url()), pages = u.hostname === 'aknkakykhk-maker.github.io', store = u.pathname.startsWith('/storage/v1/object/public/');
    if (!['GET', 'HEAD'].includes(q.method()) || (!pages && !store && /supabase/.test(u.hostname))) { stopped.push(q.method() + ' ' + u.pathname.slice(0, 50)); return r.abort(); }
    if (store) { song.push((cut ? '止めた ' : '通した ') + u.pathname.slice(-24)); if (cut) { held.push(r); return; } }
    return r.continue();
  });
  await p.addInitScript(() => {
    const P = AudioBufferSourceNode.prototype, start = P.start, stop = P.stop, live = new Set(); window.__live = live;
    P.start = function (...a) { if (this.buffer && this.buffer.duration > 5) { live.add(this); this.addEventListener('ended', () => live.delete(this)); } return start.apply(this, a); };
    P.stop = function (...a) { live.delete(this); return stop.apply(this, a); };
    const ramp = AudioParam.prototype.linearRampToValueAtTime; AudioParam.prototype.linearRampToValueAtTime = function (v, x) { if (v === 0 && window.__fadeOn && !window.__fade && this.value < 0.95) window.__fade = { at: performance.now(), param: this, full: this.value }; return ramp.call(this, v, x); };
  });
  await p.goto('https://aknkakykhk-maker.github.io/monhero/monster-hero/', { waitUntil: 'load', timeout: 60000 });
  await p.waitForFunction(() => typeof Audio_ !== 'undefined' && typeof BGM_TRACKS !== 'undefined' && window.__mhAudioDebug, null, { timeout: 60000 });
  for (const s of ['.bd-tap', '.bd-start']) await p.click(s, { timeout: 15000 }).catch(() => console.log('押せず ' + s));
  await p.waitForTimeout(2500);
  const st = () => p.evaluate(() => { const l = window.__mhAudioDebug().playing.map(x => ({ kind: x.kind, standIn: !!x.standIn })); return { l, key: Audio_.currentBgmKey() }; });
  const ids = await p.evaluate(async () => { const s = JSON.stringify(await (await fetch('pages-songs.json')).json()), m = await (await fetch('asset-manifest.json')).json(); return BGM_TRACKS.filter(t => /bgm-/.test(t.src) && !/title|home/.test(t.src) && s.includes(t.src)).map(t => [t.id, ((m.files || {})[t.src] || {}).size || 9e9]).sort((a, b) => a[1] - b[1]).slice(2, 6).map(x => x[0]); });
  const see = () => p.evaluate(() => { const x = window.__mhAudioDebug().playing[0] || {}; return { 曲: x.key || null, 種類: x.kind || null, 待: !!x.holding, 代: !!x.standIn, 頼み: Audio_.currentBgmKey(), 数: window.__live.size }; });
  const until = async (ok, ms) => { const T = Date.now(); let v; do { v = await see(); if (ok(v)) return { ms: Date.now() - T, v }; await p.waitForTimeout(100); } while (Date.now() - T < ms); return { ms: null, v }; };
  const J = JSON.stringify, base = 'original_battle', plays = (id) => (v) => v.曲 === id && !v.待 && !v.代 && v.種類 === 'bgm';
  console.log('build', await p.evaluate(async () => (await (await fetch('version.json', { cache: 'no-store' })).json()).build), '曲', ids.join(' '));
  const start = async (id, opt) => { cut = true; await p.evaluate((k) => { Audio_.setBgmVolume(50); return Audio_.playBGM(k); }, base); await until(plays(base), 15000); await p.evaluate(([k, o]) => { void Audio_.playBGM(k, o || undefined); }, [id, opt]); await p.waitForTimeout(3000); return see(); };
  console.log('① 3秒待たせている間', J(await start(ids[0]))); open(); console.log('① 通したら', J(await until(plays(ids[0]), 15000)));
  const T = Date.now(); console.log('② 3秒待たせている間', J(await start(ids[1]))); console.log('② HOME の曲になるまで(さらに)', J(await until((v) => v.代, 15000))); open(); console.log('② 通したら', J(await until(plays(ids[1]), 15000)));
  console.log('③ 勝ち負けの画面の頼み方(残さない)', J(await start(ids[2], { hold: false }))); open(); console.log('③ 通したら', J(await until(plays(ids[2]), 15000)));
  console.log('画面の誤り', J(errs), '止めた書き込み', stopped.length); await b.close();
})().catch(e => { console.error('NG', e.message.slice(0, 500)); process.exit(1); });
