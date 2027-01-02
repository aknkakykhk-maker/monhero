// ==== 画面: プロフィール(gameState === 'PROFILE') ====
//
// MonsterHeroGame から切り出した6画面目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-7)。
// これまでで最大の画面(約19,500文字)で、本体から受け取るものが 38 個ある。
//
// 【この画面ならではの注意】
// ・名前とアイコンの変更、助手えらび、呼び方の変更は、どれも保存を伴うモーダルを開く操作。
//   モーダルの中身は MonsterHeroGame 側に残し、ここは「開いて」と伝えるだけ
// ・はじめての設定(onboarding)はこの画面の中に同居している。finishOnboarding も本体のまま
// ・アイテム欄へ行く導線があるが、画面は行き先を知らない(onOpenItems)
// ・記録の読み方(modeRecordFor / resolveIconUrl など)は本体の state を見るので、関数ごと受け取る
// ・この画面にタイマーは無い(docs/refactor/SCREEN_EFFECTS_MAP.md に PROFILE の行が無い)
//
// props が多いのは、この画面が「ブリーダーの全記録の置き場」だから。
// 減らすなら記録のまとまりごとに部品を分ける必要があり、それは切り出しとは別の作業にする。
// モンヒロビートの難易度別の実績表(自分のプロフィールとフレンドのプロフィールで共用)。
// rows は friendsRhythmAchievements と同じ形 [{ d, total, clear, fc, ae, am }]
function RhythmAchievementPanel({ rows, who = 'self' }) {
  const list = Array.isArray(rows) ? rows : [];
  if (list.length === 0) return null;
  // 見出しは言葉の切れ目で2行に分ける(列が狭く、自動の折り返しだと「オールエクセレン/ト」のように切れる)
  const heads = [[['クリア'], 'text-emerald-300'], [['フル', 'コンボ'], 'text-sky-300'], [['オール', 'エクセレント'], 'text-amber-300'], [['オール', 'マーベラス'], 'text-pink-300']];
  return (
    <section data-rhythm-achievements={who} className={`${SCREEN_PANEL_FLAT_CLASS} mb-3`}>
      <b className="block text-[13px] font-black text-amber-100">モンヒロビートの実績</b>
      <small className="mb-2 block text-[10px] font-bold text-slate-400">難易度ごとの達成した曲の数</small>
      <div className="grid grid-cols-[auto_repeat(4,minmax(0,1fr))] items-center gap-x-1 gap-y-1 text-center">
        <span></span>
        {heads.map(([t, c]) => <span key={t.join('')} data-rhythm-achievement-head className={`text-[10px] font-black leading-tight ${c}`}>{t.map((line) => <span key={line} className="block whitespace-nowrap">{line}</span>)}</span>)}
        {list.map((r) => (
          <React.Fragment key={r.d}>
            <b data-rhythm-achievement-row={r.d} className="pr-1 text-left text-[11px] font-black text-white">{r.d}</b>
            {[r.clear, r.fc, r.ae, r.am].map((n, i) => (
              <span key={i} className={`rounded-lg bg-black/30 py-1 text-[11px] font-black tabular-nums ${n >= r.total ? 'text-amber-200' : n > 0 ? 'text-white' : 'text-slate-500'}`}>{n}<span className="text-[10px] font-bold text-slate-400">/{r.total}</span></span>
            ))}
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}
// 仲良し度のごほうび一覧(2026-10-21 社長の決定「助手の欄から一覧を開く」)。
// 選んでいる助手の Lv2〜30 を1行ずつ並べ、そのLvでもらえるもの(ギフトのごほうび・飾り枠・呼び方を選べる)をまとめて見せる。
// ★表は実データから作る: ごほうびは ASSISTANT_BOND_LEVEL_REWARDS、飾り枠は PROFILE_FRAMES の unlock、呼び方は ASSISTANT_CALL_STYLE_UNLOCK_LEVEL。
//   どれかを足したり変えたりしても、ここは書き換えなくてよい
const assistantBondRewardRows = (assistantId) => {
  const table = (typeof ASSISTANT_BOND_LEVEL_REWARDS !== 'undefined' && ASSISTANT_BOND_LEVEL_REWARDS) || {};
  const levels = ((typeof ASSISTANT_BOND_LEVELS !== 'undefined' && ASSISTANT_BOND_LEVELS) || []).map(s => s.level).filter(lv => lv >= 2);
  const callLv = (typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL !== 'undefined' && ASSISTANT_CALL_STYLE_UNLOCK_LEVEL) || 6;
  const frames = (typeof releasedProfileFrames === 'function' ? releasedProfileFrames() : [])
    .filter(frame => { const u = typeof profileFrameUnlock === 'function' ? profileFrameUnlock(frame) : null; return u && u.assistantId === assistantId; });
  return levels.map(lv => ({
    level: lv,
    title: (typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(lv, assistantId) : null)?.title || '',
    rewards: (table[lv] || []).map(r => (typeof giftRewardText === 'function' ? giftRewardText(r) : '')).filter(Boolean),
    frames: frames.filter(frame => profileFrameUnlock(frame).bondLevel === lv),
    callStyle: lv === callLv,
  }));
};
const AssistantBondRewardList = ({ who, level, breederIcon, resolveIconUrl, onClose }) => {
  const rows = assistantBondRewardRows(who.id);
  const accent = who.accent || '#f472b6';
  const nextLv = rows.find(r => r.level > level)?.level || null;
  // 節目(ASSISTANT_BOND_REWARD_MILESTONES)。札と説明の文はここから作る
  const milestones = (typeof ASSISTANT_BOND_REWARD_MILESTONES !== 'undefined' && ASSISTANT_BOND_REWARD_MILESTONES) || [];
  const nowRef = React.useRef(null);
  const listRef = React.useRef(null);
  // 開いたら、いまのLvの近くを見せる。動かすのは一覧の箱の中だけ(scrollIntoView は画面ごと動くので使わない・viewport-height-check)
  React.useEffect(() => {
    const box = listRef.current, row = nowRef.current;
    if (box && row) box.scrollTop = Math.max(0, row.offsetTop - (box.clientHeight - row.offsetHeight) / 2);
  }, []);
  // 横の画面では、画面の箱の中に出すと左の欄と下のタブが窓の上にかぶる。ModalSheet と同じく、箱の外(body)へ出す(2026-12-24)
  const target = rotationAwarePortalTarget(), node = (
    <ModalFrame label={`${who.name}との仲良し度のごほうび一覧`} border="border-pink-400/70" onClose={onClose}>
      <div data-assistant-bond-reward-list={who.id}>
        <div className="flex items-center gap-2">
          <AssistantFace who={who} size={36} accent={accent} expression="happy"/>
          <div className="min-w-0 flex-1">
            {/* 「仲良し度」の途中で折れないよう、2つのかたまりに分けて並べる(折れるのはかたまりの間だけ) */}
            <h2 className="text-[15px] font-black leading-tight text-white"><span className="inline-block">{who.name}との仲良し度</span> <span className="inline-block">ごほうび一覧</span></h2>
            <div className="text-[11px] font-black" style={{color:accent}}>いまは Lv.{level}{nextLv?`・次は Lv.${nextLv}`:'・全部もらいました'}</div>
          </div>
        </div>
        <p className="mt-2 text-[10px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(`Lvが上がると、そのLvのごほうびがギフトボックスへ届きます。助手ごとに1回ずつです。${milestones.length?`節目の Lv${milestones.join('・')} はほかのLvより豪華です。`:''}`)}</p>
        <ol ref={listRef} className="relative mt-2 max-h-[58vh] space-y-1.5 overflow-y-auto pr-0.5">
          {rows.map(r => {
            const got = r.level <= level;
            const isNext = r.level === nextLv;
            return (
              <li key={r.level} ref={r.level === Math.max(2, level) ? nowRef : undefined} data-bond-reward-level={r.level} data-bond-reward-state={got?'got':isNext?'next':'later'}
                className={`rounded-xl border px-2.5 py-2 ${got?'border-white/10 bg-slate-900/60':isNext?'bg-pink-950/50':'border-white/10 bg-slate-950'}`}
                style={isNext?{borderColor:accent}:undefined}>
                <div className="flex items-center gap-2">
                  <b className="shrink-0 text-[13px] font-black" style={{color:got?'#94a3b8':accent}}>Lv.{r.level}</b>
                  {milestones.includes(r.level)&&<span data-bond-reward-milestone className="shrink-0 rounded-md bg-amber-500/90 px-1.5 py-px text-[9px] font-black text-slate-950">節目</span>}
                  <span className="min-w-0 flex-1 text-[11px] font-black text-slate-300" style={JA_LABEL_STYLE}>{jaWrap(r.title)}</span>
                  <em className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black not-italic ${got?'bg-slate-700 text-slate-300':isNext?'text-white':'bg-slate-800 text-slate-400'}`} style={isNext?{backgroundColor:accent}:undefined}>
                    {got?'✓ もらった':isNext?'次はここ':'まだ'}
                  </em>
                </div>
                <div className={`mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-black leading-tight ${got?'text-slate-400':'text-amber-200'}`}>
                  {r.rewards.map((t, i) => <span key={i} style={JA_WRAP_STYLE}>{jaWrap(t)}</span>)}
                </div>
                {r.frames.map(frame => (
                  <div key={frame.id} data-bond-reward-frame={frame.id} className="mt-1.5 flex items-center gap-2">
                    <ProfileAvatar src={resolveIconUrl(breederIcon)} id={breederIcon} frameId={frame.id} alt={frame.name} fit small className="h-9 w-9 shrink-0" fallback={null}/>
                    <span className={`min-w-0 text-[11px] font-black ${got?'text-slate-400':'text-pink-200'}`} style={JA_WRAP_STYLE}>{jaWrap(`飾り枠「${frame.name}」`)}</span>
                  </div>
                ))}
                {r.callStyle && <div className={`mt-1 text-[11px] font-black ${got?'text-slate-400':'text-cyan-200'}`} style={JA_WRAP_STYLE}>{jaWrap('呼び方を自由に決められるようになる')}</div>}
              </li>
            );
          })}
        </ol>
        <div className="mt-3"><ModalCloseButton onClick={onClose}/></div>
      </div>
    </ModalFrame>
  );
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
};
// ── プロフィール 案B(2026-11-23 社長「B．文字列注意ね」・台帳 r1119-028) ──
// 上のページは「名刺・いちばんの記録・見せる欄・扉・持ちもの」。扉の先は記録・助手・見た目のページと、イベント回想(思い出)の窓。
// 保存データ・ランキングには触らない(読むだけ)。開いているページは遊んでいるあいだだけ覚える(保存しない)
const profilePageMemo = { page: 'top' };
// 見出し「プロフィール」が幅320と横持ちで「プロフィー」と切れていた(戻るボタンと時計に挟まれる)。この画面だけ字を少し小さくする
// 横向きは左の列が狭く、戻るボタンと時計に挟まれて「プロフィール」がぎりぎり(16px で空き 99px に字 98px)。CI の字では切れたので 15px にし、見出しは切らずに折る形にした(2026-12-12)
// 幅320 の縦では、時計の字の幅しだいで「プロフィー／ル」と折れていた(CI の字で毎回)。320 前後だけ1段下げて 13px にする(2026-12-22)
const PROFILE_HEAD_STYLE = Object.freeze({ fontSize: 'clamp(13px, calc(13px + (100vw - 340px) * .1), 15px)', paddingRight: '2px' });
const PROFILE_SUB_PAGES = Object.freeze({
  records: { title: '記録', accent: 'text-amber-300' },
  assistant: { title: '助手', accent: 'text-pink-300' },
  looks: { title: '見た目', accent: 'text-indigo-300' },
});
// 名刺の称号。いまある称号は助手とのセッション Lv.100 の「セッションマスター」。持っていなければ何も出さない(読むだけ)
function ProfileTitleChip() {
  const state = typeof useRhythmAssistSessionState === 'function' ? useRhythmAssistSessionState() : null;
  if (!state || typeof rhythmAssistSessionEnabled !== 'function' || !rhythmAssistSessionEnabled()) return null;
  const list = typeof rhythmAssistSessionBadges === 'function' ? rhythmAssistSessionBadges(state) : [];
  if (!Array.isArray(list) || !list.some((x) => x && x.master)) return null;
  return (
    <div data-profile-title className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-300/50 bg-amber-400/10 px-2.5 py-1.5">
      <span className="whitespace-nowrap text-[10px] font-black text-amber-300">🎖 称号</span>
      <b className="min-w-0 text-[12px] font-black leading-tight text-amber-100" style={JA_LABEL_STYLE}>{jaWrap('セッションマスター')}</b>
    </div>
  );
}
// いちばんの記録 3つ。チャレンジモードの最高スコア・モンヒロビートのフルコンボの譜面の数・いちばん仲良しの助手(どれも保存済みの値を読むだけ)
function ProfileHighlights({ highScores, rhythmAchRows, assistantBonds, assistantChoices }) {
  const best = highestModeScore(highScores || {}, Object.keys(DIFFICULTY_SETTINGS));
  const fc = (Array.isArray(rhythmAchRows) ? rhythmAchRows : []).reduce((sum, row) => sum + (Number(row && row.fc) || 0), 0);
  let top = null;
  (Array.isArray(assistantChoices) ? assistantChoices : []).forEach((who) => {
    const lv = assistantBondLevelOf(normalizeAssistantBond((assistantBonds || {})[who.id]).points);
    if (!top || lv > top.lv) top = { who, lv };
  });
  // 2026-12-06 束1(r1206-004): 色違いの札3枚をやめ、1枚の札を3つに区切る(数字が主役・見出しは注の大きさ)
  const cell = (key, label, value) => (
    <div key={key} data-profile-highlight={key} className="flex min-h-[58px] min-w-0 flex-col items-center justify-center px-1 py-1.5 text-center">
      <small className="block text-[11px] font-bold leading-tight text-slate-400" style={JA_LABEL_STYLE}>{jaWrap(label)}</small>
      <b className="mt-0.5 block max-w-full text-[16px] font-black leading-tight text-white max-[359px]:text-[13px]" style={JA_LABEL_STYLE}>{value}</b>
    </div>
  );
  return (
    <div className="mb-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-slate-900" data-profile-highlights>
      {cell('challenge', 'チャレンジ最高', best > 0 ? <span className="tabular-nums">{best.toLocaleString()}</span> : '記録なし')}
      {cell('beat', 'フルコンボ', fc > 0 ? `${fc}譜面` : '記録なし')}
      {cell('bond', '1番の仲良し', top ? <><span className="inline-block">{top.who.name}</span> <span className="inline-block whitespace-nowrap">Lv.{top.lv}</span></> : '―')}
    </div>
  );
}
// 扉(案B)。記録・助手・見た目はプロフィールの中のページ、思い出はイベント回想の窓、フレンド・アイテムは今までの画面を開く
function ProfileDoors({ setPage, friendsEnabled, friendRequestCount, friendVoiceCount = 0, onOpenFriends, onOpenItems, ownedItems, onOpenEventReplayList, isEventReplayUnlocked, activeAssistant = null }) {
  const replays = typeof eventReplayList === 'function' ? eventReplayList() : [];
  const seen = replays.filter(isEventReplayUnlocked).length;
  const requests = Number(friendRequestCount) || 0, voices = Number(friendVoiceCount) || 0; // voices=フレンドから届いた、まだ見ていない声
  const items = Object.values(ownedItems || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  // 2026-12-06 束1(r1206-004): 同じ形・色違い・頭に絵文字の扉6枚をやめた。
  //   よく開く「記録」「助手」は大きい札(助手は顔の絵つき)、残りは小さい薄い板で2列。説明は大きい札だけ1行
  const faceSrc = activeAssistant && typeof assistantFaceSrc === 'function' ? assistantFaceSrc(activeAssistant, 'happy') : null;
  const big = [
    { id: 'records', label: '記録', note: '遊びごとの記録', onClick: () => setPage('records') },
    { id: 'assistant', label: '助手', note: '仲良し度・関係図', onClick: () => setPage('assistant'), face: faceSrc },
  ];
  const small = [
    replays.length > 0 && { id: 'memories', label: '思い出', note: `${seen}/${replays.length}`, onClick: onOpenEventReplayList },
    { id: 'looks', label: '見た目', note: '', onClick: () => setPage('looks') },
    friendsEnabled && { id: 'friends', label: 'フレンド', note: requests > 0 ? `申請${requests}` : voices > 0 ? `声${voices}` : '', onClick: onOpenFriends, badge: requests + voices },
    { id: 'items', label: 'アイテム', note: `${items}個`, onClick: onOpenItems },
  ].filter(Boolean);
  const friendAttrs = (d) => (d.id === 'friends' ? { 'data-profile-friends': true, 'data-friend-requests': requests } : {});
  const badge = (d) => (d.badge > 0 ? <span data-friend-badge aria-hidden="true" className="absolute -right-1 -top-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-black text-white">{Math.min(99, d.badge)}</span> : null);
  return (
    <div className="mb-3" data-profile-doors>
      <div className="mb-2 grid grid-cols-2 gap-2">
        {big.map((d) => (
          <TapCard key={d.id} data-profile-door={d.id} onClick={d.onClick} className="min-w-0 rounded-2xl border border-white/10 bg-slate-900 px-3 py-2">
            {/* .mhg-tap は display:block なので、横に並べるのは中の箱でする */}
            <span className="flex min-h-[48px] items-center gap-2">
            {d.face ? <GameIcon src={d.face} size={44} round /> : null}
            <span className="min-w-0"><b className="block whitespace-nowrap text-[16px] font-black leading-tight text-white">{d.label}</b>
              <small className="mt-0.5 block text-[11px] font-bold leading-tight text-slate-400" style={JA_LABEL_STYLE}>{jaWrap(d.note)}</small></span>
            </span>
          </TapCard>
        ))}
      </div>
      <div className={`grid gap-2 ${small.length >= 4 ? 'grid-cols-4 max-[359px]:grid-cols-2' : 'grid-cols-3'}`}>
        {small.map((d) => (
          <span key={d.id} className="relative block min-w-0">
            <PlateButton thin wide data-profile-door={d.id} {...friendAttrs(d)} onClick={d.onClick} style={{ minHeight: 48, flexDirection: 'column', gap: 0, lineHeight: 1.2, padding: '4px 2px' }}>
              <b className="block whitespace-nowrap text-[13px] font-black max-[359px]:text-[11px]">{d.label}</b>
              {d.note ? <small {...(d.id === 'friends' ? { 'data-profile-friends-note': true } : {})} className={`block whitespace-nowrap text-[10px] font-bold ${d.badge ? 'text-rose-200' : 'text-slate-400'}`}>{d.note}</small> : null}
            </PlateButton>
            {badge(d)}
          </span>
        ))}
      </div>
    </div>
  );
}

const profileFullNumber = (value) => {
  const n = Number(value);
  return (Number.isFinite(n) ? Math.floor(n) : 0).toLocaleString('ja-JP');
};
function ProfileScreen({
  onCardShareGo = null, // 見せる札の「バトルカードのデッキ」(95 の CardShareDeckTile)を押したとき → デッキ登録の画面へ(60-app)
  activeAssistant, assistantBond, assistantBondLevelNow, assistantBonds, assistantCallStyle, attemptCounts,
  breederIcon, breederLevel, breederName, breederPoints, extremeBestScores, extremeClearCounts,
  finishOnboarding, gold, highScores, isEventReplayUnlocked, modeRecordFor, onboarded,
  onboardingIcon, onboardingName, onboardingPreview, ownedItems, playtimeView, playtimeAllDevicesMs = 0, playtimeContents = null, proHighScores,
  profileBattleMode, profileFrameId, ownedProfileFrames, quickHighestWaves, resolveIconUrl, selectedAssistantId, speciesChallengeProgress,
  // タクティクスバトルの記録(モードidごとに {hs,clears,waves})と、その種族チャレンジの進み具合
  tacticsRecordsOf, speciesChallengeProgressOf,
  costumeEnabled=false, wornCostume=null, onOpenCostumePicker=null,
  onBack, onOpenNameEdit, onOpenIconPicker, onOpenFramePicker, onOpenDex, onOpenItems, onOpenCallStylePicker, onOpenAssistantPicker, moreAssistants = false, talkedCallname = null,
  onSelectBattleMode, onOpenEventReplayList, onOpenSpeciesRecords,
  rhythmHistoryCount, onOpenRhythmHistory,
  // フレンド画面への入口。公開前(friendsEnabled=false)は出さない
  friendsEnabled = false, onOpenFriends, friendRequestCount = 0, friendVoiceCount = 0,
  // フレンドに見せる「好きなモンスター」(選んでいなければ null)と、選ぶ画面を開く操作
  favoriteMasu = null, onOpenFavoritePicker,
  // フレンドのプロフィールに出る「ひとこと」(自由入力・30文字まで)と、書き換える画面を開く操作
  profileMessage = '', onOpenMessageEditor,
  // 性別(男の子/女の子/答えない)。助手・マスモンの呼び方のもとにする。ほかの人には見せない(2026-11-06 社長)
  breederGender = 'none', onSelectBreederGender = null,
  // 選べる助手だけ(イベントで加入する助手は、その会話を見るまで並べない)。
  // 渡されなければ今までどおり全員を並べる
  unlockedAssistants,
  // 助手どうしの特別なお話を見返す(関係図のボタン)
  onReplayPeerTalk = null,
  // 助手どうしの差し入れ・友情のしるし(持っている数 { gift, token } と、使う操作。使えたら2人のひとことの台本を返す)
  peerItems = null, onUsePeerItem = null,
}) {
  // プレイ時間の合計。名刺・記録で同じ数を出す(ほかの端末の分も入れた合計と、遊びごとの足し算の大きい方)
  const playBaseMs = Math.max(playtimeView.totalMs, Number(playtimeAllDevicesMs) || 0), playView = playtimeContents ? playtimeContentView(playtimeContents.rows, playBaseMs) : null, playTotalMs = playView ? playView.total : playBaseMs;
  // モンヒロビートの実績。曲の記録はモンヒロビートを開くまで読み込まれないので、ここで保存から直接読む
  const [rhythmAchRows, setRhythmAchRows] = React.useState([]);
  // 仲良し度のごほうび一覧を開いているか(画面の中だけの状態。保存しない)
  const [bondRewardListOpen, setBondRewardListOpen] = React.useState(false);
  // 案B(2026-11-23 社長): 上のページ(名刺と扉)と、扉の先の「記録・助手・見た目」のページ。画面の中だけの状態で保存しない。
  // 詳しい記録や図鑑などの別の画面から戻ったときに同じページへ戻れるよう、遊んでいるあいだだけ覚えておく(HOME へ戻ると上のページ)
  const [page, setPageRaw] = React.useState(() => (!onboarded || onboardingPreview) ? 'top' : (profileBattleMode ? 'records' : profilePageMemo.page));
  const listRef = React.useRef(null);
  const setPage = (next) => { profilePageMemo.page = next; setPageRaw(next); if (listRef.current) listRef.current.scrollTop = 0; };
  const subPage = PROFILE_SUB_PAGES[page] || null;
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const best = await loadRhythmBestRecordsNow();
        if (alive) setRhythmAchRows(friendsRhythmAchievements(best));
      } catch (error) { /* 読めなければ実績の表を出さないだけ */ }
    })();
    return () => { alive = false; };
  }, []);
  const assistantChoices = Array.isArray(unlockedAssistants) && unlockedAssistants.length
    ? unlockedAssistants : ASSISTANT_LIST.filter(a => typeof assistantReleased !== 'function' || assistantReleased(a.id));
  // 全画面の一新(印が入の時だけ)。はじめての設定の間は、今までの画面のまま
  const fresh = homeRefreshOn() && onboarded && !onboardingPreview, refreshTop = fresh && page === 'top';
  const expText = `${breederLevel.xpIntoLevel.toLocaleString()} / ${breederLevel.xpForNext.toLocaleString()} XP`;
  const exactAmount = (type, amount) => {
    if (!refreshTop) return <CompactCount value={amount} className="text-[13px] font-black text-white tabular-nums"/>;
    const text = profileFullNumber(amount); // 新しい見た目の上のページは、いつも正確な数を全部出す
    return <b data-profile-amount={type} className={text.length >= 12 ? 'long' : undefined}>{text}</b>;
  };
  const amounts = { gold: exactAmount('diamonds', gold), points: exactAmount('breeder-points', breederPoints) };
  const profileStats = (
        <div className="mb-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-slate-900" data-profile-stats>
          <div className="flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center">
            <span className="flex items-center gap-1 text-[11px] font-bold text-slate-400"><Gem size={11}/>ダイヤ</span>
            {amounts.gold}
          </div>
          <div className="flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center">
            <span className="flex items-center gap-1 text-[11px] font-bold text-slate-400"><Coins size={11}/>ブリーダーP</span>
            {amounts.points}
          </div>
          <div className="flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center">
            <span className="flex items-center gap-1 text-[11px] font-bold text-slate-400"><Timer size={11}/>プレイ時間</span>
            {/* ほかの端末でも遊んでいれば、その合計を出す(2026-10-06。この端末のぶんだけだと、端末を替えたときに減って見えた) */}
            <span className="text-[13px] font-black text-white tabular-nums">{formatPlaytime(playTotalMs)}</span>
          </div>
        </div>
);
  // 根で safe-area を足さない(index.html の body が env(safe-area-inset-*) を持っており、
  // ここで足すとノッチぶんを二重に取る)。デバッグのプレビュー中だけ、画面の上に重なる
  // 固定の帯(60-app.jsx の data-onboarding-preview-bar)ぶんだけ下げる。
  return (
      <div data-mh-screen data-rfb={fresh ? 'profile' : undefined} className={SCREEN_SHELL_CLASS} style={onboardingPreview?{paddingTop:'3.25rem'}:undefined}>
        {/* はじめての設定が終わるまでは、まだ帰る場所(HOME)が無いので戻るボタンを出さない */}
        <ScreenHead title={subPage?subPage.title:'プロフィール'} accent={subPage?subPage.accent:'text-indigo-400'} accentStyle={PROFILE_HEAD_STYLE} wrapTitle right={typeof TimeOfDayClock==='function'?<TimeOfDayClock/>:null}
          onBack={(onboarded&&!onboardingPreview)?(subPage?()=>setPage('top'):()=>{ profilePageMemo.page='top'; onBack(); }):null} backLabel={subPage?'プロフィールへ戻る':'ホームへ戻る'}/>
        <div className="shrink-0 w-full max-w-md mx-auto mb-3"><AssistantBubble scene="profile" compact/></div>
        <div ref={listRef} data-profile-page={page} className={`${SCREEN_LIST_CLASS} pb-4`}>
        {/* はじめての設定。ここで名前とアイコンを決めてもらい、そのまま村の案内へ続ける。
            進み具合(どちらが決まっているか)に応じて、みゅあが次にやることを教える */}
        {(!onboarded||onboardingPreview)&&(()=>{
          const hasName=!!(onboardingName||'').trim();
          const hasIcon=!!onboardingIcon;
          const ready=hasName&&hasIcon;
          const step=(typeof findAssistantOnboarding==='function')?findAssistantOnboarding(hasName,hasIcon,selectedAssistantId):null;
          return(
          <div className="mb-4 rounded-2xl border border-indigo-400/60 bg-indigo-950/50 p-3">
            {onboardingPreview&&<div className="-mx-3 -mt-3 mb-2 px-3 py-1.5 rounded-t-xl bg-fuchsia-700 text-white text-[10px] font-black tracking-widest">DEBUG・見るだけの表示です。名前もアイコンも保存されません</div>}
            <div className="mb-2"><ScreenSectionLabel>初めての設定</ScreenSectionLabel></div>
            <AssistantBubble line={step?.t||null} expression={step?.e||null} helpRef="basics/onboarding" compact/>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button onClick={()=>onOpenNameEdit(hasName?breederName:'')} className={`min-h-[44px] rounded-xl border text-[11px] font-black active:scale-95 ${hasName?'bg-emerald-950/60 border-emerald-400/60 text-emerald-200':'bg-slate-900 border-indigo-400/60 text-white'}`}>{hasName?'✓ 名前':'名前を決める'}</button>
              <button onClick={onOpenIconPicker} className={`min-h-[44px] rounded-xl border text-[11px] font-black active:scale-95 ${hasIcon?'bg-emerald-950/60 border-emerald-400/60 text-emerald-200':'bg-slate-900 border-indigo-400/60 text-white'}`}>{hasIcon?'✓ アイコン':'アイコンを選ぶ'}</button>
            </div>
            <button disabled={!ready} onClick={finishOnboarding} className="w-full mt-2 min-h-[52px] rounded-xl bg-pink-400 font-black text-sm text-black disabled:opacity-40 active:scale-[.98]">決定！</button>
            <div className="text-[10px] text-slate-400 text-center mt-1.5">名前もアイコンも、あとからこの画面でいつでも変えられます</div>
          </div>);
        })()}
        {page==='top'&&fresh&&<RefreshProfileTop {...{ breederIcon, breederName, breederLevel, expText, profileFrameId, resolveIconUrl, amounts, favoriteMasu, friendsEnabled, profileMessage, onCardShareGo, onOpenIconPicker, onOpenNameEdit, onOpenMessageEditor, onOpenFavoritePicker, highScores, rhythmAchRows, assistantBonds, assistantChoices, setPage, friendRequestCount, friendVoiceCount, onOpenFriends, onOpenItems, ownedItems, onOpenEventReplayList, isEventReplayUnlocked, activeAssistant }} playMs={playTotalMs}/>}
        {page==='top'&&!fresh&&<div data-profile-top><div className="min-w-0">
        {/* ① 名刺: アイコン・名前・Lv・XP を横に並べて、画面の高さを食わないようにする。
            アイコンを押すと選択画面、名前を押すと書き換え。フレームを選んでいるときだけ、もとから付いている紫の縁を消して二重に見せない */}
        <div className={`${SCREEN_PANEL_CLASS} mb-3`} data-profile-card>
          <div className="flex items-center gap-3">
            <button onClick={onOpenIconPicker} aria-label="ブリーダーアイコンを変える" className={`relative shrink-0 rounded-full bg-slate-800 border-2 flex items-center justify-center active:scale-95 h-20 w-20 ${hasProfileFrame(profileFrameId)?'border-transparent':'border-indigo-400/50'}`}>
              <ProfileAvatar src={resolveIconUrl(breederIcon)} id={breederIcon} frameId={profileFrameId} alt="icon" className="w-full h-full"
                fallback={<User size={36} className="text-indigo-400"/>}
                badge={<span className="absolute bottom-0 inset-x-0 bg-black/60 py-0.5 flex items-center justify-center"><Edit3 size={12} className="text-white"/></span>}/>
            </button>
            <div className="min-w-0 flex-1">
              <button onClick={()=>onOpenNameEdit(breederName)} className="flex min-h-[40px] max-w-full items-center gap-1.5 active:scale-95">
                <span data-profile-name className="min-w-0 break-words text-left text-lg font-black leading-tight text-white max-[359px]:text-base" style={JA_LABEL_STYLE}>{jaWrap(breederName)}</span><Edit3 size={13} className="shrink-0 text-slate-400"/>
              </button>
              <div className="flex items-center gap-1.5"><Crown size={14} className="text-amber-300"/><span className="text-base font-black text-indigo-200">LV.{breederLevel.level}</span></div>
                <div className="mt-1.5">
                  <div className="h-2 rounded-full border border-white/5 bg-black/40 overflow-hidden"><div className="h-full bg-gradient-to-r from-indigo-500 to-purple-400" style={{width:`${Math.min(100,(breederLevel.xpIntoLevel/breederLevel.xpForNext)*100)}%`}}></div></div>
                  <div className="mt-0.5 text-[10px] text-slate-400 font-mono">{expText}</div>
                </div>
            </div>
          </div>
          <ProfileTitleChip/>
          {onboarded&&!onboardingPreview&&friendsEnabled&&(
            <div className="mt-2">
            <button type="button" data-profile-message onClick={onOpenMessageEditor} className="flex w-full min-h-[44px] items-center gap-2 rounded-xl border border-pink-400/30 bg-black/30 px-3 py-2 text-left active:scale-[.98]">
              <span className="text-lg" aria-hidden="true">💬</span>
              <span className="min-w-0 flex-1"><small className="block text-[10px] font-black text-pink-300">ひとこと</small><b className="block break-words text-[12px] font-black leading-snug text-white" style={JA_LABEL_STYLE}>{profileMessage?`「${profileMessage}」`:<>まだ<wbr/>書いていません</>}</b></span>
              <Edit3 size={13} className="shrink-0 text-slate-400"/>
            </button>
            </div>
          )}
        </div>
        {/* いちばんの記録(案B)。保存済みの記録を読むだけ */}
        {onboarded&&!onboardingPreview&&<ProfileHighlights highScores={highScores} rhythmAchRows={rhythmAchRows} assistantBonds={assistantBonds} assistantChoices={assistantChoices}/>}
        </div>
        <div className="min-w-0">
        {/* ①-2 見せる札(2026-10-29 社長が案Bを選んだ)。フレンドにも同じ形で見える物を、名刺のすぐ下に並べる。
            ひとことは名刺の下の1行、好きなモンスターとバトルカードのデッキは同じ形の札で横に2枚(デッキの札は 95 の CardShareDeckTile) */}
        {onboarded&&!onboardingPreview&&friendsEnabled&&(()=>{
          const base=favoriteMasu?ALL_PLAYER_MONSTERS[favoriteMasu.baseId]:null;
          const face=base?friendsFaceIconOf(favoriteMasu.baseId):null;
          return (
          <section className="mb-3" data-profile-showcase>
            <div className="mb-1"><ScreenSectionLabel>見せる欄（フレンドにもこう見えます）</ScreenSectionLabel></div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" data-profile-favorite-masu onClick={onOpenFavoritePicker} className="flex min-h-[132px] flex-col items-start gap-1 rounded-2xl border-2 border-amber-600/60 bg-indigo-950/50 p-2 text-left active:scale-[.98]">
                <small className="text-[10px] font-black text-amber-300" style={JA_LABEL_STYLE}>{jaWrap('好きなモンスター')}</small>
                {face?<ProfileAvatar src={face.src} id={face.id} className="h-14 w-14 shrink-0"/>:<span className="flex h-14 w-14 items-center justify-center text-3xl" aria-hidden="true">💗</span>}
                <b className="block w-full break-words text-[13px] font-black leading-tight text-white">{base?base.name:<>まだ<wbr/>選んでいません</>}</b>
                {base&&<small className="text-[10px] font-black text-pink-300">絆Lv.{masuBondLevelInfo(favoriteMasu).level}</small>}
              </button>
              {typeof CardShareDeckTile==='function'&&<CardShareDeckTile mode="self" onOpen={()=>{ if(typeof onCardShareGo==='function') onCardShareGo({ kind:'register' }); }}/>}
            </div>
          </section>);
        })()}
        {onboarded&&!onboardingPreview&&<ProfileDoors setPage={setPage} friendsEnabled={friendsEnabled} friendRequestCount={friendRequestCount} friendVoiceCount={friendVoiceCount}
          onOpenFriends={onOpenFriends} onOpenItems={onOpenItems} ownedItems={ownedItems} onOpenEventReplayList={onOpenEventReplayList} isEventReplayUnlocked={isEventReplayUnlocked} activeAssistant={activeAssistant}/>}
        {/* ③ 持ちもの。ダイヤ・ブリーダーP・プレイ時間を1行に。プレイ時間は下の「くわしい記録」を開くと、今日・遊んだ日・いちばん長かった日・数え始めた日が出る
            (これまで数えていなかったので、既存のプレイヤーは0から始まる。いつからの記録かが分からないと短すぎると誤解される) */}
        {profileStats}
        </div></div>}
        {/* 見た目(案B の扉): 性別・アイコン・フレーム・図鑑・着替え */}
        {page==='looks'&&(
          <div className={`${SCREEN_PANEL_CLASS} mb-3`} data-profile-looks>
          {/* 主役: いまの見た目(アイコン + フレーム)を大きく。押すとアイコンを選び直す(2026-12-06 束1 r1206-004) */}
          <div data-profile-looks-stage className="mb-3 flex items-center justify-center rounded-xl bg-black/25" style={{height:'clamp(120px, calc(var(--mh-vh) - 480px), 340px)'}}>
            <button type="button" data-profile-looks-hero onClick={onOpenIconPicker} aria-label="ブリーダーアイコンを変える"
              className={`block rounded-full bg-slate-800 active:translate-y-0.5 ${hasProfileFrame(profileFrameId)?'':'border-2 border-indigo-400/50'}`} style={{height:'min(220px, calc(100% - 16px))',aspectRatio:'1 / 1'}}>
              <ProfileAvatar src={resolveIconUrl(breederIcon)} id={breederIcon} frameId={profileFrameId} alt="icon" className="w-full h-full" fallback={<User size={44} className="text-indigo-400"/>}/>
            </button>
          </div>
          {onSelectBreederGender&&!onboardingPreview&&(
            <div className="mb-3" data-profile-gender>
              <div className="flex items-center gap-2">
                <small className="w-9 shrink-0 text-[11px] font-black leading-tight text-slate-300">性別</small>
                <div className="mhg-seg flex-1" role="radiogroup" aria-label="性別">
                  {[['male','男の子'],['female','女の子'],['none','答えない']].map(([id,label])=>(
                    <button key={id} type="button" role="radio" aria-checked={breederGender===id} aria-pressed={breederGender===id} data-gender={id} onClick={()=>onSelectBreederGender(id)}
                      className="whitespace-nowrap text-[11px] font-black max-[359px]:px-1">{label}</button>
                  ))}
                </div>
              </div>
              {/* 左の「非公開」が「答えない」と同じ意味に読めた(2026-11-22 点検 #7059・r1119-080)。ほかの人に見せないことは下に1行で書く */}
              <p className="mt-1 pl-11 text-[10px] font-bold leading-tight text-slate-400">ほかの人には見せません</p>
            </div>
          )}
          {/* ② 着せかえの札(アイコン・フレーム・図鑑・着替え)。絵がある物は絵を見せ、見出しの色分け・絵文字はやめた(束1)。
              増えても、ここへ同じ形で足していく */}
          {(()=>{
            const frameName=(profileFrameById(normalizeProfileFrameId(profileFrameId))||{}).name||'フレームなし';
            const tile='min-h-[68px] min-w-0 rounded-2xl border border-white/10 bg-slate-900 px-2.5 py-2 text-left max-[359px]:px-2';
            const art='flex h-11 w-11 shrink-0 items-center justify-center max-[359px]:h-8 max-[359px]:w-8';
            const body=(head,value)=>(<span className="min-w-0 flex-1"><small className="block text-[11px] font-black text-slate-400">{head}</small><b className="block break-words text-[13px] max-[359px]:text-[11px] font-black leading-tight text-white" style={JA_LABEL_STYLE}>{value}</b></span>);
            return (
            <div className="grid grid-cols-2 gap-2" data-profile-settings>
              <TapCard data-profile-tile="icon" onClick={onOpenIconPicker} className={tile}>
                <span className="flex items-center gap-2 max-[359px]:gap-1.5"><span className={art}><ProfileAvatar src={resolveIconUrl(breederIcon)} id={breederIcon} alt="" fit small className="h-full w-full" fallback={<User size={24} className="text-indigo-400"/>}/></span>{body('アイコン',<>選び<wbr/>なおす</>)}</span>
              </TapCard>
              <TapCard data-profile-tile="frame" onClick={onOpenFramePicker} className={tile}>
                <span className="flex items-center gap-2 max-[359px]:gap-1.5"><span className={art}><ProfileAvatar src={resolveIconUrl(breederIcon)} id={breederIcon} frameId={profileFrameId} alt="" fit small className="h-full w-full" fallback={<User size={24} className="text-indigo-400"/>}/></span>{body('フレーム',frameName==='フレームなし'?<>フレーム<wbr/>なし</>:jaWrap(frameName))}</span>
              </TapCard>
              {/* アイコン・フレーム図鑑(2026-10-25)。集めたもの・まだのものを一覧で見る */}
              {onboarded&&!onboardingPreview&&onOpenDex&&(
                <TapCard data-profile-tile="dex" onClick={onOpenDex} className={tile}>
                  <span className="flex items-center gap-2">{fresh&&<span className={art}><GameMark id="picture" size={34}/></span>}{body('図鑑',<>アイコン・<wbr/>フレーム</>)}</span>
                </TapCard>
              )}
              {costumeEnabled&&onOpenCostumePicker&&(
                <TapCard data-profile-tile="costume" onClick={onOpenCostumePicker} className={tile}>
                  <span className="flex items-center gap-2">{activeAssistant&&<span className={art}><AssistantFace who={activeAssistant} size={40} accent={activeAssistant.accent} expression="happy"/></span>}{body('着替え',wornCostume?wornCostume.name:(typeof assistantDefaultOutfitName==='function'?assistantDefaultOutfitName(selectedAssistantId):'元の服'))}</span>
                </TapCard>
              )}
            </div>);
          })()}
          </div>
        )}
        {/* 遊びごとのプレイ時間(2027-01-02 r1226-883)。公開の印が切の間(null)は、今までの1行のまま */}
        {page==='records'&&playtimeContents&&<><ScreenSectionLabel>プレイ時間</ScreenSectionLabel>
          <PlaytimeContents view={playView}
            head={<div className="pt-sum" data-profile-playtime-sum>
              <span>合計<b>{formatPlaytime(playTotalMs)}</b></span>
              <span>今日<b>{formatPlaytime(playtimeTodayMs(playtimeView))}</b></span>
              <span>遊んだ日<b>{playtimeView.days}日</b></span>
              {playtimeView.longest.day&&<span>1番長かった日<b>{formatPlaytime(playtimeView.longest.ms)}</b></span>}
              {playtimeView.since&&<span>数え始め<b>{friendsDayText(playtimeView.since)}</b></span>}
              {(Number(playtimeAllDevicesMs)||0)>playtimeView.totalMs&&<span data-profile-playtime-devices>この端末では<b>{formatPlaytime(playtimeView.totalMs)}</b></span>}
            </div>}
            foot={<PlaytimeShowSetting on={playtimeContents.on} onChange={playtimeContents.onShow}/>}/></>}
        {page==='records'&&!playtimeContents&&<details data-profile-playtime className="mb-3 rounded-xl border border-indigo-500/20 bg-indigo-950/30 px-3 py-2">
          <summary className="cursor-pointer text-[11px] font-black text-indigo-200">プレイ時間の詳しい記録</summary>
          <div className="mt-2 flex flex-col items-center gap-1">
            <div className="flex items-center gap-2 text-[11px] font-black text-indigo-300">
              <span>今日 <span className="text-white font-mono">{formatPlaytime(playtimeTodayMs(playtimeView))}</span></span>
              <span className="text-slate-400">/</span>
              <span>遊んだ日 <span className="text-white font-mono">{playtimeView.days}</span>日</span>
            </div>
            {playtimeView.longest.day&&(
              <div className="text-[10px] text-slate-400 font-bold">1番長かった日 {formatPlaytime(playtimeView.longest.ms)}（{playtimeView.longest.day}）</div>
            )}
            <div className="text-[10px] text-slate-400 font-bold">{playtimeView.since?`${playtimeView.since} から数えています`:'いま数え始めたところです'}</div>
            {(Number(playtimeAllDevicesMs) || 0) > playtimeView.totalMs&&(
              <div data-profile-playtime-devices className="text-[10px] text-sky-300 font-bold">ほかの端末で遊んだぶんも合わせた合計です（この端末だけでは {formatPlaytime(playtimeView.totalMs)}）</div>
            )}
          </div>
        </details>}
        {/* 助手との仲良し度。遊ぶほど増えて、呼び方と話す内容が変わる。
            助手ごとに別々に貯まるので、切り替えても片方が消えることはない */}
        {page==='assistant'&&onboarded&&!onboardingPreview&&(()=>{
          const stage=(typeof assistantBondStageByLevel==='function')?assistantBondStageByLevel(assistantBondLevelNow,selectedAssistantId):null;
          const next=(typeof assistantBondNext==='function')?assistantBondNext(assistantBond.points):null;
          const from=stage?stage.need:0;
          const width=next?Math.max(0,Math.min(100,((assistantBond.points-from)/Math.max(1,next.need-from))*100)):100;
          const accent=activeAssistant.accent||'#f472b6';
          const canCall=assistantBondLevelNow>=((typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL!=='undefined'&&ASSISTANT_CALL_STYLE_UNLOCK_LEVEL)||6)||!!talkedCallname;
          const callText=jaWrap(assistantSpeakText('{name}',breederName,assistantBondLevelNow,assistantCallStyle,selectedAssistantId));
          if(fresh) return <RefreshProfileAssistant {...{ who:activeAssistant, accent, level:assistantBondLevelNow, stage, next, width, canCall, callText, assistantChoices, assistantBonds, selectedAssistantId, ownedProfileFrames, breederIcon, resolveIconUrl, onOpenCallStylePicker, onOpenFramePicker, onOpenAssistantPicker }} onOpenRewards={()=>setBondRewardListOpen(true)}>
            {bondRewardListOpen&&<AssistantBondRewardList who={activeAssistant} level={assistantBondLevelNow} breederIcon={breederIcon} resolveIconUrl={resolveIconUrl} onClose={()=>setBondRewardListOpen(false)}/>}
            {assistantChoices.length>1&&typeof AssistantPeerMap==='function'&&assistantPeerEnabled()&&<AssistantPeerMap metIds={assistantChoices.map(w=>w.id)} onReplay={onReplayPeerTalk} peerItems={peerItems} onUseItem={onUsePeerItem}/>}
          </RefreshProfileAssistant>;
          return(
            <div className="mb-4 rounded-2xl bg-slate-900/70 p-3" style={{border:`1px solid ${accent}66`}}>
              <div className="flex items-center gap-2">
                <AssistantFace who={activeAssistant} size={40} accent={accent} expression={assistantBondLevelNow>=4?'excited':assistantBondLevelNow>=2?'happy':'normal'}/>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-black tracking-widest" style={{color:accent}}><span className="inline-block">{activeAssistant.name}との</span><span className="inline-block">仲良し度</span></div>
                  <div className="flex flex-wrap gap-x-2 text-[12px] font-black text-white"><span className="whitespace-nowrap">Lv.{assistantBondLevelNow}</span>{stage&&stage.title?<span className="whitespace-nowrap">{stage.title}</span>:null}</div>
                </div>
                {/* 会話で呼び方を決めた人は、Lv6 より前でも押せる(元に戻すため・2026-11-08) */}{(assistantBondLevelNow>=((typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL!=='undefined'&&ASSISTANT_CALL_STYLE_UNLOCK_LEVEL)||6)||!!talkedCallname)?(
                  <button type="button" data-profile-call-style onClick={onOpenCallStylePicker} className="min-w-0 max-w-[45%] min-h-[44px] rounded-xl px-2 text-right active:scale-95">
                    <div className="text-[10px] text-slate-400 flex items-center justify-end gap-0.5">呼び方<Edit3 size={12}/></div>
                    <div className="text-[12px] font-black leading-tight" style={{color:accent,...JA_LABEL_STYLE}}>{jaWrap(assistantSpeakText('{name}',breederName,assistantBondLevelNow,assistantCallStyle,selectedAssistantId))}</div>
                  </button>
                ):(
                  <div className="min-w-0 max-w-[45%] px-2 text-right"><div className="text-[10px] text-slate-400">呼び方</div><div className="text-[12px] font-black leading-tight" style={{color:accent,...JA_LABEL_STYLE}}>{jaWrap(assistantSpeakText('{name}',breederName,assistantBondLevelNow,assistantCallStyle,selectedAssistantId))}</div></div>
                )}
              </div>
              <div className="mt-2 h-2 rounded-full border border-white/5 bg-black/40 overflow-hidden"><i className="block h-full rounded-full" style={{width:`${width}%`,backgroundColor:accent}}/></div>
              <div className="text-[10px] text-slate-400 font-bold mt-1 text-right">{next?`次のLv.${next.level}まで あと${next.remain}`:'1番仲良し！'}</div>
              {/* ごほうび一覧(2026-10-21)。Lvごとにもらえるもの(ギフト・飾り枠・呼び方)を見る */}
              <PlateButton thin wide data-assistant-bond-reward-open onClick={()=>setBondRewardListOpen(true)} className="mt-2">ごほうび一覧</PlateButton>
              {bondRewardListOpen&&<AssistantBondRewardList who={activeAssistant} level={assistantBondLevelNow} breederIcon={breederIcon} resolveIconUrl={resolveIconUrl} onClose={()=>setBondRewardListOpen(false)}/>}
              {/* 次にもらえる飾り枠(2026-09-16)。貯める理由がその場で見えるように、
                  仲良し度の下へ1行だけ出す。全部もらっていれば出さない */}
              {(()=>{
                const nextFrame=(typeof nextProfileFrameForAssistant==='function')
                  ? nextProfileFrameForAssistant(selectedAssistantId,assistantBondLevelNow,ownedProfileFrames) : null;
                if(!nextFrame) return null;
                const unlock=profileFrameUnlock(nextFrame);
                return (
                  <TapCard data-assistant-next-frame={nextFrame.id} onClick={onOpenFramePicker}
                    className="mt-2 w-full min-h-[56px] rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-left">
                    <span className="flex items-center gap-3">
                      <ProfileAvatar src={resolveIconUrl(breederIcon)} id={breederIcon} frameId={nextFrame.id} alt={nextFrame.name} fit small className="w-11 h-11 shrink-0" fallback={null}/>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[11px] font-black text-slate-400 leading-tight">Lv.{unlock.bondLevel}でもらえる飾り枠</span>
                        <span className="block text-[13px] font-black text-white leading-tight truncate">{nextFrame.name}</span>
                      </span>
                    </span>
                  </TapCard>
                );
              })()}
              {/* 助手の切り替え。もう片方の仲良し度Lvもここで確認できる */}
              {(assistantChoices.length>1||moreAssistants)&&(
                <div className="mt-2.5 pt-2.5 border-t border-white/10">
                  <div className="mb-1.5"><ScreenSectionLabel>いっしょに遊ぶ助手</ScreenSectionLabel></div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {assistantChoices.map(who=>{
                      const active=who.id===selectedAssistantId;
                      const lv=assistantBondLevelOf(normalizeAssistantBond(assistantBonds[who.id]).points);
                      const t=(typeof assistantBondStageByLevel==='function')?assistantBondStageByLevel(lv,who.id):null;
                      return(
                        <button key={who.id} type="button" onClick={()=>{ if(!active) onOpenAssistantPicker(); }} aria-pressed={active}
                          className={`min-h-[52px] rounded-xl px-2 py-1.5 flex items-center gap-1.5 text-left active:scale-95 ${active?'':'opacity-60'}`}
                          style={{border:active?'2px solid #fde047':'1px solid rgba(255,255,255,.1)',backgroundColor:active?`${who.accent}22`:'rgba(15,23,42,.6)'}}>
                          <AssistantFace who={who} size={30} accent={who.accent} expression={active?'happy':'normal'}/>
                          <span className="min-w-0 flex-1">
                            <b className="block text-[12px] font-black leading-tight text-white break-words [text-wrap:balance]">{who.name}</b>
                            {/* 幅320で「Lv.1 はじめま…」と切れていた(2026-10-27 ダメダシくんの指摘 e02)。切らずに出す。
                                「はじめまし/て」と言葉の途中で折れないよう、Lv と名前をそれぞれ折れない塊にし、折れるのはそのあいだだけ */}
                            <small className="flex flex-wrap gap-x-1 text-[10px] leading-snug text-slate-400"><span className="whitespace-nowrap">Lv.{lv}</span>{t&&t.title?<span className="whitespace-nowrap">{t.title}</span>:null}</small>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-slate-400">仲良し度は助手ごとに貯まります</div>
                  {/* まだ助手でない助手がいるあいだの入口。押すと、アシストカードを使った回数(あと何回か)が並ぶ窓が開く。助手が1人だけの間も出す */}
                  {moreAssistants&&<div className="pt-2.5"><PlateButton thin wide data-assistant-more onClick={onOpenAssistantPicker}>助手を増やす ▶</PlateButton></div>}
                  {/* 助手どうしの関係図(2026-11-07)。公開の印 assistantPeer の後ろ。特別なお話の見返しは 60-app が流す */}
                  {assistantChoices.length>1&&typeof AssistantPeerMap==='function'&&assistantPeerEnabled()&&(
                    <div className="mt-3">
                      {/* 助手たちの今(公開の印 assistantLife)の入口 */}
                      {typeof assistantLifeEnabled==='function'&&assistantLifeEnabled()&&(
                        <PlateButton thin wide data-assistant-life-open-profile onClick={assistantLifeOpenScreen} className="mb-2">助手ライフを開く ▶</PlateButton>)}
                      <AssistantPeerMap metIds={assistantChoices.map(w=>w.id)} onReplay={onReplayPeerTalk} peerItems={peerItems} onUseItem={onUsePeerItem}/>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}
        {/* 保存済みの各モード記録を読むだけのプロフィール表示。新しい保存キーは作らない。 */}
        {page==='records'&&(()=>{
          const difficultyIds=Object.keys(DIFFICULTY_SETTINGS);
          // タクティクスバトルのモードは、遊べるようになったものから同じ並びへ加わる
          // (β版ではタクティクスプロだけ)。判定は battleModePlayable の1か所に任せる
          const modes=[...PUBLIC_BATTLE_MODES,EXTREME_MODE,SPECIES_CHALLENGE_MODE,
            ...[TACTICS_MODE,TACTICS_SPECIES_MODE,TACTICS_PRO_MODE].filter(mode=>battleModePlayable(mode.id))];
          const selected=modes.find(mode=>mode.id===profileBattleMode)||null;
          const progressOf=(mode)=>(typeof speciesChallengeProgressOf==='function'
            ? speciesChallengeProgressOf(mode) : speciesChallengeProgress);
          const speciesSummaryOf=(mode)=>speciesChallengeProfileSummary(progressOf(mode));
          const speciesSummary=speciesSummaryOf(BATTLE_MODE_SPECIES_CHALLENGE);
          const speciesDifficultyLabel=(id)=>DIFFICULTY_SETTINGS[id]?.label||ALL_EXTREME_DIFFICULTIES.find(setting=>setting.id===id)?.label||id;
          const tacticsHsOf=(modeId)=>(typeof tacticsRecordsOf==='function'?tacticsRecordsOf(modeId).hs:{});
          const scoreMapFor=(mode)=>isTacticsMode(mode.id)?tacticsHsOf(mode.id):isProMode(mode.id)?proHighScores:highScores;
          const representativeFor=(mode)=>{
            if(isSpeciesChallengeMode(mode.id)){
              const summary=speciesSummaryOf(mode.id);
              return summary.bestScore>0?`最高スコア: ${summary.bestScore.toLocaleString()} pt`:'最高スコア: 記録なし';
            }
            if(isQuickMode(mode.id)){
              const wave=highestModeWave(quickHighestWaves,difficultyIds);
              return wave>0?`最高到達 WAVE ${wave}`:'未記録';
            }
            const scores=mode.id===EXTREME_MODE.id
              ? extremeBestScores
              : scoreMapFor(mode);
            const ids=mode.id===EXTREME_MODE.id?PUBLIC_EXTREME_DIFFICULTIES.map(item=>item.id)
              :isTacticsMode(mode.id)?TACTICS_DIFFICULTY_IDS:difficultyIds;
            const best=highestModeScore(scores,ids);
            return best>0?`最高スコア ${best.toLocaleString()} pt`:'未記録';
          };
          return <><section className="mb-4" data-profile-battle-records>
            <ScreenSectionLabel>バトル記録</ScreenSectionLabel>
            {!selected&&fresh?<RefreshModeRecords modes={modes} textOf={representativeFor} summaryOf={speciesSummaryOf} bestText={speciesSummary.bestScore>0?`${speciesChallengeSpeciesName(speciesSummary.bestSpeciesId)} / ${speciesDifficultyLabel(speciesSummary.bestDifficultyId)}`:'記録なし'} onOpen={(mode)=>isSpeciesChallengeMode(mode.id)?onOpenSpeciesRecords(mode.id):onSelectBattleMode(mode.id)}/>:!selected?(
              <div className="flex flex-col gap-1.5">
                {/* 1モード1行(2026-10-29 案B)。押すと今までどおり詳しい記録が開く */}
                {modes.map(mode=>{const species=isSpeciesChallengeMode(mode.id);return <TapCard key={mode.id} data-profile-mode={mode.id} onClick={()=>species?onOpenSpeciesRecords(mode.id):onSelectBattleMode(mode.id)} className="w-full min-h-[52px] rounded-2xl border border-white/10 bg-slate-900 px-3 py-2 text-left">
                  <span className="flex items-center gap-2"><i aria-hidden="true" className="block w-1 self-stretch shrink-0 rounded-full" style={{backgroundColor:mode.color}}/><span className="min-w-0 flex-1"><b className="block whitespace-nowrap text-[13px] font-black text-white">{mode.label}</b><small className="block text-[11px] font-black" style={{color:mode.color}}>{representativeFor(mode)}</small>{species&&<><small className="block truncate text-[11px] font-black text-slate-300">最高記録: {speciesSummary.bestScore>0?`${speciesChallengeSpeciesName(speciesSummary.bestSpeciesId)} / ${speciesDifficultyLabel(speciesSummary.bestDifficultyId)}`:'記録なし'}</small><small className="block text-[11px] font-black text-slate-300">クリア: {speciesSummary.clearedCount} / {speciesSummary.totalCount}</small></>}</span></span>
                </TapCard>})}
              </div>
            ):(
              <div className={SCREEN_PANEL_CLASS} style={{borderColor:`${selected.color}66`}}>
                <button type="button" onClick={()=>onSelectBattleMode(null)} className={`${SCREEN_PANEL_FLAT_CLASS} mb-3 flex min-h-[44px] w-full items-center gap-2 text-left active:scale-[.98]`}><ArrowLeft size={16} className="shrink-0 text-slate-400"/><span className="text-lg" aria-hidden="true">{selected.emoji}</span><span className="font-black text-[13px]">{selected.label}の記録</span></button>
                <div className="flex flex-col gap-2">
                  {selected.id===EXTREME_MODE.id
                    ? (()=>{const row=(setting)=>{const score=extremeBestScores[setting.id]||0;const clears=extremeClearCounts[setting.id]||0;const played=score>0||clears>0;return <div key={setting.id} className="rounded-xl border border-white/10 bg-black/30 p-3"><b className="block text-[13px] text-fuchsia-200">{setting.label}</b>{played?<div className="mt-2 grid grid-cols-2 gap-2 text-center"><div><small className="block text-[10px] text-slate-400">最高スコア</small><strong className="block text-[12px] text-amber-300"><ScoreFit value={score} unit=" pt"/></strong></div><div><small className="block text-[10px] text-slate-400">クリア回数</small><strong className="text-[12px] text-emerald-300">{clears}回</strong></div></div>:<div className="mt-2 text-center text-[11px] font-black text-slate-400">未記録</div>}</div>};
                      // 冥界チャレンジ(INFERNO・COCYTUS)は見出しを付けて分ける(2026-11-01)。読むキーは同じ
                      return <>{PUBLIC_EXTREME_TAB_DIFFICULTIES.map(row)}{PUBLIC_UNDERWORLD_DIFFICULTIES.length>0&&<p data-profile-underworld className="mt-1 text-[11px] font-black text-cyan-200">🛡 冥界チャレンジ</p>}{PUBLIC_UNDERWORLD_DIFFICULTIES.map(row)}</>;})()
                    : (isTacticsMode(selected.id)?TACTICS_DIFFICULTY_IDS.map(id=>[id,DIFFICULTY_SETTINGS[id]||EXTREME_DIFFICULTIES.find(setting=>setting.id===id)||EXTREME_SETTING]):Object.entries(DIFFICULTY_SETTINGS)).map(([key,setting])=>{const record=modeRecordFor(selected.id,key);const quick=isQuickMode(selected.id);const challenge=selected.id===BATTLE_MODE_CHALLENGE;const attempts=challenge?(attemptCounts[key]||0):0;const played=record.score>0||record.wave>0||record.clears>0||attempts>0;return <div key={key} className="rounded-xl border border-white/10 bg-black/30 p-3"><div className="px-2 py-1 rounded-xl text-[11px] font-black text-center" style={difficultyStyle(setting,true)}>{setting.label}</div>{played?<div className={`mt-2 grid gap-2 text-center ${quick?'grid-cols-2':challenge?'grid-cols-2':'grid-cols-3'}`}>{challenge&&<div><small className="block text-[10px] text-slate-400">挑戦回数</small><strong className="text-[12px] text-white">{attempts}回</strong></div>}{!quick&&<div><small className="block text-[10px] text-slate-400">最高スコア</small><strong className="block text-[12px] text-amber-300"><ScoreFit value={record.score} unit=" pt"/></strong></div>}<div><small className="block text-[10px] text-slate-400">最高到達WAVE</small><strong className="text-[12px] text-indigo-200">WAVE {record.wave}</strong></div><div><small className="block text-[10px] text-slate-400">クリア回数</small><strong className="text-[12px] text-emerald-300">{record.clears}回</strong></div></div>:<div className="mt-2 text-center text-[11px] font-black text-slate-400">未記録</div>}</div>})}
                </div>
              </div>
            )}
          </section></>;
        })()}
        {/* モンヒロビートの実績: 難易度ごとのクリア・フルコンボ・オールエクセレント・オールマーベラスの数。
            フレンドのプロフィールにも同じ表が出る。1曲も遊んでいなければ出さない */}
        {page==='records'&&onboarded&&!onboardingPreview&&rhythmAchRows.some(r=>r.clear>0)&&<RhythmAchievementPanel rows={rhythmAchRows} who="self"/>}
        {/* MFバトルカードの戦績(2026-10-26 社長「プロフィールやフレンドでバトルカードの戦績も追加」)。一度も遊んでいなければ出さない。保存は読むだけ(90-card-rank.jsx) */}
        {page==='records'&&onboarded&&!onboardingPreview&&<CardBattleStatsSelf/>}
        {/* MFバトルカード 公式杯の記録(2026-10-31 社長・案B)。終わった大会が1つも無いあいだは出さない。押すと一覧、そこから大会の画面(戻るとプロフィール) */}
        {page==='records'&&onboarded&&!onboardingPreview&&typeof CardTourHistoryButton==='function'&&typeof onCardShareGo==='function'&&<CardTourHistoryButton onOpen={(tourId,tab)=>onCardShareGo({kind:'tour',tourId,tab})}/>}
        {/* モンヒロビートの履歴: 終わった週間ランキング・イベントの順位をあとから見る。
            2026-09-13・ユーザー依頼「モンビーのイベントや週間ランキングの終わったものを
            ヒストリー的に見れる機能」。置き場所もユーザーが決めた(プロフィール)。
            ★見るだけ。報酬の受け取りには一切関わらない。
            ★まだ終わった回が1つも無いあいだは出さない(押しても空の一覧しか出ないため) */}
        {page==='records'&&onboarded&&!onboardingPreview&&Number(rhythmHistoryCount)>0&&(
          <TapCard data-profile-rhythm-history onClick={onOpenRhythmHistory} className="mb-4 w-full min-h-[64px] rounded-2xl border border-white/10 bg-slate-900 px-3 py-2 text-left">
            <span className="flex items-center gap-2">
              <span className="min-w-0 flex-1">
                <b className="block text-[13px] font-black text-white">モンヒロビート これまでの記録</b>
                <small className="block text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('終わった週間ランキングとイベントの順位')}</small>
              </span>
              <b className="shrink-0 text-[16px] font-black tabular-nums text-amber-200">{rhythmHistoryCount}<small className="ml-0.5 text-[11px] text-slate-400">件</small></b>
            </span>
          </TapCard>
        )}
        {/* 助手とのセッション(2026-11-07 ビート部マモリ): セッションLv.50 の札・Lv.100 の称号「セッションマスター」。公開の印が偽・まだだれも Lv.50 でないあいだは出さない */}
        {page==='records'&&onboarded&&!onboardingPreview&&typeof RhythmAssistSessionProfileBadges==='function'&&<RhythmAssistSessionProfileBadges/>}
        </div>
      </div>
  );
}

// ===== 新しい見た目(全画面の一新 B組・2026-12-22)。決まりは 42-refresh-b.jsx の .rfb-me-* / .rfb-door / .rfb-mode / .rfb-pal =====
// 頭は「その人の石碑」: 左に顔、右に好きなモンスターが全身で立ち、下の磨いた石に名前・Lv・経験値を彫る
const RefreshMonsterStand = ({ masu, base }) => {
  const colors = getMasuColors(masu), src = base.imgUrl || base.iconUrl || '';
  if (!src) return <span className="text-5xl">{base.emoji}</span>;
  return colors.some(Boolean) ? <DyedMonsterImage baseId={masu.baseId} src={src} alt="" draggable={false} masuColors={colors} className="mon"/> : <RfbArt src={src} maxHeight={120} className="mon"/>;
};
function RefreshProfileTop({ breederIcon, breederName, breederLevel, expText, profileFrameId, resolveIconUrl, amounts, playMs, favoriteMasu, friendsEnabled, profileMessage, onCardShareGo, onOpenIconPicker, onOpenNameEdit, onOpenMessageEditor, onOpenFavoritePicker, highScores, rhythmAchRows, assistantBonds, assistantChoices, ...doors }) {
  const base = favoriteMasu ? ALL_PLAYER_MONSTERS[favoriteMasu.baseId] : null;
  const best = highestModeScore(highScores || {}, Object.keys(DIFFICULTY_SETTINGS));
  const fc = (Array.isArray(rhythmAchRows) ? rhythmAchRows : []).reduce((sum, row) => sum + (Number(row && row.fc) || 0), 0);
  const top = (Array.isArray(assistantChoices) ? assistantChoices : []).reduce((a, who) => { const lv = assistantBondLevelOf(normalizeAssistantBond((assistantBonds || {})[who.id]).points); return !a || lv > a.lv ? { who, lv } : a; }, null);
  const medal = (key, art, label, value, none) => <div key={key} data-profile-highlight={key} className={none ? 'none' : undefined}><span className="rfb-disc">{art}</span><small>{label}</small><b>{value}</b></div>;
  const purse = (art, label, value) => <span><i aria-hidden="true">{art}</i><small>{label}</small>{value}</span>;
  return <div data-profile-top className="rfb-me">
    <section className={`rfb-me-card${friendsEnabled ? '' : ' solo'}`} data-profile-card>
      <img className="bg" src="images/home-refresh/home/profile-card.webp" alt="" draggable={false}/>
      <div className="rfb-me-stage">
        <button type="button" onClick={onOpenIconPicker} aria-label="ブリーダーアイコンを変える" className="rfb-me-face">
          <RfbAvatar px={150} src={resolveIconUrl(breederIcon)} id={breederIcon} frameId={profileFrameId} alt="icon" className="h-full w-full" fallback={<User size={56} color="#cfe0d6"/>}/>
          <span className="pen"><Edit3 size={13}/></span>
        </button>
        {friendsEnabled && <button type="button" data-profile-favorite-masu onClick={onOpenFavoritePicker} className={`rfb-me-mon${base ? '' : ' none'}`}>
          {base ? <RefreshMonsterStand masu={favoriteMasu} base={base}/> : <GameMark id="paw" size={54}/>}
          <span className="plate"><small>好きなモンスター</small>{base ? <><b>{base.name}</b><em><GameMark id="bond" size={13}/>絆Lv.{masuBondLevelInfo(favoriteMasu).level}</em></> : <b>まだ<wbr/>選んでいません</b>}</span>
        </button>}
      </div>
      <div className="rfb-me-name">
        <button type="button" onClick={() => onOpenNameEdit(breederName)}><b data-profile-name style={JA_LABEL_STYLE}>{jaWrap(breederName)}</b><Edit3 size={14}/></button>
        <span className="lv"><small>ブリーダーLv</small><strong data-profile-breeder-level>{profileFullNumber(breederLevel.level)}</strong></span>
        <span className="rfb-gauge" role="progressbar" aria-label="ブリーダー経験値" aria-valuetext={expText} style={{ '--v': Math.max(0, Math.min(1, breederLevel.xpForNext > 0 ? breederLevel.xpIntoLevel / breederLevel.xpForNext : 1)) }}>{expText}</span>
        <ProfileTitleChip/>
      </div>
      {friendsEnabled && <button type="button" data-profile-message onClick={onOpenMessageEditor} className="rfb-me-say"><GameMark id="talk" size={20}/><span><small>ひとこと</small><b style={JA_LABEL_STYLE}>{profileMessage ? `「${profileMessage}」` : <>まだ<wbr/>書いていません</>}</b></span><Edit3 size={14}/></button>}
    </section>
    <div className="rfb-purse" data-profile-stats>
      {purse(<GameMark id="gem" size={16}/>, 'ダイヤ', amounts.gold)}
      {purse(<GameMark id="star" size={16}/>, 'ブリーダーP', amounts.points)}
      {purse(<GameMark id="day" size={16}/>, 'プレイ時間', <b>{formatPlaytime(playMs)}</b>)}
    </div>
    <div className="rfb-medals" data-profile-highlights>
      {medal('challenge', <RfItemArt itemId="furn_trophy" size={44}/>, 'チャレンジ最高', best > 0 ? best.toLocaleString() : '記録なし', best <= 0)}
      {medal('beat', <RfItemArt itemId="beatPoint" size={44}/>, 'フルコンボ', fc > 0 ? `${fc}譜面` : '記録なし', fc <= 0)}
      {medal('bond', top ? <RfbFace who={top.who} size={50}/> : <GameMark id="bond" size={32}/>, '1番の仲良し', top ? `${top.who.name} Lv.${top.lv}` : '―', !top)}
    </div>
    <RefreshProfileDoors {...doors} friendsEnabled={friendsEnabled}/>
    {friendsEnabled && typeof CardShareDeckTile === 'function' && <section data-profile-showcase className="rfb-deck"><CardShareDeckTile mode="self" onOpen={() => { if (typeof onCardShareGo === 'function') onCardShareGo({ kind: 'register' }); }}/></section>}
  </div>;
}
// 扉: よく開く2つは絵の看板、残りは円い石
function RefreshProfileDoors({ setPage, friendsEnabled, friendRequestCount, friendVoiceCount = 0, onOpenFriends, onOpenItems, ownedItems, onOpenEventReplayList, isEventReplayUnlocked, activeAssistant }) {
  const replays = typeof eventReplayList === 'function' ? eventReplayList() : [], requests = Number(friendRequestCount) || 0, voices = Number(friendVoiceCount) || 0; // voices=フレンドから届いた、まだ見ていない声
  const items = Object.values(ownedItems || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const stand = homeRefreshEntryStandSrc(activeAssistant);
  const round = [
    replays.length > 0 && { id: 'memories', art: <RfItemArt itemId="peer_cheki" size={46}/>, label: '思い出', note: `${replays.filter(isEventReplayUnlocked).length}/${replays.length}`, onClick: onOpenEventReplayList },
    { id: 'looks', art: <RfItemArt itemId="dye_mock" size={46}/>, label: '見た目', note: '', onClick: () => setPage('looks') },
    friendsEnabled && { id: 'friends', art: <RfItemArt itemId="solo_letter" size={46}/>, label: 'フレンド', note: requests > 0 ? `申請${requests}` : voices > 0 ? `声${voices}` : '', onClick: onOpenFriends, badge: requests + voices },
    { id: 'items', art: <img src="images/home-refresh/home/gift.webp" alt="" draggable={false} width={46} height={46}/>, label: 'アイテム', note: `${items.toLocaleString()}個`, onClick: onOpenItems },
  ].filter(Boolean);
  return <div className="rfb-doors" data-profile-doors>
    <button type="button" className="rfb-door" data-profile-door="records" onClick={() => setPage('records')}><img className="bg" src="images/home-refresh/home/door-records.webp" alt="" draggable={false}/><RfItemArt itemId="furn_trophy" size={62} className="art"/><span><b>記録</b><small>遊びごとの記録</small></span></button>
    <button type="button" className="rfb-door" data-profile-door="assistant" onClick={() => setPage('assistant')}><img className="bg" src="images/home-refresh/home/door-assistant.webp" alt="" draggable={false}/>{stand && <RfbArt src={stand} maxHeight={120} className="stand"/>}<span><b>助手</b><small>仲良し度・関係図</small></span></button>
    <div className="rounds">{round.map((d) => <button key={d.id} type="button" className="rfb-round" data-profile-door={d.id} onClick={d.onClick} {...(d.id === 'friends' ? { 'data-profile-friends': true, 'data-friend-requests': requests } : {})}>
      <span className="rfb-disc">{d.art}</span>{d.badge > 0 && <em data-friend-badge aria-hidden="true">{Math.min(99, d.badge)}</em>}<b>{d.label}</b><small {...(d.id === 'friends' ? { 'data-profile-friends-note': true } : {})}>{d.note}</small></button>)}</div>
  </div>;
}
// 記録: 遊びごとの石板。印と、いちばん良い数を大きく
const RFB_MODE_MARK = (id) => (/species/i.test(id) ? 'paw' : /pro/i.test(id) ? 'crown' : /quick/i.test(id) ? 'bolt' : /extreme/i.test(id) ? 'fire' : /tactics/i.test(id) ? 'hit' : 'attack');
const RefreshModeRecords = ({ modes, textOf, summaryOf, bestText, onOpen }) => <div className="rfb-modes">{modes.map((mode, i) => {
  // 2列に並べて、相手のいない1枚(種族チャレンジの前・最後)は横いっぱいに広げ、穴を空けない
  const small = (m) => m && !isSpeciesChallengeMode(m.id); let run = 0; for (let j = i - 1; small(modes[j]); j--) run++;
  const alone = small(mode) && run % 2 === 0 && !small(modes[i + 1]);
  const species = isSpeciesChallengeMode(mode.id), text = textOf(mode), m = /^(.*?)[:： ]+([\d,]+)(?: ?(pt))?$/.exec(text), sum = species ? summaryOf(mode.id) : null;
  return <button key={mode.id} type="button" data-profile-mode={mode.id} onClick={() => onOpen(mode)} className={`rfb-mode${species || alone ? ' wide' : ''}`} style={{ '--c': mode.color }}>
    <span className="rfb-disc"><GameMark id={RFB_MODE_MARK(mode.id)} size={26}/></span><b>{mode.label.split(/(?=モード$|チャレンジ$|プロ$)/).map((w) => <span key={w} className="inline-block whitespace-nowrap">{w}</span>)}</b>
    {m ? <span className="num"><small>{m[1]}</small><strong className="min-w-0 flex-1 text-right"><ScoreFit value={m[2].replace(/,/g, '')} min={12}/></strong>{m[3] && <small>{m[3]}</small>}</span> : <span className="num none">{text.replace(/^最高スコア: /, '')}</span>}
    {species && <><small className="best">最高記録: {bestText}</small><span className="rfb-gauge" style={{ '--v': sum.totalCount > 0 ? sum.clearedCount / sum.totalCount : 0 }}>クリア {sum.clearedCount} / {sum.totalCount}</span></>}
  </button>;
})}</div>;
// 助手: 選んでいる助手が全身で立つ舞台 → 仲良し度 → いっしょに遊ぶ助手の円い石
function RefreshProfileAssistant({ who, accent, level, stage, next, width, canCall, callText, assistantChoices, assistantBonds, selectedAssistantId, ownedProfileFrames, breederIcon, resolveIconUrl, onOpenCallStylePicker, onOpenFramePicker, onOpenAssistantPicker, onOpenRewards, children }) {
  const nextFrame = typeof nextProfileFrameForAssistant === 'function' ? nextProfileFrameForAssistant(selectedAssistantId, level, ownedProfileFrames) : null;
  const stand = homeRefreshEntryStandSrc(who);
  const call = <><small>呼び方</small><b style={JA_LABEL_STYLE}>{callText}</b></>;
  return <div className="rfb-pal" style={{ '--a': accent }}>
    <section className="rfb-pal-card"><img className="bg" src="images/home-refresh/home/success-scene.webp" alt="" draggable={false}/>
      {stand && <RfbArt src={stand} maxHeight={167} className="stand"/>}
      <div className="in">
        <span className="name"><b>{who.name}</b>{stage && stage.title ? <small>{stage.title}</small> : null}</span>
        <span className="lv"><GameMark id="bond" size={24}/><small>仲良し度 Lv.</small><strong>{level}</strong></span>
        <span className="rfb-gauge" style={{ '--v': width / 100 }}>{next ? `あと${next.remain}` : '1番仲良し！'}</span>
        {canCall ? <button type="button" data-profile-call-style onClick={onOpenCallStylePicker} className="call">{call}<Edit3 size={13}/></button> : <span className="call">{call}</span>}
        <PlateButton thin data-assistant-bond-reward-open onClick={onOpenRewards}>ごほうび一覧</PlateButton>
      </div></section>
    {nextFrame && <button type="button" data-assistant-next-frame={nextFrame.id} onClick={onOpenFramePicker} className="rfb-nextframe"><RfbAvatar px={70} src={resolveIconUrl(breederIcon)} id={breederIcon} frameId={nextFrame.id} alt={nextFrame.name} fit small className="h-14 w-14 shrink-0" fallback={null}/><span><small>Lv.{profileFrameUnlock(nextFrame).bondLevel}でもらえる飾り枠</small><b>{nextFrame.name}</b></span></button>}
    {assistantChoices.length > 1 && <>
      <h3 className="rfb-h">いっしょに遊ぶ助手</h3>
      <div className="rfb-pals">{assistantChoices.map((w) => {
        const active = w.id === selectedAssistantId, lv = assistantBondLevelOf(normalizeAssistantBond(assistantBonds[w.id]).points), t = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(lv, w.id) : null;
        return <button key={w.id} type="button" onClick={() => { if (!active) onOpenAssistantPicker(); }} aria-pressed={active} style={{ '--a': w.accent }}><RfbFace who={w} size={62} expression={active ? 'happy' : 'normal'}/><em>Lv.{lv}</em><b>{w.name}</b><small style={JA_LABEL_STYLE}>{t && t.title ? jaWrap(t.title) : ''}</small></button>;
      })}</div>
      <p className="mt-1 text-[11px] font-bold text-slate-400">仲良し度は助手ごとに貯まります</p>
      {typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && typeof AssistantPeerMap === 'function' && assistantPeerEnabled() && <PlateButton wide data-assistant-life-open-profile onClick={assistantLifeOpenScreen} className="mt-3">助手ライフを開く ▶</PlateButton>}
    </>}
    {children}
  </div>;
}
