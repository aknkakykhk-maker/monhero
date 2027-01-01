#!/usr/bin/env node
// 公開を1回の命令で最後までやる: main の取り込み → 送る(やり直しつき) → PR → マージ(ぶつかったら取り込み直して続ける) → 手元を main へ。
//
//   node tools/ctx.js ship "<PR の題>"                       … いまの枝(コミット済み)を公開まで進める
//   node tools/ctx.js ship "<題>" --after-pr 12345           … 窓口指定の先行PRを最大15分待つ。取り込まれた後に初めて自分の枝を更新して送る
//   node tools/ctx.js ship "<題>" --done r1205-043,r1205-044 … マージの直前に追跡表を 完了 にして同じ PR に入れる(窓口の「追跡表だけの PR」を無くす)
//   node tools/ctx.js ship "<題>" --body-file <ファイル>      … PR の本文(無ければコミットの件名の並び)
//   node tools/ctx.js ship "<題>" --gate-ok "<ミハリの OK の出どころ>"  … gate が「要る」の PR を、ミハリの OK のあとにマージする
//   表を手動で更新した場合は --queue-owner "表の担当名" を付ける。
//   node tools/ctx.js ship "<題>" --urgent "<理由>"           … 検査の順番(ci-turn.js)の先頭に並ぶ(期限つき・急ぎの直し)
//   node tools/ctx.js ship "<題>" --red-ok "<理由>"           … 速い検査が赤でも送る(main でも赤、など。急ぎは --urgent だけでよい)
//   node tools/ctx.js ship "<題>" --no-merge                 … PR を作る所まで(社長の止め絵待ちなど)
//   node tools/ctx.js ship "<題>" --wait-deploy [分]          … マージのあと、本番の公開(Actions)が終わるまで待って結果を出す(既定20分)
//   node tools/ctx.js ship --ledger --dry                    … 窓口: 何をコミットするか・題だけ出す(枝・コミット・公開はしない)
//   node tools/ctx.js ship --ledger ["<題>"]                 … 窓口: 台帳・追跡表・錠・引き継ぎメモの変更を1本で準備。初回も自分の行を登録し、順番を確認して送る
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
function dirtyFiles(...paths) {
  const r = spawnSync('git', ['status', '--porcelain', ...(paths.length ? ['--', ...paths] : [])],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.error || r.status !== 0) stop('作業中の変更を確認できません。git status を確認してください');
  return statusFiles(r.stdout);
}
const tail = (s, n = 12) => String(s || '').split('\n').slice(-n).join('\n');

// ---- 引数 -------------------------------------------------------------
function parse(argv) {
  const VAL = ['--urgent', '--red-ok', '--queue-owner', '--done', '--body-file', '--gate-ok', '--after-pr'];
  const o = { title: '', flags: new Set(), val: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (VAL.includes(a)) {
      const v = argv[++i];
      if (a in o.val || !v?.trim() || v.trim().startsWith('-')) stop(`${a} の値を1つ指定してください`);
      if (a === '--after-pr' && !/^[1-9]\d{0,8}$/.test(v)) stop('--after-pr は先行PRの番号を1件だけ指定してください');
      o.val[a] = v;
      continue;
    }
    if (a.startsWith('-')) {
      if (!['--ledger', '--dry', '--no-merge', '--wait-deploy'].includes(a) || o.flags.has(a))
        stop(`知らない指定または重複した指定です: ${a}`);
      o.flags.add(a);
      if (a === '--wait-deploy' && /^\d+$/.test(argv[i + 1] || '')) o.val[a] = argv[++i];
      continue;
    }
    o.title = o.title ? o.title + ' ' + a : a;
  }
  if (o.flags.has('--dry') && !o.flags.has('--ledger')) stop('--dry は --ledger と一緒に指定してください');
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
// 同じ作業場所の控えは、順番を取った枝・先端と一致するときだけ使う。
function turnReceipt(branch, sha, read = fs.readFileSync) {
  let who;
  try { who = JSON.parse(read(path.join(__dirname, '../out/merge-turn.json'), 'utf8')); }
  catch { stop('送信前に merge-turn.js で順番を確認してください。手で表を更新した場合は --queue-owner "担当" が必要です'); }
  if (who?.ref !== branch || who.sha !== sha || !who.owner || !who.id)
    stop('作業枝と順番を取った版が違います。最新の検査後、処理中の自分の行を merge-turn.js refresh で更新してください');
  return who;
}

const ciTurn = require('./ci-turn');
function push(branch, confirmTurn, urgent, slug, pr, redOk) {
  let last = '';
  confirmTurn();
  // 検査が使う台が18台に収まるまで待つ(2台は公開のために空ける・ci-turn.js)
  const me = { ref: branch, sha: localHead(branch), kind: urgent ? '急ぎ' : 'ふつう', why: urgent };
  if (pr?.head.sha === me.sha) return false; // 同じ版で承認だけ取り直す時は、印を動かさない
  let wide;
  try { const g = ciTurn.gate({ urgent, redOk }); wide = ciTurn.wait({ ...me, gate: g.how, checks: g.wide ?? ciTurn.planned() }); } catch (e) { stop(e.message); }
  let sent = false;
  try { send(); sent = true; return wide; } finally { if (!sent) ciTurn.release(me); }
  function send() {
    for (let i = 0; i < 5; i++) {
      if (i) { say(`  送り直し ${i} 回目(${2 ** i} 秒待ち)`); sleep(2 ** i); }
      confirmTurn();
      if (localHead(branch) !== me.sha) stop('検査の順番待ちの間に手元の版が変わりました');
      if (pr) {
        try { ciTurn.markPr(slug, pr, branch, wide); } catch (e) { stop(e.message); }
      }
      const r = run('git', ['push', '-u', 'origin', branch], { timeout: 180000 });
      if (r.ok) {
        if (pr) pr.head.sha = me.sha; // このあと追跡表などを送るときの照合元
        return;
      }
      last = r.timedOut ? '時間切れ(180秒)' : tail(r.err, 4);
      // main が進んだ・枝が食い違う のは送り直しても同じ
      if (/non-fast-forward|fetch first|rejected/.test(r.err)) stop(`送れません(枝が origin と食い違っています)。\n${last}\n→ git pull --rebase origin ${branch} か、枝を作り直してからもう一度`);
    }
    stop(`送れません(5回試しました)。\n${last}\n→ 通信の不調です。数分おいて同じ命令をもう一度(コミットは手元に残っています)`);
  }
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
  // --help / -h は何もせず使い方だけ出す(2026-12-11 ship --help のまま公開の手順が走り、CI を待たずにマージされた)
  if (process.argv.slice(2).some(a => a === '--help' || a === '-h')) {
    const head = fs.readFileSync(__filename, 'utf8').split('\n').slice(1).filter(l => l.startsWith('//')).map(l => l.replace(/^\/\/ ?/, ''));
    const end = head.findIndex(l => l.startsWith('【'));
    console.log((end > 0 ? head.slice(0, end) : head).join('\n'));
    process.exit(0);
  }
  const o = parse(process.argv.slice(2));
  const slug = (git('remote', 'get-url', 'origin').out.match(/github\.com[:/]([^/]+\/[^/.]+)/) || [])[1];
  if (!slug) stop('origin が GitHub ではありません');
  const owner = slug.split('/')[0];
  if (o.val['--after-pr'] && (o.flags.has('--ledger') || o.val['--gate-ok']))
    stop('順番待ちは通常の作業枝で、事前の確認を持ち越さずに使ってください');
  let branch = git('rev-parse', '--abbrev-ref', 'HEAD').out;
  if (branch === 'chappy/beat-quest-handoff') stop('引き継ぎの枝からは公開できません');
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
  if (!branch || branch === 'main' || branch === 'HEAD') stop('作業の枝にいません(git checkout -b claude/<仕事> で枝を作ってコミットしてから)');
  if (!o.title) o.title = git('log', '-1', '--format=%s').out;

  // 担当者が順番を指定したときだけ待つ。先行PRの変更や他人の枝の操作はしない。
  const before = localHead(branch);
  const afterPr = Number(o.val['--after-pr']);
  const prior = afterPr ? waitForTurn(slug, branch, afterPr) : null;
  if (localHead(branch) !== before) stop('順番待ちの間に手元の版が変わりました');
  if (!git('fetch', 'origin', 'main').ok) stop('main の取得に失敗しました');
  if (prior && !git('merge-base', '--is-ancestor', prior, 'origin/main').ok)
    stop('先行PRの取り込みを origin/main で確認できません');
  const lookup = `repos/${slug}/pulls?state=open&head=${owner}:${encodeURIComponent(branch)}`;
  const existing = readGitHub(lookup);
  if (!Array.isArray(existing) || existing.length > 1) stop('同じ枝のPRを一意に確認できません');
  let pr = existing[0];
  if (pr) {
    if (pr.base?.ref !== 'main' || pr.head?.repo?.full_name !== slug || pr.head.ref !== branch ||
        !pr.number || !/^[a-f0-9]{40}$/.test(pr.head.sha) || !git('merge-base', '--is-ancestor', pr.head.sha, before).ok)
      stop('既存PRの対象・枝・手元との対応を確認してください');
    if (!o.flags.has('--no-merge') && held(pr)) stop('保留・下書きのPRです。更新だけなら --no-merge で');
  }
  if (!git('rev-list', '--count', 'origin/main..HEAD').out.replace(/^0$/, '')) stop('main と差がありません(公開する物がない)');

  // 増えた行の点検(ぶつかりの印・台帳の表の形)
  const added = git('diff', '-U0', 'origin/main...HEAD', '--', '.', ':(exclude)monster-hero/game-system.compiled.js', ':(exclude)monster-hero/src/game-system.jsx');
  if (!added.ok) stop('増えた行を点検できません');
  const bad = badAddedLines(added.out);
  if (bad.length) stop(`公開できません:\n${bad.slice(0, 6).map(b => `  ${b.file}: ${b.why} 「${b.line}」`).join('\n')}`);

  say('① main を取り込む'); mergeMain();
  // コミットの時刻が、手元で試したときと別の分になることがある。
  const clock = require('../site-time');
  const version = path.join(ROOT,clock.version);
  if (!fs.existsSync(version) || JSON.parse(fs.readFileSync(version,'utf8')).build!==clock.asJst(clock.at('HEAD'))) {
    const b = node('tools/build.js',['--from-parts']);
    if (!b.ok) stop('配信時刻を合わせられません '+tail(b.err||b.out,5));
    const c = node('tools/build.js',['--check']);
    if (!c.ok) stop('正規ビルドと一致しません '+tail(c.err||c.out,5));
  }
  const release = require('../site-release');
  release.verifyBase('origin/main',release.verifyInputs());

  // gate(ミハリの確認が要るか。取り込んだあとに判定する)
  // 「要る」は2つ(r1205-049): マージの前に必須(needKensa)/印を切って先にマージ可(postKensa。マージしてから窓口へ知らせる)
  const gate = require('./review-gate');
  const g = gate.judge({});
  const needKensa = g.mergeNeed;
  let postKensa = g.postNeed, gateText = gate.format(g);
  const approved = o.val['--gate-ok']?.trim();
  if (needKensa && approved && o.val['--done']) stop('確認した版を保つため --done を外し、追跡表は窓口でまとめて更新してください');
  if (needKensa && approved && (localHead(branch) !== before || pr?.head.sha !== before))
    stop('確認後に版が変わったか、確認対象のPRがありません。--no-merge で送り、ミハリにその版の確認を頼んでください');
  const mayMerge = !o.flags.has('--no-merge') && (!needKensa || approved);
  // 送信の途中で担当が交代しても、先に動いた処理が後任の控えを使わないようにする。
  let who = o.val['--queue-owner'] ? { owner: o.val['--queue-owner'] } : null;
  const confirmTurn = () => {
    const sha = localHead(branch);
    if (!who) who = turnReceipt(branch, sha);
    try { who = require('./merge-queue').checkTurn(readGitHub, slug, branch, sha, pr?.number, who); }
    catch (e) { stop('最終送信の順番を確認できません。' + e.message); }
    if (localHead(branch) !== sha) stop('順番の確認中に手元の版が変わりました');
  };

  perfNote();
  const urgent = o.val['--urgent'], redOk = o.val['--red-ok'];
  say(`② 送る(${branch})`); const wide = push(branch, confirmTurn, urgent, slug, pr, redOk);

  // PR(開いている物があれば使う)
  if (!pr) {
    let body = o.val['--body-file'] ? fs.readFileSync(path.resolve(ROOT, o.val['--body-file']), 'utf8') : git('log', '--reverse', '--format=- %s', 'origin/main..HEAD').out.split('\n').filter(l => !/^- origin\/main を取り込む/.test(l)).slice(0, 20).join('\n');
    if (needKensa || postKensa) body += `\n\n${gateText}`;
    confirmTurn();
    const c = gh([`repos/${slug}/pulls`, '-f', `title=${o.title}`, '-f', `head=${branch}`, '-f', 'base=main', '-f', `body=${ciTurn.marked(body, wide)}`]);
    if (!c.ok || !c.json || !c.json.number) stop(`PR を作れません。\n${tail(c.text, 6)}`);
    pr = c.json;
    say(`③ PR #${pr.number} を作りました。merge-turn.js link で自分の行に記録してください`);
    if (mayMerge) confirmTurn();
  } else say(`③ PR #${pr.number}(開いている物を使う)`);
  const n = pr.number;

  if (!mayMerge) {
    if (o.flags.has('--no-merge')) say(`\n止め: PR #${n} を作る所まで(--no-merge)。マージは node tools/ctx.js ship で`);
    else say(`\n${gateText}\n\nミハリ待ち: PR #${n}。報告の先頭に「【報告】ミハリ待ち PR #${n}」と書いて止まる(窓口がミハリへ回す)。\nOK が届いたら: node tools/ctx.js ship --gate-ok "<OK の出どころ>"`);
    return;
  }

  // 追跡表の変更も含めた最後の版で CI を待つ。ひとつ前の版の完了を待ってから送り直さない。
  if (o.val['--done']) {
    const r = node('tools/team/requests.js', ['set', o.val['--done'], '完了', '--pr', String(n)]);
    if (!r.ok) stop(`追跡表を 完了 にできません(PR #${n} は開いたまま)。\n${tail(r.out + '\n' + r.err, 6)}`);
    if (dirtyFiles('tools/team/requests.json').length) {
      if (!git('add', '--', 'tools/team/requests.json').ok ||
          !git('commit', '-m', `追跡表: ${o.val['--done'].replace(/,/g, '・')} 完了(#${n})`).ok) stop('追跡表をコミットできません');
      push(branch, confirmTurn, urgent, slug, pr, redOk);
      say(`  追跡表: ${o.val['--done']} → 完了(#${n})`);
    }
  }

  // 取り込み直しても待ちの上限は延ばさない。PUT のたびにその版の CI を確かめる。
  say(`④ CI とマージ (再送を含めて最大 ${WIDE_WAIT_MIN} 分待つ)`);
  const until = Date.now() + WIDE_WAIT_MIN * 60000;
  let merged = null, mergedHead;
  for (let i = 0; i < 6 && !merged; i++) {
    const sha = localHead(branch);
    say(`  PR #${n} の検査を確認中 (${sha.slice(0, 8)})`);
    let state = 'wait';
    while (Date.now() < until && state === 'wait') {
      state = checkPrCi(slug, n, branch, sha);
      if (state === 'wait') sleep(30);
    }
    if (Date.now() >= until || state === 'wait') stop(`PR #${n} の CI 待ちが時間切れです`);
    if (localHead(branch) !== sha) stop('待機中に手元の版が変わりました');
    const used = state === 'ok' && require('./pr-ci').reusedLine(readGitHub, slug, sha);
    if (used) say(`  ${used}`);
    if (state === 'conflict') {
      if (i === 5) break;
      say('  ぶつかりを検知 → main を取り込み直し、送った版の CI を再確認');
      mergeMain();
      if (localHead(branch) === sha) stop('main に取り込む変更がありません。PR の状態を確認してください');
      // 保存などの要確認部分が増えたら、以前の OK で続行しない。
      const after = gate.judge({});
      if (needKensa || after.mergeNeed)
        stop('取り込み後の版でミハリの確認が必要です。ship --no-merge で更新し、再確認を頼んでください。');
      push(branch, confirmTurn, urgent, slug, pr, redOk);
      if (after.postNeed) { postKensa = true; gateText = gate.format(after); }
      continue;
    }
    if (state !== 'ok') stop('CI の結果が分かりません');
    confirmTurn();
    const m = gh(['-X', 'PUT', `repos/${slug}/pulls/${n}/merge`, '-f', 'merge_method=squash', '-f', `sha=${sha}`]);
    if (m.ok && m.json && m.json.merged) { merged = m.json; mergedHead = sha; break; }
    if (refusalKind(m.text) !== 'retry') stop(`GitHub がマージを断りました(ぶつかり以外の理由)。PR #${n} は開いたまま。\n${tail(m.text, 6)}\n→ 同じ命令を繰り返さず、この文を報告に書いて窓口へ`);
    if (i < 5) sleep(4); // GitHub の再計算後に PR・版・CI すべてを見直す
  }
  if (!merged) stop(`6回試してもマージできません(main の動きが速すぎる)。PR #${n} は開いたまま。数分おいて同じ命令をもう一度`);
  say(`  マージしました: #${n}`);

  // 手元を main へ・枝を片付ける
  const stable = git('fetch', 'origin', 'main').ok && git('rev-parse', '--abbrev-ref', 'HEAD').out === branch &&
    git('rev-parse', '--verify', 'HEAD').out === mergedHead && !dirtyFiles().length &&
    (!git('show-ref', '--verify', '--quiet', 'refs/heads/main').ok || git('merge-base', '--is-ancestor', 'refs/heads/main', 'origin/main').ok) &&
    /^[a-f0-9]{40}$/.test(merged.sha) && git('merge-base', '--is-ancestor', merged.sha, 'origin/main').ok;
  if (!stable || !git('checkout', '-B', 'main', 'origin/main').ok) {
    say('  ※マージ済み。先端や同期を確認できないため、枝の片付けは保留します');
  } else {
    // マージ後に誰かが積んだ版は消さない。ローカル・リモートとも同じ版のときだけ削除。
    const ref = 'refs/heads/' + branch;
    if (!git('update-ref', '-d', ref, mergedHead).ok ||
        !git('push', '--force-with-lease=' + ref + ':' + mergedHead, 'origin', ':' + ref).ok)
      say('  ※枝の片付けを確認してください(更新済み・削除済み・権限不足など)');
    say('⑤ 手元を main にそろえました');
    // main に合わせたあと、大きい生成物3つが無い・古ければ作り直す(記録をやめたあとは git が配ってくれない。2026-12-09 r1209-005 ②)。
    // 在って最新なら1秒で終わる。build.js が --materialize を知らない古い版でも害はない(失敗は知らせるだけ)
    const m = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build.js'), '--materialize'], { cwd: ROOT, encoding: 'utf8' });
    if (m.status !== 0) say(`  ※生成物を作り直せませんでした(node tools/build.js --materialize を手で): ${tail(m.stderr || m.stdout || '', 2)}`);
  }
  if (o.flags.has('--wait-deploy')) waitDeploy(slug, merged.sha, Number(o.val['--wait-deploy']) || 20);
  if (postKensa) say(`\n${gateText}\n\nミハリ確認(マージ後): PR #${n} は公開の印を切ったまま main に入りました。報告の1行目に「【報告】ミハリ確認(マージ後) PR #${n}」と書く(窓口がミハリへ回す。OK のあと、印を入れる小さな PR を作る)`);
  say(`\nマージ済み: PR #${n}「${cut(o.title, 60)}」${o.val['--done'] ? `・追跡表 ${o.val['--done']} 完了` : ''}\n本番: https://aknkakykhk-maker.github.io/monhero/ (反映まで数分)`);
}

// ミハリの確認要否にかかわらず、いま送った版の PR 検査を必須にする。
const WIDE_WAIT_MIN = 150;
function wideChecksVerdict(runs) {
  // check-runs の並び → 'wait' | 'ok' | { ng: 結論, url }
  const r = (runs || []).filter(x => x && x.name === 'wide-checks').sort((a, b) => String(b.started_at || '').localeCompare(String(a.started_at || '')))[0];
  if (!r || r.status !== 'completed') return 'wait';
  if (r.conclusion === 'success') return 'ok';
  if (r.conclusion === 'cancelled') return 'wait';
  return { ng: r.conclusion || '不明', url: r.html_url || '' };
}
function localHead(branch) {
  const sha = git('rev-parse', '--verify', 'HEAD').out;
  if (!/^[a-f0-9]{40}$/.test(sha) || git('rev-parse', '--abbrev-ref', 'HEAD').out !== branch || dirtyFiles().length) stop('手元の枝・版・未コミットの変更を確認してください');
  return sha;
}
function readGitHub(url) {
  const r = gh([url]);
  if (!r.ok || !r.json) stop(`GitHub の状態が読めません: ${url}\n${tail(r.text, 3)}`);
  return r.json;
}
function held(pr) {
  const hold = /【保留|【β公開の日にマージ】|マージ(?:しない|禁止|を止め|を保留)|\bdo not merge\b/i;
  return pr.draft || /【[^【】]*マージ保留】|連絡待ち/.test(pr.title || '') ||
    hold.test(pr.title || '') || hold.test(pr.body || '');
}
// 先行の1本だけ照合。自分自身・別の枝への差し替え・保留・失敗・取り下げは窓口に戻す。
// main に入ったことが分かっても、検査の成功が確認できなければ次を送らない。
function waitForTurn(slug, branch, n, get = readGitHub, pause = sleep, now = Date.now, log = say) {
  const until = now() + 15 * 60000;
  const repo = `repos/${slug}`;
  let head;
  log(`先行 PR #${n} のマージと検査を確認中 (最大15分)`);
  while (now() < until) {
    const p = get(`${repo}/pulls/${n}`);
    if (p.number !== n || p.base?.ref !== 'main' || p.head?.repo?.full_name !== slug ||
        !p.head.ref || p.head.ref === branch || !/^[a-f0-9]{40}$/.test(p.head.sha) ||
        (head && (p.head.sha !== head.sha || p.head.ref !== head.ref)) || held(p))
      stop(`先行 PR #${n} の対象・版・保留を確認してください`);
    head = p.head;
    const merged = p.state === 'closed' && p.merged === true && /^[a-f0-9]{40}$/.test(p.merge_commit_sha);
    if (!merged && p.state !== 'open') stop(`先行 PR #${n} は取り込まれていません`);
    const state = ciState(repo, n, head.ref, head.sha, get, merged ? null : p);
    if (state === 'conflict') stop(`先行 PR #${n} の取り込み直しが必要です`);
    if (merged && state === 'ok' && now() < until) return p.merge_commit_sha;
    pause(30);
  }
  stop(`先行 PR #${n} を15分以内に確認できません。窓口で順番を見直してください`);
}
function checkPrCi(slug, n, branch, sha, get = readGitHub) {
  const repo = `repos/${slug}`;
  const pr = get(`${repo}/pulls/${n}`);
  if (held(pr)) stop('下書き・保留の PR はマージできません');
  if (pr.state !== 'open' || pr.number !== n || pr.base?.ref !== 'main' || pr.head?.repo?.full_name !== slug || pr.head?.ref !== branch || pr.head.sha !== sha)
    stop(`PR #${n} が閉じたか、対象の枝・版が変わりました`);
  return ciState(repo, n, branch, sha, get, pr);
}
function ciState(repo, n, branch, sha, get, pr) {
  const list = get(`${repo}/actions/workflows/compiled-check.yml/runs?event=pull_request&head_sha=${sha}&per_page=100`);
  if (!Array.isArray(list.workflow_runs) || list.total_count !== list.workflow_runs.length) stop('CI の一覧が不完全です');
  if (list.workflow_runs.some(r => !Number.isSafeInteger(r.run_number) || r.run_number < 1 ||
      !Number.isSafeInteger(r.run_attempt) || r.run_attempt < 1)) stop('CI の実行順と再実行の回数を確認できません');
  const run = list.workflow_runs.sort((a, b) => b.run_number - a.run_number)[0];
  if (run) {
    // マージ後に枝が消えると pull_requests が空になる。先行PRのマージ確認後だけ、
    // 同じリポジトリの同じ枝・同じ先端SHA・最新のPR実行であることを照合して使う。
    const match = run.pull_requests?.some(p => p.number === n && p.head?.sha === sha);
    const removed = !pr && run.pull_requests?.length === 0 && run.head_repository?.full_name === repo.slice(6);
    if (!run.id || run.event !== 'pull_request' || run.head_sha !== sha || run.head_branch !== branch ||
        (!match && !removed)) stop('最新の CI がこの PR のものか確認できません');
    // 赤い台が1つ終わったら、全部の終わりを待たずに知らせる(回は止めない)
    if (run.status !== 'completed') {
      const early = require('./early-red'), jobs = get(`${repo}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`)?.jobs;
      if (early.redJobs(run, jobs).length) stop(early.report(repo.slice(6), n, run, jobs));
    }
    if (run.status === 'completed' && run.conclusion !== 'success') stop(`PR #${n} の CI は ${run.conclusion}: ${run.html_url}`);
  }
  // main が進んで衝突したら、通っても使えない回の完了を待たない。計算中(null)なら待つ。
  if (pr && (pr.mergeable === false || pr.mergeable_state === 'behind')) return 'conflict';
  if ((pr && pr.mergeable !== true) || run?.status !== 'completed') return 'wait';
  if (pr && ['blocked', 'unstable', 'draft'].includes(pr.mergeable_state))
    stop(`PR #${n} の保護・承認・追加の検査を確認してください (${pr.mergeable_state})`);
  const { jobs, total_count } = get(`${repo}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`);
  if (!Array.isArray(jobs) || total_count !== jobs.length) stop('CI の仕事の一覧が不完全です');
  if (wideChecksVerdict(jobs) !== 'ok') stop('広い検査の成功を確認できません');
  const required = ['build', 'wide-checks', ...[1, 2, 3, 4].map(i => `wide-checks-shard (${i})`)];
  for (const name of required) {
    const found = jobs?.filter(j => j.name === name) || [];
    const j = found[0];
    if (found.length !== 1 || j.run_id !== run.id || j.head_sha !== sha || j.status !== 'completed' || j.conclusion !== 'success' ||
        !Number.isSafeInteger(j.run_attempt) || j.run_attempt < 1 || j.run_attempt > run.run_attempt)
      stop(`PR #${n} の ${name} の成功を確認できません: ${run.html_url}`);
  }
  // 失敗した組だけの再実行では、成功済みの組は以前の attempt のまま。latest の全件が
  // 同一版で成功し、今回の結果も含むこと。全件が古い応答や再実行中の応答では進まない。
  if (!jobs.some(j => required.includes(j.name) && j.run_attempt === run.run_attempt))
    stop('最新の再実行の結果がありません');
  return 'ok';
}

// 本番の公開(main の Actions)が終わるまで待つ。裏で回す前提(終わると会話に知らせが届く)
function waitDeploy(slug, sha, minutes) {
  const { checkDeploy } = require('./ship-deploy');
  const until = Date.now() + minutes * 60000;
  const cache = new Map();
  say(`⑥ マージ済み。本番の公開を確認中(最長 ${minutes} 分)`);
  while (sha && Date.now() < until) {
    const result = checkDeploy(slug, sha, readGitHub, cache);
    if (result.state === 'ok') { say(result.message); return; }
    if (result.state === 'failed') { say(result.message); break; }
    sleep(30);
  }
  console.error('マージ済み・公開は未確認。ship を再実行せず、窓口で main の Actions を確認してください');
  process.exitCode = 1;
}

if (require.main === module) {
  try { main(); } catch (e) {
    if (e instanceof Stop) { console.error(`\nNG(ship): ${e.message}`); process.exit(1); }
    throw e;
  }
}
module.exports = { turnReceipt, parse, badAddedLines, ledgerTitle, refusalKind, isLedgerFile, statusFiles, wideChecksVerdict, checkPrCi, waitForTurn };
