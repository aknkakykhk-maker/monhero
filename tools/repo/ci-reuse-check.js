// 前の回の結果を使う仕組み(reuse.js・run-checks.js・wide-checks-merge.js)の検査。条件を1つずつ崩して、毎回「全部回す」に落ちる事を見る。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const R = require('../ci/reuse');
const { merge, missingAlways } = require('../wide-checks-merge');
const { reusedLine } = require('../team/pr-ci');

const jst = s => Date.parse(`${s.replace(' ', 'T')}:00+09:00`);
const CODE = {
  'tools/mode/heavy-check.js': "const boot = require('../lib/seed'); boot();",
  'tools/mode/other-check.js': "require(path.join(ROOT, 'tools', 'lib/open')); // seed は使わない",
  'tools/mode/fixed-check.js': "require('../lib/open');",
  'tools/mode/quick-check.js': "require('../lib/open');",
  'tools/mode/doc-check.js': "fs.readFileSync('docs/spec/A.md');",
  'tools/mode/deep-check.js': "spawnSync('node', ['tools/lib/step.js']);",
  'tools/mode/scan-check.js': "for (const f of fs.readdirSync(__dirname)) use(f);",
  'tools/mode/git-check.js': "execFileSync('git', ['log']);",
  'tools/mode/grep-check.js': "execSync('grep -rl seed tools');",
  'tools/mode/copy-check.js': "fs.cpSync(ROOT, tmp, { recursive: true });",
  'tools/mode/built-check.js': "for (const n of LIST) run(`tools/lib/${n}.js`);",
  'tools/mode/until-check.js': "if (Date.now() < Date.parse('2027-03-01T10:00:00+09:00')) skip();",
  'tools/mode/late-check.js': "if (nowMs >= new Date(2027, 2, 1, 10)) skip();",
  'tools/mode/dated-check.js': "require('../lib/dated');",
  'tools/mode/save-storage-check.js': "require('../lib/open');",
  'tools/browser/visual-compare-check.js': "require('../lib/open');",
  'tools/lib/step.js': "const seed = require('./seed');",
  'tools/lib/seed.js': 'module.exports = () => 1;',
  'tools/lib/dated.js': "module.exports = { UNTIL: '2027-01-06 15:00' };",
  'tools/lib/open.js': "const PARTS = path.join(ROOT, 'monster-hero/src/parts'); fs.readdirSync(PARTS);",
};
const cmd = n => `mode/${n}-check.js`;
const planned = ['heavy', 'other', 'fixed', 'quick', 'doc', 'deep', 'scan', 'git', 'grep', 'copy', 'built', 'until', 'late', 'dated', 'save-storage'].map(cmd).concat(cmd('other') + ' --part a', 'browser/visual-compare-check.js');
const base = () => ({
  now: { pr: 7, run: '200', main: 'm1', base: 'b1', head: 'h2', tree: 't2' },
  prev: {
    at: new Date(jst('2027-01-06 14:20')).toISOString(), complete: true,
    made: { pr: 7, run: '100', main: 'm1', base: 'b1', head: 'h1', tree: 't1', startedAt: jst('2027-01-06 14:00'), full: true, nightly: { at: new Date(jst('2027-01-06 03:10')).toISOString(), onMain: true, complete: true } },
    results: planned.map(command => ({ command, status: 'OK', sec: command === cmd('quick') ? 9.9 : 60 })),
  },
  changed: [{ status: 'M', file: 'tools/lib/seed.js' }],
  closed: new Set(['tools/build.js']), fixed: new Set([cmd('fixed')]), planned: planned.slice(),
  readsOf: R.toolIndex(Object.keys(CODE), f => CODE[f]), sources: [], at: jst('2027-01-06 14:35'),
});
const run = change => { const x = base(); if (change) change(x); return R.decide(x); };

// ---- 使える時: 直した道具を読まない重い検査だけ。残りは全部回す
const ok = run();
assert.equal(ok.use, true, ok.why);
assert.deepEqual(ok.from.commands, [cmd('other'), cmd('doc'), cmd('other') + ' --part a']);
assert.deepEqual([ok.from.run, ok.from.head], ['100', 'h1']);
const uses = (c, change) => { const r = run(change); return r.use && r.from.commands.includes(c); };
for (const [name, why] of [['heavy', '直した道具を読む'], ['deep', '道具の先の道具まで読む'], ['fixed', '必ず回す'], ['quick', '10秒未満'], ['scan', 'フォルダを丸ごと読む'], ['git', 'git の記録を読む'], ['grep', 'シェルで丸ごと探す'], ['copy', '丸ごと写す'], ['built', '名前を組み立てて読む'], ['until', '今の時刻と期限を比べる'], ['late', '今の時刻と期限を比べる(反対向き)'], ['dated', '読む道具に、この間の日時が書いてある'], ['save-storage', '保存の錠']]) assert.ok(!uses(cmd(name)), `${why}検査を回さなかった`);
assert.ok(!uses('browser/visual-compare-check.js'), '撮り比べを回さなかった');
assert.ok(uses(cmd('doc')) && !uses(cmd('doc'), x => x.changed.push({ status: 'M', file: 'docs/spec/A.md' })), '資料を直したのに、資料を読む検査を回さなかった');
assert.ok(!uses(cmd('other'), x => { x.changed = [{ status: 'M', file: 'tools/mode/other-check.js' }]; }), '直した検査そのものを回さなかった');
assert.ok(!uses(cmd('other') + ' --part a', x => { x.changed = [{ status: 'M', file: 'tools/mode/other-check.js' }]; }), '直した検査の小分けを回さなかった');
// 前の回で通っていない・回し直しで通った・知らせが出た・無かった検査
for (const bad of [{ status: 'NG' }, { status: 'SKIP' }, { status: 'TIMEOUT' }, { status: 'NG', flaky: true }, { retriedAlone: true }, { firstTry: { status: 'NG' } }, { knownFail: true }, { notices: ['知らせ: 遅い'] }, { reused: true }, { sec: undefined }]) {
  assert.ok(!uses(cmd('other'), x => Object.assign(x.prev.results.find(r => r.command === cmd('other')), bad)), `前の回が ${JSON.stringify(bad)} の検査を回さなかった`);
}
assert.ok(!uses(cmd('other'), x => { x.prev.results = x.prev.results.filter(r => r.command !== cmd('other')); }), '前の回に無かった検査を回さなかった');
assert.ok(!uses(cmd('other') + ' --part a', x => { x.prev.results.find(r => r.command.endsWith('--part a')).command = cmd('other') + ' --part b'; }), '小分けの名前が変わったのに使った');

// ---- 使わない時: 条件を1つずつ崩す
const M = file => x => { x.changed.push({ status: 'M', file }); };
const broken = {
  '前の回が無い': x => { x.prev = null; }, '記録が無い': x => { delete x.prev.made; }, '別の PR': x => { x.prev.made.pr = 8; }, '同じ回': x => { x.prev.made.run = '200'; },
  '最後まで回っていない': x => { x.prev.complete = false; }, '前の回も使い回し': x => { x.prev.made.full = false; }, '前の回も使い回し(印)': x => { x.prev.reused = { run: '1' }; },
  'main が違う': x => { x.prev.made.main = 'm0'; }, '元の版が違う': x => { x.prev.made.base = 'b0'; }, 'main が分からない': x => { x.now.main = x.prev.made.main = ''; },
  '差が分からない': x => { x.changed = null; }, '変わっていない': x => { x.changed = []; },
  '本体': M('monster-hero/src/parts/60-app.jsx'), 'データ': M('monster-hero/data/help.js'), '絵': M('monster-hero/images/a.png'), 'サーバー': M('supabase/functions/a/index.ts'), '入口': M('index.html'), 'SQL': M('docs/sql/a.sql'), 'SQL の置き場の文': M('docs/sql/a.md'),
  'yml': M('.github/workflows/compiled-check.yml'), 'フック': M('.claude/settings.json'), '決まり': M('CLAUDE.md'),
  '道具の JSON': M('tools/run-checks-known-fail.json'), '道具の Python': M('tools/ui/a.py'), '譜面の JSON': M('tools/mode/authoring/a.json'), '元絵': M('tools/art-sources/a.js'), '資料の JSON': M('docs/progress/a.json'), 'package': M('tools/package.json'),
  '選ぶ道具': M('tools/run-checks.js'), '選ぶ道具2': M('tools/run-checks-deps.js'), 'この道具': M('tools/ci/reuse.js'), '小分け': M('tools/ci/parts.js'), 'まとめ': M('tools/wide-checks-merge.js'), '配信の道具': M('tools/site-time.js'), '土台': M('tools/harness.js'), '組み立ての道具': M('tools/build.js'),
  '消した': x => { x.changed = [{ status: 'D', file: 'tools/lib/open.js' }]; }, '実行の印が変わった': x => { x.changed = [{ status: 'T', file: 'tools/lib/open.js' }]; },
  '日が違う': x => { x.prev.made.startedAt = jst('2027-01-05 23:50'); }, 'もうすぐ日が変わる': x => { x.prev.made.startedAt = jst('2027-01-06 22:00'); x.at = jst('2027-01-06 22:45'); },
  '4時をまたぐ': x => { x.prev.made.startedAt = jst('2027-01-06 03:20'); x.at = jst('2027-01-06 04:12'); },
  '翌日に回し直した': x => { x.at = jst('2027-01-07 10:00'); }, '始まりが分からない': x => { x.prev.made.startedAt = null; }, '始まりが先': x => { x.prev.made.startedAt = x.at + 1; },
  '催しの終わり': x => { x.sources = ["{ endAt: '2027-01-06T14:10:00+09:00' }"]; }, '催しの始まり(回っている間)': x => { x.sources = ["{ startAt: '2027-01-06T16:00:00+09:00' }"]; }, '催し(UTC)': x => { x.sources = ['Date.UTC(2027, 0, 6, 5, 25)']; }, '催し(Z)': x => { x.sources = ["'2027-01-06T05:25:00Z'"]; }, '時差の無い書き方': x => { x.sources = ['"2027-01-06 14:15"']; },
  'お知らせの固定の終わり': x => { x.sources = ["{ date: '2026-12-23 14:15', pinTop:{ days:14 } }"]; }, '読めない日時': x => { x.sources = ["'2027-01-06 午後2時'"]; },
  '夜の検査が無い': x => { x.prev.made.nightly = null; }, '夜の検査が前の日': x => { x.prev.made.nightly.at = new Date(jst('2027-01-05 03:10')).toISOString(); }, '夜の検査が欠けた': x => { x.prev.made.nightly.complete = false; }, '夜の検査が main でない': x => { x.prev.made.nightly.onMain = false; },
  '使える物が無い': x => { x.planned = [cmd('quick')]; },
};
for (const [name, change] of Object.entries(broken)) { const r = run(change); assert.equal(r.use, false, `「${name}」でも前の結果を使った`); assert.ok(r.why, name); }
// 期間の外の日時・ほかの日の読めない日時では止めない
assert.equal(run(x => { x.sources = ["'2027-01-06T13:59:00+09:00' '2027-01-06T16:06:00+09:00' '2026-12-01〜2026-12-25' '2027-01-06'"]; }).use, true);
assert.equal(run(x => { x.changed.push({ status: 'A', file: 'docs/progress/a.md' }, { status: 'A', file: 'tools/mode/new-check.js' }); }).use, true, '足しただけの資料と検査で止まった');
// 夜の検査は、朝6時までは前の日の分でもよい
for (const [at, now, want] of [['2027-01-05 03:00', '2027-01-06 01:30', true], ['2027-01-05 03:00', '2027-01-06 06:30', false], ['2027-01-04 03:00', '2027-01-06 01:30', false], ['2027-01-06 03:00', '2027-01-06 23:00', true]]) assert.equal(R.nightlyFresh({ at: new Date(jst(at)).toISOString(), onMain: true, complete: true }, jst(now)), want, `${at} → ${now}`);

assert.ok(uses(cmd('dated'), x => { x.prev.made.startedAt = jst('2027-01-06 15:10'); x.at = jst('2027-01-06 15:40'); }), '過ぎた日時で止まった');

// ---- どの検査にも起動の時に入る道具(ミハリの指摘 2027-01-01: first-tap.js を直しても「全部回す」に落ちなかった)。本物の道具で見る
{
  const readsOf = R.repoIndex(), closed = R.closedTools(readsOf), root = path.join(__dirname, '../..');
  // 検査と同じ起こし方で node を起こし、本当に読み込まれた物を別に数える
  const env = require('../run-checks').checkEnv({ ...process.env, NODE_OPTIONS: '' });
  const loaded = execFileSync(process.execPath, ['-e', 'for (const f of Object.keys(require.cache)) console.log("読:" + f)'], { env, cwd: root, encoding: 'utf8' }).split('\n').filter(l => l.startsWith('読:')).map(l => path.relative(root, l.slice(2)).split(path.sep).join('/'));
  assert.ok(loaded.includes('tools/boot/first-tap.js') && loaded.length >= 2, `起動の時に入る物を読めていない: ${loaded}`);
  for (const file of loaded) {
    assert.ok(closed.has(file), `${file} が「直したら全部回す道具」に入っていない`);
    assert.equal(run(x => { x.closed = closed; x.changed = [{ status: 'M', file }]; }).use, false, `${file} を直したのに前の結果を使った`);
  }
  // 口に新しい道具が足されても、名前を書き足さずにその先まで入る。口が読めなければ止まる
  const more = R.startupTools(readsOf, { NODE_OPTIONS: `${env.NODE_OPTIONS} --require=${JSON.stringify(path.join(root, 'tools/ci/parts.js'))} -r ./tools/mode/song-files/tracks.js` });
  for (const f of ['tools/ci/parts.js', 'tools/mode/song-files/tracks.js', 'tools/mode/song-files/registry.js', 'tools/boot/first-tap.js']) assert.ok(more.has(f), `口に足した ${f} をたどれない`);
  assert.throws(() => R.startupTools(readsOf, {}), /確かめられない/);
  assert.throws(() => R.startupTools(readsOf, { NODE_OPTIONS: '--require=./tools/no-such.js' }), /確かめられない/);
  // ふつうの検査を直しただけなら、これには当たらない
  assert.ok(!closed.has('tools/audio/long-song-chunk-check.js') && closed.size < 200, `広すぎる(${closed.size})`);
}

// 夜の検査の時刻が読めない・これから先の時刻なら、回った事にしない
for (const at of ['', 'きのう', new Date(jst('2027-01-06 23:00')).toISOString()]) assert.equal(run(x => { x.prev.made.nightly.at = at; }).use, false, `夜の検査の時刻「${at}」で前の結果を使った`);

// ---- 読む道具のたどり方
const index = R.toolIndex(['tools/a-check.js', 'tools/lib/x.js', 'tools/lib/y.py'], f => ({ 'tools/a-check.js': "const load = n => require(path.join(DIR, n)); load('x'); spawnSync('python3', ['tools/lib/y.py']);", 'tools/lib/x.js': '', 'tools/lib/y.py': '' }[f]));
assert.deepEqual([...index('a-check.js').files].sort(), ['tools/a-check.js', 'tools/lib/x.js', 'tools/lib/y.py'], '変数で渡した名前・python をたどれない');
assert.ok(index('build.js --check').unsure && index('no-such-check.js').unsure, '知らない検査を言い切った');
for (const [text, safe] of [["fs.readdirSync(path.join(ROOT, 'monster-hero/images'))", true], ["const DIR = path.join(ROOT, 'monster-hero');\nfs.readdirSync(DIR)", true], ["const DIR = path.join(ROOT, 'tools');\nfs.readdirSync(DIR)", false], ['const walk = d => fs.readdirSync(d);', false], ["const D = 'monster-hero';\nfunction f(D = 'tools') { fs.readdirSync(D) }", false]]) assert.equal(!R.scansElsewhere(text), safe, text);

// ---- 本物の git で: 前の回の木を作り直して比べる。違う中身を1文字でも入れたら差に出る・記録と合わなければ使わない
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reuse-check-'));
try {
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s); }, save = m => { git('add', '-A'); git('commit', '-qm', m); return git('rev-parse', 'HEAD'); };
  git('init', '-q', '-b', 'main'); put('monster-hero/a.js', '本体'); put('tools/x.js', '1'); save('元');
  git('checkout', '-qb', 'pr'); put('monster-hero/b.js', 'PR の直し'); const h1 = save('直し');
  git('checkout', '-q', 'main'); put('docs/m.md', 'main が進む'); const main = save('main');
  const event = path.join(dir, '..', path.basename(dir) + '.json');
  // GitHub と同じ仮のマージコミットを作って、その回の記録を取る
  const turn = (head, runId, on = main) => {
    git('checkout', '-q', '--detach', on); git('merge', '-q', '--no-ff', '--no-edit', head);
    fs.writeFileSync(event, JSON.stringify({ pull_request: { number: 7, updated_at: '2027-01-06T05:00:00Z', head: { sha: head }, base: { sha: on } } }));
    return R.madeNow({ GITHUB_EVENT_PATH: event, GITHUB_RUN_ID: runId }, git, 1);
  };
  const commit = (parent, files) => { git('checkout', '-q', '--detach', parent); for (const [f, s] of Object.entries(files)) if (s === null) fs.rmSync(path.join(dir, f)); else put(f, s); return save('次'); };
  const first = turn(h1, 100);
  assert.deepEqual([first.pr, first.run, first.main, first.head], [7, '100', main, h1]);
  const toolOnly = turn(commit(h1, { 'tools/x.js': '2', 'docs/日本.md': 'メモ' }), 200);
  assert.deepEqual(R.changedSince(first, toolOnly, git), [{ status: 'A', file: 'docs/日本.md' }, { status: 'M', file: 'tools/x.js' }]);
  const game = turn(commit(h1, { 'tools/x.js': '2', 'monster-hero/a.js': '本体。' }), 201);
  assert.ok(R.changedSince(first, game, git).some(c => c.file === 'monster-hero/a.js'), '本体の1文字の違いを見ていない');
  assert.equal(run(x => { x.changed = R.changedSince(first, game, git); }).use, false, '本体が違うのに前の結果を使った');
  assert.deepEqual(R.changedSince(first, turn(commit(h1, { 'tools/x.js': null }), 202), git), [{ status: 'D', file: 'tools/x.js' }]);
  assert.equal(R.changedSince({ ...first, tree: toolOnly.tree }, toolOnly, git), null, '記録と違う木を使った');
  assert.equal(R.changedSince(first, turn(commit(main, { 'tools/x.js': '2' }), 203), git), null, '枝を書き換えたのに使った');
  git('checkout', '-q', '--detach', h1);
  assert.equal(R.madeNow({ GITHUB_EVENT_PATH: event, GITHUB_RUN_ID: 9 }, git), null, '仮のマージコミットでないのに記録を出した');
  fs.rmSync(event, { force: true });
  // 前の回の選び方: 同じ PR のいちばん新しい物。壊れた結果があれば使わない
  const a = path.join(dir, 'a'), b = path.join(dir, 'b'); fs.mkdirSync(a); fs.mkdirSync(b);
  const doc = (d, n, at, pr) => fs.writeFileSync(path.join(d, n), JSON.stringify({ at, made: pr && { pr } }));
  doc(a, '1.json', '2027-01-06T01:00:00Z', 7); doc(a, '2.json', '2027-01-06T03:00:00Z', 8); doc(a, '3.json', '2027-01-06T04:00:00Z', 0); doc(b, '4.json', '2027-01-06T02:00:00Z', 7);
  assert.equal(R.previousOf(7, [a, b, undefined, path.join(dir, '無い')]).at, '2027-01-06T02:00:00Z');
  assert.equal(R.previousOf(9, [a, b]), null);
  fs.writeFileSync(path.join(b, '5.json'), '{'); assert.equal(R.previousOf(7, [a, b]), null);
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

// ---- yml の段を本物のまま動かす(GitHub だけ作り物): 同じ枝の、送る前のいちばん新しい結果を1つ。取り寄せに失敗しても段は通り、どの結果も使わない
{
  const yml = fs.readFileSync(path.join(__dirname, '../../.github/workflows/compiled-check.yml'), 'utf8'), from = yml.indexOf('- name: 直近の検査の時間を取得');
  const step = yml.slice(yml.indexOf('run: |\n', from) + 7, yml.indexOf('\n      - ', from + 9)).replace(/^ {10}/gm, '');
  assert.match(yml, /MH_PREVIOUS_DIR: \$\{\{ runner\.temp \}\}\/previous-checks\n/);
  const at = fs.mkdtempSync(path.join(os.tmpdir(), 'reuse-step-')), bin = path.join(at, 'bin');
  try {
    fs.mkdirSync(bin);
    const item = (id, ref, created_at, more = {}) => ({ id, created_at, expired: false, workflow_run: { head_branch: ref, head_repository_id: 1, repository_id: 1 }, ...more });
    const artifacts = [item(1, 'claude/me', '2027-01-06T04:00:00Z'), item(2, 'claude/me', '2027-01-06T04:58:00Z'), item(3, 'claude/me-2', '2027-01-06T04:59:00Z'), item(4, 'claude/me', '2027-01-06T05:01:00Z'),
      item(5, 'claude/me', '2027-01-06T04:59:00Z', { expired: true }), item(6, 'claude/me', '2027-01-06T04:59:00Z', { workflow_run: { head_branch: 'claude/me', head_repository_id: 2, repository_id: 1 } })];
    fs.writeFileSync(path.join(at, 'list.json'), JSON.stringify({ artifacts }));
    const tool = (name, body) => fs.writeFileSync(path.join(bin, name), `#!/bin/bash\n${body}\n`, { mode: 0o755 });
    tool('gh', `case "$2" in *per_page*) cat "${at}/list.json";; */"$FAIL"/zip) exit 1;; */zip) n="\${2%/zip}"; printf '{"at":"2027-01-06T04:00:00Z","made":{"pr":7,"run":"%s"}}' "\${n##*/}";; *) echo ok;; esac`);
    tool('unzip', 'cat "$2"'); tool('sleep', '');
    const go = (ref, fail = '-') => {
      const temp = fs.mkdtempSync(path.join(at, 'run-'));
      execFileSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', step], { env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, RUNNER_TEMP: temp, GITHUB_REPOSITORY: 'a/b', GITHUB_HEAD_REF: ref, UPDATED: '2027-01-06T05:00:00Z', FAIL: fail }, stdio: ['ignore', 'pipe', 'pipe'] });
      return [path.join(temp, 'check-times'), path.join(temp, 'previous-checks')];
    };
    let dirs = go('claude/me');
    assert.deepEqual(fs.readdirSync(dirs[1]).filter(f => f.endsWith('.json')), ['2.json'], '送る前のいちばん新しい結果ではない');
    assert.ok(R.previousOf(7, dirs));
    dirs = go('claude/me', '2');
    assert.ok(fs.existsSync(path.join(dirs[0], '1.json')), '試しの形が違う');
    assert.equal(R.previousOf(7, dirs), null, '取り寄せに失敗したのに、別の回の結果を使った');
    assert.deepEqual(fs.readdirSync(go('claude/none')[1]), [], '前の結果が無い枝');
  } finally { fs.rmSync(at, { recursive: true, force: true }); }
}

// ---- まとめ: 使った物も一覧に載る・元の回が台で違えば赤・使えない台が混ざっても漏れない・必ず回す検査が混ざれば赤
const all = ['a-check.js', 'b-check.js', 'c-check.js', 'd-check.js'];
const at = '2027-01-06T06:00:00Z', until = Date.parse(at) + 1e6;
const made = i => ({ pr: 7, run: '200', main: 'm', base: 'b', head: 'h2', tree: 't', startedAt: 1000 + i });
const reuse = (i, more) => ({ run: '100', head: 'h1', until, commands: [all[i + 1]], ...more });
const shard = (i, more = {}) => ({ at, totalSec: 1, onMain: false, shard: { index: i, total: 2, planned: all, assigned: [all[i - 1]], made: made(i), reused: reuse(i), ...more }, results: [{ command: all[i - 1], status: 'OK', sec: 1 }] });
let m = merge([shard(1), shard(2)], 2);
assert.deepEqual(m.problems, []);
assert.deepEqual([m.merged.planned, m.merged.results.length, m.merged.results.filter(r => r.reused).map(r => r.command)], [4, 4, ['c-check.js', 'd-check.js']]);
assert.deepEqual([m.merged.reused.run, m.merged.made.full, m.merged.made.startedAt], ['100', false, 1001]);
assert.deepEqual(missingAlways(m.merged, new Set(['a-check.js', 'c-check.js'])).length, 1, '前の結果を「いつも回す検査を回した」に数えた');
// 1台だけ材料を取り寄せられなかった: その台は自分の分を全部回すだけで、赤にならない
const alone = shard(2, { reused: undefined, assigned: ['b-check.js', 'd-check.js'] }); alone.results.push({ command: 'd-check.js', status: 'OK', sec: 60 });
m = merge([shard(1), alone], 2);
assert.deepEqual([m.problems, m.merged.reused.commands, m.merged.made.full], [[], ['c-check.js'], false]);
const reds = {
  '台ごとに別の回': [{ run: '99' }, /と違う/], '別の先端': [{ head: 'h0' }, /と違う/], '日をまたいだ': [{ until: Date.parse(at) - 1 }, /時間を過ぎた/], '期限が無い': [{ until: undefined }, /時間を過ぎた/],
  '印が空': [{ commands: [] }, /漏れ: d-check/], '印の形': [{ run: '' }, /形が違う/], '同じ物を2台が使った': [{ commands: ['c-check.js', 'd-check.js'] }, /重複: c-check/], '回した物にも使った': [{ commands: ['a-check.js', 'd-check.js'] }, /重複: a-check/],
  '選んでいない物': [{ commands: ['d-check.js', 'z-check.js'] }, /選んでいない z-check/], '使う物が足りない': [{ commands: ['c-check.js'] }, /漏れ: d-check/],
};
for (const [name, [more, want]] of Object.entries(reds)) assert.ok(merge([shard(1), shard(2, { reused: reuse(2, more) })], 2).problems.some(p => want.test(p)), `「${name}」が緑`);
assert.ok(merge([shard(1), shard(2, { reused: undefined })], 2).problems.some(p => /漏れ: d-check/.test(p)), '回しも使いもしない検査が緑');
for (const c of ['mode/save-storage-check.js', 'browser/visual-compare-check.js --part tate-1', JSON.parse(fs.readFileSync(path.join(__dirname, '../run-checks-always.json'), 'utf8')).checks[0]]) {
  const list = [...all, c], p = merge([shard(1, { planned: list }), shard(2, { planned: list, reused: reuse(2, { commands: ['d-check.js', c] }) })], 2).problems;
  assert.ok(p.some(x => /必ず回す検査/.test(x)), `${c} の使い回しが緑`);
}
// 使っていない回は今までどおり。次の回が使える「全部回した回」の記録になる。版の違う台があれば記録を残さない
const plain = i => ({ ...shard(i, { reused: undefined, planned: all.slice(0, 2) }) });
m = merge([plain(1), plain(2)], 2);
assert.deepEqual([m.problems, m.merged.reused, m.merged.made.full], [[], undefined, true]);
const other = plain(2); other.shard.made = { ...made(2), tree: 'x' };
assert.equal(merge([plain(1), other], 2).merged.made, undefined);

// ---- マージする人に見せる1行
const gh = p => (/annotations/.test(p) ? [{ title: 'ほか', message: 'x' }, { title: '前の回の結果', message: '前の回 100(h1)の結果を 2 本使った' }] : { check_runs: [{ id: 1, conclusion: 'success', started_at: '1', html_url: 'URL' }] });
assert.match(reusedLine(gh, 'a/b', 's'), /100.*2 本使った.*URL/);
assert.equal(reusedLine(p => (/annotations/.test(p) ? [] : gh(p)), 'a/b', 's'), '');
assert.equal(reusedLine(() => { throw Error('読めない'); }, 'a/b', 's'), '');
console.log(`OK: 前の回の結果を使うのは条件を全部満たす時だけ(${Object.keys(broken).length} 通りに崩して、毎回「全部回す」)`);
