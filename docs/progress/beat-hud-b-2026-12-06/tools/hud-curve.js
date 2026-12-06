// 判定の字・コンボの数の「時間の動き」を、前の描き方(CSS の実際の値)と板の式(RHYTHM_STAGE_HUD の表)で突き合わせる(2026-12-06 テンポくん・案B)。
// 使い方: node docs/progress/beat-canvas-2026-12-05/tools/perf-trace.js.txt --song sheriruth --diff HELL --cpu 1 --bot 0 --from 3000 \
//   --ls '{"mh_rhythm_stage_canvas_v1":"off"}' --script docs/progress/beat-hud-b-2026-12-06/tools/hud-curve.js
// 一時停止してから、弾みを付け直して毎コマ getComputedStyle の transform・font-size を読み、板の式との差の最大を出す。
//   judge … 判定の字の弾み(mhRhythmJudgmentPop)/ vivid … 判定の演出が入のときの弾み(mhRhythmJudgmentPopVivid・縦のずれも)
//   combo … コンボの弾み(mhRhythmComboPop・段の倍率×)/ size … 判定の字の大きさの切り替え(GOOD 26px → MARVELOUS 30px・.12s ease-out)
module.exports = async (page) => {
  await page.evaluate(() => { const b = document.querySelector('[data-rhythm-pause]'); if (b) b.click(); });
  await page.waitForTimeout(600);
  const run = (kind) => page.evaluate((kind) => new Promise((done) => {
    const area = document.querySelector('[data-rhythm-play-area]');
    // 弾みを止めている設定の印を外す(演出量「標準」は弾ませない。弾む設定の形を読むため)
    ['data-fx-judge-flow', 'data-fx-judge-flow-lw', 'data-fx-combo-bounce', 'data-fx-combo-bounce-lw'].forEach(n => document.querySelectorAll(`[${n}]`).forEach(e => e.removeAttribute(n)));
    if (kind === 'vivid') area.dataset.rhythmJudgmentFx = '1'; else delete area.dataset.rhythmJudgmentFx;
    const hud = RHYTHM_PLAY_WATCH.hud; hud.set({ last: kind === 'size' ? 'GOOD' : 'GREAT', lastPrecise: false, combo: 131 });
    setTimeout(() => {
      const el = kind === 'combo' ? document.querySelector('[data-rhythm-combo]') : document.querySelector('[data-rhythm-judgment-text]');
      const cs0 = getComputedStyle(el);
      const rows = []; let t0 = 0;
      if (kind === 'size') { hud.set({ last: 'MARVELOUS' }); }
      else rhythmRestartAnimations([{ el, attr: kind === 'combo' ? 'rhythmComboPop' : 'rhythmJudgmentPop' }]);
      const cs = getComputedStyle(el), name = String(cs.animationName).replace(/--b$/, ''), ms = rhythmStageCssMs(cs.animationDuration), ease = rhythmStageCssEase(cs.animationTimingFunction);
      const raw = parseFloat(cs.getPropertyValue('--mh-combo-scale')) || 1, keys = RHYTHM_STAGE_POP_KEYS[name], spec = keys ? { keys, ms, ease } : null;
      const sizeT = rhythmStageTransitionOf(cs0, 'font-size');
      const loop = () => {
        const t = performance.now(); if (!t0) t0 = t; const e = t - t0;
        const c = getComputedStyle(el), m = /matrix\(([^)]+)\)/.exec(c.transform), v = m ? m[1].split(',').map(Number) : [1, 0, 0, 1, 0, 0];
        if (kind === 'size') { const want = 26 + (30 - 26) * (sizeT ? sizeT.ease(Math.min(1, e / sizeT.ms)) : 1); rows.push([Math.round(e), parseFloat(c.fontSize), want]); }
        else { const pp = rhythmStagePopAt(spec, e), p = pp || { s: 1, y: 0 }; const wantS = kind === 'combo' ? (pp ? raw * p.s : NaN) : p.s; /* コンボは弾みの後、置き場所ごとの上限(端は1.25倍)の倍率へ戻る(板は焼いたときに読んだ値)。比べるのは弾みの間だけ */ rows.push([Math.round(e), v[0], wantS, v[5], p.y * p.s]); }
        if (e > 420) return done({ name, ms, rows, sizeMs: sizeT && sizeT.ms });
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }, 300);
  }), kind);
  for (const kind of ['judge', 'vivid', 'combo', 'size']) {
    const r = await run(kind);
    // 1コマ目は読んだ時刻と動きの始まりの時刻がずれる(最大1コマ)ので、表の時刻は「読んだ時刻」そのまま・差は前後半コマの幅で見る
    let maxS = 0, maxY = 0;
    for (const row of r.rows) { if (kind === 'size') maxS = Math.max(maxS, Math.abs(row[1] - row[2])); else { if (Number.isFinite(row[2])) maxS = Math.max(maxS, Math.abs(row[1] - row[2])); maxY = Math.max(maxY, Math.abs(row[3] - row[4])); } }
    // CSS の動きは、印を付けた次のコマから始まる(Chrome は動きを1コマ待ってから始める)。1コマずらして比べた差も出す
    let alignS = 0;
    if (kind !== 'size') for (let i = 1; i < r.rows.length; i++) { const d = Math.abs(r.rows[i][1] - (r.rows[i - 1][2])); if (Number.isFinite(d)) alignS = Math.max(alignS, d); }
    if (kind !== 'size') console.log(`  ${kind}: 1コマずらした差の最大 倍率 ${alignS.toFixed(3)}`);
    console.log(`  ${kind}: CSS の動き ${r.name || '(大きさの切り替え ' + r.sizeMs + 'ms)'} ${r.ms || ''}ms / コマ数 ${r.rows.length} / 差の最大 ${kind === 'size' ? 'px ' + maxS.toFixed(2) : '倍率 ' + maxS.toFixed(3) + ' 縦 ' + maxY.toFixed(2) + 'px'}`);
    console.log('    ' + r.rows.slice(0, 12).map(x => x.map(v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v).join('/')).join(' '));
  }
};
