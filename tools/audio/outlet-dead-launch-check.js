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
//   ⑤ 何をしても動かない端末(3つの形): 約0.9秒おきに30回押しても、押すたびに作り直し続けない(重くなる)
//   ⑥ 触ってすぐ裏へ行き、5秒後に戻ってすぐ触っても、元気な出口を作り直さない・足あとを残さない
//   ⑦ 効果音の出口を作り直して、起きる返事を待つ間に環境音を止めたら、起きたあとに鳴り出さない
'use strict';
require('../boot/first-tap').byHand(); // 扉の1回目は自分で押す。共通の部品が先に押すと「画面をタップ」がもう無く、60秒待って落ちる(2026-12-28。混んだ台でだけ、部品が先になっていた)
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..'), OVER = process.env.MH_CHECK_OVER ? path.resolve(process.env.MH_CHECK_OVER) : '';
const fileOf = (rel) => [OVER, ROOT].filter(Boolean).map((d) => path.join(d, rel)).find((f, i, all) => fs.existsSync(f) || i === all.length - 1);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
let ng = 0; const ok = (name, cond, more = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!cond) ng++; };
const init = ([form, who]) => {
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
// 画面は1枚ずつ開く。5枚を同時に起こすと、その間ずっと台が詰まり、先に開いた画面の「裏から戻って0.2秒後」などの間合いが崩れる(2026-12-28)。開いた後の操作は、今までどおり同時に進める
let gate = Promise.resolve(); const oneByOne = (f) => { const p = gate.then(f); gate = p.catch(() => {}); return p; };
const run = async (browser, name, form, who, look, more) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: IPHONE }), sb = createFakeSupabase();
  try {
    await c.route('**/*', async (r) => {
      const u = r.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (/supabase\.co/.test(u)) return sb.handle(r); if (/cdnjs\.cloudflare\.com.*Tone\.js/.test(u)) return r.continue().catch(() => {}); if (!m) return r.abort();
      const rel = decodeURIComponent(m[1].split('?')[0]), f = fileOf(rel);
      return (!rel.includes('..') && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }) : r.fulfill({ status: 404, body: '' })).catch(() => {});
    });
    await c.addInitScript(init, [form, who]); await c.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await oneByOne(async () => { await p.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 }); await p.waitForSelector('.bd-tap', { timeout: 60000 }); });
    await p.waitForTimeout(1500); await p.touchscreen.tap(195, 300);
    await p.waitForTimeout(1800); await p.locator('.bd-start').tap({ timeout: 20000 }); await p.waitForSelector('[data-home-fac="rhythm"]', { timeout: 40000 }); await p.waitForTimeout(1500);
    // ホームで、何も無い所を2回と、ボタンを1回押す
    for (let i = 0; i < 2; i++) { await p.touchscreen.tap(195, 20); await p.waitForTimeout(1500); }
    if (more) await more(p);
    const from = await p.evaluate(() => window.__d.starts.length); await p.evaluate(() => { void Audio_.uiTap?.('tap'); }); await p.waitForTimeout(700);
    look(await p.evaluate((n) => {
      const T = window.__d, d = window.__mhAudioDiagnose(), raw = window.Tone && Tone.getContext().rawContext, native = raw && (raw._nativeAudioContext || raw._nativeContext || raw), alive = (x) => !!x && !T.bad.has(x) && x.state === 'running' && x.currentTime > 0.5;
      return { bgm: alive(window.__mhAudioMainCtx()), se: alive(native), tone: !!raw, song: (d.playing[0] || {}).src || '', seStarts: T.starts.slice(n).filter((s) => !s.bad && !s.song).length, rebuilds: d.rebuilds, toneRebuilds: d.toneRebuilds || 0, made: T.list.length, pressed: T.pressed, amb: Audio_.novelOutLevels().ambient.kind, log: JSON.parse(localStorage.getItem('mh_audio_outlet_log_v1') || '[]') };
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
...[['時計が止まったまま', 'running'], ['起こす返事が来ない', 'suspended'], ['取り上げられたまま', 'interrupted']].map(([form, state]) => run(browser, `⑤ 何をしても動かない端末(${form}):`, state, 'all',
      (v, name) => ok(`${name} 30回押しても作り直し続けない`, v.pressed <= 12, `30回押す間に作った出口 ${v.pressed}`),
      async (p) => { const n = await p.evaluate(() => window.__d.list.length); for (let i = 0; i < 30; i++) { await p.touchscreen.tap(195, 20); await p.waitForTimeout(850); } await p.evaluate((from) => { window.__d.pressed = window.__d.list.length - from; }, n); })),
    run(browser, '⑥ 裏から戻ってすぐ触る:', '', 'none', (v, name) => { ok(`${name} 作り直さない・足あとを残さない`, v.rebuilds === 0 && v.toneRebuilds === 0 && v.log.length === 0, JSON.stringify(v)); ok(`${name} 曲も押した音も鳴る`, v.bgm && v.se && v.seStarts > 0); },
      async (p) => {
        const see = (on) => p.evaluate(async (v) => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => !v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'visible' : 'hidden') });
          if (!v) for (const c of window.__d.list) if (c.state === 'running') void c.suspend(); // 隠れている間は、端末が出口を止める
          document.dispatchEvent(new Event('visibilitychange'));
          if (v) setTimeout(() => { for (const c of window.__d.list) if (c.state === 'suspended') void c.resume(); }, 400); // 戻って少しすると、自分で起きる
        }, on);
        for (let i = 0; i < 2; i++) { await p.touchscreen.tap(195, 20); await p.waitForTimeout(150); await see(false); await p.waitForTimeout(5000); await see(true); await p.waitForTimeout(200); await p.touchscreen.tap(195, 20); await p.waitForTimeout(2500); }
      }),
    run(browser, '⑦ 止めた環境音:', 'suspended', 'none', (v, name) => ok(`${name} 作り直したあとに、止めた環境音が鳴り出さない`, v.toneRebuilds > 0 && v.amb === 'none', `作り直し ${v.toneRebuilds}・環境音 ${v.amb}`),
      async (p) => {
        await p.evaluate(async () => { await Audio_.nvAmbient('wind'); }); await p.waitForTimeout(1200);
        // いまの出口を死なせ、新しい出口の「起きた」の返事を1.5秒おくらせる。作り直した直後に環境音を止める
        await p.evaluate(() => { const T = window.__d, P = AudioContext.prototype, r = P.resume; for (const c of T.list) T.bad.add(c); P.resume = function () { return T.bad.has(this) ? new Promise(() => {}) : new Promise((z) => setTimeout(() => r.call(this).then(z), 1500)); }; });
        for (let i = 0; i < 6 && !(await p.evaluate(() => window.__mhAudioDiagnose().toneRebuilds)); i++) { await p.touchscreen.tap(195, 20); await p.waitForTimeout(650); }
        await p.evaluate(() => { void Audio_.nvAmbient('none'); }); await p.waitForTimeout(4000);
      }),
  ]);
  await browser.close(); console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
