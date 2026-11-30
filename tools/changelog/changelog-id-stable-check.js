#!/usr/bin/env node
// 更新履歴の既読の印(id)が、書き直しで変わっていないかの見張り(2026-11-30 社長「更新のたびに古い更新も NEW として扱ってたりしない？凄い数の更新がくる」)。
//   id は「種類・題(idTitle)・本文」から作る(17-release-changelog-login-missions.jsx の changelogEntryId)。出した項目の題・本文を直すと id が変わり、
//   読んだ人にも NEW に戻る。前の版と比べ、前の版にあって遊ぶ人に見えていた項目の id が今の版に無いのに、
//   どの項目の seenAliases(前の印の一覧)にも fixedId にも無ければ止める。
//   前の版: 枝なら origin/main との分かれ目、main の上なら1つ前のコミット(first-parent)。--base <ref> で決められる
//   --fix … 書き直した後の項目(題と本文がいちばん似ている物)の seenAliases へ、前の印を足す
//   消した項目(似た物が無い)は止めない(NEW にはならない)。
// 使い方: node tools/changelog/changelog-id-stable-check.js [--base <ref>] [--fix]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const FILE = 'monster-hero/data/changelog.js';
const args = process.argv.slice(2);
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
const tryGit = (...a) => { try { return git(...a); } catch (e) { return null; } };

// 17-release-changelog-login-missions.jsx の changelogEntryId と同じ計算
const idOf = (entry) => {
  if (typeof entry.fixedId === 'string' && entry.fixedId) return entry.fixedId;
  const source = entry.id || [entry.type, entry.idTitle || entry.title, ...(entry.items || [])].join('\u001f');
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) { hash ^= source.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return `${entry.type || 'notice'}-${(hash >>> 0).toString(36)}`;
};
const parse = (src) => { const c = vm.createContext({}); vm.runInContext(`${src}\nthis.C = CHANGELOG;`, c); return c.C.filter((e) => e && typeof e === 'object'); };
const seenByPlayers = (e, nowMs) => e.dev !== true && !e.releaseFlag && (!e.visibleFrom || Date.parse(e.visibleFrom) <= nowMs);

// 前の版を決める
let base = args.includes('--base') ? args[args.indexOf('--base') + 1] : null;
if (!base) {
  const head = tryGit('rev-parse', 'HEAD');
  const mb = tryGit('merge-base', 'HEAD', 'origin/main');
  base = mb && mb !== head ? mb : tryGit('rev-parse', 'HEAD^1');
}
const baseSrc = base ? tryGit('show', `${base}:${FILE}`) : null;
if (!baseSrc) { console.log('OK: 比べる前の版が無い(浅い取り込み・最初のコミット)ので見ない'); process.exit(0); }

const curSrc = fs.readFileSync(path.join(ROOT, FILE), 'utf8');
const before = parse(baseSrc);
const now = parse(curSrc);
const nowIds = new Set(now.map(idOf));
const aliasOk = new Set(now.flatMap((e) => (Array.isArray(e.seenAliases) ? e.seenAliases : [])));
const commitMs = Date.parse(tryGit('show', '-s', '--format=%cI', base) || '') || Date.now();

const grams = (s) => { const g = new Set(); for (let i = 0; i < s.length - 1; i += 1) g.add(s.slice(i, i + 2)); return g; };
const sim = (a, b) => { const A = grams(a); const B = grams(b); let n = 0; A.forEach((x) => { if (B.has(x)) n += 1; }); return n / Math.max(1, Math.min(A.size, B.size)); };
const txt = (e) => `${e.title || ''}\n${(e.items || []).join('\n')}`;
const beforeIds = new Set(before.map(idOf));
const fresh = now.filter((e) => !beforeIds.has(idOf(e)));

const lost = before.filter((e) => seenByPlayers(e, Math.max(commitMs, Date.now())) && !nowIds.has(idOf(e)) && !aliasOk.has(idOf(e)));
const ng = [];
lost.forEach((o) => {
  let best = null; let bs = 0;
  fresh.forEach((n) => { const s = sim(txt(o), txt(n)) + (n.date === o.date ? 0.15 : 0); if (s > bs) { bs = s; best = n; } });
  if (best && bs >= 0.55) ng.push({ old: idOf(o), from: o, to: best });
});

if (ng.length && args.includes('--fix')) {
  let src = curSrc; let done = 0; const left = [];
  ng.forEach(({ old, to }) => {
    const dq = `date: "${to.date}",`;
    const hits = [];
    let i = -1;
    while ((i = src.indexOf(dq, i + 1)) >= 0) {
      const next = src.indexOf('date: "', i + dq.length);
      const block = src.slice(i, next < 0 ? src.length : next);
      if (block.includes(to.title)) hits.push(i);
    }
    if (hits.length !== 1) { left.push(`${to.date} ${String(to.title).slice(0, 30)}`); return; }
    const at = hits[0] + dq.length;
    const m = /^\s*seenAliases:\[([^\]]*)\],/.exec(src.slice(at));
    if (m) src = `${src.slice(0, at + m.index)} seenAliases:[${m[1]}${m[1].trim() ? ',' : ''}'${old}'],${src.slice(at + m[0].length)}`;
    else src = `${src.slice(0, at)} seenAliases:['${old}'],${src.slice(at)}`;
    done += 1;
  });
  fs.writeFileSync(path.join(ROOT, FILE), src);
  console.log(`直した: 前の印を seenAliases へ足した ${done} 件${left.length ? ` / 足せない(手で足す) ${left.join(' | ')}` : ''}`);
  process.exit(left.length ? 1 : 0);
}
if (ng.length) {
  console.log(`NG: 出した更新履歴の題・本文を書き直して、既読の印が変わった ${ng.length} 件(読んだ人に NEW が戻る)`);
  ng.slice(0, 15).forEach(({ old, from, to }) => console.log(`  - ${from.date} 「${String(from.title).slice(0, 30)}」 前の印 ${old} → 直した項目に seenAliases:['${old}'] を足す`));
  console.log('  → node tools/changelog/changelog-id-stable-check.js --fix で足せる(前の版との比べ: ' + String(base).slice(0, 9) + ')');
  process.exit(1);
}
console.log(`OK: 出した更新履歴の既読の印は変わっていない(前の版 ${String(base).slice(0, 9)} と比べた・前の印の読み替え ${aliasOk.size} 件)`);
