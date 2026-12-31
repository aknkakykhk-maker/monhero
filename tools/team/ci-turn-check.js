// 検査の順番(ci-turn.js)の検査。時計と GitHub と表を作り物にして、待つ・進む・知らせるを確かめる(通信も本物の待ちもしない)。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { decide, running, bypassed, wait, parse, release, clash, empty, TurnStop, CAP, COST, costOf } = require('./ci-turn');
const MIN = 60000, T = Date.parse('2026-12-22T03:00:00Z');
const run = (head_branch, event = 'pull_request', more = {}) => ({ head_branch, event, status: 'in_progress', head_sha: 'x', run_started_at: new Date(T - MIN).toISOString(), created_at: new Date(T - MIN).toISOString(), run_attempt: 1, ...more });
const me = (ref, kind = 'ふつう') => ({ ref, sha: 'sha-' + ref, kind });
const live = (used = {}, main = false) => ({ used, main });
const FULL = { a: 6, b: 6, c: 6 };

// 検査は18台まで・公開中でも収まるなら始める・2台はいつも空く
assert.equal(CAP, 18);
assert.ok(decide(empty(T), live({ a: 6, b: 6 }), me('n'), T).go);
assert.match(decide(empty(T), live({ a: 6, b: 6, c: 1 }), me('n'), T).why, /13台.*1番目で6台/);
assert.ok(decide(empty(T), live({ a: 6 }, true), me('n'), T).go, '公開中でも空いていれば始める');
assert.ok(decide(empty(T), live({ a: 1, b: 1, c: 1, d: 1 }), me('n'), T).go, '終わりかけなら4本目も入る');
assert.ok(!decide(empty(T), live(FULL), me('n', '急ぎ'), T).go, '急ぎも空きは待つ');
// 回し直しは、落ちた仕事の数だけ
assert.ok(decide(empty(T), live({ a: 6, b: 6, c: 5 }), { ...me('n'), cost: 1 }, T).go);
assert.ok(!decide(empty(T), live({ a: 6, b: 6, c: 5 }), { ...me('n'), cost: 2 }, T).go);
// 束(まとめの PR)は広い検査を8台で回すので10台。8台までなら始め、9台動いていれば待つ
const BATCH = 'claude/merge-batch-20261227-1';
assert.deepEqual([COST, costOf(BATCH), costOf('claude/batch-202612271700'), costOf('claude/x-merge-batch-1'), costOf(undefined)], [6, 10, 10, 6, 6]);
assert.ok(decide(empty(T), live({ a: 6, b: 2 }), me(BATCH, '急ぎ'), T).go);
assert.match(decide(empty(T), live({ a: 6, b: 3 }), me(BATCH, '急ぎ'), T).why, /9台.*1番目で10台/);
// 重い直しは広い検査を10台で回すので12台。ふつうの直し1本とは一緒に動け、2本動いていれば待つ
const { WIDE_COST, WIDE_MARK, marked, markPr, planned } = require('./ci-turn'), heavy = { ref: 'claude/heavy', sha: 's', kind: 'ふつう', cost: WIDE_COST };
assert.ok(decide(empty(T), live({ a: 6 }), heavy, T).go);
assert.ok(!decide(empty(T), live({ a: 6, b: 6 }), heavy, T).go);
const after = decide(empty(T), live({}), heavy, T).table;
assert.ok(!decide(after, live({ 'claude/heavy': 1 }), me(BATCH), T + 1000).go, '始まったばかりの重い直しを、見えている仕事の数だけで少なく数えている');
// 本文の改行・表・行末の空白を保存。正しい1行だけが印。再送しても増やさない。
for (const body of ['', 'あ', '  ', 'あ\n', 'あ\r\n\r\n', 'あ\r\nい\n\n  ', '末尾\r', '| 列 | 値 |\r\n|---|---|\n| A | B |  \r\n',
  ` ${WIDE_MARK}`, `${WIDE_MARK} です`, `例: ${WIDE_MARK}`, WIDE_MARK.replace('10', '1\r0')]) {
  assert.equal(marked(body, false), body);
  const added = marked(body, true);
  assert.ok(added.startsWith(body) && added.endsWith(WIDE_MARK));
  assert.equal(marked(added, true), added);
  assert.equal(marked(added, false), body);
}
assert.equal(marked(`あ\r\n${WIDE_MARK}\nい  \r\n`, false), 'あ\r\nい  \r\n');
assert.equal(marked(`${WIDE_MARK}\r\nあ\r\nい\n\n${WIDE_MARK}`, false), 'あ\r\nい\n');
assert.equal(marked(null, true), WIDE_MARK);
assert.equal(marked(null, false), '');
assert.equal(planned((cmd, args) => {
  assert.equal(cmd, 'node');
  assert.deepEqual(args, ['tools/run-checks.js', '--changed', '--full', '--plan', '--shard', '1/1']);
  return '変更 1 件 → 検査 799 本\n手元で通す検査 800 本（必須検査を含む）:';
}), 800);
assert.deepEqual([planned(() => { throw Error('x'); }), planned(() => '通す検査 800 本'), planned(() => '')], [0, 0, 0]);
{
  const slug = 'org/repo', ref = 'claude/work', url = 'repos/org/repo/pulls/7';
  const text = `| 例 | ${WIDE_MARK} |\r\n追加した説明  \n`;
  const pr = { number: 7, head: { ref, sha: '先端', repo: { full_name: slug } }, base: { ref: 'main' }, state: 'open', body: text };
  const previous = { ...pr, body: '待つ前の説明' };
  let writes = 0;
  function api(...args) {
    if (args.length === 1) { assert.equal(args[0], url); return pr; }
    assert.deepEqual(args.slice(0, 4), ['-X', 'PATCH', url, '-f']);
    assert.match(args[4], /^body=/);
    pr.body = args[4].slice(5);
    writes++;
    return pr;
  }
  for (const on of [false, true, true, false]) {
    markPr(slug, previous, ref, on, api);
    assert.equal(pr.body, marked(text, on));
  }
  assert.equal(writes, 2);
  assert.throws(() => markPr(slug, previous, '別の枝', true, api), TurnStop);
  assert.throws(() => markPr(slug, { ...previous, head: { sha: '別の版' } }, ref, true, api), TurnStop);
  assert.equal(writes, 2, '待つ間に別の版になった PR の本文を変えた');
  assert.throws(() => markPr(slug, previous, ref, true, () => pr), TurnStop);
}
assert.deepEqual(running([run(BATCH), run('claude/x')], T).used, { [BATCH]: 10, 'claude/x': 6 }, '仕事がまだ見えない束を10台と数えていない');
// 自分の検査と入れ替わるときは列を待たない。ただし収まらなければ待つ
let q = decide(empty(T), live(FULL), me('first'), T).table;
assert.ok(decide(q, live({ a: 6, b: 6, n: 1 }), me('n'), T).go);
assert.ok(!decide(q, live({ ...FULL, n: 1 }), me('n'), T).go);
assert.ok(!decide(q, live({ a: 6, b: 6 }), me('n'), T).go, '先頭の人の分を取ってしまう');

// 空いた瞬間に一斉に送らない: 1本分空いたら先頭だけ。許可した分は、検査が現れる前でも使っていると数える
let t = empty(T);
for (const [i, w] of [me('one'), me('two'), me('batch', 'まとめ'), me('fast', '急ぎ')].entries()) t = decide(t, live(FULL), w, T + i).table;
const order = [];
for (let round = 0; round < 4; round++) {
  const busy = live({ a: 6, b: 6 }), at = T + MIN + round * 6 * MIN;
  t['並び'].forEach(w => { w['知らせ'] = at; });
  const kinds = { fast: '急ぎ', batch: 'まとめ' };
  let passed = 0;
  for (const ref of ['two', 'one', 'batch', 'fast'].filter(r => t['並び'].some(w => w['枝'] === r))) {
    const d = decide(t, busy, me(ref, kinds[ref]), at);
    t = d.table;
    if (d.go) { order.push(ref); passed++; }
  }
  assert.equal(passed, 1, '1本分の空きに2本が進んだ');
}
assert.deepEqual(order, ['fast', 'batch', 'one', 'two']);

// 途中で消えた会話は飛ばす。打ち直せば元の順番に戻る
t = decide(empty(T), live(FULL), me('gone'), T).table;
assert.ok(!decide(t, live({ a: 6, b: 6 }), me('next'), T + 5 * MIN).go);
t = decide(t, live(FULL), me('next'), T + 13 * MIN).table;
assert.ok(decide(t, live({ a: 6, b: 6 }), me('next'), T + 13 * MIN).go);
t = decide(t, live(FULL), me('gone'), T + 14 * MIN).table;
assert.ok(!decide(t, live({ a: 6, b: 6 }), me('next'), T + 14 * MIN).go, '元の順番に戻っていない');

// 壊れて残った回は数えない。夜の検査は台に数え、公開には数えない
const old = new Date(T - 200 * MIN).toISOString();
const jobs = (...st) => st.map(status => ({ status }));
assert.deepEqual(running([run('a', 'pull_request', { jobs: jobs('completed', 'queued', 'in_progress') }), run('a', 'pull_request', { jobs: jobs('completed') }), run('new'), run('end', 'pull_request', { jobs: jobs('completed') }),
  run('old', 'pull_request', { run_started_at: old }), run('main', 'schedule', { id: 7, jobs: jobs('queued', 'in_progress') }), run('main', 'push', { run_started_at: old }), run('done', 'pull_request', { status: 'completed' })], T),
  { main: false, used: { a: 2, new: 6, end: 1, '夜の検査 7': 2 } });
const pub = running([run('main', 'push', { status: 'queued' })], T);
assert.ok(pub.main && !Object.keys(pub.used).length, '公開の分は18台に数えない');

// #11299 は通常の4台が動き、同時に動けない6台も GitHub の一覧には queued と出た。
const matrix = (ref, active) => run(ref, 'pull_request', { head_sha: me(ref).sha, status: 'queued',
  jobs: [...jobs('in_progress', 'in_progress'), ...Array.from({ length: 10 }, (_, i) =>
    ({ name: `wide-checks-shard (${i + 1})`, status: i < active ? 'in_progress' : 'queued' }))] });
{
  const grant = (ref, cost) => ({ 枝: ref, 先端: me(ref).sha, 台: cost, 時刻: T });
  const used = (r, g) => running([r], T, [g]).used[r.head_branch];
  const a = matrix('a', 4), ordinary = grant('a', 6);
  assert.equal(used(a, ordinary), 6);
  assert.equal(used(matrix(BATCH, 8), grant(BATCH, 10)), 10);
  assert.equal(used(matrix('a', 0), ordinary), 6, 'まだ起動していない4台も見込む');
  assert.equal(used(matrix('a', 5), ordinary), 7, '動いている台を引かない');
  assert.equal(used(a, grant('a', 12)), 12, '重い直しの起動中は12台');
  // 道具を通さなかった回: 重い直しの予約を1度も取っていない枝なら、同時に動く6台。取った事があれば(印が残る)全部数える
  for (const more of [{ 枝: 'b' }, { 先端: '前の版' }, { 取消: true }]) assert.equal(used(a, { ...ordinary, ...more }), 6);
  for (const more of [{ 先端: '前の版' }, { 取消: true }]) assert.equal(used(a, { ...grant('a', 12), ...more }), 12, '10台の印が残る枝を少なく数えた');
  assert.equal(used(matrix('a', 7), { ...ordinary, 枝: 'b' }), 9, '実際に動いている台は必ず数える');
  assert.equal(used(matrix(BATCH, 8), { ...ordinary, 枝: 'b' }), 10);
  assert.equal(used({ ...a, run_attempt: 2 }, ordinary), 12);
  assert.equal(used({ ...a, jobs: a.jobs.slice(0, -1) }, ordinary), 11);
  assert.equal(used({ ...a, jobs: a.jobs.slice(0, -1).concat(a.jobs[2]) }, ordinary), 12);
  assert.equal(running([a], T).used.a, 6, '道具を通さないふつうの回を、同時に動けない台まで数えた');
}

// 作り物の世界で待つ
function world({ runs, broken = false, clash = 0 }) {
  let now = T, table = empty(T), sha = 0;
  const log = [];
  return { log, get table() { return table; }, now: () => now, sleep: ms => { now += ms; }, log2: log,
    runs: () => runs((now - T) / MIN), x: null, minutes: () => (now - T) / MIN, writes: () => sha,
    get: () => { if (broken) throw Error('取り寄せられません'); return { sha, table: structuredClone(table) }; },
    put: (next, from) => { if (clash-- > 0) throw Error('先にほかの人が更新しました'); assert.equal(from, sha); table = next; sha++; },
    io() { return { now: this.now, sleep: this.sleep, log: s => log.push(s), runs: this.runs, get: this.get, put: this.put }; } };
}
let w = world({ runs: m => m < 8 ? ['a', 'b', 'c'].map(b => run(b)) : [run('a')], clash: 2 });
wait(me('n'), w.io());
assert.ok(w.minutes() >= 8 && w.minutes() < 9.5, `空いてすぐ進む(${w.minutes()}分)`);
assert.equal(w.table['許可'][0]['先端'], 'sha-n');
assert.equal(w.table['並び'].length, 0);
assert.ok(w.writes() <= 4, `書き込みは並ぶ・知らせ・進むだけ(${w.writes()}回)`);
release(me('n'), w.io());
assert.ok(w.table['許可'][0]['取消']);
assert.ok(decide(w.table, live({ a: 6, b: 6 }), me('z'), w.now()).go, '送れなかった分の空きが戻らない');
// 30分で必ず止まって知らせる(見ている先が壊れても永久に待たない)
w = world({ runs: m => ['a', 'b', 'c'].map(r => run(r, 'pull_request', { run_started_at: new Date(T + m * MIN).toISOString() })) });
assert.throws(() => wait(me('n'), w.io()), e => e instanceof TurnStop && /30分/.test(e.message) && /窓口/.test(e.message));
assert.ok(w.minutes() < 32);
assert.equal(w.table['並び'].length, 1, '打ち直したときの順番が残る');
w = world({ runs: () => { throw Error('HTTP 502'); } });
assert.throws(() => wait(me('n'), w.io()), /5回続けて/);
// 表が使えなくても、本数だけ見て進む
w = world({ runs: m => m < 3 ? ['a', 'b', 'c'].map(r => run(r)) : [], broken: true });
wait(me('n'), w.io());
assert.ok(w.minutes() >= 3 && w.log.some(s => /表が使えません/.test(s)));

// 599本までは普通。600本からは12台を予約。5分に達してから10台にはしない。
w = world({ runs: () => [matrix('a', 4)] });
wait(me('a'), w.io());
assert.equal(wait({ ...me('b'), checks: 800 }, w.io()), true, '通常の1本と重い1本が一緒に始まらない');
assert.equal(w.minutes(), 0);
assert.deepEqual(w.table['許可'].map(g => g['台']), [6, 12]);
for (const [checks, wide] of [[0, false], [599, false], [600, true], [799, true], [800, true], [1002, true]]) {
  w = world({ runs: () => [run('a')] });
  assert.equal(wait({ ...me('n'), checks }, w.io()), wide);
  assert.deepEqual(w.table['許可'].map(g => g['台']), [wide ? 12 : 6]);
  assert.equal(w.minutes(), 0);
}
w = world({ runs: m => m < 4 ? [run('a'), run('b')] : [run('a')] });
assert.ok(wait({ ...me('n'), checks: 600 }, w.io()));
assert.ok(w.minutes() >= 4 && w.minutes() < 5);
for (const [ref, cost] of [['n', 6], [BATCH, 10]]) {
  w = world({ runs: m => m < 5 ? [run('a'), run('b')] : [] });
  assert.equal(wait({ ...me(ref), checks: 600 }, w.io()), false);
  assert.equal(w.minutes(), 5);
  assert.deepEqual(w.table['許可'].map(g => [g['台'], g['待ち分']]), [[cost, 5]]);
  assert.equal(w.table['並び'].length, 0);
}
w = world({ runs: m => m < 23 ? [run('a'), run('b'), run('c')] : [run('a'), run('b')] });
assert.equal(wait({ ...me('n'), checks: 600 }, w.io()), false);
assert.ok(w.minutes() >= 23 && w.table['許可'][0]['待ち分'] >= 23, '5分で順番を失った');
w = world({ runs: () => [run('a'), run('b'), run('c')] });
assert.throws(() => wait({ ...me('n'), checks: 600 }, w.io()), /30分/);
assert.equal(w.minutes(), 30);
assert.equal(w.table['並び'][0]['台'], 6);
assert.equal(w.table['許可'].length, 0);
w = world({ runs: () => [], broken: true });
assert.equal(wait({ ...me('n'), checks: 600 }, w.io()), false, '表が読めないのに10台を許可した');
w = world({ runs: m => {
  if (m === 5) throw Error('HTTP 502');
  return [run('a'), run('b')];
} });
assert.equal(wait({ ...me('n'), checks: 600 }, w.io()), false);
assert.ok(w.minutes() > 5 && w.minutes() < 6, '5分の境目で取り直しが連続した');
w = world({ runs: () => { throw Error('HTTP 502'); } });
assert.throws(() => wait({ ...me('n'), checks: 600 }, w.io()), /5回続けて/);

// 道具を通さなかった push を数える(回し直しも・道具を入れる前の分は数えない)
t = empty(T); t['許可'].push({ 枝: 'a', 先端: 's1', 時刻: T }, { 枝: 'b', 先端: 's2', 時刻: T, 取消: true });
const at = m => ({ created_at: new Date(T + m * MIN).toISOString() });
const m = bypassed([run('a', 'pull_request', { head_sha: 's1', ...at(1) }), run('a2', 'pull_request', { head_sha: 's1', run_attempt: 2, ...at(2) }), run('b', 'pull_request', { head_sha: 's2', ...at(3) }), run('before', 'pull_request', { head_sha: 's0', ...at(-5) }), run('main', 'push', at(3))], t, T + 10 * MIN);
assert.deepEqual([m.total, m.missed, m.list.map(x => x.ref)], [4, 2, ['a2', 'b']]);

assert.equal(parse(['push', '題', '--urgent', '期限']).kind, '急ぎ');
for (const bad of [['push', '--urgent'], ['rerun'], ['rerun', 'x'], ['--no'], ['other']]) assert.throws(() => parse(bad), TurnStop, bad.join(' '));

// main とぶつかる枝を見分ける。判断できない失敗では止めない
const fail = (status, stdout) => () => { throw Object.assign(Error('x'), { status, stdout }); };
assert.deepEqual(clash('s', () => 'a'.repeat(40)), []);
assert.deepEqual(clash('s', fail(1, 'a'.repeat(40) + '\ntools/a.js\nb.md\n\nCONFLICT (content): x\n')), ['tools/a.js', 'b.md']);
assert.deepEqual(clash('s', fail(128, '')), []);

// 送る道具が、送る前に必ずこの順番を通る
const src = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const push = src('ship.js').match(/\nfunction push\([\s\S]*?\n}\n/)[0];
assert.ok(push.indexOf('ciTurn.wait(') > 0 && push.indexOf('ciTurn.wait(') < push.indexOf("['push'"), 'ship が順番を通らずに送る');
const make = src('merge-batch.js').split('if (!make)')[1];
assert.ok(make.indexOf('ciTurn.wait(') > 0 && make.indexOf('ciTurn.wait(') < make.indexOf("'push'"), 'merge-batch が順番を通らずに送る');
console.log('OK: 検査の順番(18台まで・公開中も収まれば進む・1本分の空きに1本・急ぎとまとめが先・30分で知らせる・通さなかった push を数える)');
