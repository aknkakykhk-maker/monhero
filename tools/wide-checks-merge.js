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
// 前の回の結果を使った時(tools/ci/reuse.js・検査の道具か資料だけを直した送り直し)は、使った検査も一覧に載せて漏れを見る。
// 台ごとに元の回が違う・錠や必ず回す検査が混ざる・日や催しをまたいだ時は NG。使わなかった台が混ざるのはよい。どの回の何を使ったかを wide-checks.json の reused に残し、画面に出す
//
// 変更と関係のない失敗を分ける(2026-12-08 r1207-012 追記3 社長の選択「1-A+1-B」)。--history <history.json>(wide-checks-history.js が CI で作る)を渡すと:
//   ・夜の全検査(main・36 時間以内)でも同じ落ち方をした物 → 「元から(夜の全検査でも落ちる)」。元から落ちる一覧(手で作る json)を毎朝作り直すのと同じ働き
//   ・ここ 24 時間に、ほかの PR(枝)3 本以上で**同じ所が**落ちた物 → 「不安定」(2026-12-23: 名前だけでなく落ちた所まで見る。
//     main に入っていないコミットを共有する枝は1本と数え、この PR と共有する枝は数えない。
//     1つでも新しい所が混ざる・待ちすぎ(時間切れ)で止まった所が分からない・件数が増えている・落ちた所が分からない物は、新しい赤として止める)
//   ・撮り比べと、いつも回す短い検査は、どちらにも入れない(必ず止める)。保存データ・ランキングの検査は「不安定」に入れない
//   台(wide-checks-shard)も同じ見分けをして、数えない赤だけなら緑で終わる(--judge・2026-12-23 社長「止めずに通す」)。新しい赤なら台も赤のまま
//   (台が赤なら「失敗した仕事だけ回し直す」で検査から回し直せる)。通した赤と「知らせ:」は記録し、24 時間に3回以上なら知らせる(repeat・ctx.js brief)
//   どちらも名前と落ち方を出すが、終わりのコードには数えない(新しく落ちた物だけで NG にする)。history が無い・読めないときは今までどおり
const fs = require('fs');
const path = require('path');

const FLAKY_MIN_BRANCHES = 3;
const NIGHTLY_MAX_HOURS = 36;
const RECENT_HOURS = 24;
const REPEAT_MIN = 3;
const NEVER_PASS = new Set(['browser/visual-compare-check.js']);
const baseName = c => String(c).split(' ')[0];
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
// 落ちた所の一覧。「見出し — 3件 例: A | B」を A と B に分ける(行ごと比べると、同じ崩れでも並びと数で別物に見える)
function placesOf(r) {
  const out = new Set();
  for (const l of failLinesOfResult(r).map(normFailLine)) {
    if (!l || /^(NG )?#件( ?の?NG.*)?$/.test(l)) continue;
    const [head, ...rest] = l.split(' — ');
    out.add(head);
    for (const p of rest.join(' — ').replace(/^#件(\([^)]*\))?\s*(例: |— )?/, '').split(/ \| | \/ /)) if (p.trim()) out.add(`${head} > ${p.trim()}`);
  }
  return out;
}
const countOf = r => Math.max(0, ...failLinesOfResult(r).flatMap(l => [...String(l).matchAll(/(\d+)\s*件/g)].map(m => Number(m[1]))));
// 待ちすぎの赤は、何を待っていたかが行に出ないことがある。同じ文でも同じ所とは言えない
const TIMEOUT_LINE_RE = /Timeout\s*#?\s*ms exceeded|timed? ?out|時間切れ/i;
// 枝の組。main に入っていないコミットを1つでも共有する枝(積んだ枝・控え・まとめの枝)は1つに数え、この PR と共有する枝は外す。
// commitsOf(sha): main に入っていないコミットの印の一覧。分からなければ null。分からない枝は数えない。この PR が分からなければ1本も数えない
function independentGroups(others, mySha, commitsOf) {
  const mine = mySha && commitsOf(mySha);
  if (!mine || !mine.length) return new Map();
  const byBranch = new Map(), unknown = new Set();
  for (const o of others) {
    const list = o.sha && commitsOf(o.sha);
    if (!list) { unknown.add(o.branch); continue; }
    if (!byBranch.has(o.branch)) byBranch.set(o.branch, new Set());
    // もう main に入った枝は、互いに積んでいたかが分からないので、まとめて1つ
    for (const c of list.length ? list : ['main に入った枝']) byBranch.get(o.branch).add(c);
  }
  const groupOf = new Map(), groups = [];
  for (const [branch, set] of byBranch) {
    if (unknown.has(branch)) continue;
    const hit = groups.filter(g => [...set].some(c => g.commits.has(c)));
    const g = { commits: new Set(set), branches: [branch] };
    for (const h of hit) { h.commits.forEach(c => g.commits.add(c)); g.branches.push(...h.branches); groups.splice(groups.indexOf(h), 1); }
    groups.push(g);
  }
  for (const g of groups) if (!mine.some(c => g.commits.has(c))) for (const b of g.branches) groupOf.set(b, g);
  return groupOf;
}
// ほかの枝でも同じ所が落ちていれば、別々の枝の組の数を返す。others: [{ branch, sha, bad: { command, status, failLines } }]
function flakyBranches(r, others, mySha, commitsOf) {
  if (r.status !== 'NG') return 0; // 検査ごとの時間切れは、止まった所が分からない
  const mine = [...placesOf(r)], same = others.filter(o => o.bad.status === 'NG');
  if (!mine.length || !same.length || failLinesOfResult(r).map(normFailLine).some(l => TIMEOUT_LINE_RE.test(l))) return 0;
  if (countOf(r) > Math.max(...same.map(o => countOf(o.bad)))) return 0;
  const seen = same.map(o => ({ branch: o.branch, places: placesOf(o.bad) }));
  const least = key => Math.min(...mine.map(p => new Set(seen.filter(s => s.places.has(p)).map(key).filter(Boolean)).size));
  if (least(s => s.branch) < FLAKY_MIN_BRANCHES) return 0; // 候補にならない時は、コミットを取り寄せない
  const groups = independentGroups(same, mySha, commitsOf);
  return least(s => groups.get(s.branch));
}
// main に入っていないコミットの印。写したコミット(cherry-pick)も同じ物と分かるよう、書いた時刻と題も印にする
function commitsFromApi() {
  const memo = new Map(), repo = process.env.GITHUB_REPOSITORY || 'aknkakykhk-maker/monhero';
  return sha => {
    if (!memo.has(sha)) {
      let list = null;
      try {
        const r = require('child_process').spawnSync('gh', ['api', `repos/${repo}/compare/main...${sha}?per_page=100`], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 60000 });
        const j = r.status === 0 ? JSON.parse(r.stdout) : null;
        if (j && Array.isArray(j.commits) && j.commits.length === j.total_commits) list = j.commits.flatMap(c => [c.sha, `${c.commit.author.date} ${c.commit.message.split('\n')[0]}`]);
      } catch (e) { /* 分からない = 数えない */ }
      if (!list) console.log(`(${String(sha).slice(0, 8)} のコミットの一覧を取れなかった。この枝は数えない)`);
      memo.set(sha, list);
    }
    return memo.get(sha);
  };
}
// history: { nightly: { at, onMain, results }, recent: [{ branch, sha, at, bad: [{ command, status, failLines }] }], branch, sha } / now: 比べる時刻(ミリ秒)
// strict: いつも回す短い検査。PR では build で二重に回さなくなった分、ここで落ちたら「元から」「不安定」に入れず必ず数える(build と同じ厳しさ)
function classify(bad, history, now, strict = new Set(), commitsOf = () => null) {
  const out = { mainFail: [], flaky: [], fresh: [] };
  const h = history || {};
  const nightly = h.nightly && h.nightly.onMain && Array.isArray(h.nightly.results) && (now - Date.parse(h.nightly.at)) <= NIGHTLY_MAX_HOURS * 3600e3 ? new Map(h.nightly.results.map(r => [r.command, r])) : null;
  const { PROTECT_RE } = require('./run-checks-protect');
  const others = new Map();
  for (const x of Array.isArray(h.recent) ? h.recent : []) {
    if (!x || !x.branch || x.branch === h.branch || !(now - Date.parse(x.at) <= RECENT_HOURS * 3600e3)) continue;
    for (const b of x.bad || []) { if (!others.has(b.command)) others.set(b.command, []); others.get(b.command).push({ branch: x.branch, sha: x.sha, bad: b }); }
  }
  for (const r of bad) {
    if (strict.has(r.command) || NEVER_PASS.has(baseName(r.command))) { out.fresh.push(r); continue; }
    const n = PROTECT_RE.test(r.command) ? 0 : flakyBranches(r, others.get(r.command) || [], h.sha, commitsOf);
    if (!['NG', 'TIMEOUT'].includes(r.status)) out.fresh.push(r);
    // 落ち方の行は数字を比べないので、件数が main より増えていれば「元から」にしない
    else if (nightly && sameAsNightly(r, nightly.get(r.command)) && countOf(r) <= countOf(nightly.get(r.command))) out.mainFail.push(r);
    else if (n >= FLAKY_MIN_BRANCHES) { r.flakyBranches = n; out.flaky.push(r); }
    else out.fresh.push(r);
  }
  return out;
}

// 数えずに通した赤と「知らせ:」の記録。passed: この回の分 / 返り値: ここ 24 時間(この回を含む)に3回以上出た物
const passedOf = results => results.flatMap(r => (r.mainFail || r.flaky ? [{ command: r.command, why: r.mainFail ? '元から' : '不安定' }] : []).concat((r.notices || []).length ? [{ command: r.command, why: '知らせ' }] : []));
function repeats(passed, history, now) {
  const n = new Map();
  const add = list => { for (const k of new Set(list.map(p => `${p.command}\t${p.why}`))) n.set(k, (n.get(k) || 0) + 1); };
  add(passed);
  for (const x of (history && history.recent) || []) if (now - Date.parse(x.at) <= RECENT_HOURS * 3600e3) add(x.passed || []);
  return [...n].filter(([, c]) => c >= REPEAT_MIN).sort((a, b) => b[1] - a[1]).map(([k, count]) => ({ command: k.split('\t')[0], why: k.split('\t')[1], count }));
}

// 台1つ分を見分ける。割り当てた検査を全部回していなければ、見分けずに止める
function judgeShard(shard, history, now, strict, commitsOf) {
  const s = shard && shard.shard;
  if (!s || !Array.isArray(s.assigned) || !Array.isArray(shard.results)) return { problems: ['台の結果の形が違う'], fresh: [], mainFail: [], flaky: [] };
  const ran = new Set(shard.results.map(r => r.command));
  const problems = s.assigned.filter(c => !ran.has(c)).map(c => `${c} を回していない`);
  const bad = shard.results.filter(r => !['OK', 'SKIP'].includes(r.status) && !r.knownFail);
  return { problems, ...classify(bad, history, now, strict, commitsOf) };
}
const alwaysSet = () => new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'run-checks-always.json'), 'utf8')).checks);
// node tools/wide-checks-merge.js --judge <台の結果.json> … 赤があるときだけ、照らし合わせの材料を取り寄せて見分ける
function judgeMain(file) {
  const shard = JSON.parse(fs.readFileSync(file, 'utf8'));
  let j = judgeShard(shard, null, Date.now(), alwaysSet());
  if (!j.problems.length && j.fresh.length) {
    const tmp = path.join(fs.mkdtempSync(path.join(require('os').tmpdir(), 'judge-')), 'history.json');
    require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'wide-checks-history.js'), tmp], { stdio: 'inherit' });
    let history = null;
    try { history = JSON.parse(fs.readFileSync(tmp, 'utf8')); } catch (e) { console.log(`(照らし合わせの材料が無い: ${e.message}。全部数える)`); }
    j = judgeShard(shard, history, Date.now(), alwaysSet(), commitsFromApi());
  }
  for (const r of j.mainFail) console.log(`元から(main の夜の検査でも同じ落ち方・止めない): ${r.command}`);
  for (const r of j.flaky) console.log(`不安定(ほかの PR ${r.flakyBranches} 本でも同じ所が落ちた・止めない): ${r.command}`);
  for (const p of j.problems) console.log(`NG: ${p}`);
  for (const r of j.fresh) console.log(`NG ${r.status}: ${r.command}(新しい赤。中身は1つ前の段)`);
  if (!j.problems.length && !j.fresh.length) console.log('OK: この台に新しい赤は無い');
  process.exit(j.problems.length || j.fresh.length ? 1 : 0);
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

// この回の材料の記録(次の回が、この結果を使えるかを確かめる)。全部の台が同じ版で回した時だけ残す。始まりは、いちばん早い台
function madeOf(list, full) {
  const key = m => JSON.stringify({ ...m, startedAt: 0 });
  if (!list.length || !list.every(m => m && Number.isFinite(m.startedAt) && key(m) === key(list[0]))) return null;
  return { ...list[0], startedAt: Math.min(...list.map(m => m.startedAt)), full };
}
// 各台が前の回の結果を使った検査を合わせ、選んだ側とは別に確かめ直す
function reusedOf(byIndex, planned, seen) {
  const { PROTECT_RE } = require('./run-checks-protect'), always = alwaysSet(), problems = [], from = new Map();
  let reused = null;
  for (const [i, s] of byIndex) {
    const r = s.shard.reused;
    if (!r) continue;
    if (!r.run || !r.head || !Array.isArray(r.commands) || !r.commands.length) { problems.push(`${i} 台目: 前の回の結果の印の形が違う`); continue; }
    if (reused && (reused.run !== r.run || reused.head !== r.head)) problems.push(`${i} 台目が使った前の回(${r.run})が、他の台(${reused.run})と違う`);
    reused = reused || { run: r.run, head: r.head, commands: [] };
    if (!(Date.parse(s.at) <= r.until)) problems.push(`${i} 台目: 前の回の結果を使える時間を過ぎた(日や催しの境目をまたいだかもしれない)。この台を回し直してください`);
    for (const c of r.commands) {
      if (!planned.includes(c)) problems.push(`選んでいない ${c} に前の回の結果を使った`);
      if (seen.has(c) || from.has(c)) problems.push(`重複: ${c} に前の回の結果を使ったのに、${seen.get(c) || from.get(c)} 台目にも割り当てられた`);
      if (always.has(c) || PROTECT_RE.test(c) || NEVER_PASS.has(baseName(c))) problems.push(`必ず回す検査 ${c} に前の回の結果を使った`);
      from.set(c, i); reused.commands.push(c);
    }
  }
  return { reused, problems };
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
  // 前の回の結果を使った検査。使わなかった台が混ざってもよい(その台は自分の分を全部回している)
  const { reused, problems: reusedNg } = reusedOf(byIndex, planned, seen), used = new Set(reused ? reused.commands : []);
  problems.push(...reusedNg);
  for (const c of planned) if (!seen.has(c) && !used.has(c)) problems.push(`漏れ: ${c} がどの台にも割り当てられていない`);
  for (const c of seen.keys()) if (!planned.includes(c)) problems.push(`選んでいない ${c} が割り当てられた`);
  const results = [];
  for (const i of [...byIndex.keys()].sort((a, b) => a - b)) for (const r of byIndex.get(i).results) results.push(r);
  for (const c of used) results.push({ command: c, status: 'OK', sec: 0, reused: true });
  const bad = results.filter(r => !['OK', 'SKIP'].includes(r.status) && !r.knownFail);
  const made = madeOf([...byIndex.values()].map(s => s.shard.made), !reused);
  const merged = {
    at: new Date().toISOString(),
    areas: [...new Set([].concat(...shards.map(s => s.areas || [])))],
    totalSec: Math.max(0, ...shards.map(s => s.totalSec || 0)),
    complete: problems.length === 0,
    onMain: shards.every(s => s.onMain === true),
    shards: total,
    shardSec: [...byIndex.keys()].sort((a, b) => a - b).map(i => Math.round(byIndex.get(i).totalSec || 0)),
    planned: planned.length,
    dropped: Math.max(0, ...shards.map(s => (s.shard && s.shard.dropped) || 0)), // 当てはまるのに、本数の上限で回さなかった検査
    ...(made ? { made } : {}),
    ...(reused ? { reused } : {}),
    results,
  };
  return { merged, problems, bad };
}

// 上限であふれて回さなかった検査の数を、PR の結果の画面に出す(2026-12-26)。台の記録の中に1行あるだけで、気づけなかった。
// 緑でも「全部見た」ではない。変更の多い束では数百本になるので、多い時は警告の色にする。合否は変えない
const DROPPED_WARN = 100;
const droppedLine = (m) => (m.dropped ? `::${m.dropped >= DROPPED_WARN ? 'warning' : 'notice'}::名前だけで当たった検査 ${m.dropped} 本は、本数の上限で回していない(夜の全検査で回る)。画面を大きく変えた時は、その画面の検査を手元で名指しして回す` : '');

// いつも回す短い検査が、1本でもどの台でも回っていなければ問題にする
function missingAlways(merged, strict) {
  const ran = new Set(merged.results.filter(r => !r.reused).map(r => r.command));
  return [...strict].filter(c => !ran.has(c)).map(c => `漏れ: いつも回す検査 ${c} が回っていない`);
}

// 落ちた台だけを回し直すと、同じ名前の結果(wide-checks-shard-3 など)が、回ごとに1つずつ残る。集める部品(download-artifact)は番号の大きい方を取るが、
// 番号は時刻の順に並ばないので、古い回の結果を使うことがあった(2026-12-25 #10782: 全部の台が成功したのに、まとめだけ1回目の失敗を読んで赤)。
// 順番が逆なら、古い成功を読んで落ちた物が緑に化ける。それで2回目からは、できた時刻のいちばん新しい物に取り直す。
//   その台がいちばん新しく始まった時刻より前の結果しか無い = 回し直しが結果を残さずに止まった。古い結果は使わず「無い」にする(まとめは落ちる)
//   have … 集めた場所にある台の番号。一覧に1つも載っていない台は、新旧を確かめられないので使わない(ミハリくん19の指摘)
//   artifacts … この実行の成果物 / jobs … いまの回の仕事(filter=latest)。回し直していない仕事は、前の回の始まった時刻のまま載る
function newestShards(artifacts, jobs, have = []) {
  const by = new Map();
  for (const a of artifacts) if (/^(wide|nightly)-checks-shard-\d+$/.test(a.name) && !a.expired) by.set(a.name, [...(by.get(a.name) || []), a]);
  const use = [], drop = [];
  for (const [name, list] of by) {
    const [, kind, index] = /^(.*)-(\d+)$/.exec(name), last = list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
    const job = jobs.filter(j => j.name === `${kind} (${index})`).sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at))[0];
    if (!job || !(Date.parse(last.created_at) >= Date.parse(job.started_at))) drop.push({ name, index, why: job ? 'いちばん新しい回の結果が無い(前の回の結果は使わない)' : 'この台の仕事が見つからない' });
    else if (list.length > 1) use.push({ name, index, id: last.id, at: last.created_at });
  }
  const listed = new Set([...by.keys()].map(n => n.replace(/^.*-/, '')));
  for (const index of have) if (!listed.has(String(index))) drop.push({ index: String(index), why: '結果の一覧に載っていない(新しい回の物か確かめられない)' });
  return { use, drop };
}
// 集めた場所(dir)の中身を、上で選んだ物に入れ替える。確かめられない時は問題として返し、緑にしない
function refreshShards(dir, env = process.env, call = null) {
  if (!(Number(env.GITHUB_RUN_ATTEMPT) > 1)) return [];
  const { spawnSync } = require('child_process');
  const gh = call || (p => { const r = spawnSync('gh', ['api', p], { maxBuffer: 1 << 28, timeout: 120000 }); if (r.status !== 0) throw Error(String(r.stderr || r.error || '').trim().slice(0, 200)); return r.stdout; });
  const run = `repos/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`;
  const read = p => { for (let i = 0; ; i++) try { return gh(p); } catch (e) { if (i >= 2) throw e; } };
  const have = [...new Set((fs.existsSync(dir) ? fs.readdirSync(dir) : []).map(f => (/^(?:wide-checks-shard-(\d+)\.json|site-(\d+)\.site)$/.exec(f) || []).slice(1).find(Boolean)).filter(Boolean))];
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'mh-newest-'));
  try {
    const list = JSON.parse(read(`${run}/artifacts?per_page=100`)), jobs = JSON.parse(read(`${run}/jobs?filter=latest&per_page=100`));
    if (list.total_count > list.artifacts.length || jobs.total_count > jobs.jobs.length) throw Error('一覧が1回で読み切れない');
    const { use, drop } = newestShards(list.artifacts, jobs.jobs, have);
    const clear = index => { for (const f of [`wide-checks-shard-${index}.json`, `site-${index}.site`]) fs.rmSync(path.join(dir, f), { force: true }); };
    for (const u of use) {
      const zip = path.join(tmp, `${u.index}.zip`);
      fs.writeFileSync(zip, read(`repos/${env.GITHUB_REPOSITORY}/actions/artifacts/${u.id}/zip`));
      clear(u.index); fs.mkdirSync(dir, { recursive: true });
      const z = spawnSync('unzip', ['-qo', zip, '-d', dir], { encoding: 'utf8' });
      if (z.status !== 0) throw Error(`${u.name} を開けない`);
      console.log(`${u.index} 台目: 回し直しで結果が2つ以上ある。いちばん新しい物(${u.at}・${u.id})を使う`);
    }
    for (const d of drop) clear(d.index);
    return drop.map(d => `${d.index} 台目: ${d.why}`);
  } catch (e) { return [`回し直した回の、新しい結果を確かめられない(${e.message})。全部の台を回し直してください`]; } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--judge') { judgeMain(argv[1]); return; }
  const hi = argv.indexOf('--history');
  const historyFile = hi >= 0 ? argv.splice(hi, 2)[1] : '';
  const ai = argv.indexOf('--strict-always'), always = ai >= 0;
  if (always) argv.splice(ai, 1);
  const [dir, out, totalArg] = argv;
  if (!dir || !out) { console.error('使い方: node tools/wide-checks-merge.js <台ごとの結果の場所> <出力先> [台数]'); process.exit(2); }
  const stale = refreshShards(dir);
  const shards = fs.existsSync(dir) ? findJsons(dir).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))) : [];
  const { ran, total, problems: idleProblems } = splitIdle(shards, Number(totalArg) || 0);
  const { merged, problems, bad: allBad } = merge(ran, total);
  problems.push(...idleProblems, ...stale);
  let history = null;
  if (historyFile) { try { history = JSON.parse(fs.readFileSync(historyFile, 'utf8')); } catch (e) { console.log(`(夜の全検査・ほかの PR の結果を読めなかった: ${e.message}。今までどおり分けずに数える)`); } }
  let strict = new Set();
  if (always) {
    strict = alwaysSet();
    problems.push(...missingAlways(merged, strict));
  }
  const cls = classify(allBad, history, Date.now(), strict, commitsFromApi());
  const bad = cls.fresh;
  for (const r of cls.mainFail) r.mainFail = true;
  for (const r of cls.flaky) r.flaky = true;
  merged.passed = passedOf(merged.results);
  merged.repeat = repeats(merged.passed, history, Date.now());
  // 夜の全検査が回っているかは、次の回がこの結果を使ってよいかの条件(tools/ci/reuse.js)
  const night = history && history.nightly;
  if (merged.made) merged.made.nightly = night ? { at: night.at, onMain: night.onMain === true, complete: night.complete === true } : null;
  // 結果の控えは夜の修正依頼(main-failures.js)なども読む。欠けがある時・新しい回の物と確かめられない時は「そろった」と書かない
  if (problems.length) merged.complete = false;
  fs.writeFileSync(out, JSON.stringify(merged, null, 2));
  const c = s => merged.results.filter(r => r.status === s).length;
  console.log(`広い検査(${merged.shards}台に分けて回した): 選んだ ${merged.planned} 本 / 結果 ${merged.results.length} 本 / OK ${c('OK')} / NG ${c('NG')} / TIMEOUT ${c('TIMEOUT')} / SKIP ${c('SKIP')} / MISSING ${c('MISSING')} / 台ごとの秒 ${merged.shardSec.join(' ')}`);
  const kb = merged.results.filter(r => r.knownFail);
  if (kb.length) console.log(`うち ${kb.length} 本は元から落ちる検査(run-checks-known-fail.json・数えない): ${kb.map(r => r.command).join(' / ')}`);
  if (history) console.log(`照らし合わせ: 夜の全検査 ${history.nightly ? `${history.nightly.at}(${(history.nightly.results || []).length} 本)` : 'なし(まだ動いていない・取れなかった)'} / ほかの PR の結果 ${(history.recent || []).length} 回(24 時間)`);
  if (cls.mainFail.length) console.log(`うち ${cls.mainFail.length} 本は元から(夜の全検査の main でも同じ落ち方・数えない): ${cls.mainFail.map(r => r.command).join(' / ')}`);
  if (cls.flaky.length) console.log(`うち ${cls.flaky.length} 本は不安定(ここ 24 時間にほかの PR ${FLAKY_MIN_BRANCHES} 本以上でも同じ所が落ちた・数えない。持ち主の部で直す): ${cls.flaky.map(r => `${r.command}(${r.flakyBranches} 本)`).join(' / ')}`);
  for (const r of merged.results) for (const l of r.notices || []) console.log(`${r.command}: ${l}`);
  if (merged.reused) {
    const { run, head, commands } = merged.reused, url = `https://github.com/${process.env.GITHUB_REPOSITORY || 'aknkakykhk-maker/monhero'}/actions/runs/${run}`;
    const line = `前の回 ${run}(${String(head).slice(0, 9)})の結果を ${commands.length} 本使った。残り ${merged.planned - commands.length} 本はこの回で回した`;
    console.log(`::notice title=前の回の結果::${line}`);
    for (const c of commands) console.log(`  前の回の結果: ${c}`);
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${line}\n\n検査の道具か資料だけを直した送り直しです。[前の回](${url})\n\n${commands.map(c => `- ${c}`).join('\n')}\n`);
  }
  const cut = droppedLine(merged); if (cut) console.log(cut);
  for (const x of merged.repeat) console.log(`::warning::止めずに通した物が24時間に${x.count}回(${x.why}): ${x.command}`);
  for (const p of problems) console.log(`NG(分け方): ${p}`);
  for (const r of bad) { console.log(`NG ${r.status}: ${r.command}`); for (const l of (r.failLines || r.tail || []).slice(0, 6)) console.log('    ' + String(l).slice(0, 200)); }
  console.log(`結果を書き出した: ${out}`);
  process.exit(problems.length || bad.length ? 1 : 0);
}
module.exports = { droppedLine, newestShards, refreshShards, judgeShard, repeats, passedOf, splitIdle, missingAlways, merge, classify, sameAsNightly };
if (require.main === module) main();
