#!/usr/bin/env node
// ビートクエスト: 音の出口が止まった iPhone で、番の演奏が始められなかった時に、窓の「この番をやり直す」で本当に戻れるか(2026-12-27・ミハリくん55の気づき)。
//   node tools/mode/beat-quest-outlet-retry-check.js [--size 390x844] [--only 1,2,3,4] [--shots <フォルダ>]      (先に node tools/build.js)
//
// 【なぜ要るか】始められなかった番は、出口を作り直してから用意し直す。作り直しが押した処理の外だけだと、iPhone はその出口を鳴らさないので、何度押しても同じ窓に戻る。
// ここでは iPhone の決まりをまねる: いまの出口は死んでいる・指を離した処理の外で作った出口も鳴らない・離した処理の中で作った出口だけが鳴る(実機は未確認)
//   ① 時計が止まったまま ② 起こす返事が来ない ③ 取り上げられたまま → どれも始まる。窓が出ても、やり直すボタンを1回押せば始まる
//   ④ 何をしても動かない: 続けて押しても窓に戻るだけで固まらない・作り直し続けない(重くなる)・音が返ったら始まる
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, has, fresh, tough, until, shot, ATK, argOf }) => {
  const ONLY = argOf('--only', '1,2,3,4').split(','), ERR = '[data-bq-audio-error],[data-rhythm-audio-wait]', RETRY = '[data-bq-audio-retry],[data-rhythm-audio-retry]'; // 「再生できませんでした」と「届くのを待っている」の窓
  await ev(() => {
    const B = BaseAudioContext.prototype, A = AudioContext.prototype, clock = Object.getOwnPropertyDescriptor(B, 'currentTime'), state = Object.getOwnPropertyDescriptor(B, 'state'), resume = A.resume, Orig = window.AudioContext;
    const T = window.__d = { bad: new Map(), all: false, on: false, form: 'running', made: 0, inGesture: false };
    // 本物の指を離した合図を配っている間だけ true(検査が作った click は数えない)
    for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, (e) => { if (!e.isTrusted) return; T.inGesture = true; const ch = new MessageChannel(); ch.port1.onmessage = () => { T.inGesture = false; }; ch.port2.postMessage(0); }, true);
    window.AudioContext = function (...a) { const c = new Orig(...a); T.made += 1; if (T.on && (T.all || !T.inGesture)) T.bad.set(c, 0); return c; }; window.AudioContext.prototype = A;
    Object.defineProperty(B, 'currentTime', { configurable: true, get() { return T.bad.has(this) ? T.bad.get(this) : clock.get.call(this); } });
    Object.defineProperty(B, 'state', { configurable: true, get() { const s = state.get.call(this); return T.bad.has(this) && s !== 'closed' ? T.form : s; } });
    A.resume = function () { return T.bad.has(this) && T.form !== 'running' ? new Promise(() => {}) : resume.call(this); };
    T.kill = (form, all) => { const c = window.__mhAudioMainCtx(); T.form = form; T.all = all; T.on = true; T.made = 0; if (c) T.bad.set(c, clock.get.call(c)); };
    T.heal = () => { T.on = T.all = false; T.bad.clear(); };
    Object.defineProperty(navigator, 'userAgent', { configurable: true, get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' });
  });
  const opened = (ms = 15000) => wait(ERR, ms).then(() => true, () => false);
  const tap = async (sel) => { const b = await page.locator(sel).first().boundingBox({ timeout: 5000 }); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); }, press = () => tap(RETRY);
  const playing = (ms) => page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 700, null, { timeout: ms }).then(() => true, () => false);
  // 押したあと、始まるか・また窓が出るか
  const after = async () => { await page.waitForFunction((q) => !document.querySelector(q), ERR, { timeout: 3000 }).catch(() => {}); return Promise.race([playing(12000).then((v) => (v ? '始まった' : '何も起きない')), opened(12000).then((v) => (v ? '窓' : new Promise(() => {})))]); };
  const setup = async (form, all) => {
    // 前の回の演奏・窓から戦いへ戻ってから始める
    await ev(() => { window.__d.heal(); }); if (await has(ERR)) await click('[data-bq-audio-exit],[data-rhythm-audio-exit]'); else if (await has('[data-rhythm-pause]')) { await click('[data-rhythm-pause]'); await page.waitForTimeout(400); await click('[data-rhythm-pause-exit]'); }
    await page.waitForFunction(() => !document.querySelector('[data-rhythm-play-area]'), null, { timeout: 10000 }); await fresh(); await tough(); await until('ally'); await wait(ATK, 20000);
    await ev(([f, a]) => window.__d.kill(f, a), [form, all]); await tap(ATK); await wait('[data-rhythm-play-area]', 30000); void (async () => { for (let i = 0; i < 24; i++) { await ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()).catch(() => {}); await page.waitForTimeout(250).catch(() => {}); } })();
    return Promise.race([opened(20000).then((v) => (v ? '窓' : '何も起きない')), playing(20000).then((v) => (v ? '始まった' : new Promise(() => {})))]);
  };
  for (const [n, form] of [['① 時計が止まったまま', 'running'], ['② 起こす返事が来ない', 'suspended'], ['③ 取り上げられたまま', 'interrupted']]) {
    if (!ONLY.includes(String('①②③'.indexOf(n[0]) + 1))) continue;
    // 始まるか、窓が出て1回押せば始まるか。技のボタンを押した時に出口が直る形では、窓は出ない
    const got = [await setup(form, false)]; for (let i = 0; i < 3 && got[got.length - 1] === '窓'; i++) { await page.waitForTimeout(600); await press(); got.push(await after()); }
    must(got[got.length - 1] === '始まった' && got.length <= 2, `${n}: 始まる。窓が出ても、1回押せば始まる(${got.join('→')}・作った出口 ${await ev(() => window.__d.made)})`);
  }
  if (!ONLY.includes('4')) return;
  must(await setup('running', true) === '窓', '④ 何をしても動かない: 窓が出る');
  const before = await ev(() => window.__d.made), got = []; for (let i = 0; i < 8; i++) { await page.waitForTimeout(400); if (!(await has(RETRY))) break; await press(); got.push(await after()); }
  const made = await ev(() => window.__d.made) - before;
  must(got.length === 8 && got.every((x) => x === '窓'), `④ 8回押しても、毎回窓に戻る(${got.join('→')})`); must(made <= 6, `④ 押すたびに作り直し続けない(8回押す間に作った出口 ${made})`); await shot('動かない時');
  await ev(() => window.__d.heal()); await page.waitForTimeout(400); await press(); must(await after() === '始まった', '④ 音が返ったら「この番をやり直す」で始まる');
});
