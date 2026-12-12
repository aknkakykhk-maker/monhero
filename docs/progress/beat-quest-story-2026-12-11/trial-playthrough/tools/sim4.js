const B = require('./boot');
(async () => {
  const server = await B.serve(8976);
  const browser = await B.chromium().launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await B.prep(ctx);
  const page = await ctx.newPage();
  await B.home(page, 8976); await page.evaluate((t) => { window.__T = t; }, Number(process.env.T || 2));
  const res = await page.evaluate(() => {
    let seed = 99; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const cum = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += beatQuestExpToNext(l); return e; };
    const EQ = { gear: { items: [] }, loadout: {} };
    const pickTech = (m) => { let best = null, bv = -1; for (const id of m.techs) { const t = beatQuestTechById(m.sp, id); if (!t || m.guts < beatQuestTechCost(t)) continue; const v = t.power * (t.habit === 'heavy' ? 1.2 : 1); if (v > bv) { bv = v; best = t; } } return best; };
    const run = (party, ep, tier, mean) => {
      let st = beatQuestRunStart({ party, boss: beatQuestStoryBossOf(ep), tier, seed: Math.floor(rnd() * 1e9), equip: EQ });
      for (let g = 0; g < 400; g++) {
        if (st.over) { st = beatQuestRunSettle(st); if (st.run.ended) return { won: st.over === 'win', why: st.over, step: st.run.step, exp: st.run.exp }; st = beatQuestRunNext(st, party, EQ); continue; }
        const now = beatQuestTurnNow(st); const rate = Math.max(0, Math.min(1, mean + gauss() * 0.08));
        if (now.who === 'ally') { const t = pickTech(st.members[now.i]); st = beatQuestTurnApply(st, { rate, crit: false }, t ? t.id : BEAT_QUEST_REST_ID); } else st = beatQuestTurnApply(st, { rate, crit: false }, null);
      }
    };
    const out = {}; const TIER = Number(window.__T || 2);
    for (const mean of [0, 0.15, 0.3]) for (const ep of [1, 2, 3, 4, 6]) { const row = []; for (const lv of [1, 3, 5, 8, 10, 15]) { const party = beatQuestNormalizeParty({ members: BEAT_QUEST_DEFAULT_PARTY.map((sp) => ({ sp, exp: cum(lv) })) }); let w = 0, t = 0, d = 0, e = 0; for (let k = 0; k < 120; k++) { const r = run(party, ep, TIER, mean); if (r.won) w++; else if (r.why === 'time') t++; else d++; e += r.exp; } row.push(`${Math.round(w / 1.2)}%(時${Math.round(t / 1.2)} 滅${Math.round(d / 1.2)}) exp${Math.round(e / 120)}`); } out[`T r${mean} ep${ep}`] = row.join(' | '); }
    return out;
  });
  console.log('Lv: 1 | 3 | 5 | 8 | 10 | 15'); for (const [k, v] of Object.entries(res)) console.log(k, '::', v);
  await browser.close(); server.close();
})();
