// ===== 助手ライフの作り直し 段7: 家を型に載せる(docs/progress/assistant-life/step7-plan.md・2026-11-21 社長 r1119-075 は全部 案A) =====
// 新UI(mh_assistant_life_ui_v2)の「家」のタブだけ。旧UI・町・友情・フレンド・紹介は今のまま(段8〜13)。
// 型は 56-assistant-life-ui.jsx(AluFrame ほか・docs/spec/ASSISTANT_LIFE_UI.md)。中身の行動(見る・話す・贈る・誘う)は家の部品(AssistantLifeHouse)の関数をそのまま使う。
// 並び: 💗 次のごほうび → 家の絵 → 👀 見る(主なボタン) → 今日の目標(升を押すとその行動・下に 7日のごほうびを畳む) → 今日あったこと(3件+もっと見る)→ 予定・みんなの今を1行ずつ畳む
// 何も保存しない(今日の目標を数えるのは家の部品の行動から assistantLifeGoalNote)。

// 家の絵の幅を、使ってよい高さから決める(AssistantLifeHouseArt の大きさの式: 縦の4×2 は 126+0.56×(幅−30)・横の4×2 は 130+0.37×(幅−30))
//   横の画面(land)は横の4×2、それ以外(縦・PC)は縦と同じ背の高い4×2(PC で横の札を広げると名前と文が重なる)。縦は高さを画面の半分まで使う(幅320で札が言葉の途中で折れない幅にする)
const assistantLifeTypedArtWidth = ({ wide, w, h }, landArt) => {
  const hh = wide ? h : Math.round(h * 0.5 / 0.42);
  const byH = landArt ? (hh - 130) / 0.37 + 30 : (hh - 126) / 0.56 + 30;
  return Math.max(200, Math.floor(Math.min(w, landArt ? 760 : 640, byH)));
};
// 見る組の呼び名(2人は「◯◯と◯◯」、3人より多いと「◯◯たち3人」)
const assistantLifeTypedGroupName = (g, nameOf) => {
  const list = (g && g.ids) || [];
  if (list.length <= 2) return list.map(nameOf).join('と');
  return `${nameOf(list[0])}たち${list.length}人`;
};

function AssistantLifeHouseTyped({ land = false, life, ids, metSet, look, rooms, diary, peerSt, nameOf, tabs, tab = 'house', onTab, onBack,
  unwatched = [], onWatch, tier = null, note = '', top = null, guideOn = false, onGuide = null, onGuideClose = null, dailyCard = null, planBand = null,
  onTalk, onGive, onPlay, onRoom, onBoard, onRelView, result = null, onResultClose, profileList = null, now = null }) {
  const [goal, setGoal] = React.useState(() => (typeof assistantLifeGoalView === 'function' ? assistantLifeGoalView() : null));
  const [openDaily, setOpenDaily] = React.useState(false);
  const [openNow, setOpenNow] = React.useState(false);
  const [openProfile, setOpenProfile] = React.useState(false); // 📖 助手紹介の一覧(r1119-114・保存しない)
  React.useEffect(() => {
    if (typeof ASSISTANT_LIFE_GOAL_STORE === 'undefined') return undefined;
    const S = ASSISTANT_LIFE_GOAL_STORE;
    const f = () => { try { setGoal(assistantLifeGoalView()); } catch (_) {} };
    S.subs.add(f); S.load().then(f).catch(() => {});
    return () => { S.subs.delete(f); };
  }, []);
  const rf = homeRefreshOn();
  const near = typeof assistantLifeNearestReward === 'function' ? assistantLifeNearestReward(ids) : null;
  const reward = near
    ? <AluNextReward rest={near.remain} text={`${nameOf(near.id)}の仲良し度 Lv${near.nextLv}${near.opens.length ? ` → ${near.opens.join('・')}` : ''}`} />
    : <AluNextReward rest={null} text="見る・話す・贈るで仲良し度が上がると、ごほうびが届きます" />;
  // 📖 紹介(r1119-114 社長「家の上に📖ボタン」): 次のごほうびの右に置き、押すと助手全員の紹介の一覧(前の「📖 紹介」のタブと同じ物)を窓で開く
  const showHouseGuide = homeRefreshOn() && metSet.has('momosuke');
  const rewardText = near ? `${nameOf(near.id)}の仲良し度 Lv${near.nextLv}${near.opens.length ? ` → ${near.opens.join('・')}` : ''}` : '見る・話す・贈るで仲良し度が上がると、ごほうびが届きます';
  const head = rf ? <RfLifeReward rest={near ? near.remain : null} guide={showHouseGuide} onList={profileList ? () => setOpenProfile(true) : null} text={rewardText}/>
    : profileList || showHouseGuide ? (
    <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', flex: 'none' }} data-assistant-life-house-head>
      <div style={{ flex: 1, minWidth: 0 }}>{reward}</div>
      {showHouseGuide && <figure data-assistant-life-home-guide style={{ display: 'grid', justifyItems: 'center', alignContent: 'center', flex: '0 0 48px', margin: 0 }}>
        <img src={ASSISTANT_ENTRY_ART.momosukeFace} alt="" decoding="async" draggable={false} style={{ width: 40, height: 40, objectFit: 'contain' }} />
        <figcaption style={{ fontSize: 10, lineHeight: 1.15, whiteSpace: 'nowrap' }}>ももすけ</figcaption>
      </figure>}
      {profileList && <PlateButton thin data-assistant-life-house-profile aria-label="助手の紹介を見る" onClick={() => setOpenProfile(true)} style={{ flex: 'none', width: 64, minHeight: 0, alignSelf: 'stretch', padding: 0 }}>紹介</PlateButton>}
    </div>) : reward;
  const scene = (box) => {
    const landArt = box.wide && land;
    const width = rf ? Math.min(box.wide ? box.w : box.w + 24, 640) : assistantLifeTypedArtWidth(box, landArt);
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: box.wide ? '100%' : undefined, padding: rf ? (box.fill ? 0 : '6px 0 0') : '6px 0' }} data-assistant-life-top-house data-look={rf ? look : undefined}>
        <AssistantLifeHouseArt width={width} land={landArt} look={look} rooms={rooms} metSet={metSet} onOpen={onRoom} diary={diary} pop={false} onBoard={onBoard} life={life} peerSt={peerSt} v2 grid4={!landArt} typed artH={rf && box.wide ? box.h - 6 : 0} fillH={box.fill || 0} />
      </div>);
  };
  const g0 = unwatched[0];
  const kindGo = { watch: onWatch, talk: onTalk, give: onGive, play: onPlay };
  const items = ((diary && diary.items) || []).slice(-3).reverse();
  const total = ((diary && diary.items) || []).length;
  const face = (id) => (id && typeof AssistantFace === 'function' && typeof assistantById === 'function' && assistantById(id) ? <AssistantFace who={assistantById(id)} size={44} /> : '📝');
  // 結果の1枚(見る・贈る・話すの後。r1119-075 ⑤)。上がった数は場面の前に控えた点との差(読むだけ)
  let resultNode = null;
  if (result) {
    const now = typeof assistantLifeSceneSnap === 'function' ? assistantLifeSceneSnap(result.ids) : { peer: 0, me: null };
    const b = result.before || { peer: 0, me: null };
    const dPeer = Math.max(0, Math.round(now.peer - b.peer));
    const dMe = now.me != null && b.me != null ? Math.max(0, Math.round(now.me - b.me)) : 0;
    const gains = [...(dMe > 0 ? [{ icon: '💗', label: '仲良し度', v: dMe }] : []), ...(dPeer > 0 ? [{ icon: '🤝', label: '友情', v: dPeer }] : [])];
    const labels = typeof ASSISTANT_LIFE_GOAL_LABEL !== 'undefined' ? ASSISTANT_LIFE_GOAL_LABEL : {};
    const nextKind = ['watch', 'talk', 'give', 'play'].find(k => !(goal && goal.done && goal.done[k]) && (k !== 'watch' || unwatched.length));
    const next = nextKind
      ? { label: `次は ${labels[nextKind] || nextKind}`, onClick: () => { onResultClose(); kindGo[nextKind] && kindGo[nextKind](); } }
      : { label: '🏡 家に戻る', onClick: onResultClose };
    resultNode = (
      <div data-assistant-life-house-result>
        <AluResult title={result.title || '結果'} line={`${(result.ids || []).map(nameOf).join('・')}${gains.length ? '' : ' · 今日はもう上がりきっています'}`}
          gains={gains} next={next} onClose={onResultClose} />
      </div>);
  }
  // 見かた(初めての1回は自動で開く・あとは家のいちばん下の「❓ 見かた」から。段7の残り・2026-11-22)。黄色い札ではなく型の窓
  const guideNode = guideOn && !resultNode ? (
    <div data-assistant-life-guide data-assistant-life-typed-guide>
      <AluSheet title="❓ 助手ライフの見かた" gain="💗 仲良し度 · 🤝 友情" onClose={onGuideClose}>
        <div className="alu-t" style={{ marginBottom: 4 }}>助手と過ごすと得する場所です</div>
        <AluRow pic="👀" text="見る・話す・贈る・誘う" note="家で助手たちと過ごします。今日の目標は4つのうち3つで達成" />
        <AluRow pic="💗" text="仲良くなるとごほうび" note="ダイヤ・飾り枠・話し方・マスモンが届きます" />
        <AluRow pic="🎮" text="ほかの遊びも得になる" note={`モンヒロビートは券なし・カードはごほうび${typeof CARD_LIFE_UP_LABEL !== 'undefined' ? CARD_LIFE_UP_LABEL : 'アップ'}`} />
        {g0 && onWatch ? <div style={{ marginTop: 10 }}><AluGo onClick={() => { if (onGuideClose) onGuideClose(); onWatch(); }} data-assistant-life-guide-watch>👀 見てみる — {assistantLifeTypedGroupName(g0, nameOf)}の話</AluGo></div> : null}
      </AluSheet>
    </div>) : null;
  const profileNode = openProfile && profileList && !resultNode ? (
    <div data-assistant-life-house-profile-list>
      <AluSheet title="📖 助手紹介" onClose={() => setOpenProfile(false)}>
        <div style={{ margin: '0 -12px' }}>{profileList}</div>
        <AluBtn onClick={() => setOpenProfile(false)} data-assistant-life-house-profile-back style={{ width: '100%' }}>🏡 家に戻る</AluBtn>
      </AluSheet>
    </div>) : null;
  // 主ボタンより下に並ぶ物(今日あったこと・予定・みんなの今・見かた)と、7日のごほうび。「今のふたり」の画面(56-assistant-life-now.jsx)も、下に同じ物を並べる
  const daily = dailyCard ? <div data-assistant-life-typed-daily><PlateButton thin wide onClick={() => setOpenDaily(v => !v)} aria-expanded={openDaily}>{`7日のごほうび ${openDaily ? '▲' : '▼'}`}</PlateButton>{openDaily ? <div className="alu-card" style={{ marginTop: 8 }}>{dailyCard}</div> : null}</div> : null;
  const tail = (<>
      <div className="alu-card" data-assistant-life-typed-diary>
        <div className="alu-h">今日あったこと</div>
        {items.length ? <AssistantLifeDiaryList inHouse items={items} onScene={onRelView ? (tid, how) => onRelView(tid, how || null) : null}/>
          : <div className="alu-n" style={{ marginTop: 4 }}>まだありません。見る・話す・贈るをすると、ここに残ります</div>}
        {total > items.length ? <div style={{ marginTop: 6 }}><PlateButton thin wide onClick={onBoard} gain={`${total}件`}>全部見る</PlateButton></div> : null}
      </div>
      {planBand}
      <div className="alu-card" data-assistant-life-v2-status>
        <PlateButton thin wide onClick={() => setOpenNow(v => !v)} aria-expanded={openNow} gain={`${ids.length}人`}>{`みんなの今 ${openNow ? '▲' : '▼'}`}</PlateButton>
        {openNow ? ASSISTANT_LIFE_HOUSE_ORDER.filter(id => metSet.has(id)).map(id => {
          const w = assistantLifeWhereOf(life, id);
          const place = w ? assistantLifePlaceShow(w.place) : '家';
          const doing = w && typeof ASSISTANT_LIFE_DOINGS !== 'undefined' ? (ASSISTANT_LIFE_DOINGS[w.doing] || {}).label : '';
          return <AluRow key={id} pic={face(id)} text={nameOf(id)} note={`${place}${doing ? `で${doing}` : ''}`}
            action={<PlateButton thin onClick={() => onRoom(id)} data-assistant-life-v2-status-id={id}>部屋へ</PlateButton>} />;
        }) : null}
      </div>
      {onGuide && !(now && now.first) ? (
        <div data-assistant-life-typed-guide-row><PlateButton thin wide onClick={onGuide} data-assistant-life-guide-open>助手ライフの見かた</PlateButton></div>) : null}
    </>);
  // 「今のふたり」の最初の画面(印 assistantLifeNowHouse・56-assistant-life-now.jsx)。印が切なら now は null で、下の今の並びのまま
  if (now) return <AssistantLifeNowHouse {...now} onDaily={dailyCard ? () => setOpenDaily(true) : null} {...{ land, life, ids, metSet, look, peerSt, nameOf, tabs, tab, onTab, onBack, unwatched, onWatch, note, top, onGuide, onGive, onRoom, near }}
    houseScene={scene} more={<><RfLifeBase view={goal} onKind={(k) => { const f = kindGo[k]; if (f) f(); }} extra={tier ? `${tier.label} 友情×${tier.mult}` : null}/><RfLifeReward rest={near ? near.remain : null} text={rewardText}/>{daily}{tail}</>} onProfile={profileList ? () => setOpenProfile(true) : null} overlay={resultNode || profileNode || guideNode}/>;
  // 主ボタン: 厚い桃の板(手本の部屋の「話す」と同じ形・r1205-045)。上がる物は言葉で
  const goBtn = (
    <PlateButton tone="pink" wide className="alu-go-plate" style={{ flex: 'none' }} onClick={() => { if (g0 && onWatch) onWatch(); }} disabled={!g0} gain={g0 ? '友情+' : ''} data-alu-go data-assistant-life-today-act="watch">
      {g0 ? `${assistantLifeTypedGroupName(g0, nameOf)}を見る` : '次の時間に見られます'}
    </PlateButton>);
  // 背の低い縦(320×568 など)は、切り欠き(上47px・下34px)で帯とタブが太り、家の絵の下の主なボタンが最初の画面に入らない。
  //   主なボタンを「次のごほうび」のすぐ下(家の絵の上)へ(家の絵を小さくすると部屋の札が切れる・2026-11-22)
  const low = typeof window !== 'undefined' && window.innerHeight < 640 && window.innerWidth <= window.innerHeight;
  return (
    <AluFrame title="家" onBack={onBack} tab={tab} onTab={onTab} tabs={tabs} head={low ? <>{head}{rf ? <RfLifeBase go={goBtn}/> : goBtn}</> : head} scene={scene} overlay={resultNode || profileNode || guideNode} data-assistant-life-typed-house="1">
      {top}
      {note ? <div className="alu-card alu-t" data-assistant-life-note>{note}</div> : null}
      {rf ? <><RfLifeBase go={low ? null : goBtn} view={goal} onKind={(k) => { const f = kindGo[k]; if (f) f(); }} extra={tier ? `${tier.label} 友情×${tier.mult}` : null}/>
        {daily}</> : null}
      {rf || low ? null : goBtn}
      {rf ? null : <AluGoalCard view={goal} onKind={(k) => { const f = kindGo[k]; if (f) f(); }}
        extra={tier ? `${tier.label} 友情×${tier.mult}` : null}
        below={dailyCard ? (
          <div style={{ marginTop: 8 }} data-assistant-life-typed-daily>
            <PlateButton thin wide onClick={() => setOpenDaily(v => !v)} aria-expanded={openDaily}>{`7日のごほうび ${openDaily ? '▲' : '▼'}`}</PlateButton>
            {openDaily ? <div style={{ marginTop: 8 }}>{dailyCard}</div> : null}
          </div>) : null} />}
      {tail}
    </AluFrame>);
}

// ===== 助手ライフの作り直し 段8: 部屋を型に載せる(docs/spec/ASSISTANT_LIFE.md §5・配置図 overhaul-design/layout-room.png) =====
// 新UIの部屋(AssistantLifeRoomSheet の uiV2 の枝)だけ。中身の行動は部屋のシートの関数をそのまま使う(何も保存しない)。
// 並び: 💗 仲良し度(あと◯で次の Lv・🌡 調子・いまどこで何を)→ 部屋の絵 → 💬 話す(主なボタン)→ 🎁 贈る・🎉 誘う → その場所ならではの得 → もっと見る(見守る・おしゃべり・マスモン・予定・家具・詳しく)
// 部屋の絵(AssistantLifeRoomScene)とベッド・布団・寝顔(AssistantLifeRoomBed)の作りは変えない(11/20 の形・社長)。題は上の帯に出すので、絵の中の題は出さない。
// 目印は前の部屋と同じ名前(data-assistant-life-room-act・-room-do・-room-more・-roomview-close)。検査がそのまま押せる。
//   window.__mhAssistantLifeUntypedRoom … 検査だけが立てる印(段8 の前の部屋の並びを確かめる)。前の並びは段13 の片づけで消す
const assistantLifeTypedRoomOn = () => typeof AluFrame === 'function' && !(typeof window !== 'undefined' && window.__mhAssistantLifeUntypedRoom);

// 部屋の行: 左に絵・中に1行と注・右に押すボタン1つ。押せないときは注に「なぜ」を出す
// gain … 押すと上がる物(ボタンの字に添える。「💗+」「🤝💗+」)
const AssistantLifeRoomTypedRow = ({ k, icon, label, sub = '', go = '開く', gain = '', on = null, disabled = false, why = '' }) => {
  const off = disabled || typeof on !== 'function';
  // 絵文字の飾りは出さない(見た目の決まり §0b-5)。上がる物は言葉で(💗 → 仲良し度・🤝 → 友情)
  const gainText = String(gain || '').replace(/🤝💗\+?/, '友情+').replace(/💗\+?/, '仲良し度+').replace(/🤝\+?/, '友情+');
  return (
    <AluRow text={label} note={off && why ? why : sub}
      action={<AluBtn onClick={off ? undefined : on} disabled={off} data-assistant-life-room-act={k} data-assistant-life-room-do={k}>{go}{gainText && !off ? <span className="gain">{gainText}</span> : null}</AluBtn>} />);
};

// 部屋の副ボタン(贈る・誘う・もっと見る)。板のボタンの部品(41-game-buttons.jsx)が無い版では、前の丸いボタンで出す。
//   描画の中で作らない(2026-12-06 r1206-024 社長 iPhone「もっと見るが押せない」): 描画のたびに別の部品になってボタンが作り直され、
//   指が触れている間に枠の大きさが変わる(Safari の下のバーの出入りなど)と、離したときの押した扱いが消えていた
const AssistantLifeRoomTypedSub = ({ gain = '', children, ...rest }) => typeof PlateButton === 'function'
  ? <PlateButton thin wide gain={gain} {...rest}>{children}</PlateButton>
  : <AluBtn className="alu-btn quiet" style={{ width: '100%' }} {...rest}>{children}{gain ? <span className="gain">{gain}</span> : null}</AluBtn>;

function AssistantLifeRoomTyped({ id, who, land = false, tabs, tab = 'house', onTab, onBack, scene, lv = null, sleeping = false, statusLine = '',
  talk, give, play = [], hot = null, follow = null, rel = null, more = [], details = null, moreOpen = false, onMore, overlay = null,
  result = null, onResultClose, nextAfter = null }) {
  const [playOpen, setPlayOpen] = React.useState(false);
  // PC(2段組で背の高い画面)は場所に余裕があるので「もっと見る」を開いたまま出す(配置図・下の空きを残さない)。閉じれば閉じる。
  //   横のスマホ(高さ 600 未満)は開くと縦に3画面を超えるので畳む
  const [wideOpen, setWideOpen] = React.useState(() => typeof window !== 'undefined' && window.innerWidth >= ALU_WIDE_MIN && window.innerWidth > window.innerHeight * 1.15 && window.innerHeight >= 600);
  const open = moreOpen || wideOpen;
  const toggleMore = () => { if (open) { setWideOpen(false); if (moreOpen) onMore(); } else onMore(); };
  const pts = typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null;
  const next = Number.isFinite(pts) && typeof assistantBondNext === 'function' ? assistantBondNext(pts) : null;
  const hour = typeof timeOfDayJstParts === 'function' ? timeOfDayJstParts(Date.now()).h : new Date().getHours();
  const rf = homeRefreshOn();
  const head = rf ? <RfLifeLintel lv={lv} next={next} pts={pts} cond={<AluCond id={id} sleeping={sleeping} hour={hour} />} statusLine={statusLine} away={!!(scene && scene.props && scene.props.away)}/> : (
    <div className="alu-card" style={{ flex: 'none', padding: '6px 12px' }} data-assistant-life-room-head data-assistant-life-bond-road={lv != null ? lv : undefined}>
      <div className="alu-t" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px 8px' }}>
        {lv != null ? <span className="alu-nw">仲良し度 <b className="alu-h">Lv{lv}</b></span> : null}
        {lv != null ? <span className="alu-n alu-nw" data-assistant-life-bond-road-remain={next ? next.remain : undefined}>{next ? `あと ${next.remain} で Lv${next.level}` : '1番上まで来ました'}</span> : null}
        <AluCond id={id} sleeping={sleeping} hour={hour} />
      </div>
      {/* 塊の途中では折らない(「気分: ご機 / 嫌」と折れていた・2026-11-22 r1119-098)。区切りは記号でなく間(行の頭や終わりに「·」だけ残っていた・全点検 2026-12-05) */}
      {/* 状態の行はいつも2行ぶんの高さを取る(1行の助手と2行の助手で、下の絵の位置がずれない・見た目の決まり §13) */}
      {statusLine ? <div className="alu-n" style={{ marginTop: 0, minHeight: 30, display: 'flex', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', gap: '0 12px' }} data-assistant-life-room-where>{String(statusLine).split(' · ').map(x => x.replace(/^[^\p{L}\p{N}(]+/u, '')).filter(Boolean).map((x, i) => <span key={i} className="alu-nw">{x}</span>)}</div> : null}
    </div>);
  const playable = play.filter(p => !p.disabled && typeof p.on === 'function');
  let resultNode = null;
  if (result) {
    const now = typeof assistantLifeSceneSnap === 'function' ? assistantLifeSceneSnap(result.ids) : { peer: 0, me: null };
    const b = result.before || { peer: 0, me: null };
    const dPeer = Math.max(0, Math.round(now.peer - b.peer));
    const dMe = now.me != null && b.me != null ? Math.max(0, Math.round(now.me - b.me)) : 0;
    const gains = [...(dMe > 0 ? [{ icon: '💗', label: '仲良し度', v: dMe }] : []), ...(dPeer > 0 ? [{ icon: '🤝', label: '友情', v: dPeer }] : [])];
    const nx = nextAfter ? { label: nextAfter.label, onClick: () => { onResultClose(); nextAfter.on(); } } : { label: '部屋に戻る', onClick: onResultClose };
    resultNode = (
      <div data-assistant-life-room-result>
        <AluResult title={result.title || '結果'} line={`${(result.ids || []).map(x => (typeof assistantLifeName === 'function' ? assistantLifeName(x) : x)).join('・')}${gains.length ? '' : ' · 今日はもう上がりきっています'}`}
          gains={gains} next={nx} onClose={onResultClose} />
      </div>);
  }
  const playSheet = playOpen ? (
    <AluSheet title={`${who.name}を誘う`} gain="仲良し度・ごほうび" onClose={() => setPlayOpen(false)}>
      {play.map(p => <AssistantLifeRoomTypedRow key={p.k} {...p} on={p.on ? () => { setPlayOpen(false); p.on(); } : null} />)}
    </AluSheet>) : null;
  const sceneFn = (box) => (
    <div style={box.wide ? { position: 'relative', height: '100%' } : { position: 'absolute', inset: 0 }} data-assistant-life-roomview-typed-scene>{scene}</div>);
  return (
    <AluFrame title={`${who.name}の部屋`} onBack={onBack} backProps={{ 'data-assistant-life-close': undefined, 'data-assistant-life-roomview-close': '', 'data-assistant-life-room-close': '' }}
      tab={tab} onTab={onTab} tabs={tabs} head={head} scene={sceneFn} sceneFill={rf ? 0.56 : 0.44} overlay={resultNode || playSheet || overlay} data-assistant-life-typed-room={id}>
      {/* 新しい見た目(印): 押す物は、部屋のすぐ下の窓台にまとめる(42-refresh-h.jsx) */}
      {rf ? <RfLifeSill talk={talk} give={give} canPlay={!!playable.length} onPlay={() => setPlayOpen(true)} open={open} onMore={toggleMore}/> : null}
      {rel}
      {follow}
      {rf ? null : <>
      {/* ボタンは「板」(見た目の決まり §3・r1205-038): 主は厚い桃の板1つ、ほかは薄い板。絵文字は付けず、上がる物は字の後ろに小さく */}
      {typeof PlateButton === 'function' ? <PlateButton tone="pink" wide className="alu-go-plate" style={{ minHeight: 50, flex: 'none' }} gain={talk.disabled ? '' : '仲良し度+'} onClick={talk.on} disabled={!!talk.disabled} data-alu-go data-assistant-life-room-act="invite" data-assistant-life-room-do="invite">{talk.label}</PlateButton>
        : <AluGo onClick={talk.on} disabled={!!talk.disabled} data-assistant-life-room-act="invite" data-assistant-life-room-do="invite">{talk.label}{talk.disabled ? null : <span className="gain">仲良し度+</span>}</AluGo>}
      </>}
      {talk.disabled && talk.why ? <div className="alu-n" style={{ marginTop: -4 }}>{talk.why}</div> : null}
      {rf ? null : (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }} data-assistant-life-room-acts>
        <AssistantLifeRoomTypedSub onClick={give.on} disabled={!!give.disabled} data-assistant-life-room-act={give.k} data-assistant-life-room-do={give.k} gain={give.disabled ? '' : '仲良し度+'}>贈る</AssistantLifeRoomTypedSub>
        <AssistantLifeRoomTypedSub onClick={() => setPlayOpen(true)} disabled={!playable.length} data-assistant-life-room-act="play" data-assistant-life-room-do="play" gain={playable.length ? 'ごほうび' : ''}>誘う</AssistantLifeRoomTypedSub>
      </div>)}
      {give.disabled && give.why ? <div className="alu-n" style={{ marginTop: -4 }}>贈る: {give.why}</div> : null}
      {hot ? <div className="alu-card" data-assistant-life-room-hot>{hot}</div> : null}
      {/* 丸いボタンには短い言葉だけ(中身の一覧を詰めて両端が切れていた・§9)。開いたときだけ札で囲む */}
      {rf ? null : <div style={{ flex: 'none' }}><AssistantLifeRoomTypedSub onClick={toggleMore} aria-expanded={open} data-assistant-life-room-more>{open ? '閉じる ▲' : 'もっと見る ▼'}</AssistantLifeRoomTypedSub></div>}
      {open ? <div className="alu-card" data-assistant-life-room-do-list><div data-assistant-life-room-more-list>{more.map(m => <AssistantLifeRoomTypedRow key={m.k} {...m} />)}{details}</div></div> : null}
    </AluFrame>);
}

// 部屋の「詳しく」の行(型の字の段だけ)。中身は前の部品(AssistantLifeGiftLikesRow・AssistantMasmonNoteRoomLink・AssistantLifeChekiRow)と同じ数え方
function AssistantLifeRoomTypedLikes({ id }) {
  const st = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  if (!st || typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled()) return null;
  const gifts = [...assistantLifeGiftKinds(), ...(assistantLifeSoloOn() ? assistantLifeSoloDefs() : [])].filter(g => g.key !== 'monplush').map(g => assistantLifeGiftOf(g.kind)).filter(Boolean);
  const known = gifts.filter(g => assistantLifeGiftKnown(id, g.key, st)).length;
  const told = ((st.likes && st.likes.told) || []).filter(x => x.who === id).slice(-1)[0] || null;
  const hint = told ? assistantLifeGiftHintLine(id, told.key) : null;
  const mark = { like: '💗', bad: '💧', unknown: '?' };
  return (
    <div data-assistant-life-gift-likes={id}>
      <AluRow text="贈り物の好み" note={`${gifts.length}種類のうち ${known} 分かった`}
        action={hint ? <AluBtn onClick={() => assistantLifeGiftToldSeen(id)} data-assistant-life-gift-told={told.key}>閉じる</AluBtn> : null} />
      {hint ? <div className="alu-n" style={{ marginBottom: 4 }}>{hint.t}</div> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {gifts.map(g => { const s = assistantLifeGiftShownLike(id, g.key, st); return (
          <span key={g.key} className={`alu-chip${s === 'like' ? ' ok' : ''}`} data-assistant-life-gift-like={`${g.key}:${s}`} title={`${g.name} ${ASSISTANT_LIFE_GIFT_LABEL[s]}`}>{g.emoji}{mark[s] || ''}</span>); })}
      </div>
    </div>);
}
function AssistantLifeRoomTypedCheki({ id }) {
  const st = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  const days = (st && st.cheki && st.cheki[String(id)]) || [];
  if (!days.length) return null;
  return <div data-assistant-life-cheki={id}><AluRow text={`チェキ ${days.length}枚`} note={`1番新しい日 ${String(days[days.length - 1]).slice(5).replace('-', '/')}`} /></div>;
}

// ===== 助手ライフの作り直し 段10: 友情を型に載せる(docs/progress/assistant-life/step10-friendship/・2026-11-22 社長 r1119-099 は案A 型どおり) =====
// 新UI の「🤝 友情」のタブだけ。旧UI は今のまま(段13 で片づけ)。何も保存しない(見る・引き合わせるは家の部品と同じ関数)。
// 並び: 関係図(場面の絵・画面の3割。線は Lv3 から・線を押すとその2人の思い出アルバム)→ 主なボタン(いちばん友情Lv が上がりそうな2人がいる組を 👀 見る)
//   → もうすぐ Lv が上がるペア(4組・あと◯の棒・いっしょにいて見ていない組は「見る」、ほかは「会わせる」= 引き合わせる)
//   → 🤝 引き合わせる(窓)→ 💗 ごほうびの道のり(窓)→ 🗺 全部のペアと思い出アルバム(窓・前の関係図の部品)
// 「見る」は組ごとに1回(assistantLifeWatch は組の印で覚える)。組の中の2人だけを別に見ると同じ組を2回見られるので、主なボタンは2人がいる組を見る
const ASSISTANT_LIFE_FRIEND_LINE = (lv) => (lv >= 11 ? '#f0abfc' : lv >= 9 ? '#fde68a' : lv >= 7 ? '#fcd34d' : lv >= 5 ? '#f9a8d4' : lv >= 4 ? '#c4b5fd' : '#93c5fd');
// 友情Lv の次の段まで(読むだけ)。{ pts, lv, stage, next, nextLv, nextName, need, rate }
const assistantLifeFriendStep = (st, a, b) => {
  const pts = typeof assistantPeerPoints === 'function' ? assistantPeerPoints(st, a, b) : 0;
  const lv = typeof assistantPeerLevelOf === 'function' ? assistantPeerLevelOf(pts) : 1;
  const levels = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : [];
  const cur = levels.find(s => s.level === lv) || null;
  const nx = levels.find(s => s.level === lv + 1) || null;
  const stageName = (s) => (s ? (typeof assistantPeerStageName === 'function' ? assistantPeerStageName(s) : s.name) : '');
  const from = cur ? cur.min : 0;
  return { a, b, pk: assistantLifePairKey(a, b), pts, lv, stage: stageName(cur), nextLv: nx ? nx.level : null, nextName: stageName(nx), need: nx ? Math.max(1, nx.min - pts) : 0,
    rate: nx ? Math.max(0, Math.min(1, (pts - from) / Math.max(1, nx.min - from))) : 1 };
};
// 関係図(場面の絵): 8人を輪に置き、Lv3 からの線(色・太さ = Lv)。hot の2人は黄色の縁。線を押すと onPair([a, b])
function AssistantLifeFriendGraph({ ids, st, hot = null, onPair }) {
  const n = ids.length;
  const pos = Object.fromEntries(ids.map((id, i) => { const t = -Math.PI / 2 + (2 * Math.PI * i) / n; return [id, [50 + 38 * Math.cos(t), 50 + 37 * Math.sin(t)]]; }));
  const lines = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = ids[i], b = ids[j]; const lv = assistantPeerLevel(st, a, b);
    if (lv >= 3) lines.push({ a, b, lv, hot: !!(hot && hot.includes(a) && hot.includes(b)) });
  }
  // 図が低いとき(幅320の縦など・高さ240px未満)は、となりの顔と名前の箱が重なった(2026-12-08 夜の全検査)。顔と名前を少し小さくする
  const gRef = React.useRef(null);
  const [small, setSmall] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = gRef.current; if (!el) return undefined;
    const measure = () => { const h = el.getBoundingClientRect().height; if (h > 0) setSmall(h < 240); };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    return () => { if (ro) ro.disconnect(); };
  }, []);
  const rf = homeRefreshOn();
  const fz = rf ? (small ? 32 : 46) : small ? 24 : 34;
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 14, background: 'radial-gradient(circle at 50% 45%,#2b2552,#151130)', overflow: 'hidden' }} data-rfl-graph={rf ? '1' : undefined}>
    {/* 輪が横に伸びて顔が離れすぎないよう、図は 横:縦 = 1.4:1 までに収める(PC・横の広い枠) */}
    <div ref={gRef} data-assistant-life-friend-graph data-assistant-life-friend-graph-small={small ? '1' : undefined} style={{ position: 'relative', height: '100%', maxHeight: 420, aspectRatio: '1.4 / 1', maxWidth: '100%' }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {lines.map(l => { const [x1, y1] = pos[l.a], [x2, y2] = pos[l.b]; return (
          <g key={`${l.a}-${l.b}`} data-assistant-life-friend-line={assistantLifePairKey(l.a, l.b)} style={{ cursor: 'pointer' }} onClick={() => onPair && onPair([l.a, l.b])}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="22" vectorEffect="non-scaling-stroke" />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ASSISTANT_LIFE_FRIEND_LINE(l.lv)} strokeWidth={l.hot ? 5 : Math.min(5, 1.5 + (l.lv - 3) * 0.6)} strokeLinecap="round" vectorEffect="non-scaling-stroke" strokeDasharray={l.hot ? '2 6' : undefined} opacity={l.hot ? 1 : 0.85} />
          </g>); })}
      </svg>
      {ids.map(id => { const on = !!(hot && hot.includes(id)); return (
        <div key={id} aria-hidden="true" style={{ position: 'absolute', left: `${pos[id][0]}%`, top: `${pos[id][1]}%`, transform: 'translate(-50%,-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none' }}>
          <div style={{ width: fz, height: fz, borderRadius: '50%', overflow: 'hidden', border: `2px solid ${on ? '#fde047' : '#fff'}`, boxShadow: on ? '0 0 0 3px #fde04766' : 'none', background: '#312e5a' }}>
            {typeof AssistantFace === 'function' && assistantById(id) ? <AssistantFace who={assistantById(id)} size={fz - 4} /> : null}
          </div>
          <b className="alu-nw" style={{ fontSize: small ? 10 : 11, lineHeight: small ? '13px' : undefined, color: '#fff', background: '#151130e6', borderRadius: 999, padding: small ? '0 4px' : '0 6px', marginTop: 1 }}>{assistantLifeName(id)}</b>
        </div>); })}
    </div>
    </div>);
}

function AssistantLifeFriendsTyped({ life, ids, metIds, peerSt, nameOf, tabs, tab = 'friends', onTab, onBack, unwatched = [], onWatch, onReplay = null,
  peerItems = null, onUseItem = null, onGivePair = null, onRoom = null, result = null, onResultClose }) {
  const [albumPair, setAlbumPair] = React.useState(null);
  const [sheet, setSheet] = React.useState(null); // 'intro' | 'road' | 'all'
  const meeting = useAssistantLifeMeeting();
  const st = peerSt || { bond: {} };
  const list = (metIds || []).filter(id => ids.includes(id));
  // 見ていない組(家の「見る」と同じ)の中の2人と、ほかの組の2人
  const groupOf = {};
  for (const g of unwatched || []) { const m = (g.ids || []).filter(id => list.includes(id)); for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) groupOf[assistantLifePairKey(m[i], m[j])] = g; }
  const steps = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) steps.push(assistantLifeFriendStep(st, list[i], list[j]));
  const open = steps.filter(s => s.nextLv);
  const best = open.filter(s => groupOf[s.pk]).sort((x, y) => x.need - y.need)[0] || null;
  const soon = open.filter(s => !best || s.pk !== best.pk).sort((x, y) => x.need - y.need).slice(0, 4);
  const introNext = meeting.next;
  const introduce = s => meeting.reserve([s.a, s.b]);
  const meetWord = s => (introNext && introNext.pair === s.pk ? '予約済み' : '会わせる');
  const duo = (s) => (
    <div style={{ display: 'flex' }} aria-hidden="true">
      {[s.a, s.b].map((id, k) => <div key={id} style={{ width: 30, height: 30, borderRadius: '50%', overflow: 'hidden', border: '2px solid #fff', background: '#312e5a', marginLeft: k ? -10 : 0 }}>{typeof AssistantFace === 'function' && assistantById(id) ? <AssistantFace who={assistantById(id)} size={26} /> : null}</div>)}
    </div>);
  // 棒は単色(見た目の決まり §0b-3: グラデーションは主ボタンと見せ場だけ)
  const bar = (s) => <div style={{ height: 6, borderRadius: 3, background: '#3b3566', overflow: 'hidden', marginTop: 4 }}><i style={{ display: 'block', height: '100%', width: `${Math.round(s.rate * 100)}%`, background: '#f9a8d4' }} /></div>;
  // 行(束7・r1206-010): 札の中の白い丸ボタンの羅列をやめ、2人の顔 + 名前 + 薄い板の行を区切り線で並べる(町の場所の窓と同じ形)。押した先・目印は前のまま
  const pairRow = (s) => {
    const g = groupOf[s.pk];
    return (
      <div key={s.pk} className="alu-fr-row" data-assistant-life-friends-pair={s.pk}>
        {duo(s)}
        <div style={{ minWidth: 0 }}>
          <div className="alu-t alu-nw" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{nameOf(s.a)}と{nameOf(s.b)}</div>
          <div className="alu-n" style={JA_WRAP_STYLE}>{jaWrap(`あと${s.need}でLv${s.nextLv}「${s.nextName}」`)}</div>{/* 段の名前は決まった言葉なので切らずに折る(320 で「話し…」と切れていた) */}
          {bar(s)}
        </div>
        {g ? <PlateButton thin style={{ '--pl-edge': '#f9a8d4', '--pl-face': '#4a2340', '--pl-face2': '#3b1a33' }} onClick={() => onWatch && onWatch(g)}>見る</PlateButton>
          : <PlateButton thin disabled={!!introNext} onClick={() => introduce(s)}>{meetWord(s)}</PlateButton>}
      </div>);
  };
  const goLabel = best ? `${assistantLifeTypedGroupName(groupOf[best.pk], nameOf)}を見る` : 'いま見られる組はありません';
  const goGain = best ? `あと${best.need}でLv${best.nextLv}` : '';
  let resultNode = null;
  if (result) {
    const now = typeof assistantLifeSceneSnap === 'function' ? assistantLifeSceneSnap(result.ids) : { peer: 0, me: null };
    const b = result.before || { peer: 0, me: null };
    const dPeer = Math.max(0, Math.round(now.peer - b.peer));
    const dMe = now.me != null && b.me != null ? Math.max(0, Math.round(now.me - b.me)) : 0;
    const gains = [...(dMe > 0 ? [{ icon: '💗', label: '仲良し度', v: dMe }] : []), ...(dPeer > 0 ? [{ icon: '🤝', label: '友情', v: dPeer }] : [])];
    resultNode = (
      <div data-assistant-life-friends-result>
        <AluResult title={result.title || '結果'} line={`${(result.ids || []).map(nameOf).join('・')}${gains.length ? '' : ' · 今日はもう上がりきっています'}`}
          gains={gains} next={{ label: '友情に戻る', onClick: onResultClose }} onClose={onResultClose} />
      </div>);
  }
  const sheetNode = sheet === 'intro' ? (
    <AluSheet title="引き合わせる" gain="友情(一緒に過ごしやすくなる)" onClose={() => setSheet(null)}>
      {typeof AssistantLifeIntroduceCard === 'function' ? <AssistantLifeIntroduceCard ids={list} life={life} /> : null}
    </AluSheet>)
    : sheet === 'road' ? (
      <AluSheet title="ごほうびの道のり" gain="仲良し度(あなたと助手)" onClose={() => setSheet(null)}>
        {typeof AssistantLifeRewardRoad === 'function' ? <AssistantLifeRewardRoad ids={list} peerSt={peerSt} nameOf={nameOf} onRoom={(id) => { setSheet(null); onRoom && onRoom(id); }} /> : null}
      </AluSheet>)
    : sheet === 'all' ? (
      <AluSheet title="全部のペアと思い出アルバム" gain="友情Lv" onClose={() => setSheet(null)}>
        {typeof AssistantPeerMap === 'function' ? <AssistantPeerMap metIds={metIds} onReplay={(t) => { setSheet(null); onReplay && onReplay(t); }} peerItems={peerItems} onUseItem={onUseItem} v2 onGivePair={onGivePair ? pair => { setSheet(null); onGivePair(pair); } : null} /> : null}
      </AluSheet>)
    : null;
  return (
    <AluFrame title="友情" onBack={onBack} tab={tab} onTab={onTab} tabs={tabs} data-assistant-life-typed-friends="1" data-rfl-full={homeRefreshOn() ? '1' : undefined} {...(homeRefreshOn() ? { sceneH: 380, sceneMax: 0.42 } : {})}
      scene={<AssistantLifeFriendGraph ids={list} st={st} hot={best ? [best.a, best.b] : null} onPair={setAlbumPair} />}
      overlay={<>{resultNode || sheetNode}{albumPair && typeof AssistantPeerAlbum === 'function' ? <AssistantPeerAlbum pair={albumPair} onClose={() => setAlbumPair(null)} onReplay={(t) => { setAlbumPair(null); onReplay && onReplay(t); }} peerItems={peerItems} onUseItem={onUseItem} onGivePair={onGivePair ? (p) => { setAlbumPair(null); onGivePair(p); } : null} /> : null}</>}>
      <style>{`.alu-fr-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;column-gap:8px;margin-bottom:2px}.alu-fr-h i{font-style:normal}@media(max-width:359px){.alu-fr-h i{display:none}}
.alu-fr-row{display:grid;grid-template-columns:50px minmax(0,1fr) auto;align-items:center;column-gap:10px;padding:8px 0;border-top:1px solid #ffffff14}
.alu-fr-row .mhg-plate{min-width:76px;padding:0 10px;letter-spacing:0}
.alu-fr-more{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.alu-fr-more .mhg-plate{padding:0 6px;letter-spacing:0;font-size:12.5px}`}</style>
      <div className={homeRefreshOn() ? 'rfl-base' : undefined} style={homeRefreshOn() ? undefined : { display: 'contents' }}>
      <PlateButton tone="pink" wide className="alu-go-plate" style={{ flex: 'none' }} data-alu-go data-assistant-life-friends-go disabled={!best} gain={goGain}
        onClick={() => best && onWatch && onWatch(groupOf[best.pk])}>{goLabel}</PlateButton>
      </div>
      {soon.length ? (
        <div className="alu-card" data-assistant-life-friends-soon>
          {/* 会わせると始まる時刻は見出しの右へ(1行足すと、縦の画面で「会わせる」が下のタブに隠れる。2026-12-26) */}
          <div className="alu-h alu-fr-h"><span>もうすぐ Lv が上がるペア</span><span className="alu-n" role="status" data-assistant-life-friends-note>{meeting.error || <><i>{introNext ? '予約済み ' : '会わせると '}</i>{meeting.time}から</>}</span></div>
          {homeRefreshOn() ? <div className="rfl-pairs">{soon.map(x => <RfLifePair key={x.pk} s={x} nameOf={nameOf} watch={!!groupOf[x.pk]} go={groupOf[x.pk] ? '見る' : meetWord(x)} disabled={!groupOf[x.pk] && !!introNext} onGo={() => (groupOf[x.pk] ? onWatch && onWatch(groupOf[x.pk]) : introduce(x))}/>)}</div> : soon.map(pairRow)}
          <div className="alu-n alu-nw" style={{ marginTop: 4 }}>線の色・太さは友情Lv。線を押すと思い出</div>
        </div>) : null}
      {/* 下の3つ(束7): 絵文字の丸枠 + 題 + 説明 + 白い丸ボタンの行をやめ、薄い板の2段(全幅1つ + 小さい板2つ。マスモンのタブと同じ形) */}
      <PlateButton thin wide data-assistant-life-friends-all onClick={() => setSheet('all')} gain="28組">全部のペアと思い出</PlateButton>
      <div className="alu-fr-more">
        <PlateButton thin data-assistant-life-friends-intro onClick={() => setSheet('intro')}>引き合わせる</PlateButton>
        <PlateButton thin data-assistant-life-friends-road onClick={() => setSheet('road')}>ごほうびの道のり</PlateButton>
      </div>
    </AluFrame>);
}

// 段12: 新UIの下のタブ5つ目「🐾 マスモン」(社長 2026-11-22 案A「型どおり」・r1119-075 ①・docs/progress/assistant-life/step12-masmon/)
//   並び: 顔の列で助手を選ぶ → いるマスモンの札(大・勇者モン)→ 主なボタン「📣 ◯◯を応援する」(応援できない時間は「👀 ◯◯のマスモンを見る」)
//   → 1行「🔒 あと仲良し度 ◯Lv で次のマスモン」→ 育成ノート・編成とデッキ(今のシート)・次に迎えてほしいマスモンを伝える・📖 ◯◯のこと(紹介の窓)
//   応援は今の口 assistantMasmonCheer(得も回数も今のまま)。何も新しく保存しない
function AssistantLifeMasmonTyped({ ids = [], tabs, tab = 'masmon', onTab, onBack, bondLvOf = null, onSheet = null }) {
  const amgSt = typeof useAmgState === 'function' ? useAmgState() : null;
  const save = typeof useAssistantMasmonSave === 'function' ? useAssistantMasmonSave() : null;
  const [sel, setSel] = React.useState(null);
  const [ask, setAsk] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [profileId, setProfileId] = React.useState(null);
  const giftSt = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null; // 紹介の窓の好み(前の紹介ページと同じ)
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    let alive = true;
    (async () => { try { if (typeof ASSISTANT_MASMON_STORE !== 'undefined') await ASSISTANT_MASMON_STORE.load(); } catch (_) {} if (alive) setTick(n => n + 1); })();
    const subs = [typeof AMGC_STORE !== 'undefined' ? AMGC_STORE : null, typeof AMGT_STORE !== 'undefined' ? AMGT_STORE : null].filter(Boolean);
    const f = () => setTick(n => n + 1); subs.forEach(s => s.subs && s.subs.add(f));
    return () => { alive = false; subs.forEach(s => s.subs && s.subs.delete(f)); };
  }, []);
  const nameOf = (id) => (typeof assistantLifeName === 'function' ? assistantLifeName(id) : id);
  const planOf = (id) => { try { return typeof assistantMasmonPlanOf === 'function' ? assistantMasmonPlanOf(id) : null; } catch (_) { return null; } };
  const list = ids.filter(id => { const p = planOf(id); return p && assistantMasmonTeam(p).length; });
  const infoOf = (id) => { try { return typeof assistantMasmonTrainRowInfo === 'function' ? assistantMasmonTrainRowInfo(id) : null; } catch (_) { return null; } };
  const cur = sel && list.includes(sel) ? sel : (list.find(id => (infoOf(id) || {}).canCheer) || list[0] || null);
  React.useEffect(() => { if (cur && typeof amgTick === 'function') void amgTick(cur); }, [cur]);
  const rf = homeRefreshOn();
  const frame = (children, overlay = null, extra = {}) => (
    <AluFrame title="マスモン" onBack={onBack} tab={tab} onTab={onTab} tabs={tabs} overlay={overlay} data-assistant-life-typed-masmon="1" {...extra}>{children}</AluFrame>);
  if (!cur) return frame(<div className="alu-card alu-t" data-assistant-life-masmon-none>仲良くなった助手は、自分のマスモンを育てます。家で助手と話してみましょう。</div>);
  const p = planOf(cur);
  const team = assistantMasmonTeam(p);
  const t = team.find(x => x.lead) || team[0];
  const m = typeof assistantMasmonMon === 'function' ? assistantMasmonMon(t.monster) : null;
  const info = infoOf(cur);
  const ge = typeof amgOn === 'function' && amgOn() && typeof amgEntryOf === 'function' ? amgEntryOf(cur, t, amgSt || (typeof AMG_STORE !== 'undefined' ? AMG_STORE.state : null)) : null;
  const bars = ge && typeof AMG_STATS !== 'undefined'
    ? AMG_STATS.map(([k, label]) => [k, label, Math.max(0, Math.min(1, ge.st[k] / AMG_MAX))])
    : (() => { const st = assistantMasmonStats(t) || {}; return ASSISTANT_MASMON_STAT_LABEL.map(([k, label]) => [k, label, Math.max(0, Math.min(1, st[k] || 0))]); })();
  const waiting = typeof assistantMasmonWaiting === 'function' ? assistantMasmonWaiting(p, save || undefined) : [];
  const waitNext = waiting.slice().sort((a, b) => (a.welcome || 0) - (b.welcome || 0))[0] || null;
  const lv = bondLvOf ? Number(bondLvOf(cur)) : NaN;
  const nextLine = !waitNext ? null : Number.isFinite(lv) && waitNext.welcome > lv
    ? `🔒 あと仲良し度 ${waitNext.welcome - lv}Lv で、${nameOf(cur)}が次のマスモンを迎えます`
    : `💗 ${nameOf(cur)}が次のマスモンを迎えられます(「見る」から)`;
  const nowText = info && info.today ? `🔥 今日は${info.today.kind || '修行'}${info.today.main ? `(${info.today.main})` : ''}` : info && info.last ? `📒 前の修行: ${info.last.nick}` : '';
  // 高さの低い画面(スマホの横)は、主なボタンが最初の画面に入るよう絵を小さく・棒を3列に
  const short = typeof window !== 'undefined' && window.innerHeight < 500;
  const cheer = () => {
    // 上がった 💗 は前後の差で出す(仲良し度の上がり方の倍率が乗るため、応援の決まりの +5 と違うことがある)
    const pts = () => { try { const v = typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(cur) : null; return Number.isFinite(v) ? v : null; } catch (_) { return null; } };
    const before = pts();
    const r = typeof assistantMasmonCheer === 'function' ? assistantMasmonCheer(cur) : { ok: false };
    const after = pts();
    const gain = before != null && after != null ? Math.max(0, Math.round(after - before)) : (r && r.bond) || 0;
    if (r && r.ok) setResult({ line: r.tech ? `${r.nick}の「${r.tech}」の熟練 ${r.from}→${r.to}` : `${r.nick}を応援した`, bond: gain, left: r.left });
    else setResult({ line: (r && r.why && r.why !== 'off') ? r.why : 'いまは応援できません', bond: 0, left: null });
  };
  const canCheer = !!(info && info.canCheer);
  const cheerWhy = !canCheer && info && info.why ? `📣 応援は、${info.why.replace(/^モンヒロバトルにいるときにできます$/, `${nameOf(cur)}がモンヒロバトルにいるときにできます`)}` : '';
  const resultNode = result ? (
    <div data-assistant-life-masmon-result>
      <AluResult title="📣 応援した" line={result.line} gains={result.bond ? [{ icon: '💗', label: '仲良し度', v: result.bond }] : []}
        next={{ label: typeof assistantMasmonTrainWatchOpen === 'function' ? '👀 修行を見る' : '🐾 マスモンに戻る', onClick: () => { setResult(null); if (typeof assistantMasmonTrainWatchOpen === 'function') assistantMasmonTrainWatchOpen(cur); } }}
        onClose={() => setResult(null)} />
    </div>) : null;
  const overlay = (<>
    {resultNode}
    {ask && typeof AssistantMasmonAskSheet === 'function' && typeof assistantById === 'function' ? <AssistantMasmonAskSheet who={assistantById(cur)} from="welcome" onClose={() => setAsk(false)} /> : null}
    {typeof AssistantMasmonTrainWatchHost === 'function' ? <AssistantMasmonTrainWatchHost /> : null}
    {typeof AssistantMasmonNoteHost === 'function' ? <AssistantMasmonNoteHost /> : null}
    {profileId && typeof AssistantLifeProfileSheet === 'function' ? <AssistantLifeProfileSheet id={profileId} bondLevelOf={bondLvOf} giftSt={giftSt} onMasmon={() => setProfileId(null)} onClose={() => setProfileId(null)} /> : null}
  </>);
  // r1205-045(手本の部屋にならう): マスモンの絵を主役に大きく・持ち主は名前の札でなく顔の印・説明の行は板のボタンに。押した先・目印は前のまま
  const owner = typeof assistantById === 'function' ? assistantById(cur) : null;
  const tall = typeof window !== 'undefined' && window.innerHeight >= 740 && window.innerWidth < ALU_WIDE_MIN; // 背の高い縦は絵を真ん中に大きく(下を空けない)
  const picBox = short ? 76 : tall ? 'min(58vw, 236px)' : 'min(42vw, 168px)';
  const bare = (x) => String(x || '').replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');
  // 能力の棒: 背の低い横の画面は名前の右に3列(主ボタンを最初の画面に入れる・前と同じ)、ほかは札の下に2列
  const barsNode = (
    <div className="alu-mm-bars" data-assistant-life-masmon-bars style={short ? { gridTemplateColumns: '1fr 1fr 1fr', marginTop: 4 } : undefined}>
      {bars.map(([k, label, v]) => (
        <div key={k}>{label}<i><b style={{ width: `${Math.round(v * 100)}%` }} /></i></div>))}
    </div>);
  const whoNode = (
    <div className="alu-mm-who" data-assistant-life-masmon-who>
      {list.map(id => (
        <button key={id} type="button" aria-label={`${nameOf(id)}のマスモン`} aria-pressed={id === cur} data-assistant-life-masmon-pick={id} onClick={() => { setSel(id); setResult(null); }}>
          {typeof AssistantFace === 'function' && assistantById(id) ? <AssistantFace who={assistantById(id)} size={40} /> : null}
        </button>))}
    </div>);
  const cardNode = (
    <div className="alu-card" data-assistant-life-masmon-card={t.monster} style={{ flex: 'none' }}>
      <div className="alu-mm-hero" style={tall ? { flexDirection: 'column', alignItems: 'center', textAlign: 'center' } : undefined}>
        <button type="button" className="alu-mm-pic" aria-label={`${t.nick}を詳しく見る`} onClick={() => onSheet && onSheet(cur)} style={{ width: picBox, height: picBox }}>
          {typeof AssistantMasmonPic === 'function' ? <AssistantMasmonPic t={t} size={short ? 70 : tall ? 212 : 150} /> : null}
          {owner && typeof AssistantFace === 'function' ? <span className="own" aria-hidden="true"><AssistantFace who={owner} size={tall ? 44 : 32} accent={owner.accent} /></span> : null}
        </button>
        <div style={{ flex: 1, minWidth: 0, width: tall ? '100%' : undefined }}>
          <div className="alu-n" style={{ color: '#f9a8d4', fontWeight: 900 }}>{nameOf(cur)}のマスモン</div>
          <div className="alu-h" style={{ margin: '2px 0 0', fontSize: tall ? 22 : 18, lineHeight: 1.2, overflowWrap: 'anywhere' }}>{t.nick}</div>
          <div className="alu-n" style={{ marginTop: 2, ...JA_WRAP_STYLE }}>{jaWrap(`${m ? m.name : ''} Lv.${t.lv}`)}{tall || short ? '・' : <br/>}{jaWrap(String(t.grow || ''))}</div>
          {nowText ? <div className="alu-t" style={{ marginTop: 4, ...JA_WRAP_STYLE }}>{jaWrap(bare(nowText))}</div> : null}
          {short ? barsNode : null}
        </div>
      </div>
      {short ? null : barsNode}
    </div>);
  const actNode = (<>
    <PlateButton tone="pink" wide className="alu-go-plate" style={{ flex: 'none' }} data-alu-go data-assistant-life-masmon-go onClick={canCheer ? cheer : () => onSheet && onSheet(cur)} gain={canCheer ? `あと${info.left}回` : ''}>
      {canCheer ? `${t.nick}を応援する` : `${nameOf(cur)}のマスモンを見る`}
    </PlateButton>
    {cheerWhy ? <div className="alu-n" style={{ marginTop: -2, ...JA_WRAP_STYLE }} data-assistant-life-masmon-why>{jaWrap(bare(cheerWhy))}</div> : null}
    {nextLine ? <div className="alu-n" style={JA_WRAP_STYLE} data-assistant-life-masmon-next>{jaWrap(bare(nextLine))}</div> : null}
  </>);
  return frame(<>
    <style>{`.alu-mm-who{flex:none;display:flex;gap:4px;overflow-x:auto;padding:2px 0 4px;scrollbar-width:none}
.alu-mm-who::-webkit-scrollbar{display:none}
.alu-mm-who button{flex:none;width:44px;height:44px;border-radius:50%;padding:0;overflow:hidden;background:#312e5a;border:2px solid #475569}
.alu-mm-who button[aria-pressed="true"]{border-color:#fde047;box-shadow:0 0 0 2px #fde04766}
.alu-mm-hero{flex:none;display:flex;gap:12px;align-items:flex-start}
.alu-mm-pic{position:relative;flex:none;border-radius:16px;border:2px solid #4c4580;background:#262250;padding:0;display:flex;align-items:center;justify-content:center;overflow:visible;box-shadow:0 3px 0 #0c1020}
.alu-mm-pic .own{position:absolute;right:-6px;bottom:-6px;border-radius:50%;box-shadow:0 0 0 2px #1e1a36}
.alu-mm-bars{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;margin-top:8px}
.alu-mm-bars>div{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;color:#cbd5e1;white-space:nowrap}
.alu-mm-bars i{flex:1;height:6px;border-radius:3px;background:#3b3566;overflow:hidden}
.alu-mm-bars b{display:block;height:100%;background:#fb923c}
.alu-mm-more{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:6px}
.alu-mm-more .mhg-plate{padding:0 6px;letter-spacing:0;font-size:12.5px}`}</style>
    {rf ? <div className="rfl-base" data-assistant-life-masmon-card={t.monster}>{barsNode}{actNode}</div> : <>{whoNode}{cardNode}{actNode}</>}
    <PlateButton thin wide data-assistant-life-masmon-open="sheet" onClick={() => onSheet && onSheet(cur)} gain={`${team.length}体${waiting.length ? `・まだ${waiting.length}体` : ''}`}>育ち方・編成・デッキ</PlateButton>
    {(() => {
      const more = [
        typeof amgpOn === 'function' && amgpOn() && typeof assistantMasmonNoteOpen === 'function' ? <PlateButton key="note" thin data-assistant-life-masmon-open="note" onClick={() => assistantMasmonNoteOpen(cur)}>育成ノート</PlateButton> : null,
        p.v2 && waiting.length && typeof AssistantMasmonAskSheet === 'function' ? <PlateButton key="ask" thin data-assistant-life-masmon-open="ask" onClick={() => setAsk(true)}>迎えてほしい</PlateButton> : null,
        typeof AssistantLifeProfileSheet === 'function' && giftSt ? <PlateButton key="profile" thin data-assistant-life-masmon-open="profile" onClick={() => setProfileId(cur)}>{`${nameOf(cur)}のこと`}</PlateButton> : null,
      ].filter(Boolean);
      return more.length ? <div className="alu-mm-more" style={{ '--n': more.length }}>{more}</div> : null;
    })()}
  </>, overlay, rf ? { 'data-rfl-full': '1', sceneH: 400, sceneMax: tall ? 0.46 : 0.36, head: <div className="rfl-lintel who">{whoNode}</div>,
    scene: <RfLifeStage t={t} owner={cur} low={short || !tall} size={short ? 168 : tall ? 214 : 124} kind={`${nameOf(cur)}のマスモン`} name={t.nick} sub={`${m ? m.name : ''} Lv.${t.lv}・${t.grow || ''}`} now={bare(nowText)} onOpen={() => onSheet && onSheet(cur)}/> } : {});
}
