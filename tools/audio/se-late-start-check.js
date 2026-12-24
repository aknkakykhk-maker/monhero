#!/usr/bin/env node
require('../shared-serve'); // :8899 が無ければ立てる
// 画面の処理が止まって、鳴らす時刻が過ぎた合成音が、エラーを出さないこと(2026-12-23 rankFanfareGrand・カードの検査 card-battle が時々落ちた原因)。
//   ①全部の合成音(Audio_.fgSe)を、音の時計を 0.2〜2.0秒遅らせて鳴らす → エラー0件  ②音を並べる途中で本当に1秒止める → エラー0件
//   ③鳴らした部品は、どれも最後に片付く  ④時刻どおりの時は、1つも飛ばさない
'use strict';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
    put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true);
    window.__mhSupabaseStubbed = true;
  });
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  // 音の部品(Tone)は、手元に同じ版があればそれを渡す(外の通信が無い所でも回る)
  const tone = require('path').join(__dirname, '../node_modules/tone/build/Tone.js');
  if (require('fs').existsSync(tone)) await page.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\//, (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: require('fs').readFileSync(tone) }));
  await page.goto(process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), undefined, { timeout: 90000 });
  const r = await page.evaluate(async () => {
    const wait = (ms) => new Promise((f) => setTimeout(f, ms)), se = Audio_.fgSe, names = Object.keys(se).filter((k) => typeof se[k] === 'function');
    await Audio_.setEnabled(true); await se.tap(); await wait(300);
    const errs = {}, note = (k, e) => { const m = String((e && e.message) || e).slice(0, 60); (errs[k] = errs[k] || []).push(m); };
    let doing = ''; addEventListener('error', (e) => note(`${doing}(あとから)`, e.message)); addEventListener('unhandledrejection', (e) => note(`${doing}(あとから)`, e.reason));
    const C = Tone.getContext(), now = C.now.bind(C), used = new Set(); let asked = 0, rung = 0;
    // 使った部品と、本当に鳴り始めた数を控える
    for (const P of [Object.getPrototypeOf(Tone.Synth.prototype), Tone.NoiseSynth.prototype, Tone.PolySynth.prototype]) {
      const o = P.triggerAttackRelease; P.triggerAttackRelease = function (...a) { used.add(this); if (P !== Tone.PolySynth.prototype) asked++; return o.apply(this, a); };
      const t = P.triggerAttack; P.triggerAttack = function (...a) { if (P !== Tone.PolySynth.prototype && used.has(this)) rung++; return t.apply(this, a); };
    }
    const run = async (label, k) => { doing = `${k} ${label}`; try { await Promise.race([se[k](), wait(1500)]); } catch (e) { note(doing, e); } };
    for (const k of names) { await run('そのまま', k); await wait(6); }
    const plain = { asked, rung, errs: Object.keys(errs).length };
    C.now = () => now() - 1; const shift = +(Tone.now() - now()).toFixed(1); C.now = now;
    // 音の時計が2秒に届く前に「2秒遅れ」を試すと、時刻が負の数になって別のエラーが出る(速い機械だけで落ちていた・2026-12-23)。時計が進むのを待ってから始める
    for (let i = 0; i < 100 && now() < 3; i++) await wait(100);
    for (const late of [0.2, 0.3, 0.5, 0.7, 1, 1.2, 1.5, 2]) for (const k of names) { C.now = () => now() - late; const p = run(`${late}秒遅れ`, k); await p; C.now = now; await wait(4); }
    // 本当に止める: 和音を並べた所で1秒
    const P = Tone.PolySynth.prototype, play = P.triggerAttackRelease; let stops = 0;
    for (const k of ['rankFanfareGrand', 'victory']) { let once = true; P.triggerAttackRelease = function (...a) { const x = play.apply(this, a); if (once) { once = false; stops++; const t = performance.now(); while (performance.now() - t < 1100); } return x; }; await run('途中で1.1秒止まる', k); P.triggerAttackRelease = play; }
    await wait(4500);
    return { names: names.length, shift, plain, stops, errs, used: used.size, left: [...used].filter((s) => !s.disposed).length };
  });
  check('音の時計を遅らせられている(この検査が空振りしていない)', r.shift === -1 && r.names >= 40 && r.stops === 2, JSON.stringify({ shift: r.shift, names: r.names, stops: r.stops }));
  check('時刻どおりの時は、1つも飛ばさない', r.plain.errs === 0 && r.plain.asked > 60 && r.plain.asked === r.plain.rung, JSON.stringify(r.plain));
  check('遅れても、途中で止まっても、エラーが出ない', !Object.keys(r.errs).length, Object.entries(r.errs).slice(0, 12).map(([k, v]) => `${k}: ${v[0]}`).join(' / '));
  check('鳴らした部品は、どれも最後に片付く', r.used > 200 && r.left === 0, `使った ${r.used}・残り ${r.left}`);
  // 今すぐ鳴らす音(now)の大きさ(db)が、鳴り始めから効いているか。Tone の先読みのぶん 0.1秒遅れて効くと、頭だけ元の大きさで出て割れる(2026-12-24)
  const loud = await page.evaluate(async () => {
    const wait = (ms) => new Promise((f) => setTimeout(f, ms)), c = Tone.getContext().rawContext, file = 'audio/se-mb-crit-boom.mp3', out = {};
    Audio_.setSeVolume(100); await wait(300);
    const buf = await c.decodeAudioData(await (await fetch(file)).arrayBuffer()), whole = buf.getChannelData(0).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    const an = c.createAnalyser(); an.fftSize = 32768; Tone.connect(Tone.getDestination(), an);
    for (const [name, now] of [['now', true], ['plain', false]]) {
      let top = 0; const t = performance.now(), a = new Float32Array(32768); await Audio_.fgPlaySeFile(file, { db: -12, now });
      while (performance.now() - t < 1500) { an.getFloatTimeDomainData(a); top = a.reduce((m, x) => Math.max(m, Math.abs(x)), top); await wait(60); }
      out[name] = +(top / whole).toFixed(3); await wait(900);
    }
    return out;
  });
  check('大きさの指定(-12dB = 0.251倍)が、今すぐ鳴らす音の鳴り始めから効いている', [loud.now, loud.plain].every((v) => Math.abs(v - 0.251) < 0.03), JSON.stringify(loud));
  await b.close(); console.log(failed ? `NG: ${failed}件` : 'OK: 全部'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
