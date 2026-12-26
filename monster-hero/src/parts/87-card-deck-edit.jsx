// ==================== 画面: MFバトルカード デッキ編成・カード図鑑・ルールの画面(区切り2) ====================
// トップの「デッキ編成」から入る(社長: デッキ編成はトップ画面に置く)。設計: docs/spec/CARD_BATTLE.md 5-2
//   CardDeckList   … デッキの一覧(5つまで)。使うデッキを決める・組む・新しく作る・コピー・消す
//   CardDeckEditor … 1つのデッキを組む。上にモンスター3体の枠、下に持っているカード(タブ: 技/モンスター/デッキの中)
// ★決まり(同じモンスターは1体まで・同じカード(番号)は3枚まで・50枚)は 82-card-battle-core.jsx の
//   cardDeckProblems / cardDeckAddReason / cardDeckOwnProblems が正本。この部品は画面だけを持つ
// ★保存は CardBattleScreen が mh_card_decks_v1 へ入れる(この部品は保存しない)
// ★50枚そろっていなくても「保存」はできる。対戦に使えるのは、決まりどおりで持っている枚数の中のデッキだけ

const CARD_DECK_FILTERS = Object.freeze([
  { id: 'all', label: '全部' }, { id: 'pow', label: 'ちから' }, { id: 'int', label: 'かしこさ' }, { id: 'spe', label: '特殊' },
  { id: 'dge', label: '回避' }, { id: 'blk', label: '防御' }, { id: 'any', label: '全モンスター' }, { id: 'breeder', label: 'ブリーダー' }, { id: 'fld', label: '全体' },
]);
// 全体カード(fld)は「ブリーダー」にも「全体」にも出る(使う人はブリーダー)
const cardDeckFilterOk = (c, f) => (f === 'all' ? true : f === 'any' ? c.user === 'any' : f === 'breeder' ? c.user === 'breeder' : f === 'fld' ? c.kind === 'fld' : c.kind === f && c.user !== 'any' && c.user !== 'breeder');

// 1枚のカード(小さい絵)。右上に「デッキの枚数/持っている枚数」
const CardDeckTile = ({ db, no, inDeck = 0, owned = 0, dim = false, press, onTap, mark = '' }) => {
  const c = cardOf(db, no); const m = c ? null : cardMonsterOf(db, no);
  const name = c ? c.name : m ? m.name : no;
  return (
    <button type="button" data-card-deck-tile={no} {...press(no, onTap, { double: false })} className={`relative flex flex-col items-center rounded-lg p-0.5 text-center active:scale-95 ${dim ? 'opacity-40' : ''} ${inDeck > 0 ? 'bg-emerald-500/15 ring-2 ring-emerald-300/70' : 'bg-white/5'}`} style={{ WebkitUserSelect: 'none', userSelect: 'none' }}>
      {/* 「入/持」の札は絵の右下(カードの名前は絵の上にあるので、上に置くと名前が隠れた。2026-10-24 改善部の点検 V5) */}
      <span className="relative block w-full">
        <CardShine kind={cardShineOf(db, no)} className="rounded-[5px]"><img src={CARD_IMG(c ? c.img : m ? m.img : no)} alt={name} draggable={false} onDragStart={(e) => e.preventDefault()} className="aspect-[5/7] w-full rounded-[5px] object-cover"/></CardShine>
        <span data-card-deck-badge className="absolute bottom-0.5 right-0.5 rounded-md bg-slate-950/90 px-1 text-[10px] font-black text-white"><span className="text-emerald-300">入{inDeck}</span>/持{owned}</span>
      </span>
      {mark && <span className="absolute left-0.5 top-0.5 rounded-md bg-amber-400 px-1 text-[9px] font-black text-slate-950">{mark}</span>}
      <CardNameFit name={name} className="mt-0.5 font-bold leading-tight text-slate-100"/>
    </button>
  );
};

// 絞り込み(1列。2026-10-25 社長「外し方がわからない・カード選択のエリアがせまい」で、タブをやめて案A)
//   mon … モンスター / deck … デッキに入れたもの(モンスターも) / ほか … 技など(CARD_DECK_FILTERS)
const CARD_DECK_VIEWS = Object.freeze([{ id: 'mon', label: 'モンスター' }, { id: 'deck', label: 'デッキに入れた' }, ...CARD_DECK_FILTERS.map((f) => (f.id === 'all' ? { ...f, label: '技など全部' } : f))]);
const CARD_DECK_SORTS = Object.freeze([{ id: 'kind', label: '種類順' }, { id: 'guts', label: 'ガッツ順' }, { id: 'no', label: '番号順' }]);
// 選ぶ場所の1枚: 絵(押すと1枚入れる・長押しで詳しく)と、下に「− 入れた/入れられる ＋」
// onDetail … 名前の右の「i」を押したときに詳しい画面を開く(長押しに気づかない人のため。2026-10-26)
// デッキ編成はダブルタップを使わない(続けて押すと続けて入れる。2026-10-26 社長「デッキ編成は詳細ボタンを作る」)
// unusable … デッキの3体のだれも使えない技(混血のメイン・サブの直しで、前に組んだデッキに残ることがある)。保存の中身は変えず、帯で見せるだけ
const CardDeckPickTile = ({ db, no, inDeck, limit, canAdd, press, onAdd, onRemove, onDetail = null, unusable = false }) => {
  const c = cardOf(db, no); const m = c ? null : cardMonsterOf(db, no);
  const name = c ? c.name : m ? m.name : no;
  return (
    <div data-card-deck-pick={no} className={`relative flex min-w-0 flex-col rounded-lg p-0.5 ${inDeck > 0 ? 'bg-emerald-500/15 ring-2 ring-emerald-300/70' : 'bg-white/5'}`}>
      {unusable && <span data-card-deck-unusable-tag={no} className="pointer-events-none absolute inset-x-0.5 top-[38%] z-[1] rounded-sm bg-slate-950/85 py-0.5 text-center text-[10px] font-black leading-tight text-rose-200">このデッキのモンスターは使えない</span>}
      <button type="button" data-card-deck-tile={no} {...press(no, onAdd, { double: false })} className={`block w-full active:scale-95 ${(!canAdd && inDeck === 0) || unusable ? 'opacity-45' : ''}`} style={{ WebkitUserSelect: 'none', userSelect: 'none' }} aria-label={`${name}を1枚入れる`}>
        <CardShine kind={cardShineOf(db, no)} className="rounded-[5px]"><img src={CARD_IMG(c ? c.img : m ? m.img : no)} alt={name} draggable={false} onDragStart={(e) => e.preventDefault()} className="aspect-[5/7] w-full rounded-[5px] object-cover"/></CardShine>
      </button>
      {/* 名前の行の右はしに「i」(カードの絵の上に置くと、右上の地上・空中の札に重なった) */}
      <div className="mt-0.5 flex items-center gap-0.5">
        {/* 長い名前は2行まで折る(2026-11-01 見た目の点検 C。狭い列で 7px まで縮んでいた)。高さは2行ぶんでそろえる */}
        <CardNameFit name={name} className="min-w-0 flex-1 font-bold leading-tight text-slate-100" twoLine tall/>
        {onDetail && <button type="button" data-card-deck-info={no} onClick={(e) => { e.stopPropagation(); Audio_.fgSe.tap(); onDetail(); }} aria-label={`${name}の詳細`} className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border border-white/50 bg-slate-950/80 font-serif text-[11px] font-black italic leading-none text-white active:scale-90">i</button>}
      </div>
      <div className="mt-0.5 flex items-center justify-between gap-0.5">
        <button type="button" data-card-deck-minus={no} disabled={inDeck === 0} onClick={onRemove} aria-label={`${name}を1枚外す`} className="flex h-[28px] w-[27px] shrink-0 items-center justify-center rounded-md bg-rose-600 text-[18px] font-black leading-none text-white active:scale-90 disabled:bg-slate-700 disabled:text-slate-500">−</button>
        <span data-card-deck-in={no} className="min-w-0 whitespace-nowrap text-center text-[11px] font-black tabular-nums text-white">{inDeck}<span className="text-[9px] text-slate-400">/{limit}</span></span>
        <button type="button" data-card-deck-plus={no} disabled={!canAdd} onClick={onAdd} aria-label={`${name}を1枚入れる`} className="flex h-[28px] w-[27px] shrink-0 items-center justify-center rounded-md bg-emerald-600 text-[18px] font-black leading-none text-white active:scale-90 disabled:bg-slate-700 disabled:text-slate-500">＋</button>
      </div>
    </div>
  );
};
// デッキの中で使えないカード(2026-10-31 社長「デッキ編成で使えないカードを外すボタンを実装して」)。同じ札は入っている枚数ぶん返す。
//   ① いまの3体のだれも使えない技(数え方は 82 の cardDeckDeadCount と同じ・ブリーダー・全員・全体のカードは除く)
//   ② 準備中・表に無い番号の札(遊べないので)。モンスターがまだ1体もいないときは ① を数えない(これから入れるかもしれないので)
const cardDeckUnusableCards = (db, deck) => {
  const mons = (deck && Array.isArray(deck.monsters) ? deck.monsters : []).map((no) => cardMonsterOf(db, no)).filter(Boolean);
  return (deck && Array.isArray(deck.cards) ? deck.cards : []).filter((no) => {
    const c = cardOf(db, no);
    if (!c || !c.ready) return true;
    if (!mons.length || c.user === 'breeder' || c.user === 'any' || c.kind === 'fld') return false;
    return !mons.some((m) => cardUsableBy(c, { ...m, ko: false }));
  });
};
const CardDeckEditor = ({ db, collection, deck: deck0, onSave, onCancel, advisor = null }) => {
  const [deck, setDeck] = useState(() => ({ ...deck0, monsters: deck0.monsters.slice(), cards: deck0.cards.slice() }));
  const [view, setView] = useState(deck0.monsters.length < 3 ? 'mon' : 'all');
  // 縦の画面は、上のデッキの箱を1行の帯にたたむ(押すと開いて名前・3体を直せる)。カードの並ぶ所を広く(2026-10-29 社長・案B)。
  //   3体そろっていない新しいデッキは、はじめから開いておく
  const [boxSet, setBoxOpen] = useState(null); // 名前と3体の欄を自分で開け閉めした形(まだなら null。下の boxOpen が決める)
  // 絞り込みの列: 「モンスター」「デッキ」「技など全部」(先頭の3つ)を選んだときは列を左はしへ戻し、種類の札を選んだときはその札が見える所まで動かす
  //   (右はしで切れた札を押すと列が右へ流れ、左はしの「モンスター 3/3」が「ター 3/3」と切れて見えた。2026-10-26 2回目の見回り)
  //   ★scrollIntoView は使わない(縦にも動く。viewport-height-check)。列の横の位置だけを動かす
  const chipsRow = useRef(null);
  useEffect(() => {
    try {
      const row = chipsRow.current;
      if (!row) return;
      const idx = CARD_DECK_VIEWS.findIndex((f) => f.id === view);
      if (idx <= 2) { row.scrollLeft = 0; return; }
      const el = row.querySelector(`[data-card-deck-filter="${view}"]`);
      if (!el) return;
      if (el.offsetLeft < row.scrollLeft) row.scrollLeft = el.offsetLeft - 8;
      else if (el.offsetLeft + el.offsetWidth > row.scrollLeft + row.clientWidth - 24) row.scrollLeft = el.offsetLeft + el.offsetWidth - row.clientWidth + 32;
    } catch (_) { /* 古い端末は動かさない */ }
  }, [view]);
  const [sort, setSort] = useState('kind');
  const [usableOnly, setUsableOnly] = useState(true);
  const [notice, setNotice] = useState('');
  const [detail, setDetail] = useState(null);
  const [leave, setLeave] = useState(false);
  const [dropAsk, setDropAsk] = useState(null); // 使えないカードを外す: 外す札の一覧(確かめの窓)
  // デッキ相談(助手のおしゃべり AI・83-card-battle-talk-ai.jsx)。advisor … トップの助手 { id, name, accent, face }
  //   ask … null / { busy } / { text, face, picks }。届かないときは決まった一言を出す(勧めるカードは出さない)
  const [ask, setAsk] = useState(null);
  const press = useCardLongPress((no) => setDetail(no));
  // 背の低い画面(SE・320幅)では上の枠を小さくして、カードの一覧を広く見せる(2026-10-24 改善部の点検 V5)。縦の画面のときだけ
  const short = typeof window !== 'undefined' && window.innerHeight < 760 && window.innerHeight > window.innerWidth;
  // 横の画面か(保存のボタンを左の列に置くか、下に置くか。ボタンは1つだけ描く)
  const [landDevice, setLand] = useState(() => typeof window !== 'undefined' && window.innerWidth > window.innerHeight);
  // 縦横ボタンで回した横も、新しい見た目では横の並べ方にする(保存のボタンが下に広がっていた)
  const land = landDevice || (homeRefreshOn() && typeof RHYTHM_VIEW_ROTATION === 'object' && RHYTHM_VIEW_ROTATION.active());
  useEffect(() => { const on = () => setLand(window.innerWidth > window.innerHeight); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  // まだ触っていなければ、縦の画面は3体がそろうまで開いておく。横の画面は畳んでおく(開くと絞り込みが「保存する」の下に隠れて、技の入れ方が見えなかった。2026-12-26 点検)
  const boxOpen = boxSet === null ? deck0.monsters.length < 3 && !(land && homeRefreshOn()) : boxSet;
  const col = collection || {};
  const changed = JSON.stringify(deck) !== JSON.stringify(deck0);
  const rules = cardDeckProblems(db, deck);
  const own = cardDeckOwnProblems(db, deck, col);
  const ready = rules.length === 0 && own.length === 0;
  const mons = deck.monsters.map((no) => ({ ...cardMonsterOf(db, no), ko: false })).filter((m) => m && m.no);
  const countOf = (no) => deck.cards.filter((x) => x === no).length + deck.monsters.filter((x) => x === no).length;
  const add = (no) => {
    const why = cardDeckAddReason(db, deck, no, col);
    if (why) { setNotice(why); return; }
    Audio_.fgSe.tap();
    setNotice('');
    if (cardMonsterOf(db, no)) setDeck((d) => ({ ...d, monsters: [...d.monsters, no] }));
    else setDeck((d) => ({ ...d, cards: [...d.cards, no] }));
  };
  const removeOne = (no) => {
    Audio_.fgSe.tap();
    setNotice('');
    setDeck((d) => {
      if (d.monsters.includes(no)) return { ...d, monsters: d.monsters.filter((x) => x !== no) };
      const k = d.cards.lastIndexOf(no);
      return k < 0 ? d : { ...d, cards: [...d.cards.slice(0, k), ...d.cards.slice(k + 1)] };
    });
  };
  const sortKey = (no) => {
    const c = cardOf(db, no);
    if (sort === 'guts' && c) return `${String(c.guts ?? 9).padStart(2, '0')}-${cardSortKey(db, no)}`;
    if (sort === 'no') return String(no).padStart(6, '0');
    return cardSortKey(db, no);
  };
  const bySort = (a, b) => (sortKey(a) < sortKey(b) ? -1 : 1);
  // 持っているカード(準備中は出さない)
  const ownedCards = Object.keys(col).filter((no) => { const c = cardOf(db, no); return c && c.ready && col[no] > 0; });
  const ownedMons = Object.keys(col).filter((no) => cardMonsterOf(db, no) && col[no] > 0).sort();
  const usable = (no) => { const c = cardOf(db, no); return !usableOnly || !mons.length || c.user === 'breeder' || mons.some((m) => cardUsableBy(c, m)); };
  // デッキに入っているのに、いまの3体のだれも使えない技(ブリーダー・全員・全体のカードは除く。cardDeckDeadCount と同じ見方)。デッキの一覧では先頭に並べる
  const unusableIn = (no) => { const c = cardOf(db, no); return !!c && mons.length > 0 && c.user !== 'any' && c.user !== 'breeder' && c.kind !== 'fld' && !mons.some((m) => cardUsableBy(c, m)); };
  const unusableCount = cardDeckDeadCount(db, deck); // 数え方は 82 の cardDeckDeadCount(デッキ一覧の1行と同じ)
  // 「使えないカードを外す」(2026-10-31 社長)で外す札。押したときだけ外す(勝手に外さない・保存の形は変えない)
  const dropList = cardDeckUnusableCards(db, deck);
  const dropNames = (list) => Object.entries(list.reduce((a, no) => ({ ...a, [no]: (a[no] || 0) + 1 }), {}))
    .map(([no, n]) => `${(cardOf(db, no) || {}).name || no}${n > 1 ? `×${n}` : ''}`).join('・');
  const dropNow = () => {
    const list = dropList;
    if (!list.length) return;
    setDeck((d) => { const left = [...list]; return { ...d, cards: d.cards.filter((no) => { const k = left.indexOf(no); if (k < 0) return true; left.splice(k, 1); return false; }) }; });
    setNotice(`外しました: ${dropNames(list)}`);
  };
  const shown = view === 'mon' ? ownedMons
    : view === 'deck' ? [...deck.monsters, ...[...new Set(deck.cards)].sort((a, b) => (unusableIn(b) - unusableIn(a)) || bySort(a, b))]
      : ownedCards.filter((no) => cardDeckFilterOk(cardOf(db, no), view) && usable(no)).sort(bySort);
  const tile = (no) => {
    const inDeck = countOf(no);
    const limit = cardMonsterOf(db, no) ? 1 : Math.min(3, col[no] || 0);
    return <CardDeckPickTile key={no} db={db} no={no} inDeck={inDeck} limit={limit} canAdd={!cardDeckAddReason(db, deck, no, col)} press={press} onAdd={() => add(no)} onRemove={() => removeOne(no)} onDetail={() => setDetail(no)} unusable={countOf(no) > 0 && unusableIn(no)}/>;
  };
  const chip = (on) => `shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black ${on ? 'bg-amber-300 text-slate-950' : 'border border-white/20 bg-slate-900 text-slate-300'}`;
  const barFold = !land || homeRefreshOn(); // 新しい見た目は、横の画面でも名前と3体を畳んで、絞り込みを見せる
  const footer = (
    <div className={`${SCREEN_FOOTER_CLASS} grid grid-cols-1 gap-2 ${land ? 'shrink-0' : ''}`}>
      <button type="button" data-card-deck-save className={`mh-button mh-button-primary ${land ? 'min-h-[44px]' : 'min-h-[52px]'} rounded-2xl font-black active:scale-[.98]`} onClick={() => { Audio_.fgSe.tap(); onSave({ ...deck, name: (deck.name || '').trim() || 'デッキ' }); }}>保存する</button>
      {/* やめる(未保存なら確かめの窓つき)は見出し左上の戻ると同じ働きなので、下の帯からは外した
          (戻る系ボタン統一・2026-11-18 社長決定。出口は見出しの左上だけ) */}
    </div>
  );
  const sortLabel = (CARD_DECK_SORTS.find((x) => x.id === sort) || CARD_DECK_SORTS[0]).label;
  const canAsk = !!advisor && cardAiTalkOn() && deck.monsters.length > 0;
  const consult = async () => {
    Audio_.fgSe.tap();
    setAsk({ busy: true });
    const r = await cardTalkFetch('deck', { who: advisor.id, facts: cardTalkDeckFacts(db, deck, col) });
    setAsk(r ? { text: r.text, face: r.face, picks: cardTalkCheckPicks(db, deck, col, r.picks) } : { text: CARD_TALK_DECK_SORRY, face: 'troubled', picks: [] });
  };
  return (
    <div data-mh-screen data-card-deck-edit className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="デッキを組む" accent="text-amber-200" onBack={() => (changed ? setLeave(true) : onCancel())}/>
      {/* 横の画面は左右に分ける: 左に名前・モンスター・枚数・絞り込み・保存、右を全部カードの一覧にする */}
      <div className="flex min-h-0 flex-1 flex-col landscape:flex-row landscape:gap-2">
        <div className="flex shrink-0 flex-col landscape:min-h-0 landscape:w-[36%] landscape:max-w-[340px]">
          {/* 横の画面は、名前〜絞り込みだけを動かし(スクロール)、「保存する」「やめる」は列の下に止めておく(667×375 で保存が画面の外に出ていた。2026-10-29 見回り) */}
          <div className="contents landscape:flex landscape:min-h-0 landscape:flex-1 landscape:flex-col landscape:overflow-y-auto">
          <div className={`${SCREEN_PANEL_FLAT_CLASS} shrink-0 space-y-1.5`}>
            {barFold && (
              <button type="button" data-card-deck-bar={boxOpen ? 'open' : 'closed'} onClick={() => { Audio_.fgSe.tap(); setBoxOpen(!boxOpen); }} aria-expanded={boxOpen}
                className="flex w-full items-center gap-1.5 text-left active:scale-[.99]">
                <span className="min-w-0 flex-1 truncate text-[14px] font-black text-white">{boxOpen ? <span className="text-[12px] text-slate-300">名前と3体をなおす</span> : <>{(deck.name || '').trim() || 'デッキ'} <span className="text-[11px] text-slate-400">✎</span></>}</span>
                {!boxOpen && deck.monsters.map((no) => { const m = cardMonsterOf(db, no); return m ? <img key={no} src={CARD_IMG(m.img)} alt={m.name} draggable={false} className="h-[30px] rounded-[3px] shadow"/> : null; })}
                {!boxOpen && <span className={`shrink-0 text-[15px] font-black ${deck.cards.length === CARD_BATTLE_DECK_SIZE ? 'text-emerald-300' : 'text-white'}`}>{deck.cards.length}<span className="text-[11px] text-slate-400">/{CARD_BATTLE_DECK_SIZE}</span></span>}
                <span aria-hidden="true" className="shrink-0 text-[12px] text-slate-400">{boxOpen ? '▴' : '▾'}</span>
              </button>
            )}
            <div className={barFold && !boxOpen ? 'hidden' : 'space-y-1.5'}>
            <input data-card-deck-name value={deck.name} maxLength={20} onChange={(e) => setDeck((d) => ({ ...d, name: e.target.value }))} className="w-full rounded-lg border border-white/20 bg-slate-950 px-2 py-1.5 text-[14px] font-black text-white landscape:py-1 landscape:text-[13px]" aria-label="デッキの名前"/>
            <div className="flex items-end gap-1.5">
              {[0, 1, 2].map((i) => {
                const no = deck.monsters[i];
                const m = no ? cardMonsterOf(db, no) : null;
                const size = short ? { maxWidth: 'min(52px, 6vh)' } : undefined;
                return m
                  ? <button key={i} type="button" data-card-deck-mon={i} {...press(no, () => removeOne(no), { double: false })} aria-label={`${m.name}を外す`} className="relative w-[15%] max-w-[52px] active:scale-95 landscape:max-w-[40px]" style={size}><img src={CARD_IMG(m.img)} alt={m.name} draggable={false} className="aspect-[5/7] w-full rounded-[5px] object-cover"/><span className="absolute -right-1 -top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-rose-600 text-[13px] font-black leading-none text-white shadow">−</span></button>
                  : <button key={i} type="button" data-card-deck-mon={i} onClick={() => setView('mon')} style={size} className="flex aspect-[5/7] w-[15%] max-w-[52px] items-center justify-center rounded-[5px] border-2 border-dashed border-white/30 text-[18px] text-white/50 landscape:max-w-[40px]">＋</button>;
              })}
              <div className="min-w-0 flex-1 text-right">
                <div data-card-deck-count className={`text-[20px] font-black ${deck.cards.length === CARD_BATTLE_DECK_SIZE ? 'text-emerald-300' : 'text-white'}`}>{deck.cards.length}<span className="text-[12px] text-slate-400">/{CARD_BATTLE_DECK_SIZE}枚</span></div>
                <div data-card-deck-ready={ready ? 'ok' : 'ng'} className={`text-[11px] font-black ${ready ? 'text-emerald-300' : 'text-amber-200'}`}>{ready ? '対戦に使えます' : 'まだ対戦に使えません'}</div>
              </div>
            </div>
            </div>
            {!ready && <div data-card-deck-problems className="text-[11px] font-bold leading-snug text-rose-300" style={JA_WRAP_STYLE}>{[...rules, ...own].slice(0, 2).join(' / ')}</div>}
            {unusableCount > 0 && <TapCard data-card-deck-dead={unusableCount} onClick={() => { Audio_.fgSe.tap(); setView('deck'); setNotice(''); }} className="rounded-xl border border-amber-300/50 bg-amber-950/60 px-2 py-1.5 text-[11px] font-bold leading-snug text-amber-200" style={{ ...JA_WRAP_STYLE, paddingRight: 18 }}>{jaWrap(`使えないカードが${unusableCount}枚入っています(混血は、守りはサブの種族のものだけ)`)}</TapCard>}
            {dropList.length > 0 && <button type="button" data-card-deck-drop-dead={dropList.length} onClick={() => { Audio_.fgSe.tap(); setDropAsk(dropList); }}
              className="mh-button min-h-[36px] w-full rounded-xl border border-amber-300/70 bg-amber-900/40 px-2 text-[12px] font-black text-amber-100 active:scale-[.98]" style={JA_LABEL_STYLE}>{jaWrap(`使えないカードを外す(${dropList.length}枚)`)}</button>}
            {notice && <div data-card-deck-notice className="text-[12px] font-black text-amber-200" style={JA_LABEL_STYLE}>{jaWrap(notice)}</div>}
          </div>
          {/* 絞り込みは1列(縦は横に流す・横の画面は折り返す) */}
          {/* 縦の画面では右端をぼかして、横に続きがあると分かるようにする(端で札が半分に切れて、壊れて見えた。2026-10-26 見回り) */}
          <div ref={chipsRow} data-card-deck-chips className="mh-scroll relative mt-1.5 flex shrink-0 gap-1 overflow-x-auto pb-1 pr-6 landscape:flex-wrap landscape:overflow-visible landscape:pr-0" style={land ? undefined : { WebkitMaskImage: 'linear-gradient(to right, #000 82%, transparent)', maskImage: 'linear-gradient(to right, #000 82%, transparent)' }}>
            {/* よく使う「使えるカードだけ」「並び」を先頭へ(右はしで見えなかった。2026-10-29 社長・案B) */}
            <button type="button" data-card-deck-usable onClick={() => setUsableOnly((v) => !v)} className={chip(usableOnly)}>{usableOnly ? '✓ ' : ''}使えるカードだけ</button>
            <button type="button" data-card-deck-sort={sort} onClick={() => setSort((s) => CARD_DECK_SORTS[(CARD_DECK_SORTS.findIndex((x) => x.id === s) + 1) % CARD_DECK_SORTS.length].id)} className={chip(false)}>並び: {sortLabel} ▾</button>
            {CARD_DECK_VIEWS.map((f) => <button key={f.id} type="button" data-card-deck-filter={f.id} onClick={() => { setView(f.id); setNotice(''); }} className={chip(view === f.id)}>{f.id === 'mon' ? `モンスター ${deck.monsters.length}/3` : f.id === 'deck' ? `デッキ ${deck.cards.length}枚+${deck.monsters.length}体` : f.label}</button>)}
            {canAsk && <button type="button" data-card-deck-ask onClick={() => { void consult(); }} className={chip(false)}>{homeRefreshOn() ? '' : '💬 '}{advisor.name}に相談</button>}
          </div>
          </div>
          {land && footer}
        </div>
        <div className={`${SCREEN_LIST_CLASS} pb-2 landscape:flex-1`}>
          {view === 'mon' && <p className="mb-1 text-[11px] font-bold text-slate-400" style={JA_LABEL_STYLE}>{jaWrap('3体選びます。同じモンスターは1体まで(キラも同じモンスター)')}</p>}
          {shown.length
            ? <div data-card-deck-grid className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))' }}>{shown.map(tile)}</div>
            : <ScreenEmpty emoji="🃏" lines={view === 'deck' ? ['まだカードが入っていません', '「技など全部」から入れてください'] : ['当てはまるカードがありません']}/>}
        </div>
      </div>
      {!land && footer}
      {ask && (
        <div data-card-deck-ask-sheet className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-2 sm:items-center" style={cardSafePad('.5rem')} onClick={() => { if (!ask.busy) setAsk(null); }}>
          <div className="w-full max-w-[420px] rounded-2xl border border-white/15 bg-slate-900 p-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-2">
              {advisor.face && <img src={advisor.face} alt="" className="h-12 w-12 shrink-0 rounded-full border-2 object-cover" style={{ borderColor: advisor.accent }}/>}
              <div data-card-deck-ask-text className="min-w-0 flex-1 rounded-2xl border-2 bg-white px-2 py-1.5 text-[13px] font-extrabold leading-snug text-[#1f1333]" style={{ borderColor: advisor.accent, ...JA_WRAP_STYLE }}>{cardJaWrap(ask.busy ? 'うーん、どうしようかな…' : ask.text)}</div>
            </div>
            {!ask.busy && ask.picks.length > 0 && (
              <div className="mt-2 space-y-1">
                {ask.picks.map((p) => {
                  const why = cardDeckAddReason(db, deck, p.no, col);
                  return (
                    <div key={p.no} data-card-deck-ask-pick={p.no} className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/70 px-2 py-1">
                      <button type="button" onClick={() => setDetail(p.no)} className="min-w-0 flex-1 text-left">
                        <b className="block text-[12px] font-black text-white">{p.name}</b>
                        {p.reason && <small className="block text-[10px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{p.reason}</small>}
                      </button>
                      <button type="button" disabled={!!why} onClick={() => add(p.no)} className={`min-h-[36px] shrink-0 rounded-full px-3 text-[11px] font-black ${why ? 'border border-white/15 bg-slate-800 text-slate-500' : 'bg-amber-300 text-slate-950 active:scale-95'}`}>{why ? '入れられない' : '入れる'}</button>
                    </div>
                  );
                })}
              </div>
            )}
            {!ask.busy && <button type="button" onClick={() => { Audio_.fgSe.tap(); setAsk(null); }} className="mh-button mh-button-secondary mt-2 min-h-[44px] w-full rounded-2xl border border-white/20 bg-slate-800 font-black">閉じる</button>}
          </div>
        </div>
      )}
      {detail && <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)}/>}
      {dropAsk && <ConfirmSheet title={`使えないカードを${dropAsk.length}枚外しますか？`} message={`外すカード: ${dropNames(dropAsk)}(外したあと「保存する」を押すとデッキに残ります)`} confirmLabel="外す"
        onCancel={() => setDropAsk(null)} onConfirm={() => { setDropAsk(null); Audio_.fgSe.tap(); dropNow(); }}/>}
      {leave && <ConfirmSheet title="保存せずに戻りますか？" message="組みかえたところは消えます" confirmLabel="保存せずに戻る" danger onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); onCancel(); }}/>}
    </div>
  );
};

const CardDeckList = ({ db, collection, decks, onBack, onEdit, onPut, onRemove, onActive }) => {
  const [confirmDel, setConfirmDel] = useState(null);
  const col = collection || {};
  const full = decks.decks.length >= CARD_DECK_MAX;
  const newDeck = () => { Audio_.fgSe.tap(); onEdit({ id: cardNewDeckId(decks.decks, Date.now()), name: `デッキ${decks.decks.length + 1}`, monsters: [], cards: [] }); };
  return (
    <div data-mh-screen data-card-deck-list className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="デッキ編成" accent="text-amber-200" onBack={onBack}/>
      <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-2`}>
        <p data-card-deck-count={decks.decks.length} className="text-[11px] font-bold text-slate-400">{`デッキ ${decks.decks.length} / ${CARD_DECK_MAX}・使用中のデッキで対戦します`}</p>
        {/* 2026-12-06 束5: 使っているデッキは1番上の大きな札(カードの絵が主役)。ほかのデッキは同じ形の札。
            ★の字・色の違う小さなボタンの列をやめ、ボタンは薄い板にそろえた(押した先・保存の並びは変えていない) */}
        {[...decks.decks].sort((a, b) => (b.id === decks.active) - (a.id === decks.active)).map((d) => {
          const ready = cardDeckReady(db, d, col);
          const on = d.id === decks.active;
          const dead = cardDeckDeadCount(db, d);
          const del = <PlateButton thin data-card-deck-del={d.id} disabled={decks.decks.length <= 1} style={{ color: '#fecdd3' }} onClick={() => setConfirmDel(d)}>消す</PlateButton>;
          const copy = <PlateButton thin data-card-deck-copy={d.id} disabled={full} onClick={() => { Audio_.fgSe.tap(); onPut({ ...d, id: cardNewDeckId(decks.decks, Date.now()), name: `${d.name}のコピー`.slice(0, 20), monsters: d.monsters.slice(), cards: d.cards.slice() }); }}>コピー</PlateButton>;
          const edit = <PlateButton thin data-card-deck-open={d.id} onClick={() => { Audio_.fgSe.tap(); onEdit(d); }}>組む</PlateButton>;
          const info = (
            <div className="min-w-0 flex-1">
              <div className={`${on ? 'text-[16px]' : 'text-[13px]'} font-black leading-tight text-white`} style={JA_LABEL_STYLE}>{jaWrap(d.name)}</div>
              <div className={`text-[11px] font-bold ${ready ? 'text-emerald-300' : 'text-amber-200'}`}>{d.cards.length}/{CARD_BATTLE_DECK_SIZE}枚・{on ? (ready ? '対戦に使えます' : 'まだ対戦に使えません') : (ready ? '使えます' : 'まだ使えません')}</div>
              {dead > 0 && <div data-card-deck-dead={d.id} className="text-[11px] font-bold text-amber-200">{`使えないカード ${dead}枚`}</div>}
            </div>
          );
          if (on) return (
            <div key={d.id} data-card-deck-row={d.id} className={`${SCREEN_PANEL_CLASS} !border-2 !border-[#fde047]`}>
              <div className="flex items-start gap-2">
                {info}
                {/* 使っているデッキは押せないボタンに見えないよう、ボタンではなく印にする(2026-10-29 社長) */}
                <span data-card-deck-using={d.id} className="shrink-0 rounded-full bg-[#fde047] px-2 py-0.5 text-[11px] font-black text-slate-950">使用中</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">{[0, 1, 2].map((i) => { const m = cardMonsterOf(db, d.monsters[i]); return m ? <img key={i} src={CARD_IMG(m.img)} alt={m.name} className="aspect-[5/7] w-full rounded-lg object-cover"/> : <div key={i} className="aspect-[5/7] w-full rounded-lg border border-white/15 bg-black/30"/>; })}</div>
              <div className="mt-2 grid grid-cols-3 gap-2">{edit}{copy}{del}</div>
            </div>
          );
          return (
            <div key={d.id} data-card-deck-row={d.id} className={SCREEN_PANEL_CLASS}>
              <div className="flex items-center gap-2">
                <div className="flex shrink-0 gap-1">{[0, 1, 2].map((i) => { const m = cardMonsterOf(db, d.monsters[i]); return m ? <img key={i} src={CARD_IMG(m.img)} alt={m.name} className="h-[62px] w-[44px] rounded-md object-cover"/> : <div key={i} className="h-[62px] w-[44px] rounded-md border border-white/15 bg-black/30"/>; })}</div>
                {info}
              </div>
              <div className="mt-2 grid grid-cols-4 gap-1.5">
                <PlateButton thin data-card-deck-use={d.id} disabled={!ready} onClick={() => { Audio_.fgSe.tap(); onActive(d.id); }}>使う</PlateButton>
                {edit}{copy}{del}
              </div>
            </div>
          );
        })}
        {/* あと何個作れるか(デッキが1つだと真ん中が大きく空いていた。2026-10-29 社長)。押すと新しいデッキを作る。
            20まで増やしたので、空きは1つだけ出して、残りの数を書く(2026-10-30)。点線のふちはやめて暗い札に(束5) */}
        {Array.from({ length: Math.min(1, Math.max(0, CARD_DECK_MAX - decks.decks.length)) }, (_, i) => (
          <button key={`slot${i}`} type="button" data-card-deck-slot={i} onClick={newDeck} className="mh-button flex min-h-[56px] w-full items-center justify-center gap-1.5 rounded-2xl border border-white/10 bg-black/30 text-[13px] font-black text-slate-400 active:translate-y-[2px]">
            <span className="text-[16px]">＋</span>{`あと${CARD_DECK_MAX - decks.decks.length}個作れます`}
          </button>
        ))}
      </div>
      <div className={SCREEN_FOOTER_CLASS}>
        <PlateButton wide data-card-deck-new disabled={full} onClick={newDeck}>{full ? `デッキは${CARD_DECK_MAX}個までです` : '新しいデッキを作る'}</PlateButton>
      </div>
      {confirmDel && <ConfirmSheet title={`「${confirmDel.name}」を消しますか？`} message="デッキだけを消します(カードは消えません)" confirmLabel="消す" danger onCancel={() => setConfirmDel(null)} onConfirm={() => { const id = confirmDel.id; setConfirmDel(null); onRemove(id); }}/>}
    </div>
  );
};

// ==================== カード図鑑(区切り2) ====================
// 持っている/持っていない・枚数・準備中。持っていないカードは暗い絵で出す(何が集まるか分かるように)
// ★C-060C(ファンの描いた絵)はカードの表に入っていない(社長)。並べるのはカードの表にあるものだけ
// 見かたは3つ(2026-10-26 社長「血統ごと・種類ごとでも見られるように」。名前は社長が選んだ「パック別・血統別・種類別」):
//   パック別 … パックと同じ第1〜8弾+混血(2026-10-25 社長「パックは8弾まで」)。混血は、その弾と「混血」の両方に出る
//   血統別   … パックの弾の順に種族を並べる。混血はメインの種族に出る。全モンスター・ブリーダー・全体のカードは「種類別」で見る
//   種類別   … デッキ編成の絞り込み(CARD_DECK_FILTERS)と同じ言葉と並び。先頭に「モンスター」
// どの見かたでも、並べるカードは弾ごとの図鑑と同じもの(数え方がずれないように、全部の集まりから絞る)
//   サブ血統別 … モンスターのカードだけを副血統でまとめる(2026-10-30 社長「サブ血統別も作って」)。混血は副血統の側に、純血(主も副も同じ)は自分の血統に「純血」の見出しで出す。
//                副血統が「？？？」の混血(ジェントルなど・sub が 'unknown')は、最後の「？？？(レア)」にまとめる(2026-10-30 社長「？？？は全部サブがレアを意味してる」)
const CARD_DEX_MODES = Object.freeze([{ id: 'pack', label: 'パック別' }, { id: 'species', label: '血統別' }, { id: 'sub', label: 'サブ血統別' }, { id: 'kind', label: '種類別' }]);
const CARD_DEX_TABS = Object.freeze([...CARD_PACKS.map((p) => ({ id: String(p.no), label: `第${p.no}弾` })), { id: 'hybrid', label: '混血' }]);
const CARD_DEX_KINDS = Object.freeze([{ id: 'mon', label: 'モンスター' }, ...CARD_DECK_FILTERS.filter((f) => f.id !== 'all')]);
const cardDexList = (db, tab) => {
  if (tab === 'hybrid') return Object.values(db.monsters).filter((m) => String(m.wave) === 'hybrid').map((m) => m.no).sort();
  const pack = CARD_PACKS.find((p) => String(p.no) === tab);
  if (!pack) return [];
  const all = cardPackAllCards(db, pack);
  return [...all.monsters, ...all.cards];
};
const cardDexAll = (db) => [...new Set(CARD_DEX_TABS.flatMap((t) => cardDexList(db, t.id)))];   // 混血は弾のタブと「混血」の両方にあるので1回だけ数える
const cardDexSpeciesOf = (db, no) => {
  const m = cardMonsterOf(db, no);
  if (m) return String(m.wave) === 'hybrid' ? m.main : m.species;
  const c = cardOf(db, no);
  return c && c.user !== 'any' && c.user !== 'breeder' ? c.user : null;
};
// サブ血統別: モンスターのカードの副血統(混血は sub・純血は自分の血統)。混血かどうかは cardIsHybridMon と同じ見方(sub が 'unknown' の子は副血統が分からない)
const cardDexSubOf = (db, no) => {
  const m = cardMonsterOf(db, no);
  if (!m) return null;
  return String(m.wave) === 'hybrid' ? (m.sub || 'unknown') : m.species;
};
const cardDexIsPure = (db, no) => { const m = cardMonsterOf(db, no); return !!m && String(m.wave) !== 'hybrid'; };
// 見かたごとのタブ。label は図鑑の札に出す名前(血統は、その種族のふつうのモンスターカードの名前)
const cardDexTabsOf = (db, mode) => {
  const speciesTabs = () => CARD_PACKS.flatMap((p) => p.species).map((sp) => ({ id: sp, label: (Object.values(db.monsters).find((m) => m.species === sp && !m.variant) || {}).name || sp }));
  if (mode === 'species') return speciesTabs();
  if (mode === 'sub') return [...speciesTabs(), ...(Object.values(db.monsters).some((m) => String(m.wave) === 'hybrid' && (m.sub || 'unknown') === 'unknown') ? [{ id: 'unknown', label: '？？？(レア)' }] : [])];
  if (mode === 'kind') return CARD_DEX_KINDS;
  return CARD_DEX_TABS;
};
const cardDexListOf = (db, mode, tab, all = cardDexAll(db)) => {
  if (mode === 'species') return all.filter((no) => cardDexSpeciesOf(db, no) === tab);
  if (mode === 'sub') return all.filter((no) => cardDexSubOf(db, no) === tab);
  if (mode === 'kind') return all.filter((no) => (tab === 'mon' ? !!cardMonsterOf(db, no) : !cardMonsterOf(db, no) && !!cardOf(db, no) && cardDeckFilterOk(cardOf(db, no), tab)));
  return cardDexList(db, tab);
};
// カードの番号 → 入っている弾(いちばん早い弾。どの弾にも入らない混血は 'hybrid')。
//   血統別・種類別で「どの弾に入っているか」を見出しで出す・詳しい画面にも出す(2026-10-29 社長「血統別とかにしたときに、どの弾に入っているかを見れるように」・案B)
const cardDexPackMap = (db) => {
  const out = {};
  CARD_PACKS.forEach((p) => { const a = cardPackAllCards(db, p); [...a.monsters, ...a.cards].forEach((no) => { if (!out[no]) out[no] = String(p.no); }); });
  Object.values(db.monsters).forEach((m) => { if (String(m.wave) === 'hybrid' && !out[m.no]) out[m.no] = 'hybrid'; });
  return out;
};
const cardDexPackLabel = (k) => (k === 'hybrid' ? '混血(パックには入らない)' : k ? `第${k}弾パック` : 'そのほか');
// 見出しの色(弾ごと。混血・そのほかは灰)
const CARD_DEX_PACK_TONE = Object.freeze({ 1: 'bg-amber-600', 2: 'bg-emerald-600', 3: 'bg-blue-600', 4: 'bg-purple-600', 5: 'bg-pink-600', 6: 'bg-red-600', 7: 'bg-teal-600', 8: 'bg-yellow-600' });
const CARD_DEX_UNIT = Object.freeze({ pack: 'このパック', species: 'この血統', sub: 'このサブ血統', kind: 'この種類' });
// サブ血統別の見出し: 純血(主も副もこの血統)・混血(副血統がこの血統。主血統はちがう)
//   副血統が ？？？ の子は、めずらしい種(レア)という意味(2026-10-30 社長)
const cardDexSubHead = (k, label, tab) => (k === 'pure' ? `純血(主も副も${label})` : tab === 'unknown' ? '副血統が ？？？ のモンスターは、めずらしい種(レア)です' : `混血(副血統が${label})`);
const CardDex = ({ db, collection, onBack }) => {
  const [mode, setMode] = useState('pack');
  const [tabs, setTabs] = useState({ pack: '1', species: CARD_PACKS[0].species[0], sub: CARD_PACKS[0].species[0], kind: 'mon' });
  const [show, setShow] = useState('all');
  const [detail, setDetail] = useState(null);
  const press = useCardLongPress((no) => setDetail(no));
  const col = collection || {};
  const all = useMemo(() => cardDexAll(db), [db]);
  const packMap = useMemo(() => cardDexPackMap(db), [db]);
  const spName = useMemo(() => Object.fromEntries(cardDexTabsOf(db, 'species').map((x) => [x.id, x.label])), [db]); // 血統 → 名前(サブ血統別の混血の札に「主 ◯◯」)
  const tabList = useMemo(() => cardDexTabsOf(db, mode).map((t) => ({ ...t, list: cardDexListOf(db, mode, t.id, all) })), [db, mode, all]);
  const tab = tabs[mode];
  const curTab = tabList.find((t) => t.id === tab) || tabList[0] || { list: [] };
  const list = curTab.list;
  const shown = list.filter((no) => (show === 'have' ? col[no] > 0 : show === 'miss' ? !(col[no] > 0) : true));
  const haveIn = (arr) => arr.filter((no) => col[no] > 0).length;
  // 弾ごとの見出しでまとめる(血統別・種類別)。一覧の並びと、詳しい画面の ◀ ▶ の送る順を同じにする
  //   サブ血統別は、弾ではなく「純血」「混血」でまとめる
  const dexKeyOf = (no) => (mode === 'sub' ? (cardDexIsPure(db, no) ? 'pure' : 'mix') : packMap[no] || '');
  const dexKeyOrder = (k) => (k === 'pure' ? 0 : k === 'mix' ? 1 : k === 'hybrid' ? 900 : k ? Number(k) : 999);
  const dexKeys = mode === 'pack' ? [''] : [...new Set(shown.map(dexKeyOf))].sort((a, b) => dexKeyOrder(a) - dexKeyOrder(b));
  const navOrder = mode === 'pack' ? shown : dexKeys.flatMap((k) => shown.filter((no) => dexKeyOf(no) === k));
  const navAt = detail ? navOrder.indexOf(detail) : -1;
  // 詳しい画面で となりのカードへ送る(2026-10-29 社長「◀ ▶ を足して」)。いまの見かた・タブ・全部/持っている/まだ の並びで送る
  const detailNav = navAt >= 0 && navOrder.length > 1 ? {
    pos: `${navAt + 1} / ${navOrder.length}`,
    onPrev: navAt > 0 ? () => setDetail(navOrder[navAt - 1]) : null,
    onNext: navAt < navOrder.length - 1 ? () => setDetail(navOrder[navAt + 1]) : null,
  } : null;
  const chip = (on) => `shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-black ${on ? 'bg-amber-300 text-slate-950' : 'border border-white/20 bg-slate-900 text-slate-300'}`;
  const unit = curTab.label || CARD_DEX_UNIT[mode];   // 選んでいるタブの名前(「第1弾 1/59」)。2026-10-26 カゲあつくんの通しの点検
  // 選んでいる札を見える所へ(見かたを替えたとき、前の見かたの横の位置が残って選んだ札が隠れていた)
  const tabRow = useRef(null);
  //   ★scrollIntoView は使わない(縦にも動いて画面ごとずれる。viewport-height-check)。列の横の位置だけを動かす
  useEffect(() => {
    try {
      const row = tabRow.current; const el = row && row.querySelector('[aria-pressed="true"]');
      if (!el) return;
      if (el.offsetLeft < row.scrollLeft) row.scrollLeft = el.offsetLeft - 8;
      else if (el.offsetLeft + el.offsetWidth > row.scrollLeft + row.clientWidth) row.scrollLeft = el.offsetLeft + el.offsetWidth - row.clientWidth + 8;
    } catch (_) { /* 古い端末は動かさない */ }
  }, [mode, tab]);
  return (
    <div data-mh-screen data-card-dex className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="カード図鑑" accent="text-amber-200" onBack={onBack}/>
      <div className="mb-1.5 shrink-0 rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-[12px] font-bold text-slate-300">
        集めた種類 <b data-card-dex-total className="text-[15px] text-amber-200">{haveIn(all)}</b> / {all.length}
        <span data-card-dex-part className="ml-2 text-slate-400">({unit} {haveIn(list)} / {list.length})</span>
      </div>
      <ScreenTabs value={mode} onChange={(m) => { setMode(m); }} items={CARD_DEX_MODES.map((t) => ({ id: t.id, label: t.label }))}/>
      {/* 見かたの中の札は1列で横に流す(横の画面でも折り返さない。血統別の24個を折り返すと左の列からはみ出し、下の「全部・持っている・まだ」が画面の外に出た)。札ごとに集めた数を出す
          ★mh-scroll を付けない。横画面では「mh-scroll の付いた子」を右の列いっぱいの一覧として置くので、札が一覧に重なって押せなくなった(2026-10-26 見回り) */}
      <div key={mode} ref={tabRow} data-card-dex-tabs={mode} className="relative mb-1 flex shrink-0 gap-1 overflow-x-auto pb-1 pr-6" style={{ WebkitMaskImage: 'linear-gradient(90deg,#000 85%,transparent)', maskImage: 'linear-gradient(90deg,#000 85%,transparent)' }}>
        {tabList.map((t) => (
          <button key={t.id} type="button" data-card-dex-tab={t.id} aria-pressed={t.id === tab} onClick={() => setTabs((v) => ({ ...v, [mode]: t.id }))} className={chip(t.id === tab)}>
            {t.label}<span className={`ml-1 text-[10px] ${t.id === tab ? 'text-slate-800' : 'text-slate-500'}`}>{haveIn(t.list)}/{t.list.length}</span>
          </button>
        ))}
      </div>
      <div className="mb-1.5 flex shrink-0 gap-1">
        {[['all', '全部'], ['have', '持っている'], ['miss', 'まだ']].map(([k, label]) => <button key={k} type="button" data-card-dex-show={k} onClick={() => setShow(k)} className={chip(show === k)}>{label}</button>)}
      </div>
      <div className={`${SCREEN_LIST_CLASS} pb-2`}>
        {shown.length ? (
          <div className="space-y-2">
            {/* 血統別・種類別は、弾ごとの見出し(「第2弾パック 8/16」)でまとめる。パック別は弾がひとつなので見出しを出さない(2026-10-29 社長・案B) */}
            {(() => {
              return dexKeys.map((k) => {
                const part = mode === 'pack' ? shown : shown.filter((no) => dexKeyOf(no) === k);
                const inTab = mode === 'pack' ? list : list.filter((no) => dexKeyOf(no) === k);
                return (
                  <section key={k || 'all'} data-card-dex-group={k || undefined}>
                    {mode !== 'pack' && <div data-card-dex-head={k} className={`mb-1 flex items-center rounded-lg px-2 py-0.5 text-[12px] font-black text-white ${mode === 'sub' ? (k === 'pure' ? 'bg-amber-700' : 'bg-indigo-600') : CARD_DEX_PACK_TONE[k] || 'bg-slate-600'}`}>{mode === 'sub' ? cardDexSubHead(k, curTab.label, curTab.id) : cardDexPackLabel(k)}<span className="ml-auto text-[11px]">{haveIn(inTab)}/{inTab.length}</span></div>}
                    <div className="grid grid-cols-4 gap-1.5">
                      {part.map((no) => {
              const c = cardOf(db, no); const m = c ? null : cardMonsterOf(db, no);
              const have = col[no] || 0;
              const name = c ? c.name : m ? m.name : no; // キラ・別絵キラは札で出す(名前が2〜3行になっていた)
              const rare = m && m.variant ? (/別絵/.test(m.variant) ? '★レアキラ' : /キラ/.test(m.variant) ? '★キラ' : m.variant) : '';
              return (
                <button key={no} type="button" data-card-dex-tile={no} data-card-dex-have={have} {...press(no, () => setDetail(no))} className={`relative flex flex-col items-center rounded-lg bg-white/5 p-0.5 text-center active:scale-95 ${rare && /キラ/.test(rare) ? 'ring-2 ring-amber-300' : ''}`} style={{ WebkitUserSelect: 'none', userSelect: 'none' }}>
                  <CardShine kind={have ? cardShineOf(db, no) : null} className="w-full rounded-[5px]"><img src={CARD_IMG(c ? c.img : m ? m.img : no)} alt={name} loading="lazy" draggable={false} className={`aspect-[5/7] w-full rounded-[5px] object-cover ${have ? '' : 'brightness-[.45] saturate-[.6]'}`}/></CardShine>
                  {/* 持っている枚数(緑)/ まだ(灰)。どのカードにも出す */}
                  <span data-card-dex-count={have} className={`absolute right-0.5 top-0.5 rounded-md px-1 text-[10px] font-black ${have > 0 ? 'bg-emerald-400 text-emerald-950' : 'bg-slate-700 text-slate-200'}`}>{have > 0 ? `×${have}` : 'まだ'}</span>
                  {c && !c.ready && <span className="absolute left-0.5 top-0.5 rounded-md bg-slate-600 px-1 text-[9px] font-black text-white">準備中</span>}
                  {rare && <span data-card-dex-rare className="absolute left-0.5 top-0.5 rounded-md bg-amber-400 px-1 text-[9px] font-black text-slate-950">{rare}</span>}
                  <CardNameFit name={name} className={`mt-0.5 font-bold leading-tight ${have ? 'text-slate-100' : 'text-slate-500'}`}/>
                  <span data-card-dex-no className="text-[9px] font-bold text-slate-500">No.{(c && c.dispNo) || (m && m.dispNo) || no}</span>
                  {mode === 'sub' && m && String(m.wave) === 'hybrid' && m.main && <span data-card-dex-main={m.main} className="text-[9px] font-bold text-indigo-200">主 {spName[m.main] || m.main}</span>}
                </button>
              );
                      })}
                    </div>
                  </section>
                );
              });
            })()}
          </div>
        ) : <ScreenEmpty emoji="🃏" lines={[show === 'have' ? `${unit}のカードはまだ持っていません` : `${unit}は全部集まっています`]}/>}
      </div>
      {detail && <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)} dexInfo={{ pack: cardDexPackLabel(packMap[detail]), have: col[detail] || 0 }} nav={detailNav}/>}
    </div>
  );
};

// ==================== ルールの画面(区切り2) ====================
// 文は 88-card-rules.jsx の CARD_RULE_PAGES(正本は RULES_SOURCE.md)。練習試合のやり直しもここから(ドラの D20)
// 「」で囲んだ言葉は途中で折らない(「全モンスター」が「全/モンスター」と折れていた。言葉の切れ目を探す jaWrap は「全」と「モンスター」を別の言葉と見る)
// 《》で囲んだ言葉も途中で折らない(《》は画面には出さない)。jaWrap が「準備中」を「準備/中」、「出やすい」を「出/やすい」と分けるため(カゲあつくんの確認)
const cardRuleLine = (t) => String(t).split(/(「[^」]*」|《[^》]*》)/).map((seg, i) => (/^「/.test(seg) ? <span key={i} className="whitespace-nowrap">{seg}</span>
  : /^《/.test(seg) ? <span key={i} className="whitespace-nowrap">{seg.slice(1, -1)}</span> : <React.Fragment key={i}>{jaWrap(seg)}</React.Fragment>));
const CardRules = ({ onBack, onTutorial }) => (
  <div data-mh-screen data-card-rules className={SCREEN_SHELL_CLASS}>
    <ScreenHead title="ルール" accent="text-amber-200" onBack={onBack}/>
    <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-2`}>
      {CARD_RULE_PAGES.map((pg, no) => (
        <div key={pg.id} data-card-rule={pg.id} className={SCREEN_PANEL_CLASS}>
          <div data-card-rule-no={no + 1} className="text-[16px] font-black leading-tight text-amber-200">{pg.title}</div>
          <ul className="mt-1 space-y-0.5">
            {pg.lines.map((t, i) => <li key={i} className="flex gap-1 text-[13px] font-bold leading-normal text-slate-100" style={JA_WRAP_STYLE}><span className="shrink-0 text-amber-300">・</span><span>{cardRuleLine(t)}</span></li>)}
          </ul>
        </div>
      ))}
    </div>
    <div className={SCREEN_FOOTER_CLASS}>
      <PlateButton wide data-card-tutorial-again gain="5つの決まりをおさらい" onClick={() => { Audio_.fgSe.tap(); onTutorial(); }}>練習試合をもう1度</PlateButton>
    </div>
  </div>
);

// ==================== パックの絵(社長「パックの絵に出る奴らをいい感じにのせて」台帳 #3503) ====================
// 新しい画像ファイルは作らない。弾の色の袋に、その弾で出るモンスターの立ち絵(84 の cardMonArt)を5体まで並べて描く。
// 立ち絵の無い子は並べない(カードの絵を貼ると浮く。2026-10-26 社長「立ち絵ないやつはパケ画像にいれなくていいよ」)。1〜4体のときは、その数で左右がそろう形に並べる
// torn … 上のふち(ちぎれる所)を描かない(パックを開ける画面で、ちぎれた帯を別に飛ばすとき)
const cardPackMonsters = (db, pack, n = 5) => {
  const seen = new Set();
  const list = Object.values(db.monsters).filter((m) => cardPackIdOf(db, m.no) === pack.id && !m.variant && m.ready !== false && !!cardMonArt(m) && !seen.has(m.species) && seen.add(m.species));
  if (list.length <= n) return list;
  const step = list.length / n;
  return Array.from({ length: n }, (_, k) => list[Math.floor(k * step)]);
};
// 後ろの4体は左右へ広げ、奥の2体は高い所から顔を出す(真ん中の1体と重なって顔が隠れないように。#3503 カゲあつくん)
const CARD_PACK_SLOTS = Object.freeze([
  { left: '-12%', w: '44%', h: '44%', b: '31%', z: 1, o: .92 }, { right: '-12%', w: '44%', h: '44%', b: '31%', z: 1, o: .92 },
  { left: '-6%', w: '46%', h: '48%', b: '10%', z: 2, o: 1 }, { right: '-6%', w: '46%', h: '48%', b: '10%', z: 2, o: 1 },
  { left: '50%', w: '62%', h: '58%', b: '2%', z: 3, o: 1, center: true },
]);
// 立ち絵が5体に足りない弾の並べ方(数ごと。左右がそろうように)
const CARD_PACK_FEW_SLOTS = Object.freeze({
  1: [{ left: '50%', w: '84%', h: '66%', b: '6%', z: 3, o: 1, center: true }],
  2: [{ left: '-4%', w: '62%', h: '60%', b: '8%', z: 2, o: 1 }, { right: '-4%', w: '62%', h: '60%', b: '8%', z: 3, o: 1 }],
  3: CARD_PACK_SLOTS.slice(2),
  4: [CARD_PACK_SLOTS[0], CARD_PACK_SLOTS[1], { left: '-2%', w: '54%', h: '54%', b: '8%', z: 2, o: 1 }, { right: '-2%', w: '54%', h: '54%', b: '8%', z: 3, o: 1 }],
});
// スターターキットの箱の色(キットごと)。パックと同じ作りの絵に、キットのモンスター3体とキットの名前を出す
const CARD_STARTER_BOX_COLOR = Object.freeze({ speed: '#2f7fe0', powerful: '#ef4444', miracle: '#e0a420' });
const CardPackArt = ({ db, pack, kit = null, width = 200, torn = false, className = '' }) => {
  // ブースターパックは、社長の描いた袋の絵(2026-10-31。data/images/images-ally.js の CARD_PACK_ART_IMGS)を出す。
  //   幅100px 未満の所(マーケットの一覧)は、真ん中を切り出した絵(thumb)にして「第◯弾」の字を読めるようにする。
  //   torn(開ける画面でちぎれた帯を飛ばすとき)は、袋の上のふちを隠す。スターターキットは今までどおり下の描き方
  const art = !kit && pack && typeof CARD_PACK_ART_IMGS !== 'undefined' ? CARD_PACK_ART_IMGS[pack.id] : null;
  if (art) {
    // 袋のふちぎりぎりで切り出し、袋の外を透けさせた絵(縦横比 1.631・社長「ふちぎりぎりにして、いらないとこは透過」)。
    //   透けた所に箱の影が出ないよう、影は袋の形に沿う drop-shadow にする。
    //   幅100px 未満の所(マーケットの一覧)は、同じ袋の全体を小さくした絵(thumb)。真ん中だけを切り出すと字やモンスターの頭が切れるので、
    //   袋を丸ごと出す(2026-10-31 社長)
    const small = width < 100;
    return (
      <div data-card-pack-art={pack.id} data-card-pack-art-img={small ? 'thumb' : 'full'} className={`relative ${className}`} style={{ width, height: Math.round(width * 1.631) }}>
        <img src={small ? art.thumb : art.full} alt={pack.name} draggable={false} className={`h-full w-full object-contain ${small ? 'drop-shadow-[0_3px_5px_rgba(0,0,0,.55)]' : 'drop-shadow-[0_10px_18px_rgba(0,0,0,.55)]'}`} style={torn ? { clipPath: 'inset(8% 0 0 0)' } : undefined}/>
      </div>
    );
  }
  const mons = kit ? kit.monsters.map((no) => cardMonsterOf(db, no)).filter(Boolean) : cardPackMonsters(db, pack);
  // 真ん中を最後に(いちばん手前)。並べる順: 奥の左右 → 中の左右 → 真ん中
  const order = mons.length >= 5 ? [mons[0], mons[4], mons[1], mons[3], mons[2]] : mons;
  const slots = mons.length >= 5 ? CARD_PACK_SLOTS : (CARD_PACK_FEW_SLOTS[mons.length] || []);
  const h = Math.round(width * 1.48);
  const label = kit ? kit.name : `第${pack.no}弾`;
  const color = kit ? (CARD_STARTER_BOX_COLOR[kit.id] || '#64748b') : pack.color;
  return (
    <div data-card-pack-art={kit ? `starter-${kit.id}` : pack.id} className={`relative overflow-hidden rounded-[14px] border-[3px] border-white/85 shadow-2xl ${className}`} style={{ width, height: h, background: `linear-gradient(165deg, ${color} 0%, ${color} 38%, #0b1020 100%)` }}>
      <div aria-hidden="true" className="absolute inset-0 opacity-35" style={{ background: `repeating-conic-gradient(from 0deg at 50% 62%, rgba(255,255,255,.55) 0 6deg, transparent 6deg 18deg)` }}/>
      <div aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(115deg, transparent 30%, rgba(255,255,255,.28) 45%, transparent 60%)' }}/>
      {!torn && <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[7%]" style={{ background: 'repeating-linear-gradient(90deg, rgba(255,255,255,.9) 0 6px, rgba(255,255,255,.45) 6px 12px)' }}/>}
      {order.map((m, k) => {
        const sl = slots[k]; const src = cardMonArt(m);
        return <img key={m.no} src={src} alt="" aria-hidden="true" draggable={false} className="absolute object-contain object-bottom drop-shadow-[0_4px_6px_rgba(0,0,0,.6)]"
          style={monsterArtStyle(src, { width: sl.w, height: sl.h, bottom: sl.b, zIndex: sl.z, opacity: sl.o, ...(sl.center ? { left: sl.left, transform: 'translateX(-50%)' } : sl.left ? { left: sl.left } : { right: sl.right }) }, "absolute object-contain object-bottom drop-shadow-[0_4px_6px_rgba(0,0,0,.6)]")}/>;
      })}
      <div className="absolute inset-x-0 top-[9%] z-[5] text-center">
        <div className="font-black leading-none text-white" style={{ fontSize: Math.round(width * (kit ? 0.078 : 0.2)), whiteSpace: kit ? 'nowrap' : undefined, WebkitTextStroke: `${Math.max(2, Math.round(width / (kit ? 80 : 50)))}px #111`, paintOrder: 'stroke fill', textShadow: '0 4px 0 rgba(0,0,0,.45)' }}>{label}</div>
        <div className="mt-1 font-black tracking-wider text-white/90" style={{ fontSize: Math.round(width * 0.075), textShadow: '0 2px 2px rgba(0,0,0,.7)' }}>MFバトルカード</div>
      </div>
      <div className="absolute inset-x-[18%] bottom-[3%] z-[6] rounded-full bg-black/55 py-0.5 text-center font-black text-white" style={{ fontSize: Math.round(width * 0.07) }}>{kit ? 'スターターキット' : 'ブースターパック'}</div>
    </div>
  );
};

// ==================== パックを開ける画面(区切り2・CARD_PACK_OPEN) ====================
// マーケットの「MFバトルカード」の売り場で買ったら、ここへ来る(買うのと保存は 60-app。この部品は見せるだけ)
// result: { packId, packs:[[{ no, slot, rarity, dup, point }…]…], dupPoint, cost }
// 演出(社長「派手に」台帳 #3503): パックをタップ → 上の帯がちぎれて飛び、光があふれる → カードが配られる → タップで1枚ずつ裏返る(音)
//   破れた所から光の柱が立ち、画面が一瞬白く光ってからカードが配られる(カゲあつくん「開ける瞬間を大きく」)
//   キラ・別絵キラは、めくる前から裏が光って揺れる。めくると真ん中へ大きく出て少し止まり、並びへ戻る(タップで早く戻せる)
//   別絵キラはキラより1段上の虹色の光(レア度の差が見て分かるように)。「全部めくる」も1枚ずつ順にめくり、キラ以上では止まる
//   音は今ある効果音(Audio_.se の special・card・crit・levelUp・fusion)
const CARD_RARITY_LABEL = Object.freeze({ normal: '', kira: 'キラ', alt: 'レアキラ' });
const CARD_PACK_TEAR_MS = 1150;   // 破れる → 光の柱 → 白く光る → 配る
const CARD_PACK_SPOT_MS = 1500;   // キラ以上を真ん中に出しておく長さ(このあと並びへ戻る)
const CARD_PACK_SPOT_BACK_MS = 320;
// パックを開ける演出・強め(2026-10-31 社長「速度感は案Aだけど、もっと演出は強く」→ 案A'「これで入れて」。見本 docs/progress/card-pack-fx)。
//   キラ以上は、裏のまま光が 白 → 金(→ 虹)と段を上がってからめくれる。段ごとに画面がふるえて光がはじける。
//   「キラ!」「レアキラ!!」の札を大きく、レアキラは画面いっぱいの虹の光・虹の光の柱・紙吹雪。破るときは中のいちばん良いカードの色で一瞬光る。
//   確率・中身は変えない(見た目だけ)。カードのオプション「パックを開ける演出」で切れる(保存は mh_card_pack_fx_v1 の 'ON'/'OFF'。無い人は ON)
const CARD_PACK_FX_KEY = 'mh_card_pack_fx_v1';
const cardPackFxOn = () => { try { return localStorage.getItem(CARD_PACK_FX_KEY) !== 'OFF'; } catch (e) { return true; } };
const cardPackFxSet = (on) => { try { localStorage.setItem(CARD_PACK_FX_KEY, on ? 'ON' : 'OFF'); } catch (e) {} };
const CARD_PACK_CLIMB_MS = 500;        // 光が1段上がる間
const CARD_PACK_SPOT_ALT_FX_MS = 2000; // 強めのときの、別絵キラを真ん中に出しておく長さ
const CARD_PACK_CLIMB = Object.freeze([['#ffffff', 150], ['#facc15', 210], ['#f472b6', 280]]); // 段ごとの光の色と、はじける大きさ(px)
const CARD_PACK_CONFETTI_COLORS = Object.freeze(['#f87171', '#facc15', '#4ade80', '#60a5fa', '#c084fc', '#ffffff']);
// 画面のふるえ(lv 1〜3)。動きを減らす設定の人には出さない
const cardPackQuake = (el, lv) => {
  if (!el || typeof el.animate !== 'function') return;
  try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  const a = [0, 3, 6, 10][lv] || 3;
  el.animate([{ transform: 'none' }, { transform: `translate(${-a}px, ${a / 2}px)` }, { transform: `translate(${a}px, ${-a / 2}px)` }, { transform: `translate(${-a * 0.7}px, ${-a / 3}px)` }, { transform: `translate(${a / 2}px, ${a / 3}px)` }, { transform: 'none' }],
    { duration: 220 + lv * 90, easing: 'linear' });
};
// 手に伝わるふるえ(対応する端末だけ。強めのときだけ。動きを減らす設定の人には出さない)。ms は数か、間をあけた並び
const cardPackBuzz = (ms) => {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    navigator.vibrate(ms);
  } catch (e) { /* ふるえなくても続ける */ }
};
// 「格上げ」の見せ方(2026-11-11 社長)。キラ以上の約3割は、めくる前の裏が光らずふつうのカードに見え、タップで 白 → 金 → 虹 と格が上がる。
//   どれが格上げに見えるかは位置だけで決める(抽選や中身は変えない)。ふつうのカードが格上がりに見えることはない
const cardPackSurprise = (c, i, pi) => !!c && c.rarity !== 'normal' && ((pi * 3 + i * 5 + (c.rarity === 'alt' ? 1 : 0)) % 10 < 3);
// 紙吹雪(強めのとき)。n 枚を降らせ、again があれば少し遅れてもう1回。数と置き場所は出したときに1回だけ決める
const CardPackConfetti = ({ n, again = 0 }) => {
  const [bits] = useState(() => Array.from({ length: n + again }, (_, i) => ({
    x: Math.random() * 100, d: (i < n ? 0 : 0.7) + Math.random() * 0.6, c: CARD_PACK_CONFETTI_COLORS[i % CARD_PACK_CONFETTI_COLORS.length], r: Math.random() * 360, w: 6 + Math.random() * 4,
  })));
  return <div aria-hidden="true" data-card-pack-confetti={bits.length} className="mh-pack-confetti">{bits.map((b, i) => <i key={i} style={{ left: `${b.x}%`, background: b.c, animationDelay: `${b.d}s`, width: b.w, transform: `rotate(${b.r}deg)` }}/>)}</div>;
};
// 全画面の一新の印(homeRefreshOn())が入の端末では、袋を切る新しい画面(87-card-pack-stone.jsx)を出す
const CardPackOpen = (props) => (cardPackStoneOn() ? <CardPackOpenStone {...props}/> : <CardPackOpenClassic {...props}/>);
const CardPackOpenClassic = ({ db, result, onDone }) => {
  const [pi, setPi] = useState(0);
  const [phase, setPhase] = useState('closed'); // closed → tearing → open
  const [flipped, setFlipped] = useState([]);
  const [flash, setFlash] = useState(null); // { n, rarity }
  const [spot, setSpot] = useState(null);   // { i, rarity, leaving } 真ん中へ大きく出しているキラ以上
  const [detail, setDetail] = useState(null);
  const [showList, setShowList] = useState(false); // スターターキット: 開けたあとの「入っていたカード」の一覧(社長 案B)
  const timers = useRef([]);
  // 演出・強め(案A')。開いたときの設定のまま最後まで(途中で変えない)。climb … { i, k, n } いま光が段を上がっているカード
  const [fx] = useState(cardPackFxOn);
  const [climb, setClimb] = useState(null);
  const rootRef = useRef(null);
  // 鳴らした効果音の記録(data-card-pack-se。実機の音の確かめと、ブラウザ検査でキラの音を鳴らしたかを見る)
  const [seLog, setSeLog] = useState([]);
  const se = (name) => { try { Audio_.fgSe[name](); } catch (e) {} setSeLog((l) => [...l.slice(-40), name]); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // カードを並べる所の高さ。背の低い画面(横画面 844×390 など)では、2段とまとめの字が収まる幅までカードを小さくする
  //   (前は上の段の上が切れて「NEW」が見えなかった。2026-10-27 パックの見回り)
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
    return () => { if (ro) ro.disconnect(); window.removeEventListener('resize', on); };
  }, []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  const press = useCardLongPress((no) => setDetail(no));
  // スターターキット(result.kitId)も同じ画面で開ける。破るのは最初の束だけで、2束目からはそのまま配る(2026-10-27 社長)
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
    if (fx) { cardPackQuake(rootRef.current, 1); later(() => cardPackQuake(rootRef.current, 2), 640); cardPackBuzz(omen ? [30, 40, 30] : 20); }
    // 中にレアキラがあるときは、破る前の「溜め」を少し長く(キラ +0.25秒・レアキラ +0.5秒。見た目だけ)
    later(() => setPhase('open'), CARD_PACK_TEAR_MS + (fx ? (omen === 'alt' ? 500 : omen === 'kira' ? 250 : 0) : 0));
  };
  const spotOff = () => {
    setSpot((sp) => (sp && !sp.leaving ? { ...sp, leaving: true } : sp));
    later(() => setSpot(null), CARD_PACK_SPOT_BACK_MS);
  };
  // 強めのとき、キラ以上がめくれる前に光が上がる段の数(キラ 2・別絵キラ 3)と、真ん中に出しておく長さ
  const climbSteps = (c) => (fx && c && c.rarity !== 'normal' ? (c.rarity === 'alt' ? 3 : 2) : 0);
  const spotMs = (c) => (fx && c && c.rarity === 'alt' ? CARD_PACK_SPOT_ALT_FX_MS : CARD_PACK_SPOT_MS);
  const turn = (i) => {
    se('card');
    setClimb(null);
    setFlipped((f) => (f.includes(i) ? f : [...f, i]));
    const c = cards[i];
    if (c && c.rarity !== 'normal') {
      later(() => {
        setFlash((x) => ({ n: ((x && x.n) || 0) + 1, rarity: c.rarity }));
        setSpot({ i, rarity: c.rarity, leaving: false });
        se('crit'); if (c.rarity === 'alt') se('fusion'); else se('levelUp');
        if (fx) { cardPackQuake(rootRef.current, c.rarity === 'alt' ? 3 : 2); cardPackBuzz(c.rarity === 'alt' ? [60, 40, 60, 40, 120] : [50, 30, 50]); }
      }, 380);
      later(spotOff, 380 + spotMs(c));
    }
  };
  const reveal = (i) => {
    const steps = climbSteps(cards[i]);
    if (!steps) { turn(i); return; }
    for (let k = 0; k < steps; k++) {
      later(() => { setClimb((x) => ({ i, k, n: ((x && x.n) || 0) + 1 })); se('tap'); cardPackQuake(rootRef.current, k + 1); cardPackBuzz(15 + k * 15); }, k * CARD_PACK_CLIMB_MS);
    }
    later(() => turn(i), steps * CARD_PACK_CLIMB_MS);
  };
  const flip = (i) => { if (flipped.includes(i) || phase !== 'open' || spot || climb) return; reveal(i); };
  // 1枚ずつ順に。キラ以上は真ん中に出している間だけ次を待つ
  const flipAll = () => {
    if (spot || climb) return;
    let at = 0;
    cards.map((_, i) => i).filter((i) => !flipped.includes(i)).forEach((i) => {
      later(() => reveal(i), at);
      at += cards[i].rarity !== 'normal' ? climbSteps(cards[i]) * CARD_PACK_CLIMB_MS + 380 + spotMs(cards[i]) + CARD_PACK_SPOT_BACK_MS + 120 : 140;
    });
  };
  // 2パック目以降も1パック目と同じく、自分でめくる(2026-11-14 社長「5パック買いで2パック目以降が勝手にめくれる」で、自動めくりをやめた)
  const skipAll = () => { timers.current.forEach(clearTimeout); timers.current = []; se('card'); setSpot(null); setClimb(null); setFlipped(cards.map((_, i) => i)); };
  const next = () => { Audio_.fgSe.tap(); timers.current.forEach(clearTimeout); timers.current = []; setPi((x) => x + 1); setPhase(kit ? 'open' : 'closed'); setFlipped([]); setSpot(null); setClimb(null); };
  // 破るときに一瞬光る色(中のいちばん良いカード。強めのときだけ)
  const omen = fx ? (cards.some((c) => c.rarity === 'alt') ? 'alt' : cards.some((c) => c.rarity === 'kira') ? 'kira' : null) : null;
  const packPoint = cards.reduce((a, c) => a + (c.point || 0), 0);
  // 背の高い画面では3列にしてカードを大きく見せる(4列だと小さく、下が大きく空いた。V7)。背の低い画面は4列のまま
  const cols = cards.length > 4 && !(typeof window !== 'undefined' && window.innerHeight >= 760) ? 4 : 3;
  const rows = Math.ceil(cards.length / cols);
  // 1段ぶんの高さ = カード(幅×7/5) + 名前と隙間(24px)。下のまとめ(2行ぶん 44px)と下の余白(8px)も取っておく
  const gridMaxW = listH > 0 ? Math.max(200, Math.floor((((listH - 52) / rows - 24) * 5) / 7 * cols + 8 * (cols - 1) + 8)) : null;
  // 真ん中に大きく出すキラ以上: 背の低い画面では、カードと「キラ!」の札が画面に収まる大きさにする(横画面ではみ出していた)
  const spotW = `min(62vw, 260px, ${Math.max(140, Math.floor((((typeof window !== 'undefined' ? window.innerHeight : 844) - 120) * 5) / 7))}px)`;
  return (
    <div ref={rootRef} data-mh-screen data-card-pack-open data-card-pack-phase={phase} data-card-pack-fx={fx ? 'on' : 'off'} data-card-pack-se={seLog.join(',')} className={SCREEN_SHELL_CLASS}>
      <ScreenHead title={kit ? kit.name : pack.name} accent="text-amber-200" note={result.packs.length > 1 ? (kit ? `${pi + 1} / ${result.packs.length}(${pi === 0 ? 'モンスター' : '技カード'})` : `${pi + 1} / ${result.packs.length}パック`) : ''}/>
      <div ref={listRef} className={`${SCREEN_LIST_CLASS} relative flex flex-col items-center justify-center overflow-hidden pb-2`}>
        {showList && kit ? (
          // 開けたあとの一覧(2026-10-27 社長 案B)。売り場の「中身を見る」と同じ並べ方で、押すとくわしく見られる
          <div data-card-pack-starter-list className="h-full min-h-0 w-full self-stretch overflow-y-auto px-1 pb-2">
            <p className="mb-1 text-center text-[12px] font-black text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(`「${kit.name}」に入っていたカード(${kit.monsters.length + kit.cards.length}枚)`)}</p>
            <CardShopHead>モンスター({kit.monsters.length}枚)</CardShopHead>
            <CardShopGrid db={db} rows={kit.monsters.map((no) => ({ no, rarity: cardMonRarity(cardMonsterOf(db, no)) }))} collection={false} onTap={setDetail}/>
            <CardShopHead>技カード({kit.cards.length}枚・{new Set(kit.cards).size}種類)</CardShopHead>
            <CardShopGrid db={db} rows={[...new Set(kit.cards)].map((no) => ({ no, count: kit.cards.filter((x) => x === no).length }))} collection={false} onTap={setDetail}/>
          </div>
        ) : phase !== 'open' ? (
          <button type="button" data-card-pack-tear onClick={tear} className={`relative ${phase === 'closed' ? 'mh-pack-idle' : 'mh-pack-shake'}`} aria-label="パックを開ける">
            <div className={phase === 'tearing' ? 'mh-pack-drop' : ''}><CardPackArt db={db} pack={pack} kit={kit} width={210} torn={phase === 'tearing'}/></div>
            {phase === 'tearing' && <div aria-hidden="true" className="mh-pack-strip absolute inset-x-0 top-0 h-[7%] rounded-t-[14px]" style={{ background: 'repeating-linear-gradient(90deg, rgba(255,255,255,.95) 0 6px, rgba(255,255,255,.5) 6px 12px)' }}/>}
            {phase === 'tearing' && <div aria-hidden="true" className="mh-pack-pillar"/>}
            {phase === 'tearing' && <div aria-hidden="true" className="mh-pack-burst"/>}
            {phase === 'tearing' && omen && <div aria-hidden="true" data-card-pack-omen={omen} className={`mh-pack-omen mh-pack-omen-${omen}`}/>}
            {phase === 'closed' && <span aria-hidden="true" className="absolute inset-x-0 -bottom-9 animate-bounce text-center text-[20px] leading-none text-white/80">▼</span>}
          </button>
        ) : (
          <div data-card-pack-grid className={`grid w-full gap-2 ${cols === 4 ? 'grid-cols-4' : 'grid-cols-3'} px-1`} style={gridMaxW ? { maxWidth: gridMaxW } : undefined}>
            {cards.map((c, i) => {
              const on = flipped.includes(i);
              const card = cardOf(db, c.no); const m = card ? null : cardMonsterOf(db, c.no);
              const name = card ? card.name : m ? m.name : c.no;
              const rare = c.rarity !== 'normal';
              const cl = climb && climb.i === i ? climb : null;
              const sur = fx && cardPackSurprise(c, i, pi);
              // めくる前の裏の光: 格上げに見せる札は光らない → 段が上がるごとに 金(キラ) → 虹(レアキラ) と光り出す。ほかは今までどおり最初から光る
              const backRar = !rare || on ? null : sur ? (cl ? (cl.k >= 2 ? 'alt' : cl.k >= 1 ? 'kira' : null) : null) : c.rarity;
              return (
                <div key={`${pi}-${i}`} className="mh-pack-deal flex flex-col items-center" style={{ animationDelay: `${i * 70}ms` }}>
                  <button type="button" data-card-pack-card={i} data-card-pack-surprise={sur ? 1 : undefined} data-card-pack-flipped={on ? 1 : 0} data-card-pack-rarity={c.rarity} data-card-pack-climb={cl ? cl.k + 1 : undefined} {...(on ? press(c.no, () => setDetail(c.no)) : { onClick: () => flip(i) })} className={`mh-pack-card relative w-full active:scale-95 ${cl ? `mh-pack-climb mh-pack-climb-${cl.k + 1}` : ''}`} style={{ WebkitUserSelect: 'none', userSelect: 'none' }}>
                    {cl && <span key={cl.n} aria-hidden="true" className="mh-pack-climb-burst" style={{ '--c': CARD_PACK_CLIMB[cl.k][0], '--s': `${CARD_PACK_CLIMB[cl.k][1]}px` }}/>}
                    <div className={`mh-pack-card-in aspect-[5/7] w-full ${on ? 'flipped' : ''}`}>
                      <div className={`mh-pack-face flex items-center justify-center overflow-hidden rounded-[5px] ${backRar ? (backRar === 'alt' ? 'mh-pack-alt-back' : 'mh-pack-kira-back') : ''}`} style={{ containerType: 'inline-size' }}>
                        {/* カードの裏面(2026-10-26 社長から届いた絵)。キラ・別絵キラは今までどおり光って揺れる。モンスターの枠は金の★を重ねる */}
                        <img src={CARD_BACK_IMG()} alt="" draggable={false} className="absolute inset-0 h-full w-full rounded-[5px] object-cover"/>
                        {c.slot === 'mon' && <span aria-hidden="true" className="relative mt-[62%] grid aspect-square w-[30%] place-items-center rounded-full border-2 border-amber-200/90 bg-black/55 font-black leading-none text-amber-200 shadow-[0_0_10px_rgba(0,0,0,.5)]" style={{ fontSize: '14cqw', textShadow: '0 1px 2px #000' }}>★</span>}
                      </div>
                      <div className={`mh-pack-face mh-pack-front ${rare ? (c.rarity === 'alt' ? 'mh-pack-alt-front' : 'mh-pack-kira-front') : ''}`}>
                        <CardShine kind={cardShineOf(db, c.no)} className="h-full w-full rounded-[5px]"><img src={CARD_IMG(card ? card.img : m ? m.img : c.no)} alt={name} draggable={false} className="h-full w-full rounded-[5px] object-cover"/></CardShine>
                      </div>
                    </div>
                    {on && rare && <div aria-hidden="true" className={`mh-pack-rays ${c.rarity === 'alt' ? 'mh-pack-rays-alt' : ''}`}/>}
                    {/* 左上にレア度・右上に NEW か +ビートP。カードが細い画面(320×568)では2つが重なって「別絵キラ EW」と読めたので、
                        1つの行に並べ、入りきらないときは右の札を次の行へ送る(2026-10-27 パックの見回り) */}
                    {on && (rare || c.point > 0 || c.fresh === undefined || c.fresh) && (
                      <span data-card-pack-badges className="absolute inset-x-0.5 top-0.5 z-[2] flex flex-wrap items-start gap-0.5">
                        {rare && <span className={`rounded-md px-1 text-[9px] font-black text-slate-950 ${c.rarity === 'alt' ? 'mh-pack-alt-label' : 'bg-amber-300'}`}>{CARD_RARITY_LABEL[c.rarity]}</span>}
                        {c.point > 0 && <span className="ml-auto rounded-md bg-slate-950/90 px-1 text-[10px] font-black text-amber-200">+{c.point}</span>}
                        {/* NEW は、その種類をはじめて手に入れた1枚だけ(前から持っている・同じパックの2枚目には付けない。89 の fresh。2026-10-26 巡回)。fresh が無い札(見本)は前のまま */}
                        {!(c.point > 0) && (c.fresh === undefined || c.fresh) && <span className="ml-auto rounded-md bg-emerald-400 px-1 text-[9px] font-black text-slate-950">NEW</span>}
                      </span>
                    )}
                    {/* スターターキットは同じカードを1枚にまとめて、入っていた枚数を出す */}
                    {on && c.count > 1 && <span data-card-pack-count={c.count} className="absolute bottom-0.5 right-0.5 z-[2] rounded-md bg-slate-950/90 px-1 text-[11px] font-black text-white">×{c.count}</span>}
                  </button>
                  <CardNameFit name={on ? name : '\u00a0'} className="mt-0.5 font-bold leading-tight text-slate-100"/>
                </div>
              );
            })}
          </div>
        )}
        {phase === 'open' && allOpen && !showList && (
          <div data-card-pack-summary className="mt-3 text-center text-[12px] font-bold text-slate-300">
            {/* 「だぶった」だと、同じカードが2枚出たのに「ありません」と読めた(2026-10-26 巡回 → 社長が文をOK) */}
            {packPoint > 0 ? <>持てる数をこえたカードは <b className="text-amber-200">ビートP +{packPoint}</b> になりました</> : 'ビートPに変わったカードはありません'}
            {last && result.packs.length > 1 && !kit && <div className="mt-0.5">({result.packs.length}パックで +{result.dupPoint})</div>}
            {/* ガチャポイント(2026-10-27 社長)。上限は無いので、たまっている数をそのまま出し、次の1冊までを添える */}
            {last && result.gacha && <div data-card-pack-gacha className="mt-1 font-black text-amber-200">🎫 ガチャポイント +{result.gacha.add}(いま {result.gacha.now}・次の1冊まで あと {CARD_CATALOG_COST - cardGachaProgress(result.gacha.now)})</div>}
            {last && kit && result.dupPoint > 0 && <div className="mt-0.5">(キット全部で +{result.dupPoint})</div>}
            {last && kit && result.deckAdded !== false && <div data-card-pack-starter-deck className="mt-1 text-amber-100">デッキ「{kit.name}」ができました(デッキ編成で見られます)</div>}
          </div>
        )}
      </div>
      {phase === 'tearing' && <div aria-hidden="true" className="mh-pack-whiteout"/>}
      {flash && <div key={flash.n} aria-hidden="true" className={`mh-pack-flash ${flash.rarity === 'alt' ? 'mh-pack-flash-alt' : ''}`}/>}
      {spot && cards[spot.i] && (() => {
        const c = cards[spot.i]; const card = cardOf(db, c.no); const m = card ? null : cardMonsterOf(db, c.no);
        const alt = spot.rarity === 'alt';
        return (
          <button type="button" data-card-pack-spot={spot.rarity} aria-label="並びへ戻す" onClick={spotOff} className="fixed inset-0 z-[72] flex flex-col items-center justify-center overflow-hidden bg-slate-950/70" style={cardSafePad('0px')}>
            <div aria-hidden="true" className={`mh-pack-spot-rays ${alt ? 'mh-pack-spot-rays-alt' : ''}`}/>
            {fx && alt && !spot.leaving && <div aria-hidden="true" data-card-pack-pillar className="mh-pack-rpillar"/>}
            {fx && !spot.leaving && <div aria-hidden="true" className={`mh-pack-spot-burst ${alt ? 'alt' : ''}`}/>}
            {fx && !spot.leaving && <div aria-hidden="true" data-card-pack-shock className={`mh-pack-shock ${alt ? 'alt' : ''}`}/>}
            {fx && !spot.leaving && <div aria-hidden="true" className={`mh-pack-vignette ${alt ? 'alt' : ''}`}/>}
            {fx && <CardPackConfetti key={`cf-${spot.i}`} n={alt ? 130 : 24} again={alt ? 60 : 0}/>}
            <div className={`relative ${spot.leaving ? 'mh-pack-spot-out' : 'mh-pack-spot-in'}`} style={{ width: spotW }}>
              <div className={`relative aspect-[5/7] w-full ${alt ? 'mh-pack-alt-front' : 'mh-pack-kira-front'}`}>
                <CardShine kind={cardShineOf(db, c.no)} className="h-full w-full rounded-[8px]"><img src={CARD_IMG(card ? card.img : m ? m.img : c.no)} alt={card ? card.name : m ? m.name : c.no} draggable={false} className="h-full w-full rounded-[8px] object-cover"/></CardShine>
              </div>
            </div>
            <span data-card-pack-label={fx ? 'big' : 'normal'} className={`relative mt-4 rounded-full px-4 py-1 text-[18px] font-black text-slate-950 ${alt ? 'mh-pack-alt-label' : 'bg-amber-300'} ${fx ? `mh-pack-label-big ${alt ? 'alt' : ''}` : ''} ${spot.leaving ? 'opacity-0' : ''}`}>{CARD_RARITY_LABEL[c.rarity]}{fx && alt ? '!!' : '!'}</span>
            {fx && alt && <div key={`cfl-${spot.i}`} aria-hidden="true" className="mh-pack-cflash"/>}
          </button>
        );
      })()}
      <div className={SCREEN_FOOTER_CLASS}>
        {phase !== 'open' ? <div aria-hidden="true" className="h-[18px]"/>
          : !allOpen ? <div className="flex gap-2"><button type="button" data-card-pack-flip-all className="mh-button mh-button-primary min-h-[52px] w-full flex-1 rounded-2xl font-black active:scale-[.98]" onClick={flipAll}>全部めくる</button>{fx && <button type="button" data-card-pack-skip className="mh-button min-h-[52px] shrink-0 rounded-2xl border border-slate-500 bg-slate-800 px-4 font-black text-slate-100 active:scale-[.98]" onClick={skipAll}>とばす</button>}</div>
          : !last ? <button type="button" data-card-pack-next className="mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black active:scale-[.98]" onClick={next}>{kit ? '次へ' : '次のパック'}</button>
          : kit && !showList ? <button type="button" data-card-pack-list-open className="mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black active:scale-[.98]" onClick={() => { Audio_.fgSe.tap(); setShowList(true); }}>入っていたカードの一覧へ</button>
          : <button type="button" data-card-pack-done className="mh-button mh-button-primary min-h-[52px] w-full rounded-2xl font-black active:scale-[.98]" onClick={() => { Audio_.fgSe.tap(); onDone(); }}>{result.doneLabel || (result.demo ? 'トップへ戻る' : 'マーケットへ戻る')}</button>}
      </div>
      {detail && <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)}/>}
    </div>
  );
};

// ==================== マーケットの「MFバトルカード」の売り場: パックとスターターキット(区切り2) ====================
// 55-screen-breeder-market.jsx の「MFバトルカード」の売り場から出す。円盤石・アシストカードは 55 側(ビートP交換所と同じ並べ方)
// onBuyPack(packId, count) / onBuyStarter(kitId) … 60-app が保存して、パックならパックを開ける画面へ進む
// ---- パック・スターターキットの中身と提供割合(2026-10-25 社長「中身が分かるように」。手本はガチャのピックアップ詳細・提供割合) ----
// どれもカードを押すと詳しい画面(CardDetailModal)。持っていないカードには「未取得」の印
const cardShopName = (db, no) => { const c = cardOf(db, no); const m = c ? null : cardMonsterOf(db, no); return c ? c.name : m ? m.name : no; };
const cardShopImg = (db, no) => { const c = cardOf(db, no); const m = c ? null : cardMonsterOf(db, no); return CARD_IMG(c ? c.img : m ? m.img : no); };
const CARD_RARITY_ORDER = Object.freeze({ normal: 0, kira: 1, alt: 2 });
// 売り場の表示だけを並べる。抽選プール・デッキ・保存値の並びは触らない。
// パックに書かれた血統順 → 純血/混血 → 同じ子(グジラの地上/水中は別) → 通常/キラ/別絵キラ。
// 技は同じ血統順 → ちから/かしこさ/特殊/防御/回避/全体。全モンスター・ブリーダーは血統の後。
const cardPackDisplayRows = (db, pack, rows) => {
  const users = [...pack.species, 'any', 'breeder'];
  const kinds = ['pow', 'int', 'spe', 'blk', 'dge', 'fld'];
  const orderOf = (list, key) => { const i = list.indexOf(key); return i < 0 ? list.length : i; };
  const numberOrder = new Intl.Collator('en', { numeric: true }).compare;
  const keyed = rows.map((row) => {
    const m = db.monsters[row.no];
    if (m) return { row, group: orderOf(users, m.main || m.species), hybrid: m.main ? 1 : 0,
      family: String(m.no).replace(/[SV]$/, ''), rarity: CARD_RARITY_ORDER[cardMonRarity(m)] ?? 3 };
    const c = db.cards[row.no];
    return { row, group: orderOf(users, c && c.user), kind: orderOf(kinds, c && c.kind) };
  });
  return keyed.sort((a, b) => a.group - b.group
    || (a.hybrid ?? 0) - (b.hybrid ?? 0)
    || numberOrder(a.family || '', b.family || '')
    || (a.rarity ?? 0) - (b.rarity ?? 0)
    || (a.kind ?? 0) - (b.kind ?? 0)
    || numberOrder(a.row.no, b.row.no)).map((x) => x.row);
};
// 詳しい画面は一覧の外に置く(中に置くと、詳しい画面を閉じるタップが一覧の背景まで届いて、一覧も閉じた)
// 窓はアプリの外枠(.mh-app)へ出して描く。横の画面では売り場の一覧の列に「下をぼかす」mask が付いていて、
//   一覧の中に置いた窓が列の形に切り抜かれ、左側が見えず押せなかった(844×390・2026-12-09 ソランドくんの点検)
const cardShopPortal = (node) => {
  const host = typeof document !== 'undefined' && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? document.querySelector('.mh-app') : null;
  return host ? ReactDOM.createPortal(node, host) : node;
};
const CardShopSheet = ({ title, onClose, children, detail, setDetail, db, tag }) => cardShopPortal(
  <>
  <div data-card-shop-sheet={tag} role="dialog" aria-modal="true" aria-label={title} onClick={onClose} className="fixed inset-0 flex items-center justify-center p-3" style={{ ...cardSafePad('.75rem'), zIndex: MODAL_Z.dialog, backgroundColor: 'rgba(2,6,23,0.88)' }}>
    <div onClick={(e) => e.stopPropagation()} className="flex max-h-full w-full max-w-[460px] flex-col rounded-3xl border-2 border-amber-300/70 bg-slate-950 text-white shadow-2xl landscape:max-w-[720px]">
      <div className="shrink-0 rounded-t-[22px] bg-amber-300/15 px-3 py-2 text-center text-[15px] font-black text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(title)}</div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">{children}</div>
      <div className="shrink-0 p-2"><button type="button" data-card-shop-sheet-close onClick={onClose} className="mh-button mh-button-primary min-h-[46px] w-full rounded-2xl text-[14px] font-black active:scale-[.98] landscape:min-h-[40px]">閉じる</button></div>
    </div>
  </div>
  {detail && <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)}/>}
  </>
);
// 中身の一覧(絵の並び)。rows: [{ no, count?, rarity? }]
const CardShopGrid = ({ db, rows, collection, onTap }) => (
  <div className="grid grid-cols-4 gap-1.5 landscape:grid-cols-7">
    {rows.map(({ no, count, rarity }) => {
      // collection が false のときは「未取得」を出さない(はじめのスターター選び・開けたあとの一覧。まだ何も持っていないので全部に付いてしまう)
      const missing = collection !== false && !((collection || {})[no] > 0);
      // 今いくつ持っているか(2026-10-29 社長。読むだけ)。持っているカードの右上に「所持◯」
      const owned = collection ? Math.max(0, Math.floor(Number(collection[no]) || 0)) : 0;
      return (
        <button key={no} type="button" data-card-shop-item={no} data-card-shop-missing={missing ? '1' : undefined} onClick={() => onTap(no)} className="relative flex flex-col items-center rounded-lg bg-white/5 p-0.5 text-center active:scale-95">
          <span className="relative block w-full">
            <CardShine kind={cardShineOf(db, no)} className="rounded-[5px]"><img src={cardShopImg(db, no)} alt={cardShopName(db, no)} className="aspect-[5/7] w-full rounded-[5px] object-cover"/></CardShine>
            {missing && <span data-card-shop-missing-badge className="absolute left-0.5 top-0.5 rounded-md bg-rose-600 px-1 text-[9px] font-black text-white shadow">未取得</span>}
            {owned > 0 && <span data-card-shop-owned={owned} className="absolute right-0.5 top-0.5 rounded-md bg-emerald-400 px-1 text-[9px] font-black text-slate-950 shadow">所持{owned}</span>}
            {rarity && rarity !== 'normal' && <span className="absolute bottom-0.5 left-0.5 rounded-md bg-amber-300 px-1 text-[9px] font-black text-slate-950">{CARD_RARITY_LABEL[rarity]}</span>}
            {count > 1 && <span className="absolute bottom-0.5 right-0.5 rounded-md bg-slate-950/90 px-1 text-[10px] font-black text-white">×{count}</span>}
          </span>
          <CardNameFit name={cardShopName(db, no)} className="mt-0.5 font-bold leading-tight text-slate-100"/>
        </button>
      );
    })}
  </div>
);
const CardShopHead = ({ children }) => <div className="mb-1 mt-2 rounded-md bg-sky-400/20 px-2 py-0.5 text-[12px] font-black text-sky-100 first:mt-0">■ {children}</div>;
const cardShopPct = (x) => `${(x * 100).toFixed(3)}%`;
const CardPackContents = ({ db, pack, collection, onClose }) => {
  const [detail, setDetail] = useState(null);
  const r = cardPackCardRates(db, pack.id);
  const mons = cardPackDisplayRows(db, pack, r.mon);
  const techs = cardPackDisplayRows(db, pack, r.tech);
  const missing = [...mons, ...r.tech].filter((x) => !((collection || {})[x.no] > 0)).length;
  return (
    <CardShopSheet tag="contents" title={`${pack.name}の中身`} onClose={onClose} detail={detail} setDetail={setDetail} db={db}>
      <p className="text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(`${mons.length + r.tech.length}種類・まだ持っていないもの ${missing}種類`)}</p>
      <CardShopHead>モンスター({pack.mon}枚の枠・{mons.length}種類)</CardShopHead>
      <CardShopGrid db={db} rows={mons} collection={collection} onTap={setDetail}/>
      {r.tech.length > 0 && <><CardShopHead>技など({pack.tech}枚の枠・{r.tech.length}種類)</CardShopHead><CardShopGrid db={db} rows={techs} collection={collection} onTap={setDetail}/></>}
    </CardShopSheet>
  );
};
const CardPackRateSheet = ({ db, pack, collection, onClose }) => {
  const [detail, setDetail] = useState(null);
  const r = cardPackCardRates(db, pack.id);
  const mons = cardPackDisplayRows(db, pack, r.mon);
  const techs = cardPackDisplayRows(db, pack, r.tech);
  const th = 'border border-white/15 bg-amber-200/15 px-1 py-0.5 text-[11px] font-black text-amber-100';
  const td = 'border border-white/10 px-1 py-0.5 text-[11px] font-bold';
  const rarLabel = (k) => CARD_RARITY_LABEL[k] || '通常';
  const rows = (list) => list.map((x) => (
    <tr key={x.no} data-card-rate-row={x.no} onClick={() => setDetail(x.no)} className="cursor-pointer active:bg-white/10">
      <td className={`${td} text-center`}>{x.rarity ? rarLabel(x.rarity) : '技など'}</td>
      <td className={td}><span className="flex items-center gap-1"><img src={cardShopImg(db, x.no)} alt="" loading="lazy" className="h-[28px] w-[20px] shrink-0 rounded-[2px] object-cover"/><span className="min-w-0" style={JA_WRAP_STYLE}>{cardShopName(db, x.no)}</span></span></td>
      <td className={`${td} text-right tabular-nums`}>{cardShopPct(x.p)}</td>
    </tr>
  ));
  const notes = [
    `1パックは${pack.tech ? `技などの枠${pack.tech}枚と、` : ''}モンスターの枠${pack.mon}枚です。割合は、枠1つあたりの割合です。`,
    pack.tech ? `技などの枠は、${r.tech.length}種類から同じ割合で出ます。` : null,
    pack.mon && Object.keys(r.rarity).length > 1 ? 'モンスターの枠は、まずレア度を決めてから、そのレア度のモンスターから1枚出ます。' : null,
    '混血のモンスターも、ほかのモンスターと同じく、そのカードのレア度(通常・キラ・レアキラ)の割合の中から出ます。',
    '同じレア度のモンスターは、どれも同じ割合で出ます。',
    pack.pity ? `このパックでキラもレアキラも出ないまま${CARD_PACK_PITY_AT}パック開けると、次のパックのモンスターの枠は必ずキラ以上になります(キラが出ないまま続くのを止める決まり。「天井」と呼びます)。` : null,
    `だぶったカードはビートPになります(技などは4枚目から1枚${CARD_DUP_POINT.tech}・モンスターは2枚目から${CARD_DUP_POINT.normal}〔キラ${CARD_DUP_POINT.kira}・レアキラ${CARD_DUP_POINT.alt}〕)。`,
    '新しいカードは、できしだい追加されます。',
  ].filter(Boolean);
  return (
    <CardShopSheet tag="rates" title={`${pack.name} 提供割合`} onClose={onClose} detail={detail} setDetail={setDetail} db={db}>
      <CardShopHead>レア度別の割合(モンスターの枠)</CardShopHead>
      <table data-card-rate-rarity className="w-full border-collapse text-slate-100">
        <thead><tr><th className={th}>レア度</th><th className={th}>割合</th></tr></thead>
        <tbody>{['normal', 'kira', 'alt'].filter((k) => r.rarity[k] > 0).map((k) => <tr key={k}><td className={`${td} text-center`}>{rarLabel(k)}</td><td className={`${td} text-right tabular-nums`}>{cardShopPct(r.rarity[k])}</td></tr>)}</tbody>
      </table>
      <div className="mt-1 space-y-0.5">{notes.map((t, i) => <p key={i} className="text-[10.5px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>※{jaWrap(t)}</p>)}</div>
      <CardShopHead>カード1枚ずつの割合(モンスターの枠)</CardShopHead>
      <table data-card-rate-mon className="w-full table-fixed border-collapse text-slate-100">
        <colgroup><col className="w-[4.2em]"/><col/><col className="w-[5.6em]"/></colgroup>
        <thead><tr><th className={th}>レア度</th><th className={th}>カード</th><th className={th}>割合</th></tr></thead>
        <tbody>{rows(mons)}</tbody>
      </table>
      {r.tech.length > 0 && <>
        <CardShopHead>カード1枚ずつの割合(技などの枠)</CardShopHead>
        <table data-card-rate-tech className="w-full table-fixed border-collapse text-slate-100">
          <colgroup><col className="w-[4.2em]"/><col/><col className="w-[5.6em]"/></colgroup>
          <thead><tr><th className={th}>種類</th><th className={th}>カード</th><th className={th}>割合</th></tr></thead>
          <tbody>{rows(techs)}</tbody>
        </table>
      </>}
    </CardShopSheet>
  );
};
const CardStarterContents = ({ db, kit, collection, onClose }) => {
  const [detail, setDetail] = useState(null);
  const counts = {};
  kit.cards.forEach((no) => { counts[no] = (counts[no] || 0) + 1; });
  const cards = Object.keys(counts).map((no) => ({ no, count: counts[no] }));
  return (
    <CardShopSheet tag="starter" title={`${kit.name}の中身`} onClose={onClose} detail={detail} setDetail={setDetail} db={db}>
      <CardShopHead>モンスター(3枚)</CardShopHead>
      <CardShopGrid db={db} rows={kit.monsters.map((no) => ({ no, rarity: cardMonRarity(cardMonsterOf(db, no)) }))} collection={collection} onTap={setDetail}/>
      <CardShopHead>カード({kit.cards.length}枚・{cards.length}種類)</CardShopHead>
      <CardShopGrid db={db} rows={cards} collection={collection} onTap={setDetail}/>
    </CardShopSheet>
  );
};

// 弾に入っている種族の名前(売り場でパックの名前の下に出す。例: ディノ・ハム・モッチー)
const cardPackSpeciesLabel = (db, pack) => pack.species.map((sp) => (Object.values(db.monsters).find((m) => m.species === sp && !m.variant) || {}).name || sp).join('・');
// ---- ガチャポイントの帯とバトルカードカタログ(2026-10-27 社長 案A「パックの上に帯」) ----
// 帯: たまっている数をそのまま出す(上限は無い)。右は「次の1冊まで あと◯」。500 以上あるときは棒をいっぱいに光らせて「◯冊ぶん交換できます」
//   (2026-10-30 社長「500以上いったら見た目変わらない?損してるみたいになるから表示変えて」。前は「230 / 500」で、たまった分が消えたように見えた)
// 2026-10-29 社長 案B「ビートPも同じ帯に」: 上の段に所持ビートP、下の段にガチャポイントを1行で。説明の文は ? で開く。
//   売り場の一覧の外(タブのすぐ下)に置くので、横の画面では左の列に入る(55 の card の欄)
const CardGachaPanel = ({ point = 0, gacha = 0, catalogs = 0, busy, onExchange, onOpenCatalog }) => {
  const g = cardNormalizeGacha(gacha);
  const prog = cardGachaProgress(g);
  const ready = Math.floor(g / CARD_CATALOG_COST);   // いま交換できる冊数
  const rest = CARD_CATALOG_COST - prog;             // 次の1冊(交換できる分のその次)まで
  const [help, setHelp] = useState(false);
  if (cardPackStoneOn()) return (
    <CardPackPurse data-card-gacha cells={[{ label: '所持ビートP', mark: 'beat', value: Math.max(0, Math.floor(Number(point) || 0)).toLocaleString(), more: { 'data-card-gacha-beatp': '' } }, { label: 'ガチャP', value: g.toLocaleString(), on: ready > 0, note: ready > 0 ? `カタログ ${ready}冊ぶん` : `次の1冊まで あと${rest}`, more: { 'data-card-gacha-point': g } }]}>
      <PlateButton thin data-card-gacha-exchange disabled={busy || g < CARD_CATALOG_COST} onClick={onExchange}>カタログと交換</PlateButton>
      <PlateButton thin data-card-gacha-catalog disabled={busy || catalogs < 1} onClick={onOpenCatalog}>カタログを使う({catalogs})</PlateButton>
    </CardPackPurse>
  );
  return (
    <div data-card-gacha className="mb-2 shrink-0 rounded-2xl border-2 border-amber-300/70 px-2.5 py-1.5 text-white" style={{ background: 'linear-gradient(135deg,#2e1065ee,#1e1b4bee)' }}>
      <div data-card-gacha-beatp className="flex items-baseline gap-1 border-b border-white/15 pb-1 text-[12px] font-black text-violet-200">
        <span className="whitespace-nowrap">🎟️ 所持ビートP</span>
        <span className="ml-auto font-mono text-[16px] text-white">{Math.max(0, Math.floor(Number(point) || 0)).toLocaleString()}</span>
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1 text-[12px] font-black text-amber-200">
            <span className="whitespace-nowrap">🎫 ガチャP</span>
            <span data-card-gacha-point={g} className="text-[14px] text-white">{g.toLocaleString()}</span>
          </div>
          <div className={`mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-950 ${ready > 0 ? 'ring-1 ring-amber-200' : ''}`} aria-hidden="true"><i className={`block h-full rounded-full ${ready > 0 ? 'animate-pulse' : ''}`} style={{ width: `${ready > 0 ? 100 : (prog / CARD_CATALOG_COST) * 100}%`, background: ready > 0 ? 'linear-gradient(90deg,#fde047,#fbbf24,#f472b6)' : 'linear-gradient(90deg,#fbbf24,#f472b6)' }}/></div>
          {/* 小さいスマホ(320px)でも収まるよう、棒の下の行に出す(折り返してよい) */}
          {ready > 0
            ? <div data-card-gacha-ready={ready} className="mt-0.5 text-[10.5px] font-black leading-tight text-amber-50" style={JA_WRAP_STYLE}>{jaWrap(`${ready}冊ぶん交換できます(その次まで あと${rest})`)}</div>
            : <div data-card-gacha-rest={rest} className="mt-0.5 text-[10px] font-black leading-tight tabular-nums text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(`次の1冊まで あと${rest}`)}</div>}
        </div>
        <button type="button" data-card-gacha-exchange aria-label={`カタログと交換(${CARD_CATALOG_COST})`} disabled={busy || g < CARD_CATALOG_COST} onClick={onExchange} className={`mh-button min-h-[36px] shrink-0 whitespace-nowrap rounded-xl bg-amber-500 px-2 text-[11px] font-black text-stone-900 active:scale-[.98] disabled:opacity-40 ${ready > 0 ? 'animate-pulse ring-2 ring-amber-100 shadow-[0_0_12px_rgba(251,191,36,.8)]' : ''}`}>交換</button>
        <button type="button" data-card-gacha-catalog aria-label={`カタログを使う(${catalogs}冊)`} disabled={busy || catalogs < 1} onClick={onOpenCatalog} className="mh-button min-h-[36px] shrink-0 whitespace-nowrap rounded-xl bg-sky-400 px-2 text-[11px] font-black text-slate-950 active:scale-[.98] disabled:opacity-40">📖{catalogs}冊</button>
        <button type="button" data-card-gacha-help aria-expanded={help} aria-label="ガチャポイントの説明" onClick={() => setHelp((v) => !v)} className="mh-button flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/40 text-[12px] font-black text-white">?</button>
      </div>
      {help && <div data-card-gacha-help-text className="mt-1 text-[10.5px] font-bold text-slate-200" style={JA_WRAP_STYLE}>{jaWrap(`ブースターパック1つで +${CARD_GACHA_PER_PACK}。${CARD_CATALOG_COST}たまると「バトルカードカタログ」1冊と交換できます(たまった分は消えません。右に、次の1冊まであといくつかが出ます)。カタログを使うと、好きなカードを1枚もらえます`)}</div>}
    </div>
  );
};
// パックのタブの帯(交換の確かめ・カタログを使う画面も持つ)。55 の card の欄が、タブのすぐ下に置く
const CardShopGachaBand = ({ db, point = 0, gacha = 0, catalogs = 0, collection = null, busy, onExchangeCatalog, onUseCatalog }) => {
  const [gachaConfirm, setGachaConfirm] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  return (
    <>
      <CardGachaPanel point={point} gacha={gacha} catalogs={catalogs} busy={busy} onExchange={() => setGachaConfirm(true)} onOpenCatalog={() => setCatalogOpen(true)}/>
      {gachaConfirm && <ConfirmSheet title="バトルカードカタログと交換しますか？" message={`ガチャポイント ${CARD_CATALOG_COST} を使います(いま ${cardNormalizeGacha(gacha).toLocaleString()})`} confirmLabel="交換する" onCancel={() => setGachaConfirm(false)} onConfirm={() => { setGachaConfirm(false); void onExchangeCatalog(); }}/>}
      {catalogOpen && <CardCatalogSheet db={db} catalogs={catalogs} collection={collection} busy={busy} onUse={onUseCatalog} onClose={() => setCatalogOpen(false)}/>}
    </>
  );
};
// カタログを使う画面: 第1〜8弾を切り替え、カードを押して選び、「『◯◯』をもらう」で1枚もらう(確かめを1回はさむ)。
//   選べるのはパックから出るカード全部(cardCatalogPool)。持てる数いっぱいのカードは「持てる数いっぱい」で選べない
const CardCatalogSheet = ({ db, catalogs, collection, busy, onUse, onClose }) => {
  const pool = cardCatalogPool(db);
  const [packId, setPackId] = useState(CARD_PACKS[0].id);
  const [pick, setPick] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [detail, setDetail] = useState(null);
  const [done, setDone] = useState('');
  const press = useCardLongPress((no) => setDetail(no)); // 長押しでくわしく(パックを開ける画面と同じ)
  const col = collection || {};
  const rows = pool.filter((x) => x.packId === packId);
  const full = (x) => (col[x.no] || 0) >= x.max;
  const tile = (x) => {
    const on = pick === x.no;
    const isFull = full(x);
    return (
      <button key={x.no} type="button" data-card-catalog-item={x.no} data-card-catalog-full={isFull ? '1' : undefined} disabled={isFull}
        {...press(x.no, () => { Audio_.fgSe.tap(); setPick(x.no); setDone(''); })} style={{ WebkitUserSelect: 'none', userSelect: 'none' }} className={`relative flex flex-col items-center rounded-lg p-0.5 text-center active:scale-95 ${on ? 'bg-amber-300/30 ring-2 ring-amber-300' : 'bg-white/5'} disabled:opacity-40`}>
        <span className="relative block w-full">
          <img src={cardShopImg(db, x.no)} alt={cardShopName(db, x.no)} loading="lazy" className="aspect-[5/7] w-full rounded-[5px] object-cover"/>
          {x.rarity !== 'normal' && <span className="absolute bottom-0.5 left-0.5 rounded-md bg-amber-300 px-1 text-[9px] font-black text-slate-950">{CARD_RARITY_LABEL[x.rarity]}</span>}
          {isFull && <span className="absolute inset-x-0 top-1/3 mx-0.5 rounded-md bg-slate-950/90 px-0.5 text-[9px] font-black text-slate-200">持てる数いっぱい</span>}
          {!isFull && !(col[x.no] > 0) && <span className="absolute left-0.5 top-0.5 rounded-md bg-rose-600 px-1 text-[9px] font-black text-white shadow">未取得</span>}
        </span>
        <CardNameFit name={cardShopName(db, x.no)} className="mt-0.5 font-bold leading-tight text-slate-100"/>
      </button>
    );
  };
  const mons = rows.filter((x) => x.slot === 'mon');
  const techs = rows.filter((x) => x.slot === 'tech');
  // キラ・別絵キラは名前のあとにレア度を添える(同じ名前のカードが3枚あるので、どれをもらうか分かるように)
  const nameOf = (no) => { const x = pool.find((y) => y.no === no); return `${cardShopName(db, no)}${x && x.rarity !== 'normal' ? `(${CARD_RARITY_LABEL[x.rarity]})` : ''}`; };
  const pickName = pick ? nameOf(pick) : '';
  // 売り場の箱の中に描くと、下のタブが上に乗って「閉じる」「もらう」が押せない(2026-12-24)
  return shellWindow(
    <>
      <div data-card-catalog role="dialog" aria-modal="true" aria-label="バトルカードカタログ" onClick={onClose} className="fixed inset-0 flex items-center justify-center p-3" style={{ ...cardSafePad('.75rem'), zIndex: MODAL_Z.dialog, backgroundColor: 'rgba(2,6,23,0.88)' }}>
        <div onClick={(e) => e.stopPropagation()} className="flex max-h-full w-full max-w-[460px] flex-col rounded-3xl border-2 border-sky-300/70 bg-slate-950 text-white shadow-2xl landscape:max-w-[720px]">
          <div className="shrink-0 rounded-t-[22px] bg-sky-300/15 px-3 py-2 text-center text-[16px] font-black text-sky-100">バトルカードカタログ</div>
          <div className="shrink-0 px-3 pt-2">
            <p className="text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(`1枚もらうとカタログを1冊使います(残り ${catalogs}冊)・長押しで詳しく`)}</p>
            {done && <div data-card-catalog-done className="mt-1 rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-2 py-1 text-[12px] font-black text-emerald-200" style={JA_WRAP_STYLE}>{jaWrap(done)}</div>}
            <div className="mt-1.5 flex gap-1 overflow-x-auto pb-1" role="tablist">
              {CARD_PACKS.map((p) => <button key={p.id} type="button" role="tab" aria-selected={p.id === packId} data-card-catalog-pack={p.id} onClick={() => { setPackId(p.id); setPick(null); }} className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-black ${p.id === packId ? 'bg-amber-300 text-stone-900' : 'bg-slate-800 text-slate-300'}`}>第{p.no}弾</button>)}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-1">
            <CardShopHead>モンスター</CardShopHead>
            <div className="grid grid-cols-4 gap-1.5 landscape:grid-cols-7">{mons.map(tile)}</div>
            <CardShopHead>技など</CardShopHead>
            <div className="grid grid-cols-4 gap-1.5 landscape:grid-cols-7">{techs.map(tile)}</div>
          </div>
          {/* 横画面は背が低いので、2つのボタンを横に並べて、カードを並べる所を広く取る */}
          <div className="shrink-0 space-y-1.5 p-2 landscape:grid landscape:grid-cols-2 landscape:gap-1.5 landscape:space-y-0">
            <button type="button" data-card-catalog-take disabled={!pick || busy || catalogs < 1} onClick={() => setConfirm(true)} className="mh-button mh-button-primary min-h-[46px] w-full rounded-2xl px-2 text-[14px] font-black active:scale-[.98] disabled:opacity-40 landscape:min-h-[40px]" style={JA_WRAP_STYLE}>{pick ? jaWrap(`「${pickName}」をもらう`) : 'カードを選んでください'}</button>
            <button type="button" data-card-catalog-close onClick={onClose} className="mh-button min-h-[40px] w-full rounded-2xl border border-white/20 text-[13px] font-black text-slate-200 active:scale-[.98]">閉じる</button>
          </div>
        </div>
      </div>
      {detail && <CardDetailModal db={db} no={detail} onClose={() => setDetail(null)}/>}
      {confirm && <ConfirmSheet title={`「${pickName}」をもらいますか？`} message={`バトルカードカタログを1冊使います(いま ${catalogs}冊)`} confirmLabel="もらう"
        onCancel={() => setConfirm(false)}
        onConfirm={async () => { setConfirm(false); const no = pick; const r = await onUse(no); if (r && r.ok) { setDone(`「${nameOf(no)}」を手に入れました`); setPick(null); } }}/>}
    </>
  );
};
const CardShopPacks = (props) => (cardPackStoneOn() ? <CardShopPacksStone {...props}/> : <CardShopPacksClassic {...props}/>);
const CardShopPacksClassic = ({ db, point, busy, collection = null, onBuyPack }) => {
  const [sheet, setSheet] = useState(null);   // { kind:'contents'|'rates', pack }
  const [confirm, setConfirm] = useState(null);
  // カードパック券(96 の tickets。カードランクのごほうび)。1枚でどの弾も1パック。開けて戻ると読み直す(この部品は作り直される)
  const [tickets, setTickets] = useState(0);
  useEffect(() => { if (typeof cardTacticsLoad === 'function') void cardTacticsLoad().then((d) => setTickets(d.tactics.tickets)).catch(() => {}); }, []);
  // 中身や提供割合の開閉では、各弾の血統と残り枚数を数え直さない。
  const speciesLabels = React.useMemo(() => CARD_PACKS.map((pack) => cardPackSpeciesLabel(db, pack)), [db]);
  const progress = React.useMemo(() => collection && CARD_PACKS.map((pack) => cardPackProgress(db, pack, collection)), [db, collection]);
  return (
    <div data-card-shop-packs className="space-y-2 pb-2">
      {tickets > 0 && <p data-card-shop-tickets className="rounded-xl border border-amber-300/50 bg-amber-500/10 px-2.5 py-1.5 text-[12px] font-black text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(`カードパック券 ${tickets}枚。1枚で、どの弾も1パック開けられます(戦術カードのパックにも使えます)`)}</p>}
      {CARD_PACKS.map((pack, i) => (
        <div key={pack.id} data-card-shop-pack={pack.id} className={SCREEN_PANEL_CLASS} style={{ borderColor: `${pack.color}88` }}>
          <div className="flex items-center gap-2">
            <CardPackArt db={db} pack={pack} width={64} className="shrink-0"/>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-black text-white">{pack.name}</div>
              <div data-card-shop-pack-species className="text-[11px] font-black text-amber-100">{speciesLabels[i]}</div>
              {/* コンプの印(2026-10-31 社長)。引くのは止めない。持っている数を読み込むまでは出さない */}
              {collection && (() => {
                const pg = progress[i];
                const done = pg.tech === 0 && pg.mon === 0;
                const text = done ? '✅ コンプ済み・回す必要なし'
                  : pg.tech === 0 ? `✅ 技カード コンプ済み・あとモンスター${pg.mon}体`
                  : `技カード あと${pg.tech}枚${pg.mon > 0 ? `・モンスター あと${pg.mon}体` : '・モンスターはそろっています'}`;
                return <div data-card-shop-pack-progress={done ? 'done' : pg.tech === 0 ? 'tech' : 'left'} data-card-shop-pack-left={`${pg.tech}-${pg.mon}`}
                  className={`mt-0.5 inline-block rounded-md px-1.5 py-0.5 text-[11px] font-black ${done ? 'bg-emerald-400 text-slate-950' : pg.tech === 0 ? 'bg-emerald-900/70 text-emerald-100' : 'bg-slate-900/70 text-slate-200'}`} style={JA_WRAP_STYLE}>{jaWrap(text)}</div>;
              })()}
              <div className="text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(pack.tech ? `${pack.tech + pack.mon}枚入り(技など${pack.tech}枚・モンスター${pack.mon}枚)` : `${pack.mon}枚入り(3枚とも混血モンスター)`)}</div>
              <div className="mt-1 flex gap-1.5">
                <ChipButton data-card-shop-contents={pack.id} onClick={() => setSheet({ kind: 'contents', pack })}>中身を見る</ChipButton>
                <ChipButton data-card-shop-rates={pack.id} onClick={() => setSheet({ kind: 'rates', pack })}>提供割合</ChipButton>
              </div>
            </div>
          </div>
          <div className={`mt-2 grid gap-1.5 ${pack.bundle ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <PlateButton thin={!!pack.bundle} wide data-card-shop-buy={`${pack.id}-1`} disabled={busy || point < pack.price} onClick={() => setConfirm({ pack, count: 1 })}>1パック {pack.price.toLocaleString()}</PlateButton>
            {pack.bundle && <PlateButton wide data-card-shop-buy={`${pack.id}-${pack.bundle.n}`} disabled={busy || point < pack.bundle.price} onClick={() => setConfirm({ pack, count: pack.bundle.n })}>{pack.bundle.n}パック {pack.bundle.price.toLocaleString()}</PlateButton>}
            {tickets > 0 && <PlateButton thin wide className={pack.bundle ? 'col-span-2' : ''} data-card-shop-ticket={pack.id} disabled={busy} onClick={() => setConfirm({ pack, count: 1, ticket: true })}>{`カードパック券で1パック(残り${tickets}枚)`}</PlateButton>}
          </div>
          {pack.bundle && <p data-card-shop-bundle-note className="mt-1 text-right text-[11px] font-bold text-amber-200">{`${pack.bundle.n}パックは${(pack.price * pack.bundle.n - pack.bundle.price).toLocaleString()}ビートPおトク`}</p>}
        </div>
      ))}
      {sheet && sheet.kind === 'contents' && <CardPackContents db={db} pack={sheet.pack} collection={collection} onClose={() => setSheet(null)}/>}
      {sheet && sheet.kind === 'rates' && <CardPackRateSheet db={db} pack={sheet.pack} collection={collection} onClose={() => setSheet(null)}/>}
      {confirm && <ConfirmSheet title={confirm.ticket ? `${confirm.pack.name}を1パック開けますか？` : `${confirm.pack.name}を${confirm.count}パック買いますか？`} message={confirm.ticket ? `カードパック券を1枚使います(いま ${tickets}枚)` : `ビートP ${cardPackPrice(confirm.pack, confirm.count).toLocaleString()} を使います(いま ${point.toLocaleString()})`} confirmLabel={confirm.ticket ? '券で開ける' : '買って開ける'} onCancel={() => setConfirm(null)} onConfirm={() => { const c = confirm; setConfirm(null); void onBuyPack(c.pack.id, c.count, c.ticket ? 'ticket' : 'point'); }}/>}
    </div>
  );
};
const CardShopStarters = (props) => (cardPackStoneOn() ? <CardShopStartersStone {...props}/> : <CardShopStartersClassic {...props}/>);
const CardShopStartersClassic = ({ db, point, busy, starter, shop, collection = null, onBuyStarter }) => {
  const [confirm, setConfirm] = useState(null);
  const [done, setDone] = useState('');
  const [view, setView] = useState(null);
  // 持っているキット(はじめに選んだもの・買ったもの)も並べて、中身を見られるようにする(買えない)
  const kits = Object.values(db.starters);
  const price = CARD_STARTER_SHOP_PRICE.toLocaleString();
  return (
    <div data-card-shop-starters className="space-y-2 pb-2">
      {done && <div data-card-shop-starter-done className="rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-3 py-2 text-[12px] font-black text-emerald-200" style={JA_WRAP_STYLE}>{jaWrap(done)}</div>}
      <p className="text-[11px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('1つにつき1回・買うとデッキが1つ増えます')}</p>
      {kits.map((k) => {
        const owned = !!((starter && starter.kit === k.id) || (shop && shop.starters && shop.starters[k.id]));
        return (
          <div key={k.id} data-card-shop-starter={k.id} data-card-shop-starter-owned={owned ? '1' : undefined} className={SCREEN_PANEL_CLASS}>
            <div className="flex items-center gap-2">
              <div className="flex shrink-0 gap-0.5">{k.monsters.map((no) => { const m = cardMonsterOf(db, no); return m ? <img key={no} src={CARD_IMG(m.img)} alt={m.name} className="h-[52px] w-[37px] rounded-[4px] object-cover"/> : null; })}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="whitespace-nowrap text-[13px] font-black text-white">{k.name}</span>
                  {owned && <span data-card-shop-starter-owned-badge className="rounded-full bg-emerald-500 px-1.5 text-[10px] font-black text-slate-950">持っています</span>}
                </div>
                <div className="text-[11px] font-bold text-slate-300">モンスター3枚・カード{k.cards.length}枚</div>
                <ChipButton className="mt-1" data-card-shop-starter-contents={k.id} onClick={() => setView(k)}>中身を見る</ChipButton>
              </div>
            </div>
            <PlateButton wide thin={owned} className="mt-2" data-card-shop-starter-buy={k.id} disabled={owned || busy || point < CARD_STARTER_SHOP_PRICE} onClick={() => setConfirm(k)}>{owned ? '持っています' : `${price}ビートP`}</PlateButton>
          </div>
        );
      })}
      {view && <CardStarterContents db={db} kit={view} collection={collection} onClose={() => setView(null)}/>}
      {confirm && <ConfirmSheet title={`「${confirm.name}」を買いますか？`} message={`ビートP ${price} を使います(いま ${point.toLocaleString()})。だぶったカードはビートPになります`} confirmLabel="買う" onCancel={() => setConfirm(null)} onConfirm={async () => { const k = confirm; setConfirm(null); const r = await onBuyStarter(k.id); if (r && r.ok) setDone(`「${k.name}」を買いました。デッキ編成に1つ増えています${r.dupPoint > 0 ? `(だぶったカードはビートP +${r.dupPoint})` : ''}`); }}/>}
    </div>
  );
};
