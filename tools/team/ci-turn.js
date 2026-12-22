#!/usr/bin/env node
// 検査の順番: 同時に検査を回す PR を3本までにし、本番の公開が動いている間は新しく始めない。公開が PR の検査に待たされるのを防ぐ。
//
//   node tools/ctx.js ci-turn                         … 今の様子(動いている検査・並んでいる枝・道具を通さなかった push の数)
//   node tools/ctx.js ci-turn push ["PR の題"] [--body-file <ファイル>] … 空くのを待って、いまの枝を送る。PR が無く題があれば作る
//   node tools/ctx.js ci-turn rerun <PR番号>           … 空くのを待って、落ちた検査だけを回し直す
//   どれも --urgent "<理由>" で列の先頭へ(期限つき・急ぎの直し)。空きが出るまで待つのは同じ。--batch はまとめの PR(急ぎの次)
//   ship と merge-batch --make は、自分でこの順番を通る。30分待っても空かなければ止まって知らせる(打ち直せば元の順番に戻る)。
//   長く待つことがあるので、会話からは Bash の run_in_background で打つ。
//
// 【なぜあるか】(2026-12-22 窓口が決めた案1)
// 直近38回の公開は中央10.4分・10回に1回は18分。1分以上待たされた22回は、どれも PR の検査が3本以上動いていた時だった(台は全部で約20)。
// 【順番】引き継ぎの枝の ci-turn.json に並ぶ。先頭から空きの数だけが進めるので、空いた瞬間に一斉には送られない。
// 進んだ人は「許可」に残り、GitHub に検査が現れるまでの5分は1本と数える。許可に無い検査が、道具を通さなかった push。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { ROOT } = require('./lib');

const SLUG = 'aknkakykhk-maker/monhero';
const FILE = 'docs/progress/beat-quest-handoff/ci-turn.json';
const LIMIT = 3;
const MIN = 60000;
const HOLD = 5 * MIN;      // 許可してから検査が GitHub に現れるまで
const DEAD = 12 * MIN;     // 知らせ(4分ごと)が途切れた並びは、いない物として飛ばす
const KEEP = 90 * MIN;     // 途切れても、この間に打ち直せば元の順番に戻る
const ALERT = 30 * MIN;
const STALE = { pull_request: 170 * MIN, push: 60 * MIN }; // これより長く「動いている」回は壊れているとみなして数えない
const RANK = { 急ぎ: 0, まとめ: 1, ふつう: 2 };
class TurnStop extends Error {}

const empty = now => ({ 始め: now, 並び: [], 許可: [] });
function readTable(text, now) {
  const t = JSON.parse(text);
  if (!t || !Array.isArray(t['並び']) || !Array.isArray(t['許可'])) throw Error('検査の順番の表の形が違います');
  return { 始め: Number(t['始め']) || now, 並び: t['並び'], 許可: t['許可'] };
}
// 動いている検査: PR は枝ごとに1本(同じ枝の古い回は GitHub が打ち切る)
function running(runs, now) {
  const live = runs.filter(r => r.status !== 'completed' && now - Date.parse(r.run_started_at || r.created_at) < (STALE[r.event] || 0));
  return {
    main: live.some(r => r.event === 'push' && r.head_branch === 'main'),
    refs: [...new Set(live.filter(r => r.event === 'pull_request').map(r => r.head_branch))],
  };
}
const alive = (t, now) => t['並び'].filter(w => now - w['知らせ'] < DEAD).sort((a, b) => RANK[a['種類']] - RANK[b['種類']] || a['時刻'] - b['時刻'] || (a['枝'] < b['枝'] ? -1 : 1));

// 今の表と検査の様子から、自分が進めるかを決める(純粋な関数)。table は書き戻す新しい表
function decide(table, live, me, now) {
  const t = structuredClone(table);
  t['並び'] = t['並び'].filter(w => now - w['知らせ'] < KEEP);
  t['許可'] = t['許可'].filter(g => now - g['時刻'] < 7 * 1440 * MIN).slice(-300);
  let mine = t['並び'].find(w => w['枝'] === me.ref);
  if (!mine) { mine = { 枝: me.ref, 時刻: now }; t['並び'].push(mine); }
  // 前の順番は残すが、急ぎの印は打ち直しで付け外しできる
  Object.assign(mine, { 種類: me.kind, 理由: me.why || '', 知らせ: now });
  const busy = new Set([...live.refs, ...t['許可'].filter(g => now - g['時刻'] < HOLD && !g['取消']).map(g => g['枝'])]);
  const again = live.refs.includes(me.ref); // 動いている自分の検査と入れ替わるだけなら、本数は増えない
  busy.delete(me.ref);
  const line = alive(t, now), at = line.indexOf(mine), room = LIMIT - busy.size;
  const go = again || (!live.main && at < room);
  if (go) {
    t['並び'] = t['並び'].filter(w => w !== mine);
    t['許可'].push({ 枝: me.ref, 先端: me.sha, 時刻: now, 待ち分: Math.round((now - mine['時刻']) / MIN), 種類: me.kind });
  }
  const why = go ? '' : live.main ? '本番の公開が動いている' : `検査を回している PR が${busy.size}本(${[...busy].join('・')})・自分は${at + 1}番目`;
  return { go, why, table: t };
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
      return r.workflow_runs;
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

// 空くまで待つ。進めたら戻る。30分たったら TurnStop(黙って待ち続けない)
function wait(me, x = io()) {
  const start = x.now();
  let said = '', wrote = 0, bad = 0;
  for (;;) {
    let live, r;
    try { live = running(x.runs(), x.now()); bad = 0; } catch (e) {
      if (++bad >= 5) throw new TurnStop(`検査の様子を5回続けて読めません: ${String(e.stderr || e.message).trim().slice(0, 200)}\n→ 送っていません。GitHub の状態を確かめ、窓口へ`);
    }
    if (live) {
      try {
        r = edit(x, table => {
          const d = decide(table, live, me, x.now());
          // 書くのは、並ぶ時・進む時・4分ごとの知らせだけ(ほかの人の書き込みとぶつけない)
          return { ...d, write: d.go || !wrote || x.now() - wrote > 4 * MIN };
        }, `検査の順番 ${me.ref}`.slice(0, 80));
        if (r.write) wrote = x.now();
      } catch (e) {
        // 表が使えなくても公開は止めない。本数だけ見て進む(許可に残らないので「通さなかった」に数えられる)
        const free = live.refs.includes(me.ref) || (!live.main && live.refs.length < LIMIT);
        x.log(`※検査の順番の表が使えません(${e.message.slice(0, 160)})。動いている本数だけで決めます`);
        r = { go: free, why: live.main ? '本番の公開が動いている' : `検査を回している PR が${live.refs.length}本` };
      }
      if (r.go) { x.log(`検査の順番: 進みます(${Math.round((x.now() - start) / MIN)}分待ち)`); return; }
      if (r.why !== said) x.log(`検査の順番: 待ち — ${said = r.why}`);
    }
    if (x.now() - start >= ALERT) throw new TurnStop(`検査の順番を30分待ちましたが空きません(${said || '様子が読めない'})。送っていません。\n→ node tools/ctx.js ci-turn で、動いている物が本当に動いているかを見て窓口へ知らせる。打ち直せば元の順番に戻ります`);
    x.sleep(30000 + Math.random() * 10000);
  }
}
// 進めたのに送れなかった時は、空きを返す
function release(me, x = io()) {
  try { edit(x, t => { const g = t['許可'].findLast(a => a['枝'] === me.ref && a['先端'] === me.sha); if (g) g['取消'] = true; return { table: t, write: !!g }; }, `検査の順番 ${me.ref} 送れなかった`.slice(0, 80)); } catch { /* 5分たてば空く */ }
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
  const now = x.now(), live = running(x.runs(), now), { table } = x.get();
  const recent = [];
  for (let page = 1; page <= 3; page++) { const r = gh(`${RUNS}?event=pull_request&per_page=100&page=${page}`).workflow_runs; recent.push(...r); if (r.length < 100 || now - Date.parse(r.at(-1).created_at) > 1440 * MIN) break; }
  const m = bypassed(recent, table, now), day = table['許可'].filter(g => now - g['時刻'] < 1440 * MIN && !g['取消']);
  console.log(`検査を回している PR ${live.refs.length}/${LIMIT}本: ${live.refs.join('・') || 'なし'}\n本番の公開: ${live.main ? '動いている(終わるまで新しく始めない)' : '動いていない'}`);
  const line = alive(table, now);
  console.log(`並んでいる枝 ${line.length}本${line.map((w, i) => `\n  ${i + 1}. ${w['枝']}(${w['種類']}${w['理由'] ? '・' + w['理由'] : ''}・${Math.round((now - w['時刻']) / MIN)}分)`).join('')}`);
  const waits = day.map(g => g['待ち分']).sort((a, b) => a - b);
  console.log(`この24時間: 道具を通した ${day.length}回(待ち 中央${waits[waits.length >> 1] ?? 0}分・最大${waits.at(-1) ?? 0}分)/ 通さなかった ${m.missed}回(検査 ${m.total}回のうち)`);
  for (const b of m.list.slice(0, 10)) console.log(`  通さなかった: ${b.ref} ${b.sha.slice(0, 8)}${b.n > 1 ? ` ×${b.n}` : ''}`);
}

function parse(argv) {
  const o = { op: '', words: [], kind: 'ふつう', why: '', body: '' };
  const a = [...argv];
  while (a.length) {
    const w = a.shift();
    if (w === '--urgent' || w === '--body-file') {
      const v = a.shift();
      if (!v?.trim() || v.startsWith('--')) throw new TurnStop(w === '--urgent' ? '--urgent には理由が要ります(例: --urgent "今日までの配布の直し")' : '--body-file のファイルを指定してください');
      if (w === '--urgent') { o.kind = '急ぎ'; o.why = v.trim(); } else o.body = v;
    } else if (w === '--batch') { if (o.kind === 'ふつう') o.kind = 'まとめ'; }
    else if (w.startsWith('-')) throw new TurnStop(`知らない指定です: ${w}`);
    else if (!o.op) o.op = w; else o.words.push(w);
  }
  if (!['', 'push', 'rerun'].includes(o.op)) throw new TurnStop('使い方: ci-turn / ci-turn push ["PR の題"] / ci-turn rerun <PR番号>');
  if (o.op === 'rerun' && !(o.words.length === 1 && /^#?[1-9]\d*$/.test(o.words[0]))) throw new TurnStop('回し直す PR の番号を1つ指定してください');
  return o;
}
function main(argv) {
  if (argv.some(a => a === '--help' || a === '-h')) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 11).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); return; }
  const o = parse(argv);
  if (!o.op) return status();
  if (o.op === 'rerun') {
    const n = o.words[0].replace('#', '');
    const last = () => {
      const pr = gh(`repos/${SLUG}/pulls/${n}`);
      if (pr.state !== 'open') throw new TurnStop(`#${n} は開いていません`);
      const run = gh(`${RUNS}?event=pull_request&head_sha=${pr.head.sha}&per_page=1`).workflow_runs[0];
      if (!run) throw new TurnStop(`#${n} の今の先端の検査がありません(送り直してください)`);
      if (run.status !== 'completed') throw new TurnStop(`#${n} の検査は動いている途中です`);
      if (run.conclusion === 'success') throw new TurnStop(`#${n} の検査は成功しています`);
      return { ref: pr.head.ref, sha: pr.head.sha, run: run.id };
    };
    const at = last(), me = { ref: at.ref, sha: at.sha, kind: o.kind, why: o.why };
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
  if (needs) { stopIfClash(sha); wait(me); }
  try {
    if (needs) stopIfClash(sha); // 待つ間に main が進んでいることがある
    if (git('rev-parse', 'HEAD') !== sha) throw new TurnStop('待つ間に手元の版が変わりました。もう一度打ってください');
    sh('git', ['push', '-u', 'origin', `${ref}:${ref}`], 180000);
    if (open || !title) { console.log(`送りました: ${ref} ${sha.slice(0, 8)}${open ? `(#${open.number})` : '(PR はまだ無い)'}`); return; }
    const pr = gh(`repos/${SLUG}/pulls`, '-f', `title=${title}`, '-f', `head=${ref}`, '-f', 'base=main', '-f', `body=${body || git('log', '--reverse', '--format=- %s', 'origin/main..HEAD')}`);
    console.log(`PR #${pr.number} を作りました: ${pr.html_url}`);
  } catch (e) { if (needs) release(me); throw e; }
}
module.exports = { decide, running, bypassed, wait, release, clash, parse, empty, TurnStop, LIMIT };
if (require.main === module) {
  try { main(process.argv.slice(2)); } catch (e) { console.error('NG(ci-turn):', String(e.stderr || e.message).trim()); process.exitCode = 1; }
}
