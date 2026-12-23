// ホームの助手の吹き出し・助手どうしの会話の窓・会話の印(2026-12-24 r1223-177・186・189。見本: docs/progress/home-talk-mark-2026-12-24)。
//   金ふちと石の板から、胸から上の絵を枠の上へはみ出させる。次へは ▼・閉じるは ✕。台詞は切らず、長い時は板を下へ伸ばす。
//   新しいホーム(homeRefreshOn)だけで使う。ほかの画面の会話・吹き出しは今までの形のまま。
const HOME_TALK_CSS = `
.mh-talk{position:relative;box-sizing:border-box;border:3px solid transparent;border-radius:14px;color:#fff6ec;text-align:left;cursor:pointer;user-select:none;-webkit-user-select:none;pointer-events:auto;background:${rfStone('#51405c', 120, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 -1px #2c1c0c,0 9px 12px #0008}
.mh-talk button{appearance:none;-webkit-appearance:none;font-family:inherit;color:inherit}
.mh-talk-art{position:absolute;bottom:0;overflow:hidden;padding:0;border:0;background:none;display:block}
.mh-talk-art img{position:absolute;max-width:none;filter:drop-shadow(0 0 1px #1a0f14) drop-shadow(0 2px 3px #0007)}
.mh-talk-art.l{left:0;border-radius:0 0 0 10px}.mh-talk-art.r{border-radius:0 0 10px 0;filter:brightness(.62);pointer-events:none}
.mh-talk-nm{position:absolute;top:-13px;padding:1px 12px 2px;border-radius:7px;font-size:12px;font-weight:900;line-height:18px;white-space:nowrap;color:#fff;text-shadow:0 1px 2px #0009;box-shadow:0 0 0 1.5px #f4d27c,0 0 0 3px #1a120c}
.mh-talk-body{position:relative;box-sizing:border-box;padding-top:12px;padding-bottom:16px}
.mh-talk-hd{margin:0 0 2px;font-size:11px;font-weight:900;line-height:1.35;color:#ffe08a;text-shadow:0 1px 2px #000a}
.mh-talk-tx{font-size:14px;font-weight:900;line-height:1.45;text-shadow:0 1px 2px #000a;word-break:auto-phrase;overflow-wrap:anywhere;white-space:normal}
.mh-talk[data-kind="small"] .mh-talk-tx{font-size:13px;line-height:1.35}
.mh-home-refresh .mh-home-assistant .mh-talk [data-bubble-text]{font-size:inherit!important;line-height:inherit!important;margin:0!important}
.mh-talk .mh-talk-nx{position:absolute;right:2px;bottom:-3px;min-width:34px;height:24px;padding:0;border:0;background:none;font-size:11px;font-weight:900;line-height:24px;text-align:center;color:#ffe08a}
.mh-talk .mh-talk-x{position:absolute;z-index:3;right:-7px;top:-11px;width:26px;height:26px;padding:0;border-radius:50%;border:2px solid transparent;background:${rfStone('#7a4a5e')};display:grid;place-items:center;font-size:12px;font-weight:900;line-height:1;box-shadow:0 0 0 1.5px #0a0d0c}
.mh-talk-x::after{content:'';position:absolute;inset:-11px}
.mh-talk-x:active,.mh-talk-chips button:active,.mh-talk-choices button:active,.mh-talk-mark:active{transform:translateY(2px);filter:brightness(.88)}
.mh-talk-chips{display:flex;justify-content:flex-end;gap:10px;margin:5px 30px -10px 0}
.mh-talk-chips button{position:relative;min-width:26px;height:24px;padding:0 9px;border:1.5px solid transparent;border-radius:8px;background:${rfStone('#76596f', 30, 10)};box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #2c1c0c;font-size:11px;font-weight:900;line-height:20px;white-space:nowrap}
.mh-talk-chips button::after{content:'';position:absolute;inset:-6px -5px -14px}
.mh-talk-choices{display:grid;gap:7px;margin:8px 0 0}
.mh-talk-choices button{min-height:44px;padding:5px 10px;border:2px solid transparent;border-radius:10px;background:${rfStone('#8a4a68', 60, 20)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #2c1c0c;font-size:13px;font-weight:900;line-height:1.3;text-align:left;word-break:auto-phrase}
.mh-talk-mark{position:absolute;box-sizing:border-box;z-index:4;padding:0;border:3px solid transparent;border-radius:14px;background:${rfStone('#3f6458', 120, 40)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 -1px #2c1c0c,0 9px 12px #0008;pointer-events:auto}
.mh-talk-mark::after{content:'';position:absolute;inset:-6px -14px -6px -4px}
.mh-talk-mark svg{position:absolute;right:-24px;top:-9px;width:30px;height:24px;animation:mhTalkMark 1.6s ease-in-out infinite}
.mh-talk-mark[data-low] svg{top:6px}
@keyframes mhTalkMark{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@media(prefers-reduced-motion:reduce){.mh-talk-mark svg{animation:none}}
.mh-home-refresh .mh-hr-upper .mh-hr-news>.mh-home-assistant:has(>.mh-talk){grid-column:1!important;grid-row:auto!important;width:auto!important;max-width:none!important;justify-self:start;align-self:start;position:relative;margin-bottom:-600px;pointer-events:none}
.mh-home-refresh .mh-hr-news>.mh-home-assistant-fold{overflow:visible}
`;
if (typeof document !== 'undefined' && document.head && !document.getElementById('mh-home-talk-css')) { const el = document.createElement('style'); el.id = 'mh-home-talk-css'; el.textContent = HOME_TALK_CSS; document.head.appendChild(el); }

// 画面の大きさごとの寸法。gap = イベントの帯の下からの空き(絵の頭がここへはみ出す)・h = 板のいちばん低い高さ・aw = 絵の幅・rise = 絵が板の上へ出る量・F = 目から顎(px)
const HOME_TALK_SIZE = Object.freeze({
  tall: { gap: 58, h: 78, aw: 104, rise: 50, F: 20, max: 460 },
  mid: { gap: 36, h: 72, aw: 92, rise: 30, F: 17, max: 460 },
  small: { gap: 20, h: 66, aw: 82, rise: 20, F: 14, max: 460 },
  land: { gap: 14, h: 74, aw: 104, rise: 14, F: 14.5, max: 394 },
});
// 板の置き場所。ホームの部品を測って決める(イベントの帯のすぐ下・周回の札の下)
const useHomeTalkSpot = () => {
  const [spot, setSpot] = React.useState(null);
  React.useLayoutEffect(() => {
    const measure = () => {
      const main = document.querySelector('main.mh-home-refresh'); if (!main) return;
      const m = main.getBoundingClientRect(), W = m.width, H = m.height;
      if (!W || !H) return;
      const kind = W > H * 1.2 && H < 600 ? 'land' : H <= 620 || W < 360 ? 'small' : H <= 720 ? 'mid' : 'tall';
      const size = HOME_TALK_SIZE[kind];
      const news = main.querySelector('.mh-hr-news'), band = main.querySelector('.mh-hr-news>.mh-home-band');
      const n = news ? news.getBoundingClientRect() : m;
      const base = band ? band.getBoundingClientRect().bottom : n.top + 8;
      const left = m.left + 8, width = Math.min(W - 16, size.max);
      // 周回の札(右上)に ✕ がかからないように、その下へ下げる
      const lap = document.querySelector('button[data-quick-anywhere][data-screen="HOME"]'), l = lap ? lap.getBoundingClientRect() : null;
      const top = Math.max(base + size.gap, l && l.width && l.left < left + width + 10 ? l.bottom + 16 : 0);
      const next = { kind, left: Math.round(left), top: Math.round(top), width: Math.round(width), dx: Math.round(left - n.left), dy: Math.round(top - base), maxH: Math.round(m.bottom - top - 12) };
      setSpot(p => (p && Object.keys(next).every(k => p[k] === next[k]) ? p : next));
    };
    measure();
    const t = setInterval(measure, 800);
    window.addEventListener('resize', measure);
    return () => { clearInterval(t); window.removeEventListener('resize', measure); };
  }, []);
  return spot;
};

// 胸から上の絵。助手ごとの絵の余白の違いは、助手ライフと同じ顔の表でそろえる。測れない間・読めない時は顔の丸
function HomeTalkArt({ id, expression = 'normal', w, h, F, top, flip = false, fade = null }) {
  const who = assistantById(id), src = assistantFullImage(who, expression || 'normal');
  const [got, setGot] = React.useState(() => ({ src, box: ASSISTANT_LIFE_STAND_BOX.get(src) }));
  React.useEffect(() => { let live = true; if (src) assistantLifeStandBox(src).then(box => { if (live) setGot({ src, box: box || null }); }); else setGot({ src, box: null }); return () => { live = false; }; }, [src]);
  const r = got.src && got.box ? assistantLifeStandRule({ face: assistantLifeStandFace(id, got.src), box: got.box, F, topY: Math.round(F * top), cx: w / 2 }) : null;
  const mask = fade ? `linear-gradient(${fade},#0000,#000 20%)` : undefined;
  return (
    <span aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', WebkitMaskImage: mask, maskImage: mask }}>
      {r ? <img src={got.src} alt="" draggable={false} style={{ left: r.left, top: r.top, width: r.width, height: r.height, transform: flip ? 'scaleX(-1)' : undefined }}/>
        : got.box === null ? <span style={{ position: 'absolute', left: 0, right: 0, bottom: 2, display: 'flex', justifyContent: 'center' }}><AssistantFace who={who} size={Math.min(56, w - 6, h - 4)} accent={who.accent} expression={expression}/></span> : null}
    </span>);
}

// 板そのもの。fixed … 会話の窓(画面に重ねる)/ 無し … ホームの中の吹き出し
function HomeTalkPanel({ fixed = false, who, expression, others = [], head = null, children, foot = null, onArt = null, onNext = null, onClose, rootProps = {}, closeProps = {}, nextLabel = '次へ' }) {
  const spot = useHomeTalkSpot();
  if (!spot) return null;
  const { kind } = spot, S = HOME_TALK_SIZE[kind], ah = S.h + S.rise - 6;
  const rw = others.length ? Math.round(S.aw * (others.length > 1 ? 0.52 : 0.72)) : 0;
  const right = rw ? rw + Math.round((others.length - 1) * rw * 0.62) + 4 : 14;
  const place = fixed ? { position: 'fixed', zIndex: 8500, left: spot.left, top: spot.top, width: spot.width } : { marginLeft: spot.dx, marginTop: Math.max(0, spot.dy - 4), width: spot.width };
  const go = onNext ? { role: 'button', tabIndex: 0, onClick: onNext, onKeyDown: (ev) => { if (ev.target === ev.currentTarget && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); onNext(); } } } : { style: { cursor: 'default' } };
  return (
    <div className="mh-talk" data-kind={kind} {...rootProps} {...go} style={{ ...place, minHeight: S.h, ...(onNext ? {} : { cursor: 'default' }) }}>
      <button type="button" className="mh-talk-art l" tabIndex={onArt ? 0 : -1} aria-label={onArt ? `${who.name}に話しかける` : undefined} aria-hidden={onArt ? undefined : true}
        onClick={onArt ? (ev) => { ev.stopPropagation(); onArt(); } : undefined} style={{ width: S.aw, height: ah }}>
        <HomeTalkArt id={who.id} expression={expression} w={S.aw} h={ah} F={S.F} top={1.45} fade="270deg"/>
      </button>
      {others.map((id, i) => <span key={id} className="mh-talk-art r" style={{ width: rw, height: ah - 8, right: Math.round(i * rw * 0.62) }}>
        <HomeTalkArt id={id} w={rw} h={ah - 8} F={S.F * (others.length > 1 ? 0.68 : 0.8)} top={1.6} flip fade={i === others.length - 1 ? '90deg' : null}/></span>)}
      <span className="mh-talk-nm" style={{ left: S.aw + 2, background: who.accent || ASSISTANT_FALLBACK.accent }}>{who.name}</span>
      <div className="mh-talk-body" style={{ paddingLeft: S.aw + 6, paddingRight: right, minHeight: S.h - 6, ...(foot && !onNext ? { maxHeight: spot.maxH, overflowY: 'auto' } : {}) }}>
        {head && <p className="mh-talk-hd" data-home-talk-head>{head}</p>}
        <div className="mh-talk-tx">{children}</div>
        {foot}
        {onNext && <span className="mh-talk-nx" aria-label={nextLabel} style={{ right: Math.max(2, right - 10) }}>▼</span>}
      </div>
      <button type="button" className="mh-talk-x" aria-label="閉じる" {...closeProps} onClick={(ev) => { ev.stopPropagation(); onClose(); }}>✕</button>
    </div>);
}

// ホームの助手の吹き出し(21-assistant.jsx の AssistantBubble が、台詞と説明の窓を持ったまま、見た目だけここへ渡す)
//   板か絵を押すと次の台詞・「おしゃべり」と「?」は小さなボタン・✕ で顔だけに戻す(前の「隠す」)
const homeTalkBubble = ({ who, face, text, onFaceTap, directItem, openHelp }) => (
  <HomeTalkPanel who={who} expression={face} onArt={onFaceTap} onNext={onFaceTap} nextLabel="次の台詞" onClose={() => HOME_ASSISTANT_COMMENT_STORE.setOn(false)}
    rootProps={{ 'data-assistant-bubble': '', 'data-home-talk-bubble': '', 'aria-label': `${who.name}の次の台詞を聞く` }}
    closeProps={{ 'data-home-assistant-toggle': 'hide', 'aria-label': `${who.name}のコメントを隠す` }}
    foot={<div className="mh-talk-chips">
      {directItem && <button type="button" {...(directItem.attr || {})} data-bubble-direct="" aria-label={`${who.name}とおしゃべりする`} onClick={(ev) => { ev.stopPropagation(); directItem.onClick(); }}>おしゃべり</button>}
      {openHelp && <button type="button" data-bubble-help-q aria-label={`${who.name}にこの画面の遊び方を聞く`} onClick={(ev) => { ev.stopPropagation(); openHelp(); }}>?</button>}
    </div>}>
    <span data-bubble-text>{bubbleWrap(text)}</span>
  </HomeTalkPanel>);

// 会話の印(案A)。話している助手の顔と吹き出し。押すと会話の窓が開く。待っている会話が無ければ出さない
//   beside … 顔の丸の右どなり / 無し … 吹き出しを出している時は、板の上のふち
function HomePeerTalkSign({ beside = false }) {
  const has = typeof ASSISTANT_PEER_STORE !== 'undefined' && typeof useAssistantPeerState === 'function';
  const st = has ? useAssistantPeerState() : null; // eslint-disable-line react-hooks/rules-of-hooks
  const spot = useHomeTalkSpot();
  const next = st && st.homeWaiting && (st.homeWait || [])[0];
  if (!next || !spot) return null;
  const spoke = [...new Set(next.talk.lines.map(l => l.who))].slice(0, 3);
  const h = beside ? 44 : spot.kind === 'tall' ? 36 : 32, fw = Math.round(h * (spoke.length > 2 ? 0.86 : 1.05)), w = fw * spoke.length;
  const names = spoke.map(id => assistantById(id).name).join('と');
  const at = beside ? { left: 'calc(100% + 12px)', top: 4 }
    : spot.kind === 'tall' ? { left: spot.dx + HOME_TALK_SIZE.tall.aw + 8, top: spot.dy - 4 - 16 - h } : { left: spot.dx + spot.width - w - 62, top: spot.dy - 4 - h + 10 };
  return (
    <button type="button" className="mh-talk-mark" data-home-peer-talk-mark data-low={!beside && spot.kind !== 'tall' ? '' : undefined} data-home-talk-sign={next.reaction ? 'reaction' : 'talk'} aria-label={`${names}の会話を見る`}
      onClick={() => ASSISTANT_PEER_STORE.set({ homeOpenAt: Date.now() })} style={{ ...at, width: w, height: h }}>
      {spoke.map((id, i) => <span key={id} className="mh-talk-art" style={{ left: i * fw - 3, width: fw, height: h + 8, bottom: 0 }}><HomeTalkArt id={id} w={fw} h={h + 8} F={h * (spoke.length > 2 ? 0.22 : 0.26)} top={0.55}/></span>)}
      <svg viewBox="0 0 30 24" aria-hidden="true"><path d="M4 1h22a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H17l-5 6v-6H4a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z" fill="#fff" stroke="#3a2414" strokeWidth="1.6"/><g fill="#c0376b"><circle cx="9" cy="9" r="2"/><circle cx="15" cy="9" r="2"/><circle cx="21" cy="9" r="2"/></g></svg>
    </button>);
}
