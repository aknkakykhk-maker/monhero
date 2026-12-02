#!/usr/bin/env node
// 事件簿の見取り図「未読の頁への道しるべ」から飛んだ先で、その結末へ本当に着けるかの見張り(r1202-017)。
//   プレイヤーの報告「見取り図から未読のストーリーに進んだとき、全ての選択肢を試しても読破できないところがあるという罠があった」。
//   見取り図は、分かれ道の記録(mh_xmas_novel_route_v1 の at・最後に通った時の状態)や章の頭の記録(snaps)へ飛ぶ。
//   その記録が別の道で来た時の物だと、その結末に要る印(遅れて効く旗・名指し・派・手がかりなど)が立っておらず、どう選んでも着かない。
//   ここでは「いろいろな結末へ向かった直後の記録」を作り、まだの結末ごとに、画面と同じ道しるべの飛び先(xmasNovelMapWayJump)から
//   着けるか(案内の道探し xmasNovelGuideSearch に読み始めを渡す)を確かめる。
//   記録の作り方: 結末ごとに案内の道(はじめから・ほかの結末は全部見た)で通しで読み、分かれ道に着くたび at を上書き・章に入ったら snaps。
//   それを「最後に読んだのがその結末への道」だった人の保存とみなす。あつ派・ソラシド派の両方の見取り図で見る。
// 使い方: node tools/novel/xmas-novel-map-reach-check.js [--raw] [--verbose]
//   --raw … 直す前の飛び先(記録そのまま)でも数える(罠の洗い出し用)。ふだんは直した後の飛び先だけを見る
//   → 最後に OK / NG の要約
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const RAW = process.argv.includes('--raw');
const VERBOSE = process.argv.includes('--verbose');
const cutAt = (f, mark) => {
  const s = fs.readFileSync(P(f), 'utf8');
  const i = s.indexOf(mark);
  if (i < 0) { console.log(`NG ${f} に「${mark}」が無い`); process.exit(1); }
  return s.slice(0, i);
};
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}
${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
${cutAt('79-xmas-novel-guide.jsx', '// ---- 見取り図の道しるべの窓に出す欄 ----')}
${cutAt('79-xmas-novel-ends.jsx', 'const XmasNovelEndShelf =')}
${cutAt('79-xmas-novel-map.jsx', 'const XmasNovelMap =')}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelScenes, xmasNovelFreshCur, xmasNovelSettle, xmasNovelGuideFind, xmasNovelGuideSearch, xmasNovelGuideAfter, xmasNovelGuideSkip,
  xmasNovelMapTodo, xmasNovelMapWayJump: typeof xmasNovelMapWayJump === 'function' ? xmasNovelMapWayJump : null, xmasNovelJumpOf, xmasNovelMapModel, xmasNovelRouteKeyOf, xmasNovelNormalizeCur };`, ctx);
const E = ctx.E;
const S = E.XMAS_NOVEL_SCRIPT;
const scenes = E.xmasNovelScenes(S);
const ids = [...new Set(scenes.filter((s) => s.ending && s.ending.id).map((s) => s.ending.id))];
const readAll = [...new Set(scenes.flatMap((s) => (s.rows || []).filter((r) => r && r.k).map((r) => r.k)))];
const NONE = new Set(['END-KG4']); // 案内しない頁(推理をわざと外して着く。79-xmas-novel-guide.jsx の XMAS_NOVEL_GUIDE_NONE)
const t0 = Date.now();

// ---- 記録を作る: 案内の道どおりに通しで読み、分かれ道の at・章の頭の snaps を書く(画面と同じ書き方) ----
const recordOf = (endId, seen) => {
  let found = null;
  try { found = E.xmasNovelGuideFind(S, seen, endId, 60000); } catch (e) { found = null; }
  if (!found || !found.path) return null;
  const at = {}; const snaps = {};
  const picks = found.path.slice();
  let st = E.xmasNovelSettle(S, found.start, seen);
  let lastCh = null;
  for (let g = 0; st && g < 40000; g += 1) {
    const sc = st.scene || E.xmasNovelScenes(S).find((x) => x.id === st.cur.scene);
    if (sc && sc.chapter && sc.chapter !== lastCh) { lastCh = sc.chapter; if (!snaps[sc.chapter] || st.cur.idx === 0) snaps[sc.chapter] = { ...st.cur, idx: 0 }; }
    if (!st.row) break;
    if (st.row.t !== 'q') { st = E.xmasNovelGuideSkip(S, st, seen); continue; }
    const c = E.xmasNovelNormalizeCur(st.cur, S);
    if (c) at[E.xmasNovelRouteKeyOf(st.row.id, c)] = c;
    const p = picks.shift();
    if (!p || p.q !== st.row.id) break;
    st = E.xmasNovelGuideAfter(S, st, st.row, p.pick, seen);
  }
  return { at, snaps };
};
// その状態から endId へ着けるか(案内の道探しに読み始めを渡す)
const reach = (cur, endId, seen) => {
  if (!cur || !cur.scene) return false;
  for (const [jump, budget] of [[true, 30000], [false, 120000]]) {
    const r = E.xmasNovelGuideSearch(S, seen, endId, { starts: [cur], jump, budget });
    if (r && r.path) return true;
  }
  return false;
};

const recs = {};
ids.forEach((id) => { recs[id] = recordOf(id, { endings: ids.filter((x) => x !== id), read: readAll }); });
const noRec = ids.filter((id) => !recs[id] && !NONE.has(id));

const traps = new Map(); // `${E}|${飛び先}` → { e, way, from:[] }
let tried = 0; const memo = new Map();
const checkOne = (e, src, side, mode) => {
  const rec = recs[src];
  if (!rec) return;
  const seen = { endings: ids.filter((x) => x !== e), read: readAll };
  const save = { endings: seen.endings, read: readAll, snaps: rec.snaps, cur: null };
  const route = { at: rec.at };
  let w = null;
  if (mode === 'raw' || !E.xmasNovelMapWayJump) {
    // 直す前と同じ: 分かれ道の直前 → 編の入口 → 章の頭(記録そのまま)
    const model = E.xmasNovelMapModel(S);
    const allNodes = [...Object.values(model.chapters).flatMap((c) => c.nodes), ...model.arcs.flatMap((a) => a.nodes)];
    for (const n of allNodes.filter((x) => x.ends.includes(e))) { const j = E.xmasNovelJumpOf(S, save, route, { node: n.id }, side); if (j) { w = { jump: j, go: `node:${n.id}` }; break; } }
    if (!w) { const a = model.arcs.find((x) => x.ends.includes(e) || x.nodes.some((n) => n.ends.includes(e))); if (a) { const j = E.xmasNovelJumpOf(S, save, route, { arc: a.id }, side); if (j) w = { jump: j, go: `arc:${a.id}` }; } }
    if (!w) {
      const t = E.xmasNovelMapTodo(S, save).groups.flatMap((g) => g.list).find((x) => x.e === e);
      const cid = t && t.gate && t.gate.scene ? t.gate.scene.chapter : null;
      const j = cid ? E.xmasNovelJumpOf(S, save, route, { chapter: cid }, side) : null;
      if (j) w = { jump: j, go: `chapter:${cid}` };
    }
  } else {
    w = E.xmasNovelMapWayJump(S, save, route, e, side);
  }
  if (!w || !w.jump || !w.jump.cur) return;
  const cur = w.jump.cur;
  const key = `${e}|${JSON.stringify([cur.scene, cur.idx, cur.flags, Object.keys(cur.ans || {}).sort(), (cur.clues || []).map((c) => c.n).sort(), cur.panel])}`;
  let ok = memo.get(key);
  if (ok === undefined) { tried += 1; ok = reach(cur, e, seen); memo.set(key, ok); }
  if (!ok) {
    const k = `${e}|${w.key || w.go}`;
    if (!traps.has(k)) traps.set(k, { e, go: w.key || w.go, at: `${cur.scene}:${cur.idx}`, from: [] });
    traps.get(k).from.push(`${src}/${side === 2 ? 'ソ' : 'あ'}`);
  }
};
const modes = RAW ? ['raw', 'fixed'] : ['fixed'];
const result = {};
modes.forEach((mode) => {
  traps.clear();
  ids.forEach((e) => {
    if (NONE.has(e)) return;
    ids.forEach((src) => { if (src !== e) [1, 2].forEach((side) => checkOne(e, src, side, mode)); });
  });
  result[mode] = [...traps.values()];
});

const bad = [];
if (!E.xmasNovelMapWayJump) bad.push('79-xmas-novel-map.jsx に xmasNovelMapWayJump(道しるべの飛び先)が無い');
noRec.forEach((id) => bad.push(`${id}: 記録を作れない(案内の道が見つからない)`));
(result.fixed || []).forEach((t) => bad.push(`${t.e}: ${t.go}(${t.at})から着けない ← 記録の元 ${t.from.length}件 例 ${t.from.slice(0, 3).join(' ')}`));
if (RAW) {
  const raw = result.raw || [];
  console.log(`直す前の飛び先で着けない所: ${raw.length}件(結末 ${new Set(raw.map((t) => t.e)).size}個)`);
  raw.slice(0, VERBOSE ? 999 : 40).forEach((t) => console.log(`  ${t.e}: ${t.go}(${t.at}) ← 記録の元 ${t.from.length}件 例 ${t.from.slice(0, 3).join(' ')}`));
}
const sec = ((Date.now() - t0) / 1000).toFixed(1);
if (bad.length) {
  bad.slice(0, VERBOSE ? 999 : 30).forEach((b) => console.log(`NG ${b}`));
  console.log(`NG 見取り図の道しるべの飛び先: ${bad.length}件(結末 ${ids.length}・確かめた飛び先 ${tried}・${sec}s)`);
  process.exit(1);
}
console.log(`OK 見取り図の道しるべの飛び先から、まだの結末へ全部着ける(結末 ${ids.length}・記録の元 ${ids.length - noRec.length}×2派・確かめた飛び先 ${tried}・${sec}s)`);
