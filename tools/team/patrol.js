#!/usr/bin/env node
// 窓口の見回りを1回の命令で: 止まっている PR・ぶつかり・ミハリ待ち・main の CI・追跡表の★・今日の PR の内訳を、問題の大きい順に小さく出す。
//
//   node tools/ctx.js patrol            … 一覧(手を打つ物だけ。何も無ければ「止まりなし」の1行+数)
//   node tools/ctx.js patrol --json     … 機械向け
//   node tools/ctx.js patrol --queue    … 最終送信の順番と先頭のPRだけを確認
//   node tools/ctx.js patrol --hour     … 直近1時間の取り込みと待ち時間を確認
//   node tools/ctx.js patrol --stale 15 … 「止まっている」とみなす分(既定 15 分。開いたまま動きのない PR)
//
// 【なぜあるか】(2026-12-05 台帳 r1205-046)
// 見回りは窓口が会話を1つずつ読んで判断していた。PR が開いたまま(ミハリ OK のあとマージを断られた・main が進んでぶつかった)は
// 会話の中からは見えにくく、#8834・#8853・#8865 は作成からマージまで 33〜64 分かかった。GitHub の側から機械で拾う。
// 会話そのもの(動いているか・最後の発言)は道具から見えないので、窓口が list_sessions で見る(見方は docs/rules/PATROL.md)。
//
// 出す物(上から順に手を打つ):
//   A 開いている PR … ぶつかり / ミハリ待ち(題か本文に「ミハリ確認: 要る」)/ 動きなし N 分 / CI が NG / 古い PR(1日超)は1行にまとめる
//   B main の CI … 直近の main の検査・公開が NG(「元から落ちる」の元。早く直すほど各部の回し直しが減る)
//   C 追跡表 … 止まっているかも★の数・台帳の取り込み忘れ
//   D 今日の PR の内訳 … 台帳・追跡表だけの PR の数(多いときは ship --ledger でまとめる)
'use strict';
const { spawnSync } = require('child_process');
const { ROOT, cut } = require('./lib');
const queue = require('./merge-queue');

const argv = process.argv.slice(2);
const num = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? Number(argv[i + 1]) || d : d; };
const STALE_MIN = num('--stale', 15);

function gh(route) {
  const r = spawnSync('gh', ['api', route], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 30000 });
  if (r.status !== 0) return null;
  try { return JSON.parse(r.stdout); } catch (e) { return null; }
}
const minutesAgo = (iso, now) => Math.round((now - Date.parse(iso)) / 60000);
const KEEP = /【保留|【β公開の日にマージ】/;
const kindOf = (title) => /^台帳/.test(title) ? '台帳' : /^追跡表/.test(title) ? '追跡表' : /^引き継ぎ/.test(title) ? '引き継ぎメモ' : /^資料|^調査/.test(title) ? '資料' : '改修';

// 開いている PR 1本の様子 → 手を打つ理由の並び(無ければ空)。検査から呼べるよう、取ってきた物を渡す形
function prProblems(pr, checks, now, staleMin = STALE_MIN) {
  const why = [];
  if (KEEP.test(pr.title || '')) return why;
  // 1日を超えた PR は「止まり」ではなく片付け(AGENTS.md: 作った日のうちにマージか閉じるかを決める。古い物はそのままマージしない)
  const days = Math.floor(minutesAgo(pr.created_at, now) / 1440);
  if (days >= 1) return [{ w: 1, old: true, t: `古い PR ${days} 日` }];
  if (pr.mergeable === false || pr.mergeable_state === 'dirty') why.push({ w: 3, t: 'ぶつかり(作った会話へ: node tools/ctx.js ship をもう一度)' });
  const kensa = /ミハリ確認: 要る|ミハリ(?:確認)?待ち|ミハリ「マージの前に必須」/.test(`${pr.title}\n${pr.body || ''}`);
  const idle = minutesAgo(pr.updated_at, now);
  if (kensa) why.push({ w: idle >= staleMin ? 3 : 1, t: `ミハリ待ち ${idle} 分(PRの無更新時間。依頼先・対象の版と OK を照合)` });
  else if (idle >= staleMin) why.push({ w: 2, t: `動きなし ${idle} 分(作った会話が止まっていないか)` });
  const ng = (checks || []).filter(c => c.status === 'completed' && !['success', 'skipped', 'neutral', 'cancelled'].includes(c.conclusion));
  if (ng.length) why.push({ w: 2, t: `CI が NG: ${cut(ng.map(c => c.name).join('・'), 50)}` });
  return why;
}

// 題や本文に番号・検査名が出た PR は、重複して頼む前に確認する候補。
// 原因を調べただけの PR もあるので、担当者や解決済みの印には使わない。
function repairMentions(pulls, number, failures) {
  if (!Array.isArray(pulls)) return null;
  const names = new Set(failures.map(f => f.command.split('/').pop())
    .filter(s => /^[a-zA-Z0-9_-]+-check\.js$/.test(s)).map(s => s.slice(0, -3)));
  const issue = new RegExp('(?:^|[^a-zA-Z0-9_./#-])#' + number + '(?![a-zA-Z0-9_])');
  const mentions = [];
  for (const p of pulls) {
    const text = [p.title, p.body].join('\n');
    const words = new Set(text.match(/[a-zA-Z0-9_-]+/g));
    const checks = [...names].filter(n => words.has(n));
    const byNumber = issue.test(text);
    if (checks.length || byNumber) mentions.push({ pr: p.number, byNumber, checks });
  }
  return mentions;
}

// 最新の main が成功しても、その前の夜に拾った未解決の検査は残る。
// 検査結果に「元から」と出すのと同じ修正依頼を読む。種類ごとに同じページを取り直さない。
function openRepairs(get, now, pulls) {
  const { findOpen } = require('../main-failures');
  const pages = new Map();
  const read = path => {
    if (!pages.has(path)) pages.set(path, get(path));
    const items = pages.get(path);
    if (!Array.isArray(items)) throw Error('修正依頼を取得できません');
    return items;
  };
  try {
    const result = [];
    for (const [kind, name] of [['build', 'ビルド'], ['collection', '夜の集計'], ['nightly', '夜の検査']]) {
      const issue = findOpen(kind, read);
      if (!issue) continue;
      const { number, state } = issue;
      const item = [...pages.values()].flat().find(i => i.number === number);
      const min = minutesAgo(state.since, now);
      if (!Number.isFinite(min) || !Array.isArray(state.failures) || !Number.isInteger(item.comments))
        throw Error('修正依頼の形式が違います');
      result.push({ number, name, min, count: state.failures.length + Number(!!state.perf),
        comments: item.comments, owners: item.assignees.map(a => a.login),
        mentions: repairMentions(pulls, number, state.failures) });
    }
    return result;
  } catch { return null; }
}

function collect() {
  const now = Date.now();
  const slug = (spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).stdout.match(/github\.com[:/]([^/]+\/[^/.\s]+)/) || [])[1];
  const out = { ok: !!slug, prs: [], main: [], todo: '', sync: '', today: null };
  if (!slug) return out;
  if (argv.includes('--hour')) {
    try { out.hour = require('./merge-hour').collect(gh, slug, now); }
    catch (e) { out.hour = { error: e.message }; }
    return out;
  }
  out.queue = queue.collect(gh, slug, now);
  if (argv.includes('--queue')) return out;

  // A 開いている PR
  const pulls = gh(`repos/${slug}/pulls?state=open&per_page=50`);
  out.repairs = openRepairs(path => gh('repos/' + slug + '/' + path), now, pulls);
  const open = pulls || [];
  for (const p of open.slice(0, 30)) {
    const full = gh(`repos/${slug}/pulls/${p.number}`) || p; // mergeable は1本ずつでないと出ない
    const checks = (gh(`repos/${slug}/commits/${p.head.sha}/check-runs?per_page=30`) || {}).check_runs || [];
    const why = prProblems(full, checks, now);
    out.prs.push({ n: p.number, title: p.title, branch: p.head.ref, age: minutesAgo(p.created_at, now), why, w: why.reduce((s, x) => Math.max(s, x.w), 0) });
  }
  out.prs.sort((a, b) => b.w - a.w || b.age - a.age);

  // B main の CI(直近の版ごとに、終わった物で NG があるか)
  const runs = ((gh(`repos/${slug}/actions/runs?branch=main&per_page=40`) || {}).workflow_runs) || [];
  const seen = new Set();
  for (const r of runs) {
    // 仕事ごとに、最後まで回ったいちばん新しい物。取り消し(後から来た公開に押し出された)は結果が無いので飛ばす
    // (飛ばさないと、落ち続けていても「いちばん新しいのは取り消し」で OK に見える。12/5 は main の検査が2時間半落ちたままだった)
    if (r.status !== 'completed' || ['cancelled', 'skipped'].includes(r.conclusion) || seen.has(r.name)) continue;
    seen.add(r.name);
    if (r.conclusion !== 'success') out.main.push({ id: r.id, name: r.name, conclusion: r.conclusion, min: minutesAgo(r.updated_at, now), title: cut(r.display_title || '', 50), url: r.html_url });
  }

  for (const m of out.main.slice(0, 2)) {
    const jobs = ((gh(`repos/${slug}/actions/runs/${m.id}/jobs`) || {}).jobs) || [];
    m.step = jobs.filter(j => j.conclusion === 'failure').map(j => (j.steps || []).filter(s => s.conclusion === 'failure').map(s => s.name).join('・') || j.name).join(' / ');
  }

  // C 追跡表
  try { out.todo = require('./requests').summary() || ''; } catch (e) { /* 表が読めなくても続ける */ }
  const rc = spawnSync(process.execPath, [require('path').join(__dirname, 'requests-check.js')], { cwd: ROOT, encoding: 'utf8', timeout: 120000 });
  // 台帳と表のずれは「知らせ:」だけで、合否には出ない(2026-12-23)
  const told = ((rc.stdout || '') + (rc.stderr || '')).trim().split('\n').filter(l => /NG|^知らせ: /.test(l));
  if (rc.status !== 0 || told.length) out.sync = cut(told[0] || 'requests-check が NG', 140);

  // D 今日(JST)の PR の内訳
  const day = new Date(now + 9 * 3600000).toISOString().slice(0, 10);
  const from = Date.parse(`${day}T00:00:00+09:00`);
  const kinds = {}; let total = 0;
  for (const page of [1, 2]) {
    const list = gh(`repos/${slug}/pulls?state=all&sort=created&direction=desc&per_page=100&page=${page}`) || [];
    const todays = list.filter(p => Date.parse(p.created_at) >= from);
    for (const p of todays) { kinds[kindOf(p.title)] = (kinds[kindOf(p.title)] || 0) + 1; total++; }
    if (todays.length < list.length || !list.length) break;
  }
  out.today = { total, kinds };
  return out;
}

function format(o) {
  if (!o.ok) return '見回り: GitHub に届きません(gh api が使えない)。会話の見回り(list_sessions)だけ行う';
  const L = [];
  const pending = o.queue && (o.queue.error || o.queue.active || o.queue.waiting.length);
  if (pending) L.push(queue.format(o.queue));
  const old = o.prs.filter(p => p.why.some(x => x.old));
  const act = o.prs.filter(p => p.w > 0 && !old.includes(p));
  L.push(`# 見回り  開いている PR ${o.prs.length} 本(手を打つ ${act.length})・main の CI ${o.main.length ? 'NG ' + o.main.length : 'OK'}`);
  if (act.length) { L.push('## A 開いている PR(上から)'); for (const p of act.slice(0, 8)) L.push(`- #${p.n} ${cut(p.title, 44)} [${p.branch}] 作って ${p.age} 分: ${p.why.map(x => x.t).join(' / ')}`); if (act.length > 8) L.push(`  ほか ${act.length - 8} 本(--json)`); }
  if (old.length) L.push(`- 古い PR(1日超・${old.length} 本): ${old.slice(0, 10).map(p => '#' + p.n).join(' ')} → 今の main に同じ物があるか確かめ、閉じるか main から作り直す(そのままマージしない)`);
  if (o.main.length) { L.push('## B main の CI が NG(各部の「元からか」の確かめ直しの元。先に直す)'); for (const m of o.main.slice(0, 4)) L.push(`- ${m.name}=${m.conclusion} ${m.min} 分前「${m.title}」${m.step ? ' 落ちた段: ' + cut(m.step, 70) : ''} ${m.url}`); }
  if (o.repairs === null) L.push('main の修正依頼を取得できません。GitHub の未解決の依頼を確認してください。');
  if (o.repairs?.length) {
    L.push('## B main の未解決の修正依頼（担当と修正PRを確認）');
    for (const r of o.repairs) {
      const owner = r.owners.length ? '担当 ' + r.owners.join('、') :
        r.comments ? 'コメントで担当を確認' : '担当・コメントなし。依頼前に担当を確認';
      L.push(`- #${r.number} ${r.name} ${r.count}件、初回から${r.min}分。${owner}`);
      if (r.mentions === null) L.push('  開いているPRとの照合は未確認');
      if (r.mentions?.length) {
        const refs = r.mentions.map(m => '#' + m.pr + '（' + (m.checks.join('、') || '依頼番号') + '）');
        L.push('  依頼前に確認するPR　' + refs.slice(0, 6).join(' ') +
          (refs.length > 6 ? ` ほか${refs.length - 6}件（--json）` : ''));
      }
    }
  }
  if (o.sync) L.push(`## C 追跡表\n- ${o.sync}\n  → node tools/ctx.js ship --ledger(取り込みもまとめてやる)`);
  if (o.todo) L.push(`${o.sync ? '' : '## C 追跡表\n'}- ${o.todo}`);
  if (o.today) {
    const k = o.today.kinds; const paper = (k['台帳'] || 0) + (k['追跡表'] || 0) + (k['引き継ぎメモ'] || 0);
    L.push(`## D 今日の PR ${o.today.total} 本(改修 ${k['改修'] || 0}・資料 ${k['資料'] || 0}・台帳まわり ${paper})${paper > 15 && paper > o.today.total / 3 ? ' ← 台帳まわりが多い。台帳は溜めて ship --ledger で1本に・完了は部の ship --done に' : ''}`);
  }
  if (!act.length && !o.main.length && !o.sync && !pending && o.repairs !== null && !o.repairs?.length) L.push('止まりなし(PR・main の CI・追跡表の取り込み)。会話の止まりは list_sessions で(docs/rules/PATROL.md)');
  return L.join('\n');
}

if (require.main === module && argv.includes('--hour')) {
  const hour = collect().hour || { error: 'origin のリポジトリを確認してください' };
  if (hour.error) process.exitCode = 1;
  console.log(argv.includes('--json') ? JSON.stringify(hour, null, 1)
    : hour.error || require('./merge-hour').format(hour));
} else if (require.main === module) {
  const o = collect();
  const only = argv.includes('--queue');
  const q = o.queue || { error: 'origin のリポジトリを確認してください' };
  if (only && (q.error || q.pulls === null)) process.exitCode = 1;
  console.log(argv.includes('--json') ? JSON.stringify(only ? q : o, null, 1) : only ? queue.format(q) : format(o));
}
module.exports = { prProblems, format, kindOf, openRepairs };
