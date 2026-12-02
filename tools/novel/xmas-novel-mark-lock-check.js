#!/usr/bin/env node
// 事件簿(クリスマスのミステリーノベル)の「印」が台本の書き直しでずれないかを見張る(2026-12-02 不具合「見取り図で分かれ道見たことになってない」)。
//   見取り図の「見た」・↺ の飛ぶ先・綴じた結末は、保存の中の問いの ID(mh_xmas_novel_route_v1 の at のキー「問いID|派」・読んだ印の行ID)と
//   結末の ID(mh_xmas_novel_v1 の endings)で台本とつながっている。台本の文を書き直しても、この ID さえ残れば印は合う。
//   ① 台本の問いの ID が、分かれ道の記録のキーの形(XMAS_NOVEL_ROUTE_KEY_RE)に全部合う(合わない ID は書くたびに捨てられていた)
//   ② 問いの ID は台本の中で1つずつ・ほかの行の ID とかぶらない(見取り図は読んだ印を問いの ID で引く)
//   ③ 問いの数 × 派 3 が、記録の上限(XMAS_NOVEL_ROUTE_MAX)に収まる
//   ④ 全部の問い × 両方の派の記録が、端末に書いて読み直しても1つも欠けない
//   ⑤ 錠(xmas-novel-mark-lock.json)にある問い・結末の ID が、台本から消えていない
//      消えると、前に読んだ人の印・見た結末がその分だけ合わなくなる。文は変えてよいが ID は残す。
//      どうしても消すときだけ --update で錠を書き直し、PR に理由と「前の印をどう読むか」を書く
// 使い方: node tools/novel/xmas-novel-mark-lock-check.js          (結果は最後の数行だけ見ればよい)
//         node tools/novel/xmas-novel-mark-lock-check.js --update  台本の今の ID を錠へ書く(足した ID を錠へ入れるとき)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const LOCK = path.join(__dirname, 'xmas-novel-mark-lock.json');
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelScenes, xmasNovelRouteNormalize, xmasNovelRoutePack, XMAS_NOVEL_ROUTE_KEY_RE, XMAS_NOVEL_ROUTE_MAX };`, ctx);
const E = ctx.E;
const S = E.S;
let bad = 0;
const check = (name, ok, detail = '') => { if (!ok) bad += 1; if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); };

const qs = []; const others = new Set(); const endIds = [];
E.xmasNovelScenes(S).forEach((s) => {
  if (s.ending && s.ending.id && !endIds.includes(s.ending.id)) endIds.push(s.ending.id);
  (s.rows || []).forEach((r, idx) => {
    if (!r) return;
    if (r.t === 'q') qs.push({ id: r.id, scene: s.id, idx });
    else if (r.id !== undefined) others.add(String(r.id));
  });
});
const qIds = qs.map((q) => q.id);

if (process.argv.includes('--update')) {
  fs.writeFileSync(LOCK, `${JSON.stringify({ note: '事件簿の問いと結末の ID の錠。台本の書き直しで消さない(tools/novel/xmas-novel-mark-lock-check.js)', questions: [...qIds].sort(), endings: [...endIds].sort() }, null, 1)}\n`);
  console.log(`錠を書き直した: 問い ${qIds.length} / 結末 ${endIds.length}`);
  process.exit(0);
}

// ①
const badKey = qIds.filter((id) => !E.XMAS_NOVEL_ROUTE_KEY_RE.test(`${id}|1`));
check('① 問いの ID が、分かれ道の記録のキーの形に全部合う', !badKey.length, badKey.join(' '));
// ②
const dup = qIds.filter((id, i) => qIds.indexOf(id) !== i);
check('② 問いの ID は台本の中で1つずつ', !dup.length, dup.join(' '));
const clash = qIds.filter((id) => others.has(id) || id.includes(':'));
check('② 問いの ID が、ほかの行の ID とかぶらない', !clash.length, clash.join(' '));
// ③
check('③ 問いの数 × 派 3 が記録の上限に収まる', qIds.length * 3 <= E.XMAS_NOVEL_ROUTE_MAX, `${qIds.length}問 × 3 / 上限 ${E.XMAS_NOVEL_ROUTE_MAX}`);
// ④
{
  const at = {};
  qs.forEach((q) => [1, 2].forEach((v) => { at[`${q.id}|${v}`] = { scene: q.scene, idx: q.idx, flags: { f_A1: v }, clues: [], ans: {}, panel: {} }; }));
  const norm = E.xmasNovelRouteNormalize({ v: 1, at, back: null, seeded: 1 }, S);
  const again = E.xmasNovelRouteNormalize(JSON.parse(JSON.stringify(E.xmasNovelRoutePack(norm))), S);
  const lost = Object.keys(at).filter((k) => !again.at[k]);
  check('④ 全部の問い × 両方の派の記録が、書いて読み直しても欠けない', !lost.length, `${Object.keys(again.at).length}/${Object.keys(at).length}${lost.length ? ` 欠け: ${lost.slice(0, 12).join(' ')}` : ''}`);
}
// ⑤
let lock = null;
try { lock = JSON.parse(fs.readFileSync(LOCK, 'utf8')); } catch (e) { lock = null; }
check('⑤ 錠がある', !!lock && Array.isArray(lock.questions) && Array.isArray(lock.endings), path.relative(ROOT, LOCK));
if (lock) {
  const goneQ = lock.questions.filter((id) => !qIds.includes(id));
  const goneE = lock.endings.filter((id) => !endIds.includes(id));
  check('⑤ 錠にある問いの ID が台本から消えていない(文は変えてよい・ID は残す)', !goneQ.length, goneQ.join(' '));
  check('⑤ 錠にある結末の ID が台本から消えていない', !goneE.length, goneE.join(' '));
  const newQ = qIds.filter((id) => !lock.questions.includes(id));
  const newE = endIds.filter((id) => !lock.endings.includes(id));
  if (newQ.length || newE.length) console.log(`(お知らせ) 錠に無い新しい ID: ${[...newQ, ...newE].join(' ')} → node tools/novel/xmas-novel-mark-lock-check.js --update で錠へ足す`);
}
console.log(bad ? `\nNG: 事件簿の印の錠 ${bad}件` : `\nOK: 事件簿の印の錠(問い ${qIds.length} / 結末 ${endIds.length})`);
process.exit(bad ? 1 : 0);
