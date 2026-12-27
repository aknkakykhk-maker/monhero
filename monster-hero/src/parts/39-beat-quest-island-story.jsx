// 台詞の顔を替えず、指し示した相手だけを戦場と同じ原画から呼ぶ。第30話の会話ではチェレ自身を出す。
const BEAT_QUEST_ISLAND_CAST = Object.freeze(Object.fromEntries(Array.from({ length: 10 }, (_, i) => {
  const no = i + 21;
  return ['island' + no, { src: () => {
    const f = BEAT_QUEST_STORY_FOES[no];
    return beatQuestMonImg(f.look || f.sp);
  } }];
})));
// 第24話の歌と岬の返事は同じ間。閉じる・飛ばす・回想へ移る時に音を残さない。
const BeatQuestIslandChime = ({ from = 0, to = 8 }) => {
  React.useEffect(() => {
    const timers = [];
    for (let i = from; i < to; i++) timers.push(setTimeout(() => beatQuestIslandRing(i), (i - from) * 220));
    return () => timers.forEach(clearTimeout);
  }, [from, to]);
  return null;
};
const BeatQuestIslandCue = ({ cue, wide, band, live }) => {
  const A = BEAT_QUEST_ISLAND_ART;
  const img = (k) => <img src={A[k]} alt="" draggable={false} data-bqi-prop={k}/>;
  const wrapped = cue === 'closed' || cue === 'open' || cue === 'ribbon';
  return <div data-bq-island-fx={cue} data-wide={wide ? '' : undefined} data-band={band ? '' : undefined} aria-hidden="true">
    <i className="bqic-prop">
      {cue === 'wave' ? <i className="bqis-wave" style={{ backgroundImage:'url("' + A.wave + '")' }}/>
        : cue === 'notes' ? <>{live ? <BeatQuestIslandChime/> : null}{Array.from({ length: 8 }, (_, i) =>
          <i key={i} style={{ '--i': i, '--pitch': [0,1,2,1,0,1,2,3][i] }}>{img('notes')}</i>)}</>
        : wrapped ? <>{img('chest')}{cue === 'ribbon' ? img('ribbon') : cue === 'open' ? <>{img('herb')}{img('shine')}</> : null}</>
        : A[cue] ? img(cue) : null}
    </i>
  </div>;
};
const BEAT_QUEST_ISLAND_STORY_CSS = `
[data-bq-island-fx]{pointer-events:none;position:absolute;z-index:3;inset:var(--mh-sa-top,0px) 0 var(--story-sheet-h,50vh);overflow:hidden}
[data-bq-island-fx] .bqic-prop{--w:clamp(56px,21vw,108px);position:absolute;left:50%;bottom:10%;width:var(--w);height:var(--w);transform:translateX(-50%)}
[data-bq-island-fx][data-wide] .bqic-prop{--w:clamp(36px,13vh,62px);bottom:4px}
[data-bq-island-fx] [data-bqi-prop]{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 3px 4px #33160880)}
[data-bq-island-fx="wave"] .bqis-wave{position:absolute;inset:0 7.5%;background:0 0/365.714% 274.494% no-repeat;transform-origin:bottom}
[data-bq-island-fx="wave"]:not([data-wide]) .bqic-prop{--w:min(170px,39vw);bottom:2%}
[data-bq-island-fx="notes"] .bqic-prop{width:calc(var(--w)*3);display:flex;gap:1%;align-items:end}
[data-bq-island-fx="notes"] .bqic-prop i{position:relative;flex:1;aspect-ratio:1;bottom:calc(var(--pitch)*14%);background:#fff3b3;border-radius:50%;box-shadow:0 0 5px #ffda51}
[data-bq-island-fx="notes"][data-wide] .bqic-prop{width:calc(var(--w)*4)}
[data-bq-island-fx] [data-bqi-prop="ribbon"]{inset:-8% 18% auto;width:64%;height:53%}
[data-bq-island-fx="open"] [data-bqi-prop="herb"]{inset:-48% 19% auto;width:62%;height:69%}
[data-bq-island-fx="open"] [data-bqi-prop="shine"]{inset:-40% 2% auto;width:33%;height:33%}
[data-bq-island-fx="shine"] .bqic-prop{bottom:24%}
[data-bq-island-fx="shine"][data-wide] .bqic-prop{bottom:4px}
@media(prefers-reduced-motion:no-preference){
 [data-bq-island-fx] .bqic-prop{animation:bqicShow .35s ease-out both}
 [data-bq-island-fx="open"] [data-bqi-prop="herb"]{animation:bqicHerb .48s ease-out both}
 [data-bqi-prop="shine"]{animation:bqicFlash 1s ease-out both}
 [data-bq-island-fx="notes"] .bqic-prop i{animation:bqicNote .4s calc(var(--i)*.22s) ease-out both}
 [data-bq-island-fx="wave"] .bqis-wave{animation:bqicWave 2s ease-in-out infinite}
 [data-bq-island-fx="closed"] [data-bqi-prop="chest"]{transform-origin:50% 96%;animation:bqicClose .42s ease-in-out both}
}
@keyframes bqicShow{from{opacity:0;transform:translate(-50%,18%)}}
@keyframes bqicHerb{from{opacity:0;transform:translateY(60%)}}
@keyframes bqicFlash{from{opacity:0;transform:rotate(-25deg) scale(.55)}44%{opacity:1;transform:rotate(12deg) scale(1.2)}}
@keyframes bqicNote{from{opacity:.2;transform:translateY(22%)}44%{transform:translateY(-35%)}}
@keyframes bqicWave{0%,to{transform:scale(1,.87)}50%{transform:translateX(-6%)}}
@keyframes bqicClose{40%{transform:scale(1.04,.94)}75%{transform:translateY(-4%)}}
`;
