#!/usr/bin/env node
// 同じ日・同じジャンルの更新履歴の項目が増えすぎていないかの見張り(2026-12-06 r1206-024)。
//   社長「更新情報の数が多いから更新情報に出てる数字の数を減らすように似たジャンルはまとめたとこに書いたほうがいい」。
//   未読の数字は項目1件ごとに1つ増える。同じ日・同じジャンルの「改善」(type:'update')が増えたら、
//   新しく足すのではなく、その日のまとめた項目へ「■元の題」と箇条を足して1件にまとめる
//   (.claude/skills/changelog-help-update/SKILL.md の「同じ日・同じジャンルは1件にまとめる」)。
//   見るのは、前の版(origin/main との分かれ目)に無い項目がある日とジャンルだけ。出してある過去の日は見ない。
//   数えないもの: 助手の告知付き(新曲・新難易度など大きい追加)・イベント・不具合(fix/issue)・dev・
//   公開の印(releaseFlag)や helpId が違う物(まとめられない)・まとめ待ちの演出(releaseFlag:'fxBundle'。画面に出ない)
//   細かい直し(minor:true)は、改善も不具合も、同じ日・同じジャンルで1件まで(2026-12-23 社長「細かい直しは1日1行にまとめる」)
// 使い方: node tools/changelog/same-day-genre-check.js [--base <ref>] [--max N(既定 2。長くなりすぎたときだけ2件に分けてよい)]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const FILE = 'monster-hero/data/changelog.js';
const PARTS = 'monster-hero/src/parts/17-release-changelog-login-missions.jsx';
const args = process.argv.slice(2);
const MAX = args.includes('--max') ? Number(args[args.indexOf('--max') + 1]) : 2;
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
const counted = (e) => (e.type === 'update' || e.minor === true) && !e.assistantNotice && !e.dev && e.releaseFlag !== 'fxBundle' && typeof e.date === 'string';
const keyOf = (e) => `${e.date.slice(0, 10)} ${groupOf(e)} ${e.releaseFlag || '-'} ${e.minor === true ? `細かい直し(${e.type === 'update' ? '改善' : '不具合'})` : e.helpId || '-'}`;
const maxOf = (k) => (k.includes(' 細かい直し(') ? 1 : MAX);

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

const byKey = new Map();
now.filter(counted).forEach((e) => { const k = keyOf(e); if (touched.has(k)) byKey.set(k, [...(byKey.get(k) || []), e]); });
const over = [...byKey].filter(([k, list]) => list.length > maxOf(k));
if (!over.length) { console.log(`OK: 同じ日・同じジャンルの改善の項目は ${MAX} 件以内(足した・直した ${touched.size} か所)`); process.exit(0); }
console.log(`NG: 同じ日・同じジャンルの項目が多い(改善は ${MAX} 件・細かい直しは 1 件まで):`);
over.slice(0, 10).forEach(([k, list]) => {
  const [day, g] = k.split(' ');
  console.log(`  - ${day} ${g} ${list.length}件: ${list.map((e) => `「${String(e.title).slice(0, 24)}」`).join(' ')}`);
});
console.log('  先に見る: 演出をよくしただけなら releaseFlag:\'fxBundle\'・見た目の小さい直しなら minor:true・誰も気づかない物なら書かない(スキル §0)。関係のない話は混ぜず、窓口へ。');
console.log('  直し方: 同じ話なら、その日のまとめた項目の items へ「■元の題」と箇条を足し、題を包む形(「〜を見やすくしました」など)にする。');
console.log('          出してある項目をまとめるときは、元の項目の既読の印を seenAliases へ全部入れる(changelog-id-stable-check.js --fix)。');
process.exit(1);
