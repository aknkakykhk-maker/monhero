// 道具の窓は出発前・戦いの合間・地図だけ。向きを変えても選んだ隊員と道具を保つ。
const BEAT_QUEST_ITEMS_SHEET = { open: null };
const beatQuestItemsAsk = (mode) => BEAT_QUEST_ITEMS_ON && BEAT_QUEST_ITEMS_SHEET.open
  ? BEAT_QUEST_ITEMS_SHEET.open(mode) : Promise.resolve('');
const BeatQuestItemsHost = () => {
  const [ask, setAsk] = React.useState(null);
  React.useEffect(() => {
    let pending = null, finish;
    const open = (mode) => {
      if (!pending) pending = new Promise((resolve) => {
        finish = resolve;
        setAsk({ mode, close: (id = '') => { pending = null; finish = null; setAsk(null); resolve(id); } });
      });
      return pending;
    };
    BEAT_QUEST_ITEMS_SHEET.open = open;
    return () => {
      if (BEAT_QUEST_ITEMS_SHEET.open === open) BEAT_QUEST_ITEMS_SHEET.open = null;
      if (finish) finish('');
    };
  }, []);
  return ask ? <BeatQuestItemsSheet key={ask.mode} {...ask} /> : null;
};

// 道具の絵がまだ無いときは、回復・食べ物・お守り・素材の既存の印を使う。
const BeatQuestItemPicture = ({ item }) => {
  const fallback = item.kind === 'charm' ? 'images/home-refresh/items/solo_omamori.webp'
    : item.kind === 'material' ? 'images/home-refresh/items/soul_crystal.webp'
    : ['natsumi', 'fuyumi'].includes(item.id) ? 'images/success/items/uketsugi-grass.png'
    : ['peach_g', 'peach_s', 'banana', 'prune'].includes(item.id) ? 'images/home-refresh/items/fruit_rainbow.webp'
    : ['oily', 'torokachin', 'torokachin_ex'].includes(item.id) ? 'images/home-refresh/items/life_cure.webp'
    : 'images/home-refresh/items/peer_onigiri.webp';
  return <img alt="" draggable={false} src={`images/beat-quest/items/${item.id}.webp`} onError={(e) => {
    if (e.currentTarget.getAttribute('src') !== fallback) e.currentTarget.src = fallback;
  }} />;
};
const BeatQuestItemsGot = ({ ids }) => {
  const got = (ids || []).map((id) => BEAT_QUEST_ITEM_BY_ID[id]).filter(Boolean);
  return got.length ? <div data-bq-items-got="" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '4px 8px', fontSize: 13, fontWeight: 900 }}>
    {got.map((item, i) => <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
      <span className="mhg-ico" style={{ '--ico': '28px' }}><BeatQuestItemPicture item={item} /></span>{item.name} +1
    </span>)}
  </div> : null;
};

const BeatQuestItemsSheet = ({ mode, close }) => {
  const [st, setSt] = React.useState(BEAT_QUEST_STORE.get);
  // 親の画面で読み込み済み。使ったときに保存が済んだ数・ライフだけを反映。
  React.useEffect(() => BEAT_QUEST_STORE.subscribe(setSt), []);
  const [index, setIndex] = React.useState(0), [choice, setChoice] = React.useState('');
  const [busy, setBusy] = React.useState(false), [note, setNote] = React.useState('');
  const lock = React.useRef(false);
  const rest = mode === 'rest', charm = mode === 'charm', bag = mode === 'bag';
  const b = st.battle, run = b?.run, team = b?.members || [], held = st.items || {};
  const who = team[index], key = who && beatQuestMemberKey(who);
  const active = (id) => rest && run?.itemNext?.some((x) => x.id === id && (!x.key || x.key === key));
  const list = BEAT_QUEST_ITEMS.filter((item) => (bag || item.kind === mode) && (held[item.id] > 0 || active(item.id)));
  const use = async (item) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const ok = await beatQuestItemUse(b, item.id, index).catch(() => false);
    setNote(ok ? `${item.name}を使った` : '道具を使えませんでした');
    setBusy(false);
    lock.current = false;
  };
  const chosen = charm && held[choice] > 0 ? choice : '';
  const go = () => { if (!lock.current) close(chosen); };
  return (
    <ModalSheet title={rest ? '道具を使う' : charm ? 'お守りを選ぶ' : '道具'} onClose={bag ? go : null}
      dataProps={{ 'data-bq-adventure-sheet': 'items', 'data-beat-quest-items': mode }}
      footer={<PlateButton data-bq-items-go="" thin={bag} disabled={busy} onClick={go}>{bag ? '閉じる' : rest ? '次の戦いへ ▶' : chosen ? '出発 ▶' : '持たずに出発 ▶'}</PlateButton>}>
      <ViewCss>{BEAT_QUEST_ADVENTURE_SHEET_CSS + BEAT_QUEST_ITEMS_CSS}</ViewCss>
      {rest && who ? <div className="bqi-status">
        <BeatQuestItemsGot ids={run.itemGot} />
        <div className="bqi-team" role="group" aria-label="使う相手">
          {team.map((m, i) => <PlateButton key={i} thin data-bq-item-member={i} aria-pressed={index === i}
            disabled={busy} onClick={() => { setIndex(i); setNote(''); }}>
            <BeatQuestFace m={m} size={32} /><b>{m.name || beatQuestMonName(m.sp)}</b>
            <small>{m.hp > 0 ? `${m.hp}/${m.hpMax}` : '戦闘不能'}</small>
          </PlateButton>)}
        </div>
        <div className="bqi-note" role="status">{note || (run.itemCharm ? `お守り　${BEAT_QUEST_ITEM_BY_ID[run.itemCharm]?.name}` : '使う相手を選ぶ')}</div>
      </div> : null}
      <div className="bqi-list mh-scroll">
        {!list.length ? <ScreenEmpty emoji={<GameIcon src="images/beat-quest-armor/charm-pouch-U.webp" size={44} />}
          lines={[bag ? '道具がありません' : rest ? '使える道具がありません' : 'お守りがありません', 'クエストの戦利品で手に入ります']} /> : null}
        {list.map((item, i) => {
          const { id, name, desc, kind } = item, picked = chosen === id;
          return <React.Fragment key={id}>
            {bag && list[i - 1]?.kind !== kind ? <h4>{{ rest: '戦いの合間', charm: 'お守り', material: '素材' }[kind]}</h4> : null}
            <div className="bqi-row" data-bq-item={id}>
              <BeatQuestItemPicture item={item} />
              <span><b>{name}</b><small>{desc}</small></span><b>×{held[id] || 0}</b>
              {charm ? <PlateButton thin data-bq-item-choose={id} aria-pressed={picked} onClick={() => setChoice(picked ? '' : id)}>{picked ? '外す' : '選ぶ'}</PlateButton> : null}
              {rest ? <PlateButton thin data-bq-item-use={id} disabled={busy || !(held[id] > 0) || !beatQuestItemCanUse(b, id, index)}
                onClick={() => { void use(item); }}>{active(id) ? '使用中' : '使う'}</PlateButton> : null}
            </div>
          </React.Fragment>;
        })}
      </div>
    </ModalSheet>
  );
};
const BEAT_QUEST_ITEMS_CSS = `
[data-beat-quest-items] .mh-msheet-bd{display:flex;flex-direction:column;gap:8px;padding:8px;font-size:13px;font-weight:700;line-height:1.5;font-variant-numeric:tabular-nums}
[data-beat-quest-items] :is(.bqi-list h4,.bqi-row b,.bqi-note,[data-bq-items-got]){color:var(--bqs-ink);text-shadow:none}
[data-beat-quest-items] .mhg-plate{white-space:nowrap;padding:4px;margin:0}
[data-beat-quest-items] .mh-msheet-ft .mhg-plate{width:100%;max-width:280px;min-height:48px;font-size:16px}
[data-beat-quest-items] .mhg-plate[aria-pressed=true]:enabled{border-image:var(--bqs-green) 32 fill / 16px / 0 stretch}
[data-beat-quest-items] .mh-msheet-ft .mhg-plate:not(.thin):enabled{border-image:var(--bqs-green) 32 fill / 16px / 0 stretch;color:#fff1d0;text-shadow:0 1px 2px #251407}
.bqi-status{display:grid;gap:4px;flex:none;align-content:center;min-width:0}
.bqi-team{display:flex;gap:4px;justify-content:center}
.bqi-team .mhg-plate{flex:1;min-width:44px;max-width:152px;height:auto;padding-block:8px}
.bqi-team .mhg-plate>span{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;min-width:0;line-height:1.3}
.bqi-team img{width:32px;height:32px;object-fit:contain}
.bqi-team b{font-size:11px;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.bqi-team [aria-pressed=true] b:before{content:'✓ ';color:#ffe180}
.bqi-team [aria-pressed=true]{outline:2px solid #744419;outline-offset:0}
.bqi-team small{font-size:11px;font-weight:700}
.bqi-note{text-align:center;min-height:20px}
.bqi-list{min-height:0;min-width:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-color:#705137 #dabc8d}
.bqi-list p{color:var(--bqs-muted);font-size:13px}
.bqi-list h4{margin:8px 0 0;font-size:16px;font-weight:900}
.bqi-list h4:first-child{margin-top:0}
.bqi-row{display:grid;grid-template-columns:44px minmax(0,1fr) 28px 56px;align-items:center;gap:4px;padding:4px 0}
.bqi-row+.bqi-row{border-top:1px solid var(--bqs-line)}
[data-beat-quest-items="bag"] .bqi-row{grid-template-columns:44px minmax(0,1fr) 28px}
.bqi-row>img{width:100%;height:44px;object-fit:contain}
.bqi-row>b{text-align:right}
.bqi-row b{white-space:nowrap;font-weight:900}
.bqi-row small{display:block;font-size:11px;color:var(--bqs-muted);word-break:keep-all;overflow-wrap:anywhere}
@container bqSheet (max-width:345px){
  [data-beat-quest-items] .mh-msheet-bd{padding-inline:4px}
  .bqi-row{grid-template-columns:32px minmax(0,1fr) 28px 52px}
}
@container bqSheet (min-width:540px) and (max-height:480px){
  [data-beat-quest-items]:not([data-beat-quest-items="rest"]) .bqi-row>span{display:grid;grid-template-columns:2fr 3fr;gap:8px;align-items:center}
  [data-beat-quest-items]:not([data-beat-quest-items="rest"]) .bqi-row small{font-size:13px}
  [data-beat-quest-items="rest"] .mh-msheet-bd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);grid-template-rows:minmax(0,1fr)}
  .bqi-status{overflow-y:auto;align-content:safe center}
  .bqi-team{flex-direction:column}
  .bqi-team .mhg-plate{max-width:none;min-height:52px;padding-inline:8px}
  .bqi-team .mhg-plate>span{width:100%;grid-template-columns:44px minmax(0,1fr);justify-items:start;align-items:center}
  .bqi-team .mhg-plate>span>:first-child{grid-row:1 / 3;justify-self:center}
  .bqi-team b{font-size:13px}
}
`;
