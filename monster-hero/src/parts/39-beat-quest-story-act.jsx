// ビートクエストのお話の、動きの場面(社長 r1226-353: とん・とんの跳ねる合図・足あと・太鼓の上・迷路でぴょこん)。39-beat-quest-story-stand.jsx から呼ぶ。見た目だけ
//   台本の行の hop:"pick,j1" … 立っている者が、その順に1回ずつ跳ねる
//   台本の行の act:"動き:だれ" … drum 大太鼓の上で跳ねる(drumHide は太鼓のかげへ隠れて、目だけ出す) / peek・peekNear 麦の間から頭がぴょこん(peekFar は遠くの影) / foot 足あと / dash 前へ飛びこむ / back 行きかけて戻る
//   crowd・crowdUp・crowdStep … 中庭に、選べるモンスターが大勢集まる / いっせいに鐘を見上げる / 1歩前へ出る(本公開の形の第1話だけ・r1226-856)
// 新しい絵は使わない。背景と同じ絵を同じ位置に重ね、切り抜いた手前の麦・太鼓の向こうに立たせる
const beatQuestActOf = (line) => { const [kind, who] = String((line && line.act) || '').split(':'); return /^crowd/.test(kind) ? { kind, sp: 'all' } : kind ? { kind, sp: beatQuestStandMons(`mon:${who}`)[0] || '' } : null; };
const beatQuestHopsOf = (line) => (line && typeof line.hop === 'string' ? line.hop.split(',').map((w) => beatQuestStandMons(`mon:${w}`)[0] || '') : []);
const BEAT_QUEST_ACT_DRUM = '28.8% 51%,29.4% 47%,31% 44.2%,33.5% 42.2%,36.5% 41.3%,40% 41.1%,45% 41.3%,48% 42.2%,50.6% 44.4%,52.4% 47.5%,53.2% 51.5%,52.7% 55.5%,51.5% 60.2%,54.2% 68.8%,55.3% 69%,55.3% 70.8%,54% 71.3%,52% 71.2%,51.9% 72.3%,50.8% 72.7%,46.9% 72.6%,46.7% 70%,46.6% 69.2%,31.6% 69.2%,32% 70%,31.9% 71.7%,30.5% 72.5%,26.3% 72.4%,26.6% 70%,27.7% 69.8%,31% 60%,29.7% 58.4%,30.3% 57.2%,29% 54%';
// 麦を切り抜く形: 上の端は穂に見えるようにぎざぎざ(u … 横の真ん中・v … 上の端・w … 幅。どれも背景の絵の中の割合)
const beatQuestActWheat = (u, v, w) => { const p = (x, y) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`, n = 14, top = Array.from({ length: n + 1 }, (_, i) => p(u - w * 0.62 + (w * 1.24 * i) / n, v - 0.004 - (i % 2 ? 0.02 : 0) - (i % 3 ? 0 : 0.008))); return [...top, p(u + w * 0.62, v + 0.05), p(u - w * 0.62, v + 0.05)].join(','); };
const BEAT_QUEST_ACT_PEEK = Object.freeze({ peekFar: [[0.6, 0.29, 0.085], [0.945, 0.33, 0.07]], peek: [[0.62, 0.36, 0.14], [0.94, 0.38, 0.1]], peekNear: [[0.6, 0.45, 0.2], [0.94, 0.43, 0.125]] }); // [縦, 横]
const BeatQuestActMon = ({ sp }) => <BeatQuestBody m={(BEAT_QUEST_STORE.get().party.members || []).find((x) => !x.from && x.sp === sp) || { sp }} size={360} className="art" />;
const BeatQuestActFoot = ({ sp, wide }) => {
  const at = [[24, 108, 1], [62, 92, 0.9], [96, 77, 0.8], [126, 64, 0.71], [152, 53, 0.63], [175, 43, 0.56]];
  return <svg className="foot" data-wide={wide ? '' : undefined} viewBox="0 0 200 126">{at.map(([x, y, z], i) => <g key={i} style={{ '--i': i }}>
    {[-6, 6].map((d) => <ellipse key={d} cx={x - 20 * z + (d * z) / 2} cy={y - 14 * z + d * z} rx={6.5 * z} ry={3.2 * z} transform={`rotate(-24 ${x - 20 * z} ${y - 14 * z})`} fill="#3b2c1a" opacity=".34" />)}
    {sp === 'Suezo' ? <ellipse cx={x} cy={y} rx={11 * z} ry={6.4 * z} fill="#2c1e10" opacity=".72" /> : <g fill="#2c1e10" opacity=".72" transform={`translate(${x} ${y}) scale(${z} ${z * 0.72}) rotate(38)`}><path d="M0 8C-8 8-10 1-5-2-2-5 2-5 5-2 10 1 8 8 0 8Z" /><circle cx="-10" cy="-5" r="3.4" /><circle cx="-4" cy="-11" r="3.6" /><circle cx="4" cy="-11" r="3.6" /><circle cx="10" cy="-5" r="3.4" /></g>}
  </g>)}</svg>;
};
// 中庭に集まるモンスター [種族, 横の真ん中 %, 足もとの高さ %, 大きさ(場面の幅に対する %), 段]。段 0 … 奥(大きい体)・1 … 中ほど・2 … 手前(いつもの3体は、前の行に立っていた所のまま)・3 … 空
//   全員は並べない(名簿に見える)。横画面は、下の窓の左右だけに置く。選べない種族は出さない
const BEAT_QUEST_CROWD = Object.freeze({
  tall: [['Yggdrasil', 12, 26, 28, 0], ['Golem', 38, 28, 30, 0], ['Undine', 62, 29, 20, 0], ['Oboro', 86, 27, 24, 0], ['Kyubi', 5, 15, 22, 1], ['Mitarashi', 25, 16, 23, 1], ['Pandora', 47, 18, 20, 1], ['Dreamy', 66, 16, 22, 1], ['Plant', 81, 16, 19, 1], ['Ghost', 96, 17, 20, 1],
    ['Ham', 34, 9, 20, 1], ['KenshiMocchi', 66, 9, 19, 1], ['Mocchi', 18.5, 0, 32, 2], ['Tiger', 50, 0, 32, 2], ['Suezo', 82, 0, 32, 2], ['Ark', 17, 50, 18, 3], ['Pixie', 49, 52, 13, 3], ['Eiki', 72, 49, 17, 3]],
  wide: [['Golem', 5, 34, 12, 0], ['Yggdrasil', 17, 36, 12, 0], ['Oboro', 81.5, 36, 10, 0], ['Undine', 91, 36, 8, 0], ['Pandora', 2.5, 17, 8, 1], ['Kyubi', 14.5, 18, 8.5, 1], ['Plant', 79.5, 19, 7.5, 1], ['Dreamy', 88, 18, 8, 1], ['Mitarashi', 97, 19, 9, 1],
    ['Ham', 19, 1, 9.5, 2], ['Mocchi', 8, 0, 16, 2], ['Tiger', 84.5, 0, 14, 2], ['Suezo', 94, 0, 13.5, 2], ['Ark', 9, 66, 8, 3], ['Eiki', 86, 64, 8, 3], ['Pixie', 95.5, 62, 6, 3]],
});
const beatQuestCrowdPlaces = (wide) => {
  const ok = beatQuestStarterChoices(), trio = BEAT_QUEST_STARTER_MATES;
  return BEAT_QUEST_CROWD[wide ? 'wide' : 'tall'].filter(([sp]) => ok.includes(sp)).map(([sp, x, y, w, r], i) => ({ sp, x, y, w, r, trio: trio.includes(sp), from: x < 50 ? -1 : 1, d: ((i * 7) % 11) * 130 }));
};
const BeatQuestActCrowd = ({ kind, frame, wide }) => {
  const list = React.useMemo(() => beatQuestCrowdPlaces(wide), [wide]);
  return <div data-bq-act={kind} data-bq-crowd data-frame={frame ? '' : undefined} data-wide={wide ? '' : undefined} aria-hidden="true"><ViewCss>{BEAT_QUEST_ACT_CSS + BEAT_QUEST_CROWD_CSS}</ViewCss>
    {list.map((p) => <u key={p.sp} data-row={p.r} data-trio={p.trio ? '' : undefined} style={{ left: `${p.x - p.w / 2}%`, bottom: `${p.y}%`, width: `${p.w}%`, zIndex: p.r === 3 ? 0 : p.r, '--from': p.from, '--d': `${p.d}ms` }}><b><BeatQuestBody m={{ sp: p.sp }} size={200} className="art" /></b></u>)}
  </div>;
};
const BEAT_QUEST_CROWD_CSS = `
[data-bq-crowd] u{position:absolute;display:block;aspect-ratio:1;text-decoration:none;animation:bqCrowdIn .7s calc(.25s + var(--d)) cubic-bezier(.2,.8,.3,1) both}
[data-bq-crowd] u[data-trio]{animation:none}[data-bq-crowd] u[data-row="0"]{filter:brightness(.8) saturate(.85)}[data-bq-crowd] u[data-row="1"]{filter:brightness(.92)}
[data-bq-act="crowd"] u[data-row="3"] b,[data-bq-act="crowdUp"] u[data-row="3"] b{animation:bqCrowdFly 1.9s calc(var(--d)*-3) ease-in-out infinite alternate}
[data-bq-crowd] b>*{filter:drop-shadow(0 4px 3px #0005)}[data-bq-crowd] b{transform-origin:50% 100%}
[data-bq-act="crowdUp"] b{transition:transform .5s;transform:rotate(calc(var(--from)*-2.5deg)) scaleY(1.03)}
[data-bq-act="crowdStep"] b{animation:bqCrowdStep .5s .35s cubic-bezier(.3,.7,.4,1) both}
@keyframes bqCrowdFly{from{transform:translateY(-4%)}to{transform:translateY(5%)}}
@keyframes bqCrowdIn{from{opacity:0;transform:translateX(calc(var(--from)*70%)) translateY(-8%)}45%{opacity:1;transform:translateX(calc(var(--from)*24%)) translateY(-14%)}to{transform:none}}
@keyframes bqCrowdStep{0%{transform:none}45%{transform:translateY(-9%) scale(1.03)}100%{transform:translateY(3%) scale(1.05)}}
@media(prefers-reduced-motion:reduce){[data-bq-crowd] u,[data-bq-crowd] b{animation:none!important;transition:none}}
`;
const BeatQuestStoryAct = ({ script, step, wide }) => {
  const act = beatQuestActOf(script[step]); if (!act || !act.sp || act.kind === 'dash' || act.kind === 'back') return null;
  let frame = false; for (let i = 0; i <= step; i++) if (script[i] && typeof script[i].frame === 'string') frame = script[i].frame === 'game';
  // 足あと: 横は下の窓で道が隠れるので、道の所を大きく写した背景に替える
  if (/^crowd/.test(act.kind)) return <BeatQuestActCrowd key="crowd" kind={act.kind} frame={frame} wide={wide} />; // 同じ key = 3つの行の間、立ち位置を変えない
  if (act.kind === 'foot') return <div key={`act${script[step].two ? step - 1 : step}`} data-bq-act="foot" data-frame={frame ? '' : undefined} data-wide={wide ? '' : undefined} aria-hidden="true"><ViewCss>{BEAT_QUEST_ACT_CSS}</ViewCss>{wide ? <i className="road" /> : null}<BeatQuestActFoot sp={act.sp} wide={wide} /></div>;
  const hide = act.kind === 'drumHide', drum = hide || act.kind === 'drum', at = drum ? null : BEAT_QUEST_ACT_PEEK[act.kind]; if (!drum && !at) return null;
  const [u, v, w] = drum ? [0.415, 0.42, 0.2] : at[wide ? 1 : 0], hops = beatQuestHopsOf(script[step]).length;
  return (
    <div key={`act${script[step].two ? step - 1 : step}`} data-bq-act={act.kind} data-frame={frame ? '' : undefined} data-wide={wide ? '' : undefined} aria-hidden="true" style={{ '--wait': `${BEAT_QUEST_HOP_AT + hops * BEAT_QUEST_HOP_STEP}ms` }}><ViewCss>{BEAT_QUEST_ACT_CSS}</ViewCss>
      <div className="pic">
        {!drum || hide || !wide ? null : <i className="cut" style={{ backgroundImage: 'url(images/story-bg/bq_village_day.webp)', clipPath: `polygon(${BEAT_QUEST_ACT_DRUM})` }} />}
        <span style={{ left: `${(u - w / 2) * 100}%`, width: `${w * 100}%`, height: `${w * 100}%`, top: `${(v - w) * 100}%` }}><b><BeatQuestActMon sp={act.sp} /></b></span>
        {hide ? <i className="cut" style={{ backgroundImage: 'url(images/story-bg/bq_village_day.webp)', clipPath: `polygon(${BEAT_QUEST_ACT_DRUM})` }} /> : drum ? null : <i className="cut" style={{ backgroundImage: 'url(images/story-bg/bq_wheat_maze.webp)', clipPath: `polygon(${beatQuestActWheat(u, v, w)})` }} />}
      </div>
    </div>
  );
};
const BEAT_QUEST_ACT_CSS = `
[data-bq-act]{position:absolute;z-index:1;inset:0 0 max(0px,calc(var(--story-sheet-h,30%) - 10px));overflow:hidden;pointer-events:none;container-type:size;animation:storySceneIn .3s .45s ease-out both}
[data-bq-act][data-wide]{bottom:0}[data-bq-act][data-frame]{top:calc(var(--mh-sa-top,0px) + 12px);left:12px;right:12px;bottom:calc(var(--story-sheet-h,40%) + 12px);border-radius:14px;filter:saturate(.78) contrast(1.06) sepia(.12)}[data-bq-act][data-frame][data-wide]{inset:14px}
[data-bq-act] .pic{--s:max(100cqw,100cqh);position:absolute;width:var(--s);height:var(--s);left:calc((100cqw - var(--s))*.5);top:calc((100cqh - var(--s))*.42)}
[data-bq-act^="drum"][data-wide] .pic{transform-origin:41% 72.6%;transform:translate(calc(50cqw - 40px),calc((100cqh - 6px) - ((100cqh - var(--s))*.42 + var(--s)*.726))) scale(.62)}
[data-bq-act] .cut{position:absolute;inset:0;background-size:100% 100%}
[data-bq-act] span{position:absolute;overflow:hidden}[data-bq-act^="drum"] span{overflow:visible}
[data-bq-act] b{display:block;width:100%;height:100%}[data-bq-act] b>*{display:block;width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%;translate:none!important}
[data-bq-act^="drum"] b{transform-origin:50% 100%;animation:bqHop .5s .35s 3 cubic-bezier(.3,.7,.4,1) both}[data-bq-act="drumHide"] b{animation:bqHop .5s .35s 2 cubic-bezier(.3,.7,.4,1),bqHide .35s 1.6s ease-in both}
[data-bq-act] .road{position:absolute;width:160cqw;height:160cqw;left:-57.6cqw;top:calc(100cqh - 156cqw);background:url(images/story-bg/bq_field_gate.webp) 0 0/100% 100%}
[data-bq-act^="peek"] b{animation:bqPeekTwo 1.8s var(--wait) both}[data-bq-act="peekFar"] b{filter:brightness(.16);animation:bqPeek 1.7s .8s infinite both}
[data-bq-act] .foot{position:absolute;left:4%;bottom:7%;width:min(62%,330px);height:auto;aspect-ratio:200/126}[data-bq-act] .foot[data-wide]{left:12px;bottom:14%;width:calc((100cqw - var(--bq-sw,28rem))/2 - 10px)}[data-bq-act] .foot>g{animation:bqFoot .3s calc(.2s + var(--i)*.2s) both}
[data-bq-stand] .mon[data-hop]{animation:bqHop .5s calc(${BEAT_QUEST_HOP_AT}ms + var(--hop)*${BEAT_QUEST_HOP_STEP}ms) cubic-bezier(.3,.7,.4,1) both}
[data-bq-stand] .mon[data-dash]{animation:bqDash .42s .1s cubic-bezier(.2,.9,.3,1.15) both}[data-bq-stand] .mon[data-back]{animation:bqBack 2s ease-in-out both}
@keyframes bqHop{0%,100%{transform:none}14%{transform:scale(1.07,.9)}46%{transform:translateY(-17%) scale(.96,1.05)}80%{transform:scale(1.07,.92)}}
@keyframes bqPeek{0%,100%{transform:translateY(104%)}22%,62%{transform:translateY(30%)}30%{transform:translateY(38%)}}
@keyframes bqHide{to{transform:translateY(52%)}}
@keyframes bqPeekTwo{0%,58%,70%{transform:translateY(104%)}15%,42%{transform:translateY(30%)}20%{transform:translateY(38%)}86%,100%{transform:translateY(30%)}92%{transform:translateY(38%)}}@keyframes bqFoot{from{opacity:0;transform:translateY(-5px)}}@keyframes bqDash{from{opacity:0;transform:translateX(80%) rotate(5deg)}}
@keyframes bqBack{0%,100%{transform:none}35%,58%{transform:translateX(26%)}}
@media(prefers-reduced-motion:reduce){[data-bq-act] b,[data-bq-act] .foot>g,[data-bq-stand] .mon[data-hop],[data-bq-stand] .mon[data-dash],[data-bq-stand] .mon[data-back]{animation:none!important}[data-bq-act^="peek"] b{transform:translateY(34%)}[data-bq-act="drumHide"] b{transform:translateY(52%)}}
`;
