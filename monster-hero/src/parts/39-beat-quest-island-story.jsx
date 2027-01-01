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
// 岬の小箱はチェレの側で開ける。台詞を読むボタンを使い、回想はいつもの送り方にする。
const beatQuestIslandNext = (cue) => cue === 'unseal' ? 'ふたを閉じる' : cue === 'closed' ? 'もう一度開ける' : '次へ';
// 同じ小道具が続く行では、出し直さない(始めの行の番号を返す)
const beatQuestIslandCueFrom = (script, step) => { let i = step; while (i > 0 && script[i - 1]?.islandFx === script[step].islandFx && !script[i].bg) i--; return i; };
// 背景にかける時間の色。その行から、次に背景が変わるまで続く
const beatQuestIslandTint = (script, step) => { for (let i = step; i >= 0; i--) { const r = script[i]; if (r?.tint) return r.tint; if (r?.bg) return ''; } return ''; };
const BeatQuestIslandCue = ({ cue, big, wide, band, live, solo }) => {
  const A = BEAT_QUEST_ISLAND_ART;
  const img = (k) => <img src={A[k]} alt="" draggable={false} data-bqi-prop={k}/>;
  const tag = cue === 'address' || cue === 'closed', open = cue === 'open' || cue === 'unseal';
  const bow = cue === 'ribbon' || cue === 'address';
  return <div data-bq-island-fx={cue} data-big={big ? '' : undefined} data-wide={wide ? '' : undefined} data-band={band ? '' : undefined} data-solo={solo ? '' : undefined} aria-hidden="true">
    <i className="bqic-prop">
      {cue === 'wave' ? <i className="bqis-wave" style={{ backgroundImage:'url("' + A.wave + '")' }}/>
        : cue === 'notes' ? <>{live ? <BeatQuestIslandChime/> : null}{Array.from({ length: 8 }, (_, i) =>
          <i key={i} style={{ '--i': i, '--pitch': [0,1,2,1,0,1,2,3][i] }}>{img('notes')}</i>)}</>
        : tag || open || bow ? <>{img('chest')}{bow && img('ribbon')}{open && <>{img('herb')}{img('shine')}</>}{tag && <b className="bqic-tag">チェレへ</b>}</>
        : A[cue] ? img(cue) : null}
    </i>
  </div>;
};
const BEAT_QUEST_ISLAND_STORY_CSS = `
[data-bq-island-fx]{pointer-events:none;position:absolute;z-index:3;inset:var(--mh-sa-top,0px) 0 var(--story-sheet-h,50vh);overflow:hidden}
[data-bq-island-fx] .bqic-prop{--w:clamp(56px,21vw,108px);position:absolute;left:50%;bottom:10%;width:var(--w);height:var(--w);transform:translateX(-50%)}
/* 1人で立つ時は足もとに重ねず、右へ置く */
[data-bq-island-fx][data-solo]:not([data-wide]) .bqic-prop{left:80%}
[data-bq-island-tint]{pointer-events:none;position:absolute;z-index:0;inset:0;mix-blend-mode:multiply;background:linear-gradient(#5b63a8,#7d78a8 60%,#6d6a9c);animation:bqicTint .6s ease-in both}
[data-event-story]:has([data-story-bg-frame="game"]) [data-bq-island-tint]{inset:calc(var(--mh-sa-top,0px) + 10px) 10px 10px;border-radius:16px}
[data-bq-island-tint="dusk"]{background:linear-gradient(#f0a878,#ffc79a 55%,#c99aa0)}
[data-bq-island-tint="lamp"]{background:radial-gradient(ellipse 85% 46% at 50% 34%,#ffe2b0,#c99c86 48%,#6a5a86 100%)}
[data-bq-stand]:is([data-bq-tint="night"],[data-bq-tint="lamp"]) img{filter:brightness(.88) saturate(.92)}
@keyframes bqicTint{from{opacity:0}}
[data-bq-island-fx][data-wide] .bqic-prop{--w:clamp(36px,13vh,62px);bottom:4px}
/* 屋根より高い金の箱(台本の行の islandBig)は、人の後ろに大きく。横では窓の上に、ふたの側だけが見える */
[data-bq-island-fx][data-big]{z-index:1}
[data-bq-island-fx][data-big]:not([data-wide]) .bqic-prop{--w:min(86vw,420px,calc(100% - 30px));left:58%;bottom:5%;height:auto;aspect-ratio:1}
[data-bq-island-fx][data-big][data-wide] .bqic-prop{--w:min(74vh,300px);bottom:calc(var(--w)*-.42)}
[data-bq-island-fx] [data-bqi-prop]{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 3px 4px #33160880)}
[data-bq-island-fx="wave"] .bqis-wave{position:absolute;inset:0 7.5%;background:0 0/365.714% 274.494% no-repeat;transform-origin:bottom}
[data-bq-island-fx="wave"]:not([data-wide]) .bqic-prop{--w:min(170px,39vw);bottom:2%}
[data-bq-island-fx="wave"][data-wide] .bqic-prop{--w:min(140px,36vh)}
[data-bq-island-fx="notes"]:not([data-wide]) .bqic-prop{left:50%;bottom:auto;top:15%}
[data-bq-island-fx="notes"] .bqic-prop{width:calc(var(--w)*3);display:flex;gap:1%;align-items:end}
[data-bq-island-fx="notes"] .bqic-prop i{position:relative;flex:1;aspect-ratio:1;bottom:calc(var(--pitch)*14%);background:#fff3b3;border-radius:50%;box-shadow:0 0 5px #ffda51}
[data-bq-island-fx="notes"][data-wide] .bqic-prop{width:calc(var(--w)*4)}
[data-bq-island-fx] .bqic-tag{position:absolute;left:50%;top:54%;transform:translateX(-50%) rotate(-4deg);padding:1px 5px;border:2px solid #976128;border-radius:4px;background:#fff1c9;color:#49200f;box-shadow:0 2px 4px #27190380;white-space:nowrap;font:900 14px/1.3 "Hiragino Maru Gothic ProN",sans-serif;text-shadow:none}
[data-bq-island-fx]:is([data-bq-island-fx="address"],[data-bq-island-fx="closed"]) .bqic-prop{--w:clamp(76px,22vh,104px)}
[data-bq-island-fx] [data-bqi-prop="ribbon"]{inset:-8% 18% auto;width:64%;height:53%}
:is([data-bq-island-fx="open"],[data-bq-island-fx="unseal"]) [data-bqi-prop="herb"]{inset:-48% 19% auto;width:62%;height:69%}
:is([data-bq-island-fx="open"],[data-bq-island-fx="unseal"]) [data-bqi-prop="shine"]{inset:-40% 2% auto;width:33%;height:33%}
[data-bq-island-fx="shine"] .bqic-prop{bottom:24%}
[data-bq-island-fx="shine"][data-wide] .bqic-prop{bottom:4px}
@media(prefers-reduced-motion:no-preference){
 [data-bq-island-fx] .bqic-prop{animation:bqicShow .35s ease-out both}
 :is([data-bq-island-fx="open"],[data-bq-island-fx="unseal"]) [data-bqi-prop="herb"]{animation:bqicHerb .48s ease-out both}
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
