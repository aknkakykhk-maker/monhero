// ===== 事件簿の「案内つきで読む」(2026-12-01 社長「条件を満たしてるエンドは5000ビートポイントで最初の選択肢の分岐からスタートできてその後の選択もわかる要素」) =====
//  まだ見ていない結末のうち、開く条件(栞・ほかの結末)がそろっている物だけ、ビートP 5000 で
//  「その結末へ分かれる最初の選択」の直前から読み始め、その先の選ぶべき選択肢を光らせる。
//  道筋は台本から毎回求める(手で一覧を書かない。台本の見直しで道が変わってもずれない)。
//    1) 台本の場面のつながり(次の場面・選択肢の行き先・返しの行き先・分かれた版)から、目当ての結末へ着ける場面と、そこまでの近さを出す
//    2) 画面と同じ手順(xmasNovelSettle / Step / Answer)で、はじめから読み進めて選び方を探す。選ぶ順は「今までの道(①・正解)」→ 結末に近い物。
//       着けない場面へ入ったら引き返す。旗(フラグ)で分かれた版の場面で行き止まったら、その旗を変えた選択まで一気に戻る
//    3) 見つけた道のうち、今までの道と違う選択をする最初の問いの直前の状態(旗・手がかり・登場人物パネル・答え)から読み始める
//  保存: 新しいキー mh_xmas_novel_guide_v1 に { v:1, bought:{ 結末ID: { at:買った時刻 } } } だけ。
//    ビートP(mh_rhythm_event_points_v1)と買った印は1つの取引で書く(どちらかが書けなければ両方戻す・曲の交換と同じ)。
//    買った結末はもう一度払わずに何度でも案内つきで読み直せる(二重に引き落とさない)。見た結末には出さない。
//  案内つきで答えた問いは「一発で当てられなかった」として記録する(save.first の f=false・周の記録・ランキングも外れ。呼ぶ側 79-screen-xmas-novel.jsx の answer・ミハリ #8530)。
//  見た結末・栞・ランキングの結末の数は、ふつうに読んだ時と同じに数える(社長の判断)。

const XMAS_NOVEL_GUIDE_KEY = 'mh_xmas_novel_guide_v1';
const XMAS_NOVEL_GUIDE_PRICE = 5000;
const XMAS_NOVEL_GUIDE_BUDGET = 40000; // 探す手数の上限(行き止まりの多い結末でも、端末が固まらないように)

// ---- 台本の場面のつながり(台本が同じなら作り直さない) ----
let xmasNovelGuideGraphCache = null;
const xmasNovelGuideGraph = (script) => {
  if (xmasNovelGuideGraphCache && xmasNovelGuideGraphCache.script === script) return xmasNovelGuideGraphCache.g;
  const scenes = xmasNovelScenes(script);
  const byId = {}; const byBase = {}; const rowScene = {};
  scenes.forEach((s) => {
    byId[s.id] = s;
    const b = xmasNovelSceneBase(s.id); (byBase[b] = byBase[b] || []).push(s.id);
    (s.rows || []).forEach((r) => { if (r && r.id && !rowScene[r.id]) rowScene[r.id] = s.id; });
  });
  const endAll = scenes.filter((s) => xmasNovelIsEnding(s));
  // 「エンディングへ」で着く結末: 条件のある結末と、条件の無い最初の結末(xmasNovelNextScene の toEnding と同じ)
  const endScenes = [...endAll.filter((s) => s.cond).map((s) => s.id), ...endAll.filter((s) => !s.cond).slice(0, 1).map((s) => s.id)];
  const idsOfTo = (to) => {
    if (to === 'END') return endScenes;
    const sc = byId[to];
    if (sc) return byBase[xmasNovelSceneBase(sc.id)] || [sc.id];
    return rowScene[to] ? [rowScene[to]] : [];
  };
  const out = {};
  const fall = (s, i) => { // 並びで次へ(条件の無い場面に当たるまでの全部が候補。当たらなければ結末へ)
    let free = false; const b = xmasNovelSceneBase(s.id);
    for (let j = i + 1; j < scenes.length; j += 1) {
      const t = scenes[j];
      if (xmasNovelIsEnding(t)) break;
      if (t.jumpOnly || xmasNovelSceneBase(t.id) === b) continue;
      (byBase[xmasNovelSceneBase(t.id)] || [t.id]).forEach((x) => out[s.id].add(x));
      if (!t.cond) { free = true; break; }
    }
    if (!free) endScenes.forEach((e) => out[s.id].add(e));
  };
  // 幕引きの場面(結末の場面の「次」からたどる場面)は、終わったら「次」へだけ進む(並びでは進まない・xmasNovelSettle の c.end)
  const curtain = new Set();
  endAll.forEach((e) => { let n = e.next; for (let k = 0; k < 50 && n && n !== 'END' && byId[n] && !xmasNovelIsEnding(byId[n]) && !curtain.has(n); k += 1) { curtain.add(n); n = byId[n].next; } });
  scenes.forEach((s, i) => {
    out[s.id] = new Set();
    if (xmasNovelIsEnding(s) || curtain.has(s.id)) {
      if (s.next && s.next !== 'END' && byId[s.next] && !xmasNovelIsEnding(byId[s.next])) out[s.id].add(s.next);
      if (xmasNovelIsEnding(s)) return;
    } else if (s.next) {
      idsOfTo(s.next).forEach((x) => out[s.id].add(x));
      const f = s.next === 'END' ? null : byId[s.next];
      if (s.next !== 'END' && !(f && (f.jumpOnly || !f.cond)) && !s.past) fall(s, i);
    } else if (!s.past && !curtain.has(s.id)) fall(s, i);
    (s.rows || []).forEach((r) => {
      if (!r || r.t !== 'q') return;
      (r.options || []).forEach((o) => { if (o && o.to) idsOfTo(o.to).forEach((x) => out[s.id].add(x)); });
      Object.values(r.route || {}).forEach((t) => { if (typeof t === 'string') idsOfTo(t).forEach((x) => out[s.id].add(x)); });
      Object.values(r.replies || {}).forEach((l) => (Array.isArray(l) ? l : []).forEach((x) => { if (x && x.to) idsOfTo(x.to).forEach((y) => out[s.id].add(y)); }));
    });
  });
  const rev = {};
  Object.keys(out).forEach((a) => out[a].forEach((b) => { (rev[b] = rev[b] || []).push(a); }));
  const endSceneOf = {};
  endAll.forEach((s) => { if (s.ending && s.ending.id && !endSceneOf[s.ending.id]) endSceneOf[s.ending.id] = s.id; });
  const g = { byId, byBase, idsOfTo, rev, endSceneOf, dist: {} };
  xmasNovelGuideGraphCache = { script, g };
  return g;
};
// 目当ての結末の場面まで、何場面で着けるか(着けない場面は入っていない)
const xmasNovelGuideDist = (g, endScene) => {
  if (g.dist[endScene]) return g.dist[endScene];
  const d = { [endScene]: 0 }; const q = [endScene];
  while (q.length) { const x = q.shift(); (g.rev[x] || []).forEach((a) => { if (d[a] === undefined) { d[a] = d[x] + 1; q.push(a); } }); }
  g.dist[endScene] = d;
  return d;
};

// ---- 選び方を探す ----
// 今までの道: 行動の選択は「正解の①」か、強制バッド・遅れて効く危ない旗を立てない最初の物。推理の問い・名指しは正解
const xmasNovelGuideDanger = (o) => !!((o && o.to && /-[XY]$/.test(o.to)) || (o && Array.isArray(o.set) && o.set.some((s) => /^f_late_/.test(s.k) && s.v === 1)));
const xmasNovelGuideCondKeys = (c) => { const r = []; ((c && c.any) || []).forEach((g) => ((g && g.all) || []).forEach((a) => { if (a && a.k) r.push(a.k); })); return r; };
// 問いの選べる物(先頭が今までの道)
const xmasNovelGuidePicks = (script, row, cur, seen) => {
  if (row.kind === 'action') {
    const opts = xmasNovelOptionsOf(row, xmasNovelCtx(script, cur, seen.endings, seen.read));
    const def = (Array.isArray(row.answer) && row.answer.length ? opts.find((o) => o.i === row.answer[0]) : null) || opts.find((o) => !xmasNovelGuideDanger(o)) || opts[0];
    return [def, ...opts.filter((o) => o !== def)].filter(Boolean).map((o) => ({ pick: o.i, to: o.to || null }));
  }
  const ans = Array.isArray(row.answer) ? row.answer : [];
  if (row.kind === 'person') {
    const ids = [...ans, ...(typeof XMAS_NOVEL_CAST !== 'undefined' ? XMAS_NOVEL_CAST.map((c) => c.id) : []), ...(row.extra || []).map((x) => x.key)];
    return [...new Set(ids)].map((id) => ({ pick: id }));
  }
  // 手がかりを突きつける問い: 正解・近い物・外れ(外した時だけ進む道のため)
  const clues = (typeof xmasNovelPresentable === 'function' ? xmasNovelPresentable(row, cur.clues || []) : (cur.clues || [])).map((c) => (c && c.n) || c).filter(Boolean); // 画面に並ぶ手がかりから(候補を絞る問いは絞った中から)
  const list = ans.map((a) => ({ pick: a }));
  const near = (row.near || []).find((n) => !ans.includes(n) && clues.includes(n));
  if (near) list.push({ pick: near });
  const wrong = clues.find((c) => !ans.includes(c) && c !== near);
  if (wrong) list.push({ pick: wrong });
  return list;
};
// 答えたあとの続き(返しの行も重ねる・画面の answer → finishReply と同じ)
const xmasNovelGuideAfter = (script, st, row, pick, seen) => {
  const res = xmasNovelAnswer(script, st.cur, row, pick, seen.endings, seen.read);
  if (res.then === 'retry') return null;
  let c = res.cur;
  (res.replies || []).forEach((r) => { c = xmasNovelApplyRow(c, r); });
  return res.then && res.then.to ? xmasNovelSettle(script, xmasNovelJump(script, c, res.then.to, seen), seen) : xmasNovelStep(script, { ...c }, seen);
};
// 状態を変えない行(台詞・地の文)は、同じ場面の中で早送り
const xmasNovelGuideSkip = (script, st, seen) => {
  const row = st.row;
  const c = xmasNovelApplyRow(st.cur, row);
  const rows = (st.scene && st.scene.rows) || [];
  let i = (Number(c.idx) || 0) + 1;
  while (i < rows.length) { const r = rows[i]; if (!r || r.c || r.t === 'q' || r.t === 'clue' || r.t === 'flag' || r.t === 'panel') break; i += 1; }
  return xmasNovelSettle(script, { ...c, idx: i }, seen);
};
// 道を探す。返す物: { path:[{ q, pick, def, cur }] } か null
const xmasNovelGuideSearch = (script, seen, endId, opts = {}) => {
  const g = xmasNovelGuideGraph(script);
  const endScene = g.endSceneOf[endId];
  if (!endScene) return { path: null, steps: 0 };
  const dist = xmasNovelGuideDist(g, endScene);
  const budget = Number.isFinite(opts.budget) ? opts.budget : XMAS_NOVEL_GUIDE_BUDGET;
  const jump = opts.jump === true;
  let steps = 0; const memo = new Set();
  // 旗で分かれた版の場面で行き止まったら、その版を選ぶ旗が原因(同じ名前の場面のうち、着ける版がある時だけ)
  const culprit = (sceneId) => {
    const sc = g.byId[sceneId];
    if (!sc) return null;
    const sib = g.byBase[xmasNovelSceneBase(sc.id)] || [sc.id];
    if (!sib.some((id) => dist[id] !== undefined)) return null;
    const ks = new Set();
    sib.forEach((id) => xmasNovelGuideCondKeys(g.byId[id] && g.byId[id].cond).forEach((k) => ks.add(k)));
    return ks.size ? ks : null;
  };
  const walk = (st0, path) => {
    let st = st0;
    for (;;) {
      steps += 1;
      if (steps > budget) return { fail: true, k: null };
      if (!st.row) return st.ending && st.ending.id === endId ? { path } : { fail: true, k: null };
      if (dist[st.cur.scene] === undefined && !st.cur.end) return { fail: true, k: jump ? culprit(st.cur.scene) : null, at: st.cur.flags || {} };
      const row = st.row;
      if (row.t !== 'q') { st = xmasNovelGuideSkip(script, st, seen); continue; }
      const key = JSON.stringify([st.cur.scene, st.cur.idx, st.cur.flags || {}, Object.keys(st.cur.ans || {}).sort(), (st.cur.clues || []).length]);
      if (memo.has(key)) return { fail: true, k: null };
      memo.add(key);
      const before = st.cur.flags || {};
      // 選んだ先を実際に1歩進めて、結末までの近さで並べる(今までの道が先・着けない先は外す)
      const cs = xmasNovelGuidePicks(script, row, st.cur, seen).map((c, i) => {
        const nx = xmasNovelGuideAfter(script, st, row, c.pick, seen);
        const d = !nx ? undefined : !nx.row ? (nx.ending && nx.ending.id === endId ? 0 : undefined) : (nx.cur.end ? 0 : dist[nx.cur.scene]);
        return { ...c, i, nx, d: d === undefined ? Infinity : d };
      }).filter((c) => c.nx).map((c) => ({ ...c, rank: c.d === Infinity ? 3 : c.d <= 2 && c.i !== 0 ? 0 : c.i === 0 ? 1 : 2 })) // 結末のすぐ手前へ行く選択肢 → 今までの道 → 近い順
        .sort((a, b) => (a.rank - b.rank) || (a.rank !== 1 ? a.d - b.d : 0) || (a.i - b.i));
      const union = new Set(); let unknown = false;
      for (const c of cs) {
        const nx = c.nx;
        const r = walk(nx, [...path, { q: row.id, pick: c.pick, def: c.i === 0, cur: st.cur }]);
        if (r.path) return r;
        if (!r.k) { unknown = true; continue; }
        r.k.forEach((k) => union.add(k));
        const after = r.at || {};
        const mine = [...r.k].some((k) => (Number(before[k]) || 0) !== (Number(after[k]) || 0));
        if (!mine && !unknown) return { fail: true, k: r.k, at: before }; // この選択では、原因の旗は変わらない → ほかを選んでも同じ
      }
      (row.options || []).forEach((o) => xmasNovelGuideCondKeys(o && o.c).forEach((k) => union.add(k)));
      xmasNovelGuideCondKeys(row.c).forEach((k) => union.add(k));
      return unknown || !union.size ? { fail: true, k: null } : { fail: true, k: union, at: before };
    }
  };
  // 読み始め: はじめから。真エンドのあとは、章から読める過去の章の頭からも(xmasNovelJumpOf の章と同じ)
  const fresh = xmasNovelFreshCur(script);
  // opts.starts … 読み始めの状態を渡す時(見取り図から飛ぶ先で、その結末へ着けるかを確かめる・r1202-017)。渡さなければはじめから
  const starts = Array.isArray(opts.starts) ? opts.starts.filter((c) => c && c.scene) : [fresh];
  if (!Array.isArray(opts.starts) && seen.endings.includes('END-G') && typeof xmasNovelChapters === 'function') {
    xmasNovelChapters(script).filter((ch) => ch && ch.past).forEach((ch) => { const f = xmasNovelScenes(script).find((x) => x.chapter === ch.id); if (f) starts.push({ ...fresh, scene: f.id }); });
  }
  for (const s0 of starts) {
    if (dist[s0.scene] === undefined) continue;
    memo.clear();
    const r = walk(xmasNovelSettle(script, s0, seen), []);
    if (r.path) return { path: r.path, steps, start: s0 };
  }
  return { path: null, steps };
};
// 探し方を3回に分ける: 1つずつ戻る(少しだけ)→ 旗の原因まで一気に戻る → 1つずつ戻る(残り)。手数の合計は上限の内
const xmasNovelGuideFind = (script, seen, endId, budget = XMAS_NOVEL_GUIDE_BUDGET) => {
  let used = 0;
  for (const [jump, share] of [[false, 0.05], [true, 0.6], [false, 1]]) {
    const b = Math.max(0, Math.floor(budget * share) - used);
    if (!b) continue;
    const r = xmasNovelGuideSearch(script, seen, endId, { jump, budget: b });
    if (r && r.path) return r;
    used += r ? r.steps : 0;
  }
  return null;
};
// 案内の道: { e, start:読み始めの状態, at:最初の問いID, picks:{ 問いID: 選ぶ物 } } か null(着けない)
//  seen … { endings, read }(画面の xmasNovelSeenOf と同じ。見た結末・栞で出る選択肢も数える)
// 案内しない頁(結末 id → 理由)。道を探さず、すぐ「この頁は案内できません」と出す(払わせない)
//  END-KG4 … カノンの亡霊で、きゅうこの推理を3つとも一発で当てられなかった時だけ着く結末。案内は「選ぶ物」を1つずつ示す作りで、
//            同じ問いで「1回目は外す・2回目は当てる」を示せないため(ミハリの点検 #8584・2026-12-02 窓口の判断)
const XMAS_NOVEL_GUIDE_NONE = Object.freeze({ 'END-KG4': '推理をわざと外して着く結末(案内は同じ問いで外してから当てる道を示せない)' });
const xmasNovelGuidePlan = (script, seen, endId, opts = {}) => {
  if (!script || !endId) return null;
  if (Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, endId)) return null;
  const sv = { endings: (seen && Array.isArray(seen.endings)) ? seen.endings : [], read: (seen && Array.isArray(seen.read)) ? seen.read : [] };
  let found = null;
  try { found = xmasNovelGuideFind(script, sv, endId, Number.isFinite(opts.budget) ? opts.budget : XMAS_NOVEL_GUIDE_BUDGET); } catch (e) { found = null; }
  if (!found || !found.path) return null;
  const path = found.path;
  if (!path.length) return found.start ? { e: endId, start: { ...found.start }, at: '', picks: {}, steps: found.steps } : null; // 選択の無い道(章の頭から読むだけ)
  let at = path.findIndex((p) => !p.def); // 今までの道と違う選択をする、最初の問い
  if (at < 0) at = path.length - 1; // 今までの道のままで着く結末は、最後の分かれ道から
  const picks = {};
  path.slice(at).forEach((p) => { picks[p.q] = p.pick; });
  return { e: endId, start: { ...path[at].cur }, at: path[at].q, picks, steps: found.steps };
};

// ---- 綴じた結末を、分かれ道の少し手前から見返す(r1204-043 社長「綴じた結末で見たエンディングをもっと前から見れるようにしたい。選択肢の分岐のあたりから」) ----
//  見た結末だけ。案内と同じ道探しで、はじめからその結末へ着く道を求め、その道の上で「分かれる所」(branchQs … 綴じた結末の
//  xmasNovelEndsGateOf の場面の問い・見取り図でその結末の札が付く問い)に当たる最後の問い(= 結末に直接つながる選択)を選ぶ。
//  当たらなければ道の最後の問い。読み始めはその問いの少し手前(同じ場面の中で、状態を変える行・ほかの問いの手前までの数行)。
//  推理を引っ張る人(f_DET)・派などの印は、道で着いた時の物になる(見返しで別の結末に落ちない)。picks はその先で選ぶ物。
//  保存は読むだけ・書かない。返す物: { e, start, at, picks, back } か null(道が見つからない・案内しない頁)
const XMAS_NOVEL_REPLAY_BACK = 6; // 問いの前に戻す、台詞・地の文の行の数の上限
const xmasNovelReplayRewind = (script, cur) => {
  const sc = cur && xmasNovelSceneById(script, cur.scene);
  const rows = (sc && sc.rows) || [];
  let i = Number(cur && cur.idx) || 0;
  let n = 0;
  while (i > 0 && n < XMAS_NOVEL_REPLAY_BACK) {
    const r = rows[i - 1];
    // 印(flag)とほかの問いは越えない(足し算の印を二度つけない)。手がかり・パネル・主人公を替える行は、二度通っても同じ状態なので越えてよい
    if (!r || r.t === 'q' || r.t === 'flag' || !['line', 'band', 'clue', 'panel'].includes(r.t)) break;
    i -= 1;
    if (r.t === 'line' || r.t === 'band') n += 1;
  }
  return { cur: { ...cur, idx: i }, back: n };
};
const xmasNovelReplayMemo = new Map();
const xmasNovelGuideReplayPlan = (script, seen, endId, branchQs) => {
  if (!script || !endId) return null;
  if (Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, endId)) return null;
  const sv = { endings: (seen && Array.isArray(seen.endings)) ? seen.endings : [], read: (seen && Array.isArray(seen.read)) ? seen.read : [] };
  if (!sv.endings.includes(endId)) return null; // まだ見ていない結末は見返さない(ネタバレしない)
  const qs = new Set(Array.isArray(branchQs) || branchQs instanceof Set ? [...branchQs] : []);
  const key = `${endId}|${sv.endings.slice().sort().join(',')}|${[...qs].sort().join(',')}`;
  if (xmasNovelReplayMemo.has(key)) return xmasNovelReplayMemo.get(key);
  let found = null;
  try { found = xmasNovelGuideFind(script, sv, endId); } catch (e) { found = null; }
  let plan = null;
  if (found && found.path && found.path.length) {
    const path = found.path;
    let at = -1;
    path.forEach((p, i) => { if (qs.has(p.q)) at = i; });
    if (at < 0) at = path.length - 1;
    const picks = {};
    path.slice(at).forEach((p) => { picks[p.q] = p.pick; });
    const rw = xmasNovelReplayRewind(script, path[at].cur);
    plan = { e: endId, start: rw.cur, at: path[at].q, picks, back: rw.back };
  }
  if (xmasNovelReplayMemo.size > 200) xmasNovelReplayMemo.clear();
  xmasNovelReplayMemo.set(key, plan);
  return plan;
};

// ---- 見た結末を、お話の初めから通しで見る(2026-12-23 社長が転送した感想「断片的だと少し分かりにくかった」) ----
//  見た結末だけ。道は案内・見返しと同じ道探し(推理は正解・行動は今までの道が先)で毎回求める。真エンドのあとの過去編の結末は、過去編の初めから。
//  道の途中の状態(旗・手がかり・答え)は保存しない。続きは「場面と行の番号」だけを覚え、道を初めからたどり直して状態を作る。
//  返す物: { e, start, picks, chapters:[{ id, cur }] }(chapters は道の上の章の頭。通る順)か null(道が無い・案内しない頁・まだ見ていない結末)
const xmasNovelThroughMemo = new Map();
const xmasNovelThroughWalk = (script, plan, seen, visit) => { // 道をたどる。visit が true を返したら止まる。返す物: 着いた結末 id か null
  let st = xmasNovelSettle(script, plan.start, seen);
  for (let k = 0; k < 20000 && st; k += 1) {
    if (!st.row) return st.ending ? st.ending.id : null;
    if (visit && visit(st)) return null;
    if (st.row.t !== 'q') { st = xmasNovelGuideSkip(script, st, seen); continue; }
    if (!Object.prototype.hasOwnProperty.call(plan.picks, st.row.id)) return null;
    st = xmasNovelGuideAfter(script, st, st.row, plan.picks[st.row.id], seen);
  }
  return null;
};
const xmasNovelThroughPlan = (script, seen, endId) => {
  if (!script || !endId || Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, endId)) return null;
  const sv = { endings: (seen && Array.isArray(seen.endings)) ? seen.endings : [], read: (seen && Array.isArray(seen.read)) ? seen.read : [] };
  if (!sv.endings.includes(endId)) return null; // まだ見ていない結末は出さない(ネタバレしない)
  const key = `${endId}|${sv.endings.slice().sort().join(',')}|${sv.read.length}`;
  if (xmasNovelThroughMemo.has(key)) return xmasNovelThroughMemo.get(key);
  let plan = null;
  try {
    const found = xmasNovelGuideFind(script, sv, endId);
    if (found && found.path && found.start) {
      const p = { e: endId, start: { ...found.start }, picks: {}, chapters: [] };
      found.path.forEach((x) => { p.picks[x.q] = x.pick; });
      const end = xmasNovelThroughWalk(script, p, sv, (st) => {
        const id = st.scene && st.scene.chapter;
        if (id && !p.chapters.some((c) => c.id === id)) p.chapters.push({ id, cur: st.cur });
        return false;
      });
      if (end === endId) plan = p; // たどり直して本当に着く道だけ
    }
  } catch (e) { plan = null; }
  if (xmasNovelThroughMemo.size > 200) xmasNovelThroughMemo.clear();
  xmasNovelThroughMemo.set(key, plan);
  return plan;
};
// 覚えた場所(場面と行の番号)の状態を、道をたどって作る。道の上に無ければ null(台本が書き直された時など。呼ぶ側は初めから)
const xmasNovelThroughAt = (script, plan, seen, at) => {
  if (!plan || !at || typeof at.s !== 'string' || !Number.isInteger(at.i)) return null;
  const sc = xmasNovelSceneById(script, at.s);
  if (!sc || !sc.rows || !sc.rows[at.i]) return null;
  let last = null; let over = false;
  xmasNovelThroughWalk(script, plan, seen, (st) => {
    if (st.cur.scene !== at.s) { over = !!last; return over; }
    if (st.cur.idx > at.i) { over = true; return true; }
    last = st;
    return st.cur.idx === at.i;
  });
  if (!last) return null;
  if (last.cur.idx === at.i) return last.cur;
  if (last.row.t === 'q') return null; // 問いの先で別の場面へ進む道なら、その行は通らない
  return { ...xmasNovelApplyRow(last.cur, last.row), idx: at.i }; // 早送りした台詞・地の文の途中
};
// 続きの保存: 新しいキー mh_xmas_novel_through_v1 に { v:1, at:{ 結末ID: { s:場面, i:行の番号, c:章 } } } だけ。最後まで見たら、その結末の分を消す
const XMAS_NOVEL_THROUGH_KEY = 'mh_xmas_novel_through_v1';
const xmasNovelThroughNormalize = (raw) => {
  const out = { v: 1, at: {} };
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.at && typeof raw.at === 'object' && !Array.isArray(raw.at) ? raw.at : {};
  Object.keys(src).forEach((id) => {
    const x = src[id];
    if (!/^END-[A-Za-z0-9-]+$/.test(id) || !x || typeof x.s !== 'string' || !x.s || !Number.isInteger(x.i) || x.i < 0) return;
    out.at[id] = { s: x.s, i: x.i, c: typeof x.c === 'string' ? x.c : '' };
  });
  return out;
};
const xmasNovelThroughLoad = async () => {
  try { return xmasNovelThroughNormalize(typeof storeGet === 'function' ? await storeGet(xmasNovelKeyOf(XMAS_NOVEL_THROUGH_KEY), null, false) : null); } catch (e) { return xmasNovelThroughNormalize(null); }
};
// 書く前に端末の記録と合わせる。続きを書いた・消した結末だけ、この画面の物にする
const xmasNovelMergeThrough = (base, mine, disk) => ({ v: 1, at: xmasNovelMergeMap(base && base.at, mine.at, disk.at, true) });
const xmasNovelThroughStore = (v, sync = null) => xmasNovelWrite(xmasNovelKeyOf(XMAS_NOVEL_THROUGH_KEY), sync, v, xmasNovelThroughNormalize, xmasNovelMergeThrough);
// 問いの窓を出してから、自動で答えを決めるまでの時間(ms)。問いと答えを読める長さにする
const xmasNovelThroughWait = (skip, auto, len) => (skip ? 700 : Math.min(7000, (auto === 2 ? 1200 : 1800) + (Number(len) || 0) * (auto === 2 ? 35 : 60)));

// ---- 保存(mh_xmas_novel_guide_v1) ----
const xmasNovelGuideNormalize = (raw) => {
  const out = { v: 1, bought: {} };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const b = raw.bought && typeof raw.bought === 'object' && !Array.isArray(raw.bought) ? raw.bought : {};
  Object.keys(b).forEach((id) => {
    if (typeof id !== 'string' || !/^END-[A-Za-z0-9-]+$/.test(id)) return;
    const at = b[id] && Number.isFinite(Number(b[id].at)) ? Math.max(0, Math.floor(Number(b[id].at))) : 0;
    out.bought[id] = { at };
  });
  return out;
};
const xmasNovelGuideLoad = async () => {
  try { return xmasNovelGuideNormalize(typeof storeGet === 'function' ? await storeGet(xmasNovelKeyOf(XMAS_NOVEL_GUIDE_KEY), null, false) : null); } catch (e) { return xmasNovelGuideNormalize(null); }
};
const xmasNovelGuidePoints = async () => {
  try { const v = typeof loadRhythmEventPoints === 'function' ? await loadRhythmEventPoints() : 0; return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0; } catch (e) { return 0; }
};
// 買う。値段は画面から来た値を使わず、ここで決める。もう買ってある結末は払わない
//  戻り値 { ok, reason: 'owned'|'points'|'save'|'bad', eventPoints, guide }
const xmasNovelGuideBuy = async (endId) => {
  if (typeof endId !== 'string' || !/^END-[A-Za-z0-9-]+$/.test(endId)) return { ok: false, reason: 'bad' };
  if (typeof storeGet !== 'function' || typeof saveStoredValuesOrRollback !== 'function' || typeof RHYTHM_EVENT_POINTS_KEY === 'undefined') return { ok: false, reason: 'save' };
  const beforePoints = await xmasNovelGuidePoints();
  const guideKey = xmasNovelKeyOf(XMAS_NOVEL_GUIDE_KEY);
  const stored = await storeGet(guideKey, null, false);
  const cur = xmasNovelGuideNormalize(stored);
  if (cur.bought[endId]) return { ok: true, reason: 'owned', eventPoints: beforePoints, guide: cur };
  if (!(beforePoints >= XMAS_NOVEL_GUIDE_PRICE)) return { ok: false, reason: 'points', eventPoints: beforePoints, guide: cur };
  const next = { ...cur, bought: { ...cur.bought, [endId]: { at: Date.now() } } };
  const nextPoints = beforePoints - XMAS_NOVEL_GUIDE_PRICE;
  const saved = await saveStoredValuesOrRollback([
    { key: RHYTHM_EVENT_POINTS_KEY, before: beforePoints, next: nextPoints },
    { key: guideKey, before: stored, next },
  ], storeGet, storeSet);
  if (!saved) return { ok: false, reason: 'save', eventPoints: beforePoints, guide: cur };
  return { ok: true, eventPoints: nextPoints, guide: next };
};
const xmasNovelGuideReasonText = (r) => (r === 'points' ? 'ビートPが足りません。' : r === 'none' ? 'いまは、この頁への道を案内できません。' : '支払いを保存できませんでした。ビートPは使っていません。');

// ---- 見取り図の道しるべの窓に出す欄 ----
//  t … 未読の頁(xmasNovelMapTodo の1行)。開く条件がそろっていない頁(t.locked)には出さない(呼ぶ側で)
//  onGuide(plan) … 買えたら呼ぶ(読む画面が、案内つきで読み始める)
const XmasNovelGuideBox = ({ script, save, endId, onGuide }) => {
  const [guide, setGuide] = useState(null); // 保存の中身
  const [points, setPoints] = useState(null);
  const [ask, setAsk] = useState(false); // 「使って読む」の確かめ
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let alive = true;
    Promise.all([xmasNovelGuideLoad(), xmasNovelGuidePoints()]).then(([gd, pt]) => { if (alive) { setGuide(gd); setPoints(pt); } });
    return () => { alive = false; };
  }, []);
  if (Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, endId)) {
    return (
      <div className="mh-nvm-guide" data-xmas-novel-guide-box={endId} data-xmas-novel-guide-none="">
        <b>案内つきで読む</b>
        <div className="mh-nvm-way-why" data-xmas-novel-guide-msg="">{xmasNovelWrap('この頁は案内できません。')}</div>
      </div>
    );
  }
  if (!guide || points === null) return <div className="mh-nvm-guide" data-xmas-novel-guide-box="" data-loading="">読み込んでいます…</div>;
  const owned = !!guide.bought[endId];
  const short = !owned && points < XMAS_NOVEL_GUIDE_PRICE;
  const go = async () => {
    if (busy) return;
    setBusy(true); setMsg('');
    // 先に道を探す(着けないなら払わない)。画面が「探しています」を描いてから
    await new Promise((r) => setTimeout(r, 30));
    const plan = xmasNovelGuidePlan(script, typeof xmasNovelSeenOf === 'function' ? xmasNovelSeenOf(save) : save, endId);
    if (!plan) { setBusy(false); setMsg(xmasNovelGuideReasonText('none')); return; }
    const r = await xmasNovelGuideBuy(endId);
    setBusy(false);
    if (r && r.guide) setGuide(r.guide);
    if (r && Number.isFinite(r.eventPoints)) setPoints(r.eventPoints);
    if (!r || !r.ok) { setMsg(xmasNovelGuideReasonText(r ? r.reason : 'save')); setAsk(false); return; }
    setAsk(false);
    if (onGuide) onGuide(plan);
  };
  return (
    <div className="mh-nvm-guide" data-xmas-novel-guide-box={endId} data-owned={owned ? '' : undefined}>
      <b>案内つきで読む</b>
      <p>{xmasNovelWrap('この頁へ分かれる最初の選択の直前から読み始めます。そこまでの出来事は、この頁へ向かう道を通ったときのまま。進む道の選択肢には、しるしが付きます。')}</p>
      <p className="mh-nvm-guide-s">{xmasNovelWrap('案内つきで答えた推理は、一発で当てられなかったものとして記録されます。綴じた結末・栞・ランキングの結末の数には入ります。')}</p>
      {owned
        ? <div className="mh-nvm-guide-p" data-xmas-novel-guide-paid="">{xmasNovelWrap('支払いずみ(この頁を綴じるまで、何度でも案内つきで読めます)')}</div>
        : <div className="mh-nvm-guide-p">{`${XMAS_NOVEL_GUIDE_PRICE.toLocaleString()} ビートP`}<small>{`持っているビートP ${points.toLocaleString()}`}</small></div>}
      {msg ? <div className="mh-nvm-way-why" data-xmas-novel-guide-msg="">{xmasNovelWrap(msg)}</div> : null}
      {busy
        ? <div className="mh-nvm-way-why" data-xmas-novel-guide-busy="">{xmasNovelWrap('道を探しています…')}</div>
        : short
          ? <button type="button" className="mh-nvm-btn" data-sub="" disabled data-xmas-novel-guide-short="">ビートPが足りません</button>
          : owned || ask
            ? <button type="button" className="mh-nvm-btn" data-main="" data-xmas-novel-guide-go="" onClick={go}>{owned ? '案内つきで読む' : `${XMAS_NOVEL_GUIDE_PRICE.toLocaleString()} ビートPを使って読む`}</button>
            : <button type="button" className="mh-nvm-btn" data-main="" data-xmas-novel-guide-ask="" onClick={() => setAsk(true)}>案内つきで読む</button>}
      {ask && !owned && !busy ? <button type="button" className="mh-nvm-btn" data-sub="" onClick={() => setAsk(false)}>やめる</button> : null}
    </div>
  );
};
