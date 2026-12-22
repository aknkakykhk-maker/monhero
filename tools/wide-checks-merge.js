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
//
// 変更と関係のない失敗を分ける(2026-12-08 r1207-012 追記3 社長の選択「1-A+1-B」)。--history <history.json>(wide-checks-history.js が CI で作る)を渡すと:
//   ・夜の全検査(main・36 時間以内)でも同じ落ち方をした物 → 「元から(夜の全検査でも落ちる)」。元から落ちる一覧(手で作る json)を毎朝作り直すのと同じ働き
//   ・ここ 24 時間に、ほかの PR(枝)3 本以上で落ちた物 → 「不安定」
//   どちらも名前と落ち方を出すが、終わりのコードには数えない(新しく落ちた物だけで NG にする)。history が無い・読めないときは今までどおり
const fs = require('fs');
const path = require('path');

const FLAKY_MIN_BRANCHES = 3;
const NIGHTLY_MAX_HOURS = 36;
const RECENT_HOURS = 24;
const FAIL_LINE_RE = /(^|\s)(NG|FAIL|失敗|不一致|エラー|Error|Cannot|undefined|✗|❌)/;
const normFailLine = l => l.replace(/\x1b\[[0-9;]*m/g, '').replace(/\d+(\.\d+)?/g, '#').replace(/\s+/g, ' ').trim().slice(0, 240);
const failLinesOfResult = r => (Array.isArray(r.failLines) && r.failLines.length ? r.failLines : String(r.output || '').split('\n').filter(l => FAIL_LINE_RE.test(l)));
// 夜の全検査で同じ落ち方か(落ち方の行が全部、夜の結果の落ち方に含まれる・時間切れどうし)
function sameAsNightly(r, n) {
  if (!n || !['NG', 'TIMEOUT'].includes(n.status)) return false;
  if (r.status === 'TIMEOUT') return n.status === 'TIMEOUT';
  if (n.status !== 'NG') return false;
  const allowed = new Set(failLinesOfResult(n).map(normFailLine).filter(Boolean));
  const lines = failLinesOfResult(r).map(normFailLine).filter(Boolean);
  return allowed.size > 0 && lines.length > 0 && lines.every(l => allowed.has(l));
}
// history: { nightly: { at, onMain, results }, recent: [{ branch, at, ng: [command] }], branch } / now: 比べる時刻(ミリ秒)
// strict: いつも回す短い検査。PR では build で二重に回さなくなった分、ここで落ちたら「元から」「不安定」に入れず必ず数える(build と同じ厳しさ)
function classify(bad, history, now, strict = new Set()) {
  const out = { mainFail: [], flaky: [], fresh: [] };
  const h = history || {};
  const nightly = h.nightly && h.nightly.onMain && Array.isArray(h.nightly.results) && (now - Date.parse(h.nightly.at)) <= NIGHTLY_MAX_HOURS * 3600e3 ? new Map(h.nightly.results.map(r => [r.command, r])) : null;
  const branches = new Map();
  for (const x of Array.isArray(h.recent) ? h.recent : []) {
    if (!x || !x.branch || x.branch === h.branch || !(now - Date.parse(x.at) <= RECENT_HOURS * 3600e3)) continue;
    for (const c of x.ng || []) { if (!branches.has(c)) branches.set(c, new Set()); branches.get(c).add(x.branch); }
  }
  for (const r of bad) {
    if (strict.has(r.command)) out.fresh.push(r);
    else if (nightly && sameAsNightly(r, nightly.get(r.command))) out.mainFail.push(r);
    else if ((branches.get(r.command) || new Set()).size >= FLAKY_MIN_BRANCHES) { r.flakyBranches = branches.get(r.command).size; out.flaky.push(r); }
    else out.fresh.push(r);
  }
  return out;
}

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

// 文書だけの変更では、使わない台が「休み」の印だけを出す(tools/ci/shard-count.sh)。回した台と休んだ台で、決まった台数がちょうどそろうかを見る
function splitIdle(shards, expectTotal) {
  const idle = shards.filter(s => s.idle).map(s => s.idle), ran = shards.filter(s => !s.idle);
  if (!idle.length) return { ran, total: expectTotal, problems: [] };
  const of = idle[0].of;
  const want = Array.from({ length: Math.max(0, expectTotal - of) }, (_, i) => of + 1 + i);
  const ok = Number.isInteger(of) && of >= 1 && idle.every(x => x.of === of) && JSON.stringify(idle.map(x => x.index).sort((a, b) => a - b)) === JSON.stringify(want);
  return { ran, total: ok ? of : expectTotal, problems: ok ? [] : [`休みの台の印が合わない(${JSON.stringify(idle)})`] };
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
    complete: problems.length === 0,
    onMain: shards.every(s => s.onMain === true),
    shards: total,
    shardSec: [...byIndex.keys()].sort((a, b) => a - b).map(i => Math.round(byIndex.get(i).totalSec || 0)),
    planned: planned.length,
    results,
  };
  return { merged, problems, bad };
}

// いつも回す短い検査が、1本でもどの台でも回っていなければ問題にする
function missingAlways(merged, strict) {
  const ran = new Set(merged.results.map(r => r.command));
  return [...strict].filter(c => !ran.has(c)).map(c => `漏れ: いつも回す検査 ${c} が回っていない`);
}

function main() {
  const argv = process.argv.slice(2);
  const hi = argv.indexOf('--history');
  const historyFile = hi >= 0 ? argv.splice(hi, 2)[1] : '';
  const ai = argv.indexOf('--strict-always'), always = ai >= 0;
  if (always) argv.splice(ai, 1);
  const [dir, out, totalArg] = argv;
  if (!dir || !out) { console.error('使い方: node tools/wide-checks-merge.js <台ごとの結果の場所> <出力先> [台数]'); process.exit(2); }
  const shards = fs.existsSync(dir) ? findJsons(dir).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))) : [];
  const { ran, total, problems: idleProblems } = splitIdle(shards, Number(totalArg) || 0);
  const { merged, problems, bad: allBad } = merge(ran, total);
  problems.push(...idleProblems);
  let history = null;
  if (historyFile) { try { history = JSON.parse(fs.readFileSync(historyFile, 'utf8')); } catch (e) { console.log(`(夜の全検査・ほかの PR の結果を読めなかった: ${e.message}。今までどおり分けずに数える)`); } }
  let strict = new Set();
  if (always) {
    strict = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'run-checks-always.json'), 'utf8')).checks);
    problems.push(...missingAlways(merged, strict));
  }
  const cls = classify(allBad, history, Date.now(), strict);
  const bad = cls.fresh;
  for (const r of cls.mainFail) r.mainFail = true;
  for (const r of cls.flaky) r.flaky = true;
  fs.writeFileSync(out, JSON.stringify(merged, null, 2));
  const c = s => merged.results.filter(r => r.status === s).length;
  console.log(`広い検査(${merged.shards}台に分けて回した): 選んだ ${merged.planned} 本 / 結果 ${merged.results.length} 本 / OK ${c('OK')} / NG ${c('NG')} / TIMEOUT ${c('TIMEOUT')} / SKIP ${c('SKIP')} / MISSING ${c('MISSING')} / 台ごとの秒 ${merged.shardSec.join(' ')}`);
  const kb = merged.results.filter(r => r.knownFail);
  if (kb.length) console.log(`うち ${kb.length} 本は元から落ちる検査(run-checks-known-fail.json・数えない): ${kb.map(r => r.command).join(' / ')}`);
  if (history) console.log(`照らし合わせ: 夜の全検査 ${history.nightly ? `${history.nightly.at}(${(history.nightly.results || []).length} 本)` : 'なし(まだ動いていない・取れなかった)'} / ほかの PR の結果 ${(history.recent || []).length} 回(24 時間)`);
  if (cls.mainFail.length) console.log(`うち ${cls.mainFail.length} 本は元から(夜の全検査の main でも同じ落ち方・数えない): ${cls.mainFail.map(r => r.command).join(' / ')}`);
  if (cls.flaky.length) console.log(`うち ${cls.flaky.length} 本は不安定(ここ 24 時間にほかの PR ${FLAKY_MIN_BRANCHES} 本以上でも落ちた・数えない。持ち主の部で直す): ${cls.flaky.map(r => `${r.command}(${r.flakyBranches} 本)`).join(' / ')}`);
  for (const p of problems) console.log(`NG(分け方): ${p}`);
  for (const r of bad) { console.log(`NG ${r.status}: ${r.command}`); for (const l of (r.failLines || r.tail || []).slice(0, 6)) console.log('    ' + String(l).slice(0, 200)); }
  console.log(`結果を書き出した: ${out}`);
  process.exit(problems.length || bad.length ? 1 : 0);
}
module.exports = { splitIdle, missingAlways, merge, classify, sameAsNightly };
if (require.main === module) main();
