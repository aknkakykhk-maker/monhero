// 話ごとに、推奨 Lv・成績7割の勝つ割合が目安(既定 62%)になる体力を二分法で探す(攻撃は体力に比例させる)。HARD・装備なし
//   node tune.js <出力.json> '{"1":1,"2":2,...}'(話 → 推奨 Lv)  環境: TUNE_N(1点の回数)・TUNE_TARGET(勝つ割合)・TUNE_RATE(成績)
const B = require('../../beat-quest-story-2026-12-11/trial-playthrough/tools/boot');
const fs = require('fs');
const OUT = process.argv[2]; const REC = JSON.parse(process.argv[3]);
const N = Number(process.env.TUNE_N || 150), TARGET = Number(process.env.TUNE_TARGET || 0.62), RATE = Number(process.env.TUNE_RATE || 0.7);
const ATK_PER_HP = Number(process.env.TUNE_ATK_PER_HP || 0.95 / 1181);
(async () => {
  const server = await B.serve(8973);
  const browser = await B.chromium().launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await B.prep(ctx);
  const page = await ctx.newPage();
  await B.home(page, 8973);
  const res = await page.evaluate(({ REC, N, TARGET, RATE, ATK_PER_HP }) => {
    let seed = 777; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const cum = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += beatQuestExpToNext(l); return e; };
    const partyAt = (lv) => beatQuestNormalizeParty({ members: BEAT_QUEST_DEFAULT_PARTY.map((sp) => ({ sp, exp: cum(lv) })) });
    const EQ = { gear: { items: [] }, loadout: {} };
    const pickTech = (m) => { let best = null, bv = -1; for (const id of m.techs) { const t = beatQuestTechById(m.sp, id); if (!t || m.guts < beatQuestTechCost(t)) continue; const v = t.power * (t.habit === 'heavy' ? 1.2 : 1); if (v > bv) { bv = v; best = t; } } return best; };
    const runOnce = (party, boss, mean) => {
      let st = beatQuestRunStart({ party, boss, tier: 2, seed: Math.floor(rnd() * 1e9), equip: EQ });
      for (let g = 0; g < 400; g++) {
        if (st.over) { st = beatQuestRunSettle(st); if (st.run.ended) return st.over === 'win'; st = beatQuestRunNext(st, party, EQ); continue; }
        const now = beatQuestTurnNow(st); const rate = Math.max(0, Math.min(1, mean + gauss() * 0.08));
        if (now.who === 'ally') { const t = pickTech(st.members[now.i]); st = beatQuestTurnApply(st, { rate, crit: false }, t ? t.id : BEAT_QUEST_REST_ID); }
        else st = beatQuestTurnApply(st, { rate, crit: false }, null);
      }
      return false;
    };
    const winAt = (ep, hp, lv, rate) => { const b = { ...beatQuestStoryBossOf(ep), hp: Math.round(hp), atk: Math.round(hp * ATK_PER_HP * 100) / 100 }; const party = partyAt(lv); let w = 0; for (let k = 0; k < N; k++) if (runOnce(party, b, rate)) w++; return w / N; };
    const out = {};
    for (const ep of Object.keys(REC).map(Number)) {
      let lo = 200, hi = 6000;
      for (let it = 0; it < 11; it++) { const mid = (lo + hi) / 2; if (winAt(ep, mid, REC[ep], RATE) > TARGET) lo = mid; else hi = mid; }
      const hp = Math.round((lo + hi) / 2);
      out[ep] = { hp, atk: Math.round(hp * ATK_PER_HP * 100) / 100, lv: REC[ep], check: { rec70: winAt(ep, hp, REC[ep], 0.7), rec85: winAt(ep, hp, REC[ep], 0.85), rec50: winAt(ep, hp, REC[ep], 0.5), recP5_70: winAt(ep, hp, REC[ep] + 5, 0.7), lv1_70: winAt(ep, hp, 1, 0.7), lv1_85: winAt(ep, hp, 1, 0.85), recP3_70: winAt(ep, hp, REC[ep] + 3, 0.7) } };
    }
    return out;
  }, { REC, N, TARGET, RATE, ATK_PER_HP });
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  await browser.close(); server.close();
  console.log('done', OUT);
})();
