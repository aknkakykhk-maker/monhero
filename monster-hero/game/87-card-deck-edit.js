const CARD_DECK_FILTERS = Object.freeze([{
  id: 'all',
  label: '全部'
}, {
  id: 'pow',
  label: 'ちから'
}, {
  id: 'int',
  label: 'かしこさ'
}, {
  id: 'spe',
  label: '特殊'
}, {
  id: 'dge',
  label: '回避'
}, {
  id: 'blk',
  label: '防御'
}, {
  id: 'any',
  label: '全モンスター'
}, {
  id: 'breeder',
  label: 'ブリーダー'
}, {
  id: 'fld',
  label: '全体'
}]);
const cardDeckFilterOk = (c, f) => f === 'all' ? true : f === 'any' ? c.user === 'any' : f === 'breeder' ? c.user === 'breeder' : f === 'fld' ? c.kind === 'fld' : c.kind === f && c.user !== 'any' && c.user !== 'breeder';
const CardDeckTile = ({
  db,
  no,
  inDeck = 0,
  owned = 0,
  dim = false,
  press,
  onTap,
  mark = ''
}) => {
  const c = cardOf(db, no);
  const m = c ? null : cardMonsterOf(db, no);
  const name = c ? c.name : m ? m.name : no;
  return React.createElement("button", _extends({
    type: "button",
    "data-card-deck-tile": no
  }, press(no, onTap, {
    double: false
  }), {
    className: `relative flex flex-col items-center rounded-lg p-0.5 text-center active:scale-95 ${dim ? 'opacity-40' : ''} ${inDeck > 0 ? 'bg-emerald-500/15 ring-2 ring-emerald-300/70' : 'bg-white/5'}`,
    style: {
      WebkitUserSelect: 'none',
      userSelect: 'none'
    }
  }), React.createElement("span", {
    className: "relative block w-full"
  }, React.createElement(CardShine, {
    kind: cardShineOf(db, no),
    className: "rounded-[5px]"
  }, React.createElement("img", {
    src: CARD_IMG(c ? c.img : m ? m.img : no),
    alt: name,
    draggable: false,
    onDragStart: e => e.preventDefault(),
    className: "aspect-[5/7] w-full rounded-[5px] object-cover"
  })), React.createElement("span", {
    "data-card-deck-badge": true,
    className: "absolute bottom-0.5 right-0.5 rounded-md bg-slate-950/90 px-1 text-[10px] font-black text-white"
  }, React.createElement("span", {
    className: "text-emerald-300"
  }, "入", inDeck), "/持", owned)), mark && React.createElement("span", {
    className: "absolute left-0.5 top-0.5 rounded-md bg-amber-400 px-1 text-[9px] font-black text-slate-950"
  }, mark), React.createElement(CardNameFit, {
    name: name,
    className: "mt-0.5 font-bold leading-tight text-slate-100"
  }));
};
const CARD_DECK_VIEWS = Object.freeze([{
  id: 'mon',
  label: 'モンスター'
}, {
  id: 'deck',
  label: 'デッキに入れた'
}, ...CARD_DECK_FILTERS.map(f => f.id === 'all' ? {
  ...f,
  label: '技など全部'
} : f)]);
const CARD_DECK_SORTS = Object.freeze([{
  id: 'kind',
  label: '種類順'
}, {
  id: 'guts',
  label: 'ガッツ順'
}, {
  id: 'no',
  label: '番号順'
}]);
const CardDeckPickTile = ({
  db,
  no,
  inDeck,
  limit,
  canAdd,
  press,
  onAdd,
  onRemove,
  onDetail = null,
  unusable = false
}) => {
  const c = cardOf(db, no);
  const m = c ? null : cardMonsterOf(db, no);
  const name = c ? c.name : m ? m.name : no;
  return React.createElement("div", {
    "data-card-deck-pick": no,
    className: `relative flex min-w-0 flex-col rounded-lg p-0.5 ${inDeck > 0 ? 'bg-emerald-500/15 ring-2 ring-emerald-300/70' : 'bg-white/5'}`
  }, unusable && React.createElement("span", {
    "data-card-deck-unusable-tag": no,
    className: "pointer-events-none absolute inset-x-0.5 top-[38%] z-[1] rounded-sm bg-slate-950/85 py-0.5 text-center text-[10px] font-black leading-tight text-rose-200"
  }, "このデッキのモンスターは使えない"), React.createElement("button", _extends({
    type: "button",
    "data-card-deck-tile": no
  }, press(no, onAdd, {
    double: false
  }), {
    className: `block w-full active:scale-95 ${!canAdd && inDeck === 0 || unusable ? 'opacity-45' : ''}`,
    style: {
      WebkitUserSelect: 'none',
      userSelect: 'none'
    },
    "aria-label": `${name}を1枚入れる`
  }), React.createElement(CardShine, {
    kind: cardShineOf(db, no),
    className: "rounded-[5px]"
  }, React.createElement("img", {
    src: CARD_IMG(c ? c.img : m ? m.img : no),
    alt: name,
    draggable: false,
    onDragStart: e => e.preventDefault(),
    className: "aspect-[5/7] w-full rounded-[5px] object-cover"
  }))), React.createElement("div", {
    className: "mt-0.5 flex items-center gap-0.5"
  }, React.createElement(CardNameFit, {
    name: name,
    className: "min-w-0 flex-1 font-bold leading-tight text-slate-100",
    twoLine: true,
    tall: true
  }), onDetail && React.createElement("button", {
    type: "button",
    "data-card-deck-info": no,
    onClick: e => {
      e.stopPropagation();
      Audio_.fgSe.tap();
      onDetail();
    },
    "aria-label": `${name}の詳細`,
    className: "flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border border-white/50 bg-slate-950/80 font-serif text-[11px] font-black italic leading-none text-white active:scale-90"
  }, "i")), React.createElement("div", {
    className: "mt-0.5 flex items-center justify-between gap-0.5"
  }, React.createElement("button", {
    type: "button",
    "data-card-deck-minus": no,
    disabled: inDeck === 0,
    onClick: onRemove,
    "aria-label": `${name}を1枚外す`,
    className: "flex h-[28px] w-[27px] shrink-0 items-center justify-center rounded-md bg-rose-600 text-[18px] font-black leading-none text-white active:scale-90 disabled:bg-slate-700 disabled:text-slate-500"
  }, "−"), React.createElement("span", {
    "data-card-deck-in": no,
    className: "min-w-0 whitespace-nowrap text-center text-[11px] font-black tabular-nums text-white"
  }, inDeck, React.createElement("span", {
    className: "text-[9px] text-slate-400"
  }, "/", limit)), React.createElement("button", {
    type: "button",
    "data-card-deck-plus": no,
    disabled: !canAdd,
    onClick: onAdd,
    "aria-label": `${name}を1枚入れる`,
    className: "flex h-[28px] w-[27px] shrink-0 items-center justify-center rounded-md bg-emerald-600 text-[18px] font-black leading-none text-white active:scale-90 disabled:bg-slate-700 disabled:text-slate-500"
  }, "＋")));
};
const cardDeckUnusableCards = (db, deck) => {
  const mons = (deck && Array.isArray(deck.monsters) ? deck.monsters : []).map(no => cardMonsterOf(db, no)).filter(Boolean);
  return (deck && Array.isArray(deck.cards) ? deck.cards : []).filter(no => {
    const c = cardOf(db, no);
    if (!c || !c.ready) return true;
    if (!mons.length || c.user === 'breeder' || c.user === 'any' || c.kind === 'fld') return false;
    return !mons.some(m => cardUsableBy(c, {
      ...m,
      ko: false
    }));
  });
};
const CardDeckEditor = ({
  db,
  collection,
  deck: deck0,
  onSave,
  onCancel,
  advisor = null
}) => {
  const [deck, setDeck] = useState(() => ({
    ...deck0,
    monsters: deck0.monsters.slice(),
    cards: deck0.cards.slice()
  }));
  const [view, setView] = useState(deck0.monsters.length < 3 ? 'mon' : 'all');
  const [boxOpen, setBoxOpen] = useState(deck0.monsters.length < 3);
  const chipsRow = useRef(null);
  useEffect(() => {
    try {
      const row = chipsRow.current;
      if (!row) return;
      const idx = CARD_DECK_VIEWS.findIndex(f => f.id === view);
      if (idx <= 2) {
        row.scrollLeft = 0;
        return;
      }
      const el = row.querySelector(`[data-card-deck-filter="${view}"]`);
      if (!el) return;
      if (el.offsetLeft < row.scrollLeft) row.scrollLeft = el.offsetLeft - 8;else if (el.offsetLeft + el.offsetWidth > row.scrollLeft + row.clientWidth - 24) row.scrollLeft = el.offsetLeft + el.offsetWidth - row.clientWidth + 32;
    } catch (_) {}
  }, [view]);
  const [sort, setSort] = useState('kind');
  const [usableOnly, setUsableOnly] = useState(true);
  const [notice, setNotice] = useState('');
  const [detail, setDetail] = useState(null);
  const [leave, setLeave] = useState(false);
  const [dropAsk, setDropAsk] = useState(null);
  const [ask, setAsk] = useState(null);
  const press = useCardLongPress(no => setDetail(no));
  const short = typeof window !== 'undefined' && window.innerHeight < 760 && window.innerHeight > window.innerWidth;
  const [land, setLand] = useState(() => typeof window !== 'undefined' && window.innerWidth > window.innerHeight);
  useEffect(() => {
    const on = () => setLand(window.innerWidth > window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const col = collection || {};
  const changed = JSON.stringify(deck) !== JSON.stringify(deck0);
  const rules = cardDeckProblems(db, deck);
  const own = cardDeckOwnProblems(db, deck, col);
  const ready = rules.length === 0 && own.length === 0;
  const mons = deck.monsters.map(no => ({
    ...cardMonsterOf(db, no),
    ko: false
  })).filter(m => m && m.no);
  const countOf = no => deck.cards.filter(x => x === no).length + deck.monsters.filter(x => x === no).length;
  const add = no => {
    const why = cardDeckAddReason(db, deck, no, col);
    if (why) {
      setNotice(why);
      return;
    }
    Audio_.fgSe.tap();
    setNotice('');
    if (cardMonsterOf(db, no)) setDeck(d => ({
      ...d,
      monsters: [...d.monsters, no]
    }));else setDeck(d => ({
      ...d,
      cards: [...d.cards, no]
    }));
  };
  const removeOne = no => {
    Audio_.fgSe.tap();
    setNotice('');
    setDeck(d => {
      if (d.monsters.includes(no)) return {
        ...d,
        monsters: d.monsters.filter(x => x !== no)
      };
      const k = d.cards.lastIndexOf(no);
      return k < 0 ? d : {
        ...d,
        cards: [...d.cards.slice(0, k), ...d.cards.slice(k + 1)]
      };
    });
  };
  const sortKey = no => {
    const c = cardOf(db, no);
    if (sort === 'guts' && c) return `${String(c.guts ?? 9).padStart(2, '0')}-${cardSortKey(db, no)}`;
    if (sort === 'no') return String(no).padStart(6, '0');
    return cardSortKey(db, no);
  };
  const bySort = (a, b) => sortKey(a) < sortKey(b) ? -1 : 1;
  const ownedCards = Object.keys(col).filter(no => {
    const c = cardOf(db, no);
    return c && c.ready && col[no] > 0;
  });
  const ownedMons = Object.keys(col).filter(no => cardMonsterOf(db, no) && col[no] > 0).sort();
  const usable = no => {
    const c = cardOf(db, no);
    return !usableOnly || !mons.length || c.user === 'breeder' || mons.some(m => cardUsableBy(c, m));
  };
  const unusableIn = no => {
    const c = cardOf(db, no);
    return !!c && mons.length > 0 && c.user !== 'any' && c.user !== 'breeder' && c.kind !== 'fld' && !mons.some(m => cardUsableBy(c, m));
  };
  const unusableCount = cardDeckDeadCount(db, deck);
  const dropList = cardDeckUnusableCards(db, deck);
  const dropNames = list => Object.entries(list.reduce((a, no) => ({
    ...a,
    [no]: (a[no] || 0) + 1
  }), {})).map(([no, n]) => `${(cardOf(db, no) || {}).name || no}${n > 1 ? `×${n}` : ''}`).join('・');
  const dropNow = () => {
    const list = dropList;
    if (!list.length) return;
    setDeck(d => {
      const left = [...list];
      return {
        ...d,
        cards: d.cards.filter(no => {
          const k = left.indexOf(no);
          if (k < 0) return true;
          left.splice(k, 1);
          return false;
        })
      };
    });
    setNotice(`外しました: ${dropNames(list)}`);
  };
  const shown = view === 'mon' ? ownedMons : view === 'deck' ? [...deck.monsters, ...[...new Set(deck.cards)].sort((a, b) => unusableIn(b) - unusableIn(a) || bySort(a, b))] : ownedCards.filter(no => cardDeckFilterOk(cardOf(db, no), view) && usable(no)).sort(bySort);
  const tile = no => {
    const inDeck = countOf(no);
    const limit = cardMonsterOf(db, no) ? 1 : Math.min(3, col[no] || 0);
    return React.createElement(CardDeckPickTile, {
      key: no,
      db: db,
      no: no,
      inDeck: inDeck,
      limit: limit,
      canAdd: !cardDeckAddReason(db, deck, no, col),
      press: press,
      onAdd: () => add(no),
      onRemove: () => removeOne(no),
      onDetail: () => setDetail(no),
      unusable: countOf(no) > 0 && unusableIn(no)
    });
  };
  const chip = on => `shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${on ? 'bg-amber-300 text-slate-950' : 'border border-white/20 bg-slate-900 text-slate-300'}`;
  const footer = React.createElement("div", {
    className: `${SCREEN_FOOTER_CLASS} grid grid-cols-1 gap-2 ${land ? 'shrink-0' : ''}`
  }, React.createElement("button", {
    type: "button",
    "data-card-deck-save": true,
    className: `mh-button mh-button-primary ${land ? 'min-h-[44px]' : 'min-h-[52px]'} rounded-2xl font-black active:scale-[.98]`,
    onClick: () => {
      Audio_.fgSe.tap();
      onSave({
        ...deck,
        name: (deck.name || '').trim() || 'デッキ'
      });
    }
  }, "保存する"));
  const sortLabel = (CARD_DECK_SORTS.find(x => x.id === sort) || CARD_DECK_SORTS[0]).label;
  const canAsk = !!advisor && cardAiTalkOn() && deck.monsters.length > 0;
  const consult = async () => {
    Audio_.fgSe.tap();
    setAsk({
      busy: true
    });
    const r = await cardTalkFetch('deck', {
      who: advisor.id,
      facts: cardTalkDeckFacts(db, deck, col)
    });
    setAsk(r ? {
      text: r.text,
      face: r.face,
      picks: cardTalkCheckPicks(db, deck, col, r.picks)
    } : {
      text: CARD_TALK_DECK_SORRY,
      face: 'troubled',
      picks: []
    });
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-deck-edit": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "デッキを組む",
    accent: "text-amber-200",
    onBack: () => changed ? setLeave(true) : onCancel()
  }), React.createElement("div", {
    className: "flex min-h-0 flex-1 flex-col landscape:flex-row landscape:gap-2"
  }, React.createElement("div", {
    className: "flex shrink-0 flex-col landscape:min-h-0 landscape:w-[36%] landscape:max-w-[340px]"
  }, React.createElement("div", {
    className: "contents landscape:flex landscape:min-h-0 landscape:flex-1 landscape:flex-col landscape:overflow-y-auto"
  }, React.createElement("div", {
    className: `${SCREEN_PANEL_FLAT_CLASS} shrink-0 space-y-1.5`
  }, !land && React.createElement("button", {
    type: "button",
    "data-card-deck-bar": boxOpen ? 'open' : 'closed',
    onClick: () => {
      Audio_.fgSe.tap();
      setBoxOpen(v => !v);
    },
    "aria-expanded": boxOpen,
    className: "flex w-full items-center gap-1.5 text-left active:scale-[.99]"
  }, React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[14px] font-black text-white"
  }, boxOpen ? React.createElement("span", {
    className: "text-[12px] text-slate-300"
  }, "名前と3体をなおす") : React.createElement(React.Fragment, null, (deck.name || '').trim() || 'デッキ', " ", React.createElement("span", {
    className: "text-[11px] text-slate-400"
  }, "✎"))), !boxOpen && deck.monsters.map(no => {
    const m = cardMonsterOf(db, no);
    return m ? React.createElement("img", {
      key: no,
      src: CARD_IMG(m.img),
      alt: m.name,
      draggable: false,
      className: "h-[30px] rounded-[3px] shadow"
    }) : null;
  }), !boxOpen && React.createElement("span", {
    className: `shrink-0 text-[15px] font-black ${deck.cards.length === CARD_BATTLE_DECK_SIZE ? 'text-emerald-300' : 'text-white'}`
  }, deck.cards.length, React.createElement("span", {
    className: "text-[11px] text-slate-400"
  }, "/", CARD_BATTLE_DECK_SIZE)), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 text-[12px] text-slate-400"
  }, boxOpen ? '▴' : '▾')), React.createElement("div", {
    className: !land && !boxOpen ? 'hidden' : 'space-y-1.5'
  }, React.createElement("input", {
    "data-card-deck-name": true,
    value: deck.name,
    maxLength: 20,
    onChange: e => setDeck(d => ({
      ...d,
      name: e.target.value
    })),
    className: "w-full rounded-lg border border-white/20 bg-slate-950 px-2 py-1.5 text-[14px] font-black text-white landscape:py-1 landscape:text-[13px]",
    "aria-label": "デッキの名前"
  }), React.createElement("div", {
    className: "flex items-end gap-1.5"
  }, [0, 1, 2].map(i => {
    const no = deck.monsters[i];
    const m = no ? cardMonsterOf(db, no) : null;
    const size = short ? {
      maxWidth: 'min(52px, 6vh)'
    } : undefined;
    return m ? React.createElement("button", _extends({
      key: i,
      type: "button",
      "data-card-deck-mon": i
    }, press(no, () => removeOne(no), {
      double: false
    }), {
      "aria-label": `${m.name}を外す`,
      className: "relative w-[15%] max-w-[52px] active:scale-95 landscape:max-w-[40px]",
      style: size
    }), React.createElement("img", {
      src: CARD_IMG(m.img),
      alt: m.name,
      draggable: false,
      className: "aspect-[5/7] w-full rounded-[5px] object-cover"
    }), React.createElement("span", {
      className: "absolute -right-1 -top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-rose-600 text-[13px] font-black leading-none text-white shadow"
    }, "−")) : React.createElement("button", {
      key: i,
      type: "button",
      "data-card-deck-mon": i,
      onClick: () => setView('mon'),
      style: size,
      className: "flex aspect-[5/7] w-[15%] max-w-[52px] items-center justify-center rounded-[5px] border-2 border-dashed border-white/30 text-[18px] text-white/50 landscape:max-w-[40px]"
    }, "＋");
  }), React.createElement("div", {
    className: "min-w-0 flex-1 text-right"
  }, React.createElement("div", {
    "data-card-deck-count": true,
    className: `text-[20px] font-black ${deck.cards.length === CARD_BATTLE_DECK_SIZE ? 'text-emerald-300' : 'text-white'}`
  }, deck.cards.length, React.createElement("span", {
    className: "text-[12px] text-slate-400"
  }, "/", CARD_BATTLE_DECK_SIZE, "枚")), React.createElement("div", {
    "data-card-deck-ready": ready ? 'ok' : 'ng',
    className: `text-[11px] font-black ${ready ? 'text-emerald-300' : 'text-amber-200'}`
  }, ready ? '対戦に使えます' : 'まだ対戦に使えません')))), !ready && React.createElement("div", {
    "data-card-deck-problems": true,
    className: "text-[11px] font-bold leading-snug text-rose-300",
    style: JA_WRAP_STYLE
  }, [...rules, ...own].slice(0, 2).join(' / ')), unusableCount > 0 && React.createElement(TapCard, {
    "data-card-deck-dead": unusableCount,
    onClick: () => {
      Audio_.fgSe.tap();
      setView('deck');
      setNotice('');
    },
    className: "rounded-xl border border-amber-300/50 bg-amber-950/60 px-2 py-1.5 text-[11px] font-bold leading-snug text-amber-200",
    style: {
      ...JA_WRAP_STYLE,
      paddingRight: 18
    }
  }, jaWrap(`使えないカードが${unusableCount}枚入っています(混血は、守りはサブの種族のものだけ)`)), dropList.length > 0 && React.createElement("button", {
    type: "button",
    "data-card-deck-drop-dead": dropList.length,
    onClick: () => {
      Audio_.fgSe.tap();
      setDropAsk(dropList);
    },
    className: "mh-button min-h-[36px] w-full rounded-xl border border-amber-300/70 bg-amber-900/40 px-2 text-[12px] font-black text-amber-100 active:scale-[.98]",
    style: JA_LABEL_STYLE
  }, jaWrap(`使えないカードを外す(${dropList.length}枚)`)), notice && React.createElement("div", {
    "data-card-deck-notice": true,
    className: "text-[12px] font-black text-amber-200",
    style: JA_LABEL_STYLE
  }, jaWrap(notice))), React.createElement("div", {
    ref: chipsRow,
    "data-card-deck-chips": true,
    className: "mh-scroll relative mt-1.5 flex shrink-0 gap-1 overflow-x-auto pb-1 pr-6 landscape:flex-wrap landscape:overflow-visible landscape:pr-0",
    style: land ? undefined : {
      WebkitMaskImage: 'linear-gradient(to right, #000 82%, transparent)',
      maskImage: 'linear-gradient(to right, #000 82%, transparent)'
    }
  }, React.createElement("button", {
    type: "button",
    "data-card-deck-usable": true,
    onClick: () => setUsableOnly(v => !v),
    className: chip(usableOnly)
  }, usableOnly ? '✓ ' : '', "使えるカードだけ"), React.createElement("button", {
    type: "button",
    "data-card-deck-sort": sort,
    onClick: () => setSort(s => CARD_DECK_SORTS[(CARD_DECK_SORTS.findIndex(x => x.id === s) + 1) % CARD_DECK_SORTS.length].id),
    className: chip(false)
  }, "並び: ", sortLabel, " ▾"), CARD_DECK_VIEWS.map(f => React.createElement("button", {
    key: f.id,
    type: "button",
    "data-card-deck-filter": f.id,
    onClick: () => {
      setView(f.id);
      setNotice('');
    },
    className: chip(view === f.id)
  }, f.id === 'mon' ? `モンスター ${deck.monsters.length}/3` : f.id === 'deck' ? `デッキ ${deck.cards.length}枚+${deck.monsters.length}体` : f.label)), canAsk && React.createElement("button", {
    type: "button",
    "data-card-deck-ask": true,
    onClick: () => {
      void consult();
    },
    className: chip(false)
  }, "💬 ", advisor.name, "に相談"))), land && footer), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} pb-2 landscape:flex-1`
  }, view === 'mon' && React.createElement("p", {
    className: "mb-1 text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('3体選びます。同じモンスターは1体まで(キラも同じモンスター)')), shown.length ? React.createElement("div", {
    "data-card-deck-grid": true,
    className: "grid gap-1.5",
    style: {
      gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))'
    }
  }, shown.map(tile)) : React.createElement(ScreenEmpty, {
    emoji: "🃏",
    lines: view === 'deck' ? ['まだカードが入っていません', '「技など全部」から入れてください'] : ['当てはまるカードがありません']
  }))), !land && footer, ask && React.createElement("div", {
    "data-card-deck-ask-sheet": true,
    className: "fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-2 sm:items-center",
    style: cardSafePad('.5rem'),
    onClick: () => {
      if (!ask.busy) setAsk(null);
    }
  }, React.createElement("div", {
    className: "w-full max-w-[420px] rounded-2xl border border-white/15 bg-slate-900 p-3",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-start gap-2"
  }, advisor.face && React.createElement("img", {
    src: advisor.face,
    alt: "",
    className: "h-12 w-12 shrink-0 rounded-full border-2 object-cover",
    style: {
      borderColor: advisor.accent
    }
  }), React.createElement("div", {
    "data-card-deck-ask-text": true,
    className: "min-w-0 flex-1 rounded-2xl border-2 bg-white px-2 py-1.5 text-[13px] font-extrabold leading-snug text-[#1f1333]",
    style: {
      borderColor: advisor.accent,
      ...JA_WRAP_STYLE
    }
  }, cardJaWrap(ask.busy ? 'うーん、どうしようかな…' : ask.text))), !ask.busy && ask.picks.length > 0 && React.createElement("div", {
    className: "mt-2 space-y-1"
  }, ask.picks.map(p => {
    const why = cardDeckAddReason(db, deck, p.no, col);
    return React.createElement("div", {
      key: p.no,
      "data-card-deck-ask-pick": p.no,
      className: "flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/70 px-2 py-1"
    }, React.createElement("button", {
      type: "button",
      onClick: () => setDetail(p.no),
      className: "min-w-0 flex-1 text-left"
    }, React.createElement("b", {
      className: "block text-[12px] font-black text-white"
    }, p.name), p.reason && React.createElement("small", {
      className: "block text-[10px] font-bold text-slate-400",
      style: JA_WRAP_STYLE
    }, p.reason)), React.createElement("button", {
      type: "button",
      disabled: !!why,
      onClick: () => add(p.no),
      className: `min-h-[36px] shrink-0 rounded-full px-3 text-[11px] font-black ${why ? 'border border-white/15 bg-slate-800 text-slate-500' : 'bg-amber-300 text-slate-950 active:scale-95'}`
    }, why ? '入れられない' : '入れる'));
  })), !ask.busy && React.createElement("button", {
    type: "button",
    onClick: () => {
      Audio_.fgSe.tap();
      setAsk(null);
    },
    className: "mh-button mh-button-secondary mt-2 min-h-[44px] w-full rounded-2xl border border-white/20 bg-slate-800 font-black"
  }, "閉じる"))), detail && React.createElement(CardDetailModal, {
    db: db,
    no: detail,
    onClose: () => setDetail(null)
  }), dropAsk && React.createElement(ConfirmSheet, {
    title: `使えないカードを${dropAsk.length}枚外しますか？`,
    message: `外すカード: ${dropNames(dropAsk)}(外したあと「保存する」を押すとデッキに残ります)`,
    confirmLabel: "外す",
    onCancel: () => setDropAsk(null),
    onConfirm: () => {
      setDropAsk(null);
      Audio_.fgSe.tap();
      dropNow();
    }
  }), leave && React.createElement(ConfirmSheet, {
    title: "保存せずに戻りますか？",
    message: "組みかえたところは消えます",
    confirmLabel: "保存せずに戻る",
    danger: true,
    onCancel: () => setLeave(false),
    onConfirm: () => {
      setLeave(false);
      onCancel();
    }
  }));
};
const CardDeckList = ({
  db,
  collection,
  decks,
  onBack,
  onEdit,
  onPut,
  onRemove,
  onActive
}) => {
  const [confirmDel, setConfirmDel] = useState(null);
  const col = collection || {};
  const full = decks.decks.length >= CARD_DECK_MAX;
  const newDeck = () => {
    Audio_.fgSe.tap();
    onEdit({
      id: cardNewDeckId(decks.decks, Date.now()),
      name: `デッキ${decks.decks.length + 1}`,
      monsters: [],
      cards: []
    });
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-deck-list": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "デッキ編成",
    accent: "text-amber-200",
    onBack: onBack
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-2`
  }, React.createElement("p", {
    "data-card-deck-count": decks.decks.length,
    className: "text-[11px] font-bold text-slate-400"
  }, `デッキ ${decks.decks.length} / ${CARD_DECK_MAX}・使用中のデッキで対戦します`), [...decks.decks].sort((a, b) => (b.id === decks.active) - (a.id === decks.active)).map(d => {
    const ready = cardDeckReady(db, d, col);
    const on = d.id === decks.active;
    const dead = cardDeckDeadCount(db, d);
    const del = React.createElement(PlateButton, {
      thin: true,
      "data-card-deck-del": d.id,
      disabled: decks.decks.length <= 1,
      style: {
        color: '#fecdd3'
      },
      onClick: () => setConfirmDel(d)
    }, "消す");
    const copy = React.createElement(PlateButton, {
      thin: true,
      "data-card-deck-copy": d.id,
      disabled: full,
      onClick: () => {
        Audio_.fgSe.tap();
        onPut({
          ...d,
          id: cardNewDeckId(decks.decks, Date.now()),
          name: `${d.name}のコピー`.slice(0, 20),
          monsters: d.monsters.slice(),
          cards: d.cards.slice()
        });
      }
    }, "コピー");
    const edit = React.createElement(PlateButton, {
      thin: true,
      "data-card-deck-open": d.id,
      onClick: () => {
        Audio_.fgSe.tap();
        onEdit(d);
      }
    }, "組む");
    const info = React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("div", {
      className: `${on ? 'text-[16px]' : 'text-[13px]'} font-black leading-tight text-white`,
      style: JA_LABEL_STYLE
    }, jaWrap(d.name)), React.createElement("div", {
      className: `text-[11px] font-bold ${ready ? 'text-emerald-300' : 'text-amber-200'}`
    }, d.cards.length, "/", CARD_BATTLE_DECK_SIZE, "枚・", on ? ready ? '対戦に使えます' : 'まだ対戦に使えません' : ready ? '使えます' : 'まだ使えません'), dead > 0 && React.createElement("div", {
      "data-card-deck-dead": d.id,
      className: "text-[11px] font-bold text-amber-200"
    }, `使えないカード ${dead}枚`));
    if (on) return React.createElement("div", {
      key: d.id,
      "data-card-deck-row": d.id,
      className: `${SCREEN_PANEL_CLASS} !border-2 !border-[#fde047]`
    }, React.createElement("div", {
      className: "flex items-start gap-2"
    }, info, React.createElement("span", {
      "data-card-deck-using": d.id,
      className: "shrink-0 rounded-full bg-[#fde047] px-2 py-0.5 text-[11px] font-black text-slate-950"
    }, "使用中")), React.createElement("div", {
      className: "mt-2 grid grid-cols-3 gap-2"
    }, [0, 1, 2].map(i => {
      const m = cardMonsterOf(db, d.monsters[i]);
      return m ? React.createElement("img", {
        key: i,
        src: CARD_IMG(m.img),
        alt: m.name,
        className: "aspect-[5/7] w-full rounded-lg object-cover"
      }) : React.createElement("div", {
        key: i,
        className: "aspect-[5/7] w-full rounded-lg border border-white/15 bg-black/30"
      });
    })), React.createElement("div", {
      className: "mt-2 grid grid-cols-3 gap-2"
    }, edit, copy, del));
    return React.createElement("div", {
      key: d.id,
      "data-card-deck-row": d.id,
      className: SCREEN_PANEL_CLASS
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement("div", {
      className: "flex shrink-0 gap-1"
    }, [0, 1, 2].map(i => {
      const m = cardMonsterOf(db, d.monsters[i]);
      return m ? React.createElement("img", {
        key: i,
        src: CARD_IMG(m.img),
        alt: m.name,
        className: "h-[62px] w-[44px] rounded-md object-cover"
      }) : React.createElement("div", {
        key: i,
        className: "h-[62px] w-[44px] rounded-md border border-white/15 bg-black/30"
      });
    })), info), React.createElement("div", {
      className: "mt-2 grid grid-cols-4 gap-1.5"
    }, React.createElement(PlateButton, {
      thin: true,
      "data-card-deck-use": d.id,
      disabled: !ready,
      onClick: () => {
        Audio_.fgSe.tap();
        onActive(d.id);
      }
    }, "使う"), edit, copy, del));
  }), Array.from({
    length: Math.min(1, Math.max(0, CARD_DECK_MAX - decks.decks.length))
  }, (_, i) => React.createElement("button", {
    key: `slot${i}`,
    type: "button",
    "data-card-deck-slot": i,
    onClick: newDeck,
    className: "mh-button flex min-h-[56px] w-full items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-black/30 text-[13px] font-black text-slate-400 active:translate-y-[2px]"
  }, React.createElement("span", {
    className: "text-[16px]"
  }, "＋"), `あと${CARD_DECK_MAX - decks.decks.length}個作れます`))), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, React.createElement(PlateButton, {
    wide: true,
    "data-card-deck-new": true,
    disabled: full,
    onClick: newDeck
  }, full ? `デッキは${CARD_DECK_MAX}個までです` : '新しいデッキを作る')), confirmDel && React.createElement(ConfirmSheet, {
    title: `「${confirmDel.name}」を消しますか？`,
    message: "デッキだけを消します(カードは消えません)",
    confirmLabel: "消す",
    danger: true,
    onCancel: () => setConfirmDel(null),
    onConfirm: () => {
      const id = confirmDel.id;
      setConfirmDel(null);
      onRemove(id);
    }
  }));
};
const CARD_DEX_MODES = Object.freeze([{
  id: 'pack',
  label: 'パック別'
}, {
  id: 'species',
  label: '血統別'
}, {
  id: 'sub',
  label: 'サブ血統別'
}, {
  id: 'kind',
  label: '種類別'
}]);
const CARD_DEX_TABS = Object.freeze([...CARD_PACKS.map(p => ({
  id: String(p.no),
  label: `第${p.no}弾`
})), {
  id: 'hybrid',
  label: '混血'
}]);
const CARD_DEX_KINDS = Object.freeze([{
  id: 'mon',
  label: 'モンスター'
}, ...CARD_DECK_FILTERS.filter(f => f.id !== 'all')]);
const cardDexList = (db, tab) => {
  if (tab === 'hybrid') return Object.values(db.monsters).filter(m => String(m.wave) === 'hybrid').map(m => m.no).sort();
  const pack = CARD_PACKS.find(p => String(p.no) === tab);
  if (!pack) return [];
  const all = cardPackAllCards(db, pack);
  return [...all.monsters, ...all.cards];
};
const cardDexAll = db => [...new Set(CARD_DEX_TABS.flatMap(t => cardDexList(db, t.id)))];
const cardDexSpeciesOf = (db, no) => {
  const m = cardMonsterOf(db, no);
  if (m) return String(m.wave) === 'hybrid' ? m.main : m.species;
  const c = cardOf(db, no);
  return c && c.user !== 'any' && c.user !== 'breeder' ? c.user : null;
};
const cardDexSubOf = (db, no) => {
  const m = cardMonsterOf(db, no);
  if (!m) return null;
  return String(m.wave) === 'hybrid' ? m.sub || 'unknown' : m.species;
};
const cardDexIsPure = (db, no) => {
  const m = cardMonsterOf(db, no);
  return !!m && String(m.wave) !== 'hybrid';
};
const cardDexTabsOf = (db, mode) => {
  const speciesTabs = () => CARD_PACKS.flatMap(p => p.species).map(sp => ({
    id: sp,
    label: (Object.values(db.monsters).find(m => m.species === sp && !m.variant) || {}).name || sp
  }));
  if (mode === 'species') return speciesTabs();
  if (mode === 'sub') return [...speciesTabs(), ...(Object.values(db.monsters).some(m => String(m.wave) === 'hybrid' && (m.sub || 'unknown') === 'unknown') ? [{
    id: 'unknown',
    label: '？？？(レア)'
  }] : [])];
  if (mode === 'kind') return CARD_DEX_KINDS;
  return CARD_DEX_TABS;
};
const cardDexListOf = (db, mode, tab, all = cardDexAll(db)) => {
  if (mode === 'species') return all.filter(no => cardDexSpeciesOf(db, no) === tab);
  if (mode === 'sub') return all.filter(no => cardDexSubOf(db, no) === tab);
  if (mode === 'kind') return all.filter(no => tab === 'mon' ? !!cardMonsterOf(db, no) : !cardMonsterOf(db, no) && !!cardOf(db, no) && cardDeckFilterOk(cardOf(db, no), tab));
  return cardDexList(db, tab);
};
const cardDexPackMap = db => {
  const out = {};
  CARD_PACKS.forEach(p => {
    const a = cardPackAllCards(db, p);
    [...a.monsters, ...a.cards].forEach(no => {
      if (!out[no]) out[no] = String(p.no);
    });
  });
  Object.values(db.monsters).forEach(m => {
    if (String(m.wave) === 'hybrid' && !out[m.no]) out[m.no] = 'hybrid';
  });
  return out;
};
const cardDexPackLabel = k => k === 'hybrid' ? '混血(パックには入らない)' : k ? `第${k}弾パック` : 'そのほか';
const CARD_DEX_PACK_TONE = Object.freeze({
  1: 'bg-amber-600',
  2: 'bg-emerald-600',
  3: 'bg-blue-600',
  4: 'bg-purple-600',
  5: 'bg-pink-600',
  6: 'bg-red-600',
  7: 'bg-teal-600',
  8: 'bg-yellow-600'
});
const CARD_DEX_UNIT = Object.freeze({
  pack: 'このパック',
  species: 'この血統',
  sub: 'このサブ血統',
  kind: 'この種類'
});
const cardDexSubHead = (k, label, tab) => k === 'pure' ? `純血(主も副も${label})` : tab === 'unknown' ? '副血統が ？？？ のモンスターは、めずらしい種(レア)です' : `混血(副血統が${label})`;
const CardDex = ({
  db,
  collection,
  onBack
}) => {
  const [mode, setMode] = useState('pack');
  const [tabs, setTabs] = useState({
    pack: '1',
    species: CARD_PACKS[0].species[0],
    sub: CARD_PACKS[0].species[0],
    kind: 'mon'
  });
  const [show, setShow] = useState('all');
  const [detail, setDetail] = useState(null);
  const press = useCardLongPress(no => setDetail(no));
  const col = collection || {};
  const all = useMemo(() => cardDexAll(db), [db]);
  const packMap = useMemo(() => cardDexPackMap(db), [db]);
  const spName = useMemo(() => Object.fromEntries(cardDexTabsOf(db, 'species').map(x => [x.id, x.label])), [db]);
  const tabList = useMemo(() => cardDexTabsOf(db, mode).map(t => ({
    ...t,
    list: cardDexListOf(db, mode, t.id, all)
  })), [db, mode, all]);
  const tab = tabs[mode];
  const curTab = tabList.find(t => t.id === tab) || tabList[0] || {
    list: []
  };
  const list = curTab.list;
  const shown = list.filter(no => show === 'have' ? col[no] > 0 : show === 'miss' ? !(col[no] > 0) : true);
  const haveIn = arr => arr.filter(no => col[no] > 0).length;
  const dexKeyOf = no => mode === 'sub' ? cardDexIsPure(db, no) ? 'pure' : 'mix' : packMap[no] || '';
  const dexKeyOrder = k => k === 'pure' ? 0 : k === 'mix' ? 1 : k === 'hybrid' ? 900 : k ? Number(k) : 999;
  const dexKeys = mode === 'pack' ? [''] : [...new Set(shown.map(dexKeyOf))].sort((a, b) => dexKeyOrder(a) - dexKeyOrder(b));
  const navOrder = mode === 'pack' ? shown : dexKeys.flatMap(k => shown.filter(no => dexKeyOf(no) === k));
  const navAt = detail ? navOrder.indexOf(detail) : -1;
  const detailNav = navAt >= 0 && navOrder.length > 1 ? {
    pos: `${navAt + 1} / ${navOrder.length}`,
    onPrev: navAt > 0 ? () => setDetail(navOrder[navAt - 1]) : null,
    onNext: navAt < navOrder.length - 1 ? () => setDetail(navOrder[navAt + 1]) : null
  } : null;
  const chip = on => `shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-black ${on ? 'bg-amber-300 text-slate-950' : 'border border-white/20 bg-slate-900 text-slate-300'}`;
  const unit = curTab.label || CARD_DEX_UNIT[mode];
  const tabRow = useRef(null);
  useEffect(() => {
    try {
      const row = tabRow.current;
      const el = row && row.querySelector('[aria-pressed="true"]');
      if (!el) return;
      if (el.offsetLeft < row.scrollLeft) row.scrollLeft = el.offsetLeft - 8;else if (el.offsetLeft + el.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = el.offsetLeft + el.offsetWidth - row.clientWidth + 8;
    } catch (_) {}
  }, [mode, tab]);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-dex": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "カード図鑑",
    accent: "text-amber-200",
    onBack: onBack
  }), React.createElement("div", {
    className: "mb-1.5 shrink-0 rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-[12px] font-bold text-slate-300"
  }, "集めた種類 ", React.createElement("b", {
    "data-card-dex-total": true,
    className: "text-[15px] text-amber-200"
  }, haveIn(all)), " / ", all.length, React.createElement("span", {
    "data-card-dex-part": true,
    className: "ml-2 text-slate-400"
  }, "(", unit, " ", haveIn(list), " / ", list.length, ")")), React.createElement(ScreenTabs, {
    value: mode,
    onChange: m => {
      setMode(m);
    },
    items: CARD_DEX_MODES.map(t => ({
      id: t.id,
      label: t.label
    }))
  }), React.createElement("div", {
    key: mode,
    ref: tabRow,
    "data-card-dex-tabs": mode,
    className: "relative mb-1 flex shrink-0 gap-1 overflow-x-auto pb-1 pr-6",
    style: {
      WebkitMaskImage: 'linear-gradient(90deg,#000 85%,transparent)',
      maskImage: 'linear-gradient(90deg,#000 85%,transparent)'
    }
  }, tabList.map(t => React.createElement("button", {
    key: t.id,
    type: "button",
    "data-card-dex-tab": t.id,
    "aria-pressed": t.id === tab,
    onClick: () => setTabs(v => ({
      ...v,
      [mode]: t.id
    })),
    className: chip(t.id === tab)
  }, t.label, React.createElement("span", {
    className: `ml-1 text-[10px] ${t.id === tab ? 'text-slate-800' : 'text-slate-500'}`
  }, haveIn(t.list), "/", t.list.length)))), React.createElement("div", {
    className: "mb-1.5 flex shrink-0 gap-1"
  }, [['all', '全部'], ['have', '持っている'], ['miss', 'まだ']].map(([k, label]) => React.createElement("button", {
    key: k,
    type: "button",
    "data-card-dex-show": k,
    onClick: () => setShow(k),
    className: chip(show === k)
  }, label))), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} pb-2`
  }, shown.length ? React.createElement("div", {
    className: "space-y-2"
  }, (() => {
    return dexKeys.map(k => {
      const part = mode === 'pack' ? shown : shown.filter(no => dexKeyOf(no) === k);
      const inTab = mode === 'pack' ? list : list.filter(no => dexKeyOf(no) === k);
      return React.createElement("section", {
        key: k || 'all',
        "data-card-dex-group": k || undefined
      }, mode !== 'pack' && React.createElement("div", {
        "data-card-dex-head": k,
        className: `mb-1 flex items-center rounded-lg px-2 py-0.5 text-[12px] font-black text-white ${mode === 'sub' ? k === 'pure' ? 'bg-amber-700' : 'bg-indigo-600' : CARD_DEX_PACK_TONE[k] || 'bg-slate-600'}`
      }, mode === 'sub' ? cardDexSubHead(k, curTab.label, curTab.id) : cardDexPackLabel(k), React.createElement("span", {
        className: "ml-auto text-[11px]"
      }, haveIn(inTab), "/", inTab.length)), React.createElement("div", {
        className: "grid grid-cols-4 gap-1.5"
      }, part.map(no => {
        const c = cardOf(db, no);
        const m = c ? null : cardMonsterOf(db, no);
        const have = col[no] || 0;
        const name = c ? c.name : m ? m.name : no;
        const rare = m && m.variant ? /別絵/.test(m.variant) ? '★レアキラ' : /キラ/.test(m.variant) ? '★キラ' : m.variant : '';
        return React.createElement("button", _extends({
          key: no,
          type: "button",
          "data-card-dex-tile": no,
          "data-card-dex-have": have
        }, press(no, () => setDetail(no)), {
          className: `relative flex flex-col items-center rounded-lg bg-white/5 p-0.5 text-center active:scale-95 ${rare && /キラ/.test(rare) ? 'ring-2 ring-amber-300' : ''}`,
          style: {
            WebkitUserSelect: 'none',
            userSelect: 'none'
          }
        }), React.createElement(CardShine, {
          kind: have ? cardShineOf(db, no) : null,
          className: "w-full rounded-[5px]"
        }, React.createElement("img", {
          src: CARD_IMG(c ? c.img : m ? m.img : no),
          alt: name,
          loading: "lazy",
          draggable: false,
          className: `aspect-[5/7] w-full rounded-[5px] object-cover ${have ? '' : 'brightness-[.45] saturate-[.6]'}`
        })), React.createElement("span", {
          "data-card-dex-count": have,
          className: `absolute right-0.5 top-0.5 rounded-md px-1 text-[10px] font-black ${have > 0 ? 'bg-emerald-400 text-emerald-950' : 'bg-slate-700 text-slate-200'}`
        }, have > 0 ? `×${have}` : 'まだ'), c && !c.ready && React.createElement("span", {
          className: "absolute left-0.5 top-0.5 rounded-md bg-slate-600 px-1 text-[9px] font-black text-white"
        }, "準備中"), rare && React.createElement("span", {
          "data-card-dex-rare": true,
          className: "absolute left-0.5 top-0.5 rounded-md bg-amber-400 px-1 text-[9px] font-black text-slate-950"
        }, rare), React.createElement(CardNameFit, {
          name: name,
          className: `mt-0.5 font-bold leading-tight ${have ? 'text-slate-100' : 'text-slate-500'}`
        }), React.createElement("span", {
          className: "text-[9px] font-bold text-slate-500"
        }, "No.", c && c.dispNo || m && m.dispNo || no), mode === 'sub' && m && String(m.wave) === 'hybrid' && m.main && React.createElement("span", {
          "data-card-dex-main": m.main,
          className: "text-[9px] font-bold text-indigo-200"
        }, "主 ", spName[m.main] || m.main));
      })));
    });
  })()) : React.createElement(ScreenEmpty, {
    emoji: "🃏",
    lines: [show === 'have' ? `${unit}のカードはまだ持っていません` : `${unit}は全部集まっています`]
  })), detail && React.createElement(CardDetailModal, {
    db: db,
    no: detail,
    onClose: () => setDetail(null),
    dexInfo: {
      pack: cardDexPackLabel(packMap[detail]),
      have: col[detail] || 0
    },
    nav: detailNav
  }));
};
const cardRuleLine = t => String(t).split(/(「[^」]*」|《[^》]*》)/).map((seg, i) => /^「/.test(seg) ? React.createElement("span", {
  key: i,
  className: "whitespace-nowrap"
}, seg) : /^《/.test(seg) ? React.createElement("span", {
  key: i,
  className: "whitespace-nowrap"
}, seg.slice(1, -1)) : React.createElement(React.Fragment, {
  key: i
}, jaWrap(seg)));
const CardRules = ({
  onBack,
  onTutorial
}) => React.createElement("div", {
  "data-mh-screen": true,
  "data-card-rules": true,
  className: SCREEN_SHELL_CLASS
}, React.createElement(ScreenHead, {
  title: "ルール",
  accent: "text-amber-200",
  onBack: onBack
}), React.createElement("div", {
  className: `${SCREEN_LIST_CLASS} space-y-2 pb-2`
}, CARD_RULE_PAGES.map(pg => React.createElement("div", {
  key: pg.id,
  "data-card-rule": pg.id,
  className: SCREEN_PANEL_CLASS
}, React.createElement("div", {
  className: "text-[16px] font-black leading-tight text-amber-200"
}, pg.title), React.createElement("ul", {
  className: "mt-1 space-y-0.5"
}, pg.lines.map((t, i) => React.createElement("li", {
  key: i,
  className: "flex gap-1 text-[13px] font-bold leading-normal text-slate-100",
  style: JA_WRAP_STYLE
}, React.createElement("span", {
  className: "shrink-0 text-amber-300"
}, "・"), React.createElement("span", null, cardRuleLine(t)))))))), React.createElement("div", {
  className: SCREEN_FOOTER_CLASS
}, React.createElement(PlateButton, {
  wide: true,
  "data-card-tutorial-again": true,
  gain: "5つの決まりをおさらい",
  onClick: () => {
    Audio_.fgSe.tap();
    onTutorial();
  }
}, "練習試合をもう1度")));
const cardPackMonsters = (db, pack, n = 5) => {
  const seen = new Set();
  const list = Object.values(db.monsters).filter(m => cardPackIdOf(db, m.no) === pack.id && !m.variant && m.ready !== false && !!cardMonArt(m) && !seen.has(m.species) && seen.add(m.species));
  if (list.length <= n) return list;
  const step = list.length / n;
  return Array.from({
    length: n
  }, (_, k) => list[Math.floor(k * step)]);
};
const CARD_PACK_SLOTS = Object.freeze([{
  left: '-12%',
  w: '44%',
  h: '44%',
  b: '31%',
  z: 1,
  o: .92
}, {
  right: '-12%',
  w: '44%',
  h: '44%',
  b: '31%',
  z: 1,
  o: .92
}, {
  left: '-6%',
  w: '46%',
  h: '48%',
  b: '10%',
  z: 2,
  o: 1
}, {
  right: '-6%',
  w: '46%',
  h: '48%',
  b: '10%',
  z: 2,
  o: 1
}, {
  left: '50%',
  w: '62%',
  h: '58%',
  b: '2%',
  z: 3,
  o: 1,
  center: true
}]);
const CARD_PACK_FEW_SLOTS = Object.freeze({
  1: [{
    left: '50%',
    w: '84%',
    h: '66%',
    b: '6%',
    z: 3,
    o: 1,
    center: true
  }],
  2: [{
    left: '-4%',
    w: '62%',
    h: '60%',
    b: '8%',
    z: 2,
    o: 1
  }, {
    right: '-4%',
    w: '62%',
    h: '60%',
    b: '8%',
    z: 3,
    o: 1
  }],
  3: CARD_PACK_SLOTS.slice(2),
  4: [CARD_PACK_SLOTS[0], CARD_PACK_SLOTS[1], {
    left: '-2%',
    w: '54%',
    h: '54%',
    b: '8%',
    z: 2,
    o: 1
  }, {
    right: '-2%',
    w: '54%',
    h: '54%',
    b: '8%',
    z: 3,
    o: 1
  }]
});
const CARD_STARTER_BOX_COLOR = Object.freeze({
  speed: '#2f7fe0',
  powerful: '#ef4444',
  miracle: '#e0a420'
});
const CardPackArt = ({
  db,
  pack,
  kit = null,
  width = 200,
  torn = false,
  className = ''
}) => {
  const art = !kit && pack && typeof CARD_PACK_ART_IMGS !== 'undefined' ? CARD_PACK_ART_IMGS[pack.id] : null;
  if (art) {
    const small = width < 100;
    return React.createElement("div", {
      "data-card-pack-art": pack.id,
      "data-card-pack-art-img": small ? 'thumb' : 'full',
      className: `relative ${className}`,
      style: {
        width,
        height: Math.round(width * 1.631)
      }
    }, React.createElement("img", {
      src: small ? art.thumb : art.full,
      alt: pack.name,
      draggable: false,
      className: `h-full w-full object-contain ${small ? 'drop-shadow-[0_3px_5px_rgba(0,0,0,.55)]' : 'drop-shadow-[0_10px_18px_rgba(0,0,0,.55)]'}`,
      style: torn ? {
        clipPath: 'inset(8% 0 0 0)'
      } : undefined
    }));
  }
  const mons = kit ? kit.monsters.map(no => cardMonsterOf(db, no)).filter(Boolean) : cardPackMonsters(db, pack);
  const order = mons.length >= 5 ? [mons[0], mons[4], mons[1], mons[3], mons[2]] : mons;
  const slots = mons.length >= 5 ? CARD_PACK_SLOTS : CARD_PACK_FEW_SLOTS[mons.length] || [];
  const h = Math.round(width * 1.48);
  const label = kit ? kit.name : `第${pack.no}弾`;
  const color = kit ? CARD_STARTER_BOX_COLOR[kit.id] || '#64748b' : pack.color;
  return React.createElement("div", {
    "data-card-pack-art": kit ? `starter-${kit.id}` : pack.id,
    className: `relative overflow-hidden rounded-[14px] border-[3px] border-white/85 shadow-2xl ${className}`,
    style: {
      width,
      height: h,
      background: `linear-gradient(165deg, ${color} 0%, ${color} 38%, #0b1020 100%)`
    }
  }, React.createElement("div", {
    "aria-hidden": "true",
    className: "absolute inset-0 opacity-35",
    style: {
      background: `repeating-conic-gradient(from 0deg at 50% 62%, rgba(255,255,255,.55) 0 6deg, transparent 6deg 18deg)`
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
  }), order.map((m, k) => {
    const sl = slots[k];
    const src = cardMonArt(m);
    return React.createElement("img", {
      key: m.no,
      src: src,
      alt: "",
      "aria-hidden": "true",
      draggable: false,
      className: "absolute object-contain object-bottom drop-shadow-[0_4px_6px_rgba(0,0,0,.6)]",
      style: {
        width: sl.w,
        height: sl.h,
        bottom: sl.b,
        zIndex: sl.z,
        opacity: sl.o,
        ...(sl.center ? {
          left: sl.left,
          transform: 'translateX(-50%)'
        } : sl.left ? {
          left: sl.left
        } : {
          right: sl.right
        })
      }
    });
  }), React.createElement("div", {
    className: "absolute inset-x-0 top-[9%] z-[5] text-center"
  }, React.createElement("div", {
    className: "font-black leading-none text-white",
    style: {
      fontSize: Math.round(width * (kit ? 0.078 : 0.2)),
      whiteSpace: kit ? 'nowrap' : undefined,
      WebkitTextStroke: `${Math.max(2, Math.round(width / (kit ? 80 : 50)))}px #111`,
      paintOrder: 'stroke fill',
      textShadow: '0 4px 0 rgba(0,0,0,.45)'
    }
  }, label), React.createElement("div", {
    className: "mt-1 font-black tracking-wider text-white/90",
    style: {
      fontSize: Math.round(width * 0.075),
      textShadow: '0 2px 2px rgba(0,0,0,.7)'
    }
  }, "MFバトルカード")), React.createElement("div", {
    className: "absolute inset-x-[18%] bottom-[3%] z-[6] rounded-full bg-black/55 py-0.5 text-center font-black text-white",
    style: {
      fontSize: Math.round(width * 0.07)
    }
  }, kit ? 'スターターキット' : 'ブースターパック'));
};
const CARD_RARITY_LABEL = Object.freeze({
  normal: '',
  kira: 'キラ',
  alt: 'レアキラ'
});
const CARD_PACK_TEAR_MS = 1150;
const CARD_PACK_SPOT_MS = 1500;
const CARD_PACK_SPOT_BACK_MS = 320;
const CARD_PACK_FX_KEY = 'mh_card_pack_fx_v1';
const cardPackFxOn = () => {
  try {
    return localStorage.getItem(CARD_PACK_FX_KEY) !== 'OFF';
  } catch (e) {
    return true;
  }
};
const cardPackFxSet = on => {
  try {
    localStorage.setItem(CARD_PACK_FX_KEY, on ? 'ON' : 'OFF');
  } catch (e) {}
};
const CARD_PACK_CLIMB_MS = 500;
const CARD_PACK_SPOT_ALT_FX_MS = 2000;
const CARD_PACK_CLIMB = Object.freeze([['#ffffff', 150], ['#facc15', 210], ['#f472b6', 280]]);
const CARD_PACK_CONFETTI_COLORS = Object.freeze(['#f87171', '#facc15', '#4ade80', '#60a5fa', '#c084fc', '#ffffff']);
const cardPackQuake = (el, lv) => {
  if (!el || typeof el.animate !== 'function') return;
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  } catch (e) {}
  const a = [0, 3, 6, 10][lv] || 3;
  el.animate([{
    transform: 'none'
  }, {
    transform: `translate(${-a}px, ${a / 2}px)`
  }, {
    transform: `translate(${a}px, ${-a / 2}px)`
  }, {
    transform: `translate(${-a * 0.7}px, ${-a / 3}px)`
  }, {
    transform: `translate(${a / 2}px, ${a / 3}px)`
  }, {
    transform: 'none'
  }], {
    duration: 220 + lv * 90,
    easing: 'linear'
  });
};
const cardPackBuzz = ms => {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate(ms);
  } catch (e) {}
};
const cardPackSurprise = (c, i, pi) => !!c && c.rarity !== 'normal' && (pi * 3 + i * 5 + (c.rarity === 'alt' ? 1 : 0)) % 10 < 3;
const CardPackConfetti = ({
  n,
  again = 0
}) => {
  const [bits] = useState(() => Array.from({
    length: n + again
  }, (_, i) => ({
    x: Math.random() * 100,
    d: (i < n ? 0 : 0.7) + Math.random() * 0.6,
    c: CARD_PACK_CONFETTI_COLORS[i % CARD_PACK_CONFETTI_COLORS.length],
    r: Math.random() * 360,
    w: 6 + Math.random() * 4
  })));
  return React.createElement("div", {
    "aria-hidden": "true",
    "data-card-pack-confetti": bits.length,
    className: "mh-pack-confetti"
  }, bits.map((b, i) => React.createElement("i", {
    key: i,
    style: {
      left: `${b.x}%`,
      background: b.c,
      animationDelay: `${b.d}s`,
      width: b.w,
      transform: `rotate(${b.r}deg)`
    }
  })));
};
const CardPackOpen = ({
  db,
  result,
  onDone
}) => {
  const [pi, setPi] = useState(0);
  const [phase, setPhase] = useState('closed');
  const [flipped, setFlipped] = useState([]);
  const [flash, setFlash] = useState(null);
  const [spot, setSpot] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showList, setShowList] = useState(false);
  const timers = useRef([]);
  const [fx] = useState(cardPackFxOn);
  const [climb, setClimb] = useState(null);
  const rootRef = useRef(null);
  const [seLog, setSeLog] = useState([]);
  const se = name => {
    try {
      Audio_.fgSe[name]();
    } catch (e) {}
    setSeLog(l => [...l.slice(-40), name]);
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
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
  const press = useCardLongPress(no => setDetail(no));
  const kit = result.kitId ? (db.starters || {})[result.kitId] || null : null;
  const pack = cardPackOf(result.packId) || CARD_PACKS[0];
  const cards = result.packs[pi] || [];
  const allOpen = flipped.length >= cards.length;
  const last = pi >= result.packs.length - 1;
  const tear = () => {
    if (phase !== 'closed') return;
    se('special');
    setPhase('tearing');
    later(() => se('crit'), 520);
    if (fx) {
      cardPackQuake(rootRef.current, 1);
      later(() => cardPackQuake(rootRef.current, 2), 640);
      cardPackBuzz(omen ? [30, 40, 30] : 20);
    }
    later(() => setPhase('open'), CARD_PACK_TEAR_MS + (fx ? omen === 'alt' ? 500 : omen === 'kira' ? 250 : 0 : 0));
  };
  const spotOff = () => {
    setSpot(sp => sp && !sp.leaving ? {
      ...sp,
      leaving: true
    } : sp);
    later(() => setSpot(null), CARD_PACK_SPOT_BACK_MS);
  };
  const climbSteps = c => fx && c && c.rarity !== 'normal' ? c.rarity === 'alt' ? 3 : 2 : 0;
  const spotMs = c => fx && c && c.rarity === 'alt' ? CARD_PACK_SPOT_ALT_FX_MS : CARD_PACK_SPOT_MS;
  const turn = i => {
    se('card');
    setClimb(null);
    setFlipped(f => f.includes(i) ? f : [...f, i]);
    const c = cards[i];
    if (c && c.rarity !== 'normal') {
      later(() => {
        setFlash(x => ({
          n: (x && x.n || 0) + 1,
          rarity: c.rarity
        }));
        setSpot({
          i,
          rarity: c.rarity,
          leaving: false
        });
        se('crit');
        if (c.rarity === 'alt') se('fusion');else se('levelUp');
        if (fx) {
          cardPackQuake(rootRef.current, c.rarity === 'alt' ? 3 : 2);
          cardPackBuzz(c.rarity === 'alt' ? [60, 40, 60, 40, 120] : [50, 30, 50]);
        }
      }, 380);
      later(spotOff, 380 + spotMs(c));
    }
  };
  const reveal = i => {
    const steps = climbSteps(cards[i]);
    if (!steps) {
      turn(i);
      return;
    }
    for (let k = 0; k < steps; k++) {
      later(() => {
        setClimb(x => ({
          i,
          k,
          n: (x && x.n || 0) + 1
        }));
        se('tap');
        cardPackQuake(rootRef.current, k + 1);
        cardPackBuzz(15 + k * 15);
      }, k * CARD_PACK_CLIMB_MS);
    }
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
      at += cards[i].rarity !== 'normal' ? climbSteps(cards[i]) * CARD_PACK_CLIMB_MS + 380 + spotMs(cards[i]) + CARD_PACK_SPOT_BACK_MS + 120 : 140;
    });
  };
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
    setPhase(kit ? 'open' : 'closed');
    setFlipped([]);
    setSpot(null);
    setClimb(null);
  };
  const omen = fx ? cards.some(c => c.rarity === 'alt') ? 'alt' : cards.some(c => c.rarity === 'kira') ? 'kira' : null : null;
  const packPoint = cards.reduce((a, c) => a + (c.point || 0), 0);
  const cols = cards.length > 4 && !(typeof window !== 'undefined' && window.innerHeight >= 760) ? 4 : 3;
  const rows = Math.ceil(cards.length / cols);
  const gridMaxW = listH > 0 ? Math.max(200, Math.floor(((listH - 52) / rows - 24) * 5 / 7 * cols + 8 * (cols - 1) + 8)) : null;
  const spotW = `min(62vw, 260px, ${Math.max(140, Math.floor(((typeof window !== 'undefined' ? window.innerHeight : 844) - 120) * 5 / 7))}px)`;
  return React.createElement("div", {
    ref: rootRef,
    "data-mh-screen": true,
    "data-card-pack-open": true,
    "data-card-pack-phase": phase,
    "data-card-pack-fx": fx ? 'on' : 'off',
    "data-card-pack-se": seLog.join(','),
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: kit ? kit.name : pack.name,
    accent: "text-amber-200",
    note: result.packs.length > 1 ? kit ? `${pi + 1} / ${result.packs.length}(${pi === 0 ? 'モンスター' : '技カード'})` : `${pi + 1} / ${result.packs.length}パック` : ''
  }), React.createElement("div", {
    ref: listRef,
    className: `${SCREEN_LIST_CLASS} relative flex flex-col items-center justify-center overflow-hidden pb-2`
  }, showList && kit ? React.createElement("div", {
    "data-card-pack-starter-list": true,
    className: "h-full min-h-0 w-full self-stretch overflow-y-auto px-1 pb-2"
  }, React.createElement("p", {
    className: "mb-1 text-center text-[12px] font-black text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`「${kit.name}」に入っていたカード(${kit.monsters.length + kit.cards.length}枚)`)), React.createElement(CardShopHead, null, "モンスター(", kit.monsters.length, "枚)"), React.createElement(CardShopGrid, {
    db: db,
    rows: kit.monsters.map(no => ({
      no,
      rarity: cardMonRarity(cardMonsterOf(db, no))
    })),
    collection: false,
    onTap: setDetail
  }), React.createElement(CardShopHead, null, "技カード(", kit.cards.length, "枚・", new Set(kit.cards).size, "種類)"), React.createElement(CardShopGrid, {
    db: db,
    rows: [...new Set(kit.cards)].map(no => ({
      no,
      count: kit.cards.filter(x => x === no).length
    })),
    collection: false,
    onTap: setDetail
  })) : phase !== 'open' ? React.createElement("button", {
    type: "button",
    "data-card-pack-tear": true,
    onClick: tear,
    className: `relative ${phase === 'closed' ? 'mh-pack-idle' : 'mh-pack-shake'}`,
    "aria-label": "パックを開ける"
  }, React.createElement("div", {
    className: phase === 'tearing' ? 'mh-pack-drop' : ''
  }, React.createElement(CardPackArt, {
    db: db,
    pack: pack,
    kit: kit,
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
    "data-card-pack-omen": omen,
    className: `mh-pack-omen mh-pack-omen-${omen}`
  }), phase === 'closed' && React.createElement("span", {
    "aria-hidden": "true",
    className: "absolute inset-x-0 -bottom-9 animate-bounce text-center text-[20px] leading-none text-white/80"
  }, "▼")) : React.createElement("div", {
    "data-card-pack-grid": true,
    className: `grid w-full gap-2 ${cols === 4 ? 'grid-cols-4' : 'grid-cols-3'} px-1`,
    style: gridMaxW ? {
      maxWidth: gridMaxW
    } : undefined
  }, cards.map((c, i) => {
    const on = flipped.includes(i);
    const card = cardOf(db, c.no);
    const m = card ? null : cardMonsterOf(db, c.no);
    const name = card ? card.name : m ? m.name : c.no;
    const rare = c.rarity !== 'normal';
    const cl = climb && climb.i === i ? climb : null;
    const sur = fx && cardPackSurprise(c, i, pi);
    const backRar = !rare || on ? null : sur ? cl ? cl.k >= 2 ? 'alt' : cl.k >= 1 ? 'kira' : null : null : c.rarity;
    return React.createElement("div", {
      key: `${pi}-${i}`,
      className: "mh-pack-deal flex flex-col items-center",
      style: {
        animationDelay: `${i * 70}ms`
      }
    }, React.createElement("button", _extends({
      type: "button",
      "data-card-pack-card": i,
      "data-card-pack-surprise": sur ? 1 : undefined,
      "data-card-pack-flipped": on ? 1 : 0,
      "data-card-pack-rarity": c.rarity,
      "data-card-pack-climb": cl ? cl.k + 1 : undefined
    }, on ? press(c.no, () => setDetail(c.no)) : {
      onClick: () => flip(i)
    }, {
      className: `mh-pack-card relative w-full active:scale-95 ${cl ? `mh-pack-climb mh-pack-climb-${cl.k + 1}` : ''}`,
      style: {
        WebkitUserSelect: 'none',
        userSelect: 'none'
      }
    }), cl && React.createElement("span", {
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
      className: `mh-pack-face flex items-center justify-center overflow-hidden rounded-[5px] ${backRar ? backRar === 'alt' ? 'mh-pack-alt-back' : 'mh-pack-kira-back' : ''}`,
      style: {
        containerType: 'inline-size'
      }
    }, React.createElement("img", {
      src: CARD_BACK_IMG(),
      alt: "",
      draggable: false,
      className: "absolute inset-0 h-full w-full rounded-[5px] object-cover"
    }), c.slot === 'mon' && React.createElement("span", {
      "aria-hidden": "true",
      className: "relative mt-[62%] grid aspect-square w-[30%] place-items-center rounded-full border-2 border-amber-200/90 bg-black/55 font-black leading-none text-amber-200 shadow-[0_0_10px_rgba(0,0,0,.5)]",
      style: {
        fontSize: '14cqw',
        textShadow: '0 1px 2px #000'
      }
    }, "★")), React.createElement("div", {
      className: `mh-pack-face mh-pack-front ${rare ? c.rarity === 'alt' ? 'mh-pack-alt-front' : 'mh-pack-kira-front' : ''}`
    }, React.createElement(CardShine, {
      kind: cardShineOf(db, c.no),
      className: "h-full w-full rounded-[5px]"
    }, React.createElement("img", {
      src: CARD_IMG(card ? card.img : m ? m.img : c.no),
      alt: name,
      draggable: false,
      className: "h-full w-full rounded-[5px] object-cover"
    })))), on && rare && React.createElement("div", {
      "aria-hidden": "true",
      className: `mh-pack-rays ${c.rarity === 'alt' ? 'mh-pack-rays-alt' : ''}`
    }), on && (rare || c.point > 0 || c.fresh === undefined || c.fresh) && React.createElement("span", {
      "data-card-pack-badges": true,
      className: "absolute inset-x-0.5 top-0.5 z-[2] flex flex-wrap items-start gap-0.5"
    }, rare && React.createElement("span", {
      className: `rounded-md px-1 text-[9px] font-black text-slate-950 ${c.rarity === 'alt' ? 'mh-pack-alt-label' : 'bg-amber-300'}`
    }, CARD_RARITY_LABEL[c.rarity]), c.point > 0 && React.createElement("span", {
      className: "ml-auto rounded-md bg-slate-950/90 px-1 text-[10px] font-black text-amber-200"
    }, "+", c.point), !(c.point > 0) && (c.fresh === undefined || c.fresh) && React.createElement("span", {
      className: "ml-auto rounded-md bg-emerald-400 px-1 text-[9px] font-black text-slate-950"
    }, "NEW")), on && c.count > 1 && React.createElement("span", {
      "data-card-pack-count": c.count,
      className: "absolute bottom-0.5 right-0.5 z-[2] rounded-md bg-slate-950/90 px-1 text-[11px] font-black text-white"
    }, "×", c.count)), React.createElement(CardNameFit, {
      name: on ? name : '\u00a0',
      className: "mt-0.5 font-bold leading-tight text-slate-100"
    }));
  })), phase === 'open' && allOpen && !showList && React.createElement("div", {
    "data-card-pack-summary": true,
    className: "mt-3 text-center text-[12px] font-bold text-slate-300"
  }, packPoint > 0 ? React.createElement(React.Fragment, null, "持てる数をこえたカードは ", React.createElement("b", {
    className: "text-amber-200"
  }, "ビートP +", packPoint), " になりました") : 'ビートPに変わったカードはありません', last && result.packs.length > 1 && !kit && React.createElement("div", {
    className: "mt-0.5"
  }, "(", result.packs.length, "パックで +", result.dupPoint, ")"), last && result.gacha && React.createElement("div", {
    "data-card-pack-gacha": true,
    className: "mt-1 font-black text-amber-200"
  }, "🎫 ガチャポイント +", result.gacha.add, "(いま ", result.gacha.now, "・次の1冊まで あと ", CARD_CATALOG_COST - cardGachaProgress(result.gacha.now), ")"), last && kit && result.dupPoint > 0 && React.createElement("div", {
    className: "mt-0.5"
  }, "(キット全部で +", result.dupPoint, ")"), last && kit && result.deckAdded !== false && React.createElement("div", {
    "data-card-pack-starter-deck": true,
    className: "mt-1 text-amber-100"
  }, "デッキ「", kit.name, "」ができました(デッキ編成で見られます)"))), phase === 'tearing' && React.createElement("div", {
    "aria-hidden": "true",
    className: "mh-pack-whiteout"
  }), flash && React.createElement("div", {
    key: flash.n,
    "aria-hidden": "true",
    className: `mh-pack-flash ${flash.rarity === 'alt' ? 'mh-pack-flash-alt' : ''}`
  }), spot && cards[spot.i] && (() => {
    const c = cards[spot.i];
    const card = cardOf(db, c.no);
    const m = card ? null : cardMonsterOf(db, c.no);
    const alt = spot.rarity === 'alt';
    return React.createElement("button", {
      type: "button",
      "data-card-pack-spot": spot.rarity,
      "aria-label": "並びへ戻す",
      onClick: spotOff,
      className: "fixed inset-0 z-[72] flex flex-col items-center justify-center overflow-hidden bg-slate-950/70",
      style: cardSafePad('0px')
    }, React.createElement("div", {
      "aria-hidden": "true",
      className: `mh-pack-spot-rays ${alt ? 'mh-pack-spot-rays-alt' : ''}`
    }), fx && alt && !spot.leaving && React.createElement("div", {
      "aria-hidden": "true",
      "data-card-pack-pillar": true,
      className: "mh-pack-rpillar"
    }), fx && !spot.leaving && React.createElement("div", {
      "aria-hidden": "true",
      className: `mh-pack-spot-burst ${alt ? 'alt' : ''}`
    }), fx && !spot.leaving && React.createElement("div", {
      "aria-hidden": "true",
      "data-card-pack-shock": true,
      className: `mh-pack-shock ${alt ? 'alt' : ''}`
    }), fx && !spot.leaving && React.createElement("div", {
      "aria-hidden": "true",
      className: `mh-pack-vignette ${alt ? 'alt' : ''}`
    }), fx && React.createElement(CardPackConfetti, {
      key: `cf-${spot.i}`,
      n: alt ? 130 : 24,
      again: alt ? 60 : 0
    }), React.createElement("div", {
      className: `relative ${spot.leaving ? 'mh-pack-spot-out' : 'mh-pack-spot-in'}`,
      style: {
        width: spotW
      }
    }, React.createElement("div", {
      className: `relative aspect-[5/7] w-full ${alt ? 'mh-pack-alt-front' : 'mh-pack-kira-front'}`
    }, React.createElement(CardShine, {
      kind: cardShineOf(db, c.no),
      className: "h-full w-full rounded-[8px]"
    }, React.createElement("img", {
      src: CARD_IMG(card ? card.img : m ? m.img : c.no),
      alt: card ? card.name : m ? m.name : c.no,
      draggable: false,
      className: "h-full w-full rounded-[8px] object-cover"
    })))), React.createElement("span", {
      "data-card-pack-label": fx ? 'big' : 'normal',
      className: `relative mt-4 rounded-full px-4 py-1 text-[18px] font-black text-slate-950 ${alt ? 'mh-pack-alt-label' : 'bg-amber-300'} ${fx ? `mh-pack-label-big ${alt ? 'alt' : ''}` : ''} ${spot.leaving ? 'opacity-0' : ''}`
    }, CARD_RARITY_LABEL[c.rarity], fx && alt ? '!!' : '!'), fx && alt && React.createElement("div", {
      key: `cfl-${spot.i}`,
      "aria-hidden": "true",
      className: "mh-pack-cflash"
    }));
  })(), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, phase !== 'open' ? React.createElement("div", {
    "aria-hidden": "true",
    className: "h-[18px]"
  }) : !allOpen ? React.createElement("div", {
    className: "flex gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-card-pack-flip-all": true,
    className: "mh-button mh-button-primary min-h-[52px] w-full flex-1 rounded-2xl font-black active:scale-[.98]",
    onClick: flipAll
  }, "全部めくる"), fx && React.createElement("button", {
    type: "button",
    "data-card-pack-skip": true,
    className: "mh-button min-h-[52px] shrink-0 rounded-2xl border border-slate-500 bg-slate-800 px-4 font-black text-slate-100 active:scale-[.98]",
    onClick: skipAll
  }, "とばす")) : !last ? React.createElement("button", {
    type: "button",
    "data-card-pack-next": true,
    className: "mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black active:scale-[.98]",
    onClick: next
  }, kit ? '次へ' : '次のパック') : kit && !showList ? React.createElement("button", {
    type: "button",
    "data-card-pack-list-open": true,
    className: "mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black active:scale-[.98]",
    onClick: () => {
      Audio_.fgSe.tap();
      setShowList(true);
    }
  }, "入っていたカードの一覧へ") : React.createElement("button", {
    type: "button",
    "data-card-pack-done": true,
    className: "mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black active:scale-[.98]",
    onClick: () => {
      Audio_.fgSe.tap();
      onDone();
    }
  }, result.doneLabel || (result.demo ? 'トップへ戻る' : 'マーケットへ戻る'))), detail && React.createElement(CardDetailModal, {
    db: db,
    no: detail,
    onClose: () => setDetail(null)
  }));
};
const cardShopName = (db, no) => {
  const c = cardOf(db, no);
  const m = c ? null : cardMonsterOf(db, no);
  return c ? c.name : m ? m.name : no;
};
const cardShopImg = (db, no) => {
  const c = cardOf(db, no);
  const m = c ? null : cardMonsterOf(db, no);
  return CARD_IMG(c ? c.img : m ? m.img : no);
};
const CARD_RARITY_ORDER = Object.freeze({
  normal: 0,
  kira: 1,
  alt: 2
});
const cardPackDisplayRows = (db, pack, rows) => {
  const users = [...pack.species, 'any', 'breeder'];
  const kinds = ['pow', 'int', 'spe', 'blk', 'dge', 'fld'];
  const orderOf = (list, key) => {
    const i = list.indexOf(key);
    return i < 0 ? list.length : i;
  };
  const numberOrder = new Intl.Collator('en', {
    numeric: true
  }).compare;
  const keyed = rows.map(row => {
    const m = db.monsters[row.no];
    if (m) return {
      row,
      group: orderOf(users, m.main || m.species),
      hybrid: m.main ? 1 : 0,
      family: String(m.no).replace(/[SV]$/, ''),
      rarity: CARD_RARITY_ORDER[cardMonRarity(m)] ?? 3
    };
    const c = db.cards[row.no];
    return {
      row,
      group: orderOf(users, c && c.user),
      kind: orderOf(kinds, c && c.kind)
    };
  });
  return keyed.sort((a, b) => a.group - b.group || (a.hybrid ?? 0) - (b.hybrid ?? 0) || numberOrder(a.family || '', b.family || '') || (a.rarity ?? 0) - (b.rarity ?? 0) || (a.kind ?? 0) - (b.kind ?? 0) || numberOrder(a.row.no, b.row.no)).map(x => x.row);
};
const cardShopPortal = node => {
  const host = typeof document !== 'undefined' && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? document.querySelector('.mh-app') : null;
  return host ? ReactDOM.createPortal(node, host) : node;
};
const CardShopSheet = ({
  title,
  onClose,
  children,
  detail,
  setDetail,
  db,
  tag
}) => cardShopPortal(React.createElement(React.Fragment, null, React.createElement("div", {
  "data-card-shop-sheet": tag,
  role: "dialog",
  "aria-modal": "true",
  "aria-label": title,
  onClick: onClose,
  className: "fixed inset-0 flex items-center justify-center p-3",
  style: {
    ...cardSafePad('.75rem'),
    zIndex: MODAL_Z.dialog,
    backgroundColor: 'rgba(2,6,23,0.88)'
  }
}, React.createElement("div", {
  onClick: e => e.stopPropagation(),
  className: "flex max-h-full w-full max-w-[460px] flex-col rounded-3xl border-2 border-amber-300/70 bg-slate-950 text-white shadow-2xl landscape:max-w-[720px]"
}, React.createElement("div", {
  className: "shrink-0 rounded-t-[22px] bg-amber-300/15 px-3 py-2 text-center text-[15px] font-black text-amber-100",
  style: JA_WRAP_STYLE
}, jaWrap(title)), React.createElement("div", {
  className: "min-h-0 flex-1 overflow-y-auto px-3 py-2"
}, children), React.createElement("div", {
  className: "shrink-0 p-2"
}, React.createElement("button", {
  type: "button",
  "data-card-shop-sheet-close": true,
  onClick: onClose,
  className: "mh-button mh-button-primary min-h-[46px] w-full rounded-2xl text-[14px] font-black active:scale-[.98] landscape:min-h-[40px]"
}, "閉じる")))), detail && React.createElement(CardDetailModal, {
  db: db,
  no: detail,
  onClose: () => setDetail(null)
})));
const CardShopGrid = ({
  db,
  rows,
  collection,
  onTap
}) => React.createElement("div", {
  className: "grid grid-cols-4 gap-1.5 landscape:grid-cols-7"
}, rows.map(({
  no,
  count,
  rarity
}) => {
  const missing = collection !== false && !((collection || {})[no] > 0);
  const owned = collection ? Math.max(0, Math.floor(Number(collection[no]) || 0)) : 0;
  return React.createElement("button", {
    key: no,
    type: "button",
    "data-card-shop-item": no,
    "data-card-shop-missing": missing ? '1' : undefined,
    onClick: () => onTap(no),
    className: "relative flex flex-col items-center rounded-lg bg-white/5 p-0.5 text-center active:scale-95"
  }, React.createElement("span", {
    className: "relative block w-full"
  }, React.createElement(CardShine, {
    kind: cardShineOf(db, no),
    className: "rounded-[5px]"
  }, React.createElement("img", {
    src: cardShopImg(db, no),
    alt: cardShopName(db, no),
    className: "aspect-[5/7] w-full rounded-[5px] object-cover"
  })), missing && React.createElement("span", {
    "data-card-shop-missing-badge": true,
    className: "absolute left-0.5 top-0.5 rounded-md bg-rose-600 px-1 text-[9px] font-black text-white shadow"
  }, "未取得"), owned > 0 && React.createElement("span", {
    "data-card-shop-owned": owned,
    className: "absolute right-0.5 top-0.5 rounded-md bg-emerald-400 px-1 text-[9px] font-black text-slate-950 shadow"
  }, "所持", owned), rarity && rarity !== 'normal' && React.createElement("span", {
    className: "absolute bottom-0.5 left-0.5 rounded-md bg-amber-300 px-1 text-[9px] font-black text-slate-950"
  }, CARD_RARITY_LABEL[rarity]), count > 1 && React.createElement("span", {
    className: "absolute bottom-0.5 right-0.5 rounded-md bg-slate-950/90 px-1 text-[10px] font-black text-white"
  }, "×", count)), React.createElement(CardNameFit, {
    name: cardShopName(db, no),
    className: "mt-0.5 font-bold leading-tight text-slate-100"
  }));
}));
const CardShopHead = ({
  children
}) => React.createElement("div", {
  className: "mb-1 mt-2 rounded-md bg-sky-400/20 px-2 py-0.5 text-[12px] font-black text-sky-100 first:mt-0"
}, "■ ", children);
const cardShopPct = x => `${(x * 100).toFixed(3)}%`;
const CardPackContents = ({
  db,
  pack,
  collection,
  onClose
}) => {
  const [detail, setDetail] = useState(null);
  const r = cardPackCardRates(db, pack.id);
  const mons = cardPackDisplayRows(db, pack, r.mon);
  const techs = cardPackDisplayRows(db, pack, r.tech);
  const missing = [...mons, ...r.tech].filter(x => !((collection || {})[x.no] > 0)).length;
  return React.createElement(CardShopSheet, {
    tag: "contents",
    title: `${pack.name}の中身`,
    onClose: onClose,
    detail: detail,
    setDetail: setDetail,
    db: db
  }, React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(`${mons.length + r.tech.length}種類・まだ持っていないもの ${missing}種類`)), React.createElement(CardShopHead, null, "モンスター(", pack.mon, "枚の枠・", mons.length, "種類)"), React.createElement(CardShopGrid, {
    db: db,
    rows: mons,
    collection: collection,
    onTap: setDetail
  }), r.tech.length > 0 && React.createElement(React.Fragment, null, React.createElement(CardShopHead, null, "技など(", pack.tech, "枚の枠・", r.tech.length, "種類)"), React.createElement(CardShopGrid, {
    db: db,
    rows: techs,
    collection: collection,
    onTap: setDetail
  })));
};
const CardPackRateSheet = ({
  db,
  pack,
  collection,
  onClose
}) => {
  const [detail, setDetail] = useState(null);
  const r = cardPackCardRates(db, pack.id);
  const mons = cardPackDisplayRows(db, pack, r.mon);
  const techs = cardPackDisplayRows(db, pack, r.tech);
  const th = 'border border-white/15 bg-amber-200/15 px-1 py-0.5 text-[11px] font-black text-amber-100';
  const td = 'border border-white/10 px-1 py-0.5 text-[11px] font-bold';
  const rarLabel = k => CARD_RARITY_LABEL[k] || '通常';
  const rows = list => list.map(x => React.createElement("tr", {
    key: x.no,
    "data-card-rate-row": x.no,
    onClick: () => setDetail(x.no),
    className: "cursor-pointer active:bg-white/10"
  }, React.createElement("td", {
    className: `${td} text-center`
  }, x.rarity ? rarLabel(x.rarity) : '技など'), React.createElement("td", {
    className: td
  }, React.createElement("span", {
    className: "flex items-center gap-1"
  }, React.createElement("img", {
    src: cardShopImg(db, x.no),
    alt: "",
    loading: "lazy",
    className: "h-[28px] w-[20px] shrink-0 rounded-[2px] object-cover"
  }), React.createElement("span", {
    className: "min-w-0",
    style: JA_WRAP_STYLE
  }, cardShopName(db, x.no)))), React.createElement("td", {
    className: `${td} text-right tabular-nums`
  }, cardShopPct(x.p))));
  const notes = [`1パックは${pack.tech ? `技などの枠${pack.tech}枚と、` : ''}モンスターの枠${pack.mon}枚です。割合は、枠1つあたりの割合です。`, pack.tech ? `技などの枠は、${r.tech.length}種類から同じ割合で出ます。` : null, pack.mon && Object.keys(r.rarity).length > 1 ? 'モンスターの枠は、まずレア度を決めてから、そのレア度のモンスターから1枚出ます。' : null, '混血のモンスターも、ほかのモンスターと同じく、そのカードのレア度(通常・キラ・レアキラ)の割合の中から出ます。', '同じレア度のモンスターは、どれも同じ割合で出ます。', pack.pity ? `このパックでキラもレアキラも出ないまま${CARD_PACK_PITY_AT}パック開けると、次のパックのモンスターの枠は必ずキラ以上になります(キラが出ないまま続くのを止める決まり。「天井」と呼びます)。` : null, `だぶったカードはビートPになります(技などは4枚目から1枚${CARD_DUP_POINT.tech}・モンスターは2枚目から${CARD_DUP_POINT.normal}〔キラ${CARD_DUP_POINT.kira}・レアキラ${CARD_DUP_POINT.alt}〕)。`, '新しいカードは、できしだい追加されます。'].filter(Boolean);
  return React.createElement(CardShopSheet, {
    tag: "rates",
    title: `${pack.name} 提供割合`,
    onClose: onClose,
    detail: detail,
    setDetail: setDetail,
    db: db
  }, React.createElement(CardShopHead, null, "レア度別の割合(モンスターの枠)"), React.createElement("table", {
    "data-card-rate-rarity": true,
    className: "w-full border-collapse text-slate-100"
  }, React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", {
    className: th
  }, "レア度"), React.createElement("th", {
    className: th
  }, "割合"))), React.createElement("tbody", null, ['normal', 'kira', 'alt'].filter(k => r.rarity[k] > 0).map(k => React.createElement("tr", {
    key: k
  }, React.createElement("td", {
    className: `${td} text-center`
  }, rarLabel(k)), React.createElement("td", {
    className: `${td} text-right tabular-nums`
  }, cardShopPct(r.rarity[k])))))), React.createElement("div", {
    className: "mt-1 space-y-0.5"
  }, notes.map((t, i) => React.createElement("p", {
    key: i,
    className: "text-[10.5px] font-bold leading-snug text-slate-300",
    style: JA_WRAP_STYLE
  }, "※", jaWrap(t)))), React.createElement(CardShopHead, null, "カード1枚ずつの割合(モンスターの枠)"), React.createElement("table", {
    "data-card-rate-mon": true,
    className: "w-full table-fixed border-collapse text-slate-100"
  }, React.createElement("colgroup", null, React.createElement("col", {
    className: "w-[4.2em]"
  }), React.createElement("col", null), React.createElement("col", {
    className: "w-[5.6em]"
  })), React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", {
    className: th
  }, "レア度"), React.createElement("th", {
    className: th
  }, "カード"), React.createElement("th", {
    className: th
  }, "割合"))), React.createElement("tbody", null, rows(mons))), r.tech.length > 0 && React.createElement(React.Fragment, null, React.createElement(CardShopHead, null, "カード1枚ずつの割合(技などの枠)"), React.createElement("table", {
    "data-card-rate-tech": true,
    className: "w-full table-fixed border-collapse text-slate-100"
  }, React.createElement("colgroup", null, React.createElement("col", {
    className: "w-[4.2em]"
  }), React.createElement("col", null), React.createElement("col", {
    className: "w-[5.6em]"
  })), React.createElement("thead", null, React.createElement("tr", null, React.createElement("th", {
    className: th
  }, "種類"), React.createElement("th", {
    className: th
  }, "カード"), React.createElement("th", {
    className: th
  }, "割合"))), React.createElement("tbody", null, rows(techs)))));
};
const CardStarterContents = ({
  db,
  kit,
  collection,
  onClose
}) => {
  const [detail, setDetail] = useState(null);
  const counts = {};
  kit.cards.forEach(no => {
    counts[no] = (counts[no] || 0) + 1;
  });
  const cards = Object.keys(counts).map(no => ({
    no,
    count: counts[no]
  }));
  return React.createElement(CardShopSheet, {
    tag: "starter",
    title: `${kit.name}の中身`,
    onClose: onClose,
    detail: detail,
    setDetail: setDetail,
    db: db
  }, React.createElement(CardShopHead, null, "モンスター(3枚)"), React.createElement(CardShopGrid, {
    db: db,
    rows: kit.monsters.map(no => ({
      no,
      rarity: cardMonRarity(cardMonsterOf(db, no))
    })),
    collection: collection,
    onTap: setDetail
  }), React.createElement(CardShopHead, null, "カード(", kit.cards.length, "枚・", cards.length, "種類)"), React.createElement(CardShopGrid, {
    db: db,
    rows: cards,
    collection: collection,
    onTap: setDetail
  }));
};
const cardPackSpeciesLabel = (db, pack) => pack.species.map(sp => (Object.values(db.monsters).find(m => m.species === sp && !m.variant) || {}).name || sp).join('・');
const CardGachaPanel = ({
  point = 0,
  gacha = 0,
  catalogs = 0,
  busy,
  onExchange,
  onOpenCatalog
}) => {
  const g = cardNormalizeGacha(gacha);
  const prog = cardGachaProgress(g);
  const ready = Math.floor(g / CARD_CATALOG_COST);
  const rest = CARD_CATALOG_COST - prog;
  const [help, setHelp] = useState(false);
  return React.createElement("div", {
    "data-card-gacha": true,
    className: "mb-2 shrink-0 rounded-2xl border-2 border-amber-300/70 px-2.5 py-1.5 text-white",
    style: {
      background: 'linear-gradient(135deg,#2e1065ee,#1e1b4bee)'
    }
  }, React.createElement("div", {
    "data-card-gacha-beatp": true,
    className: "flex items-baseline gap-1 border-b border-white/15 pb-1 text-[12px] font-black text-violet-200"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "🎟️ 所持ビートP"), React.createElement("span", {
    className: "ml-auto font-mono text-[16px] text-white"
  }, Math.max(0, Math.floor(Number(point) || 0)).toLocaleString())), React.createElement("div", {
    className: "mt-1 flex items-center gap-1.5"
  }, React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "flex items-baseline gap-1 text-[12px] font-black text-amber-200"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "🎫 ガチャP"), React.createElement("span", {
    "data-card-gacha-point": g,
    className: "text-[14px] text-white"
  }, g.toLocaleString())), React.createElement("div", {
    className: `mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-950 ${ready > 0 ? 'ring-1 ring-amber-200' : ''}`,
    "aria-hidden": "true"
  }, React.createElement("i", {
    className: `block h-full rounded-full ${ready > 0 ? 'animate-pulse' : ''}`,
    style: {
      width: `${ready > 0 ? 100 : prog / CARD_CATALOG_COST * 100}%`,
      background: ready > 0 ? 'linear-gradient(90deg,#fde047,#fbbf24,#f472b6)' : 'linear-gradient(90deg,#fbbf24,#f472b6)'
    }
  })), ready > 0 ? React.createElement("div", {
    "data-card-gacha-ready": ready,
    className: "mt-0.5 text-[10.5px] font-black leading-tight text-amber-50",
    style: JA_WRAP_STYLE
  }, jaWrap(`${ready}冊ぶん交換できます(その次まで あと${rest})`)) : React.createElement("div", {
    "data-card-gacha-rest": rest,
    className: "mt-0.5 text-[10px] font-black leading-tight tabular-nums text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`次の1冊まで あと${rest}`))), React.createElement("button", {
    type: "button",
    "data-card-gacha-exchange": true,
    "aria-label": `カタログと交換(${CARD_CATALOG_COST})`,
    disabled: busy || g < CARD_CATALOG_COST,
    onClick: onExchange,
    className: `mh-button min-h-[36px] shrink-0 whitespace-nowrap rounded-xl bg-amber-500 px-2 text-[11px] font-black text-stone-900 active:scale-[.98] disabled:opacity-40 ${ready > 0 ? 'animate-pulse ring-2 ring-amber-100 shadow-[0_0_12px_rgba(251,191,36,.8)]' : ''}`
  }, "交換"), React.createElement("button", {
    type: "button",
    "data-card-gacha-catalog": true,
    "aria-label": `カタログを使う(${catalogs}冊)`,
    disabled: busy || catalogs < 1,
    onClick: onOpenCatalog,
    className: "mh-button min-h-[36px] shrink-0 whitespace-nowrap rounded-xl bg-sky-400 px-2 text-[11px] font-black text-slate-950 active:scale-[.98] disabled:opacity-40"
  }, "📖", catalogs, "冊"), React.createElement("button", {
    type: "button",
    "data-card-gacha-help": true,
    "aria-expanded": help,
    "aria-label": "ガチャポイントの説明",
    onClick: () => setHelp(v => !v),
    className: "mh-button flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/40 text-[12px] font-black text-white"
  }, "?")), help && React.createElement("div", {
    "data-card-gacha-help-text": true,
    className: "mt-1 text-[10.5px] font-bold text-slate-200",
    style: JA_WRAP_STYLE
  }, jaWrap(`ブースターパック1つで +${CARD_GACHA_PER_PACK}。${CARD_CATALOG_COST}たまると「バトルカードカタログ」1冊と交換できます(たまった分は消えません。右に、次の1冊まであといくつかが出ます)。カタログを使うと、好きなカードを1枚もらえます`)));
};
const CardShopGachaBand = ({
  db,
  point = 0,
  gacha = 0,
  catalogs = 0,
  collection = null,
  busy,
  onExchangeCatalog,
  onUseCatalog
}) => {
  const [gachaConfirm, setGachaConfirm] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  return React.createElement(React.Fragment, null, React.createElement(CardGachaPanel, {
    point: point,
    gacha: gacha,
    catalogs: catalogs,
    busy: busy,
    onExchange: () => setGachaConfirm(true),
    onOpenCatalog: () => setCatalogOpen(true)
  }), gachaConfirm && React.createElement(ConfirmSheet, {
    title: "バトルカードカタログと交換しますか？",
    message: `ガチャポイント ${CARD_CATALOG_COST} を使います(いま ${cardNormalizeGacha(gacha).toLocaleString()})`,
    confirmLabel: "交換する",
    onCancel: () => setGachaConfirm(false),
    onConfirm: () => {
      setGachaConfirm(false);
      void onExchangeCatalog();
    }
  }), catalogOpen && React.createElement(CardCatalogSheet, {
    db: db,
    catalogs: catalogs,
    collection: collection,
    busy: busy,
    onUse: onUseCatalog,
    onClose: () => setCatalogOpen(false)
  }));
};
const CardCatalogSheet = ({
  db,
  catalogs,
  collection,
  busy,
  onUse,
  onClose
}) => {
  const pool = cardCatalogPool(db);
  const [packId, setPackId] = useState(CARD_PACKS[0].id);
  const [pick, setPick] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [detail, setDetail] = useState(null);
  const [done, setDone] = useState('');
  const press = useCardLongPress(no => setDetail(no));
  const col = collection || {};
  const rows = pool.filter(x => x.packId === packId);
  const full = x => (col[x.no] || 0) >= x.max;
  const tile = x => {
    const on = pick === x.no;
    const isFull = full(x);
    return React.createElement("button", _extends({
      key: x.no,
      type: "button",
      "data-card-catalog-item": x.no,
      "data-card-catalog-full": isFull ? '1' : undefined,
      disabled: isFull
    }, press(x.no, () => {
      Audio_.fgSe.tap();
      setPick(x.no);
      setDone('');
    }), {
      style: {
        WebkitUserSelect: 'none',
        userSelect: 'none'
      },
      className: `relative flex flex-col items-center rounded-lg p-0.5 text-center active:scale-95 ${on ? 'bg-amber-300/30 ring-2 ring-amber-300' : 'bg-white/5'} disabled:opacity-40`
    }), React.createElement("span", {
      className: "relative block w-full"
    }, React.createElement("img", {
      src: cardShopImg(db, x.no),
      alt: cardShopName(db, x.no),
      loading: "lazy",
      className: "aspect-[5/7] w-full rounded-[5px] object-cover"
    }), x.rarity !== 'normal' && React.createElement("span", {
      className: "absolute bottom-0.5 left-0.5 rounded-md bg-amber-300 px-1 text-[9px] font-black text-slate-950"
    }, CARD_RARITY_LABEL[x.rarity]), isFull && React.createElement("span", {
      className: "absolute inset-x-0 top-1/3 mx-0.5 rounded-md bg-slate-950/90 px-0.5 text-[9px] font-black text-slate-200"
    }, "持てる数いっぱい"), !isFull && !(col[x.no] > 0) && React.createElement("span", {
      className: "absolute left-0.5 top-0.5 rounded-md bg-rose-600 px-1 text-[9px] font-black text-white shadow"
    }, "未取得")), React.createElement(CardNameFit, {
      name: cardShopName(db, x.no),
      className: "mt-0.5 font-bold leading-tight text-slate-100"
    }));
  };
  const mons = rows.filter(x => x.slot === 'mon');
  const techs = rows.filter(x => x.slot === 'tech');
  const nameOf = no => {
    const x = pool.find(y => y.no === no);
    return `${cardShopName(db, no)}${x && x.rarity !== 'normal' ? `(${CARD_RARITY_LABEL[x.rarity]})` : ''}`;
  };
  const pickName = pick ? nameOf(pick) : '';
  return React.createElement(React.Fragment, null, React.createElement("div", {
    "data-card-catalog": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "バトルカードカタログ",
    onClick: onClose,
    className: "fixed inset-0 flex items-center justify-center p-3",
    style: {
      ...cardSafePad('.75rem'),
      zIndex: MODAL_Z.dialog,
      backgroundColor: 'rgba(2,6,23,0.88)'
    }
  }, React.createElement("div", {
    onClick: e => e.stopPropagation(),
    className: "flex max-h-full w-full max-w-[460px] flex-col rounded-3xl border-2 border-sky-300/70 bg-slate-950 text-white shadow-2xl landscape:max-w-[720px]"
  }, React.createElement("div", {
    className: "shrink-0 rounded-t-[22px] bg-sky-300/15 px-3 py-2 text-center text-[16px] font-black text-sky-100"
  }, "バトルカードカタログ"), React.createElement("div", {
    className: "shrink-0 px-3 pt-2"
  }, React.createElement("p", {
    className: "text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(`1枚もらうとカタログを1冊使います(残り ${catalogs}冊)・長押しで詳しく`)), done && React.createElement("div", {
    "data-card-catalog-done": true,
    className: "mt-1 rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-2 py-1 text-[12px] font-black text-emerald-200",
    style: JA_WRAP_STYLE
  }, jaWrap(done)), React.createElement("div", {
    className: "mt-1.5 flex gap-1 overflow-x-auto pb-1",
    role: "tablist"
  }, CARD_PACKS.map(p => React.createElement("button", {
    key: p.id,
    type: "button",
    role: "tab",
    "aria-selected": p.id === packId,
    "data-card-catalog-pack": p.id,
    onClick: () => {
      setPackId(p.id);
      setPick(null);
    },
    className: `shrink-0 rounded-lg px-2 py-1 text-[11px] font-black ${p.id === packId ? 'bg-amber-300 text-stone-900' : 'bg-slate-800 text-slate-300'}`
  }, "第", p.no, "弾")))), React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto px-3 py-1"
  }, React.createElement(CardShopHead, null, "モンスター"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5 landscape:grid-cols-7"
  }, mons.map(tile)), React.createElement(CardShopHead, null, "技など"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5 landscape:grid-cols-7"
  }, techs.map(tile))), React.createElement("div", {
    className: "shrink-0 space-y-1.5 p-2 landscape:grid landscape:grid-cols-2 landscape:gap-1.5 landscape:space-y-0"
  }, React.createElement("button", {
    type: "button",
    "data-card-catalog-take": true,
    disabled: !pick || busy || catalogs < 1,
    onClick: () => setConfirm(true),
    className: "mh-button mh-button-primary min-h-[46px] w-full rounded-2xl px-2 text-[14px] font-black active:scale-[.98] disabled:opacity-40 landscape:min-h-[40px]",
    style: JA_WRAP_STYLE
  }, pick ? jaWrap(`「${pickName}」をもらう`) : 'カードを選んでください'), React.createElement("button", {
    type: "button",
    "data-card-catalog-close": true,
    onClick: onClose,
    className: "mh-button min-h-[40px] w-full rounded-2xl border border-white/20 text-[13px] font-black text-slate-200 active:scale-[.98]"
  }, "閉じる")))), detail && React.createElement(CardDetailModal, {
    db: db,
    no: detail,
    onClose: () => setDetail(null)
  }), confirm && React.createElement(ConfirmSheet, {
    title: `「${pickName}」をもらいますか？`,
    message: `バトルカードカタログを1冊使います(いま ${catalogs}冊)`,
    confirmLabel: "もらう",
    onCancel: () => setConfirm(false),
    onConfirm: async () => {
      setConfirm(false);
      const no = pick;
      const r = await onUse(no);
      if (r && r.ok) {
        setDone(`「${nameOf(no)}」を手に入れました`);
        setPick(null);
      }
    }
  }));
};
const CardShopPacks = ({
  db,
  point,
  busy,
  collection = null,
  onBuyPack
}) => {
  const [sheet, setSheet] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [tickets, setTickets] = useState(0);
  useEffect(() => {
    if (typeof cardTacticsLoad === 'function') void cardTacticsLoad().then(d => setTickets(d.tactics.tickets)).catch(() => {});
  }, []);
  const speciesLabels = React.useMemo(() => CARD_PACKS.map(pack => cardPackSpeciesLabel(db, pack)), [db]);
  const progress = React.useMemo(() => collection && CARD_PACKS.map(pack => cardPackProgress(db, pack, collection)), [db, collection]);
  return React.createElement("div", {
    "data-card-shop-packs": true,
    className: "space-y-2 pb-2"
  }, tickets > 0 && React.createElement("p", {
    "data-card-shop-tickets": true,
    className: "rounded-xl border border-amber-300/50 bg-amber-500/10 px-2.5 py-1.5 text-[12px] font-black text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(`カードパック券 ${tickets}枚。1枚で、どの弾も1パック開けられます(戦術カードのパックにも使えます)`)), CARD_PACKS.map((pack, i) => React.createElement("div", {
    key: pack.id,
    "data-card-shop-pack": pack.id,
    className: SCREEN_PANEL_CLASS,
    style: {
      borderColor: `${pack.color}88`
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(CardPackArt, {
    db: db,
    pack: pack,
    width: 64,
    className: "shrink-0"
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "text-[14px] font-black text-white"
  }, pack.name), React.createElement("div", {
    "data-card-shop-pack-species": true,
    className: "text-[11px] font-black text-amber-100"
  }, speciesLabels[i]), collection && (() => {
    const pg = progress[i];
    const done = pg.tech === 0 && pg.mon === 0;
    const text = done ? '✅ コンプ済み・回す必要なし' : pg.tech === 0 ? `✅ 技カード コンプ済み・あとモンスター${pg.mon}体` : `技カード あと${pg.tech}枚${pg.mon > 0 ? `・モンスター あと${pg.mon}体` : '・モンスターはそろっています'}`;
    return React.createElement("div", {
      "data-card-shop-pack-progress": done ? 'done' : pg.tech === 0 ? 'tech' : 'left',
      "data-card-shop-pack-left": `${pg.tech}-${pg.mon}`,
      className: `mt-0.5 inline-block rounded-md px-1.5 py-0.5 text-[11px] font-black ${done ? 'bg-emerald-400 text-slate-950' : pg.tech === 0 ? 'bg-emerald-900/70 text-emerald-100' : 'bg-slate-900/70 text-slate-200'}`,
      style: JA_WRAP_STYLE
    }, jaWrap(text));
  })(), React.createElement("div", {
    className: "text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(pack.tech ? `${pack.tech + pack.mon}枚入り(技など${pack.tech}枚・モンスター${pack.mon}枚)` : `${pack.mon}枚入り(3枚とも混血モンスター)`)), React.createElement("div", {
    className: "mt-1 flex gap-1.5"
  }, React.createElement(ChipButton, {
    "data-card-shop-contents": pack.id,
    onClick: () => setSheet({
      kind: 'contents',
      pack
    })
  }, "中身を見る"), React.createElement(ChipButton, {
    "data-card-shop-rates": pack.id,
    onClick: () => setSheet({
      kind: 'rates',
      pack
    })
  }, "提供割合")))), React.createElement("div", {
    className: `mt-2 grid gap-1.5 ${pack.bundle ? 'grid-cols-2' : 'grid-cols-1'}`
  }, React.createElement(PlateButton, {
    thin: !!pack.bundle,
    wide: true,
    "data-card-shop-buy": `${pack.id}-1`,
    disabled: busy || point < pack.price,
    onClick: () => setConfirm({
      pack,
      count: 1
    })
  }, "1パック ", pack.price.toLocaleString()), pack.bundle && React.createElement(PlateButton, {
    wide: true,
    "data-card-shop-buy": `${pack.id}-${pack.bundle.n}`,
    disabled: busy || point < pack.bundle.price,
    onClick: () => setConfirm({
      pack,
      count: pack.bundle.n
    })
  }, pack.bundle.n, "パック ", pack.bundle.price.toLocaleString()), tickets > 0 && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    className: pack.bundle ? 'col-span-2' : '',
    "data-card-shop-ticket": pack.id,
    disabled: busy,
    onClick: () => setConfirm({
      pack,
      count: 1,
      ticket: true
    })
  }, `カードパック券で1パック(残り${tickets}枚)`)), pack.bundle && React.createElement("p", {
    "data-card-shop-bundle-note": true,
    className: "mt-1 text-right text-[11px] font-bold text-amber-200"
  }, `${pack.bundle.n}パックは${(pack.price * pack.bundle.n - pack.bundle.price).toLocaleString()}ビートPおトク`))), sheet && sheet.kind === 'contents' && React.createElement(CardPackContents, {
    db: db,
    pack: sheet.pack,
    collection: collection,
    onClose: () => setSheet(null)
  }), sheet && sheet.kind === 'rates' && React.createElement(CardPackRateSheet, {
    db: db,
    pack: sheet.pack,
    collection: collection,
    onClose: () => setSheet(null)
  }), confirm && React.createElement(ConfirmSheet, {
    title: confirm.ticket ? `${confirm.pack.name}を1パック開けますか？` : `${confirm.pack.name}を${confirm.count}パック買いますか？`,
    message: confirm.ticket ? `カードパック券を1枚使います(いま ${tickets}枚)` : `ビートP ${cardPackPrice(confirm.pack, confirm.count).toLocaleString()} を使います(いま ${point.toLocaleString()})`,
    confirmLabel: confirm.ticket ? '券で開ける' : '買って開ける',
    onCancel: () => setConfirm(null),
    onConfirm: () => {
      const c = confirm;
      setConfirm(null);
      void onBuyPack(c.pack.id, c.count, c.ticket ? 'ticket' : 'point');
    }
  }));
};
const CardShopStarters = ({
  db,
  point,
  busy,
  starter,
  shop,
  collection = null,
  onBuyStarter
}) => {
  const [confirm, setConfirm] = useState(null);
  const [done, setDone] = useState('');
  const [view, setView] = useState(null);
  const kits = Object.values(db.starters);
  const price = CARD_STARTER_SHOP_PRICE.toLocaleString();
  return React.createElement("div", {
    "data-card-shop-starters": true,
    className: "space-y-2 pb-2"
  }, done && React.createElement("div", {
    "data-card-shop-starter-done": true,
    className: "rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-3 py-2 text-[12px] font-black text-emerald-200",
    style: JA_WRAP_STYLE
  }, jaWrap(done)), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('1つにつき1回・買うとデッキが1つ増えます')), kits.map(k => {
    const owned = !!(starter && starter.kit === k.id || shop && shop.starters && shop.starters[k.id]);
    return React.createElement("div", {
      key: k.id,
      "data-card-shop-starter": k.id,
      "data-card-shop-starter-owned": owned ? '1' : undefined,
      className: SCREEN_PANEL_CLASS
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement("div", {
      className: "flex shrink-0 gap-0.5"
    }, k.monsters.map(no => {
      const m = cardMonsterOf(db, no);
      return m ? React.createElement("img", {
        key: no,
        src: CARD_IMG(m.img),
        alt: m.name,
        className: "h-[52px] w-[37px] rounded-[4px] object-cover"
      }) : null;
    })), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("div", {
      className: "flex flex-wrap items-center gap-1"
    }, React.createElement("span", {
      className: "whitespace-nowrap text-[13px] font-black text-white"
    }, k.name), owned && React.createElement("span", {
      "data-card-shop-starter-owned-badge": true,
      className: "rounded-full bg-emerald-500 px-1.5 text-[10px] font-black text-slate-950"
    }, "持っています")), React.createElement("div", {
      className: "text-[11px] font-bold text-slate-300"
    }, "モンスター3枚・カード", k.cards.length, "枚"), React.createElement(ChipButton, {
      className: "mt-1",
      "data-card-shop-starter-contents": k.id,
      onClick: () => setView(k)
    }, "中身を見る"))), React.createElement(PlateButton, {
      wide: true,
      thin: owned,
      className: "mt-2",
      "data-card-shop-starter-buy": k.id,
      disabled: owned || busy || point < CARD_STARTER_SHOP_PRICE,
      onClick: () => setConfirm(k)
    }, owned ? '持っています' : `${price}ビートP`));
  }), view && React.createElement(CardStarterContents, {
    db: db,
    kit: view,
    collection: collection,
    onClose: () => setView(null)
  }), confirm && React.createElement(ConfirmSheet, {
    title: `「${confirm.name}」を買いますか？`,
    message: `ビートP ${price} を使います(いま ${point.toLocaleString()})。だぶったカードはビートPになります`,
    confirmLabel: "買う",
    onCancel: () => setConfirm(null),
    onConfirm: async () => {
      const k = confirm;
      setConfirm(null);
      const r = await onBuyStarter(k.id);
      if (r && r.ok) setDone(`「${k.name}」を買いました。デッキ編成に1つ増えています${r.dupPoint > 0 ? `(だぶったカードはビートP +${r.dupPoint})` : ''}`);
    }
  }));
};
const CARD_DECK_STYLE_LABEL = Object.freeze({
  attack: '攻め',
  guard: '守り',
  normal: 'ふつう',
  oshi: '推し',
  suki: '好き',
  sugao: '素顔'
});
const CARD_DECK_STYLE_ICON = Object.freeze({
  attack: '⚔️',
  guard: '🛡️',
  normal: '⚖️',
  oshi: '💖',
  suki: '⭐',
  sugao: '🎭'
});
const cardDeckIsFace = id => id === 'oshi' || id === 'suki' || id === 'sugao';
const cardDeckIsPast = id => typeof id === 'string' && id.startsWith('h:');
const cardDeckFaceOf = id => cardDeckIsPast(id) ? typeof cardAiDeckIdFace === 'function' ? cardAiDeckIdFace(id) : null : id;
const CARD_DECK_KIND_GROUPS = Object.freeze([['技', ['pow', 'int']], ['防御', ['blk']], ['回避', ['dge']], ['特殊', ['spe']], ['場', ['fld']]]);
const cardAssistantDeckViewOn = () => typeof cardGrowStyleOn === 'function' && cardGrowStyleOn();
const cardAssistantDeckDisplayName = (who, styleId, name = null) => {
  const sid = CARD_DECK_STYLE_LABEL[styleId] ? styleId : 'normal';
  if (typeof name === 'string' && name) return name;
  if (cardDeckIsFace(sid)) return typeof cardAiFaceName === 'function' ? cardAiFaceName(who, sid) : null;
  if (typeof cardAiStyleDefaultName === 'function') return cardAiStyleDefaultName(who, sid);
  const base = typeof CARD_AI_STYLE_NAMES !== 'undefined' ? CARD_AI_STYLE_NAMES[who] : null;
  if (!base) return null;
  return sid === 'normal' ? base : `${base}・${CARD_DECK_STYLE_LABEL[sid]}`;
};
const cardAssistantDeckSummary = (who, styleId) => {
  try {
    if (typeof cardAssistantDeckPreview !== 'function' || typeof CARD_BATTLE_DATA === 'undefined') return null;
    const past = cardDeckIsPast(styleId);
    const sid = past ? cardDeckFaceOf(styleId) : CARD_DECK_STYLE_LABEL[styleId] ? styleId : 'normal';
    if (past && !sid) return null;
    const d = past || cardDeckIsFace(sid) ? typeof cardAssistantFacePreview === 'function' ? cardAssistantFacePreview(who, past ? styleId : sid, 'normal') : null : cardAssistantDeckPreview(who, sid, 'normal');
    if (!d || !Array.isArray(d.monsters) || !Array.isArray(d.cards)) return null;
    const db = CARD_BATTLE_DATA;
    const count = {};
    d.cards.forEach(no => {
      count[no] = (count[no] || 0) + 1;
    });
    const uniq = [...new Set(d.cards)].map(no => cardOf(db, no)).filter(Boolean);
    const byGuts = (a, b) => (b.guts || 0) - (a.guts || 0) || (b.damage || 0) - (a.damage || 0) || (a.no < b.no ? -1 : 1);
    const ace = uniq.filter(c => c.kind === 'pow' || c.kind === 'int').sort(byGuts)[0] || null;
    const groups = CARD_DECK_KIND_GROUPS.map(([label, kinds]) => [label, uniq.filter(c => kinds.includes(c.kind)).sort(byGuts)]).filter(g => g[1].length);
    const monsters = d.monsters.map(no => cardMonsterOf(db, no)).filter(Boolean);
    const name = cardAssistantDeckDisplayName(who, sid, typeof d.name === 'string' ? d.name : null);
    const line = typeof d.line === 'string' && d.line ? d.line : null;
    const at = Number.isFinite(d.at) && d.at > 0 ? d.at : null;
    const period = past && typeof cardAiDeckPeriodText === 'function' ? cardAiDeckPeriodText(d.from, d.to) : '';
    return {
      styleId: sid,
      monsters,
      count,
      ace,
      groups,
      total: d.cards.length,
      name,
      line,
      at,
      side: d.side === 'honne' || d.side === 'yoso' ? d.side : null,
      past,
      period
    };
  } catch (_) {
    return null;
  }
};
const cardAssistantDeckShareOf = (aid, face) => {
  try {
    if (!cardDeckIsFace(face) || typeof CARD_AI_FACES === 'undefined' || !CARD_AI_FACES[aid]) return null;
    const s = cardAssistantDeckSummary(aid, face);
    if (!s) return null;
    return {
      face,
      name: s.name || '',
      line: s.line || '',
      monsters: s.monsters.map(m => m.no),
      ace: s.ace ? s.ace.name : '',
      cards: Object.keys(s.count).map(no => [no, s.count[no]])
    };
  } catch (_) {
    return null;
  }
};
const cardAssistantDeckSummaryOfShare = deck => {
  try {
    if (!deck || typeof deck !== 'object' || typeof CARD_BATTLE_DATA === 'undefined' || !Array.isArray(deck.monsters) || !Array.isArray(deck.cards)) return null;
    const db = CARD_BATTLE_DATA;
    const face = cardDeckIsFace(deck.face) ? deck.face : 'oshi';
    const monsters = deck.monsters.slice(0, 3).map(no => cardMonsterOf(db, no)).filter(Boolean);
    const count = {};
    deck.cards.slice(0, 60).forEach(e => {
      const n = Array.isArray(e) ? Math.floor(Number(e[1])) : 0;
      if (Array.isArray(e) && typeof e[0] === 'string' && n >= 1 && n <= 20 && cardOf(db, e[0])) count[e[0]] = (count[e[0]] || 0) + n;
    });
    const uniq = Object.keys(count).map(no => cardOf(db, no));
    if (!monsters.length || !uniq.length) return null;
    const byGuts = (a, b) => (b.guts || 0) - (a.guts || 0) || (b.damage || 0) - (a.damage || 0) || (a.no < b.no ? -1 : 1);
    const aceName = typeof deck.ace === 'string' ? deck.ace : '';
    const ace = uniq.filter(c => c.kind === 'pow' || c.kind === 'int').sort(byGuts).find(c => !aceName || c.name === aceName) || uniq.filter(c => c.kind === 'pow' || c.kind === 'int').sort(byGuts)[0] || null;
    const groups = CARD_DECK_KIND_GROUPS.map(([label, kinds]) => [label, uniq.filter(c => kinds.includes(c.kind)).sort(byGuts)]).filter(g => g[1].length);
    return {
      styleId: face,
      monsters,
      count,
      ace,
      groups,
      total: Object.values(count).reduce((x, y) => x + y, 0),
      name: typeof deck.name === 'string' && deck.name ? deck.name.slice(0, 20) : null,
      line: typeof deck.line === 'string' && deck.line ? deck.line.slice(0, 60) : null,
      at: null,
      side: null,
      past: false,
      period: ''
    };
  } catch (_) {
    return null;
  }
};
const cardAssistantDeckAtText = at => {
  if (!Number.isFinite(at) || at <= 0) return '';
  const t = new Date(at);
  return Number.isNaN(t.getTime()) ? '' : `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`;
};
function CardAssistantDeckView({
  who,
  styleId,
  land = false,
  deck = null
}) {
  const [detail, setDetail] = React.useState(null);
  if (!cardAssistantDeckViewOn()) return null;
  const s = deck ? cardAssistantDeckSummaryOfShare(deck) : cardAssistantDeckSummary(who, styleId);
  const a = typeof assistantById === 'function' ? assistantById(who) : null;
  if (!s) return React.createElement("div", {
    className: "mhm-card",
    "data-card-assistant-deck-view": "none"
  }, React.createElement("p", {
    className: "text-[11.5px] font-bold text-slate-300"
  }, "デッキを読めませんでした"));
  const db = CARD_BATTLE_DATA;
  const label = CARD_DECK_STYLE_LABEL[s.styleId];
  const tile = (c, big = false) => React.createElement("button", {
    key: c.no,
    type: "button",
    "data-card-assistant-deck-card": c.no,
    "aria-label": `${c.name}を大きく見る`,
    onClick: () => {
      if (typeof Audio_ !== 'undefined') Audio_.fgSe.tap();
      setDetail(c.no);
    },
    className: `relative block ${big ? land ? 'w-[70px]' : 'w-[96px]' : 'w-full'} active:scale-95`
  }, React.createElement("img", {
    src: CARD_IMG(c.img),
    alt: c.name,
    draggable: false,
    className: "w-full rounded-[5px] shadow"
  }), s.count[c.no] > 1 && React.createElement("b", {
    className: "absolute bottom-0.5 right-0.5 rounded bg-black/80 px-1 text-[11px] font-black text-amber-200"
  }, "×", s.count[c.no]));
  const at = cardAssistantDeckAtText(s.at);
  const top = React.createElement("div", {
    className: "mhm-card",
    "data-card-assistant-deck-head": s.styleId
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, s.past ? `MFバトルカード・これまでのデッキ(${label}${s.period ? `・${s.period}` : ''})` : `MFバトルカード・${label}のデッキ${s.side ? `(${s.side === 'honne' ? '本音' : 'よそいき'})` : ''}`), React.createElement("p", {
    "data-card-assistant-deck-name": true,
    className: "text-[18px] font-black leading-tight text-amber-200",
    style: JA_LABEL_STYLE
  }, CARD_DECK_STYLE_ICON[s.styleId], " ", s.name || `${label}のデッキ`), s.line && React.createElement("p", {
    "data-card-assistant-deck-line": true,
    className: "mt-1 rounded-lg bg-black/30 px-2 py-1 text-[11.5px] font-bold leading-snug text-slate-100",
    style: JA_WRAP_STYLE
  }, a ? `${a.name}「${s.line}」` : s.line), React.createElement("div", {
    className: "mt-2 flex items-end gap-2"
  }, React.createElement("div", {
    className: `flex-1 ${land ? 'max-w-[190px]' : ''}`
  }, React.createElement("p", {
    className: "text-[10px] font-black text-slate-400"
  }, "よく使う3体"), React.createElement("div", {
    className: "grid grid-cols-3 gap-1"
  }, s.monsters.map(m => React.createElement("div", {
    key: m.no,
    className: "min-w-0 text-center",
    "data-card-assistant-deck-mon": m.no
  }, React.createElement("img", {
    src: CARD_IMG(m.img),
    alt: m.name,
    draggable: false,
    className: "w-full rounded-[5px]"
  }), React.createElement("p", {
    className: "text-[10px] font-black leading-tight text-white",
    style: JA_LABEL_STYLE
  }, m.name))))), s.ace && React.createElement("div", {
    className: `${land ? 'w-[70px]' : 'w-[96px]'} shrink-0 text-center`,
    "data-card-assistant-deck-ace": s.ace.no
  }, React.createElement("p", {
    className: "text-[10px] font-black text-rose-200"
  }, "切り札"), tile(s.ace, true))), React.createElement("p", {
    "data-card-assistant-deck-mon-note": true,
    className: "mt-1 text-[10.5px] font-bold text-slate-400"
  }, "3体は対戦のたびに変わります"));
  const list = React.createElement("div", {
    className: "mhm-card",
    "data-card-assistant-deck-list": true
  }, s.groups.map(([g, cs]) => React.createElement("div", {
    key: g,
    className: "mt-1.5 first:mt-0",
    "data-card-assistant-deck-group": g
  }, React.createElement("p", {
    className: "text-[11px] font-black text-slate-300"
  }, g, " ", React.createElement("small", {
    className: "text-slate-500"
  }, cs.reduce((n, c) => n + s.count[c.no], 0), "枚")), React.createElement("div", {
    className: `mt-1 grid ${land ? 'grid-cols-10' : 'grid-cols-6'} gap-1`
  }, cs.map(c => tile(c))))), React.createElement("p", {
    className: "mt-2 text-[10.5px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, `🤖 ${at ? `AI が ${at} に組み直しました。` : ''}対戦では毎回少し入れかわります`));
  return React.createElement("div", {
    "data-card-assistant-deck-view": s.styleId,
    className: land ? 'grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] items-start gap-2' : 'flex flex-col gap-2'
  }, top, list, detail && typeof CardDetailModal === 'function' && React.createElement(CardDetailModal, {
    db: db,
    no: detail,
    onClose: () => setDetail(null)
  }));
}
function CardFoeDeckChip({
  name,
  styleId,
  kind = 'foe',
  compact = false
}) {
  if (!cardAssistantDeckViewOn() || !CARD_DECK_STYLE_LABEL[styleId]) return null;
  return React.createElement("div", {
    "data-card-foe-deck-chip": kind,
    "data-card-foe-deck-style": styleId,
    className: `mx-auto flex max-w-full flex-wrap items-center justify-center gap-y-0.5 border border-amber-300/70 bg-slate-950/80 font-black leading-tight text-amber-100 ${compact ? 'gap-1 rounded-2xl px-1.5 py-0.5 text-[11px]' : 'gap-1.5 rounded-full px-3 py-1 text-[12px]'}`
  }, React.createElement("small", {
    className: `shrink-0 rounded-full bg-amber-300 py-px text-[10px] font-black text-slate-950 ${compact ? 'px-1' : 'px-1.5'}`
  }, "今日のデッキ"), React.createElement("span", {
    "data-card-foe-deck-chip-name": true,
    className: "whitespace-nowrap"
  }, React.createElement("span", {
    "aria-hidden": "true"
  }, CARD_DECK_STYLE_ICON[styleId], " "), name || `${CARD_DECK_STYLE_LABEL[styleId]}のデッキ`));
}
function CardFoeTeamName({
  text,
  tone = 'foe',
  compact = false
}) {
  if (!cardAssistantDeckViewOn() || !text) return null;
  return React.createElement("div", {
    "data-card-foe-team-name": true,
    className: `mx-auto flex max-w-full items-center justify-center gap-1.5 rounded-2xl px-3 font-black leading-tight ${tone === 'foe' ? 'bg-rose-950/80 text-rose-100' : 'bg-sky-950/80 text-sky-100'} ${compact ? 'py-0.5 text-[11px]' : 'py-0.5 text-[13px]'}`
  }, React.createElement("small", {
    className: "shrink-0 rounded-full bg-white/20 px-1.5 py-px text-[10px] font-black"
  }, "チーム"), React.createElement("span", {
    className: "min-w-0",
    style: JA_WRAP_STYLE
  }, text));
}
const cardDeckPickChoices = (db, decks, collection, opts = {}) => {
  const own = (decks && decks.decks || []).map(d => ({
    id: d.id,
    kind: 'own',
    name: d.name,
    monsters: d.monsters,
    count: d.cards.length,
    why: [...cardDeckProblems(db, d), ...cardDeckOwnProblems(db, d, collection || {})]
  }));
  const r = opts && opts.rented;
  if (!r || !r.deck) return own;
  return [...own, {
    id: 'rented',
    kind: 'rent',
    name: r.deckName || 'デッキ',
    owner: r.name,
    icon: r.icon || null,
    frame: r.frame || null,
    monsters: r.deck.monsters,
    count: r.deck.cards.length,
    deck: r.deck,
    ownerId: r.ownerId,
    version: r.version,
    why: cardDeckProblems(db, r.deck)
  }];
};
const CardDeckPick = ({
  db,
  decks,
  collection,
  title = 'デッキを選ぶ',
  note = '',
  onPick,
  onBack,
  allowRented = false,
  rentTab = false,
  auto = null
}) => {
  const [rented, setRented] = useState(null);
  const [tab, setTab] = useState('own');
  const [cands, setCands] = useState(null);
  const [rentMsg, setRentMsg] = useState('');
  const [rentBusy, setRentBusy] = useState(false);
  useEffect(() => {
    if (!allowRented || typeof cardRentedDeckGet !== 'function') return undefined;
    let alive = true;
    void cardRentedDeckGet().then(r => {
      if (alive) setRented(r);
    });
    return () => {
      alive = false;
    };
  }, [allowRented]);
  const loadCands = async () => {
    setCands(null);
    const selfId = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
    const [fresh, popular] = await Promise.all([cardShareFetchList({
      sort: 'new',
      limit: 40
    }), cardShareFetchList({
      sort: 'popular',
      limit: 10
    })]);
    setCands({
      picks: cardSharePickSome(fresh, selfId, 3),
      popular: popular.filter(e => e.ownerId !== selfId)
    });
  };
  useEffect(() => {
    if (rentTab && allowRented && tab === 'rent' && cands === null && typeof cardShareFetchList === 'function') void loadCands();
  }, [tab]);
  const rentIt = async e => {
    if (rentBusy) return;
    setRentBusy(true);
    setRentMsg('');
    if (await cardRentedDeckSet(e)) {
      const r = await cardRentedDeckGet();
      setRented(r);
      setSel('rented');
      setRentMsg(`${e.name}さんのデッキを借りました`);
    } else setRentMsg('この端末に保存できなかったため、借りられませんでした');
    setRentBusy(false);
  };
  const giveBack = async () => {
    if (rentBusy) return;
    setRentBusy(true);
    if (await cardRentedDeckSet(null)) {
      setRented(null);
      setRentMsg('借りていたデッキを返しました');
    }
    setRentBusy(false);
  };
  const choices0 = cardDeckPickChoices(db, decks, collection, {
    rented: allowRented ? rented : null
  });
  const choices = rentTab && allowRented ? choices0.filter(c => tab === 'rent' ? c.kind === 'rent' : c.kind !== 'rent') : choices0;
  const usable = c => c && c.why.length === 0;
  const first = choices0.find(c => c.id === decks.active && usable(c)) || choices0.find(usable) || null;
  const [sel, setSel] = useState(first ? first.id : null);
  const [busy, setBusy] = useState(false);
  const chosen = choices0.find(c => c.id === sel && usable(c)) || null;
  const go = async () => {
    if (!chosen || busy) return;
    Audio_.fgSe.tap();
    setBusy(true);
    try {
      await onPick(chosen);
    } finally {
      setBusy(false);
    }
  };
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-deck-pick": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: title,
    accent: "text-amber-200",
    onBack: onBack
  }), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-2`
  }, rentTab && allowRented && React.createElement("div", {
    "data-card-deck-pick-tabs": true,
    className: "flex gap-1.5",
    role: "tablist"
  }, [['own', '自分のデッキ'], ['rent', '借りたデッキ']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    role: "tab",
    "aria-selected": tab === id,
    "data-card-deck-pick-tab": id,
    onClick: () => {
      Audio_.fgSe.tap();
      setTab(id);
    },
    className: `flex-1 rounded-xl py-2 text-[13px] font-black ${tab === id ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`
  }, label))), auto && tab === 'own' && React.createElement("div", {
    "data-card-deck-pick-auto": auto.on ? 'auto' : 'hand',
    className: "space-y-1.5"
  }, React.createElement(SegSwitch, {
    "aria-label": "戦い方",
    value: auto.on ? 'auto' : 'hand',
    onChange: id => {
      Audio_.fgSe.tap();
      auto.onChange(id === 'auto');
    },
    items: [{
      id: 'hand',
      label: '自分で操作',
      attrs: {
        'data-card-deck-pick-mode': 'hand'
      }
    }, {
      id: 'auto',
      label: 'オート',
      attrs: {
        'data-card-deck-pick-mode': 'auto'
      }
    }],
    style: {
      width: '100%'
    }
  }), auto.on && typeof auto.onQuick === 'function' && React.createElement(LampToggle, {
    on: !!auto.quick,
    onChange: v => {
      Audio_.fgSe.tap();
      auto.onQuick(v);
    },
    "data-card-deck-pick-quick": auto.quick ? 'on' : 'off',
    label: "結果だけ見る",
    sub: "対戦の画面を出さずに、すぐ終わる"
  }), auto.on && React.createElement(CardAutoIntro, null), auto.on && React.createElement("p", {
    "data-card-deck-pick-auto-note": true,
    className: "px-1 text-[11px] font-bold leading-snug text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('戦術カードで自動で戦います(途中で手に替えられます)'), React.createElement("span", {
    "data-card-deck-pick-auto-left": auto.left === null ? '' : auto.left,
    className: `block ${auto.left ? 'text-slate-300' : 'text-amber-200'}`
  }, auto.left === null ? '' : auto.left > 0 ? `今日のごほうびはあと${auto.left}回(自分で戦うときの半分)` : '今日のごほうびは終わりました。ごほうびなしで遊べます')), auto.on && auto.info && typeof auto.onExtra === 'function' && typeof CardAutoRewardBar === 'function' && React.createElement(CardAutoRewardBar, {
    info: auto.info,
    tickets: auto.tickets,
    onAdd: auto.onExtra,
    note: auto.ticketNote
  })), note && tab === 'own' && React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, note), choices.map(c => {
    const on = c.id === sel;
    const ok = usable(c);
    return React.createElement("button", {
      key: c.id,
      type: "button",
      "data-card-deck-pick-row": c.id,
      "data-card-deck-pick-on": on ? '1' : undefined,
      disabled: !ok,
      onClick: () => {
        Audio_.fgSe.tap();
        setSel(c.id);
      },
      className: `${SCREEN_PANEL_CLASS} flex w-full items-center gap-3 text-left active:translate-y-[2px] ${on ? '!border-2 !border-[#fde047]' : ''} ${ok ? '' : 'opacity-60'}`
    }, React.createElement("span", {
      className: "flex shrink-0 gap-1"
    }, [0, 1, 2].map(i => {
      const m = cardMonsterOf(db, c.monsters[i]);
      return m ? React.createElement("img", {
        key: i,
        src: CARD_IMG(m.img),
        alt: m.name,
        className: "h-[62px] w-[44px] rounded-md object-cover"
      }) : React.createElement("span", {
        key: i,
        className: "block h-[62px] w-[44px] rounded-md border border-white/15 bg-black/30"
      });
    })), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, c.kind === 'rent' && React.createElement("span", {
      "data-card-deck-pick-rent": true,
      className: "block text-[11px] font-black text-emerald-200"
    }, `借りたデッキ(${c.owner || 'ブリーダー'}さんの)`), React.createElement("span", {
      className: "block text-[13px] font-black leading-tight text-white",
      style: JA_LABEL_STYLE
    }, jaWrap(c.name)), React.createElement("span", {
      className: `block text-[11px] font-bold ${ok ? 'text-emerald-300' : 'text-amber-200'}`
    }, `${c.count}/${CARD_BATTLE_DECK_SIZE}枚`), !ok && React.createElement("span", {
      "data-card-deck-pick-why": c.id,
      className: "block text-[11px] font-bold leading-snug text-amber-200",
      style: JA_WRAP_STYLE
    }, c.why.join('・'))));
  }), rentTab && allowRented && tab === 'rent' && React.createElement(React.Fragment, null, rented ? React.createElement("button", {
    type: "button",
    "data-card-deck-pick-giveback": true,
    disabled: rentBusy,
    onClick: () => {
      Audio_.fgSe.tap();
      void giveBack();
    },
    className: "w-full rounded-xl border border-emerald-300/50 bg-slate-900 py-1.5 text-[12px] font-black text-emerald-200 disabled:opacity-50"
  }, "借りているデッキを返す") : React.createElement("p", {
    className: "text-[12px] font-bold text-slate-300"
  }, "いま借りているデッキはありません。下から1組借りられます(マルチ対戦では使えません)"), rentMsg && React.createElement("p", {
    "data-card-deck-pick-rent-msg": true,
    className: "rounded-xl bg-slate-900 p-2 text-[12px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, rentMsg), React.createElement("div", {
    "data-card-deck-pick-rent-list": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: "text-[12px] font-bold text-slate-400"
  }, "借りるデッキを探す"), cands === null ? React.createElement("p", {
    className: "mt-1 text-[12px] font-bold text-slate-300"
  }, "読み込み中…") : [['おすすめ', cands.picks], ['よく戦われている', cands.popular]].map(([label, rows]) => React.createElement("div", {
    key: label,
    className: "mt-1.5"
  }, React.createElement("div", {
    className: "text-[11px] font-black text-amber-200"
  }, label), rows.length ? rows.map(e => React.createElement("div", {
    key: `${label}-${e.ownerId}`,
    "data-card-deck-pick-cand": e.ownerId,
    className: "mt-1 flex items-center gap-2 rounded-xl bg-black/30 px-2 py-1.5"
  }, typeof CardPvpAvatar === 'function' && React.createElement(CardPvpAvatar, {
    icon: e.icon,
    frame: e.frame,
    className: "h-8 w-8"
  }), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block truncate text-[13px] font-black text-white"
  }, e.name), React.createElement("small", {
    className: "block truncate text-[11px] font-bold text-slate-300"
  }, e.tactics.name || 'デッキ'), typeof cardShareSmartText === 'function' && React.createElement("small", {
    className: "block text-[10px] font-black text-amber-200"
  }, `賢さ ${cardShareSmartText(e.tactics)}`)), React.createElement("button", {
    type: "button",
    "data-card-deck-pick-rent": e.ownerId,
    disabled: rentBusy || rented && rented.ownerId === e.ownerId && rented.version === e.version,
    onClick: () => {
      Audio_.fgSe.tap();
      void rentIt(e);
    },
    className: "mh-button mh-button-primary min-h-[34px] shrink-0 rounded-lg px-3 text-[12px] font-black disabled:opacity-50"
  }, rented && rented.ownerId === e.ownerId && rented.version === e.version ? '借りています' : '借りる'))) : React.createElement("p", {
    className: "mt-1 text-[12px] font-bold text-slate-400"
  }, "まだだれも登録していません"))), React.createElement("button", {
    type: "button",
    "data-card-deck-pick-rent-reload": true,
    className: "mt-2 w-full rounded-xl border border-white/15 bg-slate-900 py-1.5 text-[12px] font-black text-slate-200",
    onClick: () => {
      Audio_.fgSe.tap();
      void loadCands();
    }
  }, "ほかの人を探す"))), !first && tab === 'own' && React.createElement("p", {
    "data-card-deck-pick-none": true,
    className: "rounded-xl border border-amber-300/40 bg-amber-500/10 p-2 text-[13px] font-bold text-amber-100",
    style: JA_WRAP_STYLE
  }, "対戦に使えるデッキがありません。デッキ編成で組んでください")), React.createElement("div", {
    className: SCREEN_FOOTER_CLASS
  }, React.createElement(PlateButton, {
    wide: true,
    "data-card-deck-pick-go": true,
    disabled: !chosen || busy,
    onClick: () => {
      void go();
    }
  }, "対戦へ ▶")));
};
const CardAutoIntro = () => {
  const bond = typeof useAssistantBond === 'function' ? useAssistantBond() : null;
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (typeof CARD_AUTO_INTRO_SEEN_KEY !== 'string') return undefined;
    let cancelled = false;
    (async () => {
      let seen = false;
      try {
        seen = await storeGet(CARD_AUTO_INTRO_SEEN_KEY, false, false);
      } catch (_) {
        seen = false;
      }
      if (!cancelled && seen !== true) setShow(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  if (!show || typeof quickGuideLine !== 'function') return null;
  const id = bond && bond.assistantId ? bond.assistantId : 'mua';
  const line = quickGuideLine(id, 'card.auto');
  if (!line) return null;
  const who = typeof assistantById === 'function' ? assistantById(id) : null;
  const face = who && typeof assistantFaceImage === 'function' ? assistantFaceImage(who, line.e || 'normal') : null;
  return React.createElement("div", {
    "data-card-auto-intro": true,
    className: "flex items-start gap-2 rounded-xl border-2 border-fuchsia-300/70 bg-slate-950/90 px-2.5 py-2"
  }, face && React.createElement("img", {
    src: face,
    alt: "",
    "aria-hidden": "true",
    className: "h-10 w-10 shrink-0 rounded-full border border-fuchsia-300/60 bg-slate-900 object-cover object-top"
  }), React.createElement("p", {
    className: "min-w-0 flex-1 text-[11px] font-bold leading-snug text-slate-100",
    style: JA_WRAP_STYLE
  }, typeof quickGuideNoBreak === 'function' ? quickGuideNoBreak(line.t) : line.t), React.createElement("button", {
    type: "button",
    "data-card-auto-intro-ok": true,
    onClick: () => {
      setShow(false);
      storeSet(CARD_AUTO_INTRO_SEEN_KEY, true, false);
    },
    className: "min-h-[36px] shrink-0 self-center rounded-lg border border-fuchsia-300/70 bg-fuchsia-700/80 px-2.5 text-[11px] font-black text-white active:scale-[.97]"
  }, "OK"));
};
const CARD_RANK_TABLE = 'card_battle_ranks';
const CARD_RANK_TABLE_V2 = 'card_battle_ranks_v2';
const CARD_RANK_SELECT = 'user_name,breeder_id,icon,profile_frame,week_key,' + CARD_LEVEL_ORDER.map(lv => `wins_${lv},week_wins_${lv}`).join(',') + ',best_streak,current_streak,dex_count,dex_total,updated_at';
const CARD_RANK_FETCH_LIMIT = 150;
const CARD_RANK_SHOW_LIMIT = 50;
const CARD_RANK_CACHE_MS = 60 * 1000;
let _cardRanksUnavailable = false;
let _cardRanksV2Unavailable = false;
const cardRanksUnavailable = () => _cardRanksUnavailable && _cardRanksV2Unavailable;
const cardRankCache = new Map();
const cardDexCounts = (db, collection) => {
  const all = [...Object.values(db.monsters).map(m => m.no), ...Object.values(db.cards).map(c => c.no)];
  const col = collection || {};
  return {
    count: all.filter(no => col[no] > 0).length,
    total: all.length
  };
};
const cardRankEntryFromRow = row => {
  if (!row || typeof row !== 'object') return null;
  const n = k => {
    const x = Number(row[k]);
    return Number.isFinite(x) && x > 0 ? Math.floor(x) : 0;
  };
  return {
    userName: String(row.user_name || '名無しのブリーダー'),
    breederId: typeof row.breeder_id === 'string' ? row.breeder_id : '',
    icon: row.icon || null,
    profileFrame: typeof normalizeProfileFrameId === 'function' ? normalizeProfileFrameId(row.profile_frame) : null,
    weekKey: typeof row.week_key === 'string' ? row.week_key : '',
    wins: Object.fromEntries(CARD_LEVEL_ORDER.map(lv => [lv, n(`wins_${lv}`)])),
    weekWins: Object.fromEntries(CARD_LEVEL_ORDER.map(lv => [lv, n(`week_wins_${lv}`)])),
    bestStreak: n('best_streak'),
    dexCount: n('dex_count'),
    dexTotal: n('dex_total'),
    updatedAt: String(row.updated_at || '')
  };
};
const cardRankMerge = entries => {
  const byKey = new Map();
  const list = (Array.isArray(entries) ? entries : []).filter(Boolean);
  list.forEach(e => {
    const key = e.breederId || `name:${e.userName}`;
    const cur = byKey.get(key);
    if (!cur || e.v2 && !cur.v2 || !!e.v2 === !!cur.v2 && e.updatedAt > cur.updatedAt) byKey.set(key, e);
  });
  const v2Names = new Set(list.filter(e => e.v2).map(e => e.userName));
  return [...byKey.values()].filter(e => e.v2 || e.breederId || !v2Names.has(e.userName));
};
const cardRankColumn = ({
  kind,
  period,
  level
}) => kind === 'streak' ? 'best_streak' : kind === 'dex' ? 'dex_count' : `${period === 'week' ? 'week_wins' : 'wins'}_${level}`;
const cardRankValue = (e, {
  kind,
  period,
  level
}) => kind === 'streak' ? e.bestStreak : kind === 'dex' ? e.dexCount : (period === 'week' ? e.weekWins : e.wins)[level] || 0;
const sbFetchCardRankRows = async (table, q, now) => {
  const column = cardRankColumn(q);
  const week = q.kind === 'wins' && q.period === 'week' ? `&week_key=eq.${cardWeekKeyJst(now)}` : '';
  const url = `${SUPABASE_URL}/rest/v1/${table}?select=${CARD_RANK_SELECT}&${column}=gt.0${week}` + `&order=${column}.desc.nullslast,updated_at.asc&limit=${CARD_RANK_FETCH_LIMIT}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, body)) return null;
      throw new Error(`${table} ${res.status}: ${body || res.statusText}`);
    }
    const rows = JSON.parse(body || '[]');
    return Array.isArray(rows) ? rows : [];
  } finally {
    clearTimeout(timer);
  }
};
const sbFetchCardRanks = async (q, now = Date.now()) => {
  if (cardRanksUnavailable()) return null;
  const [v2Rows, oldRows] = await Promise.all([_cardRanksV2Unavailable ? Promise.resolve(null) : sbFetchCardRankRows(CARD_RANK_TABLE_V2, q, now), _cardRanksUnavailable ? Promise.resolve(null) : sbFetchCardRankRows(CARD_RANK_TABLE, q, now)]);
  if (v2Rows === null) _cardRanksV2Unavailable = true;
  if (oldRows === null) _cardRanksUnavailable = true;
  if (v2Rows === null && oldRows === null) return null;
  const entries = cardRankMerge([...(v2Rows || []).map(r => {
    const e = cardRankEntryFromRow(r);
    return e ? {
      ...e,
      v2: true
    } : null;
  }), ...(oldRows || []).map(cardRankEntryFromRow)]);
  entries.sort((a, b) => cardRankValue(b, q) - cardRankValue(a, q));
  return entries;
};
const sbUpsertCardRank = async row => {
  if (!row) return false;
  if (typeof row.breeder_id === 'string' && row.breeder_id && !_cardRanksV2Unavailable) {
    const r = await sbUpsertCardRankTo(CARD_RANK_TABLE_V2, 'breeder_id', row);
    if (r !== null) return r;
    _cardRanksV2Unavailable = true;
  }
  if (_cardRanksUnavailable) return false;
  const r = await sbUpsertCardRankTo(CARD_RANK_TABLE, 'user_name', row);
  if (r === null) {
    _cardRanksUnavailable = true;
    return false;
  }
  return r;
};
const sbUpsertCardRankTo = async (table, conflict, row) => {
  const url = `${SUPABASE_URL}/rest/v1/${table}?on_conflict=${conflict}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify([row]),
      signal: controller.signal
    });
    if (!res.ok) {
      const body = await res.text();
      if (_isMissingTableError(res.status, body)) return null;
      throw new Error(`${table} upsert ${res.status}: ${body || res.statusText}`);
    }
    return true;
  } finally {
    clearTimeout(timer);
  }
};
const cardRankSync = async (db, {
  record,
  collection,
  profile
}) => {
  try {
    if (cardRanksUnavailable() || !profile) return false;
    const breederId = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
    const dex = cardDexCounts(db, collection);
    const row = cardRankRow(record, {
      dexCount: dex.count,
      dexTotal: dex.total,
      userName: profile.name,
      icon: profile.icon,
      profileFrame: profile.frame,
      breederId,
      now: Date.now()
    });
    const sign = JSON.stringify(row);
    if ((await storeGet(CARD_SAVE_KEYS.rankSync, null)) === sign) return true;
    const ok = await sbUpsertCardRank(row);
    const weekOk = ok && row.breeder_id ? await cardWeekRowSync(row) : true;
    if (ok && weekOk) {
      await storeSet(CARD_SAVE_KEYS.rankSync, sign);
      cardRankCache.clear();
    }
    return ok;
  } catch (err) {
    console.error('[ranking] card_battle_ranks sync failed:', err && err.message ? err.message : err);
    return false;
  }
};
const CARD_WEEK_TABLE = 'card_battle_week_v1';
let _cardWeekUnavailable = false;
const CARD_WEEKLY_REWARD_RANKS = 10;
const CARD_WEEKLY_POINT_PER_PLACE = 100;
const CARD_WEEKLY_REWARD_FROM_MS = Date.UTC(2026, 10, 1, 20, 0, 0);
const CARD_WEEK_MS = 7 * 24 * 3600 * 1000;
const CARD_WEEKLY_CLAIM_MS = 14 * 24 * 3600 * 1000;
const cardWeeklyRewardForPlace = place => {
  const p = Number(place);
  if (!Number.isInteger(p) || p < 1 || p > CARD_WEEKLY_REWARD_RANKS) return null;
  const n = CARD_WEEKLY_REWARD_RANKS + 1 - p;
  return {
    point: n * CARD_WEEKLY_POINT_PER_PLACE
  };
};
const cardNormalizeWeeklyClaims = v => v === null || v === undefined ? [] : Array.isArray(v) ? v.filter(x => typeof x === 'string' && x) : null;
const cardWeekStartOfKey = key => Date.parse(`${key}T0${key >= cardWeekKeyJst(CARD_WEEK_SWITCH_MS) ? CARD_WEEK_START_HOUR_JST : CARD_WEEK_START_HOUR_JST_OLD}:00:00+09:00`);
const cardWeekStartMs = now => cardWeekStartOfKey(cardWeekKeyJst(now));
const cardWeekEndMs = startMs => cardWeekStartMs(startMs + CARD_WEEK_MS + 2 * 3600 * 1000);
const cardWeeklyClaimId = weekKey => `card_weekly_${weekKey}`;
const cardWeeksAwaitingReward = (nowMs, claims) => {
  if (!Array.isArray(claims)) return [];
  const now = Number(nowMs) || 0;
  const thisStart = cardWeekStartMs(now);
  const prev1 = cardWeekStartMs(thisStart - 1),
    prev2 = cardWeekStartMs(prev1 - 1);
  const out = [];
  for (const startMs of [prev2, prev1]) {
    const endMs = cardWeekEndMs(startMs);
    if (startMs < CARD_WEEKLY_REWARD_FROM_MS || now < endMs || now >= endMs + CARD_WEEKLY_CLAIM_MS) continue;
    const key = cardWeekKeyJst(startMs);
    const id = cardWeeklyClaimId(key);
    if (!claims.includes(id)) out.push({
      id,
      key,
      startMs,
      endMs
    });
  }
  return out;
};
const cardWeekRowSync = async row => {
  if (_cardWeekUnavailable) return true;
  try {
    const weekRow = {
      week_key: row.week_key,
      breeder_id: row.breeder_id,
      user_name: row.user_name,
      icon: row.icon ?? null,
      ...(row.profile_frame ? {
        profile_frame: row.profile_frame
      } : {})
    };
    CARD_LEVEL_ORDER.forEach(lv => {
      weekRow[`week_wins_${lv}`] = row[`week_wins_${lv}`] || 0;
    });
    const r = await sbUpsertCardRankTo(CARD_WEEK_TABLE, 'week_key,breeder_id', weekRow);
    if (r === null) {
      _cardWeekUnavailable = true;
      return true;
    }
    return !!r;
  } catch (err) {
    console.error('[ranking] card_battle_week_v1 sync failed:', err && err.message ? err.message : err);
    return false;
  }
};
const cardWeekStanding = async (weekKey, breederId) => {
  const get = async q => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${CARD_WEEK_TABLE}?${q}`, {
        headers: SB_HEADERS,
        cache: 'no-store',
        signal: controller.signal
      });
      if (!res.ok) throw new Error(`${CARD_WEEK_TABLE} ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  };
  const key = encodeURIComponent(weekKey);
  const mine = await get(`select=week_wins_master&week_key=eq.${key}&breeder_id=eq.${encodeURIComponent(breederId)}&limit=1`);
  const wins = Array.isArray(mine) && mine[0] ? Math.max(0, Math.floor(Number(mine[0].week_wins_master) || 0)) : 0;
  if (!(wins > 0)) return {
    wins: 0,
    place: null
  };
  const better = await get(`select=breeder_id&week_key=eq.${key}&week_wins_master=gt.${wins}&limit=${CARD_WEEKLY_REWARD_RANKS}`);
  const n = Array.isArray(better) ? better.length : CARD_WEEKLY_REWARD_RANKS;
  return {
    wins,
    place: n < CARD_WEEKLY_REWARD_RANKS ? n + 1 : null
  };
};
const cardWeeklyRewardOf = ({
  place,
  wins
}) => {
  const byPlace = cardWeeklyRewardForPlace(place) || {
    point: 0
  };
  return {
    point: byPlace.point,
    place: place || null,
    wins
  };
};
const cardRankPlaces = (entries, valueOf) => {
  let place = 0;
  let prev = null;
  return entries.map((e, i) => {
    const v = valueOf(e);
    if (prev === null || v !== prev) {
      place = i + 1;
      prev = v;
    }
    return place;
  });
};
const CARD_RANK_COUNT_LIMIT = 1000;
const sbCardRankAbove = async (q, value, selfId, now = Date.now()) => {
  const column = cardRankColumn(q);
  const week = q.kind === 'wins' && q.period === 'week' ? `&week_key=eq.${cardWeekKeyJst(now)}` : '';
  const keys = new Set();
  let capped = false;
  let any = false;
  for (const [table, off] of [[CARD_RANK_TABLE_V2, _cardRanksV2Unavailable], [CARD_RANK_TABLE, _cardRanksUnavailable]]) {
    if (off) continue;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=breeder_id,user_name&${column}=gt.${Math.max(0, Math.floor(value))}${week}&limit=${CARD_RANK_COUNT_LIMIT}`, {
        headers: SB_HEADERS,
        cache: 'no-store',
        signal: controller.signal
      });
      const body = await res.text();
      if (!res.ok) {
        if (_isMissingTableError(res.status, body)) continue;
        throw new Error(`${table} ${res.status}`);
      }
      const rows = JSON.parse(body || '[]');
      if (!Array.isArray(rows)) continue;
      any = true;
      if (rows.length >= CARD_RANK_COUNT_LIMIT) capped = true;
      rows.forEach(r => {
        const id = r && typeof r.breeder_id === 'string' && r.breeder_id ? r.breeder_id : '';
        if (id && id === selfId) return;
        keys.add(id || `name:${r && r.user_name}`);
      });
    } finally {
      clearTimeout(timer);
    }
  }
  return any ? {
    above: keys.size,
    capped
  } : null;
};
const cardRankPending = async (db, {
  record,
  collection,
  profile
}) => {
  if (cardRanksUnavailable() || !profile) return false;
  const breederId = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
  const dex = cardDexCounts(db, collection);
  const row = cardRankRow(record, {
    dexCount: dex.count,
    dexTotal: dex.total,
    userName: profile.name,
    icon: profile.icon,
    profileFrame: profile.frame,
    breederId,
    now: Date.now()
  });
  return (await storeGet(CARD_SAVE_KEYS.rankSync, null)) !== JSON.stringify(row);
};
const cardStatsGet = async path => {
  if (typeof SUPABASE_URL === 'undefined') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    if (!res.ok) return null;
    const rows = JSON.parse((await res.text()) || '[]');
    return Array.isArray(rows) ? rows : null;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const CARD_STATS_ID_RE = /^[A-Za-z0-9_-]{1,100}$/;
const sbFetchCardPvpRatingOf = async breederId => {
  if (!CARD_STATS_ID_RE.test(String(breederId || ''))) return null;
  const rows = await cardStatsGet(`card_battle_pvp_ratings?select=rating,wins,loses&breeder_id=eq.${breederId}&limit=1`);
  const r = rows && rows[0];
  if (!r) return null;
  const n = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0;
  return {
    rating: Number.isFinite(Number(r.rating)) ? Math.floor(Number(r.rating)) : null,
    win: n(r.wins),
    lose: n(r.loses)
  };
};
const cardStatsDexTotal = () => {
  try {
    return cardDexCounts(CARD_BATTLE_DATA, {}).total;
  } catch (_) {
    return 0;
  }
};
const cardStatsOfSelf = async () => {
  const db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null;
  if (!db) return null;
  const record = cardNormalizeRecord(await storeGet(CARD_SAVE_KEYS.record, null));
  const rawCol = await storeGet(CARD_SAVE_KEYS.collection, null);
  const dex = cardDexCounts(db, cardIsPlainObject(rawCol) ? rawCol : {});
  const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
  const rating = await sbFetchCardPvpRatingOf(id).catch(() => null);
  return {
    wins: record.rank.total,
    bestStreak: record.rank.streak.best,
    dex,
    pvp: {
      win: record.pvp.win,
      lose: record.pvp.lose,
      rating: rating ? rating.rating : null
    },
    played: record.cpu.win + record.cpu.lose + record.cpu.surrender + record.pvp.win + record.pvp.lose
  };
};
const cardStatsOfFriend = async breederId => {
  if (!CARD_STATS_ID_RE.test(String(breederId || ''))) return null;
  const v2 = _cardRanksV2Unavailable ? null : await cardStatsGet(`${CARD_RANK_TABLE_V2}?select=${CARD_RANK_SELECT}&breeder_id=eq.${breederId}&limit=1`);
  const rows = v2 && v2.length ? v2 : await cardStatsGet(`${CARD_RANK_TABLE}?select=${CARD_RANK_SELECT}&breeder_id=eq.${breederId}&order=updated_at.desc&limit=1`);
  const e = rows && rows[0] ? cardRankEntryFromRow(rows[0]) : null;
  const pvp = await sbFetchCardPvpRatingOf(breederId);
  if (!e && !pvp) return null;
  const wins = e ? e.wins : Object.fromEntries(CARD_LEVEL_ORDER.map(lv => [lv, 0]));
  return {
    wins,
    bestStreak: e ? e.bestStreak : 0,
    dex: e ? {
      count: e.dexCount,
      total: cardStatsDexTotal() || e.dexTotal
    } : null,
    pvp: pvp ? {
      win: pvp.win,
      lose: pvp.lose,
      rating: pvp.rating
    } : {
      win: 0,
      lose: 0,
      rating: null
    },
    played: CARD_LEVEL_ORDER.reduce((a, lv) => a + wins[lv], 0) + (pvp ? pvp.win + pvp.lose : 0) + (e && e.dexCount > 0 ? 1 : 0)
  };
};
const CardBattleStatsPanel = ({
  stats,
  who = 'self'
}) => {
  if (!stats || !stats.played) return null;
  const cell = 'rounded-lg bg-black/30 px-0.5 py-1';
  const val = n => `text-[13px] font-black tabular-nums ${n > 0 ? 'text-white' : 'text-slate-500'}`;
  return React.createElement("section", {
    "data-card-stats": who,
    className: `${SCREEN_PANEL_FLAT_CLASS} mb-3`
  }, React.createElement("b", {
    className: "block text-[12px] font-black text-amber-100"
  }, "MFバトルカードの戦績"), React.createElement("small", {
    className: "mb-2 block text-[9px] font-bold text-slate-400"
  }, "フリー対戦の、強さごとの勝ち数"), React.createElement("div", {
    className: "grid grid-cols-5 gap-1 text-center"
  }, CARD_LEVEL_ORDER.map(lv => React.createElement("div", {
    key: lv,
    "data-card-stats-level": lv,
    className: cell
  }, React.createElement("span", {
    className: "block whitespace-nowrap text-[9px] font-black tracking-tighter text-slate-300"
  }, CARD_LEVEL_LABEL[lv]), React.createElement("b", {
    className: `block ${val(stats.wins[lv] || 0)}`
  }, stats.wins[lv] || 0)))), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1 text-center"
  }, React.createElement("div", {
    "data-card-stats-streak": true,
    className: cell
  }, React.createElement("span", {
    className: "block whitespace-nowrap text-[9px] font-black text-orange-200"
  }, "1番長い連勝"), React.createElement("b", {
    className: `block ${val(stats.bestStreak)}`
  }, stats.bestStreak)), React.createElement("div", {
    "data-card-stats-pvp": true,
    className: cell
  }, React.createElement("span", {
    className: "block whitespace-nowrap text-[9px] font-black text-sky-200"
  }, "マルチ対戦"), React.createElement("b", {
    className: `block ${val(stats.pvp.win + stats.pvp.lose)}`
  }, stats.pvp.win, "勝", stats.pvp.lose, "敗"), Number.isFinite(stats.pvp.rating) && React.createElement("span", {
    className: "block text-[9px] font-bold text-sky-100"
  }, "強さ ", stats.pvp.rating)), React.createElement("div", {
    "data-card-stats-dex": true,
    className: cell
  }, React.createElement("span", {
    className: "block whitespace-nowrap text-[9px] font-black text-emerald-200"
  }, "カード図鑑"), stats.dex ? React.createElement("b", {
    className: `block ${val(stats.dex.count)}`
  }, stats.dex.count, React.createElement("span", {
    className: "text-[9px] font-bold text-slate-400"
  }, "/", stats.dex.total)) : React.createElement("b", {
    className: "block text-[13px] font-black text-slate-500"
  }, "-"))));
};
const CardBattleStatsSelf = () => {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let alive = true;
    cardStatsOfSelf().then(x => {
      if (alive) setStats(x);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return React.createElement(CardBattleStatsPanel, {
    stats: stats,
    who: "self"
  });
};
const CardBattleStatsFriend = ({
  breederId
}) => {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let alive = true;
    setStats(null);
    cardStatsOfFriend(breederId).then(x => {
      if (alive) setStats(x);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [breederId]);
  return React.createElement(CardBattleStatsPanel, {
    stats: stats,
    who: "friend"
  });
};
const CARD_RANK_KINDS = Object.freeze([{
  id: 'wins',
  label: '勝ち数'
}, {
  id: 'streak',
  label: '連勝'
}, {
  id: 'dex',
  label: '図鑑'
}, {
  id: 'multi',
  label: 'マルチ'
}, {
  id: 'rank',
  label: 'ランク'
}]);
const cardRankOwnTab = kind => kind === 'multi' || kind === 'rank';
const CardRewardBand = ({
  tag,
  title,
  lines,
  onClaim,
  busy
}) => React.createElement("div", {
  "data-card-reward-band": tag,
  className: "mhms-glass mhms-in flex w-full min-w-0 items-center gap-2 rounded-xl border border-amber-300/70 px-2.5 py-2",
  style: {
    background: 'linear-gradient(135deg,#3b2a05dd,#1e1b4bdd)'
  }
}, React.createElement("span", {
  "aria-hidden": "true",
  className: "shrink-0 text-2xl leading-none"
}, "🏆"), React.createElement("div", {
  className: "min-w-0 flex-1"
}, React.createElement("b", {
  className: "block text-[12px] font-black text-amber-200"
}, title), lines.map((t, i) => React.createElement("span", {
  key: i,
  className: "block text-[11px] font-bold leading-snug text-slate-100",
  style: JA_WRAP_STYLE
}, jaWrap(t)))), React.createElement("button", {
  type: "button",
  "data-card-reward-claim": tag,
  disabled: busy,
  onClick: onClaim,
  className: "mh-button min-h-[40px] shrink-0 rounded-xl bg-amber-400 px-3 text-[12px] font-black text-stone-900 active:scale-95 disabled:opacity-50"
}, "受け取る"));
const CardRankingBoard = ({
  onBack,
  renderBreederIcon = null,
  selfName = '',
  record = null,
  dex = null,
  sendOn = false,
  syncArgs = null
}) => {
  const [kind, setKind] = useState('wins');
  const [period, setPeriod] = useState('week');
  const [level, setLevel] = useState('normal');
  const [state, setState] = useState({
    status: 'loading',
    entries: []
  });
  const [selfId, setSelfId] = useState('');
  const [retry, setRetry] = useState(0);
  const [sendState, setSendState] = useState('idle');
  const [above, setAbove] = useState(null);
  const q = {
    kind,
    period,
    level
  };
  const resend = async (force = false) => {
    if (!sendOn || !syncArgs || !syncArgs.db) return;
    try {
      if (!force && !(await cardRankPending(syncArgs.db, syncArgs))) return;
      setSendState('sending');
      const ok = await cardRankSync(syncArgs.db, syncArgs);
      setSendState(ok ? 'idle' : 'failed');
      if (ok) {
        cardRankCache.clear();
        setRetry(n => n + 1);
      }
    } catch (_) {
      setSendState('failed');
    }
  };
  useEffect(() => {
    void resend();
  }, []);
  const refresh = () => {
    Audio_.fgSe.tap();
    cardRankCache.clear();
    setAbove(null);
    setRetry(n => n + 1);
  };
  const cacheKey = kind === 'wins' ? `wins:${period}:${level}` : kind;
  useEffect(() => {
    let alive = true;
    if (typeof ensureBreederId === 'function') ensureBreederId().then(id => {
      if (alive && typeof id === 'string') setSelfId(id);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (cardRankOwnTab(kind)) return undefined;
    let alive = true;
    const hit = cardRankCache.get(cacheKey);
    setState(hit ? {
      status: 'ready',
      entries: hit.entries
    } : {
      status: 'loading',
      entries: []
    });
    if (hit && Date.now() - hit.at < CARD_RANK_CACHE_MS) return () => {
      alive = false;
    };
    sbFetchCardRanks(q).then(entries => {
      if (!alive) return;
      if (entries == null) {
        setState({
          status: 'missing',
          entries: []
        });
        return;
      }
      cardRankCache.set(cacheKey, {
        at: Date.now(),
        entries
      });
      setState({
        status: 'ready',
        entries
      });
    }).catch(() => {
      if (alive && !hit) setState({
        status: 'error',
        entries: []
      });
    });
    return () => {
      alive = false;
    };
  }, [cacheKey, retry]);
  const rec = cardNormalizeRecord(record);
  const weekNow = cardWeekKeyJst(Date.now());
  const mineValue = kind === 'streak' ? rec.rank.streak.best : kind === 'dex' ? dex ? dex.count : 0 : (period === 'week' ? rec.rank.week.key === weekNow ? rec.rank.week.wins : {} : rec.rank.total)[level] || 0;
  const unit = kind === 'dex' ? '種類' : kind === 'streak' ? '連勝' : '勝';
  const shown = state.entries.slice(0, CARD_RANK_SHOW_LIMIT);
  const places = cardRankPlaces(state.entries, e => cardRankValue(e, q));
  const isMine = e => selfId && e.breederId === selfId || !e.breederId && !!selfName && e.userName === selfName;
  const othersAbove = state.entries.filter(e => !isMine(e) && cardRankValue(e, q) > mineValue).length;
  const listFull = state.entries.length >= CARD_RANK_FETCH_LIMIT && state.entries.filter(e => !isMine(e)).every(e => cardRankValue(e, q) > mineValue);
  const aboveKey = `${cacheKey}:${mineValue}:${retry}`;
  useEffect(() => {
    if (cardRankOwnTab(kind) || state.status !== 'ready' || !listFull || mineValue <= 0) return undefined;
    let alive = true;
    sbCardRankAbove(q, mineValue, selfId).then(r => {
      if (alive && r) setAbove({
        key: aboveKey,
        ...r
      });
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [aboveKey, state.status, listFull]);
  const myPlace = mineValue <= 0 || state.status !== 'ready' ? null : !listFull ? {
    place: othersAbove + 1,
    capped: false
  } : above && above.key === aboveKey ? {
    place: above.above + 1,
    capped: above.capped
  } : null;
  const chip = on => `min-h-[36px] shrink-0 rounded-full border px-3 text-[11px] font-black ${on ? 'border-amber-300 bg-amber-500/25 text-amber-100' : 'border-white/10 bg-slate-900 text-slate-400'}`;
  const medal = place => place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : String(place);
  const levelLabel = lv => CARD_LEVEL_LABEL[lv] || lv.toUpperCase();
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-ranking": kind,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ランキング",
    accent: "text-amber-200",
    onBack: onBack,
    note: "MFバトルカード",
    right: React.createElement("button", {
      type: "button",
      "data-card-ranking-refresh": true,
      "aria-label": "更新",
      onClick: refresh,
      className: "min-h-[44px] shrink-0 rounded-xl border border-amber-300/40 px-3 text-[12px] font-black text-amber-200 active:scale-95"
    }, "更新")
  }), sendState === 'failed' && React.createElement("div", {
    "data-card-ranking-pending": true,
    className: "mb-1.5 flex shrink-0 items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-500/10 px-2 py-1.5"
  }, React.createElement("span", {
    className: "min-w-0 flex-1 text-[11px] font-bold text-amber-100",
    style: JA_LABEL_STYLE
  }, jaWrap('あなたの記録を、まだランキングへ送れていません')), React.createElement("button", {
    type: "button",
    "data-card-ranking-pending-send": true,
    onClick: () => {
      Audio_.fgSe.tap();
      void resend(true);
    },
    className: "min-h-[36px] shrink-0 rounded-lg bg-amber-400 px-3 text-[12px] font-black text-slate-950 active:scale-95"
  }, "送る")), React.createElement("div", {
    className: "mb-2 grid shrink-0 grid-cols-5 gap-1"
  }, CARD_RANK_KINDS.map(k => React.createElement("button", {
    key: k.id,
    type: "button",
    "data-card-ranking-tab": k.id,
    "aria-pressed": kind === k.id,
    onClick: () => {
      Audio_.fgSe.tap();
      setKind(k.id);
    },
    className: `min-h-[44px] whitespace-nowrap rounded-xl border text-[13px] font-black active:scale-95 max-[359px]:text-[11px] ${kind === k.id ? 'border-transparent' : 'border-white/10 bg-slate-900/80 text-slate-300'}`,
    style: kind === k.id ? {
      background: SCREEN_TAB_ACTIVE_FALLBACK,
      color: 'var(--mh-on-gold, #211a0c)'
    } : undefined
  }, k.label))), kind === 'wins' && React.createElement("div", {
    className: "mb-1.5 shrink-0 space-y-1.5"
  }, React.createElement("div", {
    className: "flex gap-1.5"
  }, [['week', '今週'], ['total', '通算']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-card-ranking-period": id,
    onClick: () => setPeriod(id),
    className: chip(period === id)
  }, label)), React.createElement("small", {
    className: "ml-auto self-center text-[10px] font-bold text-slate-400"
  }, period === 'week' ? '月曜 4:00 から' : 'フリー対戦で勝った数')), React.createElement("div", {
    className: "grid grid-cols-5 gap-1"
  }, CARD_LEVEL_ORDER.map(lv => React.createElement("button", {
    key: lv,
    type: "button",
    "data-card-ranking-level": lv,
    onClick: () => setLevel(lv),
    className: `${chip(level === lv)} min-w-0 !px-0.5 max-[359px]:text-[10px]`
  }, levelLabel(lv))))), !cardRankOwnTab(kind) && React.createElement("div", {
    "data-card-ranking-mine": true,
    className: `${SCREEN_PANEL_FLAT_CLASS} mb-1.5 flex shrink-0 items-center gap-2 text-[12px] font-bold`
  }, React.createElement("span", {
    className: "text-slate-300"
  }, "あなたの記録"), myPlace && React.createElement("b", {
    "data-card-ranking-mine-place": true,
    className: "rounded-full bg-amber-400/20 px-2 py-0.5 text-[12px] font-black text-amber-100"
  }, myPlace.place.toLocaleString(), "位", myPlace.capped ? '以下' : ''), React.createElement("b", {
    className: "ml-auto text-base font-black text-amber-200"
  }, mineValue.toLocaleString(), React.createElement("small", {
    className: "ml-0.5 text-[10px] text-slate-400"
  }, unit))), !cardRankOwnTab(kind) && !sendOn && React.createElement("p", {
    "data-card-ranking-preview": true,
    className: "mb-1.5 shrink-0 text-[10px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('いまは見本です。ランキングへ送るのは、公開してからのふつうの対戦の記録だけです')), React.createElement("div", {
    "data-card-ranking-list": true,
    className: `${SCREEN_LIST_CLASS} space-y-1.5 overflow-x-hidden pb-3`
  }, kind === 'multi' && !cardPvpOpen() && React.createElement("div", {
    "data-card-ranking-multi": true,
    className: "mt-6 rounded-2xl border border-white/10 bg-slate-900/80 p-5 text-center"
  }, React.createElement("b", {
    className: "block text-[15px] font-black text-white"
  }, "マルチ対戦の強さ"), !cardPvpOpen() && React.createElement("span", {
    className: "mt-1 inline-block rounded border border-slate-500 px-2 py-0.5 text-[11px] font-black text-slate-300"
  }, "準備中"), !cardPvpOpen() && React.createElement("p", {
    className: "mt-2 text-[12px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('マルチ対戦ができるようになったら、ここに順位が出ます'))), kind === 'rank' && typeof PlayerRankBoard === 'function' && React.createElement("div", {
    "data-card-ranking-rank": true,
    className: "[&>[data-player-rank-board]]:px-0"
  }, React.createElement(PlayerRankBoard, {
    kind: "card",
    fetchTop: () => sbFetchPlayerRanks('card'),
    fetchMine: async () => selfId ? sbFetchPlayerRankMine('card', selfId) : null,
    renderIcon: renderBreederIcon,
    selfBreederId: selfId,
    reloadKey: `${retry}:${selfId}`
  })), kind === 'multi' && cardPvpOpen() && React.createElement("div", {
    "data-card-ranking-multi": true
  }, React.createElement(CardPvpRankingList, {
    renderBreederIcon: renderBreederIcon,
    selfId: selfId,
    reloadKey: retry
  })), !cardRankOwnTab(kind) && state.status === 'loading' && React.createElement("p", {
    className: "py-8 text-center text-sm font-bold text-slate-400"
  }, "読み込み中…"), !cardRankOwnTab(kind) && state.status === 'missing' && React.createElement("p", {
    "data-card-ranking-missing": true,
    className: "py-8 text-center text-sm font-bold text-amber-200"
  }, "ランキングは準備中です"), !cardRankOwnTab(kind) && state.status === 'error' && React.createElement("div", {
    className: "py-8 text-center"
  }, React.createElement("p", {
    className: "text-sm font-bold text-amber-200"
  }, "ランキングを読み込めませんでした"), React.createElement("button", {
    type: "button",
    onClick: () => {
      cardRankCache.delete(cacheKey);
      setRetry(n => n + 1);
    },
    className: "mt-2 min-h-[44px] rounded-xl bg-slate-800 px-4 text-sm font-black"
  }, "もう1度読み込む")), !cardRankOwnTab(kind) && state.status === 'ready' && shown.length === 0 && React.createElement("div", {
    "data-card-ranking-empty": true,
    className: "py-10 text-center"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-slate-200"
  }, "まだ記録がありません"), React.createElement("span", {
    className: "mt-1 block text-[11px] font-bold text-slate-400"
  }, kind === 'dex' ? 'カードを集めると名前が出ます' : 'フリー対戦で勝つと名前が出ます')), !cardRankOwnTab(kind) && state.status === 'ready' && shown.map((e, i) => {
    const mine = isMine(e);
    const v = cardRankValue(e, q);
    return React.createElement("article", {
      key: e.breederId || e.userName,
      "data-card-ranking-row": i + 1,
      "data-card-ranking-place": places[i],
      "data-mine": mine ? '1' : undefined,
      className: `grid grid-cols-[28px_32px_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2 ${mine ? 'border-amber-300/70 bg-amber-500/10' : places[i] === 1 ? 'border-amber-500/50 bg-amber-500/10' : 'border-white/10 bg-slate-900/80'}`
    }, React.createElement("b", {
      className: "text-center text-sm font-black text-slate-200"
    }, medal(places[i])), renderBreederIcon ? renderBreederIcon({
      userName: e.userName,
      icon: e.icon,
      profileFrame: e.profileFrame,
      breederId: e.breederId
    }) : React.createElement("span", {
      "aria-hidden": "true",
      className: "text-lg"
    }, "👤"), React.createElement("span", {
      className: "min-w-0 leading-tight"
    }, React.createElement("b", {
      className: "block truncate text-[13px] font-black text-white"
    }, e.userName, mine ? '(あなた)' : ''), kind === 'dex' && e.dexTotal > 0 && React.createElement("small", {
      className: "block text-[10px] font-bold text-slate-400"
    }, e.dexTotal, "種類のうち")), React.createElement("b", {
      className: "text-right text-base font-black leading-tight text-amber-200"
    }, v.toLocaleString(), React.createElement("small", {
      className: "ml-0.5 text-[10px] font-bold text-slate-400"
    }, unit)));
  })));
};
const CARD_RECORD_DETAIL_KEY = 'mh_card_record_detail_v1';
const CARD_RECORD_DETAIL_DECKS_MAX = 20;
const cardRecN = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
const cardRecCounts = (v, max = 600) => {
  if (!cardIsPlainObject(v)) return {};
  return Object.fromEntries(Object.entries(v).filter(([k, n]) => k && k.length <= 40 && cardRecN(n) > 0).slice(0, max).map(([k, n]) => [k, cardRecN(n)]));
};
const cardRecFoe = v => {
  const f = cardIsPlainObject(v) ? v : {};
  return {
    win: cardRecN(f.win),
    lose: cardRecN(f.lose),
    surrender: cardRecN(f.surrender),
    now: cardRecN(f.now),
    best: cardRecN(f.best),
    fastest: cardRecN(f.fastest),
    levels: cardNormalizeLevelCounts(f.levels)
  };
};
const cardNormalizeRecordDetail = v => {
  const r = cardIsPlainObject(v) ? v : {};
  const foes = cardIsPlainObject(r.foes) ? r.foes : {};
  const wins = cardIsPlainObject(r.wins) ? r.wins : {};
  const day = cardIsPlainObject(r.day) ? r.day : {};
  const decks = cardIsPlainObject(r.decks) ? r.decks : {};
  return {
    v: 1,
    seeded: r.seeded === true,
    foes: Object.fromEntries(Object.entries(foes).filter(([who]) => who && who.length <= 32).slice(0, 64).map(([who, f]) => [who, cardRecFoe(f)])),
    wins: {
      n: cardRecN(wins.n),
      turns: cardRecN(wins.turns),
      fastest: cardRecN(wins.fastest)
    },
    day: {
      key: typeof day.key === 'string' ? day.key.slice(0, 10) : '',
      win: cardRecN(day.win)
    },
    decks: Object.fromEntries(Object.entries(decks).filter(([id, d]) => id && id.length <= 40 && cardIsPlainObject(d) && cardRecN(d.n) > 0).slice(0, CARD_RECORD_DETAIL_DECKS_MAX).map(([id, d]) => [id, {
      name: typeof d.name === 'string' ? d.name.slice(0, 40) : '',
      n: cardRecN(d.n)
    }])),
    mons: cardRecCounts(r.mons),
    moves: cardRecCounts(r.moves),
    quick: cardRecN(r.quick),
    pvpBest: cardRecN(r.pvpBest)
  };
};
const cardRecordDetailSeed = (d, record) => {
  if (d.seeded) return d;
  const foes = {
    ...d.foes
  };
  const recent = (record && Array.isArray(record.recent) ? record.recent : []).filter(x => x && typeof x.who === 'string' && x.who && x.who.length <= 32).slice().reverse();
  recent.forEach(x => {
    const f = foes[x.who] ? {
      ...foes[x.who],
      levels: {
        ...foes[x.who].levels
      }
    } : cardRecFoe(null);
    if (x.outcome === 'win') {
      f.win += 1;
      f.now += 1;
      f.best = Math.max(f.best, f.now);
      if (x.level in f.levels) f.levels[x.level] += 1;
    } else if (x.outcome === 'surrender') {
      f.surrender += 1;
      f.now = 0;
    } else if (x.outcome === 'lose') {
      f.lose += 1;
      f.now = 0;
    }
    foes[x.who] = f;
  });
  return {
    ...d,
    foes,
    seeded: true
  };
};
const cardRecordDetailAfter = (d0, {
  who,
  level,
  outcome,
  turns = 0,
  deck = null,
  mons = [],
  moves = {},
  today = ''
}) => {
  const d = {
    ...d0,
    foes: {
      ...d0.foes
    }
  };
  if (typeof who === 'string' && who && who.length <= 32) {
    const f = d.foes[who] ? {
      ...d.foes[who],
      levels: {
        ...d.foes[who].levels
      }
    } : cardRecFoe(null);
    const t = cardRecN(turns);
    if (outcome === 'win') {
      f.win += 1;
      f.now += 1;
      f.best = Math.max(f.best, f.now);
      if (level in f.levels) f.levels[level] += 1;
      if (t > 0) f.fastest = f.fastest ? Math.min(f.fastest, t) : t;
      d.wins = {
        n: d.wins.n + 1,
        turns: d.wins.turns + t,
        fastest: t > 0 ? d.wins.fastest ? Math.min(d.wins.fastest, t) : t : d.wins.fastest
      };
      const dayKey = cardDayCarry(d.day.key, today);
      d.day = {
        key: dayKey,
        win: (d.day.key === dayKey ? d.day.win : 0) + 1
      };
    } else if (outcome === 'surrender') {
      f.surrender += 1;
      f.now = 0;
    } else {
      f.lose += 1;
      f.now = 0;
    }
    d.foes[who] = f;
  }
  if (deck && typeof deck.id === 'string' && deck.id) {
    const cur = {
      name: typeof deck.name === 'string' ? deck.name.slice(0, 40) : '',
      n: (d.decks[deck.id] && d.decks[deck.id].n || 0) + 1
    };
    const others = Object.entries(d.decks).filter(([id]) => id !== deck.id).sort((a, b) => b[1].n - a[1].n).slice(0, CARD_RECORD_DETAIL_DECKS_MAX - 1);
    d.decks = Object.fromEntries([[deck.id, cur], ...others]);
  }
  const monCount = {
    ...d.mons
  };
  (Array.isArray(mons) ? mons : []).forEach(no => {
    if (typeof no === 'string' && no && no.length <= 40) monCount[no] = (monCount[no] || 0) + 1;
  });
  d.mons = monCount;
  const mv = {
    ...d.moves
  };
  Object.entries(cardIsPlainObject(moves) ? moves : {}).forEach(([no, n]) => {
    if (cardRecN(n) > 0) mv[no] = (mv[no] || 0) + cardRecN(n);
  });
  d.moves = mv;
  return d;
};
const CARD_RECORD_MOVE_KINDS = new Set(['pow', 'int', 'spe']);
const cardRecordMovesOf = (db, rec) => {
  const out = {};
  if (!rec || typeof cardReplayBuild !== 'function') return out;
  let built;
  try {
    built = cardReplayBuild(db, rec);
  } catch (_) {
    return out;
  }
  const states = built.states || [];
  for (let i = 1; i < states.length; i++) {
    const prev = states[i - 1].log || [];
    const next = states[i].log || [];
    const last = prev.length ? JSON.stringify(prev[prev.length - 1]) : null;
    let from = 0;
    if (last !== null) {
      for (let k = next.length - 1; k >= 0; k--) {
        if (JSON.stringify(next[k]) === last) {
          from = k + 1;
          break;
        }
      }
    }
    next.slice(from).forEach(e => {
      if (!e || e.kind !== 'use' || e.p !== 0 || !Array.isArray(e.cards)) return;
      e.cards.forEach(no => {
        const c = cardOf(db, no);
        if (c && CARD_RECORD_MOVE_KINDS.has(c.kind)) out[no] = (out[no] || 0) + 1;
      });
    });
  }
  return out;
};
const cardRecordDetailEntry = async (record, fn) => {
  let raw = null;
  try {
    raw = await storeGet(CARD_RECORD_DETAIL_KEY, null);
  } catch (_) {
    raw = null;
  }
  return {
    key: CARD_RECORD_DETAIL_KEY,
    before: raw,
    next: fn(cardRecordDetailSeed(cardNormalizeRecordDetail(raw), record))
  };
};
const CARD_RECORD_TABS = Object.freeze([{
  id: 'all',
  label: '全体'
}, {
  id: 'foe',
  label: '助手ごと'
}, {
  id: 'multi',
  label: 'マルチ'
}]);
const cardRecordTop = (counts, n) => Object.entries(counts || {}).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
const CardRecordScreen = ({
  db = CARD_BATTLE_DATA,
  save,
  foes = [],
  levelLabel = {},
  onBack,
  onOpenReplays = null,
  onOpenPvpHistory = null
}) => {
  const [tab, setTab] = useState('all');
  const [detail, setDetail] = useState(null);
  const [openFoe, setOpenFoe] = useState(null);
  const [multi, setMulti] = useState(null);
  const rec = save.record;
  useEffect(() => {
    let alive = true;
    storeGet(CARD_RECORD_DETAIL_KEY, null).then(raw => {
      if (alive) setDetail(cardRecordDetailSeed(cardNormalizeRecordDetail(raw), rec));
    }).catch(() => {
      if (alive) setDetail(cardRecordDetailSeed(cardNormalizeRecordDetail(null), rec));
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (tab !== 'multi' || multi) return undefined;
    let alive = true;
    (async () => {
      const history = typeof cardPvpHistoryLoad === 'function' ? await cardPvpHistoryLoad() : [];
      let rating = null;
      let place = null;
      try {
        const bid = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
        const e = bid && typeof sbFetchCardPvpOwnRating === 'function' ? await sbFetchCardPvpOwnRating(bid) : null;
        if (e) {
          rating = e.rating;
          const above = typeof sbCountCardPvpAbove === 'function' ? await sbCountCardPvpAbove(e.rating) : null;
          if (above) place = {
            n: above.above + 1,
            capped: above.capped
          };
        }
      } catch (_) {}
      if (!alive) return;
      setMulti({
        history,
        rating,
        place
      });
      const best = Math.max(0, ...history.map(h => h.rating ? h.rating.after : 0), Number.isFinite(rating) ? rating : 0);
      try {
        const raw = await storeGet(CARD_RECORD_DETAIL_KEY, null);
        const d = cardNormalizeRecordDetail(raw);
        if (best > d.pvpBest) {
          const next = {
            ...d,
            pvpBest: best
          };
          if ((await saveStoredValuesOrRollback([{
            key: CARD_RECORD_DETAIL_KEY,
            before: raw,
            next
          }], storeGet, storeSet)) && alive) setDetail(cur => cur ? {
            ...cur,
            pvpBest: best
          } : cur);
        }
      } catch (_) {}
    })();
    return () => {
      alive = false;
    };
  }, [tab]);
  const d = detail || cardRecordDetailSeed(cardNormalizeRecordDetail(null), rec);
  const r = rec.rank;
  const weekNow = cardWeekKeyJst(Date.now());
  const today = cardTodayJst();
  const dex = cardDexCounts(db, save.collection);
  const small = 'mt-1 text-[11px] font-bold leading-snug text-slate-400';
  const head = 'text-[11px] font-bold text-slate-400';
  const cell = (label, v, u, key) => React.createElement("div", {
    key: key || label,
    className: "min-w-0 rounded-xl bg-black/30 px-1 py-1.5"
  }, React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap(label)), React.createElement("b", {
    className: "text-[20px] font-black text-amber-200 tabular-nums"
  }, v), React.createElement("small", {
    className: "text-[11px] font-bold text-slate-400"
  }, u));
  const row = (label, value, key) => React.createElement("div", {
    key: key || label,
    className: "flex items-start justify-between gap-2 border-t border-white/10 py-1.5 text-[13px] font-bold first:border-t-0"
  }, React.createElement("span", {
    className: "shrink-0 text-slate-300"
  }, label), React.createElement("span", {
    className: "min-w-0 text-right text-slate-100",
    style: JA_WRAP_STYLE
  }, value));
  const nameOf = no => (cardOf(db, no) || cardMonsterOf(db, no) || {}).name || no;
  const deckTop = Object.entries(d.decks).sort((a, b) => b[1].n - a[1].n)[0] || null;
  const monTop = cardRecordTop(d.mons, 2);
  const moveTop = cardRecordTop(d.moves, 3);
  const winAvg = d.wins.n ? Math.round(d.wins.turns / d.wins.n * 10) / 10 : null;
  const foeList = foes.filter(a => a && a.id);
  const pvpGames = rec.pvp.win + rec.pvp.lose;
  const hist = multi ? multi.history : [];
  const chart = typeof cardPvpRatingChart === 'function' ? cardPvpRatingChart(hist, typeof CARD_PVP_RERATE_AT === 'number' ? CARD_PVP_RERATE_AT : 0) : hist.filter(h => h.rating).slice(0, 20).reverse();
  const chartMin = chart.length ? Math.min(...chart.map(h => Math.min(h.rating.before, h.rating.after))) : 0;
  const chartMax = chart.length ? Math.max(...chart.map(h => Math.max(h.rating.before, h.rating.after))) : 0;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-record-view": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "記録",
    accent: "text-amber-200",
    onBack: onBack,
    note: "MFバトルカード"
  }), React.createElement("div", {
    role: "tablist",
    "aria-label": "記録の種類",
    className: "grid shrink-0 grid-cols-3 gap-2 pb-2"
  }, CARD_RECORD_TABS.map(t => React.createElement("button", {
    key: t.id,
    type: "button",
    role: "tab",
    "aria-selected": tab === t.id,
    "data-card-record-tab": t.id,
    onClick: () => {
      Audio_.fgSe.tap();
      setTab(t.id);
    },
    className: `mh-tab min-h-[44px] rounded-xl px-1 text-[13px] font-black ${tab === t.id ? '' : 'border border-white/10 bg-slate-900 text-slate-400'}`,
    style: tab === t.id ? {
      background: SCREEN_TAB_ACTIVE_FALLBACK,
      color: 'var(--mh-on-gold, #211a0c)'
    } : undefined
  }, t.label))), React.createElement("div", {
    "data-card-record-side": true,
    className: "mb-2 hidden shrink-0 space-y-2 landscape:block"
  }, onOpenReplays && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-replays-open-side": true,
    onClick: () => {
      Audio_.fgSe.tap();
      onOpenReplays();
    }
  }, "過去の対戦を見る"), React.createElement("div", {
    className: `${SCREEN_PANEL_CLASS} grid grid-cols-2 gap-1.5 text-center`
  }, cell('フリー対戦', `${rec.cpu.win}勝 ${rec.cpu.lose + rec.cpu.surrender}敗`, '', 'side-cpu'), cell('マルチ対戦', `${rec.pvp.win}勝 ${rec.pvp.lose}敗`, '', 'side-pvp'), cell('いまの連勝', r.streak.now, '連勝', 'side-now'), cell('最高の連勝', r.streak.best, '連勝', 'side-best'))), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
  }, tab === 'all' && React.createElement(React.Fragment, null, onOpenReplays && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-replays-open": true,
    className: "landscape:hidden",
    onClick: () => {
      Audio_.fgSe.tap();
      onOpenReplays();
    }
  }, "過去の対戦を見る"), React.createElement("div", {
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "フリー対戦"), React.createElement("div", {
    "data-card-record": true,
    className: "text-[20px] font-black text-white tabular-nums"
  }, rec.cpu.win, "勝 ", rec.cpu.lose + rec.cpu.surrender, "敗", rec.cpu.surrender ? `(うち投了${rec.cpu.surrender})` : ''), React.createElement("table", {
    "data-card-record-levels": true,
    className: "mt-2 w-full text-[13px] font-bold"
  }, React.createElement("thead", null, React.createElement("tr", {
    className: "text-[11px] text-slate-400"
  }, React.createElement("th", {
    className: "py-1 text-left font-bold"
  }, "難易度"), React.createElement("th", {
    className: "py-1 text-right font-bold"
  }, "勝ち"), React.createElement("th", {
    className: "py-1 text-right font-bold"
  }, "負け"))), React.createElement("tbody", null, CARD_LEVEL_ORDER.map(lv => React.createElement("tr", {
    key: lv,
    className: "border-t border-white/10"
  }, React.createElement("td", {
    className: "py-1 text-slate-200"
  }, levelLabel[lv] || lv), React.createElement("td", {
    className: "py-1 text-right text-amber-200"
  }, rec.byLevel.win[lv]), React.createElement("td", {
    className: "py-1 text-right text-slate-300"
  }, rec.byLevel.lose[lv]))))), CARD_LEVEL_ORDER.reduce((a, lv) => a + rec.byLevel.win[lv] + rec.byLevel.lose[lv], 0) !== rec.cpu.win + rec.cpu.lose + rec.cpu.surrender && React.createElement("p", {
    "data-card-record-levels-note": true,
    className: small,
    style: JA_LABEL_STYLE
  }, jaWrap('難易度別の数は、この表ができてからのぶんです'))), React.createElement("div", {
    "data-card-record-wins": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "勝ち方(フリー対戦)"), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1.5 text-center"
  }, cell('平均の勝ち', winAvg === null ? '—' : winAvg, 'ターン'), cell('1番早い勝ち', d.wins.fastest || '—', d.wins.fastest ? 'ターン目' : ''), cell('今日の勝ち', d.day.key === today ? d.day.win : 0, '勝')), React.createElement("p", {
    className: small,
    style: JA_WRAP_STYLE
  }, jaWrap('「ターン」は自分のターンの数です'))), React.createElement("div", {
    "data-card-record-often": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "よく使う(フリー対戦)"), row('デッキ', deckTop ? `${deckTop[1].name || 'デッキ'}(${deckTop[1].n}戦)` : 'まだありません', 'deck'), row('モンスター', monTop.length ? monTop.map(([no, n]) => `${nameOf(no)}(${n}戦)`).join('・') : 'まだありません', 'mon'), row('技', moveTop.length ? moveTop.map(([no, n]) => `${nameOf(no)}(${n}回)`).join('・') : 'まだありません', 'move')), React.createElement("div", {
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "ランキングの記録"), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1.5 text-center"
  }, cell('今週の勝ち', CARD_LEVEL_ORDER.reduce((a, lv) => a + (r.week.key === weekNow ? r.week.wins[lv] : 0), 0), '勝'), cell('いまの連勝', r.streak.now, '連勝'), cell('最高の連勝', r.streak.best, '連勝')), React.createElement("p", {
    className: small,
    style: JA_WRAP_STYLE
  }, jaWrap('ランキングに数えるのは、フリー対戦の勝ちと連勝です'))), React.createElement("div", {
    "data-card-record-other": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "ほか"), row('カード図鑑', `${dex.count} / ${dex.total} 種類`, 'dex'), row('クイック周回(MFバトルカードから)', `${d.quick}周`, 'quick'), React.createElement("p", {
    className: small,
    style: JA_WRAP_STYLE
  }, jaWrap('勝ち方・よく使う・クイック周回は、この記録ができてからのぶんです')))), tab === 'foe' && React.createElement("div", {
    "data-card-record-foes": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "助手ごとの勝ち負け"), foeList.map(a => {
    const f = d.foes[a.id] || cardRecFoe(null);
    const played = f.win + f.lose + f.surrender;
    const open = openFoe === a.id;
    return React.createElement("div", {
      key: a.id,
      "data-card-record-foe": a.id,
      className: "border-t border-white/10 first:border-t-0"
    }, React.createElement("button", {
      type: "button",
      "aria-expanded": open,
      onClick: () => {
        Audio_.fgSe.tap();
        setOpenFoe(open ? null : a.id);
      },
      className: "flex min-h-[48px] w-full items-center gap-2 py-1 text-left"
    }, React.createElement("img", {
      src: assistantFaceImage(a, 'normal'),
      alt: "",
      className: "h-[36px] w-[36px] shrink-0 rounded-lg border-2 bg-black object-cover object-top",
      style: {
        borderColor: a.accent
      }
    }), React.createElement("span", {
      className: "min-w-0 flex-1 truncate text-[13px] font-black text-white"
    }, a.name), React.createElement("span", {
      className: "shrink-0 text-[12px] font-black text-slate-100"
    }, played ? `${f.win}勝 ${f.lose + f.surrender}敗` : 'まだ'), React.createElement("span", {
      "aria-hidden": "true",
      className: "w-3 shrink-0 text-[11px] text-slate-400"
    }, open ? '▼' : '▶')), open && React.createElement("div", {
      "data-card-record-foe-open": a.id,
      className: "mb-2 rounded-xl bg-amber-500/10 px-2 py-1.5"
    }, row('投了', `${f.surrender}`, 'sur'), row('いまの連勝', `${f.now}連勝`, 'now'), row('最高の連勝', `${f.best}連勝`, 'best'), row('1番早い勝ち', f.fastest ? `${f.fastest}ターン目` : '—', 'fast'), React.createElement("div", {
      className: "mt-1 text-[11px] font-bold text-slate-400"
    }, "難易度ごとの勝ち"), React.createElement("div", {
      className: "mt-0.5 grid grid-cols-5 gap-1 text-center text-[10px] font-bold"
    }, CARD_LEVEL_ORDER.map(lv => React.createElement("div", {
      key: lv,
      className: "min-w-0 rounded-md bg-black/30 py-0.5"
    }, React.createElement("span", {
      className: "block truncate text-slate-400"
    }, levelLabel[lv] || lv), React.createElement("b", {
      className: "text-[12px] text-amber-200"
    }, f.levels[lv]))))));
  }), React.createElement("p", {
    className: small,
    style: JA_WRAP_STYLE
  }, jaWrap('助手ごとの数は、この記録ができてからのぶんです(それより前は、最近の30戦から分かる分だけ入っています)'))), tab === 'multi' && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-card-record-multi": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "マルチ対戦"), React.createElement("div", {
    className: "text-[20px] font-black text-white tabular-nums"
  }, rec.pvp.win, "勝 ", rec.pvp.lose, "敗"), row('いまの強さ', !multi ? '読み込み中…' : Number.isFinite(multi.rating) ? `${multi.rating}${multi.place ? `(${multi.place.capped ? `${multi.place.n}位より下` : `${multi.place.n}位`})` : ''}` : pvpGames ? '—' : 'まだ対戦していません', 'rating'), row('1番高かった強さ', d.pvpBest ? `${d.pvpBest}` : '—', 'best')), React.createElement("div", {
    "data-card-record-trend": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "強さの移り(最近20戦)"), chart.length ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-1.5 flex h-[56px] items-end gap-[3px]",
    "aria-label": `${chart[0].rating.before}から${chart[chart.length - 1].rating.after}`
  }, chart.map(h => {
    const span = Math.max(1, chartMax - chartMin);
    return React.createElement("i", {
      key: h.match,
      className: `block min-w-0 flex-1 rounded-t-[3px] ${h.outcome === 'win' ? 'bg-sky-400' : 'bg-slate-500'}`,
      style: {
        height: `${Math.round(20 + (h.rating.after - chartMin) / span * 80)}%`
      }
    });
  })), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-300"
  }, chart[0].rating.before, " → ", chart[chart.length - 1].rating.after)) : React.createElement("p", {
    className: "mt-1 text-[13px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(multi ? '強さの点数が分かる試合が、まだありません' : '読み込み中…'))), React.createElement("div", {
    "data-card-record-recent": true,
    className: SCREEN_PANEL_CLASS
  }, React.createElement("div", {
    className: head
  }, "最近のマルチ"), hist.length ? hist.slice(0, 3).map(h => row(h.foe.name, `${h.outcome === 'win' ? '勝ち' : '負け'}${h.rating ? ` ${h.rating.after - h.rating.before >= 0 ? '+' : '−'}${Math.abs(h.rating.after - h.rating.before)}` : ''}`, h.match)) : React.createElement("p", {
    className: "mt-1 text-[13px] font-bold text-slate-400"
  }, multi ? 'まだありません' : '読み込み中…'), onOpenPvpHistory && React.createElement(PlateButton, {
    thin: true,
    wide: true,
    "data-card-record-pvp-history": true,
    className: "mt-2",
    onClick: () => {
      Audio_.fgSe.tap();
      onOpenPvpHistory();
    }
  }, "マルチの履歴(相手のデッキ)")))));
};
