// ===== モンヒロサクセスの「おまかせ育成」(2026-12-03 社長・追跡表 r1203-002) =====
// 編成はいつもどおり自分で決め、最後の段(6/6)で「おまかせ育成」を選ぶと、方針(攻め・守り・バランス)に寄せて AI が最後まで育てる。
//   ・1日1回(ほかの日替わりと同じ朝4時に戻る・jstDayKey4)。回数を増やす「おまかせ育成券」はマーケットのビートP交換所(モンサクのタブ)で交換
//   ・方針は簡易(攻め・守り・バランス)と詳細(能力の順番・出る大会・休む目安・覚えたい技)の切り替え
//   ・中身はオート育成(56-monsuc-omakase-ai.jsx の msxOmaPlay)。強さは自分で育てた場合の6割くらい
//   ・終わったら名場面のダイジェスト(MsxOmaDigest)→ いつもの引退(評価・能力ポイント・保存枠・ランキング)へ
// ★保存は新しいキー mh_monsuc_omakase_v1 だけ(CLAUDE.md ⑦)。{ v:1, day:'YYYY-MM-DD'(朝4時区切り), used:その日に使った無料の回数, tickets:券の数 }
//   + last:{ policy:'atk'|'def'|'bal'|'custom', plan }(前に選んだ方針。次に開いたときの初めの値)
//   + pending:{ via, runId, day, at }(使ってから結果を保存するまでの印。途中で閉じたら次に開いたとき1回戻す・msxOmaSettle)
//   途中の育成 mh_monsuc_run_v1 には、足した項目 omakase:{ policy, scenes, seen } を持たせる(無い保存は今までどおり)
//   券はビートPと1つの取引で保存する(どちらかが書けなければ両方戻す。持ちこみの交換 monsucShopBuy と同じ)

const MSX_OMA_KEY = 'mh_monsuc_omakase_v1';
const MSX_OMA_FREE = 1; // 1日の無料の回数
const MSX_OMA_TICKET_MAX = 99;
const MSX_OMA_TICKET_OFFER = Object.freeze({ id: 'monsuc_omakaseTicket', itemId: 'omakaseTicket', cost: 5000, kind: 'monsuc' }); // 値段は社長の決め(2026-12-03 r1203-002 追記)
const msxOmaToday = () => (typeof jstDayKey4 === 'function' ? jstDayKey4() : new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10));
const msxOmaNorm = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const n = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
  const lp = o.last && typeof o.last === 'object' && !Array.isArray(o.last) ? o.last : null;
  const last = lp && ['atk', 'def', 'bal', 'custom'].includes(lp.policy) ? { policy: lp.policy, plan: msxOmaPlanNorm(lp.plan) } : null;
  const pd = o.pending && typeof o.pending === 'object' && !Array.isArray(o.pending) && ['free', 'ticket'].includes(o.pending.via) && typeof o.pending.runId === 'string' ? { via: o.pending.via, runId: o.pending.runId.slice(0, 64), day: typeof o.pending.day === 'string' ? o.pending.day.slice(0, 12) : '', at: n(o.pending.at) } : null;
  return { ...o, v: 1, day: typeof o.day === 'string' ? o.day.slice(0, 12) : '', used: n(o.used), tickets: Math.min(MSX_OMA_TICKET_MAX, n(o.tickets)), last, pending: pd };
};
// 今日の残り(無料・券)
const msxOmaLeft = (o) => { const x = msxOmaNorm(o); const free = x.day === msxOmaToday() ? Math.max(0, MSX_OMA_FREE - x.used) : MSX_OMA_FREE; return { free, tickets: x.tickets, total: free + x.tickets }; };
const msxOmaRead = async () => { try { return msxOmaNorm(await storeGet(MSX_OMA_KEY, null)); } catch (e) { return msxOmaNorm(null); } };
// 戻す1回分(使ったときの日付の無料、または券)を o に足した値
const msxOmaRefunded = (o, via, day) => (via === 'free' ? { ...o, used: o.day === day ? Math.max(0, o.used - 1) : o.used } : { ...o, tickets: Math.min(MSX_OMA_TICKET_MAX, o.tickets + 1) });
// 育てている途中で閉じた1回を戻す(ミハリ #8623)。使ったときに pending(育成の id)を残し、結果の保存が済んだら消す。
//   次に開いたとき pending が残っていて、その育成が保存にも「終わった育成」にも無ければ、1回だけ戻して pending を消す(同じ書き込みで消すので二重に戻さない)。
//   この画面でいま育てている1回(msxOmaRunning)だけは戻さない。閉じて開き直した画面は別の画面なので、すぐに戻る
//   (前は「使ってから30秒」で見ていて、30秒以内に開き直すと戻らなかった・ミハリ #8623 の注意点)
const msxOmaRunning = new Set();
const msxOmaSettle = async () => {
  const cur = await msxOmaRead(); const p = cur.pending;
  if (!p) return cur;
  if (msxOmaRunning.has(p.runId)) return cur;
  let done = false;
  try { const run = await storeGet(MSX_KEYS.run, null); if (run && run.id === p.runId) done = true; } catch (e) { return cur; }
  if (!done) { try { const g = typeof msxRunGoneList === 'function' ? await msxRunGoneList() : []; if (g.includes(p.runId)) done = true; } catch (e) { return cur; } }
  const next = done ? { ...cur, pending: null } : { ...msxOmaRefunded(cur, p.via, p.day), pending: null };
  try { if ((await storeSet(MSX_OMA_KEY, next)) === false) return cur; } catch (e) { return cur; }
  return msxOmaNorm(next);
};
// 結果の保存が済んだ(pending を消す。消せなくても、次に開いたとき育成が保存にあるので戻さない)
const msxOmaDone = async (runId) => {
  msxOmaRunning.delete(runId);
  const cur = await msxOmaRead(); if (!cur.pending || cur.pending.runId !== runId) return;
  try { await storeSet(MSX_OMA_KEY, { ...cur, pending: null }); } catch (e) {}
};
// 1回使う(無料が先・なければ券)。選んだ方針も last に残す。返り値 { ok, via:'free'|'ticket', before }。保存できなければ ok:false
const msxOmaUse = async (oma, runId) => {
  const before = await msxOmaSettle(); const left = msxOmaLeft(before); const today = msxOmaToday();
  let next = null; let via = null;
  if (left.free > 0) { via = 'free'; next = { ...before, day: today, used: (before.day === today ? before.used : 0) + 1 }; }
  else if (left.tickets > 0) { via = 'ticket'; next = { ...before, tickets: before.tickets - 1 }; }
  if (!next) return { ok: false, reason: 'none' };
  next.pending = { via, runId: String(runId || ''), day: today, at: Date.now() };
  msxOmaRunning.add(next.pending.runId);
  if (oma && typeof oma === 'object') next.last = { policy: ['atk', 'def', 'bal', 'custom'].includes(oma.policy) ? oma.policy : 'custom', plan: msxOmaPlanNorm(oma.plan) };
  try { const r = await storeSet(MSX_OMA_KEY, next); if (r === false) return { ok: false, reason: 'save' }; } catch (e) { return { ok: false, reason: 'save' }; }
  return { ok: true, via, before, runId: String(runId || ''), day: today };
};
// 育成を始められなかったとき(保存の失敗)だけ、使った1回を戻す
const msxOmaUndo = async (use) => {
  if (!use || !use.ok) return;
  msxOmaRunning.delete(use.runId);
  const cur = await msxOmaRead();
  if (!cur.pending || cur.pending.runId !== use.runId) return; // もう戻した・済んだ
  const next = { ...msxOmaRefunded(cur, use.via, use.day), pending: null };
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
  const policy = ['atk', 'def', 'bal', 'custom'].includes(raw.policy) ? raw.policy : 'bal';
  const scenes = (Array.isArray(raw.scenes) ? raw.scenes : []).filter((x) => x && typeof x === 'object' && typeof x.k === 'string').slice(0, 12).map((x) => ({
    k: String(x.k).slice(0, 8), turn: Number.isFinite(Number(x.turn)) ? Math.max(1, Math.min(99, Math.floor(Number(x.turn)))) : 1,
    ...(typeof x.name === 'string' ? { name: x.name.slice(0, 40) } : {}), ...(typeof x.stat === 'string' ? { stat: x.stat.slice(0, 8) } : {}),
    ...(x.won === true ? { won: true } : {}), ...(typeof x.kind === 'string' ? { kind: x.kind.slice(0, 12) } : {}), ...(Number.isFinite(Number(x.round)) ? { round: Number(x.round) } : {}),
    ...(typeof x.foe === 'string' ? { foe: x.foe.slice(0, 24) } : {}),
  }));
  return { policy, scenes, seen: raw.seen === true };
};

// 本番で最後まで育てる(試合の芯と表を読んでから)。返り値 { s, scenes } / 読めなければ null
const msxOmaRunAll = async (SUC, s0, oma, nick) => {
  let engine = null;
  try { const a = await Promise.all([msxR3LoadEngine(), typeof msxR3LoadTables === 'function' ? msxR3LoadTables() : null]); engine = a[0]; } catch (e) { engine = null; }
  if (!engine) return null;
  const own = typeof SUC.techsOf === 'function' ? (SUC.techsOf(s0.species) || []) : [];
  const r = msxOmaPlay(SUC, s0, {
    policy: oma && oma.policy, plan: oma && oma.plan,
    fight: (s) => msxR3Fight(engine, SUC, { s, nick: nick || '' }),
    cupName: (b) => (typeof msxR3BattleName === 'function' ? msxR3BattleName(SUC, b) : '大会'),
    techName: (id) => { const t = own.find((x) => x && x.id === id); return t && t.name ? t.name : String(id); },
  });
  if (r.err) return { err: r.err };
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
.msx .oma-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}
.msx .oma-tabs button{min-height:44px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#cbd5e1;font-weight:900;font-size:12.5px;display:flex;align-items:center;justify-content:center;text-align:center}
.msx .oma-tabs button.sel{background:#4c1d95;color:#fff;border-color:#c4b5fd}
.msx .oma-sec{margin-top:8px;font-size:12px;font-weight:900;color:#fde68a}
.msx .oma-sec small{display:block;font-size:10.5px;font-weight:700;color:#cbd5e1}
.msx .oma-ord{display:flex;flex-direction:column;gap:4px;margin-top:4px}
.msx .oma-ord .r{display:flex;align-items:center;gap:6px;background:#1e1a36;border:1px solid #3b3566;border-radius:10px;padding:2px 4px 2px 8px;font-size:12px;font-weight:900;color:#fff}
.msx .oma-ord .r .n{width:18px;color:#fde047;text-align:center}
.msx .oma-ord .r .nm{flex:1}
.msx .oma-ord.even .r{opacity:.5}
.msx .oma-ord .r button{width:44px;height:36px;border-radius:8px;border:1px solid #3b3566;background:#2e2752;color:#fff;font-size:14px;display:flex;align-items:center;justify-content:center}
.msx .oma-ord .r button:disabled{opacity:.3}
.msx .oma-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.msx .oma-chips button{min-height:40px;padding:2px 10px;border-radius:999px;border:1px solid #3b3566;background:#1e1a36;color:#e2e8f0;font-size:11.5px;font-weight:800;display:flex;align-items:center;justify-content:center;text-align:center;flex-direction:column;line-height:1.25}
.msx .oma-chips button small{font-size:10px;font-weight:700;color:#94a3b8}
.msx .oma-chips button.sel{border-color:#fde047;background:#3f3a12;color:#fff}
.msx .oma-chips button:disabled{opacity:.4}
.msx .oma-dots{display:flex;justify-content:center;gap:5px;margin:6px 0 0}
.msx .oma-dots i{width:7px;height:7px;border-radius:50%;background:#3b3566}
.msx .oma-dots i.on{background:#fde047}
`;

// 6/6 の段の「おまかせ育成」ボタンと、方針を選ぶ窓。onGo({ policy, plan }) で始める
//   簡易方針(攻め・守り・バランス)と詳細方針の切り替え。簡易を選ぶと、その中身が詳細の欄に入る。詳細を1つでも変えると「詳細」(custom)になる
function MsxOmaStartBtn({ onGo, species, SUC }) {
  const [left, setLeft] = useState(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('easy');
  const [pol, setPol] = useState('bal');
  const [plan, setPlan] = useState(() => msxOmaPlanNorm(msxOmaPolicy('bal').plan));
  const inited = useRef(false);
  useEffect(() => { let alive = true; msxOmaSettle().then((o) => {
    if (!alive) return; setLeft(msxOmaLeft(o));
    if (!inited.current && o.last) { inited.current = true; setPol(o.last.policy); setPlan(o.last.policy === 'custom' ? o.last.plan : msxOmaPlanNorm(msxOmaPolicy(o.last.policy).plan)); if (o.last.policy === 'custom') setMode('detail'); }
  }); return () => { alive = false; }; }, [open]);
  const none = !!left && left.total <= 0;
  const techs = useMemo(() => { try { return (SUC && typeof SUC.techsOf === 'function' ? SUC.techsOf(species) || [] : []).filter((x) => x && x.id && !(x.learn || {}).start); } catch (e) { return []; } }, [SUC, species]);
  const pickEasy = (id) => { setPol(id); setPlan(msxOmaPlanNorm(msxOmaPolicy(id).plan)); };
  const edit = (f) => { setPol('custom'); setPlan((p) => msxOmaPlanNorm(f(JSON.parse(JSON.stringify(p))))); };
  const move = (i, d) => edit((p) => { const j = i + d; const o = p.order; [o[i], o[j]] = [o[j], o[i]]; p.even = false; return p; });
  const p = pol === 'custom' ? null : msxOmaPolicy(pol);
  const planTechs = plan.techs.filter((id) => techs.some((x) => x.id === id)); // ほかのモンスターで選んだ技は数えない
  const goPlan = { ...plan, techs: planTechs };
  return (<>
    <style>{MSX_OMA_CSS}</style>
    <button type="button" className="oma-btn" disabled={!left || none} onClick={() => setOpen(true)} data-msx-oma-open>
      <span>🤖 おまかせ育成</span>
      <small>{!left ? '読み込んでいます…' : none ? '今日の分は使いました(朝4時に戻ります)' : `今日の無料 あと${left.free}回・おまかせ育成券 ${left.tickets}枚`}</small>
    </button>
    {open ? <div className="msx-ov msx-fade" data-msx-oma-sheet><div className="msx-sheet" style={{ maxHeight: '92%', overflowY: 'auto' }}>
      <div style={{ fontSize: 14, fontWeight: 900 }}>🤖 おまかせ育成</div>
      <div className="oma-desc" style={JA_WRAP_STYLE}>{jaWrap('この編成で、助手が最後まで育てます。大会・トレーニング・修行もします。強さは自分で育てたときの6割くらいです。終わったら名場面を見て、いつもどおり引退へ進みます')}</div>
      <div className="oma-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'easy'} className={mode === 'easy' ? 'sel' : ''} onClick={() => setMode('easy')} data-msx-oma-mode="easy">簡易方針</button>
        <button type="button" role="tab" aria-selected={mode === 'detail'} className={mode === 'detail' ? 'sel' : ''} onClick={() => setMode('detail')} data-msx-oma-mode="detail">詳細方針</button>
      </div>
      {mode === 'easy' ? <>
        <div className="oma-pol" role="radiogroup" aria-label="簡易方針">
          {MSX_OMA_POLICIES.map((x) => <button key={x.id} type="button" role="radio" aria-checked={pol === x.id} className={pol === x.id ? 'sel' : ''} onClick={() => pickEasy(x.id)} data-msx-oma-pol={x.id}><i aria-hidden="true">{cardIconNode(x.icon, 16)}</i>{x.name}</button>)}
        </div>
        <div className="oma-desc" style={JA_WRAP_STYLE}>{jaWrap(p ? `${p.desc}。詳細方針で中身を細かく変えられます` : '詳細方針で決めた中身で育てます。簡易方針を選ぶと、その中身に置きかわります')}</div>
      </> : <div data-msx-oma-detail>
        <div className="oma-sec">① 伸ばす能力の順番<small>上ほど多くトレーニングします</small></div>
        <div className="oma-chips"><button type="button" className={plan.even ? 'sel' : ''} aria-pressed={plan.even} onClick={() => edit((q) => { q.even = !q.even; return q; })} data-msx-oma-even>まんべんなく伸ばす</button></div>
        <div className={`oma-ord${plan.even ? ' even' : ''}`}>
          {plan.order.map((k, i) => <div key={k} className="r" data-msx-oma-ord={k}><span className="n">{i + 1}</span><span className="nm">{`${MSX_STAT_ICON[k]} ${MSX_STAT_NAME[k]}`}</span>
            <button type="button" aria-label={`${MSX_STAT_NAME[k]}を上へ`} disabled={i === 0} onClick={() => move(i, -1)}>▲</button>
            <button type="button" aria-label={`${MSX_STAT_NAME[k]}を下へ`} disabled={i === 5} onClick={() => move(i, 1)}>▼</button></div>)}
        </div>
        <div className="oma-sec">② 出る大会<small>期末の大会とヒーローズファイナルには、いつも出ます</small></div>
        <div className="oma-chips">{MSX_OMA_CUP_KINDS.map((c) => <button key={c.id} type="button" aria-pressed={plan.cups[c.id]} className={plan.cups[c.id] ? 'sel' : ''} onClick={() => edit((q) => { q.cups[c.id] = !q.cups[c.id]; return q; })} data-msx-oma-cup={c.id}>{`${plan.cups[c.id] ? '出る' : '出ない'}・${c.name}`}<small>{c.desc}</small></button>)}</div>
        <div className="oma-sec">③ 休む目安<small>体力がこれより減ると、休みを優先します</small></div>
        <div className="oma-chips" role="radiogroup">{MSX_OMA_RESTS.map((r) => <button key={r} type="button" role="radio" aria-checked={plan.rest === r} className={plan.rest === r ? 'sel' : ''} onClick={() => edit((q) => { q.rest = r; return q; })} data-msx-oma-rest={r}>{`体力 ${r / 10}割`}</button>)}</div>
        <div className="oma-sec">④ 覚えたい技<small>{`${MSX_OMA_TECH_MAX}つまで。修行で優先して覚えさせます(覚えられないこともあります)`}</small></div>
        <div className="oma-chips">{techs.length ? techs.map((x) => { const on = planTechs.includes(x.id); return <button key={x.id} type="button" aria-pressed={on} className={on ? 'sel' : ''} disabled={!on && planTechs.length >= MSX_OMA_TECH_MAX} onClick={() => edit((q) => { q.techs = on ? planTechs.filter((y) => y !== x.id) : [...planTechs, x.id]; return q; })} data-msx-oma-tech={x.id}>{on ? `${planTechs.indexOf(x.id) + 1}. ${x.name}` : x.name}</button>; }) : <span className="oma-desc">選べる技はありません</span>}</div>
      </div>}
      <div className="oma-left" style={{ marginTop: 8 }}>{left ? (left.free > 0 ? `今日の無料の1回を使います(券 ${left.tickets}枚はそのまま)` : `おまかせ育成券を1枚使います(残り ${left.tickets}枚)`) : ''}</div>
      <button type="button" className="msx-btn go" disabled={!left || none} onClick={() => { setOpen(false); onGo({ policy: pol, plan: goPlan }); }} data-msx-oma-go>{p ? `${p.name}でおまかせ育成 ▶` : '詳細方針でおまかせ育成 ▶'}</button>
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
  const pol = oma.policy === 'custom' ? { icon: '📝', name: '詳細' } : msxOmaPolicy(oma.policy);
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
