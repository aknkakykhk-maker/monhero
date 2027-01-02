'use strict'; const R = process.env.REPO || '/home/user/monhero';
const wear = require(R + '/tools/mode/beat-quest-wear-inject');
require(R + '/tools/mode/lib/beat-quest-battle-page')(async ({ page, ev, fresh, until, coach }) => {
  const calm = async () => { for (let i = 0; i < 6; i++) { await coach(); await page.waitForTimeout(120); } };
  await ev((bag) => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); for (const [k, v] of Object.entries(bag)) put(k, v); put('mh_beat_quest_open_wield_v3', { Mocchi: ['a5', null, null, null], Tiger: ['a6', null, null, null], Suezo: ['a1', null, null, null] }); put('mh_beat_quest_open_party_v2', { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }); }, wear.bag('Mocchi=cursed_mask:L+heal_flower:U+kiki_ribbon_r:R;Tiger=traveler_scarf:U+ribbon:N+star_brooch:R;Suezo=wood_shield:N+heal_flower:U+mu_horn:L'));
  await fresh(5); await until('ally'); await calm();

  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 400 }); const acc = {};
  for (let n = 0; n < 9; n++) { await until('ally'); await calm(); await page.waitForTimeout(400); if (n > 2) await cdp.send('Profiler.start');
    const sp = await ev(() => { const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); void beatQuestTurnDone({ judgments: { MARVELOUS: 36, MISS: 4 }, fullCombo: false, cleared: true, precise: 36, maxCombo: 36 }, { turn: true, techId: b.members[now.i].techs[0] }); return b.members[now.i].sp; });
    await page.waitForTimeout(n > 2 ? 1500 : 4200); if (n <= 2) continue; const { profile: p } = await cdp.send('Profiler.stop'); await page.waitForTimeout(3200);
    const id = new Map(p.nodes.map((x) => [x.id, x])), par = new Map(); p.nodes.forEach((x) => (x.children || []).forEach((c) => par.set(c, x.id))); const inc = {}, a = acc[sp] ||= { n: 0, inc: {} }; a.n++;
    p.samples.forEach((s, i) => { const d = (p.timeDeltas[i] || 0) / 1000, seen = new Set(); for (let k = s; k; k = par.get(k)) { const q = id.get(k).callFrame.functionName; if (!q || /^\(/.test(q) || seen.has(q)) continue; seen.add(q); a.inc[q] = (a.inc[q] || 0) + d; } }); }
  for (const [sp, a] of Object.entries(acc)) console.log(sp, a.n + '回の平均', Object.entries(a.inc).map(([k, v]) => [k, v / a.n]).filter(([k, v]) => v > 4 && /msxFx|beatQuest|BEAT|load|put|tilesOf|stage|inked|toBlob|getImageData|texSub|draw|parts|still/i.test(k)).sort((x, y) => y[1] - x[1]).slice(0, 34).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(' / '));
});
