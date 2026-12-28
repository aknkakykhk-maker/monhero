// ==== 画面: ミッション(gameState === 'MISSIONS') ====
//
// MonsterHeroGame から切り出した2画面目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-3)。
// 型は 51-screen-settings.jsx にそろえてある。
//
// 【この画面ならではの注意】
// ・受け取り(claimMission / claimMissionsBulk)は保存とギフト送付を伴うので、中身は
//   MonsterHeroGame 側に残したまま props で受け取る。画面は「どれを受け取るか」を渡すだけ
// ・進捗の読み方(normalizeMissions・missionValue・missionClaimableList)は共有層の純関数なので、
//   props にせず画面から直接呼ぶ。保存には触れない
// ・タブの赤バッジ tabCountBadge は、ギフトボックスも使う小部品なので共有層(16)へ移した
// ・この画面にタイマーは無い(docs/refactor/SCREEN_EFFECTS_MAP.md に MISSIONS の行が無い)
//
// 【2026-09-18・見た目をそろえたときの決めごと】
// ・根の style で safe-area を足していたが、index.html:134 の body が既に持っているので
//   二重取りだった。根は SCREEN_SHELL_CLASS だけにする
// ・見出しは ScreenHead、タブは ScreenTabs(41-screen-ui.jsx)。赤バッジは label の中へ入れる
// ・「すべて受け取る」は3つのタブの達成済みをまとめて1回で受け取る(2026-10-10・社長の選択)。色はいま選んでいるタブに合わせる
// ・受け取ると、ギフトボックスを経由せずその場で持ち物へ入り、「手に入れたもの」の窓が出る。
//   以前の作りでギフトボックスへ送ったまま受け取っていないものは「ギフトボックスに届いています」と出し、すべて受け取るで一緒に受け取れる
// 【2026-11-08・ミッションの作り直し(PLAN.md 第3版・作るときの画面の決まり)】
// ・報酬は1つずつ「札」(data-mission-reward-chip)にして並べる。札の中では折らず、並びきらない札は次の行へ送る
//   (前は「 / 」でつないだ1本の文で、「スキップチケット」が言葉の途中で折れていた)。検査 tools/boot/mission-renewal-screens-check.js
// ・行の頭に遊びの印(⚔️ / 🎵 / 🃏 / 🏡 / 🤝)。別の道がある行は「🎵 または ⚔️」
// ・家具の報酬は、持っていればビートPに替えて届く。札もその値で出し、下に一言添える(受け取りと同じ missionRewardsFor)
// 2026-12-06 束1: 札の頭に足していた飾りの絵文字(🎟️🎫)はやめ、報酬の名前だけにした
const missionRewardChipText = (r) => giftRewardText(r);
function MissionsScreen({ gifts, missions, missionTab, onSelectTab, onBack, onClaim, onClaimAll, ownedItems = null, goOpen = null, onGo = null, resume = null }) {
  const state = normalizeMissions(missions), defs = MISSION_DEFS[missionTab];
  // 助手の1日1行の案内(デイリーのタブ)。いま選んでいる助手が話す。AI の文が無ければ決まった台詞
  //   畳む・開くはひとことと同じ「💬▲▼」で、ミッションの画面で1つ(mh_bubble_collapsed_v1 の screen:missions。r1119-135)
  const bond = typeof useAssistantBond === 'function' ? useAssistantBond() : null;
  const aiLines = useMissionDailyLines();
  const dailyLine = missionDailyLineFor(bond && bond.assistantId, aiLines);
  // 家具を替えるかどうかは助手ライフの部屋も見る。読み込みが済んだら描き直す
  const [room, setRoom] = useState(() => (typeof ASSISTANT_LIFE_GIFT_STORE !== 'undefined' && ASSISTANT_LIFE_GIFT_STORE.loaded ? ASSISTANT_LIFE_GIFT_STORE.state.room : null));
  useEffect(() => { let live = true; if (typeof ASSISTANT_LIFE_GIFT_STORE !== 'undefined') void ASSISTANT_LIFE_GIFT_STORE.load().then((st) => { if (live) setRoom(st.room || null); }).catch(() => {}); return () => { live = false; }; }, []);
  const sent = missionTab === 'daily' ? state.sentDaily : missionTab === 'weekly' ? state.sentWeekly : state.sentMonthly;
  const resetAt = missionNextReset(missionTab);
  // 以前の作りでギフトボックスへ送ったまま、まだ受け取っていないミッションか
  const periodNow = missionTab === 'daily' ? state.dailyPeriod : missionTab === 'weekly' ? state.weeklyPeriod : state.monthlyPeriod;
  const inGiftBox = (m) => (Array.isArray(gifts) ? gifts : []).some(g => g?.id === `gift_mission_${missionTab}_${periodNow}_${m.id}` && !g.claimedAt);
  // 全画面の一新(印が入の時だけ): 並べ方は下の RefreshMissionsScreen。数え方・受け取りは同じ物を渡す
  if (homeRefreshOn()) return <RefreshMissionsScreen {...{ state, defs, missionTab, sent, resetAt, inGiftBox, gifts, onSelectTab, onBack, onClaim, onClaimAll, dailyLine, ownedItems, room, goOpen, onGo, resume }}/>;
  return (
    <div data-mh-screen className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="ミッション" onBack={onBack} backLabel="ホームへ戻る"/>
      {/* 受け取れる報酬があるかどうかでセリフを切り替える */}
      {(()=>{const claimable=missionClaimableCount(state)>0;const allDone=['daily','weekly','monthly'].every(t=>MISSION_DEFS[t].every(m=>missionValue(state,t,m)>=m.target));return <div className="shrink-0 w-full max-w-md mx-auto mb-2">{dailyLine&&missionTab==='daily'?<div data-mission-daily-line><AssistantBubble key={`line-${dailyLine.who}`} assistantId={dailyLine.who} line={dailyLine.text} helpRef="items/missions" expression='happy' compact collapseKey="screen:missions"/></div>:<AssistantBubble key={claimable?'claim':'normal'} scene={claimable?'missionsClaimable':'missionsNormal'} condition={claimable&&allDone?'allDone':null} compact/>}</div>;})()}
      {/* 2026-12-06 束1(r1206-004): タブは3つとも同じ金(選んでいる物だけ色が付く)・まとめて受け取るは主の板1つ・札の地は単色 */}
      <ScreenTabs value={missionTab} onChange={onSelectTab} items={[
        {id:'daily',label:<>デイリー{tabCountBadge(missionClaimableList(state,'daily').length)}</>},
        {id:'weekly',label:<>ウィークリー{tabCountBadge(missionClaimableList(state,'weekly').length)}</>},
        {id:'monthly',label:<>マンスリー{tabCountBadge(missionClaimableList(state,'monthly').length)}</>},
      ]}/>
      {(()=>{const nowMs=Date.now();const backlog=(Array.isArray(gifts)?gifts:[]).filter(g=>g?.source==='mission'&&!g.claimedAt&&giftIsClaimable(g,nowMs)).length;const total=missionClaimableCount(state)+backlog;return <div className="shrink-0 mb-1"><PlateButton wide data-mission-claim-all disabled={!total} onClick={()=>onClaimAll()}>{total>0?`${total}件まとめて受け取る`:'全て受け取る'}</PlateButton></div>;})()}
      <p className="mb-2 shrink-0 text-right text-[11px] font-bold tabular-nums text-slate-400">次回更新 {new Date(resetAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'})}</p>
      <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-4`}>
        {defs.length===0?<ScreenEmpty emoji="🗒️" lines={['このタブのミッションはありません','ほかのタブに受け取れるものがあるかもしれません']}/>:[...defs].map((m,i)=>({m,i,rank:(missionValue(state,missionTab,m)>=m.target&&!sent.includes(m.id))?0:1})).sort((a,b)=>a.rank-b.rank||a.i-b.i).map(({m})=>{const shownRewards=missionRewardsFor(m.rewards,{ownedItems,room}),swapped=shownRewards.filter(r=>r.swappedFrom),value=missionValue(state,missionTab,m),done=value>=m.target,isSent=sent.includes(m.id),ready=done&&!isSent,pct=Math.min(100,Math.floor(value/m.target*100));return <article key={m.id} data-mission-state={isSent?'sent':ready?'ready':'open'} className={`rounded-2xl p-3 ${ready?'border-2 border-[#fde047] bg-amber-950/40':isSent?'border border-white/5 bg-slate-950/60 opacity-70':'border border-white/10 bg-slate-900'}`}>
        <div className="flex items-baseline justify-between gap-2"><h3 className="min-w-0 text-[13px] font-black leading-snug text-white" style={JA_WRAP_STYLE}>{jaWrap(m.name)}</h3><b className={`shrink-0 text-[13px] font-black tabular-nums ${ready?'text-[#fde047]':'text-slate-300'}`}>{Math.min(value,m.target)}<span className="text-[11px] text-slate-500"> / {m.target}</span></b></div>
        <p className="mt-0.5 text-[11px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{m.tag&&<span data-mission-tag className="mr-1 whitespace-nowrap text-slate-300">{m.tag}</span>}{jaWrap(m.condition)}</p>{m.newyear&&!isSent&&<p data-mission-newyear className="mt-0.5 text-[11px] font-black text-[#ffb4a8]" style={{whiteSpace:"nowrap"}}>{newyearMissionNote(m,m.target-value)}</p>}
        <div className="my-2 h-1.5 overflow-hidden rounded-full bg-black/50"><div className={`h-full rounded-full transition-[width] ease-out ${done?'bg-[#fde047]':'bg-cyan-500'}`} style={{width:`${pct}%`}}></div></div>
        <div className="flex items-center justify-between gap-2"><div className="min-w-0 flex-1" data-mission-rewards><div className="flex flex-wrap items-center gap-1">{shownRewards.map((r,i)=><span key={i} data-mission-reward-chip className="whitespace-nowrap rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 text-[11px] font-black text-amber-100">{missionRewardChipText(r)}</span>)}</div>{swapped.length>0&&<p data-mission-furniture-swap className="mt-1 text-[10px] font-bold leading-snug text-slate-400">{swapped.map(r=>giftItemRewardInfo(r.swappedFrom)?.name||'家具').join('・')}は持っているので、ビートPに替えて届きます</p>}</div>{isSent?<button type="button" disabled data-mission-sent className="shrink-0 min-h-[44px] px-1 text-[11px] font-black text-slate-400">{inGiftBox(m)?'ギフトボックスに届いています':'受け取り済み'}</button>:ready?<PlateButton thin className="fit shrink-0" style={{minWidth:96}} onClick={()=>onClaim(missionTab,m)}>受け取る</PlateButton>:null}</div>
      </article>})}</div>
    </div>
  );
}
// 新しい見た目(全画面の一新 B組・2026-12-22)。1枚の札 = 左に「もらえる物」・右に「やること」。頭の舞台に、達成した数の石と、まとめて受け取るボタン。
// 決まりは 42-refresh-b.jsx の .rfb-*。もらえる物が2つ以上ある札だけ、下の段に台を並べる
function RefreshMissionsScreen({ state, defs, missionTab, sent, resetAt, inGiftBox, gifts, onSelectTab, onBack, onClaim, onClaimAll, dailyLine, ownedItems, room, goOpen, onGo, resume }) {
  // 「行く ▶」の先から戻ったとき、押した札を同じ高さに出す(resume … { id, offset })
  React.useLayoutEffect(() => { if (resume) missionRowRestore(resume.id, resume.offset); }, []);
  const nowMs = Date.now();
  const claimable = missionClaimableCount(state);
  const allDone = ['daily', 'weekly', 'monthly'].every((t) => MISSION_DEFS[t].every((m) => missionValue(state, t, m) >= m.target));
  const total = claimable + (Array.isArray(gifts) ? gifts : []).filter((g) => g?.source === 'mission' && !g.claimedAt && giftIsClaimable(g, nowMs)).length;
  const rows = defs.map((m, i) => { const value = missionValue(state, missionTab, m), done = value >= m.target, isSent = sent.includes(m.id); return { m, i, value, done, isSent, ready: done && !isSent }; });
  const tab = (id, name) => ({ id, label: <>{name}{tabCountBadge(missionClaimableList(state, id).length)}</> });
  return (
    <div data-mh-screen data-rfb="missions" className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="ミッション" onBack={onBack} backLabel="ホームへ戻る"/>
      <div className="shrink-0 w-full max-w-md mx-auto mb-2">{dailyLine && missionTab === 'daily'
        ? <div data-mission-daily-line><AssistantBubble key={`line-${dailyLine.who}`} assistantId={dailyLine.who} line={dailyLine.text} helpRef="items/missions" expression="happy" compact collapseKey="screen:missions"/></div>
        : <AssistantBubble key={claimable > 0 ? 'claim' : 'normal'} scene={claimable > 0 ? 'missionsClaimable' : 'missionsNormal'} condition={claimable > 0 && allDone ? 'allDone' : null} compact/>}</div>
      <ScreenTabs value={missionTab} onChange={onSelectTab} items={[tab('daily', 'デイリー'), tab('weekly', 'ウィークリー'), tab('monthly', 'マンスリー')]}/>
      <RfbStage scene="images/home-refresh/home/missions-stage.webp" pos="100% 50%" who="images/home-refresh/home/kiki-stage.webp" data-mission-hero>
        <span className="rfb-big">達成 <b>{rows.filter((r) => r.done).length}</b> / {rows.length}</span>
        <span className="rfb-dots" aria-hidden="true">{rows.map((r) => <i key={r.m.id} className={`${r.done ? 'on' : ''}${r.m.complete ? ' last' : ''}`}/>)}</span>
        <PlateButton data-mission-claim-all disabled={!total} onClick={() => onClaimAll()}>{total > 0 ? `${total}件まとめて受け取る` : '全て受け取る'}</PlateButton>
        <span className="rfb-note">次回更新 {new Date(resetAt).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>
      </RfbStage>
      <div className={SCREEN_LIST_CLASS}><div className="rfb-list">
        {rows.sort((a, b) => (a.ready ? 0 : 1) - (b.ready ? 0 : 1) || a.i - b.i).map(({ m, value, isSent, ready }) => {
          const rewards = missionRewardsFor(m.rewards, { ownedItems, room }), swapped = rewards.filter((r) => r.swappedFrom);
          return <article key={m.id} data-mission-id={m.id} data-mission-state={isSent ? 'sent' : ready ? 'ready' : 'open'} className={`rfb-quest${rewards.length > 1 ? ' multi' : ''}`}>
            <div className="rfb-gets" data-mission-rewards>{rewards.map((r, i) => <RfReward key={i} reward={r} size={rewards.length > 1 ? 36 : 44} data-mission-reward-chip/>)}</div>
            <div className="min-w-0">
              <h3 style={JA_WRAP_STYLE}>{jaWrap(m.name)}</h3>
              <p style={JA_WRAP_STYLE}>{m.tag && <RfbTagMarks tag={m.tag}/>}{jaWrap(m.condition)}</p>
              {swapped.length > 0 && <p data-mission-furniture-swap>{swapped.map((r) => giftItemRewardInfo(r.swappedFrom)?.name || '家具').join('・')}は持っているので、ビートPに替えて届きます</p>}
              {m.newyear && !isSent && <p data-mission-newyear className="rfb-newyear" style={{ whiteSpace: "nowrap" }}>{newyearMissionNote(m, m.target - value)}</p>}
              {isSent ? <button type="button" disabled data-mission-sent className="rfb-done"><GameMark id="done" size={16}/>{inGiftBox(m) ? 'ギフトボックスに届いています' : '受け取り済み'}</button>
                : <div className="rfb-goal">{ready
                  ? <><span className="rfb-done ready"><GameMark id="done" size={17}/>{Math.min(value, m.target)} / {m.target}</span><PlateButton onClick={() => onClaim(missionTab, m)}>受け取る</PlateButton></>
                  : <span className="rfb-gauge" style={{ '--v': Math.min(1, value / m.target) }}>{Math.min(value, m.target)} / {m.target}</span>}{!ready && onGo && <MissionGoButton mission={m} open={goOpen || {}} onGo={onGo}/>}</div>}
            </div>
          </article>;
        })}
      </div></div>
    </div>
  );
}
