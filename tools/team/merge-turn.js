// 順番表の本人の1行だけを更新する。PRの送信・マージや検査はしない。
// ready・take・resume は書く前に、もう待っていない行(閉じた・main に入った・束に入った)を自動で外す(merge-sweep.js)。
// node tools/team/merge-turn.js <ready|take|refresh|link|hold|resume|done> <依頼ID> <担当> <記録> [--pr 番号] [--before-push PRの先端SHA] [--stopped] [--write]
'use strict';
const { execFileSync } = require('node:child_process');
const { inspect } = require('./merge-queue');
const branch = 'chappy/beat-quest-handoff';
const file = 'docs/progress/beat-quest-handoff/queue/merge.md';
const requireThat = (ok, why) => { if (!ok) throw Error(why); };

function transition(text, info, now = Date.now()) {
  const { op, id, owner, ref, sha, note, pr, stopped, isAncestor, beforePush } = info;
  const next = { ready: '準備済み', take: '処理中', refresh: '処理中', link: '処理中', hold: '保留', resume: '準備済み', done: 'マージ済み' };
  requireThat(Object.hasOwn(next, op), '操作を指定してください');
  requireThat([id, owner, ref, note].every(x => typeof x === 'string' && x && x === x.trim() && !/[|\r\n\0]/.test(x)), '依頼ID・担当・枝・記録を1行で指定してください');
  requireThat(/^[a-f0-9]{40}$/.test(sha) && ![branch, 'main', 'HEAD'].includes(ref), '作業枝で実行してください');
  const q = inspect(text, now);
  const lines = text.split('\n');
  // 見回りは読める行だけで表示できるが、書き込み時に字下げや列ずれで別の行を見落としてはいけない。
  const rows = lines.filter(l => l.trimStart().startsWith('|'));
  requireThat(rows.every(l => l.startsWith('| ') && l.endsWith(' |') && l.split(' | ').length === 9),
    '順番表の行の形を確認してください');
  const found = lines.filter(s => s.startsWith('| ' + id + ' | '));
  const add = op === 'ready' && found.length === 0;
  requireThat(add || found.length === 1, '本人の依頼が1行に決まりません');
  const stamp = new Date(now + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
  const row = add ? ['| ' + id, owner, ref, sha, stamp, stamp, '準備済み', '未作成', ''] : found[0].split(' | ');
  requireThat(row.length === 9 && row[1] === owner && row[2] === ref, '担当・枝・行の形が一致しません');
  requireThat(/^[a-f0-9]{40}$/.test(row[3]), '順番表の先端が不正です');
  const others = rows.filter(l => l !== found[0]).map(l => l.split(' | '));
  requireThat(!others.some(a => a[2] === ref || (pr && /^\[?#(\d+)\b/.exec(a[7])?.[1] === String(pr.number))), '作業枝またはPRの重複です');
  const same = row[3] === sha;
  requireThat(same || (['ready', 'refresh', 'link', 'resume', 'hold'].includes(op) && isAncestor(row[3], sha)), '順番表と手元の先端が違います');
  if (op === 'ready') requireThat(row[6] === '準備済み', '登録・更新は準備済みのときだけです');
  else if (op === 'take') requireThat(!q.active && q.waiting[0]?.id === id, '処理中の担当がいるか、自分の行が先頭ではありません');
  else if (op === 'resume') requireThat(row[6] === '保留', '保留中の行だけを末尾に戻せます');
  else if (op === 'hold') requireThat(stopped && ['処理中', '準備済み'].includes(row[6]), '送信を停止して --stopped を指定してください');
  else requireThat(q.active?.id === id, '本人が処理中ではありません');
  const listed = /^\[#(\d+)\]\(/.exec(row[7])?.[1];
  requireThat(listed || row[7] === '未作成', '表のPR番号が読めません');
  // 既存PRの更新を手元だけで準備できる。前のPRが同じ作業枝の祖先の時だけ明示して記録する。
  // 送信後の記録とマージ済みの確認は必ず同じ先端で行う。
  if (beforePush != null) requireThat(['ready', 'take', 'refresh', 'hold', 'resume'].includes(op) &&
    /^[a-f0-9]{40}$/.test(beforePush) && beforePush !== sha && beforePush === pr?.head?.sha &&
    isAncestor(beforePush, sha), '送信前のPRの版と手元の履歴が一致しません');
  if (pr) {
    requireThat(pr.base?.ref === 'main' && pr.head?.ref === ref && pr.head?.repo?.full_name === info.slug &&
      pr.base?.repo?.full_name === info.slug && pr.head?.sha === (beforePush ?? sha) && (!listed || listed === String(pr.number)), 'PRの枝・先端・番号が不一致です');
    requireThat(pr.auto_merge === null, '自動マージが無効であることを確かめられません');
    if (op === 'done') requireThat(listed && pr.merged === true && /^[a-f0-9]{40}$/.test(pr.merge_commit_sha), 'GitHubがマージを確認できません');
    else requireThat(pr.state === 'open', '開いたPRを確認できません');
    row[7] = '[#' + pr.number + '](https://github.com/' + info.slug + '/pull/' + pr.number + ')';
  } else requireThat(!listed && !['link', 'done'].includes(op), '本人のPRを指定してください');
  row[3] = sha;
  row[5] = stamp;
  row[6] = next[op];
  row[8] = (beforePush ? '送信前。現在のPRの先端 ' + beforePush + '。' : '') + note + (op === 'done' ? ' main ' + pr.merge_commit_sha : '') + ' |';
  const line = row.join(' | ');
  const at = lines.indexOf(found[0]);
  if (add || op === 'resume') {
    if (!add) lines.splice(at, 1);
    const last = lines.findLastIndex(l => l.startsWith('| '));
    lines.splice(last + 1, 0, line);
  } else lines[at] = line;
  const result = lines.join('\n');
  const check = inspect(result, now);
  if (['take', 'refresh', 'link'].includes(op)) requireThat(check.active?.id === id, '処理中の確認ができません');
  return { line, result };
}
function applyTurn(read, put, info, now) {
  const base = 'repos/' + info.slug;
  const route = base + '/contents/' + file;
  const get = () => {
    const f = read(route + '?ref=' + encodeURIComponent(branch));
    requireThat(f?.encoding === 'base64' && f.content && /^[a-f0-9]{40}$/.test(f.sha), '正しい順番表が読めません');
    return { sha: f.sha, text: Buffer.from(f.content, 'base64').toString('utf8') };
  };
  const table = get();
  const open = read(base + '/pulls?state=open&head=' + encodeURIComponent(info.slug.split('/')[0] + ':' + info.ref));
  requireThat(Array.isArray(open) && open.length <= 1, '作業枝のPRを確定できません');
  if (info.op === 'done') requireThat(!open.length && info.number, '送信中のPRがあるか、完了したPRの番号がありません');
  else requireThat((open[0]?.number || null) === (info.number || null), '開いているPRを --pr 番号 で指定してください');
  const pr = info.number && read(base + '/pulls/' + info.number);
  if (info.number) requireThat(pr?.number === info.number, 'PR番号が違います');
  const change = transition(table.text, { ...info, pr }, now);
  if (!put) return change.line;
  const response = put(route, {
    branch, sha: table.sha, content: Buffer.from(change.result).toString('base64'),
    message: info.owner + ' 最終送信の順番 ' + info.id + ' ' + info.op
  });
  requireThat(response.content?.path === file && /^[a-f0-9]{40}$/.test(response.commit?.sha), '更新先を確認できません。表を再取得してください');
  const actual = get().text;
  requireThat(actual.split('\n').includes(change.line), '更新後に順番が変わりました。再確認してください');
  const result = inspect(actual, now);
  if (['take', 'refresh', 'link'].includes(info.op)) requireThat(result.active?.id === info.id, '処理中を確認できません');
  return change.line;
}

function parse(args) {
  const [op, id, owner, note, ...options] = args;
  requireThat([id, owner, note].every(v => v && !v.startsWith('--')) && ['ready','take','refresh','link','hold','resume','done'].includes(op), '操作・依頼ID・担当・記録が必要です。--write のない時は確認だけです。');
  let write = false, stopped = false, number, beforePush;
  while (options.length) {
    const a = options.shift();
    if (a === '--pr' && number == null && /^[1-9]\d{0,8}$/.test(options[0])) number = Number(options.shift());
    else if (a === '--before-push' && beforePush == null && /^[a-f0-9]{40}$/.test(options[0])) beforePush = options.shift();
    else if (a === '--write' && !write) write = true;
    else if (a === '--stopped' && !stopped) stopped = true;
    else throw Error('引数を確認してください');
  }
  requireThat(stopped === (op === 'hold'), '保留には送信の停止と --stopped が必要です。ほかの操作に --stopped は付けません');
  return { op, id, owner, note, write, stopped, number, beforePush };
}

function main(args) {
  // 受け取りの絵だけで main が進んだときに、通った CI の結果で入れてよいかを確かめる(--merge で通す)
  if (args[0] === 'still') return require('./merge-still').main(args.slice(1));
  if (args.includes('--help') || args.includes('-h')) {
    console.log('node tools/team/merge-turn.js 操作 依頼ID 担当 記録 [--pr 番号] [--before-push PRの先端SHA] [--stopped] [--write]');
    console.log('ready 登録・準備の更新 / take 先頭を取る / refresh 送信前に先端を更新 / link PRを記録 / hold 停止して保留 / resume 末尾で再開 / done マージ済み');
    console.log('still PR番号 [--merge] 受け取りの絵だけで main が進んだとき、通った CI の結果で入れてよいか確かめる(条件は merge-still.js)');
    console.log('sweep [--write] 閉じた・main に入った・束に入った行を列から外す(ready・take・resume の --write の前にも自動で通る)');
    console.log('--write のない時は確認だけ。PRの送信・検査・マージは行いません。');
    return;
  }
  const sweeping = args[0] === 'sweep';
  requireThat(!sweeping || args.length === 1 || (args.length === 2 && args[1] === '--write'), 'sweep に付けられるのは --write だけです');
  const { write, ...info } = sweeping ? { write: args[1] === '--write' } : parse(args);
  const cmd = (name, argv, input) => execFileSync(name, argv, {
    encoding: 'utf8', input, timeout: 30000, maxBuffer: 16 * 1024 * 1024
  }).trim();
  const git = (...argv) => cmd('git', argv);
  const slug = 'aknkakykhk-maker/monhero';
  const source = git('remote', 'get-url', 'origin').replace(/\.git$/, '');
  const prefixes = ['https://github.com/', 'git@github.com:', 'ssh://git@github.com/'];
  requireThat(prefixes.some(prefix => source === prefix + slug), '対象リポジトリの作業枝ではありません');
  // 順番表だけは git で読み書きする(GitHub の contents への書き込みが断られる環境がある)。PR は今までどおり gh で読む
  const store = require('./handoff-file').handoffFile({ url: git('remote', 'get-url', 'origin'), branch, file });
  const sweep = () => require('./merge-sweep').run({ store, slug, write, gh: path => JSON.parse(cmd('gh', ['api', path])) });
  if (sweeping) { if (!sweep().moved.length) console.log('外す行はありません'); return; }
  const ref = git('branch', '--show-current'), sha = git('rev-parse', 'HEAD');
  requireThat(ref && !git('status', '--porcelain'), '作業枝でコミットを確認してください');
  const isAncestor = (a, b) => { git('merge-base', '--is-ancestor', a, b); return true; };
  const table = path => path.startsWith('repos/' + slug + '/contents/');
  const read = path => {
    if (!table(path)) return JSON.parse(cmd('gh', ['api', path]));
    const f = store.get();
    return { encoding: 'base64', content: Buffer.from(f.text).toString('base64'), sha: f.sha };
  };
  const put = (path, payload) => ({ content: { path: file },
    commit: { sha: store.put(Buffer.from(payload.content, 'base64').toString('utf8'), payload.sha, payload.message) } });
  // 列に並ぶ・進む時だけ片づける。片づけが失敗しても、本人の操作は今までどおり確かめて進める
  if (write && ['ready', 'take', 'resume'].includes(info.op)) try { sweep(); } catch (e) { console.error('※列の片づけはできませんでした:', e.message); }
  const result = applyTurn(read, write ? put : null, { ...info, slug, ref, sha, isAncestor });
  // 同じ作業場所で送るときに担当を再入力せず照合できるよう、確認した本人の控えだけを残す。
  if (write && ['take', 'refresh', 'link'].includes(info.op)) {
    const fs = require('fs'), path = require('path');
    try {
      const dir = path.join(__dirname, '../out');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'merge-turn.json'), JSON.stringify({ id: info.id, owner: info.owner, ref, sha }));
    } catch { console.error('表は更新済みです。担当を控えられなかったため ship に --queue-owner "担当" を付けてください'); }
  }
  console.log(write ? '更新を確認しました' : '確認だけ。変更していません', result);
}
module.exports = { transition, applyTurn, parse };
if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (err) { console.error('停止', err.message); process.exitCode = 1; }
}
