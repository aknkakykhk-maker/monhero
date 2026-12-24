// ビートクエストの山場の敵の「見せ方」(社長 r1223-371・372「絵はそのまま、見せ方で強く」)。戦いの画面 39-beat-quest-battle.jsx の戦場から呼ぶ。見た目だけで、計算・保存には触れない。
// 絵は1枚に焼いてある(逆光・ふちの光・ひび。作り直しは docs/progress/beat-quest-foe-look-2026-12-22/boss/)。画面で動かすのは transform と opacity だけ。filter は使わない(毎コマ描き直しになる)。
// 演奏の画面では .bqp-field ごと外れるので、ここの絵と動きも一緒に無くなる。
// s: 一辺(戦場の高さに対する%)・x: 中心(戦場の幅に対する%)・foot: 足もとの高さ。sS・xS は低い画面、sW・xW は横画面。kind: 気配の種類
const BEAT_QUEST_FOE_STAGE = Object.freeze({
  BqStory1: Object.freeze({ no: 1, s: 80, x: 57, foot: 84, sS: 87, xS: 71, sW: 89, xW: 76, kind: 'crumb' }),
  BqStory10: Object.freeze({ no: 10, s: 77, x: 55, foot: 84, sS: 82, xS: 73, sW: 82, xW: 76, kind: 'rock' }),
});
const beatQuestFoeStageOf = (foe) => {
  const key = foe && foe.look, z = key && Object.prototype.hasOwnProperty.call(BEAT_QUEST_FOE_STAGE, key) ? BEAT_QUEST_FOE_STAGE[key] : null;
  const art = z && typeof BEAT_QUEST_STORY_BOSS_ART === 'object' && BEAT_QUEST_STORY_BOSS_ART ? BEAT_QUEST_STORY_BOSS_ART[z.no] : null;
  return art ? { ...z, art } : null;
};
const BeatQuestNoteBit = ({ d, className, style }) => <svg className={className} style={style} viewBox="0 0 40 40" aria-hidden="true"><path d={d} fill="#f2ae38" stroke="#4a260c" strokeWidth="3" strokeLinejoin="round" /></svg>;
const BEAT_QUEST_NOTE_BITS = Object.freeze(['M6 24C4 12 18 6 30 10L25 16L31 21L24 25L27 31C18 35 8 33 6 24Z', 'M8 30L16 6L24 8L20 18L26 22L18 34Z', 'M8 14L22 8L33 18L24 22L20 32L10 26Z']);
const BeatQuestFoeStage = ({ foe, stage, down }) => {
  const [bad, setBad] = React.useState(false);
  const r = foe.hp / Math.max(1, foe.hpMax), mood = down ? 'down' : r <= .25 ? 'rage weak' : r <= .5 ? 'rage' : '';
  const v = { '--s': stage.s, '--x': stage.x, '--ft': stage.foot, '--sS': stage.sS, '--xS': stage.xS, '--sW': stage.sW, '--xW': stage.xW };
  return (<>
    <i className="bqfl-sun" aria-hidden="true" />
    <div className={`bqp-foe-art bqfl ${stage.kind} ${mood}`} data-beat-quest-foe-stage={stage.no} style={v}>
      <img className="shade" src={stage.art.shade} alt="" draggable={false} />
      {stage.kind === 'crumb' ? <><BeatQuestNoteBit className="bit g1" d={BEAT_QUEST_NOTE_BITS[0]} /><BeatQuestNoteBit className="bit g2" d={BEAT_QUEST_NOTE_BITS[1]} /><BeatQuestNoteBit className="bit g3" d={BEAT_QUEST_NOTE_BITS[2]} /></> : null}
      <div className="body">
        <img className={`art${down ? ' down' : ''}`} src={bad ? beatQuestMonImg(foe.look) : stage.art.body} onError={() => setBad(true)} alt="" draggable={false} />
        {!down && !bad ? <><img className="glow" src={stage.art.glow} alt="" draggable={false} />{stage.art.rage ? <img className="ragecrack" src={stage.art.rage} alt="" draggable={false} /> : null}</> : null}
        {!down && stage.kind === 'crumb' ? <><BeatQuestNoteBit className="bit f1" d={BEAT_QUEST_NOTE_BITS[2]} /><BeatQuestNoteBit className="bit f2" d={BEAT_QUEST_NOTE_BITS[0]} /></> : null}
      </div>
      {!down ? <><i className="dust d1" /><i className="dust d2" /><i className="dust d3" /></> : null}
    </div>
  </>);
};
const BEAT_QUEST_FOE_STAGE_CSS = `
.bqfl-sun{position:absolute;inset:0;pointer-events:none;background:radial-gradient(46% 40% at 57% 34%,#fff1b87a,#ffd98a30 55%,transparent 78%),linear-gradient(#2b1a3a70,#2b1a3a24 34%,transparent 52%),radial-gradient(90% 80% at 56% 46%,transparent 52%,#160c1c8c)}
.bqp-foe-art.bqfl{--z:min(calc(var(--s)*1cqh),97cqw);width:var(--z);height:var(--z);right:auto;left:calc(var(--x)*1cqw - var(--z)/2);top:calc(var(--ft)*1cqh - var(--z)*.957);transform-origin:50% 96%;pointer-events:none}
.bqp-foe-art.bqfl img{filter:none;animation:none}
.bqp-field.foeturn .bqp-foe-art.bqfl{transform:scale(1.06)}
.bqp-foe-art.bqfl::before{left:8%;right:8%;bottom:-1.5%;height:12%;background:radial-gradient(50% 50%,#0f0806d9,#0f08067a 56%,transparent)}
.bqfl .body{position:absolute;inset:0;transform-origin:50% 96%;animation:bqflBreath 3.6s ease-in-out infinite;will-change:transform}
.bqp-foe-art.bqfl img.shade{top:93%;height:44%!important;object-fit:fill;opacity:.5;transform:skewX(-9deg);transform-origin:50% 0}
.bqfl img.glow{animation:bqflGlow 3.6s ease-in-out infinite!important}
.bqfl.rock img.glow{animation:bqflDrum 2.8s ease-out infinite!important}
.bqfl img.ragecrack{opacity:0;transition:opacity .8s}
.bqfl.rage img.ragecrack{opacity:1}
.bqfl.rage .body{animation-duration:1.9s}
.bqfl.rage.weak .body{animation:bqflSway 2.6s ease-in-out infinite}
.bqfl .bit{position:absolute;width:6%;height:6%;overflow:visible}
.bqfl .g1{left:20%;top:93%;transform:rotate(-14deg)}.bqfl .g2{left:73%;top:96%;width:5%;transform:rotate(38deg)}.bqfl .g3{left:62%;top:101%;width:4.4%;transform:rotate(80deg)}
.bqfl .f1,.bqfl .f2{width:3.6%;height:3.6%;left:46%;top:50%;opacity:0;animation:bqflCrumb 3.6s 0s ease-in infinite}.bqfl .f2{left:42%;animation-delay:.5s;width:2.8%}
.bqfl .dust{position:absolute;left:var(--dx);top:88%;width:38%;height:15%;border-radius:50%;background:radial-gradient(50% 50%,#ead9b5c4,#d9c39a66 48%,transparent);opacity:.5}
.bqfl .d1{--dx:2%;--go:-16%}.bqfl .d2{--dx:60%;--go:16%}.bqfl .d3{--dx:31%;--go:0%}
.bqfl.rock .dust{animation:bqflDust 2.8s ease-out infinite}
.bqfl.crumb .dust{animation:bqflDust 3.6s ease-out infinite}
@keyframes bqflBreath{50%{transform:scale(1.014,1.03)}}
@keyframes bqflSway{0%,100%{transform:rotate(-1.6deg)}30%{transform:rotate(1.1deg) scale(1.01,.985)}62%{transform:rotate(1.8deg)}80%{transform:rotate(-.4deg) scale(1.008,.99)}}
@keyframes bqflGlow{0%,100%{opacity:.72}50%{opacity:1}}
@keyframes bqflDrum{0%{opacity:.62}5%{opacity:1}28%{opacity:.68}38%{opacity:.95}44%{opacity:.8}50%{opacity:1}84%,100%{opacity:.62}}
@keyframes bqflCrumb{0%{opacity:0;transform:none}6%{opacity:1}40%{opacity:1;transform:translate(60%,1080%) rotate(220deg)}46%,100%{opacity:0;transform:translate(70%,1150%) rotate(230deg)}}
@keyframes bqflDust{0%{opacity:.2;transform:scale(.72,.6)}12%{opacity:.85}60%,100%{opacity:.12;transform:translate(var(--go),-22%) scale(1.24,1.1)}}
.bqp-main:not(.bqp-wide) .bqp-sub{flex-flow:row wrap;align-items:center;max-width:36cqw}
@container bqcamp (max-height:655px){.bqp-main:not(.bqp-wide) .bqp-sub{max-width:none;flex-flow:column;align-items:flex-start}.bqp-foe-art.bqfl{--z:calc(var(--sS)*1cqh);left:calc(var(--xS)*1cqw - var(--z)/2);top:calc(99cqh - var(--z)*.957)}}
.bqp-wide .bqp-foe-art.bqfl{--z:calc(var(--sW)*1cqh);width:var(--z);height:var(--z);right:auto;left:calc(var(--xW)*1cqw - var(--z)/2);top:calc(98cqh - var(--z)*.957)}
.bqv-camp .bqp-wide .bqp-sub>.steps+.tag,.bqv-camp .bqp-wide .bqp-sub>.tag:first-of-type{position:static} /* 横は、苦手の札をダメージの数字に重ねない */
@media(prefers-reduced-motion:reduce){.bqfl .body,.bqfl .dust,.bqfl .bit{animation:none!important}}
`;
