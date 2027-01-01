#!/usr/bin/env node
// 武器の熟練の試練(24種類 × Lv.30・50・100)に、計算の遊び手がどれだけ勝てるかを、本体の計算で測る。本体のファイルは変えず、読む時だけ公開の印を入れる。保存・通信なし。
//   node tools/mode/beat-quest-jukuren-shiren.js [--kinds katana,axe] [--seeds 20] [--no 20](隊の育ちと武器は、その話の頃)
//   --goal 4 --rounds 12 … 刀の Lv.30 の本数とラウンドを、測る間だけ替える(--kinds katana と一緒に使う)
//   出す数: 勝った割合(苦手/中/上手い。1曲の MARVELOUS の割合が 40・75・97%)・届いた数の平均 / 目標・かかったラウンド
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads'), R = require('path').resolve(__dirname, '../..'), SKILL = [40, 75, 97], N = 4;
if (isMainThread) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, seeds = Number(arg('seeds', 20)), t0 = Date.now();
  Promise.all(Array.from({ length: N }, (_, part) => new Promise((ok, ng) => { const w = new Worker(__filename, { workerData: { part, seeds, kinds: arg('kinds', ''), no: Number(arg('no', 20)), goal: Number(arg('goal', 0)), rounds: Number(arg('rounds', 0)) } }); w.on('message', ok); w.on('error', ng); }))).then((P) => {
    for (const k of Object.keys(P[0])) for (const lv of [30, 50, 100]) { const row = SKILL.map((m) => { const L = P.flatMap((o) => o[k][`${lv}/${m}`]), a = (f) => L.reduce((n, x) => n + f(x), 0) / L.length; return [Math.round(a((x) => x.win) * 100), a((x) => x.n).toFixed(1), a((x) => x.r).toFixed(1), L[0].goal, L[0].rounds, [...new Set(L.filter((x) => !x.win).map((x) => x.why))].join('・')]; }); console.log(`${k} ${lv}`.padEnd(15), `勝ち ${row.map((x) => x[0] + '%').join(' / ')}`.padEnd(28), `数 ${row.map((x) => x[1]).join('/')} ÷ ${row[0][3]}`.padEnd(26), `ラウンド ${row.map((x) => x[2]).join('/')} ÷ ${row[0][4]}`, row.map((x) => x[5]).join(' | ')); }
    console.log(`${seeds}種・${Math.round((Date.now() - t0) / 1000)}秒`);
  }).catch((e) => { console.error(e); process.exitCode = 1; }); return;
}
require('./beat-quest-port-world').use({ text: [['39-beat-quest-jukuren.jsx', /const BEAT_QUEST_JUKUREN_ON = false/, 'const BEAT_QUEST_JUKUREN_ON = true'],
  ...(workerData.goal ? [['39-beat-quest-jukuren-kinds.jsx', /'3本', '8本'/, `'${workerData.goal}本', '8本'`]] : []), ...(workerData.rounds ? [['39-beat-quest-jukuren-trial.jsx', /rounds: \[14, 19, 22\]/, `rounds: [${workerData.rounds}, 19, 22]`]] : [])] }); process.env.BQ_ALL31 = '1';
const { Q, seedOf, key, equipment } = require('./beat-quest-port-run'), { fixed, levelOf } = require('./beat-quest-port-teams'), { part, seeds, no } = workerData, KINDS = workerData.kinds ? workerData.kinds.split(',') : Object.keys(Q.BEAT_QUEST_SHIREN), TRIO = ['Mocchi', 'Tiger', 'Suezo'];
const mix = (t) => { let h = 1779033703; for (let i = 0; i < t.length; i++) { h = Math.imul(h ^ t.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const teamOf = (k, n) => { const can = Object.keys(Q.BEAT_QUEST_ARM_CAN).filter((sp) => Q.BEAT_QUEST_ARM_CAN[sp].includes(k)), own = TRIO.filter((sp) => can.includes(sp)), a = own.length ? own[n % own.length] : can[n % can.length]; return [a, ...TRIO.filter((x) => x !== a)].slice(0, 3); };
const play = (k, lv, m, n) => {
  const team = teamOf(k, n), s = fixed(no, 3, 0, 'lap', team, levelOf(no)), items = [], me = s.party.members[0];
  team.forEach((sp, i) => { const can = Q.BEAT_QUEST_ARM_CAN[sp], four = i ? can.slice(0, 4) : [k, ...can.filter((f) => f !== k)].slice(0, 4); four.forEach((form, j) => items.push({ uid: `j${i}-${j}`, form, tier: 4, rarity: 'U', plus: 8, dup: 1 })); s.armWield[key(s.party.members[i])] = four.map((_, j) => `j${i}-${j}`); });
  Object.assign(s, { arms: Q.beatQuestNormalizeArms({ items, gifts: [] }), jukuren: Q.beatQuestNormalizeJukuren({ v: 1, exp: { [key(me)]: { [k]: Q.beatQuestJukurenTotal(lv) } }, won: lv > 30 ? { [key(me)]: { [k]: lv === 100 ? 50 : 30 } } : {} }), jukurenOk: true }); equipment(s);
  const why = Q.beatQuestShirenWhy(s, key(me), k); let b = Q.beatQuestShirenBattle(s, key(me), k, seedOf(n, no, 7)); if (!b) throw Error(`${k} ${lv}: ${why}`); let flip = 0, turns = 0;
  while (!b.over) {
    if (++turns > 400) throw Error('終わらない ' + k); const now = Q.beatQuestTurnNow(b), T = b.trial, ready = now.who === 'ally' && Q.beatQuestExReady(b); if (ready && ready.length) { b = Q.beatQuestExFire(b, ready); continue; }
    const g = mix(`${n}|${m}|${k}|${b.round}|${now.who === 'ally' ? now.i : 'f'}`); let c = 0; for (let x = 0; x < 24; x++) if (g() < m / 100) c++; const q = c / 24, rate = Math.min(1, q + (1 - q) * 0.55); let id = null;
    if (now.who === 'ally') { const a = b.members[now.i], can = a.techs.map((x) => Q.beatQuestTechById(a.sp, x, a)).filter((t) => t && Q.beatQuestTechCost(t) <= a.guts && !Q.beatQuestTechLocked(b, a, t));
      if (now.i === T.i) { const light = can.filter((t) => t.guts <= 30), L = light.length ? light : can, arm = L.filter((t) => !t.jkt), jk = L.filter((t) => t.jkt); id = k === 'scythe' && !T.show ? null : k === 'cannon' ? (arm[0] || jk[0])?.id : arm.length && jk.length ? (flip++ % 2 ? jk.at(-1) : arm[0]).id : L[0]?.id; }
      else if (k === 'tome') { const used = b.jk.find((o) => o.i === T.i && o.k === k).S.pk || []; id = (can.find((t) => !used.includes(`${now.i}:${t.id}`)) || can[0])?.id; }
      else { const cheap = can.filter((t) => !t.help).sort((x, y) => x.guts - y.guts); id = (['flute', 'staff', 'sword'].includes(k) ? cheap[0] : cheap.at(-1))?.id || can[0]?.id; } id = id || Q.BEAT_QUEST_REST_ID; }
    b = Q.beatQuestTurnApply(b, id === Q.BEAT_QUEST_REST_ID ? 0 : { rate, crit: false, marv: q, just: q * 0.3, mJ: c, nJ: 24, done: true, allMarv: c === 24 }, id);
    for (const x of b.members) if (!Number.isFinite(x.hp) || !Number.isFinite(x.guts)) throw Error('数が壊れた ' + k);
  }
  const e = Q.beatQuestRunSettle(b); if (!e.run.ended || e.run.exp) throw Error('精算 ' + k);
  return { win: b.over === 'win' ? 1 : 0, n: b.trial.n, r: b.round, goal: b.trial.goal, rounds: b.trial.rounds, why: b.over };
};
const out = {}; for (const k of KINDS) { out[k] = {}; for (const lv of [30, 50, 100]) for (const m of SKILL) { const L = out[k][`${lv}/${m}`] = []; for (let n = 0; n < seeds; n++) if (n % N === part) L.push(play(k, lv, m, n)); } } parentPort.postMessage(out);
