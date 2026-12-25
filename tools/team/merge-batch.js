// 互いに関係しない「準備済み」の PR を、最新の main に順に重ねて1本にまとめ、CI を1回で済ませる(マージ係が使う)。
//   node tools/team/merge-batch.js                 … 順番表の「準備済み」から、まとめてよい組を出す(読むだけ)
//   node tools/team/merge-batch.js --pr 101,102    … 順番表の代わりに PR を名指しする(読むだけ)
//   node tools/team/merge-batch.js --make          … まとめの枝を送り、PR を作る。マージはしない
//   node tools/team/merge-batch.js --why 201 … 赤くなったまとめの PR で、落ちた検査ごとに関わりそうな元の PR を出す(読むだけ)
//   node tools/team/merge-batch.js --make --without 102 … その1本を抜いて作り直す。どれを抜くかは人が決める
//
// 【まとめる条件】1つでも外れた PR は今までどおり1本ずつ入れる
//   ・表の先端と PR の先端が同じで、その先端の必須6件が全部 success
//   ・保存データ・ランキング・SQL・公開・CI の設定・組み立ての道具に触れていない(本番の公開元と保存を守る物は1本ずつ)
//   ・組の中で同じファイルを触っていない(更新履歴・台帳・追跡表も同じファイルに数える)
//   ・最新の main に順に重ねて、1か所もぶつからない(自動で解かない)
// 【安全】重ねた全体に対して、いつもの CI が全部回る。まとめた PR が赤なら入れずに閉じ、原因の1本を抜いて作り直すか、元の PR を1本ずつ入れる。
// 【入れ方】squash ではなく merge で入れる。元の PR の先端がそのまま main に含まれるので、GitHub が元の PR も「マージ済み」にする。
// 作業中のファイルには触らない(git の中だけで重ねる)。
'use strict';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { prCi } = require('./pr-ci');
const { inspect, source } = require('./merge-queue');
const ciTurn = require('./ci-turn');
const ROOT = path.resolve(__dirname, '../..');
const SLUG = 'aknkakykhk-maker/monhero';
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

// 番号の並び(101,102)を読む。まちがった番号は黙って捨てずに止める
function numbers(text) {
  const list = String(text || '').split(',').map(Number);
  if (list.some(n => !Number.isSafeInteger(n) || n <= 0)) throw Error('PR の番号は 101,102 の形で書いてください');
  return list;
}
// 名指しで抜いた PR は、ほかの条件を見る前に外す(抜いた1本が、同じファイルを触る別の PR を押し出さないように)
const drop = (items, without) => items.map(it => without.includes(it.number) ? { ...it, ok: false, why: '名指しで抜いた' } : it);
// 落ちた検査ごとに、その PR だけを変えたときにも選ばれる元の PR を出す。手がかりで、原因とは決めない
//   picks: [{ number, checks: Set }]
function suspects(failed, picks) {
  const base = c => c.replace(/ --part .*/, '');
  return failed.map(command => ({ command, from: picks.filter(p => p.checks.has(base(command))).map(p => p.number) }));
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
function changed(sha) {
  git(['fetch', '-q', 'origin', sha]);
  return git(['diff', '--name-only', '--no-renames', '-z', git(['merge-base', 'origin/main', sha]), sha]).split('\0').filter(Boolean);
}
function load(number, listed) {
  const p = gh(`repos/${SLUG}/pulls/${number}`);
  const sha = p.head.sha;
  const it = { number, sha, title: p.title, ref: p.head.ref, files: [], ok: false, why: '' };
  if (p.state !== 'open') return { ...it, why: '開いていない' };
  if (p.head.repo?.full_name !== SLUG || p.base.ref !== 'main') return { ...it, why: 'この場所の main 向けの PR ではない' };
  if (p.draft) return { ...it, why: '下書き' };
  if (listed && listed !== sha) return { ...it, why: '順番表の先端と違う' };
  const bad = prCi(gh, SLUG, sha);
  if (bad) return { ...it, why: bad };
  return { ...it, ok: true, files: changed(sha) };
}

function body(picked, left) {
  return ['互いに関係しない準備済みの PR を、最新の main に順に重ねて1本にまとめました(`tools/team/merge-batch.js`)。', '',
    '## 入れる PR', '', ...picked.map(p => `- #${p.number} ${p.title}(先端 ${p.sha.slice(0, 8)}・${p.files.length}ファイル)`), '',
    '## 確かめたこと', '', '- 元の PR はどれも必須の6件が成功済み', '- 触るファイルは重ならず、最新の main にぶつからずに重なった', '- 保存データ・SQL・公開・CI の設定・組み立ての道具には触れていない', '',
    '## 入れ方', '', '- **この PR の CI が全部成功してから、merge(squash ではなく)で入れる。** 元の PR も自動でマージ済みになる', '- 赤になったら入れずに閉じる。`node tools/team/merge-batch.js --why <この PR>` で関わりそうな1本を見て、抜いて作り直すか、元の PR を1本ずつ入れる', '',
    ...(left.length ? ['## 今回まとめなかった PR', '', ...left.map(l => `- #${l.number} ${l.why}`), ''] : [])].join('\n');
}

function why(number) {
  const rc = require('../run-checks'), { buildDepIndex } = require('../run-checks-deps');
  const pr = gh(`repos/${SLUG}/pulls/${number}`), from = [...new Set([...String(pr.body).split('## 今回まとめなかった PR')[0].matchAll(/^- #(\d+) /gm)].map(m => Number(m[1])))];
  if (!from.length) throw Error('この道具で作ったまとめの PR ではありません');
  const run = (gh(`repos/${SLUG}/actions/workflows/compiled-check.yml/runs?event=pull_request&head_sha=${pr.head.sha}&per_page=1`).workflow_runs || [])[0];
  if (!run || run.status !== 'completed') { console.log('この先端の CI はまだ終わっていません'); return 1; }
  const red = gh(`repos/${SLUG}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`).jobs.filter(j => j.conclusion === 'failure').map(j => j.name);
  console.log(`赤い仕事: ${red.join('・') || 'なし'}`);
  const art = gh(`repos/${SLUG}/actions/runs/${run.id}/artifacts?name=wide-checks`).artifacts.filter(a => !a.expired).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0]; // 回し直すと同じ名前が2つ以上残る。番号は時刻の順ではない
  if (!art) { console.log('検査の結果の控えがありません。赤い仕事の記録を見てください'); return 1; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-why-'));
  let results;
  try {
    const zip = path.join(dir, 'a.zip');
    fs.writeFileSync(zip, execFileSync('gh', ['api', `repos/${SLUG}/actions/artifacts/${art.id}/zip`], { maxBuffer: 1 << 28 }));
    results = JSON.parse(execFileSync('unzip', ['-p', zip, 'wide-checks.json'], { maxBuffer: 1 << 28 })).results || [];
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const failed = results.filter(r => ['NG', 'TIMEOUT', 'MISSING'].includes(r.status) && !r.knownFail && !r.mainFail).map(r => r.command);
  const areas = rc.discoverAreas(), all = [...new Set([...areas].filter(([n]) => !['required', 'ci'].includes(n)).flatMap(([, l]) => l))], idx = buildDepIndex(all);
  git(['fetch', '-q', 'origin', 'main']);
  const picks = from.map(n => ({ number: n, checks: new Set(rc.planForChanges(changed(gh(`repos/${SLUG}/pulls/${n}`).head.sha), areas, false, 60, idx, null).picked) }));
  for (const s of suspects(failed, picks)) console.log(`  ${s.command}: ${s.from.map(n => '#' + n).join(' ') || '元の PR だけでは選ばれない(重ねて初めて出たか、いつも回す検査)'}`);
  if (!failed.length) console.log('落ちた検査の控えはありません。赤い仕事の記録を見てください');
  console.log(`候補は手がかりです。記録を読んで原因の1本を決めたら: node tools/team/merge-batch.js --pr ${from.join(',')} --without <番号> --make`);
  return 0;
}

function main(argv) {
  const at = name => { const k = argv.indexOf(name); return k < 0 ? null : numbers(argv[k + 1]); };
  if (argv.includes('--why')) return why(at('--why')[0]);
  const without = at('--without') || [];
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
  const lost = without.filter(n => !want.some(w => w.number === n));
  if (lost.length) throw Error(`抜く PR が並びにありません: ${lost.map(n => '#' + n).join(' ')}`);
  const items = drop(want.map(w => load(w.number, w.sha)), without);
  const by = new Map(items.map(it => [it.number, it]));
  const heads = numbers => numbers.map(n => ({ sha: by.get(n).sha, title: `まとめ: #${n} ${by.get(n).title}` }));
  const { picked, left } = choose(items, numbers => !!stack(main, heads(numbers)));
  console.log(`まとめられる PR ${picked.length} 本: ${picked.map(p => '#' + p.number).join(' ') || 'なし'}`);
  for (const l of left) console.log(`  1本ずつ #${l.number}: ${l.why}`);
  if (picked.length < 2) { console.log('2本に満たないので、今までどおり1本ずつ入れてください'); return 0; }
  if (!make) { console.log('作るなら --make'); return 0; }
  const tip = stack(main, heads(picked.map(p => p.number)));
  const ref = 'claude/batch-' + new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16).replace(/\D/g, '');
  // まとめの PR は、急ぎの次に先に並ぶ
  const me = { ref, sha: tip, kind: 'まとめ' };
  ciTurn.wait(me);
  let pr;
  try {
    git(['push', '-q', 'origin', `${tip}:refs/heads/${ref}`]);
    pr = gh(`repos/${SLUG}/pulls`, '-f', `title=まとめ: ${picked.map(p => '#' + p.number).join('・')}`, '-f', `head=${ref}`, '-f', 'base=main', '-f', `body=${body(picked, left)}`);
  } catch (e) { ciTurn.release(me); throw e; }
  console.log(`まとめの PR #${pr.number}(先端 ${tip})\nCI が全部成功したら: gh api -X PUT repos/${SLUG}/pulls/${pr.number}/merge -f merge_method=merge -f sha=${tip}`);
  return 0;
}
module.exports = { choose, stack, alone, body, drop, numbers, suspects };
if (require.main === module) { try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error('止めました:', String(e.stderr || e.message).trim()); process.exitCode = 1; } }
