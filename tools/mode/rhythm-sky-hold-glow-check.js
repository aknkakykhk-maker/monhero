#!/usr/bin/env node
// 空中のスライドを押さえている間、その下の床のレーンが光らないかを、本物の鑑賞の画面で確かめる(2026-12-23)。
//
//   node tools/mode/rhythm-sky-hold-glow-check.js [--root <見る版の置き場>]
//
// 【なぜ要るか】
//   社長 12/23「押したタイミングが下のレーンのタップ判定から出てない？」。レーンの光は指の高さで床か空中かに分かれるので、上がる・下がる坂の下半分では、
//   床の判定ラインから光の柱が出ていた。押さえている帯の所の光は止める決まり(設定 holdTrace)を、空中のスライドでは床の側に掛けていなかった。
// 【見る物】 上がる・下がるスライドが同じ時刻に並ぶ場面(kiss_mystery HELL 98.2秒から)
//   ①ゲームの中の自動の指(鑑賞) ②指を床の高さに置いたまま押さえた時 … どのコマでも、押さえている空中のスライドの所の床のレーンが光らない
//   ③空中のスライドを高い指で押さえている間は、床のレーンの光を止めない(真下の床を別の指で叩いた時に光るように)
'use strict';
const fs = require('fs'), path = require('path');
const HERE = path.resolve(__dirname, '../..'), at = process.argv.indexOf('--root'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : HERE;
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
if (!fs.existsSync(path.join(ROOT, 'monster-hero/data/rhythm-mode.js'))) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
let P; try { P = require('./lib/rhythm-play-session'); require(path.join(HERE, 'tools/node_modules/playwright')); } catch { console.log('SKIP playwright が無いので、演奏画面は見ない'); process.exit(0); }
const FROM = 98200, FRAMES = 145;

async function look(listen) {
  const p = await P.openPlay({ song: 'kiss_mystery', diff: 'HELL', view: '縦', from: FROM, lead: 700, raster: false, step: true, dpr: 1, listen, root: ROOT, settings: { autoEffectDown: false, noteSpeed: 10 } });
  try {
    if (!listen) await p.page.evaluate(() => { window.__botSky = () => 0; });   // 指を床の高さに置いたまま
    await p.page.evaluate(ms => window.__mhStep.start(ms), FROM);
    const got = await p.page.evaluate(async frames => {
      const run = window.__mhTestHooks.__mhPerfRun(), S = typeof RHYTHM_STAGE_CANVAS === 'undefined' ? null : RHYTHM_STAGE_CANVAS; let mask = 0, held = 0, lit = 0, high = 0, highOff = 0; const where = [];
      if (S && S.draw) { const draw = S.draw.bind(S); S.draw = (now, o) => { mask = Number(o && o.traceMask) || 0; return draw(now, o); }; }
      // 光は前のコマの印を読んで描くので、押した直後の1コマだけは光る(約17ミリ秒)。押して0.1秒後から数える
      for (let i = 0; i < frames; i++) {
        await window.__mhStep.frame(1000 / 60); const ms = window.__mhStep.song, nodes = [...document.querySelectorAll('[data-rhythm-sublane-feedback]')];
        const pressed = nodes.reduce((m, el, k) => m | (el._mhGlowWantPressed === true || el._mhGlowWantTouch === true ? 1 << k : 0), 0), off = S && S.on ? mask : nodes.reduce((m, el, k) => m | (el.dataset.rhythmTraceOff === 'true' ? 1 << k : 0), 0);
        for (const n of run.notes) {
          if (!rhythmNoteIsSlide(n) || !rhythmSlideHasSky(n) || n.activePointerId === null || n.done || ms < n.timeMs + 100 || ms > n.slidePoints[n.slidePoints.length - 1].timeMs - 60) continue;
          const c = rhythmSlideExpectedLane(n, ms) * 2 + 1, w = Math.max(1, Number(n.subLaneWidth) || 2), band = nodes.reduce((m, _, k) => m | (k >= Math.round(c - w / 2) - 1 && k <= Math.round(c - w / 2) + w ? 1 << k : 0), 0); held++;
          if (pressed & band & ~off) { lit++; if (where.length < 4) where.push(`${Math.round(ms)}(高さ ${rhythmSlideSkyAt(n, ms).toFixed(2)})`); }
          if (n._trackFinger && rhythmSlideSkyAt(n, ms) > .95 && rhythmSlideSkyAt(n, ms + 120) > .95 && n._trackFinger.y < document.querySelector('[data-rhythm-play-area]').getBoundingClientRect().height * rhythmSkySplitRatio() - 40) { high++; if (off & band) highOff++; }
        }
      }
      return { held, lit, where, high, highOff };
    }, FRAMES);
    return { ...got, errors: p.errors };
  } finally { await p.browser.close(); }
}
(async () => {
  const [listen, low] = await Promise.all([look(true), look(false)]);
  for (const [name, r] of [['鑑賞', listen], ['指を床の高さに置いたまま', low]]) check(`${name}: 空中のスライドを押さえている間、その下の床のレーンが光らない`, r.held >= 60 && r.lit === 0 && !r.errors.length, `押さえている ${r.held}コマのうち、光った ${r.lit}${r.where.length ? `(${r.where.join('・')})` : ''}${r.errors.length ? `・エラー ${r.errors[0]}` : ''}`);
  check('鑑賞: 空中の高さで押さえている間は、床のレーンの光を止めない(別の指が真下を叩けば光る)', listen.high >= 10 && listen.highOff === 0, `${listen.high}コマ・止めていた ${listen.highOff}`);
  console.log(failed ? `✗ ${failed}件` : '✓ 空中のスライドを押さえても、床のレーンは光らない: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });
