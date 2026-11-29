// ---- 分岐の地図「聖夜の見取り図」(台帳 r1126-102・追記1) ----
//  事件簿の上の段の「地図」から開く。章・分かれ道(行動の選択・推理の問い・名指し)・エンドを、台本から機械で並べる。
//  読んだ所は明るく、まだの所は「？？？」で形だけ見せる(題は読むまで伏せる・r1126-094 追記3)。エンドは見た物だけ名前を出す。
//  通った分かれ道は「↺」から、その問いの直前の状態(手がかり帳・登場人物パネル・フラグ・派)で読み直せる。
//  状態は mh_xmas_novel_route_v1(79-xmas-novel-engine.jsx の xmasNovelRoute*)。この部品は読むだけで、保存は呼ぶ側がする
const XMAS_NOVEL_MAP_CSS = `
.mh-nvm { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #eef3ff; font-family: inherit; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(ellipse at 50% -10%, rgba(232,200,115,.18), transparent 55%),
    linear-gradient(rgba(120,150,220,.07) 1px, transparent 1px) 0 0/22px 22px,
    linear-gradient(90deg, rgba(120,150,220,.07) 1px, transparent 1px) 0 0/22px 22px,
    linear-gradient(#0b1430, #101b3d 60%, #0b1430); }
.mh-nvm-head { flex: none; padding: calc(max(10px, env(safe-area-inset-top)) + 2px) 16px 8px; background: linear-gradient(#0b1430 75%, rgba(11,20,48,0)); }
.mh-nvm-ttl { display: flex; align-items: center; gap: 8px; }
.mh-nvm-ttl h2 { font-size: 19px; font-weight: 900; color: #e8c873; letter-spacing: .06em; }
.mh-nvm-x { margin-left: auto; width: 44px; height: 44px; border-radius: 50%; border: 1px solid #b8913a; color: #e8c873; display: grid; place-items: center; font-weight: 900; }
.mh-nvm-row { display: flex; gap: 8px; margin-top: 8px; align-items: center; }
.mh-nvm-tab { flex: 1; min-width: 0; min-height: 44px; text-align: center; padding: 6px 0; border-radius: 999px; font-size: 13px; font-weight: 900; border: 1px solid #b8913a; color: #e8c873; }
.mh-nvm-tab[data-on] { background: linear-gradient(#e8c873, #b8913a); color: #2a1a05; }
.mh-nvm-ends { flex: none; font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: rgba(200,50,60,.25); border: 1px solid rgba(232,120,120,.6); white-space: nowrap; }
.mh-nvm-back { display: block; width: 100%; margin-top: 8px; min-height: 44px; padding: 7px 0; border-radius: 10px; font-size: 13px; font-weight: 900; color: #fff; background: rgba(200,50,60,.55); border: 1px solid #f0a0a0; }
.mh-nvm-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 8px; font-size: 11px; color: #b4c2e4; }
.mh-nvm-body { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 16px calc(max(16px, env(safe-area-inset-bottom)) + 12px); }
.mh-nvm-it { position: relative; display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 4px 0 4px 52px; }
.mh-nvm-it::before { content: ""; position: absolute; left: 30px; top: 0; bottom: 0; width: 4px; border-radius: 2px; background: linear-gradient(#e8c873, #b8913a); box-shadow: 0 0 8px rgba(232,200,115,.45); }
.mh-nvm-it[data-dark]::before { background: repeating-linear-gradient(#2b3658 0 8px, transparent 8px 14px); box-shadow: none; }
.mh-nvm-door { position: absolute; left: 0; width: 64px; height: 38px; border-radius: 19px 19px 4px 4px; background: linear-gradient(#6b4423, #3e2612); border: 2px solid #e8c873; display: grid; place-items: center; font-size: 11px; font-weight: 900; color: #e8c873; box-shadow: 0 0 12px rgba(232,200,115,.4); z-index: 1; }
.mh-nvm-it[data-dark] .mh-nvm-door { background: #1a2342; border-color: #3a4670; color: #5d6a90; box-shadow: none; }
.mh-nvm-chap { padding-left: 76px; min-height: 50px; margin-top: 6px; }
.mh-nvm-cname { font-size: 15px; font-weight: 900; line-height: 1.3; }
.mh-nvm-it[data-dark] .mh-nvm-cname { color: #8290b8; }
.mh-nvm-mk { position: absolute; left: 18px; width: 28px; height: 28px; display: grid; place-items: center; font-size: 12px; font-weight: 900; z-index: 1; }
.mh-nvm-mk[data-k="action"] { transform: rotate(45deg) scale(.86); background: #7a1f28; border: 2px solid #f0a0a0; border-radius: 4px; }
.mh-nvm-mk[data-k="action"] > span { transform: rotate(-45deg); }
.mh-nvm-mk[data-k="present"] { border-radius: 50%; background: #173a2a; border: 2px solid #8fd6a8; }
.mh-nvm-mk[data-k="person"] { border-radius: 6px; background: #3a2a5a; border: 2px solid #c7b2ff; }
.mh-nvm-mk[data-k="detour"] { border-radius: 4px; background: #1d2a44; border: 2px dashed #9fb4e0; color: #cfdcff; }
.mh-nvm-it[data-dark] .mh-nvm-mk { background: #1a2342; border-color: #3a4670; color: #5d6a90; }
.mh-nvm-it[data-now] .mh-nvm-mk { box-shadow: 0 0 0 3px #fff, 0 0 16px 4px rgba(255,90,90,.9); }
.mh-nvm-lab { min-width: 0; flex: 1; font-size: 12.5px; font-weight: 800; line-height: 1.35; }
.mh-nvm-lab small { display: block; font-size: 10.5px; font-weight: 600; color: #9fb0d8; }
.mh-nvm-it[data-dark] .mh-nvm-lab { color: #8290b8; }
.mh-nvm-it[data-dark] .mh-nvm-lab small { color: #66739a; }
.mh-nvm-fold { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; min-height: 44px; text-align: left; color: inherit; }
.mh-nvm-fold:disabled { cursor: default; }
.mh-nvm-cnt { display: block; margin-top: 2px; font-size: 10.5px; font-weight: 700; color: #9fb0d8; }
.mh-nvm-folded { display: flex; justify-content: flex-end; padding: 2px 0 6px 52px; }
.mh-nvm-folded .mh-nvm-ends-list { max-width: 100%; }
button.mh-nvm-orn { text-align: left; cursor: pointer; padding-right: 22px; min-height: 40px; }
button.mh-nvm-orn::after { content: "↺"; position: absolute; right: 6px; top: 50%; margin-top: -8px; font-size: 11px; line-height: 16px; color: #ffe0e0; }
/* 読み直しの↻: 見た目は32pxのまま、押せる範囲を44pxに広げる(総点検 AT-2611E-376) */
.mh-nvm-redo::after { content: ""; position: absolute; inset: -6px; }
.mh-nvm-redo { position: relative; flex: none; min-width: 32px; height: 32px; padding: 0 9px; border-radius: 16px; border: 1px solid #b8913a; color: #e8c873; background: rgba(232,200,115,.08); display: inline-flex; align-items: center; gap: 2px; font-size: 11px; font-weight: 900; white-space: nowrap; }
.mh-nvm-redo b { font-size: 14px; }
.mh-nvm-redo[data-chapter] { border-style: double; border-width: 3px; padding: 0 8px; } /* 章の頭から(総点検 AT-2611E-374) */
.mh-nvm-kinds { margin-top: 6px; font-size: 11px; line-height: 1.6; color: #b4c2e4; }
.mh-nvm-kinds b { color: #e8c873; white-space: nowrap; }
.mh-nvm-now { flex: none; padding: 3px 8px; font-size: 10px; font-weight: 900; color: #fff; background: #c8323c; border-radius: 3px; box-shadow: 0 0 0 2px #fff, 0 0 14px rgba(255,80,80,.9); white-space: nowrap; }
.mh-nvm-ends-list { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; flex: none; max-width: 52%; }
.mh-nvm-orn { position: relative; min-width: 96px; max-width: 150px; padding: 5px 8px 5px 24px; border-radius: 13px; font-size: 11.5px; font-weight: 800; line-height: 1.3; background: linear-gradient(135deg, #8a1c26, #4a0f15); border: 1px solid #f0a0a0; color: #ffe9e9; }
.mh-nvm-orn::before { content: ""; position: absolute; left: 7px; top: 50%; width: 12px; height: 12px; margin-top: -6px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #ffd2d2, #c8323c 60%, #6a1018); box-shadow: 0 0 6px rgba(255,120,120,.8); }
.mh-nvm-orn small { display: block; font-size: 10.5px; font-weight: 600; color: #f7c2c2; }
.mh-nvm-orn[data-good] { background: linear-gradient(135deg, #7a5a14, #3d2c08); border-color: #e8c873; }
.mh-nvm-orn[data-good]::before { background: radial-gradient(circle at 35% 30%, #fff3c0, #e8c873 60%, #7a5a14); }
/* まだ見ていない札も紺に溶けないように(総点検 AT-2611E-386) */
.mh-nvm-orn[data-unseen] { background: #1b2546; border-color: #5a6893; border-style: dashed; color: #9aa7cc; }
.mh-nvm-orn[data-unseen]::before { background: #2a3456; box-shadow: none; }
.mh-nvm-orn[data-unseen] small { color: #7f8cb3; }
.mh-nvm-lane { margin: 14px 0 0; padding: 4px 10px; border-left: 3px solid #b8913a; font-size: 11px; font-weight: 900; color: #e8c873; letter-spacing: .08em; }
.mh-nvm-lane[data-dark] { border-left-color: #3a4670; color: #5d6a90; }
.mh-nvm-lane[data-if] { border-left-style: dashed; } /* もしもの道(真グッドのあとだけ・r1126-108 第4弾)は金の点線 */
.mh-nvm-foot { margin-top: 16px; padding: 10px 12px; border-radius: 12px; border: 1px solid #3a4670; font-size: 11px; color: #9fb0d8; line-height: 1.6; background: rgba(20,33,74,.6); }
.mh-nvm-sheet { position: absolute; inset: 0; z-index: 2; display: flex; align-items: flex-end; background: rgba(5,8,20,.55); }
.mh-nvm-panel { width: 100%; padding: 16px 16px calc(max(16px, env(safe-area-inset-bottom)) + 6px); border-radius: 18px 18px 0 0; background: linear-gradient(#18244d, #0d1634); border-top: 2px solid #e8c873; box-shadow: 0 -10px 30px rgba(0,0,0,.5); }
.mh-nvm-panel h3 { font-size: 15px; font-weight: 900; color: #e8c873; }
.mh-nvm-q { margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(120,20,30,.35); box-shadow: 0 0 0 1px rgba(232,120,120,.6); font-size: 13px; font-weight: 800; line-height: 1.5; }
.mh-nvm-panel ul { margin-top: 10px; font-size: 12px; line-height: 1.7; color: #d9e2ff; }
.mh-nvm-btn { display: block; width: 100%; margin-top: 10px; padding: 12px 0; text-align: center; border-radius: 12px; font-weight: 900; font-size: 15px; }
.mh-nvm-btn[data-main] { background: linear-gradient(#e8c873, #b8913a); color: #2a1a05; }
.mh-nvm-btn[data-sub] { border: 1px solid #b8913a; color: #e8c873; }
@media (orientation: landscape) and (max-height: 500px) { .mh-nvm-body, .mh-nvm-head { padding-left: max(16px, env(safe-area-inset-left)); padding-right: max(16px, env(safe-area-inset-right)); } .mh-nvm-panel { max-width: 560px; margin: 0 auto; border-radius: 18px 18px 0 0; } }
`;
const XMAS_NOVEL_MAP_SIDES = [{ v: 1, label: 'あつ派' }, { v: 2, label: 'ソラシド派' }];
// 地図の並び: 本筋(序章〜第7章)→ 1回目の推理のあとの2つの道 → 過去編
const XMAS_NOVEL_MAP_LANES = [
  { id: 'main', chapters: ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'] },
  { id: 'late', name: '当てられなかった道', chapters: ['C10', 'C11'] },
  { id: 'true', name: '真相への道', chapters: ['C8', 'C9'] },
];
// 編の名前(台本の arcs/*.md の見出し)。入口の場面ID → 名前。無い編は入口の場面の題で出す
const XMAS_NOVEL_MAP_ARC_NAMES = Object.freeze({
  'RW-1': '仮面のワルツ', 'HJ-1': '十三番目の客', 'TK-1': '壁の中の宝の地図', 'YL-1': '鳴りやまない鐘', 'WP-1': '次の頁',
  'PD-1': 'ドラの編「何も見てない」', 'PM-1': 'みゅあの編「編みかけの夜」', 'PK-1': 'ききの編「見張りのノート」',
  'PE-1': 'えるびんの編「写真の影」', 'PO-1': 'ももすけの編「窓の外の影」', 'PQ-1': 'きゅうこの編「十三分」',
  'IF1-1': 'もしもの道「離れない」', 'IF3-1': 'もしもの道「13分」', // 第4弾(r1126-108)。過去編から入る IF2 は過去編の道に出る
});
let xmasNovelMapModelCache = null;
// 台本から、章ごとの分かれ道とその先のエンドを並べる(台本が同じなら作り直さない)
const xmasNovelMapModel = (script) => {
  if (xmasNovelMapModelCache && xmasNovelMapModelCache.script === script) return xmasNovelMapModelCache.model;
  const scenes = xmasNovelScenes(script);
  const order = {}; scenes.forEach((s, i) => { order[s.id] = i; });
  const laneChapters = new Set(XMAS_NOVEL_MAP_LANES.flatMap((l) => l.chapters));
  const endInfo = {};
  scenes.forEach((s) => { if (s.ending && s.ending.id && !endInfo[s.ending.id]) endInfo[s.ending.id] = s.ending; });
  const endsOf = (q, chId) => {
    const tos = [];
    (q.options || []).forEach((o) => { if (o && o.to) tos.push(o.to); });
    Object.values(q.route || {}).forEach((t) => { if (typeof t === 'string') tos.push(t); });
    const out = [];
    // 派で入れ替わる場面(C7-4a / C7-4b のように条件ちがいで同じ名前の物)の先も見る(ソラシド派の END-M5 が出ていなかった・r1126-115 追記7④)
    [...tos].forEach((to) => { const base = xmasNovelSceneBase(to); scenes.forEach((x) => { if (x.id !== to && xmasNovelSceneBase(x.id) === base && !tos.includes(x.id)) tos.push(x.id); }); });
    tos.forEach((to) => {
      const sc = xmasNovelSceneById(script, to);
      if (!sc || (sc.chapter !== chId && laneChapters.has(sc.chapter))) return; // ほかの章へ続く道(真相・後半)は、地図の道で見せる。強制バッド・おまけ(章 END)は札で
      const e = xmasNovelEndingAhead(script, to);
      if (e && !out.includes(e)) out.push(e);
    });
    return out;
  };
  const chapters = {};
  xmasNovelChapters(script).forEach((ch) => {
    const scs = scenes.filter((s) => s.chapter === ch.id && !(s.ending && s.ending.id));
    const nodes = [];
    scs.forEach((s) => (s.rows || []).forEach((r, idx) => {
      if (r && r.t === 'q') nodes.push({ id: r.id, q: r, scene: s.id, idx, pos: order[s.id] * 10000 + idx, ends: endsOf(r, ch.id) });
    }));
    chapters[ch.id] = { ch, scenes: scs.map((s) => s.id), keys: new Set(scs.flatMap((s) => (s.rows || []).filter((r) => r && r.k).map((r) => r.k))), nodes };
  });
  // もしもの話・助手の視点の編(r1126-115)。台本では章「エンディング」の中にあり、上の道には出ないので、本筋の問いから入る所ごとに1つの編として並べる(r1126-115 追記7④)。
  //   入口 = 本筋(地図の道)の問いの選択肢が飛ぶ「エンディング」の章の場面。その先に問いがあるか、もしもの話・視点の編のエンドがある物だけ(強制バッド・おまけは今までどおり札で)
  const arcs = [];
  const endNodes = (chapters.END && chapters.END.nodes) || [];
  XMAS_NOVEL_MAP_LANES.forEach((lane) => lane.chapters.forEach((chId) => ((chapters[chId] && chapters[chId].nodes) || []).forEach((n) => {
    (n.q.options || []).forEach((o) => {
      const first = o && o.to ? xmasNovelSceneById(script, o.to) : null;
      if (!first || first.chapter !== 'END' || arcs.some((x) => x.id === first.id)) return;
      const seen = new Set(); const todo = [first.id]; const ends = [];
      while (todo.length && seen.size < 200) {
        const sc = xmasNovelSceneById(script, todo.shift());
        if (!sc || sc.chapter !== 'END' || seen.has(sc.id)) continue;
        seen.add(sc.id);
        if (sc.ending && sc.ending.id) { if (!ends.includes(sc.ending.id)) ends.push(sc.ending.id); continue; }
        if (typeof sc.next === 'string') todo.push(sc.next);
        (sc.rows || []).forEach((r) => { if (r && r.t === 'q') { (r.options || []).forEach((x) => { if (x && x.to) todo.push(x.to); }); Object.values(r.route || {}).forEach((t) => { if (typeof t === 'string') todo.push(t); }); } });
      }
      const nodes = endNodes.filter((x) => seen.has(x.scene));
      if (!nodes.length && !ends.some((e) => endInfo[e] && (endInfo[e].kind === 'ifroute' || endInfo[e].kind === 'pov'))) return;
      const inNodes = new Set(nodes.flatMap((x) => x.ends));
      arcs.push({ id: first.id, from: n.id, fromCh: chId, title: XMAS_NOVEL_MAP_ARC_NAMES[first.id] || first.title || '', scenes: [...seen],
        keys: new Set([...seen].flatMap((id) => ((xmasNovelSceneById(script, id) || {}).rows || []).filter((r) => r && r.k).map((r) => r.k))),
        nodes, ends: ends.filter((e) => !inNodes.has(e)) });
    });
  })));
  // 編の段に札を出すエンドは、入口の問いの札からは外す(同じ札を2回出さない)
  const arcEnds = new Set(arcs.flatMap((x) => x.ends));
  const model = { chapters, order, endInfo, endTotal: Object.keys(endInfo).length, arcs, arcEnds };
  xmasNovelMapModelCache = { script, model };
  return model;
};
// ---- 見た所へ飛ぶ(台帳 r1126-112 追記6)。地図・綴じた結末のどちらからも、これ1つで飛ぶ先を決める ----
//  target: { node: 問いID } / { chapter: 章ID } / { arc: 編の入口の場面ID } / { end: エンドID }。side … 見ている派(1 あつ派・2 ソラシド派)
//  返す物: { cur: その直前の状態, node?: 飛ぶ先の問い } か null(まだ見ていない所・その時の状態の記録が無い所は飛べない)
//  状態は地図の記録(mh_xmas_novel_route_v1 の at: 選択肢の直前ごと)と、章に入ったときの記録(mh_xmas_novel_v1 の snaps)を読むだけ。保存は増やさない
const xmasNovelJumpOf = (script, save, route, target, side) => {
  if (!script || !save || !target) return null;
  const model = xmasNovelMapModel(script);
  const at = (route && route.at) || {};
  const endings = Array.isArray(save.endings) ? save.endings : [];
  const sides = [side === 2 ? 2 : 1, side === 2 ? 1 : 2, 0];
  const recOf = (qid) => { if (qid === 'A1') return at['A1|0'] || null; for (const v of sides) { if (at[`${qid}|${v}`]) return at[`${qid}|${v}`]; } return null; };
  const allNodes = [...Object.values(model.chapters).flatMap((c) => c.nodes), ...model.arcs.flatMap((a) => a.nodes)];
  const nodeOf = (qid) => allNodes.find((n) => n.id === qid) || null;
  if (target.node) { const c = recOf(target.node); return c ? { cur: c, node: nodeOf(target.node) } : null; }
  if (target.chapter) {
    const c = model.chapters[target.chapter];
    if (!c) return null;
    if (c.ch.past) { const f = endings.includes('END-G') ? xmasNovelScenes(script).find((x) => x.chapter === c.ch.id) : null; return f ? { cur: { ...xmasNovelFreshCur(script), scene: f.id } } : null; }
    const snap = save.snaps && save.snaps[c.ch.id];
    const snapSide = snap && snap.flags && Number.isFinite(snap.flags.f_A1) ? snap.flags.f_A1 : 0;
    if (snap && (!snapSide || snapSide === side || c.ch.id === 'C0' || c.ch.id === 'C1')) return { cur: { ...snap, idx: 0 } };
    const n = c.nodes.find((x) => recOf(x.id));
    return n ? { cur: recOf(n.id), node: n } : (snap ? { cur: { ...snap, idx: 0 } } : null);
  }
  if (target.arc) {
    const a = model.arcs.find((x) => x.id === target.arc);
    if (!a) return null;
    const c = recOf(a.from);
    return c ? { cur: c, node: nodeOf(a.from) } : null;
  }
  if (target.end) {
    const e = target.end;
    if (!endings.includes(e)) return null; // まだ見ていないエンドへは飛べない(中身も出さない)
    // そのエンドへ分かれる選択肢の直前。今の派・ほかの派・編の中の順に探す
    const hits = allNodes.filter((n) => n.ends.includes(e));
    for (const n of hits) { const c = recOf(n.id); if (c) return { cur: c, node: n }; }
    const a = model.arcs.find((x) => x.ends.includes(e));
    if (a) { const n = [...a.nodes].reverse().find((x) => recOf(x.id)); if (n) return { cur: recOf(n.id), node: n }; const c = recOf(a.from); if (c) return { cur: c, node: nodeOf(a.from) }; }
    return null;
  }
  return null;
};
const xmasNovelMapNum = (label) => { const m = String(label || '').match(/[①-⑨]/); return m ? m[0] : ''; };

const XmasNovelMap = ({ script, save, route, playerName, onRedo, onBack, onClose }) => {
  const model = xmasNovelMapModel(script);
  const curSide = save && save.cur && save.cur.flags && Number.isFinite(save.cur.flags.f_A1) ? save.cur.flags.f_A1 : 0;
  const [side, setSide] = useState(curSide === 2 ? 2 : 1);
  const [pick, setPick] = useState(null); // 飛ぶ先の確かめ { title, q, jump }
  const jumpTo = (target, title) => { const j = xmasNovelJumpOf(script, save, route, target, side); if (j) setPick({ title, q: j.node ? j.node.q : null, jump: j }); };
  const read = useMemo(() => new Set((save && save.read) || []), [save]);
  const endings = (save && save.endings) || [];
  const at = (route && route.at) || {};
  const keyOf = (id) => `${id}|${id === 'A1' ? 0 : side}`;
  const arcNode = (n) => model.arcs.some((x) => x.nodes.includes(n)); // 編の中の問いは、どちらの派で読んでも明るく
  const nodeLit = (n) => !!at[keyOf(n.id)] || (!!n.q.k && read.has(n.q.k) && (n.id === 'A1' || curSide === side || arcNode(n)));
  const chEntered = (c) => [...c.keys].some((k) => read.has(k));
  const chLit = (c) => {
    if (!c || !chEntered(c)) return false;
    if (c.ch.id === 'C0' || c.ch.id === 'C1' || curSide === side) return true;
    return c.nodes.some(nodeLit) || Object.keys(at).some((k) => k.endsWith(`|${side}`) && c.scenes.includes(at[k].scene));
  };
  // 今いる所: 続きの場所のある章の、続きの位置より後で一番近い分かれ道(無ければ章の札)
  const now = (() => {
    const cur = save && save.cur;
    if (!cur || (curSide && curSide !== side)) return null;
    const sc = xmasNovelSceneById(script, cur.scene);
    if (!sc || !model.chapters[sc.chapter]) return null;
    const p = (model.order[sc.id] || 0) * 10000 + (Number(cur.idx) || 0);
    const n = model.chapters[sc.chapter].nodes.find((x) => x.pos >= p);
    return n ? { node: n.id } : { chapter: sc.chapter };
  })();
  const seenCount = Object.keys(model.endInfo).filter((e) => endings.includes(e)).length;
  const pickedSnap = pick ? pick.jump.cur : null;
  const chOfNode = (n) => { const sc = n ? xmasNovelSceneById(script, n.scene) : null; return sc ? model.chapters[sc.chapter] : null; };
  // 章・編はたたんでおき、押すと開く(点が多くて見づらくならないように)。はじめは「いまここ」の章だけ開く
  const [open, setOpen] = useState(() => { const o = new Set(); if (now && now.chapter) o.add(now.chapter); if (now && now.node) { const c = Object.values(model.chapters).find((x) => x.nodes.some((n) => n.id === now.node)); if (c) o.add(c.ch.id); } return o; });
  const toggle = (id) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const endsOfNodes = (nodes) => [...new Set(nodes.flatMap((n) => n.ends.filter((e) => !model.arcEnds.has(e))))];

  const endCard = (e) => {
    const info = model.endInfo[e] || {};
    const seen = endings.includes(e);
    const good = info.kind === 'good' || info.kind === 'normal' || info.kind === 'extra';
    const can = seen && !!xmasNovelJumpOf(script, save, route, { end: e }, side);
    const body = <>{seen ? xmasNovelWrap(info.name || '') : '？？？'}<small>{seen ? (info.label || 'エンド') : '未見のエンド'}</small></>;
    return can
      ? <button type="button" key={e} className="mh-nvm-orn" data-xmas-novel-map-end={e} data-jump="" data-good={good ? '' : undefined} onClick={() => jumpTo({ end: e }, `「${info.name || ''}」へ分かれる所`)}>{body}</button>
      : <div key={e} className="mh-nvm-orn" data-xmas-novel-map-end={e} data-unseen={seen ? undefined : ''} data-good={seen && good ? '' : undefined}>{body}</div>;
  };
  const chapterItem = (c) => {
    const lit = chLit(c);
    const label = xmasNovelChapterLabel(c.ch) || c.ch.label || '';
    const title = lit ? xmasNovelChapterTitle(script, c.ch, save.read) : '？？？';
    const isNow = now && now.chapter === c.ch.id;
    const opened = open.has(c.ch.id);
    const canJump = lit && !!xmasNovelJumpOf(script, save, route, { chapter: c.ch.id }, side);
    const litNodes = c.nodes.filter(nodeLit).length;
    return (
      <div key={`ch-${c.ch.id}`} className="mh-nvm-it mh-nvm-chap" data-xmas-novel-map-chapter={c.ch.id} data-dark={lit ? undefined : ''} data-open={opened ? '' : undefined}>
        <button type="button" className="mh-nvm-fold" data-xmas-novel-map-fold={c.ch.id} disabled={!lit || !c.nodes.length} onClick={() => toggle(c.ch.id)} aria-expanded={opened}>
          <div className="mh-nvm-door">{lit ? label : (c.ch.past ? '🔒' : c.ch.no === 0 ? '序章' : '第？章')}</div>
          <div className="mh-nvm-cname">{xmasNovelWrap(title)}{lit && c.nodes.length ? <small className="mh-nvm-cnt">{opened ? '▾' : '▸'} 読んだ分かれ道 {litNodes}/{c.nodes.length}</small> : null}</div>
        </button>
        {isNow && <span className="mh-nvm-now" data-xmas-novel-map-now>いまここ</span>}
        {canJump && !isNow && <button type="button" className="mh-nvm-redo" data-xmas-novel-map-jump-chapter={c.ch.id} data-chapter="" aria-label="この章のはじめから読み直す" onClick={() => jumpTo({ chapter: c.ch.id }, `${label}のはじめ`)}><b>↺</b>章の頭から</button>}
      </div>
    );
  };
  const nodeItem = (n) => {
    const lit = nodeLit(n);
    const isNow = now && now.node === n.id;
    const canRedo = lit && !!xmasNovelJumpOf(script, save, route, { node: n.id }, side);
    const q = n.q;
    const first = save && save.first && save.first[n.id];
    const sub = !lit ? 'まだ読んでいない' : isNow ? '考え中' : q.kind === 'present' && first ? (first.f ? '一発で正解' : '外して仲間が拾った') : n.id === 'A1' ? (side === 2 ? 'ソラシド派' : 'あつ派') : '';
    const kind = n.id === 'A1' ? 'person' : q.detour ? 'detour' : q.kind; // 派を選ぶ所は名指しの印・寄り道は点線の□(r1126-108 第3弾)
    const nodeCh = chOfNode(n);
    const sameLabel = nodeCh ? nodeCh.nodes.filter((x) => (x.q.label || '分かれ道') === (q.label || '分かれ道')) : [];
    const dupNo = sameLabel.length > 1 ? sameLabel.indexOf(n) + 1 : 0;
    const labelText = `${q.label || '分かれ道'}${dupNo > 0 ? `(${dupNo}つめ)` : ''}`;
    const mark = kind === 'detour' ? '□' : kind === 'action' ? '◆' : kind === 'present' ? (xmasNovelMapNum(q.label) || '？') : '✦';
    return (
      <div key={`q-${n.id}`} className="mh-nvm-it" data-xmas-novel-map-node={n.id} data-dark={lit ? undefined : ''} data-now={isNow ? '' : undefined}>
        <div className="mh-nvm-mk" data-k={kind}><span>{lit ? mark : '？'}</span></div>
        <div className="mh-nvm-lab">{lit ? xmasNovelWrap(labelText) : '？？？'}{sub ? <small>{sub}</small> : null}</div>
        {isNow && <span className="mh-nvm-now" data-xmas-novel-map-now>いまここ</span>}
        {canRedo && !isNow && <button type="button" className="mh-nvm-redo" data-xmas-novel-map-redo={n.id} aria-label="この選択の直前から読み直す" onClick={() => { jumpTo({ node: n.id }, `${nodeCh ? `${xmasNovelChapterLabel(nodeCh.ch)} ― ` : ''}${labelText}`); }}><b>↺</b>ここから</button>}
        {n.ends.some((e) => !model.arcEnds.has(e)) && <div className="mh-nvm-ends-list">{n.ends.filter((e) => !model.arcEnds.has(e)).map(endCard)}</div>}
      </div>
    );
  };
  // たたんだ章・編: 見たエンドの札だけ並べる(押すとそのエンドへ分かれる所へ飛ぶ)。まだのエンドは数も出さない
  const foldedEnds = (id, nodes) => { const es = endsOfNodes(nodes).filter((e) => endings.includes(e)); return es.length ? [<div key={`fe-${id}`} className="mh-nvm-folded" data-xmas-novel-map-folded={id}><div className="mh-nvm-ends-list">{es.map(endCard)}</div></div>] : []; };
  const laneLit = (lane) => lane.chapters.some((id) => model.chapters[id] && chLit(model.chapters[id]));
  const past = xmasNovelChapters(script).find((c) => c.past);
  const pastOpen = endings.includes('END-G');

  return (
    <div className="mh-nvm" data-xmas-novel-map onClick={(e) => e.stopPropagation()}>
      <style>{XMAS_NOVEL_MAP_CSS}</style>
      <div className="mh-nvm-head">
        <div className="mh-nvm-ttl"><h2 className="mh-nv-serif">見取り図</h2>
          <button type="button" className="mh-nvm-x" data-xmas-novel-map-close aria-label="閉じる" onClick={onClose}>✕</button></div>
        <div className="mh-nvm-row">
          {XMAS_NOVEL_MAP_SIDES.map((s) => <button type="button" key={s.v} className="mh-nvm-tab" data-xmas-novel-map-side={s.v} data-on={side === s.v ? '' : undefined} onClick={() => setSide(s.v)}>{s.label}</button>)}
          <div className="mh-nvm-ends" data-xmas-novel-map-count>エンド {seenCount}/{model.endTotal}</div>
        </div>
        {route && route.back && <button type="button" className="mh-nvm-back" data-xmas-novel-map-back onClick={onBack}>読み直す前の続きへ戻る</button>}
        <div className="mh-nvm-legend"><span>◆ 行動の選択</span><span>① 推理の問い</span><span>✦ 名指し</span><span>□ 寄り道</span><span>● エンド(見た物は押すと、分かれる所へ)</span><span>↺ 章の頭から/ここから読み直す</span><span>▸ 押すと開く</span></div>
        {/* エンドの札の種類の意味(総点検 AT-2611E-377)。中身には触れない */}
        <div className="mh-nvm-kinds" data-xmas-novel-map-kinds><b>強制バッド</b> 選んだその場で、物語が途中で閉じてしまう結末。<b>偽りエンド</b> 解けたように見えて、真相にはたどり着いていない結末。</div>
      </div>
      <div className="mh-nvm-body">
        {XMAS_NOVEL_MAP_LANES.map((lane) => (
          <div key={lane.id} data-xmas-novel-map-lane={lane.id}>
            {lane.name && <div className="mh-nvm-lane" data-dark={laneLit(lane) ? undefined : ''}>{laneLit(lane) ? lane.name : '？？？へ続く道'}</div>}
            {lane.chapters.map((id) => model.chapters[id]).filter(Boolean).map((c) => [chapterItem(c), ...(open.has(c.ch.id) ? c.nodes.map(nodeItem) : foldedEnds(c.ch.id, c.nodes))])}
          </div>
        ))}
        {past && <div className="mh-nvm-lane" data-if="" data-xmas-novel-map-lane="if" data-dark={pastOpen ? undefined : ''}>{pastOpen ? '過去編ともしもの道' : '？？？へ続く道'}</div>}
        {past && (
          <div className="mh-nvm-it mh-nvm-chap" data-xmas-novel-map-chapter={past.id} data-dark={pastOpen ? undefined : ''}>
            <button type="button" className="mh-nvm-fold" data-xmas-novel-map-fold={past.id} disabled={!pastOpen} onClick={() => toggle(past.id)} aria-expanded={open.has(past.id)}>
              <div className="mh-nvm-door">{pastOpen ? xmasNovelChapterLabel(past) : '🔒'}</div>
              <div className="mh-nvm-cname">{pastOpen ? past.title : '？？？'}{pastOpen ? <small className="mh-nvm-cnt">{open.has(past.id) ? '▾' : '▸'} 分かれ道</small> : null}</div>
            </button>
            {pastOpen && xmasNovelJumpOf(script, save, route, { chapter: past.id }, side) && <button type="button" className="mh-nvm-redo" data-xmas-novel-map-jump-chapter={past.id} data-chapter="" aria-label="過去編のはじめから読む" onClick={() => jumpTo({ chapter: past.id }, `${xmasNovelChapterLabel(past)}のはじめ`)}><b>↺</b>頭から</button>}
          </div>
        )}
        {past && pastOpen && model.chapters[past.id] && (open.has(past.id) ? model.chapters[past.id].nodes.map(nodeItem) : foldedEnds(past.id, model.chapters[past.id].nodes))}
        {model.arcs.length > 0 && <div className="mh-nvm-lane" data-if="" data-xmas-novel-map-lane="arcs" data-dark={pastOpen ? undefined : ''}>{pastOpen ? 'もしもの話と視点の編' : '？？？へ続く道'}</div>}
        {model.arcs.map((arc) => {
          const lit = [...arc.keys].some((k) => read.has(k));
          const fromCh = model.chapters[arc.fromCh];
          return [
            <div key={`arc-${arc.id}`} className="mh-nvm-it mh-nvm-chap" data-xmas-novel-map-arc={arc.id} data-dark={lit ? undefined : ''}>
              <button type="button" className="mh-nvm-fold" data-xmas-novel-map-fold={arc.id} disabled={!lit || !arc.nodes.length} onClick={() => toggle(arc.id)} aria-expanded={open.has(arc.id)}>
                <div className="mh-nvm-door">{lit ? '編' : '🔒'}</div>
                <div className="mh-nvm-cname">{lit ? xmasNovelWrap(arc.title) : '？？？'}{lit && fromCh ? <small className="block text-[10.5px] font-semibold text-slate-400">{xmasNovelWrap(`${xmasNovelChapterLabel(fromCh.ch)}から`)}{arc.nodes.length ? ` ${open.has(arc.id) ? '▾' : '▸'}` : ''}</small> : null}</div>
              </button>
              {lit && xmasNovelJumpOf(script, save, route, { arc: arc.id }, side) && <button type="button" className="mh-nvm-redo" data-xmas-novel-map-jump-arc={arc.id} data-chapter="" aria-label="この編へ入る選択の直前から読み直す" onClick={() => jumpTo({ arc: arc.id }, `${arc.title}へ入る所`)}><b>↺</b>入る所から</button>}
              {arc.ends.length > 0 && <div className="mh-nvm-ends-list">{arc.ends.map(endCard)}</div>}
            </div>,
            ...(open.has(arc.id) ? arc.nodes.map(nodeItem) : foldedEnds(arc.id, arc.nodes)),
          ];
        })}
        <div className="mh-nvm-foot">明るい所は読んだ所。章の名前を押すと、中の分かれ道が開きます。↺ や見たエンドを押すと、その選択の直前から読み直せます(手がかり帳・登場人物パネル・選んだ派も、その時のまま)。一発で当てた記録と見たエンドは消えません。</div>
      </div>
      {pick && pickedSnap && (
        <div className="mh-nvm-sheet" onClick={() => setPick(null)}>
          <div className="mh-nvm-panel" data-xmas-novel-map-sheet={pick.jump.node ? pick.jump.node.id : 'chapter'} onClick={(e) => e.stopPropagation()}>
            <h3 className="mh-nv-serif">{xmasNovelWrap(pick.title)}</h3>
            {pick.q && pick.q.x ? <div className="mh-nvm-q">{xmasNovelWrap(xmasNovelFill(pick.q.x, playerName))}</div> : null}
            <ul>
              <li>・手がかり帳: {(pickedSnap.clues || []).length}個(その時のまま)</li>
              <li>・登場人物パネル・選んだ派も、その時のまま</li>
              <li>・一発で当てた記録・見たエンドは消えません</li>
            </ul>
            <button type="button" className="mh-nvm-btn" data-main="" data-xmas-novel-map-go onClick={() => { const c = pickedSnap; setPick(null); onRedo && onRedo(c); }}>ここから読み直す</button>
            <button type="button" className="mh-nvm-btn" data-sub="" onClick={() => setPick(null)}>やめる</button>
            <div className="mt-2 text-[13px] font-bold leading-relaxed text-amber-100">いまの続きは残ります。地図の「読み直す前の続きへ戻る」で、いつでも戻れます。</div>
          </div>
        </div>
      )}
    </div>
  );
};
