#!/usr/bin/env node
// クリスマスのミステリーノベル: 分岐の地図「聖夜の見取り図」の読み直しの保存(mh_xmas_novel_route_v1・台帳 r1126-102)を確かめる。
//   ① 通しで遊んだ時に問いの行で残す状態と、地図より前の保存(章の頭 snaps・読んだ印 read)から機械で作る状態が、中身まで同じ
//   ② 機械で作るのは1回だけ(seeded の印があれば何もしない)
//   ③ 正規化: 壊れた値・台本に無い場面・問いの行でなくなった物・形の違うキーを捨てる。back も cur と同じ正規化
//   ④ 大きさ: 両方の派で全部通っても、端末に書く形(v2)で 20万字以下(r1126-108 で 6万字から9万字、r1126-115 追記20 で20万字へ上げた)
//   ⑤ mh_xmas_novel_v1 の正規化(xmasNovelNormalize)は route のキーを持たない(今の保存の形を変えていない)
//   ⑥ 軽くした形 v2: 古い形 v1 と同じ所・同じ手がかり帳へ戻れる / 書き直しても変わらない / 大きさ / 壊れた番号を捨てる / 古い版のゲームが v2 を読んでも場所には戻れる
// 使い方: node tools/novel/xmas-novel-route-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelRowAt, xmasNovelFreshCur, xmasNovelSettle, xmasNovelStep, xmasNovelAnswer, xmasNovelJump, xmasNovelOptionsOf, xmasNovelCtx, xmasNovelApplyRow,
  xmasNovelEndingAhead, xmasNovelNormalize, xmasNovelRouteSeed, xmasNovelRouteRecord, xmasNovelRouteNormalize, xmasNovelRoutePack, XMAS_NOVEL_ROUTE_KEY };`, ctx);
const E = ctx.E;
const S = E.S;
let bad = 0;
const check = (name, ok, detail = '') => { if (!ok) bad += 1; console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); };

// 通しで遊ぶ(安全な方・正解。late なら1回目の推理で「まだ決めない」)。問いの行で route に残し、保存の read・snaps も作る
const play = (side, late, stopAt) => {
  const read = new Set(); const snaps = {};
  let route = E.xmasNovelRouteNormalize(null, S);
  let st = E.xmasNovelSettle(S, E.xmasNovelFreshCur(S));
  let last = null;
  for (let g = 0; st && st.row && g < 8000; g += 1) {
    const r = st.row;
    if (st.scene.chapter !== last) { last = st.scene.chapter; if (/^C\d+$/.test(last) && !snaps[last]) snaps[last] = { ...st.cur, idx: 0, scene: st.scene.id }; }
    if (r.k) read.add(r.k);
    if (r.t !== 'q') { st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, r)); continue; }
    route = E.xmasNovelRouteRecord(route, S, st.cur);
    if (r.id === stopAt) return { save: { read: [...read], snaps, cur: st.cur, endings: [] }, route };
    const c = E.xmasNovelCtx(S, st.cur, []);
    let pick;
    if (r.kind === 'present') pick = r.answer[0];
    else if (r.kind === 'person') pick = late && r.id === 'Q7a' ? '__undecided' : r.answer[0];
    else {
      const o = E.xmasNovelOptionsOf(r, c);
      pick = r.id === 'A1' ? side : r.once ? (r.answer ? r.answer[0] : o[0].i) : (o.find((x) => !(x.to && E.xmasNovelEndingAhead(S, x.to)) && !(x.set || []).some((y) => /^f_late_/.test(y.k) && y.v === 1)) || o[0]).i; // 遅れて効く危ない選択(f_late_*=1・行き先を書かない)も避ける。避けないと第2章の A2b から END-X4 へ入り、Q2a 以降の分かれ目ができなかった
    }
    const a = E.xmasNovelAnswer(S, st.cur, r, pick, []);
    let cc = a.cur; a.replies.forEach((x) => { cc = E.xmasNovelApplyRow(cc, x); });
    st = a.then === 'next' ? E.xmasNovelStep(S, cc) : a.then === 'retry' ? E.xmasNovelSettle(S, cc) : E.xmasNovelSettle(S, E.xmasNovelJump(S, cc, a.then.to));
  }
  return { save: { read: [...read], snaps, cur: null, endings: [] }, route };
};

// やり直しの無い推理(once)より後ろにある、同じ章の問いの ID(古い保存から地図を作る xmasNovelRouteSeed は once で止まる)
const AFTER_ONCE = new Set();
{
  const onceAt = {};
  S.scenes.forEach((sc) => (sc.rows || []).forEach((r) => {
    if (r.t !== 'q') return;
    if (onceAt[sc.chapter] && !r.once) AFTER_ONCE.add(r.id);
    if (r.once) onceAt[sc.chapter] = true;
  }));
}
let total = 0;
[[0, false, 'Q6b'], [0, false, null], [0, true, null], [1, false, null], [1, true, null]].forEach(([side, late, stop]) => {
  const label = `${side ? 'ソラシド派' : 'あつ派'}${late ? '・後半' : ''}${stop ? `・${stop}で止め` : ''}`;
  const { save, route } = play(side, late, stop);
  const seeded = E.xmasNovelRouteSeed(S, save, null);
  // 1回目の推理(やり直しなし)の先(2段目 Q7m・3段目 Q7h・4段目 Q7k)は機械では作らない(1回目の推理から読み直せば着く。
  //   地図より前の古い保存に Q7h・Q7k の記録はありえない・r1126-115 追記37)
  //   2回目の推理(Q11a)の先の段(Q11b など・解決編の書き足し)も同じ。やり直しの無い推理より後ろの、同じ章の問いは機械では作らない
  const want = Object.keys(route.at).filter((k) => !/^Q7[mhk]\|/.test(k) && !AFTER_ONCE.has(k.split('|')[0])).sort();
  const extra = Object.keys(route.at).filter((k) => /^Q7[hk]\|/.test(k) && !seeded.at[k]);
  if (process.env.ROUTE_VERBOSE) console.log(`  ${label}: 機械で作らない先の問い ${extra.join(' ')}`);
  const got = Object.keys(seeded.at).sort();
  const same = want.filter((k) => JSON.stringify(route.at[k]) === JSON.stringify(seeded.at[k]));
  if (process.env.ROUTE_VERBOSE) { const miss = want.filter((k) => !seeded.at[k]); const diff = want.filter((k) => seeded.at[k] && JSON.stringify(route.at[k]) !== JSON.stringify(seeded.at[k])); console.log(`  ${label}: 機械に無い ${miss.join(" ")} / 中身が違う ${diff.join(" ")} / 余計 ${got.filter((k) => !route.at[k]).join(" ")}`); }
  check(`① ${label}: 機械で作った分かれ道が、通しの状態と中身まで同じ`, same.length === want.length && got.length === want.length, `通し${want.length} 機械${got.length} 同じ${same.length}`);
  check(`② ${label}: 2回目は何もしない`, E.xmasNovelRouteSeed(S, save, seeded) === seeded && seeded.seeded === 1);
  total = Math.max(total, JSON.stringify(E.xmasNovelRouteNormalize(JSON.parse(JSON.stringify(route)), S)).length);
});
// 両方の派で全部
{
  const a = play(0, true, null).route; const b = play(1, true, null).route; const c = play(0, false, null).route; const d = play(1, false, null).route;
  const all = { v: 1, at: { ...a.at, ...b.at, ...c.at, ...d.at }, back: null, seeded: 1 };
  // 測るのは端末に実際に書く形(軽くした形 v2)。古い形 v1 を読めることは ⑥ で別に確かめる(2026-11-29 窓口の判断)
  const n = JSON.stringify(E.xmasNovelRoutePack(E.xmasNovelRouteNormalize(all, S))).length;
  // 上限は r1126-108(分かれ道を弾ごとに足す)で 6万字 → 9万字。端末の保存(数MB)に対して十分小さい
  // 2026-11-29 r1126-115 追記20(本編に強制バッド6つの選択を足して 11万字)で 9万字 → 20万字(窓口の判断。保存の形は変えない・端末の保存枠 5MB に対して十分小さい。1か所ごとを軽くする直しは開発部の別の仕事)
  check('④ 両方の派で全部通っても 20万字以下(書く形 v2 で測る)', n <= 200000, `${Object.keys(all.at).length}か所 ${n}字`);
}
// ⑥ 軽くした形 v2(書くのは v2・読むのは v1 と v2)
{
  const a = play(0, true, null).route; const b = play(1, true, null).route; const c = play(0, false, null).route; const d = play(1, false, null).route;
  const v1 = { v: 1, at: { ...a.at, ...b.at, ...c.at, ...d.at }, back: c.at[Object.keys(c.at)[3]], seeded: 1 };
  const fromV1 = E.xmasNovelRouteNormalize(JSON.parse(JSON.stringify(v1)), S);
  const packed = JSON.parse(JSON.stringify(E.xmasNovelRoutePack(fromV1))); // 端末に書いて読み直すのと同じ
  const fromV2 = E.xmasNovelRouteNormalize(packed, S);
  check('⑥ v1 と v2 で、読んだ中身が同じ(全部の分かれ道・読み直す前の続き)', JSON.stringify(fromV1) === JSON.stringify(fromV2), `${Object.keys(fromV2.at).length}か所`);
  const same = Object.keys(fromV1.at).filter((k) => { const x = E.xmasNovelSettle(S, fromV1.at[k]); const y = E.xmasNovelSettle(S, fromV2.at[k]); return x && y && x.row && y.row && x.row.id === y.row.id && JSON.stringify(x.cur.clues) === JSON.stringify(y.cur.clues); });
  check('⑥ v1 と v2 で、↺ の飛ぶ先が同じ行・同じ手がかり帳', same.length === Object.keys(fromV1.at).length, `${same.length}/${Object.keys(fromV1.at).length}`);
  check('⑥ v2 を読んで書き直しても変わらない', JSON.stringify(E.xmasNovelRoutePack(fromV2)) === JSON.stringify(packed));
  const n1 = JSON.stringify(fromV1).length; const n2 = JSON.stringify(packed).length;
  check('⑥ v2 は v1 の3分の1以下', n2 * 3 <= n1, `v1 ${n1}字 → v2 ${n2}字`);
  const k = Object.keys(packed.at)[5];
  const broken = JSON.parse(JSON.stringify(packed)); broken.at[k].c = [0, 99999, 'x', -1, 1.5]; broken.at[k].a = [99999, null];
  const nb = E.xmasNovelRouteNormalize(broken, S);
  check('⑥ v2 の壊れた番号は捨て、正しい番号だけ読む', nb.at[k] && nb.at[k].clues.length === 1 && Object.keys(nb.at[k].ans).length === 0);
  // 古い版のゲーム(v2 を知らない)が v2 を読んだとき: 場所・フラグ・パネルは残る(手がかり帳と答えは空になる)
  const legacy = E.xmasNovelRouteNormalize({ ...packed, v: 1 }, S);
  check('⑥ 古い版のゲームが v2 を読んでも、全部の分かれ道の場所には戻れる', Object.keys(legacy.at).length === Object.keys(fromV1.at).length && Object.keys(legacy.at).every((x) => legacy.at[x].scene === fromV1.at[x].scene && legacy.at[x].idx === fromV1.at[x].idx && JSON.stringify(legacy.at[x].flags) === JSON.stringify(fromV1.at[x].flags)));
}
// ③ 正規化
{
  const { route } = play(0, false, 'Q6b');
  const k = Object.keys(route.at).find((x) => x.startsWith('Q2a|'));
  const broken = { v: 9, seeded: 'x', back: { scene: 'NO-SUCH', idx: 0 }, at: {
    [k]: route.at[k],
    'Q2a|7': route.at[k], // 派の数が範囲外
    'zzz': route.at[k], // 形の違うキー
    'Q3a|1': route.at[k], // 中身が Q3a の行ではない(Q2a の状態)
    'A2|1': { scene: 'NO-SUCH', idx: 3 }, // 台本に無い場面 → 同じ問い A2 の行を探して指し直す(つづきからの逃げ道・xmas-novel-resume-check.js)
    'A5|1': 'こわれた',
  } };
  const n = E.xmasNovelRouteNormalize(broken, S);
  check('③ 正規化: 正しい物と指し直した物だけ残し、壊れた物・別の行の物は捨てる', Object.keys(n.at).sort().join(',') === [k, 'A2|1'].sort().join(','), Object.keys(n.at).join(','));
  check('③ 正規化: 台本に無い場面を指す分かれ目は、同じ問いの行へ指し直す', !!n.at['A2|1'] && E.xmasNovelRowAt(S, n.at['A2|1']).id === 'A2', JSON.stringify(n.at['A2|1']));
  check('③ 正規化: seeded は 1 以外なら 0、back が壊れていれば null', n.seeded === 0 && n.back === null && n.v === 1);
  const empty = E.xmasNovelRouteNormalize(null, S);
  check('③ 正規化: 保存が無いときは空', JSON.stringify(empty) === JSON.stringify({ v: 1, at: {}, back: null, seeded: 0 }));
}
check('⑤ mh_xmas_novel_v1 の正規化に route の項目は入らない', !('at' in E.xmasNovelNormalize(null, S)) && !('back' in E.xmasNovelNormalize(null, S)));
check('⑤ 新しいキーの名前', E.XMAS_NOVEL_ROUTE_KEY === 'mh_xmas_novel_route_v1');
console.log(bad ? `\n${bad}件のNGがあります` : '\nOK: 分岐の地図の読み直しの保存');
process.exit(bad ? 1 : 0);
