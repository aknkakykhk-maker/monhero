#!/usr/bin/env node
// ビートクエストのバランスの試算(資料用・ゲーム本体は変えない)。
// 本体の計算(39-beat-quest.jsx・39-beat-quest-turn.jsx)をそのまま読み込み、成績・レベル・段ごとに遠征を回して勝率を出す。
//   node docs/progress/beat-quest-design-2026-12-11/balance-sim.js            いまの式
//   node docs/progress/beat-quest-design-2026-12-11/balance-sim.js --plan     案の式(PLAN.md §B の直し)
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const root = path.resolve(__dirname, '../../..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const PLAN = process.argv.includes('--plan');
const ctx = { console, Math, JSON, Object, Number, String, Array, Set, Map, Date,
  ALL_PLAYER_MONSTERS: require(path.join(root, 'tools/masmon-battle/load.js')).load().data.ALL_PLAYER_MONSTERS };
vm.createContext(ctx);
// 案の式(--plan)は、本体の式に社長の決め(r1211-038 の前提)を差し込んで回す:
//   成績は効き目に直して使う(r1211-037・PR #9689 の beatQuestEffOf に一本化 = 社長の決め): 効き目 = ((成績−0.15)÷0.75)^0.8
//   与えるダメージ ×(0.5+効き目)・受ける傷 ×(1−効き目)
//   敵の技の傷 ×1.6・(案)ボスは1ラウンドに2回動く(BOSS2=0 で切る)・ボス戦は4ラウンドの勝負(体力0で撃破の印・残りのラウンドも追い打ちで数える。4ラウンドで撃破できなければ負け)
let turnSrc = rd('monster-hero/src/parts/39-beat-quest-turn.jsx');
if (PLAN) {
  const rep = (a, b) => { if (!turnSrc.includes(a)) throw new Error('差し込む所が無い: ' + a); turnSrc = turnSrc.replace(a, b); };
  // 成績を読む所で効き目に直す(#9689 と同じ)。ダメージ (0.5+効き目)・防ぎ (1−効き目)・敵の技の傷 ×1.6
  rep('const r = Math.max(0, Math.min(1, Number(p.rate) || 0));', 'const r = Math.round(Math.pow(Math.max(0, Math.min(1, ((Math.max(0, Math.min(1, Number(p.rate) || 0))) - 0.15) / 0.75)), 0.8) * 1000) / 1000;');
  rep('const hurt = Math.round(power * (1 - rg));', 'const hurt = Math.round(power * 1.6 * (1 - rg));');
  rep("  if (st.foe.hp <= 0) st.over = 'win';", "  if (st.foe.hp <= 0) st.foe.broken = true;\n  if (st.foe.hp <= 0 && st.foe.kind !== 'boss') st.over = 'win';");
  if (process.env.BOSS2 !== '0') rep("{ who: 'foe', i: 0, speed: st.foe.speed, up: st.foe.hp > 0 }]", "{ who: 'foe', i: 0, speed: st.foe.speed, up: st.foe.hp > 0 }, ...(st.foe.kind === 'boss' ? [{ who: 'foe', i: 0, speed: Math.round(st.foe.speed / 2), up: st.foe.hp > 0 }] : [])]"); // 案: ボスは1ラウンドに2回動く
  rep('  return st;\n};\n\n// ── 遠征', "  if (!st.over && st.foe.kind === 'boss' && st.round > 4) st.over = st.foe.broken ? 'win' : 'lose';\n  return st;\n};\n\n// ── 遠征");
}
const src = [rd('monster-hero/data/assistant-masmon-techs.js'),
  rd('monster-hero/src/parts/39-beat-quest.jsx'), turnSrc].join('\n;\n')
  + '\n;globalThis.__q = { beatQuestRunStart, beatQuestTurnNow, beatQuestTurnApply, beatQuestRunSettle, beatQuestRunNext, beatQuestTechById, beatQuestTechCost, beatQuestLevelOf, beatQuestExpToNext, beatQuestMemberStats, beatQuestLoadoutOf: (sp, lv) => beatQuestLoadout(sp, lv, null), BEAT_QUEST_TURN_BOSSES, BEAT_QUEST_REST_ID, BEAT_QUEST_RUN_KINDS };';
vm.runInContext(src, ctx);
const Q = ctx.__q;

// 経験値の合計から、そのレベルになる経験値
const expFor = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += Q.beatQuestExpToNext(l); return e; };
const party = (lv) => ({ members: ['Mocchi', 'Tiger', 'Pixie'].map((sp) => ({ sp, exp: expFor(lv) })), bank: {} });

// 成績の揺れ: 平均 mean・技ごとに ±0.08 の揺れ(1〜100% に切る)
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// 案の式(--plan): 章 c の敵の強さ = 元 × 章の倍率。gear = { atk: 攻撃の倍率, def: 受ける傷を割る数 }
const PLAN_CH = { 1: { lv: 1 }, 2: { lv: 8 }, 3: { lv: 15 }, 4: { lv: 28 }, 5: { lv: 40, hpMul: 0.9 } };
const GEAR_CH = { 1: 1.0, 2: 1.15, 3: 1.3, 4: 1.45, 5: 1.5 }; // その章で「ふつうに拾える装備」を付けた強さ(敵はこれを前提に作る)
const K_HP = Number(process.env.K_HP || 12); // ボスの体力 = 推奨Lvの1発の平均(成績80%) × K_HP × 装備の目安
const K_ATK = Number(process.env.K_ATK || 1.5); // 敵の攻撃 = 元 × K_ATK × (推奨Lvのパーティの体力 / Lv1 のパーティの体力)
// 推奨Lvの「1発の平均」: 3体の攻撃 × 付ける4技の威力の平均 × 0.5 × 1.3(成績80%・いまの式で測る物差し)
const hitRef = (lv) => { const p = party(lv); let s = 0; for (const m of p.members) { const st = Q.beatQuestMemberStats(m); const ts = Q.beatQuestLoadoutOf(m.sp, st.lv); const pw = ts.reduce((a, t) => a + t.power, 0) / ts.length; s += st.atk * pw * 0.5 * 1.3; } return s / 3; };
const hpRef = (lv) => party(lv).members.reduce((a, m) => a + Q.beatQuestMemberStats(m).hp, 0);
const chScale = (c) => { const R = PLAN_CH[c].lv; return { hpAbs: Math.round(hitRef(R) * K_HP * GEAR_CH[c] * (PLAN_CH[c].hpMul || 1)), atk: K_ATK * hpRef(R) / hpRef(1) }; };
const applyGear = (st, gear) => { if (!gear) return st; st.members.forEach((m) => { m.atk = Math.round(m.atk * gear.atk); }); st.foe.atk = st.foe.atk / gear.def; return st; };
const runOnce = (lv, mean, tier, seed, ch = 0, gear = null) => {
  const r = rng(seed * 7919 + 13);
  const b0 = Q.BEAT_QUEST_TURN_BOSSES[seed % 3];
  const sc = ch ? chScale(ch) : { hp: 1, atk: 1 };
  const boss = { ...b0, hp: sc.hpAbs ? Math.round(sc.hpAbs * b0.hp / 1250) : b0.hp, atk: b0.atk * sc.atk };
  const p = party(lv);
  let st = applyGear(Q.beatQuestRunStart({ party: p, boss, tier, seed }), gear);
  let turns = 0; const perBattle = [];
  for (let guard = 0; guard < 400; guard++) {
    const now = Q.beatQuestTurnNow(st);
    if (!now) {
      st = Q.beatQuestRunSettle(st);
      perBattle.push({ kind: st.foe.kind, over: st.over, rounds: st.round });
      if (st.run.ended) break;
      st = applyGear(Q.beatQuestRunNext(st, p), gear); continue;
    }
    const rate = Math.max(0.01, Math.min(1, mean + (r() - 0.5) * 0.16));
    turns++;
    if (now.who === 'ally') {
      const m = st.members[now.i];
      // 使えるうちで威力の大きい技。ガッツが足りなければ「ためる」
      const ok = m.techs.map((id) => Q.beatQuestTechById(m.sp, id)).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts).sort((a, b) => b.power - a.power);
      const crit = ok[0] && ok[0].habit === 'crit' && mean >= 0.95 && r() < 0.5;
      st = Q.beatQuestTurnApply(st, { rate, crit }, ok[0] ? ok[0].id : Q.BEAT_QUEST_REST_ID);
    } else st = Q.beatQuestTurnApply(st, rate, null);
  }
  const win = perBattle.length === 3 && perBattle[2].over === 'win';
  return { win, cleared: perBattle.filter((b) => b.over === 'win').length, turns, exp: st.run.exp, bossDealt: st.run.bossDealt, perBattle };
};
const N = Number(process.env.N || 300);
if (PLAN) {
  const rate = (lv, mean, tier, ch, gear) => { let w = 0; for (let s = 1; s <= N; s++) if (runOnce(lv, mean, tier, s, ch, gear).win) w++; return Math.round((w / N) * 100) + '%'; };
  const rounds = (lv, mean, ch, gear) => { const o = runOnce(lv, mean, 2, 5, ch, gear); return o.perBattle.map((b) => b.rounds).join('/'); };
  for (const c of [1,2,3,4,5]) console.log(`章${c} 推奨Lv${PLAN_CH[c].lv} 1発の目安 ${Math.round(hitRef(PLAN_CH[c].lv))} ボスの体力 ${chScale(c).hpAbs} 敵の攻撃の倍率 ${chScale(c).atk.toFixed(2)} パーティの体力 ${hpRef(PLAN_CH[c].lv)}`);
  console.log('(案の式) 段2(ふつうの譜面)・章ごと。装備: なし / 章の目安(GEAR_CH) / いちばん強い組み合わせ(攻撃×2.0・守り×1.5)');
  console.log('章 | 推奨Lv | 成績 | 推奨−5・目安装備 | 推奨・装備なし | 推奨・目安装備 | 推奨+10・目安装備 | 推奨・最強装備 | ラウンド数(手下/2戦目/ボス)');
  for (const ch of [1, 2, 3, 4, 5]) for (const mean of [0.6, 0.8, 0.95]) {
    const R = PLAN_CH[ch].lv; const g = { atk: GEAR_CH[ch], def: 1 + (GEAR_CH[ch] - 1) / 2 }; const best = { atk: 2.0, def: 1.5 };
    console.log(`${ch} | ${R} | ${Math.round(mean * 100)}% | ${R > 5 ? rate(R - 5, mean, 2, ch, g) : '—'} | ${rate(R, mean, 2, ch, null)} | ${rate(R, mean, 2, ch, g)} | ${rate(Math.min(50, R + 10), mean, 2, ch, g)} | ${rate(R, mean, 2, ch, best)} | ${rounds(R, mean, ch, g)}`);
  }
  console.log('段(譜面の難しさ)で: 章3・推奨Lv・目安装備');
  for (const tier of [1, 2, 3]) console.log(`段${tier} | ` + [0.6, 0.8, 0.95].map((m) => rate(20, m, tier, 3, { atk: 1.3, def: 1.15 })).join(' | '));
  // レベルの上がり方: いちばん奥の開いた章(推奨Lv ≤ 今のLv)を成績80%・目安装備で回す。経験値は章で ×(1 + 0.6 × (章−1))
  for (const expMul of [false, true]) {
    let lv = 1, exp = 0, runs = 0; const marks = {};
    while (lv < 50 && runs < 3000) {
      const ch = [5, 4, 3, 2, 1].find((c) => PLAN_CH[c].lv <= lv);
      const g = { atk: GEAR_CH[ch], def: 1 + (GEAR_CH[ch] - 1) / 2 };
      const o = runOnce(lv, 0.8, 2, runs + 1, ch, g); exp += Math.round(o.exp * (expMul ? 1 + 0.6 * (ch - 1) : 1)); runs++;
      lv = Q.beatQuestLevelOf(exp).lv; for (const t of [5, 10, 20, 30, 40, 50]) if (lv >= t && !marks[t]) marks[t] = runs;
    }
    console.log(`遠征の回数で届くLv(章の経験値の上乗せ ${expMul ? 'あり' : 'なし'}):`, JSON.stringify(marks));
  }
  process.exit(0);
}
const lvs = [1, 5, 10, 20, 30, 50]; const means = [0.6, 0.8, 0.95]; const tiers = [1, 2, 3];
console.log(PLAN ? '(案の式)' : '(いまの式)');
console.log('段 | 成績 | ' + lvs.map((l) => 'Lv' + l).join(' | '));
for (const tier of tiers) for (const mean of means) {
  const cells = lvs.map((lv) => { let w = 0; for (let s = 1; s <= N; s++) if (runOnce(lv, mean, tier, s).win) w++; return Math.round((w / N) * 100) + '%'; });
  console.log(`${tier} | ${Math.round(mean * 100)}% | ${cells.join(' | ')}`);
}
// 1遠征の経験値と、何回で何レベル(段2・成績80%)
let lv = 1, exp = 0, runs = 0; const marks = {};
while (lv < 50 && runs < 2000) { const o = runOnce(lv, 0.8, 2, runs + 1); exp += o.exp; runs++; lv = Q.beatQuestLevelOf(exp).lv; for (const t of [5, 10, 12, 20, 22, 30, 35, 50]) if (lv >= t && !marks[t]) marks[t] = runs; }
console.log('遠征の回数で届くレベル(段2・成績80%):', JSON.stringify(marks));
const o = runOnce(1, 0.8, 2, 1); console.log('Lv1・80%・段2 の1遠征:', JSON.stringify({ exp: o.exp, turns: o.turns, perBattle: o.perBattle }));
const s1 = Q.beatQuestMemberStats({ sp: 'Mocchi', exp: 0 }), s50 = Q.beatQuestMemberStats({ sp: 'Mocchi', exp: expFor(50) });
console.log('モッチー Lv1/Lv50:', s1.atk, s1.hp, '/', s50.atk, s50.hp, ' Lv50 までの経験値合計', expFor(50));
