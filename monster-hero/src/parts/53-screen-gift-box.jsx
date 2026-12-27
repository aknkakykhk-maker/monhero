// ==== 画面: ギフトボックス(gameState === 'GIFT_BOX') ====
//
// MonsterHeroGame から切り出した3画面目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-4)。
// 型は 51-screen-settings.jsx / 52-screen-missions.jsx と同じ。
//
// 【この画面ならではの注意】
// ・受け取り(claimGiftIds)は保存を伴うので中身は MonsterHeroGame 側に残し、props で受け取る。
//   画面は「どのギフトを受け取るか」を id の配列で渡すだけ
// ・受け取れるか・期限切れか・報酬の読み方(giftIsClaimable / giftIsExpired /
//   normalizeGiftRewards / giftTitleDisplay / giftRewardText)は共有層(17)の純関数なので
//   props にせず画面から直接呼ぶ。保存には触れない
// ・ログインボーナス一覧の中身は MonsterHeroGame 側に残っている(この画面はボタンだけ)
// ・開いたまま期限をまたいでも、件数・ボタン・「あと◯分」が追いつくよう、次に表示が変わる時刻に1回だけ描き直す(useGiftClock・2026-12-26)
//
// 【2026-09-18・見た目をそろえたときの決めごと】
// ・根の style で safe-area を足していたが、index.html:134 の body が既に持っているので
//   二重取りだった。根は SCREEN_SHELL_CLASS だけにする
// ・見出しは ScreenHead、タブは ScreenTabs、0件は ScreenEmpty(41-screen-ui.jsx)
// ・カードの中身の寸法(高さ・字の大きさ・受け取るボタン)は .mh-gift-* のCSS側にある
const GIFT_SOON_MS = 3 * 86400000; // 期限が3日を切ったら「あと◯日」を出す
// 残りの出し方: 1時間未満は分・1日未満は時間・それ以上は日
const giftLeftLabel = (left) => left < 3600000 ? `あと${Math.max(1, Math.ceil(left / 60000))}分` : left < 86400000 ? `あと${Math.ceil(left / 3600000)}時間` : `あと${Math.ceil(left / 86400000)}日`;
// 次に「あと◯」か「期限切れ」が変わるまでのミリ秒。変わる物が無ければ null
const giftNextChangeMs = (gifts, now) => {
  let next = null;
  for (const g of Array.isArray(gifts) ? gifts : []) {
    if (!g || g.claimedAt || g.expiresAt == null) continue;
    const left = Date.parse(g.expiresAt) - now;
    if (!Number.isFinite(left) || left <= 0) continue;
    const unit = left <= 3600000 ? 60000 : left <= 86400000 ? 3600000 : 86400000;
    const wait = left > GIFT_SOON_MS ? left - GIFT_SOON_MS : (left % unit) || unit;
    if (next === null || wait < next) next = wait;
  }
  return next;
};
const useGiftClock = (gifts) => {
  const [, setTick] = useState(0);
  const now = Date.now();
  useEffect(() => {
    const wait = giftNextChangeMs(gifts, Date.now()), again = () => setTick((n) => n + 1);
    const timer = wait === null ? 0 : setTimeout(again, Math.min(wait + 30, 2147483000));
    // スマホは裏の画面の時計を止めるので、戻ったときにも数え直す
    const back = () => { if (document.visibilityState === 'visible') again(); };
    document.addEventListener('visibilitychange', back);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', back); };
  });
  return [now, () => setTick((n) => n + 1)];
};
function GiftBoxScreen({ gifts, giftTab, onSelectTab, onBack, onClaim: claimIds, onOpenLoginBonusList }) {
  const [now, recount] = useGiftClock(gifts);
  const [notice, setNotice] = useState('');
  const claiming = useRef(false);
  // 押したのに受け取れなかったときは、理由を出す(前は何も起きなかった)。受け取っている間の2回目は数えない
  const onClaim = async (ids) => {
    if (claiming.current) return;
    claiming.current = true; setNotice('');
    try {
      const result = await claimIds(ids);
      if (!result) setNotice(gifts.some((g) => ids.includes(g?.id) && giftIsExpired(g)) ? '受取期限が切れたため、受け取れませんでした' : '受け取れませんでした。ギフトは残っています。もう1度お試しください');
    } finally { claiming.current = false; recount(); }
  };
  const noticeEl = notice ? <div role="alert" data-gift-notice className="mb-2 shrink-0"><MarketNotice>{notice}</MarketNotice></div> : null;
  const unclaimed = gifts.filter(g=>!g?.claimedAt);
  const history = gifts.filter(g=>g?.claimedAt);
  const shown = giftTab==='unclaimed'?unclaimed:history;
  const claimable=unclaimed.filter(g=>giftIsClaimable(g,now));
  if (homeRefreshOn()) return <RefreshGiftBoxScreen {...{ now, noticeEl, expiredOnly:unclaimed.length>0, shown, history, claimable, giftTab, onSelectTab, onBack, onClaim, onOpenLoginBonusList }}/>; // 全画面の一新(印が入の時だけ)
  return (
    <div data-mh-screen className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="ギフトボックス" onBack={onBack} backLabel="ホームへ戻る"/>
      <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble key={claimable.length>0?'claim':'empty'} scene={claimable.length>0?'giftClaimable':'giftEmpty'} condition={!claimable.length&&unclaimed.length?'expiredOnly':null} compact/></div>
      {noticeEl}
      <ScreenTabs value={giftTab} onChange={onSelectTab} items={[
        {id:'unclaimed',label:<>未受取{tabCountBadge(claimable.length)}</>},
        {id:'history',label:`受取済み (${history.length})`},
      ]}/>
      {/* 2026-12-06 束1(r1206-004): 主は「全て受け取る」の金の板1つ。ログインボーナス一覧は副の薄い板で横に並べる */}
      <div className="mb-2 grid shrink-0 gap-2" style={{gridTemplateColumns:giftTab==='unclaimed'?'minmax(0,1.4fr) minmax(0,1fr)':'minmax(0,1fr)'}}>
        {giftTab==='unclaimed'&&<PlateButton wide data-gift-claim-all disabled={!claimable.length} onClick={()=>onClaim(claimable.map(g=>g.id))}>{claimable.length>0?`${claimable.length}件 全て受け取る`:'全て受け取る'}</PlateButton>}
        <PlateButton thin wide className="fit" style={{minHeight:48}} onClick={onOpenLoginBonusList}>ログインボーナス</PlateButton>
      </div>
      {/* 札の地は不透明(2026-10-20 改善部 M10)。半透明だと、ハロウィンの画面の殻の背景にあるかぼちゃが字の上に透けて見えた。
          色は前の半透明の色を夜空の地(#170a26)に重ねたときと同じにしてある */}
      <div className={`mh-gift-list ${SCREEN_LIST_CLASS} pb-4`}>
        {shown.length===0?<ScreenEmpty emoji="🎁" lines={giftTab==='unclaimed'?['未受取のギフトはありません','ログインボーナスやキャンペーンのプレゼントが','ここに届きます']:['受取済みのギフトはありません','受け取ったギフトは、ここに残ります']}/>:shown.map(g=>{const expired=giftIsExpired(g,now);const valid=!!normalizeGiftRewards(g);const display=giftTitleDisplay(g);return <article key={g.id} title={g.description||g.title||undefined} className={`mh-gift-card rounded-2xl border ${g.claimedAt?'bg-[#111329] border-white/10':expired?'bg-[#250a1e] border-red-500/60':'bg-[#131630] border-cyan-400/60'}`}>
        <div className="mh-gift-heading"><h3>{display.label&&<span>{display.label}</span>}<b style={JA_WRAP_STYLE}>{/* 空白で区切った言葉ごとにかたまりにし、1行に入るなら割らない(2026-12-09 r1209-007 点検「モンヒロビート 本／オープン記念」) */}{typeof display.title==='string'&&/\s/.test(display.title.trim())?display.title.trim().split(/\s+/).map((seg,i)=><React.Fragment key={i}>{i>0&&' '}<i style={{display:'inline-block',maxWidth:'100%',fontStyle:'normal'}}>{jaWrap(seg)}</i></React.Fragment>):jaWrap(display.title)}</b></h3>{(()=>{
          // 「受取可」の札は「受け取る」のボタンと同じことを言うので出さない。受け取れる物は、期限が3日を切ったときだけ「あと◯日」を赤で出す(r1119-080)
          if(!g.claimedAt&&!expired&&valid){const left=(g.expiresAt?new Date(g.expiresAt).getTime():NaN)-now;if(!Number.isFinite(left)||left<=0||left>GIFT_SOON_MS)return null;return <em data-gift-deadline-soon className="bg-red-700 text-white">{giftLeftLabel(left)}</em>;}
          return <em className={`${g.claimedAt?'bg-slate-700 text-slate-300':expired?'bg-red-900 text-red-200':'bg-amber-900 text-amber-200'}`}>{g.claimedAt?'受取済み':expired?'期限切れ':'要確認'}</em>;
        })()}</div>
        <div className="mh-gift-main"><div className="mh-gift-rewards">{Array.isArray(g.rewards)&&g.rewards.map((r,i)=><span key={i}>{giftRewardText(r)}</span>)}</div>{!g.claimedAt&&<PlateButton thin className="fit" style={{minWidth:96}} disabled={expired||!valid} onClick={()=>onClaim([g.id])}>受け取る</PlateButton>}</div>
        <div className="mh-gift-deadline">{g.claimedAt?`受取日時: ${new Date(g.claimedAt).toLocaleString('ja-JP')}`:`受取期限: ${g.expiresAt?new Date(g.expiresAt).toLocaleString('ja-JP'):'期限なし'}`}</div>
      </article>})}</div>
    </div>
  );
}
// 新しい見た目(全画面の一新 B組・2026-12-22)。1枚 = 届いた荷物1つ。中身は円い石の台に載せて見せ、字の羅列にしない。決まりは 42-refresh-b.jsx の .rfb-*
function RefreshGiftBoxScreen({ now, noticeEl, expiredOnly, shown, history, claimable, giftTab, onSelectTab, onBack, onClaim, onOpenLoginBonusList }) {
  const waiting = giftTab === 'unclaimed', cardShowing = useRewardCardShowing();
  return (
    <div data-mh-screen data-rfb="gift" className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="ギフトボックス" onBack={onBack} backLabel="ホームへ戻る"/>
      <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble key={claimable.length > 0 ? 'claim' : 'empty'} scene={claimable.length > 0 ? 'giftClaimable' : 'giftEmpty'} condition={!claimable.length && expiredOnly ? 'expiredOnly' : null} compact/></div>
      {noticeEl}
      <ScreenTabs value={giftTab} onChange={onSelectTab} items={[{ id: 'unclaimed', label: <>未受取{tabCountBadge(claimable.length)}</> }, { id: 'history', label: `受取済み (${history.length})` }]}/>
      <RfbStage scene="images/home-refresh/home/gift-stage.webp" pos="60% 60%" who="images/home-refresh/home/golem-stage.webp" className="slim">
        {waiting && <PlateButton data-gift-claim-all disabled={!claimable.length} onClick={() => onClaim(claimable.map((g) => g.id))}>{claimable.length > 0 ? `${claimable.length}件 全て受け取る` : '全て受け取る'}</PlateButton>}
        <PlateButton thin onClick={onOpenLoginBonusList}>ログイン<wbr/>ボーナス</PlateButton>
      </RfbStage>
      <div className={SCREEN_LIST_CLASS}><div className="rfb-list">
        {shown.length === 0 ? !cardShowing && <ScreenEmpty emoji={<GameMark id="gift" size={44}/>} lines={waiting ? ['未受取のギフトはありません', 'ログインボーナスやキャンペーンのプレゼントが','ここに届きます'] : ['受取済みのギフトはありません', '受け取ったギフトは、ここに残ります']}/>
          : shown.map((g) => {
            const expired = giftIsExpired(g, now), valid = !!normalizeGiftRewards(g), display = giftTitleDisplay(g), rewards = Array.isArray(g.rewards) ? g.rewards.filter(Boolean) : [];
            // 期限が3日を切った時だけ「あと◯日」を赤で出す(前と同じ)
            const left = (g.expiresAt ? new Date(g.expiresAt).getTime() : NaN) - now, soon = !g.claimedAt && !expired && valid && Number.isFinite(left) && left > 0 && left <= GIFT_SOON_MS;
            const state = g.claimedAt ? '受取済み' : expired ? '期限切れ' : valid ? '' : '要確認';
            return <article key={g.id} title={g.description || g.title || undefined} className={`rfb-gift${rewards.length === 1 ? ' one' : ''}${state ? ' old' : ''}`}>
              <header><small>{display.label && <em>{display.label}</em>}{g.claimedAt ? `受取日時: ${new Date(g.claimedAt).toLocaleString('ja-JP')}` : g.expiresAt ? `期限 ${new Date(g.expiresAt).toLocaleString('ja-JP', { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : <span className="inline-block whitespace-nowrap">期限なし</span>}{soon && <span data-gift-deadline-soon className="soon">{giftLeftLabel(left)}</span>}</small>
                <h3 style={JA_WRAP_STYLE}>{String(display.title || '').trim().split(/\s+/).map((seg, i) => <React.Fragment key={i}>{i > 0 && ' '}<span style={{ display: 'inline-block', maxWidth: '100%' }}>{jaWrap(seg)}</span></React.Fragment>)}</h3></header>
              <div className="gets">{rewards.length === 1
                ? <span className="rfb-reward"><span className="rfb-disc"><RfRewardArt reward={rewards[0]} size={36}/></span><span className="rfb-what" style={JA_LABEL_STYLE}>{jaWrap(rfRewardName(rewards[0]))}{rewards[0].type !== GIFT_FRAME_REWARD_TYPE && <b>×{Number(rewards[0].amount || 0).toLocaleString()}</b>}</span></span>
                : rewards.map((r, i) => <RfReward key={i} reward={r} size={32}/>)}</div>
              {/* 受け取れない物は、ボタンの所に理由(期限切れ・要確認)を出す。横に並べると、縦320で日付と中身が2〜3行に折れた(社長 r1226-035) */}
              <div className="act">{g.claimedAt ? <span className="rfb-done">{state}</span> : <PlateButton thin disabled={expired || !valid} onClick={() => onClaim([g.id])}>{state || '受け取る'}</PlateButton>}</div>
            </article>;
          })}
      </div></div>
    </div>
  );
}
// ログインボーナス7日の一覧(ギフトから開く窓と、起動時の窓の両方で同じ物)。石の道を1日ずつ進む形。決まりは .rfb-days
const RefreshLoginBonusDays = ({ todayDay }) => {
  // 背の低い画面では一覧が縮む。今日の段が見える所から始める
  const box = useRef(null);
  useEffect(() => { const el = box.current, row = el && el.querySelector('[data-login-bonus-phase="today"]'); if (row) el.scrollTop += row.getBoundingClientRect().top - el.getBoundingClientRect().top - Math.max(0, (el.clientHeight - row.offsetHeight) / 2); }, [todayDay]);
  return (
  <div className="text-left" data-login-bonus-days aria-label="7日間のログインボーナス">
    <div ref={box} className="rfb-daybox mh-scroll"><div className="rfb-days">
      {LOGIN_BONUS_REWARDS.map((rewards, idx) => {
        const day = idx + 1, phase = day < todayDay ? 'done' : day === todayDay ? 'today' : 'next';
        return <div key={day} data-login-bonus-day={day} data-login-bonus-phase={phase}>
          <span className="rfb-day" aria-label={`${day}日目${phase === 'today' ? '・今日' : phase === 'done' ? '・受取済み' : ''}`}>{day}{phase === 'today' && <em>今日</em>}{phase === 'done' && <GameMark id="done" size={20}/>}</span>
          {(() => { const all = rewards.map((r, i) => <RfReward key={i} reward={r} size={phase === 'today' ? 38 : 30}/>); // 4つの日は2つずつ束ね、字が大きく出る端末では2段にする(1段のままだと名前が途中で折れる・2026-12-27)
            return all.length === 4 ? <span className="gets four"><span>{all.slice(0, 2)}</span><span>{all.slice(2)}</span></span> : <span className="gets">{all}</span>; })()}
        </div>;
      })}
    </div></div>
    <p className="mt-1.5 text-[11px] font-bold leading-snug text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('7日目の次は1日目に戻ります')}</p>
  </div>
  );
};
