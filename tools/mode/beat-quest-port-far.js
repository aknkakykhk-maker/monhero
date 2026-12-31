#!/usr/bin/env node
// 味方の強さを、敵の「総合の点」と同じ物差しで測る(社長 r1226-735)。先の話(第30〜120話)の隊も作って測る。計算の遊び手の数字で、人が遊んだ数字ではない。
//   node tools/mode/beat-quest-port-far.js --to 20,30,60,90,120 [--who std] [--samples 1] [--tries 3] [--src 13,16,17,19,20]
// 味方の点 = その隊の初めての勝率が、ちょうど5割になる敵の点。敵は第2章のボス(--src)を、ライフと攻撃だけ変えて使う
//   ライフは、味方の攻めの伸びと同じ割合だけ増やす(倒すまでのラウンドがそろう)。攻撃は grid の倍率を順に当てて、5割になる所を探す
// 先の話の隊: 第2章の終わりの隊を、第n話で Lv n・武器と防具の装備ランクを1章に1つずつ上げ(いちばん上は14)・強化の上限の伸び(1ランクで2)も足し・その Lv までのアビリティを選んだ形にする
//   --at '{"30":[3000,3400]}' … 味方の点を探さず、その点の敵に当てた時の勝率と1発の割合を出す
//   --deep 5 … やり込んだ人(Lv を5足し、装備を育て切る。中身は grow の中)/ --rate 0.95 … 演奏の成績
//   --to 1 … 育てずに、--src の話の隊のままで測る(第2〜20話) / --hp 1.2 … ボスのライフの割合を増やして測る
//   入れていない伸び: レア度・覚醒・新しい武器の種類・EXの育ち。先の章の話はまだ無いので、見込みの隊
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
// 点が決めた線に乗る、割り戻した敵の [ライフ, 攻撃] の倍率(beat-quest-port-total.js --who base で確かめた数)と、その点
const FOE = { 2: [1, 1, 33], 3: [1, 1, 73], 4: [1, 1, 98], 5: [1, 1, 153], 6: [1, 1, 213], 7: [1, 1, 215], 8: [1, 1, 214], 9: [1, 1, 252], 10: [1, 1, 341], 11: [.9, .345, 354], 12: [1, .702, 630], 13: [1, .501, 476], 14: [1, .735, 773], 15: [.9, .588, 591], 16: [.9, .448, 665], 17: [1, .631, 747], 18: [1.21, .554, 742], 19: [1, .708, 909], 20: [1, .567, 933] };
const chapterOf = (n) => Math.ceil(n / 10);
if (!isMainThread) {
  const { deep, at, jobs, targets, src, grid, tries, plan, hp } = workerData;
  require('./beat-quest-port-world').use({ items: false, armFoe: false });
  const { Q, seedOf, fight } = require('./beat-quest-port-run'), { journey, pickPerks, held, worn } = require('./beat-quest-port-journey');
  const scale = (h, a) => (b) => Q.beatQuestFoePower(b, { bossHp: h, bossAtk: a, roadHp: 1.4, roadAtk: 1.4 }, true), out = [];
  const grow = (s, n) => {
    const t = structuredClone(s), w = held(t), g = worn(t), c = chapterOf(n) - 2;
    for (const m of t.party.members) for (let l = Q.beatQuestLevelOf(m.exp).lv; l < n; l++) m.exp += Q.beatQuestExpToNext(l);
    if (c > 0) {
      for (const x of t.arms.items) if (w.has(x.uid)) { const top = Math.min(14, x.tier + c); x.plus += 2 * (top - x.tier); x.tier = top; }
      for (const x of t.gear.items) if (g.has(x.uid) && x.armorTier) { const top = Math.min(14, x.armorTier + c); x.plus = (x.plus || 0) + 2 * (top - x.armorTier); x.armorTier = top; }
    }
    if (deep) { // やり込んだ人: Lvを足し、武器と防具をその章でふつうに出るいちばん上のランク・エピック以上・強化の上限・重ねの上限にし、武器の刻印を2つ、覚醒を段の Lv どおりに
      const top = Math.min(14, Math.max(2, chapterOf(n)) + 2), up = (r) => (r === 'L' ? 'L' : 'R');
      for (const m of t.party.members) for (let i = 0, l = Q.beatQuestLevelOf(m.exp).lv; i < deep; i++) m.exp += Q.beatQuestExpToNext(l + i);
      for (const x of t.arms.items) if (w.has(x.uid) && !x.uid.startsWith('gift-')) { x.tier = Math.max(x.tier, top); x.rarity = up(x.rarity); }
      for (const x of t.arms.items) if (w.has(x.uid)) { x.plus = 10 + 2 * (x.tier - 1); x.dup = 6; x.insc = [{ id: 'brace', v: 5 }, { id: 'keen', v: 8 }]; }
      for (const x of t.gear.items) if (g.has(x.uid) && x.armorTier) { x.armorTier = Math.max(x.armorTier, top); x.rarity = up(x.rarity); x.plus = 10 + 2 * (x.armorTier - 1); }
      for (const m of t.party.members) { const lv = Q.beatQuestLevelOf(m.exp).lv, a = lv >= 50 ? 2 : lv >= 30 ? 1 : 0; if (a) { m.aw = a; t.party.awake = { ...(t.party.awake || {}), [Q.beatQuestMemberKey(m)]: a }; } }
    }
    if (plan.perks) pickPerks(t, plan.rate);
    return t;
  };
  for (const [pick, k] of jobs) {
    const measure = (s, opt, settle) => {
      const { no } = opt; let own = 0;
      if (src.includes(no)) for (const n of [0, ...targets]) {
        const t = n ? grow(s, n) : s, F = FOE[no], one = (h, a, i) => {
          const r = { dealt: 0, turns: 0, frac: 0, hits: 0 };
          const trace = (x, y, now) => { if (x.foe.kind !== 'boss') return; r.dealt += Math.max(0, x.foe.hp - y.foe.hp); if (now.who === 'ally') r.turns++; const f = y.log.slice(x.log.length).find((v) => v.k === 'foe'); if (f) f.vs.forEach((v, j) => { if (v > 0) { r.frac += v / x.members[j].hpMax; r.hits++; } }); };
          const observe = (b) => { if (b.foe.kind === 'boss' && !r.hpMax) { r.hpMax = b.members.reduce((q, m) => q + m.hpMax, 0) / b.members.length; r.pow = b.members.reduce((q, m) => q + Math.max(m.pow, m.wise), 0) / b.members.length; r.rank = Math.max(...b.members.flatMap((m) => Object.values(m.wt || {}).map((v) => v.rank || 0))); r.lv = b.members[0].lv; } };
          let end; try { end = fight(structuredClone(t), { ...opt, seed: seedOf(k, no, 7, i), mod: scale(F[0] * h, F[1] * a), trace, observe }, settle); } catch (e) { if (!/手番が終わらない/.test(e.message)) throw e; end = { win: false, rounds: 0 }; } // 600番で決着しない戦いは、勝てなかった扱い
          return { ...end, ...{ dealt: r.dealt, turns: r.turns, frac: r.frac, hits: r.hits, hpMax: r.hpMax, pow: r.pow, rank: r.rank, lv: r.lv } };
        };
        // 攻めの伸びは、倒しきれない硬さの敵に与えた量で比べる
        const d = [0, 1].map((i) => one(no > 10 ? 8 : 2, no > 10 ? .3 : 1, i)), dpr = d.reduce((q, r) => q + r.dealt, 0) / d.reduce((q, r) => q + r.turns, 0);
        if (!n) { own = dpr; continue; }
        const h = (hp || 1) * (no > 10 ? 1.30 + .028 * (no - 11) : 1 + .054 * (no - 1)) * dpr / own, list = (at ? at[n].map((v) => (v / F[2]) ** 2 / h) : grid).map((a) => Array.from({ length: tries }, (_, i) => one(h, a, i)));
        out.push({ no, n, h, off: dpr / own, hpMax: d[0].hpMax, pow: d[0].pow, rank: d[0].rank, lv: d[0].lv, win: list.map((l) => l.filter((r) => r.win).length / tries), frac: list.map((l) => l.reduce((q, r) => q + r.frac, 0) / Math.max(1, l.reduce((q, r) => q + r.hits, 0))), rounds: list.map((l) => l.filter((r) => r.win).map((r) => r.rounds)) });
      }
      return fight(s, { ...opt, mod: scale(.4, .05) }, settle);
    };
    journey(pick, { ...plan, measure, measureFrom: Math.min(...src) }, k, Math.max(...src));
  }
  parentPort.postMessage(out);
} else {
  const { picks } = require('./beat-quest-port-journey'), J = 4, list = Array.from({ length: +arg('samples', 1) }, (_, k) => picks.map((p, i) => [p, k * 8 + i])).flat();
  const who = arg('who', 'std'), plan = { rate: +arg('rate', who === '60' ? .6 : .8), ex: true, laps: who === '60' ? 6 : 3, practice: 3, forge: true, perks: true, armorForge: true, lifeFromPort: true };
  const AT = arg('at') && JSON.parse(arg('at')); // { 話: [点, …] }
  const src = arg('src', '13,16,17,19,20').split(',').map(Number), targets = AT ? Object.keys(AT).map(Number) : arg('to', '20,30,60,90,120').split(',').map(Number), grid = arg('grid', '1,1.6,2.4,3.6,5.5,8.5,13,20,31').split(',').map(Number);
  Promise.all(Array.from({ length: J }, (_, j) => new Promise((ok, no) => {
    const w = new Worker(__filename, { workerData: { deep: +arg('deep', 0), at: AT, plan, src, targets, grid, tries: +arg('tries', 2), hp: +arg('hp', 0), jobs: list.filter((_, i) => i % J === j) } });
    w.on('message', ok); w.on('error', no);
  }))).then((parts) => {
    const all = parts.flat(), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, res = {};
    if (AT) {
      console.log('話 | 点ごとの 勝率% / 1発の割合% / ラウンド');
      for (const n of targets) { const A = all.filter((r) => r.n === n); console.log(n + ' | ' + AT[n].map((v, i) => { const w = A.flatMap((r) => r.rounds[i]); return `${v}: ${(100 * mean(A.map((r) => r.win[i]))).toFixed(0)}/${(100 * mean(A.map((r) => r.frac[i]))).toFixed(0)}/${w.length ? mean(w).toFixed(1) : '—'}`; }).join(' | ')); }
      return;
    }
    console.log('話 | 味方の点(ボスごと) | 味方の点(幾何平均) | 攻めの伸び | 5割の時の1発の割合% | ラウンド | 隊 Lv・ライフ・攻撃・技ランク');
    for (const n of targets) {
      const pts = [], fr = [], ro = [];
      for (const no of src) {
        const L = all.filter((r) => r.n === n && r.no === no), w = grid.map((_, i) => mean(L.map((r) => r.win[i])) * 100); let at = null, u = 0;
        for (let i = 1; i < w.length && at === null; i++) if (w[i - 1] >= 50 && w[i] < 50) { u = (w[i - 1] - 50) / (w[i - 1] - w[i]); at = grid[i - 1] * (grid[i] / grid[i - 1]) ** u; const f = (j) => mean(L.map((r) => r.frac[j])); fr[pts.length] = f(i - 1) + (f(i) - f(i - 1)) * u; ro.push(...L.flatMap((r) => r.rounds[i - 1])); }
        pts.push(at ? FOE[no][2] * Math.sqrt(mean(L.map((r) => r.h)) * at) : null);
      }
      if (targets.length === 1 && n === 1) { console.log('その話の隊のまま: ' + src.map((x, i) => x + ':' + (pts[i] ? pts[i].toFixed(0) : '—') + '(1発' + (100 * (fr[i] || 0)).toFixed(0) + '%)').join(' ')); continue; }
      const ok = pts.filter(Boolean), A = all.filter((r) => r.n === n), g = Math.exp(mean(ok.map(Math.log)));
      res[n] = Math.round(g);
      console.log([n, pts.map((x) => (x ? x.toFixed(0) : '—')).join('・'), g.toFixed(0), mean(A.map((r) => r.off)).toFixed(2), (100 * mean(fr.filter(Number.isFinite))).toFixed(0), ro.length ? mean(ro).toFixed(1) : '—', [mean(A.map((r) => r.lv)).toFixed(0), mean(A.map((r) => r.hpMax)).toFixed(0), mean(A.map((r) => r.pow)).toFixed(0), Math.max(...A.map((r) => r.rank))].join('・')].join(' | '));
    }
  }).catch((e) => { console.error(e); process.exitCode = 1; });
}
