// 送る前の速い検査の門(push-gate.js)・赤の早い知らせ(early-red.js と ci-turn watch)の検査。GitHub と時計は作り物。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { quickGate, ownKey, sortReds, readMarks, addMark } = require('./push-gate');
const { redJobs, leftJobs, report } = require('./early-red');
const turn = require('./ci-turn');

// ---- 門: 本当の赤だけで止める。急ぎ・印あり・文書だけ・回せない時は通す
const ok = (command, more = {}) => ({ command, status: 'OK', ...more });
const ng = (command, more = {}) => ({ command, status: 'NG', failLines: ['NG: だめ'], output: 'NG: だめ', ...more });
function world(quick, more = {}) {
  const w = { log: [], marks: [], ran: 0 };
  const x = { log: s => w.log.push(s), key: () => 'k', marks: () => w.marks, mark: key => w.marks.push({ key }), docsOnly: () => false, quick: () => { w.ran++; return typeof quick === 'function' ? quick() : quick; }, ...more };
  return { w, go: (o = {}) => quickGate(o, x) };
}
let a = world({ results: [ok('a.js'), ok('b.js')], wide: 640 });
assert.deepEqual(a.go(), { how: '通った', wide: 640 }, '通った時は、台の数を決める本数も渡す');
assert.equal(a.go().how, '通っている');
assert.equal(a.w.ran, 1, '同じ変更でもう一度回した');
a = world({ results: [ok('a.js'), ng('ui/ui-kanji-check.js'), { command: 'c.js', status: 'TIMEOUT', output: '' }] });
let r = a.go();
assert.match(r.stop, /2 本赤[\s\S]*ui\/ui-kanji-check\.js — NG: だめ[\s\S]*c\.js[\s\S]*--red-ok/);
assert.equal(a.w.marks.length, 0, '赤なのに印を付けた');
assert.throws(() => turn.gate({}, () => r), turn.TurnStop);
for (const o of [{ urgent: '今日まで' }, { redOk: 'main でも赤' }]) {
  assert.match(a.go(o).how, /省いた.*(今日まで|main でも赤)/);
  assert.equal(a.w.marks.length, 0, '省いたのに印を付けた');
}
assert.equal(a.w.ran, 1, '理由があるのに回した');
assert.equal(world({ results: [ng('a.js', { knownFail: true }), ok('b.js')] }).go().how, '通った', '元から落ちる物では止めない');
assert.equal(world({ results: [ng('a.js')] }, { docsOnly: () => true }).go().how, '文書だけ');
// 道具が無い・壊れている・時間切れでは、送れなくしない。印も付けない
for (const bad of [{ why: '15分で終わらなかった' }, { results: [] }, {}, () => { throw Error('こわれた'); }]) {
  const b = world(bad); assert.equal(b.go().how, '回せなかった'); assert.equal(b.w.marks.length, 0);
}
a = world({ results: [ok('a.js'), ng('b.js', { output: "Error: Cannot find module 'canvas'" }), { command: 'c.js', status: 'MISSING' }] });
assert.equal(a.go().how, '一部回せなかった'); assert.equal(a.w.marks.length, 0);
assert.ok(world({ results: [ng('a.js', { output: "Cannot find module 'canvas'" }), ng('b.js')] }).go().stop, '道具の無い赤に、本当の赤が隠れた');
// 見つからないのが自分たちのファイルなら、道具の不足ではなく本当の赤。両方あっても止める
for (const at of ["'./lib/no-such'", "'../ci/parts'", "'/home/user/monhero/tools/x.js'", '"./a"', "'..'"]) {
  const out = `Error: Cannot find module ${at}\nRequire stack:\n- /home/user/monhero/tools/b.js\n  code: 'MODULE_NOT_FOUND'`;
  assert.ok(world({ results: [ok('a.js'), ng('b.js', { output: out })] }).go().stop, `${at} が無いのに、道具の不足とみなした`);
  assert.ok(world({ results: [ng('b.js', { output: `Cannot find module 'canvas'\n${out}` })] }).go().stop, `道具の不足に ${at} の不足が隠れた`);
}
for (const at of ["'canvas'", "'@babel/core'", "'playwright/package.json'"]) assert.equal(world({ results: [ng('b.js', { output: `Error: Cannot find module ${at}\n- /home/user/monhero/tools/b.js\n  code: 'MODULE_NOT_FOUND'` })] }).go().how, '一部回せなかった', `${at} は道具の不足`);
assert.deepEqual(sortReds([ok('a'), { command: 's', status: 'SKIP' }]), { real: [], noTool: [] });
a = world({ results: [ok('a.js')] }, { key: () => '' }); a.go(); a.go();
assert.equal(a.w.ran, 2, '変更の指紋が分からないのに、前の印を使った');
assert.deepEqual(turn.gate({ batch: true }, () => { throw Error('まとめで呼んだ'); }), { how: 'まとめ' });

// ---- 変更の指紋: main を取り込んだだけなら同じ・1文字でも直したら変わる・絵の差し替えも見る(本物の git で)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'push-gate-check-'));
try {
  const git = (...x) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...x], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const put = (f, s) => fs.writeFileSync(path.join(dir, f), s), save = m => { git('add', '-A'); git('commit', '-qm', m); };
  const key = () => ownKey(git, 'main');
  const lines = n => Array.from({ length: n }, (_, i) => `行${i}`);
  git('init', '-q', '-b', 'main'); put('a.txt', lines(40).join('\n')); put('絵.bin', Buffer.from([0, 1, 2])); save('元');
  assert.equal(key(), '', '変更が無い時は指紋を出さない');
  git('checkout', '-qb', 'work'); const mine = lines(40); mine[30] = '直した'; put('a.txt', mine.join('\n')); save('直し');
  const first = key(); assert.match(first, /^[0-9a-f]{64}$/);
  git('checkout', '-q', 'main'); put('a.txt', ['先頭に足した', ...lines(40)].join('\n')); put('b.txt', 'ほかの人'); save('main が進む');
  git('checkout', '-q', 'work'); git('merge', '-q', '--no-edit', 'main');
  assert.equal(key(), first, '取り込んだだけなのに回し直す');
  put('a.txt', fs.readFileSync(path.join(dir, 'a.txt'), 'utf8').replace('直した', '直した!')); save('もう一度直す');
  const second = key(); assert.notEqual(second, first, '直したのに前の印が効く');
  put('絵.bin', Buffer.from([0, 9, 9])); save('絵'); const third = key(); assert.notEqual(third, second, '絵の差し替えを見ていない');
  put('絵.bin', Buffer.from([0, 9, 8])); save('絵2'); assert.notEqual(key(), third, '絵の中身の違いを見ていない');
  assert.equal(ownKey(() => { throw Error('x'); }), '');
  const file = path.join(dir, 'out', 'm.json');
  for (let i = 0; i < 60; i++) addMark('k' + i, i, file);
  addMark('', 1, file);
  assert.equal(readMarks(file).length, 50); assert.equal(readMarks(file).at(-1).key, 'k59');
  put('こわれた.json', '{'); assert.deepEqual(readMarks(path.join(dir, 'こわれた.json')), []);
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

// ---- 速い検査の選び方: ブラウザを開く物・30秒以上の物は入れない。必須は秒数に関係なく入れる
const rc = require('../run-checks');
assert.deepEqual(rc.quickOnly(['check-syntax.js', 'render-error-check.js', 'ui/ui-kanji-check.js', 'late-text-check.js', 'browser/visual-compare-check.js --part tate-1'], { 'check-syntax.js': 99, 'ui/ui-kanji-check.js': 5, 'late-text-check.js': 140 }), ['check-syntax.js', 'ui/ui-kanji-check.js']);

// ---- 赤の早い知らせ
const job = (name, conclusion, more = {}) => ({ name, status: conclusion ? 'completed' : 'in_progress', conclusion: conclusion || null, run_attempt: 1, steps: [], ...more });
const S = n => `wide-checks-shard (${n})`, run = { id: 5, run_attempt: 1, status: 'in_progress', html_url: 'u' };
const jobs = [job('build', 'success'), job(S(1), 'failure'), job(S(2)), job(S(3), 'cancelled'), job('wide-checks', 'failure'), job(S(5), 'skipped')];
assert.deepEqual(redJobs(run, jobs).map(j => j.name), [S(1)], 'まとめ・中止・休みを赤に数えない');
assert.equal(leftJobs(jobs).length, 1);
assert.equal(redJobs({ ...run, run_attempt: 2 }, jobs).length, 0, '回し直しの間に、前の回の赤を知らせた');
assert.equal(redJobs({ ...run, run_attempt: 2 }, [job(S(1), 'failure', { run_attempt: 2 })]).length, 1);
const text = report('o/r', 7, run, jobs, () => ({ results: [ok('x.js'), ng('ui/a-check.js'), ng('old.js', { knownFail: true })] }));
assert.match(text, /#7[\s\S]*ui\/a-check\.js — NG: だめ[\s\S]*まだ 1 台[\s\S]*watch 7 --all/);
assert.ok(!/old\.js|x\.js —/.test(text));
assert.match(report('o/r', 7, run, [job('build', 'failure', { steps: [{ name: '構文', conclusion: 'failure' }] })], () => { throw Error('読めない'); }), /構文[\s\S]*全部の台が終わって/);
assert.equal(report('o/r', 7, run, [job(S(1), 'success')]), '');
// watch: 赤い台が出たらすぐ終わる・--all は全部そろうまで待つ・通ったら成功・読めない時は5回で止まる
function see(at, all) {
  let now = 0; const log = [];
  const x = { now: () => now, sleep: ms => { now += ms; }, log: s => log.push(s), read: () => null,
    gh: url => { const s = at(now / 60000); if (/\/pulls\//.test(url)) return { state: s.state || 'open', head: { sha: s.seen || 'a', ref: 'w' } }; if (/\/git\/ref\/heads\/w$/.test(url)) return { object: { sha: 'a' } }; if (/\/runs\?/.test(url)) return { workflow_runs: s.run ? [s.run] : [] }; return { jobs: s.jobs }; } };
  let result; try { result = turn.watch(7, all, x); } catch (e) { result = e; }
  return { result, min: now / 60000, log: log.join('\n') };
}
const flow = m => ({ run: { ...run, status: m < 20 ? 'in_progress' : 'completed', conclusion: m < 20 ? null : 'failure' }, jobs: [job(S(1), m < 9 ? '' : 'failure'), job(S(2), m < 20 ? '' : 'failure')] });
let s = see(flow, false); assert.equal(s.result, false); assert.ok(s.min >= 9 && s.min < 10, `赤が出てもすぐ終わらない(${s.min}分)`);
s = see(flow, true); assert.equal(s.result, false); assert.ok(s.min >= 20 && s.min < 21); assert.match(s.log, /2 つ出ました/);
s = see(m => ({ run: m < 1 ? null : { ...run, status: m < 5 ? 'queued' : 'completed', conclusion: m < 5 ? null : 'success' }, jobs: [job(S(1), m < 5 ? '' : 'success')] }), false);
assert.equal(s.result, true); assert.match(s.log, /全部通りました/);
// 送った直後: PR の先端が前の版のままなら、前の版の緑で終わらない(2027-01-01 #11371 で実際に起きた)
const green = { run: { ...run, status: 'completed', conclusion: 'success' }, jobs: [job(S(1), 'success')] };
s = see(m => (m < 2 ? { ...green, seen: '前の版' } : m < 6 ? { run: null } : green), false);
assert.equal(s.result, true); assert.ok(s.min >= 6 && s.min < 7, `前の版の結果で終わった(${s.min}分)`);
assert.equal(see(() => ({ state: 'closed' }), false).result, true);
s = see(() => { throw Error('HTTP 502'); }, false); assert.ok(s.result instanceof turn.TurnStop); assert.ok(s.min < 5);
s = see(() => ({ run, jobs: [job(S(1))] }), false); assert.match(String(s.result.message), /170分/);
assert.equal(turn.parse(['push', '題', '--red-ok', 'main でも赤']).redOk, 'main でも赤');
for (const bad of [['push', '--red-ok'], ['push', '--red-ok', '--urgent'], ['watch', 'x'], ['watch', '1', '2']]) assert.throws(() => turn.parse(bad), turn.TurnStop, bad.join(' '));

// ---- 送る2つの道具が、並ぶ前に門を通る。ship は赤い台が出た時点で止まる
const src = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const push = src('ship.js').match(/\nfunction push\([\s\S]*?\n}\n/)[0];
assert.ok(push.indexOf('ciTurn.gate(') > 0 && push.indexOf('ciTurn.gate(') < push.indexOf('ciTurn.wait('), 'ship が門を通らずに送る');
const body = src('ci-turn.js').split("const ref = git('branch', '--show-current')")[1];
assert.ok(body.indexOf('gate({') > 0 && body.indexOf('gate({') < body.indexOf('wait({') && body.indexOf('wait({') < body.indexOf("['push'"), 'ci-turn push が門を通らずに送る');
const sha = 'a'.repeat(40), ans = [{ number: 7, state: 'open', title: '', body: '', mergeable: true, base: { ref: 'main' }, head: { ref: 'w', sha, repo: { full_name: 'o/r' } } },
  { total_count: 1, workflow_runs: [{ id: 5, run_number: 1, run_attempt: 1, event: 'pull_request', head_sha: sha, head_branch: 'w', status: 'in_progress', conclusion: null, html_url: 'u', pull_requests: [{ number: 7, head: { sha } }] }] },
  { total_count: 2, jobs: [job('build', 'failure'), job(S(2))] }];
assert.throws(() => require('./ship').checkPrCi('o/r', 7, 'w', sha, () => ans.shift()), /赤い台が 1 つ/);
console.log('OK: 送る前の速い検査の門(本当の赤だけで止める・取り込んだだけなら回し直さない・回せない時は送れる)と、赤い台が1つ終わった時点の知らせ');
