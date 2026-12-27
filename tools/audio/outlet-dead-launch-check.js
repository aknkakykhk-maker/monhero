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
    // ホームで、何も無い所を2回と、ボタンを1回押す
    for (let i = 0; i < 2; i++) { await p.touchscreen.tap(195, 20); await p.waitForTimeout(1500); }
    const from = await p.evaluate(() => window.__d.starts.length); await p.evaluate(() => { void Audio_.uiTap?.('tap'); }); await p.waitForTimeout(700);
    look(await p.evaluate((n) => {
      const T = window.__d, d = window.__mhAudioDiagnose(), raw = window.Tone && Tone.getContext().rawContext, native = raw && (raw._nativeAudioContext || raw._nativeContext || raw), alive = (x) => !!x && !T.bad.has(x) && x.state === 'running' && x.currentTime > 0.5;
      return { bgm: alive(window.__mhAudioMainCtx()), se: alive(native), tone: !!raw, song: (d.playing[0] || {}).src || '', seStarts: T.starts.slice(n).filter((s) => !s.bad && !s.song).length, rebuilds: d.rebuilds, toneRebuilds: d.toneRebuilds || 0, made: T.list.length, plain: Audio_.plainState?.() || '', log: JSON.parse(localStorage.getItem('mh_audio_outlet_log_v1') || '[]') };
    }, from), name);
    ok(`${name} 画面の誤りが無い`, errors.length === 0, errors[0] || '');
  } catch (e) { ok(`${name} 最後まで確かめられた`, false, String(e).split('\n')[0].slice(0, 200)); } finally { await c.close(); }
};
(async () => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const back = (v, name) => {
    const note = JSON.stringify({ ...v, log: v.log.map((x) => [x.which, x.before, x.after]) });
    if (!v.tone) { ok(`${name} (前提) 効果音の部品が読めている`, false, 'Tone.js を取れていない'); return; }
    ok(`${name} 曲が生きた出口で鳴っている`, v.bgm && !!v.song, note); ok(`${name} 押した音も生きた出口で鳴る`, v.se && v.seStarts > 0, note);
    ok(`${name} 足あとが残り、直ったあとの時計も分かる`, v.log.some((x) => x.which === 'se' && x.after) && v.log.length <= 8);
  };
  await Promise.all([
    run(browser, '① 時計が止まったまま:', 'running', 'dead', back), run(browser, '② 起こす返事が来ない:', 'suspended', 'dead', back), run(browser, '③ 取り上げられたまま:', 'interrupted', 'dead', back),
  ]);
  await Promise.all([
    run(browser, '④ ふつうの端末:', '', 'none', (v, name) => { ok(`${name} 1回も作り直さず、曲も押した音も鳴る`, v.rebuilds === 0 && v.toneRebuilds === 0 && v.made <= 2 && v.bgm && v.se && v.seStarts > 0, JSON.stringify(v)); ok(`${name} 足あとを残さない`, v.log.length === 0); }),
    run(browser, '⑤ 何をしても動かない端末:', 'running', 'all', (v, name) => ok(`${name} 作り直し続けない・控えは使わない`, v.made <= 14 && v.plain === '', `作った出口 ${v.made}・控え ${v.plain || 'なし'}`)),
    run(browser, '⑤ 控えを入れた時:', 'running', 'all', (v, name) => ok(`${name} 曲だけを <audio> で流す`, /^鳴\/(?!0\/)/.test(v.plain), `控え ${v.plain}`), true),
  ]);
  await browser.close(); console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
