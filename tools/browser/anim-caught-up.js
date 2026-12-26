// 混んだ台では、タイマーや曲の時計は進むのに、描画のコマだけが何秒も止まる(2026-12-26 の CI)。その間に測ると、動きの途中の形を見て赤になる。
// anims(見たい動き)が、since(performance.now の時刻)からここまでの実際の時間と同じだけ、コマの上でも進むのを待つ。
//   ・コマが出ていれば待たない ・長すぎる動き、終わらない動きは、待った後も残る(検査は今までどおり落とせる)
// 使い方: const { inPage } = require('../browser/anim-caught-up');  await page.addInitScript(inPage) か page.evaluate(inPage)  → ページの中で await __animCaughtUp(anims, since)
'use strict';
const caughtUp = (anims, since, limit = 30000) => new Promise((done) => {
  const now = performance.now(), need = now - since;
  const late = () => anims.some((a) => a.playState === 'running' && (a.startTime === null || document.timeline.currentTime - a.startTime < need));
  const step = () => { if (!late() || performance.now() - now > limit) done(); else setTimeout(step, 50); };
  step();
});
// 終わりのある動きだけ(回り続ける物は待たない)
const finite = (root) => root.getAnimations({ subtree: true }).filter((a) => Number.isFinite(a.effect.getComputedTiming().endTime));
module.exports = { inPage: `window.__animCaughtUp=${caughtUp};window.__animFinite=${finite};` };
