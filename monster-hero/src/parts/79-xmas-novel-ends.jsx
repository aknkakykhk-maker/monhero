// ---- 事件簿の「綴じた結末」(台帳 r1126-112 追記4〜6・r1126-115 追記23 案1 の伏せる版) ----
//  起動画面の目次と、読む画面の「≡」のメニューの両方から開く一覧。結末を種類ごとに小さな頁で束ね、1画面で見渡せるように詰める。
//  ・上の段は固定: 左上に「‹ 戻る」(読んでいる途中から開いたときは「‹ 読んでいた所へ」)・題・背表紙(見た分だけ赤く染まる)・見た数
//  ・本編 / 視点の編 / もしもの道 の3つに分け、本編と視点の編は結末の種類ごと、もしもの道は開いた栞(リボン)ごとに束ねる
//  ・色: 綴じた頁は、種類(もしもの道は栞)の色の耳と封蝋の判が付く
//  ・道しるべ(r1126-115 追記26 F1): まだの結末も、種類の色を淡く付け、どの章で分かれるかを1字で出す(名前と中身は伏せる)。押すと種類と章だけの窓。
//    真エンドのあとに開く物(視点の編・もしもの道)は、真エンドを見るまで種類も章も伏せる。栞をまだ持っていない束は栞の名前を出さず「もしも」
//  ・頁を押すと調書の窓: 種類・名前・綴じた日時・どこで分かれるか と「分かれ道へ飛ぶ」(見取り図と同じ xmasNovelJumpOf)「解説を読む」「結末だけ見返す」「やめる」
//  ・解説(2026-11-30): 見た結末だけ。窓の中で開き「閉じる」で調書へ戻る。真相を見たあとの追記は END-G を綴じるまで伏せる
//  保存は読むだけ(mh_xmas_novel_v1 の endings・endAt・cur、mh_xmas_novel_route_v1 の at)。飛ぶ・見返すは呼ぶ側の redoFrom / start がする
const XMAS_NOVEL_ENDS_CSS = `
.mh-nve { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #e2d9c4; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(80% 45% at 50% 12%, rgba(90,30,20,.22), transparent 70%), radial-gradient(120% 80% at 50% 30%, #17110d, #050304 72%); }
.mh-nve[data-in-read] { top: 30px; border-radius: 16px 16px 0 0; box-shadow: 0 -1px 0 1px rgba(109,11,18,.8), 0 -14px 30px rgba(0,0,0,.85); }
.mh-nve-dim { position: absolute; inset: 0; z-index: 11; background: rgba(0,0,0,.6); }
.mh-nve::after { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .5;
  background: radial-gradient(30% 18% at 82% 70%, rgba(90,50,20,.16), transparent 70%), radial-gradient(22% 14% at 14% 40%, rgba(90,50,20,.12), transparent 70%); }
.mh-nve-bar { position: relative; z-index: 2; flex: none; padding: calc(max(8px, env(safe-area-inset-top)) + 2px) 12px 6px; background: linear-gradient(#0b0807 82%, rgba(11,8,7,0)); }
.mh-nve[data-in-read] .mh-nve-bar { padding-top: 10px; }
.mh-nve-row { display: flex; align-items: center; gap: 8px; }
.mh-nve-back { flex: none; display: flex; align-items: center; gap: 3px; min-width: 44px; height: 44px; padding: 0 12px 0 8px; border-radius: 8px; background: rgba(6,4,4,.85); box-shadow: 0 0 0 1px rgba(163,22,31,.8); color: #e2d9c4; font-size: 14px; font-weight: 800; }
.mh-nve-back b { font-size: 21px; line-height: 1; margin-top: -2px; }
.mh-nve-ttl { flex: 1; min-width: 0; text-align: center; font-size: 22px; font-weight: 900; letter-spacing: .2em; white-space: nowrap; text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 6px rgba(109,11,18,.8); }
.mh-nve-spine { position: relative; flex: none; width: 20px; height: 44px; overflow: hidden; background: linear-gradient(90deg,#2a221c,#3a2f26 45%,#221b16); box-shadow: 0 0 0 1px rgba(165,156,135,.35), 2px 2px 4px rgba(0,0,0,.6); }
.mh-nve-spine i { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(180deg,rgba(163,22,31,.75),#6d0b12 40%,#3a0508); }
.mh-nve-spine::before, .mh-nve-spine::after { content: ""; position: absolute; z-index: 1; left: 0; right: 0; height: 1px; background: rgba(226,217,196,.35); }
.mh-nve-spine::before { top: 6px; } .mh-nve-spine::after { bottom: 6px; }
.mh-nve-ribbons { position: absolute; right: 38px; top: 0; display: flex; gap: 3px; pointer-events: none; }
.mh-nve[data-in-read] .mh-nve-ribbons { top: 0; }
.mh-nve-ribbons span { display: block; width: 7px; height: 30px; background: var(--rb); clip-path: polygon(0 0,100% 0,100% 100%,50% 80%,0 100%); box-shadow: 0 2px 3px rgba(0,0,0,.6); filter: saturate(.85) brightness(.9); }
.mh-nve-sub { margin-top: 6px; display: flex; align-items: center; gap: 8px; font-size: 12px; letter-spacing: .12em; color: #a59c87; }
.mh-nve-sub .ln { flex: 1; height: 1px; background: linear-gradient(90deg,#a3161f,transparent); }
.mh-nve-sub .nt { font-size: 10px; letter-spacing: .04em; color: #6b6150; }
/* 縦の端末では題のすぐ右に栞が来て重なるので、栞は件数の行に並べる。幅 380 未満は右の一言をやめて栞の場所を取る */
@media (max-width: 480px) {
  .mh-nve .mh-nve-ribbons { position: static; flex: none; }
  .mh-nve .mh-nve-ribbons span { height: 18px; }
}
@media (max-width: 379px) {
  .mh-nve-ribbons + .nt { display: none; }
  .mh-nve[data-in-read] .mh-nve-ttl { font-size: 20px; letter-spacing: .1em; }
}
.mh-nve-body { position: relative; z-index: 1; flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 16px calc(max(14px, env(safe-area-inset-bottom)) + 8px); }
.mh-nve-sh { display: flex; align-items: center; gap: 8px; margin: 7px 0 3px; font-size: 13px; font-weight: 900; letter-spacing: .3em; }
.mh-nve-sh .ln { flex: 1; height: 1px; background: rgba(109,11,18,.55); }
.mh-nve-sh .n { font-size: 11px; letter-spacing: .08em; color: #a59c87; font-weight: 700; }
.mh-nve-bds { display: flex; flex-wrap: wrap; gap: 5px 11px; }
.mh-nve-bd { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.mh-nve-cap { display: flex; align-items: center; gap: 4px; font-size: 10.5px; line-height: 1.25; font-weight: 900; letter-spacing: .04em; white-space: nowrap; }
.mh-nve-cap .dot { width: 7px; height: 7px; border-radius: 50%; flex: none; background: var(--k); box-shadow: 0 0 0 1px rgba(0,0,0,.6), 0 0 5px var(--k); }
.mh-nve-cap .rb { width: 6px; height: 12px; flex: none; background: var(--k); clip-path: polygon(0 0,100% 0,100% 100%,50% 78%,0 100%); }
.mh-nve-cap .n { color: #a59c87; font-weight: 700; margin-left: 2px; }
.mh-nve-cap[data-veil] { color: #6b6150; letter-spacing: .2em; }
.mh-nve-cap[data-veil] .dot { background: #3a322a; box-shadow: none; }
.mh-nve-pgs { display: flex; flex-wrap: wrap; gap: 3px; }
.mh-nve-p { position: relative; width: 27px; height: 35px; border-radius: 1px; flex: none; }
.mh-nve-p[data-seen] { cursor: pointer; transform: rotate(var(--tilt, 0deg));
  background: linear-gradient(170deg, rgba(255,255,255,.05), transparent 40%), linear-gradient(180deg, #3a2c22, #241a14 55%, #1a120d);
  box-shadow: 0 0 0 1px rgba(0,0,0,.75), inset 0 0 0 1px rgba(226,217,196,.08), 2px 3px 6px rgba(0,0,0,.7); }
.mh-nve-p[data-seen]::before { content: ""; position: absolute; left: -1px; right: -1px; top: -1px; height: 6px; background: linear-gradient(180deg, var(--k), var(--kd)); box-shadow: 0 1px 0 rgba(0,0,0,.6); }
.mh-nve-p[data-seen] .ln { position: absolute; left: 6px; right: 6px; top: 11px; height: 1px; background: rgba(226,217,196,.16); box-shadow: 0 5px 0 rgba(226,217,196,.12), 0 10px 0 rgba(226,217,196,.09); }
.mh-nve-p[data-seen] .th { position: absolute; left: 3px; top: 9px; bottom: 5px; width: 1.5px; background: #8e1520; box-shadow: 0 0 2px rgba(163,22,31,.6); }
.mh-nve-p[data-seen] .seal { position: absolute; right: 1px; bottom: 1px; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; font-size: 9px; font-weight: 900; color: rgba(255,245,230,.9);
  background: radial-gradient(circle at 35% 30%, var(--kl), var(--k) 45%, var(--kd)); box-shadow: 0 1px 2px rgba(0,0,0,.7); }
.mh-nve-p[data-gold]::after { content: ""; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 0 1px rgba(232,200,115,.55); }
.mh-nve-p[data-seen]:active { transform: rotate(var(--tilt, 0deg)) translateY(1px) scale(.97); }
.mh-nve-p:not([data-seen]) { background: linear-gradient(180deg,#191411,#0c0907); box-shadow: 0 0 0 1px rgba(165,156,135,.14); }
.mh-nve-p:not([data-seen])::after { content: ""; position: absolute; left: 6px; right: 6px; top: 11px; height: 1px; background: rgba(165,156,135,.11); box-shadow: 0 6px 0 rgba(165,156,135,.08), 0 12px 0 rgba(165,156,135,.06); }
.mh-nve-p[data-hint] { cursor: pointer; background: linear-gradient(180deg,#1d1713,#0f0b09); box-shadow: 0 0 0 1px rgba(165,156,135,.2); }
.mh-nve-p[data-hint]::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 4px; background: var(--k); opacity: .4; }
.mh-nve-p[data-hint]::after { display: none; }
.mh-nve-p .chn { position: absolute; inset: 4px 0 0; display: grid; place-items: center; font-size: 11px; font-weight: 900; color: rgba(226,217,196,.42); }
.mh-nve-p[data-hint]:active { transform: translateY(1px) scale(.97); }
.mh-nve-file[data-hint] .nm { color: #8a8170; letter-spacing: .2em; }
.mh-nve-p .fk { position: absolute; right: 1px; top: 6px; z-index: 1; font-size: 10px; font-weight: 900; line-height: 1; color: #f0d9a8; text-shadow: 0 0 2px #000, 0 0 3px #000; pointer-events: none; }
.mh-nve-split { margin-top: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 1.65; background: rgba(0,0,0,.4); box-shadow: inset 2px 0 0 #f0d9a8; }
.mh-nve-split .h { font-size: 11px; font-weight: 900; letter-spacing: .12em; color: #f0d9a8; }
.mh-nve-split .h .n { margin-left: 6px; letter-spacing: 0; color: #a59c87; }
.mh-nve-split .me { color: #f3e7cc; font-weight: 800; }
.mh-nve-split li { display: flex; gap: 6px; align-items: baseline; }
.mh-nve-split li .mk { flex: none; width: 1.1em; text-align: center; color: #7d776c; font-size: 10px; }
.mh-nve-split li[data-ok] .mk { color: #e8c873; }
.mh-nve-split li small { display: block; font-size: 10.5px; color: #a59c87; }
.mh-nve-leg { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 10.5px; color: #a59c87; align-items: center; }
.mh-nve-leg > span { display: flex; align-items: center; gap: 5px; }
.mh-nve-leg .mh-nve-p { width: 14px; height: 19px; transform: none; }
.mh-nve-leg .mh-nve-p .seal, .mh-nve-leg .mh-nve-p .th, .mh-nve-leg .mh-nve-p .ln { display: none; }
.mh-nve-sheet { position: absolute; inset: 0; z-index: 5; background: rgba(0,0,0,.74); display: flex; align-items: center; justify-content: center; padding: 16px; overflow-y: auto; animation: mh-nv-fade .15s ease both; }
.mh-nve-file { position: relative; margin: auto; width: 100%; max-width: 360px; padding: 22px 18px 14px 30px; color: #e2d9c4;
  background: linear-gradient(170deg, rgba(255,255,255,.04), transparent 35%), linear-gradient(180deg,#221913,#0e0a08); box-shadow: 0 0 0 1px rgba(109,11,18,.7), 0 24px 50px rgba(0,0,0,.75); }
.mh-nve-file::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 12px; background: linear-gradient(90deg, var(--kd), var(--k)); }
.mh-nve-file .k { font-size: 12px; font-weight: 900; letter-spacing: .3em; color: var(--k); }
.mh-nve-file .nm { margin: 6px 0 4px; padding-right: 44px; font-size: 22px; font-weight: 900; line-height: 1.35; }
@media (max-width: 359px) { .mh-nve-file .nm { font-size: 16px; } } /* 長い題が枠の外へ出ていた */
.mh-nve-file .at { font-size: 11px; color: #a59c87; }
.mh-nve-file .seal { position: absolute; right: 16px; top: 14px; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; font-size: 17px; font-weight: 900; color: rgba(255,245,230,.92); transform: rotate(-10deg);
  background: radial-gradient(circle at 35% 30%, var(--kl), var(--k) 45%, var(--kd)); box-shadow: 0 2px 4px rgba(0,0,0,.75); }
.mh-nve-file .fork { margin-top: 12px; padding: 8px 10px; font-size: 12px; line-height: 1.65; background: rgba(0,0,0,.4); box-shadow: inset 2px 0 0 #a3161f; }
.mh-nve-file .fork b { display: block; font-weight: 800; }
.mh-nve-file .fork small { display: block; margin-top: 4px; font-size: 10.5px; color: #a59c87; }
.mh-nve-gate { margin-top: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 1.65; background: rgba(0,0,0,.4); box-shadow: inset 2px 0 0 #c9b28a; }
.mh-nve-gate .h { font-size: 11px; font-weight: 900; letter-spacing: .25em; color: #c9b28a; }
.mh-nve-gate li { display: flex; gap: 6px; align-items: baseline; }
.mh-nve-gate li .mk { flex: none; width: 1.1em; text-align: center; color: #7d776c; }
.mh-nve-gate li[data-ok] .mk { color: #9fd08a; }
.mh-nve-gate li[data-ok] .tx { color: #a59c87; }
.mh-nve-gate .rb { display: inline-block; width: 7px; height: 12px; margin-right: 4px; vertical-align: -1px; background: var(--rb); clip-path: polygon(0 0,100% 0,100% 100%,50% 80%,0 100%); }
.mh-nve-more { margin-top: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 1.7; color: #e2d9c4; background: rgba(60,40,20,.35); box-shadow: inset 2px 0 0 #e8c873; }
.mh-nve-more .h { font-size: 11px; font-weight: 900; letter-spacing: .25em; color: #e8c873; }
.mh-nve-btn { display: block; width: 100%; min-height: 46px; margin-top: 10px; border-radius: 6px; font-size: 15px; font-weight: 800; color: #e2d9c4; background: #6d0b12; box-shadow: 0 0 0 1px rgba(163,22,31,.9); }
.mh-nve-btn[data-sub] { margin-top: 8px; background: rgba(6,4,4,.85); box-shadow: 0 0 0 1px rgba(109,11,18,.75); }
.mh-nve-note { margin-top: 12px; max-height: min(58vh, 470px); overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 10px 12px; font-size: 13.5px; line-height: 1.85; background: rgba(0,0,0,.4); box-shadow: inset 2px 0 0 var(--k); }
.mh-nve-note p { margin: 0; }
@media (max-height: 520px) { .mh-nve-note { max-height: 46vh; } }
.mh-nve-note .af { margin-top: 10px; padding-top: 8px; border-top: 1px dashed rgba(165,156,135,.35); }
.mh-nve-note .af b { display: block; margin-bottom: 2px; font-size: 11px; letter-spacing: .2em; color: #c9a24a; }
.mh-nve-note .lock { margin-top: 8px; font-size: 11px; color: #8a8170; }
.mh-nve-two { display: flex; gap: 8px; } .mh-nve-two .mh-nve-btn { flex: 1 1 0; min-width: 0; padding: 0 4px; font-size: 13px; line-height: 1.3; }
.mh-nve-btn[data-lite] { margin-top: 4px; min-height: 40px; background: none; box-shadow: none; color: #a59c87; font-size: 13px; }
@media (prefers-reduced-motion: reduce) { .mh-nve, .mh-nve-sheet { animation: none; } .mh-nve-p[data-seen] { transform: none; } }
`;

// 種類ごとの色(暗い古い資料に合う、くすんだ色)。綴じた頁の耳・封蝋・窓の帯に使う
const XMAS_NOVEL_ENDS_TONE = Object.freeze({
  good: '#c9a24a', normal: '#7f9bb0', bad: '#9a3434', another: '#b0763a', forced: '#8e1520', accuse: '#7a5a9e',
  unsolved: '#67788f', truebad: '#4f8e9c', omake: '#6f8f55', pov: '#8f9a55', povif: '#9a6f93', ifroute: '#a07a8e', detective: '#b5835c',
});
// 色を暗く(f<0)・明るく(f>0)した物。CSS の color-mix が無い古い端末でも同じ色に見えるよう、JS で作る
const xmasNovelEndsShade = (hex, f) => {
  const m = String(hex || '').match(/^#([0-9a-f]{6})$/i);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
};
const xmasNovelEndsToneVars = (tone) => ({ '--k': tone, '--kd': xmasNovelEndsShade(tone, -0.5), '--kl': xmasNovelEndsShade(tone, 0.35) });
const XMAS_NOVEL_ENDS_ORDER = ['good', 'normal', 'detective', 'bad', 'another', 'forced', 'accuse', 'unsolved', 'truebad', 'omake', 'pov', 'povif'];
// 知らない種類(あとから台本に足された物)も落とさず並べる。色は種類の色を暗くした物
const xmasNovelEndsToneOf = (k) => XMAS_NOVEL_ENDS_TONE[k] || xmasNovelEndsShade(((XMAS_NOVEL_ENDING_KINDS[k] || {}).tone) || '#7f9bb0', -0.3);
const xmasNovelEndsKindOf = (e) => (e.kind === 'pov' && e.label && e.label !== (XMAS_NOVEL_ENDING_KINDS.pov || {}).label ? 'povif' : (e.kind || 'normal'));
// 台本から、もしもの話の結末 → それを開く栞(選択肢の条件 bm_*)。保存は使わない
let xmasNovelEndsBmCache = null;
const xmasNovelEndsBookmarkOf = (script) => {
  if (xmasNovelEndsBmCache && xmasNovelEndsBmCache.script === script) return xmasNovelEndsBmCache.map;
  const map = {};
  const model = typeof xmasNovelMapModel === 'function' ? xmasNovelMapModel(script) : null;
  const arcEnds = (id) => { const a = model ? model.arcs.find((x) => x.id === id) : null; return a ? [...a.ends, ...a.nodes.flatMap((n) => n.ends)] : []; };
  xmasNovelScenes(script).forEach((s) => (s.rows || []).forEach((r) => {
    if (!r || r.t !== 'q' || !Array.isArray(r.options)) return;
    r.options.forEach((o) => {
      const m = JSON.stringify(o.c || '').match(/bm_([a-z]+)/);
      if (!m || !o.to) return;
      arcEnds(o.to).forEach((e) => { if (!map[e]) map[e] = m[1]; });
    });
  }));
  xmasNovelEndsBmCache = { script, map };
  return map;
};
// 並べる物: [{ id:'main'|'pov'|'if', name, list:[結末], bundles:[{ key, label, tone, ribbon, list }] }]
const xmasNovelEndsShelves = (script) => {
  const all = xmasNovelScenes(script).filter((s) => s.ending && s.ending.id).map((s) => s.ending);
  const bm = xmasNovelEndsBookmarkOf(script);
  const byKind = (list) => {
    const kinds = [...XMAS_NOVEL_ENDS_ORDER, ...list.map(xmasNovelEndsKindOf).filter((k, i, a) => !XMAS_NOVEL_ENDS_ORDER.includes(k) && a.indexOf(k) === i)];
    return kinds.map((k) => ({ key: k, list: list.filter((e) => xmasNovelEndsKindOf(e) === k) })).filter((g) => g.list.length)
      .map((g) => ({ ...g, label: g.list[0].label || (XMAS_NOVEL_ENDING_KINDS[g.list[0].kind] || {}).label || '結末', tone: xmasNovelEndsToneOf(g.key) }));
  };
  const main = all.filter((e) => e.kind !== 'pov' && e.kind !== 'ifroute');
  const pov = all.filter((e) => e.kind === 'pov');
  const ifs = all.filter((e) => e.kind === 'ifroute');
  const bmIds = (typeof XMAS_NOVEL_BOOKMARKS !== 'undefined' ? XMAS_NOVEL_BOOKMARKS : []).map((b) => b.id);
  const ifBundles = [...bmIds.map((id) => ({ key: `bm_${id}`, ribbon: id, list: ifs.filter((e) => bm[e.id] === id) })), { key: 'if', ribbon: null, list: ifs.filter((e) => !bm[e.id]) }]
    .filter((g) => g.list.length)
    .map((g) => { const b = g.ribbon ? xmasNovelBookmarkOf(g.ribbon) : null; return { ...g, label: b ? b.name : 'もしも', tone: b ? b.tone : XMAS_NOVEL_ENDS_TONE.ifroute }; });
  return [
    { id: 'main', name: '本　編', list: main, bundles: byKind(main) },
    { id: 'pov', name: '視点の編', list: pov, bundles: byKind(pov) },
    { id: 'if', name: 'もしもの道', list: ifs, bundles: ifBundles },
  ].filter((s) => s.list.length);
};
// 分かれる所の書き方(章の名前と、選択の種類)。編の中は「編の中」
const xmasNovelEndsForkText = (script, node) => {
  if (!node) return '';
  const sc = xmasNovelSceneById(script, node.scene);
  const ch = sc ? xmasNovelChapters(script).find((c) => c.id === sc.chapter) : null;
  const where = !ch || ch.id === 'END' ? '編の中' : (ch.disp || xmasNovelChapterLabel(ch) || ch.label || '');
  const q = node.q || {};
  const how = node.id === 'A1' ? '派を選ぶ所' : q.kind === 'present' ? '推理の問い' : q.kind === 'person' ? '名指し' : '行動の選択';
  return `${where}の分かれ道(${how})`;
};

// 結末 → それへ分かれる問いのある章(見取り図の模型から。編の中の問いは、編の入口の問いの章をたどる)。保存は使わない
let xmasNovelEndsChCache = null;
const xmasNovelEndsChapterOf = (script) => {
  if (xmasNovelEndsChCache && xmasNovelEndsChCache.script === script) return xmasNovelEndsChCache.map;
  const map = {};
  const model = typeof xmasNovelMapModel === 'function' ? xmasNovelMapModel(script) : null;
  if (model) {
    const chs = xmasNovelChapters(script);
    const real = (cid) => { const c = chs.find((x) => x.id === cid); return !!c && c.id !== 'END' && !c.outside; };
    const nodeCh = (qid, depth = 0) => {
      const hit = Object.keys(model.chapters).find((cid) => real(cid) && model.chapters[cid].nodes.some((n) => n.id === qid));
      if (hit) return hit;
      const a = depth < 6 ? model.arcs.find((x) => x.nodes.some((n) => n.id === qid)) : null;
      return a ? nodeCh(a.from, depth + 1) : null;
    };
    // 本編の章の問いから分かれる物 → 編の中で分かれる物(編の入口の問いの章をたどる) → 残り(エンディング・外側の章)の順に決める
    Object.keys(model.chapters).filter(real).forEach((cid) => model.chapters[cid].nodes.forEach((n) => n.ends.forEach((e) => { if (!map[e]) map[e] = cid; })));
    model.arcs.forEach((a) => [...a.nodes.flatMap((n) => n.ends), ...a.ends].forEach((e) => { if (!map[e]) map[e] = nodeCh(a.from); }));
    Object.keys(model.chapters).forEach((cid) => model.chapters[cid].nodes.forEach((n) => n.ends.forEach((e) => { if (!map[e]) map[e] = cid; })));
    Object.keys(map).forEach((e) => { map[e] = chs.find((c) => c.id === map[e]) || null; });
  }
  xmasNovelEndsChCache = { script, map };
  return map;
};
// 章の名前(長い形「第二章」と、頁に出す1字「二」)
const xmasNovelEndsChName = (ch) => (ch ? (ch.disp || xmasNovelChapterLabel(ch) || ch.label || '') : '');
const xmasNovelEndsChShort = (ch) => {
  if (!ch) return '？';
  if (ch.id === 'END' || ch.outside) return '編'; // 真エンドのあとの編の中で分かれる物
  const t = xmasNovelEndsChName(ch);
  if (!t) return '？';
  if (ch.past) return '過';
  return t.replace(/^第/, '').replace(/章$/, '').slice(0, 2) || t.slice(0, 1);
};

// 頁を章の順に並べる(序章 → 第一章 → … → 終章 → 過去編 → 編の中 → 分からない物)
const xmasNovelEndsChOrder = (ch) => (!ch ? 999 : ch.id === 'END' || ch.outside ? 900 : ch.past ? 800 : (Number.isFinite(ch.no) ? ch.no : 500));

// ---- 結末へのヒント(2026-11-30 社長「エンドの解放条件をネタバレにならないようにわかるようにしたいね」「何をクリアとかなんの栞がいるとか」) ----
//  まだ綴じていない頁を押すと、① 開く条件(真エンド・しおり・ほかの結末。台本の選択肢の条件から毎回引く)、
//  ② 分かれる場所(章と場面の背景)、③ 押すと開く少し踏み込んだヒント(下の文)を出す。保存は使わない・増やさない(⑦)
//  ③ の文は、選択肢の文そのもの・犯人・真相・名指しの相手を書かない。結末を足したら、ここにも1行足す(無ければ③を出さない)
const XMAS_NOVEL_END_HINTS = Object.freeze({
  "END-X1": "暗闇で、灯りを待たずに物音のほうへ急ぐと、どうなるだろう",
  "END-X2": "少し前に話したことが、あとで響くかもしれない。暗い奥にも気を配ってみては",
  "END-X3": "吹雪の中へ消えた人を、誰にも頼らず追ってみると、どうなるだろう",
  "END-X4": "届いた手紙に応えてみると、少しあとで響いてくるかもしれない",
  "END-X5": "いないはずの声を、1人で確かめに上がると、どうなるだろう",
  "END-X6": "真夜中の廊下の影に、自分から呼びかけてみると、どうなるだろう",
  "END-X8": "外とつながる手立てを求めて、雪の中へ出てみると、どうなるだろう",
  "END-A2": "怪しい色の手がかりから、すぐに誰かの自由を奪うと、どうなるだろう",
  "END-X7": "真夜中の鐘のあと、音のするほうへ合流しに行くと、どうなるだろう",
  "END-M1": "1回目の推理で、まだ選んでいない人を名指ししてみては",
  "END-M2": "1回目の推理で、また別の人を名指ししてみると、どうなるだろう",
  "END-M3": "1回目の推理で、ほかの誰かの名前を挙げてみては",
  "END-M4": "推理で、最も思いがけない人を疑ってみると、どうなるだろう",
  "END-M5": "推理で、ずっとそばにいた人を疑ってみると、どうなるだろう",
  "END-M6": "推理で、ほかの人を疑い、今夜だけ部屋で過ごしてもらってみては",
  "END-M7": "推理で別の人を疑い、その夜を部屋で過ごしてもらうと、どうなるだろう",
  "END-M8": "推理でほかの人を疑い、その部屋に外から鍵をかけると、どうなるだろう",
  "END-M9": "推理でほかの人を疑い、あの部屋で休んでもらうと、どうなるだろう",
  "END-K1": "推理で、動機の見立てを変えてみると、どうなるだろう",
  "END-L2": "夜の見回りに、誰かと一緒について行くと、どうなるだろう",
  "END-L1": "答えを急がず、道が開くまで待ち続けると、どうなるだろう",
  "END-G2": "吹雪へ走る背中を、自分の足で追いかけると、どうなるだろう",
  "END-G": "最後の分かれ道まで、集めた手がかりで正しく解き明かしてみては",
  "END-N": "名指しのあと、もう少し考え続けて、先へ進んでみては",
  "END-A": "灯りが集まったあと、もう一度推理で、ほかの人を疑ってみると、どうなるだろう",
  "END-B": "最後の推理で、ほかの人を選んでみると、どうなるだろう",
  "END-NK": "誰も信じられない夜、それぞれの部屋に閉じこもってから、もう一度推理してみては",
  "END-AK": "閉じこもりの夜のあと、消えた人を疑ってみると、どうなるだろう",
  "END-BK": "閉じこもりの夜のあと、ほかの人を選んでみると、どうなるだろう",
  "END-O": "全てを見届けたあと、最初の場面で推理以外を選んでみては",
  "END-O2": "黙りこむ人を前に、助手の奥の手に頼ってみると、どうなるだろう",
  "END-O3": "誰も話せないとき、助手のひらめきに任せてみると、どうなるだろう",
  "END-O4": "全てを見届けたあと、最初の場面で手を止めてみては",
  "END-I1": "話すと約束した人から、夜まで目を離さずにいると、どうなるだろう",
  "END-I2": "昔の夜、主人がもう一度だけ扉のほうへ向かうと、どうなるだろう",
  "END-I3": "手紙の主を待つ夜、時を刻むものに細工してみると、どうなるだろう",
  "END-DE1": "えるびんの目で追い、見えたものを仲間に話してみては",
  "END-DE2": "ぼやけたままの推理で、えるびんが誰かを挙げると、どうなるだろう",
  "END-DE3": "行き止まりの上へ、えるびんが自分で向かうと、どうなるだろう",
  "END-X18": "仲間の代わりに、1人であの廊下を見に行くと、どうなるだろう",
  "END-DK1": "暗闇の中、ききの声のするほうへ向かってみては",
  "END-DKN1": "終わり近く、ききのノートに頼ってみると、どうなるだろう",
  "END-O5": "数の合わない扉を、ききが開けてみると、どうなるだろう",
  "END-O6": "一度あの扉を開けたあと、もう一度その場面へ戻ってみては",
  "END-X15": "扉の外から聞こえる声を、のぞいて確かめると、どうなるだろう",
  "END-X16": "見回りの途中、急ぐあまり道を分けると、どうなるだろう",
  "END-X19": "消えかけた光を頼りに、1人で廊下の奥へ行くと、どうなるだろう",
  "END-DK3": "言い切る前に、ききが1人で確かめ直すと、どうなるだろう",
  "END-DK2": "合わない数を、自分のせいにしてしまうと、どうなるだろう",
  "END-X17": "見張りの場所に、時を刻むもののそばを選ぶと、どうなるだろう",
  "END-DMN1": "終わり近く、みゅあが灯りを集めたあと、推理を進めてみては",
  "END-DM1": "始まりの場面でみゅあを手伝い、その目で最後まで追ってみては",
  "END-DM2": "黙る人のひみつを、みんなの前で明かしてしまうと、どうなるだろう",
  "END-DM3": "立ち止まった影へ、みゅあが自分から駆けよると、どうなるだろう",
  "END-H1": "読めていく名前に目を向けず、みんなで夜を越えてみては",
  "END-H2": "名前から目を離せない名探偵を、そのままにしておくと、どうなるだろう",
  "END-H3": "世話役の決まりに頼って、帳面を閉じてもらってみては",
  "END-J4": "鍵のかかった部屋の音を、1人で確かめに行くと、どうなるだろう",
  "END-J1": "写真を抱えた人を前に、事件の終わりを見届けてみては",
  "END-J2": "手がかりを見直さず、答えを決めてしまうと、どうなるだろう",
  "END-J3": "同じ夜を、宿の主の目からもう一度読んでみては",
  "END-O7": "博士に一度会ったあと、台所で帳面を読む場面へ戻ってみては",
  "END-G3": "全てを見届けたあと、出発の朝に足を止めてみると、どうなるだろう",
  "END-B2": "全てを知ったあと、大人に打ち明けない道を選ぶと、どうなるだろう",
  "END-PD1": "雪明かりの薪小屋で、何も言わずにいると、どうなるだろう",
  "END-PD2": "雪明かりの薪小屋で、声をかけてみると、どうなるだろう",
  "END-PE1": "はしごの上で、大事なものを手放さずにいると、どうなるだろう",
  "END-PE2": "はしごの上で、大事なものを自分から渡すと、どうなるだろう",
  "END-PK1": "冷たい空気の流れを、みんなと一緒にたどってみては",
  "END-PK2": "音のした場所へ、ききが1人で向かうと、どうなるだろう",
  "END-PM1": "見られそうになった編みかけのものを、隠してみると、どうなるだろう",
  "END-PM2": "編みかけのものを、ドラに打ち明けてみると、どうなるだろう",
  "END-PO1": "窓の外の影のことを、誰にも言わずにいると、どうなるだろう",
  "END-PO2": "窓の外の影のことを、1人にだけ打ち明けてみると、どうなるだろう",
  "END-PQ1": "暗闇で袖をつかまれたまま、じっとしていると、どうなるだろう",
  "END-PQ2": "暗闇で、つかまれた袖をほどいてみると、どうなるだろう",
  "END-R1": "曲の合間に、ピアノの人へそっと声をかけてみると、どうなるだろう",
  "END-R2": "曲の合間に、時計の話で誰かを引き止めると、どうなるだろう",
  "END-R3": "曲の合間に、何もせず見守っていると、どうなるだろう",
  "END-S1": "近づく影に、気づかないふりをしてみると、どうなるだろう",
  "END-S2": "近づく影に、思わず声をかけてしまうと、どうなるだろう",
  "END-S3": "傾いた影の前で、みんなで灯りを動かしてみると、どうなるだろう",
  "END-S4": "傾いた影の前で、誰かがのんきに呼びかけると、どうなるだろう",
  "END-S5": "傾いた影の前で、ソラシドがそっと視界を閉じると、どうなるだろう",
  "END-S6": "傾いた影の前で、ソラシドが何か聞きに行くと、どうなるだろう",
  "END-S7": "確かめずにいられないみゅあが、灯りを手に近づくと、どうなるだろう",
  "END-S8": "確かめたい気持ちをこらえて、朝まで待つと、どうなるだろう",
  "END-T1": "謎の言葉どおり、あの音を終わりまで聞いてみては",
  "END-T2": "謎の言葉より、ドラの勘を信じて急いでみると、どうなるだろう",
  "END-U1": "昔の夜、時を刻むもののそばに残ってみると、どうなるだろう",
  "END-U2": "昔の夜、吹雪へ出る人に付き添ってみると、どうなるだろう",
  "END-U3": "昔の夜、暖炉の前の小さな姿のそばにいると、どうなるだろう",
  "END-V3": "昔の夜、影が消えたあとの頁を読んでみては",
  "END-V1": "吹雪の向こうの音のあと、扉の外の頁を読んでみては",
  "END-V2": "静まった廊下のあと、鏡の裏の頁を読んでみては",
  "END-W1": "いくつもの道を見届けたら、本を閉じる場面で試してみては",
  "END-X9": "拾ったものをしまっておくと、少しあとで響くかもしれない",
  "END-X10": "窓を叩く音を、開けて確かめてみると、どうなるだろう",
  "END-X11": "話をしたうえで、暗い奥へもう少し踏みこむと、どうなるだろう",
  "END-X12": "誰かをかばうため、証拠を消してしまうと、どうなるだろう",
  "END-X13": "音を聞き分けようと、時を刻むものに手を出すと、どうなるだろう",
  "END-X14": "消えたものの跡の暗がりに、手を伸ばすと、どうなるだろう",
  "END-Y1": "鐘の前に、きゅうこと力を合わせて時を止めてみると、どうなるだろう",
  "END-Y2": "鐘の前に、もう一度1人で走り直すと、どうなるだろう",
  "END-Y3": "鐘の前に、音を鳴らすものそのものをつかむと、どうなるだろう",
  "END-Z1": "光る画面の前に、ソラシドが座ってみると、どうなるだろう",
  "END-Z2": "光る画面を抱えて、きゅうこが外へ走ると、どうなるだろう",
  // カノンの亡霊(雪の栞・r1202-013)
  "END-KG1": "屋根裏で眠っている人を起こしに行き、その人が最後に言う言葉を選んだら、どうなるだろう",
  "END-KG2": "誰も信じられない夜、暖炉のそばに固まって守り合うと、どうなるだろう",
  "END-KG3": "雪の中に立つ人の手を、取ってしまったら、どうなるだろう",
  "END-KG4": "屋根裏で目を覚ましたあと、何ひとつ一度で確かめられなかったら、どうなるだろう",
});
// 条件の1組(all)から、開く条件(見た結末 end_* ・しおり bm_*)だけを取る。「見ていない」の否定の条件は数えない
const xmasNovelEndsGateAtoms = (c) => {
  const out = [];
  const walk = (x) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { x.forEach(walk); return; }
    const op = x.op || '=';
    if (typeof x.k === 'string' && /^(end_[A-Z]+\d*|bm_[a-z]+)$/.test(x.k) && (op === '=' || op === '>=' || op === '>') && Number(x.v) >= 1) out.push(x.k);
    Object.values(x).forEach(walk);
  };
  walk(c);
  return out;
};
// 条件(any)のうち、いちばん少なくて済む組
const xmasNovelEndsGateMin = (c) => (c && Array.isArray(c.any) && c.any.length ? c.any.map(xmasNovelEndsGateAtoms).sort((a, b) => a.length - b.length)[0] : []);
// 結末 → { atoms: 開く条件, scene: 分かれる所の場面, arc: 入ったあと、中の選択で分かれるか }。いちばん条件の少ない入り方を取る
let xmasNovelEndsGateCache = null;
const xmasNovelEndsGateOf = (script) => {
  if (xmasNovelEndsGateCache && xmasNovelEndsGateCache.script === script) return xmasNovelEndsGateCache.map;
  const map = {};
  const put = (e, atoms, scene, arc) => { const a = [...new Set(atoms)]; const had = map[e]; if (!had || a.length < had.atoms.length) map[e] = { atoms: a, scene, arc }; };
  xmasNovelScenes(script).forEach((s) => {
    if (s.chapter === 'END' || (s.ending && s.ending.id)) return;
    (s.rows || []).forEach((r) => {
      if (!r || r.t !== 'q') return;
      (r.options || []).forEach((o) => {
        if (!o || !o.to) return;
        const first = xmasNovelSceneById(script, o.to);
        if (!first) return;
        const base = [...xmasNovelEndsGateMin(s.cond), ...xmasNovelEndsGateMin(r.c), ...xmasNovelEndsGateMin(o.c)];
        if (first.chapter !== 'END') { const e = xmasNovelEndingAhead(script, o.to); if (e) put(e, base, s, false); return; }
        // 章「エンディング」の中の話(結末・編)。中をたどって着く結末に、入口の条件と中の条件をつける
        const seen = new Set(); const todo = [{ id: first.id, add: [], inQ: false }];
        while (todo.length && seen.size < 300) {
          const { id, add, inQ } = todo.shift();
          const sc = xmasNovelSceneById(script, id);
          if (!sc || sc.chapter !== 'END' || seen.has(sc.id)) continue;
          seen.add(sc.id);
          if (sc.ending && sc.ending.id) { put(sc.ending.id, [...base, ...add], s, inQ); continue; }
          const scAdd = [...add, ...xmasNovelEndsGateMin(sc.cond)];
          if (typeof sc.next === 'string') todo.push({ id: sc.next, add: scAdd, inQ });
          (sc.rows || []).forEach((x) => {
            if (!x || x.t !== 'q') return;
            (x.options || []).forEach((y) => { if (y && y.to) todo.push({ id: y.to, add: [...scAdd, ...xmasNovelEndsGateMin(x.c), ...xmasNovelEndsGateMin(y.c)], inQ: true }); });
            Object.values(x.route || {}).forEach((to) => { if (typeof to === 'string') todo.push({ id: to, add: scAdd, inQ: true }); });
          });
        }
      });
    });
  });
  // 名指し(問いの route)・行への行き先・主役の探偵の版(C11-Nm など)の先の結末(r1204-034)。
  //   上では選択肢の行き先しか見ておらず、2回目の推理の結末などが「どこかで分かれる結末」になっていた。上で決まらなかった結末だけに足す
  xmasNovelScenes(script).forEach((s) => {
    if (s.chapter === 'END' || (s.ending && s.ending.id)) return;
    (s.rows || []).forEach((r) => {
      if (!r || r.t !== 'q') return;
      const base = [...xmasNovelEndsGateMin(s.cond), ...xmasNovelEndsGateMin(r.c)];
      const tos = [...(Array.isArray(r.options) ? r.options : []).map((o) => (o && typeof o.to === 'string' ? { to: o.to, add: xmasNovelEndsGateMin(o.c) } : null)),
        ...Object.values(r.route || {}).map((to) => (typeof to === 'string' ? { to, add: [] } : null))].filter(Boolean);
      tos.forEach(({ to, add }) => {
        const first = xmasNovelSceneById(script, to);
        if (first && first.chapter === 'END') return; // 編の中は上で見ている
        const ids = [to, ...xmasNovelScenes(script).filter((x) => x.id !== to && xmasNovelSceneBase(x.id) === xmasNovelSceneBase(to)).map((x) => x.id)];
        ids.forEach((id) => { const e = xmasNovelEndingAheadPass(script, id); if (e && !map[e]) map[e] = { atoms: [...new Set([...base, ...add])], scene: s, arc: false }; });
      });
    });
  });
  xmasNovelEndsGateCache = { script, map };
  return map;
};
// 見返しの始まりを決める「分かれる所」の問い(r1204-043): 上の分かれる所の場面の問いと、見取り図でその結末の札が付く問い
const xmasNovelEndsBranchQs = (script, endId) => {
  const out = new Set();
  const g = (xmasNovelEndsGateOf(script) || {})[endId];
  ((g && g.scene && g.scene.rows) || []).forEach((r) => { if (r && r.t === 'q' && r.id) out.add(r.id); });
  if (typeof xmasNovelMapModel === 'function') {
    const m = xmasNovelMapModel(script);
    [...Object.values(m.chapters).flatMap((c) => c.nodes), ...m.arcs.flatMap((a) => a.nodes)].forEach((n) => { if (n && Array.isArray(n.ends) && n.ends.includes(endId)) out.add(n.id); });
  }
  return [...out];
};
// 開く条件の行: [{ key, text, ok, tone? }]。しおりが要る物は、真エンド(しおりの前提)を重ねて書かない
const xmasNovelEndsGateLines = (script, gate, endings, owned) => {
  const atoms = gate ? gate.atoms : [];
  const bms = atoms.filter((a) => a.startsWith('bm_')).map((a) => a.slice(3));
  let ends = atoms.filter((a) => a.startsWith('end_')).map((a) => `END-${a.slice(4)}`);
  if (bms.length) ends = ends.filter((e) => e !== 'END-G');
  const nameOf = (id) => { const sc = xmasNovelScenes(script).find((x) => x.ending && x.ending.id === id); return sc ? sc.ending.name : ''; };
  const lines = [];
  bms.forEach((id) => { const b = xmasNovelBookmarkOf(id); if (b) lines.push({ key: `bm_${id}`, text: `${b.name}が要る`, ok: owned.includes(id), tone: b.tone }); });
  ends.forEach((id) => { const nm = nameOf(id); lines.push({ key: id, text: id === 'END-G' ? '真エンドを見る' : nm ? `「${nm}」の結末を見る` : 'ほかの結末を見る', ok: endings.includes(id) }); });
  return lines;
};
// 分かれる所: 「第二章、夜のホールのあたりで分かれる」(背景の名前のかっこ書きは外す)
const xmasNovelEndsPlaceText = (script, gate, ch) => {
  const sc = gate && gate.scene;
  const c = sc ? xmasNovelChapters(script).find((x) => x.id === sc.chapter) : ch;
  if (!c) return 'どこかで分かれる結末';
  if (c.id === 'END' || c.outside) return '編の中で分かれる結末';
  const bg0 = sc ? String(sc.bg || '').replace(/[(（].*$/, '').trim() : '';
  const bg = /^[\x00-\x7f]*$/.test(bg0) ? '' : bg0; // 英字の記号(絵の名前)は場所の名前にしない
  return `${xmasNovelEndsChName(c)}${bg ? `、${bg}のあたり` : ''}${gate && gate.arc ? 'から入る話の中で分かれる' : 'で分かれる'}`;
};

// ---- 同じ選択から分かれる結末(r1204-034 社長「同じ名指しから3つの異なるノーマルグッドに到達した」「選択の時点で分かる表示がない」) ----
//  同じ選択(同じ問いの同じ選択肢。名指しは「2回目の推理」のように問いの呼び名が同じなら、別の章の問いも同じ名指しとみなす)から、
//  推理を引っ張る人(f_DET・派 f_A1)や、名を挙げた章のちがいで、別の結末へ分かれる所を台本から求める。保存は使わない・増やさない(⑦)
//  返す物: { groups: { key: { key, kind, label, members:[{ e, combos:[[f_DET, f_A1]...], q, scene, ch, after }] } }, byEnd: { 結末ID: [key] }, byQ: { 問いID: [key] } }
//   after … 名指し・選択のあと、もう一度選ぶ所を通って着く結末
const XMAS_NOVEL_SPLIT_COMBOS = Object.freeze([[0, 1], [0, 2], [1, 1], [2, 2], [3, 1], [3, 2]]); // 推理を引っ張る人 × 派(みゅあはあつ派・ききはソラシド派で入る)
let xmasNovelEndsSplitCache = null;
const xmasNovelEndsSplitOf = (script) => {
  if (xmasNovelEndsSplitCache && xmasNovelEndsSplitCache.script === script) return xmasNovelEndsSplitCache.map;
  const groups = {};
  // 場面(または行)から先の結末。途中に本当の分かれ道があれば、その先の結末を全部(after)
  const traceAhead = (to) => {
    const e0 = xmasNovelEndingAheadPass(script, to);
    if (e0) return [{ e: e0, after: false }];
    const out = []; const seen = new Set(); const todo = [to];
    while (todo.length && seen.size < 40) {
      const id = todo.shift();
      if (seen.has(id)) continue;
      seen.add(id);
      const e = xmasNovelEndingAheadPass(script, id);
      if (e) { if (!out.some((x) => x.e === e)) out.push({ e, after: true }); continue; }
      let s = xmasNovelSceneById(script, id); let from = 0;
      if (!s) { const hit = xmasNovelFindRow(script, id); if (!hit) continue; s = hit.scene; from = hit.idx; }
      if (s.ending) continue;
      const q = (s.rows || []).find((r, i) => i >= from && r && r.t === 'q' && !xmasNovelQPassable(r));
      if (!q) { if (typeof s.next === 'string') todo.push(s.next); continue; }
      (q.options || []).forEach((o) => { if (o && typeof o.to === 'string') todo.push(o.to); });
      Object.values(q.route || {}).forEach((t) => { if (typeof t === 'string') todo.push(t); });
    }
    return out;
  };
  // 派・推理を引っ張る人ごとの行き先は毎回決める。決まった先の同じ道だけ、この集計中に限ってたどり直さない。
  const paths = new Map();
  const aheadAll = (id) => {
    if (!paths.has(id)) paths.set(id, traceAhead(id));
    return paths.get(id);
  };
  xmasNovelScenes(script).forEach((s) => {
    if (s.ending && s.ending.id) return;
    (s.rows || []).forEach((r) => {
      if (!r || r.t !== 'q') return;
      const dests = [...(Array.isArray(r.options) ? r.options.map((o, i) => [String(i), o && o.to]) : []), ...Object.entries(r.route || {})]
        .filter(([, to]) => typeof to === 'string' && to && to !== 'END');
      dests.forEach(([pick, to]) => {
        const per = {};
        const isScene = !!xmasNovelSceneById(script, to);
        let rowPath;
        XMAS_NOVEL_SPLIT_COMBOS.forEach(([v, a]) => {
          const ctx = { flags: { f_DET: v, f_A1: a }, clues: [], score: 0, endings: [], read: [] };
          const sc = isScene ? xmasNovelResolveScene(script, to, ctx) : null;
          if (!sc && !rowPath) rowPath = xmasNovelFindRow(script, to) ? aheadAll(to) : [];
          const list = sc ? aheadAll(sc.id) : rowPath;
          list.forEach(({ e, after }) => { const m = per[e] || (per[e] = { e, combos: [], after }); m.combos.push([v, a]); });
        });
        const ms = Object.values(per);
        if (!ms.length) return;
        const key = r.kind === 'person' ? `p|${r.label || r.id}|${pick}` : `q|${r.id}|${pick}`;
        const g = groups[key] || (groups[key] = { key, kind: r.kind, label: r.label || '', members: [] });
        ms.forEach((m) => { if (!g.members.some((x) => x.e === m.e && x.q === r.id)) g.members.push({ ...m, q: r.id, scene: s.id, ch: s.chapter }); });
      });
    });
  });
  const comboKey = (m) => m.combos.map((c) => c.join('')).join(',');
  const byEnd = {}; const byQ = {};
  Object.values(groups).forEach((g) => {
    // その選択のすぐ先で分かれる物だけ(あとの選択で分かれるだけの所は、ふつうの分かれ道なので数えない)
    const direct = g.members.filter((m) => !m.after);
    const es = new Set(direct.map((m) => m.e));
    const ways = new Set(direct.map((m) => `${m.q}|${comboKey(m)}`));
    if (es.size < 2 || ways.size < 2) { delete groups[g.key]; return; }
    g.members.forEach((m) => { (byEnd[m.e] = byEnd[m.e] || []); if (!byEnd[m.e].includes(g.key)) byEnd[m.e].push(g.key); });
    // 問いの中で、推理を引っ張る人で結末が変わる所(読んでいる途中に、いまの推理を引っ張る人を見せる)
    [...new Set(g.members.map((m) => m.q))].forEach((qid) => {
      const inQ = g.members.filter((m) => m.q === qid);
      if (new Set(inQ.map(comboKey)).size > 1) { (byQ[qid] = byQ[qid] || []); if (!byQ[qid].includes(g.key)) byQ[qid].push(g.key); }
    });
  });
  const map = { groups, byEnd, byQ };
  xmasNovelEndsSplitCache = { script, map };
  return map;
};
// 推理を引っ張る人の名前の並び(f_DET 0 は派の主 あつ/ソラシド)
const xmasNovelEndsSplitWho = (combos) => {
  const names = [];
  (combos || []).forEach(([v, a]) => {
    const d = typeof XMAS_NOVEL_DETECTIVES !== 'undefined' ? XMAS_NOVEL_DETECTIVES.find((x) => x.v === v) : null;
    const n = d ? d.name : a === 2 ? 'ソラシド' : 'あつ';
    if (!names.includes(n)) names.push(n);
  });
  return names;
};
// 選択の呼び名(名指しの章は、本の言葉で)。答え(名指しの相手・選択肢の文)は出さない
const xmasNovelEndsSplitChoiceName = (g) => (g.kind === 'person' ? `${g.label || '推理'}の同じ名指し` : '同じ選択肢');
// 結末 e が、その組でどんな時に分かれるか(「第九章の2回目の推理で、推理を引っ張るのが きき の周」)。保存は使わない
const xmasNovelEndsSplitWhen = (script, g, m) => {
  const chs = xmasNovelChapters(script);
  const qs = [...new Set(g.members.map((x) => x.q))];
  const parts = [];
  if (qs.length > 1) {
    const c = chs.find((x) => x.id === m.ch);
    const cn = c && c.id !== 'END' && !c.outside ? xmasNovelEndsChName(c) : '編の中';
    parts.push(`${cn}の${g.label || '分かれ道'}で`);
  }
  const inQ = g.members.filter((x) => x.q === m.q);
  if (new Set(inQ.map((x) => x.combos.map((c) => c.join('')).join(','))).size > 1) parts.push(`推理を引っ張るのが ${xmasNovelEndsSplitWho(m.combos).join('・')} の周`);
  if (m.after) parts.push('そのあと、もう一度選ぶ所がある');
  return parts.join('、');
};
// 結末 e の分かれ方(組ごと): [{ g, me, others:[member], when }]
const xmasNovelEndsSplitFor = (script, e) => {
  const sp = xmasNovelEndsSplitOf(script);
  return (sp.byEnd[e] || []).map((key) => {
    const g = sp.groups[key];
    const mine = g.members.filter((m) => m.e === e);
    const others = g.members.filter((m) => m.e !== e).filter((m, i, a) => a.findIndex((x) => x.e === m.e) === i);
    return { g, mine, others, when: mine.map((m) => xmasNovelEndsSplitWhen(script, g, m)).filter(Boolean), total: new Set(g.members.map((m) => m.e)).size };
  });
};

// 結末の解説(79-xmas-novel-end-notes.jsx)。無い・壊れた物は出さない
const xmasNovelEndNoteOf = (id) => {
  const n = typeof XMAS_NOVEL_END_NOTES !== 'undefined' ? XMAS_NOVEL_END_NOTES[id] : null;
  return n && typeof n.t === 'string' && n.t ? n : null;
};

const XmasNovelEndShelf = ({ script, save, route, through, inRead, onBack, onReplay, onJump }) => {
  const [pick, setPick] = useState(null);
  const [noteOpen, setNoteOpen] = useState(false); // 綴じた結末の窓の中で、解説を開いているか
  useMhBackLayer(() => { if (noteOpen) setNoteOpen(false); else setPick(null); }, !!pick, '[data-xmas-novel-host]');
  const [more, setMore] = useState(false); // まだの頁の窓で、2段目のヒントを開いているか
  const choose = (p) => { setNoteOpen(false); setMore(false); setPick(p); };
  const shelves = useMemo(() => xmasNovelEndsShelves(script), [script]);
  const endings = (save && Array.isArray(save.endings)) ? save.endings : [];
  const total = shelves.reduce((n, s) => n + s.list.length, 0);
  const seenOf = (list) => list.filter((e) => endings.includes(e.id)).length;
  const seenAll = shelves.reduce((n, s) => n + seenOf(s.list), 0);
  const owned = typeof xmasNovelBookmarks === 'function' ? xmasNovelBookmarks(endings) : [];
  const side = save && save.cur && save.cur.flags && Number.isFinite(save.cur.flags.f_A1) ? save.cur.flags.f_A1 : 1;
  const jump = pick && !pick.hint ? xmasNovelJumpOf(script, save, route, { end: pick.e.id }, side) : null;
  const at = pick && save && save.endAt ? save.endAt[pick.e.id] : null;
  const canBranch = !!(pick && !pick.hint && typeof XMAS_NOVEL_GUIDE_NONE !== 'undefined' && !Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, pick.e.id)); // 分かれ道の手前から見返せる頁(r1204-043)
  const note = pick && !pick.hint ? xmasNovelEndNoteOf(pick.e.id) : null; // 解説は見た結末だけ(まだの窓では引かない)
  const afterG = endings.includes('END-G'); // 真エンドのあとに開く物は、真エンドを見るまで種類も章も伏せる(追記26 F1)
  const chOf = useMemo(() => xmasNovelEndsChapterOf(script), [script]);
  const gates = useMemo(() => xmasNovelEndsGateOf(script), [script]);
  // 同じ選択から分かれる別の結末(r1204-034)。印「⑂」と、窓の中の分かれ方。まだ伏せてある頁(真エンド前の視点の編・もしもの道)は条件も出さない
  const split = useMemo(() => xmasNovelEndsSplitOf(script), [script]);
  const isSplit = (id) => !!(split.byEnd[id] && split.byEnd[id].length);
  const nonMain = useMemo(() => new Set(shelves.filter((s) => s.id !== 'main').flatMap((s) => s.list.map((e) => e.id))), [shelves]);
  const endName = (id) => { for (const s of shelves) { const e = s.list.find((x) => x.id === id); if (e) return e.name || ''; } return ''; };
  const splitBlock = (id) => xmasNovelEndsSplitFor(script, id).map((x) => {
    const ids = [...new Set(x.g.members.map((m) => m.e))];
    const seenN = ids.filter((e) => endings.includes(e)).length;
    return (
      <div key={x.g.key} className="mh-nve-split" data-xmas-novel-ending-split={x.total}>
        <div className="mh-nv-serif h">⑂ {xmasNovelWrap(`${xmasNovelEndsSplitChoiceName(x.g)}から分かれる結末`)}<span className="n">{seenN}/{x.total} 綴じた</span></div>
        {x.when.length ? <p className="mt-1 me">{xmasNovelWrap(`この頁: ${x.when.join('/')}`)}</p> : null}
        <ul className="mt-1">{x.others.map((m) => {
          const seen = endings.includes(m.e);
          const hide = !seen && !afterG && nonMain.has(m.e);
          const when = hide ? '' : xmasNovelEndsSplitWhen(script, x.g, m);
          return <li key={m.e} data-ok={seen ? '' : undefined} data-xmas-novel-ending-split-other={m.e}><span className="mk">{seen ? '綴' : '・'}</span><span className="tx">{xmasNovelWrap(seen ? `「${endName(m.e)}」` : 'まだ白紙の頁')}{when ? <small>{xmasNovelWrap(when)}</small> : null}</span></li>;
        })}</ul>
      </div>
    );
  });
  return (
    <>
      {inRead && <div className="mh-nve-dim" onClick={onBack} />}
      <div className="mh-nve" data-xmas-novel-ending-list data-in-read={inRead ? '' : undefined} onClick={(e) => e.stopPropagation()}>
        <style>{XMAS_NOVEL_ENDS_CSS}</style>
        <div className="mh-nve-bar">
          <div className="mh-nve-row">
            <button type="button" className="mh-nve-back" data-xmas-novel-ending-back onClick={onBack}><b>‹</b>{inRead ? '読んでいた所へ' : '戻る'}</button>
            <h2 className="mh-nv-serif mh-nve-ttl">綴じた結末</h2>
            <span className="mh-nve-spine" aria-hidden="true"><i style={{ height: `${total ? Math.round((seenAll / total) * 100) : 0}%` }} /></span>
          </div>
          <div className="mh-nv-serif mh-nve-sub"><span data-xmas-novel-ending-count>{total}のうち {seenAll}を綴じた</span><span className="ln" />{owned.length > 0 && <span className="mh-nve-ribbons" data-xmas-novel-ending-ribbons aria-hidden="true">{owned.map((id) => { const b = xmasNovelBookmarkOf(id); return b ? <span key={id} style={{ '--rb': b.tone }} /> : null; })}</span>}<span className="nt">{inRead ? '閉じると続きから' : '綴じた頁を押すと開く'}</span></div>
        </div>
        <div className="mh-nve-body">
          {shelves.map((s) => (
            <section key={s.id} data-xmas-novel-ending-shelf={s.id}>
              <div className="mh-nv-serif mh-nve-sh"><span>{s.name}</span><span className="ln" /><span className="n">{seenOf(s.list)} / {s.list.length}</span></div>
              <div className="mh-nve-bds">
                {s.bundles.map((g) => {
                  const n = seenOf(g.list);
                  const veil = s.id !== 'main' && !afterG && n === 0; // 真エンド前は、視点の編・もしもの道の種類も章も伏せる
                  const bmHide = !!g.ribbon && n === 0 && !owned.includes(g.ribbon); // まだ持っていない栞の名前と色は出さない
                  const label = bmHide ? 'もしも' : g.label;
                  const tone = veil ? '#3a322a' : bmHide ? XMAS_NOVEL_ENDS_TONE.ifroute : g.tone;
                  return (
                    <div key={g.key} className="mh-nve-bd" data-xmas-novel-ending-bundle={g.key} style={xmasNovelEndsToneVars(tone)}>
                      <div className="mh-nv-serif mh-nve-cap" data-veil={veil ? '' : undefined}>
                        {veil ? <><span className="dot" />？？？</> : <>{g.ribbon && !bmHide ? <span className="rb" /> : <span className="dot" />}{label}<span className="n">{n}/{g.list.length}</span></>}
                      </div>
                      <div className="mh-nve-pgs">
                        {[...g.list].sort((a, b) => xmasNovelEndsChOrder(chOf[a.id]) - xmasNovelEndsChOrder(chOf[b.id])).map((e, i) => {
                          const seen = endings.includes(e.id);
                          if (!seen && veil) return <button type="button" key={e.id} className="mh-nve-p" data-xmas-novel-ending={e.id} data-veil="" aria-label="まだ伏せてある頁" onClick={() => choose({ e, g: { ...g, label: '？？？', tone }, hint: true, veil: true })} />;
                          if (!seen) {
                            const ch = chOf[e.id] || null;
                            return (
                              <button type="button" key={e.id} className="mh-nve-p" data-xmas-novel-ending={e.id} data-hint="" style={xmasNovelEndsToneVars(tone)}
                                aria-label={`まだ綴じていない${label}${ch && ch.id !== 'END' && !ch.outside ? `(${xmasNovelEndsChName(ch)}で分かれる)` : ''}`} onClick={() => choose({ e, g: { ...g, label, tone }, hint: true, ch })}>
                                <span className="mh-nv-serif chn">{xmasNovelEndsChShort(ch)}</span>
                                {isSplit(e.id) ? <span className="fk" data-xmas-novel-ending-fork-mark aria-hidden="true">⑂</span> : null}
                              </button>
                            );
                          }
                          const tilt = `${(((i * 37 + e.id.length * 11) % 7) - 3) * 0.45}deg`;
                          return (
                            <button type="button" key={e.id} className="mh-nve-p" data-xmas-novel-ending={e.id} data-seen="" data-gold={e.kind === 'good' ? '' : undefined}
                              style={{ ...xmasNovelEndsToneVars(g.tone), '--tilt': tilt }} aria-label={`「${e.name}」`} onClick={() => choose({ e, g })}>
                              <span className="th" /><span className="ln" /><span className="seal">綴</span>
                              {isSplit(e.id) ? <span className="fk" data-xmas-novel-ending-fork-mark aria-hidden="true">⑂</span> : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <div className="mh-nve-leg">
            <span><span className="mh-nve-p" data-seen="" style={xmasNovelEndsToneVars('#8e1520')} />綴じた(押すと開く)</span>
            <span><span className="mh-nve-p" data-hint="" style={xmasNovelEndsToneVars('#8e1520')}><span className="mh-nv-serif chn" style={{ fontSize: 8 }}>二</span></span>まだ(分かれる章と種類)</span>
            <span data-xmas-novel-ending-fork-legend=""><b style={{ color: '#f0d9a8' }}>⑂</b>同じ選択から、別の結末にも分かれる</span>
          </div>
        </div>
        {pick && pick.hint && (
          <div className="mh-nve-sheet" onClick={() => setPick(null)}>
            <div className="mh-nve-file" data-hint="" data-xmas-novel-ending-hint={pick.e.id} style={xmasNovelEndsToneVars(pick.g.tone)} onClick={(ev) => ev.stopPropagation()}>
              <div className="mh-nv-serif k">{pick.g.ribbon && pick.g.label !== 'もしも' ? pick.g.label : (pick.e.label || pick.g.label)}</div>
              <div className="mh-nv-serif nm">まだ白紙の頁</div>
              {pick.veil ? (
                <div className="fork" data-xmas-novel-ending-veil><b>{xmasNovelWrap('真エンドを見ると、この頁のことが分かります')}</b></div>
              ) : (() => {
                const gate = gates[pick.e.id] || null;
                const lines = xmasNovelEndsGateLines(script, gate, endings, owned);
                const hint = XMAS_NOVEL_END_HINTS[pick.e.id] || '';
                return (
                  <>
                    <div className="fork" data-xmas-novel-ending-place><b>{xmasNovelWrap(xmasNovelEndsPlaceText(script, gate, pick.ch))}</b></div>
                    <div className="mh-nve-gate" data-xmas-novel-ending-gate={lines.length}>
                      <div className="mh-nv-serif h">開く条件</div>
                      {lines.length ? (
                        <ul className="mt-1">{lines.map((l) => (
                          <li key={l.key} data-ok={l.ok ? '' : undefined}><span className="mk">{l.ok ? '✓' : '・'}</span><span className="tx">{l.tone ? <span className="rb" style={{ '--rb': l.tone }} /> : null}{xmasNovelWrap(l.text)}</span></li>
                        ))}</ul>
                      ) : <p className="mt-1">{xmasNovelWrap('なし。はじめから行けます')}</p>}
                    </div>
                    {splitBlock(pick.e.id)}
                    {hint ? (more ? (
                      <div className="mh-nve-more" data-xmas-novel-ending-more><div className="mh-nv-serif h">もう少しヒント</div><p className="mt-1">{xmasNovelWrap(hint)}</p></div>
                    ) : <button type="button" className="mh-nv-serif mh-nve-btn" data-sub="" data-xmas-novel-ending-more-open onClick={() => setMore(true)}>もう少しヒント</button>) : null}
                    <div className="fork"><small>{xmasNovelWrap('名前と中身は、その結末を見て綴じると分かります')}</small></div>
                  </>
                );
              })()}
              <button type="button" className="mh-nve-btn" data-sub="" onClick={() => setPick(null)}>閉じる</button>
            </div>
          </div>
        )}
        {pick && !pick.hint && (
          <div className="mh-nve-sheet" onClick={() => setPick(null)}>
            <div className="mh-nve-file" data-xmas-novel-ending-file={pick.e.id} style={xmasNovelEndsToneVars(pick.g.tone)} onClick={(ev) => ev.stopPropagation()}>
              <span className="mh-nv-serif seal" aria-hidden="true">綴</span>
              <div className="mh-nv-serif k">{pick.g.ribbon ? pick.g.label : (pick.e.label || pick.g.label)}</div>
              <div className="mh-nv-serif nm">{xmasNovelWrap(`「${pick.e.name}」`)}</div>
              {at ? <div className="at" data-xmas-novel-ending-at>{xmasNovelDateText(at)} に綴じた</div> : null}
              {noteOpen && note ? (
                <>
                  <div className="mh-nv-serif mh-nve-note" data-xmas-novel-ending-note={pick.e.id}>
                    <p>{xmasNovelWrap(note.t)}</p>
                    {afterG && note.a ? <div className="af" data-xmas-novel-ending-note-after><b>真相を見たあとで</b><p>{xmasNovelWrap(note.a)}</p></div> : null}
                    {!afterG && note.a ? <div className="lock">{xmasNovelWrap('真エンドを見ると、この結末の追記が読めます')}</div> : null}
                  </div>
                  <button type="button" className="mh-nve-btn" data-sub="" data-xmas-novel-ending-note-close onClick={() => setNoteOpen(false)}>閉じる</button>
                </>
              ) : (
                <>
                  {/* 初めから通しで見る(2026-12-23)。途中でやめた結末は、続きからも */}
                  {canBranch && (() => {
                    const id = pick.e.id;
                    const go = (how) => { setPick(null); onReplay && onReplay(id, how); };
                    const rest = through && through.at ? through.at[id] : null;
                    if (!rest) return <button type="button" className="mh-nv-serif mh-nve-btn" data-sub="" data-xmas-novel-through={id} onClick={() => go('through')}>初めから通しで見る</button>;
                    const nm = xmasNovelEndsChName(xmasNovelChapters(script).find((c) => c.id === rest.c));
                    return (
                      <div className="mh-nve-two">
                        <button type="button" className="mh-nv-serif mh-nve-btn" data-sub="" data-xmas-novel-through-resume={id} onClick={() => go('resume')}>通しの続きから{nm ? <small style={{ display: 'block', fontSize: 11 }}>{nm}</small> : null}</button>
                        <button type="button" className="mh-nv-serif mh-nve-btn" data-sub="" data-xmas-novel-through={id} onClick={() => go('through')}>通しで初めから</button>
                      </div>
                    );
                  })()}
                  {splitBlock(pick.e.id)}
                  {jump ? (
                    <div className="fork" data-xmas-novel-ending-fork>
                      <b>{xmasNovelWrap(xmasNovelEndsForkText(script, jump.node))}</b>
                      <small>{xmasNovelWrap('この結末へ分かれる直前から読み直します。手がかり帳・登場人物パネルはその時のまま。いまの続きは残り、分岐図の「読み直す前の続きへ戻る」で戻れます')}</small>
                    </div>
                  ) : (
                    <div className="fork"><small>{xmasNovelWrap('この結末へ分かれる所の記録が、まだありません。もう一度その分かれ道を通ると、ここから飛べるようになります')}</small></div>
                  )}
                  {jump && <button type="button" className="mh-nv-serif mh-nve-btn" data-xmas-novel-ending-jump onClick={() => { const c = jump.cur; setPick(null); onJump && onJump(c); }}>分かれ道へ飛ぶ</button>}
                  {note && <button type="button" className="mh-nv-serif mh-nve-btn" data-sub="" data-xmas-novel-ending-note-open={pick.e.id} onClick={() => setNoteOpen(true)}>解説を読む</button>}
                  {/* 見返し(r1204-043): 分かれ道の少し手前から、その結末まで読み返す。続き・見取り図・綴じた結末の記録は変わらない */}
                  {canBranch && <button type="button" className="mh-nv-serif mh-nve-btn" data-sub="" data-xmas-novel-replay-branch={pick.e.id} onClick={() => { const id = pick.e.id; setPick(null); onReplay && onReplay(id, 'branch'); }}>分かれ道の手前から見返す</button>}
                  <button type="button" className="mh-nve-btn" data-sub="" data-xmas-novel-replay={pick.e.id} onClick={() => { const id = pick.e.id; setPick(null); onReplay && onReplay(id); }}>結末だけ見返す</button>
                  {canBranch && <div className="fork" data-xmas-novel-replay-note><small>{xmasNovelWrap('見返しは読み返すだけです。通しで見るときは、答えと選択が自動で進みます。この結末へ続く選択だけを選べます。続きの場所・分岐図・綴じた結末の記録は変わりません')}</small></div>}
                  <button type="button" className="mh-nve-btn" data-lite="" onClick={() => setPick(null)}>やめる</button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};

// 読んでいる途中の選択の窓に出す一言(r1204-034 社長「選択の時点で切り替わりが分かる表示はなかった」)。
//   この問いの先の結末が、推理を引っ張る人(主役の探偵・派)で変わる時だけ、いまの推理を引っ張る人を出す。結末の名前・数は出さない
const XmasNovelSplitNote = ({ script, q, cur, below }) => {
  if (!q || !script) return null;
  const keys = xmasNovelEndsSplitOf(script).byQ[q.id] || [];
  if (!keys.length) return null;
  const who = typeof xmasNovelLeadNameOf === 'function' ? xmasNovelLeadNameOf(cur) : '';
  return (
    <div className={`mh-nv-plain ${below ? '-mt-2 mb-3' : 'mt-1'} text-[11px] font-bold leading-relaxed`} data-xmas-novel-split-note={q.id} style={{ color: '#f0d9a8' }}>
      ⑂ {xmasNovelWrap(`この選択の先の結末は、推理を引っ張る人で変わります。${who ? `いま推理を引っ張っているのは ${who}` : ''}`)}
    </div>
  );
};
