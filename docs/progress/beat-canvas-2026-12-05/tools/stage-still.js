// 押した光の止め絵を、前の描き方(DOM)と新しい描き方(板)で同じ条件にして撮る(2026-12-05)。
// 使い方: node perf-trace.js.txt --song sheriruth --diff HELL --cpu 1 --draw webgl --bot 0 --from 3000 --script stage-still.js --mode dom|canvas --outdir <dir>
//   ・演奏を一時停止し、止めている間の窓を隠し、ノーツの板を空にしてから、決めたサブレーン(1・4・5・8・11)を光らせて撮る
//   ・bright … 光り始め(濃さそのまま) / settled … 押し続けて 0.46 秒たった後(3割)
module.exports = async (page, { arg }) => {
  const mode = arg('mode', 'dom'), outdir = arg('outdir', '.');
  const SUBS = [1, 4, 5, 8, 11];
  await page.evaluate(() => { const b = document.querySelector('[data-rhythm-pause]') || [...document.querySelectorAll('button')].find(x => /一時停止|ポーズ/.test(x.getAttribute('aria-label') || '')); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), b.click(); });
  await page.waitForTimeout(800);
  const info = await page.evaluate(() => {
    const area = document.querySelector('[data-rhythm-play-area]'), main = area.closest('main');
    // 止めている間の窓・上の表示・動く飾りを隠す(光だけを比べる)
    const st = document.createElement('style'); st.textContent = '[data-rhythm-play-area]~*,[data-rhythm-hud],[data-rhythm-song-clock],[data-rhythm-lucky-rush],[data-rhythm-lucky-banner],[data-rhythm-combo-box],[data-rhythm-judgment-display],[data-rhythm-sky-judgment-display],[role="dialog"]{visibility:hidden!important}*{animation-play-state:paused!important}'; document.head.appendChild(st);
    // 「PAUSE」の窓(全面の覆い)を探して隠す
    const title = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent.trim() === 'PAUSE'); let cover = title;
    while (cover && !(cover.getBoundingClientRect().height > innerHeight * .8 && cover.getBoundingClientRect().width > innerWidth * .8 && /fixed|absolute/.test(getComputedStyle(cover).position))) cover = cover.parentElement;
    if (cover && !cover.contains(area)) cover.style.visibility = 'hidden';
    const r = area.getBoundingClientRect();
    RHYTHM_CANVAS_RENDERER.begin(r, { nowMs: performance.now() }); RHYTHM_CANVAS_RENDERER.end();
    return { on: RHYTHM_STAGE_CANVAS.on, w: r.width, h: r.height, paused: !!title, cover: !!cover && !cover.contains(area) };
  });
  console.log('  止め絵の用意: ' + JSON.stringify(info) + ' / 描き方 ' + mode);
  for (const state of ['bright', 'settled']) {
    await page.evaluate(({ mode, state, SUBS }) => {
      const area = document.querySelector('[data-rhythm-play-area]'), nodes = [...area.querySelectorAll('[data-rhythm-sublane-feedback]')];
      if (mode === 'dom') {
        nodes.forEach((el, i) => { el.style.transition = 'none'; el.style.animation = 'none'; const lit = SUBS.includes(i); el.dataset.pressed = lit ? 'true' : 'false'; el.style.opacity = lit ? (state === 'bright' ? '1' : '.3') : '0'; });
      } else {
        const now = performance.now();
        nodes.forEach((el, i) => { el._mhGlowWantPressed = SUBS.includes(i); el._mhGlowWantOpacity = '1'; RHYTHM_STAGE_CANVAS.glow(el); });
        const r = area.getBoundingClientRect();
        RHYTHM_CANVAS_RENDERER.begin(r, { nowMs: now });
        RHYTHM_STAGE_CANVAS.draw(performance.now() + (state === 'bright' ? 10 : 5000), { glow: 1, lightweight: false, traceMask: 0 });
        RHYTHM_CANVAS_RENDERER.end();
      }
    }, { mode, state, SUBS });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${outdir}/still-${mode}-${state}.png` });
  }
};
