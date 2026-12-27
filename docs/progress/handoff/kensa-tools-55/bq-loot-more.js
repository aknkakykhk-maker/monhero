// bq-loot-more.js: 結果の戦利品の札を、全部の品・満杯・続けて選ぶ・1〜2個で測る。写しの tools/mode/ に置いて回す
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

  const measure = async () => {
      return await ev(() => {
        const box = document.querySelector('[data-beat-quest-run-result] .mhbq-body').getBoundingClientRect(), bad = [];
        const cards = [...document.querySelectorAll('[data-beat-quest-result-drops] .cards [data-beat-quest-result-drop]')];
        for (const c of cards) { const q = c.getBoundingClientRect(), id = c.dataset.beatQuestResultDrop, at = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2);
          if (c.disabled) bad.push(`${id}: 押せない札が、選ぶ札に混ざる`);
          if (q.left < box.left - 1 || q.right > box.right + 1 || q.top < box.top - 1 || q.bottom > box.bottom + 1) bad.push(`${id}: 画面の外へ切れる`);
          if (!at || !c.contains(at)) bad.push(`${id}: 真ん中を押せない`);
          for (const t of c.querySelectorAll('i,b,small')) { const z = t.getBoundingClientRect(); if (z.left < q.left - 1 || z.right > q.right + 1 || z.top < q.top - 1 || z.bottom > q.bottom + 1) bad.push(`${id}: 字「${t.textContent}」が札の外`); } }
        return { n: cards.length, had: document.querySelectorAll('[data-beat-quest-result-had] [data-beat-quest-result-drop]').length, bad, wide: document.querySelector('[data-beat-quest-run-result]').classList.contains('mhbq-wide') };
      });
  };
  const ids = await ev(() => { const g = Object.keys(BEAT_QUEST_GEAR_BY_ID), len = (id) => { const x = beatQuestResultDropInfo(id); return x ? x.base.name.length * 2 + String(x.base.gain || '').length : 0; }; return g.filter((id) => len(id)).sort((a, b) => len(b) - len(a)); });
  console.log('品の数', ids.length, '長い順', ids.slice(0, 5).join(' '));
  const go = async (w, h, rot) => { if (await turned() && !rot) await ev(() => releaseScreenOrientation()); await page.setViewportSize({ width: w, height: h }); if (rot && !(await turned())) await ev(() => { applyForcedRotation(true); }); await page.waitForTimeout(250); };
  const seen = new Map(), note = (k, r, n) => { if (r.n !== n || r.bad.length) for (const b of (r.bad.length ? r.bad : [`枚数 ${r.n}/${n}`])) seen.set(k + ' ' + b, 1); };
  await put(GOT, DROP.slice(0, 3)); let cnt = 0;
  for (const [w, h, rot] of [[320, 568], [568, 320], [320, 568, 1], [390, 844], [390, 664, 1], [844, 390]]) {
    const at = `${w}x${h}${rot ? '回' : ''}`; await go(w, h, rot);
    for (const n of [1, 2]) { await put(GOT, DROP.slice(0, n)); await page.waitForTimeout(80); note(`${at} ${n}個`, await measure(), n); cnt++; }
    for (const n of [5, 3]) for (let k = 0; k < ids.length; k += n) { const d = ids.slice(k, k + n); if (n === 3 && k > 30) break; await put(ids.slice(0, 2), d); await page.waitForTimeout(60); note(`${at} ${n}個`, await measure(), d.length); cnt++; }
  }
  console.log(`測った場面 ${cnt}・はみ出し ${seen.size}`); [...seen.keys()].slice(0, 40).forEach((x) => console.log('  ' + x));
  // 満杯: 見出しが替わる・札は押せて、断られる / 続けて選ぶ: 見出しと枚数
  await ev(() => BEAT_QUEST_STORE.update((s) => ({ gear: { ...s.gear, items: Array.from({ length: BEAT_QUEST_GEAR_MAX }, (_, i) => ({ ...(s.gear.items[0] || { base: 'traveler_scarf', from: 'quest', rarity: 'N', plus: 0, star: 1 }), uid: 'zz' + i, id: 'zz' + i })) } }))).catch((e) => console.log('満杯にできず', String(e).slice(0, 200)));
  for (const [w, h, rot] of [[320, 568], [320, 568, 1], [568, 320]]) { await go(w, h, rot); await put(GOT, DROP); await page.waitForTimeout(200); const r = await measure(); const t = await ev(() => [BEAT_QUEST_STORE.get().gear.items.length, document.querySelector('[data-beat-quest-result-drops] .h').innerText, [...document.querySelectorAll('.mhbq-ft button')].map((b) => b.innerText)]); console.log('満杯', `${w}x${h}${rot ? '回' : ''}`, JSON.stringify(t), JSON.stringify(r.bad)); if (SHOTS) { require('fs').mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/full-${w}x${h}${rot ? '-rot' : ''}.png` }); } }
  await go(320, 568, 1); const g3 = [{ drop: DROP.slice(0, 3) }, { drop: DROP.slice(1, 4) }, { drop: DROP.slice(0, 5) }];
  await put(GOT, DROP.slice(0, 3)); await ev((g) => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, run: { ...s.battle.run, replayDrops: g, replayDropIndex: 0 } } })), g3);
  for (let i = 0; i < 4; i++) { await page.waitForTimeout(400); const t = await ev(() => { const r = BEAT_QUEST_STORE.get().battle.run; return [document.querySelector('[data-beat-quest-result-drops] .h')?.innerText, r.replayDropIndex, r.dropTaken, [...document.querySelectorAll('.mhbq-ft button')].map((b) => b.innerText).join('/'), !!document.querySelector('.picking')]; }); const r = await measure(); console.log('続けて選ぶ', i, JSON.stringify(t), r.n, JSON.stringify(r.bad)); await ev(() => document.querySelector('[data-beat-quest-result-skip]')?.click()); }
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/after.png` });
  must(true, '見るだけ');
});
