// モード選びから毎回開く題の画面。読むだけでは保存を変えない。
let beatQuestTitleVisited = false;
// 題を開いている間の印。題はモード選びの上に出るので、効果音とビートクエスト専用の音量を、本編(60-app.jsx)がこの印で入れる。
const BEAT_QUEST_TITLE_OPEN = (() => {
  let on = false; const ls = new Set();
  return { get: () => on, set: (v) => { if (on === v) return; on = v; ls.forEach((f) => f(on)); }, subscribe: (f) => { ls.add(f); return () => { ls.delete(f); }; } };
})();
const useBeatQuestTitleOpen = () => {
  const [on, setOn] = React.useState(BEAT_QUEST_TITLE_OPEN.get);
  React.useLayoutEffect(() => { setOn(BEAT_QUEST_TITLE_OPEN.get()); return BEAT_QUEST_TITLE_OPEN.subscribe(setOn); }, []);
  return on;
};
// 題の右上の「ランキング」(社長 r1226-914)。入口の「ランキング」と同じ窓を出す。
// 記録と進み具合を読み終えてから開く(読む前に開くと、始めたばかりの数を送ってしまう)。遊んだデータが無い人は、見るだけ(story を渡さないので送らない)
const BeatQuestTitleRank = ({ rows, onRows, rank, disabled }) => {
  const [open, setOpen] = React.useState(null), wait = React.useRef(false), alive = React.useRef(true); // open … { st, story }
  React.useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  if (!beatQuestTrialForm() || !beatQuestRecordRankOn()) return null;
  const go = async () => {
    if (wait.current) return; wait.current = true;
    try {
      const now = (rows || []).find((r) => r.n === beatQuestSlotCurrent());
      let story = null; const store = BEAT_QUEST_STORE;
      if (now && now.used) {
        await store.load(); story = await beatQuestStoryLoad();
        if (store !== BEAT_QUEST_STORE || store.get().entryRead !== 'ready' || store.get().tavernPending || store.get().reset) story = null; // 読めなかった・待つ間にデータが替わった時は、見るだけ(始めたばかりの数を送らない)
        const fresh = await beatQuestSlotRows().catch(() => null); if (alive.current && fresh) onRows(fresh); // 読み込みが書きかけの印を片づける事がある。「つづきから」が断られないように控えを取り直す
      }
      if (alive.current) setOpen({ st: BEAT_QUEST_STORE.get(), story: story && Array.isArray(story.cleared) && story.cleared.length ? story : null });
    } catch (_) { if (alive.current) setOpen({ st: BEAT_QUEST_STORE.get(), story: null }); } finally { wait.current = false; }
  };
  return <><PlateButton thin className="bqtt-rank" data-beat-quest-title-rank aria-haspopup="dialog" disabled={disabled || !rows} onClick={() => void go()}>ランキング</PlateButton>
    {open ? <BeatQuestRecordRankSheet st={open.st} story={open.story} profile={rank ? rank.profile : null} renderBreederIcon={rank ? rank.renderBreederIcon : null} onClose={() => setOpen(null)} /> : null}</>;
};
const BeatQuestTitleMenu = ({ onEnter, onBack, rank = null }) => {
  // 出す先の箱は1つのまま、回した時は箱ごと移す。出す先を直に替えると題が作り直され、ボタンが消えて絵も初めからになる。
  const [box] = React.useState(() => document.createElement('div'));
  React.useLayoutEffect(() => { const to = rotationAwarePortalTarget() || document.body; if (box.parentNode !== to) to.appendChild(box); });
  React.useLayoutEffect(() => { BEAT_QUEST_TITLE_OPEN.set(true); return () => { BEAT_QUEST_TITLE_OPEN.set(false); box.remove(); }; }, []);
  const [instant] = React.useState(beatQuestTitleVisited);
  const [rows, setRows] = React.useState(null), [purpose, setPurpose] = React.useState(''), [error, setError] = React.useState('');
  const busy = React.useRef(false), [working, setWorking] = React.useState(false);
  React.useEffect(() => {
    let alive = true; beatQuestTitleVisited = true;
    void beatQuestSlotRows().then((list) => { if (alive) setRows(list); }).catch(() => { if (alive) setError('データを読み込めませんでした。'); });
    return () => { alive = false; };
  }, []);
  const used = (rows || []).filter((r) => r.used), vacant = (rows || []).find((r) => !r.used);
  const choose = async (row) => {
    if (!row || busy.current || beatQuestSlotStale()) return;
    busy.current = true; setWorking(true); setError('');
    try {
      const snap = await beatQuestSlotSnapshot(row.n);
      if (beatQuestSlotStale() || [...row.snapshot].some(([key, raw]) => snap.get(key) !== raw)) throw Error('記録が替わった');
      if (row.n === beatQuestSlotCurrent()) { onEnter(); return; }
      if (await beatQuestSlotChoose(row.n, false, snap)) return;
    } catch (_) {}
    busy.current = false; setWorking(false); setError('保存できませんでした。開き直してください。');
  };
  const more = (kind) => { if (!working) setPurpose(kind); };
  const controls = <>
    {error ? <p role="alert">{error}</p> : !rows ? <p role="status">データを読み込んでいます。</p> : <>
      {used.length > 0 && <PlateButton data-beat-quest-opening-go data-beat-quest-title-continue disabled={working} onClick={() => used.length === 1 ? void choose(used[0]) : more('continue')}>つづきから</PlateButton>}
      {/* 「つづきから」だけを大きい金の板にし、控えの2つは同じ大きさで下に並べる(社長 2026-12-30「サイズ感とかバランス悪い」)。初めての人は「はじめから」が金の板 */}
      {used.length > 0 ? <div className="bqtt-sub">
        <PlateButton thin data-beat-quest-title-new disabled={working} onClick={() => vacant ? void choose(vacant) : more('full')}>はじめから</PlateButton>
        <PlateButton thin data-beat-quest-title-manage disabled={working} onClick={() => more('manage')}>データを管理</PlateButton>
      </div> : <PlateButton data-beat-quest-title-new data-beat-quest-opening-go disabled={working} onClick={() => vacant ? void choose(vacant) : more('full')}>はじめから</PlateButton>}
    </>}
  </>;
  const node = <><BeatQuestTitle instant={instant} trip={false} trial={beatQuestTrialOn()} menu={controls} top={<BeatQuestTitleRank rows={rows} onRows={setRows} rank={rank} disabled={working} />} onBack={() => { if (!busy.current) onBack(); }} onDone={onEnter} />
    {purpose && <BeatQuestSlotScreen purpose={purpose} onClose={() => setPurpose('')} onSelect={(row) => { setPurpose(''); void choose(row); }} />}
  </>;
  return ReactDOM.createPortal(node, box);
};

// ビートクエストの入口。いつもは選んだデータへ直行し、このボタンを押した時だけ3つを読む。
const BeatQuestSlotButton = ({ at, onCurrent = null }) => {
  const [open, setOpen] = React.useState(false);
  return <>
    <ViewCss>{BEAT_QUEST_SLOT_BUTTON_CSS}</ViewCss>
    <button type="button" data-beat-quest-slot-open={at} aria-haspopup="dialog" onClick={() => setOpen(true)}>データを管理</button>
    {open ? <BeatQuestSlotScreen onClose={() => setOpen(false)} onCurrent={onCurrent} /> : null}
  </>;
};

// 相棒は今の隊から外れていても、最初に選んだ種族の名前と染めた色で出す。
// 最高Lvも、酒場にいる仲間の分まで含めて求める。
const beatQuestSlotProfile = ({ starter, party, story, date }) => {
  const sp = starter?.pick;
  const partner = sp ? party.members.find((m) => !m.from && m.sp === sp) || { sp, ...party.look?.[sp] } : null;
  const exp = Object.values(party.bank).reduce((high, value) => Math.max(high, value), Math.max(...party.members.map((m) => m.exp)));
  const no = Math.max(1, ...story.started, ...story.cleared);
  const at = beatQuestStoryAt(no);
  const episode = at && at.ch.chapter > 1 ? '第' + at.ch.chapter + '章 第' + at.ep.no + '話' : '第' + no + '話';
  const day = new Date(date);
  return {
    partner, name: partner ? partner.name || beatQuestMonName(sp) : '相棒を選ぶ前',
    lv: beatQuestLevelOf(exp).lv.toLocaleString('ja-JP'), episode,
    last: date && Number.isFinite(day.getTime()) ? day.toLocaleDateString('ja-JP') : '—',
  };
};

const BeatQuestSlotCard = ({ row, busy, onChoose, onErase, last, eraseOnly = false, continueOnly = false }) => {
  const { n, used } = row, active = n === beatQuestSlotCurrent();
  const info = used ? beatQuestSlotProfile(row) : null;
  return <div className="bqslot">
    <TapCard data-beat-quest-slot={n} className="bqslot-pick" disabled={busy || eraseOnly} aria-current={active ? 'true' : undefined} onClick={() => onChoose(n)}>
      <span className="bqslot-label">データ{n}{active && <small>選択中</small>}{last && <small>最後に遊んだ</small>}</span>
      {row.unreadable ? <span className="bqslot-empty">読み込めませんでした</span> : info ? <>
        <span className="bqslot-art">{info.partner
          ? <BeatQuestBody m={info.partner} size={240} />
          : <img src="images/ui/beat-quest-hub/hub-party-real.webp" alt="" />}</span>
        <span className="bqslot-info"><b style={{ '--bq-name-size': Array.from(info.name).length || 1 }}>{info.name}</b><span>最高Lv.{info.lv}</span><span>{info.episode}まで</span></span>
        <small className="bqslot-last">最後に遊んだ日 {info.last}</small>
      </> : <span className="bqslot-empty"><span aria-hidden="true">＋</span>新しく始める</span>}
    </TapCard>
    {used && !continueOnly ? <ModalSheetButton kind="danger" data-beat-quest-slot-erase={n} disabled={busy} aria-label={'データ' + n + 'を消す'} onClick={() => onErase(n)}>消す</ModalSheetButton> : null}
  </div>;
};

const BeatQuestSlotScreen = ({ onClose, onCurrent, purpose = 'manage', onSelect = null }) => {
  const [rows, setRows] = React.useState(null), [erase, setErase] = React.useState(null);
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  React.useEffect(() => {
    let alive = true;
    void beatQuestSlotRows().then((list) => {
      if (alive) setRows(list);
    }).catch(() => { if (alive) setError('データを読み込めませんでした。'); });
    return () => { alive = false; };
  }, []);
  const back = () => {
    if (busy) return;
    if (erase) setErase(null);
    else onClose();
  };
  const choose = async (n, remove = false) => {
    if (busy) return;
    if (!remove && onSelect) { onSelect(rows.find((row) => row.n === n)); return; }
    if (!remove && n === beatQuestSlotCurrent()) { onClose(); if (onCurrent) onCurrent(); return; }
    setBusy(true);
    try {
      const saved = remove ? rows.find((row) => row.n === n).snapshot : null;
      if (await beatQuestSlotChoose(n, remove, saved)) return;
    } catch (_) { /* 下で画面に知らせる */ }
    setBusy(false);
    setErase(null);
    setError('保存できませんでした。空き容量を確かめて、開き直してください。');
  };
  const confirm = () => {
    if (erase.step === 1) setErase({ ...erase, step: 2 });
    else void choose(erase.n, true);
  };
  const title = erase ? 'データ' + erase.n + (erase.step === 1 ? 'を消しますか？' : 'を本当に消しますか？') : purpose === 'continue' ? 'つづきから' : purpose === 'full' ? '空きがありません' : 'データを管理';
  const shown = rows?.filter((row) => purpose !== 'continue' || row.used), recent = Math.max(0, ...(rows || []).filter((row) => row.used).map((row) => row.date));
  return <ModalSheet title={title} onClose={busy ? null : back} size={erase ? 'fit' : 'wide'}
    dataProps={{ 'data-bq-adventure-sheet': 'slots', 'data-beat-quest-slots': '' }}
    footer={<>
      <ModalSheetButton back onClick={back} disabled={busy}>{erase ? 'やめる' : '閉じる'}</ModalSheetButton>
      {erase && <ModalSheetButton kind="danger" data-beat-quest-slot-confirm={erase.step} disabled={busy} onClick={confirm}>消す</ModalSheetButton>}
    </>}>
    <ViewCss>{BEAT_QUEST_ADVENTURE_SHEET_CSS}{BEAT_QUEST_SLOT_CSS}</ViewCss>
    {error ? <p role="alert" style={JA_WRAP_STYLE}>{jaWrap(error)}</p> : erase ? <div className="bqslot-warn">
      {erase.step === 2 && <p>一度消すと元に戻せません。</p>}
      <p><b>消える物</b>物語の進み・仲間とLv</p>
      <p><b>残る物</b>アイテム・共有経験値</p>
    </div> : rows ? <>
      <p className="bqslot-note">{purpose === 'full' ? '空きがありません。消すデータを選んでください。' : 'データを替えても、アイテムと共有経験値は同じ物を使います'}</p>
      <div className="bqslot-list">{shown.map((row) => <BeatQuestSlotCard key={row.n} row={row} busy={busy} onChoose={choose} onErase={(n) => setErase({ n, step: 1 })} last={row.used && !!recent && row.date === recent && rows.filter((x) => x.used && x.date === recent).length === 1} eraseOnly={purpose === 'full'} continueOnly={purpose === 'continue'} />)}</div>
    </> : <p role="status">データを読み込んでいます。</p>}
  </ModalSheet>;
};

// 古い画面からの書き込みは保存の窓口で止める。閉じて続きを遊んでしまわないようにする。
const BeatQuestSlotStaleNotice = () => {
  const [stale, setStale] = React.useState(false);
  React.useEffect(() => {
    if (!BEAT_QUEST_SLOTS_ON || !beatQuestOpen()) return undefined;
    const show = () => setStale(true);
    window.addEventListener('beat-quest-stale', show);
    if (beatQuestSlotStale()) show();
    return () => window.removeEventListener('beat-quest-stale', show);
  }, []);
  if (!stale) return null;
  return <ModalSheet title="ビートクエスト" size="fit" zIndex={MODAL_Z.confirm}
    dataProps={{ 'data-beat-quest-slot-stale': '', 'data-bq-adventure-sheet': 'stale' }}
    footer={<ModalSheetButton onClick={() => window.location.reload()}>開き直す</ModalSheetButton>}>
    <ViewCss>{BEAT_QUEST_ADVENTURE_SHEET_CSS}</ViewCss>
    <p role="alert" style={{ color: 'var(--bqs-ink)' }}>別の画面でデータが替わりました。<br />開き直してください。</p>
  </ModalSheet>;
};

const BEAT_QUEST_SLOT_BUTTON_CSS = `
[data-beat-quest-slot-open]{position:absolute;z-index:6;min-height:44px;padding:0 8px;border:0;background:none;border-image:url(images/ui/beat-quest-battle/battle-btn.png) 24 fill/10px stretch;color:#fff3d5;font-size:11px;font-weight:900;line-height:1.3;white-space:nowrap}
[data-beat-quest-slot-open]:active{transform:translateY(2px)}
/* 第1話の途中でも、冒険に入る前に切り替えられる。 */
.mhbh-entry:has([data-beat-quest-slot-open=mode]){padding-right:88px}
.mhbh-entry [data-beat-quest-slot-open=mode]{right:0;top:50%;transform:translateY(-50%)}
.mhbh-entry:has([data-beat-quest-slot-open=mode]) .kids{display:none}
@media(max-width:379px){
 .mhbh-entry:has([data-beat-quest-slot-open=mode]) .mhms-ico{display:none}
 .mhbh-entry:has([data-beat-quest-slot-open=mode]) .tag{left:72px}
}
/* 入口の絵の「遊び方」と同じ高さ。狭い横でも体験版の印と重ねない。 */
[data-beat-quest-slot-open=hub]{top:8px;right:72px}
.mhbh-stage:has([data-beat-quest-slot-open]) .bqhow-open.hub{min-width:60px}
[data-rhythm-hub] .mhbh-stage:has([data-beat-quest-slot-open]):not(:has(.mhbh-boss)) .mhbh-title{max-width:calc(100% - 176px);display:block}
[data-rhythm-hub] .mhbh-stage:has([data-beat-quest-slot-open]):not(:has(.mhbh-boss)) .mhbh-title .logo{width:min(132px,100%);max-height:32px;object-fit:contain;object-position:left}
.mhbh-stage:has(.mhbh-boss) [data-beat-quest-slot-open]{left:72px;top:92px;right:auto}
`;

const BEAT_QUEST_SLOT_CSS = `
[data-beat-quest-slots] .mh-msheet-bd{font-size:13px;font-weight:700;line-height:1.5}
[data-beat-quest-slots] .mh-msheet-bd p{color:var(--bqs-ink)}
[data-beat-quest-slots] .mh-msheet-btn.danger{background:#892c20;border:1px solid #fcaa9d;border-radius:12px;color:white;box-shadow:0 2px 0 #481b10}
.bqslot-warn p{margin:8px 0}.bqslot-warn b{display:inline-block;min-width:5em}
.bqslot-note{text-align:center;font-size:11px;white-space:nowrap;margin:0 0 8px}
.bqslot-list{display:grid;gap:8px;grid-auto-rows:1fr}
.bqslot{display:flex;align-items:center;gap:8px;min-width:0}
.bqslot .mh-msheet-btn.danger{flex:none;min-width:52px;padding:0 8px;font-size:13px}
.bqslot .bqslot-pick{position:relative;display:grid;grid-template-columns:32% minmax(0,1fr);grid-template-rows:auto 1fr auto;align-items:center;flex:1;min-width:0;min-height:112px;margin:0 0 4px;padding:8px;column-gap:8px;background:#273d34 url(images/ui/beat-quest-battle/battle-header.png) center/cover;color:#fff3d5;text-align:left;white-space:nowrap;border:1px solid #71553a;border-radius:16px;font-size:13px;font-weight:700;line-height:1.3;font-variant-numeric:tabular-nums;box-shadow:0 3px 0 #38271d}
.bqslot .bqslot-pick[aria-current]{outline:2px solid #fde047;outline-offset:-3px}
.bqslot-label{display:flex;align-items:center;flex-wrap:wrap;gap:4px;font-weight:900;color:#fde68a}
.bqslot-label small{font-size:11px;color:#fff3d5}
.bqslot-art{grid-area:1/1/4/2;min-width:0;align-self:stretch;position:relative;margin-right:8px}
.bqslot-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.bqslot-info{display:grid;gap:0;min-width:0;container-type:inline-size}
.bqslot-info b{font-size:clamp(12px,calc(98cqi / var(--bq-name-size)),var(--bq-name-max,16px));line-height:1.15;white-space:normal;word-break:break-all;text-wrap:balance}
.bqslot-last{font-size:11px}
.bqslot-empty{display:flex;align-items:center;gap:8px;font-size:16px;grid-area:2/1/4/3;justify-self:center}
.bqslot-empty span{font-size:20px}
.bqslot:has(.bqslot-empty):not(:has(.danger)) .bqslot-label{grid-column:1/-1;margin-left:calc(32% + 8px)}
@container bqSheet (max-width:354px){
  .bqslot-note{font-size:10px;letter-spacing:-.04em}
  .bqslot .bqslot-pick{grid-template-columns:24% minmax(0,1fr);column-gap:4px;font-size:11px}
  .bqslot-info{--bq-name-max:13px}
  .bqslot .mh-msheet-btn.danger{min-width:44px}
}
@container bqSheet (min-width:452px) and (min-aspect-ratio:1/1){
  [data-beat-quest-slots] .mh-msheet-box.wide{max-width:760px}
  [data-beat-quest-slots] .mh-msheet-bd{padding:4px 8px;border-width:4px}
  .bqslot-list{grid-template-columns:repeat(3,minmax(0,1fr))}
  .bqslot{align-items:stretch;flex-direction:column;gap:4px}
  .bqslot .bqslot-pick{grid-template-columns:35% minmax(0,1fr);min-height:min(164px,calc(100cqh - 192px));column-gap:4px}
  .bqslot .mh-msheet-btn.danger{align-self:center;min-width:88px;margin-bottom:4px}
  .bqslot .bqslot-label,.bqslot:has(.bqslot-empty):not(:has(.danger)) .bqslot-label,.bqslot-last{grid-column:1/-1;justify-content:center;text-align:center;margin:0}
  .bqslot-art{grid-area:2/1/3/2}
  .bqslot-info{--bq-name-max:13px}
  .bqslot-empty{grid-area:2/1/3/3}
}
@container bqSheet (min-aspect-ratio:1/1) and (max-width:620px){
  .bqslot .bqslot-pick{font-size:11px;min-height:96px;padding:4px}
  .bqslot-note{margin-bottom:4px}
}
`;
