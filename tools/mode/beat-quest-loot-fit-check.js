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
    // 大きさと向きを替えた直後は、器の大きさが後から決まる。並びが3回続けて同じになるまで待つ(重い台では、替わる途中を測って赤になった)
    const at = () => ev(() => [...document.querySelectorAll('.bqlo,.bqlo-card,.bqlo-paper,.bqlo-ft>*')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); }).join('|') + document.querySelector('.bqlo')?.dataset.wide);
    let p = await at(); for (let i = 0, same = 0; i < 50 && same < 3; i++) { await page.waitForTimeout(80); const q = await at(); same = q === p ? same + 1 : 0; p = q; }
  };
  const look = () => ev(() => {
    const bad = [], R = (e) => e.getBoundingClientRect(), box = R(document.querySelector('.bqlo')), nm = (e) => (e.getAttribute('aria-label') || e.textContent || e.className).slice(0, 14);
    const W = { left: Math.max(0, box.left), top: Math.max(0, box.top), right: Math.min(innerWidth, box.right), bottom: Math.min(innerHeight, box.bottom) }, out = (r, b, p = 1) => r.left < b.left - p || r.right > b.right + p || r.top < b.top - p || r.bottom > b.bottom + p;
    const cards = [...document.querySelectorAll('[data-beat-quest-loot]')], turned = RHYTHM_VIEW_ROTATION.active();
    for (const e of [...cards, ...document.querySelectorAll('.bqlo-paper,.bqlo-ft>*')]) { const r = R(e), t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); if (out(r, W)) bad.push(`${nm(e)}: 画面の外へ切れる`); if (!t || !(e.contains(t) || t.contains(e))) bad.push(`${nm(e)}: 真ん中を押せない`); if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < 43) bad.push(`${nm(e)}: 小さい`); }
    for (const c of cards) { const q = R(c), seen = [...c.querySelectorAll('.rar,.nm,.say>span,.fits img')].filter((x) => x.getClientRects().length);
      for (const x of seen) if (out(R(x), q, -2)) bad.push(`${nm(c)}: 「${x.textContent || '顔'}」がカードの外`);
      const art = R(c.querySelector('.it')); if (Math.min(art.width, art.height) < 40) bad.push(`${nm(c)}: 絵が小さい(${Math.round(Math.min(art.width, art.height))})`);
      const line = c.dataset.rarity === 'N' ? 5 : Math.max(11, (turned ? q.height : q.width) * 0.115) /* 枠の絵は、カードの幅に合わせて太くなる */, ink = [...c.querySelectorAll('.nm,.say>span')].filter((x) => x.getClientRects().length).flatMap((x) => { const g = document.createRange(); g.selectNodeContents(x); return [...g.getClientRects()].map((z) => [x.textContent, z]); });
      for (const [t, z] of ink) if (turned ? z.top < q.top + line || z.bottom > q.bottom - line : z.left < q.left + line || z.right > q.right - line) bad.push(`${nm(c)}: 「${t}」が枠の線に触れる`);
      if (c.querySelectorAll('.say>span').length > 2) bad.push(`${nm(c)}: 効果が3行以上`);
      const wide = [...c.querySelectorAll('.nm')].filter((x) => x.scrollWidth > x.clientWidth + 1); if (wide.length) bad.push(`${nm(c)}: 名前が切れる`); }
    const arts = cards.map((c) => { const r = R(c.querySelector('.it')); return Math.min(r.width, r.height); }); if (Math.max(...arts) - Math.min(...arts) > 1) bad.push(`絵の大きさがそろわない(${arts.map(Math.round).join('・')})`);
    for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const a = R(cards[i]), b = R(cards[j]); if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push('カードどうしが重なる'); }
    for (const x of document.querySelectorAll('.bqlo-ft>*')) if (x.scrollWidth > x.clientWidth + 1 || [...x.querySelectorAll('*')].some((y) => out(R(y), R(x)))) bad.push(`「${x.textContent}」がボタンの外`);
    const ft = [...document.querySelectorAll('.bqlo-ft>*')]; if (ft.length < 3) for (const x of ft) { const g = document.createRange(); g.selectNodeContents(x); const z = g.getBoundingClientRect(), q = R(x), room = turned ? Math.min(z.top - q.top, q.bottom - z.bottom) : Math.min(z.left - q.left, q.right - z.right); if (room < 7) bad.push(`「${x.textContent}」の字とボタンの縁の間が ${Math.round(room)}px`); }
    // 名前の最後の行が1字だけにならない
    for (const x of document.querySelectorAll('.bqlo-card .nm')) { const lines = [], w = document.createTreeWalker(x, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) for (let i = 0; i < n.length; i++) { const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const z = g.getBoundingClientRect(); if (!z.width) continue; const at = turned ? z.right : z.top, L = lines.find((l) => Math.abs(l.at - at) < 4); if (L) L.n += 1; else lines.push({ at, n: 1 }); } if (lines.length > 1 && lines[lines.length - 1].n === 1) bad.push(`「${x.textContent}」が1字だけ折れる`); }
    // 仲間ごとの▲の数字が、隣の顔と紙の端に付かない(回した横は、画面の上から下が、見る人の左から右)
    { const s = (r) => (turned ? [r.top, r.bottom, r.left, r.right] : [r.left, r.right, r.top, r.bottom]), end = s(R(document.querySelector('.bqlo-paper')))[1], L = [...document.querySelectorAll('.bqlo-paper li')];
      L.forEach((li, i) => { const d = li.querySelector('.sc .bqk-d'); if (!d) return; const a = s(R(d)); if (end - a[1] < 6) bad.push(`▲の数字が紙の端に付く(${Math.round(end - a[1])}px)`); L.forEach((o, j) => { const f = s(R(o.querySelector('.who'))); if (j !== i && a[2] < f[3] - 1 && f[2] < a[3] - 1 && a[0] < f[1] + 3 && f[0] < a[1] + 3) bad.push('▲の数字が隣の顔に付く'); }); }); }
    const p = document.querySelector('.bqlo-paper'); if (p.scrollHeight > p.clientHeight + 1) bad.push(`紙の中身が切れる(${p.scrollHeight}/${p.clientHeight})`);
    const field = document.querySelector('.bqp-field'), pals = document.querySelector('.bqp-allies'); if (field && field.getClientRects().length && !document.querySelector('.bqp-wide') && !(pals && pals.getClientRects().length)) bad.push('場が見えているのに、仲間がいない');
    return { bad, turned, rec: document.querySelector('.bqlo-card .rec')?.closest('[data-beat-quest-loot]').dataset.beatQuestLoot || '', ups: [...document.querySelectorAll('[data-beat-quest-loot-fit]')].map((x) => Number(x.dataset.d) || 0), wide: document.querySelector('.bqlo').dataset.wide === '1' };
  });
  const bag = () => ev(() => BEAT_QUEST_STORE.get().gear.items.length);
  // 装備ランクの案内は、カードが並んだ所(選ぶ前)で出て、選んだ後は紙の▲と「受け取る」に重ならない
  if (!ONLY || ONLY === 'battle') for (const [w, h] of [[390, 664], [375, 553], [844, 390]]) {
    await page.setViewportSize({ width: w, height: h }); const card = (id) => ev((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), id);
    const box = () => ev(() => { const b = [...document.querySelectorAll('[data-beat-quest-coach] .mhbq-coach-bubble')].find((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'); if (!b) return null; const r = b.getBoundingClientRect(); return { text: b.textContent, hit: [...document.querySelectorAll('.bqlo-paper .sc,.bqlo-ft>.go')].some((x) => { const q = x.getBoundingClientRect(); return q.left < r.right - 1 && r.left < q.right - 1 && q.top < r.bottom - 1 && r.top < q.bottom - 1; }) }; });
    // もう選んだ所では出ない(紙の▲を隠さない)
    await put('battle', DROP.slice(0, 3)); await card(DROP[0]); await page.waitForTimeout(100);
    await ev(async () => { const all = BEAT_QUEST_TUTORIAL_STEPS.map((x) => x.id); await beatQuestGuideRestart(); beatQuestTutorialCache.seen.push(...all.filter((x) => x !== 'rank')); });
    await page.waitForTimeout(1500); const late = await box(); await put('battle', DROP.slice(0, 3));
    let b = null; for (let i = 0; i < 60 && !b; i++) { await page.waitForTimeout(100); b = await box(); } await page.waitForTimeout(600); if (SHOTS) { require('fs').mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/rank-${w}x${h}.png` }); }
    await card(DROP[0]); await page.waitForTimeout(500); await card(DROP[0]); await page.waitForTimeout(500); const after = await box(); // 読む案内は、1回目に押した所で閉じる(「次へ」と同じ)
    must(!late && !!b && /大きいほど/.test(b.text) && !b.hit && !after && await ev(() => document.querySelector('.bqlo').dataset.sel === '1'), `装備ランクの案内 ${w}×${h}: 選ぶ前だけに出て、▲と「受け取る」に重ならない${!late && b && !after ? '' : ` — ${JSON.stringify([late, b, after])}`}`);
    await ev(async () => { await beatQuestGuideRestart(); beatQuestTutorialCache.seen.push(...BEAT_QUEST_TUTORIAL_STEPS.map((x) => x.id)); });
  }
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
    // 名前・効果がいちばん長い品(絵が字に押されて消えない)
    const long = await ev(() => { const all = Object.keys(BEAT_QUEST_GEAR_BY_ID).map((id) => { const x = beatQuestResultDropInfo(id, null, false); return x && x.item ? [id, x.base.name.length, beatQuestGearSays(x.item, null).join('').length] : null; }).filter(Boolean); const top = (k) => [...all].sort((a, b) => b[k] - a[k]).map((x) => x[0]); return [...new Set([top(1)[0], top(2)[0], top(1)[1], top(2)[1], top(1)[2]])].slice(0, 3); });
    for (const [w, h, rot] of SIZES) { if (await ev(() => RHYTHM_VIEW_ROTATION.active()) && !rot) await ev(() => releaseScreenOrientation()); await page.setViewportSize({ width: w, height: h }); if (rot) await ev(() => { if (!RHYTHM_VIEW_ROTATION.active()) applyForcedRotation(true); });
      await put(screen, long); await page.waitForTimeout(120); const bad = [...(await look()).bad]; for (const id of long) { await ev((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), id); await page.waitForTimeout(40); bad.push(...(await look()).bad.filter((x) => !/^紙の中身/.test(x))); } if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${w}x${h}${rot ? '-rot' : ''}-long.png` });
      must(long.length === 3 && !bad.length, `${name} ${w}×${h}${rot ? ' 回した横' : ''} いちばん長い品(${long.join('・')})${bad.length ? ` — ${[...new Set(bad)].slice(0, 6).join(' / ')}` : ''}`); }
    // 持ち物が上限の時: 理由が紙に出て、3つのボタンの字がはみ出さず、受け取るは押せない
    const keep = await ev(() => { window.__gear = BEAT_QUEST_STORE.get().gear; return BEAT_QUEST_STORE.update((s) => ({ gear: { ...s.gear, items: Array.from({ length: BEAT_QUEST_GEAR_MAX }, (_, i) => ({ uid: `f${i}`, base: 'kiki_ribbon_n', rarity: 'N', insc: [] })) } })); });
    for (const [w, h, rot] of SIZES) { if (await ev(() => RHYTHM_VIEW_ROTATION.active()) && !rot) await ev(() => releaseScreenOrientation()); await page.setViewportSize({ width: w, height: h }); if (rot) await ev(() => { if (!RHYTHM_VIEW_ROTATION.active()) applyForcedRotation(true); });
      await put(screen, DROP.slice(0, 3)); await page.waitForTimeout(120); const bad = [...(await look()).bad]; await ev((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), DROP[1]); await page.waitForTimeout(60); bad.push(...(await look()).bad);
      const m = await ev(() => ({ why: !!document.querySelector('[data-beat-quest-loot-no]'), go: document.querySelector('[data-beat-quest-loot-take]').disabled, rec: !!document.querySelector('.bqlo-card .rec') })); if (!m.why || !m.go || m.rec) bad.push(JSON.stringify(m)); if (SHOTS) await page.screenshot({ path: `${SHOTS}/${screen}-${w}x${h}${rot ? '-rot' : ''}-full.png` });
      must(keep && !bad.length, `${name} ${w}×${h}${rot ? ' 回した横' : ''} 持ち物が上限${bad.length ? ` — ${[...new Set(bad)].slice(0, 6).join(' / ')}` : ''}`);
      // カードを選んで見た後に「持ち物を減らす」→ 品を選ぶ → 「分解する」を同じ場所で続けて3回押す。戻った画面の「受け取る」に指が当たっても、勝手に決まらない
      if (!rot) {
        await ev(() => document.querySelector('[data-beat-quest-drop-gear]').click()); await wait('[data-beat-quest-gear-trim] [data-beat-quest-gear-item]'); await page.waitForTimeout(150); 
        // 何もせずに「戦利品へ」を続けて押しても、後ろの「ビートクエストへ」に当たって戦いが閉じない(戦利品が残る)
        const back = await ev(() => { const q = document.querySelector('[data-beat-quest-gear-trim] .mh-screen-head button').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); for (let i = 0; i < 3; i++) { await page.touchscreen.tap(...back); await page.waitForTimeout(250); } await page.waitForTimeout(500);
        must(await ev(() => !!BEAT_QUEST_STORE.get().battle && !document.querySelector('[data-beat-quest-gear-trim]') && document.querySelectorAll('[data-beat-quest-loot-ready] [data-beat-quest-loot]').length === 3), `${name} ${w}×${h} 「戦利品へ」を続けて押しても、戦利品を選ぶ画面に残る`);
        if (!(await ev(() => !!document.querySelector('[data-beat-quest-loot]')))) await put(screen, DROP.slice(0, 3));
        await ev((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), DROP[1]); await page.waitForTimeout(60); await ev(() => document.querySelector('[data-beat-quest-drop-gear]').click()); await wait('[data-beat-quest-gear-trim] [data-beat-quest-gear-item]'); await page.waitForTimeout(150); await ev(() => document.querySelector('[data-beat-quest-gear-trim] [data-beat-quest-gear-item]').click()); await page.waitForTimeout(150);
        const at = await ev(() => { const q = document.querySelector('[data-beat-quest-gear-salv-go]').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); for (let i = 0; i < 3; i++) { await page.touchscreen.tap(...at); await page.waitForTimeout(250); } await page.waitForTimeout(500);
        const left = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return { gear: BEAT_QUEST_STORE.get().gear.items.length, max: BEAT_QUEST_GEAR_MAX, taken: b && b.run.dropTaken, cards: document.querySelectorAll('[data-beat-quest-loot-ready] [data-beat-quest-loot]').length, trim: !!document.querySelector('[data-beat-quest-gear-trim]') }; });
        must(left.gear === left.max - 1 && !left.taken && left.cards === 3 && !left.trim, `${name} ${w}×${h} 分解を続けて押しても、選んで見ていたカードを勝手に受け取らない${left.taken || left.cards !== 3 || left.gear !== left.max - 1 ? ` — ${JSON.stringify(left)}` : ''}`);
        await ev(() => BEAT_QUEST_STORE.update((s) => ({ gear: { ...s.gear, items: Array.from({ length: BEAT_QUEST_GEAR_MAX }, (_, i) => ({ uid: `f${i}`, base: 'kiki_ribbon_n', rarity: 'N', insc: [] })) } })));
      } }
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
