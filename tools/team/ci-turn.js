#!/usr/bin/env node
// 検査の順番: 検査が使う台を合わせて18台までにし、残りの2台を本番の公開のために必ず空ける。公開が PR の検査に待たされるのを防ぐ。
//
//   node tools/ctx.js ci-turn                         … 今の様子(動いている検査・並んでいる枝・道具を通さなかった push の数)
//   node tools/ctx.js ci-turn push ["PR の題"] [--body-file <ファイル>] … 空くのを待って、いまの枝を送る。PR が無く題があれば作る
//   node tools/ctx.js ci-turn rerun <PR番号>           … 空くのを待って、落ちた検査だけを回し直す
//   node tools/ctx.js ci-turn watch [PR番号] [--all]    … 赤い台が1つ終わった時点で、赤い検査の名前を出して終わる(--all は全部の台がそろうまで待つ)
//   どれも --urgent "<理由>" で列の先頭へ(期限つき・急ぎの直し)。空きが出るまで待つのは同じ。--batch はまとめの PR(急ぎの次)
//   push の前に速い検査(1〜5分)を確かめる(push-gate.js)。赤を承知で送るなら --red-ok "<理由>"。
//   ship と merge-batch --make は、自分でこの順番を通る。30分待っても空かなければ止まって知らせる(打ち直せば元の順番に戻る)。
//   長く待つことがあるので、会話からは Bash の run_in_background で打つ。
//
// 【なぜあるか】(2026-12-22 窓口が決めた案1)
// 直近38回の公開は中央10.4分・10回に1回は18分。1分以上待たされたのは、どれも PR の検査が重なって台(同時に約20)が埋まっていた時だった。
// はじめは「PR 3本まで・公開の間は待つ」にしたが、公開中の8分間、20台のうち1〜3台しか動いていないのに4本が待っていた。それで台の数で決める。
// 【数え方】動いている回の終わっていない仕事 = 1台ずつ(同時起動の上限を超えた待機分を除く)。送る PR は1本6台(build・広い検査4台・site-compare)、束は10台、重い直しは12台、回し直しは落ちた仕事の数。
// 【順番】引き継ぎの枝の ci-turn.json に並ぶ。先頭から空きの数だけが進めるので、空いた瞬間に一斉には送られない。
// 進んだ人は「許可」に残り、GitHub に検査が現れるまでの5分は、その分の台を使っていると数える。許可に無い検査が、道具を通さなかった push。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { ROOT } = require('./lib');

const SLUG = 'aknkakykhk-maker/monhero';
const FILE = 'docs/progress/beat-quest-handoff/ci-turn.json';
const CAP = 18;            // 同時に動くのは約20台。残りは公開の分
const COST = 6;            // PR の検査1本が使う台
const BATCH_REF = /^claude\/(merge-batch|batch)-/; // 束の枝。広い検査を8台で回す(tools/ci/shard-count.sh と同じ形にする)
const costOf = ref => (BATCH_REF.test(ref || '') ? COST + 4 : COST);
const WIDE_MARK = '<!-- 検査の台 10 -->'; // PR の本文に入れる印(tools/ci/shard-count.sh が読む)
const WIDE_COST = 12;      // 広い検査10台+build+照合。18台のうち6台(ふつうの直し1本分)は残る
const WIDE_MIN = 600;      // 小分けした後の、CI で選ばれた本数
const MIN = 60000;
const HOLD = 5 * MIN;      // 許可してから検査が GitHub に現れるまで
const DEAD = 12 * MIN;     // 知らせ(4分ごと)が途切れた並びは、いない物として飛ばす
const KEEP = 90 * MIN;     // 途切れても、この間に打ち直せば元の順番に戻る
const WIDE_WAIT = 5 * MIN;
const ALERT = 30 * MIN;
const STALE = { pull_request: 170 * MIN, push: 60 * MIN, schedule: 240 * MIN, workflow_dispatch: 240 * MIN }; // これより長く「動いている」回は壊れているとみなして数えない
const RANK = { 急ぎ: 0, まとめ: 1, ふつう: 2 };
class TurnStop extends Error {}

const empty = now => ({ 始め: now, 並び: [], 許可: [] });
function readTable(text, now) {
  const t = JSON.parse(text);
  if (!t || !Array.isArray(t['並び']) || !Array.isArray(t['許可'])) throw Error('検査の順番の表の形が違います');
  return { 始め: Number(t['始め']) || now, 並び: t['並び'], 許可: t['許可'] };
}
// GitHub は max-parallel の外で待つ台も queued として返す。初回の予約と10台の組が
// 確認できるときだけ、同時には動けない待機分を引く。実際に動いている台は引かない。
// 道具を通さなかった回も、10台の印が付く所(この道具)を1度も通っていない枝なら、ふつうの台数しか同時に動かない。
// 前は12台と数えていたので、素の push が続くと、順番を守る人だけが30分待っても送れなかった(2026-12-31 23時。実際は4台ずつの回を74台と数えた)。
function waitingOutsideLimit(r, grants) {
  if (r.event !== 'pull_request' || r.run_attempt !== 1 || !r.head_sha) return 0;
  const grant = grants.find(g => !g['取消'] && g['枝'] === r.head_branch && g['先端'] === r.head_sha);
  // 印は PR の本文に残る。前に重い直しの予約を取った枝は、今回の予約が無くても10台で動くかもしれないので全部数える
  if (grant ? grant['台'] !== costOf(r.head_branch) : grants.some(g => g['枝'] === r.head_branch && g['台'] > costOf(r.head_branch))) return 0;
  const shards = (r.jobs || []).filter(j => /^wide-checks-shard \(([1-9]|10)\)$/.test(j.name));
  if (shards.length !== 10 || new Set(shards.map(j => j.name)).size !== 10) return 0;
  const left = shards.filter(j => j.status !== 'completed');
  const limit = costOf(r.head_branch) - 2; // build と site-compare は別に数える
  return Math.min(left.filter(j => j.status === 'queued').length, Math.max(0, left.length - limit));
}
// 動いている検査が使う台: 枝の名前(夜の検査は回の番号)→ 台の数。run.jobs は、その回の仕事の一覧。本番の公開(main への push)は数えない
function running(runs, now, grants = []) {
  const live = runs.filter(r => r.status !== 'completed' && now - Date.parse(r.run_started_at || r.created_at) < (STALE[r.event] || 0));
  const used = {};
  for (const r of live) {
    if (r.event === 'push') continue;
    const key = r.event === 'pull_request' ? r.head_branch : `夜の検査 ${r.id}`;
    // 始まったばかりで仕事がまだ見えない回は、1本分とみなす。仕事の切れ目で0に見える時も1台は残す
    const n = r.jobs && r.jobs.length ? Math.max(1, r.jobs.filter(j => j.status !== 'completed').length - waitingOutsideLimit(r, grants)) : costOf(r.head_branch);
    used[key] = Math.max(used[key] || 0, n); // 同じ枝の古い回は GitHub が打ち切る
  }
  return { main: live.some(r => r.event === 'push' && r.head_branch === 'main'), used };
}
const sum = o => Object.values(o).reduce((x, y) => x + y, 0);
const alive = (t, now) => t['並び'].filter(w => now - w['知らせ'] < DEAD).sort((a, b) => RANK[a['種類']] - RANK[b['種類']] || a['時刻'] - b['時刻'] || (a['枝'] < b['枝'] ? -1 : 1));

// 今の表と検査の様子から、自分が進めるかを決める(純粋な関数)。table は書き戻す新しい表
function decide(table, live, me, now) {
  const t = structuredClone(table);
  t['並び'] = t['並び'].filter(w => now - w['知らせ'] < KEEP);
  t['許可'] = t['許可'].filter(g => now - g['時刻'] < 7 * 1440 * MIN).slice(-300);
  let mine = t['並び'].find(w => w['枝'] === me.ref);
  if (!mine) { mine = { 枝: me.ref, 時刻: now }; t['並び'].push(mine); }
  // 前の順番は残すが、急ぎの印は打ち直しで付け外しできる
  const cost = me.cost || costOf(me.ref);
  Object.assign(mine, { 種類: me.kind, 理由: me.why || '', 台: cost, 知らせ: now });
  const used = { ...live.used };
  for (const g of t['許可']) if (now - g['時刻'] < HOLD && !g['取消']) used[g['枝']] = Math.max(used[g['枝']] || 0, g['台'] || COST);
  const again = me.ref in live.used; // 動いている自分の検査は打ち切られて入れ替わるので、列を待たずに、収まるかだけを見る
  delete used[me.ref];
  const busy = sum(used), line = alive(t, now), at = line.indexOf(mine);
  const ahead = again ? 0 : line.slice(0, at).reduce((x, w) => x + (w['台'] || COST), 0);
  const go = busy + ahead + cost <= CAP;
  if (go) {
    t['並び'] = t['並び'].filter(w => w !== mine);
    t['許可'].push({ 枝: me.ref, 先端: me.sha, 時刻: now, 待ち分: Math.round((now - mine['時刻']) / MIN), 種類: me.kind, 台: cost, ...(me.gate ? { 速い検査: me.gate } : {}) });
  }
  const why = go ? '' : `検査が${busy}台を使っている(${Object.entries(used).map(([k, n]) => `${k} ${n}台`).join('・')})・自分は${at + 1}番目で${cost}台`;
  return { go, why, at, table: t };
}
// 道具を通さなかった検査: 回した回数が、許可の数より多い分(回し直しも1回に数える)
function bypassed(runs, table, now, span = 1440 * MIN) {
  const from = Math.max(table['始め'], now - span);
  const seen = runs.filter(r => r.event === 'pull_request' && Date.parse(r.created_at) >= from);
  const out = seen.map(r => ({ ref: r.head_branch, sha: r.head_sha, n: Math.max(0, (r.run_attempt || 1) - table['許可'].filter(g => g['先端'] === r.head_sha && !g['取消']).length) })).filter(x => x.n);
  return { total: seen.reduce((s, r) => s + (r.run_attempt || 1), 0), missed: out.reduce((s, x) => s + x.n, 0), list: out };
}

const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const sh = (cmd, args, timeout = 60000) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', timeout, maxBuffer: 64 << 20, stdio: ['pipe', 'pipe', 'pipe'] }).trim();
const git = (...a) => sh('git', a);
const gh = (...a) => { const s = sh('gh', ['api', ...a]); return s ? JSON.parse(s) : null; };
const RUNS = `repos/${SLUG}/actions/workflows/compiled-check.yml/runs`;
function io() {
  const url = git('remote', 'get-url', 'origin');
  const store = require('./handoff-file').handoffFile({ url, branch: 'chappy/beat-quest-handoff', file: FILE, initial: '' });
  return {
    now: Date.now, sleep, log: s => console.log(s),
    runs: () => ['in_progress', 'queued'].flatMap(s => {
      const r = gh(`${RUNS}?status=${s}&per_page=100`);
      if (!Array.isArray(r.workflow_runs)) throw Error('検査の一覧が読めません');
      return r.workflow_runs.map(w => ({ ...w, jobs: w.event === 'push' ? [] : gh(`repos/${SLUG}/actions/runs/${w.id}/jobs?filter=latest&per_page=100`).jobs }));
    }),
    get: () => { const f = store.get(); return { sha: f.sha, table: f.text ? readTable(f.text, Date.now()) : empty(Date.now()) }; },
    put: (table, sha, note) => store.put(JSON.stringify(table, null, 1) + '\n', sha, note),
  };
}
const conflict = e => /先にほかの人が更新/.test(e.message);
function edit(x, change, note) {
  for (let i = 0; ; i++) {
    const cur = x.get(), r = change(cur.table);
    if (!r.write) return r;
    try { x.put(r.table, cur.sha, note); return r; } catch (e) { if (!conflict(e) || i >= 7) throw e; x.sleep(300 + Math.random() * 1500); }
  }
}

// 予約できたら10台かどうかを返す。5分で元の台数に戻し、順番と30分の上限は引き継ぐ。
function wait(me, x = io()) {
  const start = x.now();
  let said = '', wrote = 0, bad = 0;
  let wide = !me.cost && me.checks >= WIDE_MIN;
  for (;;) {
    let runs, r = null;
    try { runs = x.runs(); bad = 0; } catch (e) {
      if (++bad >= 5) throw new TurnStop(`検査の様子を5回続けて読めません: ${String(e.stderr || e.message).trim().slice(0, 200)}\n→ 送っていません。GitHub の状態を確かめ、窓口へ`);
    }
    if (runs) {
      try {
        r = edit(x, table => {
          const now = x.now();
          if (wide && now - start >= WIDE_WAIT) {
            wide = false;
            wrote = 0; // まだ進めなくても、後ろの人に新しい台数を知らせる
            x.log(`検査の順番: ${WIDE_WAIT / MIN}分たったので通常の台数に戻します`);
          }
          const live = running(runs, now, table['許可']);
          const d = decide(table, live, wide ? { ...me, cost: WIDE_COST } : me, now);
          // 書くのは、並ぶ時・進む時・4分ごとの知らせだけ(ほかの人の書き込みとぶつけない)
          return { ...d, write: d.go || !wrote || x.now() - wrote > 4 * MIN };
        }, `検査の順番 ${me.ref}`.slice(0, 80));
        if (r.write) wrote = x.now();
      } catch (e) {
        // ほかの予約を確認できないときに10台の印を出さない。
        wide = false;
        // 表が使えなくても公開は止めない。台の数だけ見て進む(許可に残らないので「通さなかった」に数えられる)
        const others = { ...running(runs, x.now()).used }; delete others[me.ref];
        const busy = sum(others), free = busy + (me.cost || costOf(me.ref)) <= CAP;
        x.log(`※検査の順番の表が使えません(${e.message.slice(0, 160)})。動いている台の数だけで決めます`);
        r = { go: free, why: `検査が${busy}台を使っている` };
      }
      if (r.go) { x.log(`検査の順番: 進みます(${Math.round((x.now() - start) / MIN)}分待ち)`); return wide; }
      if (r.why !== said) x.log(`検査の順番: 待ち — ${said = r.why}`);
    }
    if (x.now() - start >= ALERT) throw new TurnStop(`検査の順番を30分待ちましたが空きません(${said || '様子が読めない'})。送っていません。\n→ node tools/ctx.js ci-turn で、動いている物が本当に動いているかを見て窓口へ知らせる。打ち直せば元の順番に戻ります`);
    // 先頭は30秒ごと。後ろの人は間隔を空け、GitHub への問い合わせを増やさない(1回に、動いている回の数+2回聞く)
    const next = (r && r.at > 0 ? 75000 : 30000) + Math.random() * 10000;
    // 5分の境目に API が読めないときも、間隔を空けて取り直す。
    const deadline = wide && x.now() < start + WIDE_WAIT ? WIDE_WAIT : ALERT;
    x.sleep(Math.max(0, Math.min(next, start + deadline - x.now())));
  }
}
// 進めたのに送れなかった時は、空きを返す
function release(me, x = io()) {
  try { edit(x, t => { const g = t['許可'].findLast(a => a['枝'] === me.ref && a['先端'] === me.sha); if (g) g['取消'] = true; return { table: t, write: !!g }; }, `検査の順番 ${me.ref} 送れなかった`.slice(0, 80)); } catch { /* 5分たてば空く */ }
}

// 並ぶ前に、速い検査を確かめる。まとめの PR は元の PR が通っているので、ここでは見ない
function gate(o, quick = require('./push-gate').quickGate) {
  if (o.batch) return { how: 'まとめ' };
  const r = quick(o);
  if (r.stop) throw new TurnStop(r.stop);
  return r;
}
// main とぶつかる枝は GitHub が検査を始めない。順番だけ使ってしまうので、並ぶ前と進む前に止める(2026-12-22 #10546・#10547)
function clash(sha, run = git) {
  try { run('merge-tree', '--write-tree', '--name-only', 'origin/main', sha); return []; } catch (e) {
    // 1 = ぶつかった(1行目が木の番号・空行までがファイルの名前)。ほかの失敗は判断できないので止めない
    if (e.status !== 1 || !/^[0-9a-f]{40}/.test(String(e.stdout))) return [];
    return String(e.stdout).split('\n\n')[0].split('\n').slice(1).filter(Boolean);
  }
}
function stopIfClash(sha) {
  git('fetch', '-q', 'origin', 'main');
  const files = clash(sha);
  if (files.length) throw new TurnStop(`main とぶつかっています(${files.slice(0, 5).join('・')}${files.length > 5 ? ` ほか${files.length - 5}` : ''})。このまま送っても検査は始まりません。送っていません。\n→ node tools/merge-main.js で取り込んでから、もう一度打ってください`);
}

function status(x = io()) {
  const now = x.now(), { table } = x.get(), live = running(x.runs(), now, table['許可']);
  const recent = [];
  for (let page = 1; page <= 3; page++) { const r = gh(`${RUNS}?event=pull_request&per_page=100&page=${page}`).workflow_runs; recent.push(...r); if (r.length < 100 || now - Date.parse(r.at(-1).created_at) > 1440 * MIN) break; }
  const m = bypassed(recent, table, now), day = table['許可'].filter(g => now - g['時刻'] < 1440 * MIN && !g['取消']);
  console.log(`検査が使っている台 ${sum(live.used)}/${CAP}: ${Object.entries(live.used).map(([k, n]) => `${k} ${n}台`).join('・') || 'なし'}\n本番の公開: ${live.main ? '動いている' : '動いていない'}(2台はいつも公開のために空ける)`);
  const line = alive(table, now);
  console.log(`並んでいる枝 ${line.length}本${line.map((w, i) => `\n  ${i + 1}. ${w['枝']}(${w['種類']}${w['理由'] ? '・' + w['理由'] : ''}・${Math.round((now - w['時刻']) / MIN)}分)`).join('')}`);
  const waits = day.map(g => g['待ち分']).sort((a, b) => a - b);
  console.log(`この24時間: 道具を通した ${day.length}回(待ち 中央${waits[waits.length >> 1] ?? 0}分・最大${waits.at(-1) ?? 0}分)/ 通さなかった ${m.missed}回(検査 ${m.total}回のうち)`);
  for (const b of m.list.slice(0, 10)) console.log(`  通さなかった: ${b.ref} ${b.sha.slice(0, 8)}${b.n > 1 ? ` ×${b.n}` : ''}`);
}

// 本文を整形しない。付けるときは区切りごと末尾に足し、外すときはその区切りだけ戻す。
// 説明の途中に移動した印はその1行だけ外す。LF と CRLF が混ざっていてもほかの行を保つ。
function marked(body, on) {
  const text = body || '';
  const lines = text.split(/(?<=\n)/);
  const isMark = line => line === WIDE_MARK || line === WIDE_MARK + '\n' || line === WIDE_MARK + '\r\n';
  if (on) {
    if (lines.some(isMark)) return text;
    const eol = text.includes('\r\n') || text.endsWith('\r') ? '\r\n' : '\n';
    return text ? text + eol + WIDE_MARK : WIDE_MARK;
  }
  const rest = lines.filter(l => !isMark(l)).join('');
  return lines.at(-1) === WIDE_MARK ? rest.replace(/\r?\n$/, '') : rest;
}

// 待つ前の本文で上書きしない。送る直前に読み直し、印が変わるときだけ書く。
function markPr(slug, previous, ref, wide, api = gh) {
  const { number } = previous;
  const url = `repos/${slug}/pulls/${number}`;
  const pr = api(url);
  if (pr.state !== 'open' || pr.head.ref !== ref || pr.head.repo?.full_name !== slug || pr.base.ref !== 'main' ||
      pr.head.sha !== previous.head.sha)
    throw new TurnStop(`待つ間に #${number} の対象が変わりました`);
  const body = marked(pr.body, wide);
  if (body !== (pr.body || '')) {
    const updated = api('-X', 'PATCH', url, '-f', `body=${body}`);
    if ((updated.body || '') !== body) throw new TurnStop(`#${number} の本文の更新を確認できません`);
  }
}

// --shard 1/1 で CI と同じ小分け後の全件を数える。検査自体は起動しない。
function planned(run = sh) {
  try {
    const out = run('node', ['tools/run-checks.js', '--changed', '--full', '--plan', '--shard', '1/1'], 300000);
    return Number(/^手元で通す検査 (\d+) 本/m.exec(out)?.[1]) || 0;
  } catch { return 0; } // 数えられないときは元の台数
}

function parse(argv) {
  const o = { op: '', words: [], kind: 'ふつう', why: '', body: '', redOk: '', all: false };
  const a = [...argv];
  while (a.length) {
    const w = a.shift();
    if (w === '--urgent' || w === '--body-file' || w === '--red-ok') {
      const v = a.shift();
      if (!v?.trim() || v.startsWith('--')) throw new TurnStop(w === '--red-ok' ? '--red-ok には、赤のまま送る理由が要ります(例: --red-ok "main でも赤・#12345 で直している")' : w === '--urgent' ? '--urgent には理由が要ります(例: --urgent "今日までの配布の直し")' : '--body-file のファイルを指定してください');
      if (w === '--urgent') { o.kind = '急ぎ'; o.why = v.trim(); } else if (w === '--red-ok') o.redOk = v.trim(); else o.body = v;
    } else if (w === '--all') o.all = true;
    else if (w === '--batch') { if (o.kind === 'ふつう') o.kind = 'まとめ'; }
    else if (w.startsWith('-')) throw new TurnStop(`知らない指定です: ${w}`);
    else if (!o.op) o.op = w; else o.words.push(w);
  }
  if (!['', 'push', 'rerun', 'watch'].includes(o.op)) throw new TurnStop('使い方: ci-turn / ci-turn push ["PR の題"] / ci-turn rerun <PR番号> / ci-turn watch [PR番号] [--all]');
  if (o.op === 'rerun' && !(o.words.length === 1 && /^#?[1-9]\d*$/.test(o.words[0]))) throw new TurnStop('回し直す PR の番号を1つ指定してください');
  if (o.op === 'watch' && o.words.length && !(o.words.length === 1 && /^#?[1-9]\d*$/.test(o.words[0]))) throw new TurnStop('見る PR の番号は1つだけ指定してください');
  return o;
}
// 赤い台が1つ終わったら(all なら全部そろったら)終わる。裏で回せば、終わりが会話に届く
function watch(n, all, x = { gh, sleep, now: Date.now, log: s => console.log(s) }) {
  const early = require('./early-red'), start = x.now();
  let bad = 0, said = '';
  for (;;) {
    let got = null;
    try {
      const pr = x.gh(`repos/${SLUG}/pulls/${n}`);
      // 送った直後は、PR の先端が前の版のままのことがある。前の版の緑を今の緑と取り違えないよう、枝の今の先端と同じになるまで待つ
      const tip = pr.state === 'open' ? x.gh(`repos/${SLUG}/git/ref/heads/${pr.head.ref}`).object.sha : '';
      const run = tip && tip === pr.head.sha ? x.gh(`${RUNS}?event=pull_request&head_sha=${tip}&per_page=1`).workflow_runs[0] : null;
      got = { pr, run, jobs: run ? x.gh(`repos/${SLUG}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`).jobs : [] };
      bad = 0;
    } catch (e) { if (++bad >= 5) throw new TurnStop(`#${n} の検査の様子を5回続けて読めません: ${String(e.stderr || e.message).trim().slice(0, 200)}`); }
    if (got && got.pr.state !== 'open') { x.log(`#${n} は閉じています`); return true; }
    if (got && got.run) {
      const done = got.run.status === 'completed', reds = early.redJobs(got.run, got.jobs);
      if (reds.length && (done || !all)) { x.log(early.report(SLUG, n, got.run, got.jobs, x.read)); return false; }
      if (done) { x.log(`#${n} の検査(${got.pr.head.sha.slice(0, 8)}): ${got.run.conclusion === 'success' ? '全部通りました' : got.run.conclusion}(${got.run.html_url})`); return got.run.conclusion === 'success'; }
      const s = `#${n}: 残り ${early.leftJobs(got.jobs).length} 台${reds.length ? `・赤 ${reds.length} 台` : ''}`;
      if (s !== said) x.log(said = s);
    }
    if (x.now() - start > 170 * MIN) throw new TurnStop(`#${n} の検査が170分たっても終わりません。窓口へ`);
    x.sleep(30000);
  }
}
function main(argv) {
  if (argv.some(a => a === '--help' || a === '-h')) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 11).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); return; }
  const o = parse(argv);
  if (!o.op) return status();
  if (o.op === 'watch') {
    const n = o.words[0]?.replace('#', '') || gh(`repos/${SLUG}/pulls?state=open&head=${SLUG.split('/')[0]}:${encodeURIComponent(git('branch', '--show-current'))}`)[0]?.number;
    if (!n) throw new TurnStop('この枝の開いている PR がありません。番号を付けてください');
    if (!watch(n, o.all)) process.exitCode = 1;
    return;
  }
  if (o.op === 'rerun') {
    const n = o.words[0].replace('#', '');
    const last = () => {
      const pr = gh(`repos/${SLUG}/pulls/${n}`);
      if (pr.state !== 'open') throw new TurnStop(`#${n} は開いていません`);
      const run = gh(`${RUNS}?event=pull_request&head_sha=${pr.head.sha}&per_page=1`).workflow_runs[0];
      if (!run) throw new TurnStop(`#${n} の今の先端の検査がありません(送り直してください)`);
      if (run.status !== 'completed') throw new TurnStop(`#${n} の検査は動いている途中です`);
      if (run.conclusion === 'success') throw new TurnStop(`#${n} の検査は成功しています`);
      const jobs = gh(`repos/${SLUG}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`).jobs;
      // 本文が後で変わっていても、回し直すのは元の回の失敗ジョブ。
      return { ref: pr.head.ref, sha: pr.head.sha, run: run.id, cost: Math.min(WIDE_COST, Math.max(1, jobs.filter(j => !['success', 'skipped'].includes(j.conclusion)).length)) };
    };
    const at = last(), me = { ref: at.ref, sha: at.sha, kind: o.kind, why: o.why, cost: at.cost };
    wait(me);
    try {
      if (last().sha !== at.sha) throw new TurnStop(`待つ間に #${n} の先端が変わりました`);
      sh('gh', ['api', '-X', 'POST', `repos/${SLUG}/actions/runs/${at.run}/rerun-failed-jobs`]);
    } catch (e) { release(me); throw e; }
    console.log(`#${n} の落ちた検査を回し直しました: https://github.com/${SLUG}/actions/runs/${at.run}`);
    return;
  }
  const ref = git('branch', '--show-current'), sha = git('rev-parse', 'HEAD');
  if (!ref || ['main', 'chappy/beat-quest-handoff'].includes(ref)) throw new TurnStop('作業の枝で打ってください');
  if (git('status', '--porcelain')) throw new TurnStop('未コミットの変更があります');
  const body = o.body ? fs.readFileSync(path.resolve(o.body), 'utf8') : '';
  const open = gh(`repos/${SLUG}/pulls?state=open&head=${SLUG.split('/')[0]}:${encodeURIComponent(ref)}`)[0];
  const title = o.words.join(' ');
  if (open?.head.sha === sha) { console.log(`#${open.number} はもうこの版です。送る物はありません`); return; }
  // PR が無くて作りもしない push では検査が動かないので、並ばずに送る
  const me = { ref, sha, kind: o.kind, why: o.why }, needs = !!(open || title);
  let wide = false;
  if (needs) {
    stopIfClash(sha);
    const g = gate({ urgent: o.why, redOk: o.redOk, batch: o.kind === 'まとめ' });
    me.gate = g.how;
    wide = wait({ ...me, checks: g.wide ?? planned() });
  }
  try {
    if (needs) stopIfClash(sha); // 待つ間に main が進んでいることがある
    if (git('rev-parse', 'HEAD') !== sha) throw new TurnStop('待つ間に手元の版が変わりました。もう一度打ってください');
    // 印は送る前に本文へ入れる。検査は、送った時の本文を読んで台の数を決める(回し直しても同じ)
    if (open) markPr(SLUG, open, ref, wide);
    sh('git', ['push', '-u', 'origin', `${ref}:${ref}`], 180000);
    const tell = n => `\n赤が出た時点で知るには(裏で回す): node tools/ctx.js ci-turn watch ${n}`;
    if (open || !title) { console.log(`送りました: ${ref} ${sha.slice(0, 8)}${open ? `(#${open.number})${tell(open.number)}` : '(PR はまだ無い)'}`); return; }
    const pr = gh(`repos/${SLUG}/pulls`, '-f', `title=${title}`, '-f', `head=${ref}`, '-f', 'base=main', '-f', `body=${marked(body || git('log', '--reverse', '--format=- %s', 'origin/main..HEAD'), wide)}`);
    console.log(`PR #${pr.number} を作りました: ${pr.html_url}${tell(pr.number)}`);
  } catch (e) { if (needs) release(me); throw e; }
}
module.exports = { gate, watch, decide, running, bypassed, wait, release, clash, parse, empty, TurnStop, CAP, COST, costOf, marked, markPr, planned, WIDE_COST, WIDE_MARK };
if (require.main === module) {
  try { main(process.argv.slice(2)); } catch (e) { console.error('NG(ci-turn):', String(e.stderr || e.message).trim()); process.exitCode = 1; }
}
