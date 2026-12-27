// outlet-more.js <ret,amb,idle,dead>: 音の出口の追加の点検。写しの tools/audio/ に置いて node で回し、終わったら消す(土台は outlet-dead-launch-check.js の写し)
//   ret=裏から戻ってすぐ触る / amb=作り直し中に止めた環境音 / idle=ふつうに20回押す / dead=ずっと動かない端末で30回押す
// 開いた時から音の出口(AudioContext)が死んでいても、触れば曲も効果音も戻るか(2026-12-27 社長の iPhone「開いてから音がずっと出ない。タスキルで直った」)。
//
//   node tools/audio/outlet-dead-launch-check.js      (先に node tools/build.js)
//   MH_CHECK_OVER=<フォルダ> で、そこにあるファイルだけを差し替えて見る(直す前の版の monster-hero/index.html・game/・data/ などを置く)
//
// 【なぜ要るか】iPhone のホーム画面のアプリは、閉じて開き直すと、音の出口が動かないままになることがある。前の自動の直しは押した処理の外で出口を作り直していて、
// iPhone はその出口を鳴らさない。効果音の出口は、そもそも作り直していなかった。ここでは iPhone の決まりをまねる:
//   はじめの出口は死んでいる・指を離した処理の外で作った出口も鳴らない・離した処理の中で作った出口だけが鳴る
//   ① 動いている印なのに時計が止まったまま ② 起こす返事が来ない ③ 取り上げられたまま → どれも、ホームへ着く時には曲も効果音も生きた出口で鳴る・足あとが残る
//   ④ ふつうの端末: 1回も作り直さない・足あとも残さない
//   ⑤ 何をしても動かない端末: 誤りを出さず、押すたびに作り直し続けない。控えの鳴らし方(デバッグの印)は、切なら使わず、入なら曲だけを <audio> で流す
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..'), OVER = process.env.MH_CHECK_OVER ? path.resolve(process.env.MH_CHECK_OVER) : '';
const fileOf = (rel) => [OVER, ROOT].filter(Boolean).map((d) => path.join(d, rel)).find((f, i, all) => fs.existsSync(f) || i === all.length - 1);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
let ng = 0; const ok = (name, cond, more = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!cond) ng++; };
const init = ([form, who, plain]) => {
  if (plain) localStorage.setItem('mh_debug_plain_bgm_v1', '1');
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1']) put(k, true); window.__mhSupabaseStubbed = true;
  const B = BaseAudioContext.prototype, A = AudioContext.prototype, clock = Object.getOwnPropertyDescriptor(B, 'currentTime'), state = Object.getOwnPropertyDescriptor(B, 'state'), resume = A.resume, Orig = window.AudioContext;
  const T = window.__d = { list: [], bad: new Set(), released: false, inGesture: false, starts: [] };
  // 指を離した合図を配っている間だけ true(次の仕事に移ったら false)
  for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, () => { T.released = T.inGesture = true; const ch = new MessageChannel(); ch.port1.onmessage = () => { T.inGesture = false; }; ch.port2.postMessage(0); }, true);
  let first = 0;
  window.AudioContext = function (...a) { const c = new Orig(...a); T.list.push(c); if (who === 'all' || (who === 'dead' && (first++ < 2 || !T.inGesture))) T.bad.add(c); return c; };
  window.AudioContext.prototype = A;
  Object.defineProperty(B, 'currentTime', { configurable: true, get() { return T.bad.has(this) ? 0 : clock.get.call(this); } });
  Object.defineProperty(B, 'state', { configurable: true, get() { const s = state.get.call(this); return T.bad.has(this) && s !== 'closed' ? form : s; } });
  A.resume = function () { return T.bad.has(this) && form !== 'running' ? new Promise(() => {}) : resume.call(this); };
  for (const P of [AudioBufferSourceNode.prototype, OscillatorNode.prototype]) { const o = P.start; P.start = function (...a) { T.starts.push({ bad: T.bad.has(this.context), song: !!this.buffer && this.buffer.duration > 5 }); return o.apply(this, a); }; }
};
const run = async (browser, name, form, who, look, plain = false) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: IPHONE }), sb = createFakeSupabase();
  try {
    await c.route('**/*', async (r) => {
      const u = r.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (/supabase\.co/.test(u)) return sb.handle(r); if (/cdnjs\.cloudflare\.com.*Tone\.js/.test(u)) return r.continue().catch(() => {}); if (!m) return r.abort();
      const rel = decodeURIComponent(m[1].split('?')[0]), f = fileOf(rel);
      return (!rel.includes('..') && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }) : r.fulfill({ status: 404, body: '' })).catch(() => {});
    });
    await c.addInitScript(init, [form, who, plain]); await c.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await p.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 });
    await p.waitForSelector('.bd-tap', { timeout: 60000 }); await p.waitForTimeout(1500); await p.touchscreen.tap(195, 300);
    await p.waitForTimeout(1800); await p.locator('.bd-start').tap({ timeout: 20000 }); await p.waitForSelector('[data-home-fac="rhythm"]', { timeout: 40000 }); await p.waitForTimeout(1500);
    await look(p, name);
    ok(`${name} 画面の誤りが無い`, errors.length === 0, errors[0] || '');
  } catch (e) { ok(`${name} 最後まで確かめられた`, false, String(e).split('\n')[0].slice(0, 200)); } finally { await c.close(); }
};

const HELP = () => { window.__nat = () => { const raw = window.Tone && Tone.getContext().rawContext; return { bgm: window.__mhAudioMainCtx(), se: raw && (raw._nativeAudioContext || raw._nativeContext || raw) }; };
  window.__cnt = () => { const d = window.__mhAudioDiagnose(); return { 曲の作り直し: d.rebuilds, 効果音の作り直し: d.toneRebuilds || 0, 出口: window.__d.list.length, 足あと: JSON.parse(localStorage.getItem('mh_audio_outlet_log_v1') || '[]').length, 曲: (d.playing[0] || {}).src || '', 状態: [window.__nat().bgm?.state, window.__nat().se?.state] }; };
  window.__hide = async (on, susp) => { if (on) { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); if (susp) for (const c of Object.values(window.__nat())) if (c) await AudioContext.prototype.suspend.call(c).catch(() => {}); } else { if (susp === 'auto') for (const c of Object.values(window.__nat())) if (c) await AudioContext.prototype.resume.call(c).catch(() => {}); delete document.visibilityState; delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); } }; };
const tap = (p) => p.touchscreen.tap(195, 20);
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const wants = (process.argv[2] || 'ret,amb,idle').split(','); const jobs = [];
  if (wants.includes('idle')) jobs.push(run(browser, 'ふつうに20回押す', '', 'none', async (p, n) => { await p.evaluate(HELP); for (let i = 0; i < 20; i++) { await tap(p); await p.waitForTimeout([120, 700, 1500, 560][i % 4]); } console.log(n, JSON.stringify(await p.evaluate(() => __cnt()))); }));
  if (wants.includes('ret')) for (const [how, gap, away] of [['auto', 200, 5000], ['auto', 1000, 5000], ['susp', 200, 5000], ['susp', 1000, 5000]]) jobs.push(run(browser, `裏へ${away}ms・戻って${gap}msで押す(${how === 'auto' ? '出口は自分で起きる' : '出口は寝たまま'})`, '', 'none', async (p, n) => {
    await p.evaluate(HELP); await tap(p); await p.waitForTimeout(900); await tap(p); await p.waitForTimeout(150); const a = await p.evaluate(() => __cnt());
    await p.evaluate((h) => __hide(true, h), how); await p.waitForTimeout(away); await p.evaluate((h) => __hide(false, h), how === 'auto' ? 'auto' : ''); await p.waitForTimeout(gap); await tap(p); await p.waitForTimeout(1800); const b = await p.evaluate(() => __cnt()); await tap(p); await p.waitForTimeout(2000); const c = await p.evaluate(() => __cnt());
    console.log(n, '\n  前', JSON.stringify(a), '\n  1回目', JSON.stringify(b), '\n  2回目', JSON.stringify(c)); }));
  if (wants.includes('amb')) jobs.push(run(browser, '環境音を止めた後', '', 'none', async (p, n) => {
    await p.evaluate(HELP); await tap(p); await p.waitForTimeout(800);
    await p.evaluate(() => Audio_.nvAmbient('wind')); await p.waitForTimeout(500); const k0 = await p.evaluate(() => Audio_.novelOutLevels().ambient.kind);
    // 効果音の出口だけ死ぬ。新しい出口は、起こす返事が1.5秒遅れる
    await p.evaluate(() => { const B = BaseAudioContext.prototype, get = Object.getOwnPropertyDescriptor(B, 'currentTime').get, st = Object.getOwnPropertyDescriptor(B, 'state').get, old = new Set(window.__d.list), dead = window.__nat().se, at = get.call(dead), awake = new Set(); window.__awake = awake;
      Object.defineProperty(B, 'currentTime', { configurable: true, get() { return this === dead ? at : get.call(this); } });
      Object.defineProperty(B, 'state', { configurable: true, get() { const v = st.call(this); return !(this instanceof OfflineAudioContext) && !old.has(this) && !awake.has(this) && v === 'running' ? 'suspended' : v; } });
      const r = AudioContext.prototype.resume; AudioContext.prototype.resume = function () { return old.has(this) ? r.call(this) : new Promise((ok) => setTimeout(() => { awake.add(this); r.call(this).then(ok); this.dispatchEvent(new Event('statechange')); }, 1500)); }; });
    await tap(p); await p.waitForTimeout(700); await tap(p); await p.waitForTimeout(300); const mid = await p.evaluate(() => [__cnt(), window.__awake.size]);
    await p.evaluate(() => Audio_.nvAmbient('none')); await p.waitForTimeout(3000); const k1 = await p.evaluate(() => Audio_.novelOutLevels().ambient.kind);
    console.log(n, '始め', k0, '途中', JSON.stringify(mid), '止めて3秒後', k1); ok('止めた環境音がよみがえらない', k1 === 'none', k1); }));
  if (wants.includes('dead')) for (const f of ['running', 'interrupted', 'suspended']) jobs.push(run(browser, `ずっと動かない(${f})で30回押す`, f, 'all', async (p, n) => { await p.evaluate(HELP); const a = await p.evaluate(() => window.__d.list.length); const t = Date.now(); for (let i = 0; i < 30; i++) { await tap(p); await p.waitForTimeout(900); } const b = await p.evaluate(() => window.__d.list.length); console.log(n, `${Math.round((Date.now() - t) / 1000)}秒で新しく作った出口`, b - a, JSON.stringify(await p.evaluate(() => __cnt()))); }));
  for (let i = 0; i < jobs.length; i += 1) await jobs[i]; await browser.close(); process.exit(0);
})();
