// bq-bye-line.js(60): 第10話に初めて勝った後、結果の「閉じる」→ 切り替えの演出 → 終わりのお話 → 終わりの1枚 の順を、本物のボタンで見る。写しの tools/mode/ に置く
//   --again 1 … もう一度遊んだ時(前に終えている)は、終わりの1枚が出ない事
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, fresh, coach, shot, argOf }) => {
  const W = (ms) => page.waitForTimeout(ms), AGAIN = argOf('--again', '') === '1', EP = Number(argOf('--ep', '10'));
  const Q = '[data-beat-quest-cut],[data-beat-quest-scene],[data-bq-plain],[data-beat-quest-quick],[data-beat-quest-charge]';
  const quiet = async () => { for (let i = 0; i < 60 && await page.$(Q); i++) { await ev((q) => document.querySelector(q)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), Q); await ev((q) => document.querySelector(q)?.click(), Q); await W(100); } await coach(); };
  if (AGAIN) await ev(async (n) => { await beatQuestStoryMark('cleared', n); }, EP);
  console.log('体験版の形', await ev(() => beatQuestTrialForm()), '/ 最後の話か', await ev((n) => beatQuestTrialLast(n), EP));
  await fresh(EP);
  for (let i = 0; i < 60; i++) {
    const st = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return b ? { over: b.over, ended: !!b.run.ended, step: b.run.step, n: b.run.foes.length, first: b.run.firstClear } : null; });
    if (!st || st.ended) { console.log('決着', JSON.stringify(st)); break; }
    await quiet(); await ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); });
    await ev(async () => { const b = BEAT_QUEST_STORE.get().battle; if (!b || b.run.ended) return; if (b.over) { document.querySelector('[data-beat-quest-next],[data-beat-quest-go-next]')?.click(); await Promise.race([beatQuestRunAdvance(), new Promise((z) => setTimeout(z, 5000))]); return; } await BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: Math.min(s.battle.foe.hp, 1) }, members: s.battle.members.map((m) => ({ ...m, hp: m.hpMax, guts: 99 })) } })); const n = beatQuestTurnNow(BEAT_QUEST_STORE.get().battle), q = BEAT_QUEST_STORE.get().battle, id = n && n.who === 'ally' ? [beatQuestAutoPick(q, n.i)].map((x) => (x && typeof x === 'object' ? x.id || x.techId : x))[0] : null; await beatQuestTurnDone({ judgments: { MARVELOUS: 40 }, fullCombo: true, cleared: true, precise: 40 }, { turn: true, techId: id || null }); }); await W(250);
  }
  const vis = (q) => ev((x) => !!document.querySelector(x)?.getClientRects().length, q);
  for (let i = 0; i < 120 && !(await ev(() => { const e = document.querySelector('[data-beat-quest-close]'); return !!e && !e.disabled && !!e.getClientRects().length; })); i++) { await quiet(); await ev(() => { const t = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /^(受け取る|全部受け取る|あとで|持って帰る)/.test(x.innerText.trim())); if (t) t.click(); }); await W(250); }
  must(await vis('[data-beat-quest-close]'), '結果の画面の「閉じる」が出る'); await shot('result');
  await ev(() => { window.__log = []; const t0 = performance.now(), last = {}; const q = { 演出: '[data-beat-quest-cut]', 結果: '[data-beat-quest-close]', お話: '[data-event-story]', 終わりの1枚: '[data-beat-quest-trial-bye]', 地図: '[data-beat-quest-map]', 写し: '[data-beat-quest-cut-hold]' }; const f = () => { for (const k in q) { const v = !!document.querySelector(q[k])?.getClientRects().length; if (v !== !!last[k]) { last[k] = v; window.__log.push(`${Math.round(performance.now() - t0)}ms ${k}${v ? '出る' : '消える'}`); } } requestAnimationFrame(f); }; f(); });
  for (let i = 0; i < 12; i++) { const n = await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /^分かった/.test(x.innerText.trim())); if (b) b.click(); return !!b; }); await W(500); if (!n && i > 1) break; }
  await page.locator('[data-beat-quest-close]').first().click({ timeout: 8000 }); await W(250); await shot('cut');
  for (let i = 0; i < 80 && !(await vis('[data-event-story]')); i++) await W(100);
  must(await vis('[data-event-story]'), '終わりのお話が始まる'); must(!(await vis('[data-beat-quest-trial-bye]')), 'お話の間は、終わりの1枚が出ていない'); await W(900); await shot('story');
  for (let i = 0; i < 200; i++) { if (!(await vis('[data-event-story]'))) { await W(500); if (!(await vis('[data-event-story]'))) break; } await ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); const y = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /^(スキップする|はい|飛ばす)$/.test(x.innerText.trim())); if (y) y.click(); }); await W(150); }
  await W(1200); const bye = await vis('[data-beat-quest-trial-bye]'); must(AGAIN ? !bye : bye, AGAIN ? 'もう一度の時は、終わりの1枚が出ない' : '終わりの1枚が出る'); await shot('bye');
  if (bye) { const top = await ev(() => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!e && !!e.closest('[data-beat-quest-trial-bye]'); }); must(top, '終わりの1枚がいちばん上にある'); await page.locator('[data-beat-quest-bye-close]').click({ timeout: 5000 }); await W(900); must(!(await vis('[data-beat-quest-trial-bye]')) && await vis('[data-beat-quest-map]'), '「地図へ」で地図に戻る'); }
  const s = await ev(() => { const x = BEAT_QUEST_STORE.get(); return { battle: !!x.battle, cleared: x.story.cleared, cut: !!BEAT_QUEST_CUT.on }; }); must(!s.battle && s.cleared.includes(EP) && !s.cut, '戦いは片づき、印が付いている ' + JSON.stringify(s));
  console.log(await ev(() => window.__log.join(' / ')));
});
