#!/usr/bin/env node
// 公開を1回の命令で最後までやる: main の取り込み → 送る(やり直しつき) → PR → マージ(ぶつかったら取り込み直して続ける) → 手元を main へ。
//
//   node tools/ctx.js ship "<PR の題>"                       … いまの枝(コミット済み)を公開まで進める
//   node tools/ctx.js ship "<題>" --done r1205-043,r1205-044 … マージの直前に追跡表を 完了 にして同じ PR に入れる(窓口の「追跡表だけの PR」を無くす)
//   node tools/ctx.js ship "<題>" --body-file <ファイル>      … PR の本文(無ければコミットの件名の並び)
//   node tools/ctx.js ship "<題>" --gate-ok "<ミハリの OK の出どころ>"  … gate が「要る」の PR を、ミハリの OK のあとにマージする
//   node tools/ctx.js ship "<題>" --no-merge                 … PR を作る所まで(社長の止め絵待ちなど)
//   node tools/ctx.js ship "<題>" --wait-deploy [分]          … マージのあと、本番の公開(Actions)が終わるまで待って結果を出す(既定20分)
//   node tools/ctx.js ship --ledger --dry                    … 窓口: 何をコミットするか・題だけ出す(枝・コミット・公開はしない)
//   node tools/ctx.js ship --ledger ["<題>"]                 … 窓口: 台帳・追跡表・錠・引き継ぎメモの未コミットの変更を、枝を作って1本で公開(題は番号から作る)
//
// 【なぜあるか】(2026-12-05 社長「止まってるとか最近多くない？時間たっても全然進まない」・台帳 r1205-046)
// 公開は「取り込み → 送る → PR → マージ → 断られたら取り込み直し → 同期」を会話が1手ずつ打っていた。その間に
//   ・送る(git push)が時間切れで止まり、会話がそこで終わる
//   ・「CI を待つ」と書いて会話を終える(CI の終わりは会話に届かないので、誰かが声をかけるまで止まる)
//   ・main が進んでマージを断られ、取り込み直しを3〜4回手でやり直す(#8834・#8853・#8865 は作成からマージまで33〜64分)
//   ・追跡表を 完了 にするためだけの PR を窓口が1件ずつ作る(12/5 は 112 本の PR のうち 26 本)
// が起きていた。1つの命令にまとめ、長くかかるときは裏で回せるようにする(Bash の run_in_background。終わると会話に知らせが届く)。
//
// 【止まる所】(ここで止まったら、同じ命令を打ち直す前に出た文を読む)
//   ・作業ツリーに未コミットの変更がある(--ledger のときは台帳まわり以外の変更がある)
//   ・ぶつかりの印(<<<<<<< など)が増えた行にある・台帳に表の形(| で始まる行)を足している
//   ・main の取り込みで、中身(parts・data・資料)がぶつかった → 手で直して git add → node tools/merge-main.js --continue → もう一度 ship
//   ・gate が「要る(マージの前に必須)」で --gate-ok が無い → PR を作る所までで止まり、「ミハリ待ち」と出す(報告に PR の番号を書く)
//     gate が「要る(印を切って先にマージ可)」のときは止まらずマージし、「ミハリ確認(マージ後)」と出す(r1205-049)
//   ・GitHub がぶつかり以外の理由でマージを断った → 出た文をそのまま窓口へ(同じ命令を繰り返さない)
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, cut } = require('./lib');

const LEDGER = 'docs/rules/PRESIDENT_DECISIONS.md';
// --ledger が自分でコミットしてよいファイル(窓口の書類だけ。本体・道具は入れない)
const LEDGER_FILES = [LEDGER, 'tools/team/requests.json', 'tools/team/decision-locks.json'];
const LEDGER_DIRS = ['docs/progress/handoff/'];
const isLedgerFile = (f) => LEDGER_FILES.includes(f) || LEDGER_DIRS.some(d => f.startsWith(d));
const MARK = /^(<{7}( |$)|={7}$|>{7}( |$))/;

const sleep = (sec) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, sec * 1000);
const say = (s) => console.log(s);
class Stop extends Error {}
const stop = (msg) => { throw new Stop(msg); };

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim(), timedOut: !!(r.error && r.error.code === 'ETIMEDOUT') };
}
const git = (...a) => run('git', a);
const node = (file, args = [], opts = {}) => run(process.execPath, [path.join(ROOT, file), ...args], opts);
function gh(args) {
  const r = run('gh', ['api', ...args], { timeout: 60000 });
  let json = null; try { json = JSON.parse(r.out); } catch (e) { /* 本文なし */ }
  return { ok: r.ok, json, text: (r.out + '\n' + r.err).trim() };
}
// git status --porcelain の文 → ファイルの並び。行の頭の2文字が状態・3文字目が空白(「 M 道」「?? 道」「R  古 -> 新」)。
// 2026-12-05: 出力の前後の空白を落としてから切っていたので、1行目が「 M …」のとき道の頭の1文字まで切れ、
// 台帳だけの変更なのに「台帳まわり以外の変更があります(ocs/rules/…)」と断っていた(窓口の報告)。落とさずに読む
function statusFiles(text) {
  return String(text || '').split('\n').filter(l => l.length > 3).map(l => l.slice(3).replace(/^.* -> /, '').replace(/^"|"$/g, ''));
}
const dirtyFiles = (...paths) => statusFiles(spawnSync('git', ['status', '--porcelain', ...(paths.length ? ['--', ...paths] : [])], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout);
const tail = (s, n = 12) => String(s || '').split('\n').slice(-n).join('\n');

// ---- 引数 -------------------------------------------------------------
function parse(argv) {
  const VAL = ['--done', '--body-file', '--gate-ok'];
  const o = { title: '', flags: new Set(), val: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (VAL.includes(a)) { o.val[a] = argv[++i] || ''; continue; }
    if (a === '--wait-deploy') { o.flags.add(a); if (/^\d+$/.test(argv[i + 1] || '')) o.val[a] = argv[++i]; continue; }
    if (a.startsWith('--')) { o.flags.add(a); continue; }
    o.title = o.title ? o.title + ' ' + a : a;
  }
  return o;
}

// ---- 部品(検査 team-tools-check.js からも呼ぶ) ---------------------------
// 増えた行にぶつかりの印・台帳の表の形が無いか。diff は「git diff -U0」の文
function badAddedLines(diffText) {
  const bad = []; let file = '';
  for (const l of String(diffText || '').split('\n')) {
    if (l.startsWith('+++ ')) { file = l.replace(/^\+\+\+ (b\/)?/, ''); continue; }
    if (!l.startsWith('+') || l.startsWith('+++')) continue;
    const body = l.slice(1);
    if (MARK.test(body)) bad.push({ file, why: 'ぶつかりの印', line: cut(body, 60) });
    else if (file === LEDGER && /^\s*\|/.test(body)) bad.push({ file, why: '台帳に表の形(追跡表に取り込まれない。「- 日付 番号 部(…): 本文」の1行で書く)', line: cut(body, 60) });
  }
  return bad;
}
// 台帳まわりの変更から題を作る(増えた行の番号を並べる)
function ledgerTitle(diffText) {
  // 番号は台帳の行からだけ拾う(追跡表の id も r1205-051 の形だが別の番号なので、混ぜると題が違う頼みを指す)
  const ids = []; let file = '';
  for (const l of String(diffText || '').split('\n')) {
    if (l.startsWith('+++ ')) { file = l.replace(/^\+\+\+ (b\/)?/, ''); continue; }
    if (!l.startsWith('+') || file !== LEDGER) continue;
    for (const m of l.matchAll(/r\d{4}-\d{3}/g)) if (!ids.includes(m[0])) ids.push(m[0]);
  }
  return `台帳・追跡表: ${ids.length ? ids.slice(0, 4).join('・') + (ids.length > 4 ? ` ほか${ids.length - 4}件` : '') : '更新'}`;
}
// マージを断られた文が「ぶつかり・main が進んだ」なのか(取り込み直せば進む)、ほかの理由(権限・保護)なのか
function refusalKind(text) {
  const t = String(text || '');
  if (/merge conflict|not mergeable|Head branch was modified|Base branch was modified|HTTP 409/i.test(t)) return 'retry';
  if (/HTTP 405/i.test(t) && !/protected|required status|review/i.test(t)) return 'retry';
  return 'other';
}

// ---- 送る(時間切れ・通信の失敗はやり直す) --------------------------------
function push(branch) {
  let last = '';
  for (let i = 0; i < 5; i++) {
    if (i) { say(`  送り直し ${i} 回目(${2 ** i} 秒待ち)`); sleep(2 ** i); }
    const r = run('git', ['push', '-u', 'origin', branch], { timeout: 180000 });
    if (r.ok) return;
    last = r.timedOut ? '時間切れ(180秒)' : tail(r.err, 4);
    // main が進んだ・枝が食い違う のは送り直しても同じ
    if (/non-fast-forward|fetch first|rejected/.test(r.err)) stop(`送れません(枝が origin と食い違っています)。\n${last}\n→ git pull --rebase origin ${branch} か、枝を作り直してからもう一度`);
  }
  stop(`送れません(5回試しました)。\n${last}\n→ 通信の不調です。数分おいて同じ命令をもう一度(コミットは手元に残っています)`);
}

function mergeMain() {
  const r = node('tools/merge-main.js', [], { timeout: 15 * 60000 });
  if (!r.ok) stop(`main の取り込みで止まりました(中身のぶつかり)。\n${tail(r.out + '\n' + r.err, 14)}\n→ 知らされたファイルを手で直して git add → node tools/merge-main.js --continue → もう一度 ship`);
}

// 演奏の重さの比べ(tools/mode/rhythm-perf-gate.js・1回1時間)は、公開のときには回さない(2026-12-07 r1207-012 社長「最近いくら何でも遅すぎる」)。
// 毎晩 compiled-check.yml の nightly-perf が「前の晩の main」と「今の main」で比べ、NG なら次の朝 node tools/ctx.js brief に出る。
// 演奏画面のプログラムが変わるときは、ここでは知らせるだけ(止めない・待たない)。
function perfNote() {
  let G; try { G = require('../mode/rhythm-perf-gate'); } catch (e) { return; }
  let files = []; try { files = G.playChanges('origin/main'); } catch (e) { return; }
  if (files.length) say(`①' 演奏画面のプログラムが変わる(${files.length} ファイル): 重さの比べは今夜の nightly-perf で main どうしを比べる(公開は待たない。結果は明日の朝 brief に出る)`);
}

// ---- 本体 ---------------------------------------------------------------
function main() {
  const o = parse(process.argv.slice(2));
  // --help / -h は何もせず使い方だけ出す(2026-12-11 ship --help のまま公開の手順が走り、CI を待たずにマージされた)
  if (process.argv.slice(2).some(a => a === '--help' || a === '-h')) {
    const head = fs.readFileSync(__filename, 'utf8').split('\n').slice(1).filter(l => l.startsWith('//')).map(l => l.replace(/^\/\/ ?/, ''));
    const end = head.findIndex(l => l.startsWith('【'));
    console.log((end > 0 ? head.slice(0, end) : head).join('\n'));
    process.exit(0);
  }
  const slug = (git('remote', 'get-url', 'origin').out.match(/github\.com[:/]([^/]+\/[^/.]+)/) || [])[1];
  if (!slug) stop('origin が GitHub ではありません');
  const owner = slug.split('/')[0];
  let branch = git('rev-parse', '--abbrev-ref', 'HEAD').out;
  const dirty = dirtyFiles();

  // --ledger: 窓口の書類だけを、枝を作ってコミットする
  if (o.flags.has('--ledger')) {
    const other = dirty.filter(f => !isLedgerFile(f));
    if (other.length) stop(`台帳まわり以外の未コミットの変更があります(--ledger は台帳・追跡表・錠・引き継ぎメモだけ)。\n  ${other.slice(0, 6).join('\n  ')}`);
    // 取り込み忘れを無くす: 台帳の行を追跡表へ
    const s = node('tools/team/requests.js', ['sync']);
    if (!s.ok) stop(`追跡表への取り込み(todo sync)が NG。\n${tail(s.out + '\n' + s.err, 8)}`);
    const files = dirtyFiles().filter(isLedgerFile);
    if (!files.length && (branch === 'main' || branch === 'HEAD')) stop('台帳まわりに未コミットの変更がありません');
    if (o.flags.has('--dry')) { say(`試し(--dry): コミットする物 ${files.length} ファイル\n  ${files.join('\n  ')}\n題: ${o.title || ledgerTitle(git('diff', '-U0', '--', ...files).out)}\n(枝・コミット・公開はしていません)`); return; }
    if (files.length) {
      if (branch === 'main' || branch === 'HEAD') {
        const t = new Date(Date.now() + 9 * 3600000).toISOString().replace(/\D/g, '').slice(4, 14);
        branch = `claude/ledger-${t}`;
        if (!git('checkout', '-b', branch).ok) stop(`枝 ${branch} を作れません`);
      }
      git('add', '--', ...files);
      const d = git('diff', '--cached', '-U0', '--', ...files).out;
      if (!o.title) o.title = ledgerTitle(d);
      const c = git('commit', '-m', o.title);
      if (!c.ok) stop(`コミットできません。\n${tail(c.out + c.err, 6)}`);
      say(`コミット: ${o.title}(${files.length} ファイル)`);
    }
    for (const chk of ['tools/team/requests-check.js', 'tools/team/decision-lock-check.js']) {
      const r = node(chk, [], { timeout: 5 * 60000 });
      if (!r.ok) stop(`${chk} が NG(コミットは枝 ${branch} に残っています。直してもう一度 ship --ledger)。\n${tail(r.out + '\n' + r.err, 10)}`);
    }
  } else if (dirty.length) {
    stop(`未コミットの変更があります(先にコミットする。検査が書き換えた関係のないファイルは git checkout -- <ファイル> で戻す)。\n  ${dirty.slice(0, 8).join('\n  ')}${dirty.length > 8 ? `\n  ほか ${dirty.length - 8} 件` : ''}`);
  }
  if (branch === 'main' || branch === 'HEAD') stop('作業の枝にいません(git checkout -b claude/<仕事> で枝を作ってコミットしてから)');
  if (!o.title) o.title = git('log', '-1', '--format=%s').out;

  git('fetch', 'origin', 'main');
  if (!git('rev-list', '--count', 'origin/main..HEAD').out.replace(/^0$/, '')) stop('main と差がありません(公開する物がない)');

  // 増えた行の点検(ぶつかりの印・台帳の表の形)
  const bad = badAddedLines(git('diff', '-U0', 'origin/main...HEAD', '--', '.', ':(exclude)monster-hero/game-system.compiled.js', ':(exclude)monster-hero/src/game-system.jsx').out);
  if (bad.length) stop(`公開できません:\n${bad.slice(0, 6).map(b => `  ${b.file}: ${b.why} 「${b.line}」`).join('\n')}`);

  // gate(ミハリの確認が要るか)
  // 「要る」は2つ(r1205-049): マージの前に必須(needKensa)/印を切って先にマージ可(postKensa。マージしてから窓口へ知らせる)
  let needKensa = false, postKensa = false, gateText = '';
  try { const G = require('./review-gate'); const g = G.judge({}); needKensa = !!g.mergeNeed; postKensa = !!g.postNeed; gateText = G.format(g); } catch (e) { needKensa = true; gateText = 'ミハリ確認: 判定できませんでした(「要る」として扱う)'; }
  const mayMerge = !o.flags.has('--no-merge') && (!needKensa || o.val['--gate-ok']);

  say('① main を取り込む'); mergeMain();
  perfNote();
  say(`② 送る(${branch})`); push(branch);

  // PR(開いている物があれば使う)
  let pr = (gh([`repos/${slug}/pulls?state=open&head=${owner}:${encodeURIComponent(branch)}`]).json || [])[0];
  if (!pr) {
    let body = o.val['--body-file'] ? fs.readFileSync(path.resolve(ROOT, o.val['--body-file']), 'utf8') : git('log', '--reverse', '--format=- %s', 'origin/main..HEAD').out.split('\n').filter(l => !/^- origin\/main を取り込む/.test(l)).slice(0, 20).join('\n');
    if (needKensa || postKensa) body += `\n\n${gateText}`;
    const c = gh([`repos/${slug}/pulls`, '-f', `title=${o.title}`, '-f', `head=${branch}`, '-f', 'base=main', '-f', `body=${body}`]);
    if (!c.ok || !c.json || !c.json.number) stop(`PR を作れません。\n${tail(c.text, 6)}`);
    pr = c.json;
    say(`③ PR #${pr.number} を作りました`);
  } else say(`③ PR #${pr.number}(開いている物を使う)`);
  const n = pr.number;

  if (!mayMerge) {
    if (o.flags.has('--no-merge')) say(`\n止め: PR #${n} を作る所まで(--no-merge)。マージは node tools/ctx.js ship で`);
    else say(`\n${gateText}\n\nミハリ待ち: PR #${n}。報告の先頭に「【報告】ミハリ待ち PR #${n}」と書いて止まる(窓口がミハリへ回す)。\nOK が届いたら: node tools/ctx.js ship --gate-ok "<OK の出どころ>"${o.val['--done'] ? ' --done ' + o.val['--done'] : ''}`);
    return;
  }

  // gate が「要る」変更(保存データ・報酬・ランキング・新機能)は、PR の広い検査(wide-checks)が通るまでマージしない
  // (2026-12-08 r1207-012 追記3 社長の選択「案2」)。文言・見た目・データだけの変更(gate が要らない)は今までどおり待たない
  if (needKensa || postKensa) waitWideChecks(slug, n);

  // 追跡表を 完了 に(同じ PR に入れる)
  if (o.val['--done']) {
    const r = node('tools/team/requests.js', ['set', o.val['--done'], '完了', '--pr', String(n)]);
    if (!r.ok) stop(`追跡表を 完了 にできません(PR #${n} は開いたまま)。\n${tail(r.out + '\n' + r.err, 6)}`);
    if (dirtyFiles('tools/team/requests.json').length) {
      git('add', '--', 'tools/team/requests.json');
      git('commit', '-m', `追跡表: ${o.val['--done'].replace(/,/g, '・')} 完了(#${n})`);
      push(branch);
      say(`  追跡表: ${o.val['--done']} → 完了(#${n})`);
    }
  }

  // マージ(ぶつかり・main が進んだ → 取り込み直して続ける)
  say('④ マージ');
  let merged = null;
  for (let i = 0; i < 6 && !merged; i++) {
    const m = gh(['-X', 'PUT', `repos/${slug}/pulls/${n}/merge`, '-f', 'merge_method=squash']);
    if (m.ok && m.json && m.json.merged) { merged = m.json; break; }
    if (refusalKind(m.text) !== 'retry') stop(`GitHub がマージを断りました(ぶつかり以外の理由)。PR #${n} は開いたまま。\n${tail(m.text, 6)}\n→ 同じ命令を繰り返さず、この文を報告に書いて窓口へ`);
    // GitHub が「マージできるか」を計算中のことがある。少し待って確かめる
    let state = null;
    for (let k = 0; k < 4 && state === null; k++) { sleep(4); const p = gh([`repos/${slug}/pulls/${n}`]).json || {}; if (p.merged) { merged = { sha: p.merge_commit_sha }; break; } state = p.mergeable; }
    if (merged) break;
    if (state === false || i >= 1) { say(`  断られた(main が進んだ)→ 取り込み直し ${i + 1} 回目`); mergeMain(); push(branch); sleep(3); }
  }
  if (!merged) stop(`6回試してもマージできません(main の動きが速すぎる)。PR #${n} は開いたまま。数分おいて同じ命令をもう一度`);
  say(`  マージしました: #${n}`);

  // 手元を main へ・枝を片付ける
  git('fetch', 'origin', 'main');
  const co = git('checkout', '-B', 'main', 'origin/main');
  if (!co.ok) say(`  ※手元を main にできません(未コミットの変更がある): ${tail(co.err, 2)}`);
  else {
    git('branch', '-D', branch);
    // main に合わせたあと、大きい生成物3つが無い・古ければ作り直す(記録をやめたあとは git が配ってくれない。2026-12-09 r1209-005 ②)。
    // 在って最新なら1秒で終わる。build.js が --materialize を知らない古い版でも害はない(失敗は知らせるだけ)
    const m = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build.js'), '--materialize'], { cwd: ROOT, encoding: 'utf8' });
    if (m.status !== 0) say(`  ※生成物を作り直せませんでした(node tools/build.js --materialize を手で): ${tail(m.stderr || m.stdout || '', 2)}`);
  }
  gh(['-X', 'DELETE', `repos/${slug}/git/refs/heads/${branch}`]); // 残っていても害はない(失敗は気にしない)
  say('⑤ 手元を main にそろえました');

  if (o.flags.has('--wait-deploy')) waitDeploy(slug, merged.sha, Number(o.val['--wait-deploy']) || 20);
  if (postKensa) say(`\n${gateText}\n\nミハリ確認(マージ後): PR #${n} は公開の印を切ったまま main に入りました。報告の1行目に「【報告】ミハリ確認(マージ後) PR #${n}」と書く(窓口がミハリへ回す。OK のあと、印を入れる小さな PR を作る)`);
  say(`\n公開: PR #${n}「${cut(o.title, 60)}」${o.val['--done'] ? `・追跡表 ${o.val['--done']} 完了` : ''}\n本番: https://aknkakykhk-maker.github.io/monhero/ (反映まで数分)`);
}

// PR の広い検査(compiled-check.yml の wide-checks)の結果を待つ。裏で回す前提(長いと1時間ほど)。
// 通ったら戻る。落ちた・時間切れなら PR を開いたまま止まる(マージしない)。新しく送って古い回が打ち切られたら、今の版の回を待ち直す
const WIDE_WAIT_MIN = 150;
function wideChecksVerdict(runs) {
  // check-runs の並び → 'wait' | 'ok' | { ng: 結論, url }
  const r = (runs || []).filter(x => x && x.name === 'wide-checks').sort((a, b) => String(b.started_at || '').localeCompare(String(a.started_at || '')))[0];
  if (!r || r.status !== 'completed') return 'wait';
  if (r.conclusion === 'success') return 'ok';
  if (r.conclusion === 'cancelled') return 'wait';
  return { ng: r.conclusion || '不明', url: r.html_url || '' };
}
function waitWideChecks(slug, n) {
  say(`③' 広い検査(wide-checks)を待つ: gate が要る変更なので、通るまでマージしない(最大 ${WIDE_WAIT_MIN} 分)`);
  const until = Date.now() + WIDE_WAIT_MIN * 60000;
  let last = '';
  while (Date.now() < until) {
    const pr = gh([`repos/${slug}/pulls/${n}`]).json || {};
    const sha = pr.head && pr.head.sha;
    if (sha) {
      const v = wideChecksVerdict((gh([`repos/${slug}/commits/${sha}/check-runs?check_name=wide-checks&per_page=20`]).json || {}).check_runs);
      if (v === 'ok') { say(`  広い検査: 通った(${sha.slice(0, 8)})`); return; }
      if (v !== 'wait') stop(`広い検査(wide-checks)が通りません(${v.ng})。PR #${n} は開いたまま・マージしていません。\n  ${v.url}\n→ 落ちた検査を直してコミットし、もう一度 ship(「新しく落ちた」だけが数えられる。元から落ちる・不安定な物は数えない)`);
      if (last !== sha) { say(`  待っています(${sha.slice(0, 8)}・30秒ごとに見る)`); last = sha; }
    }
    sleep(30);
  }
  stop(`広い検査(wide-checks)が ${WIDE_WAIT_MIN} 分で終わりません。PR #${n} は開いたまま・マージしていません。数分おいて同じ命令をもう一度`);
}

// 本番の公開(main の Actions)が終わるまで待つ。裏で回す前提(終わると会話に知らせが届く)
function waitDeploy(slug, sha, minutes) {
  if (!sha) { say('  ※マージの版が分からないので、公開の待ちは省きます'); return; }
  say(`⑥ 本番の公開を待つ(最長 ${minutes} 分)`);
  const until = Date.now() + minutes * 60000;
  while (Date.now() < until) {
    const runs = ((gh([`repos/${slug}/actions/runs?head_sha=${sha}&per_page=10`]).json || {}).workflow_runs) || [];
    if (runs.length && runs.every(r => r.status === 'completed')) {
      const ng = runs.filter(r => r.conclusion !== 'success' && r.conclusion !== 'skipped');
      say(ng.length ? `  公開の Actions が NG: ${ng.map(r => `${r.name}=${r.conclusion} ${r.html_url}`).join(' / ')}` : '  公開の Actions は成功');
      return;
    }
    sleep(30);
  }
  say(`  ${minutes} 分たっても終わりません(後から来た公開に取り消されたことがある。node tools/ctx.js patrol で main の CI を見る)`);
}

if (require.main === module) {
  try { main(); } catch (e) {
    if (e instanceof Stop) { console.error(`\nNG(ship): ${e.message}`); process.exit(1); }
    throw e;
  }
}
module.exports = { parse, badAddedLines, ledgerTitle, refusalKind, isLedgerFile, statusFiles, wideChecksVerdict };
