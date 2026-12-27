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
assert.equal(decide(empty(T), live({ a: 6 }), me(BATCH), T).table['許可'][0]['台'], 10, '許可した束を10台と数えていない');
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
