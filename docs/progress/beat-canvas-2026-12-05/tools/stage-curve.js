// 押した光の「時間の動き」を、前の描き方(CSS)の実際の濃さと、新しい描き方の式で突き合わせる(2026-12-05)。
// 使い方: node perf-trace.js.txt --song sheriruth --diff HELL --cpu 1 --draw webgl --bot 0 --from 3000 --script stage-curve.js   (印は切のまま)
//   サブレーン5を 700ms 押して離し、毎コマ getComputedStyle の opacity を読む。式(tapLevel・fadeLevel)との差の最大を出す
module.exports = async (page) => {
  const got = await page.evaluate(() => new Promise((done) => {
    const el = document.querySelectorAll('[data-rhythm-sublane-feedback]')[5], rows = []; let t0 = 0, tOff = 0, vOff = 0, phase = 0;
    const read = () => Number(getComputedStyle(el).opacity);
    const loop = () => {
      const t = performance.now();
      if (phase === 0) { el._mhGlowWantPressed = true; el._mhGlowWantOpacity = '1'; rhythmLaneGlowApply(el); t0 = t; phase = 1; }
      else if (phase === 1) { const e = t - t0; rows.push(['on', Math.round(e), read(), RHYTHM_STAGE_CANVAS.tapLevel(e)]); if (e > 700) { vOff = read(); el._mhGlowWantPressed = false; rhythmLaneGlowApply(el); tOff = t; phase = 2; } }
      else { const e = t - tOff; rows.push(['off', Math.round(e), read(), RHYTHM_STAGE_CANVAS.fadeLevel(vOff, e, 320, false)]); if (e > 420) return done(rows); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }));
  let max = 0; for (const r of got) max = Math.max(max, Math.abs(r[2] - r[3]));
  console.log(`  光の濃さの突き合わせ(${got.length}コマ): CSS と式の差の最大 ${max.toFixed(3)}(0〜1)`);
  const pick = got.filter((_, i) => i % Math.ceil(got.length / 16) === 0);
  for (const r of pick) console.log(`    ${r[0].padEnd(3)} ${String(r[1]).padStart(4)}ms  CSS ${r[2].toFixed(3)}  式 ${r[3].toFixed(3)}`);
};
