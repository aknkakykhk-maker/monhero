// 物語の山場の勝ち負けを、本体の計算の関数(beatQuestRunStart / TurnApply / RunSettle / RunNext)で再現する
const B = require('./boot');
const fs = require('fs');
const OUT = process.argv[2] || 'sim.json';
(async () => {
  const server = await B.serve(8971);
  const browser = await B.chromium().launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await B.prep(ctx);
  const page = await ctx.newPage();
  await B.home(page, 8971);
  const res = await page.evaluate(() => {
    let seed = 12345; const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
    const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const cum = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += beatQuestExpToNext(l); return e; };
    const partyAt = (exps) => beatQuestNormalizeParty({ members: BEAT_QUEST_DEFAULT_PARTY.map((sp, i) => ({ sp, exp: exps[i] })) });
    const EQ = { gear: { items: [] }, loadout: {} };
    const pickTech = (m) => {
      let best = null, bv = -1;
      for (const id of m.techs) { const t = beatQuestTechById(m.sp, id); if (!t) continue; if (m.guts < beatQuestTechCost(t)) continue; const v = t.power * (t.habit === 'heavy' ? 1.2 : 1); if (v > bv) { bv = v; best = t; } }
      return best;
    };
    const runOnce = (party, boss, tier, mean) => {
      let st = beatQuestRunStart({ party, boss, tier, seed: Math.floor(rnd() * 1e9), equip: EQ });
      for (let guard = 0; guard < 400; guard++) {
        if (st.over) {
          st = beatQuestRunSettle(st);
          if (st.run.ended) return { won: st.over === 'win', why: st.over, step: st.run.step, exp: st.run.exp, round: st.round, foeLeft: st.foe.hp / st.foe.hpMax };
          st = beatQuestRunNext(st, party, EQ); continue;
        }
        const now = beatQuestTurnNow(st);
        const rate = Math.max(0, Math.min(1, mean + gauss() * 0.08));
        if (now.who === 'ally') { const t = pickTech(st.members[now.i]); st = beatQuestTurnApply(st, { rate, crit: false }, t ? t.id : BEAT_QUEST_REST_ID); }
        else st = beatQuestTurnApply(st, { rate, crit: false }, null);
      }
      return { won: false, why: 'loop' };
    };
    const out = { winTable: {}, detail: {}, prog: {}, foes: {} };
    for (let ep = 1; ep <= 10; ep++) { const b = beatQuestStoryBossOf(ep); out.foes[ep] = { name: b.name, hp: b.hp, atk: b.atk, speed: b.speed, hpT1: Math.round(b.hp * 0.7), hpT2: b.hp }; }
    // ① 勝つ割合(Lv × 話 × 段 × 腕前)
    const N = 120;
    for (const tier of [1, 2, 3]) for (const mean of [0.6, 0.75, 0.9]) {
      const key = `t${tier}_r${mean}`; out.winTable[key] = {};
      for (let ep = 1; ep <= 10; ep++) {
        out.winTable[key][ep] = {};
        const boss = beatQuestStoryBossOf(ep);
        for (const lv of [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15]) {
          const party = partyAt([cum(lv), cum(lv), cum(lv)]);
          let w = 0, time = 0, dead = 0, stepDead = [0, 0, 0];
          for (let k = 0; k < N; k++) { const r = runOnce(party, boss, tier, mean); if (r.won) w++; else if (r.why === 'time') time++; else { dead++; stepDead[r.step]++; } }
          out.winTable[key][ep][lv] = { win: Math.round((w / N) * 100), time: Math.round((time / N) * 100), dead: Math.round((dead / N) * 100), stepDead };
        }
      }
    }
    // ② Lv.1 から物語だけを順に進めたとき、各話を勝つまでの遠征の回数(200人の中央値)
    for (const tier of [1, 2]) for (const mean of [0.6, 0.75, 0.9]) {
      const key = `t${tier}_r${mean}`; const per = Array.from({ length: 11 }, () => []); const lvAt = Array.from({ length: 11 }, () => []);
      for (let p = 0; p < 200; p++) {
        let exp = 0;
        for (let ep = 1; ep <= 10; ep++) {
          let n = 0;
          for (;;) { n++; const party = partyAt([exp, exp, exp]); const r = runOnce(party, beatQuestStoryBossOf(ep), tier, mean); exp += r.exp || 0; if (r.won || n >= 300) break; }
          per[ep].push(n); lvAt[ep].push(beatQuestLevelOf(exp).lv);
        }
      }
      const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
      const p90 = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length * 0.9)]; };
      out.prog[key] = {}; for (let ep = 1; ep <= 10; ep++) out.prog[key][ep] = { runsMed: med(per[ep]), runsP90: p90(per[ep]), lvAfter: med(lvAt[ep]) };
    }
    out.expRun = {}; for (const mean of [0.6, 0.75, 0.9]) { const party = partyAt([0, 0, 0]); let s = 0; for (let k = 0; k < 50; k++) s += runOnce(partyAt([cum(10), cum(10), cum(10)]), beatQuestStoryBossOf(1), 2, mean).exp; out.expRun[mean] = Math.round(s / 50); }
    out.cumLv = {}; for (let lv = 1; lv <= 15; lv++) out.cumLv[lv] = cum(lv);
    return out;
  });
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  await browser.close(); server.close();
  console.log('done');
})();
