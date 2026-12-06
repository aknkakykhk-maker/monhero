// 判定の字・FAST/SLOW・コンボの数の止め絵を、前の描き方(DOM)と板(RHYTHM_STAGE_HUD)で同じ値・同じ一瞬にして撮る(2026-12-06 テンポくん・案B)。
// 使い方(先に node tools/build.js):
//   node docs/progress/beat-canvas-2026-12-05/tools/perf-trace.js.txt --song sheriruth --diff HELL --cpu 1 --bot 0 --from 3000 \
//     --script docs/progress/beat-hud-b-2026-12-06/tools/hud-still.js --mode canvas --outdir <dir> [--vw 320 --vh 568]
//   前の描き方は --ls '{"mh_rhythm_stage_canvas_v1":"off"}' --mode dom
// 演奏を一時停止して窓を隠し、ノーツの板を空にしてから、決めた組(判定・FAST/SLOW・コンボ)を入れて撮る。
// 弾みの途中は撮らない(弾み・大きさの切り替えが終わった後)。動きは hud-curve.js で突き合わせる
module.exports = async (page, { arg }) => {
  const mode = arg('mode', 'dom'), outdir = arg('outdir', '.'), tag = arg('tag', '');
  await page.evaluate(() => { const b = document.querySelector('[data-rhythm-pause]'); if (b) b.click(); });
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => {
    const area = document.querySelector('[data-rhythm-play-area]');
    const title = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent.trim() === 'PAUSE'); let cover = title;
    while (cover && !(cover.getBoundingClientRect().height > innerHeight * .8 && cover.getBoundingClientRect().width > innerWidth * .8 && /fixed|absolute/.test(getComputedStyle(cover).position))) cover = cover.parentElement;
    if (cover && !cover.contains(area)) cover.style.visibility = 'hidden';
    const st = document.createElement('style'); st.textContent = '[data-rhythm-hit-layer],[data-rhythm-tap-judgments]{visibility:hidden!important}*{animation-play-state:paused!important}'; document.head.appendChild(st);
    return { hud: RHYTHM_STAGE_HUD.active, cover: !!cover };
  });
  console.log('  止め絵の用意: ' + JSON.stringify(info) + ' / 描き方 ' + mode);
  const CASES = [
    ['MISS', false, '', 1], ['BAD', false, 'FAST', 7], ['GOOD', false, 'SLOW', 57], ['GREAT', false, 'FAST', 131],
    ['EXCELLENT', false, 'SLOW', 260], ['MARVELOUS', false, 'FAST', 420], ['MARVELOUS', true, '', 1234],
  ];
  for (const [last, precise, fastSlow, combo] of CASES) {
    await page.evaluate(({ last, precise, fastSlow, combo, mode }) => {
      const hud = RHYTHM_PLAY_WATCH.hud;
      // 実際の演奏では押すたびに弾みの印が付いたままになる(字の基点・流れが印で変わる)。前の描き方も同じ状態にして撮る
      if (mode === 'dom') document.querySelectorAll('[data-rhythm-judgment-text]').forEach(e => { e.dataset.rhythmJudgmentPop = '1'; });
      hud.set({ last, lastPrecise: precise, fastSlow, lastDeltaMs: fastSlow === 'FAST' ? -18 : 18, skyLast: '', skyFastSlow: '', combo });
    }, { last, precise, fastSlow, combo, mode });
    await page.evaluate((mode) => { if (mode === 'dom') { const n = document.querySelector('[data-rhythm-combo]'); if (n) n.dataset.rhythmComboPop = '1'; } }, mode);
    await page.waitForTimeout(450);   // 大きさの切り替え(120ms)・段の切り替え(180ms)が終わるまで
    await page.evaluate(() => {
      const area = document.querySelector('[data-rhythm-play-area]'), r = RHYTHM_VIEW_ROTATION.rectOf(area), now = performance.now() + 10000;
      RHYTHM_CANVAS_RENDERER.begin(r, { nowMs: now });
      if (RHYTHM_STAGE_HUD.active) { RHYTHM_STAGE_HUD.dirty(); RHYTHM_STAGE_HUD.draw(now, 'under', r); RHYTHM_STAGE_HUD.draw(now, 'over', r); }
      RHYTHM_CANVAS_RENDERER.end();
    });
    await page.waitForTimeout(120);
    if (arg('debug', '') === '1') console.log('  ' + JSON.stringify(await page.evaluate(() => { const n = document.querySelector('[data-rhythm-combo]'), b = n && n.closest('[data-rhythm-combo-box]'); const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 10) / 10); };
      return n ? { num: R(n), box: R(b), tf: getComputedStyle(n).transform, org: getComputedStyle(n).transformOrigin, fs: getComputedStyle(n).fontSize, txt: n.textContent, hud: RHYTHM_STAGE_HUD.debug().anchors.combo, spec: RHYTHM_STAGE_HUD.debug().spec } : null; })));
    const name = `${outdir}/still-${mode}${tag}-${last}${precise ? 'P' : ''}-${combo}.png`;
    await page.screenshot({ path: name });
    console.log('  撮った: ' + name);
  }
};
