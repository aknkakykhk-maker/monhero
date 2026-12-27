#!/usr/bin/env node
// クエストを終えた画面で、選べる戦利品が何個でも、どの大きさ・向きでも、送らずに全部見えて押せるか(社長 r1226-240「したふたつが受け取れない」)。
//   node tools/mode/beat-quest-loot-fit-check.js [--shots <フォルダ>]
// 見る物: 縦・本当の横・縦持ちのまま「横画面」で回した横 × 選ぶ数 3・4・5(候補の一番多い数)× もう受け取った物 0・2
//   ① 選べる札が全部、本文の箱の中に入っている ② 札の真ん中を押すと、その札に当たる ③ もう受け取った物は、選ぶ札と別の欄にある
//   ④ 札の字が、札の外へ出ていない ⑤ 押すと詳細が開き、「受け取る」で持ち物が1つだけ増える(連打しても1つ)
'use strict';
const SIZES = [[390, 844], [320, 568], [844, 390], [568, 320], [667, 375], [390, 844, 1], [390, 664, 1], [375, 667, 1], [320, 568, 1]];
const GOT = ['traveler_scarf', 'bell_charm'], DROP = ['kiki_ribbon_n', 'w:Mocchi:stick:U:guard', 'traveler_scarf', 'heal_flower', 'mu_horn'];
require('./lib/beat-quest-battle-page')(async ({ page, ev, wait, fresh, must, SHOTS }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fresh(1);
  const put = async (got, drop) => {
    await ev(([g, d]) => { const s = BEAT_QUEST_STORE.get(), b = s.battle, last = b.run.foes.length - 1;
      const nb = { ...b, over: 'win', foe: { ...b.foe, hp: 0 }, run: { ...b.run, step: last, settled: last, ended: true, got: g, drop: d, dropTaken: '' } };
      BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(nb); return BEAT_QUEST_STORE.update(() => ({ battle: nb, last: { won: true, dealt: 2345, exp: 120 } })); }, [got, drop]);
    await wait(`[data-beat-quest-result-drops] [data-bq-pick="${drop.length}"]`);
  };
  const turned = () => ev(() => RHYTHM_VIEW_ROTATION.active());
  await put(GOT, DROP.slice(0, 3));
  for (const [w, h, rot] of SIZES) {
    if (await turned() && !rot) await ev(() => releaseScreenOrientation());
    await page.setViewportSize({ width: w, height: h });
    if (rot && !(await turned())) await ev(() => { applyForcedRotation(true); });
    await page.waitForTimeout(250);
    for (const n of [3, 4, 5]) for (const g of [0, 2]) {
      await put(GOT.slice(0, g), DROP.slice(0, n)); await page.waitForTimeout(150);
      const r = await ev(() => {
        const box = document.querySelector('[data-beat-quest-run-result] .mhbq-body').getBoundingClientRect(), bad = [];
        const cards = [...document.querySelectorAll('[data-beat-quest-result-drops] .cards [data-beat-quest-result-drop]')];
        for (const c of cards) { const q = c.getBoundingClientRect(), id = c.dataset.beatQuestResultDrop, at = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2);
          if (c.disabled) bad.push(`${id}: 押せない札が、選ぶ札に混ざる`);
          if (q.left < box.left - 1 || q.right > box.right + 1 || q.top < box.top - 1 || q.bottom > box.bottom + 1) bad.push(`${id}: 画面の外へ切れる`);
          if (!at || !c.contains(at)) bad.push(`${id}: 真ん中を押せない`);
          for (const t of c.querySelectorAll('i,b,small')) { const z = t.getBoundingClientRect(); if (z.left < q.left - 1 || z.right > q.right + 1 || z.top < q.top - 1 || z.bottom > q.bottom + 1) bad.push(`${id}: 字「${t.textContent}」が札の外`); } }
        return { n: cards.length, had: document.querySelectorAll('[data-beat-quest-result-had] [data-beat-quest-result-drop]').length, bad, wide: document.querySelector('[data-beat-quest-run-result]').classList.contains('mhbq-wide') };
      });
      must(r.n === n && r.had === g && !r.bad.length && r.wide === !!(rot || w > h), `${w}×${h}${rot ? ' 回した横' : ''} 選ぶ物${n}・もう受け取った物${g}${r.bad.length || r.n !== n || r.had !== g ? ` — ${r.n}枚・別の欄${r.had}枚 ${r.bad.join(' / ')}` : ''}`);
      if (SHOTS && g) { require('fs').mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${w}x${h}${rot ? '-rot' : ''}-${n}.png` }); }
    }
  }
  // 5つ目(いちばん後ろの札)を、回した横で本当に受け取れる・連打しても1つ
  await put(GOT, DROP);
  const bag = () => ev(() => BEAT_QUEST_STORE.get().gear.items.length), before = await bag();
  await ev(() => [...document.querySelectorAll('.cards [data-beat-quest-result-drop]')].pop().click());
  await wait('[data-beat-quest-drop-confirm]:not([disabled])');
  await ev(() => { const b = document.querySelector('[data-beat-quest-drop-confirm]'); b.click(); b.click(); b.click(); });
  await page.waitForFunction(() => !!BEAT_QUEST_STORE.get().battle?.run?.dropTaken, null, { timeout: 10000 }); await page.waitForTimeout(400);
  must(await bag() === before + 1, '回した横で、いちばん後ろの札を受け取れて、連打しても1つだけ増える');
});
