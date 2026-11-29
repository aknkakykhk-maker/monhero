#!/usr/bin/env node
// 事件簿の「つづきから」の逃げ道の見張り。開催中に台本を書き換えて、保存(mh_xmas_novel_v1 の cur・snaps、
// mh_xmas_novel_route_v1 の分かれ目)が、消えた・変わった場面や行を指しても壊れないか。
//   1. 消えた場面(同じ章の仲間の ID)… 同じ章の頭から(章に入ったときの記録 snaps があればその状態)
//   2. 章ごと消えた場面 … 直前に読んだ章の頭から(読んだ印 read のいちばん新しい物)
//   3. 何も分からない … null(今までどおり、はじめから)
//   4. 行の位置がはみ出した … 場面の頭から
//   5. 地図の分かれ目の問いの行が動いた … 同じ問いの行を探して指し直す。無い問いは捨てる
//   6. 渡した保存を書き換えていない(読むだけ)・何度読んでも同じ
// 使い方: node tools/novel/xmas-novel-resume-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelNormalize, xmasNovelRouteNormalize, xmasNovelSceneById, xmasNovelRowAt };`, ctx);
const E = ctx.E;
const S = E.XMAS_NOVEL_SCRIPT;
const fails = [];
const fail = (m) => fails.push(m);
const J = (x) => JSON.stringify(x);

const scenes = S.scenes.filter((s) => !s.ending);
const headOf = (ch) => { const ss = scenes.filter((s) => s.chapter === ch); return ss.find((s) => !s.jumpOnly) || ss[0]; };
const c3 = headOf('C3');
const c5 = headOf('C5');
if (!c3 || !c5) fail('第3章・第5章の頭の場面が無い(検査の前提が崩れた)');
const mid5 = S.scenes.find((s) => s.chapter === 'C5' && s.id !== c5.id && !s.ending);

// 1. 同じ章の消えた場面 → 同じ章の頭(今の状態のまま)
{
  const raw = { cur: { scene: 'C3-99z', idx: 4, flags: { f_A1: 1 }, clues: [{ n: 'x', d: 'y' }] }, read: [`${c5.id}:x`] };
  const before = J(raw);
  const n = E.xmasNovelNormalize(raw, S);
  if (!n.cur || n.cur.scene !== c3.id || n.cur.idx !== 0) fail(`消えた場面 C3-99z が第3章の頭(${c3.id})にならない: ${J(n.cur)}`);
  else if (n.cur.flags.f_A1 !== 1 || n.cur.clues.length !== 1) fail('消えた場面の逃げ道で、フラグ・手がかりが消えた');
  if (J(raw) !== before) fail('読み込みで渡した保存を書き換えた');
  if (J(E.xmasNovelNormalize(n, S)) !== J(n)) fail('逃がしたあとの保存を読み直すと変わる(何度読んでも同じでない)');
}
// 1b. 章に入ったときの記録があれば、その状態で章の頭から
{
  const snap = { scene: c3.id, idx: 0, flags: { f_A1: 2 }, clues: [], ans: {}, panel: {} };
  const n = E.xmasNovelNormalize({ cur: { scene: 'C3-99z', idx: 2, flags: { f_A1: 1, f_zz: 1 } }, snaps: { C3: snap } }, S);
  if (!n.cur || n.cur.scene !== c3.id || n.cur.flags.f_A1 !== 2 || n.cur.flags.f_zz !== undefined) fail(`章に入ったときの記録から始まらない: ${J(n.cur)}`);
}
// 2. 章ごと消えた場面 → 直前に読んだ章の頭
{
  const read = [`${c3.id}:a`, `${(mid5 || c5).id}:b`, 'ZZ-1:c'];
  const n = E.xmasNovelNormalize({ cur: { scene: 'QQ-7', idx: 1 }, read }, S);
  if (!n.cur || n.cur.scene !== c5.id) fail(`章ごと消えた場面が、直前に読んだ章(C5)の頭(${c5.id})にならない: ${J(n.cur)}`);
}
// 3. 何も分からない → null
{
  const n = E.xmasNovelNormalize({ cur: { scene: 'QQ-7', idx: 1 }, read: ['ZZ-1:c'] }, S);
  if (n.cur !== null) fail(`手がかりの無い消えた場面が null にならない: ${J(n.cur)}`);
}
// 4. 行の位置のはみ出し → 場面の頭
{
  const n = E.xmasNovelNormalize({ cur: { scene: c3.id, idx: c3.rows.length + 50 } }, S);
  if (!n.cur || n.cur.scene !== c3.id || n.cur.idx !== 0) fail(`はみ出した行の位置が場面の頭にならない: ${J(n.cur)}`);
  const ok = E.xmasNovelNormalize({ cur: { scene: c3.id, idx: c3.rows.length - 1 } }, S);
  if (!ok.cur || ok.cur.idx !== c3.rows.length - 1) fail('はみ出していない行の位置まで頭へ戻した');
}
// 5. 地図の分かれ目
{
  let qScene = null; let qIdx = -1;
  S.scenes.some((s) => { const i = (s.rows || []).findIndex((r, k) => r.t === 'q' && /^[AQ]\d+[a-z]?$/.test(r.id) && k > 0); if (i > 0) { qScene = s; qIdx = i; return true; } return false; });
  if (!qScene) fail('分かれ目の検査に使う問いの行が無い');
  else {
    const qid = qScene.rows[qIdx].id;
    const route = { at: { [`${qid}|0`]: { scene: qScene.id, idx: qIdx - 1 }, [`${qid}|1`]: { scene: 'C3-99z', idx: 0 }, 'Q99z|0': { scene: qScene.id, idx: qIdx } } };
    const before = J(route);
    const r = E.xmasNovelRouteNormalize(route, S);
    const a = r.at[`${qid}|0`];
    if (!a || a.scene !== qScene.id || a.idx !== qIdx) fail(`動いた問いの行(${qid})を指し直さない: ${J(a)}`);
    const b = r.at[`${qid}|1`];
    if (!b || E.xmasNovelRowAt(S, b).id !== qid) fail(`消えた場面を指す分かれ目(${qid})を、同じ問いの行へ指し直さない: ${J(b)}`);
    if (r.at['Q99z|0']) fail('台本に無い問いの分かれ目が残った');
    if (J(route) !== before) fail('地図の読み込みで渡した保存を書き換えた');
  }
}

if (fails.length) { console.log(`NG: つづきからの逃げ道 ${fails.length} 件`); fails.forEach((m) => console.log(`  - ${m}`)); process.exit(1); }
console.log(`OK: つづきからの逃げ道(消えた場面 → 章の頭 ${c3.id}・直前に読んだ章・行のはみ出し・地図の分かれ目)`);
