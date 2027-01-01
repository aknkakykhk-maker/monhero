// ボスの攻撃を下げてライフを上げた時、勝率が前と同じかを、同じ隊・同じくじで比べる。本体のファイルは変えない。
//   node <この道具> keep <隊.bin> [組 48]      … 第21〜30話に着いた時の隊を1度だけ取り置く(4本同時で約40秒)
//   node <この道具> try <隊.bin> <案.json> [回 24] [話 23,24,27]  … 取り置いた隊で、案ごとにボス戦までを測る(数秒〜20秒)
//     案: {"今":{}, "A":{"23":{"bossHp":1.5,"bossAtk":4.2,"くちばし突き":18}}}  bossHp・bossAtk は物語の表の数、ほかは技の威力
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads'), fs = require('node:fs'), v8 = require('node:v8');
const T = require('node:path').resolve(__dirname, '../../../../tools/mode') + '/', J = 4;
const std = { code: '80', between: true, learn: true, lifeFromPort: true, rate: .8, ex: true, laps: 3, practice: 3, forge: true, perks: true, armorForge: true, measureFrom: 21 };
if (!isMainThread) {
  const { cmd, j, file, n, plan, tries, nos } = workerData;
  if (cmd === 'try') require(T + 'beat-quest-port-world').use({ text: Object.entries(plan).flatMap(([no, x]) => Object.entries(x).map(([k, v]) => [/^boss/.test(k) ? '39-beat-quest-turn.jsx' : '39-beat-quest-island.jsx',
    /^boss/.test(k) ? new RegExp('(\\n  ' + no + ': Object\\.freeze\\(\\{ roadHp: 1\\.2,[^}]*?\\b' + k + ': )[\\d.]+') : new RegExp("(beatQuestPortMove\\('" + k + "', )[\\d.]+"), '$1' + v])) });
  const { journey, picks } = require(T + 'beat-quest-port-journey'), { fight, seedOf } = require(T + 'beat-quest-port-run');
  if (cmd === 'keep') {
    const out = [];
    for (let k = j; k < n; k += J) journey(picks[k % picks.length], { ...std, measure: (s, o, settle) => { out.push({ k, no: o.no, s: structuredClone(s), seed: o.seed, now: o.now, regroup: o.regroup }); return fight(s, o, settle); } }, k, 30);
    parentPort.postMessage(v8.serialize(out));
  } else {
    let settle; journey('Mocchi', { ...std, measureFrom: 1, measure: (s, o, f) => { settle = f; return fight(s, o, f); } }, 0, 1);
    const all = v8.deserialize(fs.readFileSync(file)).filter((x) => nos.includes(x.no)).filter((_, i) => i % J === j), R = {};
    for (const x of all) {
      const r = (R[x.no] = R[x.no] || { win: [], rounds: [], one: [], all: [], full: 0, ko: 0, mv: {} }); let w = 0;
      for (let i = 0; i < tries; i++) {
        const res = fight(structuredClone(x.s), { ...std, mode: 'story', no: x.no, seed: i ? seedOf(x.k, x.no, 7, i) : x.seed, now: x.now, vary: true, regroup: x.regroup, trace: (b, a, now) => {
          const l = now.who === 'foe' && b.foe.kind === 'boss' && a.log[b.log.length]; if (!l || l.k !== 'foe') return;
          l.vs.forEach((v, m) => { if (!(v > 0)) return; const M = b.members[m], f = v / M.hpMax; (l.target === 'all' ? r.all : r.one).push(f); (r.mv[l.tech + (l.target === 'all' ? '(全)' : '')] ||= []).push(f); if (M.hp === M.hpMax) { r.full++; if (f >= 1) r.ko++; } });
        } }, settle);
        if (res.win) { w++; r.rounds.push(res.rounds); }
      }
      r.win.push([x.k, w / tries]);
    }
    parentPort.postMessage(R);
  }
} else {
  const [cmd, file, a, b, c] = process.argv.slice(2), run = (d) => Promise.all(Array.from({ length: J }, (_, j) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { cmd, j, file, ...d } }); w.on('message', ok); w.on('error', no); })));
  (async () => {
    if (cmd === 'keep') { const L = (await run({ n: Number(a || 48) })).flatMap((x) => v8.deserialize(x)); fs.writeFileSync(file, v8.serialize(L)); console.log(L.length + '件を取り置いた'); return; }
    const plans = JSON.parse(fs.readFileSync(a, 'utf8')), nos = (c || '23,24,27').split(',').map(Number), mid = (L, q = .5) => (L.length ? Math.round(100 * L.sort((x, y) => x - y)[Math.floor((L.length - 1) * q)]) + '%' : '—'), base = {};
    console.log('話 | 案 | 勝率 | 今との差 | ラウンド | 単体のまん中 / 9割の所 / 最大 | 全体のまん中 | 満タンから1発で倒れた | 技ごとのまん中');
    for (const [name, plan] of Object.entries(plans)) {
      const P = await run({ plan, tries: Number(b || 24), nos });
      for (const no of nos) {
        if (name !== '今' && !plan[no]) continue;
        const r = P.map((x) => x[no]).filter(Boolean), cat = (k) => r.flatMap((x) => x[k]), win = cat('win'), p = win.reduce((s, x) => s + x[1], 0) / win.length, rd = cat('rounds'), mv = {};
        for (const x of r) for (const k in x.mv) (mv[k] ||= []).push(...x.mv[k]);
        let d = ''; if (name === '今') base[no] = new Map(win); else if (base[no]) { const e = win.map(([k, v]) => v - base[no].get(k)), m = e.reduce((s, x) => s + x, 0) / e.length; d = (100 * m).toFixed(1) + '±' + (100 * Math.sqrt(e.reduce((s, x) => s + (x - m) ** 2, 0) / (e.length - 1) / e.length)).toFixed(1); }
        const one = cat('one'), full = r.reduce((s, x) => s + x.full, 0), ko = r.reduce((s, x) => s + x.ko, 0);
        console.log([no, name, (100 * p).toFixed(1) + '%', d, (rd.reduce((s, x) => s + x, 0) / rd.length).toFixed(1), mid(one) + ' / ' + mid(one, .9) + ' / ' + mid(one, 1), mid(cat('all')), (100 * ko / full).toFixed(1) + '%', Object.entries(mv).map(([k, L]) => k + mid(L) + '(' + L.length + ')').join(' ')].join(' | '));
      }
    }
  })().catch((e) => { console.error(e); process.exitCode = 1; });
}
