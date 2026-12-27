#!/usr/bin/env node
// 細かい直し(minor:true)が、同じ日・同じジャンルで1件にまとまっているかの見張り(2026-12-23 社長「細かい直しは1日1行にまとめる」)。
//   細かい直しは、改善(更新情報タブ)と不具合(不具合情報タブ)で別々に、同じ日・同じジャンルで1件まで。2件目は、出ている1件へ足す。
//   ふつうの項目の件数は数えない。前は「同じ日・同じジャンルの改善は2件まで」で止めていた(2026-12-06 r1206-024)が、
//   社長の決め(2026-12-23「制限をつける必要はないと思う。細かく更新するときもあるから」)で置き換えて、上限を無くした。
//   見るのは、前の版(origin/main との分かれ目)に無い項目がある日とジャンルだけ。出してある過去の日は見ない。
//   出し方の5つと書き方: .claude/skills/changelog-help-update/SKILL.md の §0
// 使い方: node tools/changelog/same-day-genre-check.js [--base <ref>]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const FILE = 'monster-hero/data/changelog.js';
const PARTS = 'monster-hero/src/parts/17-release-changelog-login-missions.jsx';
const args = process.argv.slice(2);
// 取り直し(fetch)が CI で止まり、検査ごと時間切れになったことがある(2026-12-06)。上限を付け、聞き返しもさせない
const tryGit = (...a) => { try { return execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], timeout: a[0] === 'fetch' ? 15000 : 30000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).toString().trim(); } catch (e) { return null; } };
const parse = (src) => { const c = vm.createContext({}); vm.runInContext(`${src}\nthis.C = CHANGELOG;`, c); return c.C.filter((e) => e && typeof e === 'object'); };

// ジャンルの見当は画面と同じ(17-release-changelog-login-missions.jsx の CHANGELOG_GROUPS / changelogGroupIdOf)
const partsSrc = fs.readFileSync(path.join(ROOT, PARTS), 'utf8');
const gm = /const CHANGELOG_GROUPS = (Object\.freeze\(\[[\s\S]*?\n\]\));/.exec(partsSrc);
if (!gm) { console.log('NG: CHANGELOG_GROUPS が読めない(この検査を直す)'); process.exit(1); }
const GROUPS = vm.runInNewContext(gm[1]);
const groupOf = (e) => {
  if (e.type === 'event') return 'event';
  const written = typeof e.group === 'string' ? e.group.trim() : '';
  if (written && GROUPS.some((g) => g.id === written)) return written;
  const hit = (t) => { const g = GROUPS.find((x) => x.match && x.match.test(t)); return g ? g.id : null; };
  return hit(String(e.title || '')) || hit((Array.isArray(e.items) ? e.items.join(' ') : '').slice(0, 200)) || 'other';
};
const counted = (e) => e.minor === true && !e.dev && typeof e.date === 'string';
const keyOf = (e) => `${e.date.slice(0, 10)} ${groupOf(e)} ${e.type === 'fix' || e.type === 'issue' ? '不具合' : '改善'} ${e.releaseFlag || '-'}`;
const tooMany = (list) => [...list.reduce((m, e) => m.set(keyOf(e), [...(m.get(keyOf(e)) || []), e]), new Map())].filter(([, same]) => same.length > 1);
// 見分け方そのものの確かめ: ふつうの項目は何件あっても通り、細かい直しの2件目だけが止まる
{
  const one = { date: '2026-12-23 10:00', type: 'update', group: 'rhythm', title: 'x', items: ['y'] }, small = { ...one, type: 'fix', minor: true };
  const run = (list) => tooMany(list.filter(counted)).length;
  if (run([one, one, one, one, one]) !== 0 || run([small, { ...small, group: 'ui' }, { ...small, type: 'update' }]) !== 0 || run([small, small]) !== 1) { console.log('NG: この検査の見分け方がこわれている'); process.exit(1); }
}

let base = args.includes('--base') ? args[args.indexOf('--base') + 1] : null;
if (!base) {
  const head = tryGit('rev-parse', 'HEAD');
  const mb = tryGit('merge-base', 'HEAD', 'origin/main');
  base = mb && mb !== head ? mb : tryGit('rev-parse', 'HEAD^1');
}
// CI(actions/checkout の fetch-depth: 1)では親コミットが手元に無く、前の版が読めない。
//   読めないまま「全部が新しい」と数えると、出してある過去の日まで NG になる(2026-12-06 main の CI で実際に起きた)。
//   まず1つだけ深く取り直し、それでも読めなければ「いちばん新しい日」の項目を足した物として見る。
let baseSrc = base ? tryGit('show', `${base}:${FILE}`) : null;
if (!baseSrc && !args.includes('--base') && tryGit('rev-parse', '--is-shallow-repository') === 'true') {
  tryGit('fetch', '--quiet', '--deepen=1', 'origin');
  base = tryGit('rev-parse', 'HEAD^1');
  baseSrc = base ? tryGit('show', `${base}:${FILE}`) : null;
}
const now = parse(fs.readFileSync(path.join(ROOT, FILE), 'utf8'));
const sig = (e) => JSON.stringify([e.date, e.type, e.title, e.items]);
let touched;
if (baseSrc) {
  const beforeSigs = new Set(parse(baseSrc).map(sig));
  touched = new Set(now.filter((e) => counted(e) && !beforeSigs.has(sig(e))).map(keyOf));
} else {
  const newest = now.filter(counted).map((e) => e.date.slice(0, 10)).sort().pop();
  touched = new Set(now.filter((e) => counted(e) && e.date.slice(0, 10) === newest).map(keyOf));
  console.log(`(前の版が読めないので、いちばん新しい日 ${newest || '-'} の項目を見る)`);
}

// ふつうの不具合の直し(type:'fix')は、同じ日・同じ遊びなら前の項目に足す(2026-12-27 r1226-181 社長「もっとまとめたほうが良さそう」)。
//   同じ日に別々の PR が続けて入るので、止めずに「知らせ」だけ出す(件数の上限は無い・2026-12-23 の決め)。遊びは画面と同じ(51-news-board.jsx の NEWS_PLAYS)
if (baseSrc) {
  const pm = /const NEWS_PLAYS = (Object\.freeze\(\[[\s\S]*?\n\]\));/.exec(fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/51-news-board.jsx'), 'utf8'));
  if (!pm) { console.log('NG: NEWS_PLAYS が読めない(この検査を直す)'); process.exit(1); }
  const plays = vm.runInNewContext(pm[1]), playOf = (e) => (plays.find((p) => p.groups.includes(groupOf(e))) || plays[plays.length - 1]).label;
  const beforeSigs = new Set(parse(baseSrc).map(sig)), fixes = now.filter((e) => e.type === 'fix' && !e.minor && !e.dev && !e.assistantNotice && typeof e.date === 'string');
  const key = (e) => `${e.date.slice(0, 10)} ${playOf(e)} ${e.releaseFlag || ''}`;
  for (const k of new Set(fixes.filter((e) => !beforeSigs.has(sig(e))).map(key))) {
    const same = fixes.filter((e) => key(e) === k);
    if (same.length > 1) console.log(`知らせ: ${k.trim()} の直しが${same.length}件に分かれている。同じ日・同じ遊びの直しは、出ている項目に「■今回の題」で足す(書き方はスキルの §0-5): ${same.slice(0, 4).map((e) => `「${String(e.title).slice(0, 22)}」`).join(' ')}`);
  }
}

const over = tooMany(now.filter((e) => counted(e) && touched.has(keyOf(e))));
if (!over.length) { console.log(`OK: 細かい直しは、同じ日・同じジャンルで1件(足した・直した ${touched.size} か所)`); process.exit(0); }
console.log('NG: 細かい直し(minor:true)が、同じ日・同じジャンルで2件以上に分かれている。1件にまとめる:');
over.slice(0, 10).forEach(([k, list]) => console.log(`  - ${k.replace(/ -$/, '')} ${list.length}件: ${list.map((e) => `「${String(e.title).slice(0, 24)}」`).join(' ')}`));
console.log('  直し方: 出ている1件の items へ足し、題を包む形(「モンヒロビートの横画面の、字の重なり2つ」など)にする。');
console.log('          出してある項目をまとめるときは、元の項目の既読の印を seenAliases へ全部入れる(changelog-id-stable-check.js --fix)。');
process.exit(1);
