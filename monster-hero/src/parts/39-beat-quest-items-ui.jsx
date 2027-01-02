// 道具の窓は2つ。bag=隊の枠(お守り1つ・道具3つ)を選ぶ窓、rest=戦いの合間に使う窓。向きを変えても選んだ隊員と道具を保つ。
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

const BeatQuestItemPicture = ({ item }) => {
  const src = BEAT_QUEST_ITEM_PAINT[item.id];
  return src ? <img alt="" draggable={false} src={src} /> : null;
};
// 狭い枠では、言葉の切れ目でだけ折る
const beatQuestItemNameWrap = (name) => name.split(/(?=オイル$|グミ$|バッチ$|バナナ$|プルーン$|もどき$|てんこもり$|せんべい$|水さし$|しっぽ$|かたまり$|像$|EX$)/).map((x, i) => <React.Fragment key={i}>{i ? <wbr /> : null}{x}</React.Fragment>);
const BeatQuestItemsGot = ({ ids }) => {
  const got = (ids || []).map((id) => BEAT_QUEST_ITEM_BY_ID[id]).filter(Boolean);
  return got.length ? <div data-bq-items-got="" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '4px 8px', fontSize: 13, fontWeight: 900 }}>
    {got.map((item, i) => <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
      <span className="mhg-ico" style={{ '--ico': '28px' }}><BeatQuestItemPicture item={item} /></span>{item.name} +1
    </span>)}
  </div> : null;
};

// 戦いの合間の「道具」。窓は押した時だけ開く(使わない人は「次の戦いへ」を1回押すだけ)
const beatQuestGotLine = (run) => {
  const names = [run.dropTaken && beatQuestDropName(run.dropTaken), ...(BEAT_QUEST_ITEMS_ON ? run.itemGot || [] : []).map((id) => BEAT_QUEST_ITEM_BY_ID[id]?.name)].filter(Boolean);
  return names.length ? <>{names.join('・')}を入手<br /></> : null;
};
const beatQuestItemRestShown = (b) => beatQuestItemRest(b) && !!((b.run.itemBag || []).length || b.run.itemNext?.length);
const BeatQuestItemRestButton = ({ b }) => (beatQuestItemRestShown(b)
  ? <PlateButton thin data-bq-item-rest onClick={() => { void beatQuestItemsAsk('rest'); }}>道具 残り{(b.run.itemBag || []).length}</PlateButton> : null);
const BeatQuestItemRestRow = ({ b, children }) => (beatQuestItemRestShown(b) ? <PlateRow><BeatQuestItemRestButton b={b} />{children}</PlateRow> : children);

const BeatQuestItemsSheet = ({ mode, close }) => {
  const [st, setSt] = React.useState(BEAT_QUEST_STORE.get);
  // 親の画面で読み込み済み。使ったときに保存が済んだ数・ライフだけを反映。
  React.useEffect(() => BEAT_QUEST_STORE.subscribe(setSt), []);
  const [index, setIndex] = React.useState(0), [choice, setChoice] = React.useState('');
  const [busy, setBusy] = React.useState(false), [note, setNote] = React.useState('');
  const lock = React.useRef(false);
  const rest = mode === 'rest', bag = !rest;
  const b = st.battle, run = b?.run, team = b?.members || [], held = st.items || {};
  const who = team[index], key = who && beatQuestMemberKey(who);
  const active = (id) => rest && run?.itemNext?.some((x) => x.id === id && (!x.key || x.key === key));
  // 隊の枠
  const set = beatQuestItemSetOf(st), [slot, setSlot] = React.useState('charm');
  const slots = [['charm', 'お守り', set.charm], ...set.bag.map((id, i) => [i, `道具${i + 1}`, id])], now = slots.find(([k]) => k === slot)[2];
  const inUse = (id) => slots.filter(([, , x]) => x === id).length, carried = rest ? run?.itemBag || [] : [];
  const kind = rest ? 'rest' : slot === 'charm' ? 'charm' : 'rest';
  const list = BEAT_QUEST_ITEMS.filter((item) => item.kind === kind && (rest ? carried.includes(item.id) || active(item.id) : held[item.id] > 0));
  const put = async (id) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setNote('');
    const ok = await beatQuestItemSetPut(slot, id).catch(() => false);
    if (!ok) setNote('枠に入れられませんでした');
    else if (id && slot !== 'charm') { const next = slots.find(([k, , x]) => k !== 'charm' && k !== slot && !x); if (next) setSlot(next[0]); } // 続けて次の空きへ
    setBusy(false); lock.current = false;
  };
  const use = async (item) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    const ok = await beatQuestItemUse(b, item.id, index).catch(() => false);
    setNote(ok ? `${item.name}を使った` : '道具を使えませんでした');
    setBusy(false);
    lock.current = false;
  };
  const go = () => { if (!lock.current) close(''); };
  const left = (id) => (rest ? carried.filter((x) => x === id).length : held[id] || 0);
  return (
    <ModalSheet title={rest ? '道具を使う' : '隊の道具'} onClose={go}
      dataProps={{ 'data-bq-adventure-sheet': 'items', 'data-beat-quest-items': mode }}
      footer={<PlateButton data-bq-items-go="" thin disabled={busy} onClick={go}>閉じる</PlateButton>}>
      <ViewCss>{BEAT_QUEST_ADVENTURE_SHEET_CSS + BEAT_QUEST_ITEMS_CSS}</ViewCss>
      {bag ? <div className="bqi-status">
        <div className="bqi-slots" role="group" aria-label="隊の枠">
          {slots.map(([k, label, id]) => <button key={k} type="button" className={id ? '' : 'none'} data-bq-item-slot={k} aria-pressed={slot === k} disabled={busy} onClick={() => { setSlot(k); setNote(''); }}>
            <span className="cp">{label}</span>{id ? <BeatQuestItemPicture item={BEAT_QUEST_ITEM_BY_ID[id]} /> : <em>＋</em>}<b>{id ? beatQuestItemNameWrap(BEAT_QUEST_ITEM_BY_ID[id].name) : '空き'}</b>
          </button>)}
        </div>
        <div className="bqi-note" role="status">{note || (now ? beatQuestItemWhoSay(BEAT_QUEST_ITEM_BY_ID[now], beatQuestFieldParty(st.party, st.starter).members) || BEAT_QUEST_ITEM_BY_ID[now].desc : slot === 'charm' ? '戦いの間ずっと効く' : '戦いの合間に使える')}</div>
      </div> : null}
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
          lines={[rest ? '持ってきた道具がありません' : kind === 'charm' ? 'お守りがありません' : '道具がありません', rest ? '冒険に出る前に、隊の道具に入れます' : 'クエストの戦利品で手に入ります']} /> : null}
        {list.map((item) => {
          const { id, name, desc } = item, on = now === id, out = !on && inUse(id) >= (held[id] || 0);
          return <div key={id} className="bqi-row" data-bq-item={id}>
            <BeatQuestItemPicture item={item} />
            <span><b>{name}</b><small>{desc}</small></span><b>×{left(id)}</b>
            {bag ? <PlateButton thin data-bq-item-choose={id} aria-pressed={on} disabled={busy || out} onClick={() => { void put(on ? '' : id); }}>{on ? '外す' : '入れる'}</PlateButton>
              : <PlateButton thin data-bq-item-use={id} disabled={busy || !(held[id] > 0) || !beatQuestItemCanUse(b, id, index)}
                onClick={() => { void use(item); }}>{active(id) ? '使用中' : '使う'}</PlateButton>}
          </div>;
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
.bqi-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.bqi-slots button{display:grid;grid-template-rows:16px 52px minmax(28px,auto);justify-items:center;align-items:center;min-width:0;padding:4px 2px;border:1px solid var(--bqs-line);border-radius:12px;background:#fff7e033;color:var(--bqs-ink);font:inherit}
.bqi-slots button[aria-pressed=true]{border-color:#2f6a57;outline:2px solid #2f6a57;outline-offset:-1px;background:#2f6a5722}
.bqi-slots .cp{font-size:11px;font-weight:700;color:var(--bqs-muted)}
.bqi-slots img{width:52px;height:52px;object-fit:contain}
.bqi-slots em{font-style:normal;font-size:24px;line-height:1;color:var(--bqs-muted)}
.bqi-slots b{font-size:11px;font-weight:900;line-height:14px;text-align:center;word-break:keep-all}
.bqi-row>img{width:100%;height:44px;object-fit:contain}
.bqi-row>b{text-align:right}
.bqi-row b{white-space:nowrap;font-weight:900}
.bqi-row small{display:block;font-size:11px;color:var(--bqs-muted);word-break:keep-all;overflow-wrap:anywhere}
@container bqSheet (max-width:345px){
  [data-beat-quest-items] .mh-msheet-bd{padding-inline:4px}
  .bqi-row{grid-template-columns:32px minmax(0,1fr) 28px 52px}
}
@container bqSheet (min-width:540px) and (max-height:480px){
  .bqi-slots{grid-template-columns:repeat(2,minmax(0,1fr))}
  [data-beat-quest-items] .mh-msheet-bd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);grid-template-rows:minmax(0,1fr)}
  .bqi-status{overflow-y:auto;align-content:safe center}
  .bqi-team{flex-direction:column}
  .bqi-team .mhg-plate{max-width:none;min-height:52px;padding-inline:8px}
  .bqi-team .mhg-plate>span{width:100%;grid-template-columns:44px minmax(0,1fr);justify-items:start;align-items:center}
  .bqi-team .mhg-plate>span>:first-child{grid-row:1 / 3;justify-self:center}
  .bqi-team b{font-size:13px}
}
`;
