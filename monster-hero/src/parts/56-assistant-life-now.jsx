// ===== 助手ライフの家の作り直し 段1: 「今のふたり」の最初の画面(r1226-004・r1226-036。見本 docs/progress/codex-life-house-2026-12-26 の形) =====
// 公開の印 assistantLifeNowHouse が入の時だけ、新UIの「家」のタブを開いた最初の画面をこれにする。切の間は AssistantLifeHouseTyped の今の並びのまま。
// 並び: 今いる2人の絵 → 2人を見る(主)→ 贈る・話す・誘う → 次の写真・手紙 → みんなの部屋。家の断面図は「みんなの部屋」から
// 中身の行動は家の部品(AssistantLifeHouse)の関数をそのまま使う。ここでは何も保存しない。
const assistantLifeNowOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeNowHouse === true && homeRefreshOn();

// 絵に出す人を決める。{ kind, ids, place, sleep }
//   group … 一緒にいる組(まだ見ていない組が先。主ボタンが見る組と同じ)/ solo … 組が無い時の1人(部屋で起きている → 出かけている → 寝ている → けんかで距離をおいている)/ empty … 声をかけられる助手がだれもいない
const assistantLifeNowCast = (life, ids, unwatched, { away = () => false, ok = () => true } = {}) => {
  const g = (unwatched || [])[0] || ((life && life.groups) || [])[0];
  if (g && g.ids.length > 1) return { kind: 'group', ids: g.ids, place: g.place || 'home', sleep: false };
  const solo = Object.entries((life && life.solo) || {}).filter(([id]) => ids.includes(id) && ok(id) && !away(id));
  const rank = ([, s]) => (s.reason === 'distance' ? 4 : s.doing === 'sleep' ? 3 : s.place !== 'home' ? 2 : s.reason === 'lonely' ? 0 : 1);
  const one = solo.sort((a, b) => rank(a) - rank(b))[0];
  return one ? { kind: 'solo', ids: [one[0]], place: one[1].place || 'home', sleep: one[1].doing === 'sleep', distant: one[1].reason === 'distance' } : { kind: 'empty', ids: [], place: 'home', sleep: false };
};
// 2人の次の写真(いまある友情Lv の写真)。何組か渡すと、いちばん近い組。{ pair, title, left, rate, have } / 全部そろっていれば title は null
const assistantLifeNowPhoto = (peerSt, pairs) => {
  const min = (lv) => (ASSISTANT_PEER_BOND_LEVELS.find(x => x.level === lv) || { min: 0 }).min;
  return pairs.map(pair => {
    const pts = assistantPeerPoints(peerSt, ...pair), lv = assistantPeerBondLevel(pts), have = ASSISTANT_PEER_PHOTOS.filter(p => p.lv <= lv), next = ASSISTANT_PEER_PHOTOS[have.length];
    if (!next) return { pair, title: null, left: Infinity, rate: 1, have: have.length };
    const from = have.length ? min(have[have.length - 1].lv) : 0, to = min(next.lv);
    return { pair, title: assistantPeerPhotoTitle(next), left: Math.max(1, to - pts), rate: Math.max(0, Math.min(1, (pts - from) / Math.max(1, to - from))), have: have.length };
  }).sort((a, b) => a.left - b.left)[0] || null;
};
const assistantLifeNowPairs = (ids) => ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a, b]));

// 夜の窓が描いてある絵: 昼・朝・夕方は、窓のガラスの所だけを、助手の部屋の窓と同じ景色(ASSISTANT_LIFE_VIEW)に替える。
//   数は絵の中の点(size … 絵の1辺)。panes … ガラスの形(桟と、手前のランプはよける)・view … 景色を置く四角 [左, 上, 幅, 高さ]
const LFN_NIGHT_WINDOW = Object.freeze({ cardroom: { size: 1254, view: [120, 462, 265, 210],
  panes: 'M164 553.5V552A88.3 88.3 0 0 1 245.8 464V553.5ZM258.8 464A88.3 88.3 0 0 1 341 552V553.5H258.8ZM258.8 566.3H341V665.5H258.8ZM164 566.3H245.8V665.5H184.5V663L188 660.5V657L170 641.5L169 634L164 629.5Z' } });
function LfnDayWindow({ place, look }) {
  const win = look !== 'night' && LFN_NIGHT_WINDOW[place]; if (!win) return null;
  const [x, y, width, height] = win.view, id = `lfn-win-${place}`;
  return (<svg className="bg" viewBox={`0 0 ${win.size} ${win.size}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-lfn-day-window={look}>
    <clipPath id={id}><path d={win.panes}/></clipPath>
    <image href={mhSmallArt((ASSISTANT_LIFE_VIEW[look] || ASSISTANT_LIFE_VIEW.noon)[0])} {...{ x, y, width, height }} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`}/>
  </svg>);
}
// 今いる人の絵: その場所の絵の前に、全身で立つ。全身の絵が無い助手(顔だけの絵)は、床の近くに顔を大きく
//   並び方: 絵の幅をそのまま使って、すきまを少しだけあけて真ん中へ寄せる(絵の余白はほとんど無いので、重ならない)。入りきらない時は全員を同じ割合で小さく
function AssistantLifeNowStage({ cast, look, low = false }) {
  const ref = React.useRef(null), [size, setSize] = React.useState({ w: 0, h: 0 }), [ars, setArs] = React.useState({});
  React.useLayoutEffect(() => { const el = ref.current; if (!el) return undefined; const f = () => setSize(p => (p.w === el.clientWidth && p.h === el.clientHeight ? p : { w: el.clientWidth, h: el.clientHeight })); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const { w: W, h: H } = size;
  const people = cast.ids.slice(0, 4).map(id => { const who = assistantById(id), full = who && assistantFullBodyImage(who, 'happy'); return who && { id, full, src: full || assistantFullImage(who, 'happy') }; }).filter(Boolean);
  // 1人の時は大きく。2人からは、頭が上の名札(下の端が58px・低い画面は1行なので38px)にかからない高さまで
  const tall = people.length === 1 ? H * 0.86 : Math.min(H * 0.75, Math.max(H * 0.55, H * 0.96 - (low ? 40 : 60))), gap = tall * 0.05;
  const tallOf = (p) => tall * (p.full ? 1 : 0.53), wideOf = (p) => tallOf(p) * (ars[p.id] || 0.45);
  const k = Math.min(1, (W * 0.96 - gap * (people.length - 1)) / Math.max(1, people.reduce((n, p) => n + wideOf(p), 0)));
  const host = cast.place === 'home' ? (people.length ? assistantLifeHostOf(people.map(p => p.id)) : null) : null, room = host && rflRoomArt(host);
  return (<div ref={ref} className="lfn-stage" data-look={look} data-lfn-place={cast.place}>
    {W > 0 && (room ? <RfLifeRoomArt id={host} W={W} H={H} floorY={Math.round(H * 0.7)} look={look} asleep={false}/>
      : <><img className="bg" src={rflSceneArt(cast.place, look)} alt="" draggable={false}/><LfnDayWindow place={cast.place} look={look}/><i className={`t-${look}`}/></>)}
    {H > 0 && <div className="row" style={{ gap }}>{people.map((p, i) => {
      const h = Math.round(tallOf(p) * k);
      return <span key={p.id} className="who" data-lfn-who={p.id} style={{ width: Math.round(wideOf(p) * k), height: h, '--i': i }}>
        <RfLifePic src={p.src} px={Math.ceil(h * rflDpr() / 64) * 64} onLoad={(e) => { const t = e.currentTarget, ar = t.naturalWidth / Math.max(1, t.naturalHeight); setArs(o => (o[p.id] === ar ? o : { ...o, [p.id]: ar })); }}/></span>;
    })}</div>}
  </div>);
}
// at … 1人の時は、顔にかからないように端へ寄せる('left' / 寝ている時は枕の反対の 'right')
const LfnTitle = ({ name, place, at }) => <div className={`lfn-title${at ? ` ${at}` : ''}`} data-lfn-title><b>{name}</b><small>{place}</small></div>;

// 家の中身を送る箱だけを、その札の頭まで送る(ページごと動かさない。画面を回していても、箱の中の位置で決めるので効く)
const lfnScrollTo = (sel) => {
  const main = document.querySelector('[data-lfn="now"] [data-alu-main]'), el = main && main.querySelector(sel); if (!el) return;
  const top = (e) => { let y = 0; for (let x = e; x; x = x.offsetParent) y += x.offsetTop; return y; };
  main.scrollTop = Math.max(0, top(el) - top(main));
};
// 7日のごほうびを今もらえる時だけ、絵の右下に出る小さな印。押すと、下の「7日のごほうび」を開いてそこへ送る
function LfnRewardMark({ onOpen }) {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => { let live = true; const S = ASSISTANT_LIFE_DAILY_STORE, f = () => { if (live) setOn(assistantLifeDailyReady()); }; S.subs.add(f); S.load().then(f); return () => { live = false; S.subs.delete(f); }; });
  if (!on) return null;
  return (<button type="button" className="lfn-mark" aria-label="7日のごほうびがもらえます" data-lfn-reward-mark
    onClick={() => { onOpen(); requestAnimationFrame(() => requestAnimationFrame(() => lfnScrollTo('[data-assistant-life-typed-daily]'))); }}>
    <img src="images/home-refresh/items/peer_gift.webp" alt="" draggable={false}/><b>ごほうび</b></button>);
}
// 「みんなの部屋」の家を、置き場所いっぱいに出す(背の低い縦では今までの高さのまま)
//   縦 … 下の札までの高さいっぱい(上下に空の帯を残さない) / 横 … 札が2つだけなので家の側を広く取り(下の CSS の 66%)、その幅いっぱい
function LfnHouseFill({ box, scene }) {
  const ref = React.useRef(null), [at, setAt] = React.useState(null);
  React.useLayoutEffect(() => { const el = ref.current; if (el) setAt(box.wide ? { w: el.clientWidth - 6 } : { fill: el.clientHeight - 8 }); }, []); // 8 … 屋根の上に少しだけ空
  return <div ref={ref} style={{ flex: 1, alignSelf: 'stretch', display: 'grid', alignItems: 'end', height: box.wide ? '100%' : undefined }}>{scene({ ...box, ...at })}</div>;
}

function AssistantLifeNowHouse({ land, life, ids, metSet, look, peerSt, nameOf, tabs, tab, onTab, onBack, unwatched, onWatch, note, top, onGuide, onGive, onRoom, onProfile, overlay, houseScene, more = null, onDaily = null, near = null,
  first = false, onInvite, onGiveIds, onReplay, onGivePair, peerItems, onUseItem, partnerOk, awayFriend }) {
  // 助手のマスモン・贈り物・部屋の模様替えの記録を読む(読み終わったら描き直す)。前の家は8人の部屋の絵が読んでいた。
  //   読まないと、この画面から開いた部屋に「修行を見る・応援する」やマスモンが出ない(2026-12-27)
  useAssistantMasmonSave(); useAssistantLifeGiftState(); useAssistantLifeLayoutState();
  const [view, setView] = React.useState('now'); // 'now' 今のふたり / 'rooms' みんなの部屋(家の断面図)
  React.useLayoutEffect(() => { const m = document.querySelector('[data-lfn] [data-alu-main]'); if (m) m.scrollTop = 0; }, [view]); // 「みんなの部屋」も「今のふたり」も、いちばん上から開く(下へ送った位置を引き継がない)
  const [pick, setPick] = React.useState(null); // 'talk' | 'play' … だれの部屋へ行くか
  const [album, setAlbum] = React.useState(null);
  const friend = useAssistantLifeFriendState();
  // 最初の画面は「絵+押す物」でいっぱいにし、下(more)は送ると出る。続きがある事が分かるように、次の見出し(今日の目標)を下の端に少しだけのぞかせる
  const panelRef = React.useRef(null), [panelH, setPanelH] = React.useState(0), [mainH, setMainH] = React.useState(0);
  React.useLayoutEffect(() => { const el = panelRef.current, main = el && el.parentElement; if (!el) return undefined; const f = () => { setPanelH(el.offsetHeight); setMainH(main.clientHeight); }; f(); const ro = new ResizeObserver(f); ro.observe(el); ro.observe(main); return () => ro.disconnect(); }, [view]);
  // 8人の顔の並びは、並べても絵の高さが220pxほど残る時だけ。縦は、切り欠き・下のメニュー・タブを引いた、中身を置ける高さで決める(画面の高さで決めると、切り欠きのある iPhone で助手が小さくなる・2026-12-27)
  const { w, h } = useAssistantLifeViewSize(), roster = !first && (w > h ? h >= 600 : mainH >= 672);
  const cast = assistantLifeNowCast(life, ids, unwatched, { away: awayFriend, ok: partnerOk }), one = cast.kind === 'solo' ? cast.ids[0] : null;
  const count = cast.ids.length, name = cast.kind === 'empty' ? 'みんなおでかけ中' : assistantLifeTypedGroupName(cast, nameOf);
  const place = cast.kind === 'empty' ? '助手の家' : cast.sleep ? 'おやすみ中' : cast.place === 'home' ? (one ? '部屋' : `${nameOf(assistantLifeHostOf(cast.ids))}の部屋`) : assistantLifePlaceShow(cast.place);
  // tight … 横で、中身を置ける高さが270pxより低い時(🔄横は下に HOME のメニューも出る・667×375 や 568×320 の横)。4段が送らずに全部見えるように、すきまを詰める
  const size = `${h < 760 ? 'low' : ''}${w < 356 ? ' thin' : ''}${w > h && w < 700 ? ' slim' : ''}${w > h && mainH > 0 && mainH < 270 ? ' tight' : ''}${w > h && w < 620 ? ' mini' : ''}`; // 背の低い画面・細い画面は、余白を詰める(回した横は、回した器の大きさで決まる)
  const go = (k) => { setView('now'); setPick(null); if (k !== 'house') onTab(k); };
  const frame = { tab, tabs, onTab: go, wideMin: 560, 'data-assistant-life-typed-house': '1', 'data-lfn': view, 'data-lfn-size': size };
  if (view === 'rooms') return (
    <AluFrame {...frame} title="みんなの部屋" onBack={() => setView('now')} backProps={{ 'data-assistant-life-close': undefined, 'data-lfn-rooms-back': '' }} scene={(box) => <LfnHouseFill key={`${w}x${h}`} box={box} scene={houseScene}/>} overlay={overlay}>
      <div className="lfn-panel" data-lfn-panel><style>{LFN_CSS}</style>
        {note ? <p className="lfn-note" data-assistant-life-note>{note}</p> : null}
        <PlateButton tone="pink" wide onClick={() => setView('now')} data-lfn-back-now>家へ戻る</PlateButton>
        {onProfile ? <PlateButton thin wide onClick={onProfile} data-assistant-life-house-profile>助手の紹介</PlateButton> : null}
      </div>
    </AluFrame>);

  // 主ボタン: 組がいれば「見る」、1人なら「話す」、だれもいなければ部屋へ
  const seen = cast.kind === 'group' && !unwatched.length;
  const main = cast.kind === 'group' ? { label: seen ? '次の時間に見られます' : `${count}人を見る`, gain: seen ? '' : '友情+', on: onWatch, off: seen, act: 'watch' }
    : one && cast.distant ? { label: 'いまは声が届きません', gain: '', off: true, act: 'talk' } // 部屋の「話す」と同じ決まり(けんかで距離をおいている間は話せない)
    : one ? { label: cast.sleep ? 'そっと話しかける' : `${nameOf(one)}と話す`, gain: '仲良し度+', on: () => onInvite(one), act: 'talk' }
      : { label: 'みんなの部屋', gain: '', on: () => setView('rooms'), act: 'rooms' };
  const goBtn = <PlateButton tone="pink" wide className="lfn-go" disabled={!!main.off} gain={main.gain} onClick={main.on} data-alu-go data-assistant-life-today-act={main.act}>{main.label}</PlateButton>;
  const toRooms = <PlateButton thin wide onClick={() => setView('rooms')} data-lfn-rooms>みんなの部屋</PlateButton>;
  // 中身を置ける高さがとても低い横(🔄横・568×320)では、下の見出しがのぞかない。続きがある事が分かるように、「みんなの部屋」の横に、下へ送るボタンを並べる
  const more1 = w > h && mainH > 0 && mainH < 250 && more ? <PlateButton thin wide onClick={() => lfnScrollTo('[data-alu-goal]')} data-lfn-more>今日の目標 ▼</PlateButton> : null;
  const givable = cast.ids.filter(id => partnerOk(id) && !awayFriend(id));
  const talkTo = (k) => (givable.length === 1 ? onRoom(givable[0]) : setPick(k));

  const photo = assistantLifeNowPhoto(peerSt, count > 1 ? assistantLifeNowPairs(cast.ids) : one ? ids.filter(x => x !== one && partnerOk(x)).map(x => [one, x]) : assistantLifeNowPairs(ids));
  const letters = alfEnabled() ? assistantLifeFriendNotes(friend).filter(n => n.dir === 'in' && !friend.st.seen.includes(n.id)).length : 0;
  const card = photo ? (
    <button type="button" className="lfn-photo" onClick={() => setAlbum(photo.pair)} data-lfn-photo={assistantPeerPairKey(...photo.pair)}>
      <span className="hd"><b>{photo.title ? '次の写真' : '2人の写真'}</b><em>{photo.title ? <>友情あと <big>{photo.left}</big></> : `${photo.have}枚`}</em></span>
      <small>{count === 2 && photo.title ? photo.title : photo.pair.map(nameOf).join('と')}</small>
      <i><s style={{ width: `${photo.rate * 100}%` }}/></i>
    </button>) : near ? (
    <button type="button" className="lfn-photo" onClick={() => onRoom(near.id)} data-lfn-reward={near.id}>
      <span className="hd"><b>次のごほうび</b><em>あと <big>{near.remain}</big></em></span><small>{`${nameOf(near.id)}の仲良し度 Lv${near.nextLv}`}</small>
    </button>) : null;

  const scene = () => (<>
    {one && cast.place === 'home' ? <AssistantLifeRoomScene id={one} look={look} land={land} people={[one]} sleepIds={cast.sleep ? [one] : []} team={assistantLifeRoomMasmons(one, life)} title="" sub="" dock={null} layoutWho={assistantLifeRoomEditEnabled() ? one : null} hero/>
      : <AssistantLifeNowStage key={`${cast.place}|${cast.ids.join()}`} cast={cast} look={look} low={h < 760 && h > w}/>}
    <LfnTitle name={name} place={place} at={one ? (cast.sleep ? 'right' : 'left') : ''}/>
    {onDaily ? <LfnRewardMark onOpen={onDaily}/> : null}
  </>);
  const pickSheet = pick ? (
    <AluSheet title={pick === 'talk' ? 'だれと話す？' : 'だれを誘う？'} gain="仲良し度" onClose={() => setPick(null)}>
      {givable.map(id => <AluRow key={id} pic={<RfLifeFace id={id}/>} text={nameOf(id)} action={<PlateButton thin onClick={() => { setPick(null); onRoom(id); }} data-lfn-pick={id}>部屋へ</PlateButton>}/>)}
    </AluSheet>) : null;
  const albumNode = album ? <AssistantPeerAlbum pair={album} onClose={() => setAlbum(null)} onReplay={(t) => { setAlbum(null); onReplay(t); }} peerItems={peerItems} onUseItem={onUseItem} onGivePair={onGivePair ? (p) => { setAlbum(null); onGivePair(p); } : null}/> : null;
  return (
    <AluFrame {...frame} title="家" onBack={onBack} scene={scene} sceneFill={0.5} overlay={<>{overlay || pickSheet}{albumNode}</>} data-lfn-kind={cast.kind} data-lfn-first={first ? '1' : undefined} style={{ '--lfn-panel': `${panelH}px` }}>
      <div className="lfn-panel" data-lfn-panel ref={panelRef}><style>{LFN_CSS}</style>
        {top}
        {note ? <p className="lfn-note" data-assistant-life-note>{note}</p> : null}
        {first ? (<>
          {cast.kind === 'empty' ? null : <div className="lfn-photo"><span className="hd"><b>{one ? '初めての会話' : '初めての掛け合い'}</b><em>{main.gain}</em></span>
            <small>{one ? `${nameOf(one)}との仲良し度が上がります` : `${count}人の友情が上がります`}</small></div>}
          {goBtn}
          <div className="lfn-row">{main.act === 'rooms' ? null : toRooms}<PlateButton thin wide onClick={onGuide} data-assistant-life-guide-open>遊び方</PlateButton></div>
        </>) : (<>
          {goBtn}
          {givable.length ? <div className="lfn-row">
            <PlateButton thin wide icon={<img src="images/home-refresh/items/peer_gift.webp" alt="" draggable={false}/>} onClick={() => (onGiveIds && onGiveIds(givable)) || onGive()} data-assistant-life-today-act="give">贈る</PlateButton>
            {one ? null : <PlateButton thin wide onClick={() => talkTo('talk')} data-assistant-life-today-act="talk">話す</PlateButton>}
            <PlateButton thin wide onClick={() => talkTo('play')} data-assistant-life-today-act="play">誘う</PlateButton>
          </div> : null}
          <div className="lfn-row info">{card}
            {alfEnabled() ? <PlateButton thin className="letter" icon={<img src="images/home-refresh/items/solo_letter.webp" alt="" draggable={false}/>} onClick={() => onTab('visit')} data-lfn-letters={letters}>{letters ? `手紙 ${letters}通` : '手紙'}</PlateButton> : null}</div>
          {roster ? <div className="lfn-roster">
            <button type="button" className="hd" onClick={() => setView('rooms')} data-lfn-rooms>みんなの部屋</button>
            <div>{ASSISTANT_LIFE_HOUSE_ORDER.filter(id => metSet.has(id)).map(id => <button key={id} type="button" onClick={() => onRoom(id)} data-lfn-face={id} aria-label={`${nameOf(id)}の部屋へ`}><RfLifeFace id={id} size={48}/>{nameOf(id)}</button>)}</div>
          </div> : main.act === 'rooms' ? more1 : more1 ? <div className="lfn-row">{toRooms}{more1}</div> : toRooms}
        </>)}
      </div>
      {more}
    </AluFrame>);
}

const LFN_CSS = `
${RF_H} [data-lfn] .alu-main.alu-main{padding:0;gap:0;background:var(--rf-st) 0 0/240px,#4b2438}
${RF_H} [data-lfn] .alu-main>.alu-scene.alu-scene{border:0;border-radius:0;margin:0}
${RF_H} [data-lfn="rooms"]:not([data-alu-wide]) .alu-main>.alu-scene{flex:1 0 auto;display:flex;align-items:center;justify-content:center}
${RF_H} [data-lfn] .alu-main>.lfn-panel.lfn-panel{flex:none;margin:0!important}
${RF_H} [data-lfn="now"]:not([data-alu-wide]) .alu-main>.alu-scene.alu-scene{flex:0 0 calc(100% - var(--lfn-panel) - var(--lfn-peek,38px))!important;min-height:150px!important}
[data-lfn-size~="low"]{--lfn-peek:26px}[data-alu-wide][data-lfn-size~="low"]{--lfn-peek:32px}
${RF_H} [data-lfn="now"] .alu-main>.rfl-base{margin:0!important}
.lfn-panel{display:grid;gap:11px;padding:12px 12px 10px;border-top:3px solid #e0ad45;background:linear-gradient(#2a1220a6,#1a0b1499)}
.lfn-panel>style,.lfn-panel>:empty{display:none}
.lfn-row{display:flex;gap:8px;align-items:center}.lfn-row>*{flex:1 1 0;min-width:0}.lfn-row>.letter{flex:none}
${RF_H} .alu .lfn-panel .mhg-plate{white-space:nowrap}${RF_H} .alu .lfn-panel .lfn-go{min-height:54px}
.lfn-panel .mhg-plate img{width:28px;height:28px;object-fit:contain}.lfn-panel .letter img{width:24px;height:24px}
.lfn-note{margin:0;font-size:13px;font-weight:700;line-height:1.5;color:#fff6e6}
.alu .lfn-photo{display:grid;gap:3px;padding:9px 12px 10px;border:1px solid #946059;border-radius:12px;background:#241320ed;text-align:left;color:#fff6e6}
.alu button.lfn-photo{box-shadow:0 2px 0 #140916}.alu button.lfn-photo:active{transform:translateY(2px);box-shadow:none}
.lfn-photo .hd{display:flex;align-items:baseline;justify-content:space-between;gap:6px;white-space:nowrap;line-height:1.3}.lfn-photo b{font-size:16px;font-weight:900}.lfn-photo em{font-style:normal;font-size:13px;font-weight:900;color:#ffd977}.lfn-photo big{font-size:20px;line-height:1}
.lfn-photo small{font-size:11px;font-weight:700;color:#f3d4b9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lfn-photo>i{display:block;height:8px;margin-top:4px;border-radius:4px;overflow:hidden;background:#0d070a}.lfn-photo s{display:block;height:100%;border-radius:4px;background:#f68eae}
.alu .lfn-roster>.hd{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;margin:-10px 0 -4px;font-size:13px;font-weight:900;color:#ffd977}
.lfn-roster>.hd::before,.lfn-roster>.hd::after{content:"";flex:1;height:1px;background:#b4825c}
.lfn-roster>div{display:grid;grid-template-columns:repeat(4,1fr);gap:5px 4px}
.alu .lfn-roster>div>button{display:grid;justify-items:center;gap:3px;font-size:11px;font-weight:900;line-height:1.2;color:#fff6e6}.alu .lfn-roster>div>button:active{transform:translateY(2px)}
.lfn-title{position:absolute;z-index:6;top:8px;left:50%;transform:translateX(-50%);display:grid;justify-items:center;padding:5px 22px 6px;border:2px solid #f0c87e;border-radius:14px;background:#3a1b2cf2;box-shadow:0 3px 5px #180c1899;color:#fff7e5;white-space:nowrap;line-height:1.3;pointer-events:none}
.lfn-title.left{left:10px;transform:none;padding-inline:14px}.lfn-title.right{left:auto;right:10px;transform:none;padding-inline:14px}
.lfn-title b{font-size:16px;font-weight:900}.lfn-title small{font-size:11px;font-weight:700;color:#ffd977}
.alu .lfn-mark{position:absolute;z-index:7;right:8px;bottom:8px;display:flex;align-items:center;gap:4px;min-width:44px;height:44px;padding:0 10px 0 6px;border:2px solid #ffd977;border-radius:22px;background:#3a1b2cf2;box-shadow:0 3px 5px #180c1899;color:#ffd977;font-size:13px;white-space:nowrap}.lfn-mark img{width:28px;height:28px;object-fit:contain}.alu .lfn-mark::after{content:"";position:absolute;right:1px;top:-3px;width:11px;height:11px;border-radius:50%;border:2px solid #fff6e6;background:#d23b52}.alu .lfn-mark:active{transform:translateY(2px)}
[data-lfn-size~="low"] .lfn-mark{padding:0;justify-content:center}[data-lfn-size~="low"] .lfn-mark b{display:none}
.lfn-stage{position:absolute;inset:0;overflow:hidden;background:#48283f}
.lfn-stage>.row{position:absolute;z-index:2;inset:auto 0 4%;display:flex;align-items:flex-end;justify-content:center}
.lfn-stage>.bg{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 100%}
.lfn-stage>i{position:absolute;inset:0}.lfn-stage>.t-night{background:#0a103073}.lfn-stage>.t-evening{background:#ff8a3026}
.lfn-stage .who{flex:none;animation:lfnHello .5s calc(var(--i)*.3s + .2s) ease-in-out;transform-origin:50% 100%}
.lfn-stage .who>img{display:block;width:100%;height:100%;max-width:none;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 6px 4px #381a2666)}
.lfn-stage[data-look="night"] .who>img{filter:brightness(.9) drop-shadow(0 6px 4px #0008)}
@keyframes lfnHello{40%{transform:translateY(4px) rotate(-2deg)}70%{transform:translateY(-3px)}}
@media(prefers-reduced-motion:reduce){.lfn-stage .who{animation:none}}
${RF_H} [data-lfn][data-alu-wide] .alu-body{gap:0;padding-top:0;padding-inline:var(--mh-sa-left,0px) var(--mh-sa-right,0px)}
${RF_H} [data-lfn][data-alu-wide] .alu-scene{flex:0 0 55%;margin:0;border-radius:0;box-shadow:none}
${RF_H} [data-lfn="rooms"][data-alu-wide] .alu-scene{flex-basis:min(66%,660px)}[data-lfn="rooms"][data-alu-wide] [data-rfl-house] .mhl-room .bb.bb b{letter-spacing:-.06em}${RF_H} [data-lfn="rooms"][data-alu-wide][data-lfn-size~="mini"] .alu-scene{flex-basis:74%}
${RF_H} [data-lfn][data-alu-wide] .alu-main{max-width:none;border-left:3px solid #e0ad45}
[data-lfn][data-alu-wide] .lfn-panel{align-content:center;min-height:100%;box-sizing:border-box;width:100%;max-width:560px;border-top:0;background:none}
${RF_H} [data-lfn][data-alu-wide] .alu-main>.lfn-panel.lfn-panel{margin:0 auto!important}
[data-lfn="now"][data-alu-wide] .lfn-panel.lfn-panel{min-height:calc(100% - var(--lfn-peek,38px))}[data-lfn="now"][data-alu-wide][data-lfn-size~="low"] .lfn-panel.lfn-panel{gap:7px;padding-block:6px}
[data-lfn="now"] .lfn-panel{grid-template-columns:minmax(0,1fr)}[data-lfn="now"][data-alu-wide][data-lfn-size~="low"] button.lfn-photo.lfn-photo{display:flex;flex-wrap:wrap;align-items:center;align-content:center;gap:1px 8px;min-height:46px;box-sizing:border-box}[data-lfn="now"][data-alu-wide][data-lfn-size~="low"] button.lfn-photo>.hd{flex:1 1 100%}[data-lfn="now"][data-alu-wide][data-lfn-size~="low"] button.lfn-photo>small{flex:none}[data-lfn="now"][data-alu-wide][data-lfn-size~="low"] button.lfn-photo>i{flex:1 1 0;margin:0}
${RF_H} [data-lfn="now"][data-lfn-size~="slim"] .lfn-panel .lfn-go{min-height:44px}[data-lfn="now"][data-lfn-size~="slim"] .rfl-base .hd{gap:5px;padding-inline:8px;font-size:12px}[data-lfn="now"][data-lfn-size~="slim"] .rfl-base .hd small{font-size:10px}[data-lfn="now"] .rfl-base{grid-template-columns:minmax(0,1fr)}
${RF_H} [data-lfn="now"][data-alu-wide][data-lfn-size~="tight"] .lfn-panel.lfn-panel{gap:1px;padding-block:1px}${RF_H} [data-lfn="now"][data-lfn-size~="tight"] .lfn-panel .lfn-go{min-height:44px}[data-lfn="now"][data-alu-wide][data-lfn-size~="tight"] button.lfn-photo.lfn-photo{min-height:44px;padding-block:2px}
[data-lfn="now"][data-alu-wide][data-lfn-size~="mini"] .lfn-panel .letter img{display:none}[data-lfn="now"][data-alu-wide][data-lfn-size~="mini"] button.lfn-photo.lfn-photo{padding-inline:8px}[data-lfn="now"][data-alu-wide][data-lfn-size~="mini"] .lfn-photo b{font-size:13px}[data-lfn="now"][data-alu-wide][data-lfn-size~="mini"] .lfn-photo em{font-size:11px}[data-lfn="now"][data-alu-wide][data-lfn-size~="mini"] .lfn-photo big{font-size:16px}[data-lfn="now"][data-alu-wide][data-lfn-size~="mini"] .mhg-plate img{width:22px;height:22px}
${RF_H} [data-lfn="now"][data-alu-wide] .alu-main>.rfl-base{border-radius:0}
${RF_H} [data-lfn="now"][data-alu-wide] .alu-main>:not(.lfn-panel,.rfl-base){box-sizing:border-box;width:calc(100% - 24px);max-width:536px;margin:10px auto 0!important;flex:none}${RF_H} [data-lfn="now"][data-alu-wide] .alu-main>:last-child{margin-bottom:12px!important}
[data-lfn-size~="low"] .lfn-panel{gap:9px;padding:9px 10px}${RF_H} [data-lfn-size~="low"] .lfn-panel .lfn-go{min-height:48px}[data-lfn-size~="low"] .lfn-photo.lfn-photo{padding:7px 10px 8px;gap:2px}
@media(orientation:portrait){[data-lfn-size~="low"] .lfn-title{top:6px;display:flex;align-items:baseline;gap:8px;padding:3px 14px 4px}}
[data-lfn-size~="thin"] .lfn-photo b{font-size:13px}[data-lfn-size~="thin"] .mhg-plate img{width:24px;height:24px}${RF_H} .alu [data-lfn-size~="thin"] .mhg-plate.thin,${RF_H} .alu[data-lfn-size~="thin"] .mhg-plate.thin{padding-inline:6px}
`;
