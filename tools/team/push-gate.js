// 送る前の「速い検査」の門(2026-12-31 社長 r1226-704「作る」)。ci-turn push と ship が、検査の順番に並ぶ前に呼ぶ。
//
// 【なぜあるか】最近の35本では、最後まで回った検査82回のうち34回が赤で、そのうち20回は30秒未満で終わる検査の赤を含んでいた。
// 当時の版で確かめた15回のうち14回は、その検査が手元で回す一覧にもう入っていた(docs/progress/check-speed-1231/README.md)。
// 回さずに送ったか、回したあとに直して送っている。だから道具が見る。印が無ければ、止めずに自分で回す(実測: 道具だけの直しで95秒・426本)。
//
// 【通す時】① この枝の変更で前に通っている(main を取り込んだだけなら回し直さない) ② 文書と台帳だけ
//          ③ --urgent か --red-ok に理由がある ④ 道具が無い・時間切れなどで回せなかった(送れなくしない。検査は GitHub が全部回す)
// 【止める時】速い検査が本当に赤の時だけ
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { ROOT } = require('./lib');

const MARK_FILE = path.join(ROOT, 'tools/out/push-gate.json');
const LIMIT_MS = 15 * 60000;
// 検査の中身ではなく、道具が入っていないための赤。GitHub の台には全部入っている。
// 見つからないのが「./」「../」「/」で始まる所なら、このリポジトリのファイルの作り忘れ・書き間違い(本当の赤)
const OWN_FILE = /Cannot find module ['"](?:\.{0,2}\/|\.{1,2}['"])/;
const NO_TOOL = /Cannot find module|MODULE_NOT_FOUND|ModuleNotFoundError|No module named|spawn \S+ ENOENT|command not found|tailwindcss が入っていません/;

const git = (...a) => {
  const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 29, timeout: 120000 });
  if (r.status !== 0) throw Error(`git ${a[0]}: ${String(r.stderr || r.error || '').trim().slice(0, 200)}`);
  return r.stdout;
};

// この枝が足した変更だけの指紋。行の番号と、前後の版の番号は外す(main を取り込んだだけでは変わらない)。
// 絵や音は中身を文にできないので、版の番号を残す。取り込みで手で直した行があれば変わる。
// 追跡表は数えない(ship --done が、マージの直前に「完了」へ書き換える)
function ownKey(run = git, base = 'origin/main') {
  try {
    const text = run('-c', 'core.quotePath=false', 'diff', '-U0', '--no-renames', '--no-ext-diff', '--no-textconv', '--full-index', `${base}...HEAD`, '--', '.', ':(exclude)tools/team/requests.json');
    if (!text.trim()) return '';
    const files = text.split(/^(?=diff --git )/m).map(f => (/^Binary files /m.test(f)
      ? f.replace(/^index [0-9a-f]+\.\./m, 'index ..')
      : f.replace(/^index .*\n/m, '').replace(/^@@ .*$/gm, '@@')));
    return crypto.createHash('sha256').update(files.join('')).digest('hex');
  } catch { return ''; } // 分からない時は印を使わず、回す
}
const readMarks = (file = MARK_FILE) => { try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); return Array.isArray(j) ? j : []; } catch { return []; } };
function addMark(key, at = Date.now(), file = MARK_FILE) {
  if (!key) return;
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify([...readMarks(file).filter(m => m.key !== key), { key, at }].slice(-50))); } catch { /* 次に送る時にもう一度回すだけ */ }
}

// 文書と台帳だけの変更か(台の数を決める道具と同じ見分け)
function docsOnly() {
  const r = spawnSync('bash', ['tools/ci/shard-count.sh', 'origin/main'], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
  return r.status === 0 && r.stdout.trim() === '2';
}
function runQuick() {
  const file = path.join(os.tmpdir(), `push-gate-${process.pid}.json`);
  try {
    // 手元の組み立てが古いと、直した物と関係の無い赤が出る。先に最新へそろえる(最新なら十数秒。git に入れている物は変わらない)
    const b = spawnSync(process.execPath, ['tools/build.js', '--materialize'], { cwd: ROOT, encoding: 'utf8', timeout: LIMIT_MS, maxBuffer: 1 << 28 });
    if (b.status !== 0) return { why: `組み立てられない: ${String(b.stderr || b.stdout || b.error || '').trim().split('\n').at(-1).slice(0, 200)}` };
    const r = spawnSync(process.execPath, ['tools/run-checks.js', '--changed', '--quick', '--json', file], { cwd: ROOT, encoding: 'utf8', timeout: LIMIT_MS, maxBuffer: 1 << 28 });
    if (r.error && r.error.code === 'ETIMEDOUT') return { why: `${LIMIT_MS / 60000}分で終わらなかった` };
    try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { why: String(r.stderr || r.stdout || r.error || '結果が無い').trim().split('\n').slice(-3).join(' / ').slice(0, 300) }; }
  } finally { try { fs.unlinkSync(file); } catch { /* 無い */ } }
}

// 赤を「本当の赤」と「道具が無い」に分ける。元から落ちる印が付いた物は数えない
function sortReds(results) {
  const red = results.filter(r => !['OK', 'SKIP'].includes(r.status) && !r.knownFail);
  const noTool = red.filter(r => r.status === 'MISSING' || (NO_TOOL.test(String(r.output || '')) && !OWN_FILE.test(String(r.output || ''))));
  return { real: red.filter(r => !noTool.includes(r)), noTool };
}
const lineOf = r => String((r.failLines || [])[0] || String(r.output || '').trim().split('\n').at(-1) || '').trim().slice(0, 160);

const io = () => ({ log: s => console.log(s), key: ownKey, marks: readMarks, mark: addMark, docsOnly, quick: runQuick });
// 返す物: { stop: '止める文' } か { how: '何をしたか', wide: 小分けした後の本数(分かった時だけ) }
function quickGate({ urgent, redOk } = {}, x = io()) {
  const say = s => x.log(`送る前の速い検査: ${s}`);
  if (urgent || redOk) { const how = `省いた(${urgent ? '急ぎ' : '赤を承知'}: ${urgent || redOk})`; say(how); return { how }; }
  try {
    if (x.docsOnly()) { say('文書と台帳だけなので要りません'); return { how: '文書だけ' }; }
    const key = x.key();
    if (key && x.marks().some(m => m.key === key)) { say('この変更で通っています(取り込んだだけなら回し直しません)'); return { how: '通っている' }; }
    say('印が無いので、いま回します(1〜5分。前に通った物は回しません)');
    const r = x.quick();
    if (!Array.isArray(r.results) || !r.results.length) { say(`回せませんでした(${r.why || '結果が無い'})。確かめずに送ります。検査は GitHub が全部回します`); return { how: '回せなかった' }; }
    const { real, noTool } = sortReds(r.results);
    if (real.length) return { stop: [
      `速い検査が ${real.length} 本赤です。このまま送ると、GitHub でも約20分後に赤になります。送っていません。`,
      ...real.slice(0, 10).map(b => `  ${b.command} — ${lineOf(b)}`), ...(real.length > 10 ? [`  ほか ${real.length - 10} 本`] : []),
      '→ 直してコミットし、同じ命令をもう一度(通った物は回し直しません)。',
      '  main でも赤・急ぎなど、このまま送る理由がある時は  --red-ok "<理由>"  (列の先頭に並ぶなら --urgent "<理由>")'].join('\n') };
    const wide = Number.isInteger(r.wide) ? { wide: r.wide } : {};
    if (noTool.length) { say(`${r.results.length - noTool.length} 本が通りました。${noTool.length} 本は、ここに道具が無くて回せません(${noTool.slice(0, 3).map(b => b.command).join('・')})。GitHub が回します`); return { how: '一部回せなかった', ...wide }; }
    x.mark(key); say(`${r.results.length} 本が通りました`);
    return { how: '通った', ...wide };
  } catch (e) { say(`確かめる道具が動きません(${String(e.message).slice(0, 160)})。確かめずに送ります`); return { how: '回せなかった' }; }
}
module.exports = { quickGate, ownKey, sortReds, readMarks, addMark };
