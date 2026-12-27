// bq-nakama.js(60): 仲間が入る時期(#11242)の点検。写しの tools/mode/ に置く
//   --part big … 大きい見せ場が、押さなくても次へ進むか(--cpu 6 で重い端末・--size・--pick)/ --part save … 仲間が入る時の経験値と、読み直した後の記録
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, shot, argOf, has }) => {
  const W = (ms) => page.waitForTimeout(ms), PART = argOf('--part', 'big'), PICKS = argOf('--pick', 'Mocchi,Tiger,Suezo').split(',');
  const setPick = (pick, joined) => ev(([p, j]) => BEAT_QUEST_STORE.update((s) => ({ battle: null, last: null, starter: { v: 1, pick: p, joined: j }, party: { ...beatQuestStarterParty(s.party, p), look: {} } })), [pick, joined]);
  const skip = async () => { for (let i = 0; i < 60; i++) { if (!(await has('[data-event-story]'))) { await W(400); if (!(await has('[data-event-story]'))) return; } await ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await W(150); } };
  if (PART === 'big') for (const pick of PICKS) for (const no of [3, 5]) {
    const mates = await ev((p) => beatQuestStarterMatesOf(p), pick); await setPick(pick, mates.slice(0, no === 3 ? 1 : 2));
    const r = await ev(async (n) => {
      const $ = (q) => document.querySelector(q), wait = (ms) => new Promise((z) => setTimeout(z, ms)), kind = () => ($('[data-bq-big]') || { dataset: {} }).dataset.bqBig || '';
      beatQuestStoryAfter = null; window.mhBeatQuestPlayStory(`bq_ch1_ep${n}_end`); for (let i = 0; i < 600 && !kind(); i++) { document.elementFromPoint(innerWidth / 2, 12)?.click(); await wait(20); }
      const out = []; while (kind() && out.length < 3) { const was = kind(), t = performance.now(); while (kind() === was && performance.now() - t < 9000) await wait(20); const ms = Math.round(performance.now() - t); out.push([was, ms]); if (ms >= 9000) break; } await wait(500);
      const sh = $('[data-story-sheet]'); return { out, back: !!sh && sh.getBoundingClientRect().bottom <= innerHeight + 1 };
    }, no);
    must(r.out.length === (no === 3 ? 1 : 2) && r.out.every((x) => x[1] < 9000) && r.back, `${pick} 第${no}話の見せ場が、自分で次へ進む ${JSON.stringify(r)}`); await skip(); await W(300);
  }
  if (PART === 'back') { const pick = PICKS[0], mates = await ev((p) => beatQuestStarterMatesOf(p), pick); await setPick(pick, mates.slice(0, 1));
    const r = await ev(async () => { const $ = (q) => document.querySelector(q), wait = (ms) => new Promise((z) => setTimeout(z, ms)); beatQuestStoryAfter = null; window.mhBeatQuestPlayStory('bq_ch1_ep3_end'); for (let i = 0; i < 600 && !$('[data-bq-big]'); i++) { document.elementFromPoint(innerWidth / 2, 12)?.click(); await wait(20); } while ($('[data-bq-big]')) await wait(20); const o = []; for (let i = 0; i < 12; i++) { const e = $('[data-story-sheet]'), b = e && e.getBoundingClientRect(); o.push(e ? [i * 250, Math.round(b.top), Math.round(b.bottom), getComputedStyle(e).visibility, getComputedStyle(e).transform] : [i * 250, 'なし', $('[data-event-story]')?.innerText.slice(0, 60)]); await wait(250); } return { o, h: innerHeight }; }); console.log(JSON.stringify(r)); await shot('back3'); }
  if (PART === 'shot') for (const pick of PICKS) for (const no of [3, 5]) { const mates = await ev((p) => beatQuestStarterMatesOf(p), pick); await setPick(pick, mates.slice(0, no === 3 ? 1 : 2)); await ev(async (n) => { beatQuestStoryAfter = null; window.mhBeatQuestPlayStory(`bq_ch1_ep${n}_end`); for (let i = 0; i < 600 && !document.querySelector('[data-bq-big]'); i++) { document.elementFromPoint(innerWidth / 2, 12)?.click(); await new Promise((z) => setTimeout(z, 20)); } }, no); await W(2700); await shot(`big-${pick}-${no}`); await skip(); await W(300); }
  if (PART === 'save') for (const pick of PICKS) {
    const mates = await ev((p) => beatQuestStarterMatesOf(p), pick), look = () => ev(() => { const s = BEAT_QUEST_STORE.get(), o = {}; s.party.members.forEach((m) => { o[m.sp] = [m.exp, beatQuestLevelOf(m.exp).lv, s.party.bank[m.sp] || 0]; }); return { o, j: s.starter.joined, n: s.battle ? s.battle.members.map((m) => m.sp) : null }; });
    // 相棒 Lv.6・1体目は 0・2体目は前に育てた分(Lv.9)がある・隊の外の子の経験値も持っている
    await ev(async ([p, m]) => { const at = beatQuestExpAtLv; await BEAT_QUEST_STORE.update((s) => ({ battle: null, last: null, starter: { v: 1, pick: p, joined: [] }, party: { ...s.party, look: {}, bank: { [p]: at(6) + 3, [m[1]]: at(9) + 5, Pixie: 77 }, members: [p, ...m].map((sp) => ({ sp, exp: sp === p ? at(6) + 3 : sp === m[1] ? at(9) + 5 : 0 })) } })); await BEAT_QUEST_STORE.update((s) => ({ story: { ...s.story, cleared: [1, 2], started: [1, 2] } })); }, [pick, mates]);
    const go = async (no) => { await ev((n) => { void beatQuestStoryBegin(n, 2); }, no); await W(700); await skip(); for (let i = 0; i < 80 && !(await ev((n) => BEAT_QUEST_STORE.get().battle?.run?.story === n, no)); i++) await W(100); return look(); };
    const a = await go(3); must(a.j.join() === mates[0] && a.o[mates[0]][1] === 5 && a.n.join() === [pick, mates[0]].join(), `${pick}: 第3話で1体目が Lv.5 で入り、2体で戦う ${JSON.stringify(a)}`);
    await ev((n) => { void n; return BEAT_QUEST_STORE.update((s) => ({ battle: null, party: { ...s.party, look: {}, bank: { ...s.party.bank, [s.starter.pick]: beatQuestExpAtLv(12) }, members: s.party.members.map((m) => (m.sp === s.starter.pick ? { ...m, exp: beatQuestExpAtLv(12) } : m)) }, story: { ...s.story, cleared: [1, 2, 3, 4], started: [1, 2, 3, 4] } })); }, 0);
    const b = await go(5); must(b.j.join() === mates.join() && b.o[mates[1]][1] === 11 && b.o[mates[0]][1] === 5 && b.n.length === 3, `${pick}: 第5話で2体目が Lv.11 で入る(前に育てた Lv.9 より多い方)・1体目は変わらない ${JSON.stringify(b)}`);
    const raw = await ev(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^mh_beat_quest_(party|starter|open)/.test(k)) o[k] = localStorage.getItem(k).slice(0, 420); } return o; }); console.log(JSON.stringify(raw));
    const kept = Object.values(raw).some((v) => /"Pixie":77/.test(v)); must(kept, `${pick}: 隊の外の子の経験値が残る`);
    await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); const c = await go(5); must(c.o[mates[1]][0] === b.o[mates[1]][0] && c.o[mates[0]][0] === b.o[mates[0]][0], `${pick}: もう一度始めても、経験値は動かない`);
  }
});
