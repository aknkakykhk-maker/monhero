// きびしめの釣り合いの表(体験版 #9773)。本体の計算の関数(beatQuestRunStart / TurnApply / RunSettle / RunNext)で物語の遠征を再現する
//   node sim-strict.js <出力.json> [curve.json]
//   curve.json … {"1":{"hp":..,"atk":..}, ...}(試しの敵の強さ。無ければ本体の beatQuestStoryBossOf をそのまま使う)
//   段は HARD(2)。装備なし・初めの隊(モッチー/ライガー/ピクシー)。腕前 = 技の番・敵の番の成績の平均(±8% ゆらす)
const B = require('../../beat-quest-story-2026-12-11/trial-playthrough/tools/boot');
const fs = require('fs');
const OUT = process.argv[2] || 'sim-strict.json';
const CURVE = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : null;
const N = Number(process.env.SIM_N || 200);
const TIERS = (process.env.SIM_TIERS || '2').split(',').map(Number);
(async () => {
  const server = await B.serve(8972);
  const browser = await B.chromium().launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await B.prep(ctx);
  const page = await ctx.newPage();
  await B.home(page, 8972);
  const res = await page.evaluate(({ CURVE, N, TIERS }) => {
    let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const cum = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += beatQuestExpToNext(l); return e; };
    const partyAt = (lv) => beatQuestNormalizeParty({ members: BEAT_QUEST_DEFAULT_PARTY.map((sp) => ({ sp, exp: cum(lv) })) });
    const EQ = { gear: { items: [] }, loadout: {} };
    const pickTech = (m) => { let best = null, bv = -1; for (const id of m.techs) { const t = beatQuestTechById(m.sp, id); if (!t || m.guts < beatQuestTechCost(t)) continue; const v = t.power * (t.habit === 'heavy' ? 1.2 : 1); if (v > bv) { bv = v; best = t; } } return best; };
    const bossOf = (ep) => { const b = beatQuestStoryBossOf(ep); if (!CURVE || !CURVE[ep]) return b; return { ...b, hp: CURVE[ep].hp, atk: CURVE[ep].atk }; };
    const runOnce = (party, boss, tier, mean) => {
      let st = beatQuestRunStart({ party, boss, tier, seed: Math.floor(rnd() * 1e9), equip: EQ });
      for (let g = 0; g < 400; g++) {
        if (st.over) { st = beatQuestRunSettle(st); if (st.run.ended) return { won: st.over === 'win', exp: st.run.exp, dealt: st.run.bossDealt || 0 }; st = beatQuestRunNext(st, party, EQ); continue; }
        const now = beatQuestTurnNow(st);
        const rate = Math.max(0, Math.min(1, mean + gauss() * 0.08));
        if (now.who === 'ally') { const t = pickTech(st.members[now.i]); st = beatQuestTurnApply(st, { rate, crit: false }, t ? t.id : BEAT_QUEST_REST_ID); }
        else st = beatQuestTurnApply(st, { rate, crit: false }, null);
      }
      return { won: false, exp: 0, dealt: 0 };
    };
    const RATES = [0, 0.3, 0.5, 0.7, 0.85];
    const LVS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    const out = { foes: {}, win: {}, weekly: {}, expRun: {}, cumLv: {} };
    for (let ep = 1; ep <= 10; ep++) { const b = bossOf(ep); out.foes[ep] = { name: b.name, hp: b.hp, atk: b.atk, minions: b.minions || null }; }
    for (const tier of TIERS) {
      out.win[tier] = {};
      for (let ep = 1; ep <= 10; ep++) {
        out.win[tier][ep] = {};
        for (const lv of LVS) { const party = partyAt(lv); out.win[tier][ep][lv] = {};
          for (const r of RATES) { let w = 0; for (let k = 0; k < N; k++) if (runOnce(party, bossOf(ep), tier, r).won) w++; out.win[tier][ep][lv][r] = Math.round((w / N) * 100); } }
      }
    }
    // 今週のボス(この週)の勝つ割合と、ボスへのダメージの平均(HARD)
    const wb = beatQuestTurnWeeklyBoss(beatQuestWeekKey(Date.now()));
    out.weeklyBoss = { name: wb.name, hp: wb.hp, atk: wb.atk };
    for (const lv of [1, 5, 10, 15]) { out.weekly[lv] = {}; const party = partyAt(lv);
      for (const r of [0.5, 0.7, 0.85, 0.95]) { let w = 0, d = 0; for (let k = 0; k < N; k++) { const x = runOnce(party, wb, 2, r); if (x.won) w++; d += x.dealt; } out.weekly[lv][r] = { win: Math.round((w / N) * 100), dealt: Math.round(d / N) }; } }
    for (const r of [0.5, 0.7, 0.85]) { let s = 0; for (let k = 0; k < 60; k++) s += runOnce(partyAt(10), bossOf(1), 2, r).exp; out.expRun[r] = Math.round(s / 60); }
    for (let lv = 1; lv <= 15; lv++) out.cumLv[lv] = cum(lv);
    out.recLv = typeof beatQuestStoryRecLv === 'function' ? Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map((n) => [n, beatQuestStoryRecLv(n)])) : null;
    return out;
  }, { CURVE, N, TIERS });
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  await browser.close(); server.close();
  console.log('done', OUT);
})();
