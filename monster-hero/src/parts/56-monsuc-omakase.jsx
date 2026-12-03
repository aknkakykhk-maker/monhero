// ===== モンヒロサクセスの「おまかせ育成」(2026-12-03 社長・追跡表 r1203-002) =====
// 編成はいつもどおり自分で決め、最後の段(6/6)で「おまかせ育成」を選ぶと、方針(攻め・守り・バランス)に寄せて AI が最後まで育てる。
//   ・1日1回(ほかの日替わりと同じ朝4時に戻る・jstDayKey4)。回数を増やす「おまかせ育成券」はマーケットのビートP交換所(モンサクのタブ)で交換
//   ・中身はオート育成(56-monsuc-omakase-ai.jsx の msxOmaPlay)。強さは自分で育てた場合の6割くらい
//   ・終わったら名場面のダイジェスト(MsxOmaDigest)→ いつもの引退(評価・能力ポイント・保存枠・ランキング)へ
// ★保存は新しいキー mh_monsuc_omakase_v1 だけ(CLAUDE.md ⑦)。{ v:1, day:'YYYY-MM-DD'(朝4時区切り), used:その日に使った無料の回数, tickets:券の数 }
//   途中の育成 mh_monsuc_run_v1 には、足した項目 omakase:{ policy, scenes, seen } を持たせる(無い保存は今までどおり)
//   券はビートPと1つの取引で保存する(どちらかが書けなければ両方戻す。持ちこみの交換 monsucShopBuy と同じ)

const MSX_OMA_KEY = 'mh_monsuc_omakase_v1';
const MSX_OMA_FREE = 1; // 1日の無料の回数
const MSX_OMA_TICKET_MAX = 99;
const MSX_OMA_TICKET_OFFER = Object.freeze({ id: 'monsuc_omakaseTicket', itemId: 'omakaseTicket', cost: 300, kind: 'monsuc' });
const msxOmaToday = () => (typeof jstDayKey4 === 'function' ? jstDayKey4() : new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10));
const msxOmaNorm = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const n = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
  return { ...o, v: 1, day: typeof o.day === 'string' ? o.day.slice(0, 12) : '', used: n(o.used), tickets: Math.min(MSX_OMA_TICKET_MAX, n(o.tickets)) };
};
// 今日の残り(無料・券)
const msxOmaLeft = (o) => { const x = msxOmaNorm(o); const free = x.day === msxOmaToday() ? Math.max(0, MSX_OMA_FREE - x.used) : MSX_OMA_FREE; return { free, tickets: x.tickets, total: free + x.tickets }; };
const msxOmaRead = async () => { try { return msxOmaNorm(await storeGet(MSX_OMA_KEY, null)); } catch (e) { return msxOmaNorm(null); } };
// 1回使う(無料が先・なければ券)。返り値 { ok, via:'free'|'ticket', before }。保存できなければ ok:false
const msxOmaUse = async () => {
  const before = await msxOmaRead(); const left = msxOmaLeft(before); const today = msxOmaToday();
  let next = null; let via = null;
  if (left.free > 0) { via = 'free'; next = { ...before, day: today, used: (before.day === today ? before.used : 0) + 1 }; }
  else if (left.tickets > 0) { via = 'ticket'; next = { ...before, tickets: before.tickets - 1 }; }
  if (!next) return { ok: false, reason: 'none' };
  try { const r = await storeSet(MSX_OMA_KEY, next); if (r === false) return { ok: false, reason: 'save' }; } catch (e) { return { ok: false, reason: 'save' }; }
  return { ok: true, via, before };
};
// 育成を始められなかったとき(保存の失敗)だけ、使った1回を戻す
const msxOmaUndo = async (use) => {
  if (!use || !use.ok) return;
  const cur = await msxOmaRead(); const today = msxOmaToday();
  const next = use.via === 'free' ? { ...cur, used: cur.day === today ? Math.max(0, cur.used - 1) : cur.used } : { ...cur, tickets: Math.min(MSX_OMA_TICKET_MAX, cur.tickets + 1) };
  try { await storeSet(MSX_OMA_KEY, next); } catch (e) {}
};
// 交換所: 券をビートPで交換する(値段は表から決め直す)
const msxOmaTicketBuy = async (quantity = 1) => {
  if (typeof monsucShopOpen === 'function' && !monsucShopOpen()) return { ok: false, reason: 'soon' };
  const q = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
  const cost = MSX_OMA_TICKET_OFFER.cost * q;
  const beforePoints = await loadRhythmEventPoints();
  const stored = await storeGet(MSX_OMA_KEY, null, false);
  const cur = msxOmaNorm(stored);
  if (cur.tickets + q > MSX_OMA_TICKET_MAX) return { ok: false, reason: 'omaMax', eventPoints: beforePoints };
  if (!(beforePoints >= cost)) return { ok: false, reason: 'points', eventPoints: beforePoints, cost };
  const next = { ...cur, tickets: cur.tickets + q };
  const nextPoints = beforePoints - cost;
  const saved = await saveStoredValuesOrRollback([
    { key: RHYTHM_EVENT_POINTS_KEY, before: beforePoints, next: nextPoints },
    { key: MSX_OMA_KEY, before: stored, next },
  ], storeGet, storeSet);
  if (!saved) return { ok: false, reason: 'save', eventPoints: beforePoints };
  return { ok: true, eventPoints: nextPoints, cost, have: next.tickets };
};

// 途中の育成に持たせる項目(msxNormRun から呼ぶ)。壊れていれば持たない
const msxOmaNormRun = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const policy = ['atk', 'def', 'bal'].includes(raw.policy) ? raw.policy : 'bal';
  const scenes = (Array.isArray(raw.scenes) ? raw.scenes : []).filter((x) => x && typeof x === 'object' && typeof x.k === 'string').slice(0, 12).map((x) => ({
    k: String(x.k).slice(0, 8), turn: Number.isFinite(Number(x.turn)) ? Math.max(1, Math.min(99, Math.floor(Number(x.turn)))) : 1,
    ...(typeof x.name === 'string' ? { name: x.name.slice(0, 40) } : {}), ...(typeof x.stat === 'string' ? { stat: x.stat.slice(0, 8) } : {}),
    ...(x.won === true ? { won: true } : {}), ...(typeof x.kind === 'string' ? { kind: x.kind.slice(0, 12) } : {}), ...(Number.isFinite(Number(x.round)) ? { round: Number(x.round) } : {}),
    ...(typeof x.foe === 'string' ? { foe: x.foe.slice(0, 24) } : {}),
  }));
  return { policy, scenes, seen: raw.seen === true };
};

// 本番で最後まで育てる(試合の芯と表を読んでから)。返り値 { s, scenes } / 読めなければ null
const msxOmaRunAll = async (SUC, s0, policy, nick) => {
  let engine = null;
  try { const a = await Promise.all([msxR3LoadEngine(), typeof msxR3LoadTables === 'function' ? msxR3LoadTables() : null]); engine = a[0]; } catch (e) { engine = null; }
  if (!engine) return null;
  const own = typeof SUC.techsOf === 'function' ? (SUC.techsOf(s0.species) || []) : [];
  const r = msxOmaPlay(SUC, s0, {
    policy,
    fight: (s) => msxR3Fight(engine, SUC, { s, nick: nick || '' }),
    cupName: (b) => (typeof msxR3BattleName === 'function' ? msxR3BattleName(SUC, b) : '大会'),
    techName: (id) => { const t = own.find((x) => x && x.id === id); return t && t.name ? t.name : String(id); },
  });
  return { s: r.s, scenes: msxOmaDigest(r.scenes) };
};

const MSX_OMA_CSS = `
.msx .oma-btn{margin-top:6px;width:100%;min-height:48px;border-radius:14px;border:1px solid #7dd3fc;background:#0c4a6e;color:#e0f2fe;font-size:14px;font-weight:900;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px;text-align:center}
.msx .oma-btn small{font-size:10.5px;font-weight:700;color:#bae6fd}
.msx .oma-btn:disabled{opacity:.55}
.msx .oma-pol{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}
.msx .oma-pol button{min-height:64px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;font-weight:900;font-size:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center}
.msx .oma-pol button.sel{border-color:#fde047;box-shadow:0 0 0 1px #fde047 inset}
.msx .oma-pol button i{font-style:normal;font-size:20px}
.msx .oma-desc{font-size:11.5px;line-height:1.6;color:#e2e8f0;min-height:36px}
.msx .oma-left{font-size:11px;color:#bae6fd;line-height:1.6}
.msx .oma-card{background:#1e1a36;border:1px solid #fde047;border-radius:14px;padding:8px;text-align:center}
.msx .oma-card .w{font-size:10.5px;color:#cbd5e1}
.msx .oma-card b{display:block;font-size:15px;font-weight:900;margin-top:2px;word-break:auto-phrase}
.msx .oma-stamp{paint-order:stroke fill}
.msx .oma-dots{display:flex;justify-content:center;gap:5px;margin:6px 0 0}
.msx .oma-dots i{width:7px;height:7px;border-radius:50%;background:#3b3566}
.msx .oma-dots i.on{background:#fde047}
`;

// 6/6 の段の「おまかせ育成」ボタンと、方針を選ぶ窓。onGo(policy) で始める
function MsxOmaStartBtn({ onGo }) {
  const [left, setLeft] = useState(null);
  const [open, setOpen] = useState(false);
  const [pol, setPol] = useState('bal');
  useEffect(() => { let alive = true; msxOmaRead().then((o) => { if (alive) setLeft(msxOmaLeft(o)); }); return () => { alive = false; }; }, [open]);
  const none = !!left && left.total <= 0;
  const p = msxOmaPolicy(pol);
  return (<>
    <style>{MSX_OMA_CSS}</style>
    <button type="button" className="oma-btn" disabled={!left || none} onClick={() => setOpen(true)} data-msx-oma-open>
      <span>🤖 おまかせ育成</span>
      <small>{!left ? '読み込んでいます…' : none ? '今日の分は使いました(朝4時に戻ります)' : `今日の無料 あと${left.free}回・おまかせ育成券 ${left.tickets}枚`}</small>
    </button>
    {open ? <div className="msx-ov msx-fade" data-msx-oma-sheet><div className="msx-sheet">
      <div style={{ fontSize: 14, fontWeight: 900 }}>🤖 おまかせ育成</div>
      <div className="oma-desc" style={JA_WRAP_STYLE}>{jaWrap('この編成で、助手が最後まで育てます。大会・トレーニング・修行もします。強さは自分で育てたときの6割くらいです。終わったら名場面を見て、いつもどおり引退へ進みます')}</div>
      <div style={{ fontSize: 12, fontWeight: 900, marginTop: 4 }}>方針を選ぶ</div>
      <div className="oma-pol" role="radiogroup" aria-label="方針">
        {MSX_OMA_POLICIES.map((x) => <button key={x.id} type="button" role="radio" aria-checked={pol === x.id} className={pol === x.id ? 'sel' : ''} onClick={() => setPol(x.id)} data-msx-oma-pol={x.id}><i aria-hidden="true">{x.icon}</i>{x.name}</button>)}
      </div>
      <div className="oma-desc" style={JA_WRAP_STYLE}>{jaWrap(p.desc)}</div>
      <div className="oma-left">{left ? (left.free > 0 ? `今日の無料の1回を使います(券 ${left.tickets}枚はそのまま)` : `おまかせ育成券を1枚使います(残り ${left.tickets}枚)`) : ''}</div>
      <button type="button" className="msx-btn go" disabled={!left || none} onClick={() => { setOpen(false); onGo(pol); }} data-msx-oma-go>{`${p.name}でおまかせ育成 ▶`}</button>
      <button type="button" className="msx-btn sub" onClick={() => setOpen(false)}>閉じる</button>
    </div></div> : null}
  </>);
}

// 名場面のダイジェスト(育成が終わったあと1回。見たら seen にして引退へ)
const msxOmaSceneText = (x) => {
  if (x.k === 'cup') return { stamp: x.won ? '優勝!' : '敗退', text: `${x.name || '大会'}${x.won ? 'で優勝した!' : 'で負けてしまった'}`, ng: !x.won };
  if (x.k === 'tech') return { stamp: '技を覚えた', text: `「${x.name || '新しい技'}」を覚えた!` };
  if (x.k === 'awake') return { stamp: x.kind === 2 ? '超覚醒!' : '覚醒!', text: x.kind === 2 ? '超覚醒して、ひと回り強くなった!' : '覚醒して、ひと回り強くなった!' };
  if (x.k === 'great') return { stamp: '大成功', text: `${(typeof MSX_STAT_NAME !== 'undefined' && MSX_STAT_NAME[x.stat]) || ''}のトレーニングで大成功!` };
  return { stamp: '', text: '' };
};
function MsxOmaDigest({ run, onDone }) {
  const s = run.s; const oma = run.omakase || { scenes: [], policy: 'bal' };
  const scenes = Array.isArray(oma.scenes) ? oma.scenes : [];
  const [i, setI] = useState(0); // scenes.length のときは最後の評価
  const last = i >= scenes.length;
  const SUC = msxSuc && msxSuc.SUC;
  const ev = SUC ? SUC.evaluate(s) : null;
  const x = last ? null : scenes[i];
  const t = x ? msxOmaSceneText(x) : null;
  const cal = msxCalendar(x ? x.turn : Math.min(s.turn, msxSuc.core.TOTAL_TURNS));
  const pol = msxOmaPolicy(oma.policy);
  const body = (<>
    <style>{MSX_OMA_CSS}</style>
    <div className="v-h">🤖 おまかせ育成の名場面<small>{`${pol.icon} ${pol.name}の方針で育てた ${run.nick || msxMonName(s.species)}`}</small></div>
    <div className="v-scene r3-mscene" style={{ flex: '1 1 0', minHeight: 220 }} data-msx-oma-digest>
      <img className="bg" src={msxSceneBg(x ? x.turn : Math.min(s.turn, msxSuc.core.TOTAL_TURNS)).bg} alt=""/><div className="sh"/>
      <div className="gr" style={{ bottom: 'calc(6% - 5px)', width: '40%' }}/><MsxMonArt run={run} className="mon" style={{ bottom: '6%', height: '70%' }} live noPeak/>
      <div key={i} className={`v-stamp msx-pop oma-stamp${t && t.ng ? ' ng' : ''}`} style={{ top: '5%', fontSize: 36 }}>{t ? t.stamp : '育成完了!'}</div>
    </div>
    {x ? <div className="oma-card" key={`c${i}`}><span className="w">{`${cal.year}年目 ${cal.month}月`}</span><b style={JA_WRAP_STYLE}>{jaWrap(t.text)}</b></div>
      : <div className="oma-card"><span className="w">育成の評価</span>{ev ? <div className="v-num" style={{ marginTop: 2 }}><small>総合力</small><b>{msxFmt(ev.power)}</b><small data-msx-oma-grade>{`評価 ${ev.grade ? ev.grade.label : ev.rank}`}</small></div> : null}</div>}
    <div className="oma-dots" aria-hidden="true">{scenes.map((_, k) => <i key={k} className={k <= i ? 'on' : ''}/>)}<i className={last ? 'on' : ''}/></div>
    {scenes.length === 0 && !x ? <div className="msx-note" style={{ textAlign: 'center' }}>大きな出来事はありませんでした</div> : null}
  </>);
  const foot = <div className="v-ft">
    {!last ? <button type="button" onClick={() => setI(scenes.length)} data-msx-oma-skip>とばす ⏭</button> : null}
    <button type="button" className="go" onClick={() => (last ? onDone() : setI(i + 1))} data-msx-oma-next>{last ? '育成の結果へ ▶' : '次へ ▶'}</button>
  </div>;
  return <MsxR3Frame run={run} back={null} body={body} foot={foot} right={`${Math.min(i + 1, scenes.length + 1)} / ${scenes.length + 1}`}/>;
}
