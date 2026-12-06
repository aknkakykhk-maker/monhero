// 案B を作ったあとの演奏中の止め絵を撮る(2026-12-06 テンポくん・台帳 r1205-070 追記3)。
// 使い方(先に node tools/build.js):
//   node docs/progress/beat-canvas-2026-12-05/tools/perf-trace.js.txt --song sheriruth --diff HELL --cpu 1 \
//     --from 60000 --to 62000 --script docs/progress/beat-hud-b-2026-12-06/tools/hud-shot.js --outdir <フォルダ> --tag <名前> [--vw 320 --vh 568]
// 判定の字が出た瞬間(板の描き方では板の判定の字の記録・前の描き方では DOM の字)から 120ms 後に、毎コマの処理を止めて撮る。
// 左上の部品の大きさ(点数・ライフの帯)も測って書く
module.exports = async (page, { arg }) => {
  const outdir = arg('outdir', '.'), tag = arg('tag', 'now'), wait = Number(arg('wait', 120));
  await page.waitForFunction(() => {
    const r2 = e => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height), getComputedStyle(e).opacity, getComputedStyle(e.parentElement).opacity, getComputedStyle(e).visibility, (() => { const b = e.getBoundingClientRect(); const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return top ? top.tagName + '.' + [...top.attributes].map(a => a.name).filter(n => n.startsWith('data-')).join(',') : '-'; })()]; };
    const hud = window.RHYTHM_STAGE_HUD_DEBUG && window.RHYTHM_STAGE_HUD_DEBUG();
    if (hud && hud.active) return /MARVELOUS|EXCELLENT|GREAT/.test(hud.ground || '');
    const el = document.querySelector('[data-rhythm-judgment-text]');
    return el && /MARVELOUS|EXCELLENT|GREAT/.test(el.textContent || '') && el.hasAttribute('data-rhythm-judgment-pop');
  }, null, { timeout: 8000, polling: 16 }).catch(() => {});
  await page.waitForTimeout(wait);
  // 止めたらすぐ撮る(判定の字は判定の瞬間に仕掛けたタイマーで消えるので、待つと前の描き方の字だけ先に消える)
  await page.evaluate(() => {
    const st = document.createElement('style'); st.textContent = '*{animation-play-state:paused!important;transition:none!important}'; document.head.appendChild(st);
    window.requestAnimationFrame = () => 0; window.setTimeout = () => 0; window.setInterval = () => 0;
    const keep = window.clearTimeout; for (let i = 1; i < 100000; i++) keep(i);   // 仕掛け済みのタイマーも止める
  });
  if (arg('hidecanvas', '') === '1') await page.evaluate(() => document.querySelectorAll('[data-rhythm-note-canvas]').forEach(c => { c.style.visibility = 'hidden'; }));
  await page.screenshot({ path: `${outdir}/${tag}.png` });
  const info = await page.evaluate(() => {
    const r = sel => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), fs: getComputedStyle(e).fontSize }; };
    const r2 = e => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height), getComputedStyle(e).opacity, getComputedStyle(e.parentElement).opacity, getComputedStyle(e).visibility, (() => { const b = e.getBoundingClientRect(); const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return top ? top.tagName + '.' + [...top.attributes].map(a => a.name).filter(n => n.startsWith('data-')).join(',') : '-'; })()]; };
    const hud = window.RHYTHM_STAGE_HUD_DEBUG ? window.RHYTHM_STAGE_HUD_DEBUG() : null;
    const texts = [...document.querySelectorAll('[data-rhythm-judgment-text]')].map(e => ({ t: e.textContent, j: e.getAttribute('data-judgment'), sky: !!e.closest('[data-rhythm-sky-judgment-display]'), r: r2(e) }));
    return { texts, score: r('[data-rhythm-score]'), left: r('[data-rhythm-hud-left]'), track: r('[data-rhythm-life-track]'), lifeValue: r('[data-rhythm-life-value]'), hud };
  });
  console.log('  ' + JSON.stringify(info));
  console.log('  撮った: ' + tag);
};
