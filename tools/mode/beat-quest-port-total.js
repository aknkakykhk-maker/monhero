#!/usr/bin/env node
// 敵の「総合の点」と、味方の伸びを、同じ土台で測る(社長 r1226-560〜569・591・723)。計算の遊び手の数字で、人が遊んだ数字ではない。
//   node tools/mode/beat-quest-port-total.js --who base,std [--samples 2] [--tries 3] [--from 1] [--to 20] [--foe '{"11":[1.2,0.8]}'] [--json 出力.json]
// 敵は、味方の伸びの分の上乗せ(武器の能力・隊の道具)を割り戻した形で戦わせる。--foe は 話ごとのボスの [ライフ, 攻撃] の倍率
//   base のほかの隊は、--foe に無い話と道中には、本体が今掛けている上乗せを掛ける(= 今のゲームと同じ強さ)。--game は、差し替えを全くしない形
// 隊
//   base … 線を引いた時の隊。寄り道なし・体験版の3体・武器の能力も道具も無し(点の sum は必ずこの隊で測る。隊を変えると点も変わる)
//   std  … ★基準の人(窓口の決め 2026-12-31。これからの測りは全部この人)★
//          成績80%・1話ごとに周回3回と修行3回・結果の画面が勧めるアビリティを選ぶ・手に入った防具とアクセをふつうに強化・隊の道具を枠に入れる・刻印と新しい武器4種あり
//   gc   … std が、防具とアクセも作る(#11365 の印を入れた形) / 60 … 成績60%・周回6回のほかは std と同じ
//   ほかの名前は下の WHO。std から1つずつ外した隊
// 道中と勝ち負けで育ちが変わらないよう、物語は弱い敵で先へ進ませ、各話の出発の時の隊の写しで、本当の敵と --tries 回戦わせる
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs');
const { gameUp } = require('./beat-quest-port-world');
const std = { rate: .8, ex: true, laps: 3, practice: 3, forge: true, perks: true, armorForge: true, lifeFromPort: true };
const WHO = {
  base: { plan: { rate: .8, ex: true, laps: 0, items: false }, world: { armStat: false, new4: false, insc: false }, picks: ['Mocchi', 'Tiger', 'Suezo'] },
  stat: { plan: { rate: .8, ex: true, laps: 0, items: false }, world: { new4: false, insc: false } },
  item: { plan: { rate: .8, ex: true, laps: 0 }, world: { new4: false, insc: false } },
  std: { plan: std, world: {} },
  gc: { plan: { ...std, craft: true }, world: { gc: true } },
  60: { plan: { ...std, rate: .6, laps: 6 }, world: {} },
  95: { plan: { ...std, rate: .95, laps: 1, practice: 0 }, world: {} },
  prep: { plan: { ...std, perks: false, armorForge: false, lifeFromPort: false }, world: { new4: false, insc: false } },
  noperk: { plan: { ...std, perks: false }, world: {} },
  noforge: { plan: { ...std, armorForge: false }, world: {} },
  noinsc: { plan: std, world: { insc: false } },
  nonew4: { plan: std, world: { new4: false } },
  noitem: { plan: { ...std, items: false }, world: {} },
};
const NA = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2, 7: 2, 8: 2, 9: 2, 10: 3, 11: 1, 12: 2, 13: 1, 14: 2, 15: 1, 16: 2, 17: 2, 18: 2, 19: 3, 20: 3, 21: 1, 22: 2, 23: 1, 24: 1, 25: 2, 26: 1, 27: 1, 28: 1, 29: 2, 30: 2 }; // いやらしさ(嫌な技の数)
const K = 0.146569; // 第20話が1000点になる数。固定
const line = (no) => 29 + 67 * (no - 1) ** 1.10; // 社長 r1226-742
const point = ({ hp, def, atk, spd, sum, twice = 1 }, na) => {
  const ae = Math.min(atk, 50) + Math.max(0, atk - 50) * .08, cut = 300 / (300 + def * .9 + ae * .45);
  return K * Math.sqrt(hp / cut * sum * spd * twice / 60) * (1 + .06 * na);
};
if (!isMainThread) {
  const { jobs, samples, tries, from, to, foe, game } = workerData, who = WHO[workerData.who];
  require('./beat-quest-port-world').use(game ? who.world : { items: false, armFoe: false, ...who.world, text: (workerData.text || []).map(([f, a, b]) => [f, new RegExp(a), b]) });
  const { Q, seedOf, fight } = require('./beat-quest-port-run'), { journey, pickPerks, held, worn } = require('./beat-quest-port-journey');
  const scale = (h, a, rh = h, ra = a) => (b) => Q.beatQuestFoePower(b, { bossHp: h, bossAtk: a, roadHp: rh, roadAtk: ra }, true);
  // 育つ道を比べる時だけ: 出発の時の隊の写しを、Lv・武器の強化・防具の強化をその分だけ足した形にする(上限は world.text で外す)
  const lift = ({ lv = 0, arm = 0, gear = 0 } = {}) => (s) => {
    const t = structuredClone(s), w = held(t), g = worn(t);
    for (const m of t.party.members) for (let i = 0, l = Q.beatQuestLevelOf(m.exp).lv; i < lv; i++) m.exp += Q.beatQuestExpToNext(l + i);
    for (const x of t.arms.items) if (w.has(x.uid)) x.plus += arm;
    for (const x of t.gear.items) if (g.has(x.uid)) x.plus = (x.plus || 0) + gear;
    if (lv && who.plan.perks) pickPerks(t, who.plan.rate);
    return t;
  };
  const grown = lift(workerData.lift);
  const soft = scale(.5, .1), out = [];
  for (const [pick, k] of jobs) {
    const measure = (s, opt, settle) => {
      const { no } = opt, [uh, ua] = game || workerData.who === 'base' ? [1, 1] : gameUp(no), x = [...(foe[no] || [uh, ua]), uh, ua], real = { ...opt, mod: x.slice(0, 4).every((v) => v === 1) ? undefined : scale(...x) };
      const row = { no, pick, k, n: tries, win: 0, left: 0, road: 0, rounds: 0, dealt: 0, turns: 0, sum: 0, acts: 0, frac: 0, hits: 0, boss: 0 };
      if (no >= from && no <= to) for (let i = 0; i < tries; i++) {
        let seen = 0;
        const observe = (b) => {
          if (b.foe.kind !== 'boss' || seen++) return;
          const f = b.foe, m = b.members, mean = (g) => m.reduce((n, y) => n + g(y), 0) / m.length;
          Object.assign(row, { name: f.name, hp: f.hpMax, atk: Math.max(f.pow, f.wise), def: f.tough, spd: f.speed, twice: Q.beatQuestIslandTwice(b) ? 2 : 1, lv: m[0].lv, hpMax: mean((y) => y.hpMax), pow: mean((y) => Math.max(y.pow, y.wise)), tough: mean((y) => y.tough) });
          row.boss++;
        };
        const trace = (a, b, now) => {
          if (a.foe.kind !== 'boss') return;
          const g = a.foe.hp - b.foe.hp, h = b.log.slice(a.log.length).find((v) => v.k === 'foe');
          if (g > 0) row.dealt += g;
          if (now.who === 'ally') row.turns++;
          if (h) { row.acts++; h.vs.forEach((v, j) => { if (v > 0) { row.sum += v; row.frac += v / a.members[j].hpMax; row.hits++; } }); }
        };
        const r = fight(grown(s), { ...real, seed: seedOf(k, no, 7, i), observe, trace }, settle);
        row.win += r.win; row.road += r.boss; row.force = r.force;
        if (r.win) { row.left += r.hp; row.rounds += r.rounds; }
      }
      if (no >= from && no <= to) out.push(row);
      return fight(s, { ...opt, mod: soft }, settle);
    };
    journey(pick, { code: workerData.who, ...who.plan, mod: undefined, measure, measureFrom: 1 }, k, to);
  }
  parentPort.postMessage(out);
}
// 味方の耐える力: ボスの攻撃を何倍にすると、勝率がちょうど5割になるか。同じ隊の写しに、grid の倍率を順に当てて、間を線でつなぐ
function half({ who, grid, hp = () => 1, ...opt }) {
  return grid.reduce((p, g) => p.then(async (list) => {
    const foe = Object.fromEntries(Array.from({ length: (opt.to || 20) - (opt.from || 1) + 1 }, (_, i) => i + (opt.from || 1)).map((no) => { const x = (opt.foe || {})[no] || [1, 1]; return [no, [x[0] * hp(no), x[1] * g]]; }));
    return [...list, await run({ ...opt, who, foe })];
  }), Promise.resolve([])).then((list) => Object.fromEntries(Object.keys(list[0]).map((no) => {
    const w = list.map((r) => r[no].win); let at = null;
    for (let i = 1; i < w.length && at === null; i++) if (w[i - 1] >= 50 && w[i] < 50) at = grid[i - 1] * (grid[i] / grid[i - 1]) ** ((w[i - 1] - 50) / (w[i - 1] - w[i]));
    return [no, { at, win: w }];
  })));
}
// 同じ隊の並びを、4つに分けて同時に測る
function run({ who, samples = 2, tries = 3, from = 1, to = 20, foe = {}, game = false, jobs = 4, lift, text }) {
  const { picks } = require('./beat-quest-port-journey'), list = Array.from({ length: samples }, (_, k) => (WHO[who].picks || picks).map((p, i) => [p, k * 8 + i])).flat();
  return Promise.all(Array.from({ length: Math.min(jobs, list.length) }, (_, j) => new Promise((ok, no) => {
    const w = new Worker(__filename, { workerData: { who, lift, text, tries, from, to, foe, game, jobs: list.filter((_, i) => i % jobs === j) } });
    w.on('message', ok); w.on('error', no);
  }))).then((parts) => {
    const all = parts.flat(), rows = {};
    for (let no = from; no <= to; no++) {
      const L = all.filter((r) => r.no === no); if (!L.length) continue;
      const S = (k) => L.reduce((n, r) => n + (r[k] || 0), 0), B = L.filter((r) => r.boss), M = (k) => B.reduce((n, r) => n + r[k], 0) / B.length;
      const r = { no, name: B[0]?.name, groups: L.length, win: 100 * S('win') / S('n'), road: 100 * S('road') / S('n'), left: S('left') / S('win'), rounds: S('rounds') / S('win'), hp: M('hp'), atk: M('atk'), def: M('def'), spd: M('spd'), twice: M('twice'),
        sum: S('sum') / S('acts'), frac: 100 * S('frac') / S('hits'), dpr: S('dealt') / S('turns'), lv: M('lv'), hpMax: M('hpMax'), pow: M('pow'), tough: M('tough') };
      rows[no] = { ...r, point: point(r, NA[no]), line: line(no) };
    }
    return rows;
  });
}
module.exports = { WHO, NA, K, line, point, gameUp, run, half };
if (require.main === module && isMainThread) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const opt = { samples: +arg('samples', 2), tries: +arg('tries', 3), from: +arg('from', 1), to: +arg('to', 20), foe: JSON.parse(arg('foe', '{}')), game: process.argv.includes('--game'), jobs: +arg('jobs', 4) };
  const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  (async () => {
    const all = {};
    for (const who of arg('who', 'base').split(',')) {
      const rows = all[who] = await run({ ...opt, who });
      console.log(`\n[${who}]\n話 | 敵 | 組 | 勝率% | ボスに着いた% | 勝った時のライフ% | ラウンド | 敵 ライフ・攻撃・防御・速さ | 1回の行動の被害の合計 | 1撃の割合% | 味方の1回の行動で与えた | Lv | 隊のライフ・攻撃・防御 | 点${who === 'base' ? '' : '(参考。この隊の被害で出した物)'} | 線`);
      for (const r of Object.values(rows)) console.log([r.no, r.name, r.groups, f(r.win), f(r.road), f(r.left), f(r.rounds, 1), [r.hp, r.atk, r.def, r.spd].map((x) => f(x)).join('・'), f(r.sum), f(r.frac), f(r.dpr), f(r.lv, 1), [r.hpMax, r.pow, r.tough].map((x) => f(x)).join('・'), f(r.point), f(r.line)].join(' | '));
    }
    if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(all));
  })().catch((e) => { console.error(e); process.exitCode = 1; });
}
