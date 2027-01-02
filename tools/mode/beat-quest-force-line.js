#!/usr/bin/env node
// 「おすすめの総合力」を、今の難しさから出す。準備した人(アビリティ・防具とアクセの強化・道具あり)が、その話に勝てる総合力を測る。
//   node tools/mode/beat-quest-force-line.js [--samples 2] [--tries 3] [--goal 0.8] [--jobs 4] [--from 1] [--back 5(何話先まで戦わせるか。楽な話の線は、弱い隊がいないと出ない)] [--player '{"craft":true}'] [--world '{"gc":true}'] [--json out.json] [--raw raw.json]
//   --try '{"29":[[1,1.1],[1.1,1.05]]}' … その話の山場の敵に [ライフの倍率, 攻撃の倍率] を掛けた案を、同じ隊・同じくじで並べて測る(本体のファイルは変えない)
//   第1話から自力で進んだ隊(育て方を3通り)に、その話と、その先の話を戦わせる。弱めの隊も入るので、総合力と勝つ割合のつながりが分かる
//   勝てる線 … 勝つ割合が goal になる総合力(総合力の対数に対するロジスティック回帰)。敵・隊・本体のファイルは変えない
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const PLANS = { few: { laps: 0, practice: 1 }, std: { laps: 3, practice: 3 }, many: { laps: 6, practice: 3 } };
const READY = { rate: .8, ex: true, forge: true, perks: true, armorForge: true, between: true, learn: true, lifeFromPort: true };
if (!isMainThread) {
  const { jobs, tries, back, world, extra, last, train, plans = {}, from = 1 } = workerData;
  require('./beat-quest-port-world').use(world);
  const { journey } = require('./beat-quest-port-journey'), { Q, fight, seedOf } = require('./beat-quest-port-run');
  const out = [];
  for (const [code, pick, k] of jobs) {
    const practice = (s, opt, settle) => { // --train … 港の修行の主。話の番号の代わりに、選んだLvごとに見る
      for (const lv of [12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34]) {
        const spot = Q.BEAT_QUEST_TRAIN_SPOTS[2].filter((x) => x.after < opt.no && Q.beatQuestTrainLevels(s.story, x).includes(lv)).at(-1); if (!spot) continue;
        const list = Array.from({ length: tries }, (_, i) => fight(structuredClone(s), { ...opt, mode: 'train', no: Math.max(11, opt.no - 1), spot, lv, seed: seedOf(k, lv, 17, i + 1) }, settle));
        out.push({ no: lv, code, pick, k, at: opt.no, own: false, force: list[0].force, need: list[0].need, n: tries, win: list.filter((x) => x.win).length });
      }
      return fight(s, opt, settle);
    };
    const measure = train ? practice : (s, opt, settle) => {
      for (let no = Math.max(opt.no, from); no <= Math.min(last, opt.no + back); no++) { // --from … その話から先だけを測る(くじは隊と話で決まるので、全部を一度に測った時と同じ結果になる)
        // 隊の数(1〜3体)が変わる話へは、先回りさせない
        if (no !== opt.no && opt.no < 5) break;
        for (const [at, x] of [[no, null], ...(plans[no] || []).map((x) => [`${no} 案${x.join('・')}`, x])]) {
        const mod = x ? (b) => (b.foe.kind === 'boss' ? Q.beatQuestFoePower(b, { bossHp: x[0], bossAtk: x[1] }, true) : b) : undefined;
        const list = Array.from({ length: tries }, (_, i) => fight(structuredClone(s), { ...opt, no, mod, seed: seedOf(k, no, 13, i + 1) }, settle));
        out.push({ no: at, code, pick, k, at: opt.no, lv: list[0].level, own: no === opt.no, force: list[0].force, need: list[0].need, n: tries, win: list.filter((x) => x.win).length });
        }
      }
      Q.measureSeed(seedOf(k, opt.no, 29)); // 測った回数で刻印のくじが進み、本人の旅まで変わるのを防ぐ(--from で測る話を分けても、同じ結果になる)
      return fight(s, opt, settle);
    };
    journey(pick, { ...READY, ...PLANS[code], ...extra, measure, measureFrom: train ? 12 : 1 }, k, last);
  }
  // 推奨(その話の武器を、まだ持っていない / 持っている)も、同じ本体から出す
  const need = {}; for (let no = 1; no <= last; no++) { const n = no < 3 ? 1 : no < 5 ? 2 : 3; need[no] = [false, true].map((g) => Q.beatQuestStoryForce(Q.beatQuestForceNeed(no, n, g), no)); }
  parentPort.postMessage({ out, need });
} else {
  const { picks } = require('./beat-quest-port-journey');
  const n = Number(arg('samples', 2)), J = Number(arg('jobs', 4)), goal = Number(arg('goal', .8)), last = Number(arg('last', 20));
  const jobs = Object.keys(PLANS).flatMap((c) => Array.from({ length: n }, (_, k) => picks.map((p, i) => [c, p, k * picks.length + i])).flat());
  const data = { from: process.argv.includes('--train') ? 1 : Number(arg('from', 1)), tries: Number(arg('tries', 3)), back: Number(arg('back', 5)), last, train: process.argv.includes('--train'), world: JSON.parse(arg('world', '{}')), extra: JSON.parse(arg('player', '{}')), plans: JSON.parse(arg('try', '{}')) };
  // 勝つ割合 = 1 / (1 + e^-(a + b・ln 総合力))。b ≥ 0。ニュートン法に、値が飛ばないための小さな重しを付ける
  // 相棒の種類や拾った品で、同じ総合力でも勝ちやすさが違う。総合力の差は、同じ1人が育つ間の差だけで見て、全員の真ん中の線を出す
  const fit = (all) => {
    const ln = (r) => Math.log(r.force), avg = (a) => a.reduce((x, r) => x + ln(r), 0) / a.length, whole = avg(all);
    const who = (r) => `${r.code}|${r.pick}|${r.k}`, by = new Map(); for (const r of all) by.set(who(r), [...(by.get(who(r)) || []), r]);
    const own = new Map([...by].map(([k, a]) => [k, avg(a)]));
    const L = all.map((r) => ({ ...r, force: Math.exp(ln(r) - own.get(who(r)) + whole) }));
    const m = L.reduce((x, r) => x + Math.log(r.force), 0) / L.length; let a = 0, b = 5;
    for (let t = 0; t < 60; t++) {
      let g0 = 0, g1 = -b * .002, h00 = 1e-6, h01 = 0, h11 = .002;
      for (const r of L) { const x = Math.log(r.force) - m, p = 1 / (1 + Math.exp(-(a + b * x))), w = r.n * p * (1 - p); g0 += r.win - r.n * p; g1 += (r.win - r.n * p) * x; h00 += w; h01 += w * x; h11 += w * x * x; }
      const d = h00 * h11 - h01 * h01, s = Math.min(1, 3 / (Math.abs((h11 * g0 - h01 * g1) / d) + 1e-9)); a += s * (h11 * g0 - h01 * g1) / d; b += s * (h00 * g1 - h01 * g0) / d;
    }
    return { at: (q) => Math.exp(m + (Math.log(q / (1 - q)) - a) / b), b };
  };
  Promise.all(Array.from({ length: J }, (_, j) => new Promise((ok, no) => {
    const w = new Worker(__filename, { workerData: { ...data, jobs: jobs.filter((_, i) => i % J === j) } }); w.on('message', ok); w.on('error', no);
  }))).then((parts) => {
    const all = parts.flatMap((p) => p.out), need = parts[0].need, rows = [];
    console.log(`${jobs.length}組・1話${data.tries}回ずつ。勝てる線 = ${goal * 100}%勝てる総合力\n話 | 今の推奨(武器の前・後) | 準備した人の総合力 | その勝率% | 勝てる線 | 50%の線 | 推奨÷線 | 戦い | 全体の勝率%`);
    const nos = Array.from({ length: (data.train ? 40 : last) - Number(arg('from', 1)) + 1 }, (_, i) => i + Number(arg('from', 1))).flatMap((no) => [no, ...(data.plans[no] || []).map((x) => `${no} 案${x.join('・')}`)]);
    for (const no of nos) {
      const L = all.filter((r) => r.no === no), S = L.filter((r) => r.own && r.code === 'std'), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length; if (!L.length) continue;
      const tot = L.reduce((x, r) => x + r.n, 0), won = L.reduce((x, r) => x + r.win, 0), f = won < tot * .97 ? fit(L) : null; // 弱い隊でもほとんど勝つ話は、線を出せない
      const line = f && f.b > 1 ? Math.round(f.at(goal)) : null, half = f && f.b > 1 ? Math.round(f.at(.5)) : null;
      rows.push({ no, need: data.train ? [L[0].need, L[0].need] : need[no] || need[parseInt(no, 10)], force: Math.round(mean(S.map((r) => r.force))), p: mean(S.map((r) => r.win / r.n)), line, half, low: Math.min(...L.map((r) => r.force)) });
      const r = rows.at(-1); console.log([no, r.need.join('・'), r.force || '—', r.p >= 0 ? Math.round(100 * r.p) : '—', line ?? `出ない(${r.low}の隊でも勝つ)`, half ?? '—', line ? (r.need[1] / line).toFixed(2) : '—', tot, Math.round(100 * won / tot)].join(' | '));
    }
    if (arg('raw')) require('node:fs').writeFileSync(arg('raw'), JSON.stringify(all)); // 1組ごとの控え(強さの段ごとに見る時)
    if (arg('json')) require('node:fs').writeFileSync(arg('json'), JSON.stringify(rows, null, 1) + '\n');
  }).catch((e) => { console.error(e); process.exitCode = 1; });
}
