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
//   ⑦ 新しい会話の立ち上がりで読む量が、どの部も 60KB 未満
//   ⑨ 公開(ship)・見回り(patrol)・台帳(record)の道具と「待って終えない」フック(no-idle-wait.js): 止める物だけ止め、動いている物は止めない
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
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
  ['更新履歴の固定の札の題を変える', 'claude-sonnet-5-5'],
  ['技名をもっと太く・札が左寄せに見える', 'claude-sonnet-5-5'],
  ['iPhone で助手が縦に伸びるのを直して', 'claude-sonnet-5-5'],
  ['助手ライフ新UI STEP5 を段取りどおりに実装して', 'claude-opus-5-5'], // 2026-11-19 社長「軽微なもの以外は opus」
  ['毎晩の判定の異変の報告を読んで一覧にする', 'claude-haiku-5-5'],
  ['オート∞で1時間に95MB増える件の原因を突き止める', 'claude-opus-5-5'],
  ['新しい遊び方の設計の案を出す', 'claude-opus-5-5'],
  ['新機能の公開前の最終確認', 'claude-opus-5-5'],
  // 迷ったら上(当たる語が無い=分からない仕事は、安いモデルに回さない)
  ['なんでもない頼み', 'claude-opus-5-5'],
  ['文言を直しつつ原因を調べる', 'claude-opus-5-5'],
  // 道具を作る・強化するのは最新モデル(1回)、できた道具を回してまとめるのは安いモデル(2026-11-11 社長)
  ['譜面の全曲点検の道具を作る', 'claude-opus-5-5'],
  ['rhythm-chart-review.js を回して全曲点検の結果をまとめる', 'claude-sonnet-5-5'],
  ['全譜面の MISS になる所を洗い出してまとめる', 'claude-sonnet-5-5'],
];
for (const [text, want] of CASES) { const got = model(text); ok(got === want, `① 「${text}」は ${want} のはずが ${got}`); }
ok(model('モンスターノーツのかくつきを直す', { failed: 2 }) === 'claude-opus-5-5', '① 2回直して直らない不具合も claude-opus-5-5(Fable は社長の許可なしに使わない・2026-11-24)');
ok(loadRouting()['種類'].every(k => !/fable/.test(k.model)), '① 表に claude-fable-5-2 が無い(社長の許可なしに使わない・2026-11-24)');
ok(model('モンスターノーツのかくつきを直す', { failed: 1 }) !== 'claude-fable-5-2', '① 1回目の直しでは claude-fable-5-2 を使わない');
// ②
for (const text of ['ランキングの文言を直して', '保存データの題を変える', 'SQL を足す小さな直し', 'mh_foo の色を変える', '移行の誤字']) {
  const got = model(text);
  ok(['claude-opus-5-5', 'claude-fable-5-2'].includes(got), `② 「${text}」は壊すと戻せない所なので opus 以上のはずが ${got}`);
}
const R = loadRouting();
ok(R['種類'].every(k => /^claude-(haiku|sonnet|opus|fable)-\d/.test(k.model)), '① 表のモデルの名前の形');

// ③
const limit = R['区切り'];
ok(hook.message({ prompts: limit['やりとり'] - 1, merges: 0 }, limit) === '', '③ 目安の前は黙る');
// 部署には要約(/compact)を勧めない。要約は窓口の会話だけ(台帳 2026-11-11・2026-11-12 社長「ここ以外は要約しないんじゃないの？」)
for (const k of [1, 20, 25, 39, 40, 50, 60]) for (const m of [0, 3, 5, 9]) { const t = hook.message({ prompts: k, merges: m }, limit); ok(!/要約\(\/compact\)を?[かけ頼]|--compact/.test(t) || /要約\(\/compact\)は頼まない/.test(t), `③ 部署の知らせで要約を勧めない(やりとり${k}・公開${m})`); }
{ const r = spawnSync('node', [path.join(__dirname, 'handoff.js'), 'assistant-life', '--compact'], { encoding: 'utf8' }); ok(r.status !== 0 && /要約は窓口だけ/.test(r.stderr), '③ handoff <部> --compact は NG で止まる(部署は要約しない)'); }
ok(/## マージしていない自分の枝/.test(require('./handoff').draft(require('./lib').findDept('hq'))), '③ 引き継ぎメモに「マージしていない自分の枝」が入る');
ok(/会話がとても長い/.test(hook.message({ prompts: limit['やりとり'], merges: 0 }, limit)), '③ 2段目: 替える目安に届いたら引き継ぎメモを知らせる');
ok(/作業の途中では替えない/.test(hook.message({ prompts: limit['やりとり'], merges: 0 }, limit)), '③ 2段目でも作業の途中では替えさせない');
ok(/会話がとても長い/.test(hook.message({ prompts: limit['やりとり'] + limit['くり返し'], merges: 0 }, limit)), '③ くり返しの回でまた知らせる');
ok(/公開 \d+ 件/.test(hook.message({ prompts: limit['くり返し'], merges: limit['公開'] }, limit)), '③ 公開の件数でも知らせる');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-team-'));
const tr = path.join(tmp, 't.jsonl');
const lines = [];
for (let i = 0; i < 3; i++) {
  lines.push(JSON.stringify({ type: 'user', message: { role: 'user', content: `頼み ${i}` } }));
  lines.push(JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', name: 'mcp__github__merge_pull_request', input: {} }] } }));
  lines.push(JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: 'ok' }] } }));
}
lines.push('こわれた行 {');
fs.writeFileSync(tr, lines.join('\n'));
const n = hook.count(tr);
ok(n.prompts === 3 && n.merges === 3, `③ 数え方: やりとり3・公開3 のはずが ${JSON.stringify(n)}(道具の結果は数えない)`);
for (const input of ['', 'こわれた入力', JSON.stringify({ transcript_path: '/無い/場所' }), JSON.stringify({ transcript_path: tr })]) {
  const r = spawnSync('node', [path.join(__dirname, '..', 'hooks', 'session-length-nudge.js')], { input, encoding: 'utf8' });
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

// ⑦ 新しい会話の立ち上がりで読む量(CLAUDE.md + 部の手引き + 決めごとの絞り込み + 依頼文)が、どの部も 60KB 未満
//    (仕組みの前は CLAUDE.md 16KB + 台帳 320KB + 申し送り 4KB = 約340KB)
const claudeMd = fs.statSync(path.join(ROOT, 'CLAUDE.md')).size;
let maxBoot = 0;
for (const d of loadDepts()) {
  const c = collect(d, {});
  const boot = claudeMd + fs.statSync(path.join(ROOT, 'docs', 'depts', `${d.id}.md`)).size + Buffer.byteLength([...c.how, ...c.undated, ...c.recent].join('\n')) + Buffer.byteLength(build(d, '表示のずれを直す', {}).prompt);
  maxBoot = Math.max(maxBoot, boot);
  ok(boot < 60000, `⑦ ${d.id}: 立ち上がりで読む量は 60KB 未満のはずが ${boot}`);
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
  const ship = require('./ship');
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
  const pr = (o) => ({ title: 'モンサク: 直し', body: '', created_at: '2026-12-05T07:00:00Z', updated_at: '2026-12-05T07:55:00Z', mergeable: true, mergeable_state: 'clean', ...o });
  ok(pat.prProblems(pr({}), [], now, 15).length === 0, '⑨ patrol: 動いている PR は出さないこと');
  ok(/ぶつかり/.test((pat.prProblems(pr({ mergeable: false, mergeable_state: 'dirty' }), [], now, 15)[0] || {}).t || ''), '⑨ patrol: ぶつかりを出すこと');
  ok(/動きなし 40 分/.test((pat.prProblems(pr({ updated_at: '2026-12-05T07:20:00Z' }), [], now, 15)[0] || {}).t || ''), '⑨ patrol: 動きのない PR を分つきで出すこと');
  const k = pat.prProblems(pr({ body: 'ミハリ確認: 要る(マージの前に…)', updated_at: '2026-12-05T07:20:00Z' }), [], now, 15)[0] || {};
  ok(/ミハリ待ち 40 分/.test(k.t || '') && k.w === 3, '⑨ patrol: ミハリ待ちで動きのない PR をいちばん上に出すこと');
  ok(pat.prProblems(pr({ title: 'サクセス杯【保留・マージしない】', updated_at: '2026-11-01T00:00:00Z' }), [], now, 15).length === 0, '⑨ patrol: わざと置いてある PR(【保留)は出さないこと');
  ok((pat.prProblems(pr({ created_at: '2026-12-01T00:00:00Z' }), [], now, 15)[0] || {}).old === true, '⑨ patrol: 1日を超えた PR は「古い PR」にまとめること');
  ok(pat.kindOf('台帳: x') === '台帳' && pat.kindOf('追跡表: y') === '追跡表' && pat.kindOf('モンサク: z') === '改修', '⑨ patrol: 今日の PR の内訳の分け方');

  // gate の「要る」は2つ(r1205-049): 印を切って先にマージ可 / マージの前に必須
  const G = require('./review-gate');
  const g0 = { files: 3, need: true, save: [], rank: [], feature: [], edge: [], model: 'claude-opus-5-5', final: true };
  const post = G.format({ ...g0, mergeNeed: false, postNeed: true, flagOff: ['新しい部品を足している: x.jsx'] });
  const pre = G.format({ ...g0, mergeNeed: true, postNeed: false, save: ['新しい保存キー mh_x'], feature: ['新しい部品を足している: x.jsx'], flagOff: [] });
  ok(/印を切って先にマージ可/.test(post) && !/マージの前に必須/.test(post.split('\n')[0]), '⑨ gate: 新しい部品だけなら「印を切って先にマージ可」と出すこと');
  ok(/マージの前に必須/.test(pre.split('\n')[0]) && !/先にマージ可/.test(pre), '⑨ gate: 保存データに触れたら「マージの前に必須」と出すこと');
  const gsrc = fs.readFileSync(path.join(ROOT, 'tools', 'team', 'review-gate.js'), 'utf8');
  ok(/const mergeNeed = save\.length \+ rank\.length \+ feature\.length > 0;/.test(gsrc) && /const postNeed = !mergeNeed && flagOff\.length > 0;/.test(gsrc), '⑨ gate: 保存データ・ランキング・値段・公開の印はマージの前に必須のままであること');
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
