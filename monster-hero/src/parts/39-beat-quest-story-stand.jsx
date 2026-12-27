// ビートクエストのお話で、人物を場面に立たせる層と、横へ流れる切り替え(社長 r1223-255 の仕上げ)。60-app.jsx のお話の画面から1行で呼ぶ。見た目だけ。
//   台本の行の stand:['mua','npc_king'] … その行から、場面(bg)が替わるか次の stand まで立つ([] で居なくなる)。話している人が明るく、ほかは少し沈む
//   台本の行の cut:'slide' … その行に入る時、幕が横へ流れて場面が替わる
// 絵は今ある物だけ。みゅあは全身(表情つき)、王様は胸から上(下の窓で胸元が隠れるように下へ寄せる)
const BEAT_QUEST_STAND_ART = Object.freeze({
  npc_king: Object.freeze({ side: 'r', src: () => (assistantById('npc_king') || {}).image || '' }),
  mua: Object.freeze({ side: 'l', src: (e) => assistantFullBodyImageOf('mua', e) }),
  kiki: { src: (e) => assistantFullBodyImageOf('kiki', e) },
  atsu: { src: (e) => assistantFullBodyImageOf('atsu', e) },
  sorashido: { src: (e) => assistantFullBodyImageOf('sorashido', e) },
  npc_inn: { src: () => assistantById('npc_inn').image },
  npc_net: { src: () => assistantById('npc_net').image },
  npc_minion: { src: () => 'images/monsters/bq-blackband-member.png' },
  npc_mia: { src: () => 'images/monster-body-s/Mia.webp' },
  port_keeper: { src: () => BEAT_QUEST_STORY_ART[12] },
  port_hauler: { src: () => BEAT_QUEST_STORY_ART[13] },
  port_flower: { src: () => BEAT_QUEST_STORY_ART[14] },
  port_sleeper: { src: () => BEAT_QUEST_STORY_ART[16] },
  port_harp: { src: () => 'images/monsters/bq-tsukumo-harp.png' },
  port_gate: { src: () => BEAT_QUEST_STORY_ART[18] },
  port_whale: { src: () => BEAT_QUEST_STORY_ART[20] },
  port_shadow: { src: () => BEAT_QUEST_STORY_ART[20] },
  port_knot: { src: () => BEAT_QUEST_STORY_ART[20] },
});
//   台本の行の roll:[[助手の id, 役], …] … ゲーム画面の枠の中に、絵・名前・役が1人ずつ順に映る(押せば待たずに次の行へ)
const BeatQuestCastRoll = ({ roll, wide }) => <div data-bq-roll data-wide={wide ? '' : undefined}>{roll.map(([id, role], i) => { const w = assistantById(id); return w ? <div key={id} style={{ '--i': i }}><AssistantFace who={w} size={56} accent={w.accent} expression="happy" /><p><b>{w.name}</b><small>{role}</small></p></div> : null; })}</div>;
// 島の相手(39-beat-quest-island-story.jsx)も同じ立ち方で引く
const beatQuestStandArt = (id) => (Object.prototype.hasOwnProperty.call(BEAT_QUEST_STAND_ART, id) ? BEAT_QUEST_STAND_ART[id] : typeof BEAT_QUEST_ISLAND_CAST === 'object' && Object.prototype.hasOwnProperty.call(BEAT_QUEST_ISLAND_CAST, id) ? BEAT_QUEST_ISLAND_CAST[id] : null);
const beatQuestStandAt = (script, step) => {
  let ids = []; if (!Array.isArray(script)) return ids;
  for (let i = 0; i <= step; i++) { const l = script[i]; if (!l) continue; if (typeof l.bg === 'string') ids = []; if (Array.isArray(l.stand)) ids = l.stand; }
  return ids.filter((id) => Object.prototype.hasOwnProperty.call(BEAT_QUEST_STAND_ART, id));
};
// 港の合図。灯台で見た白い手袋が、最後のひれの合図と同じ間で大きく2度動いて休む。
const BeatQuestPortCue = ({ cue, wide, distant, loan, reply }) => (
  <div data-bq-port-cue={cue} data-wide={wide ? '' : undefined} data-distant={distant ? '' : undefined} data-loan={loan ? '' : undefined} data-reply={reply ? '' : undefined} aria-hidden="true">
    {cue === 'glove' ? <svg viewBox="0 0 64 72" width="64" height="72" fill="#fffef4" stroke="#565686" strokeWidth="2.6" strokeLinejoin="round">
      <path d="M19 57C17 46 5 39 5 31C6 26 11 26 16 31L20 35L13 14C11 6 19 4 22 12L27 25L25 8C24 1 33 1 34 8L36 24L39 11C41 4 49 7 48 14L45 29L50 20C54 14 61 18 58 25C55 34 50 49 43 57Z"/>
      <rect x="16" y="55" width="31" height="12" rx="5"/>
    </svg> : null}
    {cue === 'bow' ? <svg viewBox="0 0 214 48" width="214" height="48" strokeLinecap="round" strokeLinejoin="round">
      <path d="M28 36L202 20" fill="none" stroke="#493624" strokeWidth="6"/>
      <path d="M28 36L202 20" fill="none" stroke="#fff3ce" strokeWidth="3"/>
      <path d="M11 25Q117 18 203 5L205 20L199 21L195 13Q106 25 11 31Z" fill="#b16838" stroke="#412430" strokeWidth="2"/>
      <path d="M18 26L46 24L45 36L20 39Z" fill="#231e38" stroke="#d3a358" strokeWidth="2"/>
      <circle cx="30" cy="32" r="2.5" fill="#ffe099"/>
    </svg> : null}
  </div>
);
const BeatQuestStoryStand = ({ script, step, port = false, island = false }) => {
  const wide = useBeatQuestWideView(); // 横画面(縦横ボタンで回した横も)
  const line = script[step] || {}, cue = port && line.portFx, isle = island && line.islandFx, foe = island && line.islandArt ? 'island' + line.islandArt : line.portArt;
  const ids = port && (line.weaponArt || line.memory || line.bandBig) ? [] : beatQuestStandAt(script, step);
  // 第19話。立ち絵を引き継ぐ間は糸も残す。勝利後は最初の地の文の間に足、弓の順で外す。
  let threads = null;
  if (port && ids.includes('npc_minion')) {
    for (let i = step; i >= 0; i--) {
      const row = script[i];
      if (row?.portFx === 'binding' || (i === step && row?.portFx === 'loosen')) threads = row.portFx;
      if (threads || row?.stand || row?.bg) break;
    }
  }
  // portArt はその行で指をさす相手。戦う時の原画を見せ、台詞と顔は話している人のままにする。
  if (port && ids.length === 1 && beatQuestStandArt(foe)) ids.push(foe);
  const mood = (id) => {
    for (let i = step; i >= 0; i--) {
      if (script[i]?.who === id) return script[i].e || 'normal';
      if (port && script[i]?.bg) break;
    }
    return 'normal';
  };
  const roll = Array.isArray(line.roll) ? line.roll : null; if (!ids.length && !line.cut && !roll && !cue && !isle) return null;
  return (<>
    <style>{BEAT_QUEST_STAND_CSS}</style>
    {port ? <style>{BEAT_QUEST_PORT_CSS}</style> : null}
    {island ? <style>{BEAT_QUEST_ISLAND_STORY_CSS}</style> : null}
    {ids.length ? <div data-bq-stand={ids.length} data-bq-port={port ? '' : undefined} data-wide={wide ? '' : undefined} aria-hidden="true">{ids.map((id, i) => {
      const a = beatQuestStandArt(id), now = line.who === id;
      const side = port ? (i === 1 || (ids.length === 1 && id === 'npc_mia') ? 'r' : 'l') : a.side;
      return <span key={id} data-cast={port ? id : undefined} className={`${side}${now ? ' now' : line.who && id !== foe ? ' off' : ''}`}>
        <img src={a.src(mood(id))} alt="" draggable={false} />
        {id === 'npc_minion' && threads && typeof BeatQuestPortThreads === 'function' ? <svg key={threads} data-bq-port-cue={threads} viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet"><BeatQuestPortThreads /></svg> : null}
        {id === 'port_knot' && typeof BeatQuestPortKnot === 'function' ? <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet"><circle cx="743" cy="724" r="112" fill="#ffb4d544" /><BeatQuestPortKnot /></svg> : null}
      </span>;
    })}</div> : null}
    {cue && !threads ? <BeatQuestPortCue key={cue === 'night' ? 'night' : step} cue={cue} wide={wide}
      distant={cue === 'glove' && script.some((row) => row.bg === 'bq2_fog_bridge')}
      loan={cue === 'glove' && line.band} reply={cue === 'glove' && script[step - 1]?.portFx === 'glove'} /> : null}
    {isle ? <BeatQuestIslandCue key={step} cue={isle} wide={wide} band={line.band} live /> : null}
    {roll ? <BeatQuestCastRoll roll={roll} wide={wide} /> : null}
    {line.cut === 'slide' ? <i key={`cut${step}`} data-bq-cut aria-hidden="true" /> : null}
  </>);
};
// 地図の札の「回想を読む」: 第0章を持つ話(1・6・9話)を終えた後だけ出す。読むだけで、進み具合には触れない
const BeatQuestMapPrologue = ({ p, no }) => { const id = `bq_ch1_ep${no}_prologue`; return p && p.cleared.includes(no) && beatQuestPrologueNo(id) ? <PlateButton thin data-beat-quest-map-prologue onClick={() => beatQuestPlayStory(id, null)}>回想を読む</PlateButton> : null; };
const BEAT_QUEST_STAND_CSS = `
[data-bq-stand]{position:absolute;z-index:2;left:0;right:0;top:calc(var(--mh-sa-top,0px) + 92px);bottom:calc(var(--story-sheet-h,50vh) - 3px);overflow:hidden;pointer-events:none}
[data-bq-stand] span{position:absolute;bottom:0;transition:filter .25s,transform .25s;transform-origin:50% 100%;animation:bqStandIn .4s ease-out both}
[data-bq-stand] span img{display:block;width:100%;height:auto;filter:drop-shadow(0 3px 10px #2a140a80)}
[data-bq-stand] .r{right:-5%;width:min(74%,calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .62))}
[data-bq-stand="1"] .r{right:0;left:0;margin:0 auto}
[data-bq-stand] .l{left:-1%;width:min(50%,calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .44));bottom:-11%;z-index:1}
[data-bq-stand] .off{filter:brightness(.72)}[data-bq-stand] .now{transform:scale(1.025)}
[data-event-story]:has([data-bq-stand],[data-bq-roll]) [data-story-banner]:not([data-story-banner-big]){top:calc(var(--mh-sa-top,0px) + 54px)!important}
[data-bq-cut]{position:absolute;z-index:6;inset:0 -40%;pointer-events:none;background:linear-gradient(96deg,transparent 0,#20130a 12% 88%,transparent);transform:translateX(130%);animation:bqStandCut .62s cubic-bezier(.5,.05,.4,1) both}
[data-bq-roll]{position:absolute;z-index:2;left:50%;top:calc(var(--mh-sa-top,0px) + 112px + (var(--mh-vh) - var(--story-sheet-h,50vh) - 112px)/2);transform:translate(-50%,-50%);width:min(calc(100% - 32px),372px);display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px;border:3px solid #a8853f;border-radius:12px;background:#0d1020f2;box-shadow:0 6px 0 #3a2a12,0 0 0 3px #1c140a}
[data-bq-roll]>div{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;padding:10px 4px 8px;border-radius:8px;background:#1d2440;animation:bqRollIn .38s calc(.25s + var(--i)*1.05s) cubic-bezier(.2,.8,.3,1.2) both}
[data-bq-roll] p{margin:0;text-align:center;color:#fff}[data-bq-roll] b{display:block;font-size:16px;font-weight:900;line-height:1.3}[data-bq-roll] small{display:block;font-size:11px;font-weight:700;line-height:1.35;color:#ffd98a;word-break:keep-all}
@keyframes bqRollIn{from{opacity:0;transform:translateX(38px) scale(.9)}}
@media (max-height:640px) and (orientation:portrait){[data-bq-stand] .l{bottom:-52%}[data-bq-roll]{top:calc(var(--mh-sa-top,0px) + 100px + (var(--mh-vh) - var(--story-sheet-h,50vh) - 100px)/2);padding:5px;gap:4px}[data-bq-roll]>div{flex-direction:row;padding:6px;gap:6px}[data-bq-roll]>div>:first-child{transform:scale(.72);margin:-8px}[data-bq-roll] p{text-align:left;min-width:0}[data-bq-roll] small{font-size:10px}}
[data-bq-roll][data-wide]{left:0;right:0;top:auto;bottom:12px;transform:none;width:auto;padding:0;border:0;background:none;box-shadow:none;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:calc(28rem + 12px);margin:0 8px}[data-bq-roll][data-wide]>div{border:2px solid #a8853f}
@keyframes bqStandIn{from{opacity:0}}
@keyframes bqStandCut{from{transform:translateX(-20%)}to{transform:translateX(130%)}}
[data-bq-stand][data-wide]{top:calc(var(--mh-sa-top,0px) + 8px);bottom:0}[data-bq-stand][data-wide] .r,[data-bq-stand="1"][data-wide] .r{left:auto;right:0;margin:0;width:max(110px,calc((var(--mh-vw,100vw) - 28rem) / 2))}[data-bq-stand][data-wide] .l{left:0;width:max(110px,calc((var(--mh-vw,100vw) - 28rem) / 2 - 10px));top:auto;bottom:0}[data-bq-stand][data-wide] .l img{max-height:96%;object-fit:contain}
@media(prefers-reduced-motion:reduce){[data-bq-stand] span,[data-bq-roll]>div{animation:none;transition:none}[data-bq-cut]{display:none}}
`;
// 桟橋の霧は枠の内側いっぱい。題字の下から地の文を置き、横ではその下に合図の場所を残す。
const BEAT_QUEST_PORT_CSS = `
[data-event-story^="bq_ch2_ep"] [data-story-speaker="issa"] [data-assistant-face] img{object-fit:cover!important;object-position:50% 0!important}
[data-event-story]:has([data-bq-port],[data-bq-port-cue="pearl"],[data-bq-port-cue][data-loan]) [data-story-banner]:not([data-story-banner-big]){top:calc(var(--mh-sa-top,0px) + 31px)!important;translate:0 50%}
/* ワトソンくんの言葉は上段。実測した吹き出しの下端から地の文と人物を並べる。 */
:is([data-event-story^="bq_ch2_ep"],[data-event-story^="bq_ch3_ep"])[data-story-has-stage]:has([data-bq-port]) [data-story-banner]:not([data-story-banner-big]){top:calc(var(--story-stage-bottom,136px) + 14px)!important;translate:0 50%}
:is([data-event-story^="bq_ch2_ep"],[data-event-story^="bq_ch3_ep"])[data-story-has-stage]:has([data-story-banner]) [data-bq-stand][data-bq-port]:not([data-wide]){top:calc(var(--story-stage-bottom,136px) + 148px)}
[data-event-story]:has([data-bq-port-cue="bow"]) [data-story-speaker="npc_minion"] [data-assistant-face] img{transform:scale(2.05);transform-origin:59% 39%}
[data-bq-port-cue="bow"]{display:grid;place-items:center;background:radial-gradient(ellipse at center,#ffeacc98,transparent 51%)}
[data-bq-stand][data-bq-port] span{width:50%;height:96%;bottom:0}
[data-bq-stand][data-bq-port] .l{left:0}
[data-bq-stand][data-bq-port] .r{right:0;left:auto;margin:0}
[data-bq-stand][data-bq-port] span img{width:100%;height:100%;object-fit:contain;object-position:50% 100%}
/* 門の向こうで最初に見えるのは天井の影。広間の床から離して、ひれの輪郭だけを見せる。 */
[data-bq-stand][data-bq-port] [data-cast="port_shadow"] img{filter:brightness(0);opacity:.5;object-position:center top;rotate:-12deg}
[data-bq-stand][data-bq-port]:not([data-wide]):has([data-cast="port_shadow"]){overflow:visible}
[data-bq-stand][data-bq-port]:not([data-wide]) [data-cast="port_shadow"]{top:-22px;bottom:auto;height:min(50vw,72%)}
[data-bq-port] [data-cast="port_knot"] svg,[data-bq-port] [data-bq-port-cue="binding"],[data-bq-port] [data-bq-port-cue="loosen"]{position:absolute;inset:0;width:100%;height:100%}
[data-bq-port-cue="loosen"] [data-port-thread]{stroke-dasharray:1.04 1.04;animation:bqPortLoosen .92s .52s ease-in-out both}
[data-bq-port-cue="loosen"] [data-port-thread="bow"]{animation-delay:1.6s}
@keyframes bqPortLoosen{0%{stroke-dashoffset:0}24%{transform:translate(-9px,-9px)}72%{opacity:1}100%{stroke-dashoffset:-1.04;transform:translate(82px,32px);opacity:0}}
@media(prefers-reduced-motion:reduce){[data-bq-port-cue="loosen"]{display:none}}
[data-bq-stand][data-bq-port][data-wide] span{width:max(0px,calc((100% - 28rem) / 2));height:94%;bottom:2%}
[data-bq-stand][data-bq-port][data-wide] .l img{max-height:100%}
[data-bq-stand][data-bq-port]:not([data-wide]){top:calc(var(--mh-sa-top,0px) + 16px)}
[data-event-story]:has([data-story-banner],[data-story-stage]) [data-bq-stand][data-bq-port]:not([data-wide]){top:calc(var(--mh-sa-top,0px) + 158px)}
[data-bq-port-cue]{pointer-events:none;position:absolute;z-index:1;inset:var(--mh-sa-top,0px) 0 var(--story-sheet-h,50vh);overflow:hidden}
[data-bq-port-cue]:is([data-bq-port-cue="fog"],[data-bq-port-cue="clear"],[data-bq-port-cue="night"],[data-bq-port-cue="lamp"],[data-bq-port-cue="beacon"],[data-bq-port-cue="breath"]){inset:calc(var(--mh-sa-top,0px) + 10px) 10px 10px;border-radius:16px}
[data-bq-port-cue="fog"]::before,[data-bq-port-cue="clear"]::before,[data-bq-port-cue="clear"]::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#f1fbffef,#d5eeff70 52%,#f1fbffef);animation:bqFogIn 1.7s ease-out both}
[data-bq-port-cue="clear"]::before{right:27%;background:linear-gradient(90deg,#f1fbff,#dfecffd9 43%,transparent);animation:bqFogOut 1.8s ease-out both}
[data-bq-port-cue="clear"]::after{left:27%;background:linear-gradient(-90deg,#f1fbff,#dfecffd9 43%,transparent);animation:bqFogOut 1.8s ease-out both;--exit:105%}
[data-bq-port-cue="glove"] svg,[data-bq-port-cue="note"]::before,[data-bq-port-cue="pearl"]::before,[data-bq-port-cue="pearl"]::after{position:absolute;bottom:27%;left:calc(50% - 28px);width:56px;height:60px;transform-origin:50% 92%;animation:bqGlove 2.4s ease-in-out both}
[data-bq-port-cue="note"]::before,[data-bq-port-cue="pearl"]::before{content:"";height:56px;border-radius:50%;box-shadow:inset 0 0 8px #acfbff,0 0 20px #55e3ff;background:#ccfbff70 url(images/beat-quest-materials/bq_mat_note.webp) center/78% no-repeat;animation:bqPearl 1.4s ease-out both}
[data-bq-port-cue="pearl"]::before{background-image:radial-gradient(ellipse at 34% 20%,white,transparent 21%);animation:bqPortPop .8s .43s ease-out both}
[data-bq-port-cue="pearl"]::after{content:"";background:url(images/beat-quest-materials/bq_item_shard.webp) center/82% no-repeat,radial-gradient(ellipse,#faffff 5%,#7efaff80 45%,transparent 70%);animation:bqPearl .6s .92s ease-out both}
[data-bq-port-cue="glove"],[data-bq-port-cue="note"],[data-bq-port-cue="pearl"]{z-index:3}
@media(max-height:640px) and (orientation:portrait){[data-bq-port-cue="glove"] svg,[data-bq-port-cue="note"]::before,[data-bq-port-cue="pearl"]::before,[data-bq-port-cue="pearl"]::after{bottom:13%}}
/* 霧の橋から見える合図は灯台の窓辺。背景が縦に合わせて広がる分だけ中央から右へ。 */
[data-bq-port-cue][data-distant]:not([data-wide]) svg{width:32px;height:34px;top:max(114px,calc(var(--mh-vh,100vh) * .14));bottom:auto;left:calc(50% + var(--mh-vh,100vh) * .08 - 16px)}
@media(max-width:360px){
  [data-bq-port-cue][data-distant]:not([data-wide]) svg{top:138px;left:calc(50% + 15px)}
  [data-event-story]:has([data-bq-port]):has([data-story-figures]) [data-story-banner]:not([data-story-banner-big]){font-size:15px!important;line-height:1.33!important}
}
[data-event-story]:has([data-bq-port-cue][data-wide],[data-bq-port-cue][data-reply]) [data-story-banner]:not([data-story-banner-big]){font-size:15px!important;line-height:1.33!important}
/* みゅあの返事が届いたら、ぴたりと止まってから小さく何度も振り返す。 */
[data-bq-port-cue="glove"][data-reply] svg{animation:bqGloveReply .52s .65s ease-in-out 4 both}
[data-bq-port-cue="glove"][data-wide] svg,[data-bq-port-cue="note"][data-wide]::before,[data-bq-port-cue="pearl"][data-wide]::before,[data-bq-port-cue="pearl"][data-wide]::after{left:calc(50% - 22px);bottom:5px;width:44px;height:45px}
/* 横長の橋は背景の幅に合わせる。灯台の窓は左端から64%の位置。 */
[data-bq-port-cue="glove"][data-distant][data-wide] svg{left:calc(64% - 16px);bottom:8px;width:32px;height:34px}
[data-bq-port-cue="glove"][data-loan] svg{width:78px;height:84px;left:calc(50% - 39px);bottom:15%;animation:bqStandIn .45s ease-out both}
@media(min-height:641px) and (orientation:portrait){[data-bq-port-cue="glove"][data-loan] svg{bottom:33%}}
[data-bq-port-cue="glove"][data-loan][data-wide] svg{bottom:12px}
[data-event-story^="bq_ch2_ep"]:not([data-bq0-active]):has([data-bq-port-cue="window"],[data-bq-port-cue="note"]) [data-story-banner]:not([data-story-banner-big]){background:linear-gradient(145deg,#345974f5,#102738f0)!important;border-color:#b4edff!important}
[data-bq-port-cue="splash"]{background:url(images/fx/battle/water-splash.webp) center/contain no-repeat;animation:bqSplash 1.35s ease-out both}
[data-bq-port-cue="lamp"]{background:radial-gradient(ellipse at 50% 26%,#fff7bdce,transparent 48%);animation:bqFogIn 1.2s ease-in both}
[data-bq-port-cue="keeper"]{background:radial-gradient(ellipse at 77% 78%,#9aedffb8,transparent 34%)}
[data-bq-port-cue="beacon"]::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 42%,#fff0b798 51%,transparent 58%);animation:bqPortBeam 2.8s ease-in-out both}
[data-bq-port-cue="breath"]{background:linear-gradient(transparent,#b3e1ffa6);animation:bqPortBreath 3.1s ease-in-out both}
[data-bq-port-cue="night"]{background:linear-gradient(125deg,#060b25a6,#060b25e6);animation:bqFogIn 1.5s ease-in both}
/* 宿の明かりが消えるとき、額縁のない本編は画面の端まで夜にする。 */
[data-event-story^="bq_ch2_ep"]:not(:has([data-story-bg-frame="game"])) [data-bq-port-cue="night"]{inset:0;border-radius:0}
@keyframes bqPortBeam{0%,100%{transform:translateX(-80%)}50%{transform:translateX(70%)}}
@keyframes bqPortBreath{0%,100%{opacity:0;transform:translateY(12%)}50%{opacity:.85;transform:translateY(0)}}
@keyframes bqFogIn{from{opacity:0}}
@keyframes bqFogOut{to{transform:translateX(var(--exit,-105%));opacity:0}}
@keyframes bqGlove{0%,34%,68%,100%{transform:rotate(0)}17%{transform:rotate(-48deg)}51%{transform:rotate(48deg)}}
@keyframes bqGloveReply{0%,100%{transform:rotate(0)}25%{transform:rotate(-17deg)}75%{transform:rotate(17deg)}}
@keyframes bqPortPop{0%{opacity:0;transform:scale(.25)}60%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.4)}}
@keyframes bqPearl{from{opacity:0;transform:translateY(50px) scale(.2)}}
@keyframes bqSplash{0%{opacity:0;transform:scale(.25)}36%{opacity:1}100%{opacity:0;transform:scale(1.55)}}
@media(prefers-reduced-motion:reduce){[data-bq-port-cue],[data-bq-port-cue] svg,[data-bq-port-cue]::before,[data-bq-port-cue]::after{animation:none!important}[data-bq-port-cue="clear"],[data-bq-port-cue="splash"]{display:none}}
`;
