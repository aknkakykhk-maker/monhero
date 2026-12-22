#!/usr/bin/env node
// 受け持ちの表の道具(board.js)が、同じ仕事の二重取り・待つ相手の無い止め・競合での上書きを止めるかを確かめる。GitHub にはつながず、手元に作った偽の枝へ本当に push する。
//   node tools/team/board-check.js
'use strict';
const B = require('./board');
const problems = [];
const ok = (c, m) => { if (!c) problems.push(m); };
const stops = (f, re) => { try { f(); return false; } catch (e) { return e instanceof B.Stop && (!re || re.test(e.message)); } };
const T = '2026-12-22 10:00';

// 手元の偽の GitHub。race に関数を入れると、書く直前に別の会話が先に書いた形になる
function fake(table = B.EMPTY()) {
  const s = { table, sha: 1, puts: 0, race: null };
  return { s, get: () => ({ table: JSON.parse(JSON.stringify(s.table)), sha: String(s.sha) }),
    put(t, sha) { if (s.race) { const r = s.race; s.race = null; s.table = r(s.table); s.sha++; } if (sha !== String(s.sha)) return 'conflict'; s.table = t; s.sha++; s.puts++; return 'ok'; } };
}

const io = fake();
B.run('take', ['公開物を1GB未満にする直し', '--as', 'ナオシ係', '--id', 'r1221-003'], io);
ok(io.s.table['仕事'].length === 1 && io.s.table['仕事'][0]['状態'] === '進行中', '取った仕事が表に入ること');
ok(stops(() => B.run('take', ['公開物を1GB未満に小さくする', '--as', '検査係'], io), /もう取られています.*ナオシ係/s), '似た題の仕事は、担当の名前を出して止めること');
ok(stops(() => B.run('take', ['まったく別の言い方', '--as', '検査係', '--id', 'r1221-003'], io), /もう取られています/), '同じ依頼IDは、題が違っても止めること');
B.run('take', ['月蝕の背景の絵を差し替える', '--as', 'カゲくん'], io);
ok(io.s.table['仕事'].length === 2, '関係のない仕事は止めないこと');
B.run('take', ['公開物を1GB未満にする直しの記録', '--as', '記録係', '--anyway'], io);
ok(io.s.table['仕事'].length === 3, '--anyway で通ること');
ok(stops(() => B.run('take', ['名前なし'], io)) && stops(() => B.run('take', ['x', '--as', '--dry'], io)), '名前が無い・値が無い指定は止めること');

ok(stops(() => B.run('hold', ['1'], io), /--wait/) && stops(() => B.run('hold', ['1', '--wait', '社長'], io), /--what/), '誰の何を待つかが無い止めは断ること');
const said = B.run('hold', ['1', '--wait', '社長', '--what', '公開の合図'], io);
ok(/窓口へ/.test(said) && io.s.table['仕事'][0]['状態'] === '止め', '止めたら窓口へ知らせるよう出すこと');
ok(/■止めている[^■]*社長の「公開の合図」待ち/.test(B.run('take', ['--list'], io)), '一覧の先頭に、止めた仕事と待つ相手が出ること');
ok(stops(() => B.run('take', ['公開物を1GB未満にする', '--as', '別'], io), /もう取られています/), '止めている仕事も二重に取らせないこと');
B.run('resume', ['1', '--as', '検査係1'], io);
ok(io.s.table['仕事'][0]['担当'] === '検査係1' && io.s.table['仕事'][0]['待ち'] === null, '再開で待ちが消え、担当を替えられること');
B.run('done', ['1'], io);
ok(stops(() => B.run('done', ['1'], io)) && stops(() => B.run('hold', ['99', '--wait', 'a', '--what', 'b'], io)), '済んだ仕事・無い番号は動かせないこと');
B.run('take', ['公開物を1GB未満にする直し', '--as', '別の係', '--anyway'], io);
ok(io.s.table['仕事'].filter(j => j['番号'] === 4).length === 1, '番号は使い回さないこと');

// 競合: 同時に同じ仕事を取ったら、あとの方が止まる。別の仕事なら両方残る
{
  const r = fake();
  r.s.race = (t) => B.apply(t, 'take', { title: '夜の検査の直し', as: '先の会話' }, T).table;
  ok(stops(() => B.run('take', ['夜の検査の直し', '--as', 'あとの会話'], r), /先の会話/) && r.s.table['仕事'].length === 1, '同時に同じ仕事を取ったら、あとの方が読み直して止まること');
  const q = fake();
  q.s.race = (t) => B.apply(t, 'take', { title: '夜の検査の直し', as: '先の会話' }, T).table;
  B.run('take', ['更新履歴の文を直す', '--as', 'あとの会話'], q);
  ok(q.s.table['仕事'].length === 2 && new Set(q.s.table['仕事'].map(j => j['番号'])).size === 2, '別の仕事の同時の書き込みは、どちらも消えず番号も重ならないこと');
  const never = { get: () => ({ table: B.EMPTY(), sha: '1' }), put: () => 'conflict' };
  ok(stops(() => B.run('take', ['x の仕事', '--as', 'a'], never), /ぶつかりました/), 'ぶつかり続けたら、書けたことにせず止まること');
}
// 書かない確かめ
{ const d = fake(); B.run('take', ['ためし', '--as', 'a', '--dry'], d); ok(d.s.puts === 0, '--dry は書かないこと'); }

// 役
const r = fake();
B.run('who', ['set', '検査係', 'session_AAA', '--name', '検査係1'], r);
ok(/session_AAA/.test(B.run('who', ['検査係'], r)), '役から今の会話が引けること');
ok(/前は session_AAA/.test(B.run('who', ['set', '検査係', 'session_BBB'], r)) && !/AAA/.test(B.run('who', ['検査係'], r)), '会話を替えたら、前の会話が出なくなること');
ok(stops(() => B.run('who', ['set', '検査係', 'けんさ'], r)) && stops(() => B.run('who', ['set', '窓口', 'session_CCC'], r)), '形の違う番号・窓口の書き換えは断ること');
ok(B.run('who', ['窓口'], { get: () => { throw new Error('つながない'); } }).includes(require('./lib').loadRouting()['窓口の会話']), '窓口は手元の routing.json から答えること');
ok(stops(() => B.run('who', ['いない役'], r), /まだ表にありません/), '無い役は、ある役を並べて止まること');

// 本当の git で: 手元の偽の origin に、2つの会話が同時に書く。どちらも残り、枝のほかのファイルは変わらない
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync, spawn } = require('child_process');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-board-'));
const sh = (args, opt) => { const r = spawnSync('git', args, { cwd: tmp, encoding: 'utf8', ...opt }); if (r.status !== 0) throw new Error(`git ${args[0]}: ${r.stderr}`); return r.stdout.trim(); };
const origin = path.join(tmp, 'origin.git'), seed = path.join(tmp, 'seed');
sh(['init', '-q', '--bare', origin]); sh(['-C', origin, 'config', 'uploadpack.allowFilter', 'true']); sh(['init', '-q', seed]);
fs.writeFileSync(path.join(seed, 'ほかの資料.md'), 'そのまま\n');
sh(['-C', seed, 'add', '-A']); sh(['-C', seed, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'はじめ']);
sh(['-C', seed, 'push', '-q', origin, 'HEAD:refs/heads/handoff']);
const env = { ...process.env, MH_BOARD_BRANCH: 'handoff', MH_BOARD_REMOTE: `file://${origin}`, MH_BOARD_DIR: path.join(tmp, 'board.git') };
const go = (...a) => new Promise(done => { const c = spawn('node', [path.join(__dirname, 'board.js'), ...a], { env }); let o = ''; c.stdout.on('data', d => { o += d; }); c.stderr.on('data', d => { o += d; }); c.on('close', code => done({ code, o })); });
(async () => {
  const both = await Promise.all([go('take', '夜の検査の直し', '--as', 'a'), go('take', '更新履歴の文の直し', '--as', 'b')]);
  ok(both.every(x => x.code === 0), `同時の別の仕事が、どちらも書けること: ${both.map(x => x.o).join(' / ')}`);
  const rival = await Promise.all([go('take', '地図の縮みを直す', '--as', 'c'), go('take', '地図の縮みを直す', '--as', 'd')]);
  ok(rival.filter(x => x.code === 0).length === 1, `同時の同じ仕事は、1つだけが取れること: ${rival.map(x => x.o).join(' / ')}`);
  const names = sh(['-C', origin, '-c', 'core.quotepath=off', 'ls-tree', '-r', '--name-only', 'handoff']).split('\n');
  ok(names.length === 2 && names.includes('ほかの資料.md'), '枝のほかのファイルが消えないこと');
  ok(JSON.parse(sh(['-C', origin, 'show', 'handoff:docs/progress/beat-quest-handoff/board.json']))['仕事'].length === 3, '書いた仕事が全部残ること');
  env.MH_BOARD_BRANCH = 'nai';
  ok((await go('take', '無い枝', '--as', 'e')).code === 1, '枝が読めないときは、空の表を作らず止まること');
  fs.rmSync(tmp, { recursive: true, force: true });
  finish();
})().catch(e => { console.error('NG: 検査そのものが動きません: ' + e.message); process.exit(1); });
function finish() {
if (problems.length) { console.error(`NG: 受け持ちの表の道具に ${problems.length} 件の問題`); for (const p of problems) console.error('  - ' + p); process.exit(1); }
console.log('OK: 受け持ちの表(二重取り・待つ相手の無い止め・同時の書き込み・役の引き直し)');
}
