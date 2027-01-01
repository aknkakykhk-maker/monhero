#!/usr/bin/env node
// 第3章の強さを、遊び方ごとに並べて測る(約1分)。第1話から自力で進んだ隊で、物語・周回・全オートとも本体の手番と精算を最後まで通す。
//   node tools/mode/beat-quest-island-balance.js [--samples 1] [--uniq craft|give] [--json 出力.json]
//   遊び方 … 成績60%(周回を倍)・80%(基準の人)・95%(周回1回だけ)。どれも準備した人(アビリティ・防具とアクセの強化・道具あり)
//   物語 … その話に初めて挑んだ時に勝った割合(種を変えて3回) / 周回 … ふだんの周回で勝った割合 / 全オート … 同じ隊の周回を、全部オートで回した時に勝った割合(2回)
//   早い勝ち … 第24・30話で、4ラウンド目より前に勝った割合(仕掛けを見ずに終わる戦いが多すぎないか)
//   --uniq … 島の専用武器を持って進んで使う人(作り方は beat-quest-port-journey.js の islandArms)
// 前は、第2章の90行の控え(消した資料)と突き合わせ、古い決まり(foe.island)の戦いを読んでいた。控えとの照合は beat-quest-port-parity-check.js(画面と計算の422戦)が受け持つ。
'use strict';
const assert = require('node:assert/strict');
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const READY = { ex: true, forge: true, perks: true, armorForge: true, between: true, learn: true, lifeFromPort: true };
const PLANS = { 60: { rate: .6, laps: 6, practice: 3 }, 80: { rate: .8, laps: 3, practice: 3 }, 95: { rate: .95, laps: 1, practice: 0 } };
if (!isMainThread) {
  const { journey } = require('./beat-quest-port-journey'), { Q, fight, seedOf } = require('./beat-quest-port-run');
  assert.equal(Q.beatQuestIslandTryOn(), true);
  parentPort.postMessage(workerData.jobs.map(([code, pick, k]) => {
    const seen = {};
    const measure = (s, opt, settle) => {
      const { no } = opt, see = (b) => { assert.equal(b.foe.port?.no, no, '島の戦いになっていない 第' + no + '話'); if (b.foe.kind === 'boss') assert.equal(b.run.step, b.run.foes.length - 1); };
      const more = [1, 2].map((i) => fight(structuredClone(s), { ...opt, seed: seedOf(k, no, 7, i) }, settle)), first = fight(s, { ...opt, observe: see }, settle);
      seen[no] = { story: [first, ...more].map((x) => ({ win: x.win, rounds: x.rounds, hp: x.hp })), auto: [] };
      return first;
    };
    // 全オートは、その話をクリアした後の持ち物で。周回の経験値や戦利品は本線へ持ち込まない
    const beforeLaps = (s, next) => { const no = next - 1; if (no < 21) return; seen[no].auto = [1, 2].map((i) => fight(structuredClone(s), { mode: 'lap', no, rate: 0, auto: true, ex: false, now: Date.UTC(2027, 0, 1), seed: seedOf(k, no, 51, i) }).win); };
    const rows = journey(pick, { ...READY, ...PLANS[code], ...(workerData.uniq ? { uniq: workerData.uniq, uniqUse: true } : {}), measure, beforeLaps, measureFrom: 21 }, k, 30);
    return [code, rows.slice(20).map((r) => ({ no: r.no, laps: r.laps, attempts: r.attempts, blocked: !!r.blocked, force: r.force, need: r.need, lv: r.lv, ...seen[r.no] }))];
  }));
} else {
  const { picks } = require('./beat-quest-port-journey'), n = Number(arg('samples', 1)), J = 4;
  const jobs = Object.keys(PLANS).flatMap((c) => Array.from({ length: n }, (_, k) => picks.map((p, i) => [c, p, k * picks.length + i])).flat());
  Promise.all(Array.from({ length: J }, (_, j) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { uniq: arg('uniq'), jobs: jobs.filter((_, i) => i % J === j) } }); w.on('message', ok); w.on('error', no); }))).then((parts) => {
    const all = parts.flat(), pc = (a) => (a.length ? Math.round(100 * a.filter(Boolean).length / a.length) : '—'), mean = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : '—'), data = {};
    for (const code of Object.keys(PLANS)) {
      const mine = all.filter((x) => x[0] === code).map((x) => x[1]);
      console.log(`\n[成績${code}%] ${mine.length}組\n話 | 着いた組 | 物語% | 周回% | 全オート% | 早い勝ち% | 勝った時のライフ% | Lv | 総合力 | おすすめ | 15回で止まった組`);
      data[code] = [];
      for (let no = 21; no <= 30; no++) {
        const L = mine.map((r) => r[no - 21]).filter(Boolean), S = L.flatMap((r) => r.story), won = S.filter((x) => x.win); assert(L.length, '第' + no + '話に着いた組が無い');
        const row = [no, L.length, pc(S.map((x) => x.win)), pc(L.flatMap((r) => r.laps)), pc(L.flatMap((r) => r.auto)), no === 24 || no === 30 ? pc(S.map((x) => x.win && x.rounds < 4)) : '', mean(won.map((x) => x.hp)), mean(L.map((r) => r.lv)), mean(L.map((r) => r.force)), mean(L.map((r) => r.need)), L.filter((r) => r.blocked).length];
        data[code].push(row); console.log(row.join(' | '));
      }
    }
    if (arg('json')) require('node:fs').writeFileSync(arg('json'), JSON.stringify(data, null, 1) + '\n');
  }).catch((e) => { console.error(e); process.exitCode = 1; });
}
