// 第3章の山場。演奏に入る時は戦場ごと外れる。既存の絵に、狙う場所と次の手の目印を重ねる。
const BEAT_QUEST_ISLAND_STAGE = new Map();
const beatQuestIslandRace = (no) => no === 24 || no === 29;
const beatQuestIslandGoal = (no) => no === 30 ? '大波を鎮めた' : beatQuestIslandRace(no) ? '競走に勝利' : '';
// 水の効果の左上の波。技の面でも同じ1コマを使う。読めない場合も手前の鈴だけを対象にする。
const beatQuestIslandPrepareWave = (stage) => {
  if (typeof Image !== 'function' || typeof document === 'undefined') return;
  const sheet = new Image();
  sheet.onload = () => {
    try {
      const cv = document.createElement('canvas');
      cv.width = 210; cv.height = 247;
      cv.getContext('2d').drawImage(sheet, 0, 0, 210, 247, 0, 0, 210, 247);
      cv.toBlob((blob) => { if (blob) stage.art.body = URL.createObjectURL(blob); });
    } catch (_) { /* 鈴のまま */ }
  };
  sheet.src = BEAT_QUEST_ISLAND_ART.wave;
};
const beatQuestIslandStage = (foe) => {
  const no = foe.island.no;
  if (!BEAT_QUEST_ISLAND_STAGE.has(no)) {
    const body = no === 30 ? BEAT_QUEST_ISLAND_ART.bell : beatQuestMonImg(foe.look || foe.sp);
    if (!body) return null;
    const s = [72, 75, 70, 69, 75, 75, 75, 74, 75, 69][no - 21];
    const wave = no === 30;
    const stage = { no, art: { body }, s, foot: 86, x: wave ? 49 : 59, sS: s + 5, xS: wave ? 58 : 69, sW: s + 7, xW: wave ? 60 : 73 };
    BEAT_QUEST_ISLAND_STAGE.set(no, stage);
    if (wave) beatQuestIslandPrepareWave(stage);
  }
  return BEAT_QUEST_ISLAND_STAGE.get(no);
};
// 第24話の足跡と第30話の音符は同じ並び。手番ごとに増やしたり演奏から戻るたびに鳴らしたりしない。
const beatQuestIslandPulses = (round) => 2 * (1 + (round - 1) % 4);
const BeatQuestIslandSong = ({ no, round, won = false }) => {
  const wave = no === 30, n = beatQuestIslandPulses(round);
  return <span className="bqis-score" data-island-score={won ? 8 : n} aria-hidden="true">
    {Array.from({ length: 8 }, (_, i) =>
      <i key={i} data-lit={i < n || won || undefined} data-pulse={(won ? i >= n : i === n - 1 || i === n - 2) || undefined} style={{ '--step': won ? i - n : i % 2 }}>
        <img alt="" src={wave ? BEAT_QUEST_ISLAND_ART.notes : 'images/card-tactics/l/paw.webp'} draggable={false}/>
      </i>)}
  </span>;
};
const BeatQuestIslandSign = ({ b, down }) => {
  const p = b.foe.island, no = p.no, r = b.round;
  if (down) return null;
  const badge = (name, img) => <i aria-hidden="true" className={'bqis-badge ' + name}><img alt="" src={img} draggable={false}/></i>;
  switch (no) {
    case 21: return p.sand !== r ? badge('wall', 'images/card-tactics/l/land.webp') : null;
    case 22: return badge(r % 2 ? 'note shut' : 'note', BEAT_QUEST_ISLAND_ART.notes);
    case 23: return r % 3 ? badge('feather', 'images/beat-quest-armor/inst-feather-N.webp') : null;
    case 25: return r % 3 ? badge('leaf', BEAT_QUEST_ISLAND_ART.herb) : null;
    case 26: return r % 3 !== 2 ? badge('shell', 'images/beat-quest-materials/bq_mat_rock.webp') : null;
    case 27: return r % 3 === 2 || p.tag === r ? badge(p.tag === r + 1 || p.tag === r ? 'tag pinned' : 'tag', 'images/beat-quest-materials/bq_item_ticket.webp') : null;
    case 28: return <i className="bqis-strings" aria-hidden="true" data-loose={p.loose || undefined}>{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ '--thread': i }}/>)}</i>;
    case 29: return badge('parcel', BEAT_QUEST_ISLAND_ART.chest);
    default: return null;
  }
};
const BeatQuestIslandField = ({ b, stage, down }) => {
  const no = stage.no, wave = no === 30, race = beatQuestIslandRace(no), r = b.round;
  const v = { '--s': stage.s, '--x': stage.x, '--ft': stage.foot, '--sS': stage.sS, '--xS': stage.xS, '--sW': stage.sW, '--xW': stage.xW };
  const sank = no === 29 && b.foe.hp * 2 <= b.foe.hpMax;
  const open = (no === 23 && r % 3 === 0) || (no === 24 && r % 4 === 0) || (no === 26 && r % 3 === 2);
  const path = wave ? (r % 4 === 3 ? 'crest' : r % 4 === 0 ? 'calm' : '') : sank ? 'sank' : open ? 'open' : '';
  return <>
    <i className="bqfl-sun" aria-hidden="true"/>
    {wave && <img className="bqis-far" alt="チェレ" src={BEAT_QUEST_ISLAND_ART.chere} draggable={false}/>}
    <div className={'bqp-foe-art bqfl bqis-stage island' + no + ' ' + path} data-beat-quest-foe-stage={no} style={v}>
      <div className={'body' + (down && race ? ' finish' : '')}>
        {wave ? <i aria-label="八音の大波" role="img" className={'bqis-wave' + (down ? ' clear' : '')} style={{ backgroundImage: 'url("' + BEAT_QUEST_ISLAND_ART.wave + '")' }}/>
          : <img className={'art' + (down && !race ? ' down' : '')} src={stage.art.body} alt="" draggable={false}/>}
      </div>
      <BeatQuestIslandSign b={b} down={down}/>
    </div>
    {(no === 24 || wave) && <BeatQuestIslandSong key={r} no={no} round={r} won={down}/>}
  </>;
};
const BEAT_QUEST_ISLAND_STAGE_CSS = `
.bqis-stage,.bqis-far,.bqis-badge,.bqis-strings,.bqis-score{pointer-events:none;user-select:none}
.bqis-far{position:absolute;right:0;bottom:32%;width:45%;height:51%;object-fit:contain;object-position:right bottom}
.bqis-stage .bqis-wave{position:absolute;bottom:0;left:7.5%;width:85%;height:100%;background:0 0/365.714% 274.494% no-repeat;transform-origin:50% 98%;transition:transform .45s}
.bqis-stage .bqis-wave.clear{transform:scaleY(.24);opacity:.35}
.bqis-stage.crest .bqis-wave:not(.clear){transform:scale(1.13,1.11)}
.bqis-stage.calm .bqis-wave:not(.clear){transform:scale(1,.69)}
.bqis-stage .bqis-badge{position:absolute;left:19%;bottom:2%;width:23%;height:23%;transform:rotate(-10deg)}
.bqis-stage .bqis-badge.note{left:33%;bottom:8%;transition:transform .3s}
.bqis-stage .bqis-badge.shut{transform:translateY(-60%) scale(.67) rotate(18deg)}
.bqis-stage .bqis-badge.feather{left:72%;bottom:34%}
.bqis-stage .bqis-badge.leaf{left:60%;bottom:9%;transform-origin:0 0}
.bqis-stage .bqis-badge.tag{left:65%;bottom:7%;transform:rotate(20deg)}
.bqis-stage .bqis-badge.pinned{transform:rotate(-18deg);border-bottom:4px solid #ffe276}
.bqis-stage .bqis-badge.parcel{left:67%;bottom:67%;width:27%;height:27%;transform:none}
.bqis-stage .bqis-strings{position:absolute;left:20%;top:22%;width:59%;height:52%;transform:rotate(-10deg);transform-origin:left center;transition:transform .3s}
.bqis-stage .bqis-strings i{position:absolute;left:0;top:calc(8% + var(--thread)*19%);background:#221422;height:4px;border-block:1px solid #cea0db;width:100%;transform:rotate(calc((var(--thread) - 2)*7deg));transform-origin:right center}
.bqis-stage .bqis-strings[data-loose]{transform:translateY(20%) rotate(13deg)}
.bqis-strings[data-loose] i{background:none;height:13%;border:0;border-bottom:2px solid #332339;border-radius:50%}
.bqis-stage .body{transition:transform .38s,opacity .4s;transform-origin:50% 96%}
.bqis-stage.sank .body{transform:translateY(9%)}
.bqis-stage .body.finish{transform:translate(13%,-6%) scale(.88)}
.bqis-score{box-sizing:border-box;display:flex;position:absolute;z-index:2;width:min(56cqw,214px);right:max(7px,4cqw);bottom:6px;gap:1.5%;padding:3px 4px;border:2px solid #e8c481;background:#2e1e19ec;border-radius:100px;box-shadow:0 2px 3px #150b095e}
.bqis-score i{display:block;position:relative;flex:1 1 0;aspect-ratio:1;border-radius:50%;overflow:hidden;background:#655149;box-shadow:inset 0 1px 2px #110900bb}
.bqis-score i:nth-child(2n):not(:last-child){margin-right:2%}
.bqis-score i:not([data-lit]) img{opacity:.14}
.bqis-score i[data-lit]{background:#ffe798;box-shadow:0 0 5px #ffa329}
.bqis-score i img{display:block;width:100%;height:100%;position:absolute;inset:0;object-fit:contain}
.bqis-stage.island30 + .bqis-score i[data-lit]{background:#bff4ff;box-shadow:0 0 6px #80f0ff}
@media(prefers-reduced-motion:no-preference){
 .bqfl.bqis-stage.island21 .body,.bqfl.bqis-stage.island29:not(.sank) .body:not(.finish){animation:bqisSide 3.6s ease-in-out infinite}
 .bqfl.bqis-stage.island23:not(.open) .body,.bqfl.bqis-stage.island25 .body,.bqfl.bqis-stage.island24:not(.open) .body:not(.finish){animation:bqisRise 2s ease-in-out infinite}
 .bqfl.bqis-stage.island30 .body{animation:bqisSurf 2.5s ease-in-out infinite}
 .bqfl.bqis-stage.sank .body,.bqfl.bqis-stage .body.finish,.bqfl.bqis-stage.open .body{animation:none}
 .bqis-badge.feather,.bqis-badge.leaf,.bqis-badge.tag:not(.pinned){animation:bqisSwing 1.7s ease-in-out infinite}
 .bqis-score [data-pulse]{animation:bqisPulse .35s ease-out calc(.18s * var(--step)) both}
}
@keyframes bqisSwing{0%,to{transform:rotate(-12deg)}50%{transform:translate(20%,-15%) rotate(28deg)}}
@keyframes bqisSide{0%,to{transform:translateX(0)}35%,50%{transform:translateX(-5%)}65%,85%{transform:translateX(3%)}}
@keyframes bqisRise{0%,to{transform:translateY(0)}50%{transform:translateY(-6%)}}
@keyframes bqisSurf{0%,to{transform:scale(1,.91)}50%{transform:translateX(-3%) scale(.98,1.02)}}
@keyframes bqisPulse{0%{opacity:.15;transform:scale(.78)}50%{transform:translateY(-23%) scale(1.19)}to{opacity:1;transform:none}}
`;
