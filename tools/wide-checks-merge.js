// CI の「広い検査」を何台かに分けて回した結果(--shard i/n --json)を1つの wide-checks.json にまとめる(2026-12-07 r1207-018)。
//
//   node tools/wide-checks-merge.js <台ごとの結果が入った場所> <まとめの出力先> [台数]
//
// まとめる前に確かめること(どれかが崩れたら NG で終わる):
//   ・台数ぶんの結果が揃っている(台が落ちて結果が無い・足りないのを「通った」にしない)
//   ・全台が同じ「選んだ検査の一覧」を持っている(台ごとに選び方がずれていない)
//   ・各台が回した検査 = 割り当てた検査(途中で止まって回していない物が無い)
//   ・全台の割り当ての和 = 選んだ全部で、同じ検査が2台に載っていない(漏れ・重複なし)
// 終わりのコード: 確かめが崩れた・元から落ちる一覧に無い失敗がある → 1(今の広い検査と同じ見え方)
const fs = require('fs');
const path = require('path');

function findJsons(dir) {
  const out = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const full = path.join(d, f);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (f.endsWith('.json')) out.push(full);
    }
  })(dir);
  return out.sort();
}

// 台ごとの結果(配列)から、まとめた結果と問題点を作る。道具の検査(wide-checks-shard-check.js)からも使う
function merge(shards, expectTotal) {
  const problems = [];
  const total = expectTotal || (shards[0] && shards[0].shard && shards[0].shard.total) || 0;
  const byIndex = new Map();
  for (const s of shards) {
    if (!s.shard) { problems.push('台の印(shard)が無い結果がある'); continue; }
    if (byIndex.has(s.shard.index)) problems.push(`${s.shard.index} 台目の結果が2つある`);
    byIndex.set(s.shard.index, s);
    if (s.shard.total !== total) problems.push(`${s.shard.index} 台目の台数(${s.shard.total})が他と違う(${total})`);
  }
  for (let i = 1; i <= total; i++) if (!byIndex.has(i)) problems.push(`${i}/${total} 台目の結果が無い(その台が途中で止まった)`);
  const planned = shards.find(s => s.shard) ? shards.find(s => s.shard).shard.planned : [];
  const key = JSON.stringify(planned);
  for (const [i, s] of byIndex) if (JSON.stringify(s.shard.planned) !== key) problems.push(`${i} 台目が選んだ検査の一覧が他の台と違う`);
  const seen = new Map();
  for (const [i, s] of byIndex) {
    for (const c of s.shard.assigned) { if (seen.has(c)) problems.push(`重複: ${c} が ${seen.get(c)} 台目と ${i} 台目の両方に割り当てられた`); seen.set(c, i); }
    const ran = new Set(s.results.map(r => r.command));
    for (const c of s.shard.assigned) if (!ran.has(c)) problems.push(`${i} 台目: ${c} を回していない`);
    for (const c of ran) if (!s.shard.assigned.includes(c)) problems.push(`${i} 台目: 割り当てていない ${c} を回した`);
  }
  for (const c of planned) if (!seen.has(c)) problems.push(`漏れ: ${c} がどの台にも割り当てられていない`);
  for (const c of seen.keys()) if (!planned.includes(c)) problems.push(`選んでいない ${c} が割り当てられた`);
  const results = [];
  for (const i of [...byIndex.keys()].sort((a, b) => a - b)) for (const r of byIndex.get(i).results) results.push(r);
  const bad = results.filter(r => !['OK', 'SKIP'].includes(r.status) && !r.knownFail);
  const merged = {
    at: new Date().toISOString(),
    areas: [...new Set([].concat(...shards.map(s => s.areas || [])))],
    totalSec: Math.max(0, ...shards.map(s => s.totalSec || 0)),
    onMain: shards.every(s => s.onMain === true),
    shards: total,
    shardSec: [...byIndex.keys()].sort((a, b) => a - b).map(i => Math.round(byIndex.get(i).totalSec || 0)),
    planned: planned.length,
    results,
  };
  return { merged, problems, bad };
}

function main() {
  const [dir, out, totalArg] = process.argv.slice(2);
  if (!dir || !out) { console.error('使い方: node tools/wide-checks-merge.js <台ごとの結果の場所> <出力先> [台数]'); process.exit(2); }
  const shards = fs.existsSync(dir) ? findJsons(dir).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))) : [];
  const { merged, problems, bad } = merge(shards, Number(totalArg) || 0);
  fs.writeFileSync(out, JSON.stringify(merged, null, 2));
  const c = s => merged.results.filter(r => r.status === s).length;
  console.log(`広い検査(${merged.shards}台に分けて回した): 選んだ ${merged.planned} 本 / 結果 ${merged.results.length} 本 / OK ${c('OK')} / NG ${c('NG')} / TIMEOUT ${c('TIMEOUT')} / SKIP ${c('SKIP')} / MISSING ${c('MISSING')} / 台ごとの秒 ${merged.shardSec.join(' ')}`);
  const kb = merged.results.filter(r => r.knownFail);
  if (kb.length) console.log(`うち ${kb.length} 本は元から落ちる検査(run-checks-known-fail.json・数えない): ${kb.map(r => r.command).join(' / ')}`);
  for (const p of problems) console.log(`NG(分け方): ${p}`);
  for (const r of bad) { console.log(`NG ${r.status}: ${r.command}`); for (const l of (r.failLines || r.tail || []).slice(0, 6)) console.log('    ' + String(l).slice(0, 200)); }
  console.log(`結果を書き出した: ${out}`);
  process.exit(problems.length || bad.length ? 1 : 0);
}
module.exports = { merge };
if (require.main === module) main();
