function RhythmAchievementPanel({
  rows,
  who = 'self'
}) {
  const list = Array.isArray(rows) ? rows : [];
  if (list.length === 0) return null;
  const heads = [[['クリア'], 'text-emerald-300'], [['フル', 'コンボ'], 'text-sky-300'], [['オール', 'エクセレント'], 'text-amber-300'], [['オール', 'マーベラス'], 'text-pink-300']];
  return React.createElement("section", {
    "data-rhythm-achievements": who,
    className: `${SCREEN_PANEL_FLAT_CLASS} mb-3`
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-100"
  }, "モンヒロビートの実績"), React.createElement("small", {
    className: "mb-2 block text-[10px] font-bold text-slate-400"
  }, "難易度ごとの達成した曲の数"), React.createElement("div", {
    className: "grid grid-cols-[auto_repeat(4,minmax(0,1fr))] items-center gap-x-1 gap-y-1 text-center"
  }, React.createElement("span", null), heads.map(([t, c]) => React.createElement("span", {
    key: t.join(''),
    "data-rhythm-achievement-head": true,
    className: `text-[10px] font-black leading-tight ${c}`
  }, t.map(line => React.createElement("span", {
    key: line,
    className: "block whitespace-nowrap"
  }, line)))), list.map(r => React.createElement(React.Fragment, {
    key: r.d
  }, React.createElement("b", {
    "data-rhythm-achievement-row": r.d,
    className: "pr-1 text-left text-[11px] font-black text-white"
  }, r.d), [r.clear, r.fc, r.ae, r.am].map((n, i) => React.createElement("span", {
    key: i,
    className: `rounded-lg bg-black/30 py-1 text-[11px] font-black tabular-nums ${n >= r.total ? 'text-amber-200' : n > 0 ? 'text-white' : 'text-slate-500'}`
  }, n, React.createElement("span", {
    className: "text-[10px] font-bold text-slate-400"
  }, "/", r.total)))))));
}
const assistantBondRewardRows = assistantId => {
  const table = typeof ASSISTANT_BOND_LEVEL_REWARDS !== 'undefined' && ASSISTANT_BOND_LEVEL_REWARDS || {};
  const levels = (typeof ASSISTANT_BOND_LEVELS !== 'undefined' && ASSISTANT_BOND_LEVELS || []).map(s => s.level).filter(lv => lv >= 2);
  const callLv = typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL !== 'undefined' && ASSISTANT_CALL_STYLE_UNLOCK_LEVEL || 6;
  const frames = (typeof releasedProfileFrames === 'function' ? releasedProfileFrames() : []).filter(frame => {
    const u = typeof profileFrameUnlock === 'function' ? profileFrameUnlock(frame) : null;
    return u && u.assistantId === assistantId;
  });
  return levels.map(lv => ({
    level: lv,
    title: (typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(lv, assistantId) : null)?.title || '',
    rewards: (table[lv] || []).map(r => typeof giftRewardText === 'function' ? giftRewardText(r) : '').filter(Boolean),
    frames: frames.filter(frame => profileFrameUnlock(frame).bondLevel === lv),
    callStyle: lv === callLv
  }));
};
const AssistantBondRewardList = ({
  who,
  level,
  breederIcon,
  resolveIconUrl,
  onClose
}) => {
  const rows = assistantBondRewardRows(who.id);
  const accent = who.accent || '#f472b6';
  const nextLv = rows.find(r => r.level > level)?.level || null;
  const milestones = typeof ASSISTANT_BOND_REWARD_MILESTONES !== 'undefined' && ASSISTANT_BOND_REWARD_MILESTONES || [];
  const nowRef = React.useRef(null);
  const listRef = React.useRef(null);
  React.useEffect(() => {
    const box = listRef.current,
      row = nowRef.current;
    if (box && row) box.scrollTop = Math.max(0, row.offsetTop - (box.clientHeight - row.offsetHeight) / 2);
  }, []);
  return React.createElement(ModalFrame, {
    label: `${who.name}との仲良し度のごほうび一覧`,
    border: "border-pink-400/70",
    onClose: onClose
  }, React.createElement("div", {
    "data-assistant-bond-reward-list": who.id
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(AssistantFace, {
    who: who,
    size: 36,
    accent: accent,
    expression: "happy"
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("h2", {
    className: "text-[15px] font-black leading-tight text-white"
  }, React.createElement("span", {
    className: "inline-block"
  }, who.name, "との仲良し度"), " ", React.createElement("span", {
    className: "inline-block"
  }, "ごほうび一覧")), React.createElement("div", {
    className: "text-[11px] font-black",
    style: {
      color: accent
    }
  }, "いまは Lv.", level, nextLv ? `・次は Lv.${nextLv}` : '・全部もらいました'))), React.createElement("p", {
    className: "mt-2 text-[10px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(`Lvが上がると、そのLvのごほうびがギフトボックスへ届きます。助手ごとに1回ずつです。${milestones.length ? `節目の Lv${milestones.join('・')} はほかのLvより豪華です。` : ''}`)), React.createElement("ol", {
    ref: listRef,
    className: "relative mt-2 max-h-[58vh] space-y-1.5 overflow-y-auto pr-0.5"
  }, rows.map(r => {
    const got = r.level <= level;
    const isNext = r.level === nextLv;
    return React.createElement("li", {
      key: r.level,
      ref: r.level === Math.max(2, level) ? nowRef : undefined,
      "data-bond-reward-level": r.level,
      "data-bond-reward-state": got ? 'got' : isNext ? 'next' : 'later',
      className: `rounded-xl border px-2.5 py-2 ${got ? 'border-white/10 bg-slate-900/60' : isNext ? 'bg-pink-950/50' : 'border-white/10 bg-slate-950'}`,
      style: isNext ? {
        borderColor: accent
      } : undefined
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement("b", {
      className: "shrink-0 text-[13px] font-black",
      style: {
        color: got ? '#94a3b8' : accent
      }
    }, "Lv.", r.level), milestones.includes(r.level) && React.createElement("span", {
      "data-bond-reward-milestone": true,
      className: "shrink-0 rounded-md bg-amber-500/90 px-1.5 py-px text-[9px] font-black text-slate-950"
    }, "節目"), React.createElement("span", {
      className: "min-w-0 flex-1 text-[11px] font-black text-slate-300",
      style: JA_LABEL_STYLE
    }, jaWrap(r.title)), React.createElement("em", {
      className: `shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black not-italic ${got ? 'bg-slate-700 text-slate-300' : isNext ? 'text-white' : 'bg-slate-800 text-slate-400'}`,
      style: isNext ? {
        backgroundColor: accent
      } : undefined
    }, got ? '✓ もらった' : isNext ? '次はここ' : 'まだ')), React.createElement("div", {
      className: `mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-black leading-tight ${got ? 'text-slate-400' : 'text-amber-200'}`
    }, r.rewards.map((t, i) => React.createElement("span", {
      key: i,
      style: JA_WRAP_STYLE
    }, jaWrap(t)))), r.frames.map(frame => React.createElement("div", {
      key: frame.id,
      "data-bond-reward-frame": frame.id,
      className: "mt-1.5 flex items-center gap-2"
    }, React.createElement(ProfileAvatar, {
      src: resolveIconUrl(breederIcon),
      id: breederIcon,
      frameId: frame.id,
      alt: frame.name,
      fit: true,
      small: true,
      className: "h-9 w-9 shrink-0",
      fallback: null
    }), React.createElement("span", {
      className: `min-w-0 text-[11px] font-black ${got ? 'text-slate-400' : 'text-pink-200'}`,
      style: JA_WRAP_STYLE
    }, jaWrap(`飾り枠「${frame.name}」`)))), r.callStyle && React.createElement("div", {
      className: `mt-1 text-[11px] font-black ${got ? 'text-slate-400' : 'text-cyan-200'}`,
      style: JA_WRAP_STYLE
    }, jaWrap('呼び方を自由に決められるようになる')));
  })), React.createElement("div", {
    className: "mt-3"
  }, React.createElement(ModalCloseButton, {
    onClick: onClose
  }))));
};
const profilePageMemo = {
  page: 'top'
};
const PROFILE_HEAD_STYLE = Object.freeze({
  fontSize: '15px',
  paddingRight: '2px'
});
const PROFILE_SUB_PAGES = Object.freeze({
  records: {
    title: '記録',
    accent: 'text-amber-300'
  },
  assistant: {
    title: '助手',
    accent: 'text-pink-300'
  },
  looks: {
    title: '見た目',
    accent: 'text-indigo-300'
  }
});
function ProfileTitleChip() {
  const state = typeof useRhythmAssistSessionState === 'function' ? useRhythmAssistSessionState() : null;
  if (!state || typeof rhythmAssistSessionEnabled !== 'function' || !rhythmAssistSessionEnabled()) return null;
  const list = typeof rhythmAssistSessionBadges === 'function' ? rhythmAssistSessionBadges(state) : [];
  if (!Array.isArray(list) || !list.some(x => x && x.master)) return null;
  return React.createElement("div", {
    "data-profile-title": true,
    className: "mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-300/50 bg-amber-400/10 px-2.5 py-1.5"
  }, React.createElement("span", {
    className: "whitespace-nowrap text-[10px] font-black text-amber-300"
  }, "🎖 称号"), React.createElement("b", {
    className: "min-w-0 text-[12px] font-black leading-tight text-amber-100",
    style: JA_LABEL_STYLE
  }, jaWrap('セッションマスター')));
}
function ProfileHighlights({
  highScores,
  rhythmAchRows,
  assistantBonds,
  assistantChoices
}) {
  const best = highestModeScore(highScores || {}, Object.keys(DIFFICULTY_SETTINGS));
  const fc = (Array.isArray(rhythmAchRows) ? rhythmAchRows : []).reduce((sum, row) => sum + (Number(row && row.fc) || 0), 0);
  let top = null;
  (Array.isArray(assistantChoices) ? assistantChoices : []).forEach(who => {
    const lv = assistantBondLevelOf(normalizeAssistantBond((assistantBonds || {})[who.id]).points);
    if (!top || lv > top.lv) top = {
      who,
      lv
    };
  });
  const cell = (key, label, value) => React.createElement("div", {
    key: key,
    "data-profile-highlight": key,
    className: "flex min-h-[58px] min-w-0 flex-col items-center justify-center px-1 py-1.5 text-center"
  }, React.createElement("small", {
    className: "block text-[11px] font-bold leading-tight text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap(label)), React.createElement("b", {
    className: "mt-0.5 block max-w-full text-[16px] font-black leading-tight text-white max-[359px]:text-[13px]",
    style: JA_LABEL_STYLE
  }, value));
  return React.createElement("div", {
    className: "mb-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-slate-900",
    "data-profile-highlights": true
  }, cell('challenge', 'チャレンジ最高', best > 0 ? React.createElement("span", {
    className: "tabular-nums"
  }, best.toLocaleString()) : '記録なし'), cell('beat', 'フルコンボ', fc > 0 ? `${fc}譜面` : '記録なし'), cell('bond', '1番の仲良し', top ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "inline-block"
  }, top.who.name), " ", React.createElement("span", {
    className: "inline-block whitespace-nowrap"
  }, "Lv.", top.lv)) : '―'));
}
function ProfileDoors({
  setPage,
  friendsEnabled,
  friendRequestCount,
  onOpenFriends,
  onOpenItems,
  ownedItems,
  onOpenEventReplayList,
  isEventReplayUnlocked,
  activeAssistant = null
}) {
  const replays = typeof eventReplayList === 'function' ? eventReplayList() : [];
  const seen = replays.filter(isEventReplayUnlocked).length;
  const requests = Number(friendRequestCount) || 0;
  const items = Object.values(ownedItems || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const faceSrc = activeAssistant && typeof assistantFaceSrc === 'function' ? assistantFaceSrc(activeAssistant, 'happy') : null;
  const big = [{
    id: 'records',
    label: '記録',
    note: '遊びごとの記録',
    onClick: () => setPage('records')
  }, {
    id: 'assistant',
    label: '助手',
    note: '仲良し度・関係図',
    onClick: () => setPage('assistant'),
    face: faceSrc
  }];
  const small = [replays.length > 0 && {
    id: 'memories',
    label: '思い出',
    note: `${seen}/${replays.length}`,
    onClick: onOpenEventReplayList
  }, {
    id: 'looks',
    label: '見た目',
    note: '',
    onClick: () => setPage('looks')
  }, friendsEnabled && {
    id: 'friends',
    label: 'フレンド',
    note: requests > 0 ? `申請${requests}` : '',
    onClick: onOpenFriends,
    badge: requests
  }, {
    id: 'items',
    label: 'アイテム',
    note: `${items}個`,
    onClick: onOpenItems
  }].filter(Boolean);
  const friendAttrs = d => d.id === 'friends' ? {
    'data-profile-friends': true,
    'data-friend-requests': requests
  } : {};
  const badge = d => d.badge > 0 ? React.createElement("span", {
    "data-friend-badge": true,
    "aria-hidden": "true",
    className: "absolute -right-1 -top-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-black text-white"
  }, Math.min(99, d.badge)) : null;
  return React.createElement("div", {
    className: "mb-3",
    "data-profile-doors": true
  }, React.createElement("div", {
    className: "mb-2 grid grid-cols-2 gap-2"
  }, big.map(d => React.createElement(TapCard, {
    key: d.id,
    "data-profile-door": d.id,
    onClick: d.onClick,
    className: "min-w-0 rounded-2xl border border-white/10 bg-slate-900 px-3 py-2"
  }, React.createElement("span", {
    className: "flex min-h-[48px] items-center gap-2"
  }, d.face ? React.createElement(GameIcon, {
    src: d.face,
    size: 44,
    round: true
  }) : null, React.createElement("span", {
    className: "min-w-0"
  }, React.createElement("b", {
    className: "block whitespace-nowrap text-[16px] font-black leading-tight text-white"
  }, d.label), React.createElement("small", {
    className: "mt-0.5 block text-[11px] font-bold leading-tight text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap(d.note))))))), React.createElement("div", {
    className: `grid gap-2 ${small.length >= 4 ? 'grid-cols-4 max-[359px]:grid-cols-2' : 'grid-cols-3'}`
  }, small.map(d => React.createElement("span", {
    key: d.id,
    className: "relative block min-w-0"
  }, React.createElement(PlateButton, _extends({
    thin: true,
    wide: true,
    "data-profile-door": d.id
  }, friendAttrs(d), {
    onClick: d.onClick,
    style: {
      minHeight: 48,
      flexDirection: 'column',
      gap: 0,
      lineHeight: 1.2,
      padding: '4px 2px'
    }
  }), React.createElement("b", {
    className: "block whitespace-nowrap text-[13px] font-black max-[359px]:text-[11px]"
  }, d.label), d.note ? React.createElement("small", _extends({}, d.id === 'friends' ? {
    'data-profile-friends-note': true
  } : {}, {
    className: `block whitespace-nowrap text-[10px] font-bold ${d.badge ? 'text-rose-200' : 'text-slate-400'}`
  }), d.note) : null), badge(d)))));
}
function ProfileScreen({
  onCardShareGo = null,
  activeAssistant,
  assistantBond,
  assistantBondLevelNow,
  assistantBonds,
  assistantCallStyle,
  attemptCounts,
  breederIcon,
  breederLevel,
  breederName,
  breederPoints,
  extremeBestScores,
  extremeClearCounts,
  finishOnboarding,
  gold,
  highScores,
  isEventReplayUnlocked,
  modeRecordFor,
  onboarded,
  onboardingIcon,
  onboardingName,
  onboardingPreview,
  ownedItems,
  playtimeView,
  playtimeAllDevicesMs = 0,
  proHighScores,
  profileBattleMode,
  profileFrameId,
  ownedProfileFrames,
  quickHighestWaves,
  resolveIconUrl,
  selectedAssistantId,
  speciesChallengeProgress,
  tacticsRecordsOf,
  speciesChallengeProgressOf,
  costumeEnabled = false,
  wornCostume = null,
  onOpenCostumePicker = null,
  onBack,
  onOpenNameEdit,
  onOpenIconPicker,
  onOpenFramePicker,
  onOpenDex,
  onOpenItems,
  onOpenCallStylePicker,
  onOpenAssistantPicker,
  talkedCallname = null,
  onSelectBattleMode,
  onOpenEventReplayList,
  onOpenSpeciesRecords,
  rhythmHistoryCount,
  onOpenRhythmHistory,
  friendsEnabled = false,
  onOpenFriends,
  friendRequestCount = 0,
  favoriteMasu = null,
  onOpenFavoritePicker,
  profileMessage = '',
  onOpenMessageEditor,
  breederGender = 'none',
  onSelectBreederGender = null,
  unlockedAssistants,
  onReplayPeerTalk = null,
  peerItems = null,
  onUsePeerItem = null
}) {
  const [rhythmAchRows, setRhythmAchRows] = React.useState([]);
  const [bondRewardListOpen, setBondRewardListOpen] = React.useState(false);
  const [page, setPageRaw] = React.useState(() => !onboarded || onboardingPreview ? 'top' : profileBattleMode ? 'records' : profilePageMemo.page);
  const listRef = React.useRef(null);
  const setPage = next => {
    profilePageMemo.page = next;
    setPageRaw(next);
    if (listRef.current) listRef.current.scrollTop = 0;
  };
  const subPage = PROFILE_SUB_PAGES[page] || null;
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const best = await loadRhythmBestRecordsNow();
        if (alive) setRhythmAchRows(friendsRhythmAchievements(best));
      } catch (error) {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  const assistantChoices = Array.isArray(unlockedAssistants) && unlockedAssistants.length ? unlockedAssistants : ASSISTANT_LIST.filter(a => typeof assistantReleased !== 'function' || assistantReleased(a.id));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS,
    style: onboardingPreview ? {
      paddingTop: '3.25rem'
    } : undefined
  }, React.createElement(ScreenHead, {
    title: subPage ? subPage.title : 'プロフィール',
    accent: subPage ? subPage.accent : 'text-indigo-400',
    accentStyle: PROFILE_HEAD_STYLE,
    wrapTitle: true,
    right: typeof TimeOfDayClock === 'function' ? React.createElement(TimeOfDayClock, null) : null,
    onBack: onboarded && !onboardingPreview ? subPage ? () => setPage('top') : () => {
      profilePageMemo.page = 'top';
      onBack();
    } : null,
    backLabel: subPage ? 'プロフィールへ戻る' : 'ホームへ戻る'
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-3"
  }, React.createElement(AssistantBubble, {
    scene: "profile",
    compact: true
  })), React.createElement("div", {
    ref: listRef,
    "data-profile-page": page,
    className: `${SCREEN_LIST_CLASS} pb-4`
  }, (!onboarded || onboardingPreview) && (() => {
    const hasName = !!(onboardingName || '').trim();
    const hasIcon = !!onboardingIcon;
    const ready = hasName && hasIcon;
    const step = typeof findAssistantOnboarding === 'function' ? findAssistantOnboarding(hasName, hasIcon, selectedAssistantId) : null;
    return React.createElement("div", {
      className: "mb-4 rounded-2xl border border-indigo-400/60 bg-indigo-950/50 p-3"
    }, onboardingPreview && React.createElement("div", {
      className: "-mx-3 -mt-3 mb-2 px-3 py-1.5 rounded-t-xl bg-fuchsia-700 text-white text-[10px] font-black tracking-widest"
    }, "DEBUG・見るだけの表示です。名前もアイコンも保存されません"), React.createElement("div", {
      className: "mb-2"
    }, React.createElement(ScreenSectionLabel, null, "初めての設定")), React.createElement(AssistantBubble, {
      line: step?.t || null,
      expression: step?.e || null,
      helpRef: "basics/onboarding",
      compact: true
    }), React.createElement("div", {
      className: "grid grid-cols-2 gap-2 mt-3"
    }, React.createElement("button", {
      onClick: () => onOpenNameEdit(hasName ? breederName : ''),
      className: `min-h-[44px] rounded-xl border text-[11px] font-black active:scale-95 ${hasName ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200' : 'bg-slate-900 border-indigo-400/60 text-white'}`
    }, hasName ? '✓ 名前' : '名前を決める'), React.createElement("button", {
      onClick: onOpenIconPicker,
      className: `min-h-[44px] rounded-xl border text-[11px] font-black active:scale-95 ${hasIcon ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200' : 'bg-slate-900 border-indigo-400/60 text-white'}`
    }, hasIcon ? '✓ アイコン' : 'アイコンを選ぶ')), React.createElement("button", {
      disabled: !ready,
      onClick: finishOnboarding,
      className: "w-full mt-2 min-h-[52px] rounded-xl bg-pink-400 font-black text-sm text-black disabled:opacity-40 active:scale-[.98]"
    }, "決定！"), React.createElement("div", {
      className: "text-[10px] text-slate-400 text-center mt-1.5"
    }, "名前もアイコンも、あとからこの画面でいつでも変えられます"));
  })(), page === 'top' && React.createElement("div", {
    "data-profile-top": true
  }, React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("div", {
    className: `${SCREEN_PANEL_CLASS} mb-3`,
    "data-profile-card": true
  }, React.createElement("div", {
    className: "flex items-center gap-3"
  }, React.createElement("button", {
    onClick: onOpenIconPicker,
    "aria-label": "ブリーダーアイコンを変える",
    className: `relative h-20 w-20 shrink-0 rounded-full bg-slate-800 border-2 flex items-center justify-center active:scale-95 ${hasProfileFrame(profileFrameId) ? 'border-transparent' : 'border-indigo-400/50'}`
  }, React.createElement(ProfileAvatar, {
    src: resolveIconUrl(breederIcon),
    id: breederIcon,
    frameId: profileFrameId,
    alt: "icon",
    className: "w-full h-full",
    fallback: React.createElement(User, {
      size: 36,
      className: "text-indigo-400"
    }),
    badge: React.createElement("span", {
      className: "absolute bottom-0 inset-x-0 bg-black/60 py-0.5 flex items-center justify-center"
    }, React.createElement(Edit3, {
      size: 12,
      className: "text-white"
    }))
  })), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("button", {
    onClick: () => onOpenNameEdit(breederName),
    className: "flex min-h-[40px] max-w-full items-center gap-1.5 active:scale-95"
  }, React.createElement("span", {
    "data-profile-name": true,
    className: "min-w-0 break-words text-left text-lg font-black leading-tight text-white max-[359px]:text-base",
    style: JA_LABEL_STYLE
  }, jaWrap(breederName)), React.createElement(Edit3, {
    size: 13,
    className: "shrink-0 text-slate-400"
  })), React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, React.createElement(Crown, {
    size: 14,
    className: "text-amber-300"
  }), React.createElement("span", {
    className: "text-base font-black text-indigo-200"
  }, "LV.", breederLevel.level)), React.createElement("div", {
    className: "mt-1.5"
  }, React.createElement("div", {
    className: "h-2 rounded-full border border-white/5 bg-black/40 overflow-hidden"
  }, React.createElement("div", {
    className: "h-full bg-gradient-to-r from-indigo-500 to-purple-400",
    style: {
      width: `${Math.min(100, breederLevel.xpIntoLevel / breederLevel.xpForNext * 100)}%`
    }
  })), React.createElement("div", {
    className: "mt-0.5 text-[10px] text-slate-400 font-mono"
  }, breederLevel.xpIntoLevel.toLocaleString(), " / ", breederLevel.xpForNext.toLocaleString(), " XP")))), React.createElement(ProfileTitleChip, null), onboarded && !onboardingPreview && friendsEnabled && React.createElement("div", {
    className: "mt-2"
  }, React.createElement("button", {
    type: "button",
    "data-profile-message": true,
    onClick: onOpenMessageEditor,
    className: "flex w-full min-h-[44px] items-center gap-2 rounded-xl border border-pink-400/30 bg-black/30 px-3 py-2 text-left active:scale-[.98]"
  }, React.createElement("span", {
    className: "text-lg",
    "aria-hidden": "true"
  }, "💬"), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("small", {
    className: "block text-[10px] font-black text-pink-300"
  }, "ひとこと"), React.createElement("b", {
    className: "block break-words text-[12px] font-black leading-snug text-white",
    style: JA_LABEL_STYLE
  }, profileMessage ? `「${profileMessage}」` : React.createElement(React.Fragment, null, "まだ", React.createElement("wbr", null), "書いていません"))), React.createElement(Edit3, {
    size: 13,
    className: "shrink-0 text-slate-400"
  })))), onboarded && !onboardingPreview && React.createElement(ProfileHighlights, {
    highScores: highScores,
    rhythmAchRows: rhythmAchRows,
    assistantBonds: assistantBonds,
    assistantChoices: assistantChoices
  })), React.createElement("div", {
    className: "min-w-0"
  }, onboarded && !onboardingPreview && friendsEnabled && (() => {
    const base = favoriteMasu ? ALL_PLAYER_MONSTERS[favoriteMasu.baseId] : null;
    const face = base ? friendsFaceIconOf(favoriteMasu.baseId) : null;
    return React.createElement("section", {
      className: "mb-3",
      "data-profile-showcase": true
    }, React.createElement("div", {
      className: "mb-1"
    }, React.createElement(ScreenSectionLabel, null, "見せる欄（フレンドにもこう見えます）")), React.createElement("div", {
      className: "grid grid-cols-2 gap-2"
    }, React.createElement("button", {
      type: "button",
      "data-profile-favorite-masu": true,
      onClick: onOpenFavoritePicker,
      className: "flex min-h-[132px] flex-col items-start gap-1 rounded-2xl border-2 border-amber-600/60 bg-indigo-950/50 p-2 text-left active:scale-[.98]"
    }, React.createElement("small", {
      className: "text-[10px] font-black text-amber-300",
      style: JA_LABEL_STYLE
    }, jaWrap('好きなモンスター')), face ? React.createElement(ProfileAvatar, {
      src: face.src,
      id: face.id,
      className: "h-14 w-14 shrink-0"
    }) : React.createElement("span", {
      className: "flex h-14 w-14 items-center justify-center text-3xl",
      "aria-hidden": "true"
    }, "💗"), React.createElement("b", {
      className: "block w-full break-words text-[13px] font-black leading-tight text-white"
    }, base ? base.name : React.createElement(React.Fragment, null, "まだ", React.createElement("wbr", null), "選んでいません")), base && React.createElement("small", {
      className: "text-[10px] font-black text-pink-300"
    }, "絆Lv.", masuBondLevelInfo(favoriteMasu).level)), typeof CardShareDeckTile === 'function' && React.createElement(CardShareDeckTile, {
      mode: "self",
      onOpen: () => {
        if (typeof onCardShareGo === 'function') onCardShareGo({
          kind: 'register'
        });
      }
    })));
  })(), onboarded && !onboardingPreview && React.createElement(ProfileDoors, {
    setPage: setPage,
    friendsEnabled: friendsEnabled,
    friendRequestCount: friendRequestCount,
    onOpenFriends: onOpenFriends,
    onOpenItems: onOpenItems,
    ownedItems: ownedItems,
    onOpenEventReplayList: onOpenEventReplayList,
    isEventReplayUnlocked: isEventReplayUnlocked,
    activeAssistant: activeAssistant
  }), React.createElement("div", {
    className: "mb-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-slate-900",
    "data-profile-stats": true
  }, React.createElement("div", {
    className: "flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center"
  }, React.createElement("span", {
    className: "flex items-center gap-1 text-[11px] font-bold text-slate-400"
  }, React.createElement(Gem, {
    size: 11
  }), "ダイヤ"), React.createElement(CompactCount, {
    value: gold,
    className: "text-[13px] font-black text-white tabular-nums"
  })), React.createElement("div", {
    className: "flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center"
  }, React.createElement("span", {
    className: "flex items-center gap-1 text-[11px] font-bold text-slate-400"
  }, React.createElement(Coins, {
    size: 11
  }), "ブリーダーP"), React.createElement(CompactCount, {
    value: breederPoints,
    className: "text-[13px] font-black text-white tabular-nums"
  })), React.createElement("div", {
    className: "flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center"
  }, React.createElement("span", {
    className: "flex items-center gap-1 text-[11px] font-bold text-slate-400"
  }, React.createElement(Timer, {
    size: 11
  }), "プレイ時間"), React.createElement("span", {
    className: "text-[13px] font-black text-white tabular-nums"
  }, formatPlaytime(Math.max(playtimeView.totalMs, Number(playtimeAllDevicesMs) || 0))))))), page === 'looks' && React.createElement("div", {
    className: `${SCREEN_PANEL_CLASS} mb-3`,
    "data-profile-looks": true
  }, React.createElement("div", {
    "data-profile-looks-stage": true,
    className: "mb-3 flex items-center justify-center rounded-xl bg-black/25",
    style: {
      height: 'clamp(120px, calc(var(--mh-vh) - 480px), 340px)'
    }
  }, React.createElement("button", {
    type: "button",
    "data-profile-looks-hero": true,
    onClick: onOpenIconPicker,
    "aria-label": "ブリーダーアイコンを変える",
    className: `block rounded-full bg-slate-800 active:translate-y-0.5 ${hasProfileFrame(profileFrameId) ? '' : 'border-2 border-indigo-400/50'}`,
    style: {
      height: 'min(220px, calc(100% - 16px))',
      aspectRatio: '1 / 1'
    }
  }, React.createElement(ProfileAvatar, {
    src: resolveIconUrl(breederIcon),
    id: breederIcon,
    frameId: profileFrameId,
    alt: "icon",
    className: "w-full h-full",
    fallback: React.createElement(User, {
      size: 44,
      className: "text-indigo-400"
    })
  }))), onSelectBreederGender && !onboardingPreview && React.createElement("div", {
    className: "mb-3",
    "data-profile-gender": true
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("small", {
    className: "w-9 shrink-0 text-[11px] font-black leading-tight text-slate-300"
  }, "性別"), React.createElement("div", {
    className: "mhg-seg flex-1",
    role: "radiogroup",
    "aria-label": "性別"
  }, [['male', '男の子'], ['female', '女の子'], ['none', '答えない']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    role: "radio",
    "aria-checked": breederGender === id,
    "aria-pressed": breederGender === id,
    "data-gender": id,
    onClick: () => onSelectBreederGender(id),
    className: "whitespace-nowrap text-[11px] font-black max-[359px]:px-1"
  }, label)))), React.createElement("p", {
    className: "mt-1 pl-11 text-[10px] font-bold leading-tight text-slate-400"
  }, "ほかの人には見せません")), (() => {
    const frameName = (profileFrameById(normalizeProfileFrameId(profileFrameId)) || {}).name || 'フレームなし';
    const tile = 'min-h-[68px] min-w-0 rounded-2xl border border-white/10 bg-slate-900 px-2.5 py-2 text-left max-[359px]:px-2';
    const art = 'flex h-11 w-11 shrink-0 items-center justify-center max-[359px]:h-8 max-[359px]:w-8';
    const body = (head, value) => React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("small", {
      className: "block text-[11px] font-black text-slate-400"
    }, head), React.createElement("b", {
      className: "block break-words text-[13px] max-[359px]:text-[11px] font-black leading-tight text-white",
      style: JA_LABEL_STYLE
    }, value));
    return React.createElement("div", {
      className: "grid grid-cols-2 gap-2",
      "data-profile-settings": true
    }, React.createElement(TapCard, {
      "data-profile-tile": "icon",
      onClick: onOpenIconPicker,
      className: tile
    }, React.createElement("span", {
      className: "flex items-center gap-2 max-[359px]:gap-1.5"
    }, React.createElement("span", {
      className: art
    }, React.createElement(ProfileAvatar, {
      src: resolveIconUrl(breederIcon),
      id: breederIcon,
      alt: "",
      fit: true,
      small: true,
      className: "h-full w-full",
      fallback: React.createElement(User, {
        size: 24,
        className: "text-indigo-400"
      })
    })), body('アイコン', React.createElement(React.Fragment, null, "選び", React.createElement("wbr", null), "なおす")))), React.createElement(TapCard, {
      "data-profile-tile": "frame",
      onClick: onOpenFramePicker,
      className: tile
    }, React.createElement("span", {
      className: "flex items-center gap-2 max-[359px]:gap-1.5"
    }, React.createElement("span", {
      className: art
    }, React.createElement(ProfileAvatar, {
      src: resolveIconUrl(breederIcon),
      id: breederIcon,
      frameId: profileFrameId,
      alt: "",
      fit: true,
      small: true,
      className: "h-full w-full",
      fallback: React.createElement(User, {
        size: 24,
        className: "text-indigo-400"
      })
    })), body('フレーム', jaWrap(frameName)))), onboarded && !onboardingPreview && onOpenDex && React.createElement(TapCard, {
      "data-profile-tile": "dex",
      onClick: onOpenDex,
      className: tile
    }, React.createElement("span", {
      className: "flex items-center gap-2"
    }, body('図鑑', React.createElement(React.Fragment, null, "アイコン・", React.createElement("wbr", null), "フレーム")))), costumeEnabled && onOpenCostumePicker && React.createElement(TapCard, {
      "data-profile-tile": "costume",
      onClick: onOpenCostumePicker,
      className: tile
    }, React.createElement("span", {
      className: "flex items-center gap-2"
    }, activeAssistant && React.createElement("span", {
      className: art
    }, React.createElement(AssistantFace, {
      who: activeAssistant,
      size: 40,
      accent: activeAssistant.accent,
      expression: "happy"
    })), body('着替え', wornCostume ? wornCostume.name : typeof assistantDefaultOutfitName === 'function' ? assistantDefaultOutfitName(selectedAssistantId) : '元の服'))));
  })()), page === 'records' && React.createElement("details", {
    "data-profile-playtime": true,
    className: "mb-3 rounded-xl border border-indigo-500/20 bg-indigo-950/30 px-3 py-2"
  }, React.createElement("summary", {
    className: "cursor-pointer text-[11px] font-black text-indigo-200"
  }, "プレイ時間の詳しい記録"), React.createElement("div", {
    className: "mt-2 flex flex-col items-center gap-1"
  }, React.createElement("div", {
    className: "flex items-center gap-2 text-[11px] font-black text-indigo-300"
  }, React.createElement("span", null, "今日 ", React.createElement("span", {
    className: "text-white font-mono"
  }, formatPlaytime(playtimeTodayMs(playtimeView)))), React.createElement("span", {
    className: "text-slate-400"
  }, "/"), React.createElement("span", null, "遊んだ日 ", React.createElement("span", {
    className: "text-white font-mono"
  }, playtimeView.days), "日")), playtimeView.longest.day && React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold"
  }, "1番長かった日 ", formatPlaytime(playtimeView.longest.ms), "（", playtimeView.longest.day, "）"), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold"
  }, playtimeView.since ? `${playtimeView.since} から数えています` : 'いま数え始めたところです'), (Number(playtimeAllDevicesMs) || 0) > playtimeView.totalMs && React.createElement("div", {
    "data-profile-playtime-devices": true,
    className: "text-[10px] text-sky-300 font-bold"
  }, "ほかの端末で遊んだぶんも合わせた合計です（この端末だけでは ", formatPlaytime(playtimeView.totalMs), "）"))), page === 'assistant' && onboarded && !onboardingPreview && (() => {
    const stage = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(assistantBondLevelNow, selectedAssistantId) : null;
    const next = typeof assistantBondNext === 'function' ? assistantBondNext(assistantBond.points) : null;
    const from = stage ? stage.need : 0;
    const width = next ? Math.max(0, Math.min(100, (assistantBond.points - from) / Math.max(1, next.need - from) * 100)) : 100;
    const accent = activeAssistant.accent || '#f472b6';
    return React.createElement("div", {
      className: "mb-4 rounded-2xl bg-slate-900/70 p-3",
      style: {
        border: `1px solid ${accent}66`
      }
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement(AssistantFace, {
      who: activeAssistant,
      size: 40,
      accent: accent,
      expression: assistantBondLevelNow >= 4 ? 'excited' : assistantBondLevelNow >= 2 ? 'happy' : 'normal'
    }), React.createElement("div", {
      className: "flex-1 min-w-0"
    }, React.createElement("div", {
      className: "text-[11px] font-black tracking-widest",
      style: {
        color: accent
      }
    }, React.createElement("span", {
      className: "inline-block"
    }, activeAssistant.name, "との"), React.createElement("span", {
      className: "inline-block"
    }, "仲良し度")), React.createElement("div", {
      className: "flex flex-wrap gap-x-2 text-[12px] font-black text-white"
    }, React.createElement("span", {
      className: "whitespace-nowrap"
    }, "Lv.", assistantBondLevelNow), stage && stage.title ? React.createElement("span", {
      className: "whitespace-nowrap"
    }, stage.title) : null)), assistantBondLevelNow >= (typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL !== 'undefined' && ASSISTANT_CALL_STYLE_UNLOCK_LEVEL || 6) || !!talkedCallname ? React.createElement("button", {
      type: "button",
      "data-profile-call-style": true,
      onClick: onOpenCallStylePicker,
      className: "min-w-0 max-w-[45%] min-h-[44px] rounded-xl px-2 text-right active:scale-95"
    }, React.createElement("div", {
      className: "text-[10px] text-slate-400 flex items-center justify-end gap-0.5"
    }, "呼び方", React.createElement(Edit3, {
      size: 12
    })), React.createElement("div", {
      className: "text-[12px] font-black leading-tight",
      style: {
        color: accent,
        ...JA_LABEL_STYLE
      }
    }, jaWrap(assistantSpeakText('{name}', breederName, assistantBondLevelNow, assistantCallStyle, selectedAssistantId)))) : React.createElement("div", {
      className: "min-w-0 max-w-[45%] px-2 text-right"
    }, React.createElement("div", {
      className: "text-[10px] text-slate-400"
    }, "呼び方"), React.createElement("div", {
      className: "text-[12px] font-black leading-tight",
      style: {
        color: accent,
        ...JA_LABEL_STYLE
      }
    }, jaWrap(assistantSpeakText('{name}', breederName, assistantBondLevelNow, assistantCallStyle, selectedAssistantId))))), React.createElement("div", {
      className: "mt-2 h-2 rounded-full border border-white/5 bg-black/40 overflow-hidden"
    }, React.createElement("i", {
      className: "block h-full rounded-full",
      style: {
        width: `${width}%`,
        backgroundColor: accent
      }
    })), React.createElement("div", {
      className: "text-[10px] text-slate-400 font-bold mt-1 text-right"
    }, next ? `次のLv.${next.level}まで あと${next.remain}` : '1番仲良し！'), React.createElement(PlateButton, {
      thin: true,
      wide: true,
      "data-assistant-bond-reward-open": true,
      onClick: () => setBondRewardListOpen(true),
      className: "mt-2"
    }, "ごほうび一覧"), bondRewardListOpen && React.createElement(AssistantBondRewardList, {
      who: activeAssistant,
      level: assistantBondLevelNow,
      breederIcon: breederIcon,
      resolveIconUrl: resolveIconUrl,
      onClose: () => setBondRewardListOpen(false)
    }), (() => {
      const nextFrame = typeof nextProfileFrameForAssistant === 'function' ? nextProfileFrameForAssistant(selectedAssistantId, assistantBondLevelNow, ownedProfileFrames) : null;
      if (!nextFrame) return null;
      const unlock = profileFrameUnlock(nextFrame);
      return React.createElement(TapCard, {
        "data-assistant-next-frame": nextFrame.id,
        onClick: onOpenFramePicker,
        className: "mt-2 w-full min-h-[56px] rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-left"
      }, React.createElement("span", {
        className: "flex items-center gap-3"
      }, React.createElement(ProfileAvatar, {
        src: resolveIconUrl(breederIcon),
        id: breederIcon,
        frameId: nextFrame.id,
        alt: nextFrame.name,
        fit: true,
        small: true,
        className: "w-11 h-11 shrink-0",
        fallback: null
      }), React.createElement("span", {
        className: "flex-1 min-w-0"
      }, React.createElement("span", {
        className: "block text-[11px] font-black text-slate-400 leading-tight"
      }, "Lv.", unlock.bondLevel, "でもらえる飾り枠"), React.createElement("span", {
        className: "block text-[13px] font-black text-white leading-tight truncate"
      }, nextFrame.name))));
    })(), assistantChoices.length > 1 && React.createElement("div", {
      className: "mt-2.5 pt-2.5 border-t border-white/10"
    }, React.createElement("div", {
      className: "mb-1.5"
    }, React.createElement(ScreenSectionLabel, null, "いっしょに遊ぶ助手")), React.createElement("div", {
      className: "grid grid-cols-2 gap-1.5"
    }, assistantChoices.map(who => {
      const active = who.id === selectedAssistantId;
      const lv = assistantBondLevelOf(normalizeAssistantBond(assistantBonds[who.id]).points);
      const t = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(lv, who.id) : null;
      return React.createElement("button", {
        key: who.id,
        type: "button",
        onClick: () => {
          if (!active) onOpenAssistantPicker();
        },
        "aria-pressed": active,
        className: `min-h-[52px] rounded-xl px-2 py-1.5 flex items-center gap-1.5 text-left active:scale-95 ${active ? '' : 'opacity-60'}`,
        style: {
          border: active ? '2px solid #fde047' : '1px solid rgba(255,255,255,.1)',
          backgroundColor: active ? `${who.accent}22` : 'rgba(15,23,42,.6)'
        }
      }, React.createElement(AssistantFace, {
        who: who,
        size: 30,
        accent: who.accent,
        expression: active ? 'happy' : 'normal'
      }), React.createElement("span", {
        className: "min-w-0 flex-1"
      }, React.createElement("b", {
        className: "block text-[12px] font-black leading-tight text-white break-words [text-wrap:balance]"
      }, who.name), React.createElement("small", {
        className: "flex flex-wrap gap-x-1 text-[10px] leading-snug text-slate-400"
      }, React.createElement("span", {
        className: "whitespace-nowrap"
      }, "Lv.", lv), t && t.title ? React.createElement("span", {
        className: "whitespace-nowrap"
      }, t.title) : null)));
    })), React.createElement("div", {
      className: "mt-1 text-[11px] font-bold text-slate-400"
    }, "仲良し度は助手ごとに貯まります"), typeof AssistantPeerMap === 'function' && assistantPeerEnabled() && React.createElement("div", {
      className: "mt-3"
    }, typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && React.createElement(PlateButton, {
      thin: true,
      wide: true,
      "data-assistant-life-open-profile": true,
      onClick: assistantLifeOpenScreen,
      className: "mb-2"
    }, "助手ライフを開く ▶"), React.createElement(AssistantPeerMap, {
      metIds: assistantChoices.map(w => w.id),
      onReplay: onReplayPeerTalk,
      peerItems: peerItems,
      onUseItem: onUsePeerItem
    }))));
  })(), page === 'records' && (() => {
    const difficultyIds = Object.keys(DIFFICULTY_SETTINGS);
    const modes = [...PUBLIC_BATTLE_MODES, EXTREME_MODE, SPECIES_CHALLENGE_MODE, ...[TACTICS_MODE, TACTICS_SPECIES_MODE, TACTICS_PRO_MODE].filter(mode => battleModePlayable(mode.id))];
    const selected = modes.find(mode => mode.id === profileBattleMode) || null;
    const progressOf = mode => typeof speciesChallengeProgressOf === 'function' ? speciesChallengeProgressOf(mode) : speciesChallengeProgress;
    const speciesSummaryOf = mode => speciesChallengeProfileSummary(progressOf(mode));
    const speciesSummary = speciesSummaryOf(BATTLE_MODE_SPECIES_CHALLENGE);
    const speciesDifficultyLabel = id => DIFFICULTY_SETTINGS[id]?.label || ALL_EXTREME_DIFFICULTIES.find(setting => setting.id === id)?.label || id;
    const tacticsHsOf = modeId => typeof tacticsRecordsOf === 'function' ? tacticsRecordsOf(modeId).hs : {};
    const scoreMapFor = mode => isTacticsMode(mode.id) ? tacticsHsOf(mode.id) : isProMode(mode.id) ? proHighScores : highScores;
    const representativeFor = mode => {
      if (isSpeciesChallengeMode(mode.id)) {
        const summary = speciesSummaryOf(mode.id);
        return summary.bestScore > 0 ? `最高スコア: ${summary.bestScore.toLocaleString()} pt` : '最高スコア: 記録なし';
      }
      if (isQuickMode(mode.id)) {
        const wave = highestModeWave(quickHighestWaves, difficultyIds);
        return wave > 0 ? `最高到達 WAVE ${wave}` : '未記録';
      }
      const scores = mode.id === EXTREME_MODE.id ? extremeBestScores : scoreMapFor(mode);
      const ids = mode.id === EXTREME_MODE.id ? PUBLIC_EXTREME_DIFFICULTIES.map(item => item.id) : isTacticsMode(mode.id) ? TACTICS_DIFFICULTY_IDS : difficultyIds;
      const best = highestModeScore(scores, ids);
      return best > 0 ? `最高スコア ${best.toLocaleString()} pt` : '未記録';
    };
    return React.createElement(React.Fragment, null, React.createElement("section", {
      className: "mb-4",
      "data-profile-battle-records": true
    }, React.createElement(ScreenSectionLabel, null, "バトル記録"), !selected ? React.createElement("div", {
      className: "flex flex-col gap-1.5"
    }, modes.map(mode => {
      const species = isSpeciesChallengeMode(mode.id);
      return React.createElement(TapCard, {
        key: mode.id,
        "data-profile-mode": mode.id,
        onClick: () => species ? onOpenSpeciesRecords(mode.id) : onSelectBattleMode(mode.id),
        className: "w-full min-h-[52px] rounded-2xl border border-white/10 bg-slate-900 px-3 py-2 text-left"
      }, React.createElement("span", {
        className: "flex items-center gap-2"
      }, React.createElement("i", {
        "aria-hidden": "true",
        className: "block w-1 self-stretch shrink-0 rounded-full",
        style: {
          backgroundColor: mode.color
        }
      }), React.createElement("span", {
        className: "min-w-0 flex-1"
      }, React.createElement("b", {
        className: "block whitespace-nowrap text-[13px] font-black text-white"
      }, mode.label), React.createElement("small", {
        className: "block text-[11px] font-black",
        style: {
          color: mode.color
        }
      }, representativeFor(mode)), species && React.createElement(React.Fragment, null, React.createElement("small", {
        className: "block truncate text-[11px] font-black text-slate-300"
      }, "最高記録: ", speciesSummary.bestScore > 0 ? `${speciesChallengeSpeciesName(speciesSummary.bestSpeciesId)} / ${speciesDifficultyLabel(speciesSummary.bestDifficultyId)}` : '記録なし'), React.createElement("small", {
        className: "block text-[11px] font-black text-slate-300"
      }, "クリア: ", speciesSummary.clearedCount, " / ", speciesSummary.totalCount)))));
    })) : React.createElement("div", {
      className: SCREEN_PANEL_CLASS,
      style: {
        borderColor: `${selected.color}66`
      }
    }, React.createElement("button", {
      type: "button",
      onClick: () => onSelectBattleMode(null),
      className: `${SCREEN_PANEL_FLAT_CLASS} mb-3 flex min-h-[44px] w-full items-center gap-2 text-left active:scale-[.98]`
    }, React.createElement(ArrowLeft, {
      size: 16,
      className: "shrink-0 text-slate-400"
    }), React.createElement("span", {
      className: "text-lg",
      "aria-hidden": "true"
    }, selected.emoji), React.createElement("span", {
      className: "font-black text-[13px]"
    }, selected.label, "の記録")), React.createElement("div", {
      className: "flex flex-col gap-2"
    }, selected.id === EXTREME_MODE.id ? (() => {
      const row = setting => {
        const score = extremeBestScores[setting.id] || 0;
        const clears = extremeClearCounts[setting.id] || 0;
        const played = score > 0 || clears > 0;
        return React.createElement("div", {
          key: setting.id,
          className: "rounded-xl border border-white/10 bg-black/30 p-3"
        }, React.createElement("b", {
          className: "block text-[13px] text-fuchsia-200"
        }, setting.label), played ? React.createElement("div", {
          className: "mt-2 grid grid-cols-2 gap-2 text-center"
        }, React.createElement("div", null, React.createElement("small", {
          className: "block text-[10px] text-slate-400"
        }, "最高スコア"), React.createElement("strong", {
          className: "text-[12px] text-amber-300"
        }, score.toLocaleString(), " pt")), React.createElement("div", null, React.createElement("small", {
          className: "block text-[10px] text-slate-400"
        }, "クリア回数"), React.createElement("strong", {
          className: "text-[12px] text-emerald-300"
        }, clears, "回"))) : React.createElement("div", {
          className: "mt-2 text-center text-[11px] font-black text-slate-400"
        }, "未記録"));
      };
      return React.createElement(React.Fragment, null, PUBLIC_EXTREME_TAB_DIFFICULTIES.map(row), PUBLIC_UNDERWORLD_DIFFICULTIES.length > 0 && React.createElement("p", {
        "data-profile-underworld": true,
        className: "mt-1 text-[11px] font-black text-cyan-200"
      }, "🛡 冥界チャレンジ"), PUBLIC_UNDERWORLD_DIFFICULTIES.map(row));
    })() : (isTacticsMode(selected.id) ? TACTICS_DIFFICULTY_IDS.map(id => [id, DIFFICULTY_SETTINGS[id] || EXTREME_DIFFICULTIES.find(setting => setting.id === id) || EXTREME_SETTING]) : Object.entries(DIFFICULTY_SETTINGS)).map(([key, setting]) => {
      const record = modeRecordFor(selected.id, key);
      const quick = isQuickMode(selected.id);
      const challenge = selected.id === BATTLE_MODE_CHALLENGE;
      const attempts = challenge ? attemptCounts[key] || 0 : 0;
      const played = record.score > 0 || record.wave > 0 || record.clears > 0 || attempts > 0;
      return React.createElement("div", {
        key: key,
        className: "rounded-xl border border-white/10 bg-black/30 p-3"
      }, React.createElement("div", {
        className: "px-2 py-1 rounded-xl text-[11px] font-black text-center",
        style: difficultyStyle(setting, true)
      }, setting.label), played ? React.createElement("div", {
        className: `mt-2 grid gap-2 text-center ${quick ? 'grid-cols-2' : challenge ? 'grid-cols-2' : 'grid-cols-3'}`
      }, challenge && React.createElement("div", null, React.createElement("small", {
        className: "block text-[10px] text-slate-400"
      }, "挑戦回数"), React.createElement("strong", {
        className: "text-[12px] text-white"
      }, attempts, "回")), !quick && React.createElement("div", null, React.createElement("small", {
        className: "block text-[10px] text-slate-400"
      }, "最高スコア"), React.createElement("strong", {
        className: "text-[12px] text-amber-300"
      }, record.score.toLocaleString(), " pt")), React.createElement("div", null, React.createElement("small", {
        className: "block text-[10px] text-slate-400"
      }, "最高到達WAVE"), React.createElement("strong", {
        className: "text-[12px] text-indigo-200"
      }, "WAVE ", record.wave)), React.createElement("div", null, React.createElement("small", {
        className: "block text-[10px] text-slate-400"
      }, "クリア回数"), React.createElement("strong", {
        className: "text-[12px] text-emerald-300"
      }, record.clears, "回"))) : React.createElement("div", {
        className: "mt-2 text-center text-[11px] font-black text-slate-400"
      }, "未記録"));
    })))));
  })(), page === 'records' && onboarded && !onboardingPreview && rhythmAchRows.some(r => r.clear > 0) && React.createElement(RhythmAchievementPanel, {
    rows: rhythmAchRows,
    who: "self"
  }), page === 'records' && onboarded && !onboardingPreview && React.createElement(CardBattleStatsSelf, null), page === 'records' && onboarded && !onboardingPreview && typeof CardTourHistoryButton === 'function' && typeof onCardShareGo === 'function' && React.createElement(CardTourHistoryButton, {
    onOpen: (tourId, tab) => onCardShareGo({
      kind: 'tour',
      tourId,
      tab
    })
  }), page === 'records' && onboarded && !onboardingPreview && Number(rhythmHistoryCount) > 0 && React.createElement(TapCard, {
    "data-profile-rhythm-history": true,
    onClick: onOpenRhythmHistory,
    className: "mb-4 w-full min-h-[64px] rounded-2xl border border-white/10 bg-slate-900 px-3 py-2 text-left"
  }, React.createElement("span", {
    className: "flex items-center gap-2"
  }, React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-white"
  }, "モンヒロビート これまでの記録"), React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('終わった週間ランキングとイベントの順位'))), React.createElement("b", {
    className: "shrink-0 text-[16px] font-black tabular-nums text-amber-200"
  }, rhythmHistoryCount, React.createElement("small", {
    className: "ml-0.5 text-[11px] text-slate-400"
  }, "件")))), page === 'records' && onboarded && !onboardingPreview && typeof RhythmAssistSessionProfileBadges === 'function' && React.createElement(RhythmAssistSessionProfileBadges, null)));
}
const DEX_IDLE_MOTION_KEY = 'mh_dex_idle_motion_v1';
const useDexIdleMotion = () => {
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    let alive = true;
    storeGet(DEX_IDLE_MOTION_KEY, true).then(v => {
      if (alive) setMotion(v !== false);
    });
    return () => {
      alive = false;
    };
  }, []);
  const toggle = () => setMotion(prev => {
    const next = !prev;
    storeSet(DEX_IDLE_MOTION_KEY, next);
    return next;
  });
  return [motion, toggle];
};
const dexMasuListOf = (masuMons, monId) => {
  if (!Array.isArray(masuMons) || !monId) return [];
  const list = masuMons.filter(masu => masu && masu.baseId === monId);
  const colored = masu => {
    const c = getMasuColors(masu);
    return Array.isArray(c) && c.some(x => typeof x === 'string' && x);
  };
  return [...list.filter(colored), ...list.filter(masu => !colored(masu))];
};
const dexHasColors = colors => Array.isArray(colors) && colors.some(c => typeof c === 'string' && c);
const dexSelectedColors = (masuMons, monId, colorKey) => {
  if (!colorKey || typeof colorKey !== 'object') return null;
  if (Array.isArray(colorKey.colors)) return dexHasColors(colorKey.colors) ? colorKey.colors : null;
  if (colorKey.masuId == null) return null;
  const masu = dexMasuListOf(masuMons, monId).find(m => String(m.id) === String(colorKey.masuId));
  const colors = masu ? getMasuColors(masu) : null;
  return dexHasColors(colors) ? colors : null;
};
const dexColorLabel = (masuMons, monId, colorKey) => {
  if (!dexSelectedColors(masuMons, monId, colorKey)) return '元の色';
  if (Array.isArray(colorKey.colors)) return '染めてみた色';
  const masu = dexMasuListOf(masuMons, monId).find(m => String(m.id) === String(colorKey.masuId));
  return masu?.name || 'マスモン';
};
const DexColorSwatches = ({
  colors
}) => dexHasColors(colors) ? React.createElement("span", {
  className: "flex -space-x-1 shrink-0",
  "aria-hidden": "true"
}, colors.filter(Boolean).slice(0, 5).map((c, i) => React.createElement("span", {
  key: i,
  className: "w-3.5 h-3.5 rounded-full border border-black/40",
  style: {
    background: getColorSwatchHex(c)
  }
}))) : React.createElement("span", {
  className: "w-3.5 h-3.5 rounded-full border border-white/40 bg-gradient-to-br from-white/70 to-slate-500 shrink-0",
  "aria-hidden": "true"
});
const DexSideLabel = ({
  text
}) => {
  const i = String(text).indexOf(' ');
  const icon = i > 0 ? text.slice(0, i) : '';
  const label = i > 0 ? text.slice(i + 1) : text;
  return React.createElement(React.Fragment, null, icon && React.createElement("span", {
    className: "text-[12px] leading-none",
    "aria-hidden": "true"
  }, icon), React.createElement("span", {
    className: "text-[10px] leading-tight whitespace-nowrap"
  }, label));
};
const DexColorPickButton = ({
  masuMons,
  mon,
  value,
  onOpen
}) => React.createElement("button", {
  type: "button",
  "data-dex-color-open": true,
  "aria-label": `色の見本: ${dexColorLabel(masuMons, mon.id, value)}(押すとマスモンを選べます)`,
  onClick: () => {
    Audio_.se.tap();
    onOpen();
  },
  className: `w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-black active:scale-95 ${dexSelectedColors(masuMons, mon.id, value) ? 'border-amber-300 bg-amber-700 text-white' : 'border-white/15 bg-slate-900 text-amber-100/90'}`
}, React.createElement("span", {
  className: "flex items-center gap-1 text-[10px] text-amber-200/90"
}, React.createElement(DexColorSwatches, {
  colors: dexSelectedColors(masuMons, mon.id, value)
}), "色 ▾"), React.createElement("span", {
  className: "block w-full truncate text-[10px] leading-tight"
}, dexColorLabel(masuMons, mon.id, value)));
const DexMasuColorSheet = ({
  masuMons,
  mon,
  value,
  onSelect,
  onClose
}) => {
  const list = dexMasuListOf(masuMons, mon.id);
  const current = dexSelectedColors(masuMons, mon.id, value) ? value : null;
  const row = (key, on, disabled, icon, title, sub, onClick) => React.createElement("button", {
    key: key,
    type: "button",
    "data-dex-color-choice": key,
    "aria-pressed": on,
    disabled: disabled,
    onClick: onClick,
    className: `w-full min-h-[56px] px-3 py-2 rounded-2xl border flex items-center gap-3 text-left active:scale-[.98] ${on ? 'border-amber-300 bg-amber-700/70' : 'border-white/10 bg-slate-900'} ${disabled ? 'opacity-45' : ''}`
  }, React.createElement("span", {
    className: "w-11 h-11 rounded-full overflow-hidden border border-white/20 bg-black/40 shrink-0 flex items-center justify-center"
  }, icon), React.createElement("span", {
    className: "flex-1 min-w-0"
  }, React.createElement("span", {
    className: "block text-[13px] font-black text-white truncate"
  }, title), React.createElement("span", {
    className: "mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-slate-300 min-w-0"
  }, sub)), on && React.createElement("span", {
    className: "shrink-0 text-amber-200 text-[11px] font-black"
  }, "表示中"));
  const face = (colors, alt) => React.createElement(DyedMonsterImage, {
    baseId: mon.id,
    src: mon.iconUrl || mon.imgUrl,
    alt: alt,
    masuColors: dexHasColors(colors) ? colors : [],
    draggable: false,
    className: "w-full h-full object-cover"
  });
  const pick = key => {
    Audio_.se.tap();
    onSelect(key);
    onClose();
  };
  return React.createElement("div", {
    "data-dex-color-sheet": true,
    className: "fixed inset-0 flex items-end justify-center",
    style: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.8)',
      zIndex: 31400
    },
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "色の見本にするマスモンを選ぶ",
    onClick: onClose
  }, React.createElement("div", {
    className: "w-full max-w-md max-h-[75dvh] flex flex-col rounded-t-3xl border-2 border-b-0 border-amber-500/70 bg-slate-950 p-4 gap-3",
    style: {
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center justify-between shrink-0"
  }, React.createElement("h3", {
    className: "text-sm font-black text-amber-100"
  }, "色の見本にするマスモン")), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll space-y-1.5"
  }, row('base', !current, false, face(null, mon.name), '元の色', React.createElement("span", null, "もとのイラストの色"), () => pick(null)), Array.isArray(value?.colors) && dexHasColors(value.colors) && row('try', true, false, face(value.colors, '染めてみた色'), '染めてみた色', React.createElement(React.Fragment, null, React.createElement(DexColorSwatches, {
    colors: value.colors
  }), React.createElement("span", null, "「染めてみる」で決めた色")), () => pick(value)), list.map(masu => {
    const colors = getMasuColors(masu);
    const has = dexHasColors(colors);
    const on = !!current && current.masuId != null && String(current.masuId) === String(masu.id);
    return row(`masu-${masu.id}`, on, !has, face(colors, masu.name || mon.name), masu.name || mon.name, has ? React.createElement(React.Fragment, null, React.createElement(DexColorSwatches, {
      colors: colors
    }), React.createElement("span", {
      className: "truncate"
    }, "このマスモンの色")) : React.createElement("span", null, "まだ色を付けていません"), () => pick({
      masuId: masu.id
    }));
  }), list.length === 0 && React.createElement("p", {
    className: "text-center text-[11px] font-bold text-slate-400 py-3"
  }, "この種のマスモンはまだいません。「染めてみる」で好きな色を試せます。")), React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "shrink-0 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
  }, "閉じる")));
};
const DexTryDyeSheet = ({
  mon,
  draft,
  onChange,
  onCustom,
  onApply,
  onReset,
  onClose
}) => React.createElement("div", {
  "data-dex-try-dye": true,
  className: "fixed inset-0 flex items-center justify-center p-4",
  style: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.9)',
    zIndex: 31500,
    paddingTop: 'calc(1rem + env(safe-area-inset-top))',
    paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
  },
  role: "dialog",
  "aria-modal": "true",
  "aria-label": `${mon.name}を染めてみる`
}, React.createElement("div", {
  className: "bg-slate-900 border-2 border-fuchsia-500 rounded-3xl p-4 w-full max-w-sm [@media(orientation:landscape)_and_(max-height:500px)]:max-w-3xl [@media(orientation:landscape)_and_(max-height:500px)]:p-3 flex flex-col gap-2.5 shadow-2xl max-h-full overflow-hidden"
}, React.createElement("div", {
  className: "flex items-center justify-between shrink-0"
}, React.createElement("h3", {
  className: "text-sm font-black text-white"
}, "🎨 ", mon.name, "を染めてみる")), React.createElement("div", {
  "data-dex-try-dye-body": true,
  className: "flex-1 min-h-0 flex flex-col gap-2.5 [@media(orientation:landscape)_and_(max-height:500px)]:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:gap-3"
}, React.createElement("div", {
  className: "shrink-0 flex flex-col gap-2.5 [@media(orientation:landscape)_and_(max-height:500px)]:w-[40%] [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0"
}, React.createElement("div", {
  className: "h-36 shrink-0 flex items-center justify-center rounded-2xl bg-black/30 border border-white/5 [@media(orientation:landscape)_and_(max-height:500px)]:h-auto [@media(orientation:landscape)_and_(max-height:500px)]:flex-1 [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0"
}, React.createElement(DyedMonsterImage, {
  baseId: mon.id,
  src: mon.imgUrl || mon.iconUrl,
  alt: mon.name,
  masuColors: draft,
  draggable: false,
  className: "h-full aspect-square max-w-full object-contain"
})), React.createElement("div", {
  className: "text-[10px] text-fuchsia-200 font-bold text-center shrink-0"
}, "見るだけの機能です。マスモンの色は変わらず、アイテムも使いません。"), dyeRegionCount(mon.id) === 1 && React.createElement("div", {
  className: "text-[9px] text-slate-400 font-bold text-center shrink-0"
}, "このモンスターは全身をまとめて染めます")), React.createElement("div", {
  className: "flex-1 min-h-0 min-w-0 flex flex-col gap-2.5"
}, React.createElement("div", {
  className: "flex-1 min-h-0 overflow-y-auto mh-scroll"
}, React.createElement(DyeRegionColorControls, {
  baseId: mon.id,
  colors: draft,
  onChange: onChange,
  onCustom: onCustom
})), React.createElement("div", {
  className: "flex gap-2 shrink-0"
}, React.createElement("button", {
  type: "button",
  onClick: onReset,
  className: "flex-1 min-h-[44px] bg-slate-800 text-slate-300 rounded-xl font-black text-xs"
}, "元の色に戻す"), React.createElement("button", {
  type: "button",
  "data-dex-try-apply": true,
  onClick: onApply,
  className: "flex-1 min-h-[44px] rounded-xl font-black text-xs bg-fuchsia-600 text-white active:scale-95"
}, "この色で見る")))), React.createElement("button", {
  type: "button",
  onClick: onClose,
  className: "shrink-0 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
}, "閉じる")));
function MonsterAttackPreviewScreen({
  dexMonsterId,
  dexAttackPreview,
  unlockedMonsterIds,
  masuMons,
  dexColorKey,
  getAtkSkillLevels,
  getUniqueSkillLevels,
  onMissing,
  onBackToDetail,
  onStopPreview,
  onPlayPreview
}) {
  const [idleMotion] = useDexIdleMotion();
  const monsters = dexMonsterList();
  const mon = monsters.find(m => m.id === dexMonsterId) || null;
  if (!mon || !unlockedMonsterIds.includes(mon.id)) {
    onMissing();
    return null;
  }
  const atkMotion = mon.atkMotion || 'default';
  const playing = dexAttackPreview?.monsterId === mon.id ? dexAttackPreview : null;
  const previewAnim = playing ? playing.anim : null;
  const playingKind = playing ? playing.kind : null;
  const backToDetail = () => {
    onStopPreview();
    onBackToDetail();
  };
  const playAttackPreview = async (kind, skillName = null) => {
    if (playingKind) return;
    await onPlayPreview(mon, kind, atkMotion, skillName);
  };
  const skillMotionLists = skillMotionListsOf(mon);
  const kindButton = (kind, label) => React.createElement("button", {
    key: kind,
    type: "button",
    "data-attack-preview-play": kind,
    onClick: () => {
      Audio_.se.tap();
      playAttackPreview(kind);
    },
    disabled: !!playingKind,
    className: `flex-1 min-w-0 min-h-[52px] rounded-xl border px-2 text-[12px] font-black active:scale-95 disabled:opacity-40 ${playingKind === kind ? 'border-cyan-200 bg-cyan-700 text-white' : 'border-cyan-400/60 bg-slate-900 text-cyan-100'}`
  }, playingKind === kind ? '再生中…' : label);
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: `${mon.name}の攻撃アクション`,
    accent: "text-amber-100",
    note: "Attack Action",
    onBack: backToDetail,
    backLabel: "図鑑の詳細へ戻る"
  }), React.createElement("div", {
    "data-attack-preview-stage": true,
    className: "relative flex-1 min-h-0 overflow-hidden rounded-2xl border border-cyan-500/60 bg-gradient-to-b from-slate-900 to-slate-950"
  }, React.createElement("div", {
    "data-attack-preview-art": true,
    className: "absolute left-1/2",
    style: {
      bottom: '11%',
      width: 'clamp(132px, 44vw, 184px)',
      height: 'clamp(132px, 44vw, 184px)',
      transform: 'translateX(-50%) scale(1.15)',
      transformOrigin: 'bottom center'
    }
  }, React.createElement(BattleAttackMotionPreview, {
    image: mon.imgUrl ? withMonsterIdleArt(mon.id, dexMonsterArtImage(mon, mon.name, false, dexSelectedColors(masuMons, mon.id, dexColorKey)), {
      enabled: idleMotion && monsterIdleAllowedDuring(previewAnim),
      fill: true,
      own: true
    }) : React.createElement(DexMonsterArt, {
      mon: mon,
      alt: mon.name
    }),
    anim: previewAnim,
    baseId: mon.id
  })), playingKind === 'unique' && previewAnim && React.createElement(SpecialMoveFx, {
    compact: true,
    slotSkill: {
      slotIndex: -1,
      name: playing.skillName || mon.unique?.names?.[0] || '必殺技',
      type: 'unique',
      sig: !playing.skillName
    },
    attackAnim: previewAnim,
    mon: mon,
    ownerId: mon.id
  }), React.createElement("span", {
    className: "absolute bottom-2 left-0 right-0 text-center text-[10px] font-bold text-slate-400"
  }, "バトルと同じ演出です（ダメージや性能は変わりません）")), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, React.createElement("div", {
    className: "w-full max-w-md mx-auto flex gap-2"
  }, kindButton('normal', '通常攻撃'), kindButton('unique', '固有技')), React.createElement(SkillMotionPicker, {
    lists: skillMotionLists,
    playingName: playing?.skillName || null,
    disabled: !!playingKind,
    onPlay: (kind, name) => playAttackPreview(kind, name)
  })));
}
function MonsterTypeBadge({
  monId,
  size = 'sm',
  compact = false
}) {
  if (!monsterTypeProtoOn()) return null;
  const t = monsterTypeOf(monId);
  const chip = (key, isSub) => {
    const d = MONSTER_TYPES[key];
    const iconOnly = isSub && compact;
    return React.createElement("span", {
      key: `${isSub ? 'sub' : 'main'}-${key}`,
      "data-monster-type": key,
      "data-monster-type-sub": isSub ? 'true' : undefined,
      title: `${isSub ? 'サブ' : 'メイン'}タイプ：${d.label}(${d.note})`,
      className: `inline-flex items-center gap-0.5 rounded-full border ${compact ? 'px-1' : 'px-1.5'} py-px font-black leading-none whitespace-nowrap ${size === 'md' ? 'text-[11px]' : 'text-[10px]'} ${isSub ? 'border-white/15 bg-white/5 text-slate-300' : 'border-amber-300/50 bg-amber-500/15 text-amber-100'}`
    }, React.createElement("span", {
      "aria-hidden": "true"
    }, cardIconNode(d.icon, 10)), iconOnly ? React.createElement("span", {
      className: "sr-only"
    }, d.label) : d.label);
  };
  return React.createElement("span", {
    "data-monster-type-badge": monId,
    className: `inline-flex max-w-full flex-wrap items-center justify-center ${compact ? 'gap-0.5' : 'gap-1'}`
  }, chip(t.main, false), t.sub && chip(t.sub, true));
}
const DEX_STATUS_STYLE = {
  owned: 'border-amber-300/60 bg-amber-500/15 text-amber-100',
  locked: 'border-sky-300/50 bg-sky-500/15 text-sky-100',
  draft: 'border-fuchsia-300/50 bg-fuchsia-500/15 text-fuchsia-100'
};
const DexStatusTag = ({
  status,
  size = 'sm',
  announced = false
}) => {
  const found = DEX_ENTRY_STATUSES.find(s => s.id === status) || DEX_ENTRY_STATUSES[0];
  const def = announced && found.id === 'draft' ? {
    ...found,
    label: '近日実装'
  } : found;
  return React.createElement("span", {
    "data-dex-status-tag": def.id,
    className: `inline-flex items-center rounded-full border px-1.5 py-px font-black leading-none whitespace-nowrap ${size === 'md' ? 'text-[11px]' : 'text-[10px]'} ${DEX_STATUS_STYLE[def.id]}`
  }, def.label);
};
const dexListScrollMemo = {
  filter: null,
  top: 0
};
function MonsterDexScreen({
  dexLineageFilter,
  unlockedMonsterIds,
  onSelectLineage,
  onOpenDetail,
  onBackToManagement
}) {
  const monsters = dexMonsterList();
  const unlockedCount = monsters.filter(mon => unlockedMonsterIds.includes(mon.id)).length;
  const entries = dexScreenEntries(unlockedMonsterIds);
  const filters = dexScreenMainLineages();
  const shown = dexLineageFilter === 'all' ? entries : entries.filter(mon => dexEntryLineageOf(mon).main.id === dexLineageFilter);
  const sections = DEX_ENTRY_STATUSES.map(s => ({
    ...s,
    list: shown.filter(mon => dexEntryStatusOf(mon, unlockedMonsterIds) === s.id)
  })).filter(s => s.list.length > 0);
  const chipClass = on => `shrink-0 snap-start min-h-[44px] px-3 rounded-xl border text-[11px] font-black whitespace-nowrap active:scale-95 ${on ? 'bg-amber-600 border-amber-300 text-white' : 'bg-slate-900 border-white/10 text-amber-200/80'}`;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "モンスター図鑑",
    accent: "text-amber-300",
    onBack: () => {
      dexListScrollMemo.top = 0;
      onBackToManagement();
    },
    backLabel: "M/B管理"
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "monsterDex",
    compact: true
  })), React.createElement(MbBand, {
    plate: React.createElement(React.Fragment, null, React.createElement("span", {
      "data-dex-count": true
    }, "図鑑登録数 ", React.createElement("b", {
      className: "tabular-nums"
    }, unlockedCount), " / ", entries.length), React.createElement("span", {
      "data-dex-count-breakdown": true,
      className: "text-[11px]"
    }, DEX_ENTRY_STATUSES.map(st => {
      const n = entries.filter(mon => dexEntryStatusOf(mon, unlockedMonsterIds) === st.id).length;
      return n > 0 ? `${st.label} ${n}` : null;
    }).filter(Boolean).join('・')))
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2 flex gap-1.5 overflow-x-auto snap-x snap-mandatory pb-1",
    role: "group",
    "aria-label": "主血統で絞り込む",
    "data-dex-lineage-chips": true,
    style: {
      WebkitMaskImage: 'linear-gradient(to right,#000 82%,transparent)',
      maskImage: 'linear-gradient(to right,#000 82%,transparent)'
    }
  }, React.createElement("button", {
    type: "button",
    "aria-pressed": dexLineageFilter === 'all',
    onClick: () => onSelectLineage('all'),
    className: chipClass(dexLineageFilter === 'all')
  }, "全て"), filters.map(lineage => React.createElement("button", {
    key: lineage.id,
    type: "button",
    "aria-pressed": dexLineageFilter === lineage.id,
    onClick: () => onSelectLineage(lineage.id),
    className: chipClass(dexLineageFilter === lineage.id)
  }, lineage.name)), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0",
    ref: el => {
      if (!el || !el.parentElement || !el.previousElementSibling) return;
      el.style.width = `${Math.max(0, el.parentElement.clientWidth - el.previousElementSibling.offsetWidth - 6)}px`;
    }
  })), React.createElement("div", {
    "data-dex-list": true,
    className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto`,
    ref: el => {
      if (!el || el.dataset.dexScrollRestored) return;
      el.dataset.dexScrollRestored = '1';
      if (dexListScrollMemo.filter === dexLineageFilter && dexListScrollMemo.top > 0) el.scrollTop = dexListScrollMemo.top;
    }
  }, sections.map(section => React.createElement("section", {
    key: section.id,
    "data-dex-section": section.id,
    className: "pb-3"
  }, React.createElement("div", {
    className: "flex items-center gap-2 mb-1.5"
  }, React.createElement(DexStatusTag, {
    status: section.id,
    size: "md"
  }), React.createElement("span", {
    "data-dex-section-count": true,
    className: "text-[11px] font-mono font-black text-amber-100 tabular-nums"
  }, section.list.length, React.createElement("span", {
    className: "text-slate-400 text-[10px]"
  }, "体")), React.createElement("span", {
    className: "flex-1 h-px bg-amber-500/25",
    "aria-hidden": "true"
  })), React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, section.list.map(mon => {
    const unlocked = section.id === 'owned';
    const iconSrc = mon.iconUrl || mon.imgUrl || '';
    const category = unlocked ? monsterCategoryOf(mon.id) : null;
    return React.createElement("button", {
      key: mon.id,
      type: "button",
      "data-dex-entry": true,
      "data-dex-entry-status": section.id,
      "aria-label": `${mon.name}の図鑑を見る`,
      onClick: e => {
        const list = e.currentTarget.closest('[data-dex-list]');
        dexListScrollMemo.filter = dexLineageFilter;
        dexListScrollMemo.top = list ? list.scrollTop : 0;
        onOpenDetail(mon.id);
      },
      className: `${MB_CARD_CLASS} is-tap min-h-[124px] ${section.id === 'owned' ? '' : 'opacity-80'}`
    }, React.createElement(DexMonsterIcon, {
      src: iconSrc
    }), React.createElement("div", {
      className: "text-[11px] font-black truncate w-full text-center leading-tight text-amber-100"
    }, mon.name), unlocked ? React.createElement("div", {
      className: "text-[10px] font-black text-amber-400/80 leading-tight"
    }, monsterCategoryName(category)) : React.createElement(DexStatusTag, {
      status: section.id,
      announced: dexDraftAnnounced(mon)
    }), unlocked && React.createElement(MonsterTypeBadge, {
      monId: mon.id,
      compact: true
    }));
  })))), shown.length === 0 && React.createElement(ScreenEmpty, {
    emoji: "📖",
    lines: ['この血統のモンスターはまだいません。']
  })));
}
function MonsterDexDetailScreen({
  dexMonsterId,
  dexTab,
  unlockedMonsterIds,
  masuMons,
  dexColorKey,
  onSelectColor,
  tryDyeDraft,
  onOpenTryDye,
  onTryDyeChange,
  onTryDyeCustom,
  onTryDyeReset,
  onCloseTryDye,
  getAtkSkillLevels,
  getUniqueSkillLevels,
  swipeRef,
  onMissing,
  onBackToList,
  onOpenAttackPreview,
  onSelectMonster,
  onSelectTab,
  onStopPreview
}) {
  const [idleMotion, toggleIdleMotion] = useDexIdleMotion();
  const monsters = dexScreenEntries(unlockedMonsterIds);
  const [colorSheetOpen, setColorSheetOpen] = useState(false);
  const index = monsters.findIndex(m => m.id === dexMonsterId);
  const mon = index >= 0 ? monsters[index] : null;
  if (!mon) {
    onMissing();
    return null;
  }
  const status = dexEntryStatusOf(mon, unlockedMonsterIds);
  const unlocked = status === 'owned';
  const {
    main,
    sub
  } = dexEntryLineageOf(mon);
  const category = dexEntryCategoryOf(mon);
  const categoryClass = category === 'rare' ? 'bg-amber-600 text-white' : category === 'pure' ? 'bg-emerald-700 text-white' : 'bg-indigo-700 text-white';
  const stopDexAttackPreview = onStopPreview;
  const go = delta => {
    stopDexAttackPreview();
    const next = monsters[(index + delta + monsters.length) % monsters.length];
    if (!next) return;
    onSelectMonster(next.id);
    Audio_.se.tap();
  };
  const lineageChip = lineage => React.createElement(DexLineageChip, {
    lineage: lineage,
    iconUrl: lineageIconUrl(lineage),
    faceMon: lineage && lineage.monId && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[lineage.monId] || null
  });
  const tabs = [['basic', '基本'], ['stats', '能力'], ['skills', '技']];
  const tab = tabs.some(([id]) => id === dexTab) ? dexTab : 'basic';
  const row = (label, value, {
    block = false
  } = {}) => block ? React.createElement("div", {
    className: "border-b border-amber-500/15 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "block text-[10px] font-black text-amber-300/90"
  }, label), React.createElement("span", {
    className: "mt-1 block text-[11px] font-bold leading-relaxed text-white break-words"
  }, value)) : React.createElement("div", {
    className: "flex items-start justify-between gap-3 border-b border-amber-500/15 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "text-[10px] font-black text-amber-300/90 shrink-0"
  }, label), React.createElement("span", {
    className: "text-[11px] font-bold text-white min-w-0 break-words"
  }, value));
  const skillPills = (list, accent) => React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, list.map(skill => React.createElement("div", {
    key: skill.lvl,
    className: `min-w-0 rounded-xl border px-2 py-1.5 ${accent}`
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-1.5 min-w-0"
  }, React.createElement("span", {
    className: "text-[11px] font-black text-white truncate min-w-0"
  }, skill.name), React.createElement("span", {
    className: "text-[10px] font-mono font-black text-amber-300 shrink-0"
  }, "Lv.", skill.lvl)), React.createElement("div", {
    className: "flex items-center gap-2 mt-0.5 text-[10px] font-mono font-black text-slate-400"
  }, React.createElement("span", {
    className: "text-red-300"
  }, "威力", skill.power), React.createElement("span", {
    className: "text-amber-300"
  }, "消費ガッツ", skill.guts), React.createElement("span", {
    className: "text-yellow-300"
  }, "会心", skill.crit, "%")))));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "モンスター図鑑",
    accent: "text-amber-300",
    onBack: () => {
      stopDexAttackPreview();
      onBackToList();
    },
    backLabel: "図鑑一覧へ戻る",
    right: React.createElement("span", {
      className: "text-[11px] font-mono font-black text-amber-200/80 tabular-nums"
    }, index + 1, " / ", monsters.length)
  }), React.createElement("div", {
    "data-dex-body": true,
    className: "flex-1 min-h-0 flex flex-col [@media(orientation:landscape)_and_(max-height:500px)]:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:items-center [@media(orientation:landscape)_and_(max-height:500px)]:gap-2"
  }, React.createElement("div", {
    "data-dex-stage": true,
    className: "shrink-0 w-full max-w-md mx-auto flex items-center gap-1 px-1.5 py-1.5 h-[clamp(176px,26dvh,226px)] [@media(orientation:landscape)_and_(max-height:500px)]:w-[46%] [@media(orientation:landscape)_and_(max-height:500px)]:h-[clamp(176px,70dvh,240px)]",
    onTouchStart: e => {
      swipeRef.current = e.touches && e.touches[0] ? e.touches[0].clientX : null;
    },
    onTouchEnd: e => {
      const from = swipeRef.current;
      swipeRef.current = null;
      if (from == null) return;
      const to = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : from;
      const dx = to - from;
      if (Math.abs(dx) >= 48) go(dx < 0 ? 1 : -1);
    }
  }, React.createElement("div", {
    "data-dex-side": "left",
    className: "flex-1 min-w-0 self-stretch flex flex-col items-center justify-between py-1"
  }, mon.imgUrl && monsterIdleRigOf(mon.id) ? React.createElement("button", {
    type: "button",
    "data-dex-idle-toggle": true,
    "aria-pressed": idleMotion,
    onClick: () => {
      Audio_.se.tap();
      toggleIdleMotion();
    },
    className: `w-full max-w-[124px] min-h-[44px] px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-black shadow-lg active:scale-95 ${idleMotion ? 'border-amber-300/60 bg-slate-950/85 text-amber-100' : 'border-white/20 bg-slate-800 text-slate-300'}`
  }, React.createElement(DexSideLabel, {
    text: idleMotion ? '⏸ 動きを止める' : '▶ 動かす'
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }), React.createElement("button", {
    type: "button",
    "data-dex-prev": true,
    "aria-label": "前のモンスター",
    onClick: () => go(-1),
    className: "w-11 min-h-[44px] shrink-0 rounded-full bg-black/50 border border-amber-400/40 text-amber-200 flex items-center justify-center active:scale-90"
  }, React.createElement(ChevronLeft, {
    size: 22
  })), unlocked ? React.createElement(DexColorPickButton, {
    masuMons: masuMons,
    mon: mon,
    value: dexColorKey,
    onOpen: () => setColorSheetOpen(true)
  }) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  })), React.createElement("div", {
    "data-dex-art": true,
    className: "relative shrink-0 aspect-square flex items-center justify-center",
    style: {
      height: 'clamp(152px, 22dvh, 190px)'
    }
  }, unlocked ? React.createElement(DexMonsterIdleArt, {
    mon: mon,
    alt: mon.name,
    motion: idleMotion,
    colors: dexSelectedColors(masuMons, mon.id, dexColorKey)
  }) : mon.imgUrl ? React.createElement(DexMonsterIdleArt, {
    mon: mon,
    alt: mon.name,
    motion: idleMotion
  }) : React.createElement(DexMonsterArt, {
    mon: mon,
    alt: "立ち絵のないモンスター",
    hidden: true
  })), React.createElement("div", {
    "data-dex-side": "right",
    className: "flex-1 min-w-0 self-stretch flex flex-col items-center justify-between py-1"
  }, unlocked ? React.createElement("button", {
    type: "button",
    "data-dex-attack-preview": true,
    onClick: () => {
      stopDexAttackPreview();
      Audio_.se.tap();
      onOpenAttackPreview();
    },
    className: "w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border border-cyan-300/60 bg-slate-950/85 font-black text-cyan-100 shadow-lg active:scale-95 flex flex-col items-center justify-center gap-0.5"
  }, React.createElement(DexSideLabel, {
    text: "▶ 攻撃アクション"
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }), React.createElement("button", {
    type: "button",
    "data-dex-next": true,
    "aria-label": "次のモンスター",
    onClick: () => go(1),
    className: "w-11 min-h-[44px] shrink-0 rounded-full bg-black/50 border border-amber-400/40 text-amber-200 flex items-center justify-center active:scale-90"
  }, React.createElement(ChevronRight, {
    size: 22
  })), unlocked ? React.createElement("button", {
    type: "button",
    "data-dex-color-try": true,
    onClick: () => {
      Audio_.se.tap();
      onOpenTryDye(dexSelectedColors(masuMons, mon.id, dexColorKey) || []);
    },
    className: "w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border border-fuchsia-400/60 bg-slate-950/85 font-black text-fuchsia-100 active:scale-95 flex flex-col items-center justify-center gap-0.5"
  }, React.createElement(DexSideLabel, {
    text: "🎨 染めてみる"
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }))), unlocked && colorSheetOpen && React.createElement(DexMasuColorSheet, {
    masuMons: masuMons,
    mon: mon,
    value: dexColorKey,
    onSelect: onSelectColor,
    onClose: () => setColorSheetOpen(false)
  }), unlocked && Array.isArray(tryDyeDraft) && React.createElement(DexTryDyeSheet, {
    mon: mon,
    draft: tryDyeDraft,
    onChange: onTryDyeChange,
    onCustom: onTryDyeCustom,
    onReset: () => {
      Audio_.se.tap();
      onTryDyeReset();
    },
    onClose: onCloseTryDye,
    onApply: () => {
      Audio_.se.tap();
      onSelectColor(dexHasColors(tryDyeDraft) ? {
        colors: tryDyeDraft.slice()
      } : null);
      onCloseTryDye();
    }
  }), React.createElement("div", {
    className: "flex-1 min-h-0 pt-3 [@media(orientation:landscape)_and_(max-height:500px)]:pt-0 [@media(orientation:landscape)_and_(max-height:500px)]:self-stretch [@media(orientation:landscape)_and_(max-height:500px)]:py-1 [@media(orientation:landscape)_and_(max-height:500px)]:min-w-0"
  }, React.createElement("div", {
    className: "w-full max-w-md mx-auto h-full flex flex-col min-h-0 rounded-2xl border border-amber-500/60 bg-gradient-to-b from-amber-950/50 to-slate-950 p-3"
  }, React.createElement("div", {
    className: "shrink-0 text-center text-[17px] font-black text-amber-100 truncate"
  }, mon.name), unlocked && monsterTypeProtoOn() && React.createElement("div", {
    "data-dex-type-row": true,
    className: "shrink-0 mt-1 flex justify-center"
  }, React.createElement(MonsterTypeBadge, {
    monId: mon.id,
    size: "md"
  })), !unlocked && React.createElement("div", {
    "data-dex-status-row": true,
    className: "shrink-0 mt-1 flex justify-center"
  }, React.createElement(DexStatusTag, {
    status: status,
    size: "md",
    announced: dexDraftAnnounced(mon)
  })), React.createElement("div", {
    "data-dex-lineage-row": true,
    className: "shrink-0 mt-2 grid items-center gap-1.5",
    style: {
      gridTemplateColumns: 'auto minmax(0,1fr) auto minmax(0,1fr) auto'
    }
  }, React.createElement("span", {
    className: "text-[10px] font-black text-amber-300 shrink-0"
  }, "血統"), lineageChip(main), React.createElement("span", {
    className: "text-[12px] font-black text-amber-300 shrink-0 text-center"
  }, "×"), lineageChip(sub), React.createElement("span", {
    "data-dex-category": true,
    className: `shrink-0 min-w-[42px] text-center text-[10px] font-black px-1.5 py-1 rounded-full ${categoryClass}`
  }, monsterCategoryName(category))), React.createElement("div", {
    "data-dex-desc": true,
    className: "shrink-0 mt-2 overflow-y-auto mh-scroll text-[11px]",
    style: {
      height: 'calc(1.625em * 3)'
    }
  }, React.createElement("p", {
    className: "font-bold leading-relaxed text-slate-200 break-words whitespace-pre-line"
  }, helpWrap(dexEntryDescription(mon)))), unlocked ? React.createElement(React.Fragment, null, React.createElement(ScreenTabs, {
    className: "mt-2",
    value: tab,
    onChange: onSelectTab,
    items: tabs.map(([id, label]) => ({
      id,
      label,
      color: '#d97706'
    }))
  }), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll pr-0.5"
  }, tab === 'basic' && React.createElement("div", {
    "data-dex-tab-basic": true
  }, row('主血統', main.name), row('副血統', sub.name), row('区分', monsterCategoryName(category)), row('勇者特性', mon.trait || 'なし'), row('特性の効果', mon.traitDesc || '特性なし', {
    block: true
  })), tab === 'stats' && React.createElement("div", {
    "data-dex-tab-stats": true
  }, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1"
  }, "その種の基礎能力（育てたマスモンの値ではありません）"), row('ライフ', mon.baseHp), row('ちから', mon.baseAtk), row('丈夫さ', mon.baseDef), row('ガッツ', mon.baseGuts), React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mt-2 mb-1"
  }, "間合い適性"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5"
  }, RANGE_LABELS.map((label, i) => {
    const grade = mon.distAptitude && mon.distAptitude[i] || 'C';
    return React.createElement("div", {
      key: label,
      className: "flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-black/30 py-1.5 text-center"
    }, React.createElement("span", {
      className: `rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${RANGE_STYLES[i].labelBg}`
    }, label), React.createElement("span", {
      className: `w-[86%] rounded-xl border py-0.5 text-[13px] font-mono font-black leading-none ${DIST_APTITUDE_COLOR[grade] || DIST_APTITUDE_COLOR.C}`
    }, grade));
  }))), tab === 'skills' && React.createElement("div", {
    "data-dex-tab-skills": true,
    className: "space-y-2"
  }, React.createElement("div", null, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1 text-center tracking-widest"
  }, "通常技"), skillPills(getAtkSkillLevels(mon), 'border-white/10 bg-red-950/25')), React.createElement("div", null, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1 text-center tracking-widest"
  }, "固有技（進化段階）"), skillPills(getUniqueSkillLevels(mon), 'border-white/10 bg-amber-950/30'), React.createElement("div", {
    className: "text-[11px] text-slate-300 font-bold leading-relaxed mt-1.5 italic break-words"
  }, "\"", mon.unique?.effectDesc || '', "\"")), (() => {
    const heroExDef = typeof tacticsExDefOf === 'function' ? tacticsExDefOf(mon.id) : null;
    if (!heroExDef) return null;
    const supportExDef = heroExDef.supportKey ? tacticsExDefOf(heroExDef.supportKey) : null;
    const exRows = supportExDef ? [[heroExDef, '勇者のとき'], [supportExDef, '供モンのとき']] : [[heroExDef, '']];
    return React.createElement("div", {
      className: "flex flex-col gap-2"
    }, exRows.map(([exDef, roleLabel]) => {
      const durationLabel = exDef.duration === 'turns' ? `${exDef.turns}ターン` : {
        turn: 'そのターン',
        wave: 'そのWAVE',
        style: '再使用まで'
      }[exDef.duration] || String(exDef.duration || '—');
      return React.createElement("div", {
        key: exDef.id || exDef.name,
        "data-dex-ex-skill": true,
        "data-dex-ex-role": roleLabel || undefined,
        className: "rounded-xl border border-violet-400/40 bg-violet-950/25 p-2"
      }, React.createElement("div", {
        className: "flex items-center justify-between gap-2"
      }, React.createElement("div", {
        className: "text-[10px] font-black text-violet-300 tracking-widest"
      }, "EXスキル", roleLabel && React.createElement("span", {
        className: "ml-1.5 rounded-full bg-violet-800/60 px-1.5 py-0.5 text-[9px] text-violet-100 tracking-normal"
      }, roleLabel)), React.createElement("div", {
        className: "text-[9px] font-black text-violet-200/80"
      }, "タクティクス専用")), React.createElement("div", {
        className: "mt-0.5 text-[12px] font-black text-white"
      }, "EX《", exDef.name, "》"), React.createElement("div", {
        className: "mt-1 text-[10px] font-bold text-slate-200"
      }, React.createElement(ExDescText, {
        text: exDef.desc
      })), React.createElement("div", {
        className: "mt-1.5 flex flex-wrap gap-1 text-[9px] font-black text-slate-300"
      }, React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "回数 ", React.createElement("b", {
        className: "text-white"
      }, exDef.unlimited ? '無制限' : `${exDef.usesPerWave ? '各WAVE ' : 'ラン'}${exDef.maxUses}回`)), React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "効果時間 ", React.createElement("b", {
        className: "text-white"
      }, durationLabel)), React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "通常カード ", React.createElement("b", {
        className: "text-white"
      }, exDef.withCards ? '併用可' : '併用不可'))));
    }));
  })()))) : React.createElement("div", {
    className: "flex-1 min-h-0 flex items-center justify-center"
  }, React.createElement(ScreenEmpty, {
    emoji: status === 'draft' ? '🛠️' : '🔒',
    lines: status === 'draft' ? ['まだ仲間にできないモンスターです', '能力・技・特性は、まだ記録されていません。'] : ['まだ入手していないモンスターです', 'マーケットで円盤石を手に入れて解放すると、能力・技・特性が図鑑に記録されます。']
  }))))));
}
