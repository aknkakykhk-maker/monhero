#!/usr/bin/env node
// 受け持ちの表の道具(board.js)が、同じ仕事の二重取り・待つ相手の無い止め・競合での上書きを止めるかを確かめる。GitHub にはつながない。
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

if (problems.length) { console.error(`NG: 受け持ちの表の道具に ${problems.length} 件の問題`); for (const p of problems) console.error('  - ' + p); process.exit(1); }
console.log('OK: 受け持ちの表(二重取り・待つ相手の無い止め・同時の書き込み・役の引き直し)');
