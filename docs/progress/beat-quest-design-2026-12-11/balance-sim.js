#!/usr/bin/env node
// ビートクエストのバランスの試算(資料用・ゲーム本体は変えない)。
// 本体の計算(39-beat-quest.jsx・39-beat-quest-turn.jsx)をそのまま読み込み、成績・レベル・段ごとに遠征を回して勝率を出す。
//   node docs/progress/beat-quest-design-2026-12-11/balance-sim.js            いまの式
//   node docs/progress/beat-quest-design-2026-12-11/balance-sim.js --plan     案の式(PLAN.md §B の直し)
//   node docs/progress/beat-quest-design-2026-12-11/balance-sim.js --plan --rest   数字の点検の残り(第1章を 60〜80% で細かく・ランキングの上限との比べ)。BOSS2=0 でボスの2回目を切る・N=回数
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
  // 効き目(beatQuestEffOf)・敵の技の傷 ×1.6(BEAT_QUEST_FOE_HURT)・ボス戦は4ラウンドの勝負 は、もう本体に入っている(2026-12-12)。
  //   ここで差し込むと二重に掛かるので、本体に入っていることだけ確かめる。残る案は「ボスは1ラウンドに2回動く」だけ
  for (const need of ['beatQuestEffOf', 'BEAT_QUEST_FOE_HURT', 'BEAT_QUEST_BOSS_ROUNDS']) if (!turnSrc.includes(need)) throw new Error('本体に入っているはずの式が無い: ' + need);
  if (process.env.BOSS2 !== '0') rep("{ who: 'foe', i: 0, speed: st.foe.speed, up: st.foe.hp > 0 }]", "{ who: 'foe', i: 0, speed: st.foe.speed, up: st.foe.hp > 0 }, ...(st.foe.kind === 'boss' ? [{ who: 'foe', i: 0, speed: Math.round(st.foe.speed / 2), up: st.foe.hp > 0 }] : [])]"); // 案: ボスは1ラウンドに2回動く
}
const src = [rd('monster-hero/data/assistant-masmon-techs.js'),
  rd('monster-hero/src/parts/39-beat-quest.jsx'), turnSrc].join('\n;\n')
  + '\n;globalThis.__q = { beatQuestRunStart, beatQuestTurnNow, beatQuestTurnApply, beatQuestRunSettle, beatQuestRunNext, beatQuestTechById, beatQuestTechCost, beatQuestLevelOf, beatQuestExpToNext, beatQuestMemberStats, beatQuestLoadoutOf: (sp, lv) => beatQuestLoadout(sp, lv, null), BEAT_QUEST_TURN_BOSSES, BEAT_QUEST_REST_ID, BEAT_QUEST_RUN_KINDS };';
vm.runInContext(src + '\n;globalThis.__q2 = { BEAT_QUEST_SPECIES, beatQuestTurnStart, BEAT_QUEST_GEAR_CAP, BEAT_QUEST_AWAKE, BEAT_QUEST_RANK_LV, BEAT_QUEST_LEVEL_MAX };', ctx);
const Q = ctx.__q, Q2 = ctx.__q2;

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
// 数字の点検の残り(--rest・2026-12-12): ①第1章の難しさを 60〜80% で細かく ②今週のボスへの4ラウンドのダメージのいちばん高い所(ランキングの上限と比べる)
if (process.argv.includes('--rest')) {
  // ① 第1章(案の式の敵・段2・Lv1)。勝ち / 全滅 / 時間切れ を分ける。初期装備 = 木の剣(攻撃 +8%)
  console.log(`① 第1章・Lv1・段2・各${N}回(ボスが1ラウンドに ${PLAN && process.env.BOSS2 !== '0' ? '2' : '1'} 回動く${PLAN ? '・案の敵' : '・今の敵'})`);
  console.log('成績 | 装備なし 勝ち/全滅/時間切れ | 初期装備 勝ち/全滅/時間切れ');
  for (const mean of [0.6, 0.65, 0.7, 0.75, 0.8]) {
    const cell = (gear) => { let w = 0, l = 0, t = 0; for (let s = 1; s <= N; s++) { const o = runOnce(1, mean, 2, s, PLAN ? 1 : 0, gear); if (o.win) w++; else if (o.perBattle.some((b) => b.over === 'time')) t++; else l++; } const pc = (n) => Math.round((n / N) * 100) + '%'; return `${pc(w)}/${pc(l)}/${pc(t)}`; };
    console.log(`${Math.round(mean * 100)}% | ${cell(null)} | ${cell({ atk: 1.08, def: 1 })}`);
  }
  // ② 今週のボス(今の本体の3体・段2)へ、4ラウンド全部を満点・会心型は全部会心・装備は上限いっぱい(攻撃の足し算 = 上限)で叩いた合計。
  //    種族ごとに1体ぶんを出し、上から3体を足す(同じ種族3体が組めるかは問わない上の見積もりも出す)
  const C = Q2.BEAT_QUEST_GEAR_CAP, caps = Q2.BEAT_QUEST_AWAKE.caps;
  const one = (sp, lv, aw, mul, old, free) => {
    let best = 0;
    for (const boss of Q.BEAT_QUEST_TURN_BOSSES) {
      let st = Q2.beatQuestTurnStart({ party: { members: [{ sp, exp: expFor(lv), aw }, { sp, exp: expFor(lv), aw }, { sp, exp: expFor(lv), aw }] }, boss, tier: 2 });
      st.members.forEach((m, i) => { m.atk = Math.round(m.atk * mul); m.hp = m.hpMax = 1e9; if (i) { m.hp = 0; } }); st.queue = st.queue.filter((q) => q.who === 'foe' || q.i === 0);
      let sum = 0, last = '', streak = 0;
      for (let g = 0; g < 200 && !st.over; g++) {
        const now = Q.beatQuestTurnNow(st); if (!now) break;
        if (now.who === 'ally') {
          const m = st.members[now.i]; if (free) m.guts = 100; // free … ガッツを気にしない(いつもいちばん強い技)
          const ok = m.techs.map((id) => Q.beatQuestTechById(m.sp, id)).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts).map((t) => ({ t, v: t.power * (t.habit === 'crit' ? 2 : t.habit === 'heavy' ? 1.2 : 1) })).sort((a, b) => b.v - a.v);
          const t = ok[0] && ok[0].t, d0 = st.dealt;
          st = Q.beatQuestTurnApply(st, { rate: 1, crit: !!t && t.habit === 'crit' }, t ? t.id : Q.BEAT_QUEST_REST_ID);
          const d = st.dealt - d0; streak = t && t.id === last ? Math.min(3, streak + 1) : 0; last = t ? t.id : '';
          sum += old ? d * (1 + 0.2 * streak) * 1.6 : d; // old … 直す前の掛け合わせ(手甲 × 指輪)を上に掛けた時
        } else st = Q.beatQuestTurnApply(st, 1, null);
        st.members[1].hp = st.members[2].hp = 0;
      }
      best = Math.max(best, Math.round(sum));
    }
    return best;
  };
  const sps = Object.keys(Q2.BEAT_QUEST_SPECIES);
  console.log(`② 今週のボスへの4ラウンドの合計(満点・会心型は全部会心)。ランキングの上限 500,000 と比べる。種族 ${sps.length}`);
  console.log('Lv(覚醒) | 装備の倍率 | 上から3体の合計 | いちばん強い種族×3 | 上の3体');
  for (const [aw, lv] of caps.map((c, i) => [i, c])) for (const [name, mul, old, free] of [['装備なし', 1, false], [`上限 ×${1 + C.atkGuarded}`, 1 + C.atkGuarded, false], [`上限 ×${1 + C.atk}`, 1 + C.atk, false], [`上限 ×${1 + C.atk}・ガッツを気にしない`, 1 + C.atk, false, true], ['直す前(×2.4 に手甲と指輪を掛ける)・ガッツを気にしない', 1 + C.atk, true, true]]) {
    const rows = sps.map((sp) => [sp, one(sp, lv, aw, mul, old, free)]).sort((a, b) => b[1] - a[1]);
    console.log(`Lv${lv}(${aw}) | ${name} | ${(rows[0][1] + rows[1][1] + rows[2][1]).toLocaleString()} | ${(rows[0][1] * 3).toLocaleString()} | ${rows.slice(0, 3).map((r) => r[0]).join('・')}`);
  }
  // ③ 後半章: 本体の今の上限・技を覚える Lv と、設計書の数字を並べる(式は変えない)
  console.log(`③ 本体の Lv 上限 ${Q2.BEAT_QUEST_LEVEL_MAX}(覚醒 ${caps.join(' → ')})・技を覚える Lv ${JSON.stringify(Q2.BEAT_QUEST_RANK_LV)}・この道具の章は ${Object.keys(PLAN_CH).join(',')} まで(推奨Lv ${Object.values(PLAN_CH).map((x) => x.lv).join('/')})`);
  process.exit(0);
}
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
