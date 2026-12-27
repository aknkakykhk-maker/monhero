// bq-go-help.js(59): 味方を助けるだけの武器の技(#11224)を選んだ時、決定の金のボタン(#11232)の字が合うか。写しの tools/mode/ に置く
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, fresh, until, shot }) => {
  const W = (ms) => page.waitForTimeout(ms);
  const forms = [['bell', 1], ['flute', 1], ['tome', 1], ['gauntlet', 1]];
  await ev(async (forms) => { await BEAT_QUEST_STORE.update((s) => ({ battle: null, arms: { ...s.arms, items: [...s.arms.items, ...forms.map(([form], i) => ({ uid: `zz-${i}`, form, rarity: 'N', tier: 1, plus: 0, dup: 0 }))] } })); }, forms);
  console.log(await ev(async () => { const s = BEAT_QUEST_STORE.get(), team = beatQuestFieldParty(s.party, s.starter).members, m = team[0], k = beatQuestMemberKey(m), out = [m.sp]; for (let i = 0; i < 4; i++) { const w = { uid: `zz-${i}`, form: ['bell', 'flute', 'tome', 'gauntlet'][i] }; out.push(`${w.form}:${beatQuestArmCanUse(m.sp, w)}`); } for (let i = 0; i < 3; i++) { const r = await beatQuestArmSet(k, i, `zz-${i === 2 ? 3 : i}`); out.push(String(!!r)); } return out.join(' '); }));
  await fresh(5); await until('ally'); await W(800);
  for (let guard = 0; guard < 6; guard++) { if (await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return beatQuestTurnNow(b).i === 0 && beatQuestTurnNow(b).who === 'ally'; })) break; await ev(async () => { const n = beatQuestTurnNow(BEAT_QUEST_STORE.get().battle); if (n.who === 'ally') await beatQuestTurnRest(); else await beatQuestTurnIdle(); }); await W(900); }
  await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, guts: 100, hp: Math.round(m.hpMax * 0.5) })) } }))); await W(1500);
  const n = await ev(() => document.querySelectorAll('[data-beat-quest-techs] .bqv-tech:not(.rest)').length);
  for (let i = 0; i < n; i++) { await ev((i) => document.querySelectorAll('[data-beat-quest-techs] .bqv-tech:not(.rest)')[i].click(), i); await W(900);
    const r = await ev((i) => { const t = document.querySelectorAll('[data-beat-quest-techs] .bqv-tech:not(.rest)')[i], g = document.querySelector('[data-beat-quest-go]'), p = document.querySelector('[data-beat-quest-pred]'); return { card: t.innerText.replace(/\s+/g, ' '), go: g && g.innerText.replace(/\s+/g, ' '), pred: p && p.innerText.replace(/\s+/g, ' ') }; }, i);
    console.log(JSON.stringify(r)); await shot(`go-${i}`); const help = /なし|回復|受けるダメージ/.test(r.card); must(!(help && /攻撃する/.test(r.go || '')), `${r.card.slice(0, 20)} の決定ボタン = ${r.go}`); }
  // 敵の番: 防御の代わりに使う技
  await until('foe'); await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, guts: 100, hp: Math.round(m.hpMax * 0.5) })) } }))); await W(2500);
  const btns = await ev(() => [...document.querySelectorAll('[data-beat-quest-battle] button')].filter((b) => b.offsetParent).map((b) => b.innerText.replace(/\s+/g, ' ').slice(0, 40) + ' ' + Object.keys(b.dataset).join(','))); console.log(JSON.stringify(btns)); await shot('foe-0');
  for (let i = 0; i < 3; i++) { const ok = await ev((i) => { const L = [...document.querySelectorAll('[data-beat-quest-guard-tech]')].filter((b) => b.offsetParent && !/防御|何も/.test(b.innerText)); if (!L[i]) return ''; L[i].click(); return L[i].innerText; }, i); if (!ok) break; await W(700); console.log(ok.replace(/\s+/g, ' '), '→', await ev(() => (document.querySelector('[data-beat-quest-go]') || {}).innerText)); await shot(`foe-act-${i}`); }
});
