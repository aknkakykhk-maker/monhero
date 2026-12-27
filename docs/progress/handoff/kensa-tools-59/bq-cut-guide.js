// 案内のある人(第1話を初めて)で、槍の窓 → 切り替えの演出 → 次の戦い。演出の間に案内が上に重ならないか・写しが残らないか・ガッツの演出の間の案内
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, fresh, shot }) => {
  const W = (ms) => page.waitForTimeout(ms);
  await fresh(1); await ev(async () => { beatQuestTutorialCache = { v: 1, seen: [] }; beatQuestGuideCache = { v: 1, stop: false }; beatQuestSceneSeen.clear();
    await BEAT_QUEST_STORE.update((s) => ({ arms: { ...s.arms, items: s.arms.items.filter((w) => !/^gift-/.test(w.uid)), keep: s.arms.keep.filter((w) => !/^gift-/.test(w.uid)), gifts: [] }, armWield: {} }));
    await BEAT_QUEST_STORE.update((s) => { const b = s.battle, n = b.run.foes.length; return { battle: { ...b, over: 'win', foe: { ...b.foe, hp: 0 }, run: { ...b.run, story: 1, firstClear: true, step: n - 2, ended: false, settled: n - 2, dropTaken: 'x', drop: [] } } }; }); });
  await W(600); await ev(() => { beatQuestRunGo(); }); await W(600);
  for (let i = 0; i < 60; i++) { const s = await ev(() => { const e = document.querySelector('[data-event-story]'); if (!e) return 0; const b = [...e.querySelectorAll('button')]; (b.find((x) => /^スキップ/.test(x.innerText.trim())) || b[b.length - 1])?.click(); return 1; }); if (!s) break; await W(120); }
  await W(700); const vis = (q) => ev((x) => { const e = document.querySelector(x); return !!e && e.getClientRects().length > 0; }, q);
  must(await vis('[data-beat-quest-gift-wear-window]') && !(await vis('[data-beat-quest-cut]')), '槍の窓が出ている間、切り替えの演出の写しが残っていない'); await shot('1-mado');
  await ev(() => document.querySelector('[data-beat-quest-gift-wear]')?.click()); await W(900); await ev(() => { window.__t = []; const t0 = performance.now(); window.__iv = setInterval(() => { const g = (q) => { const e = document.querySelector(q); return e && e.getClientRects().length ? 1 : 0; }; const row = [g('[data-beat-quest-gift-wear-window]'), g('[data-beat-quest-cut]'), g('[data-beat-quest-coach]')].join(''); if (!window.__t.length || window.__t[window.__t.length - 1][1] !== row) window.__t.push([Math.round(performance.now() - t0), row]); }, 40); document.querySelector('[data-beat-quest-gift-go]')?.click(); });
  await W(500); await shot('2-cut'); await W(500); await shot('3-cut'); await W(3500); await shot('4-go'); const t = await ev(() => { clearInterval(window.__iv); return window.__t; }); console.log('窓・演出・案内', JSON.stringify(t));
  must(t.every((x) => !(x[1][1] === '1' && x[1][2] === '1')), '演出と案内が同時に出ない'); const last = t[t.length - 1][1]; must(last[0] === '0' && last[1] === '0', '最後は窓も演出も残らない');
  const b = await ev(() => { const s = BEAT_QUEST_STORE.get(); return { boss: s.battle.foe.kind, step: s.battle.run.step, over: s.battle.over, items: s.arms.items.filter((w) => /^gift-/.test(w.uid)).length, coach: (document.querySelector('[data-beat-quest-coach]') || {}).innerText }; }); must(b.boss === 'boss' && !b.over && b.items === 1, `山場の戦いが始まる ${JSON.stringify(b)}`);
});
