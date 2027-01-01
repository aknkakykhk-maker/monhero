#!/usr/bin/env node
// 武器の熟練の公開の印が切の間、戦いが前の版と1つも変わらない事を、同じ種の戦いの状態を1手ずつ比べて確かめる。保存・通信なし。
//   node tools/mode/beat-quest-jukuren-same.js --base <比べる版> [--seeds 6]
//   遊び方: 物語(第1〜30話)・周回・修行・無限回廊と同じ形の戦い。1手ごとに、状態の JSON を丸ごと比べる(1文字でも違えば、話・種・何手目かを出して止まる)
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads'), path = require('node:path'), fs = require('node:fs'), os = require('node:os'), { execFileSync } = require('node:child_process');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
if (!isMainThread) {
  const { root, part, parts, seeds } = workerData, T = path.join(root, 'tools/mode/'), { Q, fight, seedOf, begin, field, equipment } = require(T + 'beat-quest-port-run'), { fixed } = require(T + 'beat-quest-port-teams'), crypto = require('node:crypto');
  const SPOTS = [1, 2, 3].flatMap((ch) => Q.BEAT_QUEST_TRAIN_SPOTS[ch] || []);
  const jobs = []; for (let n = 0; n < seeds; n++) { for (let no = 1; no <= 30; no++) jobs.push(['story', no, n], ['lap', no, n]); for (const spot of SPOTS) jobs.push(['train', spot.id, n]); for (const f of [3, 10, 25, 40]) jobs.push(['mugen', f, n]); }
  const out = {};
  jobs.forEach(([mode, no, n], at) => {
    if (at % parts !== part) return; const sum = [], add = (b) => sum.push(crypto.createHash('md5').update(JSON.stringify(b)).digest('hex').slice(0, 12)), opt = { seed: seedOf(n, typeof no === 'number' ? no : 7, 9), rate: [0.55, 0.8, 0.95][n % 3], ex: true, vary: true, observe: add, trace: (_a, b) => add(b) }; let end = ''; Q.measureSeed(opt.seed); // 周回の拾い物のくじ(Math.random)もそろえる
    try {
      if (mode === 'train') { const spot = SPOTS.find((x) => x.id === no), ch = Q.beatQuestTrainChapter(spot), at = ch * 10, s = fixed(at, 3 + (n % 2), n % 3, 'lap'), lv = Q.beatQuestTrainLevels(s.story, spot).at(-1); end = fight(s, { ...opt, mode, no: at, spot, lv }).reason; }
      else if (mode === 'mugen') {
        const s = fixed(12, 3 + (n % 2), n % 3), foe = { kind: no % 10 ? 'minion' : 'boss', id: 'mugen', sp: 'Golem', name: 'x', hp: 900 + 60 * no, atk: 30 + 3 * no, speed: 50, lv: no }, rng = Q.beatQuestRng(opt.seed);
        let b = Q.beatQuestTurnStart({ party: field(s), boss: foe, tier: 2, equip: equipment(s), progression: true, ch: 1 }); b.run = { story: 999, train: 'mugen', trainLv: no, step: 0, seed: opt.seed, foes: [foe] }; add(b);
        for (let k = 0; k < 400 && !b.over; k++) { const now = Q.beatQuestTurnNow(b), ready = now.who === 'ally' && Q.beatQuestExReady(b), r = opt.rate + (rng() - 0.5) * 0.16, m = now.who === 'ally' && b.members[now.i]; b = ready && ready.length ? Q.beatQuestExFire(b, ready) : Q.beatQuestTurnApply(b, { rate: r, crit: false, marv: r - 0.2, mJ: Math.round((r - 0.2) * 20), nJ: 20, done: true }, m ? Q.beatQuestPickTechFor({ ...m, techs: m.techs.filter((t) => !Q.beatQuestTechLocked(b, m, Q.beatQuestTechById(m.sp, t, m))) }, r) : null); add(b); }
        end = b.over;
      } else end = fight(fixed(no, 3 + (n % 2), n % 3, mode), { ...opt, mode, no }).reason;
    } catch (e) { end = '止まった: ' + e.message.slice(0, 120); }
    out[`${mode} ${no} 種${n}`] = { end, sum };
  });
  parentPort.postMessage(out); return;
}
const base = arg('base'), seeds = Number(arg('seeds', 6)); if (!base) throw Error('--base に、比べる版を書く'); const root = path.resolve(__dirname, '../..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bqj-base-'));
execFileSync('sh', ['-c', 'git -C "$1" archive "$2" -- tools/mode ":(exclude)tools/mode/authoring" tools/masmon-battle monster-hero/src/parts monster-hero/data | tar -x -C "$3"', 'sh', root, base, dir], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
const run = (r, part, parts) => new Promise((ok, ng) => { const w = new Worker(__filename, { workerData: { root: r, part, parts, seeds } }); w.on('message', ok); w.on('error', ng); });
Promise.all([0, 1].flatMap((p) => [run(dir, p, 2), run(root, p, 2)])).then(([a0, b0, a1, b1]) => {
  const A = { ...a0, ...a1 }, B = { ...b0, ...b1 }; let moves = 0, bad = 0; const ends = {};
  for (const [k, a] of Object.entries(A)) { const b = B[k], at = a.sum.findIndex((x, i) => x !== b.sum[i]); moves += a.sum.length; const m = k.split(' ')[0]; ends[m] = ends[m] || {}; ends[m][a.end] = (ends[m][a.end] || 0) + 1; if (at >= 0 || a.sum.length !== b.sum.length || a.end !== b.end) { bad++; console.log(`違う: ${k} ${at}手目 ${a.end} / ${b.end}`); } }
  console.log(JSON.stringify(ends)); console.log(`${Object.keys(A).length}回の戦い・${moves}手を比べて、違い ${bad}`); if (bad || !moves) process.exitCode = 1;
}).finally(() => fs.rmSync(dir, { recursive: true, force: true }));
