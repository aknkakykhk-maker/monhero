function RhythmInfoScreen({
  returnToHome
}) {
  return React.createElement("main", {
    "data-rhythm-info": true,
    className: "flex h-full flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-cyan-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "HOMEへ戻る",
    onClick: returnToHome,
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "HOMEへ戻る")), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("small", {
    className: "block text-[8px] font-black text-cyan-300"
  }, "COMING SOON"), React.createElement("h2", {
    className: "text-sm font-black tracking-widest text-cyan-200"
  }, "モンヒロビート"))), React.createElement("div", {
    className: "flex-1 overflow-y-auto mh-scroll px-4 pb-6 pt-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("div", {
    className: "my-6 text-center text-6xl"
  }, "🎵"), React.createElement("h3", {
    style: JA_WRAP_STYLE,
    className: "text-center text-xl font-black text-cyan-200"
  }, jaWrap('モンヒロビートは準備中です')), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-3 text-[11px] leading-relaxed text-slate-300"
  }, jaWrap('曲に合わせて、6つのレーンを流れてくるノーツを演奏する音ゲーのモードです。')), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-2 text-[11px] leading-relaxed text-slate-300"
  }, jaWrap('設定したマスモンが曲の途中で「モンスターノーツ」になって流れてきて、取ると血統ごとの力が働く予定です。')), React.createElement("div", {
    className: "mt-4 rounded-2xl border border-amber-300/40 bg-amber-500/10 p-3"
  }, React.createElement("b", {
    className: "text-[11px] font-black text-amber-200"
  }, "正式実装前のお知らせ"), React.createElement("small", {
    style: JA_WRAP_STYLE,
    className: "mt-1 block text-[10px] leading-relaxed text-amber-100/90"
  }, jaWrap('いまは譜面を制作している段階です。通常プレイからは開始できません。ハイスコアの記録や報酬の付与も行いません。'))), React.createElement("button", {
    onClick: returnToHome,
    className: "mt-5 min-h-[48px] w-full rounded-xl bg-slate-700 text-sm font-black"
  }, "HOMEへ戻る")));
}
const RHYTHM_SELECT_PLAY_MODES = [['assistMode', '🛟', 'アシスト', 'border-emerald-300 bg-emerald-600/80 text-white'], ['mirrorChart', '↔', 'ミラー譜面', 'border-sky-300 bg-sky-600/80 text-white']];
const rhythmDebugSelectSongs = filter => {
  const proto = typeof RHYTHM_PROTO_SONGS !== 'undefined' && Array.isArray(RHYTHM_PROTO_SONGS) ? RHYTHM_PROTO_SONGS : [];
  const playable = song => !!song && RHYTHM_PLAY_DIFFICULTIES.some(d => rhythmChartPlayable(song, d.id));
  return (filter === 'proto' ? [...proto] : [...RHYTHM_SONGS, ...proto]).filter(playable);
};
const rhythmDebugSelectRowCount = filter => new Set(rhythmDebugSelectSongs(filter).map(song => rhythmSongVersionHead(song.songId))).size;
function RhythmSongSelectScreen({
  catchingUp,
  difficulty,
  dismissQuickRhythmBackground,
  dismissRhythmEventNotice,
  dismissRhythmSixLaneIntro,
  rhythmSixLaneIntroVisible,
  dismissRhythmLookIntro,
  rhythmLookIntroVisible,
  onTryRhythmLook,
  exitingQuickRun,
  handleGiveUp,
  mainHero,
  onExit,
  onOpenEventRanking,
  onOpenHelp,
  onOpenMulti = null,
  onOpenMonsterSlots,
  onOpenOptions,
  onOpenRanking,
  onPlaySong,
  onListenSong = null,
  onListenOptions = null,
  onToggleRhythmSetting,
  quickClearCounts,
  quickRhythmBackgroundVisible,
  quickRunDetailOpen,
  quickRunFinishReasonText,
  quickRunPendingRewards,
  quickRunProgress,
  quickRunResumable,
  quickRunStartError,
  quickRunStopConfirm,
  repeatTemplateForNewRun,
  resultProcessing,
  resumeQuickRunFromRhythm,
  returnToBackgroundRun,
  returnToHome,
  rhythmBackgroundRun,
  rhythmBestRecords,
  rhythmSettings,
  rhythmEventNotice,
  rhythmSelectView,
  rhythmSelectedDifficultyId,
  rhythmSelectedSongId,
  rhythmSongListScrollRef,
  runStage,
  runStageRef,
  saveRhythmSelectView,
  setQuickRunDetailOpen,
  setQuickRunStartError,
  setQuickRunStopConfirm,
  setRhythmSelectedDifficultyId,
  setRhythmSelectedSongId,
  spotClass,
  startQuickRunFromRhythm,
  wave,
  monsterSlots = [],
  raidChallenge = null,
  debugAll = false
}) {
  if (debugAll) {
    quickRunProgress = null;
    raidChallenge = null;
    rhythmEventNotice = null;
    quickRhythmBackgroundVisible = false;
    rhythmSixLaneIntroVisible = false;
    rhythmLookIntroVisible = false;
    exitingQuickRun = false;
  }
  const [debugSongFilter, setDebugSongFilter] = useState('all');
  const songs = debugAll ? rhythmDebugSelectSongs(debugSongFilter) : rhythmDemoSongs(RHYTHM_SONGS);
  const difficulties = debugAll ? RHYTHM_PLAY_DIFFICULTIES : rhythmDemoDifficultyList(RHYTHM_PLAY_DIFFICULTIES);
  const eventSongTitles = rhythmEventNotice ? rhythmEventDivisions(rhythmEventNotice, RHYTHM_SONGS).filter(division => division.songId).map(division => division.lockedText || rhythmSongFullName(division.song) || division.songId) : [];
  const beatPointReleased = !debugAll && RELEASE_FLAGS.rhythmEventPoints === true;
  const beatPointEvent = beatPointReleased ? rhythmLimitedEventAt(Date.now()) : null;
  const beatPointTargetSong = !!beatPointEvent && rhythmEventHasSong(beatPointEvent, rhythmSelectedSongId);
  const beatPointCampaign = beatPointReleased && !beatPointEvent ? rhythmEventPointCampaignAt(Date.now()) : null;
  const eventLoopCampaign = beatPointEvent ? rhythmLoopCampaignAt(Date.now()) : null;
  const beatPointEventEndText = beatPointEvent ? rhythmEventJstText(beatPointEvent.displayEndAt ? Date.parse(beatPointEvent.displayEndAt) : Date.parse(beatPointEvent.endAt) - 60000) : '';
  const beatPointSideCard = beatPointCampaign ? React.createElement("div", {
    "data-rhythm-beat-band-landscape": true,
    "data-rhythm-beat-point-campaign-side": true,
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 px-1.5 py-1 text-left text-[10px] font-black leading-tight text-amber-100"
  }, React.createElement("span", {
    className: "block rounded-full bg-amber-400 px-1 text-[10px] leading-4 text-slate-950"
  }, "ビートP ×", beatPointCampaign.boost), React.createElement("span", {
    className: "mt-0.5 block"
  }, "キャンペーン中"), Number(beatPointCampaign.loopBoost) > 0 && React.createElement("span", {
    className: "block"
  }, "周回 ", beatPointCampaign.loopBoost, "倍"), React.createElement("span", {
    className: "block text-amber-200/80"
  }, "〜", rhythmEventJstText(Date.parse(beatPointCampaign.displayEndAt || beatPointCampaign.endAt)))) : beatPointEvent ? React.createElement("div", {
    "data-rhythm-beat-band-landscape": true,
    "data-rhythm-beat-point-active-side": true,
    className: "rounded-xl border border-violet-400/30 bg-violet-950/25 px-1.5 py-1 text-left text-[10px] font-black leading-tight text-violet-100"
  }, React.createElement("span", {
    style: JA_WRAP_STYLE,
    className: "block text-violet-50"
  }, jaWrap('ビートP獲得期間中')), eventLoopCampaign && React.createElement("span", {
    className: "block text-amber-200"
  }, "周回 ", eventLoopCampaign.loopBoost, "倍"), React.createElement("span", {
    "data-rhythm-beat-point-event-end": true,
    className: "block text-violet-200/80"
  }, "〜", beatPointEventEndText), React.createElement("span", {
    style: JA_WRAP_STYLE,
    className: "mt-0.5 block text-violet-200/80"
  }, beatPointTargetSong ? jaWrap(`選択中のイベント対象曲は${rhythmEventTargetPointLabel(beatPointEvent)}`) : jaWrap('公開曲なら獲得できます'))) : null;
  const [beatPointBalance, setBeatPointBalance] = React.useState(null);
  const [eventNoticeOpen, setEventNoticeOpen] = React.useState(false);
  React.useEffect(() => {
    if (!beatPointReleased) return undefined;
    let alive = true;
    loadRhythmEventPoints().then(value => {
      if (alive) setBeatPointBalance(value);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [beatPointReleased]);
  const ownedSongs = useRhythmOwnedSongs();
  const buySong = async song => {
    const r = await rhythmSongBuy(song.songId);
    if (r && typeof r.eventPoints === 'number') setBeatPointBalance(r.eventPoints);
    return r;
  };
  const quickRunBandLabel = quickRunProgress ? quickRunProgress.finished ? `${quickRunFinishReasonText(quickRunProgress.reason)}（タップで結果へ）` : `WAVE ${wave}/10 ・ ${quickRunProgress.loops}周目${catchingUp ? ' ・ 追いつき中' : ''}` : '';
  const quickRunBandButton = quickRunProgress ? React.createElement("button", {
    type: "button",
    "data-quick-run-band": true,
    onClick: () => setQuickRunDetailOpen(open => !open),
    "aria-expanded": quickRunDetailOpen,
    "aria-label": "クイック周回の進捗",
    className: "flex min-h-[30px] w-full items-center gap-2 px-3 py-0.5 text-left active:scale-[.995]"
  }, React.createElement("span", {
    className: `shrink-0 text-[10px] font-black ${quickRunProgress.finished ? 'text-amber-200' : 'text-fuchsia-200'}`
  }, quickRunProgress.finished ? '⏹' : '⚔'), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[10px] font-black text-slate-200"
  }, quickRunBandLabel), React.createElement("span", {
    className: "shrink-0 text-[9px] font-black text-slate-400"
  }, quickRunDetailOpen ? '▲' : '▼')) : null;
  const quickRunStartNode = !debugAll && !quickRunProgress && !runStage ? repeatTemplateForNewRun() ? React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-quick-run-start-button": true,
    onClick: () => {
      if (!startQuickRunFromRhythm()) setQuickRunStartError(true);
    },
    className: "flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-fuchsia-400/40 px-2 text-[10px] font-black text-fuchsia-200 active:scale-[.98]"
  }, jaWrap('裏でクイックの∞周回を始める')) : React.createElement("details", {
    "data-quick-run-start-hint": true,
    className: "group px-1 py-0.5 text-[10px] leading-relaxed text-slate-500"
  }, React.createElement("summary", {
    className: "flex min-h-[32px] cursor-pointer list-none items-center gap-1 font-black text-slate-400 [&::-webkit-details-marker]:hidden"
  }, React.createElement("span", {
    style: JA_WRAP_STYLE,
    className: "min-w-0 flex-1 truncate"
  }, jaWrap('裏でクイックの∞周回を回すには？')), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-slate-500 group-open:rotate-180"
  }, "▾")), React.createElement("p", {
    className: "pb-1",
    style: JA_WRAP_STYLE
  }, jaWrap('クイックで1度∞周回を始めるか、M/B管理の「AUTO設定 → モンヒロビート中に回すクイック周回」で勇者モン・配置距離・難易度を決めてください。'))) : null;
  const selectNoticeShort = useRhythmShortPortrait();
  const selectNoticesOpen = rhythmSelectNoticeOpen(normalizeRhythmSelectView(rhythmSelectView), rhythmPlayedSongCount(rhythmBestRecords), selectNoticeShort);
  const quickRunStartRowVisible = !debugAll && !quickRunProgress && !runStage;
  const foldedNoticeCount = selectNoticesOpen ? 0 : [!!rhythmEventNotice, !!rhythmSixLaneIntroVisible, !!rhythmLookIntroVisible, !!quickRhythmBackgroundVisible].filter(Boolean).length;
  return React.createElement("main", {
    "data-rhythm-demo-home": debugAll ? undefined : true,
    "data-rhythm-debug-select": debugAll ? true : undefined,
    className: "relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-white"
  }, exitingQuickRun && React.createElement("div", {
    "data-rhythm-exiting-run": true,
    role: "status",
    "aria-live": "polite",
    className: "absolute inset-0 z-[90000] flex items-center justify-center bg-slate-950/60 px-6 text-center"
  }, React.createElement("b", {
    className: "text-sm font-black text-amber-200"
  }, "周回を終えています…")), React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-1 border-b border-cyan-400/15 bg-slate-950/95 px-2 max-[359px]:px-1.5 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "data-rhythm-song-select-back": true,
    type: "button",
    "aria-label": debugAll ? 'モンヒロビートのデバッグへ戻る' : 'モード選びへ戻る',
    title: debugAll ? 'デバッグへ戻る' : 'モード選びへ戻る',
    onClick: onExit,
    className: "flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-0.5 px-1 text-slate-300"
  }, React.createElement(ArrowLeft, {
    size: 20
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black max-[499px]:hidden"
  }, debugAll ? 'デバッグへ戻る' : 'モード選びへ戻る')), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("small", {
    className: "flex items-center gap-1.5 text-[10px] font-black leading-none text-fuchsia-300 empty:hidden"
  }, (debugAll || !(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.rhythmGrandOpen === true)) && React.createElement("span", {
    "data-rhythm-demo-badge": true,
    "data-rhythm-debug-select-badge": debugAll ? true : undefined,
    className: "rounded-full border border-amber-300/60 bg-amber-500/15 px-1.5 py-px text-[10px] tracking-normal text-amber-200"
  }, debugAll ? '記録しない' : '体験版')), React.createElement("h2", {
    className: "truncate text-base font-black leading-tight text-white"
  }, "曲選び"), beatPointReleased && Number.isFinite(beatPointBalance) && React.createElement("small", {
    "data-rhythm-beat-point-balance": true,
    "aria-label": `所持ビートP ${beatPointBalance.toLocaleString()}`,
    className: "block truncate text-[11px] font-black leading-tight tabular-nums text-violet-100"
  }, beatPointBalance.toLocaleString(), " ", React.createElement("span", {
    className: "text-[10px] text-violet-300/80"
  }, "ビートP"))), quickRunProgress && React.createElement("div", {
    "data-quick-run-progress-header": true,
    className: "min-w-0 max-w-[260px] flex-1 rounded-lg border border-fuchsia-400/30 bg-slate-900/70"
  }, quickRunBandButton), quickRunStartNode && React.createElement("div", {
    "data-quick-run-start-header": true,
    className: "min-w-0 max-w-[260px] flex-1"
  }, quickRunStartNode), React.createElement("div", {
    "data-rhythm-header-play-modes": true,
    className: "flex shrink-0 gap-1 landscape:hidden"
  }, RHYTHM_SELECT_PLAY_MODES.map(([key, icon, name, on]) => {
    const active = !!(rhythmSettings && rhythmSettings[key]);
    return React.createElement("button", {
      key: key,
      type: "button",
      "data-rhythm-play-mode-toggle": key,
      "data-rhythm-play-mode-place": "header",
      "aria-pressed": active,
      "aria-label": `${name} ${active ? 'ON' : 'OFF'}`,
      title: name,
      onClick: () => onToggleRhythmSetting && onToggleRhythmSetting(key),
      "data-rhythm-play-mode-lamp": active ? 'on' : 'off',
      className: `flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-1.5 leading-none ${active ? 'translate-y-px border-amber-200 bg-slate-800 text-white' : 'border-white/15 bg-slate-900/80 text-slate-300'}`
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: `block h-3 w-3 rounded-full ${active ? 'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]' : 'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`
    }), React.createElement("span", {
      className: "text-[11px] font-black leading-none"
    }, name === 'ミラー譜面' ? 'ミラー' : name));
  })), React.createElement(RhythmOrientationButton, null), React.createElement("button", {
    "data-rhythm-demo-options": true,
    "aria-label": "オプション",
    title: "オプション",
    onClick: onOpenOptions,
    className: `flex min-h-[44px] min-w-[44px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-white/15 bg-slate-900/80 px-1 leading-none text-slate-200${spotClass('options')}`
  }, React.createElement("span", {
    className: "text-[11px] font-black leading-none"
  }, "設定"))), debugAll && (() => {
    const protoCount = rhythmDebugSelectRowCount('proto'),
      allCount = rhythmDebugSelectRowCount('all');
    return React.createElement("div", {
      "data-rhythm-debug-song-filter": true,
      role: "radiogroup",
      "aria-label": "並べる曲",
      className: "grid shrink-0 grid-cols-2 gap-1.5 border-b border-amber-400/30 bg-amber-950/30 px-2 py-1.5"
    }, [['all', `全ての曲(${allCount})`], ['proto', `🧪 試作だけ(${protoCount})`]].map(([id, label]) => {
      const on = debugSongFilter === id;
      return React.createElement("button", {
        key: id,
        type: "button",
        role: "radio",
        "aria-checked": on,
        "data-rhythm-debug-song-filter-option": id,
        onClick: () => setDebugSongFilter(id),
        className: `min-h-[44px] rounded-xl border px-2 text-[12px] font-black leading-tight ${on ? 'border-amber-300 bg-amber-500/80 text-slate-950' : 'border-white/15 bg-slate-900/80 text-amber-100'}`
      }, label);
    }));
  })(), raidChallenge && React.createElement("div", {
    style: JA_WRAP_STYLE,
    "data-raid-challenge-banner": true,
    role: "status",
    className: "shrink-0 border-b border-orange-300/40 bg-orange-950/80 px-3 py-1.5 text-center text-[10px] font-black leading-snug text-orange-100"
  }, raidChallenge.icon || '🎃', " レイドバトル「", raidChallenge.tierName, jaWrap('」に挑戦中。好きな曲と難易度を選んで、最後まで遊んでください。スコアがダメージになります(決定すると挑戦回数を1回使います)')), quickRunProgress && React.createElement("div", {
    "data-quick-run-progress": true,
    className: "shrink-0 border-b border-fuchsia-400/20 bg-slate-900/80"
  }, React.createElement("div", {
    "data-quick-run-band-portrait": true
  }, quickRunBandButton), quickRunDetailOpen && React.createElement("div", {
    "data-quick-run-progress-detail": true,
    className: "border-t border-white/10 px-3 py-2"
  }, React.createElement("dl", {
    className: "grid grid-cols-2 gap-x-3 gap-y-1 text-[10px]"
  }, React.createElement("div", {
    className: "flex justify-between gap-2"
  }, React.createElement("dt", {
    className: "text-slate-400"
  }, "周回数"), React.createElement("dd", {
    className: "font-black text-white"
  }, quickRunProgress.loops, "周")), React.createElement("div", {
    className: "flex justify-between gap-2"
  }, React.createElement("dt", {
    className: "text-slate-400"
  }, "難易度"), React.createElement("dd", {
    className: "font-black text-white"
  }, quickDifficultySetting(difficulty)?.label || difficulty)), (() => {
    const pending = quickRunPendingRewards();
    return React.createElement(React.Fragment, null, React.createElement("div", {
      className: "flex justify-between gap-2"
    }, React.createElement("dt", {
      className: "text-slate-400"
    }, "経験値"), React.createElement("dd", {
      className: "font-black text-cyan-200"
    }, "+", Math.floor(quickRunProgress.xp + pending.xp).toLocaleString())), React.createElement("div", {
      className: "flex justify-between gap-2"
    }, React.createElement("dt", {
      className: "text-slate-400"
    }, "ダイヤ"), React.createElement("dd", {
      className: "font-black text-amber-200"
    }, "+", Math.floor(quickRunProgress.gold + pending.gold).toLocaleString())), (pending.xp > 0 || pending.gold > 0) && React.createElement("div", {
      style: JA_WRAP_STYLE,
      className: "col-span-2 text-[9px] text-slate-500"
    }, jaWrap('うち今の周のぶん（経験値 +'), Math.floor(pending.xp).toLocaleString(), " ／ ダイヤ +", Math.floor(pending.gold).toLocaleString(), jaWrap('）は、この周が終わったときに入ります（負けても、途中でやめても、ここまでのぶんは入ります）。')));
  })(), React.createElement("div", {
    className: "col-span-2 flex justify-between gap-2"
  }, React.createElement("dt", {
    className: "text-slate-400"
  }, "勇者モン"), React.createElement("dd", {
    className: "truncate font-black text-white"
  }, mainHero?.masuName || mainHero?.name || '—'))), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-[9px] leading-relaxed text-slate-400"
  }, quickRunProgress.finished ? quickRunResumable ? jaWrap(`${quickRunFinishReasonText(quickRunProgress.reason)}。下の「再開する」で続きから回せます。`) : jaWrap(`${quickRunFinishReasonText(quickRunProgress.reason)}。続きはないので、始めるときは1周目からになります。バトルへ戻ると結果を見られます。`) : catchingUp ? jaWrap('演奏で止まっていたぶんを取り戻しています。しばらく速く進みます（バトルへ戻ると通常の速さに戻ります）。') : rhythmPlayRunLoopsAllowed(difficulty, quickClearCounts) ? jaWrap('ここにいるあいだも周回は進みます。演奏中は止まりますが、曲を最後まで演奏すると、その曲の長さぶんの周回がクリア扱いで入ります（2分台までは4周・3分台は6周…）。イベント開催中は、その対象曲だけ3倍（2分台6周・3分台9周）になります。') : jaWrap('ここにいるあいだも周回は進みます。演奏中は止まり、そのぶんは曲のあとに速く進んで取り戻します。この難易度をクイックで1度クリアすると、演奏したぶんがそのまま周回クリアとして入るようになります。')), quickRunProgress.finished && quickRunResumable && React.createElement("button", {
    type: "button",
    "data-quick-run-resume": true,
    onClick: () => {
      resumeQuickRunFromRhythm();
    },
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-emerald-300/60 bg-emerald-800/70 text-[11px] font-black text-emerald-50 active:scale-[.98]"
  }, "▶ 周回を再開する"), quickRunProgress.finished && !quickRunResumable && repeatTemplateForNewRun() && React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-quick-run-restart": true,
    disabled: resultProcessing,
    onClick: () => {
      if (!startQuickRunFromRhythm()) setQuickRunStartError(true);
    },
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-fuchsia-300/60 bg-fuchsia-800/70 text-[11px] font-black text-fuchsia-50 active:scale-[.98] disabled:opacity-50"
  }, resultProcessing ? '結果を記録しています…' : jaWrap('⚔ 1周目から新しく始める')), quickRunStartError && React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-[9px] font-black text-red-300"
  }, jaWrap('いま周回を始められませんでした。編成のモンスターが見当たらないか、難易度がまだ解放されていません。')), React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-quick-run-progress-back": true,
    onClick: () => {
      if (runStageRef.current) returnToBackgroundRun();
    },
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-fuchsia-300/60 bg-fuchsia-800/70 text-[11px] font-black text-fuchsia-50 active:scale-[.98]"
  }, quickRunProgress.finished && !quickRunResumable ? jaWrap('⚔ バトルへ戻って結果を見る') : '⚔ バトルへ戻る'), !quickRunProgress.finished && quickRunResumable && (quickRunStopConfirm ? React.createElement("div", {
    "data-quick-run-stop-confirm": true,
    className: "mt-2 rounded-xl border border-amber-400/50 bg-amber-950/30 p-2"
  }, React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "text-[9px] leading-relaxed text-amber-100"
  }, jaWrap('周回をやめますか？ いまの周もここで終わり、クリアしたWAVEぶんの報酬が入ります。')), React.createElement("div", {
    className: "mt-1.5 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setQuickRunStopConfirm(false),
    className: "min-h-[44px] rounded-lg border border-white/20 text-[10px] font-black text-slate-300 active:scale-[.98]"
  }, "続ける"), React.createElement("button", {
    type: "button",
    "data-quick-run-stop-yes": true,
    onClick: () => {
      setQuickRunStopConfirm(false);
      void handleGiveUp();
    },
    className: "min-h-[44px] rounded-lg border border-amber-300/70 bg-amber-800/60 text-[10px] font-black text-amber-50 active:scale-[.98]"
  }, "周回をやめる"))) : React.createElement("button", {
    type: "button",
    "data-quick-run-stop": true,
    onClick: () => setQuickRunStopConfirm(true),
    className: "mt-1.5 min-h-[44px] w-full rounded-xl border border-white/15 text-[10px] font-black text-slate-400 active:scale-[.98]"
  }, "⏹ ここで周回をやめる")))), selectNoticesOpen && rhythmEventNotice && !eventNoticeOpen && React.createElement("div", {
    "data-rhythm-event-notice": true,
    "data-rhythm-event-notice-folded": true,
    className: "shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2"
  }, React.createElement("div", {
    className: "flex items-center gap-1"
  }, React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-rhythm-event-notice-toggle": true,
    "aria-expanded": "false",
    onClick: () => setEventNoticeOpen(true),
    className: "min-h-[44px] min-w-0 flex-1 text-left text-[11px] font-black leading-tight text-amber-200 active:scale-[.99]"
  }, "🏆 ", rhythmEventNotice.kind === 'limited' ? React.createElement(React.Fragment, null, jaWrap(rhythmEventNotice.name), " 開催中！") : jaWrap('今週の対象曲'), React.createElement("span", {
    className: "ml-1 text-[10px] text-fuchsia-200"
  }, "▼ 開く")), React.createElement("button", {
    type: "button",
    "data-rhythm-event-notice-close": true,
    onClick: dismissRhythmEventNotice,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), selectNoticesOpen && rhythmEventNotice && eventNoticeOpen && React.createElement("div", {
    "data-rhythm-event-notice": true,
    "data-rhythm-event-notice-open-body": true,
    className: "shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2 py-1"
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-event-notice-toggle": true,
    "aria-expanded": "true",
    onClick: () => setEventNoticeOpen(false),
    className: "min-h-[44px] w-full rounded-lg text-left text-[10px] font-black text-fuchsia-200 active:scale-[.99]"
  }, "▲ たたむ"), React.createElement(AssistantBubble, {
    scene: "rhythmWeeklyEvent",
    condition: rhythmEventNotice.kind === 'limited' ? 'limited' : null,
    compact: true
  }), React.createElement(RhythmEventBanner, {
    event: rhythmEventNotice,
    className: "mt-1"
  }), rhythmEventNotice.kind === 'limited' && React.createElement("p", {
    className: "mt-1 truncate text-[10px] font-black text-amber-200"
  }, "🏆 ", rhythmEventNotice.name, " 開催中！"), React.createElement("p", {
    className: "mt-1 text-[10px] font-black leading-tight text-fuchsia-100"
  }, rhythmEventSongsLabel(rhythmEventNotice), "：", eventSongTitles.join(' ／ ')), React.createElement("button", {
    style: JA_WRAP_STYLE,
    type: "button",
    "data-rhythm-event-notice-open": true,
    onClick: onOpenEventRanking,
    className: "mt-1 min-h-[44px] w-full rounded-xl border border-fuchsia-400/40 px-2 text-[10px] font-black text-fuchsia-200 active:scale-[.98]"
  }, "🏆 ", rhythmEventNotice.kind === 'limited' ? jaWrap('イベントランキングを見る') : '週間ランキングを見る')), React.createElement("button", {
    type: "button",
    "data-rhythm-event-notice-close": true,
    onClick: dismissRhythmEventNotice,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), (beatPointCampaign || beatPointEvent) && React.createElement("div", {
    "data-rhythm-beat-band-portrait": true,
    className: "shrink-0"
  }, beatPointCampaign && React.createElement("div", {
    "data-rhythm-beat-point-campaign": true,
    className: "shrink-0 flex items-center gap-2 whitespace-nowrap border-b border-amber-300/25 bg-amber-500/10 px-3 py-0.5 text-[10px] font-black leading-5 text-amber-100"
  }, React.createElement("span", {
    className: "shrink-0 rounded-full bg-amber-400 px-2 text-[10px] font-black leading-4 text-slate-950"
  }, "ビートP ×", beatPointCampaign.boost), React.createElement("span", {
    className: "flex min-w-0"
  }, React.createElement("span", {
    className: "min-w-0 truncate"
  }, beatPointCampaign.name), React.createElement("span", {
    className: "shrink-0"
  }, Number(beatPointCampaign.loopBoost) > 0 ? `・周回 ${beatPointCampaign.loopBoost}倍` : '中')), React.createElement("span", {
    className: "ml-auto shrink-0 text-amber-200/80"
  }, "〜", rhythmEventJstText(Date.parse(beatPointCampaign.displayEndAt || beatPointCampaign.endAt)))), beatPointEvent && React.createElement("div", {
    "data-rhythm-beat-point-active": true,
    "data-target-song": beatPointTargetSong ? 'true' : 'false',
    "aria-label": "ビートP獲得期間中",
    className: "shrink-0 flex items-center gap-2 whitespace-nowrap border-b border-violet-400/20 bg-violet-950/25 px-3 py-0.5 text-[10px] font-black leading-5 text-violet-100"
  }, React.createElement("span", {
    className: "shrink-0 rounded-full bg-violet-300 px-2 text-[10px] font-black leading-4 text-slate-950"
  }, "ビートP獲得中"), React.createElement("span", {
    className: "flex min-w-0"
  }, beatPointTargetSong ? React.createElement("span", {
    className: "min-w-0 truncate"
  }, "対象曲は", Number(beatPointEvent.targetPointBoost) > 0 ? Number(beatPointEvent.targetPointBoost) : 1.5, "倍") : React.createElement("span", {
    className: "min-w-0 truncate max-[359px]:hidden"
  }, "公開曲で獲得"), eventLoopCampaign && React.createElement("span", {
    className: "shrink-0 text-amber-200"
  }, React.createElement("span", {
    className: beatPointTargetSong ? '' : 'max-[359px]:hidden'
  }, "・"), "周回 ", eventLoopCampaign.loopBoost, "倍")), React.createElement("span", {
    "data-rhythm-beat-point-event-end": true,
    className: "ml-auto shrink-0 text-violet-200/80"
  }, "〜", beatPointEventEndText))), selectNoticesOpen && rhythmSixLaneIntroVisible && React.createElement("div", {
    "data-rhythm-six-lane-intro": true,
    className: "shrink-0 border-b border-cyan-400/20 bg-slate-950/90 px-2 py-1"
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "rhythmSixLaneIntro",
    compact: true
  })), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmSixLaneIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), selectNoticesOpen && rhythmLookIntroVisible && React.createElement("div", {
    "data-rhythm-look-intro": true,
    className: "shrink-0 border-b border-cyan-400/20 bg-slate-950/90 px-2 py-1"
  }, React.createElement("div", {
    "data-rhythm-look-intro-landscape": true
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "min-w-0 flex-1 pt-1 text-[11px] font-black leading-snug text-cyan-100"
  }, jaWrap('✨ モンヒロビートの見た目を、もっと華やかにできるようになりました')), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmLookIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×")), React.createElement("div", {
    className: "flex gap-2 pb-1"
  }, React.createElement("button", {
    type: "button",
    onClick: () => onTryRhythmLook && onTryRhythmLook('VIVID'),
    className: "min-h-[44px] flex-1 rounded-xl bg-cyan-400 text-[12px] font-black text-slate-950"
  }, "華やかにしてみる"), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmLookIntro,
    className: "min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-900 text-[12px] font-black text-slate-200"
  }, "いまのままにする"))), React.createElement("div", {
    "data-rhythm-look-intro-portrait": true
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "rhythmLookIntro",
    compact: true
  })), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmLookIntro,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×")), React.createElement("div", {
    className: "mt-1 flex gap-2 pb-1"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-look-intro-try": true,
    onClick: () => onTryRhythmLook && onTryRhythmLook('VIVID'),
    className: "min-h-[44px] flex-1 rounded-xl bg-cyan-400 text-[12px] font-black text-slate-950"
  }, "華やかにしてみる"), React.createElement("button", {
    type: "button",
    onClick: dismissRhythmLookIntro,
    className: "min-h-[44px] flex-1 rounded-xl border border-white/20 bg-slate-900 text-[12px] font-black text-slate-200"
  }, "いまのままにする")))), selectNoticesOpen && quickRhythmBackgroundVisible && React.createElement("div", {
    "data-quick-rhythm-background": true,
    className: "shrink-0 border-b border-fuchsia-400/20 bg-slate-950/90 px-2 py-1"
  }, React.createElement("div", {
    className: "flex items-start gap-1"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement(AssistantBubble, {
    scene: "quickRhythmBackground",
    compact: true
  })), React.createElement("button", {
    type: "button",
    onClick: dismissQuickRhythmBackground,
    "aria-label": "この案内を閉じる",
    className: "min-h-[44px] min-w-[44px] shrink-0 rounded-lg text-slate-400 font-black"
  }, "×"))), selectNoticesOpen && quickRunStartRowVisible && React.createElement("div", {
    "data-quick-run-start": true,
    "data-quick-run-start-portrait": true,
    className: "shrink-0 border-b border-white/10 bg-slate-900/40 px-3 py-1"
  }, quickRunStartNode, quickRunStartError && React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-[9px] font-black text-red-300"
  }, jaWrap('いま周回を始められませんでした。編成のモンスターが見当たらないか、難易度がまだ解放されていません。'))), React.createElement(RhythmSongSelect, {
    squeezeWide: true,
    songs: songs,
    difficulties: difficulties,
    bestRecords: rhythmBestRecords,
    songId: rhythmSelectedSongId,
    difficultyId: rhythmSelectedDifficultyId,
    onSongId: setRhythmSelectedSongId,
    onDifficultyId: setRhythmSelectedDifficultyId,
    spotClass: spotClass,
    onPlay: onPlaySong,
    onListen: debugAll || raidChallenge ? null : onListenSong,
    onListenOptions: debugAll || raidChallenge ? null : onListenOptions,
    notice: debugAll ? null : React.createElement(AssistantBubble, {
      scene: "rhythmHome",
      compact: true
    }),
    unlockAll: debugAll,
    playLabel: debugAll ? '決定(記録しない)' : undefined,
    songLock: debugAll ? null : {
      owned: ownedSongs,
      balance: beatPointBalance,
      onBuy: buySong
    },
    noticeHidden: foldedNoticeCount,
    toolbarExtra: beatPointSideCard,
    view: rhythmSelectView,
    onView: saveRhythmSelectView,
    listScrollTop: rhythmSongListScrollRef ? rhythmSongListScrollRef.current : null,
    onListScrollTop: top => {
      if (rhythmSongListScrollRef) rhythmSongListScrollRef.current = top;
    },
    actionExtra: debugAll ? null : song => React.createElement("button", {
      type: "button",
      "data-rhythm-demo-ranking": true,
      "data-rhythm-ranking-place": "action",
      onClick: () => onOpenRanking(song),
      "aria-label": "この曲の全国ランキング",
      title: "全国ランキング",
      className: "mhg-plate thin min-h-[50px]",
      style: {
        width: 50,
        padding: 0
      }
    }, React.createElement("span", null, "順位")),
    footer: song => React.createElement(React.Fragment, null, React.createElement("div", {
      "data-rhythm-play-modes": true,
      className: `hidden ${debugAll ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5 landscape:grid`
    }, RHYTHM_SELECT_PLAY_MODES.map(([key, icon, name, on]) => {
      const active = !!(rhythmSettings && rhythmSettings[key]);
      return React.createElement("button", {
        key: key,
        type: "button",
        "data-rhythm-play-mode-toggle": key,
        "aria-pressed": active,
        "aria-label": `${name} ${active ? 'ON' : 'OFF'}`,
        title: name,
        onClick: () => onToggleRhythmSetting && onToggleRhythmSetting(key),
        "data-rhythm-play-mode-lamp": active ? 'on' : 'off',
        className: `flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-1 text-[11px] font-black leading-tight ${active ? 'translate-y-px border-amber-200 bg-slate-800 text-white' : 'border-white/15 bg-slate-900/80 text-slate-300'}`
      }, React.createElement("span", {
        "aria-hidden": "true",
        className: `block h-3 w-3 shrink-0 rounded-full ${active ? 'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]' : 'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`
      }), React.createElement("span", {
        className: "whitespace-nowrap"
      }, name === 'ミラー譜面' ? 'ミラー' : name));
    }), !debugAll && React.createElement("button", {
      "data-rhythm-demo-ranking": true,
      onClick: () => onOpenRanking(song),
      "aria-label": "この曲の全国ランキング",
      title: "全国ランキング",
      className: "mhg-plate thin min-h-[44px]",
      style: {
        padding: 0
      }
    }, React.createElement("span", null, "順位"))), rhythmSettings && rhythmSettings.assistMode && React.createElement("p", {
      style: JA_WRAP_STYLE,
      "data-rhythm-assist-note": true,
      className: "mt-1 text-[9px] font-bold leading-snug text-emerald-200"
    }, jaWrap('アシストON：フリックはタップで取れて、コンボをガードが守ります。スコアは8割で、自己ベスト・ランキングには残りません。')))
  }));
}
const rhythmNoteDexHelpRow = entry => {
  const category = typeof helpCategoryById === 'function' ? helpCategoryById('rhythm') : null;
  const topic = (category && category.topics || []).find(x => x.id === (entry && entry.help && entry.help[0]));
  for (const block of topic && topic.blocks || []) {
    if (block.t !== 'kv') continue;
    for (const row of block.rows || []) if (Array.isArray(row) && String(row[0]).startsWith(entry.help[1])) return {
      label: String(row[0]),
      text: String(row[1] || '')
    };
  }
  return {
    label: entry ? entry.name : '',
    text: ''
  };
};
const rhythmNoteDexHelpText = entry => rhythmNoteDexHelpRow(entry).text;
function RhythmNoteDexScreen({
  onBack,
  onPlay
}) {
  return React.createElement("main", {
    "data-rhythm-note-dex": true,
    className: "flex h-full min-h-0 flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    "data-rhythm-note-dex-back": true,
    onClick: onBack,
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("small", {
    className: "block text-[8px] font-black leading-none tracking-[0.2em] text-fuchsia-300"
  }, "MONBEAT"), React.createElement("h2", {
    className: "text-sm font-black leading-tight tracking-widest text-amber-200"
  }, "📒 ノーツ図鑑"))), React.createElement("div", {
    "data-rhythm-note-dex-scroll": true,
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll px-3 pb-6 pt-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("p", {
    className: "text-[11px] leading-relaxed text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('ノーツを選ぶと、実際のプレイ画面でそのノーツが流れてきます。叩いて、判定がどう出るか試せます。記録やランキング・ビートP・ミッションには数えません。')), React.createElement("div", {
    "data-rhythm-note-dex-list": true,
    className: "mt-3 grid gap-2",
    style: {
      gridTemplateColumns: 'repeat(auto-fill,minmax(min(100%,300px),1fr))'
    }
  }, RHYTHM_NOTE_DEX.map(entry => {
    const row = rhythmNoteDexHelpRow(entry);
    return React.createElement("div", {
      key: entry.id,
      "data-rhythm-note-dex-item": entry.id,
      className: "flex flex-col gap-2 rounded-2xl border border-white/10 bg-slate-900/80 p-3"
    }, React.createElement("div", {
      className: "flex min-w-0 items-start gap-3"
    }, typeof RhythmNoteSwatch === 'function' && entry.swatch && React.createElement("span", {
      "data-rhythm-note-dex-swatch": entry.swatch,
      className: "shrink-0"
    }, React.createElement(RhythmNoteSwatch, {
      kind: entry.swatch,
      width: 64,
      height: 48
    })), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      "data-rhythm-note-dex-name": true,
      className: "block text-[13px] font-black text-amber-100"
    }, row.label || entry.name), row.text && React.createElement("span", {
      "data-rhythm-note-dex-text": true,
      className: "mt-1 block text-[11px] leading-relaxed text-slate-300"
    }, helpWrap(row.text)))), React.createElement("button", {
      "data-rhythm-note-dex-play": entry.id,
      onClick: () => onPlay(entry.id),
      className: "mt-auto min-h-[44px] w-full rounded-xl bg-gradient-to-r from-amber-400 to-fuchsia-500 text-[12px] font-black text-slate-950"
    }, "▶ 流して試す"));
  }))));
}
function RhythmHelpScreen({
  onBackToSongSelect,
  rhythmHelpTopicId,
  setRhythmHelpTopicId,
  startRhythmPractice,
  startRhythmTutorial,
  onOpenNoteDex
}) {
  const category = helpCategoryById('rhythm');
  const topics = category && category.topics || [];
  const topic = rhythmHelpTopicId ? topics.find(x => x.id === rhythmHelpTopicId) || null : null;
  const accent = category && category.color || '#fbbf24';
  const topicIndex = topic ? topics.findIndex(x => x.id === topic.id) : -1;
  const nextTopic = topicIndex >= 0 ? topics[topicIndex + 1] : null;
  return React.createElement("main", {
    "data-rhythm-demo-help": true,
    className: "flex h-full min-h-0 flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    "data-rhythm-demo-help-back": true,
    onClick: () => {
      if (topic) setRhythmHelpTopicId(null);else onBackToSongSelect();
    },
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("small", {
    className: "block text-[8px] font-black leading-none tracking-[0.2em] text-fuchsia-300"
  }, "MONBEAT"), React.createElement("h2", {
    className: "text-sm font-black leading-tight tracking-widest text-amber-200"
  }, topic ? `${topic.emoji} ${topic.title}` : '📖 遊びかた'))), React.createElement("div", {
    "data-rhythm-demo-help-scroll": true,
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll px-3 pb-6 pt-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, React.createElement(RhythmLandscapeHint, {
    className: "mb-3"
  }), !topic && React.createElement(React.Fragment, null, React.createElement(AssistantBubble, {
    scene: "rhythmHelp"
  }), React.createElement("button", {
    "data-rhythm-demo-practice": true,
    onClick: startRhythmPractice,
    className: "mt-3 min-h-[56px] w-full rounded-2xl bg-gradient-to-r from-amber-400 to-fuchsia-500 text-sm font-black text-slate-950"
  }, "🥁 叩いて練習する"), React.createElement("p", {
    className: "mt-2 text-[10px] leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('実際のプレイ画面で、タップ・同時押し・ホールド・スライド・フリック・終点フリック・モンスターノーツを1つずつ練習します。約20秒です。スコアも自己ベストも残りません。')), onOpenNoteDex && React.createElement(React.Fragment, null, React.createElement("button", {
    "data-rhythm-demo-note-dex": true,
    onClick: onOpenNoteDex,
    className: "mt-3 min-h-[52px] w-full rounded-2xl border border-amber-300/50 bg-slate-900 text-sm font-black text-amber-100"
  }, "📒 ノーツ図鑑"), React.createElement("p", {
    className: "mt-2 text-[10px] leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('ノーツを1種類ずつ選んで、実際のプレイ画面で流して試せます。HELL の空のノーツも見られます。記録には残りません。'))), React.createElement("button", {
    style: JA_WRAP_STYLE,
    "data-rhythm-demo-help-tutorial": true,
    onClick: startRhythmTutorial,
    className: "mt-3 min-h-[52px] w-full rounded-2xl bg-gradient-to-r from-cyan-500 to-fuchsia-600 text-sm font-black text-white"
  }, jaWrap('🎓 もう1度チュートリアルを見る')), React.createElement("p", {
    className: "mt-2 text-[10px] leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('曲選びへ戻って、助手が最初から説明します。何度でも見られます。')), React.createElement("div", {
    "data-rhythm-demo-help-list": true,
    className: "mt-4 space-y-2"
  }, topics.length === 0 ? React.createElement("p", {
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-xs text-slate-300"
  }, "説明がまだありません。") : topics.map((x, i) => React.createElement(React.Fragment, {
    key: x.id
  }, x.group && x.group !== (topics[i - 1] || {}).group && React.createElement("div", {
    "data-rhythm-demo-help-group": true,
    className: "pt-2 pb-0.5 text-[10px] font-black tracking-[0.18em]",
    style: {
      color: accent
    }
  }, x.group), React.createElement("button", {
    "data-rhythm-demo-help-open": x.id,
    onClick: () => setRhythmHelpTopicId(x.id),
    className: "flex min-h-[52px] w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left active:scale-95",
    style: {
      borderColor: `${accent}55`,
      backgroundColor: 'rgba(15,23,42,0.7)'
    }
  }, React.createElement("span", {
    className: "shrink-0 text-base leading-none"
  }, x.emoji), React.createElement("span", {
    className: "min-w-0 flex-1 text-[12px] font-black leading-tight text-white",
    style: JA_WRAP_STYLE
  }, jaWrap(x.title)), React.createElement(ChevronRight, {
    size: 16,
    className: "shrink-0 text-slate-500"
  })))))), topic && React.createElement("div", {
    "data-rhythm-demo-help-topic": topic.id,
    className: "space-y-3.5 pb-2"
  }, React.createElement("p", {
    className: "text-[10px] font-bold leading-relaxed text-cyan-200",
    style: JA_WRAP_STYLE
  }, jaWrap(topic.assistant)), renderHelpBlocks(topic.blocks, accent), React.createElement("div", {
    className: "flex gap-2 pt-1"
  }, React.createElement("button", {
    "data-rhythm-demo-help-list-back": true,
    onClick: () => setRhythmHelpTopicId(null),
    className: "min-h-[48px] flex-1 rounded-2xl border border-white/10 bg-slate-900 py-3 text-[11px] font-black text-slate-300 active:scale-95"
  }, "項目一覧へ"), nextTopic && React.createElement("button", {
    "data-rhythm-demo-help-next": true,
    onClick: () => setRhythmHelpTopicId(nextTopic.id),
    className: "min-h-[48px] flex-1 truncate rounded-2xl px-2 py-3 text-[11px] font-black text-black active:scale-95",
    style: {
      backgroundColor: accent
    }
  }, "次: ", nextTopic.title)))));
}
function RhythmMonstersScreen({
  applyRhythmMonsterSlots,
  masuMons,
  onBackToSongSelect,
  rhythmMonsterMessage,
  rhythmMonsterPickerOpen,
  rhythmMonsterSlotIdsInUse,
  rhythmMonsterSlots,
  setRhythmMonsterMessage,
  setRhythmMonsterPickerOpen
}) {
  return React.createElement("main", {
    "data-rhythm-demo-monsters-screen": true,
    className: "flex h-full flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-fuchsia-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    onClick: () => {
      setRhythmMonsterPickerOpen(false);
      onBackToSongSelect();
    },
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("h2", {
    className: "text-sm font-black tracking-widest text-fuchsia-200"
  }, "👾 マスモン設定")), React.createElement("div", {
    className: "flex-1 overflow-y-auto mh-scroll px-3 pb-6 pt-3 space-y-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, React.createElement(RhythmLandscapeHint, null), React.createElement(AssistantBubble, {
    scene: "rhythmMonsters",
    compact: true
  }), React.createElement(RhythmMonsterSlotsPanel, {
    rhythmMonsterSlots: rhythmMonsterSlots,
    rhythmMonsterSlotIdsInUse: rhythmMonsterSlotIdsInUse,
    rhythmMonsterPickerOpen: rhythmMonsterPickerOpen,
    setRhythmMonsterPickerOpen: setRhythmMonsterPickerOpen,
    rhythmMonsterMessage: rhythmMonsterMessage,
    setRhythmMonsterMessage: setRhythmMonsterMessage,
    applyRhythmMonsterSlots: applyRhythmMonsterSlots,
    masuMons: masuMons
  }), React.createElement(RhythmMonsterNoteGuide, null)));
}
function RhythmEventRewardModal({
  prize,
  onClaim,
  claiming
}) {
  if (!prize) return null;
  const {
    event,
    prizes,
    participation
  } = prize;
  const won = Array.isArray(prizes) && prizes.length > 0;
  const weekly = event && event.kind === 'weekly';
  return React.createElement("div", {
    "data-rhythm-event-reward": true,
    className: "fixed inset-0 z-[90000] flex items-center justify-center bg-black/80 p-4"
  }, React.createElement("div", {
    className: "w-full max-w-sm rounded-3xl border-2 border-amber-300/70 bg-slate-950 p-4 shadow-2xl"
  }, React.createElement("p", {
    className: "text-center text-[10px] font-black tracking-widest text-amber-300"
  }, "RESULT"), React.createElement("h3", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-center text-base font-black text-amber-100"
  }, won ? jaWrap('入賞おめでとうございます！') : jaWrap('ご参加ありがとうございました！')), React.createElement("p", {
    className: "mt-1 text-center text-[10px] font-bold text-slate-300"
  }, event.name), React.createElement("ul", {
    className: "mt-3 space-y-2"
  }, prizes.map(entry => React.createElement("li", {
    key: entry.divisionId,
    "data-rhythm-event-reward-row": true,
    className: "rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2"
  }, React.createElement("p", {
    className: "flex items-baseline gap-2 text-[10px] font-black text-amber-200"
  }, React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-slate-200"
  }, entry.songId ? rhythmSongFullName(rhythmEventSong(entry.songId, RHYTHM_SONGS)) || entry.songId : weekly ? 'その週の累計スコア' : '総合'), React.createElement("b", {
    className: "shrink-0 text-sm text-amber-100"
  }, entry.rank, "位")), React.createElement("p", {
    className: "mt-1 text-[10px] leading-tight text-white"
  }, helpWrap(rhythmEventRewardText(entry.reward)))))), participation && React.createElement("div", {
    "data-rhythm-event-reward-participation": true,
    className: "mt-2 rounded-2xl border border-cyan-300/40 bg-cyan-500/5 p-2"
  }, React.createElement("p", {
    className: "text-[10px] font-black text-cyan-200"
  }, "参加報酬（", weekly ? `その週に${participation.plays}回遊びました` : `対象曲を${participation.songs}曲全て`, "）"), React.createElement("p", {
    className: "mt-1 text-[10px] leading-tight text-white"
  }, helpWrap(rhythmEventParticipationText(participation)))), React.createElement("button", {
    type: "button",
    "data-rhythm-event-reward-claim": true,
    disabled: claiming,
    onClick: onClaim,
    className: "mt-4 min-h-[52px] w-full rounded-2xl border-2 border-amber-300 bg-amber-500/20 text-sm font-black text-amber-50 active:scale-[.98] disabled:opacity-50"
  }, claiming ? '受け取っています…' : '🎁 ギフトで受け取る'), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-2 text-center text-[9px] leading-relaxed text-slate-400"
  }, jaWrap('報酬はHOMEの「ギフト」へ届きます。ギフトボックスで「受け取る」を押すと、アイテムとダイヤが入ります。'), weekly && jaWrap('勇者の証片はマーケットで20個ごとに「勇者の証」1個と交換できます。'))));
}
function RhythmRankingScreen({
  loadRhythmEventRanking,
  loadRhythmRanking,
  loadRhythmTotalRanking,
  onBackToSongSelect,
  onGoToSongSelect,
  rankingBreederIcon,
  rhythmEventDivision,
  rhythmEventRanking,
  rhythmRanking,
  rhythmRankingDetail,
  rhythmRankingTab,
  rhythmTotalRanking,
  rhythmRankingPending = null,
  onResendRhythmRankingPending = null,
  setRhythmEventDivision,
  setRhythmRankingDetail,
  setRhythmRankingTab
}) {
  const [eventDetailOpen, setEventDetailOpen] = useState(false);
  const song = RHYTHM_SONGS.find(entry => entry.songId === rhythmRanking.songId) || rhythmDemoSong(RHYTHM_SONGS);
  const totalReleased = RELEASE_FLAGS.rhythmTotalRanking === true;
  const totalTab = totalReleased && rhythmRankingTab === 'total';
  const total = rhythmTotalRanking || {
    status: 'idle',
    entries: [],
    self: null
  };
  const totalSongCount = rhythmTotalRankingSongCount(RHYTHM_SONGS);
  const eventReleased = RELEASE_FLAGS.rhythmWeeklyRanking === true;
  const limitedEvent = eventReleased ? rhythmLimitedEventAt(Date.now()) : null;
  const prevEventEntry = eventReleased ? rhythmPreviousLimitedEvent(Date.now()) : null;
  const nextEventEntry = eventReleased ? rhythmNextLimitedEvent(Date.now()) : null;
  const [eventPhasePicked, setEventPhasePicked] = useState(null);
  const eventPhase = eventPhasePicked === 'prev' && !prevEventEntry ? 'now' : eventPhasePicked || (limitedEvent ? 'now' : prevEventEntry ? 'prev' : 'now');
  const eventTabOpen = eventReleased && rhythmRankingTab === 'event';
  const boardKind = rhythmRankingTab === 'weekly' ? 'weekly' : eventTabOpen ? eventPhase === 'prev' ? prevEventEntry ? 'prevEvent' : null : limitedEvent ? 'limited' : null : null;
  const boardTab = eventReleased && !!boardKind;
  const totalTabOpen = totalTab && !boardTab && !eventTabOpen;
  const songTab = !totalTabOpen && !boardTab && !eventTabOpen;
  const boards = rhythmEventRanking || {};
  const event = boardKind && boards[boardKind] || {
    status: 'idle',
    window: null,
    event: null,
    boards: {}
  };
  const eventDefinition = event.event || null;
  const eventDivisions = eventDefinition ? rhythmEventDivisions(eventDefinition, RHYTHM_SONGS) : [];
  const wantedDivision = rhythmEventDivision && boardKind && rhythmEventDivision[boardKind] || RHYTHM_EVENT_TOTAL_DIVISION;
  const eventDivisionId = eventDivisions.some(division => division.id === wantedDivision) ? wantedDivision : RHYTHM_EVENT_TOTAL_DIVISION;
  const eventBoard = event.boards && event.boards[eventDivisionId] || {
    status: 'idle',
    entries: [],
    self: null
  };
  const eventSongId = rhythmEventDivisionSongId(eventDivisionId);
  const eventRange = rhythmEventWindow(eventDefinition, event.window);
  const eventSongCount = eventDefinition ? eventDefinition.songIds.length : 0;
  const eventWeekly = boardKind === 'weekly';
  const eventRankCount = rhythmEventRewardRankCount(eventDefinition);
  const eventRewardRanks = eventDefinition ? Array.from({
    length: eventRankCount
  }, (_, index) => ({
    rank: index + 1,
    reward: rhythmEventRewardForRank(eventDefinition, eventDivisionId, index + 1)
  })).filter(entry => !!entry.reward) : [];
  const eventReward = eventRewardRanks.length > 0;
  const eventRewardsByDivision = eventDefinition ? eventDivisions.map(division => ({
    division,
    ranks: Array.from({
      length: eventRankCount
    }, (_, index) => ({
      rank: index + 1,
      reward: rhythmEventRewardForRank(eventDefinition, division.id, index + 1)
    })).filter(entry => !!entry.reward)
  })).filter(entry => entry.ranks.length > 0) : [];
  const eventParticipation = rhythmEventParticipationReward(eventDefinition);
  const eventPrev = boardKind === 'prevEvent';
  const eventLimited = boardKind === 'limited' || eventPrev;
  const [eventNowMs, setEventNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!boardTab && !eventTabOpen) return undefined;
    setEventNowMs(Date.now());
    const timer = setInterval(() => setEventNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [boardTab, eventTabOpen]);
  React.useEffect(() => {
    if (!boardTab || event.status !== 'idle') return;
    loadRhythmEventRanking && loadRhythmEventRanking(boardKind, eventDivisionId);
  }, [boardTab, boardKind, event.status, eventDivisionId]);
  const rankingTabs = [{
    id: 'song',
    label: 'この曲'
  }, ...(totalReleased ? [{
    id: 'total',
    label: '総合'
  }] : []), ...(eventReleased ? [{
    id: 'weekly',
    label: '週間'
  }] : []), ...(eventReleased ? [{
    id: 'event',
    label: 'イベント'
  }] : [])];
  const openTab = tab => {
    setRhythmRankingTab(tab);
    if (tab === 'total') loadRhythmTotalRanking && loadRhythmTotalRanking();
    const kind = tab === 'weekly' ? 'weekly' : tab === 'event' ? eventPhase === 'prev' ? prevEventEntry ? 'prevEvent' : null : limitedEvent ? 'limited' : null : null;
    if (kind) {
      const want = rhythmEventDivision && rhythmEventDivision[kind] || RHYTHM_EVENT_TOTAL_DIVISION;
      loadRhythmEventRanking && loadRhythmEventRanking(kind, want);
    }
  };
  const openEventPhase = phase => {
    setEventPhasePicked(phase);
    const kind = phase === 'prev' ? prevEventEntry ? 'prevEvent' : null : limitedEvent ? 'limited' : null;
    if (!kind) return;
    const want = rhythmEventDivision && rhythmEventDivision[kind] || RHYTHM_EVENT_TOTAL_DIVISION;
    loadRhythmEventRanking && loadRhythmEventRanking(kind, want);
  };
  const openDivision = divisionId => {
    if (!boardKind) return;
    setRhythmEventDivision && setRhythmEventDivision(prev => ({
      ...prev,
      [boardKind]: divisionId
    }));
    loadRhythmEventRanking && loadRhythmEventRanking(boardKind, divisionId);
  };
  const refresh = () => {
    if (boardTab) loadRhythmEventRanking && loadRhythmEventRanking(boardKind, eventDivisionId);else if (totalTabOpen) loadRhythmTotalRanking && loadRhythmTotalRanking();else loadRhythmRanking(song, rhythmRanking.difficultyId || 'ALL');
  };
  const eventRankScore = entry => entry && entry.baseScore !== null && entry.baseScore !== undefined ? entry.baseScore : entry?.score || 0;
  const totalRow = (entry, rank, mine) => React.createElement("div", {
    "data-rhythm-total-row": true,
    className: `flex items-center gap-2 rounded-2xl border p-2 ${mine ? 'border-amber-300/60 bg-amber-500/10' : 'border-white/10 bg-slate-900/80'}`
  }, React.createElement("b", {
    className: "w-8 shrink-0 text-center text-xs font-black text-amber-200"
  }, rank ? `${rank}` : '—'), rankingBreederIcon(entry), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-xs font-black text-white"
  }, entry.userName), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, entry.songCount, " / ", totalSongCount, "曲 ・ Lv.", entry.level)), React.createElement("div", {
    className: "shrink-0 text-right"
  }, React.createElement("p", {
    className: "font-mono text-sm font-black text-amber-200"
  }, entry.totalScore.toLocaleString()), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, rhythmTotalRankingProgress(entry.totalScore, RHYTHM_SONGS).toFixed(1), "%")));
  const eventSongRow = (entry, rank, mine) => React.createElement("div", {
    "data-rhythm-event-row": true,
    className: `flex items-center gap-2 rounded-2xl border p-2 ${mine ? 'border-fuchsia-300/60 bg-fuchsia-500/10' : 'border-white/10 bg-slate-900/80'}`
  }, React.createElement("b", {
    className: "w-8 shrink-0 text-center text-xs font-black text-fuchsia-200"
  }, rank ? `${rank}` : '—'), rankingBreederIcon(entry), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-xs font-black text-white"
  }, entry.userName), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, React.createElement("b", {
    "data-rhythm-difficulty-name": true,
    className: `font-black ${rhythmDifficultyTextColor(entry.difficultyId)}`
  }, RHYTHM_DEMO_DIFFICULTY_LABELS[entry.difficultyId]?.name || entry.difficultyId || '-'), " ・ Lv.", entry.level)), React.createElement("div", {
    className: "shrink-0 text-right"
  }, React.createElement("p", {
    className: "font-mono text-sm font-black text-fuchsia-100"
  }, entry.score.toLocaleString()), React.createElement("p", {
    className: `text-[10px] font-black ${RHYTHM_RANK_COLORS[rhythmRankForScore(eventRankScore(entry))]}`
  }, rhythmRankForScore(eventRankScore(entry))), entry.bonusScore > 0 && React.createElement("p", {
    className: "text-[9px] font-black text-amber-300"
  }, "+", entry.bonusScore.toLocaleString(), "（", entry.playCount, "回）")), (entry.detail || entry.baseScore !== null) && React.createElement("button", {
    "data-rhythm-event-detail-row": true,
    onClick: () => setRhythmRankingDetail(entry),
    className: "shrink-0 min-h-[44px] rounded-lg border border-white/20 px-2 text-[9px] font-black text-slate-200"
  }, "詳細"));
  const eventTotalRow = (entry, rank, mine) => React.createElement("div", {
    "data-rhythm-event-row": true,
    className: `flex items-center gap-2 rounded-2xl border p-2 ${mine ? 'border-fuchsia-300/60 bg-fuchsia-500/10' : 'border-white/10 bg-slate-900/80'}`
  }, React.createElement("b", {
    className: "w-8 shrink-0 text-center text-xs font-black text-fuchsia-200"
  }, rank ? `${rank}` : '—'), rankingBreederIcon(entry), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "truncate text-xs font-black text-white"
  }, entry.userName), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, eventWeekly ? `${entry.playCount}回 ・ ${entry.songCount}曲` : `${entry.songCount} / ${eventSongCount}曲`, " ・ Lv.", entry.level), eventWeekly && entry.lastScoredAtMs && React.createElement("p", {
    "data-rhythm-week-last": true,
    className: "text-[9px] text-slate-500"
  }, "最後の記録 ", rhythmEventJstText(entry.lastScoredAtMs))), React.createElement("div", {
    className: "shrink-0 text-right"
  }, React.createElement("p", {
    className: "font-mono text-sm font-black text-fuchsia-100"
  }, entry.totalScore.toLocaleString()), entry.bonusScore > 0 && React.createElement("p", {
    className: "text-[9px] font-black text-amber-300"
  }, "+", entry.bonusScore.toLocaleString(), "（", entry.playCount, "回）")), entry.baseScore !== null && React.createElement("button", {
    "data-rhythm-event-bonus-row": true,
    onClick: () => setRhythmRankingDetail(entry),
    className: "shrink-0 min-h-[44px] rounded-lg border border-white/20 px-2 text-[9px] font-black text-slate-200"
  }, "内訳"));
  const eventRow = (entry, rank, mine) => eventSongId ? eventSongRow(entry, rank, mine) : eventTotalRow(entry, rank, mine);
  return React.createElement("main", {
    "data-rhythm-ranking": true,
    className: "flex h-full flex-1 flex-col bg-slate-950 text-white"
  }, React.createElement("header", {
    className: "z-10 flex shrink-0 items-center gap-2 border-b border-amber-400/15 bg-slate-950/95 px-3 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, React.createElement("button", {
    "aria-label": "戻る",
    onClick: onBackToSongSelect,
    className: "flex min-h-[44px] items-center gap-0.5 px-2 text-slate-400"
  }, React.createElement(ArrowLeft, {
    size: 18
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, "戻る")), React.createElement("h2", {
    className: "min-w-0 truncate text-[20px] font-black leading-tight text-white max-[359px]:text-base"
  }, "全国ランキング"), React.createElement("button", {
    "aria-label": "更新",
    "data-rhythm-ranking-refresh": true,
    onClick: refresh,
    className: "mhg-chip ml-auto shrink-0"
  }, React.createElement("span", null, "更新"))), rankingTabs.length > 1 && React.createElement("div", {
    "data-rhythm-ranking-tabs": true,
    className: "flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-slate-950/95 px-3 pb-2 pt-1"
  }, rankingTabs.map(tab => React.createElement("button", {
    key: tab.id,
    "data-rhythm-ranking-tab": tab.id,
    onClick: () => openTab(tab.id),
    className: `min-h-[44px] min-w-fit flex-1 whitespace-nowrap rounded-xl border px-2 text-[11px] font-black ${rhythmRankingTab === tab.id ? 'border-amber-200 bg-slate-800 text-amber-100 shadow-[inset_0_0_0_1px_#fde047]' : 'border-white/10 bg-slate-900/60 text-slate-400'}`
  }, tab.label))), rhythmRankingPending && rhythmRankingPending.count > 0 && React.createElement("div", {
    "data-rhythm-ranking-pending": true,
    className: "flex shrink-0 items-center gap-2 border-b border-amber-300/25 bg-amber-500/10 px-3 py-1.5"
  }, React.createElement("p", {
    className: "min-w-0 flex-1 text-[10px] font-black leading-tight text-amber-100"
  }, "まだ届いていない記録が", rhythmRankingPending.count, "件あります", React.createElement("span", {
    style: JA_WRAP_STYLE,
    className: "block text-[9px] font-bold text-amber-200/70"
  }, jaWrap('つながると自動で送ります'), rhythmRankingPending.status ? `（エラー ${rhythmRankingPending.status}）` : jaWrap('（通信がつながらなかったようです）'))), React.createElement("button", {
    type: "button",
    "data-rhythm-ranking-pending-send": true,
    onClick: async () => {
      if (onResendRhythmRankingPending) await onResendRhythmRankingPending();
      refresh();
    },
    className: "min-h-[44px] shrink-0 rounded-lg border border-amber-300/50 bg-amber-500/20 px-3 text-[10px] font-black text-amber-50 active:scale-[.98]"
  }, "いま送る")), React.createElement("div", {
    "data-rhythm-ranking-scroll": true,
    className: "flex-1 overflow-y-auto mh-scroll px-3 pb-6 pt-3",
    style: {
      paddingBottom: 'calc(1.5rem + var(--mh-sa-bottom))'
    }
  }, totalTabOpen && React.createElement(React.Fragment, null, total.status === 'loading' && React.createElement("p", {
    "data-rhythm-total-loading": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, "読み込み中…"), total.status === 'notReady' && React.createElement("p", {
    "data-rhythm-total-not-ready": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('総合ランキングはただいま準備中です。もうしばらくお待ちください。')), total.status === 'error' && React.createElement("p", {
    "data-rhythm-total-error": true,
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')), total.status === 'ready' && React.createElement(React.Fragment, null, total.self && total.self.songCount < totalSongCount && React.createElement("button", {
    "data-rhythm-total-remaining": true,
    onClick: onGoToSongSelect,
    className: "mb-3 w-full min-h-[44px] rounded-xl border border-amber-300/40 bg-slate-900/70 px-3 text-[10px] font-black text-amber-100"
  }, "まだ記録のない曲が ", totalSongCount - total.self.songCount, " 曲あります ▶ 曲を選ぶ"), !total.self && React.createElement("p", {
    "data-rhythm-total-self-empty": true,
    className: "mb-3 rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-center text-[10px] text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('まだあなたの記録がありません。1曲でも遊ぶとここに載ります。')), total.entries.length === 0 && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-total-empty": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, jaWrap('まだ記録がありません。最初の1件になってみましょう。')), total.entries.length > 0 && React.createElement("ol", {
    "data-rhythm-total-list": true,
    className: "space-y-2"
  }, total.entries.map((entry, index) => React.createElement("li", {
    key: `${entry.identityKey}-${index}`
  }, totalRow(entry, index + 1, !!total.self && entry.identityKey === total.self.identityKey)))))), eventTabOpen && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-rhythm-event-phase-tabs": true,
    className: "mb-3 flex gap-1"
  }, [{
    id: 'now',
    label: '今回'
  }, {
    id: 'prev',
    label: '前回'
  }].map(phase => React.createElement("button", {
    key: phase.id,
    type: "button",
    "data-rhythm-event-phase": phase.id,
    "data-rhythm-event-phase-active": eventPhase === phase.id ? '1' : undefined,
    onClick: () => openEventPhase(phase.id),
    className: `min-h-[44px] flex-1 rounded-xl border px-2 text-[11px] font-black ${eventPhase === phase.id ? 'border-fuchsia-300/60 bg-fuchsia-500/15 text-fuchsia-100' : 'border-white/10 bg-slate-900/60 text-slate-400'}`
  }, phase.label))), eventPhase === 'now' && !limitedEvent && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-none-now": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs leading-relaxed text-slate-300"
  }, jaWrap('いま開催しているイベントはありません。'), nextEventEntry ? React.createElement(React.Fragment, null, React.createElement("br", null), "次回は ", rhythmEventJstText(nextEventEntry.startMs), " から「", nextEventEntry.event.name, "」を開催します。") : React.createElement(React.Fragment, null, React.createElement("br", null), jaWrap('次の開催をお待ちください。'), prevEventEntry && jaWrap('「前回」から、前のイベントの結果を見られます。'))), eventPhase === 'prev' && !prevEventEntry && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-none-prev": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs leading-relaxed text-slate-300"
  }, jaWrap('まだ終わったイベントがありません。'), React.createElement("br", null), jaWrap('イベントが1回終わると、ここで結果を見られるようになります。'))), boardTab && React.createElement(React.Fragment, null, event.status === 'loading' && React.createElement("p", {
    "data-rhythm-event-loading": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, "読み込み中…"), event.status === 'notReady' && React.createElement("p", {
    "data-rhythm-event-not-ready": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('週間ランキングはただいま準備中です。もうしばらくお待ちください。')), event.status === 'closed' && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-closed": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, jaWrap('いま開催しているイベントはありません。次の開催をお待ちください。')), event.status === 'error' && React.createElement("p", {
    "data-rhythm-event-error": true,
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')), event.status === 'ready' && eventDefinition && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-rhythm-event-window": true,
    className: "mb-3 flex items-center gap-2 rounded-2xl border border-fuchsia-300/40 bg-slate-900/70 p-2"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "text-[11px] font-black leading-tight text-fuchsia-100"
  }, jaWrap(eventDefinition.name)), React.createElement("p", {
    "data-rhythm-event-period": true,
    className: "text-[9px] text-slate-400"
  }, rhythmEventPeriodText(eventDefinition, eventRange))), React.createElement("p", {
    "data-rhythm-event-remaining": true,
    className: "shrink-0 text-[10px] font-black text-fuchsia-200"
  }, helpWrap(eventRange ? rhythmEventRemainingText(eventRange.endMs - eventNowMs) : '—'))), React.createElement(TapCard, {
    "data-rhythm-event-detail-open": true,
    onClick: () => setEventDetailOpen(true),
    className: "rounded-2xl border border-amber-300/40 bg-slate-900/80 px-3 text-left",
    style: {
      minHeight: '44px',
      marginBottom: 12,
      paddingRight: 22,
      display: 'flex',
      alignItems: 'center'
    }
  }, React.createElement("span", {
    className: "block min-w-0 flex-1 truncate text-[13px] font-black text-amber-100"
  }, eventWeekly ? '週間ランキングの詳細（報酬・数え方）' : 'イベント詳細（報酬・対象曲）')), eventDivisions.length > 1 && React.createElement("div", {
    "data-rhythm-event-divisions": true,
    className: "mb-3 flex flex-wrap gap-1"
  }, eventDivisions.map(division => React.createElement("button", {
    key: division.id,
    "data-rhythm-event-division": division.id,
    onClick: () => openDivision(division.id),
    className: `min-h-[44px] flex-1 basis-[45%] rounded-xl border px-2 py-1 text-[10px] font-black leading-tight ${division.id === eventDivisionId ? 'border-fuchsia-300/60 bg-fuchsia-500/15 text-fuchsia-100' : 'border-white/10 bg-slate-900/60 text-slate-400'}`
  }, division.songId ? division.lockedText || (rhythmSongFullName(division.song) ? React.createElement(RhythmSongName, {
    song: division.song
  }) : division.songId) : '総合'))), eventBoard.status === 'loading' && React.createElement("p", {
    "data-rhythm-event-board-loading": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, "読み込み中…"), eventBoard.status === 'error' && React.createElement("p", {
    "data-rhythm-event-board-error": true,
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap('この部門を読み込めませんでした。「更新」をお試しください。')), eventBoard.status === 'ready' && React.createElement(React.Fragment, null, !eventBoard.self && React.createElement("div", {
    className: "mb-3"
  }, React.createElement("p", {
    "data-rhythm-event-self-empty": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-center text-[10px] text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(eventPrev ? 'このイベントに、あなたの記録はありませんでした。' : eventLimited ? 'まだあなたの記録がありません。対象曲を1曲でも遊ぶとここに載ります。' : '今週はまだあなたの記録がありません。どの曲でも1曲遊ぶとここに載ります。'))), eventBoard.entries.length === 0 && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-empty": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, eventPrev ? jaWrap('このイベントの記録はありませんでした。') : eventLimited ? jaWrap('まだ記録がありません。最初の1件になってみましょう。') : jaWrap('今週はまだ記録がありません。最初の1件になってみましょう。')), eventBoard.entries.length > 0 && React.createElement("ol", {
    "data-rhythm-event-list": true,
    className: "space-y-2"
  }, eventBoard.entries.map((entry, index) => React.createElement("li", {
    key: `${entry.identityKey}-${index}`
  }, eventRow(entry, index + 1, !!eventBoard.self && entry.identityKey === eventBoard.self.identityKey))))))), songTab && song && (() => {
    const diffRow = (() => {
      const chartIds = rhythmDemoDifficulties(song, RHYTHM_PLAY_DIFFICULTIES).map(d => d.id);
      const ids = ['ALL', ...rhythmScoredDifficultyIds().filter(id => chartIds.includes(id))];
      const cur = rhythmRanking.difficultyId || 'ALL';
      return React.createElement("div", {
        "data-rhythm-ranking-diffs": true,
        className: "col-span-2 flex gap-1"
      }, ids.map(id => React.createElement("button", {
        key: id,
        type: "button",
        "data-rhythm-ranking-diff": id,
        "aria-pressed": cur === id,
        onClick: () => loadRhythmRanking(song, id),
        className: `min-h-[44px] min-w-0 flex-1 basis-0 rounded-lg border px-0.5 text-[10px] font-black leading-tight [container-type:inline-size] ${cur === id ? 'border-amber-200 bg-slate-800 text-amber-100 shadow-[inset_0_0_0_1px_#fde047]' : 'border-white/15 bg-slate-900/70 text-slate-300'}`
      }, id === 'ALL' ? React.createElement("span", {
        className: "break-keep"
      }, "全", React.createElement("wbr", null), "難易度") : React.createElement("span", {
        className: `inline-block whitespace-nowrap ${rhythmDifficultyTextColor(id)} [@container(max-width:44px)]:scale-x-[.8] [@container(max-width:36px)]:scale-x-[.66]`
      }, RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name || id))));
    })();
    const art = typeof rhythmSongArtSrc === 'function' ? rhythmSongArtSrc(song) : '';
    const side = 'clamp(64px, min(28vw, 22vh), 120px)';
    const credit = song.credit && typeof song.credit.text === 'string' ? song.credit.text.trim() : '';
    return React.createElement("div", {
      "data-rhythm-ranking-song-head": true,
      className: "mb-2 grid items-center gap-x-3 gap-y-2 rounded-2xl border border-white/10 bg-slate-900/80 p-2",
      style: {
        gridTemplateColumns: `${side} minmax(0,1fr)`
      }
    }, React.createElement("div", {
      "data-rhythm-ranking-song-art": true,
      className: "relative row-span-1 overflow-hidden rounded-xl border border-white/15 bg-slate-950",
      style: {
        width: side,
        height: side
      }
    }, art ? React.createElement("img", {
      src: art,
      alt: "",
      draggable: false,
      decoding: "async",
      className: "absolute inset-0 h-full w-full object-contain"
    }) : React.createElement("span", {
      className: "absolute inset-0 flex items-center justify-center text-[20px] font-black text-slate-500"
    }, "♪")), React.createElement("div", {
      "data-rhythm-ranking-song-text": true,
      className: "min-w-0 self-center"
    }, React.createElement("p", {
      "data-rhythm-ranking-song": true,
      className: "text-[16px] font-black leading-snug text-white",
      style: {
        ...JA_WRAP_STYLE,
        display: '-webkit-box',
        WebkitLineClamp: 2,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden'
      }
    }, jaWrap(rhythmSongFullName(song) || song.displayName)), credit && React.createElement("p", {
      "data-rhythm-ranking-song-credit": true,
      className: "mt-1 truncate text-[11px] font-bold text-slate-400"
    }, credit)), diffRow);
  })(), songTab && rhythmRanking.status === 'loading' && React.createElement("p", {
    "data-rhythm-ranking-loading": true,
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-center text-xs text-slate-300"
  }, "読み込み中…"), songTab && rhythmRanking.status === 'error' && React.createElement("p", {
    "data-rhythm-ranking-error": true,
    className: "rounded-2xl border border-rose-400/40 bg-rose-950/30 p-4 text-center text-xs text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap('読み込めませんでした。電波の良い場所で「更新」をお試しください。')), songTab && rhythmRanking.status === 'ready' && rhythmRanking.entries.length === 0 && React.createElement("div", {
    "data-rhythm-ranking-empty": true,
    className: "flex flex-col items-center px-4 pb-6 pt-4 text-center"
  }, React.createElement("img", {
    src: "images/monster-icons/face/mocchi.png",
    alt: "",
    draggable: false,
    decoding: "async",
    className: "h-28 w-28 object-contain"
  }), React.createElement("p", {
    className: "mt-2 text-base font-black text-white"
  }, "まだ記録がありません"), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "mt-1 text-[13px] font-bold text-slate-400"
  }, jaWrap('最初の1件になってみましょう'))), songTab && rhythmRanking.status === 'ready' && rhythmRanking.entries.length > 0 && React.createElement("ol", {
    "data-rhythm-ranking-list": true,
    className: "space-y-2"
  }, rhythmRanking.entries.map((entry, index) => React.createElement("li", {
    key: `${entry.userName}-${index}`,
    "data-rhythm-ranking-row": true
  }, (() => {
    const inner = React.createElement(React.Fragment, null, React.createElement("b", {
      className: `w-7 shrink-0 text-center font-black tabular-nums ${index < 3 ? 'text-[16px] text-amber-200' : 'text-[13px] text-slate-300'}`
    }, index + 1), rankingBreederIcon(entry), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("p", {
      className: "truncate text-[13px] font-black text-white"
    }, entry.userName), React.createElement("p", {
      className: `text-[11px] font-black ${rhythmDifficultyTextColor(entry.difficultyId)}`
    }, RHYTHM_DEMO_DIFFICULTY_LABELS[entry.difficultyId]?.name || entry.difficultyId || '-')), React.createElement("div", {
      className: "shrink-0 text-right"
    }, React.createElement("p", {
      className: "font-mono text-base font-black leading-tight tabular-nums text-amber-200"
    }, entry.score.toLocaleString()), React.createElement("p", {
      className: `text-[11px] font-black ${RHYTHM_RANK_COLORS[rhythmRankForScore(entry.score)]}`
    }, rhythmRankForScore(entry.score))));
    return entry.detail ? React.createElement(TapCard, {
      "data-rhythm-ranking-detail": true,
      "aria-label": `${entry.userName}の判定の内訳`,
      onClick: () => setRhythmRankingDetail(entry),
      className: "rounded-2xl border border-white/10 bg-slate-900/80 p-2",
      style: {
        paddingRight: 16
      }
    }, React.createElement("span", {
      className: "flex items-center gap-2"
    }, inner)) : React.createElement("div", {
      className: "flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 p-2",
      style: {
        paddingRight: 16
      }
    }, inner);
  })())))), rhythmRankingDetail && (() => {
    const isTotal = rhythmRankingDetail.totalScore !== undefined && rhythmRankingDetail.totalScore !== null;
    const shownScore = Number(isTotal ? rhythmRankingDetail.totalScore : rhythmRankingDetail.score) || 0;
    const baseScore = rhythmRankingDetail.baseScore === null || rhythmRankingDetail.baseScore === undefined ? null : Number(rhythmRankingDetail.baseScore);
    const bonusScore = Number(rhythmRankingDetail.bonusScore) || 0;
    const playCount = Number(rhythmRankingDetail.playCount) || 0;
    const playCountRows = rhythmEventPlayCountRows(rhythmRankingDetail.playCounts, RHYTHM_DEMO_DIFFICULTY_IDS.concat(rhythmScoredDifficultyIds().filter(id => !RHYTHM_DEMO_DIFFICULTY_IDS.includes(id))));
    return React.createElement("div", {
      "data-rhythm-ranking-detail-modal": true,
      className: "fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3",
      onClick: () => setRhythmRankingDetail(null)
    }, React.createElement("div", {
      className: "w-full max-w-md rounded-2xl border border-amber-300/40 bg-slate-900 p-4",
      onClick: e => e.stopPropagation()
    }, React.createElement("div", {
      className: "mb-2 flex items-center justify-between"
    }, React.createElement("h3", {
      className: "text-sm font-black text-amber-200"
    }, rhythmRankingDetail.userName, " のリザルト")), isTotal ? React.createElement("p", {
      className: "text-[10px] text-slate-400"
    }, "総合 ", rhythmRankingDetail.songCount, "曲 / スコア ", shownScore.toLocaleString()) : (() => {
      const detailRank = rhythmRankForScore(baseScore === null ? shownScore : baseScore);
      return React.createElement("p", {
        className: "text-[10px] text-slate-400"
      }, React.createElement("b", {
        "data-rhythm-difficulty-name": true,
        className: `font-black ${rhythmDifficultyTextColor(rhythmRankingDetail.difficultyId)}`
      }, RHYTHM_DEMO_DIFFICULTY_LABELS[rhythmRankingDetail.difficultyId]?.name || rhythmRankingDetail.difficultyId), ' / スコア ', shownScore.toLocaleString(), ' / ランク ', React.createElement("b", {
        "data-rhythm-rank-name": true,
        className: `font-black ${RHYTHM_RANK_COLORS[detailRank]}`
      }, detailRank));
    })(), baseScore !== null && React.createElement("dl", {
      "data-rhythm-bonus-breakdown": true,
      className: "mt-2 rounded-xl border border-fuchsia-300/30 bg-fuchsia-500/10 p-2 text-[10px]"
    }, React.createElement("div", {
      className: "flex items-center justify-between"
    }, React.createElement("dt", {
      className: "text-slate-300"
    }, "素点（ベスト）"), React.createElement("dd", {
      className: "font-mono text-white"
    }, baseScore.toLocaleString())), React.createElement("div", {
      className: "mt-1 flex items-center justify-between"
    }, React.createElement("dt", {
      className: "text-slate-300"
    }, "遊んだ回数"), React.createElement("dd", {
      className: "font-mono text-white"
    }, playCount, "回")), playCountRows.length > 0 && React.createElement("div", {
      "data-rhythm-bonus-difficulties": true,
      className: "mt-0.5 space-y-0.5 border-l border-white/15 pl-2"
    }, playCountRows.map(row => React.createElement("div", {
      key: row.id,
      className: "flex items-center justify-between text-[9px]"
    }, React.createElement("dt", {
      className: "text-slate-400"
    }, RHYTHM_DEMO_DIFFICULTY_LABELS[row.id]?.name || row.id, React.createElement("span", {
      className: "ml-1 text-fuchsia-300/80"
    }, row.rateText)), React.createElement("dd", {
      className: "font-mono text-slate-200"
    }, row.count, "回")))), React.createElement("div", {
      className: "mt-1 flex items-center justify-between"
    }, React.createElement("dt", {
      className: "text-slate-300"
    }, "回数ボーナス"), React.createElement("dd", {
      className: "font-mono font-black text-amber-300"
    }, "+", bonusScore.toLocaleString())), React.createElement("div", {
      className: "mt-1 flex items-center justify-between border-t border-white/15 pt-1"
    }, React.createElement("dt", {
      className: "font-black text-amber-200"
    }, "合計（順位に使う点）"), React.createElement("dd", {
      className: "font-mono font-black text-amber-200"
    }, shownScore.toLocaleString()))), !isTotal && React.createElement(React.Fragment, null, React.createElement("p", {
      className: "mt-1 text-[10px] text-slate-400"
    }, "最大コンボ ", React.createElement("b", {
      "data-rhythm-max-combo": true,
      className: `font-black tabular-nums ${rhythmComboTextColor(rhythmRankingDetail.detail?.maxCombo)}`
    }, rhythmRankingDetail.detail?.maxCombo ?? '-')), React.createElement("dl", {
      className: "mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[9px]"
    }, RHYTHM_JUDGMENT_IDS.map(id => React.createElement(React.Fragment, {
      key: id
    }, id === 'MARVELOUS' && React.createElement(React.Fragment, {
      key: "precise"
    }, React.createElement("dt", {
      "data-rhythm-ranking-precise-label": true,
      "data-rhythm-judgment-row": "JUST"
    }, "JUST MARVELOUS"), React.createElement("dd", {
      "data-rhythm-ranking-precise": true,
      "data-rhythm-judgment-row": "JUST",
      className: "text-right font-mono"
    }, Number.isFinite(Number(rhythmRankingDetail.detail?.precise)) ? Math.max(0, Math.floor(Number(rhythmRankingDetail.detail.precise))) : '—')), React.createElement("dt", {
      "data-rhythm-judgment-row": id
    }, id), React.createElement("dd", {
      "data-rhythm-judgment-row": id,
      className: "text-right font-mono"
    }, rhythmJudgmentsWithNodes(rhythmRankingDetail.detail?.judgments, rhythmRankingDetail.detail?.nodeJudgments)[id] ?? 0)))), !Number.isFinite(Number(rhythmRankingDetail.detail?.precise)) && React.createElement("p", {
      style: JA_WRAP_STYLE,
      "data-rhythm-ranking-precise-missing": true,
      className: "mt-1 text-[8px] text-slate-500"
    }, jaWrap('JUST MARVELOUSの「—」は、この記録を出したときはまだ数えていなかったことを示します。')), React.createElement("p", {
      className: "mt-2 text-[9px] font-black text-amber-200"
    }, rhythmRankingDetail.detail?.allMarvelous ? 'ALL MARVELOUS!!' : rhythmRankingDetail.detail?.allExcellent ? 'ALL EXCELLENT!!' : rhythmRankingDetail.detail?.fullCombo ? 'FULL COMBO!' : '')), React.createElement("button", {
      type: "button",
      "data-rhythm-ranking-detail-close": true,
      onClick: () => setRhythmRankingDetail(null),
      className: "mt-3 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
    }, "閉じる")));
  })(), boardTab && eventDetailOpen && React.createElement("div", {
    "data-rhythm-event-detail": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "イベント詳細",
    className: "fixed inset-0 z-[80000] flex items-center justify-center bg-slate-950/95 p-4",
    style: {
      paddingTop: 'calc(1rem + var(--mh-sa-top))',
      paddingBottom: 'calc(1rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("div", {
    className: "w-full max-w-md overflow-y-auto mh-scroll rounded-3xl border-2 border-amber-300/60 bg-slate-950 p-4",
    style: {
      maxHeight: RHYTHM_VIEW_ROTATION.active() && typeof window !== 'undefined' ? `calc(${window.innerWidth || 0}px - 2rem - var(--mh-sa-top) - var(--mh-sa-bottom))` : 'calc(var(--mh-vh) - 2rem - var(--mh-sa-top) - var(--mh-sa-bottom))'
    }
  }, React.createElement("p", {
    className: "mb-2 text-center text-[10px] font-black tracking-widest text-amber-300"
  }, eventWeekly ? 'WEEKLY' : 'EVENT'), React.createElement(RhythmEventBanner, {
    event: eventDefinition || (boardKind === 'limited' ? limitedEvent : null),
    className: "mb-3"
  }), eventDefinition && React.createElement("div", {
    className: "mb-3"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-fuchsia-100"
  }, eventDefinition.name), React.createElement("p", {
    className: "text-[9px] text-slate-400"
  }, rhythmEventPeriodText(eventDefinition, eventRange))), eventDefinition && eventDivisions.length > 1 && React.createElement("p", {
    className: "mb-3 text-[10px] leading-tight text-fuchsia-100"
  }, React.createElement("b", {
    className: "text-fuchsia-200"
  }, rhythmEventSongsLabel(eventDefinition)), "\u3000", eventDivisions.filter(division => division.songId).map(division => division.lockedText || rhythmSongFullName(division.song) || division.songId).join(' ／ ')), eventRewardsByDivision.length > 0 && React.createElement("div", {
    "data-rhythm-event-rewards": true,
    className: "space-y-2"
  }, React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "text-[10px] font-black text-amber-200"
  }, jaWrap('部門別の報酬（終わったあとに受け取れます）')), eventRewardsByDivision.map(({
    division,
    ranks
  }) => React.createElement("div", {
    key: division.id,
    "data-rhythm-event-reward-division": division.id,
    className: "rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2"
  }, React.createElement("p", {
    className: "mb-1 truncate text-[10px] font-black text-fuchsia-100"
  }, division.songId ? division.lockedText || rhythmSongFullName(division.song) || division.songId : eventWeekly ? 'その週の累計スコア' : '総合（対象曲の合計）'), React.createElement("ul", {
    className: "space-y-0.5"
  }, ranks.map(({
    rank,
    reward
  }) => React.createElement("li", {
    key: rank,
    className: "flex items-baseline gap-2 text-[10px] leading-tight"
  }, React.createElement("b", {
    className: "w-7 shrink-0 text-right font-black text-amber-200"
  }, rank, "位"), React.createElement("span", {
    className: "min-w-0 flex-1 text-slate-200"
  }, rhythmEventRewardText(reward))))))), eventParticipation && React.createElement("p", {
    "data-rhythm-event-participation": true,
    className: "rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200"
  }, React.createElement("b", {
    className: "text-fuchsia-200"
  }, "参加報酬"), "\u3000", eventWeekly ? `その週に${eventParticipation.plays}回遊ぶと` : `対象曲を${eventParticipation.songs}曲全て遊ぶと`, " ", rhythmEventParticipationText(eventParticipation)), eventWeekly && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-week-score-rule": true,
    className: "rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200"
  }, React.createElement("b", {
    className: "text-fuchsia-200"
  }, "スコアの数え方"), "\u3000その週に遊んだぶんを", React.createElement("b", {
    className: "text-white"
  }, "全て足します"), jaWrap('。曲も難易度も問わず、同じ曲を何度遊んでもそのつど積み上がります（上限なし）。満点は難易度ごとに違います（EASY 80万〜MASTER 100万）。「総合」タブが曲ごとのベストを合計するのに対し、こちらは'), React.createElement("b", {
    className: "text-white"
  }, "遊んだ量"), "で競います。"), !eventWeekly && React.createElement("p", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-loop-bonus": true,
    className: "rounded-2xl border border-amber-300/40 bg-amber-500/5 p-2 text-[10px] leading-tight text-slate-200"
  }, rhythmLoopCampaignAt(Date.now()) && RELEASE_FLAGS.rhythmEventPoints === true ? React.createElement(React.Fragment, null, React.createElement("b", {
    className: "text-amber-200"
  }, "∞周回 ×", rhythmLoopCampaignAt(Date.now()).loopScale), "\u3000", jaWrap(`キャンペーン中は、クイックの∞周回を裏で回しながらモンヒロビートを演奏すると、どの曲でも入る周回数がいつもの${rhythmLoopCampaignAt(Date.now()).loopBoost}倍になります`)) : React.createElement(React.Fragment, null, React.createElement("b", {
    className: "text-amber-200"
  }, "∞周回 ×", RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE), "\u3000", jaWrap('クイックの∞周回を裏で回しながら対象曲を演奏すると、入る周回数がふだん（×'), RHYTHM_PLAY_RUN_LOOP_SCALE, "）の", RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE, "倍になります")), rhythmEventPlayBonusRates(eventDefinition) && React.createElement("div", {
    style: JA_WRAP_STYLE,
    "data-rhythm-event-play-bonus": true,
    className: "rounded-2xl border border-fuchsia-300/40 bg-fuchsia-500/5 p-2 text-[10px] leading-tight text-slate-200"
  }, React.createElement("b", {
    className: "text-fuchsia-200"
  }, "回数ボーナス"), "\u3000", jaWrap('対象曲を遊んだ回数ぶん、自分のベストスコアに加点されます（上限なし）。ランキングに出ている点は加点込みで、「詳細」「内訳」から素点との内訳を見られます。'), React.createElement("ul", {
    className: "mt-1 space-y-0.5"
  }, rhythmScoredDifficultyIds().map(id => React.createElement("li", {
    key: id,
    className: "flex items-baseline gap-2"
  }, React.createElement("b", {
    className: "w-14 shrink-0 font-black text-fuchsia-200"
  }, RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name || id), React.createElement("span", {
    className: "min-w-0 flex-1 text-slate-200"
  }, rhythmEventPlayBonusPercentText(id)))))), React.createElement("p", {
    style: JA_WRAP_STYLE,
    className: "text-[9px] leading-relaxed text-slate-400"
  }, "報酬は", eventWeekly ? 'その週が終わったあと' : 'イベントが終わったあと', jaWrap('、ゲームを開いたときに受け取れます。受け取れるのは'), eventWeekly ? '切り替わりから' : '終了から', "2週間までです。順位は", eventWeekly ? '切り替わった' : '終了した', jaWrap('時点で決まるので、遅れて受け取っても内容は変わりません。'))), React.createElement("button", {
    type: "button",
    "data-rhythm-event-detail-close": true,
    onClick: () => setEventDetailOpen(false),
    className: "mt-3 w-full min-h-[50px] rounded-2xl bg-white text-sm font-black text-black active:scale-95"
  }, "閉じる"))));
}
