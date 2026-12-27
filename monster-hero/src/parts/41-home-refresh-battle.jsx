// モンヒロバトル入口の絵と話だけを描く。モード・解放・ランキング・保存の判定は親のまま。
const HOME_REFRESH_BATTLE_CSS = `
[data-home-refresh-battle-entry]{background:#211719;color:#fff0dc}
[data-home-refresh-battle-entry]>.mhms-fx{display:none}
[data-home-refresh-battle-entry]>header{background:#302222;border-bottom-color:#775247;box-shadow:inset 0 -2px #201719}
[data-home-refresh-battle-entry]>header .mhms-title{background:none;color:#fff0db;filter:none}
[data-home-refresh-battle-entry]>header .mhms-title::before{content:none}
[data-home-refresh-battle-entry]>.mhbr-battle-body{display:flex;min-height:0;min-width:0;flex:1;flex-direction:column;overflow:auto;overscroll-behavior:contain}
.mhbr-battle-guide{display:flex;flex:0 0 auto;flex-direction:column;min-width:0;gap:5px;padding:8px 10px 2px;}
.mhbr-battle-guide-art{display:block;position:relative;width:100%;height:clamp(124px,27dvh,258px);overflow:hidden;border-radius:12px;
 background:#643b37;border:1px solid #97715b;box-shadow:0 3px 0 #382621}
.mhbr-battle-guide-scene{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;object-position:center}
.mhbr-battle-guide-stand{position:absolute;inset:auto auto 3% 12%;width:55%;height:94%;object-fit:contain;object-position:center bottom;
 filter:drop-shadow(0 3px 2px #28191980)}
.mhbr-battle-guide-foe{position:absolute;right:7%;bottom:4%;width:34%;height:62%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 3px 2px #28191980)}
.mhbr-battle-guide-name{position:absolute;left:7px;top:7px;border-radius:5px;border:1px solid #b38d71;
 background:#352226;color:#fff2d7;font-size:11px;line-height:1.15;font-weight:800;padding:3px 5px}
.mhbr-battle-voice{display:flex;flex-wrap:wrap;min-width:0;gap:4px;align-items:flex-end}
.mhbr-battle-voice>[data-rhythm-mode-assistant-line]{flex:1 0 min(100%,168px);margin:0;padding:4px 6px;line-height:1.35}
.mhbr-battle-voice [data-rhythm-mode-assistant-toggles]{margin-left:auto}
.mhbr-battle-voice [data-rhythm-mode-assistant-toggles]>button{min-height:44px;min-width:44px}
[data-home-refresh-battle-entry] .mhbr-battle-menu{min-width:0}
[data-home-refresh-battle-entry] [data-battle-system-title]{white-space:normal;overflow-wrap:anywhere;text-overflow:clip}
[data-home-refresh-battle-entry] .mhbs-sys-tile{min-height:52px}
[data-home-refresh-battle-entry] .mhbs-sys-tile.is-main{min-height:62px}
[data-home-refresh-battle-entry] .mhbs-sys-info{min-height:44px;top:calc(50% - 24px)!important}
@media(orientation:portrait) and (max-height:700px){.mhbr-battle-guide-art{height:clamp(112px,22dvh,154px)}} /* 小さい縦でも3つのモードとランキングが1画面に入る */
@media(orientation:landscape){
 [data-home-refresh-battle-entry]>.mhbr-battle-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);align-items:start;gap:5px}
 .mhbr-battle-guide{min-width:0;max-height:none;padding:6px 8px}
 .mhbr-battle-guide-art{height:clamp(86px,35dvh,175px)}
}
[data-mh-view-rotation="true"] [data-home-refresh-battle-entry]>.mhbr-battle-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);align-items:start;gap:5px}
[data-mh-view-rotation="true"] [data-home-refresh-battle-entry] .mhbr-battle-guide-art{height:clamp(86px,calc(var(--mh-vh,390px) * .36),175px)}
`;
// 入口の舞台に立つのは、いま選んでいる助手(着ている服のまま)。全身画なら、どの助手・どの服でも顔が切れない(2026-12-22 社長)。
//   表情は一言に合わせた物(assistant.image の名前から読む)。全身画の無い服だけ、今までの立ち絵を出す
const homeRefreshEntryStandSrc = (assistant) => {
  if (!assistant) return '';
  const who = typeof assistantById === 'function' ? assistantById(assistant.id) : null;
  const mood = (/_([a-z]+)\.(?:png|webp)(?:$|[?#])/i.exec(String(assistant.image || '')) || [])[1] || 'happy';
  return (who && who.id === assistant.id && typeof assistantFullBodyImage === 'function' && assistantFullBodyImage(who, mood)) || assistant.image || '';
};
// 大きい絵を、画面に出す大きさまで縮めて持つ(全身画は1枚で約4.5MB。縮めた写しだけなら約1MB・2026-12-22 重さは本番以下)。
//   元の絵は描き写したら手放す。描けない端末・読めない時は、今までどおり <img> で出す
function ShrunkArt({ src, maxHeight = 720, ...rest }) {
  const canvasRef = React.useRef(null);
  const [plain, setPlain] = React.useState(false);
  React.useEffect(() => {
    let live = true;
    setPlain(false);
    if (!src || typeof Image === 'undefined') return undefined;
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const canvas = canvasRef.current;
      if (!live || !canvas) return;
      const scale = Math.min(1, maxHeight / Math.max(1, image.naturalHeight));
      const fit = faceFitOf(src); // 助手の顔は頭の大きさと位置をそろえて写す
      canvas.width = fit ? faceFitSide(image, maxHeight, fit) : Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = fit ? canvas.width : Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) { setPlain(true); return; }
      ctx.imageSmoothingQuality = 'high';
      if (fit) faceFitDraw(ctx, image, canvas.width, fit); else ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    };
    image.onerror = () => { if (live) setPlain(true); };
    image.src = src;
    return () => { live = false; image.onload = null; image.onerror = null; };
  }, [src, maxHeight]);
  return plain ? <img {...rest} src={src} alt="" draggable={false}/> : <canvas {...rest} ref={canvasRef} width="1" height="1"/>;
}
// 入口の立ち絵。すぐそばに動く物があるので、縮めた写しを <canvas> でなく <img> で出す(毎コマの描き直しを減らす)。縮め方は B組の rfbSmall と同じ
function EntranceStand({ src, maxHeight = 720, ...rest }) {
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const url = useRfbSmall(src, maxHeight / dpr);
  return url ? <img {...rest} src={url} alt="" draggable={false}/> : null;
}
function HomeRefreshBattleEntranceArt({ assistant, showArt, showComment, onToggle }) {
  return <div className="mhbr-battle-guide" data-battle-system-art-floor>
    <style>{HOME_REFRESH_BATTLE_CSS}</style>
    <div className="mhbr-battle-guide-art" aria-hidden="true">
      <img className="mhbr-battle-guide-scene" src="images/home-refresh/home/arena.webp" alt="" draggable={false}/>
      {assistant && showArt && <>
        <img className="mhbr-battle-guide-foe" src="images/home-refresh/home/foe.webp" alt="" draggable={false}/>
        <EntranceStand className="mhbr-battle-guide-stand" data-home-refresh-stand data-rhythm-mode-assistant-art src={homeRefreshEntryStandSrc(assistant)}/>
        <span className="mhbr-battle-guide-name">{assistant.name}</span>
      </>}
    </div>
    {assistant && <div className="mhbr-battle-voice">
      {showComment && <p data-rhythm-mode-assistant-line className="mhms-bubble rounded-lg border bg-slate-900/95 text-[11px] font-bold leading-snug text-white"
        style={{ ...JA_WRAP_STYLE, borderColor: assistant.accent }}>
        <b className="mr-1.5" style={{ color: assistant.accent }}>{assistant.name}</b>{jaWrap(assistant.text)}
      </p>}
      <ModeSelectAssistToggles assistant={assistant} showArt={showArt} showComment={showComment} onToggle={onToggle} cls="justify-end" withLabel/>
    </div>}
  </div>;
}
