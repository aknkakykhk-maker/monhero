// トークン節約の仕組みの道具(モデルの表・会話の区切りのフック・依頼文・台帳の絞り込み・手引き)が、決めたとおりに動くかを確かめる。
//
//   node tools/team/team-tools-check.js
//
// 【なぜあるか】(2026-11-11 社長「トークンを無駄に使わない仕組み」「開発品質は落としたくない」)
// 仕組みは「人が覚えておく決まり」をやめて道具に任せた。道具が黙って違う答えを出すと、だれも気づかない
// (高いモデルで小さな直しを回す・壊すと戻せない所を安いモデルに回す・長い会話に知らせが出ない)。
//   ① モデルの表: 小さな直し → sonnet / 設計・原因不明 → opus / 見張り → haiku / 2回直しても直らない・最終確認 → fable
//   ② 保存データ・ランキング・SQL の語がある仕事は、ほかの語が何でも opus 以上
//   ③ 会話の区切りのフック: 目安の前は黙る・超えたら1行・毎回は出さない・壊れた入力でも止めない
//   ④ 新しい会話の依頼文: 部の手引き・decisions・gate・報告先が入り、台帳の全文を読ませない。短い(5.5KB 未満。うち追跡表の完了でない頼みが6行まで・2026-11-14)
//   ⑤ 台帳の絞り込み: どの部も 30KB 未満(台帳そのものは 300KB 超)・「進め方」が全部入る
//   ⑥ 部の手引き: どの部も 1枚 5KB 未満
//   ⑦ 新しい会話の立ち上がりで読む量が、どの部も 40KB 未満
//   ⑨ 公開(ship)・見回り(patrol)・台帳(record)の道具と「待って終えない」フック(no-idle-wait.js): 止める物だけ止め、動いている物は止めない
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const checkChild = require('./check-child');
const { ROOT, loadDepts, loadRouting } = require('./lib');
const { pick } = require('./model-pick');
const { build } = require('./newsession');
const { collect } = require('./decisions');
const hook = require('../hooks/session-length-nudge.js');

const problems = [];
const ok = (cond, msg) => { if (!cond) problems.push(msg); };
const model = (text, o) => pick(text, o).kind.model;

// ①
const CASES = [
  ['更新履歴の固定の札の題を変える', 'claude-sonnet-5-6'],
  ['技名をもっと太く・札が左寄せに見える', 'claude-sonnet-5-6'],
  ['iPhone で助手が縦に伸びるのを直して', 'claude-sonnet-5-6'],
  ['助手ライフ新UI STEP5 を段取りどおりに実装して', 'claude-opus-5-6'], // 2026-11-19 社長「軽微なもの以外は opus」
  ['毎晩の判定の異変の報告を読んで一覧にする', 'claude-haiku-5-5'],
  ['オート∞で1時間に95MB増える件の原因を突き止める', 'claude-opus-5-6'],
  ['新しい遊び方の設計の案を出す', 'claude-opus-5-6'],
  ['新機能の公開前の最終確認', 'claude-opus-5-6'],
  // 迷ったら上(当たる語が無い=分からない仕事は、安いモデルに回さない)
  ['なんでもない頼み', 'claude-opus-5-6'],
  ['文言を直しつつ原因を調べる', 'claude-opus-5-6'],
  // 道具を作る・強化するのは最新モデル(1回)、できた道具を回してまとめるのは安いモデル(2026-11-11 社長)
  ['譜面の全曲点検の道具を作る', 'claude-opus-5-6'],
  ['rhythm-chart-review.js を回して全曲点検の結果をまとめる', 'claude-sonnet-5-6'],
  ['全譜面の MISS になる所を洗い出してまとめる', 'claude-sonnet-5-6'],
];
for (const [text, want] of CASES) { const got = model(text); ok(got === want, `① 「${text}」は ${want} のはずが ${got}`); }
ok(model('モンスターノーツのかくつきを直す', { failed: 2 }) === 'claude-opus-5-6', '① 2回直して直らない不具合も claude-opus-5-6(Fable は社長の許可なしに使わない・2026-11-24)');
ok(loadRouting()['種類'].every(k => !/fable/.test(k.model)), '① 表に claude-fable-5-2 が無い(社長の許可なしに使わない・2026-11-24)');
ok(model('モンスターノーツのかくつきを直す', { failed: 1 }) !== 'claude-fable-5-2', '① 1回目の直しでは claude-fable-5-2 を使わない');
// ②
for (const text of ['ランキングの文言を直して', '保存データの題を変える', 'SQL を足す小さな直し', 'mh_foo の色を変える', '移行の誤字']) {
  const got = model(text);
  ok(['claude-opus-5-6', 'claude-fable-5-2'].includes(got), `② 「${text}」は壊すと戻せない所なので opus 以上のはずが ${got}`);
}
const R = loadRouting();
ok(R['種類'].every(k => /^claude-(haiku|sonnet|opus|fable)-\d/.test(k.model)), '① 表のモデルの名前の形');

// ③
const limit = R['区切り'];
const LINE = limit['文脈のトークン'], STEP = limit['くり返しのトークン'];
ok(LINE === 500000, '③ 替える目安は文脈50万トークン(2026-12-22 社長)');
ok(hook.message({ prompts: 900, tokens: LINE - 1, before: 0 }, limit) === '', '③ 目安の前は、やりとりが何回でも黙る');
// 部署には要約(/compact)を勧めない。要約は窓口の会話だけ(台帳 2026-11-11・2026-11-12 社長「ここ以外は要約しないんじゃないの？」)
for (const k of [0, 1, 2, 5, 9]) { const t = hook.message({ prompts: 3, tokens: LINE + STEP * k, before: 0 }, limit); ok(/要約\(\/compact\)は頼まない/.test(t) && !/--compact/.test(t), `③ 部署の知らせで要約を勧めない(${k}段目)`); }
{ const r = checkChild('node', [path.join(__dirname, 'handoff.js'), 'assistant-life', '--compact']); ok(r.status !== 0 && /要約は窓口だけ/.test(r.stderr), '③ handoff <部> --compact は NG で止まる(部署は要約しない)'); }
ok(/## マージしていない自分の枝/.test(require('./handoff').draft(require('./lib').findDept('hq'))), '③ 引き継ぎメモに「マージしていない自分の枝」が入る');
const over = hook.message({ prompts: 1, tokens: LINE, before: LINE - 1 }, limit);
ok(/文脈が大きい/.test(over) && /作業の途中では替えない/.test(over), '③ 目安を超えたら引き継ぎメモを知らせる・作業の途中では替えさせない');
ok(hook.message({ prompts: 2, tokens: LINE + STEP - 1, before: LINE }, limit) === '', '③ 同じ段の中では、くり返し知らせない');
ok(/文脈が大きい/.test(hook.message({ prompts: 3, tokens: LINE + STEP, before: LINE + STEP - 1 }, limit)), '③ 1段増えたらまた知らせる');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-team-'));
const tr = path.join(tmp, 't.jsonl');
const lines = [];
for (let i = 0; i < 3; i++) {
  lines.push(JSON.stringify({ type: 'user', message: { role: 'user', content: `頼み ${i}` } }));
  lines.push(JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', name: 'Bash', input: {} }], usage: { input_tokens: 2, cache_read_input_tokens: 1000 * (i + 1), cache_creation_input_tokens: 10 } } }));
  lines.push(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: 'ok' }] } }));
}
lines.push('こわれた行 {');
fs.writeFileSync(tr, lines.join('\n'));
const n = hook.count(tr);
ok(n.prompts === 3 && n.tokens === 3012 && n.before === 2012, `③ 測り方: やりとり3・文脈3012(前の頼みの時 2012)のはずが ${JSON.stringify(n)}(道具の結果は数えない)`);
for (const input of ['', 'こわれた入力', JSON.stringify({ transcript_path: '/無い/場所' }), JSON.stringify({ transcript_path: tr })]) {
  const r = checkChild('node', [path.join(__dirname, '..', 'hooks', 'session-length-nudge.js')], { input });
  ok(r.status === 0, `③ フックはどんな入力でも終了コード 0(止めない)のはずが ${r.status}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
const settings = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude', 'settings.json'), 'utf8'));
ok(JSON.stringify(settings.hooks && settings.hooks.UserPromptSubmit || '').includes('session-length-nudge.js'), '③ フックが .claude/settings.json の UserPromptSubmit に登録されていること');
ok(JSON.stringify(settings.hooks && settings.hooks.Stop || '').includes('japanese-only-check.js'), '③ 日本語のフック(Stop)が残っていること');

// ④⑤⑥
for (const d of loadDepts()) {
  const s = build(d, '表示のずれを直す', {});
  ok(s.prompt.includes(`docs/depts/${d.id}.md`) && s.prompt.includes(`node tools/ctx.js decisions ${d.id}`), `④ ${d.id}: 依頼文に手引きと decisions が入ること`);
  ok(s.prompt.includes('node tools/ctx.js gate') && /session_[0-9A-Za-z]+/.test(s.prompt) && s.prompt.includes('日本語'), `④ ${d.id}: 依頼文に gate・報告先・日本語が入ること`);
  ok(!/PRESIDENT_DECISIONS\.md を読/.test(s.prompt), `④ ${d.id}: 依頼文で台帳の全文を読ませないこと`);
  ok(Buffer.byteLength(s.prompt) < 5500, `④ ${d.id}: 依頼文は 5.5KB 未満のはずが ${Buffer.byteLength(s.prompt)}`); // 2026-12-05 r1205-046: 4KB は main で5部が超えたまま落ちていた。守ることを詰め直し、上限を追跡表の6行を入れても守れる 5.5KB に
  const c = collect(d, {});
  const bytes = Buffer.byteLength([...c.how, ...c.undated, ...c.recent].join('\n'));
  ok(bytes < 30000, `⑤ ${d.id}: 台帳の絞り込みは 30KB 未満のはずが ${bytes}(tools/team/depts.json の「語」が広すぎる)`);
  ok(c.how.length >= 5, `⑤ ${d.id}: 「進め方」が入っていること`);
  const guide = path.join(ROOT, 'docs', 'depts', `${d.id}.md`);
  if (fs.existsSync(guide)) ok(fs.statSync(guide).size < 5000, `⑥ docs/depts/${d.id}.md は 5KB 未満のはずが ${fs.statSync(guide).size}`);
}

// ⑦ 新しい会話の立ち上がりで読む量(CLAUDE.md + 部の手引き + 決めごとの絞り込み + 依頼文)が、どの部も 40KB 未満
//    (仕組みの前は CLAUDE.md 16KB + 台帳 320KB + 申し送り 4KB = 約340KB)
const claudeMd = fs.statSync(path.join(ROOT, 'CLAUDE.md')).size;
let maxBoot = 0;
for (const d of loadDepts()) {
  const c = collect(d, {});
  const boot = claudeMd + fs.statSync(path.join(ROOT, 'docs', 'depts', `${d.id}.md`)).size + Buffer.byteLength([...c.how, ...c.undated, ...c.recent].join('\n')) + Buffer.byteLength(build(d, '表示のずれを直す', {}).prompt);
  maxBoot = Math.max(maxBoot, boot);
  ok(boot < 40000, `⑦ ${d.id}: 立ち上がりで読む量は 40KB 未満のはずが ${boot}`); // 2026-12-22 r1222-008 の一新で 60KB → 40KB
}

// ⑧ 公開前の判定(gate)が、既存のキーの値に項目を足す変更を見落とさない(2026-11-13 ミハリ6: #5866 の aptUp)
{
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'team', 'review-gate.js'), 'utf8');
  const fileRe = new Function(`${src.match(/const SAVE_SHAPE_FILE_RE = [^\n]+/)[0]}; return SAVE_SHAPE_FILE_RE;`)();
  const lineRe = new Function(`${src.match(/const SAVE_SHAPE_LINE_RE = [^\n]+/)[0]}; return SAVE_SHAPE_LINE_RE;`)();
  ok(fileRe.test('monster-hero/src/parts/56-monhero-success-store.jsx') && fileRe.test('monster-hero/src/parts/56-monhero-success-r3-store.jsx'), '⑧ gate: 保存の入れ物の部品(〜-store.jsx)を見張ること');
  ok(lineRe.test("      out.aptBase = aptBaseNorm(raw.aptBase);") && lineRe.test("await storeSet(MSX_KEYS.box, next);"), '⑧ gate: 保存値を読み戻す行(raw.〜・〜Norm(・storeSet)を見張ること');
  ok(!lineRe.test("const hp = Math.round(s.hp * 0.5);") && !fileRe.test('monster-hero/src/parts/42-screen-battle.jsx'), '⑧ gate: 関係ない行・ファイルは当たらないこと');
}

// ⑨ 公開・見回り・台帳の道具と「待って終えない」フック(2026-12-05 r1205-046「止まってるとか最近多くない？」)
{
  {
    const { pending } = require('./handoff-inbox');
    const rows = pending(['requests/README.md', 'requests/r1.md', 'requests/r2.md', 'requests/r2/a.patch',
      'requests/r20.md', 'requests/r20/notes.md', 'replies/r1-claude.md', 'replies/r20.md']);
    ok(rows.length === 1 && rows[0].id === 'r2' && rows[0].patches[0] === 'requests/r2/a.patch', '⑨ 受信箱: 同じ題の返事だけで消し、差分をまとめる');
    const { isGenerated, mergeStampedHtml } = require('../merge-main');
    ok(isGenerated('monster-hero/game/10-core.js') && !isGenerated('monster-hero/src/parts/10-core.jsx') &&
      !isGenerated('monster-hero/game/note.js') && !isGenerated('monster-hero/index.html'), '⑨ 生成物: 本体の切れ端と編集元を区別');
    const merge = (a, b) => mergeStampedHtml('CSS\n<<<<<<< HEAD\n' + a + '\n=======\n' + b + '\n>>>>>>> main\n後\n');
    const line = 'var GAME_CHUNKS = [["game/10-core.js","aaaaaaaaaaaa",123]];';
    const other = line.replace('aaaaaaaaaaaa', 'bbbbbbbbbbbb');
    ok(merge(line, other) === 'CSS\n' + line + '\n後\n' && merge(line, other + ' run();') === null, '⑨ 生成する一覧だけを取り、隣の処理は消さない');
    const tag = '<script src="data/help.js?v=aaaaaaaaaaaa">';
    const next = tag.replace('aaaaaaaaaaaa', 'bbbbbbbbbbbb');
    ok(merge(tag, next) && merge(tag, next.replace('help', 'other')) === null && merge('a{}', 'b{}') === null, '⑨ HTML: 版だけなら通し、同じ行の参照先や CSS が違えば止める');
  }
  // 比較できない時に「変更なし」で通さない。Git の参照先だけを子プロセスに閉じて変える。
  {
    const gatePath = path.join(ROOT, 'tools', 'team', 'review-gate.js');
    const runGate = (args, env = process.env) => checkChild(process.execPath, [gatePath, '--json', ...args], { cwd: ROOT, env });
    const noBase = runGate([], { ...process.env, GIT_DIR: gatePath });
    ok(noBase.status === 1 && /git merge-base/.test(noBase.stderr) && !noBase.stdout, '⑨ gate: 分かれ目を取得できなければ止まること');
    const bad = runGate(['--base', 'refs/heads/invalid..ref']);
    ok(bad.status === 1 && /判定できません/.test(bad.stderr) && !bad.stdout, '⑨ gate: --base が読めなければ止まること');
    const head = runGate(['--base', 'HEAD']);
    ok(head.status === 0 && typeof JSON.parse(head.stdout).mergeNeed === 'boolean', '⑨ gate: --base HEAD で手元の差分を判定できること');
  }
  const ship = require('./ship');
  {
    const rejected = args => {
      try { ship.parse(args); return false; }
      catch (e) { if (e.constructor.name !== 'Stop') throw e; return true; }
    };
    for (const opt of ['--gate-ok', '--after-pr', '--done', '--body-file']) {
      ok(rejected([opt]) && rejected([opt, ' ']) && rejected([opt, '--no-merge']) &&
        rejected([opt, '1', opt, '2']), `⑨ ship: ${opt} が停止指定を食べたり、空・重複の値で通ったりしないこと`);
    }
    ok(rejected(['--no-merege']) && rejected(['--dry']) && ship.parse(['--ledger', '--dry']).flags.has('--dry') &&
      ship.parse(['題', '--no-merge']).flags.has('--no-merge'), '⑨ ship: 不明な指定や単独の --dry は進めないこと');
    // 本当のリポジトリを操作できない環境で、ctx の共通オプションで停止指定が消えないか確認する。
    const ctx = path.join(ROOT, 'tools', 'ctx.js');
    const r = checkChild(process.execPath, [ctx, 'ship', '--max', '--no-merge'],
      { cwd: ROOT, env: { ...process.env, GIT_DIR: ctx } });
    ok(r.status === 1 && /NG\(ship\).*--max/.test(r.stderr), '⑨ ctx: ship のオプションはすべて ship に渡すこと');
  }
  {
    const { treeBlobs, inbox, followUp } = require('./handoff-inbox');
    const req = 'requests/a.md', patch = 'requests/a/試\t作.patch', reply = 'replies/a-claude.md';
    const tree = (...paths) => treeBlobs(paths.map((p, i) => '100644 blob ' + String(i).repeat(40) + '\t' + p + '\0').join(''));
    const history = (...groups) => groups.map(paths => 'b'.repeat(40) + '\0\n' + paths.map(f => 'docs/progress/beat-quest-handoff/' + f + '\0').join('')).join('\0');
    const files = tree(req, patch);
    const list = inbox(files, '');
    files.set(patch, 'f'.repeat(40));
    ok(list.counts.withPatch === 1 && list.pending[0].patches[0] === patch &&
      JSON.stringify(list.pending) !== JSON.stringify(inbox(files, '').pending), '⑨ 受信箱: 同名の差分の更新を見逃さない');
    const reviewed = tree(req, patch, reply);
    const status = (state, f = reply) => history([f]).replace('b'.repeat(40), 'b'.repeat(40) + ' 1 【' + state + '】a 音部 差分を確認');
    const queue = status('引受待ち');
    const waiting = inbox(reviewed, queue).waiting;
    ok(followUp(waiting, 600999).length === 0 && followUp(waiting, 601000)[0] === 'a' &&
      inbox(reviewed, status('受領') + queue).waiting.length === 0 &&
      inbox(reviewed, status('保留') + queue).waiting.length === 0 &&
      inbox(reviewed, status('ミハリ待ち', req)).waiting.length === 0, '⑨ 受信箱: 対応する返信の更新だけで10分後に再掲・受領と保留で解除');
    ok(inbox(reviewed, history([reply], [patch])).updated.length === 0 &&
      inbox(reviewed, history([req, reply])).updated.length === 0, '⑨ 受信箱: 返信以前の変更は再掲しない');
    ok([req, patch].every(f => {
      const r = inbox(reviewed, history([f], [reply]));
      return r.pending.length === 0 && r.updated.length === 1 && r.updated[0].id === 'a';
    }), '⑨ 受信箱: 返信後の本文・差分の変更を再確認用に分ける');
  }
  {
    const { checkDeploy } = require('./ship-deploy');
    const run = { id: 11, run_attempt: 1, run_number: 1, event: 'push', head_branch: 'main', head_sha: 'a',
      path: '.github/workflows/compiled-check.yml', status: 'completed', conclusion: 'success' };
    const next = { ...run, id: 12, run_number: 2, head_sha: 'b' };
    const cache = new Map();
    const check = (runs, ancestor = 'a', step = 'skipped') => checkDeploy('org/repo', 'a', url => {
      if (url.includes('/workflows/')) return { workflow_runs: runs };
      if (url.includes('/compare/')) return { status: 'ahead', merge_base_commit: { sha: ancestor } };
      const r = url.includes('/12/') ? next : run;
      return { total_count: 1, jobs: [{ ...r, name: 'deploy', run_id: r.id,
        steps: [{ name: 'Deploy to GitHub Pages', status: 'completed', conclusion: r === run ? step : 'success' }] }] };
    }, cache).state;
    ok(check([run], 'a', 'success') === 'ok' && check([run], 'a', 'failure') === 'failed' &&
      check([{ ...run, conclusion: 'failure' }]) === 'failed', '⑨ ship: 本番の公開ステップまで成功したことを確かめる');
    ok(check([run]) === 'wait' && check([next, run], 'other') === 'failed' && check([next, run]) === 'ok',
      '⑨ ship: 公開を後続に任せた回は取り込まれた版の成功を待つ');
  }
  {
    const slug = 'org/repo', sha = 'a'.repeat(40), mergedSha = 'b'.repeat(40);
    const pr = { state: 'open', number: 123, mergeable: true, base: { ref: 'main' },
      head: { repo: { full_name: slug }, ref: 'first', sha } };
    const merged = { ...pr, state: 'closed', merged: true, merge_commit_sha: mergedSha };
    const run = { id: 11, run_number: 12, run_attempt: 1, status: 'completed', conclusion: 'success', head_sha: sha,
      event: 'pull_request', head_branch: 'first', pull_requests: [pr], head_repository: { full_name: slug } };
    const jobs = ['build', 'wide-checks', ...[1, 2, 3, 4].map(i => 'wide-checks-shard (' + i + ')')]
      .map(name => ({ name, status: 'completed', conclusion: 'success', run_id: 11, run_attempt: 1, head_sha: sha }));
    function turn(sequence, changes = {}, results = jobs) {
      let ms = 0, i = 0;
      const get = url => {
        if (url.endsWith('/pulls/123')) return sequence[Math.min(i++, sequence.length - 1)];
        if (url.includes('/workflows/')) return { total_count: 1, workflow_runs: [{ ...run, ...changes }] };
        if (url.includes('/jobs?')) return { total_count: results.length, jobs: results };
        throw new Error(url);
      };
      try { return ship.waitForTurn(slug, 'second', 123, get, t => { ms += t * 1000; }, () => ms, () => {}); }
      catch (e) { if (e.constructor.name !== 'Stop') throw e; return 'stop'; }
    }
    ok(ship.parse(['題', '--after-pr', '123']).val['--after-pr'] === '123' &&
      turn([pr, merged]) === mergedSha && turn([merged], { pull_requests: [] }) === mergedSha,
    '⑨ ship: 指定した先行PRが取り込まれ、最終版の検査が成功してから進む');
    ok(turn([pr]) === 'stop' && turn([merged], { conclusion: 'failure' }) === 'stop' &&
      turn([merged], {}, jobs.slice(1)) === 'stop' && turn([pr, merged], { pull_requests: [] }) === 'stop',
    '⑨ ship: 時間切れ・失敗・判定不足・開いている別PRの検査では進まない');
    const head = pr.head;
    for (const change of [{ state: 'closed' }, { draft: true }, { mergeable: false }, { title: '【保留】' },
      { base: { ref: 'other' } }, { head: { ...head, ref: 'second' } }, { head: { ...head, sha: 'c'.repeat(40) } },
      { head: { ...head, repo: { full_name: 'other/repo' } } }]) {
      ok(turn([pr, { ...pr, ...change }, merged]) === 'stop', '⑨ ship: 先行PRが競合・取り下げ・差し替え・保留なら止める');
    }
  }
  const diff = ['+++ b/docs/rules/PRESIDENT_DECISIONS.md', '+| r1205-028 | 助手部 | 部屋の手本 |', '+- 2026-12-05 r1205-047 開発部(…): 直す', '+++ b/docs/x.md', '+<<<<<<< HEAD', '+| 表 | は | ここではよい |'].join('\n');
  const bad = ship.badAddedLines(diff);
  ok(bad.length === 2 && /表の形/.test(bad[0].why) && /ぶつかりの印/.test(bad[1].why), `⑨ ship: 台帳の表の形とぶつかりの印だけを止めること(${bad.length} 件)`);
  ok(ship.ledgerTitle(diff) === '台帳・追跡表: r1205-028・r1205-047', `⑨ ship --ledger: 題を番号から作ること(${ship.ledgerTitle(diff)})`);
  ok(ship.refusalKind('gh: Pull Request is not mergeable (HTTP 405)') === 'retry' && ship.refusalKind('Head branch was modified. Review and try the merge again. (HTTP 409)') === 'retry', '⑨ ship: ぶつかり・main が進んだ断りは取り込み直して続けること');
  ok(ship.refusalKind('gh: Resource not accessible by integration (HTTP 403)') === 'other' && ship.refusalKind('At least 1 approving review is required (HTTP 405)') === 'other', '⑨ ship: 権限・保護の断りは繰り返さず止まること');
  {
    const W = ship.wideChecksVerdict;
    const run = (status, conclusion, started_at = '2026-12-08T00:00:00Z') => ({ name: 'wide-checks', status, conclusion, started_at, html_url: 'u' });
    ok(W([]) === 'wait' && W([run('in_progress', null)]) === 'wait' && W([run('completed', 'cancelled')]) === 'wait', '⑨ ship: 広い検査が無い・途中・打ち切りのときは待ち続けること(r1207-012 追記3)');
    ok(W([run('completed', 'success')]) === 'ok' && W([run('completed', 'failure')]).ng === 'failure', '⑨ ship: 広い検査が通ったらマージへ進み、落ちたら止まること(r1207-012 追記3)');
    ok(W([run('completed', 'failure', '2026-12-08T00:00:00Z'), run('completed', 'success', '2026-12-08T01:00:00Z')]) === 'ok', '⑨ ship: 広い検査は新しい回の結果を見ること');
  }
  {
    // PR と CI の応答を手元で作る。GitHub にはつながない。
    const pr = { number: 7, head: { repo: { full_name: 'org/repo' }, ref: 'work', sha: 'a' }, base: { ref: 'main' }, state: 'open', mergeable: true };
    const run = { id: 10, run_number: 1, run_attempt: 1, event: 'pull_request', head_branch: 'work', head_sha: 'a', pull_requests: [pr], status: 'completed', conclusion: 'success' };
    const jobs = ['build', 'wide-checks', ...[1, 2, 3, 4].map(i => `wide-checks-shard (${i})`)]
      .map(name => ({ name, run_id: 10, run_attempt: 1, head_sha: 'a', status: 'completed', conclusion: 'success' }));
    const check = (change = {}, runs = [run], results = jobs) => {
      const answers = [{ ...pr, ...change }, { total_count: runs.length, workflow_runs: runs }, { jobs: results, total_count: results.length }];
      try { return ship.checkPrCi('org/repo', 7, 'work', 'a', () => answers.shift()); }
      catch (e) { if (e.constructor.name !== 'Stop') throw e; return 'stop'; }
    };
    ok(check() === 'ok' && check({}, []) === 'wait' && check({ mergeable: null }) === 'wait', '⑨ ship: 成功が揃うまで待つこと');
    ok(check({ draft: true }) === 'stop' && check({ title: '【保留】' }) === 'stop' && check({ body: '社長の合図までマージしない' }) === 'stop', '⑨ ship: 下書き・保留のまま進まないこと');
    ok(['【体験版の公開連絡待ち・マージ保留】', '題【確認中・マージ保留】', '公開の連絡待ち'].every(title => check({ title }) === 'stop'),
      '⑨ ship: 題の途中のマージ保留・連絡待ちは、下書きを外しても止めること');
    ok(check({ title: '連絡済み・確認完了', body: '連絡待ちという題を判定する検査' }) === 'ok',
      '⑨ ship: 本文の説明に連絡待ちと書いただけでは止めないこと');
    ok(['マージを止めて', 'マージしないでください', '【β公開の日にマージ】', 'Do not merge'].every(body => check({ body }) === 'stop'),
      '⑨ ship: 本文の明示的な保留も止めること');
    ok(check({ head: { ...pr.head, repo: { full_name: 'other/repo' } } }) === 'stop' &&
      ['blocked', 'unstable', 'draft'].every(mergeable_state => check({ mergeable_state }) === 'stop'),
      '⑨ ship: 同名の別リポジトリ・保護待ち・他の検査の失敗で進まないこと');
    const again = { ...run, run_attempt: 2 };
    const retry = [{ ...jobs[0], run_attempt: 2 }, ...jobs.slice(1)];
    ok(check({}, [{ ...run, run_number: undefined }]) === 'stop' &&
      check({}, [again]) === 'stop' && check({}, [run], retry) === 'stop' && check({}, [again], retry) === 'ok',
      '⑨ ship: 新しい結果が欠けたら停止。失敗分だけの再実行でも同じ版の全件成功を確認すること');
    const newer = { ...run, run_number: 2, id: 11, status: 'in_progress', conclusion: null };
    ok(check({}, [run, newer]) === 'wait' && check({ mergeable: false }, [newer]) === 'conflict', '⑨ ship: 古い成功を使わず、確定した競合は検査中に検出すること');
    ok(check({ head: { ...pr.head, sha: 'b' } }) === 'stop' && check({}, [{ ...run, pull_requests: [] }]) === 'stop', '⑨ ship: 別の版・別の PR で進まないこと');
    for (const conclusion of ['failure', 'cancelled', 'skipped']) {
      ok(check({}, [{ ...run, conclusion }]) === 'stop', `⑨ ship: CI が ${conclusion} なら止まること`);
    }
    for (const job of jobs) {
      const rest = jobs.filter(j => j !== job);
      ok(check({}, [run], rest) === 'stop' && check({}, [run], [...rest, { ...job, conclusion: 'failure' }]) === 'stop' &&
        check({}, [run], [...rest, { ...job, run_id: 9 }]) === 'stop', `⑨ ship: ${job.name} の欠け・失敗・別の回の成功を断ること`);
    }
  }
  ok(ship.isLedgerFile('docs/rules/PRESIDENT_DECISIONS.md') && ship.isLedgerFile('docs/progress/handoff/dev-2026-12-05.md') && !ship.isLedgerFile('monster-hero/src/parts/10-core.jsx') && !ship.isLedgerFile('tools/team/ship.js'), '⑨ ship --ledger: 自分でコミットするのは台帳・追跡表・錠・引き継ぎメモだけ');
  const st = ship.statusFiles(' M docs/rules/PRESIDENT_DECISIONS.md\n?? docs/progress/handoff/hq-2026-12-05.md\nR  a/old.md -> tools/team/requests.json\n');
  ok(st.join('|') === 'docs/rules/PRESIDENT_DECISIONS.md|docs/progress/handoff/hq-2026-12-05.md|tools/team/requests.json' && st.every(ship.isLedgerFile), `⑨ ship --ledger: 1行目が「 M …」でも道の頭を切らないこと(${st[0]})`);
  const p = ship.parse(['題', 'の', '続き', '--done', 'r1205-001,r1205-002', '--wait-deploy', '15', '--ledger']);
  ok(p.title === '題 の 続き' && p.val['--done'] === 'r1205-001,r1205-002' && p.val['--wait-deploy'] === '15' && p.flags.has('--ledger'), '⑨ ship: 引数の読み方');

  const rec = require('./record');
  const led = '- 2026-12-05 r1205-045 開発部(…): a\n- 2026-12-05 r1205-034 進め方(…): b\n- 2026-12-05 r1205-034 追記1 進め方(…): c\n';
  ok(rec.buildLine(led, '開発部(育成完了・社長「はみ出し」): そろえる', { day: '2026-12-05' }).line === '- 2026-12-05 r1205-046 開発部(育成完了・社長「はみ出し」): そろえる', '⑨ record: 次の番号で1行を作ること');
  ok(rec.buildLine(led, '進め方(質問・社長「…」): 短く', { day: '2026-12-05', add: 'r1205-034' }).id === 'r1205-034 追記2', '⑨ record: 追記の数を続けること');
  ok(rec.nextId(led, '2026-12-06') === 'r1206-001', '⑨ record: 日が替わったら 001 から');
  for (const [body, why] of [['| r1205-046 | 開発部 | 表 |', '表の形'], ['a\nb', '改行'], ['ただの文', '部の頭が無い'], ['- 2026-12-05 開発部(…): x', '日付つき']]) {
    let threw = false; try { rec.buildLine(led, body, { day: '2026-12-05' }); } catch (e) { threw = true; }
    ok(threw, `⑨ record: ${why}は断ること`);
  }

  const pat = require('./patrol');
  const now = Date.parse('2026-12-05T08:00:00Z');
  {
    const queue = require('./merge-queue');
    const header = '| 依頼ID | 担当 | 作業枝 | 先端SHA | 準備日時 | 更新日時 | 状態 | PR | 記録 |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n';
    const row = (id, state) => '| ' + id + ' | 担当' + id + ' | work/' + id + ' | ' + 'a'.repeat(40) +
      ' | 2026-12-05 15:30 | 2026-12-05 16:55 | ' + state + ' | 未作成 |  |\n';
    const read = (rows, prs, runs) => queue.collect(route => route.includes('/contents/')
      ? { encoding: 'base64', content: Buffer.from(header + rows).toString('base64') }
      : route.endsWith('head=org%3Awork%2Fb') ? prs
      : route.endsWith('event=pull_request&head_sha=' + 'a'.repeat(40) + '&per_page=1') ? runs : null, 'org/repo', now);
    const done = row('a', 'マージ済み') + row('p', '保留') + row('z', '取下げ');
    const wait = row('b', '準備済み') + row('c', '準備済み');
    const sending = row('b', '処理中');
    const recorded = sending.replace('未作成', '[#12](https://github.com/org/repo/pull/12)');
    const allowed = (rows, number, who = { owner: '担当b', id: 'b' }) => {
      const file = { encoding: 'base64', content: Buffer.from(header + rows).toString('base64') };
      try {
        queue.checkTurn(url => url.endsWith('/queue/merge.md?ref=chappy%2Fbeat-quest-handoff') && rows && file,
          'org/repo', 'work/b', 'a'.repeat(40), number, who);
        return true;
      } catch { return false; }
    };
    ok(allowed(done + sending) && allowed(recorded, 12) && !allowed(recorded, 11) && !allowed(sending, 12) &&
      !allowed(recorded) && !allowed('') && !allowed(wait) && !allowed(row('c', '処理中')) &&
      !allowed(sending + row('c', '処理中')) && !allowed(sending.replace('a'.repeat(40), 'b'.repeat(40))),
      '⑨ ship: 順番表にある唯一の処理中の枝・先端・PRが今回と同じときだけ送れること');
    ok(!allowed(sending, null, null) && !allowed(sending, null, { owner: '担当c' }) &&
      !allowed(sending, null, { owner: '担当b', id: 'a' }) && allowed(sending, null, { owner: '担当b' }) &&
      !allowed(sending.replace('未作成', '作成中')) && !allowed(sending + row('b', '保留')) &&
      !allowed(recorded + row('c', '保留').replace('未作成', '[#12](https://github.com/org/repo/pull/12)'), 12),
      '⑨ ship: 本人と依頼を確認し、重複や作成中の表記は停止');
    ok(ship.parse(['題', '--queue-owner', '担当b']).val['--queue-owner'] === '担当b', '⑨ ship: 手で順番を記録した担当');
    const receipt = text => {
      try { return ship.turnReceipt('work/b', 'a'.repeat(40), () => text); } catch { return null; }
    };
    const own = { id: 'b', owner: '担当b', ref: 'work/b', sha: 'a'.repeat(40) };
    ok(receipt(JSON.stringify(own))?.owner === own.owner && !receipt('') && !receipt('null') &&
      ['ref', 'sha', 'owner', 'id'].every(key => !receipt(JSON.stringify({ ...own, [key]: '' }))),
      '⑨ ship: 同じ枝と先端で順番を確認した本人の控えが必要');
    const q = read(done + wait, []);
    const print = queue => pat.format({ ok: true, prs: [], main: [], queue });
    ok(q.waiting.length === 2 && q.waiting[0].readyMin === 90 && q.lastMergeMin === 5 &&
      /処理中0件[\s\S]*先頭 担当b[\s\S]*開いているPRなし[\s\S]*次 担当c/.test(print(q)) &&
      !print(q).includes('止まりなし'), '⑨ patrol: PR作成前の待ちと最後のマージからの時間を混同しない');
    const busy = read(row('b', '処理中') + row('c', '準備済み'), [{ number: 12, head: { sha: 'b'.repeat(40) }, auto_merge: {} }]);
    ok(/処理中1件[\s\S]*#12 表と先端が違う 自動マージあり[\s\S]*次 担当c/.test(print(busy)), '⑨ patrol: 表の書き戻し前でも実際のPRを照合する');
    ok(print(read(done, [])).includes('止まりなし'), '⑨ patrol: 保留・取下げ・完了は順番待ちに入れない');
    ok(print(read(wait, null)).includes('PRの取得に失敗'), '⑨ patrol: 通信失敗をPRなしと取り違えない');
    const run = { head_sha: 'a'.repeat(40), head_branch: 'work/b', pull_requests: [{ number: 12 }],
      status: 'completed', conclusion: 'success', updated_at: '2026-12-05T07:53:00Z' };
    const seeing = r => print(read(row('b', '処理中'), [{ number: 12, head: { sha: run.head_sha } }], { workflow_runs: [r] }));
    ok(seeing(run).includes('検査終了から7分（success）') && seeing({ ...run, conclusion: 'failure' }).includes('検査終了から7分（failure）') &&
      seeing({ ...run, status: 'in_progress' }).includes('検査は未完了'), '⑨ patrol: 検査の前後で待ちを分ける');
    for (const diff of [{ head_sha: 'b'.repeat(40) }, { head_branch: 'work/c' }, { pull_requests: [{ number: 9 }] }, { updated_at: null }])
      ok(seeing({ ...run, ...diff }).includes('検査は未確認'), '⑨ patrol: 別のPR・先端・不明な時刻の結果を採用しない');
    const dateOnly = row('b', '処理中').replace(' 15:30', '') + row('c', '準備済み');
    const partial = read(dateOnly, [{ number: 12, head: { sha: run.head_sha } }], { workflow_runs: [run] });
    ok(partial.active?.readyMin === null && partial.active.updatedMin === 5 &&
      /準備時刻不明[\s\S]*検査終了から7分[\s\S]*次 担当c/.test(print(partial)),
      '⑨ patrol: 準備日だけの行でも時刻を推測せず、処理中のPRと次の担当を示す');
    for (const invalid of [dateOnly.replace('12-05', '02-30'), dateOnly.replace(' 16:55', '')])
      ok(print(read(invalid, [])).includes('要確認'), '⑨ patrol: 存在しない日や更新時刻の欠落は知らせる');
    for (const invalid of [row('b', '処理中') + row('c', '処理中'), wait + wait, row('b', '不明'), wait.replace('15:30', '25:30')])
      ok(print(read(invalid, [])).includes('要確認'), '⑨ patrol: 順番が確かめられない時は先頭を示さない');
  }
  {
    const { render } = require('../main-failures');
    const make = (kind, number) => ({ number, user: { login: 'github-actions[bot]' }, comments: 0, assignees: [],
      ...render({ kind, id: 1, sha: '0'.repeat(40), since: '2026-12-05T07:20:00Z',
        failures: [{ command: 'mode/abc-check.js', status: 'NG' }], perf: kind === 'nightly' }) });
    const rows = [make('nightly', 71), { ...make('collection', 72), comments: 1 },
      { ...make('build', 73), assignees: [{ login: 'team' }] }];
    const report = repairs => pat.format({ ok: true, prs: [], main: [], repairs });
    let calls = 0;
    const repairs = pat.openRepairs(() => { calls++; return rows; }, now);
    const msg = report(repairs);
    ok(calls === 1 && repairs?.length === 3, '⑨ patrol: 3種類の修正依頼を同じページから一度で取ること');
    ok(msg.includes('#71 夜の検査 2件、初回から40分') && msg.includes('担当・コメントなし') && !msg.includes('止まりなし'),
      '⑨ patrol: main の最新検査が正常でも未解決の検査と演奏の重さが見えること');
    ok(msg.includes('#72 夜の集計') && msg.includes('コメントで担当を確認') && msg.includes('#73 ビルド') && msg.includes('担当 team'),
      '⑨ patrol: 担当なしとコメント・割り当て済みを区別すること');
    const open = [
      { number: 101, title: '確認（#71）', body: null },
      { number: 102, title: '対応', body: 'tools/mode/abc-check.js と abc-check' },
      { number: 103, title: '別件 #710', body: 'xxx-abc-check.js abc-check-extra 別/repo#71' },
      { number: 104, title: 'abc-check', body: '#71 の検査' }
    ];
    const linked = pat.openRepairs(() => [rows[0]], now, open);
    const links = linked[0].mentions;
    ok(links.map(l => l.pr).join(',') === '101,102,104' && links[0].byNumber && !links[1].byNumber &&
      links[1].checks.join() === 'abc-check' && links[2].byNumber && links[2].checks.length === 1,
      '⑨ patrol: 依頼番号か検査名が一致するPRだけを一度ずつ拾うこと');
    ok(report(linked).includes('#101（依頼番号） #102（abc-check）') && !linked[0].owners.length &&
      report(linked).includes('依頼前に担当を確認') && msg.includes('PRとの照合は未確認'),
      '⑨ patrol: 関連PRを担当と扱わず、取得できないときは未確認とすること');
    const other = { ...rows[0], user: { login: 'other' } };
    const later = pat.openRepairs(p => p.endsWith('page=1') ? Array(100).fill(other) : [rows[0]], now);
    ok(later?.length === 1 && later[0].number === 71, '⑨ patrol: 2ページ目の自動の修正依頼を拾うこと');
    ok(report(pat.openRepairs(() => [other, { ...rows[0], pull_request: {} }], now)).includes('止まりなし'),
      '⑨ patrol: ほかの発行者とPRを数えないこと');
    for (const bad of [null, { message: '取得失敗' }, [{ ...rows[0], comments: undefined }]]) {
      const m = report(pat.openRepairs(() => bad, now));
      ok(m.includes('修正依頼を取得できません') && !m.includes('止まりなし'), '⑨ patrol: 取得失敗を0件と表示しないこと');
    }
  }
  const pr = (o) => ({ title: 'モンサク: 直し', body: '', created_at: '2026-12-05T07:00:00Z', updated_at: '2026-12-05T07:55:00Z', mergeable: true, mergeable_state: 'clean', ...o });
  ok(pat.prProblems(pr({}), [], now, 15).length === 0, '⑨ patrol: 動いている PR は出さないこと');
  ok(/ぶつかり/.test((pat.prProblems(pr({ mergeable: false, mergeable_state: 'dirty' }), [], now, 15)[0] || {}).t || ''), '⑨ patrol: ぶつかりを出すこと');
  ok(/動きなし 40 分/.test((pat.prProblems(pr({ updated_at: '2026-12-05T07:20:00Z' }), [], now, 15)[0] || {}).t || ''), '⑨ patrol: 動きのない PR を分つきで出すこと');
  const k = pat.prProblems(pr({ body: 'ミハリ確認: 要る(マージの前に…)', updated_at: '2026-12-05T07:20:00Z' }), [], now, 15)[0] || {};
  ok(/ミハリ待ち 40 分/.test(k.t || '') && k.w === 3, '⑨ patrol: ミハリ待ちで動きのない PR をいちばん上に出すこと');
  for (const title of ['ミハリ確認待ち', 'ミハリ「マージの前に必須」'])
    ok(pat.prProblems(pr({ title }), [], now, 15).some(x => x.t.includes('ミハリ待ち')), '⑨ patrol: ' + title + ' を拾うこと');
  ok(pat.prProblems(pr({ title: 'サクセス杯【保留・マージしない】', updated_at: '2026-11-01T00:00:00Z' }), [], now, 15).length === 0, '⑨ patrol: わざと置いてある PR(【保留)は出さないこと');
  ok((pat.prProblems(pr({ created_at: '2026-12-01T00:00:00Z' }), [], now, 15)[0] || {}).old === true, '⑨ patrol: 1日を超えた PR は「古い PR」にまとめること');
  ok(pat.kindOf('台帳: x') === '台帳' && pat.kindOf('追跡表: y') === '追跡表' && pat.kindOf('モンサク: z') === '改修', '⑨ patrol: 今日の PR の内訳の分け方');

  // gate の「要る」は2つ(r1205-049): 印を切って先にマージ可 / マージの前に必須
  const G = require('./review-gate');
  const g0 = { files: 3, need: true, save: [], rank: [], feature: [], edge: [], model: 'claude-opus-5-6', final: true };
  const post = G.format({ ...g0, mergeNeed: false, postNeed: true, flagOff: ['新しい部品を足している: x.jsx'] });
  const pre = G.format({ ...g0, mergeNeed: true, postNeed: false, save: ['新しい保存キー mh_x'], feature: ['新しい部品を足している: x.jsx'], flagOff: [] });
  ok(/印を切って先にマージ可/.test(post) && !/マージの前に必須/.test(post.split('\n')[0]), '⑨ gate: 新しい部品だけなら「印を切って先にマージ可」と出すこと');
  ok(/マージの前に必須/.test(pre.split('\n')[0]) && !/先にマージ可/.test(pre), '⑨ gate: 保存データに触れたら「マージの前に必須」と出すこと');
  // サクセスとビートクエストが共用する舞台に触れたら知らせる(要否は変えない)
  const sh = ['monster-hero/src/parts/56-monsuc-boutfx-stage.jsx', 'monster-hero/src/parts/56-monsuc-bout-se.jsx', 'monster-hero/data/bout-moves/common.js'], own = ['monster-hero/data/bout-moves/beat-quest-foes.js', 'monster-hero/src/parts/39-beat-quest-bout.jsx', 'monster-hero/src/parts/56-monsuc-dex.jsx'];
  const part = sh.filter((f) => /\/56-monsuc-/.test(f)), data = sh.filter((f) => /bout-moves/.test(f)), must = G.format({ ...g0, mergeNeed: true, postNeed: false, stage: part, shared: part, flagOff: [] });
  ok(part.every((f) => G.STAGE_PART_RE.test(f)) && !data.concat(own).some((f) => G.STAGE_PART_RE.test(f)) && /マージの前に必須/.test(must.split('\n')[0]) && /共用の舞台: 56-monsuc-boutfx-stage\.jsx・56-monsuc-bout-se\.jsx/.test(must), '⑨ gate: 共用の舞台の部品は「マージの前に必須」・技のデータは知らせるだけ');
  const free = G.format({ files: 2, need: false, shared: data });
  ok(sh.every((f) => G.SHARED_STAGE_RE.test(f) && fs.existsSync(path.join(ROOT, f))) && !own.some((f) => G.SHARED_STAGE_RE.test(f)), '⑨ gate: 共用の舞台のファイルだけを見分けること');
  ok(/^ミハリ確認: 要らない/.test(free) && /公開中のサクセスの試合にも出る/.test(free) && !/サクセスの試合/.test(G.format({ files: 2, need: false, shared: [] })), '⑨ gate: 共用の技のデータに触れたら、要否はそのままで知らせること');
  // canvas の g.restore() は保存に数えない。保存を読み戻す書き方は、同じ行に canvas の restore があっても必ず数える
  ok(['g.save(); g.drawImage(im, 0, 0); g.restore();', 'ctx.restore()', 'c.restore( );', 'bgCtx.restore();'].every((l) => !G.saveShapeLine(l)), '⑨ gate: canvas の restore() を保存データと取り違えないこと');
  ok(['restore(originalRef.current)', 'void ASSET_CACHE.restore();', 'x.restore(saved)', 'g.restore(); storeSet("k", v);', 'c.restore(); const a = raw.apt;', 'normalizeRun(v)', 'restore();', 'store.restore();'].every((l) => G.saveShapeLine(l)), '⑨ gate: 保存を読み戻す行は今までどおり数えること');
  // 保存する物の形を決めている所(save-shape.js)。行の書き方が変わっていても、項目が増えた・整え方が変わったら数える
  {
    const { shapeChanges } = require('./save-shape');
    const src = [
      "const BOX_KEYS = ['a', 'b'];", // 1
      'const boxState = (raw) => {', // 2
      '  const r = raw || {};', // 3
      '  return { a: num(r.a), b: num(r.b) };', // 4
      '};', // 5
      'const boxForSave = (box) => Object.fromEntries(BOX_KEYS.map((k) => [k, box[k]]));', // 6
      'const Panel = () => {', // 7
      "  const save = () => storeSet(BOX, boxForSave(box), {", // 8
      '    note: 1,', // 9
      '  });', // 10
      '  const load = () => boxState(storeGet(BOX));', // 11
      "  return <p className=\"x\">{box.a}</p>;", // 12
      '};', // 13
    ];
    const hit = (n, line, { gone = false } = {}) => { // n 行目を line に替える(gone: その行を消す)
      const next = [...src]; if (gone) next.splice(n - 1, 1); else next[n - 1] = line;
      return shapeChanges({ before: new Map([['p.jsx', src.join('\n')]]), after: new Map([['p.jsx', next.join('\n')]]), changed: new Map([['p.jsx', { add: gone ? [] : [[n, line]], del: [[n, src[n - 1]]] }]]) }).map((x) => x.name).join(',');
    };
    ok(hit(4, '  return { a: num(r.a), b: num(r.b), c: num(r.c) };') === 'boxState', '⑨ gate: 保存から読み戻す項目が増えたら保存データと数えること');
    ok(hit(4, '  return { a: num(r.a), b: num(r.b, 99) };') === 'boxState', '⑨ gate: 読み戻し方が変わったら保存データと数えること');
    ok(hit(1, "const BOX_KEYS = ['a', 'b', 'c'];") === 'BOX_KEYS', '⑨ gate: 保存する項目の名簿が変わったら保存データと数えること');
    ok(hit(9, '    note: 1, more: 2,') === '保存に書く値', '⑨ gate: 何行にもわたって書く値が変わったら保存データと数えること');
    ok(hit(3, '', { gone: true }) === 'boxState', '⑨ gate: 読み戻しの行を消しただけでも保存データと数えること');
    ok(hit(12, '  return <p className="y">{box.a}</p>;') === '', '⑨ gate: 画面だけの変更は保存データと数えないこと');
    ok(hit(4, '  return { a: num(r.a), b: num(r.b) }; // 説明') === '' && hit(3, '    const r = raw || {};') === '', '⑨ gate: 注釈・字下げだけの変更は数えないこと');
  }
  const gsrc = fs.readFileSync(path.join(ROOT, 'tools', 'team', 'review-gate.js'), 'utf8');
  ok(/const mergeNeed = save\.length \+ rank\.length \+ feature\.length \+ stage\.length > 0;/.test(gsrc) && /const postNeed = !mergeNeed && flagOff\.length > 0;/.test(gsrc), '⑨ gate: 保存データ・ランキング・値段・公開の印はマージの前に必須のままであること');
  const ken = build(loadDepts().find(d => d.id === 'kensa'), '新機能の確認', {}).prompt;
  ok(ken.includes('main で印を入れた状態にして確かめる'), '⑨ 依頼文(ミハリ): 先にマージ済みの新機能は main で確かめること');

  const idle = require('../hooks/no-idle-wait.js');
  ok(idle.idleWait('PR #8834 を作りました。CI の結果を待ちます。') && idle.idleWait('検査(run-checks)が終わるのを待って、次へ進みます') && idle.idleWait('公開の反映待ちです'), '⑨ フック: 「CI・検査・公開を待つ」で終える返事を止めること');
  ok(!idle.idleWait('検査を裏で回しました。\n裏で回し中: node tools/run-checks.js --changed\n検査の結果を待ちます') && !idle.idleWait('【報告】ミハリ待ち PR #8865\nミハリの OK を待ちます。CI は通過'), '⑨ フック: 裏で回し中・【報告】つきは止めないこと');
  ok(!idle.idleWait('CI を待たずにマージしました。本番で確かめてください') && !idle.idleWait('直しました。PR #8870 をマージ済み'), '⑨ フック: 待たない・ふつうの報告は止めないこと');
  ok(idle.isDept('session_HQ', { CLAUDE_CODE_REMOTE_SESSION_ID: 'cse_DEPT' }) && !idle.isDept('session_HQ', { CLAUDE_CODE_REMOTE_SESSION_ID: 'cse_HQ' }) && !idle.isDept('session_HQ', {}), '⑨ フック: 部の会話だけで動くこと(窓口・手元では動かない)');
  const set = fs.readFileSync(path.join(ROOT, '.claude', 'settings.json'), 'utf8');
  ok(set.includes('tools/hooks/no-idle-wait.js'), '⑨ フック: settings.json の Stop に no-idle-wait.js が入っていること');
  const dev = build(loadDepts().find(d => d.id === 'dev'), '表示のずれを直す', {}).prompt;
  ok(dev.includes('node tools/ctx.js ship') && dev.includes('待って会話を終えない') && dev.includes('【報告】'), '⑨ 依頼文: ship・待って会話を終えない・【報告】の印が入ること');
}

if (problems.length) { console.error(`NG: トークン節約の仕組みの道具に ${problems.length} 件の問題`); for (const p of problems) console.error(`  - ${p}`); process.exit(1); }
console.log(`OK: モデルの表 ${CASES.length + 7} 例・会話の区切りのフック・依頼文・台帳の絞り込み・手引き(${loadDepts().length} 部)・立ち上がりで読む量 最大 ${(maxBoot / 1024).toFixed(0)}KB`);
