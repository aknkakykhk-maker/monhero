#!/usr/bin/env node
// 第2章の強さを、社長の目安(初めての挑戦の勝率)と並べて測る。第1話から自力で進み、本体の戦い・精算・道具をそのまま使う。
//   node tools/mode/beat-quest-port-goal.js --samples 12 --plans 80,60,95 [--tune '{"11":{"bossAtk":3.4}}'] [--trait '{"13":{"rage":0.2}}'] [--jobs 4]
//   80 … 成績80%・1話ごとに周回3回と修行3回 / 60 … 成績60%・周回は倍 / 95 … 成績95%・周回1回だけ。どれも、かけらで武器を強化する
//   組ごとに戦利品の引きを別にする(同じ引きを使い回すと、組の数だけ増えて中身は同じになる)。勝敗は装備の出来でほぼ決まる
//   初めての勝率は、同じ持ち物の隊で種だけ変えた --tries 回の平均。負けたら2回ごとに前の話を2周し、持ち物を引き継いで15回まで挑む
//   基準は、第11話から防具とアクセをライフ優先で選ぶ人。--player '{"lifeFromPort":false}' で、総合力の高い順に付けて、負けてから付け直す人
//   --player '{"uniq":"craft"}' … 宝箱の島の専用武器を、たまった素材で作って持つ人 / "give" … 費用なしで受け取る人(働きの分だけを見る)。付けなければ、専用武器は作らない。"uniqUse":true … その技を、番の2回に1回は使う人
//   --foe '{"11":[1.2,1.1]}' … ボスの数を案に替える(割り戻した敵への [ライフ, 攻撃] の倍率。beat-quest-port-total.js と同じ書き方)
//   ★基準の人は、--player '{"perks":true,"armorForge":true}' を付けた人(アビリティを選び、防具とアクセも強化する。窓口の決め 2026-12-31)
//   --world '{"gc":true}' … 印を入れた形で測る / --text … 育ちの数を案に替える(beat-quest-port-raise.js と同じ) / --from 1 … 第1章も出す / --to 30 … 宝箱の島まで
//   --tune / --trait は測る時だけ数を差し替える。本体のファイルは変えない
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const fs = require('node:fs');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const EXTRA = JSON.parse(arg('player', '{}')); // 装備と技の選び方。wise 威力で配り直す / light 軽い技を選ぶ / lifeFromPort 第11話からライフを優先
const GOAL = { 11: 70, 12: 65, 13: 60, 14: 55, 15: 55, 16: 50, 17: 45, 18: 40, 19: 35, 20: 22 }; // 社長 2026-12-31「全体をもっと難しく」・窓口の目安(±7)
const PLANS = {
  80: { rate: .8, ex: true, laps: 3, practice: 3, forge: true },
  60: { rate: .6, ex: true, laps: 6, practice: 3, forge: true },
  95: { rate: .95, ex: true, laps: 1, practice: 0, forge: true },
};
if (!isMainThread) {
  require('./beat-quest-port-world').use(workerData.world);
  const { tune, trait, jobs, tries } = workerData, read = fs.readFileSync;
  const set = (src, no, k, v, open) => {
    const re = new RegExp('(\\n  ' + no + ': ' + open + '[\\s\\S]*?\\b' + k + ': )[0-9.]+');
    if (!re.test(src)) throw Error('差し替える数が無い 第' + no + '話 ' + k);
    return src.replace(re, '$1' + v);
  };
  fs.readFileSync = function (p, ...a) {
    let r = read.call(this, p, ...a);
    if (typeof r === 'string' && String(p).endsWith('39-beat-quest-turn.jsx')) {
      for (const [no, x] of Object.entries(tune)) for (const [k, v] of Object.entries(x)) r = set(r, no, k, v, 'Object\\.freeze\\(\\{ roadHp');
      const at = r.indexOf('const BEAT_QUEST_PORT_TRAIT = '), end = r.indexOf('\n});', at);
      let t = r.slice(at, end);
      for (const [no, x] of Object.entries(trait)) for (const [k, v] of Object.entries(x)) t = set(t, no, k, v, 'Object\\.freeze\\(\\{');
      r = r.slice(0, at) + t + r.slice(end);
    }
    return r;
  };
  const { journey } = require('./beat-quest-port-journey'), { fight, seedOf } = require('./beat-quest-port-run');
  const mod = workerData.foe && require('./beat-quest-port-world').bossMod(require('./beat-quest-port-run').Q, workerData.foe);
  parentPort.postMessage(jobs.map(([code, pick, k]) => {
    const measure = (s, opt, settle) => {
      if (opt.mode !== 'story') return fight(s, opt, settle);
      const more = Array.from({ length: tries - 1 }, (_, i) => fight(structuredClone(s), { ...opt, seed: seedOf(k, opt.no, 7, i + 1) }, settle));
      const first = fight(s, opt, settle), all = [first, ...more];
      const won = all.filter((x) => x.win);
      return { ...first, p: won.length / all.length, long: won.map((x) => x.rounds), left: won.map((x) => x.hp) };
    };
    return [code, journey(pick, { code, between: true, learn: true, lifeFromPort: true, ...PLANS[code], ...workerData.extra, mod, measure, measureFrom: 1 }, k, workerData.to).map(({ no, p, long, left, attempts, blocked, force, lv, road, laps, uniq, uniqPlays, allyPlays }) => ({ laps, uniq, share: 100 * (uniqPlays || 0) / (allyPlays || 1), no, p, long, left, attempts, blocked: !!blocked, force, lv, road }))];
  }));
} else {
  const { picks } = require('./beat-quest-port-journey');
  const n = Number(arg('samples', 6)), codes = arg('plans', '80').split(','), J = Number(arg('jobs', 4)), tries = Number(arg('tries', 3));
  const tune = JSON.parse(arg('tune', '{}')), trait = JSON.parse(arg('trait', '{}'));
  const jobs = codes.flatMap((c) => Array.from({ length: n }, (_, k) => picks.map((p, i) => [c, p, k * picks.length + i])).flat());
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  Promise.all(Array.from({ length: J }, (_, j) => new Promise((ok, no) => {
    const w = new Worker(__filename, { workerData: { to: Number(arg('to', 20)), world: { ...JSON.parse(arg('world', '{}')), text: JSON.parse(arg('text', '[]')).map(([f, a, b]) => [f, new RegExp(a), b]) }, foe: arg('foe') && JSON.parse(arg('foe')), extra: EXTRA, tune, trait, tries, jobs: jobs.filter((_, i) => i % J === j) } }); w.on('message', ok); w.on('error', no);
  }))).then((parts) => {
    const all = parts.flat();
    for (const c of codes) {
      console.log(`\n[${c}] ${picks.length * n}組\n話 | 着いた組 | 初めての勝率% | 目安% | 平均の挑戦 | 10回で勝てない組 | 15回で止まった組 | 勝った時のライフ% | ボスのラウンド | Lv | 総合力 | 周回の勝ち%${EXTRA.uniq ? ' | 持っている島の専用武器 | 専用の技を使った番%' : ''}`);
      for (let no = Number(arg('from', 9)); no <= Number(arg('to', 20)); no++) {
        const L = all.filter((x) => x[0] === c).map((x) => x[1][no - 1]).filter(Boolean); if (!L.length) continue;
        console.log([no, L.length, f(100 * mean(L.map((r) => r.p))), c === '80' && GOAL[no] || '', f(mean(L.filter((r) => !r.blocked).map((r) => r.attempts)), 1), L.filter((r) => r.blocked || r.attempts > 10).length, L.filter((r) => r.blocked).length, f(mean(L.flatMap((r) => r.left))), f(mean(L.flatMap((r) => r.long)), 1), f(mean(L.map((r) => r.lv)), 1), f(mean(L.map((r) => r.force))), f(100 * mean(L.flatMap((r) => r.laps).map(Number))), ...(EXTRA.uniq ? [f(mean(L.map((r) => r.uniq)), 1), f(mean(L.map((r) => r.share)))] : [])].join(' | '));
      }
    }
  }).catch((e) => { console.error(e); process.exitCode = 1; });
}
