// 互いに関係しない「準備済み」の PR を、最新の main に順に重ねて1本にまとめ、CI を1回で済ませる(マージ係が使う)。
//   node tools/team/merge-batch.js                 … 順番表の「準備済み」から、まとめてよい組を出す(読むだけ)
//   node tools/team/merge-batch.js --pr 101,102    … 順番表の代わりに PR を名指しする(読むだけ)
//   node tools/team/merge-batch.js --make          … まとめの枝を送り、PR を作る。マージはしない
//
// 【まとめる条件】1つでも外れた PR は今までどおり1本ずつ入れる
//   ・表の先端と PR の先端が同じで、その先端の必須6件が全部 success
//   ・保存データ・ランキング・SQL・公開・CI の設定・組み立ての道具に触れていない(本番の公開元と保存を守る物は1本ずつ)
//   ・組の中で同じファイルを触っていない(更新履歴・台帳・追跡表も同じファイルに数える)
//   ・最新の main に順に重ねて、1か所もぶつからない(自動で解かない)
// 【安全】重ねた全体に対して、いつもの CI が全部回る。まとめた PR が赤なら入れずに閉じ、元の PR を1本ずつ入れる。
// 【入れ方】squash ではなく merge で入れる。元の PR の先端がそのまま main に含まれるので、GitHub が元の PR も「マージ済み」にする。
// 作業中のファイルには触らない(git の中だけで重ねる)。
'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { inspect, source } = require('./merge-queue');
const ROOT = path.resolve(__dirname, '../..');
const SLUG = 'aknkakykhk-maker/monhero';
const CHECKS = ['build', 'wide-checks', ...[1, 2, 3, 4].map(n => `wide-checks-shard (${n})`)];
const MAX = 5;
// 1本ずつ入れる物
const ALONE = [
  [/^\.github\//, 'CI・公開の設定'],
  [/^tools\/(build|site-|game-chunks|stamp-|harness|package)/, '組み立ての道具'],
  [/^tools\/team\/ship/, '公開の道具'],
  [/^(supabase\/|docs\/sql\/)/, 'サーバ・SQL'],
  [/^monster-hero\/(src\/parts\/25-storage\.jsx|data\/mhsave-backup\.js)$/, '保存の土台'],
];
const alone = files => { for (const [re, why] of ALONE) { const f = files.find(x => re.test(x)); if (f) return `${why}(${f})`; } return ''; };

// 順番表の順に、組に入れられる物を選ぶ。items: { number, files, ok, why } / tryMerge(選んだ番号の並び) が重ねられるかを返す
function choose(items, tryMerge, max = MAX) {
  const picked = [], left = [], used = new Map();
  for (const it of items) {
    let why = it.ok ? alone(it.files) && `1本ずつ入れる: ${alone(it.files)}` : it.why;
    if (!why && !it.files.length) why = 'main との差が無い(取下げを確認)';
    if (!why && picked.length >= max) why = `1回に${max}本まで`;
    if (!why) { const f = it.files.find(x => used.has(x)); if (f) why = `#${used.get(f)} と同じファイルを触る: ${f}`; }
    if (!why && !tryMerge([...picked.map(p => p.number), it.number])) why = '最新の main か、先に選んだ PR とぶつかる';
    if (why) { left.push({ number: it.number, why }); continue; }
    picked.push(it);
    for (const f of it.files) used.set(f, it.number);
  }
  return { picked, left };
}

const git = (args, opts) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20, stdio: ['pipe', 'pipe', 'pipe'], ...opts }).trim();
// 順に重ねたコミットを作る。ぶつかったら null。枝も作業中のファイルも動かさない
function stack(base, heads, run = git) {
  let at = base;
  for (const { sha, title } of heads) {
    let tree;
    try { tree = run(['merge-tree', '--write-tree', at, sha]).split('\n')[0]; } catch (e) { if (e.status === 1 && /^[0-9a-f]{40}/.test(String(e.stdout))) return null; throw e; } // ぶつかったときも木の番号は出る。出なければ別の失敗
    at = run(['commit-tree', tree, '-p', at, '-p', sha, '-m', title]);
  }
  return at;
}

const gh = (p, ...args) => JSON.parse(execFileSync('gh', ['api', p, ...args], { encoding: 'utf8', maxBuffer: 64 << 20 }));
function load(number, listed) {
  const p = gh(`repos/${SLUG}/pulls/${number}`);
  const sha = p.head.sha;
  const it = { number, sha, title: p.title, ref: p.head.ref, files: [], ok: false, why: '' };
  if (p.state !== 'open') return { ...it, why: '開いていない' };
  if (p.head.repo?.full_name !== SLUG || p.base.ref !== 'main') return { ...it, why: 'この場所の main 向けの PR ではない' };
  if (p.draft) return { ...it, why: '下書き' };
  if (listed && listed !== sha) return { ...it, why: '順番表の先端と違う' };
  const runs = gh(`repos/${SLUG}/commits/${sha}/check-runs?per_page=100&filter=latest`).check_runs;
  const bad = CHECKS.filter(name => { const r = runs.filter(x => x.name === name); return r.length !== 1 || r[0].conclusion !== 'success'; });
  if (bad.length) return { ...it, why: `CI が全部成功していない: ${bad.join('・')}` };
  git(['fetch', '-q', 'origin', sha]);
  const base = git(['merge-base', 'origin/main', sha]);
  return { ...it, ok: true, files: git(['diff', '--name-only', '--no-renames', '-z', base, sha]).split('\0').filter(Boolean) };
}

function body(picked, left) {
  return ['互いに関係しない準備済みの PR を、最新の main に順に重ねて1本にまとめました(`tools/team/merge-batch.js`)。', '',
    '## 入れる PR', '', ...picked.map(p => `- #${p.number} ${p.title}(先端 ${p.sha.slice(0, 8)}・${p.files.length}ファイル)`), '',
    '## 確かめたこと', '', '- 元の PR はどれも必須の6件が成功済み', '- 触るファイルは重ならず、最新の main にぶつからずに重なった', '- 保存データ・SQL・公開・CI の設定・組み立ての道具には触れていない', '',
    '## 入れ方', '', '- **この PR の CI が全部成功してから、merge(squash ではなく)で入れる。** 元の PR も自動でマージ済みになる', '- 赤になったら入れずに閉じ、元の PR を1本ずつ入れる', '',
    ...(left.length ? ['## 今回まとめなかった PR', '', ...left.map(l => `- #${l.number} ${l.why}`), ''] : [])].join('\n');
}

function main(argv) {
  const make = argv.includes('--make'), i = argv.indexOf('--pr');
  git(['fetch', '-q', 'origin', 'main']);
  const main = git(['rev-parse', 'origin/main']);
  let want;
  if (i >= 0) want = String(argv[i + 1] || '').split(',').map(n => ({ number: Number(n) }));
  else {
    const q = inspect(Buffer.from(gh(`repos/${SLUG}/${source}`).content, 'base64').toString('utf8'), Date.now());
    if (q.active) console.log(`処理中の PR があります(${q.active.pr})。終わってから作ってください`);
    if (q.active && make) return 1;
    want = q.waiting.map(r => ({ number: Number((/#(\d+)/.exec(r.pr) || [])[1]), sha: r.sha })).filter(r => r.number);
  }
  if (!want.length || want.some(w => !Number.isSafeInteger(w.number) || w.number <= 0)) { console.log('準備済みの PR がありません'); return 0; }
  const items = want.map(w => load(w.number, w.sha));
  const by = new Map(items.map(it => [it.number, it]));
  const heads = numbers => numbers.map(n => ({ sha: by.get(n).sha, title: `まとめ: #${n} ${by.get(n).title}` }));
  const { picked, left } = choose(items, numbers => !!stack(main, heads(numbers)));
  console.log(`まとめられる PR ${picked.length} 本: ${picked.map(p => '#' + p.number).join(' ') || 'なし'}`);
  for (const l of left) console.log(`  1本ずつ #${l.number}: ${l.why}`);
  if (picked.length < 2) { console.log('2本に満たないので、今までどおり1本ずつ入れてください'); return 0; }
  if (!make) { console.log('作るなら --make'); return 0; }
  const tip = stack(main, heads(picked.map(p => p.number)));
  const ref = 'claude/batch-' + new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16).replace(/\D/g, '');
  git(['push', '-q', 'origin', `${tip}:refs/heads/${ref}`]);
  const pr = gh(`repos/${SLUG}/pulls`, '-f', `title=まとめ: ${picked.map(p => '#' + p.number).join('・')}`, '-f', `head=${ref}`, '-f', 'base=main', '-f', `body=${body(picked, left)}`);
  console.log(`まとめの PR #${pr.number}(先端 ${tip})\nCI が全部成功したら: gh api -X PUT repos/${SLUG}/pulls/${pr.number}/merge -f merge_method=merge -f sha=${tip}`);
  return 0;
}
module.exports = { choose, stack, alone, body };
if (require.main === module) { try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error('止めました:', String(e.stderr || e.message).trim()); process.exitCode = 1; } }
