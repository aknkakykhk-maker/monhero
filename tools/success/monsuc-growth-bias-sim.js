// モンサクの育成の伸び方の偏りを試算する(追跡表 r1204-003 (1)・β3 のアシモンの効き方「相性(厳しめ)×0.85」を入れた状態)。2026-12-03 クラフト
//   node tools/success/monsuc-growth-bias-sim.js --part plan   … 育て方ごとの結果(トレーニング重視・修行重視・休み多め・大会多め・おまかせ など)
//   node tools/success/monsuc-growth-bias-sim.js --part act    … 「その1手」の値打ち: 決まったターンで行動だけ替え、あとは同じ手で最後まで育てて総合力を比べる
//   node tools/success/monsuc-growth-bias-sim.js --part plan --variant now,v1,v2,v3,v4   … 直し方の案を比べる(β3 の効き方 入の編成だけ)
//   オプション: --seeds 3(1組の回数)・--json <出力先>(生の数字)
// 案は芯の文字を読み込みの中だけで差し替えて試す(ファイルの写しは作らない・本物の芯は書き換えない)。どの案も β3 の育成(afit)の中だけで効く形
// 芯(monster-hero/data/monhero-success.js)と本番の試合 msxR3Fight をそのまま読む(本体は書き換えない)。
// 「その1手」は試し打ちで先を見る形なので、遊び方の手には使わない(値打ちを測るためだけ)。
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { makeLab, K } = require('./balance-lab/run.js');
const AT = require('../../monster-hero/data/monhero-success-assist.js');

const args = process.argv.slice(2);
const arg = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const PART = arg('--part', 'plan');
const SEEDS = Math.max(1, Number(arg('--seeds', 3)) || 3);
const JSON_OUT = arg('--json', null);

// 試合などに Math.random が混じっても、比べる枝どうしで同じ乱数になるよう、決まった乱数に替えておく
let mr = 1; const reseed = (n) => { mr = (n * 2654435761 + 11) >>> 0 || 1; };
Math.random = () => { mr = (mr * 1103515245 + 12345) & 0x7fffffff; return mr / 0x7fffffff; };

const L = makeLab(); let S = L.SUC;
// ---- 直し方の案(芯の文字の置き換え。元の文字が見つからなければ止める) ----
const FIT_SHUGYO = ['num(m.stats[k]) * (F.pct[i] || 0)', "fitEff(num(m.stats[k]), k, s.afit === 1 ? { apt: aptTop3(s.species) } : null) * (F.pct[i] || 0)"];
const TAG15 = ['return { add: r2(add), tag: r2(tag), tags, mult:', 'if (s.afit === 1) tag *= 1.5; return { add: r2(add), tag: r2(tag), tags, mult:'];
const BASE16 = ['fixed: Object.freeze({ base: 8,', 'fixed: Object.freeze({ base: 8, base3: 16,'];
const BASE16B = ["pair.forEach(k => { o[k] += F.base; })", "pair.forEach(k => { o[k] += s.afit === 1 ? F.base3 : F.base; })"];
const VARIANTS = {
  now: [],
  v1: [FIT_SHUGYO], // 案1: 修行の「編成の得意」の分も、β3 の効き方(相性・×0.85)で数える
  v2: [FIT_SHUGYO, BASE16, BASE16B], // 案2: 案1 + 修行の行き先の基礎 +8 → +16(編成の弱い人の修行を報いる)
  v3: [TAG15], // 案3: 友情タッグの上乗せ ×1.5(タッグを狙う工夫を報いる)
  v4: [FIT_SHUGYO, TAG15], // 案4: 案1 + 案3
  // ききの育成の特色の案(r1204-003 追加・窓口)。どれも s.aid === 'kiki' のときだけ効く
  k0: [], // 案K0: 今の芯のまま(トレーニングの疲れ −15%)
  k1: [["(s.aid === 'kiki' ? 0.85 : 1); // きき: トレーニングの疲れ −15%", "1; // 案K1: 疲れ −15% はやめる"], // 案K1「静かな一撃」: 得意1位の能力のトレーニングの伸び +10%
    ['const mult = BASE.light * (1 + (s.good && s.good.trainGood ? GOOD.trainGood.train : 0)) * TRAIN_LV.mult[tlvE - 1]', "const mult = (s.aid === 'kiki' && stat === aptTop3(s.species)[0] ? 1.1 : 1) * BASE.light * (1 + (s.good && s.good.trainGood ? GOOD.trainGood.train : 0)) * TRAIN_LV.mult[tlvE - 1]"]],
  k2: [["(s.aid === 'kiki' ? 0.85 : 1); // きき: トレーニングの疲れ −15%", "1; // 案K2: 疲れ −15% はやめる"], // 案K2「分析型」: トレーニングの大成功の率 +6点
    ["let g = RATE.great + (loyalOf(s) >= 80", "let g = RATE.great + (s.aid === 'kiki' ? 0.06 : 0) + (loyalOf(s) >= 80"]],
};

// ---- 助手ごとの得意・苦手の設計案(r1204-003 の続き・窓口 2026-12-03。どれも助手の id で分ける) ----
// みゅあの褒め(社長): 「甘え度 +1」をやめ、褒めるたびに 甘え・恐れ を 0.5 ずつ(2回で 1 ずつ。端数は試算の中だけの数 muaHalf に持つ)
const MUA_PRAISE = ["up(d[0] + (s.aid === 'mua' ? 1 : 0)), up(d[1]), 'praise'); s.idle = 0; }", "up(d[0]), up(d[1]), 'praise'); s.idle = 0; if (s.aid === 'mua') { s.muaHalf = num(s.muaHalf) + 1; if (s.muaHalf >= 2) { s.muaHalf = 0; addLoyal(s, 1, 1, 'praise'); } } }"];
const mk = (o) => [
  MUA_PRAISE,
  ["recover(s, pick.rec * (1 + stayNum(s, 'gussuri') / 100))", `recover(s, pick.rec * (1 + stayNum(s, 'gussuri') / 100) * (s.aid === 'mua' ? ${o.muaRest} : 1))`],
  ['recover(s, PLAY.rec * asb)', `recover(s, PLAY.rec * asb * (s.aid === 'mua' ? ${o.muaRest} : s.aid === 'atsu' ? ${o.atsuPlay} : 1))`],
  ['const mul = (1 + (s.good && s.good.shugyoGood ? GOOD.shugyoGood.shugyo : 0)) * boost;', `const mul = (1 + (s.good && s.good.shugyoGood ? GOOD.shugyoGood.shugyo : 0)) * boost * (s.aid === 'mua' ? ${o.muaShu} : s.aid === 'kiki' ? ${o.kikiShu} : 1);`],
  ['s.trainXp[ck] = num(s.trainXp[ck]) + 1;', `s.trainXp[ck] = num(s.trainXp[ck]) + (s.aid === 'atsu' ? ${o.atsuXp} : 1);`],
  ["+ (s.aid === 'dra' ? SHUGYO.draAdd : 0)", `+ (s.aid === 'dra' ? SHUGYO.draAdd : s.aid === 'kiki' ? ${o.kikiTech} : 0)`],
  ['const g = mult * shares[j] * aptMult(s.species, k) * fruitMul(s, k);', `const g = mult * shares[j] * aptMult(s.species, k) * fruitMul(s, k) * (({ mua: ${JSON.stringify(o.stat.mua)}, atsu: ${JSON.stringify(o.stat.atsu)}, kiki: ${JSON.stringify(o.stat.kiki)} })[s.aid] || {})[k] || 1) * (s.aid === 'kiki' && j === 0 ? (stat === aptTop3(s.species)[0] ? ${o.kikiTop} : aptTop3(s.species).includes(stat) ? 1 : ${o.kikiOff}) : 1);`],
];
// 案A「行動の得意・苦手」: みゅあ=休む・遊ぶの体力 +20%/修行 −20% ・ あつ=トレーニングLvが倍の速さ/遊ぶの体力 −30% ・ きき=得意1位のトレーニング +10%・技を覚える率 +10/得意3つ以外のトレーニング −10%
const AID_A = mk({ muaRest: 1.2, muaShu: 0.8, atsuPlay: 0.7, atsuXp: 2, kikiShu: 1, kikiTech: 10, kikiTop: 1.1, kikiOff: 0.9, stat: { mua: {}, atsu: {}, kiki: {} } });
// 案B「伸びやすい能力」: みゅあ=ライフ・回避 +12%/ちから −12% ・ あつ=ちから・丈夫さ +12%/かしこさ −12% ・ きき=ちから・かしこさ +12%/回避 −12%(行動の得意は今のまま)
const AID_B = mk({ muaRest: 1, muaShu: 1, atsuPlay: 1, atsuXp: 1, kikiShu: 1, kikiTech: 0, kikiTop: 1, kikiOff: 1, stat: { mua: { life: 1.12, eva: 1.12, pow: 0.88 }, atsu: { pow: 1.12, tough: 1.12, wise: 0.88 }, kiki: { pow: 1.12, wise: 1.12, eva: 0.88 } } });
// 案C = 案A を強め(±20〜30%)。育て方の差をはっきり出す
const AID_C = mk({ muaRest: 1.35, muaShu: 0.7, atsuPlay: 0.5, atsuXp: 2, kikiShu: 1, kikiTech: 15, kikiTop: 1.2, kikiOff: 0.8, stat: { mua: {}, atsu: {}, kiki: {} } });
VARIANTS.mua05 = [MUA_PRAISE]; VARIANTS.aidA = AID_A; VARIANTS.aidB = AID_B; VARIANTS.aidC = AID_C;
const { CORE, loadDeps, depsFor } = require('./load');
const Module = require('module');
const sucOf = (name) => {
  const reps = VARIANTS[name]; if (!reps) throw new Error(`案 ${name} は無い`);
  if (!reps.length) return L.SUC;
  let src = fs.readFileSync(CORE, 'utf8');
  reps.forEach(([a, b]) => { if (a === FIT_SHUGYO[0] && src.includes('shugyoFitOf')) return; // 案1 は芯に入った(r1204-003)。入った芯ではそのまま使う
    if (src.split(a).length !== 2) throw new Error(`案 ${name}: 置き換え元が1つでない: ${a}`); src = src.replace(a, b); });
  const m = new Module(CORE, module); m.filename = CORE; m.paths = Module._nodeModulePaths(path.dirname(CORE));
  m._compile(src, CORE);
  return m.exports.create(depsFor(loadDeps()));
};
const fight = (s) => L.GAME.msxR3Fight(L.engine, S, { s, nick: '' });
const omaSrc = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '56-monsuc-omakase-ai.jsx'), 'utf8');
const octx = vm.createContext({ JSON, Math, Object, Array, Number, String, Boolean, Set });
vm.runInContext(`${omaSrc}\nglobalThis.__o = { msxOmaPlay };`, octx);
const { msxOmaPlay } = octx.__o;

// 編成: base = ベースモンだけ / realS = 育て終えた子らしい6体(能力 700 前後・999 以下) / mid = 1体の能力 2,500 前後(数十回育てた人)/ high = 8,000 前後(回し込んだ人)
const TEAM_SP = ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'];
const teamOf = (kind) => {
  if (kind === 'base') return [];
  if (kind === 'realS') return L.teamOf('real-S');
  const avg = kind === 'mid' ? 2500 : 8000;
  const picks = AT.autoPick(AT.pointsOf(kind === 'mid' ? 40000 : 120000)).picks;
  return TEAM_SP.map((x, i) => {
    const st = {}; K.forEach((k, j) => { st[k] = Math.round(avg * (0.7 + ((i + j) % 4) * 0.2)); });
    return { kind: 'raised', species: x, name: `箱${i + 1}`, stats: st, lv: 30, loy: 85, pop: 70, techs: S.techsOf(x).slice(0, 8).map((t) => t.id), assists: picks };
  });
};
const SPECIES = ['Mocchi', 'Golem', 'Pixie', 'Tiger', 'Zan', 'Ghost'];

// ---- 1ターンの進め方(balance-lab/run.js の runOne と同じ順) ----
const evStep = (s, slot) => {
  const x = S.events.open(s, slot); s = x.state; const e = x.out.ev;
  if (!e) return s;
  if (e.watch) { const y = S.events.pick(s, null); return y.out.ok ? y.state : s; }
  const ok = e.choices.filter((c) => c.ok); if (!ok.length) return s;
  const y = S.events.pick(s, ok[0].c); return y.out.ok ? y.state : s;
};
const stat = { matches: 0, wins: 0 };
// 試合を片づけ、次に行動を選ぶ所(お話・はじめの出来事のあと)まで進める
const advance = (s) => {
  let g = 0;
  while (!s.over && g++ < 20) {
    if (s.battle) {
      const f = fight(s); const won = Boolean(f && f.won); stat.matches += 1; if (won) stat.wins += 1;
      s = S.settle(s, [won], f ? f.use : null).state;
      if (s.mealReady && !s.over) { const o = S.mealOpts(s); if (o[0]) s = S.meal(s, o[0]).state; }
      continue;
    }
    if (S.storyDue(s) !== null) s = S.storyStep(s, 'a').state;
    s = evStep(s, 'start');
    return s;
  }
  return s;
};
const doAct = (s, a) => {
  let x = S.act(s, a); let kind = a.kind;
  if (!x.out.ok) { x = S.act(s, { kind: 'rest' }); kind = 'rest'; }
  s = x.state;
  if (s.last && ['train', 'shugyo'].includes(s.last.kind)) { s = S.react(s, 'praise').state; s = evStep(s, 'after'); }
  if (S.issaComes(s)) s = S.issa(s, 'none').state;
  s = S.endTurn(s).state;
  return { s, kind };
};

// ---- 育て方(peek だけで決める。balance-lab の chooseAct と同じ形 + 休み多め) ----
const focusOf = (s) => K.slice().sort((a, b) => (s.stats[b] - s.stats[a]) || K.indexOf(a) - K.indexOf(b)).slice(0, 3);
const chooseAct = (s, vw, strategy, rnd, focus) => {
  if (vw.can.includes('cond')) return { kind: 'cond' };
  if (vw.can.includes('retry')) return { kind: 'retry' };
  if (vw.can.includes('clinic')) return { kind: 'clinic' };
  const hp = s.hpMax > 0 ? s.hp / s.hpMax : 1;
  const cards = K.map((k) => ({ stat: k, c: vw.cards && vw.cards[`train:${k}`] })).filter((x) => x.c);
  const ev = (x) => (x.c.mult || 1) * (1 - (x.c.fail || 0)) * (1 + (x.c.great || 0)) * (focus.includes(x.stat) ? 1.3 : 1);
  const best = (score) => cards.slice().sort((a, b) => score(b) - score(a) || K.indexOf(a.stat) - K.indexOf(b.stat))[0];
  const train = (score = ev) => { const b = best(score); return b ? { kind: 'train', stat: b.stat } : { kind: 'rest' }; };
  const shugyoOk = vw.can.includes('shugyo') && vw.shugyo && vw.shugyo.techs && vw.shugyo.techs.length && !vw.shugyo.short;
  const shugyo = () => { const t = vw.shugyo.techs.slice().sort((x, y) => (x.rank || 0) - (y.rank || 0)).pop(); return { kind: 'shugyo', course: 'fire', techs: [t.id] }; };
  const cup = (vw.cups || []).find((c) => c.entry && c.entry.ok);
  switch (strategy) {
    case 'train': return hp < 0.3 ? { kind: 'rest' } : train((x) => (focus.includes(x.stat) ? 2 : 1) * (x.c.mult || 1));
    case 'shugyo': if (hp < 0.3) return { kind: 'rest' }; return shugyoOk ? shugyo() : train();
    case 'tag': return hp < 0.3 ? { kind: 'rest' } : train((x) => (x.c.tags ? x.c.tags.length : 0) * 10 + (x.c.members ? x.c.members.length : 0) + (x.c.mult || 1));
    case 'hp': if (hp < 0.5) return { kind: 'rest' }; if (s.stress > 60) return { kind: 'play' }; return train();
    case 'rest': if (hp < 0.7) return { kind: 'rest' }; if (s.stress > 40) return { kind: 'play' }; return train(); // 休み多め(体力7割を保つ)
    case 'cup': if (cup && hp >= 0.4) return { kind: 'cup', id: cup.id }; return hp < 0.5 ? { kind: 'rest' } : train();
    case 'ev': {
      if (hp < 0.35) return { kind: 'rest' };
      const b = best(ev);
      if (shugyoOk && (!b || ev(b) < 1.15)) return shugyo();
      return b ? { kind: 'train', stat: b.stat } : { kind: 'rest' };
    }
    default: { // balance
      const w = { tr: 4, rest: 2, play: 1, shu: shugyoOk ? 2 : 0, cup: cup ? 1 : 0 };
      if (hp < 0.3) { w.rest += 8; w.tr = 0; w.shu = 0; } else if (hp < 0.5) w.rest += 3;
      if (s.stress > 70) w.play += 5;
      const ks = Object.keys(w).filter((k) => w[k] > 0); let t = ks.reduce((a, k) => a + w[k], 0) * rnd();
      let pick = ks[0]; for (const k of ks) { t -= w[k]; if (t <= 0) { pick = k; break; } }
      if (pick === 'tr') return { kind: 'train', stat: focus[Math.floor(rnd() * focus.length)] };
      if (pick === 'shu') return shugyo();
      if (pick === 'cup') return { kind: 'cup', id: cup.id };
      return { kind: pick === 'play' ? 'play' : 'rest' };
    }
  }
};
const rngOf = (seed) => { let r = (seed * 2654435761 + 7) >>> 0; return () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }; };

const summary = (s) => {
  const e = S.evaluate(s);
  const sum = K.reduce((t, k) => t + (Number(s.stats[k]) || 0), 0);
  const atCap = K.filter((k) => s.cap && Number(s.stats[k]) >= Number(s.cap[k]) - 1).length;
  return { power: e.power, sum, techs: Array.isArray(s.techs) ? s.techs.length : 0, atCap, over: s.over === 'gameover' ? 1 : 0 };
};
const playOut = (s, strategy, rnd, focus, acts) => {
  let g = 0;
  s = advance(s);
  while (!s.over && g++ < 300) {
    const a = chooseAct(s, S.peek(s), strategy, rnd, focus);
    const r = doAct(s, a); s = advance(r.s);
    if (acts) acts[r.kind] = (acts[r.kind] || 0) + 1;
  }
  return S.autoPts(s).state;
};
let AID = 'mua';
const newRun = (id, species, team, afit) => S.newRun({ id, species, aid: AID, team: teamOf(team), aidBondLv: 1, ...(afit ? { assistFit: true } : {}) });

const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
const avg = (a) => (a.length ? a.reduce((t, x) => t + x, 0) / a.length : 0);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const out = { part: PART, seeds: SEEDS, rows: [] };

const VLIST = String(arg('--variant', '')).split(',').filter(Boolean);
if (PART === 'plan' && VLIST.length) {
  const PLANS = ['ev', 'shugyo', 'balance', 'tag', 'rest', 'cup', 'oma-bal'];
  const NAME = { ev: '期待値', shugyo: '修行重視', balance: 'バランス', tag: '友情タッグ', rest: '休み多め', cup: '大会多め', 'oma-bal': 'おまかせ' };
  const CELLS = [['base', true], ['realS', true], ['mid', true], ['high', true]];
  for (const [team, afit] of CELLS) {
    console.log(`\n### 編成 ${team}・β3の効き方 入(総合力の中央。かっこは「期待値で選ぶ」= 100)`);
    console.log(`| 案 | ${PLANS.map((p) => NAME[p]).join(' | ')} | 修行重視 ÷ 期待値 | おまかせ ÷ 期待値 |`);
    console.log(`|---|${PLANS.map(() => '---').join('|')}|---|---|`);
    for (const v of VLIST) {
      S = sucOf(v); const r = {};
      for (const plan of PLANS) {
        const pw = [];
        for (const sp of SPECIES) for (let seed = 1; seed <= SEEDS; seed++) {
          const id = `gb-${team}-${sp}-${seed}`; reseed(seed);
          let s = newRun(id, sp, team, afit);
          s = plan.startsWith('oma-') ? msxOmaPlay(S, s, { policy: plan.slice(4), fight }).s : playOut(s, plan, rngOf(seed), focusOf(s));
          pw.push(summary(s).power);
        }
        r[plan] = med(pw); process.stderr.write('.');
      }
      out.rows.push({ team, afit, variant: v, ...r });
      console.log(`| ${v} | ${PLANS.map((p) => `${fmt(r[p])}(${Math.round(r[p] / r.ev * 100)})`).join(' | ')} | ${(r.shugyo / r.ev).toFixed(2)} | ${(r['oma-bal'] / r.ev).toFixed(2)} |`);
    }
  }
}
if (PART === 'plan' && !VLIST.length) {
  const PLANS = ['ev', 'train', 'shugyo', 'balance', 'tag', 'hp', 'rest', 'cup', 'oma-atk', 'oma-def', 'oma-bal'];
  const NAME = { ev: '期待値で選ぶ', train: 'トレーニング重視', shugyo: '修行重視', balance: 'バランス(くじ)', tag: '友情タッグ重視', hp: '体力管理', rest: '休み多め', cup: '大会多め', 'oma-atk': 'おまかせ 攻め', 'oma-def': 'おまかせ 守り', 'oma-bal': 'おまかせ バランス' };
  const CELLS = [['base', false], ['realS', false], ['mid', false], ['mid', true], ['high', false], ['high', true]];
  for (const [team, afit] of CELLS) {
    const lines = [];
    for (const plan of PLANS) {
      const acc = { power: [], sum: [], techs: [], atCap: [], over: 0, win: 0, matches: 0, acts: {} };
      for (const sp of SPECIES) for (let seed = 1; seed <= SEEDS; seed++) {
        const id = `gb-${team}-${sp}-${seed}`; reseed(seed);
        const m0 = stat.matches; const w0 = stat.wins;
        let s = newRun(id, sp, team, afit);
        if (plan.startsWith('oma-')) {
          const r = msxOmaPlay(S, s, { policy: plan.slice(4), fight: (x) => { const f = fight(x); stat.matches += 1; if (f && f.won) stat.wins += 1; return f; } }); s = r.s;
        } else s = playOut(s, plan, rngOf(seed), focusOf(s), acc.acts);
        const r = summary(s);
        acc.power.push(r.power); acc.sum.push(r.sum); acc.techs.push(r.techs); acc.atCap.push(r.atCap); acc.over += r.over;
        acc.matches += stat.matches - m0; acc.win += stat.wins - w0;
      }
      const n = SPECIES.length * SEEDS;
      const row = { team, afit, plan, power: med(acc.power), powerAvg: Math.round(avg(acc.power)), sum: med(acc.sum), techs: avg(acc.techs), atCap: avg(acc.atCap), over: acc.over / n, win: acc.matches ? acc.win / acc.matches : 0, acts: Object.fromEntries(Object.entries(acc.acts).map(([k, v]) => [k, +(v / n).toFixed(1)])) };
      out.rows.push(row); lines.push(row);
      process.stderr.write('.');
    }
    const ref = lines.find((r) => r.plan === 'ev').power;
    console.log(`\n### 編成 ${team}${afit ? '・β3の効き方 入' : ''}(${SPECIES.length}種 × ${SEEDS}回)`);
    console.log('| 育て方 | 総合力の中央 | 期待値で選ぶ=100 | 能力の合計 | 技の数 | 上限に着いた能力 | 勝率 | ゲームオーバー | 行動の回数(平均) |');
    console.log('|---|---|---|---|---|---|---|---|---|');
    lines.forEach((r) => console.log(`| ${NAME[r.plan]} | ${fmt(r.power)} | ${Math.round(r.power / ref * 100)} | ${fmt(r.sum)} | ${r.techs.toFixed(1)} | ${r.atCap.toFixed(1)} | ${(r.win * 100).toFixed(0)}% | ${(r.over * 100).toFixed(0)}% | ${Object.entries(r.acts).map(([k, v]) => `${k}${v}`).join(' ')} |`));
  }
}

if (PART === 'act') {
  // 決まったターンで「その1手」だけを替え、あとは期待値で選ぶ手で最後まで育てる。総合力の差 = その1手の値打ち
  const SAMPLE = [4, 10, 16, 22, 28, 34, 40];
  const CANDS = ['trainBest', 'trainWorst', 'shugyo', 'rest', 'play', 'cup'];
  const NAME = { trainBest: 'トレーニング(いちばん伸びる札)', trainWorst: 'トレーニング(得意でない能力)', shugyo: '修行', rest: '休む', play: '遊ぶ', cup: '大会' };
  const CELLS = [['base', false], ['mid', true], ['high', true]];
  for (const [team, afit] of CELLS) {
    const acc = {}; // acc[period][cand] = [Δ]
    const hpAcc = {}; // 体力の割合ごと: hpAcc[bucket][cand] = [Δ]
    for (const sp of SPECIES) for (let seed = 1; seed <= SEEDS; seed++) {
      const id = `gba-${team}-${sp}-${seed}`;
      let s = advance(newRun(id, sp, team, afit)); const focus = focusOf(s); const rnd = rngOf(seed);
      let g = 0;
      while (!s.over && g++ < 300) {
        const vw = S.peek(s);
        const forced = ['cond', 'retry', 'clinic'].some((k) => vw.can.includes(k));
        if (!forced && SAMPLE.includes(s.turn)) {
          const cards = K.map((k) => ({ stat: k, c: vw.cards && vw.cards[`train:${k}`] })).filter((x) => x.c);
          const sc = (x) => (x.c.mult || 1) * (1 - (x.c.fail || 0)) * (1 + (x.c.great || 0)) * (focus.includes(x.stat) ? 1.3 : 1);
          const sorted = cards.slice().sort((a, b) => sc(b) - sc(a));
          const nonFocus = sorted.filter((x) => !focus.includes(x.stat));
          const shugyoOk = vw.can.includes('shugyo') && vw.shugyo && vw.shugyo.techs && vw.shugyo.techs.length && !vw.shugyo.short;
          const cup = (vw.cups || []).find((c) => c.entry && c.entry.ok);
          const actOf = {
            trainBest: sorted[0] ? { kind: 'train', stat: sorted[0].stat } : null,
            trainWorst: nonFocus.length ? { kind: 'train', stat: nonFocus[nonFocus.length - 1].stat } : null,
            shugyo: shugyoOk ? { kind: 'shugyo', course: 'fire', techs: [vw.shugyo.techs.slice().sort((x, y) => (x.rank || 0) - (y.rank || 0)).pop().id] } : null,
            rest: { kind: 'rest' }, play: vw.can.includes('play') ? { kind: 'play' } : null,
            cup: cup ? { kind: 'cup', id: cup.id } : null,
          };
          const res = {};
          for (const c of CANDS) {
            if (!actOf[c]) continue;
            reseed(seed * 100 + s.turn);
            const b = JSON.parse(JSON.stringify(s));
            const r = doAct(b, actOf[c]); if (r.kind !== actOf[c].kind) continue;
            res[c] = summary(playOut(r.s, 'ev', rngOf(seed * 7 + s.turn), focus)).power;
          }
          if (res.trainBest) {
            const pk = s.turn < 12 ? '前半(〜11)' : s.turn < 28 ? '中盤(12〜27)' : '終盤(28〜)';
            const hb = (s.hp / s.hpMax) < 0.4 ? '体力4割未満' : (s.hp / s.hpMax) < 0.7 ? '体力4〜7割' : '体力7割以上';
            for (const c of Object.keys(res)) {
              ((acc[pk] = acc[pk] || {})[c] = acc[pk][c] || []).push(res[c] / res.trainBest - 1);
              ((hpAcc[hb] = hpAcc[hb] || {})[c] = hpAcc[hb][c] || []).push(res[c] / res.trainBest - 1);
            }
          }
        }
        const a = chooseAct(s, vw, 'ev', rnd, focus);
        s = advance(doAct(s, a).s);
      }
      process.stderr.write('.');
    }
    const pct = (a) => (a && a.length ? `${(avg(a) * 100 >= 0 ? '+' : '')}${(avg(a) * 100).toFixed(1)}%(${a.length})` : '—');
    console.log(`\n### その1手の値打ち: 編成 ${team}${afit ? '・β3の効き方 入' : ''}(いちばん伸びる札のトレーニングを 0 とした最後の総合力の差。かっこは件数)`);
    console.log(`| 時期 | ${CANDS.map((c) => NAME[c]).join(' | ')} |`);
    console.log(`|---|${CANDS.map(() => '---').join('|')}|`);
    for (const [k, v] of [...Object.entries(acc), ...Object.entries(hpAcc)]) console.log(`| ${k} | ${CANDS.map((c) => pct(v[c])).join(' | ')} |`);
    out.rows.push({ team, afit, acc, hpAcc });
  }
}
if (PART === 'aid') {
  // 助手ごとの伸び(みゅあ・あつ・ききの特色の案)。β3 の効き方は切(助手の特色は編成の強さと関係しない)
  const PLANS = ['ev', 'balance', 'hp', 'oma-bal'];
  const NAME = { ev: '期待値', balance: 'バランス', hp: '体力管理', 'oma-bal': 'おまかせ' };
  const ROWS = [['mua', 'now', 'みゅあ(今)'], ['atsu', 'now', 'あつ(今)'], ['kiki', 'k0', 'きき 案K0 疲れ−15%(今の芯)'], ['kiki', 'k1', 'きき 案K1 得意1位の伸び+10%'], ['kiki', 'k2', 'きき 案K2 大成功の率+6点']];
  for (const team of ['base', 'realS']) {
    console.log(`\n### 編成 ${team}(総合力の中央。かっこはみゅあ = 100。ゲームオーバーの割合)`);
    console.log(`| 助手 | ${PLANS.map((p) => NAME[p]).join(' | ')} | 平均 |`);
    console.log(`|---|${PLANS.map(() => '---').join('|')}|---|`);
    let ref = null;
    for (const [aid, v, label] of ROWS) {
      AID = aid; S = sucOf(v); const r = {}; const ov = {};
      for (const plan of PLANS) {
        const pw = []; let over = 0;
        for (const sp of SPECIES) for (let seed = 1; seed <= SEEDS; seed++) {
          const id = `ga-${team}-${sp}-${seed}`; reseed(seed);
          let s = newRun(id, sp, team, false);
          s = plan.startsWith('oma-') ? msxOmaPlay(S, s, { policy: plan.slice(4), fight }).s : playOut(s, plan, rngOf(seed), focusOf(s));
          const x = summary(s); pw.push(x.power); over += x.over;
        }
        r[plan] = med(pw); ov[plan] = over / pw.length; process.stderr.write('.');
      }
      if (!ref) ref = r;
      const mean = avg(PLANS.map((p) => r[p] / ref[p] * 100));
      out.rows.push({ team, aid, v, ...r });
      console.log(`| ${label} | ${PLANS.map((p) => `${fmt(r[p])}(${Math.round(r[p] / ref[p] * 100)}${ov[p] ? `・GO ${Math.round(ov[p] * 100)}%` : ''})`).join(' | ')} | ${mean.toFixed(0)} |`);
    }
  }
}
if (PART === 'aid3') {
  // 3人の助手 × 案。上手な人 = 育て方6つのうち、その助手でいちばん強い育て方 / 回すだけの人 = バランス(くじ)
  const PLANS = ['ev', 'train', 'shugyo', 'hp', 'rest', 'balance'];
  const NAME = { ev: '期待値', train: 'トレ重視', shugyo: '修行重視', hp: '体力管理', rest: '休み多め', balance: 'くじ' };
  const VS = String(arg('--variant', 'mua05,aidA,aidB,aidC')).split(',');
  const team = arg('--team', 'realS');
  for (const v of VS) {
    S = sucOf(v);
    console.log(`\n### 案 ${v}・編成 ${team}(総合力の中央・6種 × ${SEEDS}回)`);
    console.log(`| 助手 | ${PLANS.map((p) => NAME[p]).join(' | ')} | 上手な人(いちばん強い育て方) | 回すだけ(くじ) |`);
    console.log(`|---|${PLANS.map(() => '---').join('|')}|---|---|`);
    for (const aid of ['mua', 'atsu', 'kiki']) {
      AID = aid; const r = {};
      for (const plan of PLANS) {
        const pw = [];
        for (const sp of SPECIES) for (let seed = 1; seed <= SEEDS; seed++) {
          const id = `g3-${team}-${sp}-${seed}`; reseed(seed);
          let s = newRun(id, sp, team, false); s = playOut(s, plan, rngOf(seed), focusOf(s)); pw.push(summary(s).power);
        }
        r[plan] = med(pw); process.stderr.write('.');
      }
      const best = PLANS.slice().sort((a, b) => r[b] - r[a])[0];
      out.rows.push({ v, team, aid, ...r, best });
      console.log(`| ${aid} | ${PLANS.map((p) => fmt(r[p])).join(' | ')} | ${fmt(r[best])}(${NAME[best]}) | ${fmt(r.balance)} |`);
    }
  }
}
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out));
