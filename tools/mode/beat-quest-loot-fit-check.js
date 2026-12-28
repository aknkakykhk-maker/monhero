#!/usr/bin/env node
// 戦利品を1つ選ぶ画面(39-beat-quest-loot.jsx)が、候補が何個でも、どの大きさ・向きでも、送らずに全部見えて押せるか(社長 r1226-240「したふたつが受け取れない」・r1226-402)。
//   node tools/mode/beat-quest-loot-fit-check.js [--screen battle|result] [--shots <フォルダ>]   … 画面を省くと両方
// 見る物: 縦・本当の横・縦持ちのまま「横画面」で回した横 × 候補 3・4・5(一番多い数)× 選ぶ前・1つずつ選んだ所
//   ① カード・紙・ボタンが画面の中にあり、真ん中を押すとその物に当たる ② 字と顔がカードの外へ出ない・隣と重ならない ③ 紙の中身が切れない
//   ④「おすすめ」は、紙に出る▲が1番大きい物に付く ⑤ 押しただけでは受け取らない。「受け取る」で1つだけ増える(続けて押しても1つ) ⑥「受け取らない」は確かめの窓を通る
'use strict';
const SIZES = [[390, 844], [390, 664], [375, 553], [320, 568], [844, 390], [667, 331], [568, 320], [390, 844, 1], [390, 664, 1], [375, 667, 1], [320, 568, 1]];
const GOT = ['traveler_scarf', 'bell_charm'], DROP = ['heal_flower', 'mu_horn', 'kiki_ribbon_n', 'w:Mocchi:stick:U:guard', 'traveler_scarf'];
const at = process.argv.indexOf('--screen'), ONLY = at > 0 ? process.argv[at + 1] : '';
require('./lib/beat-quest-battle-page')(async ({ page, ev, wait, fresh, must, SHOTS }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fresh(5); let seed = 100;
  const put = async (screen, drop) => {
    await ev(([res, g, d, k]) => { const s = BEAT_QUEST_STORE.get(), b = s.battle, last = b.run.foes.length - 1;
      const nb = { ...b, over: 'win', foe: { ...b.foe, hp: 0 }, run: { ...b.run, seed: k, ...(res ? { step: last, settled: last, ended: true, got: g } : { step: 0, settled: 0, ended: false, got: [] }), drop: d, dropTaken: '' } };
      BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(nb); return BEAT_QUEST_STORE.update(() => ({ battle: nb, last: res ? { won: true, dealt: 2345, exp: 0 } : null })); }, [screen === 'result', GOT, drop, ++seed]);
    for (let i = 0; i < 80 && !(await ev((n) => document.querySelectorAll('[data-beat-quest-loot-ready] [data-beat-quest-loot]').length === n, drop.length)); i++) { if (i > 3) await ev(() => document.querySelector('[data-beat-quest-grow-next],[data-beat-quest-grow]')?.click()); await page.waitForTimeout(80); }
    await ev(() => document.querySelector('[data-rhythm-orientation-note]')?.click());
  };
  const look = () => ev(() => {
    const bad = [], R = (e) => e.getBoundingClientRect(), box = R(document.querySelector('.bqlo')), nm = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).slice(0, 14);
    const W = { left: Math.max(0, box.left), top: Math.max(0, box.top), right: Math.min(innerWidth, box.right), bottom: Math.min(innerHeight, box.bottom) }, out = (r, b, p = 1) => r.left < b.left - p || r.right > b.right + p || r.top < b.top - p || r.bottom > b.bottom + p;
    const cards = [...document.querySelectorAll('[data-beat-quest-loot]')], turned = RHYTHM_VIEW_ROTATION.active();
    for (const e of [...cards, ...document.querySelectorAll('.bqlo-paper,.bqlo-ft>*')]) { const r = R(e), t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (out(r, W)) bad.push(`${nm(e)}: 画面の外へ切れる`); if (!t || !(e.contains(t) || t.contains(e))) bad.push(`${nm(e)}: 真ん中を押せない`); if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < 43) bad.push(`${nm(e)}: 小さい`); }
    for (const c of cards) { const q = R(c), seen = [...c.querySelectorAll('.rar,.nm,.say>span,.fits img')].filter((x) => x.getClientRects().length);
      for (const x of seen) if (out(R(x), q, -2)) bad.push(`${nm(c)}: 「${x.textContent || '顔'}」がカードの外`);
      const art = R(c.querySelector('.it')); if (Math.min(art.width, art.height) < 40) bad.push(`${nm(c)}: 絵が小さい(${Math.round(Math.min(art.width, art.height))})`);
      const wide = [...c.querySelectorAll('.nm')].filter((x) => x.scrollWidth > x.clientWidth + 1); if (wide.length) bad.push(`${nm(c)}: 名前が切れる`); }
    for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const a = R(cards[i]), b = R(cards[j]); if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push('カードどうしが重なる'); }
    for (const x of document.querySelectorAll('.bqlo-ft>*')) if (x.scrollWidth > x.clientWidth + 1 || [...x.querySelectorAll('*')].some((y) => out(R(y), R(x)))) bad.push(`「${x.textContent}」がボタンの外`);
    const p = document.querySelector('.bqlo-paper'); if (p.scrollHeight > p.clientHeight + 1) bad.push(`紙の中身が切れる(${p.scrollHeight}/${p.clientHeight})`);
    return { bad, turned, rec: document.querySelector('.bqlo-card .rec')?.closest('[data-beat-quest-loot]').dataset.beatQuestLoot || '', ups: [...document.querySelectorAll('[data-beat-quest-loot-fit]')].map((x) => Number(x.dataset.d) || 0), wide: document.querySelector('.bqlo').dataset.wide === '1' };
  });
  const bag = () => ev(() => BEAT_QUEST_STORE.get().gear.items.length);
  for (const screen of ['battle', 'result']) { if (ONLY && ONLY !== screen) continue; const name = screen === 'battle' ? '戦いの中' : '話を終えた画面';
    for (const [w, h, rot] of SIZES) {
      if (await ev(() => RHYTHM_VIEW_ROTATION.active()) && !rot) await ev(() => releaseScreenOrientation());
      await page.setViewportSize({ width: w, height: h }); if (rot) await ev(() => { if (!RHYTHM_VIEW_ROTATION.active()) applyForcedRotation(true); });
      for (const n of [3, 4, 5]) {
        await put(screen, DROP.slice(0, n)); await page.waitForTimeout(120); const bad = [], first = await look(); bad.push(...first.bad.map((x) => `選ぶ前 ${x}`)); if (first.wide !== !!(rot || w > h)) bad.push('向きの形が違う');
        const tops = {}; for (const id of DROP.slice(0, n)) { await ev((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), id); await page.waitForTimeout(40); const r = await look(); bad.push(...r.bad.map((x) => `${id} を選ぶ ${x}`)); tops[id] = [Math.max(0, ...r.ups), r.ups.reduce((a, b) => a + Math.max(0, b), 0)]; if (SHOTS && id === DROP[n - 1]) { require('fs').mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${screen}-${w}x${h}${rot ? '-rot' : ''}-${n}.png` }); } }
        const best = Object.entries(tops).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1])[0]; if (first.rec !== best[0]) bad.push(`おすすめが ${first.rec} に付くが、▲が1番大きいのは ${best[0]}(${JSON.stringify(tops)})`);
        must(!bad.length, `${name} ${w}×${h}${rot ? ' 回した横' : ''} 候補${n}${bad.length ? ` — ${[...new Set(bad)].slice(0, 6).join(' / ')}` : ''}`);
      }
    }
    // 持ち物が上限の時: 理由が紙に出て、3つのボタンの字がはみ出さず、受け取るは押せない
    const keep = await ev(() => { window.__gear = BEAT_QUEST_STORE.get().gear; return BEAT_QUEST_STORE.update((s) => ({ gear: { ...s.gear, items: Array.from({ length: BEAT_QUEST_GEAR_MAX }, (_, i) => ({ uid: `f${i}`, base: 'kiki_ribbon_n', rarity: 'N', insc: [] })) } })); });
    for (const [w, h, rot] of SIZES) { if (await ev(() => RHYTHM_VIEW_ROTATION.active()) && !rot) await ev(() => releaseScreenOrientation()); await page.setViewportSize({ width: w, height: h }); if (rot) await ev(() => { if (!RHYTHM_VIEW_ROTATION.active()) applyForcedRotation(true); });
      await put(screen, DROP.slice(0, 3)); await page.waitForTimeout(120); const bad = [...(await look()).bad]; await ev((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), DROP[1]); await page.waitForTimeout(60); bad.push(...(await look()).bad);
      const m = await ev(() => ({ why: !!document.querySelector('[data-beat-quest-loot-no]'), go: document.querySelector('[data-beat-quest-loot-take]').disabled, rec: !!document.querySelector('.bqlo-card .rec') })); if (!m.why || !m.go || m.rec) bad.push(JSON.stringify(m)); if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${w}x${h}${rot ? '-rot' : ''}-full.png` });
      must(keep && !bad.length, `${name} ${w}×${h}${rot ? ' 回した横' : ''} 持ち物が上限${bad.length ? ` — ${[...new Set(bad)].slice(0, 6).join(' / ')}` : ''}`); }
    await ev(() => BEAT_QUEST_STORE.update(() => ({ gear: window.__gear }))); await put(screen, DROP);
    // いちばん後ろの物を、回した横で受け取る
    const before = await bag(), last = DROP[4]; await ev((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), last); await page.waitForTimeout(80);
    must(await bag() === before && !(await ev(() => BEAT_QUEST_STORE.get().battle.run.dropTaken)), `${name}: カードを押しただけでは受け取らない`);
    await ev(() => { const b = document.querySelector('[data-beat-quest-loot-take]'); b.click(); b.click(); b.click(); }); await page.waitForFunction(() => !!BEAT_QUEST_STORE.get().battle?.run?.dropTaken, null, { timeout: 10000 }); await page.waitForTimeout(300);
    must(await bag() === before + 1, `${name}: いちばん後ろの物を受け取れて、続けて押しても1つだけ増える`);
    await put(screen, DROP.slice(0, 3)); await ev(() => document.querySelector('[data-beat-quest-result-skip]').click()); await wait('[data-beat-quest-loot-skip-ask]'); await page.waitForTimeout(150); const taken = () => ev(() => BEAT_QUEST_STORE.get().battle.run.dropTaken);
    const inside = await ev(() => [...document.querySelectorAll('[data-beat-quest-loot-skip-ask] button')].every((b) => { const r = b.getBoundingClientRect(), t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && b.contains(t); }));
    await ev(() => document.querySelector('[data-beat-quest-loot-skip-no]').click()); await page.waitForTimeout(100); const no = await taken(); await ev(() => document.querySelector('[data-beat-quest-result-skip]').click()); await wait('[data-beat-quest-loot-skip-yes]'); await ev(() => document.querySelector('[data-beat-quest-loot-skip-yes]').click()); await page.waitForTimeout(300);
    must(inside && !no && await taken() === 'skip' && await bag() === before + 1, `${name}:「受け取らない」は確かめの窓を通り、戻ると選び直せて、何も増えない`);
  }
});
