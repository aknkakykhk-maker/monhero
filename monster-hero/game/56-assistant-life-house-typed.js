const assistantLifeTypedArtWidth = ({
  wide,
  w,
  h
}, landArt) => {
  const hh = wide ? h : Math.round(h * 0.5 / 0.42);
  const byH = landArt ? (hh - 130) / 0.37 + 30 : (hh - 126) / 0.56 + 30;
  return Math.max(200, Math.floor(Math.min(w, landArt ? 760 : 640, byH)));
};
const assistantLifeTypedGroupName = (g, nameOf) => {
  const list = g && g.ids || [];
  if (list.length <= 2) return list.map(nameOf).join('と');
  return `${nameOf(list[0])}たち${list.length}人`;
};
function AssistantLifeHouseTyped({
  land = false,
  life,
  ids,
  metSet,
  look,
  rooms,
  diary,
  peerSt,
  nameOf,
  tabs,
  tab = 'house',
  onTab,
  onBack,
  unwatched = [],
  onWatch,
  tier = null,
  note = '',
  top = null,
  guideOn = false,
  onGuide = null,
  onGuideClose = null,
  dailyCard = null,
  planBand = null,
  onTalk,
  onGive,
  onPlay,
  onRoom,
  onBoard,
  onRelView,
  result = null,
  onResultClose,
  profileList = null
}) {
  const [goal, setGoal] = React.useState(() => typeof assistantLifeGoalView === 'function' ? assistantLifeGoalView() : null);
  const [openDaily, setOpenDaily] = React.useState(false);
  const [openNow, setOpenNow] = React.useState(false);
  const [openProfile, setOpenProfile] = React.useState(false);
  React.useEffect(() => {
    if (typeof ASSISTANT_LIFE_GOAL_STORE === 'undefined') return undefined;
    const S = ASSISTANT_LIFE_GOAL_STORE;
    const f = () => {
      try {
        setGoal(assistantLifeGoalView());
      } catch (_) {}
    };
    S.subs.add(f);
    S.load().then(f).catch(() => {});
    return () => {
      S.subs.delete(f);
    };
  }, []);
  const near = typeof assistantLifeNearestReward === 'function' ? assistantLifeNearestReward(ids) : null;
  const reward = near ? React.createElement(AluNextReward, {
    rest: near.remain,
    text: `${nameOf(near.id)}の仲良し度 Lv${near.nextLv}${near.opens.length ? ` → ${near.opens.join('・')}` : ''}`
  }) : React.createElement(AluNextReward, {
    rest: null,
    text: "見る・話す・贈るで仲良し度が上がると、ごほうびが届きます"
  });
  const head = profileList ? React.createElement("div", {
    style: {
      display: 'flex',
      gap: 8,
      alignItems: 'stretch',
      flex: 'none'
    },
    "data-assistant-life-house-head": true
  }, React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0
    }
  }, reward), React.createElement(PlateButton, {
    thin: true,
    "data-assistant-life-house-profile": true,
    "aria-label": "助手の紹介を見る",
    onClick: () => setOpenProfile(true),
    style: {
      flex: 'none',
      width: 64,
      minHeight: 0,
      alignSelf: 'stretch',
      padding: 0
    }
  }, "紹介")) : reward;
  const scene = box => {
    const landArt = box.wide && land;
    const width = assistantLifeTypedArtWidth(box, landArt);
    return React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: box.wide ? '100%' : undefined,
        padding: '6px 0'
      },
      "data-assistant-life-top-house": true
    }, React.createElement(AssistantLifeHouseArt, {
      width: width,
      land: landArt,
      look: look,
      rooms: rooms,
      metSet: metSet,
      onOpen: onRoom,
      diary: diary,
      pop: false,
      onBoard: onBoard,
      life: life,
      peerSt: peerSt,
      v2: true,
      grid4: !landArt,
      typed: true
    }));
  };
  const g0 = unwatched[0];
  const kindGo = {
    watch: onWatch,
    talk: onTalk,
    give: onGive,
    play: onPlay
  };
  const items = (diary && diary.items || []).slice(-3).reverse();
  const total = (diary && diary.items || []).length;
  const face = id => id && typeof AssistantFace === 'function' && typeof assistantById === 'function' && assistantById(id) ? React.createElement(AssistantFace, {
    who: assistantById(id),
    size: 44
  }) : '📝';
  let resultNode = null;
  if (result) {
    const now = typeof assistantLifeSceneSnap === 'function' ? assistantLifeSceneSnap(result.ids) : {
      peer: 0,
      me: null
    };
    const b = result.before || {
      peer: 0,
      me: null
    };
    const dPeer = Math.max(0, Math.round(now.peer - b.peer));
    const dMe = now.me != null && b.me != null ? Math.max(0, Math.round(now.me - b.me)) : 0;
    const gains = [...(dMe > 0 ? [{
      icon: '💗',
      label: '仲良し度',
      v: dMe
    }] : []), ...(dPeer > 0 ? [{
      icon: '🤝',
      label: '友情',
      v: dPeer
    }] : [])];
    const labels = typeof ASSISTANT_LIFE_GOAL_LABEL !== 'undefined' ? ASSISTANT_LIFE_GOAL_LABEL : {};
    const nextKind = ['watch', 'talk', 'give', 'play'].find(k => !(goal && goal.done && goal.done[k]) && (k !== 'watch' || unwatched.length));
    const next = nextKind ? {
      label: `次は ${labels[nextKind] || nextKind}`,
      onClick: () => {
        onResultClose();
        kindGo[nextKind] && kindGo[nextKind]();
      }
    } : {
      label: '🏡 家に戻る',
      onClick: onResultClose
    };
    resultNode = React.createElement("div", {
      "data-assistant-life-house-result": true
    }, React.createElement(AluResult, {
      title: result.title || '結果',
      line: `${(result.ids || []).map(nameOf).join('・')}${gains.length ? '' : ' · 今日はもう上がりきっています'}`,
      gains: gains,
      next: next,
      onClose: onResultClose
    }));
  }
  const guideNode = guideOn && !resultNode ? React.createElement("div", {
    "data-assistant-life-guide": true,
    "data-assistant-life-typed-guide": true
  }, React.createElement(AluSheet, {
    title: "❓ 助手ライフの見かた",
    gain: "💗 仲良し度 · 🤝 友情",
    onClose: onGuideClose
  }, React.createElement("div", {
    className: "alu-t",
    style: {
      marginBottom: 4
    }
  }, "助手と過ごすと得する場所です"), React.createElement(AluRow, {
    pic: "👀",
    text: "見る・話す・贈る・誘う",
    note: "家で助手たちと過ごします。今日の目標は4つのうち3つで達成"
  }), React.createElement(AluRow, {
    pic: "💗",
    text: "仲良くなるとごほうび",
    note: "ダイヤ・飾り枠・話し方・マスモンが届きます"
  }), React.createElement(AluRow, {
    pic: "🎮",
    text: "ほかの遊びも得になる",
    note: `モンヒロビートは券なし・カードはごほうび${typeof CARD_LIFE_UP_LABEL !== 'undefined' ? CARD_LIFE_UP_LABEL : 'アップ'}`
  }), g0 && onWatch ? React.createElement("div", {
    style: {
      marginTop: 10
    }
  }, React.createElement(AluGo, {
    onClick: () => {
      if (onGuideClose) onGuideClose();
      onWatch();
    },
    "data-assistant-life-guide-watch": true
  }, "👀 見てみる — ", assistantLifeTypedGroupName(g0, nameOf), "の話")) : null)) : null;
  const profileNode = openProfile && profileList && !resultNode ? React.createElement("div", {
    "data-assistant-life-house-profile-list": true
  }, React.createElement(AluSheet, {
    title: "📖 助手紹介",
    onClose: () => setOpenProfile(false)
  }, React.createElement("div", {
    style: {
      margin: '0 -12px'
    }
  }, profileList), React.createElement(AluBtn, {
    onClick: () => setOpenProfile(false),
    "data-assistant-life-house-profile-back": true,
    style: {
      width: '100%'
    }
  }, "🏡 家に戻る"))) : null;
  const goBtn = React.createElement(PlateButton, {
    tone: "pink",
    wide: true,
    className: "alu-go-plate",
    style: {
      flex: 'none'
    },
    onClick: () => {
      if (g0 && onWatch) onWatch();
    },
    disabled: !g0,
    gain: g0 ? '友情+' : '',
    "data-alu-go": true,
    "data-assistant-life-today-act": "watch"
  }, g0 ? `${assistantLifeTypedGroupName(g0, nameOf)}を見る` : '次の時間に見られます');
  const low = typeof window !== 'undefined' && window.innerHeight < 640 && window.innerWidth <= window.innerHeight;
  return React.createElement(AluFrame, {
    title: "家",
    onBack: onBack,
    tab: tab,
    onTab: onTab,
    tabs: tabs,
    head: low ? React.createElement(React.Fragment, null, head, goBtn) : head,
    scene: scene,
    overlay: resultNode || profileNode || guideNode,
    "data-assistant-life-typed-house": "1"
  }, top, note ? React.createElement("div", {
    className: "alu-card alu-t",
    "data-assistant-life-note": true
  }, note) : null, low ? null : goBtn, React.createElement(AluGoalCard, {
    view: goal,
    onKind: k => {
      const f = kindGo[k];
      if (f) f();
    },
    extra: tier ? `${tier.label} 友情×${tier.mult}` : null,
    below: dailyCard ? React.createElement("div", {
      style: {
        marginTop: 8
      },
      "data-assistant-life-typed-daily": true
    }, React.createElement(PlateButton, {
      thin: true,
      wide: true,
      onClick: () => setOpenDaily(v => !v),
      "aria-expanded": openDaily
    }, `7日のごほうび ${openDaily ? '▲' : '▼'}`), openDaily ? React.createElement("div", {
      style: {
        marginTop: 8
      }
    }, dailyCard) : null) : null
  }), React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-typed-diary": true
  }, React.createElement("div", {
    className: "alu-h"
  }, "今日あったこと"), items.length ? React.createElement(AssistantLifeDiaryList, {
    inHouse: true,
    items: items,
    onScene: onRelView ? (tid, how) => onRelView(tid, how || null) : null
  }) : React.createElement("div", {
    className: "alu-n",
    style: {
      marginTop: 4
    }
  }, "まだありません。見る・話す・贈るをすると、ここに残ります"), total > items.length ? React.createElement("div", {
    style: {
      marginTop: 6
    }
  }, React.createElement(PlateButton, {
    thin: true,
    wide: true,
    onClick: onBoard,
    gain: `${total}件`
  }, "全部見る")) : null), planBand, React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-v2-status": true
  }, React.createElement(PlateButton, {
    thin: true,
    wide: true,
    onClick: () => setOpenNow(v => !v),
    "aria-expanded": openNow,
    gain: `${ids.length}人`
  }, `みんなの今 ${openNow ? '▲' : '▼'}`), openNow ? ASSISTANT_LIFE_HOUSE_ORDER.filter(id => metSet.has(id)).map(id => {
    const w = assistantLifeWhereOf(life, id);
    const place = w ? assistantLifePlaceShow(w.place) : '家';
    const doing = w && typeof ASSISTANT_LIFE_DOINGS !== 'undefined' ? (ASSISTANT_LIFE_DOINGS[w.doing] || {}).label : '';
    return React.createElement(AluRow, {
      key: id,
      pic: face(id),
      text: nameOf(id),
      note: `${place}${doing ? `で${doing}` : ''}`,
      action: React.createElement(PlateButton, {
        thin: true,
        onClick: () => onRoom(id),
        "data-assistant-life-v2-status-id": id
      }, "部屋へ")
    });
  }) : null), onGuide ? React.createElement("div", {
    "data-assistant-life-typed-guide-row": true
  }, React.createElement(PlateButton, {
    thin: true,
    wide: true,
    onClick: onGuide,
    "data-assistant-life-guide-open": true
  }, "助手ライフの見かた")) : null);
}
const assistantLifeTypedRoomOn = () => typeof AluFrame === 'function' && !(typeof window !== 'undefined' && window.__mhAssistantLifeUntypedRoom);
const AssistantLifeRoomTypedRow = ({
  k,
  icon,
  label,
  sub = '',
  go = '開く',
  gain = '',
  on = null,
  disabled = false,
  why = ''
}) => {
  const off = disabled || typeof on !== 'function';
  const gainText = String(gain || '').replace(/🤝💗\+?/, '友情+').replace(/💗\+?/, '仲良し度+').replace(/🤝\+?/, '友情+');
  return React.createElement(AluRow, {
    text: label,
    note: off && why ? why : sub,
    action: React.createElement(AluBtn, {
      onClick: off ? undefined : on,
      disabled: off,
      "data-assistant-life-room-act": k,
      "data-assistant-life-room-do": k
    }, go, gainText && !off ? React.createElement("span", {
      className: "gain"
    }, gainText) : null)
  });
};
const AssistantLifeRoomTypedSub = ({
  gain = '',
  children,
  ...rest
}) => typeof PlateButton === 'function' ? React.createElement(PlateButton, _extends({
  thin: true,
  wide: true,
  gain: gain
}, rest), children) : React.createElement(AluBtn, _extends({
  className: "alu-btn quiet",
  style: {
    width: '100%'
  }
}, rest), children, gain ? React.createElement("span", {
  className: "gain"
}, gain) : null);
function AssistantLifeRoomTyped({
  id,
  who,
  land = false,
  tabs,
  tab = 'house',
  onTab,
  onBack,
  scene,
  lv = null,
  sleeping = false,
  statusLine = '',
  talk,
  give,
  play = [],
  hot = null,
  follow = null,
  rel = null,
  more = [],
  details = null,
  moreOpen = false,
  onMore,
  overlay = null,
  result = null,
  onResultClose,
  nextAfter = null
}) {
  const [playOpen, setPlayOpen] = React.useState(false);
  const [wideOpen, setWideOpen] = React.useState(() => typeof window !== 'undefined' && window.innerWidth >= ALU_WIDE_MIN && window.innerWidth > window.innerHeight * 1.15 && window.innerHeight >= 600);
  const open = moreOpen || wideOpen;
  const toggleMore = () => {
    if (open) {
      setWideOpen(false);
      if (moreOpen) onMore();
    } else onMore();
  };
  const pts = typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null;
  const next = Number.isFinite(pts) && typeof assistantBondNext === 'function' ? assistantBondNext(pts) : null;
  const hour = typeof timeOfDayJstParts === 'function' ? timeOfDayJstParts(Date.now()).h : new Date().getHours();
  const head = React.createElement("div", {
    className: "alu-card",
    style: {
      flex: 'none',
      padding: '6px 12px'
    },
    "data-assistant-life-room-head": true,
    "data-assistant-life-bond-road": lv != null ? lv : undefined
  }, React.createElement("div", {
    className: "alu-t",
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: '2px 8px'
    }
  }, lv != null ? React.createElement("span", {
    className: "alu-nw"
  }, "仲良し度 ", React.createElement("b", {
    className: "alu-h"
  }, "Lv", lv)) : null, lv != null ? React.createElement("span", {
    className: "alu-n alu-nw",
    "data-assistant-life-bond-road-remain": next ? next.remain : undefined
  }, next ? `あと ${next.remain} で Lv${next.level}` : '1番上まで来ました') : null, React.createElement(AluCond, {
    id: id,
    sleeping: sleeping,
    hour: hour
  })), statusLine ? React.createElement("div", {
    className: "alu-n",
    style: {
      marginTop: 0,
      minHeight: 30,
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      alignContent: 'center',
      gap: '0 12px'
    },
    "data-assistant-life-room-where": true
  }, String(statusLine).split(' · ').map(x => x.replace(/^[^\p{L}\p{N}(]+/u, '')).filter(Boolean).map((x, i) => React.createElement("span", {
    key: i,
    className: "alu-nw"
  }, x))) : null);
  const playable = play.filter(p => !p.disabled && typeof p.on === 'function');
  let resultNode = null;
  if (result) {
    const now = typeof assistantLifeSceneSnap === 'function' ? assistantLifeSceneSnap(result.ids) : {
      peer: 0,
      me: null
    };
    const b = result.before || {
      peer: 0,
      me: null
    };
    const dPeer = Math.max(0, Math.round(now.peer - b.peer));
    const dMe = now.me != null && b.me != null ? Math.max(0, Math.round(now.me - b.me)) : 0;
    const gains = [...(dMe > 0 ? [{
      icon: '💗',
      label: '仲良し度',
      v: dMe
    }] : []), ...(dPeer > 0 ? [{
      icon: '🤝',
      label: '友情',
      v: dPeer
    }] : [])];
    const nx = nextAfter ? {
      label: nextAfter.label,
      onClick: () => {
        onResultClose();
        nextAfter.on();
      }
    } : {
      label: '部屋に戻る',
      onClick: onResultClose
    };
    resultNode = React.createElement("div", {
      "data-assistant-life-room-result": true
    }, React.createElement(AluResult, {
      title: result.title || '結果',
      line: `${(result.ids || []).map(x => typeof assistantLifeName === 'function' ? assistantLifeName(x) : x).join('・')}${gains.length ? '' : ' · 今日はもう上がりきっています'}`,
      gains: gains,
      next: nx,
      onClose: onResultClose
    }));
  }
  const playSheet = playOpen ? React.createElement(AluSheet, {
    title: `${who.name}を誘う`,
    gain: "仲良し度・ごほうび",
    onClose: () => setPlayOpen(false)
  }, play.map(p => React.createElement(AssistantLifeRoomTypedRow, _extends({
    key: p.k
  }, p, {
    on: p.on ? () => {
      setPlayOpen(false);
      p.on();
    } : null
  })))) : null;
  const sceneFn = box => React.createElement("div", {
    style: box.wide ? {
      position: 'relative',
      height: '100%'
    } : {
      position: 'absolute',
      inset: 0
    },
    "data-assistant-life-roomview-typed-scene": true
  }, scene);
  return React.createElement(AluFrame, {
    title: `${who.name}の部屋`,
    onBack: onBack,
    backProps: {
      'data-assistant-life-close': undefined,
      'data-assistant-life-roomview-close': '',
      'data-assistant-life-room-close': ''
    },
    tab: tab,
    onTab: onTab,
    tabs: tabs,
    head: head,
    scene: sceneFn,
    sceneFill: 0.44,
    overlay: resultNode || playSheet || overlay,
    "data-assistant-life-typed-room": id
  }, rel, follow, typeof PlateButton === 'function' ? React.createElement(PlateButton, {
    tone: "pink",
    wide: true,
    className: "alu-go-plate",
    style: {
      minHeight: 50,
      flex: 'none'
    },
    gain: talk.disabled ? '' : '仲良し度+',
    onClick: talk.on,
    disabled: !!talk.disabled,
    "data-alu-go": true,
    "data-assistant-life-room-act": "invite",
    "data-assistant-life-room-do": "invite"
  }, talk.label) : React.createElement(AluGo, {
    onClick: talk.on,
    disabled: !!talk.disabled,
    "data-assistant-life-room-act": "invite",
    "data-assistant-life-room-do": "invite"
  }, talk.label, talk.disabled ? null : React.createElement("span", {
    className: "gain"
  }, "仲良し度+")), talk.disabled && talk.why ? React.createElement("div", {
    className: "alu-n",
    style: {
      marginTop: -4
    }
  }, talk.why) : null, React.createElement("div", {
    style: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: 8
    },
    "data-assistant-life-room-acts": true
  }, React.createElement(AssistantLifeRoomTypedSub, {
    onClick: give.on,
    disabled: !!give.disabled,
    "data-assistant-life-room-act": give.k,
    "data-assistant-life-room-do": give.k,
    gain: give.disabled ? '' : '仲良し度+'
  }, "贈る"), React.createElement(AssistantLifeRoomTypedSub, {
    onClick: () => setPlayOpen(true),
    disabled: !playable.length,
    "data-assistant-life-room-act": "play",
    "data-assistant-life-room-do": "play",
    gain: playable.length ? 'ごほうび' : ''
  }, "誘う")), give.disabled && give.why ? React.createElement("div", {
    className: "alu-n",
    style: {
      marginTop: -4
    }
  }, "贈る: ", give.why) : null, hot ? React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-room-hot": true
  }, hot) : null, React.createElement("div", {
    style: {
      flex: 'none'
    }
  }, React.createElement(AssistantLifeRoomTypedSub, {
    onClick: toggleMore,
    "aria-expanded": open,
    "data-assistant-life-room-more": true
  }, open ? '閉じる ▲' : 'もっと見る ▼')), open ? React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-room-do-list": true
  }, React.createElement("div", {
    "data-assistant-life-room-more-list": true
  }, more.map(m => React.createElement(AssistantLifeRoomTypedRow, _extends({
    key: m.k
  }, m))), details)) : null);
}
function AssistantLifeRoomTypedLikes({
  id
}) {
  const st = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  if (!st || typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled()) return null;
  const gifts = [...assistantLifeGiftKinds(), ...(assistantLifeSoloOn() ? assistantLifeSoloDefs() : [])].filter(g => g.key !== 'monplush').map(g => assistantLifeGiftOf(g.kind)).filter(Boolean);
  const known = gifts.filter(g => assistantLifeGiftKnown(id, g.key, st)).length;
  const told = (st.likes && st.likes.told || []).filter(x => x.who === id).slice(-1)[0] || null;
  const hint = told ? assistantLifeGiftHintLine(id, told.key) : null;
  const mark = {
    like: '💗',
    bad: '💧',
    unknown: '?'
  };
  return React.createElement("div", {
    "data-assistant-life-gift-likes": id
  }, React.createElement(AluRow, {
    text: "贈り物の好み",
    note: `${gifts.length}種類のうち ${known} 分かった`,
    action: hint ? React.createElement(AluBtn, {
      onClick: () => assistantLifeGiftToldSeen(id),
      "data-assistant-life-gift-told": told.key
    }, "閉じる") : null
  }), hint ? React.createElement("div", {
    className: "alu-n",
    style: {
      marginBottom: 4
    }
  }, hint.t) : null, React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 4
    }
  }, gifts.map(g => {
    const s = assistantLifeGiftShownLike(id, g.key, st);
    return React.createElement("span", {
      key: g.key,
      className: `alu-chip${s === 'like' ? ' ok' : ''}`,
      "data-assistant-life-gift-like": `${g.key}:${s}`,
      title: `${g.name} ${ASSISTANT_LIFE_GIFT_LABEL[s]}`
    }, g.emoji, mark[s] || '');
  })));
}
function AssistantLifeRoomTypedCheki({
  id
}) {
  const st = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  const days = st && st.cheki && st.cheki[String(id)] || [];
  if (!days.length) return null;
  return React.createElement("div", {
    "data-assistant-life-cheki": id
  }, React.createElement(AluRow, {
    text: `チェキ ${days.length}枚`,
    note: `1番新しい日 ${String(days[days.length - 1]).slice(5).replace('-', '/')}`
  }));
}
const ASSISTANT_LIFE_FRIEND_LINE = lv => lv >= 11 ? '#f0abfc' : lv >= 9 ? '#fde68a' : lv >= 7 ? '#fcd34d' : lv >= 5 ? '#f9a8d4' : lv >= 4 ? '#c4b5fd' : '#93c5fd';
const assistantLifeFriendStep = (st, a, b) => {
  const pts = typeof assistantPeerPoints === 'function' ? assistantPeerPoints(st, a, b) : 0;
  const lv = typeof assistantPeerLevelOf === 'function' ? assistantPeerLevelOf(pts) : 1;
  const levels = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : [];
  const cur = levels.find(s => s.level === lv) || null;
  const nx = levels.find(s => s.level === lv + 1) || null;
  const stageName = s => s ? typeof assistantPeerStageName === 'function' ? assistantPeerStageName(s) : s.name : '';
  const from = cur ? cur.min : 0;
  return {
    a,
    b,
    pk: assistantLifePairKey(a, b),
    pts,
    lv,
    stage: stageName(cur),
    nextLv: nx ? nx.level : null,
    nextName: stageName(nx),
    need: nx ? Math.max(1, nx.min - pts) : 0,
    rate: nx ? Math.max(0, Math.min(1, (pts - from) / Math.max(1, nx.min - from))) : 1
  };
};
function AssistantLifeFriendGraph({
  ids,
  st,
  hot = null,
  onPair
}) {
  const n = ids.length;
  const pos = Object.fromEntries(ids.map((id, i) => {
    const t = -Math.PI / 2 + 2 * Math.PI * i / n;
    return [id, [50 + 38 * Math.cos(t), 50 + 37 * Math.sin(t)]];
  }));
  const lines = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = ids[i],
      b = ids[j];
    const lv = assistantPeerLevel(st, a, b);
    if (lv >= 3) lines.push({
      a,
      b,
      lv,
      hot: !!(hot && hot.includes(a) && hot.includes(b))
    });
  }
  const gRef = React.useRef(null);
  const [small, setSmall] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = gRef.current;
    if (!el) return undefined;
    const measure = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) setSmall(h < 240);
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    return () => {
      if (ro) ro.disconnect();
    };
  }, []);
  const fz = small ? 24 : 34;
  return React.createElement("div", {
    style: {
      width: '100%',
      height: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 14,
      background: 'radial-gradient(circle at 50% 45%,#2b2552,#151130)',
      overflow: 'hidden'
    }
  }, React.createElement("div", {
    ref: gRef,
    "data-assistant-life-friend-graph": true,
    "data-assistant-life-friend-graph-small": small ? '1' : undefined,
    style: {
      position: 'relative',
      height: '100%',
      maxHeight: 420,
      aspectRatio: '1.4 / 1',
      maxWidth: '100%'
    }
  }, React.createElement("svg", {
    viewBox: "0 0 100 100",
    preserveAspectRatio: "none",
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%'
    }
  }, lines.map(l => {
    const [x1, y1] = pos[l.a],
      [x2, y2] = pos[l.b];
    return React.createElement("g", {
      key: `${l.a}-${l.b}`,
      "data-assistant-life-friend-line": assistantLifePairKey(l.a, l.b),
      style: {
        cursor: 'pointer'
      },
      onClick: () => onPair && onPair([l.a, l.b])
    }, React.createElement("line", {
      x1: x1,
      y1: y1,
      x2: x2,
      y2: y2,
      stroke: "transparent",
      strokeWidth: "22",
      vectorEffect: "non-scaling-stroke"
    }), React.createElement("line", {
      x1: x1,
      y1: y1,
      x2: x2,
      y2: y2,
      stroke: ASSISTANT_LIFE_FRIEND_LINE(l.lv),
      strokeWidth: l.hot ? 5 : Math.min(5, 1.5 + (l.lv - 3) * 0.6),
      strokeLinecap: "round",
      vectorEffect: "non-scaling-stroke",
      strokeDasharray: l.hot ? '2 6' : undefined,
      opacity: l.hot ? 1 : 0.85
    }));
  })), ids.map(id => {
    const on = !!(hot && hot.includes(id));
    return React.createElement("div", {
      key: id,
      "aria-hidden": "true",
      style: {
        position: 'absolute',
        left: `${pos[id][0]}%`,
        top: `${pos[id][1]}%`,
        transform: 'translate(-50%,-50%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        pointerEvents: 'none'
      }
    }, React.createElement("div", {
      style: {
        width: fz,
        height: fz,
        borderRadius: '50%',
        overflow: 'hidden',
        border: `2px solid ${on ? '#fde047' : '#fff'}`,
        boxShadow: on ? '0 0 0 3px #fde04766' : 'none',
        background: '#312e5a'
      }
    }, typeof AssistantFace === 'function' && assistantById(id) ? React.createElement(AssistantFace, {
      who: assistantById(id),
      size: fz - 4
    }) : null), React.createElement("b", {
      className: "alu-nw",
      style: {
        fontSize: small ? 10 : 11,
        lineHeight: small ? '13px' : undefined,
        color: '#fff',
        background: '#151130e6',
        borderRadius: 999,
        padding: small ? '0 4px' : '0 6px',
        marginTop: 1
      }
    }, assistantLifeName(id)));
  })));
}
function AssistantLifeFriendsTyped({
  life,
  ids,
  metIds,
  peerSt,
  nameOf,
  tabs,
  tab = 'friends',
  onTab,
  onBack,
  unwatched = [],
  onWatch,
  onReplay = null,
  peerItems = null,
  onUseItem = null,
  onGivePair = null,
  onRoom = null,
  result = null,
  onResultClose
}) {
  const [albumPair, setAlbumPair] = React.useState(null);
  const [sheet, setSheet] = React.useState(null);
  const [note, setNote] = React.useState('');
  const st = peerSt || {
    bond: {}
  };
  const list = (metIds || []).filter(id => ids.includes(id));
  const groupOf = {};
  for (const g of unwatched || []) {
    const m = (g.ids || []).filter(id => list.includes(id));
    for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) groupOf[assistantLifePairKey(m[i], m[j])] = g;
  }
  const steps = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) steps.push(assistantLifeFriendStep(st, list[i], list[j]));
  const open = steps.filter(s => s.nextLv);
  const best = open.filter(s => groupOf[s.pk]).sort((x, y) => x.need - y.need)[0] || null;
  const soon = open.filter(s => !best || s.pk !== best.pk).sort((x, y) => x.need - y.need).slice(0, 4);
  const introNext = (() => {
    try {
      const slot = assistantLifeSlotAt();
      return (life && life.nudges && life.nudges.introduce || []).find(x => x.abs === slot.abs + 1) || null;
    } catch (_) {
      return null;
    }
  })();
  const introduce = async s => {
    let ok = false;
    try {
      ok = await assistantLifeNudge('introduce', [s.a, s.b]);
    } catch (_) {
      ok = false;
    }
    setNote(ok ? `${nameOf(s.a)}と${nameOf(s.b)}が、次の時間に一緒に過ごしやすくなりました` : '次の時間に会わせる2人は、もう決まっています');
  };
  const duo = s => React.createElement("div", {
    style: {
      display: 'flex'
    },
    "aria-hidden": "true"
  }, [s.a, s.b].map((id, k) => React.createElement("div", {
    key: id,
    style: {
      width: 30,
      height: 30,
      borderRadius: '50%',
      overflow: 'hidden',
      border: '2px solid #fff',
      background: '#312e5a',
      marginLeft: k ? -10 : 0
    }
  }, typeof AssistantFace === 'function' && assistantById(id) ? React.createElement(AssistantFace, {
    who: assistantById(id),
    size: 26
  }) : null)));
  const bar = s => React.createElement("div", {
    style: {
      height: 6,
      borderRadius: 3,
      background: '#3b3566',
      overflow: 'hidden',
      marginTop: 4
    }
  }, React.createElement("i", {
    style: {
      display: 'block',
      height: '100%',
      width: `${Math.round(s.rate * 100)}%`,
      background: '#f9a8d4'
    }
  }));
  const pairRow = s => {
    const g = groupOf[s.pk];
    return React.createElement("div", {
      key: s.pk,
      className: "alu-fr-row",
      "data-assistant-life-friends-pair": s.pk
    }, duo(s), React.createElement("div", {
      style: {
        minWidth: 0
      }
    }, React.createElement("div", {
      className: "alu-t alu-nw",
      style: {
        overflow: 'hidden',
        textOverflow: 'ellipsis'
      }
    }, nameOf(s.a), "と", nameOf(s.b)), React.createElement("div", {
      className: "alu-n",
      style: JA_WRAP_STYLE
    }, jaWrap(`あと${s.need}でLv${s.nextLv}「${s.nextName}」`)), bar(s)), g ? React.createElement(PlateButton, {
      thin: true,
      style: {
        '--pl-edge': '#f9a8d4',
        '--pl-face': '#4a2340',
        '--pl-face2': '#3b1a33'
      },
      onClick: () => onWatch && onWatch(g)
    }, "見る") : React.createElement(PlateButton, {
      thin: true,
      disabled: !!introNext,
      onClick: () => introduce(s)
    }, "会わせる"));
  };
  const goLabel = best ? `${assistantLifeTypedGroupName(groupOf[best.pk], nameOf)}を見る` : 'いま見られる組はありません';
  const goGain = best ? `あと${best.need}でLv${best.nextLv}` : '';
  let resultNode = null;
  if (result) {
    const now = typeof assistantLifeSceneSnap === 'function' ? assistantLifeSceneSnap(result.ids) : {
      peer: 0,
      me: null
    };
    const b = result.before || {
      peer: 0,
      me: null
    };
    const dPeer = Math.max(0, Math.round(now.peer - b.peer));
    const dMe = now.me != null && b.me != null ? Math.max(0, Math.round(now.me - b.me)) : 0;
    const gains = [...(dMe > 0 ? [{
      icon: '💗',
      label: '仲良し度',
      v: dMe
    }] : []), ...(dPeer > 0 ? [{
      icon: '🤝',
      label: '友情',
      v: dPeer
    }] : [])];
    resultNode = React.createElement("div", {
      "data-assistant-life-friends-result": true
    }, React.createElement(AluResult, {
      title: result.title || '結果',
      line: `${(result.ids || []).map(nameOf).join('・')}${gains.length ? '' : ' · 今日はもう上がりきっています'}`,
      gains: gains,
      next: {
        label: '友情に戻る',
        onClick: onResultClose
      },
      onClose: onResultClose
    }));
  }
  const sheetNode = sheet === 'intro' ? React.createElement(AluSheet, {
    title: "引き合わせる",
    gain: "友情(一緒に過ごしやすくなる)",
    onClose: () => setSheet(null)
  }, typeof AssistantLifeIntroduceCard === 'function' ? React.createElement(AssistantLifeIntroduceCard, {
    ids: list,
    life: life
  }) : null) : sheet === 'road' ? React.createElement(AluSheet, {
    title: "ごほうびの道のり",
    gain: "仲良し度(あなたと助手)",
    onClose: () => setSheet(null)
  }, typeof AssistantLifeRewardRoad === 'function' ? React.createElement(AssistantLifeRewardRoad, {
    ids: list,
    peerSt: peerSt,
    nameOf: nameOf,
    onRoom: id => {
      setSheet(null);
      onRoom && onRoom(id);
    }
  }) : null) : sheet === 'all' ? React.createElement(AluSheet, {
    title: "全部のペアと思い出アルバム",
    gain: "友情Lv",
    onClose: () => setSheet(null)
  }, typeof AssistantPeerMap === 'function' ? React.createElement(AssistantPeerMap, {
    metIds: metIds,
    onReplay: t => {
      setSheet(null);
      onReplay && onReplay(t);
    },
    peerItems: peerItems,
    onUseItem: onUseItem,
    v2: true,
    onGivePair: onGivePair
  }) : null) : null;
  return React.createElement(AluFrame, {
    title: "友情",
    onBack: onBack,
    tab: tab,
    onTab: onTab,
    tabs: tabs,
    "data-assistant-life-typed-friends": "1",
    scene: React.createElement(AssistantLifeFriendGraph, {
      ids: list,
      st: st,
      hot: best ? [best.a, best.b] : null,
      onPair: setAlbumPair
    }),
    overlay: React.createElement(React.Fragment, null, resultNode || sheetNode, albumPair && typeof AssistantPeerAlbum === 'function' ? React.createElement(AssistantPeerAlbum, {
      pair: albumPair,
      onClose: () => setAlbumPair(null),
      onReplay: t => {
        setAlbumPair(null);
        onReplay && onReplay(t);
      },
      peerItems: peerItems,
      onUseItem: onUseItem,
      onGivePair: onGivePair ? p => {
        setAlbumPair(null);
        onGivePair(p);
      } : null
    }) : null)
  }, React.createElement("style", null, `.alu-fr-row{display:grid;grid-template-columns:50px minmax(0,1fr) auto;align-items:center;column-gap:10px;padding:8px 0;border-top:1px solid #ffffff14}
.alu-fr-row .mhg-plate{min-width:76px;padding:0 10px;letter-spacing:0}
.alu-fr-more{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.alu-fr-more .mhg-plate{padding:0 6px;letter-spacing:0;font-size:12.5px}`), React.createElement(PlateButton, {
    tone: "pink",
    wide: true,
    className: "alu-go-plate",
    style: {
      flex: 'none'
    },
    "data-alu-go": true,
    "data-assistant-life-friends-go": true,
    disabled: !best,
    gain: goGain,
    onClick: () => best && onWatch && onWatch(groupOf[best.pk])
  }, goLabel), note ? React.createElement("div", {
    className: "alu-card alu-n",
    "data-assistant-life-friends-note": true
  }, note) : null, soon.length ? React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-friends-soon": true
  }, React.createElement("div", {
    className: "alu-h",
    style: {
      marginBottom: 2
    }
  }, "もうすぐ Lv が上がるペア"), soon.map(pairRow), React.createElement("div", {
    className: "alu-n alu-nw",
    style: {
      marginTop: 4
    }
  }, "線の色・太さは友情Lv。線を押すと思い出")) : null, React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-assistant-life-friends-all": true,
    onClick: () => setSheet('all'),
    gain: "28組"
  }, "全部のペアと思い出"), React.createElement("div", {
    className: "alu-fr-more"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-assistant-life-friends-intro": true,
    onClick: () => setSheet('intro')
  }, "引き合わせる"), React.createElement(PlateButton, {
    thin: true,
    "data-assistant-life-friends-road": true,
    onClick: () => setSheet('road')
  }, "ごほうびの道のり")));
}
function AssistantLifeMasmonTyped({
  ids = [],
  tabs,
  tab = 'masmon',
  onTab,
  onBack,
  bondLvOf = null,
  onSheet = null
}) {
  const amgSt = typeof useAmgState === 'function' ? useAmgState() : null;
  const save = typeof useAssistantMasmonSave === 'function' ? useAssistantMasmonSave() : null;
  const [sel, setSel] = React.useState(null);
  const [ask, setAsk] = React.useState(false);
  const [result, setResult] = React.useState(null);
  const [profileId, setProfileId] = React.useState(null);
  const giftSt = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof ASSISTANT_MASMON_STORE !== 'undefined') await ASSISTANT_MASMON_STORE.load();
      } catch (_) {}
      if (alive) setTick(n => n + 1);
    })();
    const subs = [typeof AMGC_STORE !== 'undefined' ? AMGC_STORE : null, typeof AMGT_STORE !== 'undefined' ? AMGT_STORE : null].filter(Boolean);
    const f = () => setTick(n => n + 1);
    subs.forEach(s => s.subs && s.subs.add(f));
    return () => {
      alive = false;
      subs.forEach(s => s.subs && s.subs.delete(f));
    };
  }, []);
  const nameOf = id => typeof assistantLifeName === 'function' ? assistantLifeName(id) : id;
  const planOf = id => {
    try {
      return typeof assistantMasmonPlanOf === 'function' ? assistantMasmonPlanOf(id) : null;
    } catch (_) {
      return null;
    }
  };
  const list = ids.filter(id => {
    const p = planOf(id);
    return p && assistantMasmonTeam(p).length;
  });
  const infoOf = id => {
    try {
      return typeof assistantMasmonTrainRowInfo === 'function' ? assistantMasmonTrainRowInfo(id) : null;
    } catch (_) {
      return null;
    }
  };
  const cur = sel && list.includes(sel) ? sel : list.find(id => (infoOf(id) || {}).canCheer) || list[0] || null;
  React.useEffect(() => {
    if (cur && typeof amgTick === 'function') void amgTick(cur);
  }, [cur]);
  const frame = (children, overlay = null) => React.createElement(AluFrame, {
    title: "マスモン",
    onBack: onBack,
    tab: tab,
    onTab: onTab,
    tabs: tabs,
    overlay: overlay,
    "data-assistant-life-typed-masmon": "1"
  }, children);
  if (!cur) return frame(React.createElement("div", {
    className: "alu-card alu-t",
    "data-assistant-life-masmon-none": true
  }, "仲良くなった助手は、自分のマスモンを育てます。家で助手と話してみましょう。"));
  const p = planOf(cur);
  const team = assistantMasmonTeam(p);
  const t = team.find(x => x.lead) || team[0];
  const m = typeof assistantMasmonMon === 'function' ? assistantMasmonMon(t.monster) : null;
  const info = infoOf(cur);
  const ge = typeof amgOn === 'function' && amgOn() && typeof amgEntryOf === 'function' ? amgEntryOf(cur, t, amgSt || (typeof AMG_STORE !== 'undefined' ? AMG_STORE.state : null)) : null;
  const bars = ge && typeof AMG_STATS !== 'undefined' ? AMG_STATS.map(([k, label]) => [k, label, Math.max(0, Math.min(1, ge.st[k] / AMG_MAX))]) : (() => {
    const st = assistantMasmonStats(t) || {};
    return ASSISTANT_MASMON_STAT_LABEL.map(([k, label]) => [k, label, Math.max(0, Math.min(1, st[k] || 0))]);
  })();
  const waiting = typeof assistantMasmonWaiting === 'function' ? assistantMasmonWaiting(p, save || undefined) : [];
  const waitNext = waiting.slice().sort((a, b) => (a.welcome || 0) - (b.welcome || 0))[0] || null;
  const lv = bondLvOf ? Number(bondLvOf(cur)) : NaN;
  const nextLine = !waitNext ? null : Number.isFinite(lv) && waitNext.welcome > lv ? `🔒 あと仲良し度 ${waitNext.welcome - lv}Lv で、${nameOf(cur)}が次のマスモンを迎えます` : `💗 ${nameOf(cur)}が次のマスモンを迎えられます(「見る」から)`;
  const nowText = info && info.today ? `🔥 今日は${info.today.kind || '修行'}${info.today.main ? `(${info.today.main})` : ''}` : info && info.last ? `📒 前の修行: ${info.last.nick}` : '';
  const short = typeof window !== 'undefined' && window.innerHeight < 500;
  const cheer = () => {
    const pts = () => {
      try {
        const v = typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(cur) : null;
        return Number.isFinite(v) ? v : null;
      } catch (_) {
        return null;
      }
    };
    const before = pts();
    const r = typeof assistantMasmonCheer === 'function' ? assistantMasmonCheer(cur) : {
      ok: false
    };
    const after = pts();
    const gain = before != null && after != null ? Math.max(0, Math.round(after - before)) : r && r.bond || 0;
    if (r && r.ok) setResult({
      line: r.tech ? `${r.nick}の「${r.tech}」の熟練 ${r.from}→${r.to}` : `${r.nick}を応援した`,
      bond: gain,
      left: r.left
    });else setResult({
      line: r && r.why && r.why !== 'off' ? r.why : 'いまは応援できません',
      bond: 0,
      left: null
    });
  };
  const canCheer = !!(info && info.canCheer);
  const cheerWhy = !canCheer && info && info.why ? `📣 応援は、${info.why.replace(/^モンヒロバトルにいるときにできます$/, `${nameOf(cur)}がモンヒロバトルにいるときにできます`)}` : '';
  const resultNode = result ? React.createElement("div", {
    "data-assistant-life-masmon-result": true
  }, React.createElement(AluResult, {
    title: "📣 応援した",
    line: result.line,
    gains: result.bond ? [{
      icon: '💗',
      label: '仲良し度',
      v: result.bond
    }] : [],
    next: {
      label: typeof assistantMasmonTrainWatchOpen === 'function' ? '👀 修行を見る' : '🐾 マスモンに戻る',
      onClick: () => {
        setResult(null);
        if (typeof assistantMasmonTrainWatchOpen === 'function') assistantMasmonTrainWatchOpen(cur);
      }
    },
    onClose: () => setResult(null)
  })) : null;
  const overlay = React.createElement(React.Fragment, null, resultNode, ask && typeof AssistantMasmonAskSheet === 'function' && typeof assistantById === 'function' ? React.createElement(AssistantMasmonAskSheet, {
    who: assistantById(cur),
    from: "welcome",
    onClose: () => setAsk(false)
  }) : null, typeof AssistantMasmonTrainWatchHost === 'function' ? React.createElement(AssistantMasmonTrainWatchHost, null) : null, typeof AssistantMasmonNoteHost === 'function' ? React.createElement(AssistantMasmonNoteHost, null) : null, profileId && typeof AssistantLifeProfileSheet === 'function' ? React.createElement(AssistantLifeProfileSheet, {
    id: profileId,
    bondLevelOf: bondLvOf,
    giftSt: giftSt,
    onMasmon: () => setProfileId(null),
    onClose: () => setProfileId(null)
  }) : null);
  const owner = typeof assistantById === 'function' ? assistantById(cur) : null;
  const tall = typeof window !== 'undefined' && window.innerHeight >= 740 && window.innerWidth < ALU_WIDE_MIN;
  const picBox = short ? 76 : tall ? 'min(58vw, 236px)' : 'min(42vw, 168px)';
  const bare = x => String(x || '').replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');
  const barsNode = React.createElement("div", {
    className: "alu-mm-bars",
    "data-assistant-life-masmon-bars": true,
    style: short ? {
      gridTemplateColumns: '1fr 1fr 1fr',
      marginTop: 4
    } : undefined
  }, bars.map(([k, label, v]) => React.createElement("div", {
    key: k
  }, label, React.createElement("i", null, React.createElement("b", {
    style: {
      width: `${Math.round(v * 100)}%`
    }
  })))));
  return frame(React.createElement(React.Fragment, null, React.createElement("style", null, `.alu-mm-who{flex:none;display:flex;gap:4px;overflow-x:auto;padding:2px 0 4px;scrollbar-width:none}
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
.alu-mm-more .mhg-plate{padding:0 6px;letter-spacing:0;font-size:12.5px}`), React.createElement("div", {
    className: "alu-mm-who",
    "data-assistant-life-masmon-who": true
  }, list.map(id => React.createElement("button", {
    key: id,
    type: "button",
    "aria-label": `${nameOf(id)}のマスモン`,
    "aria-pressed": id === cur,
    "data-assistant-life-masmon-pick": id,
    onClick: () => {
      setSel(id);
      setResult(null);
    }
  }, typeof AssistantFace === 'function' && assistantById(id) ? React.createElement(AssistantFace, {
    who: assistantById(id),
    size: 40
  }) : null))), React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-masmon-card": t.monster,
    style: {
      flex: 'none'
    }
  }, React.createElement("div", {
    className: "alu-mm-hero",
    style: tall ? {
      flexDirection: 'column',
      alignItems: 'center',
      textAlign: 'center'
    } : undefined
  }, React.createElement("button", {
    type: "button",
    className: "alu-mm-pic",
    "aria-label": `${t.nick}を詳しく見る`,
    onClick: () => onSheet && onSheet(cur),
    style: {
      width: picBox,
      height: picBox
    }
  }, typeof AssistantMasmonPic === 'function' ? React.createElement(AssistantMasmonPic, {
    t: t,
    size: short ? 70 : tall ? 212 : 150
  }) : null, owner && typeof AssistantFace === 'function' ? React.createElement("span", {
    className: "own",
    "aria-hidden": "true"
  }, React.createElement(AssistantFace, {
    who: owner,
    size: tall ? 44 : 32,
    accent: owner.accent
  })) : null), React.createElement("div", {
    style: {
      flex: 1,
      minWidth: 0,
      width: tall ? '100%' : undefined
    }
  }, React.createElement("div", {
    className: "alu-n",
    style: {
      color: '#f9a8d4',
      fontWeight: 900
    }
  }, nameOf(cur), "のマスモン"), React.createElement("div", {
    className: "alu-h",
    style: {
      margin: '2px 0 0',
      fontSize: tall ? 22 : 18,
      lineHeight: 1.2,
      overflowWrap: 'anywhere'
    }
  }, t.nick), React.createElement("div", {
    className: "alu-n",
    style: {
      marginTop: 2,
      ...JA_WRAP_STYLE
    }
  }, jaWrap(`${m ? m.name : ''} Lv.${t.lv}`), tall || short ? '・' : React.createElement("br", null), jaWrap(String(t.grow || ''))), nowText ? React.createElement("div", {
    className: "alu-t",
    style: {
      marginTop: 4,
      ...JA_WRAP_STYLE
    }
  }, jaWrap(bare(nowText))) : null, short ? barsNode : null)), short ? null : barsNode), React.createElement(PlateButton, {
    tone: "pink",
    wide: true,
    className: "alu-go-plate",
    style: {
      flex: 'none'
    },
    "data-alu-go": true,
    "data-assistant-life-masmon-go": true,
    onClick: canCheer ? cheer : () => onSheet && onSheet(cur),
    gain: canCheer ? `あと${info.left}回` : ''
  }, canCheer ? `${t.nick}を応援する` : `${nameOf(cur)}のマスモンを見る`), cheerWhy ? React.createElement("div", {
    className: "alu-n",
    style: {
      marginTop: -2,
      ...JA_WRAP_STYLE
    },
    "data-assistant-life-masmon-why": true
  }, jaWrap(bare(cheerWhy))) : null, nextLine ? React.createElement("div", {
    className: "alu-n",
    style: JA_WRAP_STYLE,
    "data-assistant-life-masmon-next": true
  }, jaWrap(bare(nextLine))) : null, React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-assistant-life-masmon-open": "sheet",
    onClick: () => onSheet && onSheet(cur),
    gain: `${team.length}体${waiting.length ? `・まだ${waiting.length}体` : ''}`
  }, "育ち方・編成・デッキ"), (() => {
    const more = [typeof amgpOn === 'function' && amgpOn() && typeof assistantMasmonNoteOpen === 'function' ? React.createElement(PlateButton, {
      key: "note",
      thin: true,
      "data-assistant-life-masmon-open": "note",
      onClick: () => assistantMasmonNoteOpen(cur)
    }, "育成ノート") : null, p.v2 && waiting.length && typeof AssistantMasmonAskSheet === 'function' ? React.createElement(PlateButton, {
      key: "ask",
      thin: true,
      "data-assistant-life-masmon-open": "ask",
      onClick: () => setAsk(true)
    }, "迎えてほしい") : null, typeof AssistantLifeProfileSheet === 'function' && giftSt ? React.createElement(PlateButton, {
      key: "profile",
      thin: true,
      "data-assistant-life-masmon-open": "profile",
      onClick: () => setProfileId(cur)
    }, `${nameOf(cur)}のこと`) : null].filter(Boolean);
    return more.length ? React.createElement("div", {
      className: "alu-mm-more",
      style: {
        '--n': more.length
      }
    }, more) : null;
  })()), overlay);
}
const AssistantLifeMapPlate = ({
  main = false,
  gain = '',
  children,
  style,
  ...rest
}) => React.createElement(PlateButton, _extends({
  thin: true,
  gain: gain,
  style: main ? {
    '--pl-edge': '#f9a8d4',
    '--pl-face': '#4a2340',
    '--pl-face2': '#3b1a33',
    ...(style || {})
  } : style
}, rest), children);
const ASSISTANT_LIFE_MAP_ORDER = Object.freeze(['ranch', 'temple', 'market', 'battle', 'home', 'studio', 'cardroom', 'hill', 'library', 'cafe', 'garden', 'plaza']);
const ASSISTANT_LIFE_MAP_TOWN_ONLY = Object.freeze(['hill', 'library', 'cafe', 'garden', 'plaza']);
const assistantLifeMapClinicOn = () => {
  try {
    return typeof assistantLifeBodyOn === 'function' && assistantLifeBodyOn();
  } catch (_) {
    return false;
  }
};
const assistantLifeMapOrderNow = () => assistantLifeMapClinicOn() ? [...ASSISTANT_LIFE_MAP_ORDER, 'clinic'] : ASSISTANT_LIFE_MAP_ORDER;
const assistantLifeMapTownOnlyNow = () => assistantLifeMapClinicOn() ? [...ASSISTANT_LIFE_MAP_TOWN_ONLY, 'clinic'] : ASSISTANT_LIFE_MAP_TOWN_ONLY;
const ASSISTANT_LIFE_MAP_TOWN = Object.freeze({
  classic: {
    hill: [0.47, 0.115],
    library: [0.72, 0.205],
    cafe: [0.9, 0.29],
    garden: [0.8, 0.44],
    plaza: [0.5, 0.465],
    clinic: [0.62, 0.56]
  },
  halloween: {
    hill: [0.5, 0.085],
    library: [0.7, 0.2],
    cafe: [0.9, 0.27],
    garden: [0.82, 0.45],
    plaza: [0.5, 0.465],
    clinic: [0.62, 0.56]
  },
  halloweenWide: {
    hill: [0.5, 0.17],
    library: [0.62, 0.27],
    cafe: [0.84, 0.22],
    garden: [0.76, 0.4],
    plaza: [0.47, 0.54],
    clinic: [0.84, 0.62]
  }
});
const assistantLifeMapArtOf = src => /halloween-wide/.test(String(src || '')) ? 'halloweenWide' : /halloween/.test(String(src || '')) ? 'halloween' : 'classic';
const ASSISTANT_LIFE_DOING_ICON = Object.freeze({
  snack: '🍰',
  practice: '🎵',
  training: '🥚',
  cards: '🃏',
  walk: '🚶',
  idle: '💭',
  sleep: '💤',
  read: '📖',
  battle: '⚔️',
  checkup: '🏥'
});
const ASSISTANT_LIFE_MAP_ABOUT = Object.freeze({
  home: '家で過ごしている助手。部屋をのぞいて、声をかけられます',
  studio: 'モンヒロビートで練習している助手。いる助手とは、券なしで一緒に遊べます',
  cardroom: 'MFバトルカードの研究をしている助手。いる助手と対戦すると、ごほうびが上がります',
  ranch: 'M/B管理でモンスターを育てている助手',
  temple: '神殿にいる助手',
  battle: 'モンヒロバトルで戦っている助手。いる助手は、マスモンを連れて修行をしています',
  market: 'マーケットにいる助手',
  library: '図書室で本を読んだり、カードを研究したりしている助手',
  cafe: 'おやつ屋さんでおやつを食べている助手',
  hill: 'ひなたの丘でのんびりしている助手',
  garden: '中庭で過ごしている助手',
  plaza: '広場を散歩している助手',
  clinic: '病院で診てもらっている助手。けがや病気が早く治ります'
});
const ASSISTANT_LIFE_MAP_PLACE_ART = Object.freeze({
  home: 'images/home/facility-life.webp',
  studio: 'images/home/facility-beat.webp',
  cardroom: 'images/home/facility-card.webp',
  ranch: 'images/home/facility-management.webp',
  temple: 'images/home/facility-temple.webp',
  battle: 'images/home/facility-battle.webp',
  market: 'images/home/facility-market.webp'
});
const assistantLifeMapAboutShort = place => {
  const t = String(ASSISTANT_LIFE_MAP_ABOUT[place] || '');
  const k = t.indexOf('。');
  return k >= 0 ? t.slice(k + 1).replace(/。$/, '') : '';
};
const ASSISTANT_LIFE_MAP_SHEET_CSS = `.alu-place-head{display:flex;align-items:center;gap:12px;min-height:72px;padding-right:48px}
.alu-place-art{width:72px;height:72px;flex:none;border-radius:14px;object-fit:cover;border:2px solid #ffffff2e;box-shadow:0 3px 0 #0c1020}
.alu-place-row{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;column-gap:10px;row-gap:6px;padding:10px 2px;border-top:1px solid #ffffff14}
.alu-place-row.is-sel{background:#0ea5e91a;border-radius:12px;box-shadow:inset 0 0 0 2px #7dd3fc}
.alu-place-row .acts{display:flex;gap:6px;align-items:center}
.alu-place-row .acts .mhg-plate,.alu-place-row .wide-acts .mhg-plate{font-size:12.5px;padding:0 10px;letter-spacing:0}
.alu-place-row .wide-acts{grid-column:1 / -1;display:grid;gap:6px}
.alu-place-perk{display:flex;align-items:center;gap:10px;margin-top:10px;padding:8px 10px;border-radius:12px;background:#451a03cc;border:2px solid #fcd34d}
.alu-place-perk .mhg-plate{font-size:13px;padding:0 14px}`;
const ASSISTANT_LIFE_MAP_FAC_NAME = Object.freeze({
  management: 'M/B管理',
  temple: '神殿',
  market: 'マーケット',
  battle: 'モンヒロバトル',
  life: '助手ライフ',
  rhythm: 'モンヒロビート',
  card: 'MFバトルカード'
});
const assistantLifeMapSpotWord = place => `${ASSISTANT_LIFE_PLACE_ICON[place] || '📍'} ${place === 'home' ? 'みんなの家' : assistantLifePlaceShow(place)}`;
const assistantLifeMapReadHome = () => {
  const out = {
    w: window.innerWidth,
    h: window.innerHeight,
    vars: {},
    src: 'data/images/home-background.jpg',
    wide: false,
    card: 'mh-home-card-battle raised',
    fromHome: false
  };
  try {
    const rot = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.active();
    const scene = document.querySelector('main.mh-home-scene');
    if (!scene) return out;
    const img = scene.querySelector('.mh-home-background img.mh-home-main');
    if (img && img.getAttribute('src')) {
      out.src = img.getAttribute('src');
      out.wide = !!scene.querySelector('.mh-home-background.is-wide');
    }
    if (rot || !scene.offsetWidth || !scene.offsetHeight) return out;
    out.w = scene.offsetWidth;
    out.h = scene.offsetHeight;
    out.fromHome = true;
  } catch (_) {}
  return out;
};
const ASSISTANT_LIFE_MAP_HEAD = Object.freeze({
  myua_sleep: [0.15, 0.51],
  kiki_sleep: [0.22, 0.60],
  momosuke_sleep: [0.07, 0.58, 1.08],
  atsu_sleep: [0.08, 0.60, 1.25],
  kyuko_sleep: [0.05, 0.52],
  'halloween/myua_sleep': [0.20, 0.51],
  'halloween/kiki_sleep': [0.22, 0.585],
  'halloween/momosuke_sleep': [0.12, 0.58],
  'card-master/myua_sleep': [0.07, 0.39],
  momosuke: [0.065, 0.51, 0.85],
  'halloween/momosuke': [0.065, 0.51, 0.8],
  erubin: [0.01, 0.45]
});
const ASSISTANT_LIFE_MAP_FIT = Object.freeze({
  'stand-normal/sorashido': 0.83,
  'stand-normal/erubin': 0.7,
  sorashido_sleep: 0.82
});
function AssistantLifeMapFig({
  who,
  h,
  sleep,
  spent = false
}) {
  const src0 = assistantFullImage(who, sleep ? 'normal' : 'happy'),
    src = sleep && typeof assistantLifeSleepSrc === 'function' ? assistantLifeSleepSrc(who && who.id, src0) : src0;
  const [box, setBox] = React.useState(() => ASSISTANT_LIFE_STAND_BOX.get(src) || null);
  const [ready, setReady] = React.useState(() => ASSISTANT_LIFE_STAND_BOX.has(src));
  React.useEffect(() => {
    let alive = true;
    setReady(ASSISTANT_LIFE_STAND_BOX.has(src));
    assistantLifeStandBox(src).then(b => {
      if (alive) {
        setBox(b);
        setReady(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [src]);
  const b = box || {
    t: 0,
    b: 1,
    l: 0,
    r: 1,
    ar: 0.6
  };
  const face0 = typeof assistantLifeStandFace === 'function' ? assistantLifeStandFace(who && who.id, src) : null;
  const headKey = String(src || '').replace(/[?#].*$/, '').replace(/^.*assistant\//, '').replace(/\.(?:png|webp)$/i, '').replace(/_(?!sleep$)[a-z]+$/i, '');
  const head = ASSISTANT_LIFE_MAP_HEAD[headKey] || null;
  const topChin = head ? {
    top: head[0],
    chin: head[1]
  } : face0 && Number.isFinite(face0.top) && (Number.isFinite(face0.chin) || face0.head) ? {
    top: face0.top,
    chin: face0.head ? 1 : face0.chin
  } : null;
  const face = face0 && topChin && typeof ASSISTANT_LIFE_STAND_EC === 'number' ? {
    ...face0,
    top: topChin.top,
    m: (topChin.chin - topChin.top) / (ASSISTANT_LIFE_STAND_EC * ASSISTANT_LIFE_STAND_FACE_LEN),
    fit: head && head[2] || ASSISTANT_LIFE_MAP_FIT[headKey] || 1
  } : face0;
  const rule = box && face && typeof assistantLifeStandRule === 'function' ? assistantLifeStandRule({
    face,
    box,
    F: h * 0.5 / ASSISTANT_LIFE_STAND_FACE_LEN,
    topY: h * Math.max(0.25, Math.min(0.38, (face.above || 0) * 0.4)),
    cx: 0
  }) : null;
  const ih = rule ? rule.height : h / Math.max(0.2, b.b - b.t),
    iw = rule ? rule.width : ih * (b.ar || 0.6);
  const w = Math.round(Math.min((b.r - b.l) * iw, h * 0.78));
  const cx = (b.l + b.r) / 2 * iw;
  const top = rule ? rule.top : -b.t * ih;
  const mask = 'linear-gradient(#000 74%,transparent)';
  return React.createElement("span", {
    className: "relative block shrink-0",
    style: {
      width: w,
      height: h,
      visibility: ready ? undefined : 'hidden'
    }
  }, React.createElement("span", {
    className: "absolute inset-0 overflow-hidden",
    style: {
      WebkitMaskImage: mask,
      maskImage: mask
    },
    "data-assistant-life-map-fig": true
  }, React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    style: {
      position: 'absolute',
      height: ih,
      width: iw,
      maxWidth: 'none',
      objectFit: 'contain',
      top,
      left: w / 2 - cx,
      filter: sleep ? 'brightness(.62) saturate(.7)' : 'drop-shadow(0 2px 3px #0009)'
    }
  }), sleep && typeof AssistantLifeSleepEyes === 'function' && React.createElement(AssistantLifeSleepEyes, {
    pid: who && who.id,
    src: src,
    w: iw,
    h: ih,
    style: {
      left: w / 2 - cx,
      top,
      filter: 'brightness(.62) saturate(.7)'
    }
  })), sleep && typeof AssistantLifeSleepGlassesPut === 'function' && React.createElement(AssistantLifeSleepGlassesPut, {
    pid: who && who.id,
    src: src,
    gw: w * 0.42,
    style: {
      left: w * 0.72,
      top: h * 0.56,
      filter: 'brightness(.7) saturate(.8)'
    }
  }), sleep && React.createElement("span", {
    className: "absolute right-0 top-0 text-[10px]",
    "aria-hidden": "true"
  }, "💤"), spent && typeof AssistantLifeSpentMark === 'function' && React.createElement(AssistantLifeSpentMark, {
    size: Math.round(h * 0.5)
  }));
}
function AssistantLifeMapViewRow({
  id,
  place,
  town = false,
  w = null
}) {
  const a = assistantById(id);
  if (!a) return null;
  const d = w && ASSISTANT_LIFE_DOINGS[w.doing];
  return React.createElement("div", {
    className: "mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/85 p-2",
    "data-assistant-life-map-sheet-who": id,
    "data-assistant-life-map-view-row": true
  }, React.createElement("span", {
    className: "shrink-0"
  }, React.createElement(AssistantFace, {
    who: a,
    size: 36
  })), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[13px] font-black text-white",
    style: JA_WRAP_STYLE
  }, a.name), React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, town ? jaWrap(`${assistantLifeMapSpotWord(place)}で `) : '', w && ASSISTANT_LIFE_DOING_ICON[w.doing], " ", jaWrap(d ? d.label : '過ごしている'))));
}
function AssistantLifeMapRow({
  id,
  place,
  town = false,
  life,
  selected = false,
  cheerMsg = null,
  setCheerMsg = () => {},
  close = () => {},
  onRoom = null,
  onBeat = null,
  onCard = null,
  noSuccess = false,
  plate = false,
  hereIds = null
}) {
  const a = assistantById(id);
  if (!a) return null;
  const w = assistantLifeWhereOf(life, id);
  const d = w && ASSISTANT_LIFE_DOINGS[w.doing];
  const withNames = w && w.with && w.with.length ? `${w.with.map(assistantLifeName).join('・')}と` : 'ひとりで';
  const spent = place === 'cardroom' && typeof assistantLifeCardSpent === 'function' ? assistantLifeCardSpent(id) : null;
  let ti = null;
  if (place === 'battle') {
    try {
      ti = typeof assistantMasmonTrainRowInfo === 'function' ? assistantMasmonTrainRowInfo(id) : null;
    } catch (_) {
      ti = null;
    }
  }
  let bi = null;
  if (place === 'battle') {
    try {
      bi = typeof assistantMasmonBattleRowInfo === 'function' && typeof assistantMasmonBattleOpen === 'function' ? assistantMasmonBattleRowInfo(id) : null;
    } catch (_) {
      bi = null;
    }
  }
  const battleBtn = bi && React.createElement("button", {
    type: "button",
    disabled: !!bi.disabled,
    title: bi.disabled ? bi.why || '' : bi.sub || '',
    "data-assistant-life-map-act": "masmon-battle",
    onClick: () => {
      close();
      try {
        assistantMasmonBattleOpen({
          assistantId: id,
          from: 'place'
        });
      } catch (_) {}
    },
    className: "rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 min-h-[44px] px-2 py-1 text-[12px] font-black text-white active:scale-95 disabled:opacity-50",
    style: JA_LABEL_STYLE
  }, jaWrap(String(bi.label || '⚔ マスモンで対戦(β)').replace('で対戦', 'で\u200B対戦')));
  let si = null;
  if (place === 'battle' && !noSuccess) {
    try {
      si = typeof assistantLifeSuccessRowInfo === 'function' ? assistantLifeSuccessRowInfo(id) : null;
    } catch (_) {
      si = null;
    }
  }
  const successBtn = si && React.createElement("button", {
    type: "button",
    title: si.sub,
    "data-assistant-life-map-act": "monhero-success",
    onClick: () => {
      close();
      try {
        assistantLifeSuccessOpen({
          assistantId: id,
          from: 'place'
        });
      } catch (_) {}
    },
    className: "w-full rounded-xl bg-gradient-to-r from-emerald-600 to-lime-600 min-h-[44px] px-2 py-1 text-[12px] font-black text-white active:scale-95"
  }, React.createElement("span", {
    style: JA_LABEL_STYLE
  }, jaWrap(si.label)), React.createElement("span", {
    className: "block text-[10px] font-bold text-emerald-50",
    style: JA_LABEL_STYLE
  }, jaWrap(si.sub)));
  const tiLine = ti && (ti.today ? `🥋 今日の修行: ${ti.today.nick} ― ${ti.today.kindText || ti.today.kind}${ti.today.learned ? ` NEW 新しい技「${ti.today.learned}」を覚えた` : ''}${ti.today.main ? ` 技の熟練度 ${ti.today.main} +${ti.today.gain}` : ''}` : '🥋 今日はまだ修行していません');
  if (plate) {
    const locked = typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id);
    let rinfo = null;
    if (place === 'ranch') {
      try {
        rinfo = typeof assistantMasmonRanchRowInfo === 'function' ? assistantMasmonRanchRowInfo(id) : null;
      } catch (_) {
        rinfo = null;
      }
    }
    const together = !!(w && w.with && w.with.length && hereIds && w.with.every(x => hereIds.includes(x)));
    const doingLine = `${town ? `${assistantLifePlaceShow(place)}で ` : ''}${together ? '' : withNames}${d ? d.label : '過ごしている'}${w && w.reason === 'lonely' ? '(さみしそう)' : ''}`;
    const trainLine = ti && (ti.today ? `今日の修行: ${ti.today.nick} ${ti.today.kindText || ti.today.kind}${ti.today.learned ? `・新しい技「${ti.today.learned}」` : ''}${ti.today.main ? `・${ti.today.main} 熟練 +${ti.today.gain}` : ''}` : '今日はまだ修行していません');
    return React.createElement("div", {
      key: id,
      className: `alu-place-row${selected ? ' is-sel' : ''}`,
      "data-assistant-life-map-sheet-selected": selected ? '1' : undefined,
      "data-assistant-life-map-sheet-who": id,
      "data-assistant-life-map-sheet-at": place
    }, React.createElement("span", {
      style: locked ? {
        filter: 'grayscale(.55) brightness(.85)'
      } : undefined
    }, React.createElement(AssistantFace, {
      who: a,
      size: 44,
      accent: a.accent
    })), React.createElement("div", {
      className: "min-w-0"
    }, React.createElement("p", {
      className: "text-[13px] font-black leading-tight text-white",
      style: JA_WRAP_STYLE
    }, a.name, spent && React.createElement("span", {
      className: "ml-1.5 rounded bg-slate-200 px-1 text-[10px] font-black text-slate-900",
      "data-assistant-life-map-sheet-spent": true
    }, "ごほうび済み")), React.createElement("p", {
      className: "mt-0.5 text-[11px] font-bold leading-snug text-slate-300",
      style: JA_WRAP_STYLE
    }, jaWrap(doingLine)), rinfo && React.createElement("p", {
      className: "text-[11px] font-bold leading-snug text-lime-200",
      style: JA_WRAP_STYLE,
      "data-assistant-life-map-ranch-ask": true
    }, jaWrap(rinfo.used && rinfo.last && rinfo.last.rows[0] ? `${rinfo.last.nick} ${amgrStatName(rinfo.last.rows[0].k)} ${rinfo.last.rows[0].from} → ${rinfo.last.rows[0].to}` : `「${typeof assistantMasmonRanchAskText === 'function' ? assistantMasmonRanchAskText(id, rinfo.ask, rinfo.abs) : `${rinfo.ask.nick}の${rinfo.ask.stat}を鍛えたいな`}」`)), trainLine && React.createElement("p", {
      className: "text-[11px] font-bold leading-snug text-emerald-200",
      style: JA_WRAP_STYLE,
      "data-assistant-life-map-train-line": id
    }, jaWrap(trainLine)), spent && React.createElement("p", {
      className: "text-[11px] font-bold leading-snug text-amber-200",
      style: JA_WRAP_STYLE,
      "data-assistant-life-map-sheet-next": true
    }, jaWrap(typeof cardLifeSpentText === 'function' ? cardLifeSpentText(spent) : 'ごほうびアップは次の時間帯から'))), React.createElement("div", {
      className: "acts"
    }, locked ? React.createElement(AssistantLifeMapPlate, {
      "data-assistant-life-map-act": "town",
      onClick: () => {
        close();
        if (typeof assistantLifeShowTownPerson === 'function') assistantLifeShowTownPerson(id);
      }
    }, "町の人") : React.createElement(React.Fragment, null, place === 'studio' && typeof onBeat === 'function' && typeof ASSISTANT_LIFE_LINKS !== 'undefined' && typeof ASSISTANT_LIFE_LINKS.beatInvite === 'function' && React.createElement(AssistantLifeMapPlate, {
      main: true,
      "data-assistant-life-map-act": "beat",
      onClick: () => {
        close();
        onBeat(id);
      }
    }, "遊ぶ"), place === 'cardroom' && !spent && typeof onCard === 'function' && typeof ASSISTANT_LIFE_LINKS !== 'undefined' && typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && React.createElement(AssistantLifeMapPlate, {
      main: true,
      "data-assistant-life-map-act": "card",
      onClick: () => {
        close();
        onCard(id);
      }
    }, "対戦"), rinfo && typeof assistantMasmonRanchOpen === 'function' && React.createElement(AssistantLifeMapPlate, {
      main: !rinfo.used,
      disabled: rinfo.used,
      title: `${rinfo.ask.nick}の${rinfo.ask.stat}を鍛えたい`,
      "data-assistant-life-map-act": "ranch-ticket",
      onClick: () => {
        close();
        try {
          assistantMasmonRanchOpen(id);
        } catch (_) {}
      }
    }, rinfo.used ? 'チケット済み' : 'チケット'), React.createElement(AssistantLifeMapPlate, {
      "data-assistant-life-map-act": "room",
      onClick: () => {
        if (typeof onRoom === 'function') onRoom(id);
      }
    }, "部屋へ"))), (ti || bi && !locked) && React.createElement("div", {
      className: "wide-acts",
      style: {
        gridTemplateColumns: ti ? bi ? '1fr 1fr 1fr' : '1fr 1fr' : '1fr'
      },
      "data-assistant-life-map-train-acts": ti ? id : undefined
    }, ti && React.createElement(AssistantLifeMapPlate, {
      "data-assistant-life-map-act": "train-watch",
      onClick: () => {
        try {
          assistantMasmonTrainWatchOpen(id);
        } catch (_) {}
      }
    }, "修行を見る"), ti && React.createElement(AssistantLifeMapPlate, {
      "data-assistant-life-map-act": "cheer",
      disabled: !ti.canCheer,
      title: ti.why || '',
      gain: `${ti.perDay - ti.left}/${ti.perDay}`,
      onClick: () => {
        let r = null;
        try {
          r = assistantMasmonCheer(id);
        } catch (_) {
          r = null;
        }
        setCheerMsg(r && r.ok ? {
          id,
          text: `${r.nick} ${r.tech} 熟練 +1・仲良し度 +${r.bond}`
        } : {
          id,
          text: r && r.why || ti.why || ''
        });
      }
    }, "応援"), bi && React.createElement(AssistantLifeMapPlate, {
      disabled: !!bi.disabled,
      title: bi.disabled ? bi.why || '' : bi.sub || '',
      "data-assistant-life-map-act": "masmon-battle",
      onClick: () => {
        close();
        try {
          assistantMasmonBattleOpen({
            assistantId: id,
            from: 'place'
          });
        } catch (_) {}
      }
    }, String(bi.label || 'マスモンで対戦(β)').replace(/^[^\p{L}\p{N}]+\s*/u, '').replace(/^マスモンで対戦.*$/, '対戦(β)'))), si && React.createElement("div", {
      className: "wide-acts"
    }, React.createElement(AssistantLifeMapPlate, {
      title: si.sub,
      "data-assistant-life-map-act": "monhero-success",
      onClick: () => {
        close();
        try {
          assistantLifeSuccessOpen({
            assistantId: id,
            from: 'place'
          });
        } catch (_) {}
      }
    }, String(si.label).replace(/^[^\p{L}\p{N}]+\s*/u, ''))), ti && !ti.canCheer && ti.why && React.createElement("p", {
      className: "col-span-3 text-[11px] font-bold text-slate-400",
      "data-assistant-life-map-cheer-why": id,
      style: JA_WRAP_STYLE
    }, jaWrap(ti.why)), cheerMsg && cheerMsg.id === id && cheerMsg.text && React.createElement("p", {
      className: "col-span-3 rounded-lg bg-emerald-900/70 px-2 py-1 text-[11px] font-black text-emerald-100",
      "data-assistant-life-map-cheer-msg": id,
      style: JA_WRAP_STYLE
    }, jaWrap(cheerMsg.text)));
  }
  return React.createElement("div", {
    key: id,
    className: `mt-2 flex flex-wrap items-center gap-2 rounded-2xl border bg-slate-900/85 p-2 ${selected ? "border-sky-300 ring-2 ring-sky-300/70" : "border-white/10"}`,
    "data-assistant-life-map-sheet-selected": selected ? "1" : undefined,
    "data-assistant-life-map-sheet-who": id,
    "data-assistant-life-map-sheet-at": place
  }, React.createElement("span", {
    className: "shrink-0",
    style: typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id) ? {
      filter: 'grayscale(.55) brightness(.85)'
    } : undefined
  }, React.createElement(AssistantFace, {
    who: a,
    size: 36,
    accent: a.accent
  })), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[13px] font-black text-white",
    style: JA_WRAP_STYLE
  }, a.name, spent && React.createElement("span", {
    className: "ml-1 rounded-full bg-slate-200 px-1.5 text-[9.5px] font-black text-slate-900",
    "data-assistant-life-map-sheet-spent": true
  }, "済 ごほうび済み")), React.createElement("p", {
    className: "text-[10.5px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, town ? jaWrap(`${assistantLifeMapSpotWord(place)}で `) : '', w && ASSISTANT_LIFE_DOING_ICON[w.doing], " ", jaWrap(`${withNames}${d ? d.label : '過ごしている'}${w && w.reason === 'lonely' ? '(さみしそう)' : ''}`)), place === 'ranch' && (() => {
    let x = null;
    try {
      x = typeof assistantMasmonRanchRowInfo === 'function' ? assistantMasmonRanchRowInfo(id) : null;
    } catch (_) {
      x = null;
    }
    return x ? React.createElement("p", {
      className: "text-[10.5px] font-bold text-lime-200",
      style: JA_WRAP_STYLE,
      "data-assistant-life-map-ranch-ask": true
    }, jaWrap(x.used && x.last && x.last.rows[0] ? `✓ ${x.last.nick} ${amgrStatName(x.last.rows[0].k)} ${x.last.rows[0].from} → ${x.last.rows[0].to}` : `「${typeof assistantMasmonRanchAskText === 'function' ? assistantMasmonRanchAskText(id, x.ask, x.abs) : `${x.ask.nick}の${x.ask.stat}を鍛えたいな`}」`)) : null;
  })(), tiLine && React.createElement("p", {
    className: "text-[10.5px] font-bold text-emerald-200",
    style: JA_WRAP_STYLE,
    "data-assistant-life-map-train-line": id
  }, jaWrap(tiLine)), spent && React.createElement("p", {
    className: "text-[10.5px] font-bold text-amber-200",
    style: JA_WRAP_STYLE,
    "data-assistant-life-map-sheet-next": true
  }, jaWrap(typeof cardLifeSpentText === 'function' ? cardLifeSpentText(spent) : '🃏 ごほうびアップは次の時間帯から'))), typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id) ? React.createElement("div", {
    className: "flex shrink-0 flex-col gap-1"
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-map-act": "town",
    onClick: () => {
      close();
      if (typeof assistantLifeShowTownPerson === 'function') assistantLifeShowTownPerson(id);
    },
    className: "rounded-xl border border-slate-400/60 min-h-[44px] px-3 py-1 text-[12px] font-black text-slate-100 active:scale-95"
  }, "🔒 町の人 ›")) : React.createElement("div", {
    className: "flex shrink-0 flex-col gap-1"
  }, place === 'studio' && typeof onBeat === 'function' && typeof ASSISTANT_LIFE_LINKS !== 'undefined' && typeof ASSISTANT_LIFE_LINKS.beatInvite === 'function' && React.createElement("button", {
    type: "button",
    "data-assistant-life-map-act": "beat",
    onClick: () => {
      close();
      onBeat(id);
    },
    className: "rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 min-h-[44px] px-3 py-1 text-[12px] font-black text-white active:scale-95"
  }, "🎵 一緒に遊ぶ"), place === 'cardroom' && !spent && typeof onCard === 'function' && typeof ASSISTANT_LIFE_LINKS !== 'undefined' && typeof ASSISTANT_LIFE_LINKS.cardInvite === 'function' && React.createElement("button", {
    type: "button",
    "data-assistant-life-map-act": "card",
    onClick: () => {
      close();
      onCard(id);
    },
    className: "rounded-xl bg-gradient-to-r from-blue-700 to-violet-700 min-h-[44px] px-3 py-1 text-[12px] font-black text-white active:scale-95"
  }, "🃏 対戦する"), place === 'ranch' && (() => {
    let info = null;
    try {
      info = typeof assistantMasmonRanchRowInfo === 'function' ? assistantMasmonRanchRowInfo(id) : null;
    } catch (_) {
      info = null;
    }
    if (!info || typeof assistantMasmonRanchOpen !== 'function') return null;
    return React.createElement("button", {
      type: "button",
      disabled: info.used,
      title: `${info.ask.nick}の${info.ask.stat}を鍛えたい`,
      "data-assistant-life-map-act": "ranch-ticket",
      onClick: () => {
        close();
        try {
          assistantMasmonRanchOpen(id);
        } catch (_) {}
      },
      className: `rounded-xl min-h-[44px] px-3 py-1 text-[12px] font-black active:scale-95 ${info.used ? 'border border-slate-500/60 text-slate-300' : 'bg-gradient-to-r from-emerald-600 to-lime-600 text-white'}`
    }, info.used ? '✓ チケット済み' : '🎫 チケットを使う');
  })(), place === 'battle' && !ti && battleBtn, React.createElement("button", {
    type: "button",
    "data-assistant-life-map-act": "room",
    onClick: () => {
      if (typeof onRoom === 'function') onRoom(id);
    },
    className: "rounded-xl border border-pink-300/60 min-h-[44px] px-3 py-1 text-[12px] font-black text-pink-100 active:scale-95"
  }, "🏡 部屋へ ›")), ti && React.createElement("div", {
    className: "grid w-full gap-1",
    style: {
      gridTemplateColumns: battleBtn ? '1fr 1fr 1fr' : '1fr 1fr'
    },
    "data-assistant-life-map-train-acts": id
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-map-act": "train-watch",
    onClick: () => {
      try {
        assistantMasmonTrainWatchOpen(id);
      } catch (_) {}
    },
    className: "rounded-xl bg-sky-700 min-h-[44px] px-1 py-1 text-[12px] font-black text-white active:scale-95",
    style: JA_LABEL_STYLE
  }, jaWrap('👀 修行を見る')), React.createElement("button", {
    type: "button",
    "data-assistant-life-map-act": "cheer",
    disabled: !ti.canCheer,
    title: ti.why || '',
    onClick: () => {
      let r = null;
      try {
        r = assistantMasmonCheer(id);
      } catch (_) {
        r = null;
      }
      setCheerMsg(r && r.ok ? {
        id,
        text: `📣 ${r.nick} ${r.tech} 熟練 +1・💗 +${r.bond}`
      } : {
        id,
        text: r && r.why || ti.why || ''
      });
    },
    className: "rounded-xl bg-emerald-700 min-h-[44px] px-1 py-1 text-[12px] font-black leading-tight text-white active:scale-95 disabled:opacity-50",
    style: JA_LABEL_STYLE
  }, jaWrap('📣 応援する'), React.createElement("span", {
    className: "block text-[10px] font-bold"
  }, "今日", ti.perDay - ti.left, "/", ti.perDay)), battleBtn), successBtn, ti && !ti.canCheer && ti.why && React.createElement("p", {
    className: "w-full text-[10.5px] font-bold text-slate-300",
    "data-assistant-life-map-cheer-why": id,
    style: JA_WRAP_STYLE
  }, jaWrap(ti.why)), cheerMsg && cheerMsg.id === id && cheerMsg.text && React.createElement("p", {
    className: "w-full rounded-lg bg-emerald-900/70 px-2 py-1 text-[11px] font-black text-emerald-100",
    "data-assistant-life-map-cheer-msg": id,
    style: JA_WRAP_STYLE
  }, jaWrap(cheerMsg.text)));
}
function AssistantLifeBattleHall({
  metIds
}) {
  const st = useAssistantLifeNow(metIds);
  const [cheerMsg, setCheerMsg] = React.useState(null);
  const [, redraw] = React.useState(0);
  React.useEffect(() => {
    const stores = [typeof ASSISTANT_MASMON_STORE !== 'undefined' ? ASSISTANT_MASMON_STORE : null, typeof AMGC_STORE !== 'undefined' ? AMGC_STORE : null].filter(Boolean);
    const f = () => redraw(n => n + 1);
    for (const x of stores) {
      try {
        x.subs.add(f);
        if (!x.loaded && typeof x.load === 'function') void x.load().then(f).catch(() => {});
      } catch (_) {}
    }
    return () => {
      for (const x of stores) {
        try {
          x.subs.delete(f);
        } catch (_) {}
      }
    };
  }, []);
  if (typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled() || !st.loaded || st.open) return null;
  const life = st.life;
  if (!life || life.abs !== assistantLifeSlotAt().abs) return null;
  const met = new Set((metIds || []).filter(id => ASSISTANT_LIFE_PREFS[id]));
  const ids = ASSISTANT_LIFE_HOUSE_ORDER.filter(id => {
    if (!met.has(id)) return false;
    const w = assistantLifeWhereOf(life, id);
    return !!w && w.place === 'battle';
  });
  if (!ids.length) return null;
  return React.createElement("section", {
    "data-assistant-life-battle-hall": ids.length,
    className: "mhms-glass rounded-2xl border border-amber-300/50 bg-slate-950/70 p-2 text-white"
  }, typeof AssistantMasmonTrainWatchHost === 'function' && React.createElement(AssistantMasmonTrainWatchHost, null), React.createElement("p", {
    className: "text-[12px] font-black text-amber-200",
    style: JA_WRAP_STYLE
  }, jaWrap('🏡 いまモンヒロバトルにいる助手')), ids.map(id => React.createElement(AssistantLifeMapRow, {
    key: id,
    id: id,
    place: "battle",
    life: life,
    cheerMsg: cheerMsg,
    setCheerMsg: setCheerMsg,
    noSuccess: typeof homeV2At !== 'function' || homeV2At(),
    onRoom: rid => {
      try {
        ASSISTANT_LIFE_STORE.set({
          open: true,
          focus: rid
        });
      } catch (_) {}
    }
  })));
}
function AssistantLifeTownMap({
  life,
  ids,
  onPick,
  onView = null,
  onBeat = null,
  onCard = null,
  onGo = null,
  onBack,
  list = null,
  nav = null,
  land = false,
  initialPlace = null,
  initialAssistantId = null,
  initialKey = 0,
  friendView = null,
  typedBox = null
}) {
  const [homeRaw, setHome] = React.useState(() => assistantLifeMapReadHome());
  const home = typedBox ? {
    ...homeRaw,
    w: typedBox.w,
    h: typedBox.h,
    fromHome: false
  } : homeRaw;
  const typedScrollRef = React.useRef(null);
  React.useEffect(() => {
    if (!typedBox || !typedBox.scrollH || !typedBox.focus) return undefined;
    const t = setTimeout(() => {
      const box = typedScrollRef.current;
      const el = box && box.querySelector(`[data-assistant-life-map-place="${typedBox.focus}"]`);
      if (!el) return;
      const br = box.getBoundingClientRect(),
        er = el.getBoundingClientRect();
      box.scrollTop = Math.max(0, box.scrollTop + (er.top - br.top) - (box.clientHeight / 2 - er.height / 2 - 24));
      if (typedBox.scrollX) box.scrollLeft = Math.max(0, box.scrollLeft + (er.left - br.left) - (box.clientWidth / 2 - er.width / 2));
    }, 450);
    return () => clearTimeout(t);
  }, [typedBox && typedBox.focus, typedBox && typedBox.scrollH]);
  const [sheet, setSheet] = React.useState(() => initialPlace && assistantLifeMapOrderNow().includes(initialPlace) ? initialPlace : null);
  React.useEffect(() => {
    if (initialKey && initialPlace && assistantLifeMapOrderNow().includes(initialPlace)) setSheet(initialPlace);
  }, [initialKey]);
  const [cheerMsg, setCheerMsg] = React.useState(null);
  const sceneRef = React.useRef(null);
  const listRef = React.useRef(null);
  React.useEffect(() => {
    const re = () => setHome(prev => {
      const n = assistantLifeMapReadHome();
      return JSON.stringify(prev) === JSON.stringify(n) ? prev : n;
    });
    const t = setInterval(re, 1000);
    window.addEventListener('resize', re);
    return () => {
      clearInterval(t);
      window.removeEventListener('resize', re);
    };
  }, []);
  const whereOf = id => friendView ? friendView.whereOf(id) : assistantLifeWhereOf(life, id);
  const ro = !!friendView;
  const at = {};
  for (const id of ASSISTANT_LIFE_HOUSE_ORDER) {
    if (!ids.includes(id)) continue;
    const w = whereOf(id);
    if (ro && !(w && ASSISTANT_LIFE_PLACE_ICON[w.place])) continue;
    const p = w && ASSISTANT_LIFE_PLACE_ICON[w.place] ? w.place : 'home';
    (at[p] = at[p] || []).push(id);
  }
  const art = assistantLifeMapArtOf(home.src);
  const small = home.h < 500;
  const figH = home.h < 360 ? 30 : small ? 34 : 42;
  const keepPeople = home.h < 360;
  const packSig = `${home.w}x${home.h}:${Object.entries(at).map(([p, list]) => `${p}=${list.join('.')}`).join(';')}`;
  const [packed, setPacked] = React.useState({
    sig: '',
    places: []
  });
  const packedNow = packed.sig === packSig ? packed.places : [];
  React.useLayoutEffect(() => {
    const S = sceneRef.current;
    if (!S) return undefined;
    const place = () => {
      const sr = S.getBoundingClientRect();
      const rel = r => ({
        left: r.left - sr.left,
        top: r.top - sr.top,
        right: r.right - sr.left,
        bottom: r.bottom - sr.top,
        width: r.width,
        height: r.height
      });
      const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      const bar = S.querySelector('[data-assistant-life-map-bar]');
      const topMin = bar ? rel(bar.getBoundingClientRect()).bottom + 2 : 2;
      const hint = S.querySelector('[data-assistant-life-map-hint]');
      const obs = [];
      if (hint) obs.push(rel(hint.getBoundingClientRect()));
      const tagOf = el => el.classList.contains('mh-home-facility') ? el.querySelector(':scope > span') || el : el;
      for (const el of S.querySelectorAll('[data-assistant-life-map-place]')) {
        if (el.hasAttribute('data-assistant-life-map-town')) continue;
        obs.push(rel(tagOf(el).getBoundingClientRect()));
      }
      for (const el of S.querySelectorAll('[data-assistant-life-map-perk]')) obs.push(rel(el.getBoundingClientRect()));
      const W = S.clientWidth,
        H = S.clientHeight;
      const inside = q => q.left >= 3 && q.right <= W - 3 && q.top >= topMin && q.bottom <= H - 3;
      const best = cands => cands.find(q => inside(q) && obs.every(o => !hit(q, o))) || cands.filter(inside).sort((a, b) => obs.reduce((s, o) => s + area(a, o), 0) - obs.reduce((s, o) => s + area(b, o), 0))[0] || cands[0];
      const free = q => inside(q) && obs.every(o => !hit(q, o));
      const setScale = (c, sc) => {
        c.style.transformOrigin = '0 0';
        c.style.transform = sc === 1 ? '' : `scale(${sc})`;
      };
      const put = (el, l, t) => {
        el.style.left = `${Math.round(l)}px`;
        el.style.top = `${Math.round(t)}px`;
        el.style.visibility = '';
      };
      const img = S.querySelector('.mh-home-background img.mh-home-main');
      let ib = null;
      if (img && img.naturalWidth) {
        const r = rel(img.getBoundingClientRect()),
          nw = img.naturalWidth,
          nh = img.naturalHeight;
        const k = getComputedStyle(img).objectFit === 'cover' ? Math.max(r.width / nw, r.height / nh) : Math.min(r.width / nw, r.height / nh);
        ib = {
          x: r.left + (r.width - nw * k) / 2,
          y: r.top + (r.height - nh * k) / 2,
          w: nw * k,
          h: nh * k
        };
      }
      const soft = [];
      if (ib) for (const el of S.querySelectorAll('[data-assistant-life-map-town]')) {
        const pos = (ASSISTANT_LIFE_MAP_TOWN[art] || ASSISTANT_LIFE_MAP_TOWN.classic)[el.getAttribute('data-assistant-life-map-place')];
        if (!pos) continue;
        const x = ib.x + ib.w * pos[0],
          y = ib.y + ib.h * pos[1],
          w = el.offsetWidth / 2 + 4,
          h = el.offsetHeight / 2 + 4;
        soft.push({
          left: x - w,
          right: x + w,
          top: y - h,
          bottom: y + h
        });
      }
      const crowdEls = [...S.querySelectorAll('[data-assistant-life-map-crowd]')];
      const byMany = crowdEls.map((el, i) => ({
        el,
        i
      })).sort((x, y) => y.el.children.length - x.el.children.length || x.i - y.i).map(x => x.el);
      const obsBase = obs.slice();
      let packNow = [];
      const layCrowds = list => {
        obs.length = 0;
        obs.push(...obsBase);
        packNow = [];
        let bad = 0;
        for (const c of list) {
          const k = c.getAttribute('data-assistant-life-map-crowd');
          const anchor = S.querySelector(`[data-assistant-life-map-place="${k}"]`);
          if (!anchor || anchor.hasAttribute('data-assistant-life-map-town')) continue;
          const a = rel(tagOf(anchor).getBoundingClientRect());
          let q = null;
          for (const sc of keepPeople ? [1] : [1, 0.8, 0.66]) {
            const w = c.offsetWidth * sc,
              h = c.offsetHeight * sc,
              cx = (a.left + a.right) / 2,
              cy = (a.top + a.bottom) / 2;
            const box = (l, t) => ({
              left: l,
              top: t,
              right: l + w,
              bottom: t + h,
              width: w,
              height: h
            });
            const clampX = l => Math.max(3, Math.min(W - 3 - w, l));
            const cands = [];
            const shifts = [0, -24, 24, -48, 48, -72, 72, -96, 96];
            for (let d = 104; d <= 144; d += 8) shifts.push(-d, d);
            for (const s of shifts) {
              cands.push(box(clampX(cx - w / 2 + s), a.top - h - 1));
              cands.push(box(clampX(cx - w / 2 + s), a.bottom + 1));
            }
            for (const s of [0, -16, 16, -32, 32, -48, 48]) {
              cands.push(box(a.right + 2, cy - h / 2 + s));
              cands.push(box(a.left - w - 2, cy - h / 2 + s));
            }
            q = cands.find(x => free(x) && soft.every(o => !hit(x, o))) || best(cands);
            setScale(c, sc);
            if (free(q)) break;
          }
          if (keepPeople && !free(q) && c.children.length >= 3 && c.children.length <= 4) packNow.push(k);
          if (!free(q)) bad++;
          put(c, q.left, q.top);
          obs.push(q);
        }
        return bad;
      };
      const badA = layCrowds(crowdEls);
      if (badA > 0) {
        const badB = layCrowds(byMany);
        if (badB >= badA) layCrowds(crowdEls);
      }
      if (packNow.length) setPacked(prev => {
        const base = prev.sig === packSig ? prev.places : [];
        const add = packNow.filter(x => !base.includes(x));
        return add.length ? {
          sig: packSig,
          places: [...base, ...add]
        } : prev;
      });
      const towns = [...S.querySelectorAll('[data-assistant-life-map-town]')].map(el => ({
        el,
        k: el.getAttribute('data-assistant-life-map-place')
      })).map(t => ({
        ...t,
        c: S.querySelector(`[data-assistant-life-map-crowd="${t.k}"]`)
      })).sort((x, y) => (y.c ? 1 : 0) - (x.c ? 1 : 0));
      const layTowns = (list, ob) => {
        const outs = [],
          missK = [];
        let miss = 0;
        const free = q => inside(q) && ob.every(o => !hit(q, o));
        const best = cands => cands.find(free) || cands.filter(inside).sort((a, b) => ob.reduce((s2, o) => s2 + area(a, o), 0) - ob.reduce((s2, o) => s2 + area(b, o), 0))[0] || cands[0];
        for (const {
          el,
          k,
          c
        } of list) {
          const pos = (ASSISTANT_LIFE_MAP_TOWN[art] || ASSISTANT_LIFE_MAP_TOWN.classic)[k];
          if (!ib || !pos) {
            outs.push({
              el,
              c,
              hide: true
            });
            continue;
          }
          const tw = el.offsetWidth,
            th = el.offsetHeight;
          const px = ib.x + ib.w * pos[0],
            py = ib.y + ib.h * pos[1];
          const ring = (x0, y0, w, h, far) => {
            const cands = [];
            for (let dy = -far; dy <= far; dy += 6) for (let dx = -far; dx <= far; dx += 6) {
              const d = Math.hypot(dx, dy);
              if (d > far) continue;
              cands.push({
                left: x0 + dx,
                top: y0 + dy,
                right: x0 + dx + w,
                bottom: y0 + dy + h,
                width: w,
                height: h,
                d: d + (dx && dy ? 0.5 : 0)
              });
            }
            return cands.sort((a, b) => a.d - b.d);
          };
          const scales = c ? keepPeople ? [1] : [1, 0.8, 0.66] : [1];
          let got = null,
            first = null;
          for (const far of [120, 168]) {
            for (const cs of scales) {
              const cw = c ? c.offsetWidth * cs : 0,
                ch = c ? c.offsetHeight * cs + 1 : 0,
                w = Math.max(tw, cw);
              const q = best(ring(px - w / 2, py - th / 2 - ch, w, th + ch, far));
              if (!first) first = {
                q,
                cs,
                cw,
                ch,
                w
              };
              if (free(q)) {
                got = {
                  tl: q.left + (w - tw) / 2,
                  tt: q.top + ch,
                  cl: q.left + (w - cw) / 2,
                  ct: q.top,
                  cs,
                  cw,
                  ch
                };
                break;
              }
            }
            if (got) break;
          }
          if (!got) {
            const tq = ring(px - tw / 2, py - th / 2, tw, th, 168).find(free);
            if (tq) {
              const tagBox = {
                left: tq.left,
                top: tq.top,
                right: tq.right,
                bottom: tq.bottom
              };
              let cq = null,
                ccs = 1,
                ccw = 0,
                cch = 0;
              if (c) for (const cs of scales) {
                const cw = c.offsetWidth * cs,
                  ch = c.offsetHeight * cs + 1,
                  cx = (tq.left + tq.right) / 2 - cw / 2;
                const around = [[cx, tq.top - ch], [cx, tq.bottom + 1], [tq.right + 2, tq.top + th / 2 - ch / 2], [tq.left - cw - 2, tq.top + th / 2 - ch / 2]];
                const cands = [48, 96].flatMap(far => around.flatMap(([l, t]) => ring(l, t, cw, ch, far))).filter(q => !hit(q, tagBox));
                const f = cands.find(free);
                if (f) {
                  cq = f;
                  ccs = cs;
                  ccw = cw;
                  cch = ch;
                  break;
                }
              }
              if (!c || cq) got = {
                tl: tq.left,
                tt: tq.top,
                cl: cq ? cq.left : 0,
                ct: cq ? cq.top : 0,
                cs: ccs,
                cw: ccw,
                ch: cch
              };
            }
          }
          if (!got) {
            miss++;
            missK.push(k);
            const {
              q,
              cs,
              cw,
              ch,
              w
            } = first;
            got = {
              tl: q.left + (w - tw) / 2,
              tt: q.top + ch,
              cl: q.left + (w - cw) / 2,
              ct: q.top,
              cs,
              cw,
              ch
            };
          }
          const {
            tl,
            tt,
            cl,
            ct,
            cs,
            cw,
            ch
          } = got;
          if (c) ob.push({
            left: cl,
            top: ct,
            right: cl + cw,
            bottom: ct + ch - 1
          });
          ob.push({
            left: tl,
            top: tt,
            right: tl + tw,
            bottom: tt + th
          });
          outs.push({
            el,
            c,
            tl,
            tt,
            cl,
            ct,
            cs
          });
        }
        return {
          outs,
          miss,
          missK
        };
      };
      let lay = layTowns(towns, obs.slice());
      if (lay.miss) {
        const emptyFirst = [...towns].sort((x, y) => (x.c ? 1 : 0) - (y.c ? 1 : 0));
        const front = (list, keys) => [...list.filter(t => keys.includes(t.k)), ...list.filter(t => !keys.includes(t.k))];
        for (const order of [emptyFirst, front(towns, lay.missK), front(emptyFirst, lay.missK)]) {
          if (!lay.miss) break;
          const other = layTowns(order, obs.slice());
          if (other.miss < lay.miss) lay = other;
        }
        if (lay.miss) {
          const other = layTowns(front(emptyFirst, lay.missK), obs.slice());
          if (other.miss < lay.miss) lay = other;
        }
      }
      for (const o of lay.outs) {
        if (o.hide) {
          o.el.style.visibility = 'hidden';
          if (o.c) o.c.style.visibility = 'hidden';
          continue;
        }
        if (o.c) {
          setScale(o.c, o.cs);
          put(o.c, o.cl, o.ct);
        }
        setScale(o.el, 1);
        put(o.el, o.tl, o.tt);
      }
    };
    place();
    const img = S.querySelector('.mh-home-background img.mh-home-main');
    if (img && !img.complete) img.addEventListener('load', place, {
      once: true
    });
    const t = setTimeout(place, 350);
    let raf = 0;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(place);
    }) : null;
    if (ro) for (const el of S.querySelectorAll('[data-assistant-life-map-crowd],[data-assistant-life-map-town],[data-assistant-life-map-bar],[data-assistant-life-map-hint],[data-assistant-life-map-perk]')) ro.observe(el);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      if (ro) ro.disconnect();
      if (img) img.removeEventListener('load', place);
    };
  });
  const sceneStyle = {
    position: 'relative',
    flex: 'none',
    width: home.w,
    height: home.h,
    margin: '0 auto',
    ...home.vars
  };
  const PERK_WORD = {
    studio: '券なし',
    cardroom: `×${typeof CARD_LIFE_UP_LABEL !== 'undefined' ? String(CARD_LIFE_UP_LABEL).replace(/倍$/, '') : '1.375'}`
  };
  const perkOf = place => {
    if (ro) return false;
    try {
      return typeof assistantLifePerkAt === 'function' && assistantLifePerkAt(place, life, ids) === true;
    } catch (_) {
      return false;
    }
  };
  const perkMarkTyped = place => perkOf(place) ? React.createElement("i", {
    "aria-hidden": "true",
    "data-assistant-life-map-perk": place,
    "data-assistant-life-map-perk-kind": assistantLifeTownPerkKind(place),
    className: "pointer-events-none absolute -right-1 -top-3 z-[2] whitespace-nowrap rounded-full px-2 text-[11px] font-black not-italic leading-[16px] shadow",
    style: assistantLifeTownPerkKind(place) === 'h' ? {
      background: '#fbcfe8',
      color: '#831843'
    } : {
      background: '#fde68a',
      color: '#78350f'
    }
  }, assistantLifeTownPerkText(place)) : null;
  const perkMark = place => typedBox ? perkMarkTyped(place) : perkOf(place) ? React.createElement("i", {
    "aria-hidden": "true",
    "data-assistant-life-map-perk": place,
    className: "pointer-events-none absolute -right-1 -top-2.5 z-[2] rounded-full bg-amber-300 px-1.5 text-[10px] font-black not-italic leading-[14px] text-slate-900 shadow"
  }, PERK_WORD[place] || '得') : null;
  const facBtn = (place, cls, aria, inner) => {
    const n = (at[place] || []).length;
    return React.createElement("button", {
      key: place,
      type: "button",
      className: `mh-home-facility ${cls}`,
      "aria-label": `${aria}(${n ? `${n}人` : 'だれもいない'})`,
      "data-assistant-life-map-place": place,
      "data-assistant-life-map-empty": n ? '0' : '1',
      style: n ? undefined : {
        opacity: 0.8,
        filter: 'saturate(.5)'
      },
      onClick: () => setSheet(place)
    }, inner, perkMark(place));
  };
  const cardN = (at.cardroom || []).length;
  const spentOf = (id, place) => !ro && place === 'cardroom' && typeof assistantLifeCardSpent === 'function' && !!assistantLifeCardSpent(id);
  const crowd = place => {
    const who = at[place] || [];
    if (!who.length) return null;
    const many = who.length > 4 || keepPeople && who.length >= 3 && packedNow.includes(place);
    return React.createElement("div", {
      key: `c-${place}`,
      className: "absolute z-[6] flex items-end",
      style: {
        visibility: 'hidden',
        left: 0,
        top: 0
      },
      "data-assistant-life-map-crowd": place
    }, many ? React.createElement("div", {
      className: "flex flex-col items-center"
    }, React.createElement("div", {
      className: "flex items-end"
    }, who.map((id, i) => {
      const a = assistantById(id);
      if (!a) return null;
      const w = whereOf(id);
      return React.createElement("button", {
        key: id,
        type: "button",
        "aria-label": `${a.name}の部屋`,
        "data-assistant-life-map-who": id,
        onClick: () => setSheet(place),
        style: {
          marginLeft: i ? -Math.round(figH * 0.42) : 0
        }
      }, React.createElement(AssistantLifeMapFig, {
        who: a,
        h: figH,
        sleep: !!(w && w.doing === 'sleep'),
        spent: spentOf(id, place)
      }));
    })), React.createElement("span", {
      className: "mhl-map-name",
      "data-assistant-life-map-name": true
    }, `${assistantLifeName(who[0])}ほか${who.length - 1}人`)) : who.map(id => {
      const a = assistantById(id);
      if (!a) return null;
      const w = whereOf(id);
      const d = w && ASSISTANT_LIFE_DOINGS[w.doing];
      return React.createElement("button", {
        key: id,
        type: "button",
        "aria-label": `${a.name}・${d ? d.label : ''}${spentOf(id, place) ? '(対戦のごほうび済み)' : ''}`,
        "data-assistant-life-map-who": id,
        "data-assistant-life-map-spent": spentOf(id, place) ? '1' : undefined,
        onClick: () => setSheet(place),
        className: "flex flex-col items-center px-[1px]"
      }, (() => {
        const town = !ro && typeof assistantLifePartnerOk === 'function' && !assistantLifePartnerOk(id);
        return React.createElement(React.Fragment, null, React.createElement("span", {
          className: "block",
          style: town ? {
            filter: 'grayscale(.55) brightness(.85)'
          } : undefined,
          "data-assistant-life-map-town": town ? id : undefined
        }, React.createElement(AssistantLifeMapFig, {
          who: a,
          h: figH,
          sleep: !!(w && w.doing === 'sleep'),
          spent: spentOf(id, place)
        })), React.createElement("span", {
          className: "mhl-map-name",
          "data-assistant-life-map-name": true
        }, !ro && typeof assistantLifeBodyCondShort === 'function' && assistantLifeBodyCondShort(id) ? assistantLifeBodyBadge(id) : w && ASSISTANT_LIFE_DOING_ICON[w.doing], a.name, town ? '・町の人' : ''));
      })());
    }));
  };
  const sheetPlace = sheet;
  const sheetWho = sheetPlace ? at[sheetPlace] || [] : [];
  const fac = sheetPlace ? assistantLifeFacilityOf({
    place: sheetPlace
  }) : null;
  const sheetTown = sheetPlace === 'home' ? assistantLifeMapTownOnlyNow().flatMap(p => (at[p] || []).map(id => [id, p])) : [];
  const row = (id, place, town) => ro ? React.createElement(AssistantLifeMapViewRow, {
    key: id,
    id: id,
    place: place,
    town: town,
    w: whereOf(id)
  }) : React.createElement(AssistantLifeMapRow, {
    key: id,
    id: id,
    place: place,
    town: town,
    life: life,
    selected: initialAssistantId === id,
    cheerMsg: cheerMsg,
    setCheerMsg: setCheerMsg,
    close: () => setSheet(null),
    onRoom: rid => {
      if (typeof onView === 'function') onView(rid);else {
        setSheet(null);
        onPick(rid);
      }
    },
    onBeat: onBeat,
    onCard: onCard,
    plate: true,
    hereIds: town ? null : sheetWho
  });
  return React.createElement("div", {
    ref: typedScrollRef,
    className: typedBox ? 'relative bg-[#0b1020]' : 'absolute inset-0 z-[4] overflow-y-auto overflow-x-hidden bg-[#0b1020]',
    style: typedBox ? {
      height: typedBox.scrollH || typedBox.h,
      overflowY: typedBox.scrollH ? 'auto' : 'hidden',
      overflowX: typedBox.scrollX ? 'auto' : 'hidden',
      overscrollBehavior: 'contain'
    } : undefined,
    "data-assistant-life-where": true,
    "data-assistant-life-map-art": art,
    "data-assistant-life-map-typed": typedBox ? '1' : undefined
  }, !ro && typeof AssistantMasmonRanchHost === 'function' && React.createElement(AssistantMasmonRanchHost, null), !ro && typeof AssistantMasmonTrainWatchHost === 'function' && React.createElement(AssistantMasmonTrainWatchHost, null), React.createElement("style", null, `.mhl-map-town{position:absolute;z-index:4;padding:0;border:0;background:transparent;color:#fff}
.mhl-map-town>span{display:flex;align-items:center;gap:4px;white-space:nowrap;min-height:${home.h >= 700 ? 44 : home.h >= 600 ? 34 : 0}px;padding:4px ${home.h >= 600 ? 11 : 9}px;border:2px solid #ffe6a7a8;border-radius:12px;background:#10211df2;box-shadow:0 3px 10px #0009;font-size:12px;font-weight:900;line-height:1.15;text-shadow:0 2px 4px #000}
.mhl-map-town::before{content:'';position:absolute;left:-2px;right:-2px;top:50%;height:44px;transform:translateY(-50%)}
.mhl-map-town[data-assistant-life-map-empty="1"]>span{opacity:.8;border-color:#94a3b8aa;background:#0f172ad9}
.mhl-map-name{display:block;margin-top:-1px;white-space:nowrap;border-radius:7px;background:#0b1020e6;padding:0 4px;font-size:${typedBox || home.h >= 700 ? 11 : 10}px;font-weight:900;line-height:${small ? 13 : home.h >= 700 ? 15 : 14}px;color:#fff;box-shadow:0 1px 3px #0008}
[data-assistant-life-map] .mh-home-facility:active>span,.mhl-map-town:active>span{transform:scale(.94)}
${ASSISTANT_LIFE_MAP_SHEET_CSS}`), React.createElement("div", {
    className: "relative",
    style: typedBox ? undefined : {
      minHeight: '100%'
    },
    "data-assistant-life-map-fill": true
  }, React.createElement("div", {
    ref: sceneRef,
    className: `mh-home-scene${home.wide ? ' is-wide' : ''}`,
    style: sceneStyle,
    "data-assistant-life-map": true,
    "data-assistant-life-map-from-home": home.fromHome ? '1' : '0'
  }, React.createElement("picture", {
    className: `mh-home-background is-ready${home.wide ? ' is-wide' : ''}`,
    "aria-hidden": "true"
  }, React.createElement("img", {
    className: "mh-home-backdrop",
    src: home.src,
    alt: ""
  }), React.createElement("img", {
    className: "mh-home-main",
    src: home.src,
    alt: ""
  })), React.createElement("nav", {
    className: "mh-home-facilities",
    "aria-label": "町の場所"
  }, facBtn('ranch', 'management', 'M/B管理', React.createElement("span", null, React.createElement(Layers, {
    size: 18
  }), React.createElement("b", {
    className: "mh-home-facility-label"
  }, "M/B管理", React.createElement("small", null, "モンスター・編成")))), facBtn('temple', 'temple', '神殿', React.createElement("span", null, React.createElement(Sparkles, {
    size: 18
  }), "神殿")), facBtn('market', 'market', 'マーケット', React.createElement("span", null, React.createElement(ShoppingBag, {
    size: 17
  }), "マーケット")), facBtn('battle', 'battle', 'モンヒロバトル', React.createElement("span", null, React.createElement(Sword, {
    size: 25
  }), "モンヒロバトル")), facBtn('home', 'life', '助手ライフ みんなの家', React.createElement("span", null, React.createElement("span", {
    "aria-hidden": "true",
    style: {
      fontSize: 16,
      lineHeight: 1
    }
  }, "🏡"), React.createElement("b", {
    className: "mh-home-facility-label"
  }, "助手ライフ", React.createElement("small", null, "みんなの家")))), facBtn('studio', 'rhythm', 'モンヒロビート', React.createElement("span", null, "🎵 モンヒロビート"))), React.createElement("button", {
    type: "button",
    className: home.card,
    "aria-label": `MFバトルカード(${cardN ? `${cardN}人` : 'だれもいない'})`,
    "data-assistant-life-map-place": "cardroom",
    "data-assistant-life-map-empty": cardN ? '0' : '1',
    style: cardN ? undefined : {
      opacity: 0.8,
      filter: 'saturate(.5)'
    },
    onClick: () => setSheet('cardroom')
  }, React.createElement("span", null, "🃏 MFバトルカード"), perkMark('cardroom')), assistantLifeMapTownOnlyNow().map(p => {
    const n = (at[p] || []).length;
    return React.createElement("button", {
      key: p,
      type: "button",
      className: "mhl-map-town",
      style: {
        visibility: 'hidden',
        left: 0,
        top: 0
      },
      "aria-label": `${assistantLifePlaceShow(p)}(${n ? `${n}人` : 'だれもいない'})`,
      "data-assistant-life-map-place": p,
      "data-assistant-life-map-town": true,
      "data-assistant-life-map-empty": n ? '0' : '1',
      onClick: () => setSheet(p)
    }, React.createElement("span", null, ASSISTANT_LIFE_PLACE_ICON[p], " ", assistantLifePlaceShow(p)));
  }), assistantLifeMapOrderNow().map(crowd), !typedBox && React.createElement("div", {
    className: `absolute inset-x-0 top-0 z-[8] flex items-center gap-2${ro && !land ? ' flex-wrap' : ''} bg-gradient-to-b from-[#0b1020f2] via-[#0b1020d9] to-transparent px-2 pb-3`,
    style: {
      paddingTop: land ? 6 : 'calc(6px + env(safe-area-inset-top))',
      paddingLeft: 'calc(8px + env(safe-area-inset-left))',
      paddingRight: 'calc(8px + env(safe-area-inset-right))'
    },
    "data-assistant-life-map-bar": true
  }, nav ? React.createElement("div", {
    className: "shrink-0",
    style: {
      width: land ? 250 : 216
    },
    "data-assistant-life-map-nav": true
  }, nav) : React.createElement("button", {
    type: "button",
    "data-assistant-life-map-back": true,
    onClick: onBack,
    className: "shrink-0 rounded-xl border border-pink-300/60 bg-slate-950/85 px-2.5 py-1.5 text-[12px] font-black text-pink-100 active:scale-95"
  }, "🏡 家へ"), React.createElement("div", {
    className: ro && !land ? 'min-w-0 basis-full' : 'min-w-0 flex-1'
  }, React.createElement("p", {
    className: ro ? 'text-[13px] font-black leading-tight text-white' : 'truncate text-[15px] font-black leading-tight text-white',
    style: {
      textShadow: '0 2px 4px #000',
      ...(ro ? {
        overflowWrap: 'anywhere'
      } : null)
    }
  }, ro ? React.createElement(React.Fragment, null, React.createElement("span", {
    style: {
      display: 'inline-block'
    }
  }, `🗺 ${friendView.name}さんの`), React.createElement("span", {
    style: {
      display: 'inline-block'
    }
  }, "町")) : nav ? '🗺 町' : '📋 みんなの居場所'), React.createElement("p", {
    className: ro ? 'text-[10px] font-bold leading-tight text-slate-200' : 'truncate text-[10px] font-bold text-slate-200',
    "data-assistant-life-map-time": true
  }, assistantLifeTodLabel(), " ・ ", assistantLifeNextSlotText().replace(/みんなが動きます$/, 'みんなが動く'))), list && React.createElement("button", {
    type: "button",
    "data-assistant-life-map-list": true,
    onClick: () => {
      try {
        const l = listRef.current,
          box = l && l.parentElement;
        if (box) box.scrollTo({
          top: l.offsetTop,
          behavior: 'smooth'
        });
      } catch (_) {}
    },
    className: "shrink-0 rounded-xl border border-slate-500/70 bg-slate-950/85 px-2.5 py-1.5 text-[11px] font-black text-slate-100 active:scale-95"
  }, "📃 一覧 ↓")), React.createElement("p", {
    className: `pointer-events-none absolute left-1/2 z-[7] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/85 px-3 py-1 ${typedBox ? 'text-[11px]' : 'text-[10.5px]'} font-bold text-slate-100`,
    style: {
      top: typedBox ? 8 : land ? 54 : ro ? 'calc(98px + env(safe-area-inset-top))' : 'calc(60px + env(safe-area-inset-top))'
    },
    "data-assistant-life-map-hint": true
  }, ro ? '場所を押すと、いる助手が見られます' : typedBox ? '場所を押すと、いる助手と得が出ます' : '場所を押すと、いる助手と「いま行くと得」が見られます'))), list && React.createElement("div", {
    ref: listRef,
    className: "relative bg-[#0b1020]",
    "data-assistant-life-map-below": true
  }, list), sheetPlace && React.createElement("div", {
    className: "fixed inset-0",
    style: {
      zIndex: 30
    },
    "data-assistant-life-map-sheet": sheetPlace
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-black/60",
    onClick: () => setSheet(null)
  }), React.createElement("div", {
    className: "mhl-sheet",
    style: land ? {
      left: 'auto',
      width: '42%',
      top: 0,
      maxHeight: '100%',
      borderRadius: '22px 0 0 22px',
      borderTop: 0,
      borderLeft: '2px solid #f9a8d4',
      paddingTop: 10
    } : undefined
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    "data-assistant-life-map-sheet-close": true,
    "data-mhl-sheet-close": true,
    onClick: () => setSheet(null),
    className: "absolute right-2 top-2 z-[5] min-h-[44px] min-w-[44px] shrink-0 rounded-xl border border-white/20 bg-slate-800 text-[18px] font-black leading-none text-white active:scale-95"
  }, "✕"), React.createElement("div", {
    className: "alu-place-head",
    "data-assistant-life-map-sheet-head": true
  }, ASSISTANT_LIFE_MAP_PLACE_ART[sheetPlace] && React.createElement("img", {
    className: "alu-place-art",
    src: ASSISTANT_LIFE_MAP_PLACE_ART[sheetPlace],
    alt: "",
    "data-assistant-life-map-sheet-art": true
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[18px] font-black leading-tight text-white",
    style: JA_WRAP_STYLE,
    "data-assistant-life-map-sheet-title": true
  }, jaWrap(sheetPlace === 'home' ? 'みんなの家' : assistantLifePlaceShow(sheetPlace))), (() => {
    const t = sheetPlace === 'cardroom' && typeof CARD_LIFE_UP_LABEL !== 'undefined' ? `いる助手と対戦で、ごほうび ${CARD_LIFE_UP_LABEL}` : assistantLifeMapAboutShort(sheetPlace);
    return t ? React.createElement("p", {
      className: "mt-0.5 text-[11px] font-bold leading-snug text-slate-300",
      style: JA_WRAP_STYLE,
      "data-assistant-life-map-sheet-about": true
    }, jaWrap(t)) : null;
  })(), sheetWho.length > 0 && React.createElement("p", {
    className: "mt-0.5 text-[11px] font-black text-pink-200",
    "data-assistant-life-map-sheet-count": true
  }, sheetWho.length, "人いる"))), !ro && typeof AssistantLifePlacePerk === 'function' && sheetWho.length > 0 && React.createElement(AssistantLifePlacePerk, {
    plate: true,
    life: life,
    ids: sheetWho,
    place: sheetPlace,
    land: land,
    onGo: onGo ? fn => {
      setSheet(null);
      onGo(fn);
    } : null
  }), sheetWho.length ? sheetWho.map(id => row(id, sheetPlace, false)) : React.createElement("p", {
    className: "mt-3 border-t border-white/10 pt-3 text-[13px] font-bold text-slate-400",
    "data-assistant-life-map-sheet-none": true,
    style: JA_WRAP_STYLE
  }, "いまはだれもいません"), !ro && typeof assistantLifePlanOn === 'function' && assistantLifePlanOn() && ASSISTANT_LIFE_PLAN_PLACES.includes(sheetPlace) && assistantLifePlanSlotsLeft().length > 0 && React.createElement("div", {
    className: "mt-3"
  }, React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-assistant-life-map-plan": sheetPlace,
    gain: "助手を選ぶ",
    onClick: () => assistantLifePlanOpen({
      place: sheetPlace
    })
  }, `${assistantLifeSlotOfAbs(assistantLifePlanSlotsLeft()[0]).from}時に、ここへ呼ぶ`)), sheetTown.length > 0 && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-3 text-[11px] font-black text-amber-200",
    "data-assistant-life-map-sheet-town": true,
    style: JA_WRAP_STYLE
  }, "町にいる助手"), sheetTown.map(([id, p]) => row(id, p, true))))));
}
const ASSISTANT_LIFE_TOWN_PERK_KIND = Object.freeze({
  studio: 't',
  cardroom: 't',
  market: 't',
  temple: 'h',
  battle: 'h',
  ranch: 'h'
});
const assistantLifeTownPerkKind = place => ASSISTANT_LIFE_TOWN_PERK_KIND[place] || 'h';
const assistantLifeTownPerkText = place => {
  if (assistantLifeTownPerkKind(place) === 'h') return '💗 多め';
  const card = typeof CARD_LIFE_UP_LABEL !== 'undefined' ? String(CARD_LIFE_UP_LABEL).replace(/倍$/, '') : '1.375';
  return `🎟 ${{
    studio: '券なし',
    cardroom: `ごほうび×${card}`,
    market: '1割引き'
  }[place] || '券・割引'}`;
};
const assistantLifeTownPerkWord = place => String(assistantLifeTownPerkText(place)).replace(/^💗\s*多め$/u, '仲良し度多め').replace(/^[^\p{L}\p{N}]+\s*/u, '');
const ASSISTANT_LIFE_TOWN_SCROLL_H = 400;
function AssistantLifeTownTyped({
  life,
  ids,
  tabs,
  tab = 'where',
  onTab,
  onBack,
  onRoom,
  onGo = null,
  onBeat = null,
  onCard = null,
  land = false,
  initialPlace = null,
  initialAssistantId = null,
  initialKey = 0
}) {
  const [req, setReq] = React.useState({
    place: initialPlace,
    key: initialKey
  });
  React.useEffect(() => {
    if (initialKey) setReq({
      place: initialPlace,
      key: initialKey
    });
  }, [initialKey]);
  const openSheet = place => setReq(r => ({
    place,
    key: (r.key || 0) + 1000
  }));
  const nameOf = id => assistantLifeName(id);
  const whereOf = id => assistantLifeWhereOf(life, id);
  const at = {};
  for (const id of ASSISTANT_LIFE_HOUSE_ORDER) {
    if (!ids.includes(id)) continue;
    const w = whereOf(id);
    const p = w && ASSISTANT_LIFE_PLACE_ICON[w.place] ? w.place : 'home';
    (at[p] = at[p] || []).push(id);
  }
  let perks = [];
  try {
    perks = typeof assistantLifePerkRows === 'function' ? assistantLifePerkRows(life, ids, nameOf) : [];
  } catch (_) {
    perks = [];
  }
  const top = perks[0] || null;
  const crowdTop = Object.keys(at).filter(p => p !== 'home').sort((a, b) => at[b].length - at[a].length)[0] || null;
  const focus = top ? top.place : crowdTop;
  const placeWord = p => p === 'home' ? '助手の家' : assistantLifePlaceShow(p);
  const chip = p => perks.some(r => r.place === p) ? React.createElement("span", {
    className: "alu-chip",
    "data-assistant-life-town-perk-kind": assistantLifeTownPerkKind(p),
    style: assistantLifeTownPerkKind(p) === 'h' ? {
      background: '#fbcfe8',
      borderColor: '#f472b6',
      color: '#831843'
    } : {
      background: '#fde68a',
      borderColor: '#f59e0b',
      color: '#78350f'
    }
  }, assistantLifeTownPerkWord(p)) : null;
  const face = id => typeof AssistantFace === 'function' && assistantById(id) ? React.createElement(AssistantFace, {
    who: assistantById(id),
    size: 44
  }) : null;
  const doingOf = id => {
    const w = whereOf(id);
    const d = w && typeof ASSISTANT_LIFE_DOINGS !== 'undefined' ? ASSISTANT_LIFE_DOINGS[w.doing] : null;
    return d ? d.label : '';
  };
  const goTop = () => {
    if (top && top.go && onGo) onGo(top.go);else if (focus) openSheet(focus);
  };
  const mainLabel = top ? `${placeWord(top.place)}へ行く` : focus ? `${placeWord(focus)}を見る` : 'いま町にいる助手はいません';
  const mainGain = top ? assistantLifeTownPerkWord(top.place) : '';
  const art = p => typeof ASSISTANT_LIFE_MAP_PLACE_ART !== 'undefined' && ASSISTANT_LIFE_MAP_PLACE_ART[p] ? React.createElement("img", {
    src: ASSISTANT_LIFE_MAP_PLACE_ART[p],
    alt: "",
    draggable: false,
    style: {
      width: 44,
      height: 44,
      objectFit: 'cover',
      borderRadius: 10,
      display: 'block'
    }
  }) : React.createElement("span", {
    "aria-hidden": "true"
  });
  const others = Object.keys(at).filter(p => p !== focus).sort((a, b) => (perks.findIndex(r => r.place === a) + 1 || 99) - (perks.findIndex(r => r.place === b) + 1 || 99) || at[b].length - at[a].length);
  const scene = box => {
    const homeNow = assistantLifeMapReadHome();
    const tb = box.wide && box.h < 480 ? {
      w: homeNow.w,
      h: homeNow.h,
      scrollH: box.h,
      scrollX: true,
      focus
    } : box.wide ? {
      w: box.w,
      h: box.h,
      focus
    } : {
      w: box.w,
      h: Math.round(homeNow.h * box.w / Math.max(1, homeNow.w)),
      scrollH: Math.min(ASSISTANT_LIFE_TOWN_SCROLL_H, Math.round(box.h / 0.42 * 0.47)),
      focus
    };
    return React.createElement(AssistantLifeTownMap, {
      life: life,
      ids: ids,
      land: land,
      typedBox: tb,
      onGo: onGo,
      initialPlace: req.place,
      initialAssistantId: initialAssistantId,
      initialKey: req.key,
      onBack: onBack,
      onPick: onRoom,
      onView: onRoom,
      onBeat: onBeat,
      onCard: onCard
    });
  };
  return React.createElement(AluFrame, {
    title: "町",
    onBack: onBack,
    tab: tab,
    onTab: onTab,
    tabs: tabs,
    scene: scene,
    "data-assistant-life-typed-town": "1"
  }, React.createElement("style", null, `.alu-town-row{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;column-gap:10px;padding:8px 0;border-top:1px solid #ffffff14}
.alu-town-row .mhg-plate{min-width:76px;padding:0 10px;letter-spacing:0}`), React.createElement(PlateButton, {
    tone: "pink",
    wide: true,
    className: "alu-go-plate",
    style: {
      flex: 'none'
    },
    "data-alu-go": true,
    onClick: goTop,
    disabled: !focus,
    gain: mainGain,
    "data-assistant-life-town-go": focus || ''
  }, mainLabel), focus ? React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-town-here": focus
  }, React.createElement("div", {
    className: "alu-h",
    style: {
      marginBottom: 2
    }
  }, placeWord(focus), "にいる助手"), (at[focus] || []).map(id => React.createElement("div", {
    key: id,
    className: "alu-town-row"
  }, face(id) || React.createElement("span", {
    "aria-hidden": "true"
  }), React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, React.createElement("div", {
    className: "alu-t"
  }, nameOf(id)), doingOf(id) ? React.createElement("div", {
    className: "alu-n"
  }, doingOf(id)) : null), React.createElement(PlateButton, {
    thin: true,
    onClick: () => onRoom(id),
    "data-assistant-life-town-room": id
  }, "部屋へ")))) : null, others.length ? React.createElement("div", {
    className: "alu-card",
    "data-assistant-life-town-others": true
  }, React.createElement("div", {
    className: "alu-h",
    style: {
      marginBottom: 2
    }
  }, "ほかの場所"), others.map(p => React.createElement("div", {
    key: p,
    className: "alu-town-row"
  }, art(p), React.createElement("div", {
    style: {
      minWidth: 0
    }
  }, React.createElement("div", {
    className: "alu-t",
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 6
    }
  }, React.createElement("span", {
    className: "alu-nw"
  }, placeWord(p)), chip(p)), React.createElement("div", {
    className: "alu-n",
    style: JA_WRAP_STYLE
  }, (at[p] || []).map(nameOf).join('・'))), React.createElement(PlateButton, {
    thin: true,
    onClick: () => openSheet(p),
    "data-assistant-life-town-see": p
  }, "見る")))) : null);
}
const ASSISTANT_LIFE_FIND_KEY = 'mh_msx_find_v1';
const ASSISTANT_LIFE_FIND_DAILY = 2;
const ASSISTANT_LIFE_FIND_CHANCE = Object.freeze({
  trip: 0.08,
  gift: 0.04,
  masmon: 0.05
});
const ASSISTANT_LIFE_FIND_TABLE = Object.freeze([['juice', 12], ['powder', 12], ['pack', 12], ['dango', 12], ['grass', 12], ['mag', 6], ['hachi', 6], ['band', 6], ['omamori', 6], ['license', 6], ['guide', 5], ['loupe', 5]]);
const ASSISTANT_LIFE_FIND_LINES = Object.freeze({
  trip: ['これ、道で見つけたよ。使うかなって', '落ちてたの拾ってきたんだ。あげる'],
  gift: ['あなたに持っててほしいの', 'これ、きっと役に立つよ'],
  masmon: ['(マスモンが何かくわえて戻ってきた!)', '(マスモンが得意げに持ってきた!)']
});
const ASSISTANT_LIFE_FIND_LINES_BY = Object.freeze({
  "mua": {
    "trip": ["これ道で見つけたんだけど、まぢ使えそうぢゃん？あげる！", "帰りに拾ったー！あたしの分もがんばってｗ"],
    "gift": ["これ、あたしからー！がんばってほしーから✨", "はいっ、プレゼント！ぜったい役立つやつ！"],
    "masmon": ["ねぇ見て、うちの子が何かくわえて戻ってきたｗ", "うちの子えらすぎる…拾ってきたって！"]
  },
  "kiki": {
    "trip": ["お散歩の途中で見つけたんでつ。よかったらどうぞ♪♪", "帰り道に落ちてたので、使ってくだしゃいね(´ー`*)"],
    "gift": ["私から、ささやかですけど…どうぞ( ˘ω˘)", "これ、きっと役に立ちまつ♪♪"],
    "masmon": ["あれま、うちの子がこれを持って戻ってきまつた", "うちの子が見つけてきたみたいでつ。どうぞ♪♪"]
  },
  "momosuke": {
    "trip": ["道で見つけたの、もものおみやげ♡", "これ拾ったー！！えらくない？w"],
    "gift": ["ももからのプレゼント♡ ちゃんと使ってよね？w", "はい、あげる！もも優しすぎじゃない？w"],
    "masmon": ["まって、うちの子なんかくわえてきたw かわいすぎ！！", "うちの子が拾ってきたって！すご！！"]
  },
  "dra": {
    "trip": ["えへへ、道で拾ったんだわ。使ってくれよな", "帰りに見つけたからな。おでからのおみやげだ"],
    "gift": ["おでからだ。何がとは言わんけど、役に立つからな", "これ、持っててくれよな。えへへ"],
    "masmon": ["ふむ、うちの子が何かくわえて帰ってきたわ", "うちのマスモン、拾い物の才能あるよな"]
  },
  "atsu": {
    "trip": ["てか道に落ちてたから拾ってきた笑 使って！", "帰りに見つけたー笑 これいいやつだよ！"],
    "gift": ["とりあえずこれ渡しとく笑", "これ使ってよ。仲間だし笑"],
    "masmon": ["うちの子がなんか持ってきた笑 えらいー笑", "まじで？うちの子拾ってきたじゃん笑"]
  },
  "kyuko": {
    "trip": ["帰りに見つけたぁ。あげる笑", "ほい！道で拾ったやつ。無課金でもこれで戦えるよぉw"],
    "gift": ["これ、俺から。使ってくれたらうれしいなぁ笑", "おけ、これ渡しとくね。役に立つはずw"],
    "masmon": ["うちの子がなんかくわえてきたぁw", "うちの子えらすぎて泣ける😭"]
  },
  "sorashido": {
    "trip": ["帰り道で見つけました。使えると思いますよ！", "ほほー！道に落ちてたので拾ってきました"],
    "gift": ["これ、自分からです。役に立つと思います", "よかったらどうぞ。育成で効いてくると思います"],
    "masmon": ["うちの子が何か持って戻ってきましたね", "そうか・・・！うちの子、拾ってきてくれたんですね"]
  },
  "erubin": {
    "trip": ["道で見つけたよ！使ってw", "帰りに拾ったー！これいいね笑"],
    "gift": ["俺からのプレゼント！受け取ってね笑", "これ渡しとくね。さすがに役立つはずw"],
    "masmon": ["うちの子がなんか持ってきたw さすが！", "うちの子、拾ってきてくれたー！☺️"]
  }
});
const assistantLifeFindNorm = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const last = {};
  if (o.last && typeof o.last === 'object') for (const [k, v] of Object.entries(o.last)) if (typeof v === 'string' && v.length < 24) last[String(k).slice(0, 24)] = v;
  const pending = (Array.isArray(o.pending) ? o.pending : []).filter(p => p && typeof p.item === 'string' && typeof p.kind === 'string').slice(-5).map(p => ({
    item: p.item.slice(0, 24),
    kind: p.kind.slice(0, 12),
    who: typeof p.who === 'string' ? p.who.slice(0, 24) : '',
    line: Number.isFinite(p.line) ? p.line : 0
  }));
  return {
    day: typeof o.day === 'string' ? o.day.slice(0, 12) : '',
    n: Math.max(0, Math.min(99, Math.floor(Number(o.n) || 0))),
    last,
    pending
  };
};
const assistantLifeFindPick = (rand = Math.random) => {
  const total = ASSISTANT_LIFE_FIND_TABLE.reduce((a, t) => a + t[1], 0);
  let x = rand() * total;
  for (const [id, w] of ASSISTANT_LIFE_FIND_TABLE) {
    x -= w;
    if (x < 0) return id;
  }
  return ASSISTANT_LIFE_FIND_TABLE[0][0];
};
const assistantLifeFindOnSlot = async (life, slot, now = Date.now(), rand = Math.random) => {
  try {
    if (typeof msxReleased !== 'function' || !msxReleased() || typeof storeGet !== 'function' || typeof storeSet !== 'function' || !life) return null;
    const st = assistantLifeFindNorm(await storeGet(ASSISTANT_LIFE_FIND_KEY, null));
    const day = typeof assistantLifeDayKey === 'function' ? String(assistantLifeDayKey(now)) : '';
    if (st.day !== day) {
      st.day = day;
      st.n = 0;
    }
    const where = {};
    for (const [id, s] of Object.entries(life.solo || {})) if (s) where[id] = {
      place: s.place,
      grouped: false
    };
    for (const g of life.groups || []) for (const id of g.ids || []) where[id] = {
      place: g.place,
      grouped: (g.ids || []).length >= 2
    };
    const found = [];
    for (const [id, w] of Object.entries(where)) {
      if (st.n + found.length >= ASSISTANT_LIFE_FIND_DAILY) break;
      const was = st.last[id];
      let kind = null;
      if (was && was !== 'home' && w.place === 'home') kind = 'trip';else if (w.place === 'home' && w.grouped) kind = 'gift';else if (w.place === 'battle') kind = 'masmon';
      if (kind && rand() < ASSISTANT_LIFE_FIND_CHANCE[kind]) found.push({
        item: assistantLifeFindPick(rand),
        kind,
        who: id,
        line: Math.floor(rand() * 2)
      });
    }
    st.last = Object.fromEntries(Object.entries(where).map(([id, w]) => [id, w.place]));
    if (found.length) {
      const K = typeof MSX_KEYS !== 'undefined' ? MSX_KEYS.meta : 'mh_monsuc_meta_v1';
      const meta = msxNormMeta(await storeGet(K, null));
      const ok = [];
      for (const f of found) {
        if (typeof MSX_ITEM_BY_ID !== 'undefined' && !MSX_ITEM_BY_ID[f.item]) continue;
        meta.items[f.item] = Math.min(999, (meta.items[f.item] || 0) + 1);
        ok.push(f);
      }
      if (ok.length) {
        await storeSet(K, msxNormMeta(meta));
        st.n += ok.length;
        st.pending = [...st.pending, ...ok].slice(-5);
      }
    }
    await storeSet(ASSISTANT_LIFE_FIND_KEY, st);
    if (found.length && typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new Event('mh-life-find'));
      } catch (_) {}
    }
    return found;
  } catch (_) {
    return null;
  }
};
const ASSISTANT_LIFE_FIND_FRAMES = {
  stack: [],
  subs: new Set(),
  seq: 0
};
const assistantLifeFindFramesTell = () => ASSISTANT_LIFE_FIND_FRAMES.subs.forEach(f => {
  try {
    f();
  } catch (_) {}
});
const useAssistantLifeFindFrame = () => {
  const [id] = React.useState(() => {
    ASSISTANT_LIFE_FIND_FRAMES.seq += 1;
    return ASSISTANT_LIFE_FIND_FRAMES.seq;
  });
  React.useEffect(() => {
    ASSISTANT_LIFE_FIND_FRAMES.stack.push(id);
    assistantLifeFindFramesTell();
    return () => {
      ASSISTANT_LIFE_FIND_FRAMES.stack = ASSISTANT_LIFE_FIND_FRAMES.stack.filter(x => x !== id);
      assistantLifeFindFramesTell();
    };
  }, [id]);
  return id;
};
function AssistantLifeFindCard({
  frameId = 0
}) {
  const [, setFrames] = React.useState(0);
  React.useEffect(() => {
    const f = () => setFrames(n => n + 1);
    ASSISTANT_LIFE_FIND_FRAMES.subs.add(f);
    return () => {
      ASSISTANT_LIFE_FIND_FRAMES.subs.delete(f);
    };
  }, []);
  const stack = ASSISTANT_LIFE_FIND_FRAMES.stack;
  const mine = frameId ? stack[stack.length - 1] === frameId : stack.length === 0;
  const [st, setSt] = React.useState(null);
  const read = React.useCallback(async () => {
    try {
      if (typeof msxReleased !== 'function' || !msxReleased()) {
        setSt(null);
        return;
      }
      setSt(assistantLifeFindNorm(await storeGet(ASSISTANT_LIFE_FIND_KEY, null)));
    } catch (_) {}
  }, []);
  React.useEffect(() => {
    void read();
    window.addEventListener('mh-life-find', read);
    return () => window.removeEventListener('mh-life-find', read);
  }, [read]);
  const p = st && st.pending[0];
  if (!p || !mine) return null;
  const item = typeof MSX_ITEM_BY_ID !== 'undefined' ? MSX_ITEM_BY_ID[p.item] : null;
  const who = typeof assistantById === 'function' && p.who ? assistantById(p.who) : null;
  const own = who && ASSISTANT_LIFE_FIND_LINES_BY[who.id] && ASSISTANT_LIFE_FIND_LINES_BY[who.id][p.kind];
  const lines = own && own.length ? own : ASSISTANT_LIFE_FIND_LINES[p.kind] || ASSISTANT_LIFE_FIND_LINES.trip;
  const close = async () => {
    try {
      const n = assistantLifeFindNorm(await storeGet(ASSISTANT_LIFE_FIND_KEY, null));
      n.pending = n.pending.slice(1);
      await storeSet(ASSISTANT_LIFE_FIND_KEY, n);
      setSt(n);
    } catch (_) {}
  };
  return React.createElement("div", {
    "data-assistant-life-find": true,
    className: `mx-2 mb-1 ${frameId ? 'mt-1' : ''} flex items-center gap-2 rounded-xl border border-amber-300/70 bg-slate-950/90 px-2.5 py-1.5`
  }, React.createElement("span", {
    className: "text-[24px]",
    "aria-hidden": "true"
  }, item ? item.e : '🎁'), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("p", {
    className: "text-[12px] font-black text-amber-100"
  }, "🎁 ", item ? item.name : '持ちこみアイテム', "をもらった"), React.createElement("p", {
    className: "text-[10.5px] font-bold leading-snug text-slate-200"
  }, who ? `${who.name}「${lines[p.line % lines.length]}」` : lines[p.line % lines.length], "(モンヒロサクセスで使えます)")), React.createElement("button", {
    type: "button",
    onClick: close,
    className: "shrink-0 rounded-lg border border-amber-300/60 px-2 py-1 text-[11px] font-black text-amber-100 active:scale-95"
  }, "閉じる"));
}
const ALSX_HOST = {
  open: null,
  subs: new Set(),
  set(v) {
    this.open = v;
    this.subs.forEach(f => {
      try {
        f(v);
      } catch (_) {}
    });
  }
};
const assistantLifeSuccessOn = () => {
  try {
    return typeof msxReleased === 'function' && !!msxReleased() && typeof MonheroSuccessScreen === 'function';
  } catch (_) {
    return false;
  }
};
const assistantLifeSuccessOpen = (opts = {}) => {
  if (!assistantLifeSuccessOn()) return false;
  const o = opts && typeof opts === 'object' ? opts : {};
  ALSX_HOST.set({
    assistantId: typeof o.assistantId === 'string' ? o.assistantId : '',
    from: typeof o.from === 'string' ? o.from : 'room',
    at: Date.now()
  });
  return true;
};
const assistantLifeSuccessRowInfo = assistantId => {
  if (!assistantLifeSuccessOn()) return null;
  const open = (typeof MSX_SCENARIOS !== 'undefined' && Array.isArray(MSX_SCENARIOS) ? MSX_SCENARIOS : []).filter(x => x && (typeof msxBetaAidOk !== 'function' || msxBetaAidOk(x.aid))).map(x => x.aid);
  const own = open.includes(assistantId);
  const name = typeof assistantById === 'function' && assistantById(assistantId) ? assistantById(assistantId).name : '';
  return {
    label: '🌱 モンヒロサクセス(β)',
    sub: own ? `${name}編でモンスターを育てる` : 'モンスターを育てる(いまはみゅあ編だけ)'
  };
};
function AssistantLifeSuccessHost({
  callNameOf,
  bondLvOf,
  onOpenChange
}) {
  const [open, setOpen] = useState(ALSX_HOST.open);
  useEffect(() => {
    const f = v => setOpen(v);
    ALSX_HOST.subs.add(f);
    return () => {
      ALSX_HOST.subs.delete(f);
    };
  }, []);
  useEffect(() => {
    try {
      if (onOpenChange) onOpenChange(!!open);
    } catch (_) {}
  }, [!!open]);
  if (!open || !assistantLifeSuccessOn()) return null;
  return React.createElement(MonheroSuccessScreen, {
    key: open.at,
    onClose: () => ALSX_HOST.set(null),
    callNameOf: callNameOf,
    bondLvOf: bondLvOf
  });
}
const ASSISTANT_LIFE_ROOM_FRONT = Object.freeze({
  mua: 'sofa',
  kiki: 'desk',
  momosuke: 'desk',
  dra: 'sofa',
  atsu: 'desk',
  kyuko: 'desk',
  sorashido: 'desk',
  erubin: 'sofa'
});
const ASSISTANT_LIFE_ROOM_DESK_ITEMS = Object.freeze({
  mua: ['🍰', '🎀'],
  kiki: ['🫖', '📚'],
  momosuke: ['🎧', '🎼'],
  dra: ['🍪', '🧸'],
  atsu: ['🃏', '☕'],
  kyuko: ['📚', '🎼'],
  sorashido: ['🃏', '🧮'],
  erubin: ['🛡️', '☕']
});
const assistantLifeRoomMasmons = (id, life) => {
  let team = [];
  try {
    team = typeof assistantLifeMasmonTeamOf === 'function' ? assistantLifeMasmonTeamOf(id) : [];
  } catch (_) {
    team = [];
  }
  if (!Array.isArray(team)) return [];
  const w = typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, id) : null;
  if (!w || w.place === 'home') return team;
  const abs = life && Number.isFinite(life.abs) ? life.abs : 0;
  let duty = null;
  try {
    duty = typeof assistantMasmonDuty === 'function' ? assistantMasmonDuty(id) : null;
  } catch (_) {
    duty = null;
  }
  let dutyKind = null;
  try {
    dutyKind = typeof assistantMasmonWhere === 'function' ? assistantMasmonWhere(id, life).kind : null;
  } catch (_) {
    dutyKind = null;
  }
  return team.filter((t, i) => {
    if (duty && t.monster === duty.monster && t.nick === duty.nick && dutyKind) return dutyKind === 'stay';
    const hsh = typeof assistantMasmonHash === 'function' ? assistantMasmonHash(`${abs}|${id}|${i}|go`) : i;
    return hsh % 2 === 1;
  });
};
const assistantLifeRoomCalm = () => {
  try {
    return typeof assistantMasmonReducedMotion === 'function' ? !!assistantMasmonReducedMotion() : false;
  } catch (_) {
    return false;
  }
};
const assistantLifeRoomFaceOf = (pid, src) => {
  try {
    if (typeof assistantLifeStandFace === 'function') return assistantLifeStandFace(pid, src);
  } catch (_) {}
  return {
    top: 0.05,
    eye: 0.33,
    chin: 0.47,
    m: 1
  };
};
const ASSISTANT_LIFE_ROOM_STAND_DEF = Object.freeze({
  ec: 0.1639,
  len: 2.63,
  cut: Object.freeze({
    above: 0.55,
    below: 1.8,
    fade: 0.45
  })
});
const ASSISTANT_LIFE_ROOM_STAND_EXT = 0.6;
const assistantLifeRoomVisH = (face, F) => {
  try {
    if (typeof assistantLifeStandVisH === 'function') {
      const v = assistantLifeStandVisH(face, F);
      if (Number.isFinite(v) && v > 0) return v;
    }
  } catch (_) {}
  return F / (ASSISTANT_LIFE_ROOM_STAND_DEF.ec * (face.m || 1)) * (face.fit || 1);
};
const assistantLifeRoomPlace = (x, F, topY, cx) => {
  try {
    if (typeof assistantLifeStandRule === 'function') {
      const r = assistantLifeStandRule({
        face: x.face,
        box: x.box,
        F,
        topY,
        cx
      });
      if (r && Number.isFinite(r.top) && Number.isFinite(r.height)) return r;
    }
  } catch (_) {}
  const D = ASSISTANT_LIFE_ROOM_STAND_DEF,
    U = F * D.len;
  const vh = assistantLifeRoomVisH(x.face, F),
    ih = vh / (x.box.b - x.box.t),
    iw = ih * x.box.ar;
  const visTop = topY - (x.face.top || 0) * vh,
    imgTop = visTop - x.box.t * ih;
  const frameTop = topY - D.cut.above * U,
    frameBottom = topY + D.cut.below * U;
  return {
    top: imgTop,
    height: ih,
    width: iw,
    left: cx - (x.box.l + x.box.r) / 2 * iw,
    clip: [Math.max(0, frameTop - imgTop), Math.max(0, imgTop + ih - frameBottom)],
    fade: x.face.head ? null : [Math.max(0, (frameBottom - D.cut.fade * U - imgTop) / ih), Math.min(1, (frameBottom - imgTop) / ih)],
    frameTop,
    frameBottom,
    visTop,
    visBottom: visTop + vh,
    U
  };
};
const assistantLifeRoomStandLayout = (items, W, usable, deskTop, land, bed = false, hero = false) => {
  const n = items.length;
  if (!n || items.some(x => !x.box)) return null;
  const D = ASSISTANT_LIFE_ROOM_STAND_DEF;
  const span = W * (land ? 0.8 : 0.86),
    sw = span / n,
    x0 = (W - span) / 2;
  let F = hero ? Math.min(usable * {
    1: 0.105,
    2: 0.105,
    3: 0.092,
    4: 0.082
  }[Math.min(4, n)], W * 0.115) : Math.min(usable * {
    1: 0.07,
    2: 0.07,
    3: 0.062,
    4: 0.055
  }[Math.min(4, n)], W * 0.085);
  const visW = (x, f) => assistantLifeRoomVisH(x.face, f) * (x.box.r - x.box.l) * x.box.ar / (x.box.b - x.box.t);
  for (const x of items) {
    const w1 = visW(x, 1);
    if (w1 > 0) F = Math.min(F, sw * 0.98 / w1);
  }
  const U = F * D.len;
  const topY = bed ? deskTop + 0.15 * U - U : deskTop + 0.2 * U - 1.8 * U;
  return items.map((x, i) => {
    const cx = x0 + sw * (i + 0.5);
    const r = assistantLifeRoomPlace(x, F, topY, cx);
    const ext = bed ? 0 : ASSISTANT_LIFE_ROOM_STAND_EXT * U,
      ih = Math.max(1, r.height);
    return {
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      clip: [r.clip[0], Math.max(0, r.clip[1] - ext)],
      fade: r.fade ? [r.fade[0] + ext / ih, Math.min(1, r.fade[1] + ext / ih)] : r.fade,
      cx,
      face: F,
      visTop: r.visTop,
      headTop: topY,
      frameBottom: r.frameBottom + ext,
      w: visW(x, F),
      U
    };
  });
};
function AssistantLifeRoomFigure({
  who,
  src,
  p,
  look,
  sleep = false,
  onPress = null
}) {
  const night = look === 'night' && sleep,
    evening = look === 'evening';
  const tone = night ? 'linear-gradient(100deg,#ffd08a 0%,#c9c2ee 45%,#8a86c0 100%)' : evening ? 'linear-gradient(100deg,#fff6ec 0%,#fbeee4 60%,#f0dcd4 100%)' : 'linear-gradient(100deg,#ffffff 0%,#fbf5f3 60%,#efe3df 100%)';
  const sideMask = sleep ? null : 'linear-gradient(to right,transparent 0,#000 7%,#000 93%,transparent 100%)';
  const fadeMask = p.fade ? `linear-gradient(to bottom,#000 ${(p.fade[0] * 100).toFixed(1)}%,transparent ${(p.fade[1] * 100).toFixed(1)}%)` : null;
  const box = {
    position: 'absolute',
    left: p.left,
    top: p.top,
    width: p.width,
    height: p.height,
    clipPath: `inset(${p.clip[0].toFixed(1)}px 0 ${p.clip[1].toFixed(1)}px 0)`,
    ...(fadeMask || sideMask ? {
      WebkitMaskImage: [fadeMask, sideMask].filter(Boolean).join(','),
      maskImage: [fadeMask, sideMask].filter(Boolean).join(','),
      WebkitMaskComposite: 'source-in',
      maskComposite: 'intersect'
    } : {})
  };
  const shape = {
    WebkitMaskImage: `url(${src})`,
    WebkitMaskSize: '100% 100%',
    maskImage: `url(${src})`,
    maskSize: '100% 100%'
  };
  return React.createElement(React.Fragment, null, sleep && React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: p.cx - p.w * 0.45,
      top: p.frameBottom - 30,
      width: p.w * 0.9,
      height: 26,
      borderRadius: '50%',
      background: 'radial-gradient(#0007,transparent 70%)',
      pointerEvents: 'none'
    }
  }), React.createElement("div", {
    style: box,
    "data-assistant-life-roomview-person": who.id,
    "data-assistant-life-roomview-face": Math.round(p.face),
    "data-assistant-life-roomview-head": Math.round(p.headTop)
  }, React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    "data-assistant-life-roomview-fig": who.id,
    onClick: onPress || undefined,
    style: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      maxWidth: 'none',
      filter: `drop-shadow(0 0 .6px #2a1414cc)${sleep ? ' brightness(.6)' : ''}`,
      cursor: onPress ? 'pointer' : undefined
    }
  }), sleep && React.createElement(AssistantLifeSleepEyes, {
    pid: who.id,
    src: src,
    w: p.width,
    h: p.height,
    style: {
      left: 0,
      top: 0,
      filter: 'brightness(.6)'
    }
  }), React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      ...shape,
      background: tone,
      mixBlendMode: 'multiply',
      pointerEvents: 'none'
    }
  })), sleep && React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: p.cx + p.w * 0.2,
      top: p.visTop,
      fontSize: 18,
      pointerEvents: 'none'
    }
  }, "💤"));
}
function AssistantLifeRoomFront({
  kind,
  cx,
  top,
  w,
  items = []
}) {
  if (kind === 'bed') return React.createElement("div", {
    "aria-hidden": "true",
    "data-assistant-life-roomview-front": "bed",
    style: {
      position: 'absolute',
      left: cx - w / 2,
      top,
      width: w,
      height: 92,
      pointerEvents: 'none'
    }
  }, React.createElement("div", {
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: 46,
      borderRadius: '14px 14px 6px 6px',
      background: 'linear-gradient(#e0e7ff,#a5b4fc)',
      boxShadow: 'inset 0 -6px 0 #818cf8'
    }
  }), React.createElement("div", {
    style: {
      position: 'absolute',
      left: -6,
      right: -6,
      top: 40,
      bottom: 0,
      borderRadius: 8,
      background: 'linear-gradient(#8a5a33,#5c3a1f)'
    }
  }));
  if (kind === 'sofa') return React.createElement("div", {
    "aria-hidden": "true",
    "data-assistant-life-roomview-front": "sofa",
    style: {
      position: 'absolute',
      left: cx - w / 2,
      top,
      width: w,
      height: 96,
      pointerEvents: 'none'
    }
  }, React.createElement("div", {
    style: {
      position: 'absolute',
      left: 8,
      right: 8,
      top: 0,
      height: 52,
      borderRadius: '18px 18px 8px 8px',
      background: 'linear-gradient(#f9a8d4,#db2777)',
      boxShadow: 'inset 0 -8px 0 #be185d'
    }
  }), React.createElement("div", {
    style: {
      position: 'absolute',
      left: -4,
      width: 34,
      top: 18,
      bottom: 6,
      borderRadius: 14,
      background: 'linear-gradient(#f472b6,#be185d)'
    }
  }), React.createElement("div", {
    style: {
      position: 'absolute',
      right: -4,
      width: 34,
      top: 18,
      bottom: 6,
      borderRadius: 14,
      background: 'linear-gradient(#f472b6,#be185d)'
    }
  }), React.createElement("div", {
    style: {
      position: 'absolute',
      left: 10,
      right: 10,
      top: 46,
      bottom: 0,
      borderRadius: 10,
      background: 'linear-gradient(#be185d,#831843)'
    }
  }));
  return React.createElement("div", {
    "aria-hidden": "true",
    "data-assistant-life-roomview-front": "desk",
    style: {
      position: 'absolute',
      left: cx - w / 2,
      top,
      width: w,
      height: 96,
      pointerEvents: 'none'
    }
  }, React.createElement("div", {
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: 18,
      borderRadius: 6,
      background: 'linear-gradient(#c89060,#a06a3c)',
      boxShadow: '0 4px 6px #0005'
    }
  }), React.createElement("div", {
    style: {
      position: 'absolute',
      left: 10,
      right: 10,
      top: 16,
      bottom: 0,
      borderRadius: '0 0 6px 6px',
      background: 'linear-gradient(#8a5a33,#6b4426)'
    }
  }), items.slice(0, 2).map((e, i) => React.createElement("span", {
    key: i,
    style: {
      position: 'absolute',
      [i ? 'right' : 'left']: 24,
      top: -30,
      fontSize: 28,
      lineHeight: 1
    }
  }, e)));
}
const ASSISTANT_LIFE_ROOM_QUILT = Object.freeze({
  mua: ['#fbcfe8', '#f472b6'],
  kiki: ['#ddd6fe', '#a78bfa'],
  momosuke: ['#fed7aa', '#fb923c'],
  dra: ['#bbf7d0', '#4ade80'],
  atsu: ['#fecaca', '#ef4444'],
  kyuko: ['#bae6fd', '#38bdf8'],
  sorashido: ['#fef08a', '#facc15'],
  erubin: ['#e2e8f0', '#94a3b8']
});
const ASSISTANT_LIFE_SLEEP_EYES = Object.freeze({
  kiki: {
    ang: -3,
    line: '#4a2030',
    eyes: [[0.4492, 0.4868, 0.0579, 0.0703, '#fccfc3'], [0.5592, 0.4766, 0.0579, 0.0664, '#fddbcf']]
  },
  momosuke: {
    ang: -17,
    line: '#5a3a28',
    eyes: [[0.4254, 0.4363, 0.0918, 0.0781, '#e8b8b2'], [0.5967, 0.3836, 0.0918, 0.0859, '#fcece4']]
  },
  atsu: {
    ang: -27,
    line: '#3a1f2a',
    eyes: [[0.4188, 0.3125, 0.0768, 0.0391, '#efa696'], [0.5661, 0.2553, 0.0911, 0.0342, '#f9ccb8']]
  },
  mua: {
    ang: 8,
    line: '#5a3a2a',
    eyes: [[0.46, 0.334, 0.043, 0.048, '#fef3e7'], [0.524, 0.347, 0.032, 0.046, '#fae2d3']]
  },
  kyuko: {
    ang: -10,
    line: '#4a2418',
    eyes: [[0.342, 0.415, 0.117, 0.072, '#f9c7b0'], [0.579, 0.383, 0.142, 0.075, '#fbd6bf']]
  }
});
const ASSISTANT_LIFE_SLEEP_EYES_FACE = Object.freeze({
  mua: {
    ang: 10,
    line: '#5a3a2a',
    eyes: [[0.375, 0.49, 0.14, 0.10, '#fbe5d6'], [0.61, 0.53, 0.115, 0.095, '#fae4d5']]
  },
  kiki: {
    ang: -2,
    line: '#4a2030',
    eyes: [[0.37, 0.555, 0.135, 0.085, '#fbcabd'], [0.645, 0.545, 0.145, 0.105, '#fdd4c8']]
  },
  momosuke: {
    ang: -19,
    line: '#5a3a28',
    eyes: [[0.39, 0.53, 0.11, 0.095, '#f8cac1'], [0.605, 0.455, 0.125, 0.09, '#fad0c7']]
  },
  atsu: {
    ang: -30,
    line: '#3a1f2a',
    eyes: [[0.35, 0.60, 0.095, 0.05, '#f6baa7'], [0.56, 0.48, 0.12, 0.06, '#f8c7b3']]
  },
  kyuko: {
    ang: -11,
    line: '#4a2418',
    eyes: [[0.315, 0.64, 0.145, 0.12, '#f9c7b0'], [0.605, 0.585, 0.185, 0.115, '#fbd6bf']]
  }
});
const ASSISTANT_LIFE_SLEEP_ART = Object.freeze(new Set(['atsu_normal.PNG', 'face/atsu_normal.PNG', 'kiki_normal.PNG', 'face/kiki_normal.PNG', 'halloween/kiki_normal.PNG', 'halloween/face/kiki_normal.PNG', 'kyuko_normal.PNG', 'face/kyuko_normal.PNG', 'myua_normal.PNG', 'face/myua_normal.PNG', 'card-master/myua_normal.PNG', 'card-master/face/myua_normal.PNG', 'halloween/myua_normal.PNG', 'halloween/face/myua_normal.PNG', 'sorashido_normal.PNG', 'face/sorashido_normal.PNG', 'momosuke_normal.PNG', 'face/momosuke_normal.PNG', 'halloween/momosuke_normal.PNG', 'halloween/face/momosuke_normal.PNG', 'winter/kyuko_normal.PNG', 'winter/face/kyuko_normal.PNG', 'twintail/kiki_normal.PNG', 'twintail/face/kiki_normal.PNG', 'santa/myua_normal.PNG', 'santa/face/myua_normal.PNG', 'santa/kiki_normal.PNG', 'santa/face/kiki_normal.PNG', 'santa/momosuke_normal.PNG', 'santa/face/momosuke_normal.PNG', 'santa/sorashido_normal.PNG', 'santa/face/sorashido_normal.PNG', 'santa/atsu_normal.PNG', 'santa/face/atsu_normal.PNG', 'santa/erubin_normal.PNG', 'santa/face/erubin_normal.PNG', 'santa/kyuko_normal.PNG', 'santa/face/kyuko_normal.PNG', 'santa/dra_normal.PNG', 'santa/face/dra_normal.PNG']));
function assistantLifeSleepMeasured(pid, src) {
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  if (!who || !who.imagePrefix || !who.imageDir) return null;
  const s0 = String(src || '').replace(/[?#].*$/, ''),
    base = `${who.imageDir}/`,
    i = s0.indexOf(base);
  const rel = i >= 0 ? s0.slice(i + base.length).replace(/\.webp$/, '.PNG') : '';
  return rel === `${who.imagePrefix}_normal.PNG` ? 'full' : rel === `face/${who.imagePrefix}_normal.PNG` ? 'face' : null;
}
function assistantLifeSleepArt(pid, src) {
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  const s0 = String(src || '').replace(/[?#].*$/, ''),
    dir = who && who.imageDir ? `${who.imageDir}/` : null;
  const rel = dir && s0.includes(dir) ? s0.slice(s0.indexOf(dir) + dir.length).replace(/\.webp$/, '.PNG') : null;
  const out = rel && ASSISTANT_LIFE_SLEEP_ART.has(rel) ? `${dir}${rel.replace(/_normal\.PNG$/, '_sleep.PNG')}` : null;
  return out && typeof assistantArtFile === 'function' ? assistantArtFile(out) : out;
}
const assistantLifeSleepSrc = (pid, src) => {
  const a = assistantLifeSleepArt(pid, src);
  if (a) return a;
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  const face = who && typeof assistantFaceImage === 'function' ? assistantFaceImage(who, 'normal') : null;
  const f = face ? assistantLifeSleepArt(pid, String(face).replace(/\/face\/([^/]+)$/, '/$1')) : null;
  return f || src;
};
const ASSISTANT_LIFE_SLEEP_GLASSES = Object.freeze({
  dra: {
    skin: '#f6be96',
    line: '#372a24',
    lens: '#b2bdc6',
    full: {
      lw: 0.034,
      cover: [[0.35, 0.44, 0.35, 0.44, 0.2], [0.622, 0.437, 0.622, 0.437, 0.19], [0.42, 0.435, 0.56, 0.43, 0.07], [0.225, 0.435, 0.28, 0.435, 0.06], [0.69, 0.43, 0.757, 0.419, 0.075], [0.685, 0.372, 0.7, 0.362, 0.05]],
      eyes: [[0.355, 0.445, 0.075, 0.105], [0.615, 0.44, 0.075, 0.105]]
    },
    face: {
      lw: 0.046,
      cover: [[0.297, 0.51, 0.297, 0.51, 0.27], [0.67, 0.505, 0.67, 0.505, 0.265], [0.4, 0.50, 0.58, 0.495, 0.09], [0.14, 0.495, 0.2, 0.5, 0.085], [0.76, 0.50, 0.832, 0.48, 0.095], [0.755, 0.42, 0.78, 0.4, 0.07]],
      eyes: [[0.30, 0.515, 0.10, 0.14], [0.66, 0.51, 0.10, 0.14]]
    }
  }
});
function assistantLifeSleepGlassesDef(pid, src) {
  const g = ASSISTANT_LIFE_SLEEP_GLASSES[pid],
    who = typeof assistantById === 'function' ? assistantById(pid) : null;
  if (!g || !who || !assistantLifeSleepMeasured(pid, src)) return null;
  return g;
}
function AssistantLifeSleepGlassesPut({
  pid,
  src,
  gw,
  style
}) {
  const g = assistantLifeSleepGlassesDef(pid, src);
  if (!g || !(gw > 0)) return null;
  const W = gw * 1.2,
    H = gw * 0.72,
    x = W / 2,
    y = H * 0.56,
    r = gw * 0.2,
    lw = Math.max(1.1, gw * 0.075),
    c1 = x - gw * 0.27,
    c2 = x + gw * 0.27;
  return React.createElement("svg", {
    "aria-hidden": "true",
    "data-assistant-life-sleep-glasses-put": pid,
    width: W,
    height: H,
    viewBox: `0 0 ${W} ${H}`,
    style: {
      position: 'absolute',
      overflow: 'visible',
      pointerEvents: 'none',
      ...style
    }
  }, React.createElement("ellipse", {
    cx: x,
    cy: y + r * 1.25,
    rx: gw * 0.56,
    ry: r * 0.3,
    fill: "#000",
    opacity: ".22"
  }), React.createElement("path", {
    d: `M${c1 - r},${y - r * 0.2} L${c1 - r - gw * 0.02},${y - r * 1.05} L${c2 + r * 0.2},${y - r * 1.3}`,
    fill: "none",
    stroke: g.line,
    strokeWidth: lw * 0.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    opacity: ".85"
  }), React.createElement("path", {
    d: `M${c2 + r},${y - r * 0.2} L${c2 + r + gw * 0.02},${y - r * 1.05}`,
    fill: "none",
    stroke: g.line,
    strokeWidth: lw * 0.8,
    strokeLinecap: "round",
    opacity: ".85"
  }), [c1, c2].map((c, i) => React.createElement("g", {
    key: i
  }, React.createElement("ellipse", {
    cx: c,
    cy: y,
    rx: r,
    ry: r * 0.95,
    fill: g.lens,
    stroke: g.line,
    strokeWidth: lw
  }), React.createElement("path", {
    d: `M${c - r * 0.45},${y - r * 0.1} l${r * 0.4},${-r * 0.45}`,
    fill: "none",
    stroke: "#fff",
    strokeWidth: lw * 0.6,
    strokeLinecap: "round",
    opacity: ".8"
  }))), React.createElement("path", {
    d: `M${c1 + r},${y - r * 0.1} Q${x},${y - r * 0.5} ${c2 - r},${y - r * 0.1}`,
    fill: "none",
    stroke: g.line,
    strokeWidth: lw,
    strokeLinecap: "round"
  }));
}
function AssistantLifeSleepGlassesOff({
  g,
  pid,
  isFace,
  w,
  h,
  style
}) {
  const d = isFace ? g.face : g.full;
  const three = (cx, cy, s, eh) => {
    const X = v => (cx + v * s).toFixed(2),
      Y = v => (cy + v * eh).toFixed(2);
    return `M${X(-0.45)},${Y(-0.5)} C${X(0.6)},${Y(-0.62)} ${X(0.6)},${Y(-0.04)} ${X(-0.12)},${Y(-0.02)} C${X(0.7)},${Y(0)} ${X(0.62)},${Y(0.62)} ${X(-0.5)},${Y(0.5)}`;
  };
  return React.createElement("svg", {
    "data-assistant-life-roomview-sleep-eyes": pid,
    "data-assistant-life-sleep-glasses-off": pid,
    width: w,
    height: h,
    viewBox: `0 0 ${w} ${h}`,
    style: {
      position: 'absolute',
      overflow: 'visible',
      pointerEvents: 'none',
      ...style
    }
  }, d.cover.map(([x1, y1, x2, y2, t], i) => React.createElement("path", {
    key: i,
    d: `M${x1 * w},${y1 * h} L${x2 * w + 0.01},${y2 * h}`,
    fill: "none",
    stroke: g.skin,
    strokeWidth: t * w,
    strokeLinecap: "round"
  })), d.eyes.map(([cx, cy, ew, eh], i) => React.createElement("path", {
    key: `e${i}`,
    d: three(cx * w, cy * h, ew * w, eh * h),
    fill: "none",
    stroke: g.line,
    strokeWidth: Math.max(1, d.lw * w),
    strokeLinecap: "round",
    strokeLinejoin: "round"
  })));
}
function AssistantLifeSleepEyes({
  pid,
  src,
  w,
  h,
  style
}) {
  const gl = assistantLifeSleepGlassesDef(pid, src);
  if (gl) return React.createElement(AssistantLifeSleepGlassesOff, {
    g: gl,
    pid: pid,
    isFace: /\/face\//.test(String(src || '')),
    w: w,
    h: h,
    style: style
  });
  if (/_sleep\.(?:PNG|webp)/i.test(String(src || ''))) return null;
  {
    const art = assistantLifeSleepArt(pid, src);
    if (art) {
      const filter = style && style.filter ? String(style.filter).replace(/drop-shadow\((?:[^()]|\([^()]*\))*\)/g, '').trim() || undefined : undefined;
      const isFaceIcon = /\/face\//.test(String(src || ''));
      return React.createElement("img", {
        "data-assistant-life-roomview-sleep-eyes": pid,
        src: art,
        alt: "",
        "aria-hidden": "true",
        draggable: false,
        style: {
          position: 'absolute',
          width: w,
          height: h,
          maxWidth: 'none',
          pointerEvents: 'none',
          ...(isFaceIcon ? {
            background: '#16122a',
            borderRadius: 14
          } : {}),
          ...style,
          filter
        }
      });
    }
  }
  const isFace = /\/face\//.test(String(src || ''));
  const def = (isFace ? ASSISTANT_LIFE_SLEEP_EYES_FACE : ASSISTANT_LIFE_SLEEP_EYES)[pid];
  const who = typeof assistantById === 'function' ? assistantById(pid) : null;
  if (!def || !who || !assistantLifeSleepMeasured(pid, src)) return null;
  const fid = `mhlse-${pid}${isFace ? '-f' : ''}`;
  return React.createElement("svg", {
    "data-assistant-life-roomview-sleep-eyes": pid,
    width: w,
    height: h,
    viewBox: `0 0 ${w} ${h}`,
    style: {
      position: 'absolute',
      overflow: 'visible',
      pointerEvents: 'none',
      ...style
    }
  }, React.createElement("defs", null, React.createElement("filter", {
    id: fid,
    x: "-50%",
    y: "-50%",
    width: "200%",
    height: "200%"
  }, React.createElement("feGaussianBlur", {
    stdDeviation: Math.max(0.6, w * 0.006)
  }))), def.eyes.map(([fx, fy, fw, fh, skin], i) => {
    const cx = fx * w,
      cy = fy * h,
      ew = fw * w,
      eh = fh * h;
    const outer = i === 0 ? -1 : 1;
    const lw = Math.max(1.1, eh * 0.11);
    const lid = `M${cx - ew * 0.5},${cy} Q${cx},${cy + eh * 0.42} ${cx + ew * 0.5},${cy}`;
    const ox = cx + outer * ew * 0.42,
      oy = cy + eh * 0.08;
    return React.createElement("g", {
      key: i,
      transform: `rotate(${def.ang} ${cx} ${cy})`
    }, React.createElement("ellipse", {
      cx: cx,
      cy: cy + eh * 0.04,
      rx: ew * 0.6,
      ry: eh * 0.62,
      fill: skin,
      filter: `url(#${fid})`
    }), React.createElement("ellipse", {
      cx: cx,
      cy: cy + eh * 0.04,
      rx: ew * 0.54,
      ry: eh * 0.54,
      fill: skin
    }), React.createElement("path", {
      d: lid,
      fill: "none",
      stroke: def.line,
      strokeWidth: lw,
      strokeLinecap: "round"
    }), [0, 1, 2].map(k => React.createElement("path", {
      key: k,
      d: `M${ox - outer * k * ew * 0.12},${oy + k * eh * 0.07} l${outer * ew * (0.14 - k * 0.02)},${eh * (0.16 + k * 0.03)}`,
      fill: "none",
      stroke: def.line,
      strokeWidth: lw * 0.8,
      strokeLinecap: "round"
    })));
  }));
}
const ASSISTANT_LIFE_SLEEP_FACE = Object.freeze({
  'santa/atsu': {
    top: 0.011,
    eye: 0.124,
    chin: 0.158,
    m: 0.28
  },
  'santa/erubin': {
    top: 0.071,
    eye: 0.150,
    chin: 0.206,
    m: 0.424
  },
  'santa/momosuke': {
    top: 0.19,
    eye: 0.279,
    chin: 0.33,
    m: 0.6
  },
  'santa/kyuko': {
    top: 0.09,
    eye: 0.201,
    chin: 0.247,
    m: 0.342
  },
  'santa/sorashido': {
    top: 0.011,
    eye: 0.124,
    chin: 0.165,
    m: 0.32
  },
  'santa/dra': {
    head: true,
    top: 0.25,
    eye: 0.49,
    chin: 0.80,
    m: 1.42
  }
});
const assistantLifeSleepFaceOwn = src => {
  const m = /\/assistant\/((?:[a-z0-9-]+\/)?[a-z]+)_sleep\.(?:png|webp)/i.exec(String(src || ''));
  return m ? ASSISTANT_LIFE_SLEEP_FACE[m[1]] || null : null;
};
const assistantLifeSleepBaseSrc = src => {
  const s = String(src || '');
  return /_sleep\.(png|webp)(?:[?#].*)?$/i.test(s) ? s.replace(/_sleep\.(png|webp)/i, '_normal.$1') : null;
};
function AssistantLifeRoomBed({
  id,
  W,
  floorY,
  sleepers = [],
  look
}) {
  const bw = Math.min(W * 0.8, 340),
    left = W / 2 - bw / 2,
    bottom = floorY + 58,
    mattTop = bottom - 50;
  const quilt = ASSISTANT_LIFE_ROOM_QUILT[id] || ASSISTANT_LIFE_ROOM_QUILT.mua;
  const pillow = {
    left: left + 22,
    top: mattTop - 20,
    w: Math.min(110, bw * 0.34),
    h: 36
  };
  const [boxes, setBoxes] = React.useState({});
  const items = sleepers.map(pid => {
    const a = assistantById(pid);
    if (!a) return null;
    const src = assistantLifeSleepSrc(pid, assistantFullImage(a, 'normal'));
    const own = assistantLifeSleepFaceOwn(src);
    return {
      pid,
      who: a,
      src,
      own: !!own,
      face: own || assistantLifeRoomFaceOf(pid, src)
    };
  }).filter(Boolean);
  const key = items.map(x => x.src).join('|');
  const boxOf = src => typeof assistantLifeStandBox === 'function' ? assistantLifeStandBox(src) : Promise.resolve(null);
  React.useEffect(() => {
    let alive = true;
    Promise.all(items.map(x => {
      const base = x.own ? null : assistantLifeSleepBaseSrc(x.src);
      return Promise.all([boxOf(x.src), base ? boxOf(base) : null]).then(([b, nb]) => b && nb && Math.abs(nb.ar - b.ar) / b.ar < 0.02 ? nb : b);
    })).then(bs => {
      if (!alive) return;
      const o = {};
      items.forEach((x, i) => {
        o[x.src] = bs[i] || {
          t: 0,
          b: 1,
          l: 0,
          r: 1,
          ar: 0.7
        };
      });
      setBoxes(o);
    });
    return () => {
      alive = false;
    };
  }, [key]);
  const F = Math.min(30, W * 0.078);
  const night = look === 'night';
  const heads = items.map((x, i) => {
    const box = boxes[x.src];
    if (!box) return null;
    const r = assistantLifeRoomPlace({
      ...x,
      box
    }, F, 0, 0);
    const U = r.U || F * 2.63;
    const cw0 = U * 1.2,
      ch0 = U * 1.32;
    const ex = 0.38 * U,
      ey = 0.18 * U,
      cw = cw0 + ey * 2,
      ch = ch0 + ex,
      y0 = -0.22 * U - ex;
    const cx = pillow.left + ch0 / 2 + 2 + i * 14 - ex / 2,
      cy = pillow.top + pillow.h * 0.6 - cw0 / 2 - i * 6;
    const imgLeft = r.left + cw / 2;
    const k = 1;
    const eyeOrigin = `${((box.l + box.r) / 2 * 100).toFixed(1)}% ${((box.t + (x.face.eye || 0.33) * (box.b - box.t)) * 100).toFixed(1)}%`;
    const shrink = k < 0.999 ? {
      transform: `scale(${k.toFixed(3)})`,
      transformOrigin: eyeOrigin
    } : {};
    const vis = (box.b - box.t) * r.height,
      imgTop = r.top - y0,
      eyeF = x.face.eye || 0.33;
    const chinF = Number.isFinite(x.face.chin) ? x.face.chin : Math.min(1, eyeF + (eyeF - (x.face.top || 0)) * 0.9);
    const yAt = f => imgTop + (box.t + eyeF * (box.b - box.t)) * r.height + (f - eyeF) * vis * k - ch / 2;
    const S = Math.sin(78 * Math.PI / 180);
    const chinPct = Math.max(30, Math.min(100, (yAt(chinF) + ch / 2) / ch * 100));
    const fadeEnd = Math.min(100, chinPct + 2),
      fadeStart = Math.min((0.82 * ch0 + ex) / ch * 100, fadeEnd - 7);
    const fadeAt = `${fadeStart.toFixed(1)}%`;
    const feather = `linear-gradient(to right,transparent,#000 22%,#000 78%,transparent),linear-gradient(to bottom,transparent,#000 20%,#000 ${fadeAt},transparent ${fadeEnd.toFixed(1)}%)`;
    return {
      x,
      i,
      box,
      r,
      cw,
      ch,
      y0,
      cx,
      cy,
      fadeAt,
      feather,
      imgLeft,
      shrink,
      k,
      eyeX: cx + yAt(eyeF) * S,
      chinX: cx + yAt(chinF) * S,
      topX: cx + yAt(x.face.top || 0) * S
    };
  }).filter(Boolean);
  return React.createElement("div", {
    "aria-hidden": "true",
    "data-assistant-life-roomview-front": "bed",
    className: "pointer-events-none absolute inset-0"
  }, React.createElement("span", {
    style: {
      position: 'absolute',
      left: left - 6,
      top: bottom - 6,
      width: bw + 12,
      height: 18,
      borderRadius: '50%',
      background: 'radial-gradient(#0007,transparent 70%)'
    }
  }), [left + 8, left + bw - 20].map((x, i) => React.createElement("span", {
    key: i,
    style: {
      position: 'absolute',
      left: x,
      top: bottom - 14,
      width: 12,
      height: 16,
      borderRadius: 3,
      background: '#5c3a1f'
    }
  })), React.createElement("span", {
    style: {
      position: 'absolute',
      left,
      top: mattTop - 64,
      width: 18,
      height: 118,
      borderRadius: '9px 9px 3px 3px',
      background: 'linear-gradient(90deg,#a06a3c,#7a4a2a)',
      boxShadow: '2px 0 4px #0004'
    }
  }), React.createElement("span", {
    style: {
      position: 'absolute',
      left: left + bw - 16,
      top: mattTop - 22,
      width: 16,
      height: 76,
      borderRadius: '8px 8px 3px 3px',
      background: 'linear-gradient(90deg,#a06a3c,#7a4a2a)'
    }
  }), React.createElement("span", {
    style: {
      position: 'absolute',
      left: left + 14,
      top: mattTop + 18,
      width: bw - 26,
      height: 26,
      borderRadius: 4,
      background: 'linear-gradient(#8a5a33,#6b4426)'
    }
  }), React.createElement("span", {
    style: {
      position: 'absolute',
      left: left + 14,
      top: mattTop + 2,
      width: bw - 26,
      height: 20,
      borderRadius: 6,
      background: '#f8fafc'
    }
  }), React.createElement("span", {
    "data-assistant-life-roomview-pillow": true,
    style: {
      position: 'absolute',
      left: pillow.left,
      top: pillow.top,
      width: pillow.w,
      height: pillow.h,
      borderRadius: 16,
      background: 'linear-gradient(#ffffff,#e2e8f0)',
      boxShadow: 'inset 0 -4px 0 #cbd5e1, 0 2px 3px #0003'
    }
  }), items.filter(x => assistantLifeSleepGlassesDef(x.pid, x.src)).slice(0, 1).map(x => {
    const tw = Math.min(34, Math.max(24, left - 6)),
      tx = left - tw - 1,
      ty = mattTop - 12;
    return React.createElement("span", {
      key: `g-${x.pid}`,
      "data-assistant-life-roomview-nightstand": x.pid
    }, React.createElement("span", {
      style: {
        position: 'absolute',
        left: tx + tw * 0.38,
        top: ty + 4,
        width: tw * 0.24,
        height: bottom - ty - 4,
        borderRadius: 2,
        background: 'linear-gradient(90deg,#8a5a33,#6b4426)'
      }
    }), React.createElement("span", {
      style: {
        position: 'absolute',
        left: tx + tw * 0.14,
        top: bottom - 3,
        width: tw * 0.72,
        height: 5,
        borderRadius: 3,
        background: '#5c3a1f'
      }
    }), React.createElement("span", {
      style: {
        position: 'absolute',
        left: tx,
        top: ty,
        width: tw,
        height: 7,
        borderRadius: 4,
        background: 'linear-gradient(#c89060,#a06a3c)',
        boxShadow: '0 2px 3px #0005'
      }
    }), React.createElement(AssistantLifeSleepGlassesPut, {
      pid: x.pid,
      src: x.src,
      gw: tw * 0.74,
      style: {
        left: tx + tw * 0.055,
        top: ty - tw * 0.74 * 0.6,
        filter: night ? 'brightness(.78)' : undefined
      }
    }));
  }), heads.map(({
    x,
    r,
    cw,
    ch,
    y0,
    cx,
    cy,
    feather,
    imgLeft,
    shrink,
    k
  }) => {
    return React.createElement("div", {
      key: x.pid,
      "data-assistant-life-roomview-sleeper": x.pid,
      "data-sleep-k": k.toFixed(2),
      style: {
        position: 'absolute',
        left: cx - cw / 2,
        top: cy - ch / 2,
        width: cw,
        height: ch,
        transform: 'rotate(-78deg)',
        transformOrigin: '50% 50%',
        WebkitMaskImage: feather,
        maskImage: feather,
        WebkitMaskComposite: 'source-in',
        maskComposite: 'intersect'
      }
    }, React.createElement("img", {
      src: x.src,
      alt: "",
      draggable: false,
      style: {
        position: 'absolute',
        left: imgLeft,
        top: r.top - y0,
        width: r.width,
        height: r.height,
        maxWidth: 'none',
        ...shrink,
        filter: `saturate(.9) brightness(${night ? 0.72 : 0.9})`
      }
    }), React.createElement(AssistantLifeSleepEyes, {
      pid: x.pid,
      src: x.src,
      w: r.width,
      h: r.height,
      style: {
        left: imgLeft,
        top: r.top - y0,
        ...shrink,
        filter: `saturate(.9) brightness(${night ? 0.72 : 0.9})`
      }
    }));
  }), (() => {
    const U = U0(F);
    const h0 = heads[0];
    const qx = h0 ? h0.eyeX + 0.6 * (h0.chinX - h0.eyeX) : pillow.left + pillow.w * 0.62;
    const Lh = h0 ? Math.min(U * 0.8, Math.max(U * 0.4, h0.chinX - h0.topX)) : U * 0.6;
    const qTop = items.length ? mattTop + 2 - 0.95 * Lh : mattTop - 30;
    const qw = Math.max(60, left + bw - 14 - qx),
      qh = Math.max(50, mattTop + 34 - qTop);
    const pid = `mhlq-${id}`;
    const X = r => (qw * r).toFixed(1),
      Y = r => (qh * r).toFixed(1);
    const d = `M0,${qh} L0,${Y(0.42)} Q0,${Y(0.3)} ${X(0.05)},${Y(0.28)}` + ` C${X(0.1)},${Y(0.26)} ${X(0.12)},${Y(0.06)} ${X(0.22)},${Y(0.02)}` + ` C${X(0.32)},${Y(-0.01)} ${X(0.4)},${Y(0.04)} ${X(0.46)},${Y(0.16)}` + ` C${X(0.5)},${Y(0.24)} ${X(0.54)},${Y(0.26)} ${X(0.58)},${Y(0.22)}` + ` C${X(0.64)},${Y(0.12)} ${X(0.7)},${Y(0.1)} ${X(0.75)},${Y(0.18)}` + ` C${X(0.79)},${Y(0.26)} ${X(0.83)},${Y(0.34)} ${X(0.87)},${Y(0.3)}` + ` C${X(0.9)},${Y(0.18)} ${X(0.96)},${Y(0.14)} ${X(0.99)},${Y(0.3)}` + ` L${qw},${Y(0.62)} L${qw},${qh} Z`;
    const folds = [[0.5, 0.24, 0.47, 0.75], [0.8, 0.3, 0.82, 0.8], [0.6, 0.2, 0.66, 0.6], [0.2, 0.06, 0.16, 0.5]];
    return React.createElement("svg", {
      "data-assistant-life-roomview-quilt": true,
      width: qw,
      height: qh,
      viewBox: `0 0 ${qw} ${qh}`,
      style: {
        position: 'absolute',
        left: qx,
        top: qTop,
        overflow: 'visible',
        filter: 'drop-shadow(0 4px 5px #0006)'
      }
    }, React.createElement("defs", null, React.createElement("pattern", {
      id: pid,
      width: "14",
      height: "14",
      patternUnits: "userSpaceOnUse",
      patternTransform: "rotate(45)"
    }, React.createElement("rect", {
      width: "14",
      height: "14",
      fill: quilt[0]
    }), React.createElement("rect", {
      width: "2",
      height: "14",
      fill: quilt[1],
      opacity: ".45"
    })), React.createElement("linearGradient", {
      id: `${pid}-s`,
      x1: "0",
      y1: "0",
      x2: "0",
      y2: "1"
    }, React.createElement("stop", {
      offset: "0",
      stopColor: "#fff",
      stopOpacity: ".42"
    }), React.createElement("stop", {
      offset: ".45",
      stopColor: "#fff",
      stopOpacity: "0"
    }), React.createElement("stop", {
      offset: ".8",
      stopColor: "#000",
      stopOpacity: ".12"
    }), React.createElement("stop", {
      offset: "1",
      stopColor: "#000",
      stopOpacity: ".3"
    }))), React.createElement("path", {
      d: d,
      fill: `url(#${pid})`
    }), React.createElement("path", {
      d: d,
      fill: `url(#${pid}-s)`
    }), folds.map(([x1, y1, x2, y2], i) => React.createElement("path", {
      key: i,
      d: `M${X(x1)},${Y(y1)} Q${X((x1 + x2) / 2 + 0.02)},${Y((y1 + y2) / 2)} ${X(x2)},${Y(y2)}`,
      fill: "none",
      stroke: quilt[1],
      strokeOpacity: ".22",
      strokeWidth: "2",
      strokeLinecap: "round"
    })), React.createElement("path", {
      d: `M${X(0.18)},${Y(0.07)} C${X(0.26)},${Y(0.02)} ${X(0.36)},${Y(0.03)} ${X(0.42)},${Y(0.1)}`,
      fill: "none",
      stroke: "#fff",
      strokeOpacity: ".5",
      strokeWidth: "3",
      strokeLinecap: "round"
    }), React.createElement("path", {
      d: `M${X(0.66)},${Y(0.15)} C${X(0.69)},${Y(0.12)} ${X(0.72)},${Y(0.13)} ${X(0.74)},${Y(0.17)}`,
      fill: "none",
      stroke: "#fff",
      strokeOpacity: ".45",
      strokeWidth: "2.5",
      strokeLinecap: "round"
    }), React.createElement("path", {
      d: `M3,${qh} L3,${Y(0.42)} Q3,${Y(0.31)} ${X(0.05)},${Y(0.3)}`,
      fill: "none",
      stroke: "#ffffff",
      strokeOpacity: ".85",
      strokeWidth: "9",
      strokeLinecap: "round"
    }));
  })(), items.length > 0 && React.createElement("span", {
    style: {
      position: 'absolute',
      left: pillow.left + pillow.w * 0.3,
      top: pillow.top - U0(F) * 1.2,
      fontSize: 22
    }
  }, "💤"));
}
const U0 = F => F * 2.63;
const assistantLifeMiniExpr = pid => {
  try {
    const m = typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state.life && ASSISTANT_LIFE_STORE.state.life.moods ? ASSISTANT_LIFE_STORE.state.life.moods[pid] : null;
    return {
      happy: 'happy',
      lonely: 'troubled',
      restless: 'surprise',
      sulky: 'angry',
      sleepy: 'normal',
      eager: 'excited'
    }[m] || 'happy';
  } catch (_) {
    return 'happy';
  }
};
function AssistantLifeRoomMini({
  who,
  src,
  g,
  calm,
  delay = 0,
  onPress = null,
  noTouch = false,
  walk = 0,
  dur = 12
}) {
  const h = Math.round(g.s * 1.3),
    w = Math.round(h * 0.5);
  return React.createElement("button", {
    type: "button",
    "data-assistant-life-roomview-mini": who.id,
    "aria-label": who.name,
    onClick: onPress || undefined,
    className: "absolute",
    style: {
      left: Math.max(2, g.left + (g.s - w) / 2),
      top: g.y + g.s - h,
      width: w,
      height: h,
      padding: 0,
      background: 'none',
      border: 0,
      cursor: onPress ? 'pointer' : 'default',
      pointerEvents: noTouch ? 'none' : undefined,
      '--d': `${walk}px`,
      animation: calm || !walk ? 'none' : `mhlRvMiniWalk ${dur}s ease-in-out ${delay}s infinite`
    }
  }, React.createElement("span", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: -4,
      right: -4,
      bottom: -3,
      height: 10,
      borderRadius: '50%',
      background: 'radial-gradient(#0006,transparent 70%)'
    }
  }), React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    style: {
      position: 'absolute',
      left: '50%',
      bottom: 0,
      height: '100%',
      width: 'auto',
      maxWidth: 'none',
      transform: 'translateX(-50%)',
      transformOrigin: '50% 100%',
      filter: 'drop-shadow(0 0 .6px #2a1414cc)',
      animation: calm ? 'none' : `mhlRvBob 2.6s ease-in-out ${delay}s infinite`
    }
  }));
}
function AssistantLifeRoomScene({
  id,
  look = 'noon',
  land = false,
  people = [],
  sleepIds = [],
  away = null,
  team = [],
  furn = [],
  bubble = '',
  title = '',
  sub = '',
  onBack = null,
  onPerson = null,
  onMasmon = null,
  dock = null,
  backLabel = '← 家へ',
  padLeft = 0,
  layoutWho = null,
  layoutEdit = null,
  layoutItems = null,
  hero = false
}) {
  const ref = React.useRef(null);
  const [size, setSize] = React.useState({
    w: 390,
    h: 640
  });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const re = () => setSize(prev => prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : {
      w: el.clientWidth,
      h: el.clientHeight
    });
    re();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', re);
      return () => window.removeEventListener('resize', re);
    }
    const ro = new ResizeObserver(re);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [tip, setTip] = React.useState(null);
  React.useEffect(() => {
    if (!tip) return undefined;
    const t = setTimeout(() => setTip(null), 2200);
    return () => clearTimeout(t);
  }, [tip]);
  const roomLook = ASSISTANT_LIFE_ROOM_LOOK[id] || ASSISTANT_LIFE_ROOM_LOOK.mua;
  const {
    w: W,
    h: H
  } = size;
  const dockH = dock ? land ? 96 : 104 : 0;
  const topH = hero ? 12 : land ? 46 : 64;
  const usable = Math.max(200, H - dockH - topH);
  const floorY = topH + Math.round(usable * (hero ? 0.6 : land ? 0.58 : 0.56));
  const night = look === 'night',
    evening = look === 'evening';
  const n = Math.max(1, Math.min(4, people.length));
  const deskTop = floorY - Math.round(usable * 0.05);
  const standItems = people.slice(0, 4).map(pid => {
    const a = assistantById(pid);
    if (!a) return null;
    const s0 = assistantFullImage(a, sleepIds.includes(pid) ? 'normal' : 'happy'),
      src = sleepIds.includes(pid) ? assistantLifeSleepSrc(pid, s0) : s0;
    const own = assistantLifeSleepFaceOwn(src);
    return {
      pid,
      who: a,
      src,
      own: !!own,
      face: own || assistantLifeRoomFaceOf(pid, src)
    };
  }).filter(Boolean);
  const [boxes, setBoxes] = React.useState({});
  const srcKey = standItems.map(x => x.src).join('|');
  React.useEffect(() => {
    let alive = true;
    Promise.all(standItems.map(x => typeof assistantLifeStandBox === 'function' ? assistantLifeStandBox(x.src) : Promise.resolve(null))).then(bs => {
      if (!alive) return;
      const o = {};
      standItems.forEach((x, i) => {
        o[x.src] = bs[i] || {
          t: 0,
          b: 1,
          l: 0,
          r: 1,
          ar: 0.7
        };
      });
      setBoxes(o);
    });
    return () => {
      alive = false;
    };
  }, [srcKey]);
  const lay = assistantLifeRoomStandLayout(standItems.map(x => ({
    ...x,
    box: boxes[x.src]
  })), W, usable, deskTop, land, people.length > 0 && people.every(x => sleepIds.includes(x)), hero);
  const asleep = people.length > 0 && people.every(x => sleepIds.includes(x));
  const frontKind = asleep ? 'bed' : ASSISTANT_LIFE_ROOM_FRONT[id] || 'desk';
  const frontW = Math.min(W - 24, lay ? Math.round(Math.max(...lay.map(p => p.cx + p.w / 2)) - Math.min(...lay.map(p => p.cx - p.w / 2)) + 60) : Math.round(W * 0.6));
  const minis = !asleep ? people.slice(0, 4).filter(pid => !sleepIds.includes(pid)).map(pid => {
    const a = assistantById(pid);
    const ex = assistantLifeMiniExpr(pid);
    const src = a && typeof assistantFullBodyImage === 'function' ? assistantFullBodyImage(a, ex) : null;
    return src ? {
      pid,
      who: a,
      src
    } : null;
  }).filter(Boolean) : [];
  const miniN = minis.length,
    mN = team.length + miniN,
    rows = mN > 4 ? 2 : 1,
    perRow = Math.ceil(mN / rows);
  const bedLow = floorY + 66;
  const mBig = Math.round(Math.min(78, (W - 24) / Math.max(4, perRow) * 0.9, (H - dockH - floorY - 40) / (rows === 2 ? 1.9 : 1.15), asleep ? Math.max(24, (H - dockH - bedLow - 6) / (rows === 2 ? 1.62 : 1)) : 999));
  const calm = assistantLifeRoomCalm();
  const rvSlot = j => {
    const row = rows === 2 && j < perRow ? 0 : 1,
      k = rows === 2 && j >= perRow ? j - perRow : j,
      cnt = rows === 2 ? row === 0 ? perRow : mN - perRow : mN;
    const s = row === 0 && rows === 2 ? Math.round(mBig * 0.8) : mBig;
    const span = W - 24,
      x = 12 + span / cnt * (k + 0.5) - s / 2 + (row === 1 && rows === 2 ? span / cnt / 4 : 0);
    const yTop = asleep ? floorY + 70 : floorY + 18;
    const y = hero && !asleep ? H - dockH - s - 8 - (row === 0 && rows === 2 ? Math.round(s * 1.05) : 0) : asleep ? rows === 2 && row === 0 ? Math.max(bedLow, H - dockH - 6 - mBig - Math.round(s * 0.78)) : Math.max(bedLow, H - dockH - 6 - s - (rows === 2 ? 0 : Math.max(0, Math.round((H - dockH - bedLow - s - 6) * 0.35)))) : Math.min(H - dockH - s - 6, row === 0 && rows === 2 ? yTop : yTop + (rows === 2 ? s * 0.85 : Math.max(6, (H - dockH - yTop - s) * 0.4)));
    const d = Math.round((j % 2 ? -1 : 1) * Math.min(28, span / cnt / 3));
    return {
      s,
      y,
      d,
      left: Math.max(4, Math.min(W - s - 4, x))
    };
  };
  const miniWalk = j => {
    const g = rvSlot(j),
      row = rows === 2 && j < perRow ? 0 : 1,
      cnt = rows === 2 ? row === 0 ? perRow : mN - perRow : mN;
    const room = (W - 24) / cnt - g.s * 0.85;
    return Math.round(Math.max(6, Math.min(26, room))) * (j % 2 ? -1 : 1);
  };
  const LIGHT_KEYS = ['lantern', 'pendant'];
  const lightSt = typeof useAssistantLifeLayoutState === 'function' ? useAssistantLifeLayoutState() : null;
  const lightGift = typeof useAssistantLifeGiftState === 'function' ? useAssistantLifeGiftState() : null;
  const layoutOn = (!!layoutWho || Array.isArray(layoutItems)) && typeof assistantLifeRoomEditEnabled === 'function' && assistantLifeRoomEditEnabled() && typeof AssistantLifeRoomLayoutLayer === 'function';
  const layoutGeom = {
    W,
    top: topH,
    floorY,
    bottom: H - dockH
  };
  const furnBox = slot => slot === 'ceil' ? {
    left: W * 0.42,
    top: topH + 6,
    fs: 36
  } : slot === 'wall' ? {
    left: W * 0.06,
    top: topH + usable * 0.18,
    fs: 44
  } : {
    left: W * 0.06,
    top: floorY - 58,
    fs: 52
  };
  const lights = (() => {
    try {
      if (layoutOn) {
        const list = layoutEdit ? layoutEdit.items : Array.isArray(layoutItems) ? layoutItems : typeof assistantLifeLayoutOf === 'function' ? assistantLifeLayoutOf(layoutWho, lightSt || undefined, lightGift || undefined) : [];
        return (Array.isArray(list) ? list : []).filter(it => it && LIGHT_KEYS.includes(it.k)).map(it => {
          const q = assistantLifeLayoutPx(it, layoutGeom);
          const fs = Math.round(assistantLifeLayoutBase(layoutGeom) * (it.s || 1));
          return {
            x: q.left,
            y: q.top,
            r: fs
          };
        });
      }
      return furn.filter(f => LIGHT_KEYS.includes(f.key)).map(f => {
        const b = furnBox(f.slot);
        return {
          x: b.left + b.fs / 2,
          y: b.top + b.fs / 2,
          r: b.fs
        };
      });
    } catch (_) {
      return [];
    }
  })();
  const lit = night && !asleep && lights.length > 0;
  return React.createElement("div", {
    ref: ref,
    className: "relative h-full w-full overflow-hidden",
    "data-assistant-life-roomview": id,
    "data-assistant-life-roomview-look": look,
    style: {
      background: `linear-gradient(${roomLook.wall[0]},${roomLook.wall[1]})`
    }
  }, React.createElement("style", null, `@keyframes mhlRvBob{0%,100%{transform:translateX(-50%) scaleY(1)}50%{transform:translateX(-50%) scaleY(1.025)}}@keyframes mhlRvMiniWalk{0%,12%{transform:translateX(0) scaleX(1)}38%{transform:translateX(var(--d)) scaleX(1)}38.1%,52%{transform:translateX(var(--d)) scaleX(-1)}52.1%,54%{transform:translateX(var(--d)) scaleX(1)}78%{transform:translateX(0) scaleX(1)}78.1%,92%{transform:translateX(0) scaleX(-1)}92.1%,100%{transform:translateX(0) scaleX(1)}}@keyframes mhlRvWalk{0%,18%{transform:translateX(0)}45%,62%{transform:translateX(var(--d))}90%,100%{transform:translateX(0)}}`), React.createElement("div", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: floorY - 64,
      height: 64,
      background: 'linear-gradient(#ffffff40,#00000018)',
      borderTop: '3px solid #00000022'
    }
  }), React.createElement("div", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: floorY,
      bottom: 0,
      background: 'repeating-linear-gradient(90deg,#c4895a 0 64px,#b87c4d 64px 66px),linear-gradient(#cf9562,#9a6a40)',
      backgroundBlendMode: 'multiply',
      borderTop: '4px solid #6b4426'
    }
  }), React.createElement("div", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      right: W * 0.06,
      top: topH + usable * 0.06,
      width: Math.min(130, W * 0.3),
      height: Math.min(96, usable * 0.22),
      borderRadius: 8,
      border: '6px solid #ffffff99',
      background: night ? 'radial-gradient(circle at 70% 30%,#fff 0 5px,transparent 6px),linear-gradient(#0b1030,#1e2a5a)' : evening ? 'linear-gradient(#f59e0b,#fb7185)' : look === 'morning' ? 'linear-gradient(#93c5fd,#fde68a)' : 'linear-gradient(#7cc4ff,#d6f0ff)'
    }
  }, React.createElement("span", {
    style: {
      position: 'absolute',
      left: '50%',
      top: 0,
      bottom: 0,
      width: 4,
      marginLeft: -2,
      background: '#ffffffcc'
    }
  }), React.createElement("span", {
    style: {
      position: 'absolute',
      top: '50%',
      left: 0,
      right: 0,
      height: 4,
      marginTop: -2,
      background: '#ffffffcc'
    }
  }), React.createElement("span", {
    style: {
      position: 'absolute',
      left: -10,
      right: -10,
      bottom: -13,
      height: 8,
      borderRadius: 3,
      background: '#ffffffd9',
      boxShadow: '0 2px 3px #0003'
    }
  }), React.createElement("span", {
    style: {
      position: 'absolute',
      left: -9,
      top: -6,
      bottom: -4,
      width: 14,
      borderRadius: '4px 8px 8px 4px',
      background: 'linear-gradient(90deg,#f9a8d4,#f472b6)'
    }
  }), React.createElement("span", {
    style: {
      position: 'absolute',
      right: -9,
      top: -6,
      bottom: -4,
      width: 14,
      borderRadius: '8px 4px 4px 8px',
      background: 'linear-gradient(90deg,#f472b6,#f9a8d4)'
    }
  })), night && !lit && React.createElement("div", {
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-0",
    style: {
      background: 'radial-gradient(circle at 18% 30%,#ffc46b40 0,#ffc46b18 110px,transparent 220px),#050a2480'
    }
  }), lit && React.createElement("div", {
    "aria-hidden": "true",
    "data-assistant-life-roomview-lit": true,
    className: "pointer-events-none absolute inset-0",
    style: {
      background: `${lights.map(l => `radial-gradient(circle at ${l.x.toFixed(0)}px ${l.y.toFixed(0)}px,#fff3c8d0 0,#ffd88a88 ${Math.round(l.r * 0.7)}px,#ffc46b38 ${Math.round(W * 0.45)}px,transparent ${Math.round(W * 0.8)}px)`).join(',')},#0a1030${'26'}`,
      mixBlendMode: 'normal'
    }
  }), night && !lit && React.createElement("span", {
    "aria-hidden": "true",
    className: "pointer-events-none absolute",
    style: {
      left: W * 0.08,
      top: topH + 2,
      fontSize: 26
    }
  }, "🏮"), evening && React.createElement("div", {
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-0",
    style: {
      background: '#ff8a3018'
    }
  }), layoutOn && React.createElement(AssistantLifeRoomLayoutLayer, {
    who: layoutWho,
    items: layoutEdit ? layoutEdit.items : layoutItems,
    geom: layoutGeom,
    front: false,
    onTip: layoutEdit ? null : setTip
  }), !layoutOn && furn.map(f => {
    const b = furnBox(f.slot);
    return React.createElement("button", {
      key: f.slot,
      type: "button",
      "data-assistant-life-roomview-furn": f.key,
      onClick: () => setTip(`${f.emoji} ${f.name}`),
      className: "absolute",
      style: {
        left: b.left,
        top: b.top,
        fontSize: b.fs,
        lineHeight: 1,
        filter: 'drop-shadow(0 5px 4px #0005)'
      }
    }, f.emoji);
  }), asleep && React.createElement(AssistantLifeRoomBed, {
    id: id,
    W: W,
    floorY: floorY,
    sleepers: people,
    look: look
  }), !asleep && lay && standItems.map((x, i) => sleepIds.includes(x.pid) ? React.createElement(AssistantLifeRoomFigure, {
    key: x.pid,
    who: x.who,
    src: x.src,
    p: lay[i],
    look: look,
    sleep: true,
    onPress: onPerson ? () => onPerson(x.pid) : null
  }) : null), people.length > 0 && !asleep && React.createElement(AssistantLifeRoomFront, {
    kind: frontKind,
    cx: W / 2,
    top: lay && !asleep ? Math.max(...lay.map(p => Math.min(p.frameBottom, p.top + p.height) - 6)) : deskTop,
    w: frontW,
    items: ASSISTANT_LIFE_ROOM_DESK_ITEMS[id] || []
  }), layoutOn && React.createElement(AssistantLifeRoomLayoutLayer, {
    who: layoutWho,
    items: layoutEdit ? layoutEdit.items : layoutItems,
    geom: layoutGeom,
    front: true,
    onTip: layoutEdit ? null : setTip
  }), away && hero && (() => {
    const aw = assistantById(id),
      plain = t => String(t || '').replace(/^[^\p{L}\p{N}]+/u, '');
    return React.createElement("div", {
      className: "absolute flex items-center gap-3 rounded-2xl border border-[#3b3566] bg-[#151130] p-3 text-left",
      style: {
        left: '50%',
        top: Math.round((topH + floorY) / 2 + usable * 0.08),
        transform: 'translate(-50%,-50%)',
        width: 'max-content',
        maxWidth: 'calc(100% - 24px)'
      },
      "data-assistant-life-roomview-away": true,
      "data-assistant-life-roomview-away-hero": true
    }, aw && typeof AssistantFace === 'function' ? React.createElement(AssistantFace, {
      who: aw,
      size: W < 340 ? 64 : 88,
      accent: aw.accent || '#f472b6'
    }) : null, React.createElement("div", {
      className: "min-w-0"
    }, React.createElement("p", {
      className: "text-[11px] font-bold leading-tight text-slate-300"
    }, "お出かけ中"), React.createElement("p", {
      className: "whitespace-nowrap text-[16px] font-black leading-snug text-white"
    }, plain(away.title)), away.sub && React.createElement("p", {
      className: "text-[11px] font-bold leading-snug text-slate-300",
      style: {
        wordBreak: 'auto-phrase'
      }
    }, away.sub)));
  })(), away && !hero && React.createElement("div", {
    className: "absolute rounded-2xl border-2 border-pink-300 bg-slate-950/90 px-3 py-2 text-left",
    style: {
      top: topH + 10,
      left: 10,
      maxWidth: 'calc(100% - 20px)'
    },
    "data-assistant-life-roomview-away": true
  }, React.createElement("p", {
    className: "whitespace-nowrap text-[16px] font-black text-white"
  }, away.title), away.sub && React.createElement("p", {
    className: "whitespace-nowrap text-[11px] font-bold text-slate-300"
  }, away.sub)), asleep && night && !lit && React.createElement("div", {
    "aria-hidden": "true",
    "data-assistant-life-roomview-sleepdark": true,
    className: "pointer-events-none absolute inset-0",
    style: {
      background: 'radial-gradient(circle at 18% 30%,#ffc46b40 0,#ffc46b18 110px,transparent 220px),#050a2480'
    }
  }), layoutOn && layoutEdit && React.createElement(AssistantLifeRoomLayoutHandles, {
    items: layoutEdit.items,
    geom: layoutGeom,
    sel: layoutEdit.sel,
    onSelect: layoutEdit.onSelect,
    onMove: layoutEdit.onMove,
    onDrop: layoutEdit.onDrop,
    onScale: layoutEdit.onScale
  }), people.length > 0 && !asleep && minis.length > 0 && React.createElement("div", {
    "aria-hidden": "true",
    "data-assistant-life-roomview-floorlight": true,
    className: "pointer-events-none absolute inset-x-0",
    style: {
      top: floorY,
      height: Math.max(60, H - dockH - floorY),
      background: night ? 'linear-gradient(#ffd99a88,#ffd99a50 55%,transparent)' : 'linear-gradient(#fff3d052,#fff3d022 55%,transparent)'
    }
  }), team.map((t, i) => {
    const g = rvSlot(i + miniN),
      s = g.s,
      y = g.y,
      d = g.d;
    const mt = {
      monster: t.monster,
      nick: t.nick,
      dye: {
        colors: t.colors || []
      }
    };
    return React.createElement("button", {
      key: `${t.monster}-${i}`,
      type: "button",
      "data-assistant-life-roomview-masmon": i,
      "aria-label": t.nick || 'マスモン',
      onClick: () => onMasmon ? onMasmon(i) : setTip(t.nick),
      className: "absolute",
      style: {
        left: g.left,
        top: y,
        width: s,
        height: s,
        pointerEvents: layoutOn && layoutEdit ? 'none' : undefined,
        '--d': `${d}px`,
        animation: calm ? 'none' : `mhlRvWalk ${7 + i % 3 * 2}s ease-in-out ${i * 0.7}s infinite`
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      style: {
        position: 'absolute',
        left: 6,
        right: 6,
        bottom: -3,
        height: 10,
        borderRadius: '50%',
        background: 'radial-gradient(#0006,transparent 70%)'
      }
    }), typeof AssistantMasmonPic === 'function' ? React.createElement(AssistantMasmonPic, {
      t: mt,
      size: s
    }) : null);
  }), minis.map((m, j) => {
    const g = rvSlot(j);
    return React.createElement(AssistantLifeRoomMini, {
      key: m.pid,
      who: m.who,
      src: m.src,
      g: g,
      calm: calm,
      delay: j * 0.6,
      noTouch: !!(layoutOn && layoutEdit),
      onPress: onPerson ? () => onPerson(m.pid) : null,
      walk: miniWalk(j),
      dur: 10 + j % 3 * 2.5
    });
  }), !asleep && lay && standItems.map((x, i) => sleepIds.includes(x.pid) ? null : React.createElement(AssistantLifeRoomFigure, {
    key: x.pid,
    who: x.who,
    src: x.src,
    p: lay[i],
    look: look,
    onPress: onPerson ? () => onPerson(x.pid) : null
  })), bubble && people.length > 0 && React.createElement("p", {
    className: "absolute z-[6] max-w-[64%] rounded-2xl bg-white px-2.5 py-1.5 text-[12px] font-black leading-snug text-slate-900 shadow",
    style: {
      left: W * 0.24,
      top: Math.max(topH + 8, (lay ? Math.min(...lay.map(p => p.visTop)) : deskTop - 200) - 40),
      wordBreak: 'auto-phrase'
    },
    "data-assistant-life-roomview-bubble": true
  }, bubble), (title || sub || onBack) && React.createElement("div", {
    className: "absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-[#0b1020f0] to-transparent px-3 pb-4",
    style: {
      paddingTop: land ? 6 : 'calc(8px + env(safe-area-inset-top))',
      paddingLeft: 12 + padLeft
    }
  }, onBack && React.createElement("button", {
    type: "button",
    "data-assistant-life-roomview-back": true,
    onClick: onBack,
    className: "shrink-0 rounded-xl border border-pink-300/60 bg-slate-950/85 px-2.5 py-1.5 text-[12px] font-black text-pink-100 active:scale-95"
  }, backLabel), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("p", {
    className: "truncate text-[17px] font-black leading-tight text-white",
    style: {
      textShadow: '0 2px 4px #000'
    }
  }, title), sub && React.createElement("p", {
    className: "truncate text-[10.5px] font-bold text-slate-100",
    style: {
      textShadow: '0 1px 3px #000'
    },
    "data-assistant-life-roomview-sub": true
  }, sub))), tip && React.createElement("p", {
    className: "pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/90 px-3 py-1 text-[11px] font-black text-white",
    style: {
      top: topH + 6
    },
    "data-assistant-life-roomview-tip": true
  }, tip), dock && React.createElement("div", {
    className: "absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0b1020f2] via-[#0b1020d0] to-transparent px-3 pt-4",
    style: {
      paddingBottom: 'calc(10px + env(safe-area-inset-bottom))'
    }
  }, dock));
}
function AssistantLifeBondRoad({
  id,
  points = null,
  level = null,
  land = false
}) {
  const pts = Number.isFinite(points) ? points : null;
  const lv = pts != null && typeof assistantBondLevel === 'function' ? assistantBondLevel(pts) : level;
  if (lv == null) return null;
  const next = pts != null && typeof assistantBondNext === 'function' ? assistantBondNext(pts) : null;
  const from = pts != null && typeof assistantBondStage === 'function' ? assistantBondStage(pts).need || 0 : 0;
  const pct = next ? Math.max(0, Math.min(100, Math.round((pts - from) / Math.max(1, next.need - from) * 100))) : 100;
  const opens = next && typeof assistantLifeBondOpens === 'function' ? assistantLifeBondOpens(id, next.level) : [];
  return React.createElement("div", {
    className: `rounded-2xl border border-pink-300/70 bg-pink-950/60 px-3 py-2 ${land ? 'mt-1.5' : 'mt-2'}`,
    "data-assistant-life-bond-road": lv
  }, React.createElement("p", {
    className: "flex items-baseline gap-2 text-[13px] font-black text-pink-50"
  }, "💗 仲良し度 ", React.createElement("b", {
    className: "text-[16px]"
  }, "Lv", lv), next && React.createElement("span", {
    className: "ml-auto text-[11.5px] font-bold text-pink-200",
    "data-assistant-life-bond-road-remain": next.remain
  }, "あと ", next.remain, " で Lv", next.level), !next && React.createElement("span", {
    className: "ml-auto text-[11.5px] font-bold text-pink-200"
  }, "1番上まで来ました")), React.createElement("div", {
    className: "mt-1 h-2 overflow-hidden rounded-full bg-white/15"
  }, React.createElement("i", {
    className: "block h-full rounded-full bg-pink-400",
    style: {
      width: `${pct}%`
    }
  })), next && opens.length > 0 && React.createElement("p", {
    className: "mt-1 text-[11.5px] font-bold leading-snug text-pink-100",
    style: JA_WRAP_STYLE,
    "data-assistant-life-bond-road-opens": true
  }, jaWrap(`Lv${next.level} で: ${opens.join('・')}`)));
}
function AssistantLifeDoRow({
  k,
  icon,
  label,
  sub = '',
  gain = '',
  on = null,
  disabled = false,
  why = '',
  tone = ''
}) {
  const off = disabled || typeof on !== 'function';
  return React.createElement("button", {
    type: "button",
    "data-assistant-life-room-act": k,
    "data-assistant-life-room-do": k,
    disabled: off,
    onClick: off ? undefined : on,
    className: `mt-1.5 flex w-full min-h-[48px] items-center gap-2.5 rounded-2xl border px-3 py-2 text-left active:scale-[.98] ${off ? 'border-white/10 bg-white/5 opacity-55' : `border-white/20 bg-white/10 ${tone}`}`
  }, React.createElement("span", {
    className: "w-7 shrink-0 text-center text-[22px] leading-none",
    "aria-hidden": "true"
  }, icon), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[14px] leading-tight text-white"
  }, label), (off && why ? why : sub) && React.createElement("small", {
    className: "block text-[11.5px] font-bold leading-snug text-slate-300",
    style: JA_WRAP_STYLE
  }, (() => {
    const t = off && why ? why : sub,
      m = String(t).match(/^(.*?)(\([^()]{1,9}\))$/);
    return m && m[1] ? React.createElement(React.Fragment, null, jaWrap(m[1]), React.createElement("span", {
      className: "whitespace-nowrap"
    }, m[2])) : jaWrap(t);
  })())), gain && !off && React.createElement("span", {
    className: "shrink-0 text-right text-[11.5px] font-black leading-tight text-emerald-300",
    "data-assistant-life-room-do-gain": true
  }, gain));
}
const ASSISTANT_LIFE_PERK_KEY = 'mh_assistant_life_perks_v1';
const ASSISTANT_LIFE_PERK_STORE = {
  loaded: false,
  p: null,
  state: {
    day: '',
    temple: ''
  },
  async load() {
    if (this.loaded) return this.state;
    if (!this.p) this.p = Promise.resolve(storeGet(ASSISTANT_LIFE_PERK_KEY, null, false)).then(v => {
      this.state = assistantLifePerkNormalize(v);
      this.loaded = true;
      return this.state;
    }).catch(() => {
      this.loaded = true;
      return this.state;
    });
    return this.p;
  }
};
const assistantLifePerkNormalize = v => ({
  day: v && typeof v.day === 'string' ? v.day : '',
  temple: v && typeof v.temple === 'string' ? v.temple : ''
});
const assistantLifePerkDay = () => typeof assistantPeerDayKey === 'function' ? assistantPeerDayKey() : '';
const assistantLifeTempleDone = () => {
  const s = ASSISTANT_LIFE_PERK_STORE.state;
  return !!s.temple && s.day === assistantLifePerkDay();
};
const ASSISTANT_LIFE_TEMPLE_BOND = 30;
const assistantLifeAtPlace = (life, ids, place) => (ids || []).filter(id => {
  const w = typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, id) : null;
  return !!w && w.place === place && w.doing !== 'sleep';
});
const assistantLifeTemplePerk = async () => {
  try {
    if (typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled() || typeof assistantLifeCurrent !== 'function') return null;
    await ASSISTANT_LIFE_PERK_STORE.load();
    if (assistantLifeTempleDone()) return null;
    const ids = (typeof ASSISTANT_LIFE_HOUSE_ORDER !== 'undefined' ? ASSISTANT_LIFE_HOUSE_ORDER : []).filter(id => typeof assistantLifeBondPointsOf === 'function' && Number.isFinite(assistantLifeBondPointsOf(id)));
    const who = assistantLifeAtPlace(assistantLifeCurrent(), ids, 'temple')[0];
    if (!who) return null;
    const next = {
      day: assistantLifePerkDay(),
      temple: who
    };
    ASSISTANT_LIFE_PERK_STORE.state = next;
    try {
      storeSet(ASSISTANT_LIFE_PERK_KEY, next, false);
    } catch (_) {}
    if (typeof assistantLifeAddBondWithFx === 'function') assistantLifeAddBondWithFx(who, 'lifeTemple', ASSISTANT_LIFE_TEMPLE_BOND);
    return who;
  } catch (_) {
    return null;
  }
};
const assistantLifeRanchPerk = () => {
  try {
    const boost = typeof ASSISTANT_LIFE_LINKS !== 'undefined' && ASSISTANT_LIFE_LINKS ? ASSISTANT_LIFE_LINKS.masmonTrainBoost : null;
    if (typeof boost !== 'function' || typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled() || typeof assistantLifeCurrent !== 'function') return '';
    const ids = (typeof ASSISTANT_LIFE_HOUSE_ORDER !== 'undefined' ? ASSISTANT_LIFE_HOUSE_ORDER : []).filter(id => typeof assistantLifeBondPointsOf === 'function' && Number.isFinite(assistantLifeBondPointsOf(id)));
    const names = [];
    for (const id of assistantLifeAtPlace(assistantLifeCurrent(), ids, 'ranch')) {
      let ok = false;
      try {
        ok = boost(id, {
          source: 'ranch'
        }) === true;
      } catch (_) {
        ok = false;
      }
      if (ok) names.push(typeof assistantLifeName === 'function' ? assistantLifeName(id) : id);
    }
    return names.length ? `${names.join('・')}のマスモンも少し伸びます` : '';
  } catch (_) {
    return '';
  }
};
function assistantLifeMarketWho() {
  try {
    if (typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled() || typeof assistantLifeCurrent !== 'function') return null;
    const ids = (typeof ASSISTANT_LIFE_HOUSE_ORDER !== 'undefined' ? ASSISTANT_LIFE_HOUSE_ORDER : []).filter(id => typeof assistantLifeBondPointsOf === 'function' && Number.isFinite(assistantLifeBondPointsOf(id)));
    return assistantLifeAtPlace(assistantLifeCurrent(), ids, 'market')[0] || null;
  } catch (_) {
    return null;
  }
}
const assistantLifePlacePerkTail = place => {
  if (place === 'studio') return '券なしで一緒に遊べる';
  if (place === 'cardroom') return `対戦すると、ごほうび${typeof CARD_LIFE_UP_LABEL !== 'undefined' ? CARD_LIFE_UP_LABEL : 'アップ'}`;
  if (place === 'ranch') return typeof amgrOn === 'function' && amgrOn() ? '助手のマスモンにトレーニングチケットを使ってあげられる' : 'トレーニングすると、その助手のマスモンも育つ';
  return typeof assistantLifeBodyPerk === 'function' ? assistantLifeBodyPerk(place) : '';
};
const assistantLifePerkRows = (life, ids, nameOf) => {
  const rows = [];
  if (!life) return rows;
  const nm = list => list.map(nameOf).join('・');
  const L = typeof ASSISTANT_LIFE_LINKS !== 'undefined' ? ASSISTANT_LIFE_LINKS : {};
  const go = L.goPlace || {};
  try {
    const beat = typeof rhythmAssistSessionVisitFree === 'function' ? assistantLifeAtPlace(life, ids, 'studio').filter(id => {
      try {
        return rhythmAssistSessionVisitFree(id) === true;
      } catch (_) {
        return false;
      }
    }) : [];
    if (beat.length) rows.push({
      k: 'beat',
      place: 'studio',
      icon: '🎵',
      text: `${nm(beat)}がビートにいます。${assistantLifePlacePerkTail('studio')}`,
      go: typeof L.beatInvite === 'function' ? () => L.beatInvite(beat[0]) : null
    });
  } catch (_) {}
  try {
    const card = typeof assistantLifeHouseCardIds === 'function' ? assistantLifeAtPlace(life, ids, 'cardroom').filter(id => assistantLifeHouseCardIds().includes(id) && !assistantLifeCardSpent(id)) : [];
    if (card.length) rows.push({
      k: 'card',
      place: 'cardroom',
      icon: '🃏',
      text: `${nm(card)}とカードで${assistantLifePlacePerkTail('cardroom')}`,
      go: typeof L.cardInvite === 'function' ? () => L.cardInvite(card[0]) : null
    });
  } catch (_) {}
  const temple = assistantLifeAtPlace(life, ids, 'temple');
  if (temple.length && !assistantLifeTempleDone()) rows.push({
    k: 'temple',
    place: 'temple',
    icon: '✨',
    text: `${nm(temple)}が神殿にいます。合体や転生をすると仲良し度アップ(1日1回)`,
    go: typeof go.temple === 'function' ? go.temple : null
  });
  try {
    const bt = typeof amgtRoomLine === 'function' ? assistantLifeAtPlace(life, ids, 'battle').filter(id => {
      let t = null;
      try {
        t = amgtRoomLine(id);
      } catch (_) {
        t = null;
      }
      return typeof t === 'string' && t.indexOf('いま') === 0;
    }) : [];
    if (bt.length) rows.push({
      k: 'battle',
      place: 'battle',
      icon: '⚔',
      text: `${nm(bt)}がモンヒロバトルで修行中です。👀 修行を見る・📣 応援もできます`,
      go: typeof assistantLifeOpenMapAt === 'function' ? () => assistantLifeOpenMapAt('battle', bt[0]) : typeof go.battle === 'function' ? go.battle : null
    });
  } catch (_) {}
  try {
    const mk = assistantLifeAtPlace(life, ids, 'market');
    const pk = mk.length && typeof L.marketPerkToday === 'function' ? L.marketPerkToday() : null;
    if (pk && !pk.used && pk.itemName) rows.push({
      k: 'market',
      place: 'market',
      icon: '🛍',
      text: `${nm(mk)}がマーケットにいます。おすすめの${pk.itemName}が1割引き(1日1回)`,
      go: typeof go.market === 'function' ? go.market : null
    });
  } catch (_) {}
  const ranch = typeof L.masmonTrainBoost === 'function' ? assistantLifeAtPlace(life, ids, 'ranch') : [];
  if (ranch.length) rows.push({
    k: 'ranch',
    place: 'ranch',
    icon: '🥚',
    text: `${nm(ranch)}がM/B管理にいます。${assistantLifePlacePerkTail('ranch')}`,
    go: typeof go.ranch === 'function' ? go.ranch : null
  });
  return rows;
};
function AssistantLifePlacePerk({
  life,
  ids,
  place,
  onGo = null,
  land = false,
  plate = false
}) {
  let rows = [];
  try {
    rows = (typeof assistantLifePerkRows === 'function' ? assistantLifePerkRows(life, ids, id => typeof assistantLifeName === 'function' ? assistantLifeName(id) : id) : []).filter(r => r && r.place === place);
  } catch (_) {
    rows = [];
  }
  if (!rows.length) return null;
  if (plate) return React.createElement("div", {
    "data-assistant-life-place-perk": place
  }, rows.map(r => React.createElement("div", {
    key: r.k,
    className: "alu-place-perk",
    "data-assistant-life-place-perk-row": r.k
  }, typeof isImageIconValue === 'function' && isImageIconValue(r.icon) ? React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0"
  }, cardIconNode(r.icon, 28)) : null, React.createElement("p", {
    className: "min-w-0 flex-1 text-[12.5px] font-black leading-snug text-amber-50",
    style: JA_WRAP_STYLE
  }, jaWrap(String(r.text || '').replace(/。押すと[^。]*へ$/, '').replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, ''))), typeof r.go === 'function' && typeof onGo === 'function' && React.createElement(PlateButton, {
    "data-assistant-life-place-perk-go": r.k,
    onClick: () => onGo(r.go)
  }, "行く"))));
  return React.createElement("div", {
    className: `${land ? 'mt-1.5' : 'mt-2'} rounded-2xl border-2 border-amber-300 bg-amber-950/80 px-3 py-2`,
    "data-assistant-life-place-perk": place
  }, React.createElement("p", {
    className: "text-[11px] font-black text-amber-300"
  }, "✨ いま行くと得"), rows.map(r => React.createElement("div", {
    key: r.k,
    className: "mt-0.5 flex items-center gap-2",
    "data-assistant-life-place-perk-row": r.k
  }, React.createElement("p", {
    className: "min-w-0 flex-1 text-[12.5px] font-black leading-snug text-white",
    style: JA_WRAP_STYLE
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, isImageIconValue(r.icon) ? cardIconNode(r.icon, 16) : r.icon, " "), jaWrap(String(r.text || '').replace(/。押すと[^。]*へ$/, ''))), typeof r.go === 'function' && typeof onGo === 'function' && React.createElement("button", {
    type: "button",
    "data-assistant-life-place-perk-go": r.k,
    onClick: () => onGo(r.go),
    className: "min-h-[44px] shrink-0 rounded-xl bg-amber-400 px-3 text-[12.5px] font-black text-slate-900 active:scale-95"
  }, "行く ›"))));
}
const assistantLifePerkAt = (place, life = null, ids = null) => {
  try {
    const lf = life || (typeof assistantLifeCurrent === 'function' ? assistantLifeCurrent() : null);
    const who = ids || (typeof ASSISTANT_LIFE_HOUSE_ORDER !== 'undefined' ? ASSISTANT_LIFE_HOUSE_ORDER : []).filter(id => typeof assistantLifeBondPointsOf === 'function' && Number.isFinite(assistantLifeBondPointsOf(id)));
    return assistantLifePerkRows(lf, who, x => x).some(r => r.place === place);
  } catch (_) {
    return false;
  }
};
function AssistantLifeNowPerks({
  life,
  ids,
  nameOf,
  onGo,
  land = false
}) {
  const [, redraw] = React.useState(0);
  React.useEffect(() => {
    const t = setTimeout(() => redraw(n => n + 1), 1500),
      i = setInterval(() => redraw(n => n + 1), 4000);
    return () => {
      clearTimeout(t);
      clearInterval(i);
    };
  }, []);
  const rows = assistantLifePerkRows(life, ids, nameOf);
  const [more, setMore] = React.useState(false);
  if (!rows.length) return null;
  const shown = more ? rows : rows.slice(0, 3);
  const rest = rows.length - shown.length;
  return React.createElement("section", {
    className: `mx-3 ${land ? 'mb-1' : 'mb-2'} rounded-2xl border border-amber-300/60 bg-slate-950/85 p-2 text-white`,
    "data-assistant-life-now-perks": rows.length
  }, React.createElement("p", {
    className: "text-[13px] font-black text-amber-200"
  }, "✨ いま行くと得なこと"), shown.map(r => React.createElement("button", {
    key: r.k,
    type: "button",
    "data-assistant-life-now-perk": r.k,
    disabled: typeof r.go !== 'function',
    onClick: () => {
      if (typeof r.go === 'function') onGo(r.go);
    },
    className: "mt-1 flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-2 py-1 text-left active:scale-[.98] disabled:opacity-60"
  }, React.createElement("span", {
    className: "w-6 shrink-0 text-center text-[20px] leading-none",
    "aria-hidden": "true"
  }, cardIconNode(r.icon, 20)), React.createElement("span", {
    className: "min-w-0 flex-1 text-[12.5px] font-bold leading-snug",
    style: JA_WRAP_STYLE
  }, jaWrap(r.text)), typeof r.go === 'function' && React.createElement("span", {
    className: "shrink-0 text-[11px] font-black text-amber-200",
    "aria-hidden": "true"
  }, "▶"))), rest > 0 && React.createElement("button", {
    type: "button",
    "data-assistant-life-now-perks-more": true,
    className: "mt-1 min-h-[36px] w-full text-right text-[11.5px] font-black text-amber-200",
    onClick: () => setMore(true)
  }, "ほか ", rest, " 件 ▼"));
}
const ASSISTANT_LIFE_UI_V2_DEFAULT = true;
let assistantLifeUiV2Last = null;
function assistantLifeUiV2Of(saved) {
  return saved === true ? true : saved === false ? false : ASSISTANT_LIFE_UI_V2_DEFAULT;
}
async function assistantLifeUiV2Load() {
  let v = null;
  try {
    v = await storeGet('mh_assistant_life_ui_v2', null, false);
  } catch (_) {
    v = null;
  }
  if (v !== false) return v;
  let done = null;
  try {
    done = await storeGet('mh_assistant_life_ui_v2_default_v1', null, false);
  } catch (_) {
    return v;
  }
  if (done === true) return v;
  try {
    await storeSet('mh_assistant_life_ui_v2', true, false);
    await storeSet('mh_assistant_life_ui_v2_default_v1', true, false);
  } catch (_) {
    return v;
  }
  return true;
}
function assistantLifeUiV2Tabs() {
  const profile = typeof assistantLifeProfileOn === 'function' && assistantLifeProfileOn() ? [['profile', '📖', '紹介']] : [];
  const masmon = typeof AssistantLifeMasmonTyped === 'function' && typeof assistantMasmonPlanOf === 'function' && !(typeof window !== 'undefined' && window.__mhAssistantLifeProfileTab) ? [['masmon', '🐾', 'マスモン']] : null;
  return [['house', '🏡', '家'], ['where', '🗺', '町'], ['friends', '🤝', '友情'], ...(typeof alfEnabled === 'function' && alfEnabled() ? [['visit', '🏠', 'フレンド']] : []), ...(masmon || profile)];
}
function AssistantLifeIntroduceCard({
  ids,
  life
}) {
  const [pick, setPick] = React.useState([]);
  const [done, setDone] = React.useState('');
  const list = (ids || []).filter(Boolean);
  if (list.length < 2) return null;
  const slot = assistantLifeSlotAt();
  const introNext = (life && life.nudges && life.nudges.introduce || []).find(n => n.abs === slot.abs + 1) || null;
  const nameOf = assistantLifeName;
  const go = async () => {
    if (pick.length !== 2) return;
    let ok = false;
    try {
      ok = await assistantLifeNudge('introduce', pick);
    } catch (_) {
      ok = false;
    }
    if (ok) {
      setDone(`${nameOf(pick[0])}と${nameOf(pick[1])}が、次の時間に一緒に過ごしやすくなりました`);
      setPick([]);
    }
  };
  return React.createElement("div", {
    "data-assistant-life-introduce": true,
    className: "mb-2 rounded-2xl border border-sky-300/50 bg-slate-950/90 p-2.5"
  }, React.createElement("p", {
    className: "flex items-baseline gap-2 text-[14px] font-black text-sky-100"
  }, "🤝 引き合わせる", React.createElement("span", {
    className: "ml-auto text-[11px] font-bold text-emerald-300"
  }, "無料")), React.createElement("p", {
    className: "mb-1.5 text-[11.5px] font-bold leading-snug text-slate-200",
    style: JA_WRAP_STYLE
  }, jaWrap('2人を選ぶと、次の時間に一緒に過ごしやすくなります。言い合いのあとなら、仲直りのきっかけに。')), React.createElement("div", {
    className: "flex flex-wrap gap-1.5"
  }, list.map(id => {
    const on = pick.includes(id);
    return React.createElement("button", {
      key: id,
      type: "button",
      "data-assistant-life-pick": id,
      "aria-pressed": on,
      onClick: () => {
        setDone('');
        setPick(p => on ? p.filter(x => x !== id) : [...p, id].slice(-2));
      },
      className: `min-h-[44px] rounded-full border px-3 text-[12.5px] font-black active:scale-95 ${on ? 'border-sky-300 bg-sky-500/40 text-white' : 'border-white/25 bg-slate-800 text-slate-100'}`
    }, nameOf(id));
  })), React.createElement("button", {
    type: "button",
    "data-assistant-life-introduce-go": true,
    disabled: pick.length !== 2 || !!introNext,
    onClick: go,
    className: "mt-2 min-h-[44px] w-full rounded-xl border border-sky-300/60 bg-sky-500/25 px-2 text-[12.5px] font-black text-sky-50 active:scale-[.98] disabled:border-transparent disabled:bg-slate-800 disabled:text-slate-400"
  }, introNext ? `次の時間は ${String(introNext.pair).split('-').map(nameOf).join('と')} を引き合わせます` : pick.length === 2 ? `${nameOf(pick[0])}と${nameOf(pick[1])}に、次の時間に一緒に過ごしてもらう` : '2人を選んでください'), done && React.createElement("p", {
    "data-assistant-life-introduce-done": true,
    className: "mt-1.5 rounded-xl border border-sky-300/40 bg-slate-950/90 px-2 py-1.5 text-[11.5px] font-bold text-sky-100"
  }, done));
}
function AssistantLifeGiveWho({
  groups,
  soloIds,
  pairLeft = 0,
  soloLeft = 0,
  canPair = false,
  soloOn = false,
  onPair,
  onSolo
}) {
  const nameOf = assistantLifeName;
  const gs = groups || [],
    ss = soloOn ? soloIds || [] : [];
  return React.createElement("div", {
    "data-assistant-life-give-who": true
  }, React.createElement("p", {
    className: "mt-2 text-[13px] font-black text-amber-200"
  }, "🤝 一緒にいる2人に贈る ", React.createElement("span", {
    className: "text-[11px] font-bold text-slate-200"
  }, "今日あと ", pairLeft, "回")), React.createElement("p", {
    className: "text-[11px] font-bold leading-snug text-slate-300"
  }, "2人の友情Lv と、あなたとの仲良し度が上がります"), gs.length ? React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1.5"
  }, gs.map(g => React.createElement("button", {
    key: g.ids.join('-'),
    type: "button",
    "data-assistant-life-give-who-pair": g.ids.join('-'),
    disabled: !canPair || pairLeft <= 0,
    onClick: () => onPair(g),
    className: "min-h-[44px] rounded-xl border border-amber-300/70 bg-amber-500/25 px-3 text-[12.5px] font-black text-amber-50 active:scale-[.98] disabled:border-transparent disabled:bg-slate-800 disabled:text-slate-400"
  }, "🎁 ", g.ids.map(nameOf).join('・'), " ", React.createElement("span", {
    className: "ml-1 whitespace-nowrap text-[11px] text-emerald-300"
  }, "🤝💗 上がる")))) : React.createElement("p", {
    className: "mt-1 rounded-xl bg-white/5 px-2 py-1.5 text-[11.5px] font-bold text-slate-300"
  }, "いまは、一緒にいる組がありません(次の時間帯に)"), soloOn && React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-3 text-[13px] font-black text-pink-200"
  }, "💗 1人に贈る ", React.createElement("span", {
    className: "text-[11px] font-bold text-slate-200"
  }, "今日あと ", soloLeft, "回")), React.createElement("p", {
    className: "text-[11px] font-bold leading-snug text-slate-300"
  }, "その助手とあなたの仲良し度が上がります"), React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1.5"
  }, ss.map(id => React.createElement("button", {
    key: id,
    type: "button",
    "data-assistant-life-give-who-solo": id,
    disabled: soloLeft <= 0,
    onClick: () => onSolo(id),
    className: "min-h-[44px] rounded-xl border border-pink-300/70 bg-pink-500/25 px-3 text-[12.5px] font-black text-pink-50 active:scale-[.98] disabled:border-transparent disabled:bg-slate-800 disabled:text-slate-400"
  }, nameOf(id), " ", React.createElement("span", {
    className: "ml-0.5 text-[11px] text-emerald-300"
  }, "💗＋"))))));
}
function assistantLifePeerNextOpens(a, b, nextLv) {
  const out = [];
  try {
    const key = [a, b].sort().join('-');
    const all = [...(typeof assistantPeerTalkList === 'function' ? assistantPeerTalkList() : []), ...(() => {
      const x = typeof assistantPeerExtraTalks === 'function' ? assistantPeerExtraTalks() : null;
      return x ? [...(x.events || []), ...(x.quarrels || [])] : [];
    })()].filter(t => t && Array.isArray(t.pair) && t.pair.length === 2 && [...t.pair].sort().join('-') === key);
    if (nextLv === 3) out.push('関係図で線がつながる');
    if (nextLv === 11) out.push('関係図の線の色が変わる');
    if ((typeof ASSISTANT_PEER_PHOTOS !== 'undefined' ? ASSISTANT_PEER_PHOTOS : []).some(ph => ph && ph.lv === nextLv)) out.push('ツーショット写真');
    if (all.some(t => t.special && (t.lv || 5) === nextLv)) out.push('✦ 特別なお話');
    if (all.some(t => !t.special && t.kind !== 'quarrel' && t.kind !== 'makeup' && (t.lv || 1) === nextLv)) out.push('新しい掛け合い');
  } catch (_) {
    return '';
  }
  return out.join('・');
}
function AssistantLifeUiSettingRow() {
  const [v2, setV2] = React.useState(() => assistantLifeUiV2Of(assistantLifeUiV2Last));
  React.useEffect(() => {
    let alive = true;
    assistantLifeUiV2Load().then(v => {
      assistantLifeUiV2Last = v === true || v === false ? v : null;
      if (alive) setV2(assistantLifeUiV2Of(v));
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (typeof assistantLifeEnabled === 'function' && !assistantLifeEnabled()) return null;
  const pick = on => {
    setV2(on);
    assistantLifeUiV2Last = on;
    try {
      void storeSet('mh_assistant_life_ui_v2', on, false);
      void storeSet('mh_assistant_life_ui_v2_default_v1', true, false);
    } catch (_) {}
  };
  return React.createElement("div", {
    "data-assistant-life-ui-setting": true,
    className: `${SCREEN_PANEL_CLASS} w-full text-left`
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-slate-200"
  }, "助手ライフの画面"), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-relaxed text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('助手ライフの見た目を選びます。「前の画面」は、新しい機能が入らない前の形です。助手との仲良し度やごほうびは、どちらでも同じです。')), React.createElement(SegSwitch, {
    items: [{
      id: 'new',
      label: '新しい画面',
      attrs: {
        'data-assistant-life-ui-setting-pick': 'new'
      }
    }, {
      id: 'old',
      label: '前の画面',
      attrs: {
        'data-assistant-life-ui-setting-pick': 'old'
      }
    }],
    value: v2 === true ? 'new' : v2 === false ? 'old' : null,
    onChange: id => pick(id === 'new'),
    style: {
      display: 'flex',
      width: '100%',
      marginTop: 8
    }
  }), React.createElement("p", {
    className: "mt-1 h-4 truncate text-[11px] font-bold leading-4 text-slate-300"
  }, v2 === true ? 'タブ4つ・おすすめ' : v2 === false ? '今までの形' : ''));
}
const ASSISTANT_LIFE_DAILY_KEY = 'mh_assistant_life_daily_v1';
const ASSISTANT_LIFE_DAILY_NEED = 7;
const ASSISTANT_LIFE_DAILY_ITEM = 'peer_gift';
const ASSISTANT_LIFE_DAILY_SCENES = Object.freeze({
  late: {
    icon: '🌙',
    text: '{n}が夜ふかしをしています',
    say: 'しーっ…みんなには ないしょですよ'
  },
  morning: {
    icon: '🌅',
    text: '{n}が朝の空気を吸っています',
    say: 'おはようございます。今日もいい1日になりそうですね'
  },
  noon: {
    icon: '🍙',
    text: '{n}がお昼ごはんを食べています',
    say: 'お昼はやっぱり元気が出ますね。ひとくち、どうですか'
  },
  afternoon: {
    icon: '☀️',
    text: '{n}がひなたでひと休みしています',
    say: 'ぽかぽかして、つい うとうとしてしまいますね'
  },
  evening: {
    icon: '🌇',
    text: '{n}が夕日を見ています',
    say: '夕日がきれいですね。一緒に見られて うれしいです'
  },
  night: {
    icon: '⭐',
    text: '{n}が星を見ています',
    say: '今日も1日おつかれさまでした。また明日'
  }
});
const assistantLifeDailySceneOf = h => h < 5 ? 'late' : h < 10 ? 'morning' : h < 14 ? 'noon' : h < 18 ? 'afternoon' : h < 21 ? 'evening' : 'night';
const assistantLifeDailyNormalize = v => {
  const o = v && typeof v === 'object' ? v : {};
  const days = Array.isArray(o.days) ? o.days.filter(d => typeof d === 'string' && d).slice(-ASSISTANT_LIFE_DAILY_NEED) : [];
  return {
    day: typeof o.day === 'string' ? o.day : '',
    heard: Array.isArray(o.heard) ? o.heard.filter(s => typeof s === 'string') : [],
    days: [...new Set(days)],
    claims: Number.isFinite(o.claims) && o.claims > 0 ? Math.floor(o.claims) : 0
  };
};
const assistantLifeDailyHear = (st, slotId, day) => {
  const s = assistantLifeDailyNormalize(st);
  const heard = s.day === day ? s.heard : [];
  if (heard.includes(slotId)) return {
    st: {
      ...s,
      day,
      heard
    },
    added: false,
    full: false
  };
  const days = s.days.includes(day) ? s.days : [...s.days, day].slice(-ASSISTANT_LIFE_DAILY_NEED);
  return {
    st: {
      ...s,
      day,
      heard: [...heard, slotId],
      days
    },
    added: true,
    full: days.length >= ASSISTANT_LIFE_DAILY_NEED
  };
};
const ASSISTANT_LIFE_DAILY_STORE = {
  loaded: false,
  p: null,
  state: assistantLifeDailyNormalize(null),
  granter: null,
  async load() {
    if (this.loaded) return this.state;
    if (!this.p) this.p = Promise.resolve(storeGet(ASSISTANT_LIFE_DAILY_KEY, null, false)).then(v => {
      this.state = assistantLifeDailyNormalize(v);
      this.loaded = true;
      return this.state;
    }).catch(() => {
      this.loaded = true;
      return this.state;
    });
    return this.p;
  }
};
const assistantLifeDailySetGranter = fn => {
  ASSISTANT_LIFE_DAILY_STORE.granter = typeof fn === 'function' ? fn : null;
};
const assistantLifeDailyListen = async slotId => {
  const S = ASSISTANT_LIFE_DAILY_STORE;
  await S.load();
  const r = assistantLifeDailyHear(S.state, slotId, assistantLifePerkDay());
  if (!r.added) return {
    added: false,
    got: false
  };
  let st = r.st,
    got = false;
  if (r.full && typeof S.granter === 'function') {
    try {
      got = (await S.granter(ASSISTANT_LIFE_DAILY_ITEM)) === true;
    } catch (_) {
      got = false;
    }
    if (got) st = {
      ...st,
      days: [],
      claims: st.claims + 1
    };
  }
  S.state = st;
  try {
    await storeSet(ASSISTANT_LIFE_DAILY_KEY, st, false);
  } catch (_) {}
  if (typeof missionNotify === 'function') missionNotify('assistantTouch');
  return {
    added: true,
    got
  };
};
function AssistantLifeDailyCard({
  ids,
  nameOf,
  land = false,
  life = null,
  onScene = null,
  typed = false
}) {
  const [st, setSt] = React.useState(() => ASSISTANT_LIFE_DAILY_STORE.state);
  const [said, setSaid] = React.useState('');
  const [got, setGot] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    let alive = true;
    ASSISTANT_LIFE_DAILY_STORE.load().then(s => {
      if (alive) setSt(s);
    });
    return () => {
      alive = false;
    };
  }, []);
  let slot = null;
  try {
    slot = typeof assistantLifeSlotAt === 'function' ? assistantLifeSlotAt() : null;
  } catch (_) {
    slot = null;
  }
  const slotDef = slot && Array.isArray(ASSISTANT_LIFE_SLOTS) ? ASSISTANT_LIFE_SLOTS[slot.i] : null;
  const scene = slotDef ? ASSISTANT_LIFE_DAILY_SCENES[assistantLifeDailySceneOf(slotDef.from)] : null;
  const slotName = slot && Number.isFinite(slot.from) && typeof assistantLifeTimeNameOf === 'function' ? assistantLifeTimeNameOf(slot.from) : slotDef ? slotDef.label : '';
  const list = Array.isArray(ids) ? ids : [];
  if (!scene || !list.length) return null;
  const day = assistantLifePerkDay();
  const done = st.day === day && st.heard.includes(slot.id);
  const cast = assistantLifeDailyWho(life, list, slot.i);
  const who = cast ? cast.ids[0] : list[slot.i % list.length];
  const sceneKey = assistantLifeDailySceneOf(slotDef.from);
  const plan = typeof onScene === 'function' && assistantLifeDailySceneOn() ? assistantLifeDailyPlan(cast, sceneKey, day, slot.i) : null;
  const sayLine = assistantLifeDailySceneOn() ? assistantLifeDailySay(who, sceneKey, day) : null;
  const castNames = plan ? plan.ids.map(nameOf).join('と') : nameOf(who);
  const castPlace = cast && cast.place && cast.place !== 'home' ? assistantLifePlaceShow(cast.place) : '家';
  const leftH = (() => {
    const s = slotDef;
    const h = new Date(Date.now() + 9 * 3600000).getUTCHours();
    return s ? Math.max(1, s.to - h) : 1;
  })();
  const n = st.days.length;
  const listen = async () => {
    if (busy || done) return;
    setBusy(true);
    const r = await assistantLifeDailyListen(slot.id);
    setSt({
      ...ASSISTANT_LIFE_DAILY_STORE.state
    });
    setSaid(`${nameOf(who)}「${sayLine ? assistantLifeDailyText(sayLine, [who]) : scene.say}」`);
    setGot(!!r.got);
    setBusy(false);
  };
  if (typed && typeof AluRow === 'function') {
    const line = plan ? done ? `${castPlace}の${castNames}。この時間帯のできごとは見ました` : `${plan.kind === 'rare' ? '✨ ' : ''}${castPlace}で、${castNames}が「${plan.title}」` : said || `${scene.text.replace('{n}', nameOf(who))}。${done ? 'この時間帯の話は聞きました' : '聞いてみると、この時間帯だけの話が聞けます'}`;
    const nw = x => React.createElement("span", {
      style: {
        whiteSpace: 'nowrap'
      }
    }, x);
    const gain = done ? null : plan ? React.createElement(React.Fragment, null, nw('見ると 🤝 ふれあい1回'), " · ", nw(`💗 +${ASSISTANT_LIFE_DAILY_BOND[plan.kind] || 0}`), nw('(1日 +12 まで)')) : React.createElement(React.Fragment, null, nw('聞くと 🤝 ふれあい1回'), nw('(ミッション「助手とふれあう」)'));
    const need = ASSISTANT_LIFE_DAILY_NEED;
    return React.createElement("div", {
      "data-assistant-life-daily": true,
      "data-assistant-life-daily-typed": true
    }, React.createElement(AluRow, {
      pic: cardIconNode(scene.icon, 20),
      text: React.createElement(React.Fragment, null, slotName, "のできごと", done ? ' ✓' : ''),
      note: React.createElement("span", {
        style: JA_WRAP_STYLE
      }, jaWrap(line), gain ? React.createElement(React.Fragment, null, React.createElement("br", null), gain) : null, got ? React.createElement(React.Fragment, null, React.createElement("br", null), "🧺 おやつバスケットを1個もらいました！(持ち物へ)") : null),
      action: done ? null : plan ? React.createElement(AluBtn, {
        "data-assistant-life-daily-go": plan.kind,
        onClick: () => onScene({
          plan,
          place: cast.place,
          slotId: slot.id,
          slotLabel: slotName
        })
      }, "見に行く") : React.createElement(AluBtn, {
        "data-assistant-life-daily-listen": true,
        onClick: listen,
        disabled: busy
      }, "聞く")
    }), React.createElement("div", {
      "data-assistant-life-daily-stamps": n
    }, React.createElement(AluRow, {
      pic: "🧺",
      text: React.createElement(React.Fragment, null, "7日で おやつバスケット1個 ", React.createElement("b", null, Math.min(n, need)), "/", need),
      note: React.createElement("span", {
        style: JA_WRAP_STYLE
      }, jaWrap(`できごとを聞いた日が7日たまるともらえます。あと${Math.max(0, need - n)}日(とびとびでもOK・消えません)`))
    }), React.createElement("div", {
      style: {
        display: 'flex',
        gap: 6,
        paddingLeft: 54
      },
      "aria-hidden": "true"
    }, Array.from({
      length: need
    }, (_, i) => React.createElement("i", {
      key: i,
      className: "alu-n",
      style: {
        display: 'grid',
        placeItems: 'center',
        width: 22,
        height: 22,
        borderRadius: 999,
        fontStyle: 'normal',
        color: i < n ? '#1e1b4b' : '#e2e8f0',
        background: i < n ? '#fcd34d' : i === need - 1 ? '#f472b6' : '#334155'
      }
    }, i < n ? '✓' : i === need - 1 ? '🧺' : i + 1)))));
  }
  const T = land ? 'text-[11.5px]' : 'text-[12.5px]';
  return React.createElement("section", {
    className: `mx-3 ${land ? 'mb-1' : 'mb-2'} rounded-2xl border border-amber-300/60 bg-slate-950/85 p-1.5 text-white`,
    "data-assistant-life-daily": true
  }, React.createElement("p", {
    className: "flex items-center gap-2 px-1 text-[13px] font-black text-amber-200"
  }, cardIconNode(scene.icon, 14), " ", slotName, "の できごと ", React.createElement("span", {
    className: "text-[10.5px] font-bold text-slate-300"
  }, "あと約", leftH, "時間")), React.createElement("div", {
    className: "mt-1 flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-1.5 py-1"
  }, React.createElement("span", {
    className: "w-[54px] shrink-0 text-center text-[11px] font-black leading-tight text-amber-200"
  }, done ? '✓ 聞いた' : '🆕 いま'), React.createElement("span", {
    className: `min-w-0 flex-1 ${T} font-bold leading-snug`,
    style: JA_WRAP_STYLE
  }, plan ? done ? jaWrap(`${castPlace}の${castNames}。この時間帯のできごとは見ました`) : React.createElement(React.Fragment, null, jaWrap(plan.kind === 'rare' ? `✨ ${castPlace}で、${castNames}に めずらしいできごと` : `${castPlace}で、${castNames}が`), React.createElement("span", {
    className: "inline-block",
    "data-assistant-life-daily-title": true
  }, "「", jaWrap(plan.title), "」")) : jaWrap(said || `${scene.text.replace('{n}', nameOf(who))}。${done ? 'この時間帯の話は聞きました' : '聞いてみると、この時間帯だけの話が聞けます'}`), !done && React.createElement("span", {
    className: "block text-[11px] text-emerald-300"
  }, jaWrap(plan ? `→ 見ると 🤝 ふれあい1回 ・ 💗 +${ASSISTANT_LIFE_DAILY_BOND[plan.kind] || 0}(1日 +12 まで)` : '→ 聞くと 🤝 ふれあい1回(ミッション「助手とふれあう」)')), got && React.createElement("span", {
    className: "block text-[11px] text-pink-200"
  }, "🧺 おやつバスケットを1個もらいました！(持ち物へ)")), !done && (plan ? React.createElement("button", {
    type: "button",
    "data-assistant-life-daily-go": plan.kind,
    onClick: () => onScene({
      plan,
      place: cast.place,
      slotId: slot.id,
      slotLabel: slotName
    }),
    className: "shrink-0 min-h-[44px] rounded-xl bg-amber-400 px-2 text-[11.5px] font-black text-slate-900 active:scale-95"
  }, "見に行く ▶") : React.createElement("button", {
    type: "button",
    "data-assistant-life-daily-listen": true,
    onClick: listen,
    disabled: busy,
    className: "shrink-0 min-h-[44px] rounded-xl bg-amber-400 px-2 text-[11.5px] font-black text-slate-900 active:scale-95 disabled:opacity-60"
  }, "聞く ▶"))), React.createElement("div", {
    className: "mt-1 flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-1.5 py-1",
    "data-assistant-life-daily-stamps": n
  }, React.createElement("span", {
    className: "w-[54px] shrink-0 text-center text-[11px] font-black leading-tight text-amber-200"
  }, "🧺 7日で1個"), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: `block ${T} font-bold leading-snug`,
    style: JA_WRAP_STYLE
  }, jaWrap('できごとを聞いた日が7日たまると、🧺 おやつバスケット1個')), React.createElement("span", {
    className: "mt-0.5 flex gap-1",
    "aria-hidden": "true"
  }, Array.from({
    length: ASSISTANT_LIFE_DAILY_NEED
  }, (_, i) => React.createElement("i", {
    key: i,
    className: `grid h-5 w-5 place-items-center rounded-full text-[11px] not-italic ${i < n ? 'bg-amber-300 text-slate-900' : i === ASSISTANT_LIFE_DAILY_NEED - 1 ? 'bg-pink-400' : 'bg-slate-700'}`
  }, i < n ? '✓' : i === ASSISTANT_LIFE_DAILY_NEED - 1 ? '🧺' : i + 1))), React.createElement("span", {
    className: "block text-[11px] font-bold text-emerald-300"
  }, "あと", Math.max(0, ASSISTANT_LIFE_DAILY_NEED - n), "日(とびとびでもOK・消えません)"))));
}
const assistantLifeTopHouseOn = () => typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLifeTopHouse === true;
const assistantLifeDailyData = () => typeof ASSISTANT_LIFE_DAILY_TALKS !== 'undefined' && ASSISTANT_LIFE_DAILY_TALKS && typeof ASSISTANT_LIFE_DAILY_TALKS === 'object' ? ASSISTANT_LIFE_DAILY_TALKS : null;
const assistantLifeDailySceneOn = () => {
  if (typeof assistantLifeEnabled !== 'function' || !assistantLifeEnabled() || typeof RELEASE_FLAGS === 'undefined' || RELEASE_FLAGS.assistantLifeDailyScene !== true) return false;
  const D = assistantLifeDailyData();
  return !!D && Array.isArray(D.scenes) && D.scenes.length > 0;
};
const ASSISTANT_LIFE_DAILY_RARE_PCT = 5;
const ASSISTANT_LIFE_DAILY_BOND = Object.freeze({
  scene: 4,
  rare: 8
});
const assistantLifeDailyHash = s => {
  let h = 7;
  for (const c of String(s)) h = h * 31 + c.codePointAt(0) >>> 0;
  return h;
};
const assistantLifeTopOk = id => {
  try {
    return typeof assistantPartnerOkNow === 'function' ? assistantPartnerOkNow(id) !== false : true;
  } catch (_) {
    return true;
  }
};
const assistantLifeDailyWho = (life, ids, slotI) => {
  const list = (Array.isArray(ids) ? ids : []).filter(assistantLifeTopOk);
  if (!list.length) return null;
  const whereOf = id => {
    try {
      return life && typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, id) : null;
    } catch (_) {
      return null;
    }
  };
  if (assistantLifeDailySceneOn()) {
    const pairs = [],
      seen = new Set();
    for (const id of list) {
      const w = whereOf(id);
      const g = w && w.group && Array.isArray(w.group.ids) ? w.group.ids.filter(x => list.includes(x)) : [];
      if (g.length < 2 || w.doing === 'sleep') continue;
      const key = [...g].sort().join('-');
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push({
        ids: g.slice(0, 2),
        place: w.place
      });
    }
    if (pairs.length) return pairs[slotI % pairs.length];
  }
  const one = list[slotI % list.length];
  const w = whereOf(one);
  return {
    ids: [one],
    place: w ? w.place : 'home'
  };
};
const assistantLifeDailySay = (who, sceneKey, day) => {
  const D = assistantLifeDailyData();
  const l = D && D.lines && D.lines[who] && Array.isArray(D.lines[who][sceneKey]) ? D.lines[who][sceneKey] : [];
  return l.length ? l[assistantLifeDailyHash(`${day}-${who}`) % l.length] : null;
};
const assistantLifeDailyPlan = (cast, sceneKey, day, slotI) => {
  const D = assistantLifeDailyData();
  if (!D || !cast || !cast.ids || !cast.ids.length) return null;
  const [a, b] = cast.ids;
  const has = (parts, id, roles) => !!(parts && parts[id] && roles.every(r => parts[id][r] && parts[id][r].t));
  if (b) {
    const rares = (Array.isArray(D.rares) ? D.rares : []).filter(r => Array.isArray(r.slots) && r.slots.includes(sceneKey) && has(r.parts, a, ['open']) && has(r.parts, b, ['back']));
    if (rares.length && assistantLifeDailyHash(`${day}-${slotI}-rare`) % 100 < ASSISTANT_LIFE_DAILY_RARE_PCT) {
      const r = rares[assistantLifeDailyHash(`${day}-${slotI}`) % rares.length];
      return {
        kind: 'rare',
        id: r.id,
        title: r.title,
        ids: [a, b],
        lines: [{
          who: a,
          ...r.parts[a].open
        }, {
          who: b,
          ...r.parts[b].back
        }],
        choices: []
      };
    }
  }
  const scenes = (Array.isArray(D.scenes) ? D.scenes : []).filter(s => s.slot === sceneKey && Array.isArray(s.choices) && s.choices.length === 2 && has(s.parts, a, ['open', 'r1', 'r2']) && (!b || has(s.parts, b, ['back'])));
  if (!scenes.length) return null;
  const s = scenes[assistantLifeDailyHash(`${day}-${slotI}-${a}`) % scenes.length];
  const lines = [{
    who: a,
    ...s.parts[a].open
  }];
  if (b) lines.push({
    who: b,
    ...s.parts[b].back
  });
  return {
    kind: 'scene',
    id: s.id,
    title: s.title,
    ids: b ? [a, b] : [a],
    lines,
    choices: s.choices.map((label, i) => ({
      label,
      reply: {
        who: a,
        ...s.parts[a][i ? 'r2' : 'r1']
      }
    }))
  };
};
const assistantLifeDailyText = (line, ids) => {
  const partner = (ids || []).find(x => x !== line.who) || line.who;
  const name = typeof assistantPeerPlayerCall === 'function' ? assistantPeerPlayerCall(line.who) : 'あなた';
  const call = typeof assistantPeerCall === 'function' ? (() => {
    try {
      return assistantPeerCall(line.who, partner);
    } catch (_) {
      return assistantLifeName(partner);
    }
  })() : assistantLifeName(partner);
  return String(line.t || '').replace(/\{name\}/g, name).replace(/\{c\}/g, call);
};
const assistantLifeDailyRareTalk = (rareId, a, b) => {
  const D = assistantLifeDailyData();
  const r = D && Array.isArray(D.rares) ? D.rares.find(x => x.id === rareId) : null;
  const [x, y] = [a, b].sort();
  if (!r || !r.parts || !r.parts[x] || !r.parts[y] || !r.parts[x].open || !r.parts[y].back) return null;
  return {
    id: `daily-rare-${r.id}-${x}-${y}`,
    kind: 'pair',
    pair: [x, y],
    title: r.title,
    lines: [{
      who: x,
      ...r.parts[x].open
    }, {
      who: y,
      ...r.parts[y].back
    }]
  };
};
const assistantLifeDailyAlbumTalks = () => {
  const D = assistantLifeDailyData();
  if (!D || !Array.isArray(D.rares) || !assistantLifeDailySceneOn()) return [];
  const out = [];
  const ids = ASSISTANT_LIFE_HOUSE_ORDER;
  for (const r of D.rares) for (let i = 0; i < ids.length; i += 1) for (let j = i + 1; j < ids.length; j += 1) {
    const t = assistantLifeDailyRareTalk(r.id, ids[i], ids[j]);
    if (t) out.push(t);
  }
  return out;
};
const assistantLifeDailyFinish = async (plan, slotId) => {
  const r = await assistantLifeDailyListen(slotId);
  let bond = 0;
  const gains = {};
  if (r.added && plan) {
    bond = ASSISTANT_LIFE_DAILY_BOND[plan.kind] || 0;
    if (bond > 0 && typeof assistantPeerPlayerBondAdder !== 'undefined' && assistantPeerPlayerBondAdder) {
      const pts = id => typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null;
      for (const id of plan.ids) {
        const before = pts(id);
        try {
          assistantPeerPlayerBondAdder(id, 'lifeDaily', bond);
        } catch (_) {}
        const after = pts(id);
        gains[id] = Number.isFinite(before) && Number.isFinite(after) ? Math.max(0, after - before) : bond;
      }
    }
    if (plan.kind === 'rare' && typeof assistantPeerAlbumAdd === 'function') {
      const t = assistantLifeDailyRareTalk(plan.id, plan.ids[0], plan.ids[1]);
      if (t) {
        try {
          assistantPeerAlbumAdd(t);
        } catch (_) {}
      }
    }
  }
  return {
    added: r.added,
    got: r.got,
    bond,
    gains
  };
};
function AssistantLifeDailySceneView({
  plan,
  place,
  look,
  slotLabel,
  slotId,
  onClose
}) {
  const [step, setStep] = React.useState(0);
  const [pick, setPick] = React.useState(null);
  const [res, setRes] = React.useState(null);
  const busy = React.useRef(false);
  const hasChoice = plan.kind === 'scene' && plan.choices.length > 0;
  const atEnd = step >= plan.lines.length - 1;
  const phase = !atEnd ? 'talk' : hasChoice && pick == null ? 'choice' : 'done';
  const finish = async () => {
    if (busy.current) return;
    busy.current = true;
    setRes(await assistantLifeDailyFinish(plan, slotId));
  };
  React.useEffect(() => {
    if (phase === 'done') void finish();
  }, [phase]);
  const shown = [...plan.lines.slice(0, step + 1), ...(pick != null ? [plan.choices[pick].reply] : [])];
  const bg = place && place !== 'home' && typeof assistantLifeSceneBg === 'function' ? assistantLifeSceneBg(place, look) : null;
  const placeName = !place || place === 'home' ? '家' : assistantLifePlaceShow(place);
  return React.createElement("div", {
    className: "mhl-scene",
    "data-assistant-life-daily-scene": plan.kind,
    "data-assistant-life-daily-scene-id": plan.id,
    "data-assistant-life-daily-phase": phase
  }, bg ? React.createElement("div", {
    className: "bg",
    style: {
      backgroundImage: `url(${bg.src})`,
      backgroundPosition: bg.pos || 'center',
      backgroundSize: bg.zoom ? '260%' : 'cover',
      filter: bg.zoom ? 'blur(2px)' : undefined
    }
  }) : React.createElement("div", {
    className: "bg",
    style: {
      background: 'linear-gradient(#3b2a5a,#a0584a)'
    }
  }), bg && bg.tint && typeof ASSISTANT_LIFE_TINT !== 'undefined' && React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: ASSISTANT_LIFE_TINT[bg.tint]
    }
  }), React.createElement("div", {
    className: "absolute inset-0",
    style: {
      background: 'linear-gradient(180deg,transparent 35%,rgba(10,6,30,.85) 78%)'
    }
  }), typeof AssistantLifeStands === 'function' && React.createElement(AssistantLifeStands, {
    ids: plan.ids
  }), React.createElement("div", {
    className: "absolute inset-x-0 top-0 flex items-center gap-2 px-3",
    style: {
      paddingTop: 'calc(8px + env(safe-area-inset-top))'
    }
  }, React.createElement("button", {
    type: "button",
    "data-assistant-life-daily-scene-back": true,
    onClick: onClose,
    "aria-label": "戻る",
    className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-full bg-black/50 px-3 text-[12px] font-black text-white"
  }, "← 戻る"), React.createElement("p", {
    className: "rounded-full bg-black/60 px-3 py-1 text-[12px] font-black text-amber-100"
  }, plan.kind === 'rare' ? `✨ めずらしいできごと「${plan.title}」` : `${slotLabel}のできごと ・ ${placeName}`)), React.createElement("div", {
    className: "absolute inset-x-3 overflow-y-auto overscroll-contain rounded-2xl border border-white/20 bg-slate-950/90 p-2 text-white",
    style: {
      bottom: 'calc(10px + env(safe-area-inset-bottom))',
      maxHeight: '52%'
    },
    role: "button",
    tabIndex: 0,
    "data-assistant-life-daily-talk": true,
    onClick: () => {
      if (phase === 'talk') setStep(v => v + 1);
    }
  }, shown.map((l, i) => {
    const who = assistantById(l.who);
    return React.createElement("div", {
      key: i,
      className: "mb-1 flex items-start gap-1.5",
      "data-assistant-life-daily-line": i
    }, who && typeof AssistantFace === 'function' && React.createElement(AssistantFace, {
      who: who,
      size: 30,
      accent: who.accent,
      expression: l.e || 'normal'
    }), React.createElement("p", {
      className: "min-w-0 flex-1 rounded-xl bg-white px-2 py-1 text-[12.5px] font-bold leading-snug text-slate-900",
      style: JA_WRAP_STYLE
    }, React.createElement("b", {
      className: "mr-1",
      style: {
        color: who && who.accent || '#be185d'
      }
    }, assistantLifeName(l.who)), "「", jaWrap(assistantLifeDailyText(l, plan.ids)), "」"));
  }), phase === 'talk' && React.createElement("p", {
    className: "text-center text-[11px] font-bold text-slate-400"
  }, "▼ タップで続き"), phase === 'choice' && React.createElement("div", {
    className: "mt-1 grid grid-cols-2 gap-1.5",
    "data-assistant-life-daily-choices": true
  }, plan.choices.map((c, i) => React.createElement("button", {
    key: i,
    type: "button",
    "data-assistant-life-daily-choice": i,
    onClick: ev => {
      ev.stopPropagation();
      setPick(i);
    },
    className: "min-h-[44px] rounded-xl px-2 text-[12px] font-black text-white active:scale-95",
    style: {
      background: 'linear-gradient(90deg,#f59e0b,#f43f5e)',
      ...JA_LABEL_STYLE
    }
  }, jaWrap(c.label)))), phase === 'done' && React.createElement("div", {
    "data-assistant-life-daily-result": true
  }, res && React.createElement("p", {
    className: "mt-1 rounded-xl bg-pink-50 px-2 py-1 text-[11.5px] font-black text-pink-700"
  }, res.added ? ['🤝 ふれあい1回', (() => {
    const g = res.gains || {};
    const up = plan.ids.filter(id => (g[id] || 0) > 0);
    return up.length ? up.map(id => `💗 ${assistantLifeName(id)} +${g[id]}`).join(' ') : res.bond > 0 ? '💗 今日の仲良し度はここまで' : '';
  })(), plan.kind === 'rare' ? '✨ 思い出アルバムに1枚' : '', res.got ? '🧺 おやつバスケットを1個もらいました！' : ''].filter(Boolean).join(' ・ ') : 'この時間帯のできごとは見ました'), React.createElement("button", {
    type: "button",
    "data-assistant-life-daily-scene-close": true,
    onClick: ev => {
      ev.stopPropagation();
      onClose();
    },
    className: "mt-1.5 min-h-[44px] w-full rounded-xl bg-slate-700 text-[12px] font-black"
  }, "🏡 家へ戻る"))));
}
function AssistantLifeTopStrip({
  life,
  ids,
  evIds = [],
  onPlace
}) {
  const list = (Array.isArray(ids) ? ids : []).filter(assistantLifeTopOk);
  const groups = {};
  let home = 0;
  for (const id of list) {
    let w = null;
    try {
      w = assistantLifeWhereOf(life, id);
    } catch (_) {
      w = null;
    }
    const place = w ? w.place : 'home';
    if (place === 'home') {
      home += 1;
      continue;
    }
    (groups[place] = groups[place] || []).push(id);
  }
  const places = Object.keys(groups);
  let next = null;
  try {
    const s = assistantLifeSlotAt();
    next = Number.isFinite(s.to) ? s.to % 24 : null;
  } catch (_) {
    next = null;
  }
  return React.createElement("div", {
    className: "mx-3 mb-1.5 text-white",
    "data-assistant-life-top-strip": true
  }, places.length > 0 && React.createElement("div", {
    className: "flex gap-1 overflow-x-auto overscroll-contain pb-0.5",
    style: {
      scrollbarWidth: 'none'
    }
  }, places.map(p => {
    const ev = groups[p].some(id => evIds.includes(id));
    return React.createElement("button", {
      key: p,
      type: "button",
      "data-assistant-life-top-place": p,
      onClick: () => onPlace && onPlace(p, groups[p][0]),
      className: `flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-slate-950/85 py-0.5 pl-1 pr-2 text-[11.5px] font-black active:scale-95 ${ev ? 'border-2 border-amber-300 text-amber-100' : 'border border-white/15'}`
    }, React.createElement("span", {
      className: "flex -space-x-1.5"
    }, groups[p].slice(0, 3).map(id => {
      const who = assistantById(id);
      return who && typeof AssistantFace === 'function' ? React.createElement(AssistantFace, {
        key: id,
        who: who,
        size: 24,
        accent: who.accent
      }) : null;
    })), React.createElement("span", null, ASSISTANT_LIFE_PLACE_ICON[p] || '🚶', " ", assistantLifePlaceShow(p), ev ? ' ❗' : ''));
  })), React.createElement("p", {
    className: "mt-0.5 rounded-lg bg-slate-950/70 px-2 py-0.5 text-[11px] font-bold text-slate-100",
    "data-assistant-life-top-sum": true
  }, "家に", home, "人 ・ おでかけ", list.length - home, "人"));
}
