// ビートクエストのお話で、人物を場面に立たせる層と、横へ流れる切り替え(社長 r1223-255 の仕上げ)。60-app.jsx のお話の画面から1行で呼ぶ。見た目だけ。
//   台本の行の stand:['mua','npc_king'] … その行から、場面(bg)が替わるか次の stand まで立つ([] で居なくなる)。話している人が明るく、ほかは少し沈む
//   台本の行の cut:'slide' … その行に入る時、幕が横へ流れて場面が替わる
// 絵は今ある物だけ。みゅあは全身(表情つき)、王様は胸から上(下の窓で胸元が隠れるように下へ寄せる)
const BEAT_QUEST_STAND_ART = Object.freeze({
  npc_king: Object.freeze({ side: 'r', src: () => (assistantById('npc_king') || {}).image || '' }),
  mua: Object.freeze({ side: 'l', src: (e) => assistantFullBodyImageOf('mua', e) }),
});
//   台本の行の roll:[[助手の id, 役], …] … ゲーム画面の枠の中に、絵・名前・役が1人ずつ順に映る(押せば待たずに次の行へ)
const BeatQuestCastRoll = ({ roll, wide }) => <div data-bq-roll data-wide={wide ? '' : undefined}>{roll.map(([id, role], i) => { const w = assistantById(id); return w ? <div key={id} style={{ '--i': i }}><AssistantFace who={w} size={56} accent={w.accent} expression="happy" /><p><b>{w.name}</b><small>{role}</small></p></div> : null; })}</div>;
const beatQuestStandAt = (script, step) => {
  let ids = []; if (!Array.isArray(script)) return ids;
  for (let i = 0; i <= step; i++) { const l = script[i]; if (!l) continue; if (typeof l.bg === 'string') ids = []; if (Array.isArray(l.stand)) ids = l.stand; }
  return ids.filter((id) => Object.prototype.hasOwnProperty.call(BEAT_QUEST_STAND_ART, id));
};
// お話の見た目は、起動の時に入れる1枚の CSS(70-bootstrap.jsx)にある。「横画面」ボタンで回している間のビートクエストのお話だけ、本当の横と同じ形に読み替える(r1226-245)。
//   回した時のための手当て([data-mh-view-rotation] の決まり)は、読み替えると二重になるので外す。お話を閉じる・向きを戻すと元の字へ戻す
const BeatQuestStoryTurn = () => {
  const turned = useViewTurned();
  React.useLayoutEffect(() => {
    const el = turned && document.getElementById('mh-anim-style'); if (!el) return undefined;
    const was = el.textContent; el.textContent = viewTurnedCss(was).replace(/\[data-mh-view-rotation="true"\]/g, '[data-mh-view-rotation="story"]');
    return () => { el.textContent = was; };
  }, [turned]);
  return null;
};
const BeatQuestStoryStand = ({ script, step }) => {
  const wide = useBeatQuestWideView(); // 横画面(縦横ボタンで回した横も)
  const line = script[step] || {}, ids = beatQuestStandAt(script, step), mood = (id) => { for (let i = step; i >= 0; i--) if (script[i] && script[i].who === id) return script[i].e || 'normal'; return 'normal'; };
  const roll = Array.isArray(line.roll) ? line.roll : null; if (!ids.length && !line.cut && !roll) return null;
  return (<>
    <ViewCss>{BEAT_QUEST_STAND_CSS}</ViewCss>
    {ids.length ? <div data-bq-stand={ids.length} data-wide={wide ? '' : undefined} aria-hidden="true">{ids.map((id) => { const a = BEAT_QUEST_STAND_ART[id], now = line.who === id; return <span key={id} className={`${a.side}${now ? ' now' : line.who ? ' off' : ''}`}><img src={a.src(mood(id))} alt="" draggable={false} /></span>; })}</div> : null}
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
