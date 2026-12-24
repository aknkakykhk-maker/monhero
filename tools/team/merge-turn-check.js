// 実際の順番表には書き込まず、担当・先端・状態・PRの照合と競合時の停止を確認する。
'use strict';

const assert = require('node:assert/strict');
const { transition, applyTurn, parse } = require('./merge-turn');
const header = '| 依頼ID | 担当 | 作業枝 | 先端SHA | 準備日時 | 更新日時 | 状態 | PR | 記録 |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n';
const row = (id, state = '準備済み') => '| ' + id + ' | 担当' + id + ' | work/' + id + ' | ' + 'a'.repeat(40) + ' | 2026-12-20 00:02 | 2026-12-20 00:03 | ' + state + ' | 未作成 | 最初の記録 |\n';
const base = header + row('old', 'マージ済み') + row('w', '保留') + row('a') + row('b');
const info = {
  op: 'take',
  id: 'a',
  owner: '担当a',
  ref: 'work/a',
  sha: 'a'.repeat(40),
  slug: 'aknkakykhk-maker/monhero',
  note: '手元検査合格',
  isAncestor: (from, to) => from === 'a'.repeat(40) && to === 'b'.repeat(40)
};
const repo = { full_name: info.slug };
const head = { sha: 'b'.repeat(40), ref: info.ref, repo };
const pr = {
  base: { ref: 'main', repo },
  head,
  number: 10405,
  auto_merge: null,
  state: 'open',
  merged: false
};
const next = { op: 'link', sha: head.sha, pr };
const merged = { ...pr, merged: true, state: 'closed', merge_commit_sha: 'f'.repeat(40) };
const apply = (text, extra = {}) => transition(text, { ...info, ...extra }, Date.parse('2026-12-20T15:27:43Z')).result;
let guards = 0;
const reject = (text, extra) => { assert.throws(() => apply(text, extra)); guards++; };
const active = apply(base),
  linked = apply(active, next),
  held = apply(linked, { ...next, op: 'hold', stopped: true }),
  resumed = apply(held, { ...next, op: 'resume' });
assert(active.includes('2026-12-21 00:27 | 処理中'));
assert(linked.includes('[#10405]'));
assert(held.includes('2026-12-21 00:27 | 保留'));
assert(resumed.endsWith('手元検査合格 |\n') && resumed.indexOf('担当b') < resumed.indexOf('担当a'));
const done = apply(linked, { op: 'done', pr: merged, sha: head.sha });
assert(done.includes('マージ済み | [#10405]') && done.includes(merged.merge_commit_sha));
for (const t of [active, held, resumed, base + row('a'), header + row('b') + row('a'), header + row('b', '処理中') + row('a')]) reject(t, {});
reject(base.replace('| w |', '  | w |'), {});
reject(base.replace('最初の記録 |', '最初の記録 | 余計な列 |'), {});
reject(base.replace('最初の記録 |', '閉じ忘れ'), {});
for (const v of [
  { op: 'unknown' }, { id: 'b' }, { owner: '担当b' }, { sha: head.sha },
  { ref: 'main' }, { note: 'でたらめ | 他人' }, { note: '改行\n' }, { op: 'resume' }, { op: 'hold' }
]) reject(base, v);
for (const v of [undefined, {
  ...pr,
  head: { ...head, ref: 'work/b' }
}, {
  ...pr,
  head: {
    ...head,
    repo: { full_name: 'org/other' }
  }
}, {
  ...pr,
  base: { repo, ref: 'develop' }
}, {
  ...pr,
  auto_merge: {}
}, { ...pr, state: 'closed' }]) reject(active, { ...next, pr: v });
reject(linked, { ...next, op: 'hold' });
reject(linked, { ...next, op: 'done' });
reject(linked, {
  ...next,
  op: 'done',
  pr: { ...merged, number: 10406 }
});
reject(linked, {
  ...next,
  op: 'done',
  pr: { ...merged, merge_commit_sha: 'x' }
});
console.log('取得・PR記録・保留・同じ行で末尾へ戻る・マージ済み、誤操作を止めた数', guards);

// GitHubから読めた内容と書き込む直前の版が一致する場合だけ更新する。
const path = 'docs/progress/beat-quest-handoff/queue/merge.md';
const route = 'repos/' + info.slug + '/contents/' + path;
const now = Date.parse('2026-12-20T15:27:43Z');
let text = base,
  revision = 0,
  open = [],
  calls = 0;
const read = p => {
  if (p === route + '?ref=chappy%2Fbeat-quest-handoff') return { sha: String(revision).repeat(40), encoding: 'base64', content: Buffer.from(text).toString('base64') };
  if (p === 'repos/' + info.slug + '/pulls?state=open&head=aknkakykhk-maker%3Awork%2Fa') return open;
  if (p === 'repos/' + info.slug + '/pulls/10405') return open.length ? pr : merged;
  throw Error('読み取り先が不正');
};
const put = (p, t) => {
  assert.equal(p, route);
  assert.equal(t.branch, 'chappy/beat-quest-handoff');
  assert.equal(t.sha, String(revision).repeat(40));
  ++calls;
  ++revision;
  text = Buffer.from(t.content, 'base64').toString('utf8');
  return {
    content: { path },
    commit: { sha: 'e'.repeat(40) }
  };
};
applyTurn(read, null, info, now);
assert.equal(calls, 0);
assert.throws(() => applyTurn(read, () => { throw Error('競合'); }, info, now), /競合/);
assert.equal(calls, 0);
assert.throws(() => applyTurn(read, () => ({
  content: { path: path + '/' + path },
  commit: { sha: 'e'.repeat(40) }
}), info, now), /更新先/);
assert.throws(() => applyTurn(read, () => ({
  content: { path },
  commit: { sha: 'g' }
}), info, now), /更新先/);
assert.throws(() => applyTurn(read, () => ({
  content: { path },
  commit: { sha: 'e'.repeat(40) }
}), info, now), /順番が変わり/);
applyTurn(read, put, info, now);
assert.equal(text, active);
open = [pr];
const link = { ...info, op: 'link', number: 10405, sha: head.sha };
applyTurn(read, put, link, now);
assert.equal(text, linked);
assert.throws(() => applyTurn(read, put, { ...link, op: 'done' }, now));
open = [];
applyTurn(read, put, { ...link, op: 'done' }, now);
assert.equal(text, done);
assert.equal(calls, 3);
console.log('無更新の確認・競合・二重パス・更新後の再読・未マージを拒否。合格した3回の書き込みは引き継ぎ枝の正しい相対パスだけ');

// 新規登録と保留・復帰はいずれも同じ依頼IDを使う。
const fresh = {
  ...info,
  op: 'ready',
  id: 'c',
  owner: '担当c',
  ref: 'work/c'
};
const added = apply(active, fresh);
assert.equal(added.split('\n').length, active.split('\n').length + 1);
assert(added.indexOf('担当b') < added.indexOf('担当c'));
assert.equal(added, apply(added, fresh));
assert.equal(apply(active, { ...fresh, op: 'ready' }), added);
const prepared = apply(added, { ...fresh, sha: head.sha });
assert(prepared.includes('work/c | ' + head.sha));
const paused = apply(prepared, { ...fresh, op: 'hold', stopped: true, sha: head.sha });
assert(paused.includes('担当c') && paused.includes('00:27 | 保留'));
for (const patch of [{ op: 'ready', id: 'w' }, { ...fresh, ref: 'work/b' }, { ...fresh, id: 'old' }, { ...fresh, ref: 'work/w' }, { ...fresh, id: 'a' }, { ...fresh, id: ' まぎらわしい' }, { ...fresh, note: ' ' }, { ...fresh, ref: 'main' }]) reject(base, patch);
reject(linked, {
  ...fresh,
  sha: head.sha,
  pr: {
    ...pr,
    head: { ...head, ref: fresh.ref }
  }
});
reject(linked.replace(head.sha, '--help'), next);
reject(added, { ...fresh, op: 'take' });
reject(held, { ...next, op: 'ready' });
reject(active, { op: 'ready' });
reject(active.replace('担当b | work/b', '担当b | work/a'), next);
console.log('登録・手元の先端更新・待機中の保留・二重登録を確認。不正な遷移を止めた数', guards);
// 順番待ちの間に既存PRの続きが手元にできた場合。送る前後を混同しない。
const prior = {
  ...pr,
  head: { ...head, sha: info.sha }
};
const pending = { ...next, op: 'ready', pr: prior, beforePush: info.sha };
const preparedPr = apply(base, pending);
assert(preparedPr.includes('送信前。現在のPRの先端 ' + info.sha));
const tookPr = apply(preparedPr, { ...pending, op: 'take' });
// 順番を取った後の取り込み直し。登録した本人の行だけ送信前の先端に合わせる。
const refreshed = apply(active, { op: 'refresh', sha: head.sha });
assert(refreshed.includes(head.sha) && refreshed.includes('処理中 | 未作成'));
assert.equal(apply(refreshed, next), linked);
assert.equal(apply(active, { ...pending, op: 'refresh' }), tookPr);
reject(base, { op: 'refresh' });
reject(active, { op: 'refresh', owner: '別の担当' });
reject(active, { op: 'refresh', sha: 'd'.repeat(40) });
reject(active, { ...pending, op: 'refresh', beforePush: undefined });
reject(active, { ...pending, op: 'refresh', beforePush: 'd'.repeat(40) });
reject(held, { op: 'refresh', sha: head.sha });
const linkedPr = apply(tookPr, next);
assert(linkedPr.includes('処理中 | [#10405]') && !linkedPr.includes('送信前'));
for (const extra of [{ beforePush: undefined }, { beforePush: 'd'.repeat(40) }, { sha: info.sha }, { pr: undefined }, { isAncestor: () => false }, {
  pr: {
    ...prior,
    auto_merge: {}
  }
}]) reject(base, { ...pending, ...extra });
reject(tookPr, { ...pending, op: 'link' });
reject(linkedPr, {
  ...pending,
  op: 'done',
  pr: { ...merged, head: prior.head }
});
console.log('未送信の手元の版とPRを区別。連続する変更だけを登録し、送信後の照合は同じ先端に限定。停止', guards, '通り');

// 更新と保留の指示を省略しても勝手に補わない。
const sample = ['take', 'a', '担当a', '先頭の確認'];
assert.equal(parse(sample).write, false);
assert.equal(parse([...sample, '--write']).write, true);
assert.equal(parse([...sample, '--pr', '10405', '--before-push', head.sha]).beforePush, head.sha);
const holding = ['hold', ...sample.slice(1)];
assert.equal(parse([...holding, '--stopped']).stopped, true);
for (const args of [
  holding, [...sample, '--stopped'],
  [...sample, '--write', '--write'],
  [...sample, '--pr', '0'],
  [...sample, '--pr', '2', '--pr', '3'],
  [...sample, '--before-push', '-1'],
  [...sample, '--before-push'],
  [...sample.slice(0, 3), '--write'],
  ['remove', ...sample.slice(1)],
  [...sample, '--force']
]) assert.throws(() => parse(args));
console.log('書き込みは明示した時だけ。保留・PR指定・未知の引数・記録漏れを含め14通り確認');

// もう待っていない行を外す(merge-sweep.js)。GitHub の代わりに、枝の含む・含まないを表で渡す。
const { sweep, reader, run } = require('./merge-sweep');
{
  const S = c => c.repeat(40), slug = info.slug;
  const line = (id, sha, state, number, note = '記録') => `| ${id} | 担当 | work/${id} | ${sha} | 2026-12-20 00:02 | 2026-12-20 00:03 | ${state} | ${number ? `[#${number}](https://github.com/${slug}/pull/${number})` : '未作成'} | ${note} |\n`;
  const P = (number, ref, sha, state, merged_at = null) => ({ number, state, merged_at, head: { ref, sha, repo }, base: { ref: 'main', repo } });
  // contains: 'a...b' の組は a が b を含む
  const fake = (pulls, contains, broken = false) => p => {
    if (broken) throw Error('GitHub が読めない');
    let m;
    if ((m = /compare\/(\w+)\.\.\.(\w+)\?/.exec(p))) return { ahead_by: contains.includes(`${m[1]}...${m[2]}`) ? 0 : 1 };
    if ((m = /pulls\/(\d+)$/.exec(p))) { const x = pulls.find(a => a.number === Number(m[1])); if (!x) throw Error('無い PR'); return x; }
    if ((m = /pulls\?state=all.*head=(.*)$/.exec(p))) return pulls.filter(a => decodeURIComponent(m[1]) === 'aknkakykhk-maker:' + a.head.ref);
    if (/pulls\?state=open/.test(p)) return pulls.filter(a => a.state === 'open');
    throw Error('読み取り先が不正 ' + p);
  };
  const states = t => Object.fromEntries(t.split('\n').filter(l => l.startsWith('| ')).slice(2).map(l => l.split(' | ')).map(c => [c[0].slice(2), c[6]]));
  const go = (t, pulls, contains, broken) => sweep(t, reader(fake(pulls, contains, broken), slug), now);
  const bundle = P(50, 'claude/merge-batch-1', S('9'), 'open');
  const pulls = [bundle, P(1, 'work/closed', S('1'), 'closed'), P(2, 'work/merged', S('2'), 'closed', '2026-12-20T10:00:00Z'), P(3, 'work/live', S('3'), 'open'),
    P(6, 'work/later', S('6'), 'closed', '2026-12-20T10:00:00Z'), P(8, 'work/byref', S('8'), 'closed')];
  const table = header + line('closed', S('1'), '準備済み', 1) + line('merged', S('2'), '処理中', 2) + line('inmain', S('4'), '準備済み') + line('inbundle', S('5'), '準備済み')
    + line('later', S('7'), '準備済み', 6) + line('byref', S('8'), '準備済み') + line('hand', S('5'), '保留') + line('live', S('3'), '準備済み', 3);
  const contains = [`main...${S('4')}`, `${S('9')}...${S('5')}`], r = go(table, pulls, contains);
  assert.deepEqual(states(r.text), { closed: '保留', merged: 'マージ済み', inmain: 'マージ済み', inbundle: '保留', later: '準備済み', byref: '保留', hand: '保留', live: '準備済み' });
  assert(r.text.includes('2026-12-20 19:00 | マージ済み | [#2]') && r.text.includes('00:03 | マージ済み | 未作成'), 'マージの時刻は GitHub の物。分からなければ元のまま');
  assert(r.text.includes(line('live', S('3'), '準備済み', 3)) && r.text.includes(line('hand', S('5'), '保留')), '動かさない行は1字も変えない');
  assert.equal(go(r.text, pulls, contains).moved.length, 0, '2回通しても増えない');
  // 列をふさいでいた行が外れ、後ろの人が取れる
  const blocked = header + line('closed', S('1'), '準備済み', 1) + row('a');
  assert.throws(() => apply(blocked));
  assert(apply(go(blocked, pulls, []).text).includes('担当a | work/a'));
  // 束のその後
  const inB = go(header + line('inbundle', S('5'), '準備済み'), pulls, contains).text;
  assert.equal(states(go(inB, [{ ...bundle, state: 'closed' }], []).text).inbundle, '準備済み', '束が入らずに閉じたら列に戻す');
  assert.equal(states(go(inB, [{ ...bundle, state: 'closed', merged_at: '2026-12-20T10:00:00Z' }], [`main...${S('5')}`]).text).inbundle, 'マージ済み');
  // 送っている途中の行・読めない時は動かさない
  assert.equal(go(header + line('busy', S('5'), '処理中'), pulls, [...contains, `main...${S('5')}`]).moved.length, 0);
  assert.equal(go(table, pulls, contains, true).moved.length, 0);
  // 開き直した PR があれば、前に閉じた物では外さない
  assert.equal(go(header + line('byref', S('8'), '準備済み'), [P(8, 'work/byref', S('8'), 'closed'), P(9, 'work/byref', S('8'), 'open')], []).moved.length, 0);
  // 書き込み: 見るだけの時は書かない。ぶつかったら読み直す
  let puts = 0;
  const store = { get: () => ({ sha: 'x', text: table }), put: () => { if (++puts === 1) throw Error('先にほかの人が更新しました'); } };
  const opt = { store, gh: fake(pulls, contains), slug, log: () => {}, now: () => now };
  run({ ...opt, write: false }); assert.equal(puts, 0);
  run({ ...opt, write: true }); assert.equal(puts, 2);
  console.log('閉じた・main に入った・束に入った行だけを外し、束が閉じたら戻す。途中の行・読めない時・開き直した PR は動かさない');
}
