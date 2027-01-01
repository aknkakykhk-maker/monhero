// 1つずつの効き目を測る: その効果を「付けた時」と「付けない時」で、同じ種の戦いを比べる。本体のファイルは変えず、読む時だけ差し込む
//   node docs/progress/beat-quest-jukuren-2027-01-01/mihon/kouka.js [--kind katana|gauntlet|bell|bow] [--set old|new] [--seeds 16] [--only 1,8,all100] [--json 出す所]
// 1つずつ: 「その Lv. で覚えた時」−「覚える直前」。だから、先に覚えた物との組み合わせも入っている(覚えた時に遊ぶ人が感じる差)
// 戦い: 3話ぶんの敵(第12・16・20話)を相手に、1話 = 3・3・7ラウンドの3戦。EXゲージと「剣気」は次の戦いへ残る。敵は倒れない(倒れる頃で長さを決めた)。刀を使う子1体 + 熟練なしの仲間2体
//   --tuyosa … 隊の強さ。1体だけがその武器を育てた隊が、敵のライフと攻撃を同じ割合で上げていって半分勝てる所(物語を通しで本当に戦う)
//   刀を使う子は、武器の刀の技と熟練の技を交互に使い、ガッツが足りない時はほかの技かためる。技のランクは熟練Lv. に合わせて上げる。隊の Lv. は11〜15(常時の行だけ、熟練Lv. に合わせて30・60)
// 腕前: 1曲24音の MARVELOUS を割合 40%・75%・97% で引く(全部 MARVELOUS なら ×1.8)。成績 = 割合 + 残り × 0.55
// 数: どれも「その子1体の働き」を 100% とした増え方。与ダメージは隊ぜんぶの差 ÷ その子のダメージ(仲間へ渡す働きも入る)。被ダメージは、隊ぜんぶの(受けた分 − 戻った分)の差 ÷ 1体ぶん。鈴の子は攻撃しないので、与ダメージは仲間1体ぶんを 100% とする。手数は隊ぜんぶの与ダメージから
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads'), fs = require('fs'), R = require('path').resolve(__dirname, '../../../..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const KIND = isMainThread ? arg('kind', 'katana') : workerData.kind, HOKA = require('./kouka-hoka.js'), N20 = require('./kouka-20.js'); for (const x of ['TEAMS', 'SAME', 'SETS']) Object.assign(HOKA[x], N20[x]); const IS20 = !!N20.KINDS[KIND];
const PWR = isMainThread ? process.argv.includes('--tuyosa') : workerData.power;
const SKILL = [40, 75, 97], TEAMS = PWR ? HOKA.SAME[KIND] : { katana: [['Eiki', 'Tiger', 'Snegurochka'], ['KenshiMocchi', 'Mocchi', 'Yaobikuni'], ['Zan', 'Tiger', 'Undine']], ...HOKA.TEAMS }[KIND], NOS = [12, 16, 20], ROUNDS = [3, 3, 7];
// 新しい刀の数(kinds.js の文と同じ)
const VAL = { need: 5, need30: 4, need50: 3, b1: .05, b8: .05, b30: .1, b50: .05, two: .15, t18: .05, j26: .05, c34: .05, m40: .08, g43: 8, t46: .18, k55: 1, n64: .1, j68: .08, h81: .04, t87: .05, c94: .03, over: .005 };
const SETS = KIND !== 'katana' ? HOKA.SETS[KIND] : {
  old: { traits: [1, 8, 18, 23, 26, 34, 40, 43, 55, 68, 81, 94], stat: { 3: ['atk', 2], 10: ['atk', 3], 20: ['atk', 3], 28: ['atk', 4], 37: ['atk', 4], 46: ['atk', 4], 60: ['atk', 5], 87: ['spd', 1] } },
  new: { traits: [1, 8, 18, 23, 26, 30, 34, 40, 43, 46, 50, 55, 64, 68, 72, 81, 87, 94, 100], stat: { 3: ['atk', 8], 20: ['atk', 8], 37: ['atk', 9] } },
};
if (!isMainThread) {
  const JXS = require('./kouka-hoka.js').JXS; // 手甲・鈴・弓
  const JKS = () => { // この中身は、ビートクエストの計算と同じ所で動く。m.jk … { set, on: {Lv: 1}, rank }
    const V = JKV, on = (m, lv) => !!(m.jk && m.jk.on[lv]), kat = (t) => !!(t && t.from === 'arm' && t.form === 'katana'), jt = (t) => !!(t && t.jkt), nw = (m) => m.jk && m.jk.set === 'new';
    const back = (m, v) => { if (v > 0 && Number.isFinite(m.guts)) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + v); };
    return { cfg: null,
      // 「剣気」が満ちている時の一撃か(new)
      full(m) { return on(m, 1) && (m.ki || 0) >= (on(m, 50) ? V.need50 : on(m, 30) ? V.need30 : V.need); },
      rate(st, i, t, p) { const m = st.members[i]; let v = 0; if (kat(t) && m.jk && !nw(m)) { if (on(m, 1) && !m.first) v += 20; if (on(m, 8) && m.miss) v += 10; if (on(m, 23)) v += 5 * Math.min(4, m.seen || 0); } if (st.jkRate && st.jkRate.i !== i) v += st.jkRate.v; return v; },
      // 必ず出す。k … 抽選の結果(0・1・2)
      sure(st, i, m, t, p, k) { if (!m.jk || !kat(t)) return k; if (!nw(m)) return on(m, 94) && !k && p.mJ / p.nJ >= .9 ? 1 : k; return this.full(m) ? Math.max(1, k) : k; },
      cdmg(st, i, t) { const m = st.members[i]; if (!kat(t) || !m.jk) return 0; if (nw(m)) return 0; return (on(m, 34) ? .06 * Math.min(3, m.cs || 0) : 0) + (on(m, 81) && st.jkLife >= .7 ? .15 : 0) + .01 * (m.jk.over || 0); },
      dmg(st, i, t, crit) { const m = st.members[i] ; let v = st.jkMate && st.jkMate.i !== i ? 1 + st.jkMate.v : 1; { const f = st.members.find((x) => x.jk && x.jk.flat); if (f && (['bell', 'fan', 'flute', 'baton', 'flag', 'tome'].includes(f.jk.kind) ? st.members[i] === st.members.find((x) => !x.jk) : f === m || f.jk.tri)) v *= 1 + f.jk.flat; } // 物差し: ただ1体のダメージが増える
        if (!m.jk || !t) return v;
        if (jt(t) && crit) v *= 1 + m.jk.fx; if (!kat(t)) return v;
        if (!nw(m)) { if (on(m, 68) && m.afterJ && !jt(t)) v *= 1.1; return v; }
        if (this.full(m)) v *= 1 + V.b1 + (on(m, 8) ? V.b8 : 0) + (on(m, 30) ? V.b30 : 0) + (on(m, 50) ? V.b50 : 0); if (this.full(m) && on(m, 100)) v *= 1 + V.two;
        if (on(m, 64) && m.nb) v *= 1 + V.n64; if (on(m, 26) && jt(t)) v *= 1 + V.j26; if (on(m, 34) && m.wasCrit) v *= 1 + V.c34; if (on(m, 68) && m.afterJ && !jt(t)) v *= 1 + V.j68; if (on(m, 81) && st.jkLife >= .5) v *= 1 + V.h81; if (on(m, 94) && crit) v *= 1 + V.c94;
        v *= 1 + V.over * (m.jk.over || 0);
        return v; },
      take(st, j) { const m = st.members[j], F = st.members.find((x) => x.jk && x.jk.flatT); return (F ? 1 - F.jk.flatT : 1) * (1 - (m.soft || 0)) * (on(m, 87) && nw(m) && m.cut ? 1 - V.t87 : 1); },
      after(st, i, t, crit) { const m = st.members[i], g = Number(t.guts) || 0; if (st.jkRate && st.jkRate.i !== i) st.jkRate = null; if (st.jkMate && st.jkMate.i !== i) st.jkMate = null; if (!m.jk) return;
        if (kat(t)) { const blow = nw(m) && this.full(m);
          if (!nw(m)) { if (on(m, 18) && m.wasCrit) back(m, Math.round(g * .2)); if (on(m, 26) && jt(t)) back(m, 2);
            if (crit) { m.cs = (m.cs || 0) + 1; m.seen = 0; m.miss = 0; if (on(m, 40)) st.jkRate = { i, v: 10 }; if (on(m, 43)) m.soft = .1; if (on(m, 55) && Number.isFinite(m.x)) m.x = Math.min(100, m.x + 3); } else { m.cs = 0; m.miss = 1; } }
          else { if (on(m, 1)) m.ki = blow ? (on(m, 55) ? V.k55 : 0) : Math.min(5, (m.ki || 0) + 1 + (on(m, 72) && jt(t) ? 1 : 0)); m.cut = 1; if (blow && on(m, 46)) { const w = st.members.filter((x) => x.hp > 0).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0]; if (w) w.soft = Math.max(w.soft || 0, V.t46); } if (blow && on(m, 43)) back(m, V.g43); m.nb = blow ? 1 : 0;
            if (crit) { if (on(m, 40)) st.jkMate = { i, v: V.m40 }; if (on(m, 18)) m.soft = Math.max(m.soft || 0, V.t18);} }
          m.first = 1; m.wasCrit = crit ? 1 : 0; }
        m.afterJ = jt(t) ? 1 : 0; },
      hurt(st, j, to) { for (const k of new Set([j, to])) { if (k < 0) continue; const m = st.members[k]; m.soft = 0; m.seen = (m.seen || 0) + 1; if (nw(m) && on(m, 23) && m.kr !== st.round) { m.kr = st.round; m.ki = Math.min(5, (m.ki || 0) + 1); } } },
    };
  };
  const A = '39-beat-quest-arm.jsx', T = '39-beat-quest-turn.jsx'; let hits = 0; const put = (file, re, to) => [file, re, (...x) => { hits++; return typeof to === 'function' ? to(...x) : to; }];
  const L = [
    put(T, /\|\$\{i\}\|\$\{st\.log\.length\}`\) % 10000/, () => '|${i}`) % 10000'), // 前後で抽選がずれないように、記録の長さを種から外す
    put(A, /const beatQuestArmRoundEnd = \(st\) => \{/, (x) => `const JKV = ${JSON.stringify(workerData.V)}; const JK = (${JKS.toString()})(); const JXV = ${JSON.stringify(HOKA.VAL)}; const JX = (${JXS.toString()})(); const JY = (${N20.HOOKS.toString()})();\n${x} JX.round(st); JY.round(st);`), put(A, /(const beatQuestArmCarry = )/, (x) => `beatQuestArmRoundEnd.JK = JK;\n${x}`),
    put(A, /\* beatQuestExTake\(st, j\) \*/, () => '* beatQuestExTake(st, j) * JK.take(st, j) * JX.take(st, j) * JY.take(st, j) *'), put(A, /  return c\.moved;\n\};/, () => '  JK.hurt(st, j, c.to); JX.hurt(st, j, c.to, e); JY.hurt(st, j, c.to); return c.moved;\n};'),
    put(T, /\+ beatQuestExCrit\(st, now\.i\)/, (x) => `${x} + JK.rate(st, now.i, t, p)`), put(T, /  if \(k === 2\) chance = 100; else if/, (x) => `  k = JK.sure(st, i, m, t, p || {}, k);\n${x}`),
    put(T, /const hit = crit2 && crit2\.k > 0 \? Math\.round\(dmg0 \* crit2\.mul\) : dmg0;/, () => 'const hit = Math.round((critHit ? dmg0 * (crit2.mul + JK.cdmg(st, now.i, t)) : dmg0) * JK.dmg(st, now.i, t, critHit) * JX.dmg(st, now.i, t, critHit) * JY.dmg(st, now.i, t, critHit));'),
    put(T, /    if \(st\.armed && t\) \{ const hit = st\.dealt - dealt0;/, (x) => `    if (st.armed && t) JK.after(st, now.i, t, critHit);\n    if (st.armed && t) JX.after(st, now.i, t, st.dealt - dealt0);\n    if (st.armed && t) JY.after(st, now.i, t, st.dealt - dealt0);\n${x}`),
    put(T, /      if \(st\.armed\) beatQuestArmRoundEnd\(st\);/, (x) => `${x}\n      if (st.foe.hp <= 0) { beatQuestPortRevive(st); if (st.foe.hp <= 0) { st.killed = true; if (!beatQuestBossOverkill(st)) st.over = 'win'; } }`), // ラウンドの始めの追い打ちで倒した時
    put(T, /\* hm\(i\) \*/, () => '* hm(i) * JX.seen(m) * JY.aim(st, m) *'), put(T, /\|aim`\) % 10000/, () => '|aim|${st.run && st.run.seed}|${st.run && st.run.step}`) % 10000'), // 敵の狙いの抽選は、本体ではボスとラウンドだけで決まる。種ごとに替えて平均にする
    put(T, /beatQuestArmFoeDone\(st\);/, (x) => `${x} JY.foe(st);`), put(T, /st\.round \+= 1;[^\n]*?st\.queue = beatQuestTurnOrder\(st\);/, (x) => `${x} JY.order(st);`), put(T, /if \(now\.who === 'ally' && techId === BEAT_QUEST_REST_ID\) \{/, (x) => `${x} JY.rest(st, now.i);`),
    put(A, /  const moved = to < 0 \? 0/, (x) => `  if (to < 0) { const q = JX.guard(st, j); if (q) { to = q.k; v = q.v; } }\n${x}`),
  ];
  require(R + '/tools/mode/beat-quest-port-world').use({ text: L }); process.env.BQ_ALL31 = '1';
  const { Q, seedOf, key, begin } = require(R + '/tools/mode/beat-quest-port-run'), { fixed, levelOf } = require(R + '/tools/mode/beat-quest-port-teams'), J = require('./kinds.js');
  if (hits < L.length) throw Error(`差し込めたのは ${hits} / ${L.length} か所`);
  const mix = (t) => { let h = 1779033703; for (let i = 0; i < t.length; i++) { h = Math.imul(h ^ t.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
  const S0 = {}, base = (no, ti, tl) => S0[no + '/' + ti + '/' + tl] || (S0[no + '/' + ti + '/' + tl] = (() => { const team = TEAMS[ti], s = fixed(no, 3, 0, 'story', team, tl || levelOf(no)), items = [];
    team.forEach((sp, i) => { const can = Q.BEAT_QUEST_ARM_CAN[sp], four = i ? can.slice(0, 4) : [KIND, KIND, ...can.filter((f) => f !== KIND)].slice(0, 4); four.forEach((form, j) => items.push({ uid: `j${i}-${j}`, form, tier: 4, rarity: 'U', plus: 8, dup: 1 })); s.armWield[key(s.party.members[i])] = four.map((_, j) => `j${i}-${j}`); });
    s.arms = Q.beatQuestNormalizeArms({ items, gifts: [] }); return s; })());
  const begun = {}, start = (no, ti, n, tl) => structuredClone(begun[no + '/' + ti + '/' + n + '/' + tl] || (begun[no + '/' + ti + '/' + n + '/' + tl] = begin(base(no, ti, tl), { mode: 'story', no, seed: seedOf(n, no, 5) })));
  const wear = (h, i, c) => { // 熟練の中身を、その子へ付ける
    const a = h.wt[`wa:j${i}-0`], k = h.wt[`wa:j${i}-1`]; if (!a || !k) throw Error('武器の技が無い ' + KIND + ' ' + h.sp); const [pw, gu, fx] = J.RANKS[KIND][c.rank - 1], grow = 1.5; // 熟練の技: 2本目の刀の技の場所へ入れる。今の刀の技と同じだけ育っているとみなす
    Object.assign(a, { power: Math.round([14, 19, 26, 35, 45][c.rank - 1] * grow), guts: [18, 23, 29, 37, 46][c.rank - 1], rank: c.rank, armRole: {} }); // 武器の刀の技: 同じランクの、効果の付かない技
    Object.assign(k, { power: Math.round(pw * grow), guts: gu, rank: c.rank, armRole: {}, jkt: 1 }); if (c.jt === 0) Object.assign(k, { power: Math.round([13, 18, 24, 32, 42][c.rank - 1] * grow), armRole: { crit: [25, 30, 35, 40, 45][c.rank - 1] }, jkt: 0 }); // 比べる相手: 同じランクの、今の「クリティカル率」の刀の技
    if (IS20) N20.wear(KIND, a, k, c); else if (KIND !== 'katana') { const q = c.rank - 1, role = { gauntlet: { cover: [.3, .4, .5, .6, .7][q], turns: 2 }, bell: { regen: [.05, .07, .09, .12, .15][q], turns: 3 }, bow: { pierce: [.15, .2, .25, .3, .35][q], turns: 0 } }[KIND]; const real = { gauntlet: [[8, 16], [13, 21], [18, 27], [24, 35], [32, 44]], bell: [[0, 16], [0, 21], [0, 26], [0, 34], [0, 42]], bow: [[14, 18], [19, 23], [26, 29], [35, 37], [45, 46]] }[KIND][q], now = { power: Math.round(real[0] * grow), guts: real[1], armRole: role }; Object.assign(a, now); if (c.jt === 0) Object.assign(k, { ...now, armRole: KIND === 'bell' ? { heal: [.12, .16, .2, .26, .32][q], turns: 0 } : role }); else if (KIND === 'bell') k.armRole = { heal: J.RANKS.bell[q][3] / 100, turns: 0 }; } // ほかの種類: 武器の技は、本体の同じランクの技(手甲 かばう・鈴 毎ラウンド回復と、比べる相手は全員を一度に回復・弓 防御無視)。ランク5は伸びを1つ先へ延ばした数
    h.techs = [`wa:j${i}-0`, `wa:j${i}-1`, ...h.techs.filter((x) => x !== `wa:j${i}-0`)].slice(0, 4);
    for (const [s, v] of Object.entries(c.stat || {})) if (s === 'atk') for (const q of ['atk', 'pow', 'wise']) h[q] += v; else if (s === 'spd') h.speed += v; else if (s === 'def') { h.tough += v; h.def += v; } else if (s === 'hp') { h.hpMax += v; h.hp += v; }
    h.jk = { kind: KIND, set: c.set, on: Object.fromEntries((c.on || []).map((x) => [x, 1])), fx: fx / 100, fx2: (J.RANKS[KIND][c.rank - 1][3] || 0) / 100, over: c.over || 0, flat: c.flat || 0, flatT: c.flatT || 0, tri: c.tri || 0 };
  };
  const fight = (no, ti, n, rounds, mv, c, keep) => {
    let b = start(no, ti, n, c.tl); const h = b.members[0]; b.members.forEach((m, i) => { m.x = keep ? keep.x[i] : Q.beatQuestRng(seedOf(n, no, 31 + i))() * 99; }); h.ki = keep ? keep.ki : n % 5; b.foe.hpMax = b.foe.hp = 1e9;
    wear(h, 0, c); HOKA.begin(h, keep && keep.h, c, n); N20.begin(b, h, keep && keep.h, c);
    const FL = KIND === 'katana' ? .6 : .35, o = { heal: 0, own: 0, all: 0, take: 0, crit: 0, use: 0, rest: 0, ex: 0 }; let turns = 0;
    while (!b.over && b.round <= rounds && turns++ < 200) {
      const now = Q.beatQuestTurnNow(b); b.jkLife = Math.max(0, 1 - (b.round - 1) / rounds); const ready = now.who === 'ally' && Q.beatQuestExReady(b), d0 = b.dealt, L0 = b.log.length; let after;
      const rng = mix(`${n}|${no}|${mv}|${b.round}|${now.who === 'ally' ? now.i : 'f'}`); let u = 0; for (let x = 0; x < 24; x++) if (rng() < mv / 100) u++; const q = u / 24, rate = Math.min(1, q + (1 - q) * .55 + (b.jr && now.who === 'ally' && now.i !== b.jr.i ? HOKA.VAL.b34 : 0)), hp0 = b.members.reduce((x, m) => x + m.hp, 0), tk0 = o.take;
      b.jkRt = rate; if (b.jr) b.jr.cap = q + (1 - q) * .55 + HOKA.VAL.b34 > 1;
      if (ready?.length) { after = Q.beatQuestExFire(b, ready); if (ready.includes(0)) o.ex++; } else { let id = null; if (now.who === 'ally') { const m = b.members[now.i]; const M = { ...m, techs: m.techs.filter((t) => !Q.beatQuestTechLocked(b, m, Q.beatQuestTechById(m.sp, t, m))) }; if (now.i === 0) { const two = ['wa:j0-0', 'wa:j0-1'].filter((t) => m.wt[t].guts <= m.guts && !Q.beatQuestTechLocked(b, m, m.wt[t])); id = two.length === 2 ? two[(m.turn2 = ((m.turn2 || 0) + 1)) % 2] : two[0] || Q.beatQuestPickTechFor(M, rate); o.rest += id === Q.BEAT_QUEST_REST_ID ? 1 : 0; } else id = Q.beatQuestPickTechFor(M, rate); }
        after = Q.beatQuestTurnApply(b, id === Q.BEAT_QUEST_REST_ID ? 0 : { rate, crit: false, marv: q, just: q * .3, mJ: u, nJ: 24, done: true, allMarv: u === 24 }, id); }
      const d = after.dealt - d0; o.all += d; if (now.who === 'ally' && now.i === 0) o.own += d; for (const x of after.log.slice(L0)) { if (x.k === 'foe') o.take += x.v; if (x.k === 'ally' && x.i === 0 && x.id) { o.use++; if (x.crit) o.crit++; } }
      o.heal += after.members.reduce((x, m) => x + m.hp, 0) - hp0 + o.take - tk0;
      b = after; for (const m of b.members) { if (!Number.isFinite(m.hp) || !Number.isFinite(m.guts)) throw Error('数が壊れた'); m.hp = Math.max(m.hp, Math.round(m.hpMax * FL)); } b.foe.hp = 1e9; if (b.over === 'lose') b.over = null;
    } return [o, { x: b.members.map((m) => m.x), ki: b.members[0].ki || 0, h: { uke: b.members[0].uke, yo: b.members[0].yo, bc: b.members[0].bc, ...N20.keep(b.members[0]) } }]; };
  const out = {};
  if (workerData.power) { const { fight: run } = require(R + '/tools/mode/beat-quest-port-run'), turn = Q.beatQuestTurnApply, pick = Q.beatQuestPickTechFor;
    const pool = (m, a) => (IS20 ? N20.pool(m, a) : KIND === 'katana' ? m.ki : KIND === 'gauntlet' ? m.uke : KIND === 'bow' ? m.aim : m.yo) || 0, top = (m, a) => { if (IS20) return N20.top(m, a); const on = (x) => m.jk && m.jk.on[x]; return KIND === 'katana' ? on(1) && pool(m) >= (on(50) ? VAL.need50 : on(30) ? VAL.need30 : VAL.need) : KIND === 'gauntlet' ? pool(m) >= 5 : KIND === 'bow' ? on(30) && pool(m) >= (on(50) ? 2 : 3) : on(50) && (m.bc || 0) + 1 >= (on(100) ? 2 : 3); };
    const count = (D, a, b, now) => { const d = b.dealt - a.dealt, m = a.members[0], L = b.log.slice(a.log.length), my = now.who === 'ally' && now.i === 0; D.all += d; if (my) { D.own += d; if (L.some((x) => /^wa:j0-[01]$/.test(x.id || ''))) { D.shot++; D.sum += pool(m, a); if (top(m, a)) { D.full++; evN++; } } } const f = now.who === 'foe' && L.find((x) => x.k === 'foe'); if (f && f.vs) { D.foe++; if (f.vs[0] > 0) D.hit++; } if (b.over) { D.fights++; D.rounds += b.round; const ev = IS20 && N20.EV.includes(KIND) ? b.zev || 0 : evN; D.ev += ev; if (ev) D.evf++; evN = 0; } }; let evN = 0; // ev … 節目の働きが1戦に何回か / evf … 1回以上出た戦い
    let flip = 0; Q.beatQuestPickTechFor = (m, rate) => { if (!m.jk) return pick(m, rate); const two = ['wa:j0-0', 'wa:j0-1'].filter((t) => m.wt[t].guts <= m.guts && m.techs.includes(t)); return two.length === 2 ? two[flip++ % 2] : two[0] || pick(m, rate); }; // その武器の技と熟練の技を交互に
    for (const [code, c, mv] of workerData.jobs) { const list = [], D = { shot: 0, sum: 0, full: 0, foe: 0, hit: 0, own: 0, all: 0, rounds: 0, fights: 0, ev: 0, evf: 0 };
      for (const no of NOS) for (let ti = 0; ti < TEAMS.length; ti++) for (let n = workerData.from; n < workerData.to; n++) { let last = null, u = 1;
        const mod = (b) => { b.foe = { ...b.foe }; for (const k of ['hpMax', 'hp', 'atk', 'pow', 'wise']) if (Number.isFinite(b.foe[k])) b.foe[k] = Math.round(b.foe[k] * u); { const h = b.members[0]; wear(h, 0, c); h.ki = last ? last.ki : 0; HOKA.begin(h, last, c, 0); N20.begin(b, h, last, c); } return b; };
        Q.beatQuestTurnApply = (b, p, id, act) => { if (!p) return turn(b, p, id, act); const now = Q.beatQuestTurnNow(b), g = mix(`${n}|${no}|${mv}|${b.run.step}|${b.round}|${now.who === 'ally' ? now.i : 'f'}`); let k = 0; for (let x = 0; x < 24; x++) if (g() < mv / 100) k++; const q = k / 24, rt = Math.min(1, q + (1 - q) * .55 + (b.jr && now.who === 'ally' && now.i !== b.jr.i ? HOKA.VAL.b34 : 0)); return turn({ ...b, jkLife: b.foe.hp / b.foe.hpMax, jkRt: rt }, { rate: rt, crit: false, marv: q, just: q * .3, mJ: k, nJ: 24, done: true, allMarv: k === 24 }, id, act); };
        const win = (v, D) => { u = v; last = null; flip = 0; const s = structuredClone(base(no, ti, c.tl)); try { return run(s, { mode: 'story', no, seed: seedOf(n, no, 5), rate: .8, ex: true, vary: true, mod, trace: (a, b, now) => { const h = b.members[0]; if (D) count(D, a, b, now); last = { ki: h.ki || 0, uke: h.uke, yo: h.yo, bc: h.bc, ...N20.keep(h) }; } }).win; } catch (e) { if (/手番が終わらない/.test(e.message)) return false; throw e; } }; /* 600手で決まらない時は負け */
        let lo = Math.log(.2), hi = Math.log(5); for (let x = 0; x < 6; x++) { const mid = (lo + hi) / 2; if (win(Math.exp(mid))) lo = mid; else hi = mid; } win(Math.exp(lo), D); list.push((lo + hi) / 2); } // 種ごとに「勝てる所」を二分で探す
      out[`${code}/${mv}`] = { list, D }; }
    Q.beatQuestTurnApply = turn; Q.beatQuestPickTechFor = pick; parentPort.postMessage(out); return; }
  for (const [code, c, mv] of workerData.jobs) { const s = { heal: 0, own: 0, all: 0, take: 0, crit: 0, use: 0, rest: 0, ex: 0 }; for (const no of NOS) for (let ti = 0; ti < 3; ti++) for (let n = workerData.from; n < workerData.to; n++) { let keep = null; ROUNDS.forEach((r, x) => { const [f, z] = fight(no, ti, n * 3 + x, r, mv, c, keep); keep = z; for (const k in s) s[k] += f[k]; }); } out[code + '/' + mv] = s; }
  parentPort.postMessage(out);
} else {
  const set = arg('set', 'old'), S = SETS[set], seeds = Number(arg('seeds', 24)), only = arg('only', ''), jobsN = 4, t0 = Date.now(), C = {};
  const rk = (lv) => (lv < 15 ? 1 : lv < 30 ? 2 : lv < 50 ? 3 : lv < 100 ? 4 : 5), tl = (lv) => (lv < 30 ? 0 : lv < 60 ? 30 : 60), B = {};
  for (const x of S.traits) { C[x] = { set, rank: rk(x), tl: 0, on: S.traits.filter((y) => y <= x) }; C['<' + x] = { ...C[x], on: S.traits.filter((y) => y < x) }; B[x] = '<' + x; }
  for (const [x, [k, v]] of Object.entries(S.stat)) { C['s' + x] = { set, rank: rk(x), tl: tl(x), stat: { [k]: v } }; C['<s' + x] = { set, rank: rk(x), tl: tl(x) }; B['s' + x] = '<s' + x; }
  for (const lv of [5, 15, 30, 50, 100]) { const on = S.traits.filter((x) => x < lv); C['w' + lv] = { set, rank: rk(lv), tl: 0, on }; C['<w' + lv] = { ...C['w' + lv], jt: 0 }; B['w' + lv] = '<w' + lv; } // 熟練の技そのもの
  for (const lv of [15, 25, 30, 35, 50, 100]) { const st = {}; for (const [x, [k, v]] of Object.entries(S.stat)) if (x <= lv) st[k] = (st[k] || 0) + v; C['all' + lv] = { set, rank: rk(lv), tl: 0, on: S.traits.filter((x) => x <= lv), stat: st }; C['<all' + lv] = { set, rank: rk(lv), tl: 0 }; B['all' + lv] = '<all' + lv; }
  for (const ov of [10, 20, 40, 90]) { C['over' + (100 + ov * 10)] = { ...C.all100, over: ov }; B['over' + (100 + ov * 10)] = 'all100'; } // Lv.100 の後
  C.base = { set, rank: 2, tl: 0 }; C.mono50 = { ...C.base, flat: .5 }; B.mono50 = 'base';
  // 1体だけが育てた時と、3体とも育てた時の比べ(敵に足す分の確かめ)。ひとり … 1体の与ダメージと隊の守り / さんにん … その3体ぶん
  for (const [n, d, t] of [['A', .24, .04], ['B', .55, .11]]) { C['hitori' + n] = { ...C.base, flat: d, flatT: t }; C['sannin' + n] = { ...C.base, flat: d, flatT: 1 - (1 - t) ** 3, tri: 1 }; B['hitori' + n] = B['sannin' + n] = 'base'; }
  const show = only ? only.split(',') : Object.keys(B).filter((x) => !/^(mono50|hitori|sannin)/.test(x)), codes = [...new Set(show.flatMap((c) => [B[c], c]))], same = {}, as = (c) => (same[JSON.stringify(C[c], ['set', 'rank', 'tl', 'on', 'stat', 'atk', 'def', 'hp', 'spd', 'jt', 'over', ...Object.keys(C[c].on || [])])] ||= c), jobs = [...new Set(codes.map(as))].flatMap((c) => SKILL.map((m) => [c, C[c], m])); // 同じ条件は1回だけ測る
  const PW = process.argv.includes('--tuyosa'), LV = (only || 'mono50,all15,all25,all30,all35,all50,all100').split(',');
  if (PW) { jobs.length = 0; for (const c of ['base', ...LV]) for (const m of SKILL) jobs.push([c, { ...C[c], tl: 0, rank: 2 }, m]); }
  Promise.all(Array.from({ length: jobsN }, (_, k) => new Promise((ok, ng) => { const w = new Worker(__filename, { workerData: { kind: KIND, jobs, power: PW, V: VAL, from: Math.floor(seeds * k / jobsN), to: Math.floor(seeds * (k + 1) / jobsN) } }); w.on('message', ok); w.on('error', ng); }))).then((P) => {
    if (PW) { const out = {}, pillar = {}, get = (c, m) => P.flatMap((o) => o[`${c}/${m}`].list), avg = (v) => v.reduce((a, b) => a + b, 0) / v.length;
      for (const c of LV) { out[c] = SKILL.map((m) => { const a = get('base', m), b = get(c, m), d = b.map((x, i) => x - a[i]), e = avg(d), se = Math.sqrt(avg(d.map((x) => (x - e) ** 2)) / d.length); return [Math.exp(avg(a)), Math.exp(avg(b)), se]; });
        pillar[c] = SKILL.map((m) => { const D = {}; for (const o of P) for (const [k, v] of Object.entries(o[`${c}/${m}`].D)) D[k] = (D[k] || 0) + v; return { mean: D.sum / D.shot, full: D.full / D.shot, hit: D.hit / D.foe, own: D.own / D.all, rounds: D.rounds / D.fights, ev: D.ev / D.fights, evf: D.evf / D.fights }; });
        console.log(c.padEnd(8), '隊の強さ', out[c].map(([a, b, e]) => `${(b / a).toFixed(3)}倍(±${e.toFixed(3)})`).join(' '), '| たまり', pillar[c].map((x) => x.mean.toFixed(1)).join('/'), '満ちた技', pillar[c].map((x) => Math.round(x.full * 100) + '%').join('/'), '1戦に', pillar[c].map((x) => x.ev.toFixed(1)).join('/') + '回', '出た戦い', pillar[c].map((x) => Math.round(x.evf * 100) + '%').join('/'), '| 敵の番に被弾', pillar[c].map((x) => Math.round(x.hit * 100) + '%').join('/'), '| ラウンド', pillar[c].map((x) => x.rounds.toFixed(1)).join('/')); }
      console.log(`${KIND}・${set}・${seeds}種 × 3話 × ${TEAMS.length}隊・${Math.round((Date.now() - t0) / 1000)}秒`); if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ set, seeds, skill: SKILL, out, pillar }, null, 1) + '\n'); return; }
    const g = (c, m) => { c = as(c); const o = {}; for (const p of P) for (const [k, v] of Object.entries(p[c + '/' + m])) o[k] = (o[k] || 0) + v; return o; }, rows = {}, f = (v) => (v > 0 ? '+' : '') + v.toFixed(1);
    for (const c of show) { const b = B[c]; rows[c] = SKILL.map((m) => { const x = g(c, m), y = g(b, m); return { d: 100 * (x.all - y.all) / (KIND === 'bell' || (IS20 && N20.KINDS[KIND].help) ? y.all / 2 : y.own), t: 100 * (x.take - y.take - (x.heal - y.heal)) / (y.take / 3), n: 100 * (y.all / x.all - 1), crit: x.crit / x.use, use: x.use, rest: x.rest, ex: x.ex }; });
      console.log(c.padEnd(7), '与', rows[c].map((r) => f(r.d).padStart(6)).join(' '), '| 被', rows[c].map((r) => f(r.t).padStart(6)).join(' '), '| 手数', rows[c].map((r) => f(r.n).padStart(5)).join(' '), '| クリ', rows[c].map((r) => Math.round(r.crit * 100) + '%').join(' ')); }
    console.log(`${set}・${seeds}種 × 3話 × 3隊 × 3戦・${Math.round((Date.now() - t0) / 1000)}秒`); if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ set, seeds, skill: SKILL, rows }, null, 1) + '\n');
  }).catch((e) => { console.error(e); process.exitCode = 1; });
}
