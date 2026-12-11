const CARD_PVP_HISTORY_KEY = 'mh_card_pvp_history_v1';
const CARD_PVP_HISTORY_MAX = 30;
const CARD_PVP_HISTORY_RATING_TRIES = 6;
const CARD_PVP_HISTORY_RATING_GAP_MS = 4000;
const cardPvpHistText = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').slice(0, max) : '';
const cardPvpHistCards = (v, max) => Array.isArray(v) ? v.filter(x => typeof x === 'string' && x && x.length <= 12).slice(0, max) : [];
const cardPvpHistDeck = v => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const monsters = cardPvpHistCards(v.monsters, 3);
  const cards = cardPvpHistCards(v.cards, 60);
  if (!monsters.length && !cards.length) return null;
  return {
    name: cardPvpHistText(v.name, 40),
    monsters,
    cards
  };
};
const cardPvpHistInt = (v, max) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0;
const cardPvpNormalizeHistoryEntry = v => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const match = cardPvpHistText(v.match, 40);
  if (!match || !Number.isFinite(v.at)) return null;
  const foe = v.foe && typeof v.foe === 'object' ? v.foe : {};
  const r = v.rating && typeof v.rating === 'object' ? v.rating : null;
  return {
    match,
    at: v.at,
    room: v.room === 'free' ? 'free' : 'private',
    outcome: v.outcome === 'win' ? 'win' : 'lose',
    reason: cardPvpHistText(v.reason, 12),
    turns: cardPvpHistInt(v.turns, 999),
    verify: ['ok', 'skip', 'ng'].includes(v.verify) ? v.verify : 'skip',
    foe: {
      bid: cardPvpHistText(foe.bid, 64),
      name: cardPvpHistText(foe.name, 40) || 'あいて',
      icon: cardPvpHistText(foe.icon, 64),
      frame: cardPvpHistText(foe.frame, 64) || null,
      deckName: cardPvpHistText(foe.deckName, 40)
    },
    foeDeck: cardPvpHistDeck(v.foeDeck),
    foeSeen: cardPvpHistCards(v.foeSeen, 60),
    myDeck: cardPvpHistDeck(v.myDeck),
    rating: r && Number.isFinite(r.before) && Number.isFinite(r.after) ? {
      before: Math.round(r.before),
      after: Math.round(r.after)
    } : null
  };
};
const cardPvpNormalizeHistory = v => {
  if (!Array.isArray(v)) return [];
  const seen = new Set();
  return v.map(cardPvpNormalizeHistoryEntry).filter(e => e && !seen.has(e.match) && seen.add(e.match)).slice(0, CARD_PVP_HISTORY_MAX);
};
const cardPvpHistoryEntryOf = (room, at = Date.now()) => {
  if (!room || !room.match || !room.result) return null;
  const r = room.result;
  const foe = room.foe || {};
  const opened = r.verify === 'ok' && room.foeOpen && room.foeOpen.deck ? room.foeOpen.deck : null;
  const seen = [];
  (Array.isArray(room.history) ? room.history : []).forEach(e => {
    if (e && e.by === 1 && e.reveal && typeof e.reveal === 'object') Object.values(e.reveal).forEach(no => {
      if (typeof no === 'string') seen.push(no);
    });
  });
  return cardPvpNormalizeHistoryEntry({
    match: room.match,
    at,
    room: room.mode,
    outcome: r.outcome,
    reason: r.reason,
    turns: r.facts && r.facts.ownTurns,
    verify: r.verify,
    foe: {
      bid: foe.bid,
      name: foe.name,
      icon: foe.icon,
      frame: foe.fr,
      deckName: foe.dn
    },
    foeDeck: opened ? {
      monsters: opened.monsters,
      cards: opened.cards
    } : null,
    foeSeen: opened ? [] : seen,
    myDeck: room.deck ? {
      name: room.me && room.me.dn,
      monsters: room.deck.monsters,
      cards: room.deck.cards
    } : null
  });
};
const cardPvpHistoryAdd = (list, entry) => {
  const e = cardPvpNormalizeHistoryEntry(entry);
  const cur = cardPvpNormalizeHistory(list);
  if (!e) return cur;
  return [e, ...cur.filter(x => x.match !== e.match)].slice(0, CARD_PVP_HISTORY_MAX);
};
const cardPvpHistorySetRating = (list, match, rating) => cardPvpNormalizeHistory(list).map(x => x.match === match ? cardPvpNormalizeHistoryEntry({
  ...x,
  rating
}) : x);
const cardPvpDeckGroups = cards => {
  const out = [];
  const at = {};
  (cards || []).forEach(no => {
    if (at[no] === undefined) {
      at[no] = out.length;
      out.push({
        no,
        n: 0
      });
    }
    out[at[no]].n += 1;
  });
  return out;
};
const cardPvpRatingDelta = rating => {
  if (!rating) return '';
  const d = rating.after - rating.before;
  return d > 0 ? `+${d}` : d < 0 ? `${d}` : '±0';
};
const cardPvpRatingChart = (history, rerateAt = 0, n = 20) => (Array.isArray(history) ? history : []).filter(h => h && h.rating && !(Number.isFinite(rerateAt) && rerateAt > 0 && !(Number.isFinite(h.at) && h.at >= rerateAt))).slice(0, n).reverse();
const cardPvpHistoryWhen = at => {
  const d = new Date(at + 9 * 3600 * 1000);
  const p = n => String(n).padStart(2, '0');
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
};
const CARD_PVP_FIX_20261108_KEY = 'mh_card_pvp_fix_20261108_v1';
const CARD_PVP_FIX_20261108_MATCHES = Object.freeze(['mmw7e6d8i6v7uxd', 'mmw7ecam4ptfvzi']);
const cardPvpFix20261108Plan = (history, record) => {
  const list = cardPvpNormalizeHistory(history);
  const hits = list.filter(e => CARD_PVP_FIX_20261108_MATCHES.includes(e.match) && e.outcome === 'lose' && e.reason === '投了');
  const rec = typeof cardNormalizeRecord === 'function' ? cardNormalizeRecord(record) : null;
  if (!rec || !hits.length) return {
    undone: 0,
    record: null,
    matches: []
  };
  const undone = Math.min(hits.length, rec.pvp.lose);
  return {
    undone,
    record: undone > 0 ? {
      ...rec,
      pvp: {
        ...rec.pvp,
        lose: rec.pvp.lose - undone
      }
    } : null,
    matches: hits.map(e => e.match)
  };
};
const cardPvpFix20261108Once = async (getValue, setValue, saveAll) => {
  const done = await getValue(CARD_PVP_FIX_20261108_KEY, null, false);
  if (done && typeof done === 'object') return {
    undone: 0,
    saved: false
  };
  const [history, record] = await Promise.all([getValue(CARD_PVP_HISTORY_KEY, [], false), getValue(CARD_SAVE_KEYS.record, null, false)]);
  const plan = cardPvpFix20261108Plan(history, record);
  const entries = [{
    key: CARD_PVP_FIX_20261108_KEY,
    before: done,
    next: {
      at: Date.now(),
      undone: plan.undone,
      matches: plan.matches
    }
  }];
  if (plan.record) entries.push({
    key: CARD_SAVE_KEYS.record,
    before: record,
    next: plan.record
  });
  const saved = await saveAll(entries, getValue, setValue);
  return {
    undone: saved ? plan.undone : 0,
    saved
  };
};
const cardPvpHistoryLoad = async () => {
  try {
    return cardPvpNormalizeHistory(await storeGet(CARD_PVP_HISTORY_KEY, [], false));
  } catch (_) {
    return [];
  }
};
const CARD_PVP_HISTORY_PROBE_KEY = '__mh_card_pvp_history_probe__';
const CARD_PVP_HISTORY_ROOM = 131072;
const cardPvpHistoryPut = async list => {
  if (typeof isStorageWriteBlocked === 'function' && isStorageWriteBlocked()) return true;
  if (typeof hasWinStorage === 'function' && hasWinStorage()) return storeSet(CARD_PVP_HISTORY_KEY, list, false);
  try {
    window.localStorage.setItem(CARD_PVP_HISTORY_KEY, JSON.stringify(list));
    return true;
  } catch (_) {
    return false;
  }
};
const cardPvpHistoryRoomLeft = () => {
  if (typeof hasWinStorage === 'function' && hasWinStorage()) return true;
  try {
    window.localStorage.setItem(CARD_PVP_HISTORY_PROBE_KEY, 'x'.repeat(CARD_PVP_HISTORY_ROOM));
    return true;
  } catch (_) {
    return false;
  } finally {
    try {
      window.localStorage.removeItem(CARD_PVP_HISTORY_PROBE_KEY);
    } catch (_) {}
  }
};
const cardPvpHistoryReadLost = raw => {
  if (Array.isArray(raw)) return false;
  try {
    return typeof window !== 'undefined' && !!window.localStorage && window.localStorage.getItem(CARD_PVP_HISTORY_KEY) !== null;
  } catch (_) {
    return false;
  }
};
const cardPvpHistoryWrite = async fn => {
  try {
    const raw = await storeGet(CARD_PVP_HISTORY_KEY, null, false);
    if (cardPvpHistoryReadLost(raw)) return null;
    const list = fn(cardPvpNormalizeHistory(raw)).slice();
    for (;;) {
      const ok = await cardPvpHistoryPut(list);
      if (ok && cardPvpHistoryRoomLeft()) return list;
      if (list.length <= 1) return ok ? list : null;
      list.pop();
    }
  } catch (_) {
    return null;
  }
};
const sbFetchMyCardPvpRating = async bid => {
  if (!bid || typeof SUPABASE_URL === 'undefined' || typeof _cardPvpRatingsUnavailable !== 'undefined' && _cardPvpRatingsUnavailable) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_PVP_RATING_TABLE}?select=rating,wins,loses&breeder_id=eq.${encodeURIComponent(bid)}&limit=1`, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    if (!res.ok) return null;
    const rows = JSON.parse((await res.text()) || '[]');
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) return {
      rating: CARD_PVP_RATING_START,
      games: 0
    };
    return {
      rating: Number.isFinite(row.rating) ? row.rating : CARD_PVP_RATING_START,
      games: (Number.isFinite(row.wins) ? row.wins : 0) + (Number.isFinite(row.loses) ? row.loses : 0)
    };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const cardPvpRatingBefore = {};
const cardPvpHistoryBegin = (match, bid) => {
  if (!match || !bid || cardPvpRatingBefore[match] !== undefined) return;
  cardPvpRatingBefore[match] = null;
  void sbFetchMyCardPvpRating(bid).then(x => {
    if (cardPvpRatingBefore[match] === null) cardPvpRatingBefore[match] = x;
  });
};
const cardPvpHistoryRecorded = new Set();
const cardPvpHistoryRecord = async (room, {
  rankable = false
} = {}) => {
  const entry = cardPvpHistoryEntryOf(room);
  if (!entry || cardPvpHistoryRecorded.has(entry.match)) return;
  cardPvpHistoryRecorded.add(entry.match);
  await cardPvpHistoryWrite(list => cardPvpHistoryAdd(list, entry));
  const before = cardPvpRatingBefore[entry.match];
  const bid = room.me && room.me.bid;
  if (!rankable || !before || !bid || entry.verify === 'ng') return;
  for (let i = 0; i < CARD_PVP_HISTORY_RATING_TRIES; i++) {
    await new Promise(ok => setTimeout(ok, CARD_PVP_HISTORY_RATING_GAP_MS));
    const now = await sbFetchMyCardPvpRating(bid);
    if (now && now.games > before.games) {
      await cardPvpHistoryWrite(list => cardPvpHistorySetRating(list, entry.match, {
        before: before.rating,
        after: now.rating
      }));
      return;
    }
  }
};
const CardPvpHistoryDeck = ({
  db,
  deck,
  press,
  tone
}) => React.createElement("div", {
  className: "mx-auto w-full max-w-[440px] space-y-2"
}, React.createElement("div", {
  className: "grid grid-cols-3 gap-1.5"
}, deck.monsters.map((no, i) => {
  const m = cardMonsterOf(db, no);
  return React.createElement("button", _extends({
    type: "button",
    key: `m${i}`,
    "data-card-pvp-history-mon": no
  }, press(no, () => {}), {
    className: "flex flex-col items-center rounded-lg bg-slate-900/80 p-0.5 active:scale-95"
  }), React.createElement("img", {
    src: CARD_IMG(m ? m.img : no),
    alt: m ? m.name : no,
    draggable: false,
    className: "aspect-[5/7] w-full rounded-[5px] object-cover"
  }), React.createElement(CardNameFit, {
    name: m ? m.name : no,
    className: "mt-0.5 font-bold leading-tight text-slate-100"
  }));
})), React.createElement("div", {
  "data-card-pvp-history-cards": tone,
  className: "grid grid-cols-5 gap-1"
}, cardPvpDeckGroups(deck.cards).map(g => React.createElement("button", _extends({
  type: "button",
  key: g.no,
  "data-card-pvp-history-card": g.no
}, press(g.no, () => {}), {
  className: "relative block rounded-md active:scale-95"
}), React.createElement("img", {
  src: CARD_IMG((cardOf(db, g.no) || {}).img || g.no),
  alt: (cardOf(db, g.no) || {}).name || g.no,
  draggable: false,
  className: "aspect-[5/7] w-full rounded-[5px] object-cover"
}), g.n > 1 && React.createElement("span", {
  className: "absolute bottom-0.5 right-0.5 rounded-md bg-slate-950/90 px-1 text-[10px] font-black text-white"
}, "×", g.n)))));
const CardPvpHistory = ({
  db = CARD_BATTLE_DATA,
  onBack,
  onOpenReplay = null,
  replayHas = null,
  meIcon = null,
  meName = 'あなた'
}) => {
  const [list, setList] = useState(null);
  const [sel, setSel] = useState(null);
  const [mine, setMine] = useState(false);
  const [detail, setDetail] = useState(null);
  const press = useCardLongPress(no => setDetail(no));
  useEffect(() => {
    let alive = true;
    void cardPvpHistoryLoad().then(x => {
      if (alive) setList(x);
    });
    return () => {
      alive = false;
    };
  }, []);
  const replayOk = match => !!onOpenReplay && typeof replayHas === 'function' && (() => {
    try {
      return !!replayHas(match);
    } catch (_) {
      return false;
    }
  })();
  const e = sel && list ? list.find(x => x.match === sel) : null;
  const outcomeLabel = x => x.outcome === 'win' ? '勝ち' : '負け';
  if (e) {
    const delta = cardPvpRatingDelta(e.rating);
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-pvp-history": "detail",
      className: SCREEN_SHELL_CLASS
    }, React.createElement(ScreenHead, {
      title: "マルチの対戦",
      accent: "text-sky-200",
      onBack: () => {
        setSel(null);
        setMine(false);
      },
      note: `${cardPvpHistoryWhen(e.at)}・${e.room === 'free' ? 'だれとでも' : '合言葉・フレンド'}`
    }), React.createElement("div", {
      className: `${SCREEN_LIST_CLASS} space-y-3 pb-4`
    }, React.createElement(CardResultVsRow, {
      meIcon: meIcon,
      meName: meName,
      foeNode: React.createElement(CardPvpAvatar, {
        icon: e.foe.icon,
        frame: e.foe.frame
      }),
      foeName: e.foe.name,
      outcome: outcomeLabel(e)
    }), React.createElement("p", {
      className: "px-1 text-[12px] font-bold text-slate-300"
    }, e.reason && e.reason !== outcomeLabel(e) ? `${e.reason}・` : '', "自分のターン ", e.turns, "回", delta ? `・強さ ${e.rating.after}(${delta})` : ''), replayOk(e.match) && React.createElement("button", {
      type: "button",
      "data-card-pvp-history-replay": true,
      className: "mh-button mh-button-primary min-h-[48px] w-full rounded-2xl font-black",
      onClick: () => {
        Audio_.fgSe.tap();
        onOpenReplay(e.match);
      }
    }, "▶ この対戦を見る"), React.createElement("div", {
      className: "flex gap-2"
    }, React.createElement("button", {
      type: "button",
      "data-card-pvp-history-tab": "foe",
      className: `mh-button min-h-[40px] flex-1 rounded-xl text-[13px] font-black ${mine ? 'bg-slate-900 text-slate-300' : 'bg-sky-400 text-slate-950'}`,
      onClick: () => setMine(false)
    }, "相手のデッキ"), React.createElement("button", {
      type: "button",
      "data-card-pvp-history-tab": "me",
      className: `mh-button min-h-[40px] flex-1 rounded-xl text-[13px] font-black ${mine ? 'bg-sky-400 text-slate-950' : 'bg-slate-900 text-slate-300'}`,
      onClick: () => setMine(true)
    }, "自分のデッキ")), mine ? e.myDeck ? React.createElement(React.Fragment, null, e.myDeck.name && React.createElement("p", {
      className: "px-1 text-[13px] font-black text-white"
    }, e.myDeck.name), React.createElement(CardPvpHistoryDeck, {
      db: db,
      deck: e.myDeck,
      press: press,
      tone: "me"
    })) : React.createElement("p", {
      className: "px-1 text-[13px] font-bold text-slate-400"
    }, "記録がありません") : e.foeDeck ? React.createElement(React.Fragment, null, e.foe.deckName && React.createElement("p", {
      className: "px-1 text-[13px] font-black text-white"
    }, e.foe.deckName), React.createElement(CardPvpHistoryDeck, {
      db: db,
      deck: e.foeDeck,
      press: press,
      tone: "foe"
    })) : React.createElement(React.Fragment, null, React.createElement("p", {
      "data-card-pvp-history-partial": true,
      className: "rounded-xl border border-amber-300/40 bg-amber-500/10 p-2 text-[12px] font-bold text-amber-100",
      style: JA_WRAP_STYLE
    }, jaWrap('相手が途中で抜けたので、この試合で使われたカードだけです')), e.foeSeen.length ? React.createElement(CardPvpHistoryDeck, {
      db: db,
      deck: {
        monsters: [],
        cards: e.foeSeen
      },
      press: press,
      tone: "seen"
    }) : React.createElement("p", {
      className: "px-1 text-[13px] font-bold text-slate-400"
    }, "使われたカードはありません")), React.createElement("p", {
      className: "px-1 text-[11px] font-bold text-slate-400"
    }, "長押しでカードを大きく見られます")), detail && React.createElement(CardDetailModal, {
      db: db,
      no: detail,
      onClose: () => setDetail(null)
    }));
  }
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-pvp-history": "list",
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "マルチの履歴",
    accent: "text-sky-200",
    onBack: onBack,
    note: `新しい${CARD_PVP_HISTORY_MAX}試合まで・押すと相手のデッキ`
  }), list && list.length > 0 && (() => {
    const w = list.filter(x => x.outcome === 'win').length;
    const latest = list.find(x => x.rating);
    return React.createElement("div", {
      "data-card-pvp-history-total": true,
      className: "mb-2 flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2 text-[13px] font-black text-white tabular-nums landscape:flex-col landscape:gap-1"
    }, React.createElement("span", null, list.length, "試合 ", React.createElement("span", {
      className: "text-amber-300"
    }, w, "勝"), " ", React.createElement("span", {
      className: "text-slate-300"
    }, list.length - w, "敗")), latest && React.createElement("span", {
      className: "text-sky-200"
    }, "強さ ", latest.rating.after));
  })(), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
  }, list && list.length === 0 && React.createElement("p", {
    className: "rounded-2xl border border-white/10 bg-slate-900/80 p-3 text-[13px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('まだマルチ対戦の記録はありません')), (list || []).map(x => {
    const delta = cardPvpRatingDelta(x.rating);
    return React.createElement("button", {
      type: "button",
      key: x.match,
      "data-card-pvp-history-row": x.match,
      onClick: () => {
        Audio_.fgSe.tap();
        setSel(x.match);
      },
      className: "mh-button flex w-full items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 px-2 py-2 text-left active:scale-[.98]"
    }, React.createElement(CardPvpAvatar, {
      icon: x.foe.icon,
      frame: x.foe.frame
    }), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block truncate text-[14px] font-black text-white"
    }, x.foe.name), React.createElement("small", {
      className: "block text-[11px] font-bold text-slate-400 tabular-nums"
    }, cardPvpHistoryWhen(x.at), "・", x.room === 'free' ? 'だれとでも' : '合言葉・フレンド', x.reason && x.reason !== outcomeLabel(x) ? `・${x.reason}` : '')), delta && React.createElement("span", {
      "data-card-pvp-history-delta": true,
      className: `shrink-0 text-[13px] font-black tabular-nums ${delta.startsWith('+') ? 'text-emerald-300' : delta.startsWith('-') ? 'text-rose-300' : 'text-slate-300'}`
    }, delta), React.createElement("span", {
      className: `shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-black ${x.outcome === 'win' ? 'bg-amber-300 text-slate-950' : 'bg-slate-700 text-slate-100'}`
    }, outcomeLabel(x)));
  })));
};
const CARD_REPLAY_KEY = 'mh_card_replays_v1';
const CARD_REPLAY_RULES = 12;
const CARD_REPLAY_MAX = 50;
const CARD_REPLAY_FAV_MAX = 10;
const CARD_REPLAY_BYTES_MAX = 750000;
const CARD_REPLAY_ACTS_MAX = 2000;
const CARD_REPLAY_ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const cardReplayPrint = st => {
  if (!st || !Array.isArray(st.players)) return '';
  const parts = [st.turn, st.active, st.phase, st.winner === null ? '-' : st.winner, st.pending ? 'g' : '', st.pendingDiscard ? 'd' : '', st.pendingChoice ? 'c' : ''];
  st.players.forEach(p => {
    parts.push(p.hand.join('.'), p.deck.length, p.discard.length, p.guts.length, p.mons.map(m => `${m.life}${m.ko ? 'x' : ''}`).join('.'));
  });
  let h = 0x811c9dc5;
  const text = parts.join('|');
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h >>> 0).toString(36).padStart(4, '0').slice(-4);
};
const cardReplayDeckOf = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const mons = Array.isArray(raw.monsters) ? raw.monsters.filter(v => typeof v === 'string' && /^[0-9A-Z-]{1,10}$/.test(v)) : [];
  const cards = Array.isArray(raw.cards) ? raw.cards.filter(v => typeof v === 'string' && /^[0-9A-Z-]{1,10}$/.test(v)) : [];
  if (mons.length !== 3 || mons.length !== raw.monsters.length || cards.length !== raw.cards.length || cards.length < 1 || cards.length > 60) return null;
  return {
    monsters: mons,
    cards
  };
};
const cardReplayText = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
const cardReplayFoeDeckOf = foe => {
  const id = foe && typeof foe.deckId === 'string' && /^(oshi|suki|sugao|h:[a-z0-9:_-]{1,40})$/i.test(foe.deckId) ? foe.deckId : null;
  return id ? {
    deckId: id,
    deckFrom: foe.deckFrom === 'past' ? 'past' : 'now'
  } : {};
};
const cardReplayStyleOf = s => s === 'attack' || s === 'guard' || s === 'normal' || s === 'oshi' || s === 'suki' || s === 'sugao' ? s : 'normal';
const cardReplayNormalizeOne = raw => {
  if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;
  if (typeof raw.id !== 'string' || !CARD_REPLAY_ID_RE.test(raw.id)) return null;
  if (raw.kind !== 'pvp' && raw.kind !== 'cpu') return null;
  const decks = Array.isArray(raw.decks) && raw.decks.length === 2 ? raw.decks.map(cardReplayDeckOf) : null;
  if (!decks || decks.includes(null)) return null;
  const seeds = Array.isArray(raw.seeds) && raw.seeds.length === 2 && raw.seeds.every(n => Number.isInteger(n) && n >= 0 && n <= 0xFFFFFFFF) ? raw.seeds.slice() : null;
  if (!seeds) return null;
  if (raw.first !== 0 && raw.first !== 1) return null;
  if (!Array.isArray(raw.acts) || raw.acts.length > CARD_REPLAY_ACTS_MAX) return null;
  const acts = [];
  for (const a of raw.acts) {
    if (!Array.isArray(a) || a[0] !== 0 && a[0] !== 1) return null;
    const act = typeof cardPvpCleanAct === 'function' ? cardPvpCleanAct(a[1]) : a[1] && typeof a[1] === 'object' ? a[1] : null;
    if (!act) return null;
    acts.push([a[0], act]);
  }
  const foe = raw.foe && typeof raw.foe === 'object' ? raw.foe : {};
  const outcomes = ['win', 'lose', 'surrender', 'foeSurrender', 'timeout', 'foeTimeout', 'foeLeft', 'left', 'draw'];
  return {
    v: 1,
    id: raw.id,
    kind: raw.kind,
    at: Number.isFinite(raw.at) && raw.at > 0 ? raw.at : 0,
    rules: Number.isInteger(raw.rules) && raw.rules > 0 ? raw.rules : 0,
    first: raw.first,
    names: [cardReplayText(Array.isArray(raw.names) ? raw.names[0] : '', 16) || 'あなた', cardReplayText(Array.isArray(raw.names) ? raw.names[1] : '', 16) || 'あいて'],
    foe: {
      name: cardReplayText(foe.name, 16) || 'あいて',
      icon: cardReplayText(foe.icon, 64),
      frame: typeof foe.frame === 'string' ? foe.frame.slice(0, 40) : null,
      deckName: typeof foe.deckName === 'string' ? foe.deckName.slice(0, 30) || null : null,
      who: typeof foe.who === 'string' ? foe.who.slice(0, 20) : null,
      ...(raw.kind === 'cpu' ? {
        style: cardReplayStyleOf(foe.style),
        styleName: cardReplayText(foe.styleName, 12) || null,
        ...cardReplayFoeDeckOf(foe)
      } : {})
    },
    outcome: outcomes.includes(raw.outcome) ? raw.outcome : null,
    reason: cardReplayText(raw.reason, 40),
    decks,
    seeds,
    acts,
    prints: typeof raw.prints === 'string' && /^[0-9a-z]*$/.test(raw.prints) && raw.prints.length === acts.length * 4 ? raw.prints : '',
    fav: raw.fav === true,
    turn: Number.isInteger(raw.turn) && raw.turn >= 0 && raw.turn < 10000 ? raw.turn : null,
    level: typeof raw.level === 'string' && /^[a-z]{3,12}$/.test(raw.level) ? raw.level : null
  };
};
const cardReplayNormalize = raw => {
  const out = {
    v: 1,
    list: []
  };
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.list)) return out;
  const seen = new Set();
  for (const r of raw.list) {
    const one = cardReplayNormalizeOne(r);
    if (!one || seen.has(one.id)) continue;
    seen.add(one.id);
    out.list.push(one);
  }
  out.list.sort((a, b) => b.at - a.at);
  let favs = 0;
  out.list.forEach(r => {
    if (r.fav) {
      favs += 1;
      if (favs > CARD_REPLAY_FAV_MAX) r.fav = false;
    }
  });
  return out;
};
const cardReplayAdd = (saved, rec) => {
  const box = cardReplayNormalize(saved);
  const one = cardReplayNormalizeOne(rec);
  if (!one || box.list.some(r => r.id === one.id)) return box;
  box.list.unshift({
    ...one,
    fav: false
  });
  box.list.sort((a, b) => b.at - a.at);
  const size = () => JSON.stringify(box).length;
  while (box.list.length > CARD_REPLAY_MAX || box.list.length > 1 && size() > CARD_REPLAY_BYTES_MAX) {
    let drop = -1;
    for (let i = box.list.length - 1; i >= 0; i--) {
      if (!box.list[i].fav && box.list[i].id !== one.id) {
        drop = i;
        break;
      }
    }
    if (drop < 0) break;
    box.list.splice(drop, 1);
  }
  return box;
};
const cardReplaySetFav = (saved, id, on) => {
  const box = cardReplayNormalize(saved);
  const r = box.list.find(x => x.id === id);
  if (!r) return {
    box,
    ok: false
  };
  if (on && !r.fav && box.list.filter(x => x.fav).length >= CARD_REPLAY_FAV_MAX) return {
    box,
    ok: false
  };
  r.fav = !!on;
  return {
    box,
    ok: true
  };
};
const cardReplayStart = (db, rec) => {
  const names = [rec.names[0], rec.foe.name || rec.names[1]];
  if (rec.kind === 'pvp' || rec.tour && rec.tour.pvp === true) {
    const st = cardCreateGame(db, {
      decks: [rec.decks[0], rec.decks[1]],
      names,
      seed: rec.seeds[0] >>> 0,
      first: rec.first
    });
    const theirs = cardCreateGame(db, {
      decks: [rec.decks[1], rec.decks[0]],
      seed: rec.seeds[1] >>> 0,
      first: 1 - rec.first
    });
    st.players[1] = {
      ...theirs.players[0],
      name: st.players[1].name
    };
    return st;
  }
  return cardCreateGame(db, {
    decks: [rec.decks[0], rec.decks[1]],
    names,
    seed: rec.seeds[0] >>> 0,
    first: rec.first
  });
};
const cardReplayBuild = (db, rec) => {
  const states = [];
  let st;
  try {
    st = cardReplayStart(db, rec);
  } catch (_) {
    return {
      states,
      stop: 0
    };
  }
  states.push(st);
  for (let n = 0; n < rec.acts.length; n++) {
    const [by, act] = rec.acts[n];
    let next = null;
    try {
      next = cardPvpDecider(st) === by ? cardApplyAction(db, st, act) : null;
    } catch (_) {
      next = null;
    }
    if (!next) return {
      states,
      stop: n
    };
    if (rec.prints && rec.prints.slice(n * 4, n * 4 + 4) !== cardReplayPrint(next)) return {
      states,
      stop: n
    };
    states.push(next);
    st = next;
  }
  return {
    states,
    stop: null
  };
};
const cardReplayTurnStarts = states => {
  const out = [0];
  for (let i = 1; i < states.length; i++) {
    if (states[i].turn !== states[i - 1].turn || states[i].active !== states[i - 1].active) out.push(i);
  }
  return out;
};
const cardReplayCaption = (states, i) => {
  const st = states[i];
  if (!st || !st.log.length) return '';
  const prev = states[i - 1];
  let lines;
  if (!prev) lines = st.log.slice(-1);else if (st.log.length > prev.log.length) lines = st.log.slice(prev.log.length);else {
    const tail = prev.log[prev.log.length - 1];
    let k = -1;
    if (tail) for (let j = st.log.length - 1; j >= 0; j--) {
      if (st.log[j].text === tail.text && st.log[j].turn === tail.turn) {
        k = j;
        break;
      }
    }
    lines = k >= 0 ? st.log.slice(k + 1) : st.log.slice(-1);
  }
  return lines.filter(l => l.kind !== 'turn').map(l => l.text).filter(Boolean).slice(-2).join(' / ');
};
const cardReplayActText = (type, name) => {
  if (type === 'endAttacks') return `${name}は攻撃を終えた`;
  if (type === 'backToAttack') return `${name}は攻撃に戻った`;
  if (type === 'pass') return `${name}は守らなかった`;
  if (type === 'reveal') return `${name}は手札を見せた`;
  if (type === 'pray') return `${name}はおいのりをした`;
  if (type === 'guts' || type === 'setupGuts') return `${name}は${type === 'setupGuts' ? '始める前に' : ''}ガッツにしなかった`;
  return '';
};
const cardReplayMake = (db, {
  kind,
  match,
  at,
  decks,
  seeds,
  first,
  history,
  foe,
  outcome,
  reason,
  level = null
}) => {
  const rec = {
    v: 1,
    id: String(match || ''),
    kind,
    at: at || Date.now(),
    rules: CARD_REPLAY_RULES,
    first,
    names: ['あなた', foe && foe.name || 'あいて'],
    foe: {
      name: foe && foe.name || 'あいて',
      icon: foe && foe.icon || '',
      frame: foe && foe.frame || null,
      deckName: foe && foe.deckName || null,
      who: foe && foe.who || null,
      ...(kind === 'cpu' ? {
        style: cardReplayStyleOf(foe && foe.style),
        styleName: cardReplayText(foe && foe.styleName, 12) || null,
        ...cardReplayFoeDeckOf(foe)
      } : {})
    },
    outcome,
    reason: reason || '',
    decks: decks.map(d => ({
      monsters: d.monsters.slice(),
      cards: d.cards.slice()
    })),
    seeds: seeds.map(n => n >>> 0),
    acts: (history || []).map(e => [e.by, e.act]),
    prints: '',
    fav: false,
    level
  };
  const one = cardReplayNormalizeOne(rec);
  if (!one) return null;
  const built = cardReplayBuild(db, one);
  if (built.stop !== null) return null;
  one.prints = built.states.slice(1).map(cardReplayPrint).join('');
  one.turn = built.states[Math.max(0, built.states.length - 2)].turn;
  return one;
};
const cardReplayFromPvp = (db, {
  match,
  at,
  myDeck,
  mySeed,
  foeDeck,
  foeSeed,
  first,
  history,
  foe,
  outcome,
  reason
}) => cardReplayMake(db, {
  kind: 'pvp',
  match,
  at,
  decks: [myDeck, foeDeck],
  seeds: [mySeed, foeSeed],
  first,
  history,
  foe,
  outcome,
  reason
});
const cardReplayFromCpu = (db, {
  id,
  at,
  myDeck,
  cpuDeck,
  seed,
  first,
  history,
  foe,
  outcome,
  reason,
  level = null
}) => cardReplayMake(db, {
  kind: 'cpu',
  match: id,
  at,
  decks: [myDeck, cpuDeck],
  seeds: [seed, 0],
  first,
  history,
  foe,
  outcome,
  reason,
  level
});
const cardReplayFromTour = (db, row, opts = {}) => {
  if (!db || !row || typeof row !== 'object') return null;
  const wrap = row.acts && !Array.isArray(row.acts) && typeof row.acts === 'object' ? row.acts : null;
  const ba = !!(wrap && wrap.order === 'ba');
  const pvpSeeds = wrap && wrap.kind === 'pvp' && Array.isArray(wrap.seeds) && wrap.seeds.length === 2 && wrap.seeds.every(n => Number.isInteger(n) && n >= 0 && n <= 0xFFFFFFFF) && (wrap.first === 0 || wrap.first === 1) ? wrap.seeds : null;
  if (wrap && wrap.kind === 'pvp' && !pvpSeeds) return null;
  const rowActs = wrap ? wrap.acts : row.acts;
  const ra = row.a && typeof row.a === 'object' ? row.a : {},
    rb = row.b && typeof row.b === 'object' ? row.b : {};
  const a = ba ? rb : ra,
    b = ba ? ra : rb;
  const decks = [cardReplayDeckOf(a.deck), cardReplayDeckOf(b.deck)];
  if (decks.includes(null)) return null;
  const seed = Number(row.seed);
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xFFFFFFFF) return null;
  if (row.first !== 0 && row.first !== 1) return null;
  const first = pvpSeeds ? wrap.first : ba ? 1 - row.first : row.first;
  const winner = row.winner === 0 || row.winner === 1 ? ba ? 1 - row.winner : row.winner : null;
  const max = typeof CARD_TOUR_MAX_STEPS === 'number' ? CARD_TOUR_MAX_STEPS : 4000;
  if (!Array.isArray(rowActs) || !rowActs.length || rowActs.length > max) return null;
  const acts = [];
  for (const x of rowActs) {
    if (!Array.isArray(x) || x[0] !== 0 && x[0] !== 1) return null;
    const act = typeof cardPvpCleanAct === 'function' ? cardPvpCleanAct(x[1]) : x[1] && typeof x[1] === 'object' ? x[1] : null;
    if (!act) return null;
    acts.push([x[0], act]);
  }
  const known = opts.known instanceof Set ? opts.known : new Set();
  const assistOf = id => typeof cardTourAssistOf === 'function' ? cardTourAssistOf(id, known) : {
    name: '助手',
    face: null
  };
  const nameOf = e => {
    if (e.is_assist) {
      const n = assistOf(e.assist_id).name;
      return n === '助手' ? n : `${n}(助手)`;
    }
    return cardReplayText(e.name, 16) || 'ブリーダー';
  };
  const iconOf = e => e.is_assist ? '' : cardReplayText(e.icon, 64);
  const live = row.live && typeof row.live === 'object' && typeof row.live.play === 'string' ? row.live : null;
  const caster = live && typeof live.who === 'string' ? assistOf(live.who) : null;
  const rules = Number.isInteger(row.rules) && row.rules > 0 ? row.rules : 0;
  const deckKind = row.kind === 'deck';
  const names = [nameOf(a), deckKind ? 'あなたのデッキ' : nameOf(b)];
  return {
    v: 1,
    id: `${deckKind ? 'deck' : 'tour'}-${String(row.id).replace(/[^0-9]/g, '').slice(0, 20)}`,
    kind: deckKind ? 'deck' : 'tour',
    at: 0,
    rules,
    first,
    names,
    foe: {
      name: names[1],
      icon: iconOf(b),
      frame: null,
      deckName: null,
      who: null
    },
    outcome: winner === 0 ? 'win' : 'lose',
    reason: '',
    decks,
    seeds: pvpSeeds ? pvpSeeds.slice() : [seed, 0],
    acts,
    prints: '',
    fav: false,
    turn: null,
    level: null,
    tour: {
      title: cardReplayText(opts.title, 40),
      stage: row.stage === 'final' ? 'final' : 'group',
      badge: deckKind ? '登録デッキ' : '大会',
      deck: deckKind,
      pvp: !!pvpSeeds,
      me: {
        name: names[0],
        icon: iconOf(a)
      },
      winner: winner === 0 || winner === 1 ? names[winner] : '',
      live: live ? {
        play: cardReplayText(live.play, 200),
        review: cardReplayText(live.review, 240)
      } : null,
      caster: caster ? {
        name: caster.name,
        face: caster.face || null
      } : null,
      rulesOld: rules > 0 && rules !== CARD_REPLAY_RULES
    }
  };
};
let _cardReplayIds = new Set();
const cardReplayNoteIds = box => {
  _cardReplayIds = new Set(box.list.map(r => r.id));
  return box;
};
const cardReplayLoad = async () => cardReplayNoteIds(cardReplayNormalize(await storeGet(CARD_REPLAY_KEY, null)));
const CARD_REPLAY_PROBE_KEY = '__mh_card_replay_probe__';
const CARD_REPLAY_ROOM = 131072;
const cardReplayWrite = async box => {
  if (typeof isStorageWriteBlocked === 'function' && isStorageWriteBlocked()) return true;
  if (typeof hasWinStorage === 'function' && hasWinStorage()) return storeSet(CARD_REPLAY_KEY, box);
  try {
    window.localStorage.setItem(CARD_REPLAY_KEY, JSON.stringify(box));
    return true;
  } catch (_) {
    return false;
  }
};
const cardReplayRoomLeft = () => {
  if (typeof hasWinStorage === 'function' && hasWinStorage()) return true;
  try {
    window.localStorage.setItem(CARD_REPLAY_PROBE_KEY, 'x'.repeat(CARD_REPLAY_ROOM));
    return true;
  } catch (_) {
    return false;
  } finally {
    try {
      window.localStorage.removeItem(CARD_REPLAY_PROBE_KEY);
    } catch (_) {}
  }
};
const cardReplayStore = async (box, keepId = null) => {
  const b = {
    v: 1,
    list: box.list.slice()
  };
  for (let n = 0; n <= CARD_REPLAY_MAX + 1; n++) {
    const ok = await cardReplayWrite(b);
    if (ok && cardReplayRoomLeft()) return b;
    let drop = -1;
    for (let i = b.list.length - 1; i >= 0; i--) {
      if (!b.list[i].fav && b.list[i].id !== keepId) {
        drop = i;
        break;
      }
    }
    if (drop < 0) {
      const rest = keepId ? b.list.filter(r => r.id !== keepId) : b.list;
      if (rest.length === b.list.length) return ok ? b : null;
      const back = {
        v: 1,
        list: rest
      };
      return (await cardReplayWrite(back)) ? back : null;
    }
    b.list.splice(drop, 1);
  }
  return null;
};
const cardReplayReadLost = raw => {
  if (raw && typeof raw === 'object' && Array.isArray(raw.list)) return false;
  try {
    return typeof window !== 'undefined' && !!window.localStorage && window.localStorage.getItem(CARD_REPLAY_KEY) !== null;
  } catch (_) {
    return false;
  }
};
const cardReplaySave = async rec => {
  if (!rec) return false;
  try {
    const raw = await storeGet(CARD_REPLAY_KEY, null);
    if (cardReplayReadLost(raw)) return false;
    const box = cardReplayAdd(raw, rec);
    if (!box.list.some(r => r.id === rec.id)) return false;
    const done = await cardReplayStore(box, rec.id);
    if (!done) return false;
    cardReplayNoteIds(done);
    return done.list.some(r => r.id === rec.id);
  } catch (_) {
    return false;
  }
};
const cardReplayFav = async (id, on) => {
  try {
    const {
      box,
      ok
    } = cardReplaySetFav(await storeGet(CARD_REPLAY_KEY, null), id, on);
    if (!ok) return false;
    const done = await cardReplayStore(box);
    if (done) cardReplayNoteIds(done);
    return !!done;
  } catch (_) {
    return false;
  }
};
const cardReplayHas = id => typeof id === 'string' && _cardReplayIds.has(id);
const cardReplayGet = async id => {
  try {
    return (await cardReplayLoad()).list.find(r => r.id === id) || null;
  } catch (_) {
    return null;
  }
};
if (typeof window !== 'undefined') {
  try {
    void cardReplayLoad().catch(() => {});
  } catch (_) {}
}
const cardReplayGameOf = (db, rec) => {
  if (!rec) return null;
  const built = cardReplayBuild(db, rec);
  if (!built.states.length) return null;
  return {
    key: `replay-${rec.id}-${Date.now()}`,
    st: built.states[0],
    who: rec.kind === 'cpu' && rec.foe.who ? rec.foe.who : 'pvp',
    level: rec.level,
    replay: {
      id: rec.id,
      kind: rec.kind,
      states: built.states,
      stop: built.stop,
      total: rec.acts.length,
      turns: cardReplayTurnStarts(built.states),
      by: rec.acts.map(a => a[0]),
      types: rec.acts.map(a => a[1].type),
      foe: {
        name: rec.foe.name,
        icon: rec.foe.icon || '🙂',
        frame: rec.foe.frame,
        deckName: rec.foe.deckName
      },
      tour: rec.kind === 'tour' && rec.tour ? rec.tour : null
    }
  };
};
const CARD_REPLAY_SPEEDS = Object.freeze([{
  id: 1,
  label: '×1',
  ms: 1400
}, {
  id: 2,
  label: '×2',
  ms: 650
}]);
const CardReplayBar = ({
  replay,
  at,
  onSeek,
  tight
}) => {
  const [auto, setAuto] = useState(false);
  const [speed, setSpeed] = useState(1);
  const last = replay.states.length - 1;
  const turns = replay.turns;
  const turnIdx = (() => {
    let k = 0;
    turns.forEach((t, j) => {
      if (t <= at) k = j;
    });
    return k;
  })();
  useEffect(() => {
    if (!auto) return undefined;
    if (at >= last) {
      setAuto(false);
      return undefined;
    }
    const sp = CARD_REPLAY_SPEEDS.find(x => x.id === speed) || CARD_REPLAY_SPEEDS[0];
    const t = setTimeout(() => onSeek(at + 1), sp.ms);
    return () => clearTimeout(t);
  }, [auto, at, speed]);
  const st = replay.states[at];
  const prev = at > 0 ? replay.states[at - 1] : null;
  const by = at > 0 && replay.by ? replay.by[at - 1] : null;
  const byName = by === 0 ? replay.tour ? replay.tour.me.name : 'あなた' : by === 1 ? replay.foe.name : '';
  const label = at === 0 ? 'はじまり' : `${at}手目・${prev && prev.turn >= 1 ? `ターン${prev.turn}` : 'はじまり'}・${byName}`;
  const caption = cardReplayCaption(replay.states, at) || (at > 0 && replay.types ? cardReplayActText(replay.types[at - 1], byName) : '');
  const btn = `mh-button mh-button-secondary ${tight ? 'min-h-[34px]' : 'min-h-[40px]'} flex-1 rounded-lg border border-white/20 bg-slate-800 px-1 text-[12px] font-black text-white disabled:opacity-40`;
  const go = n => {
    Audio_.fgSe.tap();
    onSeek(Math.max(0, Math.min(last, n)));
  };
  return React.createElement("div", {
    "data-card-replay-bar": true,
    className: "pointer-events-auto w-full rounded-xl border border-sky-300/40 bg-slate-950/90 px-2 py-1.5 shadow-lg"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2 text-[11px] font-bold text-sky-100"
  }, React.createElement("span", {
    "data-card-replay-turn": true,
    "data-card-replay-by": by === null ? undefined : by
  }, label), React.createElement("span", {
    "data-card-replay-step": true,
    className: "text-slate-300"
  }, at, "/", replay.total, "手")), React.createElement("div", {
    "data-card-replay-caption": true,
    className: `mt-0.5 min-h-[16px] ${tight ? 'line-clamp-1' : ''} break-words text-[11px] font-bold leading-snug text-white`
  }, caption || ' '), replay.stop !== null && at >= last && React.createElement("div", {
    "data-card-replay-stop": true,
    className: "mt-0.5 text-[11px] font-black text-amber-300"
  }, "ルールが変わる前の試合なので、ここまでしか見られません"), React.createElement("div", {
    className: "mt-1 flex gap-1"
  }, React.createElement("button", {
    type: "button",
    "data-card-replay-first": true,
    className: btn,
    disabled: at <= 0,
    onClick: () => {
      setAuto(false);
      go(0);
    }
  }, "⏮"), React.createElement("button", {
    type: "button",
    "data-card-replay-prev-turn": true,
    className: btn,
    disabled: at <= 0,
    onClick: () => {
      setAuto(false);
      go(turns[at > turns[turnIdx] ? turnIdx : Math.max(0, turnIdx - 1)]);
    }
  }, "◀ターン"), React.createElement("button", {
    type: "button",
    "data-card-replay-prev": true,
    className: btn,
    disabled: at <= 0,
    onClick: () => {
      setAuto(false);
      go(at - 1);
    }
  }, "◀"), React.createElement("button", {
    type: "button",
    "data-card-replay-auto": true,
    className: `${btn} ${auto ? '!bg-sky-600' : ''}`,
    disabled: at >= last && !auto,
    onClick: () => {
      Audio_.fgSe.tap();
      setAuto(v => !v);
    }
  }, auto ? '⏸' : '▶▶'), React.createElement("button", {
    type: "button",
    "data-card-replay-next": true,
    className: btn,
    disabled: at >= last,
    onClick: () => {
      setAuto(false);
      go(at + 1);
    }
  }, "▶"), React.createElement("button", {
    type: "button",
    "data-card-replay-next-turn": true,
    className: btn,
    disabled: at >= last,
    onClick: () => {
      setAuto(false);
      go(turnIdx + 1 < turns.length ? turns[turnIdx + 1] : last);
    }
  }, "ターン▶"), React.createElement("button", {
    type: "button",
    "data-card-replay-speed": true,
    className: btn,
    onClick: () => {
      Audio_.fgSe.tap();
      setSpeed(v => v === 1 ? 2 : 1);
    }
  }, (CARD_REPLAY_SPEEDS.find(x => x.id === speed) || CARD_REPLAY_SPEEDS[0]).label)));
};
const CardTourLive = ({
  tour,
  at,
  last,
  tight
}) => {
  if (!tour) return null;
  const head = tour.deck ? `🃏 ${tour.title || '戦われた試合'}` : `🏟️ ${tour.title || (tour.stage === 'final' ? '大会 頂上決戦' : '大会')}`;
  const end = at >= last;
  const clamp = tight ? 'line-clamp-2' : '';
  const face = tour.caster && tour.caster.face ? React.createElement("img", {
    src: tour.caster.face,
    alt: "",
    "aria-hidden": "true",
    className: "h-7 w-7 shrink-0 rounded-full border border-amber-300/80 bg-slate-900 object-cover object-top"
  }) : React.createElement("span", {
    "aria-hidden": "true",
    className: "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-300/80 bg-slate-800 text-[13px]"
  }, "🎤");
  const who = tour.caster ? tour.caster.name : '実況';
  return React.createElement("div", {
    "data-card-tour-live": at === 0 ? 'start' : end ? 'end' : 'mid',
    className: "pointer-events-auto mb-1 w-full rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-950/95 via-slate-950/95 to-amber-950/95 px-2 py-1 shadow-lg"
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-2 text-[11px] font-black text-amber-200"
  }, React.createElement("span", {
    "data-card-tour-live-title": true,
    className: "min-w-0 truncate"
  }, head), end && tour.winner && React.createElement("span", {
    "data-card-tour-live-winner": true,
    className: "shrink-0 text-orange-300"
  }, `WIN ${tour.winner}`)), at === 0 && tour.deck && React.createElement("div", {
    "data-card-tour-live-deck": true,
    className: "mt-0.5 text-[11px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`上があなたの登録デッキ、下が${tour.me.name}さんです`)), at === 0 && tour.rulesOld && React.createElement("div", {
    "data-card-tour-live-old": true,
    className: "mt-0.5 text-[11px] font-black text-amber-300",
    style: JA_WRAP_STYLE
  }, jaWrap('ルールが変わる前の試合です。途中までしか見られないことがあります')), (at === 0 || end) && tour.live && React.createElement("div", {
    className: "mt-0.5 flex items-start gap-1.5"
  }, face, React.createElement("p", {
    "data-card-tour-live-text": end ? 'review' : 'play',
    className: `min-w-0 flex-1 ${clamp} text-[11px] font-bold leading-snug text-white`,
    style: JA_WRAP_STYLE
  }, React.createElement("b", {
    className: "text-amber-200"
  }, end ? `解説(${who}) ` : `実況(${who}) `), jaWrap(end ? tour.live.review || tour.live.play : tour.live.play))));
};
const CARD_REPLAY_OUTCOME = Object.freeze({
  win: '勝ち',
  lose: '負け',
  surrender: '投了',
  foeSurrender: '勝ち',
  timeout: '負け',
  foeTimeout: '勝ち',
  foeLeft: '勝ち',
  left: '負け',
  draw: '引き分け'
});
const cardReplayWhen = at => {
  if (!Number.isFinite(at) || at <= 0) return '';
  const d = new Date(at + 9 * 3600 * 1000);
  const p2 = n => String(n).padStart(2, '0');
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
};
const CardReplayList = ({
  onOpen,
  onBack
}) => {
  const [box, setBox] = useState(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    let live = true;
    void cardReplayLoad().then(b => {
      if (live) setBox(b);
    }).catch(() => {
      if (live) setBox({
        v: 1,
        list: []
      });
    });
    return () => {
      live = false;
    };
  }, []);
  const favs = box ? box.list.filter(r => r.fav).length : 0;
  const toggleFav = async r => {
    Audio_.fgSe.tap();
    if (!r.fav && favs >= CARD_REPLAY_FAV_MAX) {
      setNote(`★は${CARD_REPLAY_FAV_MAX}試合までです。ほかの★を外してから付けてください`);
      return;
    }
    const ok = await cardReplayFav(r.id, !r.fav);
    if (!ok) {
      setNote('★を保存できませんでした');
      return;
    }
    setNote('');
    setBox(await cardReplayLoad());
  };
  const assistants = typeof ASSISTANTS !== 'undefined' ? ASSISTANTS : [];
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-replay-list": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "過去の対戦",
    accent: "text-sky-200",
    onBack: onBack,
    note: "押すと、初めから見返せます"
  }), React.createElement("div", {
    "data-card-replay-side": true,
    className: `${SCREEN_PANEL_CLASS} mb-2 shrink-0`
  }, React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5 text-center"
  }, React.createElement("div", {
    className: "rounded-xl bg-black/30 py-1"
  }, React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, "残っている試合"), React.createElement("b", {
    "data-card-replay-count": true,
    className: "text-[14px] font-black text-sky-100"
  }, box ? box.list.length : '-', React.createElement("small", {
    className: "text-[10px] text-slate-400"
  }, "/", CARD_REPLAY_MAX))), React.createElement("div", {
    className: "rounded-xl bg-black/30 py-1"
  }, React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, "★"), React.createElement("b", {
    "data-card-replay-favs": true,
    className: "text-[14px] font-black text-amber-200"
  }, favs, React.createElement("small", {
    className: "text-[10px] text-slate-400"
  }, "/", CARD_REPLAY_FAV_MAX)))), React.createElement("p", {
    className: "mt-1 text-[10px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(`新しい${CARD_REPLAY_MAX}試合まで残ります。★を付けた試合は消えません`))), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-1.5 pb-4`
  }, note && React.createElement("p", {
    "data-card-replay-note": true,
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 px-2 py-1.5 text-[12px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, note), !box && React.createElement("div", {
    className: "py-6 text-center text-[13px] font-bold text-slate-400"
  }, "読み込み中…"), box && !box.list.length && React.createElement("div", {
    "data-card-replay-empty": true,
    className: "py-6 text-center text-[13px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('まだありません。フリー対戦かマルチ対戦を遊ぶと、ここに残ります')), box && box.list.map(r => {
    const a = r.kind === 'cpu' && r.foe.who ? assistants.find(x => x.id === r.foe.who) : null;
    const res = CARD_REPLAY_OUTCOME[r.outcome] || '';
    const win = res === '勝ち';
    return React.createElement("div", {
      key: r.id,
      "data-card-replay-row": r.id,
      className: "flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 px-2 py-1.5"
    }, React.createElement("button", {
      type: "button",
      "data-card-replay-open": r.id,
      onClick: () => {
        Audio_.fgSe.tap();
        onOpen(r.id);
      },
      className: "flex min-w-0 flex-1 items-center gap-2 text-left"
    }, React.createElement("span", {
      className: "block h-[38px] w-[38px] shrink-0 overflow-hidden rounded-xl bg-black/40"
    }, a ? React.createElement("img", {
      src: assistantFaceImage(a, 'normal'),
      alt: "",
      className: "h-full w-full object-cover object-top"
    }) : typeof CardPvpAvatar === 'function' ? React.createElement(CardPvpAvatar, {
      icon: r.foe.icon || '🙂',
      frame: r.foe.frame,
      className: "h-full w-full"
    }) : React.createElement("span", {
      className: "text-[20px]"
    }, "🙂")), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("span", {
      className: "flex items-center gap-1.5"
    }, React.createElement("b", {
      className: "truncate text-[13px] font-black text-white"
    }, r.foe.name), React.createElement("small", {
      className: `shrink-0 rounded-md px-1 text-[10px] font-black ${r.kind === 'pvp' ? 'bg-sky-500/25 text-sky-100' : 'bg-amber-500/20 text-amber-100'}`
    }, r.kind === 'pvp' ? 'マルチ' : 'フリー対戦')), React.createElement("span", {
      className: "block text-[11px] font-bold text-slate-400"
    }, cardReplayWhen(r.at), r.turn !== null ? `・ターン${r.turn}まで` : `・${r.acts.length}手`)), React.createElement("span", {
      "data-card-replay-result": r.outcome || '',
      className: `shrink-0 text-[13px] font-black ${win ? 'text-amber-200' : 'text-slate-300'}`
    }, res)), React.createElement("button", {
      type: "button",
      "data-card-replay-fav": r.id,
      "aria-pressed": r.fav,
      "aria-label": r.fav ? '★を外す' : '★を付ける',
      onClick: () => {
        void toggleFav(r);
      },
      className: `min-h-[40px] min-w-[40px] shrink-0 rounded-lg text-[20px] ${r.fav ? 'text-amber-300' : 'text-slate-600'}`
    }, "★"));
  })));
};
const CARD_WATCH_TOPIC = 'realtime:mhc-watch-';
const CARD_WATCH_LIVE_TOPIC = 'realtime:mhc-live';
const CARD_WATCH_MAX = 30;
const CARD_WATCH_EYE_MS = 4000;
const CARD_WATCH_EYE_FRESH_MS = 12000;
const CARD_WATCH_LIVE_MS = 10000;
const CARD_WATCH_LIVE_FRESH_MS = 25000;
const CARD_WATCH_LOG_MAX = 1500;
const CARD_WATCH_LOG_CHUNK = 150;
const CARD_WATCH_QUIET_MS = 20000;
const cardWatchNewGame = (db, meta) => cardCreateGame(db, {
  decks: meta.p.map(x => ({
    monsters: x.mons,
    cards: Array.from({
      length: x.count || CARD_BATTLE_DECK_SIZE
    }, () => CARD_PVP_HIDDEN)
  })),
  names: meta.p.map((x, i) => x.name || (i === 0 ? 'ホスト' : 'あいて')),
  seed: 1,
  first: meta.first
});
const cardWatchSideEntry = (e, side) => side === 1 ? {
  ...e,
  by: 1 - e.by,
  act: cardPvpFlip(e.act),
  d: Array.isArray(e.d) ? [e.d[1], e.d[0]] : e.d
} : e;
const cardWatchSideMeta = (meta, side) => side === 1 ? {
  ...meta,
  p: [meta.p[1], meta.p[0]],
  first: 1 - meta.first
} : meta;
const cardWatchSideWinner = (w, side) => w === 0 || w === 1 ? side === 1 ? 1 - w : w : null;
const CARD_WATCH_END_HOW = Object.freeze({
  '投了': 'surrender',
  '相手の投了': 'surrender',
  '時間切れ': 'timeout',
  '相手の時間切れ': 'timeout',
  '相手が抜けた': 'left',
  '通信が切れた': 'left',
  '抜けた': 'left'
});
const cardWatchEndText = (end, side, nameOf, turn = 0) => {
  const winner = end ? cardWatchSideWinner(end.winner, side) : null;
  const how = end && CARD_WATCH_END_HOW[end.reason] || '';
  if (winner === null) return {
    winner,
    how,
    head: '対戦が終わりました',
    sub: ''
  };
  const loser = nameOf(1 - winner);
  const when = Number.isInteger(turn) && turn > 0 ? `ターン${turn}で ` : '';
  const sub = how === 'surrender' ? `${when}${loser}さんが投了しました` : how === 'timeout' ? `${when}${loser}さんの時間切れ(${CARD_PVP_TIMEOUT_LOSE}回)` : how === 'left' ? `${when}${loser}さんが対戦から抜けました` : '決着がつきました';
  return {
    winner,
    how,
    head: `${nameOf(winner)}さんの勝ち！`,
    sub
  };
};
const cardWatchPatchOne = (db, pl, list) => {
  if (!Array.isArray(list) || list.length !== pl.discard.length) return false;
  if (list.some(no => no !== CARD_PVP_HIDDEN && !cardOf(db, no))) return false;
  pl.discard = pl.discard.map((no, i) => list[i] !== CARD_PVP_HIDDEN ? list[i] : no);
  return true;
};
const cardWatchPatchDiscards = (db, st, d) => {
  if (!st || !Array.isArray(d)) return st;
  const s = cardClone(st);
  [0, 1].forEach(p => cardWatchPatchOne(db, s.players[p], d[p]));
  return s;
};
const cardWatchApply = (db, st, e) => {
  if (!st || !e || !e.act || e.by !== 0 && e.by !== 1 || st.winner !== null || cardPvpDecider(st) !== e.by) return null;
  const s = cardClone(st);
  const pl = s.players[e.by];
  if (!(s.pendingChoice && s.pendingChoice.src === 'oppHand')) pl.hand = pl.hand.map(() => CARD_PVP_HIDDEN);
  if (Array.isArray(e.d)) [0, 1].forEach(p => {
    const list = e.d[p];
    if (Array.isArray(list)) s.players[p].discard.forEach((no, i) => {
      if (no === CARD_PVP_HIDDEN && cardOf(db, list[i])) s.players[p].discard[i] = list[i];
    });
  });
  const reveal = e.reveal && typeof e.reveal === 'object' ? e.reveal : {};
  for (const [k, no] of Object.entries(reveal)) {
    const i = Number(k);
    if (!Number.isInteger(i) || i < 0 || i >= pl.hand.length || pl.hand[i] !== CARD_PVP_HIDDEN || !cardOf(db, no)) return null;
    pl.hand[i] = no;
  }
  const next = cardApplyAction(db, s, e.act);
  if (!next) return null;
  if (Array.isArray(e.d)) {
    if (Array.isArray(e.d[e.by]) && !e.d[e.by].includes(CARD_PVP_HIDDEN) && e.d[e.by].length !== next.players[e.by].discard.length) return null;
    [0, 1].forEach(p => cardWatchPatchOne(db, next.players[p], e.d[p]));
  }
  const ch = next.pendingChoice;
  if (ch && ch.p === e.by && ch.src === 'discard' && !st.pendingChoice) {
    const ce = cardEff(cardOf(db, ch.card), 'choose');
    const used = Array.isArray(e.act.hand) ? e.act.hand.length : 0;
    if (ce) ch.cands = cardChoiceCands(db, next, e.by, e.act.mon !== undefined ? e.act.mon : -1, ce, next.players[e.by].discard.length - used);
  }
  next.players.forEach(x => {
    x.deck = x.deck.map(() => CARD_PVP_HIDDEN);
  });
  return next;
};
const cardWatchCleanEntry = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const by = cardPvpInt(raw.by, 1);
  const act = cardPvpCleanAct(raw.act);
  if (by === null || !act) return null;
  const reveal = {};
  if (raw.reveal && typeof raw.reveal === 'object') for (const [k, v] of Object.entries(raw.reveal).slice(0, 20)) {
    const i = Number(k);
    if (Number.isInteger(i) && i >= 0 && i < 20 && cardPvpCardId(v)) reveal[i] = v;
  }
  return {
    by,
    act,
    reveal,
    d: cardWatchCleanDiscards(raw.d)
  };
};
const cardWatchCleanDiscards = raw => {
  if (!Array.isArray(raw) || raw.length !== 2) return null;
  const one = list => Array.isArray(list) ? list.slice(0, 60).map(v => v === CARD_PVP_HIDDEN ? CARD_PVP_HIDDEN : cardPvpCardId(v)) : null;
  const out = raw.map(one);
  return out.some(l => !l || l.includes(null)) ? null : out;
};
const cardWatchCleanPerson = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const mons = cardPvpCleanCards(raw.mons, 3);
  return {
    name: rhythmMultiText(raw.name, CARD_PVP_NAME_MAX) || 'ブリーダー',
    icon: rhythmMultiText(raw.icon, CARD_PVP_ICON_MAX),
    fr: typeof raw.fr === 'string' ? raw.fr.slice(0, 40) : null,
    bid: typeof raw.bid === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.bid) ? raw.bid : null,
    dn: typeof raw.dn === 'string' ? rhythmMultiText(raw.dn, 30) || null : null,
    mons: mons && mons.length === 3 && !mons.includes(null) ? mons : null,
    count: cardPvpInt(raw.count, 60)
  };
};
const cardWatchCleanMeta = raw => {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.p) || raw.p.length !== 2) return null;
  const p = raw.p.map(cardWatchCleanPerson);
  const first = cardPvpInt(raw.first, 1);
  if (p.some(x => !x || !x.mons) || first === null) return null;
  return {
    p,
    first,
    mode: raw.mode === 'free' ? 'free' : 'private'
  };
};
const cardWatchCleanMessage = raw => {
  if (!raw || typeof raw !== 'object' || typeof raw.t !== 'string' || typeof raw.from !== 'string') return null;
  const from = raw.from.slice(0, 40);
  const match = typeof raw.match === 'string' ? raw.match.slice(0, 40) : '';
  if (raw.t === 'w-eye') return {
    t: 'w-eye',
    from,
    match,
    need: cardPvpInt(raw.need, CARD_WATCH_LOG_MAX)
  };
  if (raw.t === 'w-say') {
    const x = cardChatClean(raw.x);
    return x ? {
      t: 'w-say',
      from,
      match,
      x,
      n: rhythmMultiText(raw.n, CARD_PVP_NAME_MAX) || 'ブリーダー',
      p: raw.p === 0 || raw.p === 1 ? raw.p : null,
      sp: raw.sp === true
    } : null;
  }
  if (raw.t === 'w-act') {
    const n = cardPvpInt(raw.n, CARD_WATCH_LOG_MAX);
    const e = cardWatchCleanEntry(raw.e);
    return n && e ? {
      t: 'w-act',
      from,
      match,
      n,
      e
    } : null;
  }
  if (raw.t === 'w-log') {
    const start = cardPvpInt(raw.start, CARD_WATCH_LOG_MAX);
    if (start === null || !Array.isArray(raw.list)) return null;
    const list = raw.list.slice(0, CARD_WATCH_LOG_CHUNK).map(cardWatchCleanEntry);
    return list.includes(null) ? null : {
      t: 'w-log',
      from,
      match,
      start,
      list
    };
  }
  if (raw.t === 'w-hb') {
    const end = raw.end && typeof raw.end === 'object' ? {
      winner: cardPvpInt(raw.end.winner, 1),
      reason: rhythmMultiText(raw.end.reason, 20)
    } : null;
    return {
      t: 'w-hb',
      from,
      match,
      n: cardPvpInt(raw.n, CARD_WATCH_LOG_MAX) || 0,
      eyes: cardPvpInt(raw.eyes, 999) || 0,
      meta: cardWatchCleanMeta(raw.meta),
      d: cardWatchCleanDiscards(raw.d),
      end
    };
  }
  if (raw.t === 'live') {
    const p = Array.isArray(raw.p) && raw.p.length === 2 ? raw.p.map(cardWatchCleanPerson) : null;
    if (!match || !p || p.includes(null)) return null;
    return {
      t: 'live',
      from,
      match,
      p,
      at: Number.isFinite(raw.at) ? raw.at : 0,
      turn: cardPvpInt(raw.turn, 999) || 0,
      eyes: cardPvpInt(raw.eyes, 999) || 0,
      mode: raw.mode === 'free' ? 'free' : 'private'
    };
  }
  return null;
};
const cardWatchLiveList = (seen, now, friends = new Set()) => Object.values(seen || {}).filter(x => x && now - x.seen <= CARD_WATCH_LIVE_FRESH_MS).map(x => ({
  ...x,
  friend: x.p.findIndex(y => y.bid && friends.has(y.bid))
})).sort((a, b) => (b.friend >= 0) - (a.friend >= 0) || b.eyes - a.eyes || b.at - a.at);
const CARD_WATCH_HOST = (() => {
  let h = null;
  const send = (sock, alive, payload) => {
    if (sock && alive()) sock.send({
      ...payload,
      from: h.id,
      match: h.match
    });
  };
  const sendWatch = payload => {
    if (h) send(h.ws, () => h.wsAlive, payload);
  };
  const sendLive = payload => {
    if (h) send(h.live, () => h.liveAlive, payload);
  };
  const eyes = () => {
    if (!h) return 0;
    const now = Date.now();
    let n = 0;
    h.eyes.forEach((at, id) => {
      if (now - at > CARD_WATCH_EYE_FRESH_MS) h.eyes.delete(id);else n++;
    });
    return n;
  };
  const hbMsg = () => ({
    t: 'w-hb',
    n: h.log.length,
    eyes: eyes(),
    meta: h.meta,
    d: h.d,
    end: h.end
  });
  const reply = () => {
    if (!h || h.need === null) return;
    const start = h.need;
    h.need = null;
    h.replyAt = Date.now();
    sendWatch({
      t: 'w-log',
      start,
      list: h.log.slice(start, start + CARD_WATCH_LOG_CHUNK)
    });
  };
  const onWatch = raw => {
    const msg = cardWatchCleanMessage(raw);
    if (!h || !msg || msg.match !== h.match || msg.from === h.id) return;
    if (msg.t === 'w-say') {
      if (msg.p === null && !h.end) CARD_PVP.watchSay(msg.from, msg.n, msg.x, msg.sp);
      return;
    }
    if (msg.t !== 'w-eye') return;
    if (h.eyes.has(msg.from) || eyes() < CARD_WATCH_MAX) h.eyes.set(msg.from, Date.now());else return;
    if (msg.need !== null && msg.need < h.log.length) {
      h.need = h.need === null ? msg.need : Math.min(h.need, msg.need);
      if (Date.now() - h.replyAt >= 1000) reply();else if (!h.replyTimer) h.replyTimer = setTimeout(() => {
        if (h) {
          h.replyTimer = null;
          reply();
        }
      }, 1000);
    }
  };
  const openWs = (topic, onMsg, key) => {
    const me = rhythmMultiOpenSocket({
      topic,
      onOpen: () => {
        if (h && h[key] === me) {
          h[`${key}Alive`] = true;
          if (key === 'ws') sendWatch(hbMsg());
        }
      },
      onMessage: raw => {
        if (h && h[key] === me && onMsg) onMsg(raw);
      },
      onClose: () => {
        if (!h || h[key] !== me) return;
        h[`${key}Alive`] = false;
        h[`${key}Retry`] = setTimeout(() => {
          if (h && h[key] === me) h[key] = openWs(topic, onMsg, key);
        }, CARD_PVP_RECONNECT_MS);
      }
    });
    return me;
  };
  const closeAll = () => {
    if (!h) return;
    ['ws', 'live'].forEach(k => {
      if (h[`${k}Retry`]) clearTimeout(h[`${k}Retry`]);
      const x = h[k];
      h[k] = null;
      if (x) {
        try {
          x.close();
        } catch (_) {}
      }
    });
    if (h.replyTimer) clearTimeout(h.replyTimer);
  };
  return {
    start: (meta, match) => {
      if (h) closeAll();
      if (typeof rhythmMultiOpenSocket !== 'function' || !meta || !match) {
        h = null;
        return;
      }
      h = {
        id: rhythmMultiMakeId('w'),
        match,
        meta,
        log: [],
        d: [[], []],
        end: null,
        eyes: new Map(),
        need: null,
        replyAt: 0,
        replyTimer: null,
        liveAt: 0,
        ws: null,
        live: null,
        wsAlive: false,
        liveAlive: false
      };
      h.ws = openWs(`${CARD_WATCH_TOPIC}${match}`, onWatch, 'ws');
      h.live = openWs(CARD_WATCH_LIVE_TOPIC, null, 'live');
    },
    push: e => {
      if (!h || h.end || h.log.length >= CARD_WATCH_LOG_MAX) return;
      if (Number.isInteger(e.turn)) h.turn = e.turn;
      const entry = {
        by: e.by,
        act: e.act,
        reveal: e.reveal || {},
        d: e.d || h.d
      };
      if (Array.isArray(e.d)) h.d = e.d.map(l => l.slice());
      h.log.push(entry);
      sendWatch({
        t: 'w-act',
        n: h.log.length,
        e: entry
      });
    },
    say: ({
      p,
      x,
      sp
    }) => {
      if (h && !h.end && x) sendWatch({
        t: 'w-say',
        p: p === 1 ? 1 : 0,
        x: String(x).slice(0, 60),
        sp: !!sp
      });
    },
    discard: (p, list) => {
      if (h && Array.isArray(list)) {
        h.d = h.d.map((l, i) => i === p ? list.slice() : l);
      }
    },
    tick: () => {
      if (!h) return;
      sendWatch(hbMsg());
      if (!h.end && Date.now() - h.liveAt >= CARD_WATCH_LIVE_MS) {
        h.liveAt = Date.now();
        sendLive({
          t: 'live',
          p: h.meta.p.map(({
            name,
            icon,
            fr,
            bid
          }) => ({
            name,
            icon,
            fr,
            bid
          })),
          at: Date.now(),
          turn: h.turn || 0,
          eyes: eyes(),
          mode: h.meta.mode
        });
      }
    },
    end: (winner, reason) => {
      if (h && !h.end) {
        h.end = {
          winner: winner === 0 || winner === 1 ? winner : null,
          reason: String(reason || '').slice(0, 20)
        };
        sendWatch(hbMsg());
      }
    },
    stop: () => {
      if (h && h.log.length) {
        if (!h.end) h.end = {
          winner: 1,
          reason: '抜けた'
        };
        sendWatch(hbMsg());
      }
      closeAll();
      h = null;
    },
    eyes
  };
})();
const CARD_WATCH = (() => {
  const listeners = new Set();
  let s = null;
  let socket = null;
  let alive = false;
  let tick = null;
  let retry = null;
  const blank = () => ({
    phase: 'idle',
    match: '',
    side: 0,
    id: '',
    meta: null,
    st: null,
    n: 0,
    buf: {},
    hostN: 0,
    eyes: 0,
    end: null,
    d: null,
    last: null,
    hits: null,
    lastAt: 0,
    needAt: 0,
    error: '',
    seenAt: 0,
    counted: false
  });
  const emit = () => listeners.forEach(fn => {
    try {
      fn(s);
    } catch (_) {}
  });
  const set = patch => {
    s = {
      ...s,
      ...patch
    };
    emit();
  };
  let boardH = null;
  let boardEnd = null;
  const toBoard = () => {
    if (!boardH || !s) return;
    boardH.onEyes(s.eyes);
    if (s.end && s.st && s.n >= s.hostN && boardEnd !== s.end) {
      boardEnd = s.end;
      boardH.onEnd(s.end, s.st.turn);
    }
  };
  const send = payload => {
    if (socket && alive) socket.send({
      ...payload,
      from: s.id,
      match: s.match
    });
  };
  const stop = () => {
    if (tick) clearInterval(tick);
    tick = null;
    if (retry) clearTimeout(retry);
    retry = null;
    alive = false;
    if (socket) {
      try {
        socket.close();
      } catch (_) {}
    }
    socket = null;
  };
  const drain = () => {
    if (!s.st) return;
    let {
      st,
      n,
      buf
    } = s;
    let last = s.last;
    let hits = s.hits;
    buf = {
      ...buf
    };
    while (buf[n + 1]) {
      const e = cardWatchSideEntry(buf[n + 1], s.side);
      delete buf[n + 1];
      const next = cardWatchApply(CARD_BATTLE_DATA, st, e);
      if (!next) {
        set({
          buf,
          st,
          n,
          phase: 'broken',
          error: 'この試合は、ここから先を見られませんでした'
        });
        return;
      }
      st = next;
      n += 1;
      if (boardH) boardH.onState(next, !!buf[n + 1] || n < s.hostN - 1);
      const used = (next.events || []).filter(x => x.t === 'use' || x.t === 'guard').map(x => ({
        p: x.p,
        cards: x.t === 'use' ? x.cards : [x.card]
      })).filter(x => x.cards.every(no => cardOf(CARD_BATTLE_DATA, no)));
      if (used.length) last = {
        key: `${n}`,
        p: used[used.length - 1].p,
        cards: used[used.length - 1].cards
      };
      const hitNow = (next.events || []).filter(x => x.t === 'hit').map((x, i) => ({
        ...x,
        key: `${n}-${i}`
      }));
      if (hitNow.length) hits = hitNow;
    }
    if (s.d) {
      const pd = cardWatchPatchDiscards(CARD_BATTLE_DATA, st, s.side === 1 ? [s.d[1], s.d[0]] : s.d);
      if (boardH && pd !== st) boardH.onPatch(pd);
      st = pd;
    }
    s = {
      ...s,
      st,
      n,
      buf,
      last,
      hits,
      lastAt: last !== s.last ? Date.now() : s.lastAt
    };
    if (s.end && n >= s.hostN && s.phase === 'watching') s = {
      ...s,
      phase: 'over'
    };
    toBoard();
    emit();
  };
  const onMessage = raw => {
    const msg = cardWatchCleanMessage(raw);
    if (!s || !msg || msg.match !== s.match || msg.from === s.id || msg.t === 'w-eye' || msg.t === 'live') return;
    if (msg.t === 'w-say') {
      const player = (msg.p === 0 || msg.p === 1) && !!s.hostId && msg.from === s.hostId;
      const meta = s.meta;
      CARD_CHAT.add({
        key: player ? `p${msg.p}` : `v:${msg.from}`,
        name: player && meta && meta.p[msg.p] ? meta.p[msg.p].name : msg.n,
        text: msg.x,
        stamp: msg.sp,
        kind: player ? 'player' : 'watch'
      });
      return;
    }
    s = {
      ...s,
      seenAt: Date.now()
    };
    if (msg.t === 'w-hb') {
      if (!s.counted && s.phase === 'connecting' && msg.eyes >= CARD_WATCH_MAX) {
        stop();
        set({
          phase: 'full'
        });
        return;
      }
      const meta = s.meta || msg.meta;
      const patch = {
        hostN: msg.n,
        eyes: msg.eyes,
        end: msg.end,
        d: msg.d || s.d,
        meta,
        counted: true,
        hostId: msg.from
      };
      if (!s.st && meta) {
        patch.st = cardWatchNewGame(CARD_BATTLE_DATA, cardWatchSideMeta(meta, s.side));
        patch.phase = 'watching';
      }
      s = {
        ...s,
        ...patch
      };
      if (s.n < s.hostN && !s.buf[s.n + 1] && Date.now() - s.needAt > 2500) {
        s = {
          ...s,
          needAt: Date.now()
        };
        send({
          t: 'w-eye',
          need: s.n
        });
      }
      drain();
      return;
    }
    if (msg.t === 'w-act') {
      if (msg.n > s.n) {
        s = {
          ...s,
          buf: {
            ...s.buf,
            [msg.n]: msg.e
          },
          hostN: Math.max(s.hostN, msg.n)
        };
        drain();
      }
      return;
    }
    if (msg.t === 'w-log') {
      const buf = {
        ...s.buf
      };
      msg.list.forEach((e, i) => {
        const k = msg.start + i + 1;
        if (k > s.n) buf[k] = e;
      });
      s = {
        ...s,
        buf,
        needAt: 0
      };
      drain();
    }
  };
  const connect = () => {
    if (retry) clearTimeout(retry);
    retry = null;
    if (socket) {
      try {
        socket.close();
      } catch (_) {}
    }
    alive = false;
    const me = socket = rhythmMultiOpenSocket({
      topic: `${CARD_WATCH_TOPIC}${s.match}`,
      onOpen: () => {
        if (socket !== me) return;
        alive = true;
        send({
          t: 'w-eye',
          need: s.n
        });
      },
      onMessage: raw => {
        if (socket === me) onMessage(raw);
      },
      onClose: () => {
        if (socket !== me || !s) return;
        alive = false;
        if (s.phase === 'idle' || s.phase === 'full') return;
        retry = setTimeout(connect, CARD_PVP_RECONNECT_MS);
      }
    });
  };
  return {
    get: () => s || blank(),
    subscribe: fn => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    watch: (live, side = 0) => {
      stop();
      if (!live || !live.match) return;
      s = {
        ...blank(),
        phase: 'connecting',
        match: live.match,
        side: side === 1 ? 1 : 0,
        id: rhythmMultiMakeId('v'),
        seenAt: Date.now()
      };
      CARD_CHAT.reset(`watch:${live.match}`);
      emit();
      connect();
      tick = setInterval(() => {
        if (!s || !socket) return;
        const behind = s.n < s.hostN && !s.buf[s.n + 1];
        send({
          t: 'w-eye',
          need: behind ? s.n : null
        });
        if (s.phase !== 'over' && s.phase !== 'broken' && Date.now() - s.seenAt > CARD_WATCH_QUIET_MS && !s.end) set({
          error: '対戦の知らせが届かなくなりました(対戦が終わったか、電波が途切れています)'
        });else if (s.error && s.phase === 'watching') set({
          error: ''
        });
      }, CARD_WATCH_EYE_MS);
    },
    leave: () => {
      stop();
      s = blank();
      emit();
    },
    say: (text, name, stamp = false) => {
      if (!s || !socket || !alive || !text || s.phase !== 'watching' && s.phase !== 'over') return false;
      send({
        t: 'w-say',
        x: text,
        n: rhythmMultiText(name, CARD_PVP_NAME_MAX) || 'ブリーダー',
        sp: !!stamp
      });
      return true;
    },
    attachBoard: h => {
      boardH = h;
      boardEnd = null;
      if (s && s.st) h.onState(s.st, true);
      toBoard();
      return () => {
        if (boardH === h) boardH = null;
      };
    }
  };
})();
const useCardWatchLive = enabled => {
  const [seen, setSeen] = useState({});
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled || typeof rhythmMultiOpenSocket !== 'function') return undefined;
    let sock = null;
    let closed = false;
    let retry = null;
    const open = () => {
      const me = sock = rhythmMultiOpenSocket({
        topic: CARD_WATCH_LIVE_TOPIC,
        onOpen: () => {},
        onMessage: raw => {
          if (sock !== me) return;
          const msg = cardWatchCleanMessage(raw);
          if (msg && msg.t === 'live') setSeen(cur => ({
            ...cur,
            [msg.match]: {
              ...msg,
              seen: Date.now()
            }
          }));
        },
        onClose: () => {
          if (!closed && sock === me) retry = setTimeout(open, CARD_PVP_RECONNECT_MS);
        }
      });
    };
    open();
    const t = setInterval(() => setNow(Date.now()), 2000);
    return () => {
      closed = true;
      clearInterval(t);
      if (retry) clearTimeout(retry);
      if (sock) {
        try {
          sock.close();
        } catch (_) {}
      }
    };
  }, [enabled]);
  return {
    seen,
    now
  };
};
const CardPvpWatchList = ({
  roster = []
}) => {
  const {
    seen,
    now
  } = useCardWatchLive(true);
  const friends = useMemo(() => new Set((roster || []).map(f => f.otherId)), [roster]);
  const list = cardWatchLiveList(seen, now, friends);
  return React.createElement("div", {
    "data-card-watch-list": true,
    className: "rounded-2xl border border-violet-300/40 bg-violet-500/5 p-2"
  }, list.length === 0 ? React.createElement("p", {
    "data-card-watch-none": true,
    className: "p-2 text-[13px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('いまマルチ対戦をしている人はいません。少し待つと出てきます')) : React.createElement("ul", {
    className: "max-h-[44vh] space-y-1 overflow-y-auto"
  }, list.slice(0, 20).map(x => React.createElement("li", {
    key: x.match,
    "data-card-watch-row": x.match,
    className: "flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5"
  }, React.createElement("div", {
    className: "flex shrink-0 items-center gap-1"
  }, React.createElement(CardPvpAvatar, {
    icon: x.p[0].icon,
    frame: x.p[0].fr,
    className: "h-7 w-7"
  }), React.createElement("span", {
    className: "text-[11px] font-black text-slate-400"
  }, "vs"), React.createElement(CardPvpAvatar, {
    icon: x.p[1].icon,
    frame: x.p[1].fr,
    className: "h-7 w-7"
  })), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "flex min-w-0 items-center gap-1"
  }, x.friend >= 0 && React.createElement("span", {
    "data-card-watch-friend": true,
    className: "shrink-0 rounded bg-emerald-500/25 px-1 text-[10px] font-black text-emerald-100"
  }, "フレンド"), React.createElement("span", {
    className: "truncate text-[13px] font-bold text-white"
  }, x.p[0].name, " vs ", x.p[1].name)), React.createElement("div", {
    className: "text-[11px] font-bold text-slate-400 tabular-nums"
  }, x.turn > 0 ? `ターン${x.turn}` : 'はじまったところ', x.eyes > 0 ? `・👀 ${x.eyes}` : '')), React.createElement("button", {
    type: "button",
    "data-card-watch-go": x.match,
    disabled: x.eyes >= CARD_WATCH_MAX,
    className: "mh-button mh-button-primary min-h-[40px] shrink-0 rounded-lg px-3 text-[12px] font-black disabled:opacity-50",
    onClick: () => {
      Audio_.fgSe.tap();
      CARD_WATCH.watch(x, x.friend === 1 ? 1 : 0);
    }
  }, x.eyes >= CARD_WATCH_MAX ? '満員' : '見る')))), React.createElement("p", {
    className: "mt-1 px-1 text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('見るだけで、操作やスタンプはできません。手札は見えません')));
};
const CardWatchMonMini = ({
  db,
  st,
  p,
  m
}) => {
  const mon = st.players[p].mons[m];
  const pct = Math.max(0, Math.round(mon.life / mon.max * 100));
  return React.createElement("div", {
    "data-card-watch-mon": `${p}-${m}`,
    className: `flex w-[32%] min-w-0 items-center gap-1 ${mon.ko ? 'opacity-50' : ''}`
  }, React.createElement("img", {
    src: mon.ko ? CARD_BACK_IMG() : CARD_IMG(cardMonsterOf(db, mon.no).img),
    alt: mon.name,
    className: "h-[40px] w-[28px] shrink-0 rounded-[3px] object-cover shadow"
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "truncate text-[11px] font-black leading-tight text-white"
  }, mon.name), React.createElement("div", {
    className: "text-[12px] font-black leading-tight tabular-nums text-white"
  }, mon.ko ? 'KO' : mon.life, React.createElement("span", {
    className: "text-[10px] text-slate-400"
  }, " / ", mon.max)), React.createElement("div", {
    className: "h-[5px] overflow-hidden rounded bg-slate-700"
  }, React.createElement("div", {
    className: `h-full ${pct > 50 ? 'bg-emerald-400' : pct > 25 ? 'bg-amber-400' : 'bg-rose-500'}`,
    style: {
      width: `${pct}%`
    }
  }))));
};
const cardWatchGuardTag = (db, st, p, m) => {
  const pv = st && st.pending ? cardGuardPreview(db, st) : null;
  if (!pv || !pv.cards.length) return '';
  const t = st.pending.targets[st.pending.ti];
  return t && t.p === p && t.m === m ? pv.cards.map(no => cardGuardShort(cardOf(db, no))).join('・') : '';
};
const CardWatchSide = ({
  db,
  st,
  p,
  person,
  top = false,
  low = false,
  hits = null
}) => {
  const pl = st.players[p];
  const active = st.winner === null && cardPvpDecider(st) === p;
  const row = React.createElement("div", {
    className: "flex items-center gap-2 px-1"
  }, React.createElement("span", {
    className: `block ${low ? 'h-[24px] w-[24px]' : 'h-[34px] w-[34px]'} shrink-0`
  }, React.createElement(CardPvpAvatar, {
    icon: person && person.icon,
    frame: person && person.fr,
    className: "h-full w-full"
  })), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: `truncate text-[13px] font-black ${active ? 'text-amber-200' : 'text-white'}`
  }, person && person.name || pl.name, active ? ' のターン' : ''), React.createElement("div", {
    "data-card-watch-counts": p,
    className: "flex flex-wrap gap-x-2 text-[11px] font-bold text-slate-300 tabular-nums"
  }, React.createElement("span", null, "手札 ", pl.hand.length), React.createElement("span", null, "ガッツ ", pl.guts.length), React.createElement("span", null, "山札 ", pl.deck.length), React.createElement("span", null, "捨て札 ", pl.discard.length))), React.createElement("div", {
    "data-card-watch-hand": p,
    className: "flex shrink-0 -space-x-3",
    "aria-label": `手札${pl.hand.length}枚`
  }, pl.hand.slice(0, 7).map((_, i) => React.createElement("img", {
    key: i,
    src: CARD_BACK_IMG(),
    alt: "",
    className: `${low ? 'h-[22px] w-[15px]' : 'h-[30px] w-[21px]'} rounded-[2px] shadow`
  }))));
  const mons = React.createElement("div", {
    className: "flex justify-between"
  }, pl.mons.map((_, m) => low ? React.createElement(CardWatchMonMini, {
    key: m,
    db: db,
    st: st,
    p: p,
    m: m
  }) : React.createElement(CardMonSlot, {
    key: m,
    db: db,
    st: st,
    p: p,
    m: m,
    compact: true,
    guardTag: cardWatchGuardTag(db, st, p, m),
    fx: (hits || []).filter(f => f.p === p && f.m === m)
  })));
  return React.createElement("div", {
    "data-card-watch-side": p,
    className: `rounded-2xl border ${low ? 'space-y-1 p-1' : 'p-1.5'} ${active ? 'border-amber-300/60 bg-amber-500/5' : 'border-white/10 bg-slate-900/60'}`
  }, top ? React.createElement(React.Fragment, null, row, mons) : React.createElement(React.Fragment, null, mons, row));
};
const CardPvpWatchScreen = ({
  onBack
}) => {
  const [w, setW] = useState(() => CARD_WATCH.get());
  useEffect(() => CARD_WATCH.subscribe(setW), []);
  const [logOpen, setLogOpen] = useState(false);
  const [detail, setDetail] = useState(null);
  const db = CARD_BATTLE_DATA;
  const meta = w.meta ? cardWatchSideMeta(w.meta, w.side) : null;
  const back = () => {
    CARD_WATCH.leave();
    if (onBack) onBack();
  };
  const st = w.st;
  const winner = w.end ? cardWatchSideWinner(w.end.winner, w.side) : st && st.winner !== null ? st.winner : null;
  const nameOf = p => meta && meta.p[p] ? meta.p[p].name : p === 0 ? 'ブリーダー' : 'あいて';
  const [low, setLow] = useState(() => typeof window !== 'undefined' && window.innerHeight < 520);
  useEffect(() => {
    const on = () => setLow(window.innerHeight < 520);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const boardGame = useMemo(() => {
    if (!meta || !w.match) return null;
    const top = meta.p[1] || {};
    const bottom = meta.p[0] || {};
    return {
      key: `watch-${w.match}-${w.side}`,
      st: w.st || cardWatchNewGame(CARD_BATTLE_DATA, meta),
      watch: {
        top: {
          name: top.name || 'あいて',
          icon: top.icon,
          frame: top.fr
        },
        bottom: {
          name: bottom.name || 'ブリーダー'
        },
        attach: h => CARD_WATCH.attachBoard({
          ...h,
          onEnd: (end, turn) => h.onEnd(cardWatchEndText(end, w.side, nameOf, turn))
        })
      }
    };
  }, [w.match, w.side, !!meta]);
  if (boardGame && st && (w.phase === 'watching' || w.phase === 'over') && typeof CardBattleBoard === 'function') {
    const bottom = meta.p[0] || {};
    return React.createElement(CardBattleBoard, {
      key: boardGame.key,
      db: db,
      game: boardGame,
      onFinish: () => back(),
      meProfile: {
        name: bottom.name || 'ブリーダー'
      },
      meIcon: React.createElement(CardPvpAvatar, {
        icon: bottom.icon,
        frame: bottom.fr,
        className: "h-8 w-8"
      })
    });
  }
  const lines = st ? st.log.slice(low ? -2 : -3).map(l => cardLogText(l)) : [];
  const overBox = st && meta && (w.phase === 'over' || winner !== null) && React.createElement("div", {
    "data-card-watch-over": winner === null ? 'none' : winner,
    className: `rounded-2xl border border-amber-300/50 bg-amber-500/10 text-center ${low ? 'p-1.5' : 'p-3'}`
  }, React.createElement("div", {
    className: `${low ? 'text-[14px]' : 'text-[16px]'} font-black text-amber-100`
  }, winner === null ? '対戦が終わりました' : `${nameOf(winner)}さんの勝ち！`, low && w.end && w.end.reason && !['勝ち', '負け'].includes(w.end.reason) ? `(${w.end.reason})` : ''), !low && w.end && w.end.reason && !['勝ち', '負け'].includes(w.end.reason) && React.createElement("div", {
    className: "mt-0.5 text-[12px] font-bold text-slate-300"
  }, "(", w.end.reason, ")"));
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-watch": w.phase,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "観戦",
    accent: "text-violet-200",
    onBack: back,
    note: meta ? `${nameOf(0)} vs ${nameOf(1)}` : 'つないでいます…'
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} ${low ? 'space-y-1' : 'space-y-2'} pb-3`
  }, w.phase === 'full' && React.createElement("p", {
    "data-card-watch-full": true,
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 p-3 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`この対戦は、見ている人が${CARD_WATCH_MAX}人に達しています。少しあとでお試しください`)), w.phase === 'connecting' && React.createElement("p", {
    className: "rounded-xl bg-white/5 p-3 text-center text-[13px] font-bold text-slate-200"
  }, "対戦につないでいます…"), w.error && React.createElement("p", {
    "data-card-watch-error": true,
    className: "rounded-xl border border-rose-300/40 bg-rose-500/10 p-2 text-[12px] font-bold text-rose-100",
    style: JA_WRAP_STYLE
  }, jaWrap(w.error)), st && meta && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "flex items-center justify-between px-1 text-[12px] font-bold text-slate-300"
  }, React.createElement("span", {
    "data-card-watch-turn": st.turn,
    className: "tabular-nums"
  }, st.turn > 0 ? `ターン${st.turn}` : '初めのガッツ'), React.createElement("span", {
    "data-card-watch-eyes": w.eyes,
    className: "tabular-nums"
  }, "👀 ", w.eyes, "人が見ています")), low && overBox, React.createElement(CardWatchSide, {
    db: db,
    st: st,
    p: 1,
    person: meta.p[1],
    top: true,
    low: low,
    hits: w.hits
  }), React.createElement("div", {
    "data-card-watch-center": true,
    className: `flex items-center gap-2 rounded-2xl border border-white/10 bg-black/30 ${low ? 'p-1' : 'min-h-[100px] p-2'}`
  }, w.last ? React.createElement("div", {
    key: w.last.key,
    "data-card-watch-last": w.last.cards.join(','),
    className: "flex shrink-0 gap-1"
  }, w.last.cards.slice(0, 3).map((no, i) => {
    const c = cardOf(db, no);
    return c ? React.createElement("button", {
      key: i,
      type: "button",
      onClick: () => setDetail(no),
      className: "block"
    }, React.createElement("img", {
      src: CARD_IMG(c.img),
      alt: c.name,
      className: `${low ? 'h-[50px] w-[36px]' : 'h-[88px] w-[63px]'} rounded-md object-cover shadow-lg`
    })) : null;
  })) : React.createElement("div", {
    className: `${low ? 'h-[50px] w-[36px]' : 'h-[88px] w-[63px]'} shrink-0 rounded-md border border-dashed border-white/15`
  }), React.createElement("div", {
    className: "min-w-0 flex-1 space-y-0.5"
  }, w.last && React.createElement("div", {
    className: "text-[11px] font-black text-violet-200"
  }, nameOf(w.last.p), "が使ったカード"), st.pending && React.createElement(CardGuardPreview, {
    db: db,
    pv: cardGuardPreview(db, st),
    compact: true
  }), lines.map((t, i) => React.createElement("div", {
    key: i,
    className: "text-[12px] font-bold leading-snug text-white",
    style: JA_WRAP_STYLE
  }, jaWrap(t))))), React.createElement(CardWatchSide, {
    db: db,
    st: st,
    p: 0,
    person: meta.p[0],
    low: low,
    hits: w.hits
  }), !low && overBox)), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, React.createElement("div", {
    className: "flex gap-2"
  }, st && React.createElement("button", {
    type: "button",
    "data-card-watch-log": true,
    className: "mh-button min-h-[48px] flex-1 rounded-2xl border border-white/15 bg-slate-900 font-black text-slate-100",
    onClick: () => {
      Audio_.fgSe.tap();
      setLogOpen(true);
    }
  }, "ターンの記録"), React.createElement("button", {
    type: "button",
    "data-card-watch-leave": true,
    className: "mh-button mh-button-primary min-h-[48px] flex-1 rounded-2xl font-black",
    onClick: () => {
      Audio_.fgSe.tap();
      back();
    }
  }, "観戦をやめる"))), logOpen && st && React.createElement(CardTurnLogSheet, {
    st: st,
    meName: nameOf(0),
    foeName: nameOf(1),
    onClose: () => setLogOpen(false)
  }), detail && React.createElement(CardDetailModal, {
    db: db,
    no: detail,
    onClose: () => setDetail(null)
  }));
};
const CARD_SHARE_KEY = 'mh_card_deck_owner_key_v1';
const CARD_SHARE_TABLE = 'card_deck_entries';
const CARD_RENTED_KEY = 'mh_card_rented_deck_v1';
const CARD_SHARE_REWARD_KEY = 'mh_card_deck_reward_v1';
let _cardShareUnavailable = false;
const cardShareOpen = () => true;
const CARD_SHARE_REWARD_LEVEL = 'master';
const cardShareRowsCount = frames => cardTacticCountedRows(frames);
const cardShareSmartText = tactics => {
  const t = cardShareNormalizeTactics(tactics);
  const lv = cardShareSmartLevel(t);
  const label = `${CARD_SHARE_SMART_LABEL[lv] || lv.toUpperCase()} 相当`;
  if (!t.f) return label;
  const f = cardTacticUnpackFrames(t.f);
  return `${label}(基本${f.base.filter(Boolean).length}・戦術カード${cardShareRowsCount(f)}枚)`;
};
const cardShareOwnerKey = async (create = false) => {
  let key = null;
  try {
    key = await storeGet(CARD_SHARE_KEY, null, false);
  } catch (_) {
    key = null;
  }
  if (typeof key === 'string' && /^[0-9a-f]{48}$/.test(key)) return key;
  if (!create) return null;
  try {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const made = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    if (!(await storeSet(CARD_SHARE_KEY, made, false))) return null;
    return made;
  } catch (_) {
    return null;
  }
};
const cardShareRpc = async (fn, body) => {
  if (_cardShareUnavailable) return null;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => {
    if (controller) controller.abort();
  }, 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: SB_HEADERS,
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, text) || res.status === 404) _cardShareUnavailable = true;
      return null;
    }
    try {
      return JSON.parse(text);
    } catch (_) {
      return text;
    }
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const CARD_SHARE_COLS = 'owner_id,user_name,icon,profile_frame,deck,tactics,version,active,battles,deck_wins,rents,updated_at';
const cardShareRow = row => {
  if (!row || typeof row.owner_id !== 'string') return null;
  const deck = row.deck && typeof row.deck === 'object' ? row.deck : {};
  const monsters = Array.isArray(deck.monsters) ? deck.monsters.filter(x => typeof x === 'string').slice(0, 3) : [];
  const cards = Array.isArray(deck.cards) ? deck.cards.filter(x => typeof x === 'string').slice(0, 50) : [];
  if (monsters.length !== 3 || cards.length !== 50) return null;
  const n = v => Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : 0;
  return {
    ownerId: row.owner_id,
    name: typeof row.user_name === 'string' && row.user_name ? row.user_name.slice(0, 40) : 'ブリーダー',
    icon: typeof row.icon === 'string' ? row.icon : null,
    frame: typeof row.profile_frame === 'string' ? row.profile_frame : null,
    deck: {
      monsters,
      cards
    },
    tactics: cardShareNormalizeTactics(row.tactics, {
      cards
    }),
    version: n(row.version) || 1,
    battles: n(row.battles),
    deckWins: n(row.deck_wins),
    rents: n(row.rents),
    at: Date.parse(row.updated_at) || 0
  };
};
const cardShareFetchMine = async ownerId => {
  if (_cardShareUnavailable || typeof ownerId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(ownerId)) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_SHARE_TABLE}?select=${CARD_SHARE_COLS}&owner_id=eq.${ownerId}&limit=1`, {
      headers: SB_HEADERS
    });
    const text = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, text) || res.status === 404) _cardShareUnavailable = true;
      return null;
    }
    const rows = JSON.parse(text);
    return Array.isArray(rows) && rows[0] ? cardShareRow(rows[0]) : null;
  } catch (_) {
    return null;
  }
};
const cardShareBadReason = (db, deck, tactics) => {
  const d = deck || {};
  const mons = Array.isArray(d.monsters) ? d.monsters.slice(0, 3) : [];
  const cards = Array.isArray(d.cards) ? d.cards.slice(0, 50) : [];
  const packed = cardShareNormalizeTactics(tactics, d);
  if (new TextEncoder().encode(JSON.stringify(packed)).length > 2000) return '戦術カードの中身が大きすぎます';
  if (cards.length !== 50) return 'デッキが50枚ではありません';
  const count = {};
  cards.forEach(n => {
    count[n] = (count[n] || 0) + 1;
  });
  const over = Object.keys(count).find(n => count[n] > 3);
  if (over) return `「${(db && cardOf(db, over) || {}).name || over}」が4枚以上あります`;
  const oldMons = mons.filter(n => !/^C-[0-9]{3}[A-Z]{0,2}$/.test(String(n)));
  const oldCards = [...new Set(cards.filter(n => !/^[A-Z]?[0-9]{3}$/.test(String(n))))];
  const names = [...oldMons.map(n => `${(db && cardMonsterOf(db, n) || {}).name || ''}(${n})`), ...oldCards.map(n => (db && cardOf(db, n) || {}).name || n)];
  if (names.length) return `「${names.slice(0, 3).join('」「')}」${names.length > 3 ? 'など' : ''}の番号を、登録で受け付けていません`;
  return 'サーバが受け付けませんでした';
};
const cardShareRegister = async ({
  ownerId,
  name,
  icon,
  frame,
  deck,
  tactics
}) => {
  const key = await cardShareOwnerKey(true);
  if (!key) return 'nokey';
  const r = await cardShareRpc('card_deck_register', {
    p_owner: ownerId,
    p_key: key,
    p_name: String(name || '').slice(0, 40),
    p_icon: icon || null,
    p_frame: frame || null,
    p_deck: {
      monsters: deck.monsters.slice(0, 3),
      cards: deck.cards.slice(0, 50)
    },
    p_tactics: cardShareNormalizeTactics(tactics, deck)
  });
  return r === 'ok' || r === 'locked' || r === 'bad' ? r : 'off';
};
const cardShareUnregister = async ownerId => {
  const key = await cardShareOwnerKey(false);
  if (!key) return 'nokey';
  const r = await cardShareRpc('card_deck_unregister', {
    p_owner: ownerId,
    p_key: key
  });
  return r === 'ok' || r === 'locked' || r === 'none' ? r : 'off';
};
const cardShareFetchList = async ({
  sort = 'new',
  ids = null,
  limit = 30
} = {}) => {
  if (_cardShareUnavailable) return [];
  const safeIds = Array.isArray(ids) ? ids.filter(x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x)).slice(0, 100) : null;
  if (safeIds && !safeIds.length) return [];
  const order = sort === 'popular' ? 'battles.desc,updated_at.desc' : 'updated_at.desc';
  const where = safeIds ? `&owner_id=in.(${safeIds.join(',')})` : '';
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_SHARE_TABLE}?select=${CARD_SHARE_COLS}&active=eq.true${where}&order=${order}&limit=${Math.max(1, Math.min(60, limit))}`, {
      headers: SB_HEADERS
    });
    const text = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, text) || res.status === 404) _cardShareUnavailable = true;
      return [];
    }
    const rows = JSON.parse(text);
    return (Array.isArray(rows) ? rows : []).map(cardShareRow).filter(Boolean);
  } catch (_) {
    return [];
  }
};
const cardSharePickSome = (list, selfId, n = 3, rand = Math.random) => {
  const pool = (Array.isArray(list) ? list : []).filter(e => e && e.ownerId !== selfId);
  const weighted = pool.map(e => ({
    e,
    w: rand() / (1 + Math.min(50, e.battles) / 10)
  })).sort((a, b) => b.w - a.w);
  return weighted.slice(0, n).map(x => x.e);
};
const cardShareReportUse = async ({
  match,
  ownerId,
  userId,
  kind,
  deckWon = false,
  version = 1
}) => {
  if (typeof match !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(match) || ownerId === userId) return null;
  return cardShareRpc('card_deck_use', {
    p_match_id: match,
    p_owner: ownerId,
    p_user: userId,
    p_kind: kind === 'rent' ? 'rent' : 'battle',
    p_deck_won: !!deckWon,
    p_version: Number.isInteger(version) ? version : 1
  });
};
let _cardShareReplayOff = false;
const cardShareReplayRpc = async (fn, body) => {
  if (_cardShareReplayOff || _cardShareUnavailable) return null;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => {
    if (controller) controller.abort();
  }, 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: SB_HEADERS,
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify(body)
    });
    const text = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, text) || res.status === 404) _cardShareReplayOff = true;
      return null;
    }
    try {
      return JSON.parse(text);
    } catch (_) {
      return text;
    }
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const CARD_SHARE_REPLAY_SLOTS = 20;
const cardShareReplayPut = async ({
  match,
  ownerId,
  userId,
  name,
  icon,
  frame,
  rec,
  deckWon
}) => {
  if (!rec || !Array.isArray(rec.acts) || !rec.acts.length) return 'bad';
  const r = await cardShareReplayRpc('card_deck_replay_put', {
    p_match_id: match,
    p_owner: ownerId,
    p_user: userId,
    p_name: String(name || '').slice(0, 40),
    p_icon: icon || null,
    p_frame: frame || null,
    p_user_deck: {
      monsters: rec.decks[0].monsters.slice(),
      cards: rec.decks[0].cards.slice()
    },
    p_seed: rec.seeds[0] >>> 0,
    p_first: rec.first,
    p_rules: rec.rules,
    p_acts: rec.acts,
    p_turns: Number.isInteger(rec.turn) ? rec.turn : null,
    p_deck_won: !!deckWon
  });
  return typeof r === 'string' ? r : 'off';
};
const cardShareReplaysOf = async ownerId => {
  const key = await cardShareOwnerKey(false);
  if (!key || typeof ownerId !== 'string') return null;
  const rows = await cardShareReplayRpc('card_deck_replays_of', {
    p_owner: ownerId,
    p_key: key
  });
  if (!Array.isArray(rows)) return null;
  return rows.filter(r => r && Number.isInteger(r.slot) && r.slot >= 0 && r.slot < CARD_SHARE_REPLAY_SLOTS).map(r => ({
    slot: r.slot,
    at: Date.parse(r.at) || 0,
    name: typeof r.name === 'string' && r.name ? r.name.slice(0, 40) : 'ブリーダー',
    icon: typeof r.icon === 'string' ? r.icon : null,
    frame: typeof r.frame === 'string' ? r.frame : null,
    deckWon: r.deck_won === true,
    turns: Number.isInteger(r.turns) ? r.turns : null,
    old: r.old === true
  }));
};
let _cardShareRecordOff = false;
const cardShareRecordOf = async ownerId => {
  if (_cardShareRecordOff || _cardShareUnavailable || typeof ownerId !== 'string') return null;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => {
    if (controller) controller.abort();
  }, 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/card_deck_record_of`, {
      method: 'POST',
      headers: SB_HEADERS,
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({
        p_owner: ownerId
      })
    });
    const text = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, text) || res.status === 404) _cardShareRecordOff = true;
      return null;
    }
    const rows = JSON.parse(text);
    if (!Array.isArray(rows)) return null;
    return rows.filter(r => r && typeof r.at === 'string').slice(0, CARD_SHARE_REPLAY_SLOTS).map(r => ({
      at: Date.parse(r.at) || 0,
      deckWon: r.deck_won === true,
      turns: Number.isInteger(r.turns) ? r.turns : null,
      old: r.old === true
    }));
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const cardShareReplayGet = async (ownerId, slot) => {
  const key = await cardShareOwnerKey(false);
  if (!key || typeof ownerId !== 'string' || !Number.isInteger(slot)) return null;
  const row = await cardShareReplayRpc('card_deck_replay_get', {
    p_owner: ownerId,
    p_key: key,
    p_slot: slot
  });
  return row && typeof row === 'object' && !Array.isArray(row) ? row : null;
};
const cardShareAutoFinish = (db, st0, pols, {
  max = typeof CARD_TOUR_MAX_STEPS === 'number' ? CARD_TOUR_MAX_STEPS : 4000,
  rand = Math.random
} = {}) => {
  let st = cardClone(st0);
  const acts = [];
  for (let steps = 0; steps < max && st.winner === null; steps++) {
    const who = st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? cardOther(st.first) : cardDecider(st);
    let act = cardAiChooseAction(db, st, pols[who], rand);
    let next = act && cardApplyAction(db, st, act);
    if (!next) {
      act = st.pending ? {
        type: 'pass'
      } : st.phase === 'main' ? {
        type: 'endAttacks'
      } : st.phase === 'guts' ? {
        type: 'guts',
        hand: []
      } : null;
      next = act && cardApplyAction(db, st, act);
      if (!next) break;
    }
    acts.push([who, act]);
    st = next;
  }
  if (st.winner !== null) return {
    st,
    acts,
    limit: false
  };
  const kos = [cardKoCount(st, 0), cardKoCount(st, 1)];
  const life = p => st.players[p].mons.reduce((a, m) => a + Math.max(0, m.ko ? 0 : m.life), 0);
  const winner = kos[0] !== kos[1] ? kos[0] > kos[1] ? 0 : 1 : life(0) !== life(1) ? life(0) > life(1) ? 0 : 1 : cardOther(st.first);
  const end = cardClone(st);
  cardGameOver(end, winner, '手数の上限');
  return {
    st: end,
    acts,
    limit: true
  };
};
const cardShareSameBlood = (db, deck) => {
  const ms = (deck && Array.isArray(deck.monsters) ? deck.monsters : []).map(no => cardMonsterOf(db, no)).filter(Boolean);
  return ms.length > 0 && ms.filter(m => cardAiBloodOf(m) === cardAiBloodOf(ms[0])).length >= 2;
};
const cardShareNormalizeClaims = v => {
  if (v === null || v === undefined) return [];
  if (!Array.isArray(v)) return null;
  return v.filter(x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)).slice(-60);
};
const cardSharePendingRewards = async (ownerId, credited) => {
  const key = await cardShareOwnerKey(false);
  if (!key || typeof ownerId !== 'string' || !Array.isArray(credited)) return [];
  await cardShareRpc('card_deck_claim', {
    p_owner: ownerId,
    p_key: key
  });
  const rows = await cardShareRpc('card_deck_rewards_of', {
    p_owner: ownerId,
    p_key: key
  });
  const done = new Set(credited);
  return (Array.isArray(rows) ? rows : []).filter(r => r && typeof r.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.day) && Number.isInteger(r.amount) && r.amount > 0 && !done.has(r.day)).map(r => ({
    day: r.day,
    amount: Math.min(300, r.amount),
    uses: Number.isInteger(r.uses) && r.uses > 0 ? r.uses : 0
  }));
};
const cardRentedNormalize = v => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  if (!r || typeof r.ownerId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(r.ownerId)) return null;
  const d = r.deck && typeof r.deck === 'object' ? r.deck : {};
  const monsters = Array.isArray(d.monsters) ? d.monsters.filter(x => typeof x === 'string').slice(0, 3) : [];
  const cards = Array.isArray(d.cards) ? d.cards.filter(x => typeof x === 'string').slice(0, 50) : [];
  if (monsters.length !== 3 || cards.length !== 50) return null;
  return {
    ownerId: r.ownerId,
    name: typeof r.name === 'string' && r.name ? r.name.slice(0, 40) : 'ブリーダー',
    icon: typeof r.icon === 'string' ? r.icon : null,
    frame: typeof r.frame === 'string' ? r.frame : null,
    version: Number.isInteger(r.version) && r.version > 0 ? r.version : 1,
    deckName: typeof r.deckName === 'string' ? r.deckName.slice(0, 20) : '',
    deck: {
      monsters,
      cards
    },
    at: Number.isFinite(r.at) ? r.at : 0
  };
};
const cardRentedDeckGet = async () => {
  try {
    return cardRentedNormalize(await storeGet(CARD_RENTED_KEY, null, false));
  } catch (_) {
    return null;
  }
};
const cardRentedDeckSet = async entry => {
  const next = entry ? cardRentedNormalize({
    ownerId: entry.ownerId,
    name: entry.name,
    icon: entry.icon,
    frame: entry.frame,
    version: entry.version,
    deckName: entry.tactics && entry.tactics.name,
    deck: entry.deck,
    at: Date.now()
  }) : null;
  if (entry && !next) return false;
  try {
    return !!(await storeSet(CARD_RENTED_KEY, next, false));
  } catch (_) {
    return false;
  }
};
const CardDeckShare = ({
  db,
  decks,
  collection,
  frame = null,
  onBack,
  unlocked = null,
  debug = false,
  onFight = null,
  onOpenTactics = null,
  part = 'all',
  title = 'デッキ登録',
  headExtra = null,
  embedded = false
}) => {
  const [tab, setTab] = useState(part === 'mine' ? 'mine' : onFight ? 'fight' : 'mine');
  const [foes, setFoes] = useState(null);
  const [foeDetail, setFoeDetail] = useState(null);
  const [foeFilter, setFoeFilter] = useState('all');
  const [tacticsSave, setTacticsSave] = useState(null);
  const [tacticsDeckBox, setTacticsDeckBox] = useState(null);
  useEffect(() => {
    if (typeof cardTacticsLoad === 'function') void cardTacticsLoad().then(setTacticsSave).catch(() => {});
    if (typeof cardTacticsDeckLoad === 'function') void cardTacticsDeckLoad().then(r => setTacticsDeckBox(r.box)).catch(() => {});
  }, []);
  const [rented, setRented] = useState(null);
  useEffect(() => {
    void cardRentedDeckGet().then(setRented);
  }, []);
  const rent = async e => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    if (await cardRentedDeckSet(e)) {
      setRented(await cardRentedDeckGet());
      setMsg(`${e.name}さんのデッキを借りました。フリー対戦のデッキ選びで使えます`);
    } else setMsg('この端末に保存できなかったため、借りられませんでした');
    setBusy(false);
  };
  const giveBack = async () => {
    if (busy) return;
    setBusy(true);
    if (await cardRentedDeckSet(null)) {
      setRented(null);
      setMsg('借りていたデッキを返しました');
    }
    setBusy(false);
  };
  const [selfId, setSelfId] = useState(null);
  const [mine, setMine] = useState(undefined);
  const [off, setOff] = useState(false);
  const [pick, setPick] = useState(null);
  const [tactics, setTactics] = useState(() => cardShareNormalizeTactics(null));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [profile, setProfile] = useState({
    name: 'ブリーダー',
    icon: '🙂'
  });
  const list = decks && Array.isArray(decks.decks) ? decks.decks : [];
  const deckOf = id => list.find(d => d.id === id) || null;
  const issuesOf = d => d ? [...cardDeckProblems(db, d), ...cardDeckOwnProblems(db, d, collection)] : ['デッキがありません'];
  const picked = deckOf(pick);
  const framesNow = tacticsSave && typeof cardTacticsFramesForBattle === 'function' ? cardTacticsFramesForBattle({
    ...tacticsSave.tactics,
    frames: typeof cardTacticsFramesOfDeck === 'function' ? cardTacticsFramesOfDeck(tacticsDeckBox, tacticsSave.tactics, picked && picked.id) : tacticsSave.tactics.frames
  }, tacticsSave.info.level) : null;
  useEffect(() => {
    let alive = true;
    (async () => {
      const [name, icon] = await Promise.all([storeGet('mh_breeder_name', 'ブリーダー', false), storeGet('mh_breeder_icon', '🙂', false)]).catch(() => ['ブリーダー', '🙂']);
      if (alive) setProfile({
        name: typeof name === 'string' && name ? name : 'ブリーダー',
        icon: typeof icon === 'string' && icon ? icon : '🙂'
      });
      const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      if (!alive) return;
      setSelfId(typeof id === 'string' ? id : null);
      const row = typeof id === 'string' ? await cardShareFetchMine(id) : null;
      if (!alive) return;
      setOff(_cardShareUnavailable || typeof id !== 'string');
      setMine(row);
      if (row) setTactics(row.tactics);
      const same = row ? list.find(d => JSON.stringify(d.monsters) === JSON.stringify(row.deck.monsters) && JSON.stringify(d.cards) === JSON.stringify(row.deck.cards)) : null;
      const firstOk = list.find(d => issuesOf(d).length === 0);
      setPick((same || firstOk || list[0] || {}).id || null);
    })();
    return () => {
      alive = false;
    };
  }, []);
  const habitName = id => (typeof ASSISTANTS !== 'undefined' && ASSISTANTS.find(a => a.id === id) || {}).name || id;
  const uniqueCards = picked ? [...new Set(picked.cards)] : [];
  const cardName = no => (cardOf(db, no) || {}).name || no;
  const toggleAce = no => setTactics(t => t.aces.includes(no) ? {
    ...t,
    aces: t.aces.filter(x => x !== no)
  } : t.aces.length >= CARD_SHARE_ACES_MAX ? t : {
    ...t,
    aces: [...t.aces, no]
  });
  const issues = issuesOf(picked);
  const register = async () => {
    if (!picked || issues.length || !selfId || busy) return;
    setBusy(true);
    setMsg('');
    const r = await cardShareRegister({
      ownerId: selfId,
      name: profile.name,
      icon: profile.icon,
      frame,
      deck: picked,
      tactics: {
        ...cardShareNormalizeTactics(tactics, picked),
        name: picked.name,
        habit: cardShareMainHabit(framesNow, tactics.habit),
        ...(framesNow ? {
          f: cardTacticPackFrames(framesNow)
        } : {})
      }
    });
    if (r === 'ok') {
      setMine(await cardShareFetchMine(selfId));
      setMsg('登録しました。ほかのブリーダーが、このデッキと戦えます');
    } else setMsg(r === 'locked' ? 'この端末では登録を書きかえられません(登録した端末で操作してください)' : r === 'bad' ? `このデッキは登録できませんでした(${cardShareBadReason(db, picked, tactics)})` : r === 'nokey' ? 'この端末に保存できなかったため、登録できませんでした' : '通信できませんでした。電波のよい所で、もう1度お試しください');
    setBusy(false);
  };
  const unregister = async () => {
    if (!selfId || busy) return;
    setBusy(true);
    setMsg('');
    const r = await cardShareUnregister(selfId);
    if (r === 'ok' || r === 'none') {
      setMine(null);
      setMsg('登録をやめました');
    } else setMsg(r === 'locked' || r === 'nokey' ? 'この端末では登録をやめられません(登録した端末で操作してください)' : '通信できませんでした。もう1度お試しください');
    setBusy(false);
  };
  const chip = on => `rounded-lg px-2 py-1 text-[12px] font-black ${on ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`;
  const loadFoes = async () => {
    setFoes(null);
    const [fresh, popular, roster] = await Promise.all([cardShareFetchList({
      sort: 'new',
      limit: 40
    }), cardShareFetchList({
      sort: 'popular',
      limit: 10
    }), selfId && typeof sbFetchFriendRoster === 'function' ? sbFetchFriendRoster(selfId).catch(() => []) : Promise.resolve([])]);
    const friendIds = (Array.isArray(roster) ? roster : []).map(f => f && f.otherId).filter(Boolean);
    const friends = friendIds.length ? await cardShareFetchList({
      ids: friendIds,
      limit: 30
    }) : [];
    setFoes({
      picks: cardSharePickSome(fresh, selfId, 3),
      friends: friends.filter(e => e.ownerId !== selfId),
      popular: popular.filter(e => e.ownerId !== selfId)
    });
  };
  useEffect(() => {
    if (tab === 'fight' && selfId && !off && foes === null) void loadFoes();
  }, [tab, selfId, off]);
  const fightIssues = issuesOf(list.find(d => d.id === (decks && decks.active)) || list[0] || null);
  const CARD_SHARE_FOE_TAGS = [['picks', 'おすすめ', 'bg-amber-400 text-slate-950'], ['friends', 'フレンド', 'bg-emerald-400 text-emerald-950'], ['popular', '人気', 'bg-pink-400 text-pink-950']];
  const foeMerged = (() => {
    if (!foes) return [];
    const byId = new Map();
    CARD_SHARE_FOE_TAGS.forEach(([key]) => (foes[key] || []).forEach(e => {
      const cur = byId.get(e.ownerId);
      if (cur) {
        if (!cur.tags.includes(key)) cur.tags.push(key);
      } else byId.set(e.ownerId, {
        e,
        tags: [key]
      });
    }));
    return [...byId.values()];
  })();
  const foeShown = foeFilter === 'all' ? foeMerged : foeMerged.filter(x => x.tags.includes(foeFilter));
  const foeRow = ({
    e,
    tags
  }) => {
    const mons = e.deck.monsters.map(no => cardMonsterOf(db, no) || {
      no,
      name: no,
      img: no
    });
    return React.createElement("li", {
      key: e.ownerId,
      "data-card-share-foe": e.ownerId,
      "data-card-share-foe-tags": tags.join(' '),
      className: "flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-2 py-2"
    }, React.createElement("span", {
      className: "flex shrink-0 flex-col items-center gap-1"
    }, React.createElement("span", {
      "data-card-share-foe-cards": true,
      className: "flex gap-0.5"
    }, mons.map((m, i) => React.createElement("img", {
      key: i,
      src: CARD_IMG(m.img),
      alt: m.name,
      loading: "lazy",
      className: "h-[42px] w-[30px] rounded-[3px] bg-slate-900 object-cover shadow-[0_1px_2px_rgba(0,0,0,.6)]"
    }))), React.createElement("span", {
      "data-card-share-foe-tag": true,
      className: "flex gap-0.5"
    }, CARD_SHARE_FOE_TAGS.filter(([k]) => tags.includes(k)).map(([k, label, tone]) => React.createElement("span", {
      key: k,
      className: `whitespace-nowrap rounded px-1 text-[9px] font-black ${tone}`
    }, label)))), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block text-[13px] font-black leading-tight text-white",
      style: JA_WRAP_STYLE
    }, jaWrap(e.name)), React.createElement("small", {
      "data-card-share-deck-name": true,
      className: "block text-[11.5px] font-black leading-tight text-amber-100",
      style: JA_WRAP_STYLE
    }, jaWrap(`「${e.tactics.name || 'デッキ'}」`)), React.createElement("small", {
      className: "block text-[10.5px] font-bold leading-snug text-slate-300",
      style: JA_WRAP_STYLE
    }, jaWrap(mons.map(m => m.name).join('・'))), React.createElement("small", {
      "data-card-share-smart": cardShareSmartLevel(e.tactics),
      className: "block truncate whitespace-nowrap text-[11px] font-black text-amber-200"
    }, `賢さ ${cardShareSmartText(e.tactics)}`), React.createElement("small", {
      className: "block text-[10.5px] font-bold leading-snug text-sky-200 tabular-nums",
      style: JA_WRAP_STYLE
    }, e.battles ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "inline-block whitespace-nowrap"
    }, `戦われた ${e.battles}回・`), React.createElement("span", {
      className: "inline-block whitespace-nowrap"
    }, `勝ち ${Math.round(e.deckWins / e.battles * 100)}%`)) : 'まだ戦われていません')), React.createElement("span", {
      className: "flex shrink-0 flex-col gap-1"
    }, React.createElement("button", {
      type: "button",
      "data-card-share-fight": e.ownerId,
      disabled: !onFight || fightIssues.length > 0,
      className: "mh-button mh-button-primary min-h-[40px] rounded-lg px-2.5 text-[13px] font-black disabled:opacity-50",
      onClick: () => {
        Audio_.fgSe.tap();
        if (onFight) onFight(e, cardShareFightLevel(e.tactics));
      }
    }, "戦う"), part !== 'fight' && React.createElement("button", {
      type: "button",
      "data-card-share-rent": e.ownerId,
      disabled: busy || rented && rented.ownerId === e.ownerId && rented.version === e.version,
      className: "min-h-[30px] rounded-lg border border-emerald-300/50 bg-slate-900 px-2 text-[11px] font-black text-emerald-100 disabled:opacity-50",
      onClick: () => {
        Audio_.fgSe.tap();
        void rent(e);
      }
    }, rented && rented.ownerId === e.ownerId && rented.version === e.version ? '借りています' : '借りる'), React.createElement("button", {
      type: "button",
      "data-card-share-detail-open": e.ownerId,
      className: "min-h-[30px] rounded-lg border border-sky-300/50 bg-slate-900 px-2 text-[11px] font-black text-sky-100",
      onClick: () => {
        Audio_.fgSe.tap();
        setFoeDetail(e);
      }
    }, "詳細")));
  };
  const foeEmptyText = foeFilter === 'friends' ? 'デッキを登録しているフレンドはいません' : 'まだだれも登録していません';
  const registerButton = React.createElement("button", {
    type: "button",
    "data-card-share-register": true,
    disabled: busy || !picked || issues.length > 0 || !selfId,
    className: "mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black disabled:opacity-40",
    onClick: () => {
      Audio_.fgSe.tap();
      void register();
    }
  }, mine ? 'このデッキで登録し直す' : 'このデッキを登録する');
  const body = React.createElement("div", {
    className: embedded ? 'space-y-3 pb-2' : `${SCREEN_LIST_CLASS} space-y-3 pb-4`
  }, mine === undefined && React.createElement("p", {
    className: "text-[13px] font-bold text-slate-300"
  }, "読み込み中…"), mine !== undefined && off && React.createElement("p", {
    "data-card-share-off": true,
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 p-3 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap('いまは準備中です。しばらくしてから、もう1度開いてください')), mine !== undefined && !off && onFight && part === 'all' && React.createElement("div", {
    className: "flex gap-1.5",
    role: "tablist"
  }, [['fight', '戦う'], ['mine', '自分のデッキを登録']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    role: "tab",
    "aria-selected": tab === id,
    "data-card-share-tab": id,
    className: `flex-1 ${chip(tab === id)} py-2`,
    onClick: () => {
      Audio_.fgSe.tap();
      setTab(id);
    }
  }, label))), mine !== undefined && !off && tab === 'fight' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: "text-[12px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('相手の強さは、登録した人が入れた戦術カードで決まります(賢さ)。もらえるビートPや経験値は、賢さにかかわらず助手と対戦の MASTER と同じです')), fightIssues.length > 0 && React.createElement("p", {
    className: "mt-1 text-[12px] font-bold text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap(`使うデッキ: ${fightIssues[0]}`))), rented && part !== 'fight' && React.createElement("div", {
    "data-card-share-rented": true,
    className: `${SCREEN_PANEL_CLASS} flex items-center gap-2`
  }, React.createElement("span", {
    className: "min-w-0 flex-1 text-[12px] font-bold text-emerald-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`借りているデッキ: ${rented.name}さんの「${rented.deckName || 'デッキ'}」(フリー対戦のデッキ選びで使えます。マルチ対戦では使えません)`)), React.createElement("button", {
    type: "button",
    "data-card-share-giveback": true,
    disabled: busy,
    className: "shrink-0 rounded-lg border border-white/15 bg-slate-900 px-2 py-1 text-[11px] font-black text-slate-200 disabled:opacity-50",
    onClick: () => {
      Audio_.fgSe.tap();
      void giveBack();
    }
  }, "返す")), msg && tab === 'fight' && React.createElement("p", {
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg)), foes === null ? React.createElement("p", {
    className: "text-[13px] font-bold text-slate-300"
  }, "読み込み中…") : React.createElement(React.Fragment, null, React.createElement("div", {
    "data-card-share-filters": true,
    className: "flex gap-1.5 overflow-x-auto pb-0.5",
    role: "tablist"
  }, [['all', '全て'], ...CARD_SHARE_FOE_TAGS.map(([k, label]) => [k, label])].map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": foeFilter === k,
    "data-card-share-filter": k,
    className: `shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-black ${foeFilter === k ? 'bg-amber-300 text-slate-950' : 'border border-white/20 bg-slate-900 text-slate-200'}`,
    onClick: () => {
      Audio_.fgSe.tap();
      setFoeFilter(k);
    }
  }, label))), React.createElement("div", {
    "data-card-share-list": foeFilter
  }, foeShown.length ? React.createElement("ul", {
    className: "space-y-1.5"
  }, foeShown.map(foeRow)) : React.createElement("p", {
    className: `${SCREEN_PANEL_CLASS} text-[12px] font-bold text-slate-400`
  }, foeEmptyText)), React.createElement("p", {
    "data-card-share-replay-note": true,
    className: "px-1 text-[11px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('戦った試合は、デッキを登録した人があとから見返せます(あなたの名前とアイコンが出ます)')), React.createElement("button", {
    type: "button",
    "data-card-share-reload": true,
    className: "w-full rounded-xl border border-white/15 bg-slate-900 py-2 text-[12px] font-black text-slate-200",
    onClick: () => {
      Audio_.fgSe.tap();
      void loadFoes();
    }
  }, "ほかの人を探す"))), mine !== undefined && !off && tab === 'mine' && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-card-share-mine": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: "text-[12px] font-bold text-slate-400"
  }, "登録中のデッキ"), mine ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "text-[15px] font-black text-white"
  }, mine.tactics.name || 'デッキ', React.createElement("small", {
    className: "ml-2 text-[11px] text-amber-200"
  }, `賢さ ${cardShareSmartText(mine.tactics)}`)), React.createElement("p", {
    "data-card-share-counts": true,
    className: "mt-1 text-[12px] font-bold text-sky-100 tabular-nums"
  }, "戦われた ", mine.battles, "回・そのうち勝った ", mine.deckWins, "回・借りられた ", mine.rents, "回"), React.createElement("button", {
    type: "button",
    "data-card-share-unregister": true,
    disabled: busy,
    className: "mt-2 rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 text-[12px] font-black text-slate-200 disabled:opacity-50",
    onClick: () => {
      Audio_.fgSe.tap();
      void unregister();
    }
  }, "登録をやめる")) : React.createElement("p", {
    className: "text-[13px] font-bold text-slate-300"
  }, "まだ登録していません")), React.createElement("div", {
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: "text-[12px] font-bold text-slate-400"
  }, "登録するデッキ"), React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1.5"
  }, list.map(d => React.createElement("button", {
    key: d.id,
    type: "button",
    "data-card-share-pick": d.id,
    className: chip(pick === d.id),
    onClick: () => {
      Audio_.fgSe.tap();
      setPick(d.id);
      setTactics(t => cardShareNormalizeTactics(t, d));
    }
  }, d.name))), picked && issues.length > 0 && React.createElement("p", {
    "data-card-share-issues": true,
    className: "mt-1 text-[12px] font-bold text-rose-200",
    style: JA_WRAP_STYLE
  }, jaWrap(issues[0]))), React.createElement("div", {
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: "text-[12px] font-bold text-slate-400"
  }, "戦い方(コンピューターが、この打ち方であなたのデッキを動かします)"), React.createElement("div", {
    "data-card-share-tactics": true,
    className: "mt-1 rounded-lg bg-black/30 p-2 text-[12px] font-bold text-slate-200",
    style: JA_WRAP_STYLE
  }, framesNow ? React.createElement(React.Fragment, null, React.createElement("div", null, `基本カード: ${framesNow.base.filter(Boolean).map(id => (cardTacticOf(id) || {}).name).join('・') || 'なし'}`), React.createElement("div", null, `セットした戦術カード: ${cardShareRowsCount(framesNow)}枚`), React.createElement("div", {
    className: "text-amber-200"
  }, `賢さ: ${cardShareSmartText({
    f: cardTacticPackFrames(framesNow)
  })}`)) : React.createElement("div", null, "読み込み中…"), onOpenTactics && React.createElement("button", {
    type: "button",
    "data-card-share-open-tactics": true,
    className: "mt-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-[12px] font-black text-slate-950",
    onClick: () => {
      Audio_.fgSe.tap();
      onOpenTactics();
    }
  }, "戦術カードを組む")), React.createElement("div", {
    className: "mt-2 text-[12px] font-bold text-slate-300"
  }, "切り札(出せるときは優先して使う・", CARD_SHARE_ACES_MAX, "枚まで)"), React.createElement("div", {
    "data-card-share-aces": true,
    className: "mt-1 flex max-h-[30vh] flex-wrap gap-1.5 overflow-y-auto"
  }, uniqueCards.map(no => React.createElement("button", {
    key: no,
    type: "button",
    "data-card-share-ace": no,
    className: chip(tactics.aces.includes(no)),
    onClick: () => toggleAce(no)
  }, cardName(no))))), React.createElement("p", {
    className: "px-1 text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('登録できるのは1組だけです。登録し直すと、前の登録と入れかわります。登録した端末でだけ、書きかえ・やめる・報酬の受け取りができます(端末を変えるときは、バックアップで引き継げます)')), msg && React.createElement("p", {
    "data-card-share-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg))), embedded && mine !== undefined && !off && tab === 'mine' && registerButton);
  const isRented = e => !!(rented && rented.ownerId === e.ownerId && rented.version === e.version);
  const detailNode = foeDetail ? React.createElement(CardShareDeckDetail, {
    entry: foeDetail,
    onClose: () => setFoeDetail(null),
    fight: {
      disabled: !onFight || fightIssues.length > 0,
      go: () => {
        if (onFight) onFight(foeDetail, cardShareFightLevel(foeDetail.tactics));
      }
    },
    rent: part !== 'fight' ? {
      disabled: busy || isRented(foeDetail),
      label: isRented(foeDetail) ? '借りています' : '借りる',
      go: () => {
        void rent(foeDetail);
      }
    } : null
  }) : null;
  if (embedded) return React.createElement("div", {
    "data-card-share": true,
    "data-card-share-part": part
  }, body, detailNode);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-share": true,
    "data-card-share-part": part,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: title,
    accent: "text-amber-200",
    onBack: onBack,
    note: part === 'fight' ? 'だれと戦うかを選びます' : '自分のデッキを1組登録すると、ほかのブリーダーが戦えます'
  }), headExtra, body, mine !== undefined && !off && tab === 'mine' && React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, registerButton), detailNode);
};
const cardShareVisible = () => {
  if (cardShareOpen()) return true;
  try {
    return typeof DEBUG_UNLOCK_KEY !== 'undefined' && localStorage.getItem(DEBUG_UNLOCK_KEY) === '1';
  } catch (_) {
    return false;
  }
};
let _cardShareIntent = null;
const cardShareIntentSet = v => {
  _cardShareIntent = v || null;
};
const cardShareIntentTake = () => {
  const v = _cardShareIntent;
  _cardShareIntent = null;
  return v;
};
const useCardShareEntry = (breederId, self = false) => {
  const [state, setState] = useState({
    loading: true,
    entry: null
  });
  useEffect(() => {
    let alive = true;
    void (async () => {
      const id = typeof breederId === 'string' && breederId ? breederId : self && typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      if (typeof id !== 'string' || !id) {
        if (alive) setState({
          loading: false,
          entry: null
        });
        return;
      }
      const r = await cardShareFetchMine(id).catch(() => null);
      if (alive) setState({
        loading: false,
        entry: r || null
      });
    })();
    return () => {
      alive = false;
    };
  }, [breederId, self]);
  return state;
};
const CARD_SHARE_TILE_CLASS = 'rounded-2xl border-2 border-amber-600/60 bg-indigo-950/50 p-2';
const CARD_SHARE_NAME_STYLE = {
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 3,
  overflow: 'hidden',
  ...JA_WRAP_STYLE
};
const CardShareDeckThumbs = ({
  entry
}) => {
  const db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null;
  return React.createElement("span", {
    className: "flex"
  }, [0, 1, 2].map(i => {
    const m = db && entry && cardMonsterOf(db, entry.deck.monsters[i]);
    return m ? React.createElement("img", {
      key: i,
      src: CARD_IMG(m.img),
      alt: m.name,
      className: `h-[46px] w-[33px] rounded-[4px] border border-white/70 object-cover shadow ${i ? '-ml-2' : ''}`
    }) : React.createElement("span", {
      key: i,
      className: `block h-[46px] w-[33px] rounded-[4px] bg-slate-700 ${i ? '-ml-2' : ''}`
    });
  }));
};
const CardShareDeckDetail = ({
  entry,
  onClose,
  fight = null,
  rent = null
}) => {
  const db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null;
  const t = cardShareNormalizeTactics(entry.tactics);
  const f = t.f ? cardTacticUnpackFrames(t.f) : null;
  const monOf = i => db && cardMonsterOf(db, entry.deck.monsters[i]) || null;
  const monName = i => (monOf(i) || {}).name || ['左のモンスター', '真ん中のモンスター', '右のモンスター'][i];
  const rareOf = m => !m || !m.variant ? '' : /別絵/.test(m.variant) ? 'レアキラ' : /キラ/.test(m.variant) ? 'キラ' : '';
  const lineOf = id => {
    const c = cardTacticOf(id) || {};
    return c.line || c.name || '?';
  };
  const rowText = r => `${lineOf(r.c)} → ${lineOf(r.a)}${r.on ? '' : '(休み)'}`;
  const kindOrder = ['pow', 'int', 'spe', 'dge', 'blk', 'fld'];
  const kindLabel = {
    pow: 'ちから',
    int: 'かしこさ',
    spe: '特殊',
    dge: '回避',
    blk: '防御',
    fld: '全体'
  };
  const counts = {};
  (entry.deck.cards || []).forEach(no => {
    counts[no] = (counts[no] || 0) + 1;
  });
  const cardRows = Object.entries(counts).map(([no, n]) => ({
    no,
    n,
    c: db && cardOf(db, no) || null
  })).sort((a, b) => kindOrder.indexOf((a.c || {}).kind) - kindOrder.indexOf((b.c || {}).kind) || String((a.c || {}).name || a.no).localeCompare(String((b.c || {}).name || b.no), 'ja'));
  const who = c => !c ? '' : c.user === 'breeder' ? 'ブリーダー' : c.user === 'any' ? '全員' : '';
  const [record, setRecord] = useState(undefined);
  useEffect(() => {
    let alive = true;
    void cardShareRecordOf(entry.ownerId).then(r => {
      if (alive) setRecord(r);
    }).catch(() => {
      if (alive) setRecord(null);
    });
    return () => {
      alive = false;
    };
  }, [entry.ownerId]);
  const losses = Math.max(0, (entry.battles || 0) - (entry.deckWins || 0));
  const dayText = ms => {
    if (!Number.isFinite(ms) || ms <= 0) return '';
    const d = new Date(ms + 9 * 3600 * 1000);
    return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  };
  return React.createElement("div", {
    "data-card-share-deck-detail": true,
    className: "fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-3 sm:items-center",
    style: cardSafePad('.75rem'),
    onClick: onClose
  }, React.createElement("div", {
    className: "max-h-[86vh] w-full max-w-[440px] overflow-y-auto rounded-2xl border-2 border-amber-600/60 bg-slate-950 p-3",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, entry.icon ? React.createElement("span", {
    className: "shrink-0 text-[24px] leading-none"
  }, cardIconNode(entry.icon, 28)) : null, React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    "data-card-share-detail-name": true,
    className: "block text-[15px] font-black leading-tight text-white",
    style: JA_WRAP_STYLE
  }, jaWrap(entry.name || 'ブリーダー')), React.createElement("small", {
    "data-card-share-detail-deck": true,
    className: "block text-[12px] font-black text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`「${t.name || 'デッキ'}」`)))), React.createElement("div", {
    "data-card-share-detail-mons": true,
    className: "mt-2 grid grid-cols-3 gap-1.5"
  }, [0, 1, 2].map(i => {
    const m = monOf(i);
    const rare = rareOf(m);
    return React.createElement("div", {
      key: i,
      className: "flex min-w-0 flex-col items-center rounded-lg bg-black/30 p-1"
    }, m ? React.createElement("img", {
      src: CARD_IMG(m.img),
      alt: m.name,
      loading: "lazy",
      className: "aspect-[5/7] w-full rounded-[5px] object-cover"
    }) : React.createElement("span", {
      className: "block aspect-[5/7] w-full rounded-[5px] bg-slate-700"
    }), React.createElement("span", {
      className: "mt-0.5 w-full text-center text-[11px] font-black leading-tight text-white",
      style: JA_WRAP_STYLE
    }, jaWrap(monName(i))), rare && React.createElement("span", {
      "data-card-share-detail-rare": rare,
      className: "mt-0.5 rounded bg-amber-300 px-1 text-[10px] font-black text-slate-950"
    }, rare));
  })), React.createElement("div", {
    "data-card-share-detail-stats": true,
    className: "mt-2 rounded-lg bg-black/30 p-2 text-[12px] font-bold text-sky-100 tabular-nums",
    style: JA_WRAP_STYLE
  }, React.createElement("b", {
    className: "block text-[12px] text-amber-100"
  }, "戦績"), jaWrap(entry.battles ? `戦われた ${entry.battles}回・このデッキの ${entry.deckWins}勝${losses}敗(勝ち ${Math.round(entry.deckWins / entry.battles * 100)}%)` : 'まだ戦われていません'), entry.rents > 0 && React.createElement("span", {
    className: "block"
  }, `借りられた ${entry.rents}回`), entry.battles > 0 && React.createElement("div", {
    "data-card-share-detail-record": record === undefined ? 'loading' : record ? record.length : 'none',
    className: "mt-1 text-[11px]"
  }, React.createElement("span", {
    className: "block text-slate-400"
  }, "最近の試合(新しい順)"), record === undefined ? React.createElement("span", {
    className: "block text-slate-400"
  }, "読み込み中…") : !record || !record.length ? React.createElement("span", {
    className: "block text-slate-400"
  }, "まだ記録がありません") : React.createElement("span", {
    className: "mt-0.5 flex flex-wrap gap-1"
  }, record.map((r, i) => React.createElement("span", {
    key: i,
    "data-card-share-detail-record-row": r.deckWon ? 'won' : 'lost',
    className: `rounded px-1 py-0.5 font-black ${r.deckWon ? 'bg-emerald-500/25 text-emerald-100' : 'bg-rose-500/25 text-rose-100'}`
  }, `${dayText(r.at)} ${r.deckWon ? '勝ち' : '負け'}`))))), React.createElement("div", {
    className: "mt-2 rounded-lg bg-black/30 p-2 text-[11.5px] text-slate-200",
    style: JA_WRAP_STYLE
  }, React.createElement("b", {
    "data-card-share-detail-smart": cardShareSmartLevel(t),
    className: "block text-[13px] text-amber-200"
  }, jaWrap(`賢さ ${cardShareSmartText(t)}`)), f && React.createElement("div", {
    className: "mt-0.5"
  }, jaWrap(`基本の型: ${f.base.filter(Boolean).map(id => (cardTacticOf(id) || {}).name).join('・') || 'なし'}`)), t.aces.length > 0 && React.createElement("div", {
    className: "mt-0.5"
  }, jaWrap(`切り札: ${t.aces.map(no => (db && cardOf(db, no) || {}).name || no).join('・')}`)), f && React.createElement("div", {
    className: "mt-1 space-y-1"
  }, React.createElement("b", {
    className: "block text-[12px] text-amber-100"
  }, "セットした戦術カード(上から順に見て、当てはまったもの)"), [...f.mons.map((rows, i) => [monName(i), rows]), ['ブリーダー', f.breeder]].map(([label, rows]) => React.createElement("div", {
    key: label
  }, React.createElement("b", {
    className: "text-amber-100"
  }, label), rows.length ? rows.map((r, j) => React.createElement("div", {
    key: j
  }, jaWrap(`${j + 1}. ${rowText(r)}`))) : React.createElement("div", {
    className: "text-slate-400"
  }, "(なし)"))))), React.createElement("div", {
    "data-card-share-detail-cards": entry.deck.cards.length,
    className: "mt-2 rounded-lg bg-black/30 p-2"
  }, React.createElement("b", {
    className: "block text-[12px] font-black text-amber-100"
  }, `デッキのカード(${entry.deck.cards.length}枚)`), React.createElement("div", {
    className: "mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11.5px] font-bold text-slate-200"
  }, cardRows.map(({
    no,
    n,
    c
  }) => React.createElement("div", {
    key: no,
    "data-card-share-detail-card": no,
    className: "flex min-w-0 items-baseline gap-1"
  }, React.createElement("span", {
    className: "shrink-0 text-[10px] text-slate-400"
  }, kindLabel[(c || {}).kind] || ''), React.createElement("span", {
    className: "min-w-0 flex-1",
    style: JA_WRAP_STYLE
  }, jaWrap(`${(c || {}).name || no}${who(c) ? `(${who(c)})` : ''}`)), React.createElement("span", {
    className: "shrink-0 tabular-nums text-amber-200"
  }, `×${n}`))))), (fight || rent) && React.createElement("div", {
    className: "mt-3 flex gap-2"
  }, fight && React.createElement("button", {
    type: "button",
    "data-card-share-detail-fight": true,
    disabled: fight.disabled,
    onClick: () => {
      onClose();
      fight.go();
    },
    className: "mh-button mh-button-primary min-h-[44px] flex-1 rounded-xl text-[14px] font-black disabled:opacity-50"
  }, "戦う"), rent && React.createElement("button", {
    type: "button",
    "data-card-share-detail-rent": true,
    disabled: rent.disabled,
    onClick: () => {
      onClose();
      rent.go();
    },
    className: "min-h-[44px] flex-1 rounded-xl border border-emerald-300/50 bg-slate-900 text-[13px] font-black text-emerald-100 disabled:opacity-50"
  }, rent.label)), React.createElement("button", {
    type: "button",
    "data-card-share-deck-detail-close": true,
    onClick: onClose,
    className: "mt-2 w-full rounded-xl bg-slate-800 py-2 text-[13px] font-black text-white"
  }, "閉じる")));
};
const CardShareDeckTile = ({
  mode = 'self',
  breederId = null,
  onOpen = null
}) => {
  const self = mode === 'self';
  const {
    loading,
    entry
  } = useCardShareEntry(breederId, self);
  const [detail, setDetail] = useState(false);
  if (!self && (loading || !entry)) return null;
  const t = entry ? cardShareNormalizeTactics(entry.tactics) : null;
  const head = React.createElement("small", {
    className: "block text-[10px] font-black text-amber-300"
  }, "バトルカードのデッキ");
  const tile = self ? React.createElement("button", {
    type: "button",
    "data-profile-show": "card-deck",
    "data-quick-avoid": true,
    "data-card-share-tile": "self",
    onClick: () => {
      if (onOpen) {
        Audio_.fgSe.tap();
        onOpen();
      }
    },
    className: `${CARD_SHARE_TILE_CLASS} block w-full text-left active:scale-[.98]`
  }, head, loading ? React.createElement("span", {
    className: "mt-2 block text-[12px] font-bold text-slate-400"
  }, "読み込み中…") : entry ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "mt-1.5 block"
  }, React.createElement(CardShareDeckThumbs, {
    entry: entry
  })), React.createElement("b", {
    "data-card-share-tile-name": true,
    className: "mt-1 block break-words text-[13px] font-black leading-tight text-white",
    style: CARD_SHARE_NAME_STYLE
  }, jaWrap(t.name || 'デッキ')), React.createElement("small", {
    className: "block text-[11px] font-black text-pink-300"
  }, cardShareSmartText(t).split('(')[0])) : React.createElement(React.Fragment, null, React.createElement("span", {
    className: "mt-2 block text-[13px] font-black text-slate-300"
  }, "登録していません"), React.createElement("small", {
    className: "block text-[10px] font-bold text-slate-400"
  }, "押すとデッキ登録へ"))) : React.createElement("div", {
    "data-profile-show": "card-deck",
    "data-quick-avoid": true,
    "data-card-share-tile": "friend",
    className: CARD_SHARE_TILE_CLASS
  }, head, React.createElement("span", {
    className: "mt-1.5 block"
  }, React.createElement(CardShareDeckThumbs, {
    entry: entry
  })), React.createElement("b", {
    "data-card-share-tile-name": true,
    className: "mt-1 block break-words text-[13px] font-black leading-tight text-white",
    style: CARD_SHARE_NAME_STYLE
  }, jaWrap(t.name || 'デッキ')), React.createElement("small", {
    className: "block text-[11px] font-black text-pink-300"
  }, cardShareSmartText(t).split('(')[0]), React.createElement("button", {
    type: "button",
    "data-card-share-tile-detail": true,
    onClick: () => {
      Audio_.fgSe.tap();
      setDetail(true);
    },
    className: "mt-0.5 text-[11px] font-black text-pink-200"
  }, `${entry.battles}戦 ${entry.deckWins}勝 詳細 ›`));
  if (self) return tile;
  return React.createElement("div", {
    "data-card-share-tile-wrap": true
  }, tile, detail && React.createElement(CardShareDeckDetail, {
    entry: entry,
    onClose: () => setDetail(false)
  }));
};
const CardShareDeckActions = ({
  breederId,
  onGo = null
}) => {
  const {
    entry
  } = useCardShareEntry(breederId, false);
  const [msg, setMsg] = useState('');
  if (!entry) return null;
  const rent = async () => {
    if (typeof cardRentedDeckSet !== 'function') return;
    setMsg((await cardRentedDeckSet(entry)) ? 'このデッキを借りました。フリー対戦の前のデッキ選びで使えます' : 'この端末に保存できなかったため、借りられませんでした');
  };
  return React.createElement("div", {
    "data-card-share-tile-actions": true
  }, React.createElement("div", {
    className: "flex gap-2"
  }, onGo && React.createElement("button", {
    type: "button",
    "data-card-share-tile-fight": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onGo({
        kind: 'fight',
        entry
      });
    },
    className: "mh-button mh-button-primary min-h-[44px] flex-1 rounded-xl text-[13px] font-black"
  }, "このデッキと戦う"), React.createElement("button", {
    type: "button",
    "data-card-share-tile-rent": true,
    onClick: () => {
      Audio_.fgSe.tap();
      void rent();
    },
    className: "min-h-[44px] flex-1 rounded-xl border-2 border-amber-600/60 bg-indigo-950/50 text-[13px] font-black text-white"
  }, "借りる")), msg && React.createElement("p", {
    "data-card-share-tile-msg": true,
    className: "mt-1.5 rounded-lg bg-slate-950 p-1.5 text-[12px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, msg));
};
const CardDeckReplays = ({
  onBack,
  onOpenDeck,
  onOpenTour,
  known = null
}) => {
  const [tab, setTab] = useState('all');
  const [items, setItems] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let alive = true;
    void (async () => {
      const selfId = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      const out = [];
      if (typeof selfId === 'string') {
        const rows = await cardShareReplaysOf(selfId).catch(() => null);
        (rows || []).forEach(r => out.push({
          key: `d${r.slot}-${r.at}`,
          kind: 'free',
          name: r.name,
          icon: r.icon,
          frame: r.frame,
          at: r.at,
          won: r.deckWon,
          old: r.old,
          sub: `${typeof cardReplayWhen === 'function' ? cardReplayWhen(r.at) : ''}${r.turns ? `・ターン${r.turns}まで` : ''}`,
          title: `フリー対戦 ${typeof cardReplayWhen === 'function' ? cardReplayWhen(r.at) : ''}`.trim(),
          open: title => onOpenDeck(selfId, r.slot, {
            title
          })
        }));
        const tours = typeof cardTourFetchList === 'function' ? await cardTourFetchList().catch(() => null) : null;
        for (const t of (tours || []).filter(x => x.status !== 'entry').slice(0, 6)) {
          const view = await cardTourFetchView(t.id, selfId).catch(() => null);
          if (!view) continue;
          const now = Date.now();
          view.matches.filter(m => m.winner !== null && m.visibleAt <= now).forEach(m => {
            const seats = cardTourStageSeats(view, m.stage, m.grp);
            const A = seats.find(e => cardTourSeatKey(e, m.stage) === m.a),
              B = seats.find(e => cardTourSeatKey(e, m.stage) === m.b);
            const side = A && A.mine ? 0 : B && B.mine ? 1 : -1;
            if (side < 0) return;
            const foe = side === 0 ? B : A;
            const label = `${t.name} ${m.stage === 'final' ? '頂上決戦' : `第${m.day + 1}試合`}`;
            out.push({
              key: `t${m.id}`,
              kind: 'tour',
              name: foe ? cardTourNameOf(foe, known) : 'ブリーダー',
              icon: null,
              frame: null,
              at: m.visibleAt,
              won: m.winner === side,
              old: false,
              sub: label,
              title: label,
              open: title => onOpenTour(m.id, title)
            });
          });
        }
      }
      out.sort((x, y) => y.at - x.at);
      if (alive) setItems(out);
    })();
    return () => {
      alive = false;
    };
  }, []);
  const shown = (items || []).filter(x => tab === 'all' || x.kind === tab);
  const open = async x => {
    if (busy) return;
    Audio_.fgSe.tap();
    setBusy(true);
    setMsg('');
    let ok = false;
    try {
      ok = await x.open(x.title);
    } catch (_) {
      ok = false;
    }
    setBusy(false);
    if (ok === false) setMsg('この試合は、いまは見返せません。時間をおいて開き直してください');
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-deck-replays": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "戦われた試合",
    accent: "text-amber-200",
    onBack: onBack,
    note: `登録中のデッキが戦った試合。フリー対戦は新しい${CARD_SHARE_REPLAY_SLOTS}試合まで`
  }), React.createElement("div", {
    className: "mb-2 grid shrink-0 grid-cols-3 gap-1.5",
    role: "tablist"
  }, [['all', '全部'], ['free', 'フリー対戦'], ['tour', '大会']].map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    role: "tab",
    "aria-selected": tab === k,
    "data-card-deck-replays-tab": k,
    onClick: () => {
      Audio_.fgSe.tap();
      setTab(k);
    },
    className: `min-h-[40px] rounded-xl border text-[13px] font-black ${tab === k ? 'border-amber-300 bg-amber-500/25 text-amber-50' : 'border-white/10 bg-slate-900/80 text-slate-300'}`
  }, label))), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-1.5 pb-4`
  }, msg && React.createElement("p", {
    "data-card-deck-replays-note": true,
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 px-2 py-1.5 text-[12px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(msg)), items === null && React.createElement("div", {
    className: "py-6 text-center text-[13px] font-bold text-slate-400"
  }, "読み込み中…"), items && shown.length > 0 && (() => {
    const won = shown.filter(x => x.won).length;
    return React.createElement("p", {
      "data-card-deck-replays-total": `${won}-${shown.length - won}`,
      className: "rounded-xl border border-white/10 bg-black/30 px-2 py-1.5 text-[12px] font-black text-sky-100 tabular-nums",
      style: JA_WRAP_STYLE
    }, jaWrap(`このデッキの戦績: ${shown.length}試合 ${won}勝${shown.length - won}敗(勝ち ${Math.round(won / shown.length * 100)}%)`));
  })(), items && !shown.length && React.createElement("div", {
    "data-card-deck-replays-empty": true,
    className: "py-6 text-center text-[13px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('まだ記録がありません。ほかのブリーダーがあなたのデッキと戦うと、ここに残ります')), shown.map(x => React.createElement("button", {
    key: x.key,
    type: "button",
    "data-card-deck-replays-row": x.kind,
    disabled: busy,
    onClick: () => {
      void open(x);
    },
    className: "flex w-full items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 px-2 py-1.5 text-left disabled:opacity-60"
  }, React.createElement("span", {
    className: "block h-[38px] w-[38px] shrink-0 overflow-hidden rounded-xl bg-black/40"
  }, x.kind === 'tour' ? React.createElement("span", {
    className: "grid h-full w-full place-items-center text-[20px]"
  }, "🏆") : typeof CardPvpAvatar === 'function' ? React.createElement(CardPvpAvatar, {
    icon: x.icon || '🙂',
    frame: x.frame,
    className: "h-full w-full"
  }) : React.createElement("span", {
    className: "text-[20px]"
  }, "🙂")), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: "flex items-center gap-1.5"
  }, React.createElement("b", {
    className: "min-w-0 truncate text-[14px] font-black text-white"
  }, x.name), React.createElement("span", {
    className: `shrink-0 rounded-md px-1.5 text-[10px] font-black ${x.kind === 'tour' ? 'bg-amber-500/30 text-amber-100' : 'bg-emerald-500/25 text-emerald-100'}`
  }, x.kind === 'tour' ? '大会' : 'フリー'), x.old && React.createElement("span", {
    className: "shrink-0 rounded-md bg-slate-700 px-1.5 text-[10px] font-black text-slate-200"
  }, "前の登録")), React.createElement("small", {
    className: "block truncate text-[11px] font-bold text-slate-400"
  }, x.sub)), React.createElement("span", {
    className: "shrink-0 text-right"
  }, React.createElement("b", {
    className: `block text-[13px] font-black ${x.won ? 'text-orange-400' : 'text-sky-400'}`
  }, x.won ? '勝ち' : '負け'), React.createElement("small", {
    className: "text-[10px] font-bold text-slate-400"
  }, "見返す ›")))), React.createElement("p", {
    className: "px-1 text-[11px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('「勝ち」「負け」は、あなたの登録デッキから見た結果です。見返しは戦った人の画面と同じ並びで、上があなたのデッキです'))));
};
const CARD_TACTICS_KEY = 'mh_card_tactics_v1';
const CARD_LEVEL_KEY = 'mh_card_level_v1';
const cardTacticsOpen = () => true;
const cardLevelNeed = lv => playerRankNeed(lv);
const CARD_LEVEL_XP = Object.freeze({
  easy: {
    win: 6,
    lose: 2
  },
  normal: {
    win: 8,
    lose: 3
  },
  hard: {
    win: 10,
    lose: 4
  },
  expert: {
    win: 14,
    lose: 5
  },
  master: {
    win: 18,
    lose: 6
  },
  pvp: {
    win: 60,
    lose: 20
  },
  firstWin: 30
});
const CARD_LEVEL_FRAMES = Object.freeze([{
  at: 1,
  base: 1,
  breeder: 1,
  mon: 2
}, {
  at: 5,
  mon: 3
}, {
  at: 10,
  base: 2
}, {
  at: 15,
  breeder: 2,
  mon: 4
}, {
  at: 20,
  breeder: 3
}, {
  at: 25,
  mon: 5
}, {
  at: 30,
  base: 3
}]);
const cardLevelFrames = lv => CARD_LEVEL_FRAMES.filter(x => lv >= x.at).reduce((a, x) => ({
  ...a,
  ...Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'at'))
}), {});
const cardLevelFrameText = (f, done = true) => {
  const parts = [];
  if (f.base) parts.push(`基本カードを${f.base}枚`);
  if (f.breeder) parts.push(`ブリーダーの戦術カードを${f.breeder}枚`);
  if (f.mon) parts.push(f.breeder ? `モンスターごとに${f.mon}枚まで` : `モンスターごとに戦術カードを${f.mon}枚まで`);
  return `${parts.join('・')}セットできるように${done ? 'なった' : 'なる'}`;
};
const cardLevelNextFrame = lv => CARD_LEVEL_FRAMES.find(x => x.at > lv) || null;
const CARD_RANK_PACK_TICKETS = 1;
const cardRankRewardOf = lv => ({
  point: playerRankBeatPointsFor(lv),
  tickets: lv % 5 === 0 ? CARD_RANK_PACK_TICKETS : 0
});
const cardRankRewardText = lv => {
  const r = cardRankRewardOf(lv);
  return `ビートP ${r.point.toLocaleString()}${r.tickets ? `・カードパック券 ${r.tickets}枚` : ''}`;
};
const cardLevelSafeXp = xp => {
  const n = Number(xp);
  return Number.isFinite(n) ? Math.min(Math.max(0, Math.floor(n)), Number.MAX_SAFE_INTEGER) : 0;
};
const cardLevelInfo = xp => {
  const r = playerRankInfo(cardLevelSafeXp(xp));
  return {
    level: r.rank,
    into: r.into,
    need: r.need
  };
};
const cardNormalizeLevel = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const got = Array.isArray(r.got) ? [...new Set(r.got.filter(n => Number.isInteger(n) && n > 1))].sort((a, b) => a - b) : [];
  return {
    v: 1,
    xp: cardLevelSafeXp(r.xp),
    day: typeof r.day === 'string' ? r.day.slice(0, 10) : '',
    dayWin: r.dayWin === true,
    got
  };
};
const cardLevelXpOf = ({
  kind,
  level,
  outcome
}) => {
  if (outcome !== 'win' && outcome !== 'lose') return 0;
  const t = kind === 'pvp' ? CARD_LEVEL_XP.pvp : CARD_LEVEL_XP[level];
  return t ? t[outcome] : 0;
};
const cardLevelAfter = (prev, {
  kind,
  level,
  outcome,
  today: today0,
  auto = false,
  mult = 1,
  event = 1
}) => {
  const cur = cardNormalizeLevel(prev);
  const today = cardDayCarry(cur.day, today0);
  const lv0 = cardLevelInfo(cur.xp).level;
  const base0 = auto ? Math.floor(cardLevelXpOf({
    kind,
    level,
    outcome
  }) / 2) : cardLevelXpOf({
    kind,
    level,
    outcome
  });
  const baseRoom = !auto && Number.isFinite(mult) && mult > 1 && base0 > 0 ? Math.round(base0 * mult) : base0;
  const ev = Number.isFinite(event) && event > 1 ? event : 1;
  const base = ev > 1 && base0 > 0 ? Math.round(base0 * (baseRoom > base0 ? mult : 1) * ev) : baseRoom;
  if (!base) return {
    next: cur,
    tickets: 0,
    points: 0,
    add: 0,
    from: lv0,
    to: lv0,
    xp: cur.xp,
    parts: [],
    gains: []
  };
  const sameDay = cur.day === today;
  const first = !auto && outcome === 'win' && !(sameDay && cur.dayWin);
  const add = base + (first ? CARD_LEVEL_XP.firstWin : 0);
  const parts = [{
    label: outcome === 'win' ? '勝ち' : '負け',
    xp: base0
  }, ...(baseRoom > base0 ? [{
    label: `カード部屋の助手と対戦(${typeof CARD_LIFE_UP_LABEL !== 'undefined' ? CARD_LIFE_UP_LABEL : '倍'})`,
    xp: baseRoom - base0
  }] : []), ...(base > baseRoom ? [{
    label: `${typeof CARD_EVENT_BONUS !== 'undefined' ? CARD_EVENT_BONUS.name : 'イベント'}(${typeof CARD_EVENT_BONUS !== 'undefined' ? CARD_EVENT_BONUS.label : '倍'})`,
    xp: base - baseRoom
  }] : []), ...(first ? [{
    label: 'その日初めての勝ち',
    xp: CARD_LEVEL_XP.firstWin
  }] : [])];
  const xp = cardLevelSafeXp(cur.xp + add);
  const to = cardLevelInfo(xp).level;
  const got = [...cur.got];
  let tickets = 0,
    points = 0;
  for (let lv = lv0 + 1; lv <= to; lv++) {
    if (got.includes(lv)) continue;
    const r = cardRankRewardOf(lv);
    got.push(lv);
    points += r.point;
    tickets += r.tickets;
  }
  const gains = [...(points ? [{
    icon: '💰',
    text: `ビートP ${points.toLocaleString()}`
  }] : []), ...(tickets ? [{
    icon: '🎟️',
    text: `カードパック券 ×${tickets}`
  }] : []), ...CARD_LEVEL_FRAMES.filter(f => f.at > lv0 && f.at <= to).map(f => ({
    icon: '🧠',
    text: cardLevelFrameText(f)
  }))];
  const dayNext = auto ? {
    day: cur.day,
    dayWin: cur.dayWin
  } : {
    day: today,
    dayWin: sameDay && cur.dayWin || outcome === 'win'
  };
  return {
    next: {
      ...cur,
      xp,
      ...dayNext,
      got
    },
    tickets,
    points,
    add,
    from: lv0,
    to,
    xp,
    parts,
    gains
  };
};
const cardTacticsInt = (n, max = 1e9) => Number.isFinite(Number(n)) ? Math.min(max, Math.max(0, Math.floor(Number(n)))) : 0;
const cardNormalizeTactics = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const own = {};
  if (r.own && typeof r.own === 'object' && !Array.isArray(r.own)) Object.entries(r.own).forEach(([id, n]) => {
    const k = cardTacticsInt(n, 999);
    if (id && id.length <= 64 && k > 0) {
      const c = cardTacticCanonId(id);
      own[c] = Math.min(999, (own[c] || 0) + k);
    }
  });
  return {
    v: 1,
    own,
    frames: cardTacticNormalizeFrames(r.frames),
    shards: cardTacticsInt(r.shards),
    tickets: cardTacticsInt(r.tickets),
    pulls: cardTacticsInt(r.pulls),
    dry: cardTacticsInt(r.dry, 99)
  };
};
const cardTacticsOwns = (t, id) => CARD_TACTIC_START.includes(id) || (t && t.own && t.own[id] || 0) > 0;
const cardTacticsFramesForBattle = (t, lv) => {
  const f = cardTacticNormalizeFrames(t && t.frames);
  const n = cardLevelFrames(lv);
  const owns = id => cardTacticsOwns(t, id);
  const rows = (list, max) => list.filter(r => owns(r.c) && owns(r.a)).slice(0, max);
  return {
    base: f.base.map((id, i) => id && i < n.base && owns(id) ? id : null),
    breeder: rows(f.breeder, n.breeder),
    mons: f.mons.map(list => rows(list, n.mon))
  };
};
const CARD_TACTICS_PULL = Object.freeze({
  n: 8,
  price: 300,
  bundle: Object.freeze({
    n: 5,
    price: 1350
  }),
  pityAt: 7
});
const CARD_TACTICS_RATE = Object.freeze([['N', 0.7], ['R', 0.25], ['SR', 0.05]]);
const CARD_TACTICS_SHARD_COST = 10;
const cardTacticsPool = r => CARD_TACTIC_CARDS.filter(c => c.r === r && !c.start);
const cardTacticsPrice = count => count === CARD_TACTICS_PULL.bundle.n ? CARD_TACTICS_PULL.bundle.price : CARD_TACTICS_PULL.price * count;
const cardTacticsPullOnce = (t, rand = Math.random) => {
  let cur = t;
  const cards = [];
  const pity = cur.dry >= CARD_TACTICS_PULL.pityAt;
  for (let k = 0; k < CARD_TACTICS_PULL.n; k++) {
    let r = 'N';
    if (pity && k === CARD_TACTICS_PULL.n - 1) r = 'SR';else {
      const x = rand();
      let acc = 0;
      for (const [q, p] of CARD_TACTICS_RATE) {
        acc += p;
        if (x < acc) {
          r = q;
          break;
        }
      }
    }
    const pool = cardTacticsPool(r);
    const card = pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
    const dup = cardTacticsOwns(cur, card.id);
    cur = {
      ...cur,
      own: {
        ...cur.own,
        [card.id]: Math.min(999, (cur.own[card.id] || 0) + 1)
      },
      shards: cur.shards + (dup ? 1 : 0)
    };
    cards.push({
      id: card.id,
      r: card.r,
      dup
    });
  }
  const sr = cards.some(c => c.r === 'SR');
  return {
    next: {
      ...cur,
      pulls: cur.pulls + 1,
      dry: sr ? 0 : cur.dry + 1
    },
    cards
  };
};
const cardTacticsPull = (t, count, {
  payWith = 'point',
  point = 0
} = {}, rand = Math.random) => {
  if (!Number.isInteger(count) || count < 1) return null;
  const cost = payWith === 'ticket' ? 0 : cardTacticsPrice(count);
  if (payWith === 'ticket' ? t.tickets < count : point < cost) return null;
  let cur = payWith === 'ticket' ? {
    ...t,
    tickets: t.tickets - count
  } : t;
  const packs = [];
  for (let i = 0; i < count; i++) {
    const one = cardTacticsPullOnce(cur, rand);
    cur = one.next;
    packs.push(one.cards);
  }
  return {
    next: cur,
    packs,
    cost
  };
};
const cardTacticsExchange = (t, id) => {
  const c = cardTacticOf(id);
  if (!c || cardTacticsOwns(t, id) || t.shards < CARD_TACTICS_SHARD_COST) return null;
  return {
    ...t,
    own: {
      ...t.own,
      [id]: 1
    },
    shards: t.shards - CARD_TACTICS_SHARD_COST
  };
};
const cardTacticsLoad = async () => {
  let rawT = null,
    rawL = null;
  try {
    [rawT, rawL] = await Promise.all([storeGet(CARD_TACTICS_KEY, null), storeGet(CARD_LEVEL_KEY, null)]);
  } catch (_) {}
  const level = cardNormalizeLevel(rawL);
  return {
    tactics: cardNormalizeTactics(rawT),
    level,
    info: cardLevelInfo(level.xp),
    rawT,
    rawL
  };
};
const CARD_TACTICS_DECK_KEY = 'mh_card_tactics_by_deck_v1';
const CARD_TACTICS_DECK_MAX = 40;
const cardTacticsDeckIdOk = id => typeof id === 'string' && id.length > 0 && id.length <= 64;
const cardTacticsDeckNormalize = raw => {
  const decks = {};
  const src = raw && typeof raw === 'object' && raw.decks && typeof raw.decks === 'object' && !Array.isArray(raw.decks) ? raw.decks : {};
  Object.keys(src).filter(cardTacticsDeckIdOk).forEach(id => {
    const e = src[id];
    if (!e || typeof e !== 'object' || !e.frames || typeof e.frames !== 'object') return;
    decks[id] = {
      frames: cardTacticNormalizeFrames(e.frames),
      aces: Array.isArray(e.aces) ? e.aces.filter(x => typeof x === 'string' && x.length <= 16).slice(0, CARD_SHARE_ACES_MAX) : null,
      at: Number.isFinite(e.at) && e.at > 0 ? e.at : 0
    };
  });
  return {
    v: 1,
    decks
  };
};
const cardTacticsDeckLoad = async () => {
  let raw = null;
  try {
    raw = await storeGet(CARD_TACTICS_DECK_KEY, null);
  } catch (_) {}
  return {
    raw,
    box: cardTacticsDeckNormalize(raw)
  };
};
const cardTacticsFramesOfDeck = (box, tactics, deckId) => {
  const e = box && cardTacticsDeckIdOk(deckId) ? box.decks[deckId] : null;
  return cardTacticNormalizeFrames(e ? e.frames : tactics && tactics.frames);
};
const cardTacticsAcesOfDeck = (box, deckId) => {
  const e = box && cardTacticsDeckIdOk(deckId) ? box.decks[deckId] : null;
  return e && Array.isArray(e.aces) ? e.aces.slice() : null;
};
const cardTacticsDeckEntry = (loaded, deckId, frames, {
  aces,
  seed = null
} = {}) => {
  if (!cardTacticsDeckIdOk(deckId)) return null;
  const box = cardTacticsDeckNormalize(loaded && loaded.raw);
  const decks = {
    ...box.decks
  };
  const now = Date.now();
  if (!(loaded && loaded.raw) && seed && Array.isArray(seed.ids)) {
    seed.ids.filter(id => cardTacticsDeckIdOk(id) && id !== deckId && !decks[id]).forEach((id, i) => {
      decks[id] = {
        frames: cardTacticNormalizeFrames(seed.frames),
        aces: null,
        at: now - 1000 - i
      };
    });
  }
  const before = decks[deckId];
  decks[deckId] = {
    frames: cardTacticNormalizeFrames(frames),
    aces: aces === undefined ? before ? before.aces : null : Array.isArray(aces) ? aces.slice(0, CARD_SHARE_ACES_MAX) : null,
    at: now
  };
  const keep = Object.keys(decks).sort((a, b) => decks[b].at - decks[a].at).slice(0, CARD_TACTICS_DECK_MAX);
  return {
    key: CARD_TACTICS_DECK_KEY,
    before: loaded ? loaded.raw : null,
    next: {
      v: 1,
      decks: Object.fromEntries(keep.map(id => [id, decks[id]]))
    }
  };
};
const cardTacticsAutoOf = async (db, deck) => {
  if (!deck) return null;
  const [d, byDeck] = await Promise.all([cardTacticsLoad(), cardTacticsDeckLoad()]);
  const frames = cardTacticsFramesOfDeck(byDeck.box, d.tactics, deck.id);
  const f = cardTacticPackFrames(cardTacticsFramesForBattle({
    ...d.tactics,
    frames
  }, d.info.level));
  const kept = cardTacticsAcesOfDeck(byDeck.box, deck.id);
  const aces = kept && kept.length ? kept : typeof cardRegAutoAces === 'function' ? cardRegAutoAces(db, deck) : [];
  return cardShareNormalizeTactics({
    name: deck.name,
    habit: cardShareMainHabit(cardTacticUnpackFrames(f), 'kyuko'),
    aces,
    f
  }, deck);
};
const CARD_AUTO_REWARD_KEY = 'mh_card_auto_reward_v1';
const CARD_AUTO_REWARD_DAY_MAX = 3;
const CARD_AUTO_REWARD_RESET_DAY = '2026-11-07';
const CARD_AUTO_REWARD_RESET_MARK = '20261107';
const CARD_AUTO_REWARD_EXTRA_MAX = 20;
const cardAutoRewardNormalize = (raw, today) => {
  const day = raw && typeof raw === 'object' && typeof raw.day === 'string' ? raw.day : '';
  let n = raw && Number.isInteger(raw.n) && raw.n >= 0 && raw.n < 10000 ? raw.n : 0;
  if (day === CARD_AUTO_REWARD_RESET_DAY && today === CARD_AUTO_REWARD_RESET_DAY && raw.r !== CARD_AUTO_REWARD_RESET_MARK) n = 0;
  const extra = raw && Number.isInteger(raw.extra) && raw.extra >= 0 && raw.extra <= CARD_AUTO_REWARD_EXTRA_MAX ? raw.extra : 0;
  return {
    day: today,
    n: day === today ? n : 0,
    extra: day === today ? extra : 0
  };
};
const cardAutoRewardLoad = async () => {
  let raw = null;
  try {
    raw = await storeGet(CARD_AUTO_REWARD_KEY, null);
  } catch (_) {}
  const today = typeof cardTodayJst === 'function' ? cardTodayJst() : '';
  const c = cardAutoRewardNormalize(raw, today);
  return {
    raw,
    today: c.day,
    n: c.n,
    extra: c.extra,
    left: Math.max(0, CARD_AUTO_REWARD_DAY_MAX + c.extra - c.n),
    extraLeft: Math.max(0, CARD_AUTO_REWARD_EXTRA_MAX - c.extra)
  };
};
const cardAutoRewardValue = (loaded, {
  n,
  extra
}) => ({
  v: 1,
  day: loaded.today,
  n,
  ...(extra > 0 ? {
    extra
  } : {}),
  ...(loaded.today === CARD_AUTO_REWARD_RESET_DAY || loaded.raw && typeof loaded.raw === 'object' && loaded.raw.r === CARD_AUTO_REWARD_RESET_MARK && loaded.raw.day === loaded.today ? {
    r: CARD_AUTO_REWARD_RESET_MARK
  } : {})
});
const cardAutoRewardEntry = loaded => ({
  key: CARD_AUTO_REWARD_KEY,
  before: loaded.raw,
  next: cardAutoRewardValue(loaded, {
    n: loaded.n + 1,
    extra: loaded.extra || 0
  })
});
const cardAutoRewardAddExtra = async ({
  consume,
  refund,
  count = 1
} = {}) => {
  const k = Number.isInteger(count) && count > 0 ? count : 1;
  const loaded = await cardAutoRewardLoad();
  if (loaded.extra + k > CARD_AUTO_REWARD_EXTRA_MAX) return {
    ok: false,
    why: 'limit',
    count: k,
    loaded
  };
  const giveBack = async n => {
    for (let i = 0; i < n; i++) {
      if (typeof refund !== 'function') return;
      try {
        await refund();
      } catch (__) {}
    }
  };
  let used = 0;
  if (typeof consume === 'function') {
    while (used < k && (await consume())) used++;
  }
  if (used < k) {
    await giveBack(used);
    return {
      ok: false,
      why: 'noTicket',
      count: k,
      loaded
    };
  }
  let saved = false;
  try {
    saved = (await storeSet(CARD_AUTO_REWARD_KEY, cardAutoRewardValue(loaded, {
      n: loaded.n,
      extra: loaded.extra + k
    }))) !== false;
  } catch (_) {
    saved = false;
  }
  if (!saved) {
    await giveBack(k);
    return {
      ok: false,
      why: 'save',
      count: k,
      loaded
    };
  }
  return {
    ok: true,
    why: '',
    count: k,
    loaded: await cardAutoRewardLoad()
  };
};
const cardAutoTicketBlock = ({
  tickets,
  extraLeft
}) => !(Number.isInteger(extraLeft) && extraLeft > 0) ? `今日はこれ以上ふやせません(1日${CARD_AUTO_REWARD_EXTRA_MAX}回まで)` : !(Number.isInteger(tickets) && tickets > 0) ? 'セッション券がありません(モンヒロビートのランクが上がるともらえます)' : '';
const cardLevelEntries = async ({
  kind,
  level,
  outcome,
  debug = false,
  auto = false,
  mult = 1,
  event = 1
}) => {
  if (!cardTacticsOpen() && !debug) return {
    entries: [],
    gain: null
  };
  let rawL = null,
    rawT = null;
  try {
    [rawL, rawT] = await Promise.all([storeGet(CARD_LEVEL_KEY, null), storeGet(CARD_TACTICS_KEY, null)]);
  } catch (_) {
    return {
      entries: [],
      gain: null
    };
  }
  const gain = cardLevelAfter(rawL, {
    kind,
    level,
    outcome,
    auto,
    mult,
    event,
    today: typeof cardTodayJst === 'function' ? cardTodayJst() : ''
  });
  if (!gain.add) return {
    entries: [],
    gain
  };
  const entries = [{
    key: CARD_LEVEL_KEY,
    before: rawL,
    next: gain.next
  }];
  if (gain.tickets) {
    const t = cardNormalizeTactics(rawT);
    entries.push({
      key: CARD_TACTICS_KEY,
      before: rawT,
      next: {
        ...t,
        tickets: t.tickets + gain.tickets
      }
    });
  }
  return {
    entries,
    gain
  };
};
const cardRankPut = async profile => {
  try {
    if (typeof sbPutPlayerRank !== 'function' || typeof ensureBreederId !== 'function' || typeof cardShareOwnerKey !== 'function') return null;
    const level = cardNormalizeLevel(await storeGet(CARD_LEVEL_KEY, null));
    if (level.xp <= 0) return null;
    const breederId = await ensureBreederId().catch(() => null);
    if (typeof breederId !== 'string' || !breederId) return null;
    const key = await cardShareOwnerKey(true);
    if (!key) return null;
    const p = profile || {};
    return await sbPutPlayerRank('card', {
      breederId,
      key,
      name: p.name,
      icon: p.icon ?? null,
      profileFrame: p.frame ?? null,
      xp: level.xp
    });
  } catch (_) {
    return null;
  }
};
const CARD_TACTIC_CAT_STYLE = Object.freeze({
  cond: {
    label: '条件',
    bg: 'linear-gradient(160deg,#1d4ed8,#1e3a8a)',
    chip: 'bg-blue-700'
  },
  base: {
    label: '基本',
    bg: 'linear-gradient(160deg,#b45309,#7c2d12)',
    chip: 'bg-amber-700'
  },
  breeder: {
    label: 'ブリーダー',
    bg: 'linear-gradient(160deg,#7e22ce,#4c1d95)',
    chip: 'bg-purple-700'
  },
  monster: {
    label: 'モンスター',
    bg: 'linear-gradient(160deg,#b91c1c,#7f1d1d)',
    chip: 'bg-red-700'
  }
});
const CARD_TACTIC_RARE_COLOR = Object.freeze({
  N: '#64748b',
  R: '#2563eb',
  SR: '#d97706'
});
const cardTacticSpeciesList = db => {
  const seen = {};
  Object.values(db && db.monsters || {}).forEach(m => {
    if (m && m.species && !m.main && !m.variant && !seen[m.species]) seen[m.species] = m.name;
  });
  return Object.entries(seen).map(([id, name]) => ({
    id,
    name
  })).sort((a, b) => a.name.localeCompare(b.name, 'ja'));
};
const cardTacticRowName = (db, row, which) => {
  const c = cardTacticOf(which === 'c' ? row.c : row.a);
  if (!c) return '?';
  if (which === 'c' && c.g === 'species') {
    const sp = cardTacticSpeciesList(db).find(x => x.id === row.sp);
    return `${sp ? sp.name : '?'}の相手`;
  }
  return c.name;
};
const CARD_TACTIC_PHASE_TEXT = Object.freeze({
  attack: '攻撃するときに見る',
  guard: '攻撃を受けたときに見る',
  guts: 'ガッツを置くときに見る'
});
const CARD_TACTIC_CAT_TEXT = Object.freeze({
  cond: '条件カード(〜なら)。行動カードと組にしてセットする',
  base: '基本カード。どの組にも当てはまらないときの打ち方',
  breeder: 'ブリーダーカード(ブリーダーが使うカードを決める)。条件カードと組にしてセットする',
  monster: 'モンスターカード(そのモンスターの攻撃・守りを決める)。条件カードと組にしてセットする'
});
const CardTacticDetail = ({
  card,
  onClose
}) => {
  if (!card) return null;
  const st = CARD_TACTIC_CAT_STYLE[card.cat] || CARD_TACTIC_CAT_STYLE.cond;
  return React.createElement("div", {
    "data-card-tactic-detail": card.id,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": card.name,
    onClick: onClose,
    className: "fixed inset-0 z-[96] flex items-center justify-center bg-black/70 p-4",
    style: cardSafePad('1rem')
  }, React.createElement("div", {
    onClick: e => e.stopPropagation(),
    className: "w-full max-w-[340px] rounded-2xl border-2 border-white/70 p-4 text-white",
    style: {
      background: st.bg
    }
  }, React.createElement("div", {
    className: "flex flex-wrap items-center gap-1.5"
  }, React.createElement("span", {
    className: "rounded px-1.5 text-[13px] font-black",
    style: {
      background: CARD_TACTIC_RARE_COLOR[card.r]
    }
  }, card.r), React.createElement("span", {
    className: "rounded bg-black/35 px-1.5 text-[13px] font-black"
  }, st.label), card.phase && React.createElement("span", {
    className: "rounded bg-black/25 px-1.5 text-[12px] font-bold"
  }, CARD_TACTIC_PHASE_TEXT[card.phase])), React.createElement("b", {
    "data-card-tactic-detail-line": true,
    className: "mt-2 block text-[19px] font-black leading-snug",
    style: JA_WRAP_STYLE
  }, jaWrap(card.line || card.name)), React.createElement("p", {
    className: "mt-2 text-[12px] font-black text-white/80"
  }, `カードの名前「${card.name}」`), React.createElement("p", {
    className: "mt-1 rounded-lg bg-black/25 px-2 py-1.5 text-[13px] font-bold leading-relaxed",
    style: JA_WRAP_STYLE
  }, React.createElement("small", {
    className: "block text-[10px] font-black text-white/70"
  }, "詳しく"), jaWrap(card.desc)), React.createElement("p", {
    className: "mt-2 text-[11px] font-bold text-white/80",
    style: JA_WRAP_STYLE
  }, jaWrap(CARD_TACTIC_CAT_TEXT[card.cat] || '')), React.createElement("button", {
    type: "button",
    "data-card-tactic-detail-close": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onClose && onClose();
    },
    className: "mh-button mt-3 min-h-[44px] w-full rounded-xl bg-black/40 text-[14px] font-black"
  }, "閉じる")));
};
const CardTacticFace = ({
  card,
  owned = true,
  count = 0,
  onClick = null,
  small = false,
  mark = ''
}) => {
  const st = CARD_TACTIC_CAT_STYLE[card.cat] || CARD_TACTIC_CAT_STYLE.cond;
  const Tag = onClick ? 'button' : 'div';
  return React.createElement(Tag, {
    type: onClick ? 'button' : undefined,
    "data-card-tactic": card.id,
    "data-card-tactic-owned": owned ? '1' : '0',
    onClick: onClick || undefined,
    className: `relative flex flex-col rounded-xl border-2 p-1.5 text-left ${owned ? 'border-white/60' : 'border-white/15 opacity-40 grayscale'} ${small ? 'min-h-[86px]' : 'min-h-[106px]'} ${onClick ? 'active:scale-[.97]' : ''}`,
    style: {
      background: st.bg
    }
  }, React.createElement("span", {
    className: "flex items-center gap-1"
  }, React.createElement("span", {
    className: "rounded px-1 text-[11px] font-black text-white",
    style: {
      background: CARD_TACTIC_RARE_COLOR[card.r]
    }
  }, card.r), React.createElement("span", {
    "data-card-tactic-cat": card.cat,
    className: "whitespace-nowrap rounded bg-black/30 px-1 text-[10px] font-black text-white"
  }, st.label), count > 1 && React.createElement("span", {
    className: "ml-auto text-[10px] font-black text-amber-200"
  }, "×", count), mark && React.createElement("span", {
    className: "ml-auto rounded bg-emerald-500 px-1 text-[10px] font-black text-white"
  }, mark)), React.createElement("b", {
    "data-card-tactic-line": true,
    className: `mt-1 block font-black leading-snug text-white ${small ? [...String(card.line || card.name || '')].length > 16 ? 'line-clamp-4 text-[10.5px]' : 'text-[12px]' : 'text-[13.5px]'}`,
    style: JA_WRAP_STYLE
  }, jaWrap(card.line || card.name)), React.createElement("small", {
    className: `mt-auto pt-0.5 font-bold leading-snug text-white/65 ${small ? 'line-clamp-1 text-[9.5px]' : 'block text-[10.5px]'}`,
    style: JA_WRAP_STYLE
  }, card.name));
};
const CARD_TACTIC_USE_KEY = 'mh_card_tactic_use_v1';
const cardTacticUseNormalize = v => {
  const used = {};
  if (v && typeof v === 'object' && v.used && typeof v.used === 'object' && !Array.isArray(v.used)) {
    Object.entries(v.used).forEach(([k, n]) => {
      if (cardTacticOf(k) && Number.isFinite(n) && n > 0) used[k] = Math.min(9999, Math.floor(n));
    });
  }
  return {
    v: 1,
    used
  };
};
const cardTacticUseLoad = async () => {
  try {
    return cardTacticUseNormalize(await storeGet(CARD_TACTIC_USE_KEY, null, false));
  } catch (_) {
    return cardTacticUseNormalize(null);
  }
};
const cardTacticUseAdd = async id => {
  if (!cardTacticOf(id)) return;
  const u = await cardTacticUseLoad();
  u.used[id] = Math.min(9999, (u.used[id] || 0) + 1);
  try {
    await storeSet(CARD_TACTIC_USE_KEY, u, false);
  } catch (_) {}
};
const cardTacticRecommended = () => new Set(typeof CARD_REG_COMBOS !== 'undefined' ? CARD_REG_COMBOS.flatMap(x => [x.c, x.a]) : []);
const cardTacticDeckFits = (db, deck, card) => {
  if (!deck || !Array.isArray(deck.cards) || !card) return true;
  const cs = deck.cards.map(no => cardOf(db, no)).filter(Boolean);
  const has = f => cs.some(f);
  const eff = list => c => (list || []).some(x => cardHasEff(c, x));
  const atk = c => cardIsAttackKind(c.kind);
  const v = card.v;
  switch (card.g) {
    case 'areaInHand':
      return has(c => atk(c) && cardHasEff(c, 'area'));
    case 'bigInHand':
      return has(c => atk(c) && (c.guts || 0) >= 4);
    case 'breederInHand':
    case 'breederN':
    case 'breederUnused':
    case 'holdBreeder':
      return has(c => c.user === 'breeder');
    case 'guardKind':
      return has(c => c.kind === (v === '回避' ? 'dge' : 'blk'));
    case 'guardN':
    case 'guard':
    case 'guardOver':
    case 'guardDie':
      return has(c => cardIsGuardKind(c.kind));
    case 'field':
      return v !== '自分の' || has(c => c.kind === 'fld');
    case 'kind':
      return has(c => c.kind === {
        ちから: 'pow',
        かしこさ: 'int',
        特殊: 'spe'
      }[v]);
    case 'cost':
      return has(c => atk(c) && (/^軽い/.test(v) ? (c.guts || 0) <= 1 : /^中/.test(v) ? (c.guts || 0) >= 2 && (c.guts || 0) <= 3 : (c.guts || 0) >= 4));
    case 'reach':
      return has(c => atk(c) && (v === '全体攻撃' ? cardHasEff(c, 'area') : !cardHasEff(c, 'area')));
    case 'eff':
      return has(eff(CARD_TACTIC_EFF[v]));
    case 'attach':
      return has(c => cardHasEff(c, 'attach'));
    case 'attachKind':
      return has(eff(CARD_TACTIC_ATTACH[v]));
    case 'spe':
      return has(c => c.kind === 'spe' && eff(CARD_TACTIC_SPE[v])(c));
    case 'charge':
      return has(eff(['charge', 'rage', 'nextTurnMult']));
    case 'chargeKind':
      return has(eff(CARD_TACTIC_CHARGE[v]));
    case 'disrupt':
      return has(eff(CARD_TACTIC_DISRUPT[v]));
    case 'guardFirst':
      return has(c => v === '回避' ? c.kind === 'dge' : v === '防御' ? c.kind === 'blk' : eff(CARD_TACTIC_GUARD_EFF[v])(c));
    case 'cover':
      return has(eff(['cover', 'shield', 'redirect']));
    case 'bEff':
      return v === '小さく攻撃する' ? has(c => c.user === 'breeder' && (c.damage || 0) > 0) : has(c => c.user === 'breeder' && c.kind !== 'fld' && eff(CARD_TACTIC_BEFF[v])(c));
    case 'fieldCard':
      return has(c => c.kind === 'fld');
    case 'fieldKind':
      return has(c => c.kind === 'fld' && cardHasEff(c, CARD_TACTIC_FIELD[v]));
    default:
      return true;
  }
};
const cardTacticFold = s => String(s || '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).toLowerCase();
const CardTacticPicker = ({
  db,
  tactics,
  cat,
  title,
  onPick,
  onClose,
  allowNone = false,
  hideSecs = [],
  deck = null
}) => {
  const list = CARD_TACTIC_CARDS.filter(c => c.cat === cat && !hideSecs.includes(c.sec));
  const secs = [...new Set(list.map(c => c.sec))];
  const [sp, setSp] = useState(null);
  const [q, setQ] = useState('');
  const [sec, setSec] = useState('');
  const [ownOnly, setOwnOnly] = useState(true);
  const [fitOnly, setFitOnly] = useState(false);
  const [sort, setSort] = useState('table');
  const [use, setUse] = useState({});
  useEffect(() => {
    let alive = true;
    void cardTacticUseLoad().then(u => {
      if (alive) setUse(u.used);
    });
    return () => {
      alive = false;
    };
  }, []);
  const rec = useMemo(() => cardTacticRecommended(), []);
  const pick = (id, spc) => {
    if (id) void cardTacticUseAdd(id);
    onPick(id, spc);
  };
  if (sp) {
    return React.createElement("div", {
      "data-card-tactic-species": true,
      className: "fixed inset-0 z-[80] flex flex-col bg-slate-950 p-3",
      style: cardSafePad('.75rem')
    }, React.createElement(ScreenHead, {
      title: "種族を選ぶ",
      accent: "text-amber-200",
      onBack: () => setSp(null)
    }), React.createElement("div", {
      className: "grid min-h-0 flex-1 grid-cols-3 content-start gap-1.5 overflow-y-auto"
    }, cardTacticSpeciesList(db).map(x => React.createElement("button", {
      key: x.id,
      type: "button",
      "data-card-tactic-species-pick": x.id,
      onClick: () => {
        Audio_.fgSe.tap();
        pick(sp, x.id);
      },
      className: "rounded-lg border border-white/20 bg-slate-800 px-1 py-2 text-[12px] font-black text-white active:scale-[.97]"
    }, x.name))));
  }
  const words = cardTacticFold(q).split(/[\s　]+/).filter(Boolean);
  const shown = list.filter(c => (!sec || c.sec === sec) && (!ownOnly || cardTacticsOwns(tactics, c.id)) && (!fitOnly || cardTacticDeckFits(db, deck, c)) && words.every(w => cardTacticFold(`${c.line || ''} ${c.name} ${c.desc} ${c.sec}`).includes(w)));
  const order = sort === 'rec' ? shown.slice().sort((x, y) => (rec.has(y.id) ? 1 : 0) - (rec.has(x.id) ? 1 : 0)) : sort === 'use' ? shown.slice().sort((x, y) => (use[y.id] || 0) - (use[x.id] || 0)) : shown;
  const chip = on => `shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-black ${on ? 'bg-amber-300 text-slate-950' : 'border border-white/20 bg-slate-900 text-slate-300'}`;
  const face = c => {
    const owned = cardTacticsOwns(tactics, c.id);
    return React.createElement("div", {
      key: c.id,
      className: "relative"
    }, React.createElement(CardTacticFace, {
      card: c,
      owned: owned,
      small: true,
      onClick: owned ? () => {
        Audio_.fgSe.tap();
        if (c.g === 'species') setSp(c.id);else pick(c.id);
      } : null
    }), rec.has(c.id) && React.createElement("span", {
      "data-card-tactic-rec": true,
      className: "pointer-events-none absolute -right-1 -top-1 rounded-md bg-amber-300 px-1 text-[9px] font-black text-slate-950"
    }, "★おすすめ"), sort === 'use' && use[c.id] > 0 && React.createElement("span", {
      "data-card-tactic-used": use[c.id],
      className: "pointer-events-none absolute -left-1 -top-1 rounded-md bg-emerald-500 px-1 text-[9px] font-black text-white"
    }, `${use[c.id]}回`));
  };
  return React.createElement("div", {
    "data-card-tactic-picker": cat,
    className: "fixed inset-0 z-[80] flex flex-col bg-slate-950 p-3",
    style: cardSafePad('.75rem')
  }, React.createElement(ScreenHead, {
    title: title,
    accent: "text-amber-200",
    onBack: onClose
  }), React.createElement("input", {
    "data-card-tactic-search": true,
    value: q,
    onChange: e => setQ(e.target.value.slice(0, 20)),
    placeholder: "🔍 言葉で探す(例: ライフ・大技・守る)",
    autoComplete: "off",
    className: "mb-1.5 min-h-[40px] w-full shrink-0 rounded-xl border-2 border-sky-400/60 bg-black/50 px-3 text-[14px] text-white"
  }), secs.length > 1 && React.createElement("div", {
    "data-card-tactic-secs": true,
    className: "mb-1 flex shrink-0 gap-1 overflow-x-auto pb-1"
  }, React.createElement("button", {
    type: "button",
    "data-card-tactic-sec": "",
    onClick: () => setSec(''),
    className: chip(!sec)
  }, "全て"), secs.map(s => React.createElement("button", {
    key: s,
    type: "button",
    "data-card-tactic-sec": s,
    onClick: () => setSec(sec === s ? '' : s),
    className: chip(sec === s)
  }, s))), React.createElement("div", {
    className: "mb-1.5 flex shrink-0 gap-1 overflow-x-auto pb-1"
  }, React.createElement("button", {
    type: "button",
    "data-card-tactic-own": true,
    "aria-pressed": ownOnly,
    onClick: () => setOwnOnly(v => !v),
    className: chip(ownOnly)
  }, "持っているだけ"), deck && React.createElement("button", {
    type: "button",
    "data-card-tactic-fit": true,
    "aria-pressed": fitOnly,
    onClick: () => setFitOnly(v => !v),
    className: chip(fitOnly)
  }, "このデッキで効く"), [['table', 'ふつうの順'], ['rec', '★おすすめ順'], ['use', 'よく使う順']].map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    "data-card-tactic-sort": k,
    onClick: () => setSort(k),
    className: chip(sort === k)
  }, label))), React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto pb-3"
  }, allowNone && React.createElement("button", {
    type: "button",
    "data-card-tactic-pick-none": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onPick(null);
    },
    className: "mb-2 w-full rounded-xl border border-white/25 bg-slate-800 py-2 text-[13px] font-black text-white"
  }, "外す"), !order.length && React.createElement("p", {
    "data-card-tactic-empty": true,
    className: "py-6 text-center text-[13px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(ownOnly ? '当てはまるカードがありません(「持っているだけ」を外すと、まだ持っていないカードも出ます)' : '当てはまるカードがありません')), sort === 'table' ? secs.filter(s => order.some(c => c.sec === s)).map(s => React.createElement("div", {
    key: s,
    className: "mb-2"
  }, React.createElement("p", {
    className: "mb-1 text-[12px] font-black text-amber-200"
  }, s), React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5"
  }, order.filter(c => c.sec === s).map(face)))) : React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5"
  }, order.map(face))));
};
const CardTacticRow = ({
  db,
  row,
  i,
  n,
  onChange,
  onMove,
  onRemove,
  onPickC,
  onPickA,
  why = ''
}) => React.createElement("div", null, React.createElement("div", {
  "data-card-tactic-row": i,
  className: `flex items-center gap-1 rounded-xl border-2 border-slate-700 bg-slate-900 p-1 ${row.on ? '' : 'opacity-50'}`
}, React.createElement("b", {
  className: "w-4 text-center text-[12px] text-amber-200"
}, i + 1), React.createElement("button", {
  type: "button",
  "data-card-tactic-row-on": row.on ? '1' : '0',
  onClick: () => {
    Audio_.fgSe.tap();
    onChange({
      ...row,
      on: !row.on
    });
  },
  className: `rounded-md px-1.5 py-1 text-[10px] font-black text-white ${row.on ? 'bg-emerald-600' : 'bg-slate-600'}`
}, row.on ? 'ON' : 'OFF'), React.createElement("button", {
  type: "button",
  "data-card-tactic-row-c": true,
  onClick: onPickC,
  className: "min-w-0 flex-1 rounded-lg bg-blue-700 px-1.5 py-1.5 text-left text-[11px] font-black leading-tight text-white",
  style: JA_WRAP_STYLE
}, cardTacticRowName(db, row, 'c')), React.createElement("span", {
  className: "text-[10px] text-amber-300"
}, "▶"), React.createElement("button", {
  type: "button",
  "data-card-tactic-row-a": true,
  onClick: onPickA,
  className: `min-w-0 flex-1 rounded-lg px-1.5 py-1.5 text-left text-[11px] font-black leading-tight text-white ${(CARD_TACTIC_CAT_STYLE[(cardTacticOf(row.a) || {}).cat] || {}).chip || 'bg-red-700'}`,
  style: JA_WRAP_STYLE
}, cardTacticRowName(db, row, 'a')), React.createElement("span", {
  className: "flex flex-col"
}, React.createElement("button", {
  type: "button",
  "aria-label": "上へ",
  disabled: i === 0,
  onClick: () => onMove(-1),
  className: "px-1 text-[11px] leading-none text-slate-300 disabled:opacity-20"
}, "▲"), React.createElement("button", {
  type: "button",
  "aria-label": "下へ",
  disabled: i >= n - 1,
  onClick: () => onMove(1),
  className: "px-1 text-[11px] leading-none text-slate-300 disabled:opacity-20"
}, "▼")), React.createElement("button", {
  type: "button",
  "aria-label": "外す",
  "data-card-tactic-row-remove": true,
  onClick: onRemove,
  className: "px-1 text-[13px] font-black text-slate-400"
}, "×")), why && React.createElement("p", {
  "data-card-tactic-row-why": i,
  className: "px-6 pt-0.5 text-[10px] font-bold leading-snug text-slate-400",
  style: JA_WRAP_STYLE
}, `賢さに数えない(${why})`));
const CARD_TACTIC_AUTO = Object.freeze({
  monster: [['ko', 'atk'], ['myLife.30', 'guardDie'], ['myGuts.5', 'cost.大技(4以上)'], ['foeLife.50', 'atk'], ['any', 'guard']],
  breeder: [['any', 'save'], ['foeAlive.3', 'fieldCard'], ['myKo', 'bEff.倒れた子を戻す']]
});
const cardTacticAutoFill = (t, rows, cat, max) => {
  const out = rows.slice();
  CARD_TACTIC_AUTO[cat].forEach(([c, a]) => {
    if (out.length >= max) return;
    if (!cardTacticsOwns(t, c) || !cardTacticsOwns(t, a) || out.some(r => r.c === c && r.a === a)) return;
    out.push({
      c,
      a,
      on: true
    });
  });
  return out;
};
const CARD_TACTIC_PACK_COLOR = '#0f766e';
const CardTacticPackArt = ({
  width = 200,
  torn = false,
  className = ''
}) => {
  const h = Math.round(width * 1.48);
  return React.createElement("div", {
    "data-card-tactic-pack-art": true,
    className: `relative overflow-hidden rounded-[14px] border-[3px] border-white/85 shadow-2xl ${className}`,
    style: {
      width,
      height: h,
      background: `linear-gradient(165deg, ${CARD_TACTIC_PACK_COLOR} 0%, #7c3aed 42%, #0b1020 100%)`
    }
  }, React.createElement("div", {
    "aria-hidden": "true",
    className: "absolute inset-0 opacity-35",
    style: {
      background: 'repeating-conic-gradient(from 0deg at 50% 62%, rgba(255,255,255,.55) 0 6deg, transparent 6deg 18deg)'
    }
  }), React.createElement("div", {
    "aria-hidden": "true",
    className: "absolute inset-0",
    style: {
      background: 'linear-gradient(115deg, transparent 30%, rgba(255,255,255,.28) 45%, transparent 60%)'
    }
  }), !torn && React.createElement("div", {
    "aria-hidden": "true",
    className: "absolute inset-x-0 top-0 h-[7%]",
    style: {
      background: 'repeating-linear-gradient(90deg, rgba(255,255,255,.9) 0 6px, rgba(255,255,255,.45) 6px 12px)'
    }
  }), [[-16, '-30%', 1], [16, '30%', 1], [0, '0%', 2]].map(([deg, dx, z], k) => React.createElement("img", {
    key: k,
    src: CARD_BACK_IMG(),
    alt: "",
    "aria-hidden": "true",
    draggable: false,
    className: "absolute rounded-[6%] border-2 border-white/80 object-cover drop-shadow-[0_6px_8px_rgba(0,0,0,.6)]",
    style: {
      width: '46%',
      aspectRatio: '5 / 7',
      left: '50%',
      bottom: '13%',
      zIndex: z,
      transform: `translateX(calc(-50% + ${dx})) rotate(${deg}deg)`,
      transformOrigin: '50% 100%'
    }
  })), React.createElement("div", {
    className: "absolute inset-x-0 top-[9%] z-[5] text-center"
  }, React.createElement("div", {
    className: "font-black leading-none text-white",
    style: {
      fontSize: Math.round(width * 0.2),
      WebkitTextStroke: `${Math.max(2, Math.round(width / 50))}px #111`,
      paintOrder: 'stroke fill',
      textShadow: '0 4px 0 rgba(0,0,0,.45)'
    }
  }, "戦術"), React.createElement("div", {
    className: "mt-1 font-black tracking-wider text-white/90",
    style: {
      fontSize: Math.round(width * 0.075),
      textShadow: '0 2px 2px rgba(0,0,0,.7)'
    }
  }, "MFバトルカード")), React.createElement("div", {
    className: "absolute inset-x-[12%] bottom-[3%] z-[6] rounded-full bg-black/55 py-0.5 text-center font-black text-white",
    style: {
      fontSize: Math.round(width * 0.07)
    }
  }, "戦術カードパック"));
};
const cardTacticTitleFit = name => {
  const n = [...String(name || '')].length;
  return n <= 7 ? [13, 11] : n <= 10 ? [11.5, 10] : n <= 14 ? [10, 9] : [9, 8];
};
const CardTacticFront = ({
  card,
  big = false
}) => {
  const st = CARD_TACTIC_CAT_STYLE[card.cat] || CARD_TACTIC_CAT_STYLE.cond;
  return React.createElement("div", {
    "data-card-tactic-front": card.id,
    className: "flex h-full w-full flex-col overflow-hidden rounded-[5px] border-2 border-white/70 p-[6%] text-left",
    style: {
      background: st.bg,
      containerType: 'inline-size'
    }
  }, React.createElement("span", {
    className: "flex items-center gap-1"
  }, React.createElement("span", {
    className: "rounded px-1 font-black text-white",
    style: {
      background: CARD_TACTIC_RARE_COLOR[card.r],
      fontSize: big ? 14 : 'max(9px, 9cqw)'
    }
  }, card.r), React.createElement("span", {
    className: "truncate font-bold text-white/80",
    style: {
      fontSize: big ? 13 : 'max(8px, 8cqw)'
    }
  }, st.label)), React.createElement("b", {
    "data-card-tactic-title": true,
    className: "mt-[6%] block shrink-0 font-black leading-tight text-white",
    style: {
      fontSize: big ? 22 : (f => `max(${f[1]}px, ${f[0]}cqw)`)(cardTacticTitleFit(card.name)),
      ...JA_WRAP_STYLE
    }
  }, jaWrap(card.name)), React.createElement("small", {
    "data-card-tactic-desc": true,
    className: "mt-[5%] block min-h-0 flex-1 overflow-hidden font-bold leading-snug text-white/90",
    style: {
      fontSize: big ? 14 : 'max(8px, 8.5cqw)',
      ...JA_WRAP_STYLE,
      ...(big ? {} : {
        WebkitMaskImage: 'linear-gradient(#000 72%, transparent)',
        maskImage: 'linear-gradient(#000 72%, transparent)'
      })
    }
  }, jaWrap(card.desc)));
};
const CARD_TACTIC_TEAR_MS = 1150;
const CARD_TACTIC_SPOT_MS = 1500;
const CARD_TACTIC_SPOT_BACK_MS = 320;
const CardTacticPackOpen = ({
  packs,
  onDone
}) => {
  const [pi, setPi] = useState(0);
  const [phase, setPhase] = useState('closed');
  const [flipped, setFlipped] = useState([]);
  const [spot, setSpot] = useState(null);
  const [flash, setFlash] = useState(0);
  const [detail, setDetail] = useState(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const [fx] = useState(cardPackFxOn);
  const [climb, setClimb] = useState(null);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const [listH, setListH] = useState(0);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return undefined;
    const on = () => setListH(el.clientHeight);
    on();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', on);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', on);
    };
  }, []);
  const later = (fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  };
  const se = name => {
    try {
      Audio_.fgSe[name]();
    } catch (e) {}
  };
  const cards = packs[pi] || [];
  const allOpen = flipped.length >= cards.length;
  const last = pi >= packs.length - 1;
  const tear = () => {
    if (phase !== 'closed') return;
    se('special');
    setPhase('tearing');
    later(() => se('crit'), 520);
    if (fx) {
      cardPackQuake(rootRef.current, 1);
      later(() => cardPackQuake(rootRef.current, 2), 640);
    }
    later(() => setPhase('open'), CARD_TACTIC_TEAR_MS);
  };
  const spotOff = () => {
    setSpot(sp => sp && !sp.leaving ? {
      ...sp,
      leaving: true
    } : sp);
    later(() => setSpot(null), CARD_TACTIC_SPOT_BACK_MS);
  };
  const climbSteps = c => fx && c && c.r === 'SR' ? 2 : 0;
  const spotMs = () => fx ? CARD_PACK_SPOT_ALT_FX_MS : CARD_TACTIC_SPOT_MS;
  const turn = i => {
    se('card');
    setClimb(null);
    setFlipped(f => f.includes(i) ? f : [...f, i]);
    if (cards[i] && cards[i].r === 'SR') {
      later(() => {
        setFlash(n => n + 1);
        setSpot({
          i,
          leaving: false
        });
        se('crit');
        se('fusion');
        if (fx) {
          cardPackQuake(rootRef.current, 2);
          cardPackBuzz([50, 30, 50]);
        }
      }, 380);
      later(spotOff, 380 + spotMs());
    }
  };
  const reveal = i => {
    const steps = climbSteps(cards[i]);
    if (!steps) {
      turn(i);
      return;
    }
    for (let k = 0; k < steps; k++) later(() => {
      setClimb(x => ({
        i,
        k,
        n: (x && x.n || 0) + 1
      }));
      se('tap');
      cardPackQuake(rootRef.current, k + 1);
      cardPackBuzz(15 + k * 15);
    }, k * CARD_PACK_CLIMB_MS);
    later(() => turn(i), steps * CARD_PACK_CLIMB_MS);
  };
  const flip = i => {
    if (flipped.includes(i) || phase !== 'open' || spot || climb) return;
    reveal(i);
  };
  const flipAll = () => {
    if (spot || climb) return;
    let at = 0;
    cards.map((_, i) => i).filter(i => !flipped.includes(i)).forEach(i => {
      later(() => reveal(i), at);
      at += cards[i].r === 'SR' ? climbSteps(cards[i]) * CARD_PACK_CLIMB_MS + 380 + spotMs() + CARD_TACTIC_SPOT_BACK_MS + 120 : 140;
    });
  };
  const quick = fx && pi > 0 && packs.length > 1;
  useEffect(() => {
    if (phase !== 'open' || !quick) return;
    cards.forEach((c, i) => {
      if (c.r !== 'SR') later(() => setFlipped(f => f.includes(i) ? f : [...f, i]), 160 + i * 70);
    });
    later(() => se('card'), 160);
  }, [phase, pi]);
  const skipAll = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    se('card');
    setSpot(null);
    setClimb(null);
    setFlipped(cards.map((_, i) => i));
  };
  const next = () => {
    Audio_.fgSe.tap();
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPi(x => x + 1);
    setPhase('closed');
    setFlipped([]);
    setSpot(null);
    setClimb(null);
  };
  const omen = fx && cards.some(c => c.r === 'SR') ? 'kira' : null;
  const cols = !(typeof window !== 'undefined' && window.innerHeight >= 760) ? 4 : 3;
  const rows = Math.ceil(cards.length / cols);
  const gridMaxW = listH > 0 ? Math.max(200, Math.floor(((listH - 52) / rows - 24) * 5 / 7 * cols + 8 * (cols - 1) + 8)) : null;
  const spotW = `min(62vw, 260px, ${Math.max(140, Math.floor(((typeof window !== 'undefined' ? window.innerHeight : 844) - 120) * 5 / 7))}px)`;
  const spotCard = spot ? cardTacticOf(cards[spot.i].id) : null;
  const shards = cards.filter(c => c.dup).length;
  return React.createElement("div", {
    ref: rootRef,
    "data-mh-screen": true,
    "data-card-tactic-open": true,
    "data-card-tactic-open-phase": phase,
    "data-card-tactic-fx": fx ? 'on' : 'off',
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "戦術カードパック",
    accent: "text-amber-200",
    note: packs.length > 1 ? `${pi + 1} / ${packs.length}パック` : ''
  }), React.createElement("div", {
    ref: listRef,
    className: `${SCREEN_LIST_CLASS} relative flex flex-col items-center justify-center overflow-hidden pb-2`
  }, phase !== 'open' ? React.createElement("button", {
    type: "button",
    "data-card-tactic-pack": true,
    onClick: tear,
    className: `relative ${phase === 'closed' ? 'mh-pack-idle' : 'mh-pack-shake'}`,
    "aria-label": "パックを開ける"
  }, React.createElement("div", {
    className: phase === 'tearing' ? 'mh-pack-drop' : ''
  }, React.createElement(CardTacticPackArt, {
    width: 210,
    torn: phase === 'tearing'
  })), phase === 'tearing' && React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-strip absolute inset-x-0 top-0 h-[7%] rounded-t-[14px]",
    style: {
      background: 'repeating-linear-gradient(90deg, rgba(255,255,255,.95) 0 6px, rgba(255,255,255,.5) 6px 12px)'
    }
  }), phase === 'tearing' && React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-pillar"
  }), phase === 'tearing' && React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-burst"
  }), phase === 'tearing' && omen && React.createElement("div", {
    "aria-hidden": "true",
    "data-card-tactic-omen": omen,
    className: `mh-pack-omen mh-pack-omen-${omen}`
  }), phase === 'closed' && React.createElement("span", {
    className: "absolute inset-x-0 -bottom-9 animate-pulse text-center text-[14px] font-black text-white"
  }, "タップで開ける")) : React.createElement("div", {
    "data-card-tactic-open-grid": true,
    className: `grid w-full gap-2 ${cols === 4 ? 'grid-cols-4' : 'grid-cols-3'} px-1`,
    style: gridMaxW ? {
      maxWidth: gridMaxW
    } : undefined
  }, cards.map((c, i) => {
    const card = cardTacticOf(c.id);
    const on = flipped.includes(i);
    const sr = c.r === 'SR';
    const cl = climb && climb.i === i ? climb : null;
    const sur = fx && sr && cardPackSurprise({
      rarity: 'kira'
    }, i, pi);
    const glow = sr && !on && (!sur || cl && cl.k >= 1);
    return React.createElement("div", {
      key: `${pi}-${i}`,
      className: "mh-pack-deal flex flex-col items-center",
      style: {
        animationDelay: `${i * 70}ms`
      }
    }, React.createElement("button", {
      type: "button",
      "data-card-tactic-open-card": i,
      "data-card-tactic-open-flipped": on ? '1' : '0',
      "data-card-tactic-surprise": sur ? 1 : undefined,
      "data-card-tactic-climb": cl ? cl.k + 1 : undefined,
      onClick: () => on ? setDetail(card) : flip(i),
      className: `mh-pack-card relative w-full active:scale-95 ${cl ? `mh-pack-climb mh-pack-climb-${cl.k + 1}` : ''}`
    }, cl && React.createElement("span", {
      key: cl.n,
      "aria-hidden": "true",
      className: "mh-pack-climb-burst",
      style: {
        '--c': CARD_PACK_CLIMB[cl.k][0],
        '--s': `${CARD_PACK_CLIMB[cl.k][1]}px`
      }
    }), React.createElement("div", {
      className: `mh-pack-card-in aspect-[5/7] w-full ${on ? 'flipped' : ''}`
    }, React.createElement("div", {
      "data-card-tactic-back": true,
      className: `mh-pack-face flex items-center justify-center overflow-hidden rounded-[5px] ${glow ? 'mh-pack-kira-back' : ''}`
    }, React.createElement("img", {
      src: CARD_BACK_IMG(),
      alt: "",
      draggable: false,
      className: "absolute inset-0 h-full w-full rounded-[5px] object-cover"
    })), React.createElement("div", {
      className: `mh-pack-face mh-pack-front ${sr ? 'mh-pack-kira-front' : ''}`
    }, card && React.createElement(CardTacticFront, {
      card: card
    }))), on && sr && React.createElement("div", {
      "aria-hidden": "true",
      className: "mh-pack-rays"
    })), React.createElement("span", {
      "data-card-tactic-open-tag": true,
      className: "mt-0.5 flex h-[16px] items-center justify-center"
    }, on && (c.dup ? React.createElement("span", {
      className: "rounded-md bg-slate-950/90 px-1.5 text-[10px] font-black text-amber-200"
    }, "かけら+1") : React.createElement("span", {
      className: "rounded-md bg-emerald-400 px-1.5 text-[10px] font-black text-slate-950"
    }, "NEW"))));
  })), phase === 'open' && allOpen && React.createElement("div", {
    "data-card-tactic-open-summary": true,
    className: "mt-3 text-center text-[12px] font-bold text-slate-300"
  }, shards > 0 ? React.createElement(React.Fragment, null, "持っていたカードは ", React.createElement("b", {
    className: "text-amber-200"
  }, "かけら +", shards), " になりました(10個でまだ持っていないカードを1枚選べます)") : '全部新しいカードです')), detail && React.createElement(CardTacticDetail, {
    card: detail,
    onClose: () => setDetail(null)
  }), phase === 'tearing' && React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-whiteout"
  }), flash > 0 && spot && React.createElement("div", {
    key: flash,
    "aria-hidden": "true",
    className: "mh-pack-flash"
  }), spotCard && React.createElement("button", {
    type: "button",
    "data-card-tactic-spot": true,
    "aria-label": "並びへ戻す",
    onClick: spotOff,
    className: "fixed inset-0 z-[90] flex flex-col items-center justify-center bg-slate-950/70",
    style: cardSafePad('0px')
  }, React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-spot-rays"
  }), fx && !spot.leaving && React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-spot-burst"
  }), fx && !spot.leaving && React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-shock"
  }), fx && !spot.leaving && React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-vignette"
  }), fx && React.createElement(CardPackConfetti, {
    key: `cf-${spot.i}`,
    n: 60
  }), React.createElement("div", {
    className: `relative ${spot.leaving ? 'mh-pack-spot-out' : 'mh-pack-spot-in'}`,
    style: {
      width: spotW
    }
  }, React.createElement("div", {
    className: "mh-pack-kira-front relative aspect-[5/7] w-full"
  }, React.createElement(CardTacticFront, {
    card: spotCard,
    big: true
  }))), React.createElement("span", {
    "data-card-tactic-label": fx ? 'big' : 'normal',
    className: `relative mt-4 rounded-full bg-amber-300 px-4 py-1 text-[18px] font-black text-slate-950 ${fx ? 'mh-pack-label-big' : ''} ${spot.leaving ? 'opacity-0' : ''}`
  }, "SR!")), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, phase !== 'open' ? React.createElement("div", {
    className: "text-center text-[12px] font-bold text-slate-400"
  }, "パックをタップしてください") : !allOpen ? React.createElement("div", {
    className: "flex gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-card-tactic-open-all": true,
    className: "mh-button mh-button-primary min-h-[52px] w-full flex-1 rounded-2xl font-black active:scale-[.98]",
    onClick: flipAll
  }, "全部めくる"), fx && React.createElement("button", {
    type: "button",
    "data-card-tactic-skip": true,
    className: "mh-button min-h-[52px] shrink-0 rounded-2xl border border-slate-500 bg-slate-800 px-4 font-black text-slate-100 active:scale-[.98]",
    onClick: skipAll
  }, "とばす")) : !last ? React.createElement("button", {
    type: "button",
    "data-card-tactic-open-next": true,
    className: "mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black active:scale-[.98]",
    onClick: next
  }, "次のパック") : React.createElement("button", {
    type: "button",
    "data-card-tactic-open-done": true,
    className: "mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black active:scale-[.98]",
    onClick: () => {
      Audio_.fgSe.tap();
      onDone();
    }
  }, "閉じる")));
};
const CardTacticsScreen = ({
  db,
  decks,
  point = 0,
  onPay,
  onBack,
  share = null,
  listOnly = false
}) => {
  const [data, setData] = useState(null);
  const [detailCard, setDetailCard] = useState(null);
  const [tab, setTab] = useState(listOnly ? 'list' : share ? 'register' : 'build');
  const screenTitle = listOnly ? '持っている戦術カード' : share ? 'デッキ登録' : '戦術カード';
  const [frame, setFrame] = useState('base');
  const [pick, setPick] = useState(null);
  const [opening, setOpening] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [deckBox, setDeckBox] = useState(null);
  const reload = async () => {
    const [d, byDeck] = await Promise.all([cardTacticsLoad(), cardTacticsDeckLoad()]);
    setDeckBox(byDeck.box);
    setData(d);
    return d;
  };
  useEffect(() => {
    void reload();
  }, []);
  if (!data) return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-tactics": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: screenTitle,
    accent: "text-amber-200",
    onBack: onBack
  }));
  if (opening) return React.createElement(CardTacticPackOpen, {
    packs: opening,
    onDone: () => setOpening(null)
  });
  const t = data.tactics;
  const lv = data.info.level;
  const open = cardLevelFrames(lv);
  const nextF = cardLevelNextFrame(lv);
  const deck = (decks && decks.decks || []).find(d => d.id === (decks && decks.active)) || (decks && decks.decks || [])[0] || null;
  const monOf = i => deck ? cardMonsterOf(db, deck.monsters[i]) : null;
  const saveFrames = async frames => {
    const [fresh, freshDeck] = await Promise.all([cardTacticsLoad(), cardTacticsDeckLoad()]);
    const next = {
      ...fresh.tactics,
      frames: cardTacticNormalizeFrames(frames)
    };
    const deckEntry = deck ? cardTacticsDeckEntry(freshDeck, deck.id, frames, {
      seed: {
        ids: (decks && decks.decks || []).map(x => x.id),
        frames: fresh.tactics.frames
      }
    }) : null;
    const ok = await saveStoredValuesOrRollback([{
      key: CARD_TACTICS_KEY,
      before: fresh.rawT,
      next
    }, ...(deckEntry ? [deckEntry] : [])], storeGet, storeSet);
    if (!ok) {
      setNotice('保存できませんでした');
      return;
    }
    if (deckEntry) setDeckBox(cardTacticsDeckNormalize(deckEntry.next));
    setData({
      ...fresh,
      tactics: next,
      rawT: next
    });
  };
  const f = cardTacticsFramesOfDeck(deckBox, t, deck && deck.id);
  const uncounted = cardTacticUncounted(f);
  const whyOf = (k, i) => {
    const list = k === 'breeder' ? uncounted.breeder : uncounted.mons[k];
    return list && list[i] || '';
  };
  const rowsOf = k => k === 'breeder' ? f.breeder : f.mons[k];
  const setRows = (k, rows) => saveFrames(k === 'breeder' ? {
    ...f,
    breeder: rows
  } : {
    ...f,
    mons: f.mons.map((r, i) => i === k ? rows : r)
  });
  const maxOf = k => k === 'breeder' ? open.breeder : open.mon;
  const catOf = k => k === 'breeder' ? 'breeder' : 'monster';
  const editRow = (k, i, which) => {
    const rows = rowsOf(k);
    setPick({
      cat: which === 'c' ? 'cond' : catOf(k),
      hideSecs: which === 'c' && k === 'breeder' ? ['このモンスター', '守るとき'] : [],
      title: which === 'c' ? '条件カードを選ぶ' : `${CARD_TACTIC_CAT_STYLE[catOf(k)].label}カードを選ぶ`,
      onPick: (id, sp) => {
        setPick(null);
        if (!id) return;
        const r = {
          ...rows[i],
          [which]: id
        };
        if (which === 'c') {
          if (sp) r.sp = sp;else delete r.sp;
        }
        void setRows(k, rows.map((x, j) => j === i ? r : x));
      }
    });
  };
  const addRow = k => {
    const rows = rowsOf(k);
    if (rows.length >= maxOf(k)) return;
    void setRows(k, [...rows, {
      c: 'any',
      a: k === 'breeder' ? 'save' : 'atk',
      on: true
    }]);
  };
  const pay = async (count, payWith) => {
    if (busy) return;
    setBusy(true);
    try {
      const fresh = await cardTacticsLoad();
      const r = cardTacticsPull(fresh.tactics, count, {
        payWith,
        point
      }, Math.random);
      if (!r) {
        setNotice(payWith === 'ticket' ? 'カードパック券が足りません' : 'ビートPが足りません');
        return;
      }
      Audio_.fgSe.tap();
      const entries = [{
        key: CARD_TACTICS_KEY,
        before: fresh.rawT,
        next: r.next
      }];
      const ok = await onPay(r.cost, entries);
      if (!ok) {
        setNotice('保存できませんでした');
        return;
      }
      setData({
        ...fresh,
        tactics: r.next,
        rawT: r.next
      });
      setOpening(r.packs);
    } finally {
      setBusy(false);
    }
  };
  const exchange = id => {
    setPick(null);
    void (async () => {
      const fresh = await cardTacticsLoad();
      const next = cardTacticsExchange(fresh.tactics, id);
      if (!next) {
        setNotice('かけらが足りません');
        return;
      }
      const ok = await saveStoredValuesOrRollback([{
        key: CARD_TACTICS_KEY,
        before: fresh.rawT,
        next
      }], storeGet, storeSet);
      if (ok) {
        setData({
          ...fresh,
          tactics: next,
          rawT: next
        });
        setOpening([[{
          id,
          r: (cardTacticOf(id) || {}).r || 'N',
          dup: false
        }]]);
      } else setNotice('保存できませんでした');
    })();
  };
  const ownCount = CARD_TACTIC_CARDS.filter(c => cardTacticsOwns(t, c.id)).length;
  const frameTabs = [{
    k: 'base',
    label: '基本',
    icon: '⭐',
    sub: `${f.base.filter(Boolean).length}/${open.base}`
  }, {
    k: 'breeder',
    label: 'ブリーダー',
    icon: '🧑',
    sub: `${f.breeder.length}/${open.breeder}枚`
  }, ...[0, 1, 2].map(i => ({
    k: i,
    label: (monOf(i) || {}).name || ['左のモンスター', '真ん中のモンスター', '右のモンスター'][i],
    mon: monOf(i),
    sub: `${f.mons[i].length}/${open.mon}枚`
  }))];
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-tactics": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: screenTitle,
    accent: "text-amber-200",
    onBack: onBack,
    note: (share ? cardShareOpen() : cardTacticsOpen()) ? '' : '作っている途中(デバッグ)'
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-2`
  }, React.createElement("div", {
    "data-card-tactics-level": true,
    className: `${SCREEN_PANEL_CLASS} py-2`
  }, React.createElement(PlayerRankBadge, {
    kind: "card",
    rank: lv,
    size: "sm"
  }), React.createElement("div", {
    className: "mt-1"
  }, React.createElement(PlayerRankGauge, {
    kind: "card",
    info: {
      rank: lv,
      into: data.info.into,
      need: data.info.need
    }
  })), nextF && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, `次はランク${nextF.at}で${[nextF.base ? `基本${nextF.base}枚目` : '', nextF.breeder ? `ブリーダーに${nextF.breeder}枚目` : '', nextF.mon ? `各モンスターに${nextF.mon}枚目` : ''].filter(Boolean).join('・')}が開く`)), React.createElement("div", {
    className: "flex gap-1"
  }, !listOnly && [...(share ? [['register', '登録']] : []), ['build', '組む'], ['list', `持っている ${ownCount}/${CARD_TACTIC_CARDS.length}`]].map(([k, l]) => React.createElement("button", {
    key: k,
    type: "button",
    "data-card-tactics-tab": k,
    onClick: () => {
      Audio_.fgSe.tap();
      setTab(k);
    },
    className: `flex-1 rounded-xl border-2 py-1.5 text-[12px] font-black ${tab === k ? 'border-amber-300 bg-amber-900/50 text-amber-100' : 'border-slate-700 bg-slate-900 text-slate-300'}`
  }, l))), notice && React.createElement("p", {
    "data-card-tactics-notice": true,
    className: "rounded-lg bg-amber-500/15 p-1.5 text-[12px] font-bold text-amber-100"
  }, notice), tab === 'register' && share && React.createElement(CardDeckShare, {
    key: `reg-${t.frames && JSON.stringify(t.frames).length || 0}`,
    db: db,
    decks: decks,
    collection: share.collection,
    frame: share.frame,
    unlocked: share.unlocked,
    debug: share.debug,
    part: "mine",
    embedded: true,
    onOpenTactics: () => setTab('build')
  }), tab === 'build' && React.createElement("div", {
    "data-card-tactics-build": true,
    className: "space-y-1.5"
  }, React.createElement("div", {
    className: "flex gap-1"
  }, frameTabs.map(x => React.createElement("button", {
    key: x.k,
    type: "button",
    "data-card-tactics-frame": x.k,
    onClick: () => {
      Audio_.fgSe.tap();
      setFrame(x.k);
    },
    className: `min-w-0 flex-1 rounded-lg border-2 px-0.5 py-1 text-center ${frame === x.k ? 'border-amber-300 bg-amber-900/40' : 'border-slate-700 bg-slate-900'}`
  }, x.mon ? React.createElement("img", {
    src: CARD_IMG(x.mon.img),
    alt: "",
    className: "mx-auto h-[30px] w-[22px] rounded object-cover"
  }) : React.createElement("span", {
    className: "block text-[18px] leading-[30px]"
  }, cardIconNode(x.icon, 22)), React.createElement("span", {
    className: "block truncate text-[10px] font-black text-white"
  }, x.label), React.createElement("span", {
    className: "block text-[9px] font-bold text-slate-400"
  }, x.sub)))), frame === 'base' ? React.createElement("div", {
    className: "space-y-1.5"
  }, [0, 1, 2].map(i => {
    const c = cardTacticOf(f.base[i]);
    const locked = i >= open.base;
    const at = (CARD_LEVEL_FRAMES.find(x => x.base === i + 1) || {}).at;
    return React.createElement("button", {
      key: i,
      type: "button",
      "data-card-tactics-base": i,
      disabled: locked,
      onClick: () => setPick({
        cat: 'base',
        title: i === 0 ? 'メインの基本カード' : `サブの基本カード(${i}枚目)`,
        allowNone: true,
        onPick: id => {
          setPick(null);
          void saveFrames({
            ...f,
            base: f.base.map((x, j) => j === i ? id : x)
          });
        }
      }),
      className: `flex w-full items-center gap-2 rounded-xl border-2 p-2 text-left ${locked ? 'border-dashed border-slate-600 bg-slate-900 text-slate-400' : i === 0 ? 'border-amber-200 bg-gradient-to-r from-orange-900 to-amber-700' : 'border-slate-300 bg-gradient-to-r from-slate-700 to-slate-600'}`
    }, React.createElement("span", {
      className: "text-[11px] font-black text-white/80"
    }, i === 0 ? 'メイン' : `サブ${i}`), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("b", {
      className: "block text-[14px] font-black text-white"
    }, locked ? `ランク${at}で開く` : c ? c.name : '(なし)'), !locked && React.createElement("small", {
      className: "block text-[10px] text-white/80",
      style: JA_WRAP_STYLE
    }, c ? c.desc : i === 0 ? 'セットした戦術カードのどれにも当たらない場面は、この型で打つ' : '型を3分の1だけ足す')));
  }), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, "メインはそのまま、サブは型を3分の1だけ足します。")) : React.createElement("div", {
    className: "space-y-1"
  }, rowsOf(frame).map((r, i, all) => React.createElement(CardTacticRow, {
    key: i,
    db: db,
    row: r,
    i: i,
    n: all.length,
    onChange: nr => {
      void setRows(frame, all.map((x, j) => j === i ? nr : x));
    },
    onMove: d => {
      const a = all.slice();
      const j = i + d;
      if (j < 0 || j >= a.length) return;
      [a[i], a[j]] = [a[j], a[i]];
      Audio_.fgSe.tap();
      void setRows(frame, a);
    },
    onRemove: () => {
      Audio_.fgSe.tap();
      void setRows(frame, all.filter((_, j) => j !== i));
    },
    onPickC: () => editRow(frame, i, 'c'),
    onPickA: () => editRow(frame, i, 'a'),
    why: whyOf(frame, i)
  })), rowsOf(frame).length < maxOf(frame) && React.createElement("button", {
    type: "button",
    "data-card-tactics-add": true,
    onClick: () => {
      Audio_.fgSe.tap();
      addRow(frame);
    },
    className: "w-full rounded-xl border-2 border-dashed border-slate-500 py-2 text-[12px] font-black text-slate-200"
  }, "＋ 戦術カードをセットする"), (frame === 'breeder' ? CARD_FRAME_MAX_TEXT('breeder', open.breeder) : CARD_FRAME_MAX_TEXT('mon', open.mon)) && React.createElement("p", {
    className: "text-center text-[11px] font-bold text-slate-400"
  }, frame === 'breeder' ? CARD_FRAME_MAX_TEXT('breeder', open.breeder) : CARD_FRAME_MAX_TEXT('mon', open.mon)), React.createElement("div", {
    className: "flex gap-1.5 pt-1"
  }, frame !== 'breeder' && React.createElement("button", {
    type: "button",
    "data-card-tactics-copy": true,
    onClick: () => {
      Audio_.fgSe.tap();
      void saveFrames({
        ...f,
        mons: [0, 1, 2].map(() => f.mons[frame].slice())
      });
      setNotice('このモンスターの戦術カードを、ほかの2体にも写しました');
    },
    className: "mh-button min-h-[44px] flex-1 rounded-xl text-[11px] font-black"
  }, "このモンスターの戦術カードを", React.createElement("br", null), "ほかの2体にも写す"), React.createElement("button", {
    type: "button",
    "data-card-tactics-auto": true,
    onClick: () => {
      Audio_.fgSe.tap();
      void setRows(frame, cardTacticAutoFill(t, rowsOf(frame), catOf(frame), maxOf(frame)));
    },
    className: "mh-button mh-button-primary min-h-[44px] flex-1 rounded-xl text-[11px] font-black"
  }, "おまかせで", React.createElement("br", null), "あいている所に入れる")), React.createElement("p", {
    className: "text-[11px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, frame === 'breeder' ? '攻撃するときは、モンスターの枠のあとに見ます。ガッツを置くときは、ここだけを見ます。' : '上にセットした戦術カードから順に見て、条件に当たったカードのとおりに、このモンスターが動きます。守るときは、このモンスターが狙われたときに見ます。'))), tab === 'pull' && React.createElement("div", {
    "data-card-tactics-pull": true,
    className: "space-y-2"
  }, React.createElement("div", {
    className: `${SCREEN_PANEL_CLASS} py-2 text-[12px] font-bold text-slate-200`,
    style: JA_WRAP_STYLE
  }, "1回で8枚(N 70%・R 25%・SR 5%)。SR が出ないまま7回引いたら、8回目の最後の1枚は SR。だぶったカードは「かけら」になり、10個でまだ持っていないカードを1枚選べます。", React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-x-3 text-[12px] font-black text-amber-200"
  }, React.createElement("span", {
    "data-card-tactics-point": true
  }, `ビートP ${point.toLocaleString()}`), React.createElement("span", {
    "data-card-tactics-tickets": true
  }, `カードパック券 ${t.tickets}枚`), React.createElement("span", {
    "data-card-tactics-shards": true
  }, `かけら ${t.shards}個`))), React.createElement("button", {
    type: "button",
    "data-card-tactics-buy": "1",
    disabled: busy || point < cardTacticsPrice(1),
    onClick: () => {
      void pay(1, 'point');
    },
    className: "mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black disabled:opacity-40"
  }, "1回引く(300ビートP)"), React.createElement("button", {
    type: "button",
    "data-card-tactics-buy": "5",
    disabled: busy || point < cardTacticsPrice(5),
    onClick: () => {
      void pay(5, 'point');
    },
    className: "mh-button min-h-[52px] w-full rounded-2xl font-black disabled:opacity-40"
  }, "5回まとめて引く(1,350ビートP)"), React.createElement("button", {
    type: "button",
    "data-card-tactics-ticket": true,
    disabled: busy || t.tickets < 1,
    onClick: () => {
      void pay(1, 'ticket');
    },
    className: "mh-button min-h-[48px] w-full rounded-2xl font-black disabled:opacity-40"
  }, `カードパック券で1回引く(残り${t.tickets}枚)`), React.createElement("button", {
    type: "button",
    "data-card-tactics-exchange": true,
    disabled: t.shards < CARD_TACTICS_SHARD_COST,
    onClick: () => setPick({
      cat: 'all-missing',
      title: 'かけら10個で1枚選ぶ',
      onPick: exchange
    }),
    className: "mh-button min-h-[48px] w-full rounded-2xl font-black disabled:opacity-40"
  }, t.shards >= CARD_TACTICS_SHARD_COST ? `かけらで1枚選ぶ(かけら${t.shards}個)` : `かけらで1枚選ぶ(あと${CARD_TACTICS_SHARD_COST - t.shards}個)`)), detailCard && React.createElement(CardTacticDetail, {
    card: detailCard,
    onClose: () => setDetailCard(null)
  }), tab === 'list' && React.createElement("div", {
    "data-card-tactics-list": true,
    className: "space-y-2"
  }, ['base', 'breeder', 'monster', 'cond'].map(cat => React.createElement("div", {
    key: cat
  }, React.createElement("p", {
    className: "mb-1 text-[12px] font-black text-amber-200"
  }, `${CARD_TACTIC_CAT_STYLE[cat].label}カード ${CARD_TACTIC_CARDS.filter(c => c.cat === cat && cardTacticsOwns(t, c.id)).length}/${CARD_TACTIC_CARDS.filter(c => c.cat === cat).length}`), React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5"
  }, CARD_TACTIC_CARDS.filter(c => c.cat === cat).map(c => React.createElement(CardTacticFace, {
    key: c.id,
    card: c,
    small: true,
    owned: cardTacticsOwns(t, c.id),
    count: t.own[c.id] || 0,
    onClick: () => {
      Audio_.fgSe.tap();
      setDetailCard(c);
    }
  }))))))), pick && pick.cat === 'all-missing' && React.createElement("div", {
    "data-card-tactic-picker": "missing",
    className: "fixed inset-0 z-[80] flex flex-col bg-slate-950 p-3",
    style: cardSafePad('.75rem')
  }, React.createElement(ScreenHead, {
    title: pick.title,
    accent: "text-amber-200",
    onBack: () => setPick(null)
  }), React.createElement("div", {
    className: "grid min-h-0 flex-1 grid-cols-3 content-start gap-1.5 overflow-y-auto pb-3"
  }, CARD_TACTIC_CARDS.filter(c => !cardTacticsOwns(t, c.id)).map(c => React.createElement(CardTacticFace, {
    key: c.id,
    card: c,
    small: true,
    onClick: () => {
      Audio_.fgSe.tap();
      pick.onPick(c.id);
    }
  })))), pick && pick.cat !== 'all-missing' && React.createElement(CardTacticPicker, {
    db: db,
    tactics: t,
    cat: pick.cat,
    title: pick.title,
    allowNone: !!pick.allowNone,
    hideSecs: pick.hideSecs || [],
    onPick: pick.onPick,
    onClose: () => setPick(null)
  }));
};
const CARD_FRAME_MAX_TEXT = (kind, n) => {
  const nx = CARD_LEVEL_FRAMES.find(x => (kind === 'breeder' ? x.breeder : x.mon) > n);
  return nx ? `${kind === 'breeder' ? nx.breeder : nx.mon}枚目はランク${nx.at}で開く` : '';
};
const CARD_TACTICS_SHOP_EVENT = 'mh-card-tactics-shop';
const cardTacticsShopChanged = () => {
  try {
    window.dispatchEvent(new Event(CARD_TACTICS_SHOP_EVENT));
  } catch (_) {}
};
const useCardTacticsSave = () => {
  const [t, setT] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () => {
      void cardTacticsLoad().then(d => {
        if (alive) setT(d.tactics);
      }).catch(() => {});
    };
    load();
    window.addEventListener(CARD_TACTICS_SHOP_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(CARD_TACTICS_SHOP_EVENT, load);
    };
  }, []);
  return t;
};
const CardTacticsBand = ({
  point = 0,
  busy = false,
  onBuy,
  onExchange
}) => {
  const t = useCardTacticsSave();
  const [confirm, setConfirm] = useState(false);
  const [picking, setPicking] = useState(false);
  const [opening, setOpening] = useState(null);
  const [msg, setMsg] = useState('');
  const tickets = t ? t.tickets : 0,
    shards = t ? t.shards : 0;
  const canPick = shards >= CARD_TACTICS_SHARD_COST;
  const useTicket = async () => {
    setConfirm(false);
    setMsg('');
    const r = onBuy ? await onBuy(1, 'ticket') : null;
    if (r && r.ok) {
      cardTacticsShopChanged();
      setOpening(r.packs);
    } else setMsg('カードパック券が足りません');
  };
  const exchange = async id => {
    setPicking(false);
    const r = onExchange ? await onExchange(id) : null;
    if (r && r.ok) {
      cardTacticsShopChanged();
      setOpening([[{
        id,
        r: (cardTacticOf(id) || {}).r || 'N',
        dup: false
      }]]);
    } else setMsg('かけらが足りません');
  };
  return React.createElement(React.Fragment, null, React.createElement("div", {
    "data-card-tactics-band": true,
    className: "mb-2 shrink-0 rounded-2xl border-2 border-teal-300/70 px-2.5 py-1.5 text-white",
    style: {
      background: 'linear-gradient(135deg,#134e4aee,#1e1b4bee)'
    }
  }, React.createElement("div", {
    className: "flex items-baseline gap-1 border-b border-white/15 pb-1 text-[12px] font-black text-violet-200"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "🎟️ 所持ビートP"), React.createElement("span", {
    "data-card-tactics-point": true,
    className: "ml-auto font-mono text-[16px] text-white"
  }, Math.max(0, Math.floor(Number(point) || 0)).toLocaleString())), React.createElement("div", {
    className: "mt-1 grid grid-cols-2 gap-1.5"
  }, React.createElement("div", {
    "data-card-tactics-tickets": tickets,
    className: `flex min-h-[36px] items-center gap-1 rounded-xl px-2 ${tickets > 0 ? 'bg-amber-400/20 ring-1 ring-amber-300' : 'bg-white/5'}`
  }, React.createElement("span", {
    className: `min-w-0 flex-1 text-[11px] font-black leading-tight ${tickets > 0 ? 'text-amber-100' : 'text-slate-400'}`
  }, "カードパック券", React.createElement("b", {
    className: "ml-1 text-[14px] text-white"
  }, "×", tickets)), tickets > 0 && React.createElement("button", {
    type: "button",
    "data-card-tactics-ticket": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      setConfirm(true);
    },
    className: "mh-button min-h-[30px] shrink-0 rounded-lg bg-amber-400 px-2 text-[11px] font-black text-stone-900 active:scale-95 disabled:opacity-40"
  }, "使う")), React.createElement("div", {
    "data-card-tactics-shards": shards,
    className: `flex min-h-[36px] items-center gap-1 rounded-xl px-2 ${canPick ? 'bg-sky-400/20 ring-1 ring-sky-300' : 'bg-white/5'}`
  }, React.createElement("span", {
    className: `min-w-0 flex-1 text-[11px] font-black leading-tight ${canPick ? 'text-sky-100' : 'text-slate-400'}`
  }, "かけら", React.createElement("b", {
    className: "ml-1 text-[14px] text-white tabular-nums"
  }, shards), React.createElement("small", {
    className: "ml-1 text-[10px]"
  }, canPick ? '1枚選べます' : `あと${CARD_TACTICS_SHARD_COST - shards}で1枚`)), canPick && React.createElement("button", {
    type: "button",
    "data-card-tactics-exchange": true,
    disabled: busy,
    onClick: () => {
      Audio_.fgSe.tap();
      setPicking(true);
    },
    className: "mh-button min-h-[30px] shrink-0 rounded-lg bg-sky-400 px-2 text-[11px] font-black text-slate-950 active:scale-95 disabled:opacity-40"
  }, "選ぶ"))), msg && React.createElement("p", {
    "data-card-tactics-shop-msg": true,
    className: "mt-1 text-[11px] font-bold text-amber-100"
  }, msg)), confirm && React.createElement(ConfirmSheet, {
    title: "戦術カードパックを1パック開けますか？",
    message: `カードパック券を1枚使います(いま ${tickets}枚)`,
    confirmLabel: "券で開ける",
    onCancel: () => setConfirm(false),
    onConfirm: () => {
      void useTicket();
    }
  }), picking && t && React.createElement("div", {
    "data-card-tactic-picker": "missing",
    className: "fixed inset-0 z-[85] flex flex-col bg-slate-950 p-3",
    style: {
      paddingTop: 'max(.75rem, env(safe-area-inset-top))',
      paddingBottom: 'max(.75rem, env(safe-area-inset-bottom))'
    }
  }, React.createElement(ScreenHead, {
    title: "かけら10個で1枚選ぶ",
    accent: "text-amber-200",
    onBack: () => setPicking(false)
  }), React.createElement("div", {
    className: "grid min-h-0 flex-1 grid-cols-3 content-start gap-1.5 overflow-y-auto pb-3"
  }, CARD_TACTIC_CARDS.filter(c => !cardTacticsOwns(t, c.id)).map(c => React.createElement(CardTacticFace, {
    key: c.id,
    card: c,
    small: true,
    onClick: () => {
      Audio_.fgSe.tap();
      void exchange(c.id);
    }
  })))), opening && React.createElement(CardTacticPackOverlay, {
    packs: opening,
    onDone: () => setOpening(null)
  }));
};
const CardTacticPackOverlay = ({
  packs,
  onDone
}) => React.createElement("div", {
  "data-card-tactic-open-overlay": true,
  className: "fixed inset-0 z-[85] flex flex-col bg-slate-950",
  style: {
    paddingTop: 'env(safe-area-inset-top)',
    paddingBottom: 'env(safe-area-inset-bottom)'
  }
}, React.createElement(CardTacticPackOpen, {
  packs: packs,
  onDone: onDone
}));
const CardTacticPackContents = ({
  t,
  onClose
}) => {
  const [detail, setDetail] = useState(null);
  return React.createElement(React.Fragment, null, React.createElement(CardShopSheet, {
    title: "戦術カードパックの中身",
    onClose: onClose,
    tag: "tactics-contents"
  }, React.createElement("p", {
    className: "mb-1 text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(`全${CARD_TACTIC_CARDS.length}枚(はじめに持っている${CARD_TACTIC_START.length}枚は出ません)`)), ['SR', 'R', 'N'].map(r => React.createElement("div", {
    key: r
  }, React.createElement(CardShopHead, null, `${r}(${CARD_TACTIC_CARDS.filter(c => c.r === r && !c.start).length}枚)`), React.createElement("div", {
    className: "grid grid-cols-3 gap-1.5"
  }, CARD_TACTIC_CARDS.filter(c => c.r === r && !c.start).map(c => React.createElement("div", {
    key: c.id,
    className: "relative"
  }, React.createElement(CardTacticFace, {
    card: c,
    small: true,
    owned: cardTacticsOwns(t, c.id),
    onClick: () => {
      Audio_.fgSe.tap();
      setDetail(c);
    }
  }), !cardTacticsOwns(t, c.id) && React.createElement("span", {
    className: "absolute right-0.5 top-0.5 rounded-md bg-rose-600 px-1 text-[9px] font-black text-white"
  }, "未取得"))))))), detail && React.createElement(CardTacticDetail, {
    card: detail,
    onClose: () => setDetail(null)
  }));
};
const CardTacticPackRates = ({
  onClose
}) => React.createElement(CardShopSheet, {
  title: "戦術カードパックの提供割合",
  onClose: onClose,
  tag: "tactics-rates"
}, React.createElement("div", {
  className: "space-y-2 text-[12px] font-bold text-slate-200",
  style: JA_WRAP_STYLE
}, React.createElement("table", {
  className: "w-full text-left"
}, React.createElement("tbody", null, CARD_TACTICS_RATE.map(([r, p]) => {
  const n = cardTacticsPool(r).length;
  return React.createElement("tr", {
    key: r,
    className: "border-b border-white/10"
  }, React.createElement("td", {
    className: "py-1 font-black",
    style: {
      color: CARD_TACTIC_RARE_COLOR[r] === '#64748b' ? '#cbd5e1' : CARD_TACTIC_RARE_COLOR[r]
    }
  }, r), React.createElement("td", {
    className: "py-1 text-right"
  }, `${Math.round(p * 100)}%`), React.createElement("td", {
    className: "py-1 text-right text-slate-400"
  }, `${n}種類・1枚あたり ${(p / n * 100).toFixed(3)}%`));
}))), React.createElement("p", null, jaWrap(`1パック${CARD_TACTICS_PULL.n}枚。1枚ずつ、上の割合で出ます。`)), React.createElement("p", null, jaWrap(`SR が出ないまま${CARD_TACTICS_PULL.pityAt}パック開けると、${CARD_TACTICS_PULL.pityAt + 1}パック目の最後の1枚は SR です。`)), React.createElement("p", null, jaWrap(`もう持っているカードが出たときは「かけら」1個になります。かけら${CARD_TACTICS_SHARD_COST}個で、まだ持っていないカードを1枚選べます。`)), React.createElement("p", null, jaWrap('カードパック券(カードランクのごほうび)1枚でも、1パック開けられます。'))));
const CardTacticsShop = ({
  point = 0,
  busy = false,
  onBuy
}) => {
  const t = useCardTacticsSave();
  const [sheet, setSheet] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [opening, setOpening] = useState(null);
  const [msg, setMsg] = useState('');
  if (!t) return React.createElement("p", {
    className: "text-[13px] font-bold text-slate-300"
  }, "読み込み中…");
  const P = CARD_TACTICS_PULL;
  const owned = CARD_TACTIC_CARDS.filter(c => cardTacticsOwns(t, c.id)).length;
  const buy = async count => {
    if (busy || !onBuy) return;
    setMsg('');
    const r = await onBuy(count, 'point');
    if (r && r.ok) {
      cardTacticsShopChanged();
      setOpening(r.packs);
      return;
    }
    setMsg(r && r.reason === 'points' ? 'ビートPが足りません' : '保存できませんでした。ビートPは変わっていません');
  };
  return React.createElement("div", {
    "data-card-tactics-shop": true,
    className: "space-y-2 pb-2"
  }, React.createElement("div", {
    "data-card-shop-pack": "tactics",
    className: SCREEN_PANEL_CLASS,
    style: {
      borderColor: `${CARD_TACTIC_PACK_COLOR}cc`
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(CardTacticPackArt, {
    width: 58,
    className: "shrink-0 !rounded-[8px] !border-2"
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "text-[14px] font-black text-white"
  }, "戦術カードパック"), React.createElement("div", {
    className: "text-[11px] font-black text-amber-100"
  }, `登録したデッキの戦い方に使う・持っている ${owned}/${CARD_TACTIC_CARDS.length}`), React.createElement("div", {
    className: "text-[11px] font-bold text-slate-300"
  }, `${P.n}枚入り(N・R・SR)`), React.createElement("div", {
    className: "mt-1 flex gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-card-tactics-contents": true,
    onClick: () => setSheet('contents'),
    className: "min-h-[30px] rounded-lg border border-sky-300/60 bg-sky-900/50 px-2 text-[11px] font-black text-sky-100 active:scale-95"
  }, "中身を見る"), React.createElement("button", {
    type: "button",
    "data-card-tactics-rates": true,
    onClick: () => setSheet('rates'),
    className: "min-h-[30px] rounded-lg border border-amber-300/60 bg-amber-900/40 px-2 text-[11px] font-black text-amber-100 active:scale-95"
  }, "提供割合")))), React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-1.5"
  }, React.createElement("button", {
    type: "button",
    "data-card-tactics-buy": "1",
    disabled: busy || point < cardTacticsPrice(1),
    onClick: () => setConfirm(1),
    className: "mh-button min-h-[44px] rounded-xl bg-orange-500 text-[13px] font-black text-white active:scale-[.98] disabled:opacity-40"
  }, `1パック ${P.price.toLocaleString()}`), React.createElement("button", {
    type: "button",
    "data-card-tactics-buy": P.bundle.n,
    disabled: busy || point < cardTacticsPrice(P.bundle.n),
    onClick: () => setConfirm(P.bundle.n),
    className: "mh-button min-h-[44px] rounded-xl bg-orange-600 text-[13px] font-black text-white active:scale-[.98] disabled:opacity-40"
  }, `${P.bundle.n}パック ${P.bundle.price.toLocaleString()}`, React.createElement("span", {
    className: "block text-[9px] font-bold"
  }, `(${(P.price * P.bundle.n - P.bundle.price).toLocaleString()}おトク)`)))), msg && React.createElement("p", {
    "data-card-tactics-shop-msg": true,
    className: "rounded-xl bg-amber-500/15 p-2 text-[12px] font-bold text-amber-100"
  }, msg), sheet === 'contents' && React.createElement(CardTacticPackContents, {
    t: t,
    onClose: () => setSheet(null)
  }), sheet === 'rates' && React.createElement(CardTacticPackRates, {
    onClose: () => setSheet(null)
  }), confirm && React.createElement(ConfirmSheet, {
    title: `戦術カードパックを${confirm}パック買いますか？`,
    message: `ビートP ${cardTacticsPrice(confirm).toLocaleString()} を使います(いま ${point.toLocaleString()})`,
    confirmLabel: "買って開ける",
    onCancel: () => setConfirm(null),
    onConfirm: () => {
      const n = confirm;
      setConfirm(null);
      void buy(n);
    }
  }), opening && React.createElement(CardTacticPackOverlay, {
    packs: opening,
    onDone: () => setOpening(null)
  }));
};
const cardRankUpcoming = (lv, n = 4) => {
  const out = [];
  for (let r = lv + 1; out.length < n && r <= lv + 50; r++) {
    const g = cardRankRewardOf(r);
    const frame = CARD_LEVEL_FRAMES.find(f => f.at === r);
    if (g.tickets || frame || r === lv + 1) out.push({
      rank: r,
      text: `${cardRankRewardText(r)}${frame ? `・${cardLevelFrameText(frame, false)}` : ''}`
    });
  }
  return out;
};
const CardRankChip = ({
  xp = 0,
  onOpen = null,
  showName = true,
  cls = ''
}) => {
  const info = cardLevelInfo(xp);
  return React.createElement("button", {
    type: "button",
    "data-card-rank-chip": info.level,
    "aria-label": `カードランク ${info.level}。詳しく見る`,
    onClick: () => {
      Audio_.fgSe.tap();
      onOpen && onOpen();
    },
    className: `inline-flex shrink-0 items-center rounded-full border border-white/20 bg-slate-950/60 py-0.5 pl-1 pr-2.5 active:scale-95 ${cls}`
  }, React.createElement(PlayerRankBadge, {
    kind: "card",
    rank: info.level,
    size: "sm",
    showName: showName
  }));
};
const cardRankRewardItems = (r, got = false) => {
  if (!(r >= 2)) return [];
  const g = cardRankRewardOf(r),
    frame = CARD_LEVEL_FRAMES.find(f => f.at === r),
    bonus = r % 5 === 0 ? r * 200 : 0;
  return [{
    icon: '💰',
    text: `ビートP ${(g.point - bonus).toLocaleString()}`
  }, ...(bonus ? [{
    icon: '💰',
    text: `ビートP ${bonus.toLocaleString()}`,
    bonus: true
  }] : []), ...(g.tickets ? [{
    icon: '🎟️',
    text: `カードパック券 ${g.tickets}枚`,
    bonus: true
  }] : []), ...(frame ? [{
    icon: '🧠',
    text: cardLevelFrameText(frame, got)
  }] : [])];
};
const CardRankDetail = ({
  xp = 0,
  onClose
}) => React.createElement(PlayerRankDetail, {
  kind: "card",
  xp: xp,
  rewardsOf: cardRankRewardItems,
  onClose: onClose,
  how: 'フリー対戦・マルチ対戦で戦うと経験値がたまります。強い相手ほど多く、マルチが1番多くたまります。その日初めての勝ちは +30。投了・練習試合ではたまりません。'
});
const cardRankFxGains = gain => {
  let bonusPoint = 0;
  for (let r = gain.from + 1; r <= gain.to; r++) if (r % 5 === 0) bonusPoint += r * 200;
  bonusPoint = Math.min(bonusPoint, gain.points || 0);
  const basePoint = Math.max(0, (gain.points || 0) - bonusPoint);
  const frames = CARD_LEVEL_FRAMES.filter(f => f.at > gain.from && f.at <= gain.to);
  return [...(basePoint ? [{
    icon: '💰',
    text: `ビートP ${basePoint.toLocaleString()}`
  }] : []), ...(bonusPoint ? [{
    icon: '💰',
    text: `ビートP ${bonusPoint.toLocaleString()}`,
    note: '5ランクごとのおまけ',
    bonus: true
  }] : []), ...(gain.tickets ? [{
    icon: '🎟️',
    text: `カードパック券 ${gain.tickets}枚`,
    note: '5ランクごとのおまけ',
    bonus: true
  }] : []), ...frames.map(f => ({
    icon: '🧠',
    text: cardLevelFrameText(f)
  }))];
};
const CardRankResult = ({
  gain
}) => {
  const up = !!(gain && gain.to > gain.from);
  const [fx, setFx] = useState(false);
  const [barStarted, setBarStarted] = useState(false);
  useEffect(() => {
    if (!up || !barStarted) return undefined;
    const t = setTimeout(() => setFx(v => v || 'late'), 5000);
    return () => clearTimeout(t);
  }, [up, barStarted]);
  if (!gain || !(gain.add > 0)) return null;
  const award = {
    add: gain.add,
    parts: gain.parts || [],
    from: gain.from,
    to: gain.to,
    xp: gain.xp,
    gains: gain.gains || []
  };
  return React.createElement(React.Fragment, null, React.createElement(PlayerRankGain, {
    kind: "card",
    award: award,
    next: `ランク${gain.to + 1}で ${cardRankRewardText(gain.to + 1)}`,
    onFull: up ? () => setFx(v => v || true) : null,
    onStart: () => setBarStarted(true)
  }), up && fx && fx !== 'closed' && typeof PlayerRankUpFx === 'function' && React.createElement(PlayerRankUpFx, {
    kind: "card",
    from: gain.from,
    to: gain.to,
    gains: cardRankFxGains(gain),
    onClose: () => setFx('closed')
  }));
};
