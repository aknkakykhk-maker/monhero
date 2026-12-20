const MSX_OMA_KEY = 'mh_monsuc_omakase_v1';
const MSX_OMA_FREE = 1;
const MSX_OMA_TICKET_MAX = 99;
const MSX_OMA_TICKET_OFFER = Object.freeze({
  id: 'monsuc_omakaseTicket',
  itemId: 'omakaseTicket',
  cost: 5000,
  kind: 'monsuc'
});
const msxOmaToday = () => typeof jstDayKey4 === 'function' ? jstDayKey4() : new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
const msxOmaNorm = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const n = v => Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0;
  const lp = o.last && typeof o.last === 'object' && !Array.isArray(o.last) ? o.last : null;
  const last = lp && ['atk', 'def', 'bal', 'custom'].includes(lp.policy) ? {
    policy: lp.policy,
    plan: msxOmaPlanNorm(lp.plan)
  } : null;
  const pd = o.pending && typeof o.pending === 'object' && !Array.isArray(o.pending) && ['free', 'ticket'].includes(o.pending.via) && typeof o.pending.runId === 'string' ? {
    via: o.pending.via,
    runId: o.pending.runId.slice(0, 64),
    day: typeof o.pending.day === 'string' ? o.pending.day.slice(0, 12) : '',
    at: n(o.pending.at)
  } : null;
  return {
    ...o,
    v: 1,
    day: typeof o.day === 'string' ? o.day.slice(0, 12) : '',
    used: n(o.used),
    tickets: Math.min(MSX_OMA_TICKET_MAX, n(o.tickets)),
    last,
    pending: pd
  };
};
const msxOmaLeft = o => {
  const x = msxOmaNorm(o);
  const free = x.day === msxOmaToday() ? Math.max(0, MSX_OMA_FREE - x.used) : MSX_OMA_FREE;
  return {
    free,
    tickets: x.tickets,
    total: free + x.tickets
  };
};
const msxOmaRead = async () => {
  try {
    return msxOmaNorm(await storeGet(MSX_OMA_KEY, null));
  } catch (e) {
    return msxOmaNorm(null);
  }
};
const msxOmaRefunded = (o, via, day) => via === 'free' ? {
  ...o,
  used: o.day === day ? Math.max(0, o.used - 1) : o.used
} : {
  ...o,
  tickets: Math.min(MSX_OMA_TICKET_MAX, o.tickets + 1)
};
const msxOmaRunning = new Set();
const msxOmaSettle = async () => {
  const cur = await msxOmaRead();
  const p = cur.pending;
  if (!p) return cur;
  if (msxOmaRunning.has(p.runId)) return cur;
  let done = false;
  try {
    const run = await storeGet(MSX_KEYS.run, null);
    if (run && run.id === p.runId) done = true;
  } catch (e) {
    return cur;
  }
  if (!done) {
    try {
      const g = typeof msxRunGoneList === 'function' ? await msxRunGoneList() : [];
      if (g.includes(p.runId)) done = true;
    } catch (e) {
      return cur;
    }
  }
  const next = done ? {
    ...cur,
    pending: null
  } : {
    ...msxOmaRefunded(cur, p.via, p.day),
    pending: null
  };
  try {
    if ((await storeSet(MSX_OMA_KEY, next)) === false) return cur;
  } catch (e) {
    return cur;
  }
  return msxOmaNorm(next);
};
const msxOmaDone = async runId => {
  msxOmaRunning.delete(runId);
  const cur = await msxOmaRead();
  if (!cur.pending || cur.pending.runId !== runId) return;
  try {
    await storeSet(MSX_OMA_KEY, {
      ...cur,
      pending: null
    });
  } catch (e) {}
};
const msxOmaUse = async (oma, runId) => {
  const before = await msxOmaSettle();
  const left = msxOmaLeft(before);
  const today = msxOmaToday();
  let next = null;
  let via = null;
  if (left.free > 0) {
    via = 'free';
    next = {
      ...before,
      day: today,
      used: (before.day === today ? before.used : 0) + 1
    };
  } else if (left.tickets > 0) {
    via = 'ticket';
    next = {
      ...before,
      tickets: before.tickets - 1
    };
  }
  if (!next) return {
    ok: false,
    reason: 'none'
  };
  next.pending = {
    via,
    runId: String(runId || ''),
    day: today,
    at: Date.now()
  };
  msxOmaRunning.add(next.pending.runId);
  if (oma && typeof oma === 'object') next.last = {
    policy: ['atk', 'def', 'bal', 'custom'].includes(oma.policy) ? oma.policy : 'custom',
    plan: msxOmaPlanNorm(oma.plan)
  };
  try {
    const r = await storeSet(MSX_OMA_KEY, next);
    if (r === false) return {
      ok: false,
      reason: 'save'
    };
  } catch (e) {
    return {
      ok: false,
      reason: 'save'
    };
  }
  return {
    ok: true,
    via,
    before,
    runId: String(runId || ''),
    day: today
  };
};
const msxOmaUndo = async use => {
  if (!use || !use.ok) return;
  msxOmaRunning.delete(use.runId);
  const cur = await msxOmaRead();
  if (!cur.pending || cur.pending.runId !== use.runId) return;
  const next = {
    ...msxOmaRefunded(cur, use.via, use.day),
    pending: null
  };
  try {
    await storeSet(MSX_OMA_KEY, next);
  } catch (e) {}
};
const msxOmaTicketBuy = async (quantity = 1) => {
  if (typeof monsucShopOpen === 'function' && !monsucShopOpen()) return {
    ok: false,
    reason: 'soon'
  };
  const q = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
  const cost = MSX_OMA_TICKET_OFFER.cost * q;
  const beforePoints = await loadRhythmEventPoints();
  const stored = await storeGet(MSX_OMA_KEY, null, false);
  const cur = msxOmaNorm(stored);
  if (cur.tickets + q > MSX_OMA_TICKET_MAX) return {
    ok: false,
    reason: 'omaMax',
    eventPoints: beforePoints
  };
  if (!(beforePoints >= cost)) return {
    ok: false,
    reason: 'points',
    eventPoints: beforePoints,
    cost
  };
  const next = {
    ...cur,
    tickets: cur.tickets + q
  };
  const nextPoints = beforePoints - cost;
  const saved = await saveStoredValuesOrRollback([{
    key: RHYTHM_EVENT_POINTS_KEY,
    before: beforePoints,
    next: nextPoints
  }, {
    key: MSX_OMA_KEY,
    before: stored,
    next
  }], storeGet, storeSet);
  if (!saved) return {
    ok: false,
    reason: 'save',
    eventPoints: beforePoints
  };
  return {
    ok: true,
    eventPoints: nextPoints,
    cost,
    have: next.tickets
  };
};
const msxOmaNormRun = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const policy = ['atk', 'def', 'bal', 'custom'].includes(raw.policy) ? raw.policy : 'bal';
  const scenes = (Array.isArray(raw.scenes) ? raw.scenes : []).filter(x => x && typeof x === 'object' && typeof x.k === 'string').slice(0, 12).map(x => ({
    k: String(x.k).slice(0, 8),
    turn: Number.isFinite(Number(x.turn)) ? Math.max(1, Math.min(99, Math.floor(Number(x.turn)))) : 1,
    ...(typeof x.name === 'string' ? {
      name: x.name.slice(0, 40)
    } : {}),
    ...(typeof x.stat === 'string' ? {
      stat: x.stat.slice(0, 8)
    } : {}),
    ...(x.won === true ? {
      won: true
    } : {}),
    ...(typeof x.kind === 'string' ? {
      kind: x.kind.slice(0, 12)
    } : {}),
    ...(Number.isFinite(Number(x.round)) ? {
      round: Number(x.round)
    } : {}),
    ...(typeof x.foe === 'string' ? {
      foe: x.foe.slice(0, 24)
    } : {})
  }));
  return {
    policy,
    scenes,
    seen: raw.seen === true
  };
};
const msxOmaRunAll = async (SUC, s0, oma, nick) => {
  let engine = null;
  try {
    const a = await Promise.all([msxR3LoadEngine(), typeof msxR3LoadTables === 'function' ? msxR3LoadTables() : null]);
    engine = a[0];
  } catch (e) {
    engine = null;
  }
  if (!engine) return null;
  const own = typeof SUC.techsOf === 'function' ? SUC.techsOf(s0.species) || [] : [];
  const r = msxOmaPlay(SUC, s0, {
    policy: oma && oma.policy,
    plan: oma && oma.plan,
    fight: s => msxR3Fight(engine, SUC, {
      s,
      nick: nick || ''
    }),
    cupName: b => typeof msxR3BattleName === 'function' ? msxR3BattleName(SUC, b) : '大会',
    techName: id => {
      const t = own.find(x => x && x.id === id);
      return t && t.name ? t.name : String(id);
    }
  });
  return {
    s: r.s,
    scenes: msxOmaDigest(r.scenes)
  };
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
function MsxOmaStartBtn({
  onGo,
  species,
  SUC
}) {
  const [left, setLeft] = useState(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('easy');
  const [pol, setPol] = useState('bal');
  const [plan, setPlan] = useState(() => msxOmaPlanNorm(msxOmaPolicy('bal').plan));
  const inited = useRef(false);
  useEffect(() => {
    let alive = true;
    msxOmaSettle().then(o => {
      if (!alive) return;
      setLeft(msxOmaLeft(o));
      if (!inited.current && o.last) {
        inited.current = true;
        setPol(o.last.policy);
        setPlan(o.last.policy === 'custom' ? o.last.plan : msxOmaPlanNorm(msxOmaPolicy(o.last.policy).plan));
        if (o.last.policy === 'custom') setMode('detail');
      }
    });
    return () => {
      alive = false;
    };
  }, [open]);
  const none = !!left && left.total <= 0;
  const techs = useMemo(() => {
    try {
      return (SUC && typeof SUC.techsOf === 'function' ? SUC.techsOf(species) || [] : []).filter(x => x && x.id && !(x.learn || {}).start);
    } catch (e) {
      return [];
    }
  }, [SUC, species]);
  const pickEasy = id => {
    setPol(id);
    setPlan(msxOmaPlanNorm(msxOmaPolicy(id).plan));
  };
  const edit = f => {
    setPol('custom');
    setPlan(p => msxOmaPlanNorm(f(JSON.parse(JSON.stringify(p)))));
  };
  const move = (i, d) => edit(p => {
    const j = i + d;
    const o = p.order;
    [o[i], o[j]] = [o[j], o[i]];
    p.even = false;
    return p;
  });
  const p = pol === 'custom' ? null : msxOmaPolicy(pol);
  const planTechs = plan.techs.filter(id => techs.some(x => x.id === id));
  const goPlan = {
    ...plan,
    techs: planTechs
  };
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_OMA_CSS), React.createElement("button", {
    type: "button",
    className: "oma-btn",
    disabled: !left || none,
    onClick: () => setOpen(true),
    "data-msx-oma-open": true
  }, React.createElement("span", null, "🤖 おまかせ育成"), React.createElement("small", null, !left ? '読み込んでいます…' : none ? '今日の分は使いました(朝4時に戻ります)' : `今日の無料 あと${left.free}回・おまかせ育成券 ${left.tickets}枚`)), open ? React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-oma-sheet": true
  }, React.createElement("div", {
    className: "msx-sheet",
    style: {
      maxHeight: '92%',
      overflowY: 'auto'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 900
    }
  }, "🤖 おまかせ育成"), React.createElement("div", {
    className: "oma-desc",
    style: JA_WRAP_STYLE
  }, jaWrap('この編成で、助手が最後まで育てます。大会・トレーニング・修行もします。強さは自分で育てたときの6割くらいです。終わったら名場面を見て、いつもどおり引退へ進みます')), React.createElement("div", {
    className: "oma-tabs",
    role: "tablist"
  }, React.createElement("button", {
    type: "button",
    role: "tab",
    "aria-selected": mode === 'easy',
    className: mode === 'easy' ? 'sel' : '',
    onClick: () => setMode('easy'),
    "data-msx-oma-mode": "easy"
  }, "簡易方針"), React.createElement("button", {
    type: "button",
    role: "tab",
    "aria-selected": mode === 'detail',
    className: mode === 'detail' ? 'sel' : '',
    onClick: () => setMode('detail'),
    "data-msx-oma-mode": "detail"
  }, "詳細方針")), mode === 'easy' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "oma-pol",
    role: "radiogroup",
    "aria-label": "簡易方針"
  }, MSX_OMA_POLICIES.map(x => React.createElement("button", {
    key: x.id,
    type: "button",
    role: "radio",
    "aria-checked": pol === x.id,
    className: pol === x.id ? 'sel' : '',
    onClick: () => pickEasy(x.id),
    "data-msx-oma-pol": x.id
  }, React.createElement("i", {
    "aria-hidden": "true"
  }, cardIconNode(x.icon, 16)), x.name))), React.createElement("div", {
    className: "oma-desc",
    style: JA_WRAP_STYLE
  }, jaWrap(p ? `${p.desc}。詳細方針で中身を細かく変えられます` : '詳細方針で決めた中身で育てます。簡易方針を選ぶと、その中身に置きかわります'))) : React.createElement("div", {
    "data-msx-oma-detail": true
  }, React.createElement("div", {
    className: "oma-sec"
  }, "① 伸ばす能力の順番", React.createElement("small", null, "上ほど多くトレーニングします")), React.createElement("div", {
    className: "oma-chips"
  }, React.createElement("button", {
    type: "button",
    className: plan.even ? 'sel' : '',
    "aria-pressed": plan.even,
    onClick: () => edit(q => {
      q.even = !q.even;
      return q;
    }),
    "data-msx-oma-even": true
  }, "まんべんなく伸ばす")), React.createElement("div", {
    className: `oma-ord${plan.even ? ' even' : ''}`
  }, plan.order.map((k, i) => React.createElement("div", {
    key: k,
    className: "r",
    "data-msx-oma-ord": k
  }, React.createElement("span", {
    className: "n"
  }, i + 1), React.createElement("span", {
    className: "nm"
  }, `${MSX_STAT_ICON[k]} ${MSX_STAT_NAME[k]}`), React.createElement("button", {
    type: "button",
    "aria-label": `${MSX_STAT_NAME[k]}を上へ`,
    disabled: i === 0,
    onClick: () => move(i, -1)
  }, "▲"), React.createElement("button", {
    type: "button",
    "aria-label": `${MSX_STAT_NAME[k]}を下へ`,
    disabled: i === 5,
    onClick: () => move(i, 1)
  }, "▼")))), React.createElement("div", {
    className: "oma-sec"
  }, "② 出る大会", React.createElement("small", null, "期末の大会とヒーローズファイナルには、いつも出ます")), React.createElement("div", {
    className: "oma-chips"
  }, MSX_OMA_CUP_KINDS.map(c => React.createElement("button", {
    key: c.id,
    type: "button",
    "aria-pressed": plan.cups[c.id],
    className: plan.cups[c.id] ? 'sel' : '',
    onClick: () => edit(q => {
      q.cups[c.id] = !q.cups[c.id];
      return q;
    }),
    "data-msx-oma-cup": c.id
  }, `${plan.cups[c.id] ? '出る' : '出ない'}・${c.name}`, React.createElement("small", null, c.desc)))), React.createElement("div", {
    className: "oma-sec"
  }, "③ 休む目安", React.createElement("small", null, "体力がこれより減ったら休みます")), React.createElement("div", {
    className: "oma-chips",
    role: "radiogroup"
  }, MSX_OMA_RESTS.map(r => React.createElement("button", {
    key: r,
    type: "button",
    role: "radio",
    "aria-checked": plan.rest === r,
    className: plan.rest === r ? 'sel' : '',
    onClick: () => edit(q => {
      q.rest = r;
      return q;
    }),
    "data-msx-oma-rest": r
  }, `体力 ${r / 10}割`))), React.createElement("div", {
    className: "oma-sec"
  }, "④ 覚えたい技", React.createElement("small", null, `${MSX_OMA_TECH_MAX}つまで。修行で優先して覚えさせます(覚えられないこともあります)`)), React.createElement("div", {
    className: "oma-chips"
  }, techs.length ? techs.map(x => {
    const on = planTechs.includes(x.id);
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "aria-pressed": on,
      className: on ? 'sel' : '',
      disabled: !on && planTechs.length >= MSX_OMA_TECH_MAX,
      onClick: () => edit(q => {
        q.techs = on ? planTechs.filter(y => y !== x.id) : [...planTechs, x.id];
        return q;
      }),
      "data-msx-oma-tech": x.id
    }, on ? `${planTechs.indexOf(x.id) + 1}. ${x.name}` : x.name);
  }) : React.createElement("span", {
    className: "oma-desc"
  }, "選べる技はありません"))), React.createElement("div", {
    className: "oma-left",
    style: {
      marginTop: 8
    }
  }, left ? left.free > 0 ? `今日の無料の1回を使います(券 ${left.tickets}枚はそのまま)` : `おまかせ育成券を1枚使います(残り ${left.tickets}枚)` : ''), React.createElement("button", {
    type: "button",
    className: "msx-btn go",
    disabled: !left || none,
    onClick: () => {
      setOpen(false);
      onGo({
        policy: pol,
        plan: goPlan
      });
    },
    "data-msx-oma-go": true
  }, p ? `${p.name}でおまかせ育成 ▶` : '詳細方針でおまかせ育成 ▶'), React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => setOpen(false)
  }, "閉じる"))) : null);
}
const msxOmaSceneText = x => {
  if (x.k === 'cup') return {
    stamp: x.won ? '優勝!' : '敗退',
    text: `${x.name || '大会'}${x.won ? 'で優勝した!' : 'で負けてしまった'}`,
    ng: !x.won
  };
  if (x.k === 'tech') return {
    stamp: '技を覚えた',
    text: `「${x.name || '新しい技'}」を覚えた!`
  };
  if (x.k === 'awake') return {
    stamp: x.kind === 2 ? '超覚醒!' : '覚醒!',
    text: x.kind === 2 ? '超覚醒して、ひと回り強くなった!' : '覚醒して、ひと回り強くなった!'
  };
  if (x.k === 'great') return {
    stamp: '大成功',
    text: `${typeof MSX_STAT_NAME !== 'undefined' && MSX_STAT_NAME[x.stat] || ''}のトレーニングで大成功!`
  };
  return {
    stamp: '',
    text: ''
  };
};
function MsxOmaDigest({
  run,
  onDone
}) {
  const s = run.s;
  const oma = run.omakase || {
    scenes: [],
    policy: 'bal'
  };
  const scenes = Array.isArray(oma.scenes) ? oma.scenes : [];
  const [i, setI] = useState(0);
  const last = i >= scenes.length;
  const SUC = msxSuc && msxSuc.SUC;
  const ev = SUC ? SUC.evaluate(s) : null;
  const x = last ? null : scenes[i];
  const t = x ? msxOmaSceneText(x) : null;
  const cal = msxCalendar(x ? x.turn : Math.min(s.turn, msxSuc.core.TOTAL_TURNS));
  const pol = oma.policy === 'custom' ? {
    icon: '📝',
    name: '詳細'
  } : msxOmaPolicy(oma.policy);
  const body = React.createElement(React.Fragment, null, React.createElement("style", null, MSX_OMA_CSS), React.createElement("div", {
    className: "v-h"
  }, "🤖 おまかせ育成の名場面", React.createElement("small", null, `${pol.icon} ${pol.name}の方針で育てた ${run.nick || msxMonName(s.species)}`)), React.createElement("div", {
    className: "v-scene r3-mscene",
    style: {
      flex: '1 1 0',
      minHeight: 220
    },
    "data-msx-oma-digest": true
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(x ? x.turn : Math.min(s.turn, msxSuc.core.TOTAL_TURNS)).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: "gr",
    style: {
      bottom: 'calc(6% - 5px)',
      width: '40%'
    }
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    style: {
      bottom: '6%',
      height: '70%'
    },
    live: true,
    noPeak: true
  }), React.createElement("div", {
    key: i,
    className: `v-stamp msx-pop oma-stamp${t && t.ng ? ' ng' : ''}`,
    style: {
      top: '5%',
      fontSize: 36
    }
  }, t ? t.stamp : '育成完了!')), x ? React.createElement("div", {
    className: "oma-card",
    key: `c${i}`
  }, React.createElement("span", {
    className: "w"
  }, `${cal.year}年目 ${cal.month}月`), React.createElement("b", {
    style: JA_WRAP_STYLE
  }, jaWrap(t.text))) : React.createElement("div", {
    className: "oma-card"
  }, React.createElement("span", {
    className: "w"
  }, "育成の評価"), ev ? React.createElement("div", {
    className: "v-num",
    style: {
      marginTop: 2
    }
  }, React.createElement("small", null, "総合力"), React.createElement("b", null, msxFmt(ev.power)), React.createElement("small", {
    "data-msx-oma-grade": true
  }, `評価 ${ev.grade ? ev.grade.label : ev.rank}`)) : null), React.createElement("div", {
    className: "oma-dots",
    "aria-hidden": "true"
  }, scenes.map((_, k) => React.createElement("i", {
    key: k,
    className: k <= i ? 'on' : ''
  })), React.createElement("i", {
    className: last ? 'on' : ''
  })), scenes.length === 0 && !x ? React.createElement("div", {
    className: "msx-note",
    style: {
      textAlign: 'center'
    }
  }, "大きな出来事はありませんでした") : null);
  const foot = React.createElement("div", {
    className: "v-ft"
  }, !last ? React.createElement("button", {
    type: "button",
    onClick: () => setI(scenes.length),
    "data-msx-oma-skip": true
  }, "とばす ⏭") : null, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => last ? onDone() : setI(i + 1),
    "data-msx-oma-next": true
  }, last ? '育成の結果へ ▶' : '次へ ▶'));
  return React.createElement(MsxR3Frame, {
    run: run,
    back: null,
    body: body,
    foot: foot,
    right: `${Math.min(i + 1, scenes.length + 1)} / ${scenes.length + 1}`
  });
}
const MSX_MM_FAV_KEY = 'mh_monsuc_fav_v1';
const MSX_MM_VIEW_KEY = 'mh_monsuc_box_view_v1';
const MSX_MM_LABELS = Object.freeze([['power', '総合力'], ['namepw', '名前+総合力'], ['grade', '評価'], ['name', '名前'], ['lv', 'Lv'], ['species', '種族'], ['gen', '世代'], ['coach', '育てた助手']]);
const MSX_MM_SORTS = Object.freeze([['new', '入手'], ['power', '総合力'], ['grade', '評価'], ['lv', 'Lv'], ['species', '種族'], ['name', '名前']]);
const MSX_MM_DIST = Object.freeze(['零', '近', '中', '遠']);
const msxMmNormView = v => {
  const o = v && typeof v === 'object' ? v : {};
  return {
    label: MSX_MM_LABELS.some(([k]) => k === o.label) ? o.label : 'namepw',
    sort: MSX_MM_SORTS.some(([k]) => k === o.sort) ? o.sort : 'new'
  };
};
const msxMmNormFav = v => Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 200) : [];
const msxMmName = m => m && m.nick || msxMonName(m && m.species);
const msxMmPow = m => Number.isFinite(m && m.score) ? m.score : 0;
const msxMmLabelOf = (m, label) => {
  if (label === 'grade') return m.grade || m.rank || '—';
  if (label === 'namepw') return msxMmName(m);
  if (label === 'name') return msxMmName(m);
  if (label === 'lv') return `Lv.${Math.round(Number(m.lv) || 1)}`;
  if (label === 'species') return msxMonName(m.species);
  if (label === 'gen') return `第${Math.max(1, Math.round(Number(m.gen) || 1))}世代`;
  if (label === 'coach') return m.coach ? msxAidName(m.coach) : '—';
  return m.raised === false ? '未育成' : msxFmt(msxMmPow(m));
};
const msxMmSorted = (mons, sort) => {
  const list = mons.map((m, i) => ({
    m,
    i
  }));
  const by = {
    new: (a, b) => b.i - a.i,
    power: (a, b) => msxMmPow(b.m) - msxMmPow(a.m) || b.i - a.i,
    grade: (a, b) => msxMmPow(b.m) - msxMmPow(a.m) || b.i - a.i,
    lv: (a, b) => (Number(b.m.lv) || 0) - (Number(a.m.lv) || 0) || b.i - a.i,
    species: (a, b) => String(msxMonName(a.m.species)).localeCompare(String(msxMonName(b.m.species)), 'ja') || b.i - a.i,
    name: (a, b) => String(msxMmName(a.m)).localeCompare(String(msxMmName(b.m)), 'ja') || b.i - a.i
  }[sort] || ((a, b) => b.i - a.i);
  return list.sort(by).map(x => x.m);
};
function MsxMmArt({
  m,
  size,
  thumb = false
}) {
  const src = msxMonImg(m.species);
  const dyed = Array.isArray(m.colors) && m.colors.some(Boolean) && typeof DyedMonsterImage === 'function';
  const img = dyed ? React.createElement(DyedMonsterImage, {
    baseId: m.species,
    src: msxMonImg(m.species),
    masuColors: m.colors,
    alt: "",
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  }) : React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  });
  const kira = m.awake && typeof MsxKira === 'function' && typeof msxKiraOf === 'function';
  return React.createElement("span", {
    className: "mm-art",
    style: {
      width: size,
      height: size
    }
  }, kira ? React.createElement(MsxKira, {
    kind: msxKiraOf(m.awake),
    small: thumb
  }, img) : img);
}
function MsxMmGrid({
  mons,
  onPick,
  isOn,
  lockOf,
  label,
  attrs,
  fav,
  mark
}) {
  const [saved, setSaved] = useState(null);
  const [favs, setFavs] = useState(Array.isArray(fav) ? fav : []);
  useEffect(() => {
    let alive = true;
    if (!label) storeGet(MSX_MM_VIEW_KEY, null).then(v => {
      if (alive) setSaved(msxMmNormView(v).label);
    }).catch(() => {});
    if (!Array.isArray(fav)) storeGet(MSX_MM_FAV_KEY, []).then(v => {
      if (alive) setFavs(msxMmNormFav(v));
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const lb = label || saved || 'namepw';
  const fv = Array.isArray(fav) ? fav : favs;
  return React.createElement("div", {
    className: "mmg",
    "data-msx-mm-grid": true
  }, React.createElement("style", null, MSX_MM_GRID_CSS), lb === 'namepw' && mons.length ? React.createElement("p", {
    className: "mmg-lg",
    "data-msx-mm-legend": true
  }, React.createElement("b", null, "右上"), " ランク\u3000", React.createElement("b", null, "左下"), " Lv\u3000", React.createElement("b", null, "下"), " 名前・種族・総合力") : null, mons.map(m => {
    const lock = lockOf ? lockOf(m) : null;
    const on = isOn ? isOn(m) : false;
    return React.createElement("button", _extends({
      type: "button",
      key: m.id,
      className: `mmg-c${on ? ' on' : ''}${lock ? ' lk' : ''}`,
      disabled: !!lock,
      onClick: () => onPick && onPick(m)
    }, attrs ? attrs(m) : {}), React.createElement("span", {
      className: "mmg-fc"
    }, React.createElement(MsxMmArt, {
      m: m,
      size: "100%",
      thumb: true
    })), lb === 'namepw' ? React.createElement("i", {
      className: `mmg-gd${m.raised === false || !(m.grade || m.rank) ? ' no' : ''}`,
      "data-msx-mm-gd": true
    }, m.raised === false ? '未育成' : m.grade || m.rank || '—') : m.grade || m.rank ? React.createElement("i", {
      className: "mmg-gd"
    }, m.grade || m.rank) : null, lb === 'namepw' ? React.createElement("i", {
      className: "mmg-lv",
      "data-msx-mm-lv": true
    }, "Lv.", Math.round(Number(m.lv) || 1)) : null, fv.includes(m.id) ? React.createElement("i", {
      className: "mmg-hr",
      "aria-label": "お気に入り"
    }, "❤") : null, on ? React.createElement("i", {
      className: "mmg-ck",
      "aria-hidden": "true"
    }, "✓") : null, lock ? React.createElement("i", {
      className: "mmg-lk"
    }, lock) : null, mark && mark(m) ? React.createElement("i", {
      className: "mmg-as"
    }, mark(m)) : null, lb === 'namepw' ? React.createElement("span", {
      className: "mmg-tx",
      "data-msx-mm-tx": true,
      "data-ellipsis-ok": true
    }, React.createElement("span", {
      className: "mmg-nm2",
      style: {
        fontSize: `max(9.5px, min(11.5px, 96cqw / ${Math.max(1, [...msxMmName(m)].length)}))`
      }
    }, msxMmName(m)), React.createElement("span", {
      className: "mmg-sp",
      style: {
        fontSize: `max(9px, min(10px, 96cqw / ${Math.max(1, [...msxMonName(m.species)].length)}))`
      }
    }, msxMonName(m.species)), React.createElement("span", {
      className: "mmg-pw"
    }, m.raised === false ? '—' : msxFmt(msxMmPow(m)))) : lb === 'name' ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "mmg-nm2",
      style: {
        fontSize: `max(9px, min(12px, 94cqw / ${Math.max(1, [...String(msxMmLabelOf(m, lb))].length)}))`
      }
    }, msxMmLabelOf(m, lb)), m.nick && m.nick !== msxMonName(m.species) ? React.createElement("span", {
      className: "mmg-sp"
    }, msxMonName(m.species)) : null) : React.createElement("span", {
      className: "mmg-lb"
    }, msxMmLabelOf(m, lb)));
  }));
}
const MSX_MM_GRID_CSS = `
.mmg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px 6px;align-content:start;padding:8px 2px 6px}
.mmg .mmg-c{container-type:inline-size;position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;min-height:44px;text-align:center;background:none;border:0;padding:0;margin:0;color:#fff;font:inherit;cursor:pointer}
.mmg .mmg-c:disabled{cursor:default}
.mmg .mmg-fc{display:block;position:relative;width:100%;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 35%,#e0e7ff 0,#a5b4fc 75%);border:2.5px solid #fde047;box-shadow:0 2px 0 #0006}
/* 顔の正方形はスペーサー(padding-top:100%)で決める(選ぶ画面の統一方式。aspect-ratio だと対応の弱い端末で高さが付かず行が重なる) */
.mmg .mmg-fc::before{content:'';display:block;padding-top:100%}
.mmg .mmg-fc>.mm-art{position:absolute;inset:0;width:100%;height:100%}
.mmg .mmg-c.on .mmg-fc{border-color:#f472b6;box-shadow:0 0 0 3px #f472b6}
.mmg .mmg-c.lk{opacity:.5}
.mmg .mmg-gd{position:absolute;right:-2px;top:-2px;font-style:normal;font-size:10px;font-weight:900;color:#fff;background:#7c3aed;border:1.5px solid #fde047;border-radius:8px;padding:0 4px;line-height:15px}
.mmg .mmg-hr{position:absolute;left:-1px;top:-2px;font-style:normal;font-size:14px;color:#f43f5e;text-shadow:0 1px 0 #fff}
.mmg .mmg-ck{position:absolute;left:50%;top:22%;transform:translateX(-50%);font-style:normal;font-size:22px;font-weight:900;color:#fff;text-shadow:0 2px 4px #000}
.mmg .mmg-lk{position:absolute;left:50%;top:30%;transform:translateX(-50%);font-style:normal;font-size:10px;font-weight:900;background:#0f0d24e0;border-radius:6px;padding:0 4px;white-space:nowrap}
.mmg .mmg-as{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);font-style:normal;font-size:8.5px;font-weight:900;color:#fff;background:#4f46e5;border:1.5px solid #c7d2fe;border-radius:8px;padding:0 4px;line-height:13px;white-space:nowrap}
.mmg .mmg-lb{max-width:100%;font-size:10.5px;font-weight:900;background:#0f0d24;border-radius:8px;padding:1px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mmg .mmg-pw{font-size:10px;font-weight:900;color:#fde68a;line-height:1.1}
.mmg .mmg-nm2{max-width:100%;font-size:12px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.03em;line-height:1.25}
.mmg .mmg-sp{max-width:100%;font-size:10px;font-weight:800;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.1;margin-top:-2px}
.mmg .mmg-lg{grid-column:1/-1;margin:0 2px;font-size:11px;font-weight:800;color:#cbd5e1}
.mmg .mm-art{display:block;position:relative;width:100%;height:100%}
.mmg .mmg-fc img{width:100%!important;height:100%!important;object-fit:contain}

/* 名前+総合力の札(r1205-006 追記1 社長「統一感ない」): どのモンスターも 名前・種族・総合力 の3行を1行ずつ・同じ高さ。長い名前は省略。Lv は絵の左下、ランクは右上(未育成にも札を出す) */
.mmg .mmg-tx{display:flex;flex-direction:column;align-items:center;width:100%;min-width:0;height:42px;gap:1px}
.mmg .mmg-tx>span{display:block;width:100%;height:13px;line-height:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;letter-spacing:0}
.mmg .mmg-tx .mmg-nm2{height:15px;line-height:15px;font-size:11.5px}
.mmg .mmg-tx .mmg-sp{font-size:10px}
.mmg .mmg-tx .mmg-pw{font-size:11px;color:#fde68a;font-variant-numeric:tabular-nums}
.mmg .mmg-gd.no{background:#475569;border-color:#94a3b8;color:#e2e8f0}
.mmg .mmg-lv{position:absolute;left:-2px;top:calc(100cqw - 17px);font-style:normal;font-size:10px;font-weight:900;color:#fff;background:#0f0d24e6;border:1.5px solid #fde047;border-radius:8px;padding:0 4px;line-height:14px;white-space:nowrap}
.mmg .mmg-lg b{color:#fde68a}
`;
const msxTeachPickOn = () => typeof msxBeta3Rel === 'function' && msxBeta3Rel() || typeof msxDbgUk3Read === 'function' && msxDbgUk3Read();
function MsxTeachPick({
  m
}) {
  const SUC = msxSuc && msxSuc.SUC;
  const [sel, setSel] = useState(() => typeof msxTeachRead === 'function' ? msxTeachRead()[m.id] || null : null);
  if (!m || !Array.isArray(m.techs) || !m.techs.length || !SUC || typeof SUC.techOfRun !== 'function') return null;
  const run = {
    species: m.species,
    techs: m.techs,
    techFrom: m.techFrom
  };
  const list = m.techs.map(id => SUC.techOfRun(run, id)).filter(Boolean);
  if (!list.length) return null;
  const top = list.slice().map((t, i) => ({
    t,
    i,
    r: SUC.techRank(t)
  })).sort((a, b) => b.r - a.r || b.i - a.i)[0].t;
  const pick = id => {
    if (msxTeachWrite(m.id, id)) setSel(id);
  };
  const cur = sel && list.some(t => t.id === sel) ? sel : null;
  return React.createElement("div", {
    className: "mm-teach",
    "data-msx-teach-pick": m.id,
    style: {
      margin: '6px 0',
      padding: '6px 8px',
      borderRadius: 10,
      background: 'rgba(15,23,42,.55)',
      border: '1px solid rgba(250,204,21,.4)'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 900,
      color: '#fde68a'
    }
  }, "受け継がせる技", typeof msxBeta3Rel === 'function' && msxBeta3Rel() ? '' : '(β3の試し)'), React.createElement("div", {
    style: {
      fontSize: 11,
      color: '#cbd5e1',
      margin: '2px 0 4px'
    }
  }, "編成に入れて「受け継ぐもの」が起きたとき、育てるモンスターに教える技"), React.createElement("div", {
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 4
    }
  }, React.createElement("button", {
    type: "button",
    className: `mm-sel${cur ? '' : ' on'}`,
    onClick: () => pick(null),
    "data-msx-teach-auto": true
  }, "おまかせ(", top.name, ")"), list.map(t => React.createElement("button", {
    type: "button",
    key: t.id,
    className: `mm-sel${cur === t.id ? ' on' : ''}`,
    onClick: () => pick(t.id),
    "data-msx-teach-tech": t.id
  }, t.name))));
}
function MsxR3Box({
  onClose,
  fromMb = false
}) {
  const boxTitle = fromMb ? 'マスモンボックス(モンサク)' : 'マスモンボックス';
  const [box, setBox] = useState(null);
  const [meta, setMeta] = useState(null);
  const [fav, setFav] = useState([]);
  const [view, setViewState] = useState(msxMmNormView(null));
  const [page, setPage] = useState('gate');
  const [bubOff, setBubOff] = useState(false);
  const [tab, setTab] = useState('list');
  const [pick, setPick] = useState([]);
  const [byeAsk, setByeAsk] = useState(null);
  const [tpAll, setTpAll] = useState(null);
  useEffect(() => {
    let on = true;
    msxReadTechPick().then(t => {
      if (on) setTpAll(t);
    }).catch(() => {});
    return () => {
      on = false;
    };
  }, []);
  const [assist, setAssist] = useState(null);
  const fuseKept = React.useRef(null);
  const [apick, setApick] = useState([]);
  const [aAsk, setAAsk] = useState(false);
  const [atab, setAtab] = useState('list');
  const [asel, setAsel] = useState(null);
  const [menu, setMenu] = useState(null);
  const [bq, setBq] = useState('');
  const [brev, setBrev] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [aq, setAq] = useState('');
  const [arev, setArev] = useState(false);
  const [asort, setAsort] = useState('new');
  const [sel, setSel] = useState(null);
  const [runFrom, setRunFrom] = useState(null);
  const [runOn, setRunOn] = useState(null);
  const [msg, setMsg] = useState('');
  const [edit, setEdit] = useState(null);
  const [top, setTop] = useState('base');
  const [low, setLow] = useState('tech');
  const [techSel, setTechSel] = useState(null);
  const [rankSt, setRankSt] = useState(null);
  const cur = box && sel ? box.mons.find(m => m.id === sel) : null;
  const rankBeta = cur && cur.rankBeta === 4 ? 4 : undefined;
  useEffect(() => {
    if (page !== 'detail' || !sel || typeof monsucRankStatusOf !== 'function') return undefined;
    let alive = true;
    monsucRankStatusOf(sel, rankBeta).then(st => {
      if (alive) setRankSt({
        id: sel,
        st
      });
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, [page, sel, rankBeta]);
  useEffect(() => {
    let alive = true;
    msxR3ReadBox().then(b => {
      if (alive) setBox(b);
    });
    msxR3ReadMeta().then(m => {
      if (alive) setMeta(m);
    });
    msxReadAssist().then(a => {
      if (alive) setAssist(a);
    }).catch(() => {});
    storeGet(MSX_MM_FAV_KEY, []).then(v => {
      if (alive) setFav(msxMmNormFav(v));
    }).catch(() => {});
    storeGet(MSX_MM_VIEW_KEY, null).then(v => {
      if (alive) setViewState(msxMmNormView(v));
    }).catch(() => {});
    storeGet(MSX_KEYS.run, null).then(r => {
      if (!alive) return;
      const on = !!r && typeof r === 'object';
      setRunOn(on);
      if (on && r.from && typeof r.from.box === 'string') setRunFrom(r.from.box);
    }).catch(() => {
      if (alive) setRunOn(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  const setView = v => {
    const n = msxMmNormView(v);
    setViewState(n);
    storeSet(MSX_MM_VIEW_KEY, n).catch(() => {});
  };
  const toggleFav = id => {
    const n = fav.includes(id) ? fav.filter(x => x !== id) : [...fav, id];
    setFav(n);
    storeSet(MSX_MM_FAV_KEY, n).catch(() => {});
  };
  const lendOn = typeof monsucLendSet === 'function';
  const lendId = meta && typeof meta.lend === 'string' ? meta.lend : null;
  const teamIds = runOn !== false && meta && Array.isArray(meta.team) ? meta.team.filter(t => t && typeof t.box === 'string').map(t => t.box) : [];
  const byeLock = m => fav.includes(m.id) ? 'ハート' : lendId === m.id ? '貸し出し中' : runFrom === m.id ? '育成中' : null;
  const saveLend = async id => {
    const m = {
      ...(await msxR3ReadMeta()),
      lend: id
    };
    await storeSet(MSX_KEYS.meta, m);
    setMeta(m);
  };
  const lend = async () => {
    if (!cur || !lendOn) return;
    let r = null;
    try {
      r = await monsucLendSet(cur, {});
    } catch (e) {
      r = {
        ok: false,
        reason: 'error'
      };
    }
    if (r && r.ok) {
      await saveLend(cur.id);
      setMsg('フレンドに貸し出しました');
    } else setMsg(typeof monsucLendReasonText === 'function' ? monsucLendReasonText(r && r.reason) : '貸し出せませんでした');
  };
  const unlend = async () => {
    try {
      if (typeof monsucLendClear === 'function') await monsucLendClear();
    } catch (e) {}
    await saveLend(null);
    setMsg('貸し出しをやめました');
  };
  const farewell = async ids => {
    let b = box;
    const gone = [];
    for (const id of ids) {
      const m0 = b.mons.find(x => x.id === id);
      if (lendId === id) await unlend();
      b = await msxR3Farewell(id);
      if (m0) gone.push(m0);
    }
    let kept = null;
    try {
      kept = await msxAssistKeep(gone, 'farewell');
      if (kept && kept.assist) setAssist(kept.assist);
    } catch (e) {
      kept = null;
    }
    setBox(b);
    setPick([]);
    setByeAsk(null);
    setSel(null);
    setPage('list');
    setTab('list');
    setMsg(`${ids.length}体とお別れしました` + (kept ? kept.kept ? `。${kept.kept}体はメモリアルモンスターとして残りました(${kept.assist.mons.length}/${MSX_ASSIST_CAP})` : kept.full ? '。アシスト用がいっぱいなので、残りませんでした' : '' : ''));
  };
  const saveEdit = async () => {
    if (!cur || !edit) return;
    const r = await msxR3EditMon(cur.id, edit.nick, edit.colors);
    if (!r.ok) {
      setEdit({
        ...edit,
        err: r.why === 'name' ? 'その名前は使えません。ほかの名前にしてね' : '保存できませんでした'
      });
      return;
    }
    setBox(r.box);
    setEdit(null);
    setPage('detail');
    if (meta && meta.lend === cur.id && typeof monsucLendSet === 'function') {
      try {
        await monsucLendSet(r.mon, {});
      } catch (e) {}
    }
  };
  const SUC = msxSuc && msxSuc.SUC;
  const detailInfo = (m, extra = []) => {
    const endAt = Number.isFinite(m.endAt) && m.endAt > 0 ? new Date(m.endAt) : null;
    return [['忠誠 / 人気', `${Math.round(m.loy || 0)} / ${Math.round(m.pop || 0)}`], Array.isArray(m.fav) && m.fav.length ? ['得意な能力', m.fav.map(k => MSX_STAT_NAME[k] || k).join('・')] : null, m.awake ? ['覚醒', m.awake >= 2 ? '🌈 超覚醒' : '✨ 覚醒'] : null, Array.isArray(m.titles) && m.titles.length ? ['称号', m.titles.slice(0, 4).map(t => `「${msxR3TitleName(t)}」`).join('')] : null, ...msxCoachRows(m.coach), ['世代', `第${Math.max(1, Math.round(Number(m.gen) || 1))}世代`], endAt ? ['育成完了日', `${endAt.getFullYear()}/${endAt.getMonth() + 1}/${endAt.getDate()}`] : null, m.ending ? ['エンディング', {
      super: 'スーパー',
      good: 'グッド',
      bad: 'ふつう'
    }[m.ending] || m.ending] : null, ...extra];
  };
  const detailBase = m => {
    const assists = Array.isArray(m.assists) ? m.assists : [];
    return {
      species: m.species,
      name: msxMmName(m),
      art: React.createElement(MsxMmArt, {
        m: m,
        size: "100%"
      }),
      st: MSX_STATS.reduce((o, k) => ({
        ...o,
        [k]: Math.round(m.st && m.st[k] || 0)
      }), {}),
      apt: typeof msxAptOf === 'function' ? msxAptOf(m.species) : ['C', 'C', 'C', 'C', 'C', 'C'],
      type: m.gt,
      grades: SUC && typeof SUC.aptGradesOf === 'function' ? (() => {
        try {
          return SUC.aptGradesOf(m);
        } catch (e) {
          return null;
        }
      })() : null,
      known: Array.isArray(m.techs) ? m.techs : [],
      mastery: m.raised !== false && Array.isArray(m.techs) ? Object.fromEntries(m.techs.map((t, i) => [t, Array.isArray(m.mast) ? Number(m.mast[i]) || 0 : 0])) : null,
      power: m.raised === false ? null : msxMmPow(m),
      rank: m.grade ? null : m.rank,
      grade: m.grade,
      SUC,
      assists,
      initialTab: assists.length ? 'assist' : null,
      peak: (() => {
        try {
          return msxStartPreview(SUC, m.species, Number.isInteger(m.gt) ? m.gt : null, m.aptBase, m.st).peak;
        } catch (e) {
          return '';
        }
      })()
    };
  };
  const aid = box && box.mons.length && typeof box.mons[box.mons.length - 1].coach === 'string' && box.mons[box.mons.length - 1].coach || 'mua';
  let fuseEl = null;
  if (page === 'fuse' && box && typeof MonsucFuseSheet === 'function') {
    const locked = [...teamIds, ...(lendId ? [lendId] : []), ...(runFrom ? [runFrom] : [])];
    const lockWhy = {};
    teamIds.forEach(id => {
      lockWhy[id] = '育成中の編成に入っています';
    });
    if (lendId) lockWhy[lendId] = 'フレンドに貸し出し中です';
    if (runFrom) lockWhy[runFrom] = 'いま育成中です';
    fuseEl = React.createElement(React.Fragment, null, React.createElement(MonsucFuseSheet, {
      box: box,
      locked: locked,
      lockWhy: lockWhy,
      readBox: msxR3ReadBox,
      onName: async (id, nick, cols) => {
        const r = await msxR3EditMon(id, nick, cols);
        if (r && r.ok && r.box) setBox(r.box);
        return r;
      },
      keepNote: (() => {
        const have = assist ? assist.mons.length : 0;
        const room = Math.max(0, MSX_ASSIST_CAP - have);
        if (room >= 2) return `メモリアルモンスターとして残ります(${have + 2}/${MSX_ASSIST_CAP})。\u200b育成には使えず、\u200b編成にだけ入れられます`;
        if (room <= 0) return `メモリアルモンスターがいっぱいなので、\u200bメモリアルモンスターには残りません(思い出に名前・ランク・代だけ残ります)`;
        return `片方だけ、\u200bメモリアルモンスターとして残ります。\u200bもう一方はメモリアルモンスターがいっぱいなので残りません`;
      })(),
      keptOf: () => fuseKept.current,
      onSave: async n => {
        let old = null;
        try {
          old = await msxR3ReadBox();
        } catch (e) {
          old = null;
        }
        const r = await storeSet(MSX_KEYS.box, n);
        if (r === true && old && n && Array.isArray(n.mons)) {
          try {
            const left = old.mons.filter(m => !n.mons.some(x => x.id === m.id));
            const k = await msxAssistKeep(left, 'fuse');
            fuseKept.current = k ? k.kept : 0;
            if (k && k.assist) setAssist(k.assist);
          } catch (e) {}
        }
        return r;
      },
      onDone: () => {
        msxR3ReadBox().then(setBox);
      },
      onClose: () => {
        setPage('gate');
        msxR3ReadBox().then(setBox);
      }
    }));
  }
  let body = null;
  let foot = null;
  let title = boxTitle;
  if (!box) body = React.createElement("div", {
    className: "msx-note",
    style: {
      margin: 'auto'
    }
  }, "読み込んでいます…");else if (page === 'gate' || page === 'fuse' && fuseEl) {
    title = boxTitle;
    body = React.createElement("div", {
      className: "mm-gate"
    }, React.createElement("div", {
      className: "mm-desk"
    }, React.createElement("img", {
      className: "mm-bg",
      src: "images/story-bg/monhero_town.jpg",
      alt: ""
    }), React.createElement("img", {
      className: "mm-aid",
      src: msxBody(aid, 'happy'),
      alt: ""
    }), !bubOff && !fuseEl ? React.createElement("div", {
      className: "mm-bub",
      onClick: () => setBubOff(true),
      role: "button",
      "data-msx-mm-bub": true
    }, box.mons.length ? '育てたマスモンの様子を見にきたの?' : 'まだマスモンはいないみたい。育成を最後まで終えると、ここに来るよ!') : null), React.createElement("div", {
      className: "mm-cards"
    }, React.createElement(PlaceTile, {
      tone: "stone",
      shape: "big",
      className: "mm-card",
      label: "マスモンボックス",
      sub: `${box.mons.length} / ${box.cap}体`,
      pic: box.mons.length ? React.createElement("span", {
        className: "mm-pics"
      }, box.mons.slice(-3).reverse().map(m => React.createElement(MsxMmArt, {
        key: m.id,
        m: m,
        size: 44,
        thumb: true
      }))) : null,
      onClick: () => {
        setPage('list');
        setTab('list');
        setMsg('');
      },
      "data-msx-mm-open-list": true,
      "data-msx-r3-mmlist": true
    }), React.createElement(PlaceRow, {
      cols: typeof MonsucFuseSheet === 'function' ? 2 : 1,
      className: "mm-cards2"
    }, typeof MonsucFuseSheet === 'function' ? React.createElement(PlaceTile, {
      tone: "stone",
      shape: "small",
      className: "mm-card",
      label: "合体",
      sub: box.mons.length < 2 ? '2体からできる' : '2体から1体へ',
      onClick: () => setPage('fuse'),
      disabled: box.mons.length < 2,
      "data-msx-r3-fuse": true
    }) : null, React.createElement(PlaceTile, {
      tone: "stone",
      shape: "small",
      className: "mm-card mm-asb",
      label: "メモリアルモンスター",
      sub: `${assist ? assist.mons.length : 0} / ${MSX_ASSIST_CAP}体`,
      onClick: () => {
        setPage('assist');
        setApick([]);
        setMsg('');
      },
      "data-msx-mm-open-assist": true
    }))), box.memory.length ? React.createElement("div", {
      className: "mm-memo"
    }, "思い出: ", box.memory.slice(-5).map(m => `${m.nick || msxMonName(m.species)}(${m.rank || '—'})`).join('・')) : null);
    foot = null;
  } else if (page === 'assist') {
    title = 'メモリアルモンスター';
    const stock = assist ? assist.mons : [];
    const stockSorted = msxMmSorted(stock, asort);
    const stockF = aq.trim() && typeof msxMatchQ === 'function' ? stockSorted.filter(m => msxMatchQ(aq, msxMmName(m), msxMonName(m.species))) : stockSorted;
    const stockList = arev ? stockF.slice().reverse() : stockF;
    const acur = asel ? stock.find(m => m.id === asel) : null;
    const aName = ids => ids.length === 1 && stock.find(x => x.id === ids[0]) ? msxMmName(stock.find(x => x.id === ids[0])) : `${ids.length}体`;
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "mhg-seg mm-seg",
      role: "group"
    }, React.createElement("button", {
      type: "button",
      "aria-pressed": atab === 'list',
      className: atab === 'list' ? 'on' : '',
      onClick: () => {
        setAtab('list');
        setApick([]);
      },
      "data-msx-assist-tab-list": true
    }, "一覧"), React.createElement("button", {
      type: "button",
      "aria-pressed": atab === 'rm',
      className: atab === 'rm' ? 'on' : '',
      onClick: () => {
        setAtab('rm');
        setApick([]);
        setMsg('');
      },
      "data-msx-assist-tab-rm": true
    }, "外すモンスターを選ぶ")), React.createElement("div", {
      className: "mm-why",
      "data-msx-assist-why": atab === 'rm' ? undefined : ''
    }, React.createElement("span", {
      className: "mm-hint msx-kp"
    }, atab === 'rm' ? '外したモンスターは元に戻せません' : '育成には使えず編成にだけ入ります'), atab === 'rm' ? null : React.createElement(ChipButton, {
      icon: React.createElement(GameIcon, {
        mark: "?",
        size: 20
      }),
      onClick: () => setWhyOpen(true),
      "data-msx-assist-why-open": true
    }, "使い道")), msg ? React.createElement("div", {
      className: "mm-hint ok"
    }, msg) : null, React.createElement("div", {
      className: "mm-ops"
    }, typeof MsxPickTools === 'function' ? React.createElement(MsxPickTools, {
      q: aq,
      onQ: setAq,
      sorts: MSX_MM_SORTS,
      sort: asort,
      onSort: setAsort,
      rev: arev,
      onRev: setArev,
      count: stockList.length,
      total: stock.length,
      hideFull: true
    }) : null), React.createElement("div", {
      className: "mm-gridw"
    }, stockList.length ? React.createElement(MsxMmGrid, {
      mons: stockList,
      label: view.label,
      isOn: m => atab === 'rm' && apick.includes(m.id),
      attrs: m => ({
        'data-msx-assist-mon': m.id
      }),
      onPick: m => {
        if (atab === 'rm') setApick(apick.includes(m.id) ? apick.filter(x => x !== m.id) : [...apick, m.id]);else {
          setAsel(m.id);
          setMsg('');
        }
      }
    }) : React.createElement("div", {
      className: "msx-note",
      style: {
        padding: 8
      }
    }, stock.length ? '検索に当てはまるモンスターがいません' : 'まだいません。合体の親にしたモンスター・お別れしたモンスターが、ここに残ります')), React.createElement("div", {
      className: "mm-bar"
    }, React.createElement("span", {
      className: "cnt"
    }, "メモリアルモンスター ", React.createElement("b", null, stock.length), "/", MSX_ASSIST_CAP, "体")), acur && atab === 'list' && typeof MsxMonDetail === 'function' ? (() => {
      const kp = acur.keep && typeof acur.keep === 'object' ? acur.keep : null;
      const kAt = kp && Number.isFinite(kp.at) && kp.at > 0 ? new Date(kp.at) : null;
      return React.createElement(MsxMonDetail, _extends({}, detailBase(acur), {
        sub: `Lv.${Math.round(Number(acur.lv) || 1)}・${msxMonName(acur.species)}・メモリアルモンスター`,
        info: detailInfo(acur, [kp ? ['残ったわけ', kp.from === 'fuse' ? '合体の親' : 'お別れ'] : null, kAt ? ['残った日', `${kAt.getFullYear()}/${kAt.getMonth() + 1}/${kAt.getDate()}`] : null]),
        foot: React.createElement(React.Fragment, null, msxTeachPickOn() ? React.createElement(MsxTeachPick, {
          key: acur.id,
          m: acur
        }) : null, React.createElement("div", {
          className: "mm-acts"
        }, React.createElement("button", {
          type: "button",
          onClick: () => {
            setApick([acur.id]);
            setAAsk(true);
          },
          "data-msx-assist-detail-rm": true
        }, "外す"))),
        onClose: () => {
          setAsel(null);
          setMsg('');
        }
      }));
    })() : null, aAsk ? React.createElement("div", {
      className: "msx-ov msx-fade"
    }, React.createElement("div", {
      className: "msx-sheet"
    }, React.createElement("div", {
      className: "msx-kp",
      style: {
        fontSize: 13,
        fontWeight: 900,
        lineHeight: 1.6
      }
    }, aName(apick), "を", '\u200b', "メモリアルモンスターから", '\u200b', "外しますか?", '\u200b', "外したモンスターは", '\u200b', "元に戻せません"), apick.length > 1 ? React.createElement("div", {
      className: "mm-byelist"
    }, apick.map(id => {
      const m = stock.find(x => x.id === id);
      return m ? React.createElement("span", {
        key: id
      }, msxMmName(m)) : null;
    })) : null, React.createElement("button", {
      type: "button",
      className: "msx-btn go",
      "data-msx-assist-remove-yes": true,
      onClick: async () => {
        const nm = aName(apick);
        try {
          const a = await msxAssistRemove(apick);
          setAssist(a);
          setMsg(`${nm}を外しました`);
        } catch (e) {
          setMsg('外せませんでした');
        }
        setApick([]);
        setAAsk(false);
        setAsel(null);
        setAtab('list');
      }
    }, "外す"), React.createElement("button", {
      type: "button",
      className: "msx-btn sub",
      onClick: () => {
        setAAsk(false);
        if (atab !== 'rm') setApick([]);
      }
    }, "やめる"))) : null, whyOpen ? React.createElement("div", {
      className: "msx-ov msx-fade",
      onClick: () => setWhyOpen(false)
    }, React.createElement("div", {
      className: "msx-sheet",
      onClick: e => e.stopPropagation(),
      "data-msx-assist-why-sheet": true
    }, React.createElement("div", {
      className: "msx-kp",
      style: {
        fontSize: 16,
        fontWeight: 900
      }
    }, "メモリアルモンスターの使い道"), React.createElement("ul", {
      className: "mm-whyl msx-kp"
    }, React.createElement("li", null, "合体の親・お別れしたモンスターが残ります"), React.createElement("li", null, "育成・合体・貸し出しには使えません"), React.createElement("li", null, "育成を始めるときの編成に入れると、", '\u200b', "アシスト効果と得意な能力が効きます"), React.createElement("li", null, "外したモンスターは元に戻せません")), React.createElement("button", {
      type: "button",
      className: "msx-btn sub",
      onClick: () => setWhyOpen(false)
    }, "閉じる"))) : null);
    foot = atab === 'rm' ? React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      disabled: !apick.length,
      onClick: () => setAAsk(true),
      "data-msx-assist-remove": true
    }, "外す(", apick.length, "体)")) : null;
  } else if (page === 'list' || page === 'detail' && cur) {
    const listAll = msxMmSorted(box.mons, view.sort);
    const listF = bq.trim() && typeof msxMatchQ === 'function' ? listAll.filter(m => msxMatchQ(bq, msxMmName(m), msxMonName(m.species))) : listAll;
    const list = brev ? listF.slice().reverse() : listF;
    const sortName = (MSX_MM_SORTS.find(([k]) => k === view.sort) || [])[1];
    const labelName = (MSX_MM_LABELS.find(([k]) => k === view.label) || [])[1];
    body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "mhg-seg mm-seg",
      role: "group"
    }, React.createElement("button", {
      type: "button",
      "aria-pressed": tab === 'list',
      className: tab === 'list' ? 'on' : '',
      onClick: () => {
        setTab('list');
        setPick([]);
      }
    }, "一覧"), React.createElement("button", {
      type: "button",
      "aria-pressed": tab === 'bye',
      className: tab === 'bye' ? 'on' : '',
      onClick: () => {
        setTab('bye');
        setPick([]);
        setMsg('');
      },
      "data-msx-mm-tab-bye": true,
      "data-msx-r3-mmbye": true
    }, "まとめてお別れ")), tab === 'bye' ? React.createElement("div", {
      className: "mm-hint"
    }, "お別れするマスモンを選んでね", React.createElement("br", null), "ハート・貸し出し中・育成中のマスモンは選べません") : null, msg ? React.createElement("div", {
      className: "mm-hint ok"
    }, msg) : null, React.createElement("div", {
      className: "mm-ops"
    }, typeof MsxPickTools === 'function' ? React.createElement(MsxPickTools, {
      q: bq,
      onQ: setBq,
      rev: brev,
      onRev: setBrev,
      count: list.length,
      total: box.mons.length,
      hideFull: true
    }) : null, React.createElement(PlateButton, {
      thin: true,
      className: "mm-sel",
      onClick: () => setMenu('sort'),
      "data-msx-mm-sort": true
    }, "並べ替え ", sortName, " ▾"), React.createElement(PlateButton, {
      thin: true,
      className: "mm-sel",
      onClick: () => setMenu('label'),
      "data-msx-mm-label": true,
      "data-msx-r3-mmlabel": true
    }, "表示 ", labelName, " ▾")), React.createElement("div", {
      className: "mm-gridw"
    }, list.length ? React.createElement(MsxMmGrid, {
      mons: list,
      label: view.label,
      fav: fav,
      isOn: m => tab === 'bye' && pick.includes(m.id),
      lockOf: tab === 'bye' ? byeLock : null,
      attrs: m => ({
        'data-msx-r3-boxmon': m.id
      }),
      onPick: m => {
        if (tab === 'bye') setPick(pick.includes(m.id) ? pick.filter(x => x !== m.id) : [...pick, m.id]);else {
          setSel(m.id);
          setPage('detail');
          setTechSel(null);
          setMsg('');
        }
      }
    }) : React.createElement("div", {
      className: "msx-note",
      style: {
        padding: 8
      }
    }, box.mons.length ? '検索に当てはまるモンスターがいません' : 'まだマスモンはいません。育成を最後まで終えると、ここに入ります')), React.createElement("div", {
      className: "mm-bar"
    }, React.createElement("span", {
      className: "cnt"
    }, "所持数 ", React.createElement("b", null, box.mons.length), "/", box.cap, "体")), menu ? React.createElement("div", {
      className: "msx-ov msx-fade",
      onClick: () => setMenu(null)
    }, React.createElement("div", {
      className: "msx-sheet",
      onClick: e => e.stopPropagation()
    }, React.createElement("h3", null, menu === 'sort' ? '並べ替え' : '顔の下に出す物'), React.createElement("div", {
      className: "mm-opts"
    }, (menu === 'sort' ? MSX_MM_SORTS : MSX_MM_LABELS).map(([k, n]) => React.createElement("button", {
      type: "button",
      key: k,
      className: (menu === 'sort' ? view.sort : view.label) === k ? 'on' : '',
      onClick: () => {
        setView(menu === 'sort' ? {
          ...view,
          sort: k
        } : {
          ...view,
          label: k
        });
        setMenu(null);
      }
    }, n))), React.createElement("button", {
      type: "button",
      className: "msx-btn",
      onClick: () => setMenu(null)
    }, "閉じる"))) : null, byeAsk ? React.createElement("div", {
      className: "msx-ov msx-fade"
    }, React.createElement("div", {
      className: "msx-sheet"
    }, React.createElement("div", {
      style: {
        fontSize: 13,
        fontWeight: 900,
        lineHeight: 1.6
      }
    }, byeAsk.ids.length === 1 && box.mons.find(x => x.id === byeAsk.ids[0]) ? msxMmName(box.mons.find(x => x.id === byeAsk.ids[0])) : `${byeAsk.ids.length}体`, "とお別れしますか?"), React.createElement("div", {
      className: "mm-keep msx-kp",
      "data-msx-mm-keepnote": true
    }, (() => {
      const have = assist ? assist.mons.length : 0;
      const room = Math.max(0, MSX_ASSIST_CAP - have);
      const n = byeAsk.ids.length;
      if (room >= n) return `マスモンボックスからはいなくなり、\u200bメモリアルモンスターとして残ります(${have + n}/${MSX_ASSIST_CAP})。\u200b育成には使えず、\u200b編成にだけ入れられます。\u200b思い出にも名前とランクが残ります`;
      if (room <= 0) return `マスモンボックスからはいなくなります。\u200bメモリアルモンスターがいっぱいなので、\u200bメモリアルモンスターには残りません(思い出に名前とランクだけ残ります)。\u200b元に戻せません`;
      return `マスモンボックスからはいなくなります。\u200b${n}体のうち${room}体は、\u200bメモリアルモンスターとして残ります。\u200bメモリアルモンスターがいっぱいなので、\u200b残りは残りません(思い出に名前とランクだけ残ります)`;
    })()), byeAsk.ids.length > 1 ? React.createElement("div", {
      className: "mm-byelist"
    }, byeAsk.ids.map(id => {
      const m = box.mons.find(x => x.id === id);
      return m ? React.createElement("span", {
        key: id
      }, msxMmName(m)) : null;
    })) : null, React.createElement("button", {
      type: "button",
      className: "msx-btn go",
      onClick: () => farewell(byeAsk.ids),
      "data-msx-mm-bye-yes": true
    }, "お別れする"), React.createElement("button", {
      type: "button",
      className: "msx-btn sub",
      onClick: () => setByeAsk(null)
    }, "やめる"))) : null, page === 'detail' && cur && typeof MsxMonDetail === 'function' ? (() => {
      const lock = byeLock(cur);
      const more = detailInfo(cur, [lendId === cur.id ? ['フレンド', '🤝 貸し出し中'] : null, cur.raised !== false && rankSt && rankSt.id === cur.id && rankSt.st ? ['ランキング', (rankBeta === 4 ? 'β4・' : '') + (rankSt.st === 'sent' ? '登録済み' : '登録待ち')] : null]);
      return React.createElement(MsxMonDetail, _extends({}, detailBase(cur), {
        sub: `Lv.${Math.round(Number(cur.lv) || 1)}・${msxMonName(cur.species)}`,
        pick: cur.raised === false && SUC && typeof SUC.techPickNorm === 'function' ? (() => {
          const sel = SUC.techPickNorm(tpAll && tpAll.mon ? tpAll.mon[cur.id] : null, cur.species);
          return {
            sel,
            locked: () => false,
            onPick: async (c, id) => {
              const next = {
                ...sel,
                [c]: id
              };
              setTpAll(t0 => {
                const t = t0 || msxNormTechPick(null);
                return {
                  ...t,
                  mon: {
                    ...t.mon,
                    [cur.id]: next
                  }
                };
              });
              try {
                setTpAll(await msxWriteTechPick('mon', cur.id, next));
              } catch (e) {}
            }
          };
        })() : null,
        head: React.createElement(React.Fragment, null, React.createElement("button", {
          type: "button",
          className: `mm-fav${fav.includes(cur.id) ? ' on' : ''}`,
          onClick: () => toggleFav(cur.id),
          "aria-label": "お気に入り",
          "data-msx-mm-fav": true
        }, fav.includes(cur.id) ? '❤' : '♡', React.createElement("small", null, "お気に入り")), React.createElement("button", {
          type: "button",
          className: "mm-ed",
          "aria-label": "名前と染色を変える",
          onClick: () => {
            setEdit({
              nick: cur.nick || msxMonName(cur.species),
              colors: Array.isArray(cur.colors) ? cur.colors.slice(0, 6) : [],
              err: ''
            });
            setPage('edit');
          },
          "data-msx-r3-edit": true
        }, "✏", React.createElement("small", null, "名前・色"))),
        info: more,
        foot: React.createElement(React.Fragment, null, cur.raised !== false && msxTeachPickOn() ? React.createElement(MsxTeachPick, {
          key: cur.id,
          m: cur
        }) : null, msg ? React.createElement("div", {
          className: "mm-hint ok"
        }, msg) : null, React.createElement("div", {
          className: "mm-acts"
        }, lendOn && cur.raised !== false ? lendId === cur.id ? React.createElement("button", {
          type: "button",
          onClick: unlend
        }, "貸し出しをやめる") : React.createElement("button", {
          type: "button",
          onClick: lend
        }, "貸し出す") : null), React.createElement("div", {
          className: "mm-bye-row"
        }, React.createElement("button", {
          type: "button",
          className: "mm-bye-sm",
          disabled: !!lock,
          onClick: () => setByeAsk({
            ids: [cur.id]
          }),
          "data-msx-r3-bye": true
        }, lock ? `お別れできません(${lock})` : 'このモンスターとお別れする'))),
        onClose: () => {
          setSel(null);
          setPage('list');
          setMsg('');
        }
      }));
    })() : null);
    foot = tab === 'bye' ? React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      disabled: !pick.length,
      onClick: () => setByeAsk({
        ids: pick.slice()
      }),
      "data-msx-mm-bye": true
    }, "お別れする(", pick.length, "体)")) : null;
  } else if (page === 'edit' && cur && edit) {
    title = '名前と染色';
    body = React.createElement("div", {
      className: "v-card",
      "data-msx-r3-editbox": true
    }, React.createElement("div", {
      style: {
        display: 'flex',
        justifyContent: 'center',
        height: 120
      }
    }, React.createElement(MsxMmArt, {
      m: {
        ...cur,
        colors: edit.colors,
        awake: 0
      },
      size: 120
    })), React.createElement("label", {
      className: "v-inp",
      style: {
        display: 'flex'
      }
    }, React.createElement("input", {
      type: "text",
      value: edit.nick,
      maxLength: typeof MSX_NAME_MAX !== 'undefined' ? MSX_NAME_MAX : 8,
      onChange: e => setEdit({
        ...edit,
        nick: e.target.value.slice(0, typeof MSX_NAME_MAX !== 'undefined' ? MSX_NAME_MAX : 8),
        err: ''
      }),
      "data-msx-r3-nick": true,
      style: {
        flex: 1,
        minWidth: 0,
        background: 'transparent',
        border: 0,
        outline: 'none',
        color: '#1e1b4b',
        font: 'inherit',
        fontSize: 16
      }
    }), React.createElement("small", null, (edit.nick || '').length, " / ", typeof MSX_NAME_MAX !== 'undefined' ? MSX_NAME_MAX : 8, "文字")), edit.err ? React.createElement("div", {
      className: "msx-note",
      style: {
        color: '#fca5a5'
      }
    }, edit.err) : null, typeof DyeRegionColorControls === 'function' ? React.createElement(DyeRegionColorControls, {
      baseId: cur.species,
      count: typeof monsucDyeRegionCount === 'function' ? monsucDyeRegionCount(cur.species) : null,
      colors: edit.colors,
      tone: "yellow",
      onChange: (idx, colorId) => {
        const n = edit.colors.slice();
        while (n.length <= idx) n.push(null);
        n[idx] = colorId;
        setEdit({
          ...edit,
          colors: n
        });
      },
      onCustom: idx => {
        const p = typeof _parseCustomColorId === 'function' ? _parseCustomColorId(edit.colors[idx]) : null;
        const h = p ? (p.h + 40) % 360 : 200;
        if (typeof _encodeCustomColorId === 'function') {
          const n = edit.colors.slice();
          while (n.length <= idx) n.push(null);
          n[idx] = _encodeCustomColorId(h, 70, 55);
          setEdit({
            ...edit,
            colors: n
          });
        }
      },
      big: true,
      names: typeof ASSISTANT_MASMON_DYE_PARTS !== 'undefined' && ASSISTANT_MASMON_DYE_PARTS[cur.species] ? ASSISTANT_MASMON_DYE_PARTS[cur.species].map(x => x[0]) : null
    }) : React.createElement("div", {
      className: "msx-note"
    }, "染色はこの端末では使えません"));
    foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      onClick: () => {
        setEdit(null);
        setPage('detail');
      }
    }, "キャンセル"), React.createElement("button", {
      type: "button",
      className: "go",
      onClick: saveEdit,
      "data-msx-r3-editsave": true
    }, "これで決める"));
  } else {
    body = React.createElement("div", {
      className: "msx-note"
    }, "見つかりませんでした");
    foot = null;
  }
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_R3_CSS), React.createElement("style", null, MSX_MM_CSS), React.createElement(MsxHd, {
    back: "戻る",
    onBack: page === 'gate' ? onClose : page === 'list' && tab === 'bye' ? () => {
      setTab('list');
      setPick([]);
    } : page === 'list' ? () => {
      setPage('gate');
      setMsg('');
    } : page === 'assist' && atab === 'rm' ? () => {
      setAtab('list');
      setApick([]);
    } : page === 'assist' ? () => {
      setPage('gate');
      setApick([]);
      setAsel(null);
      setAtab('list');
    } : page === 'edit' ? () => {
      setEdit(null);
      setPage('detail');
    } : () => setPage('list'),
    title: title
  }), React.createElement("div", {
    className: "v-body r3 mm",
    "data-msx-mm": page
  }, body), foot, fuseEl);
}
const MSX_MM_CSS = `
.msx .mm{gap:0}
.msx .mm-gate{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:12px;padding-top:8px}
.msx .mm-desk{position:relative;flex:1 1 0;min-height:200px;border-radius:16px;overflow:hidden;background:#2b3a2c;border:2px solid #e9dfc3;box-shadow:0 4px 0 #4f4630}
/* 参考 mm-02 の組み立て: 右に助手の上半身、左に吹き出し。場面の高さに上限を付けて、助手が下に寄って上が大きく空かないようにする */
.msx .mm-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%}
.msx .mm-aid{position:absolute;right:-4%;bottom:0;height:92%;width:60%;object-fit:contain;object-position:right bottom;filter:drop-shadow(0 4px 8px #0008)}
.msx .mm-bub{cursor:pointer;position:absolute;z-index:1;left:10px;top:30%;max-width:62%;background:#fff;color:#1e1b4b;border-radius:14px;padding:10px 12px;font-size:13px;font-weight:900;line-height:1.5;box-shadow:0 4px 0 #0005}
.msx .mm-cards{display:flex;flex-direction:column;gap:4px;flex:none}
.msx .mm-keep{margin-top:4px;font-size:11px;font-weight:800;color:#c7d2fe;line-height:1.5}
/* 入口の板(41-place-ui.jsx の PlaceTile)を .msx の中でも同じ形に。.msx button{padding:0} と :active{scale} に負けないように(.msx button.mhg-plate と同じ手) */
.msx .mm-gate .mm-desk{flex:1 1 0;min-height:150px}
.msx .mm-gate button.mhp-tile{padding:6px 10px}
.msx .mm-gate button.mhp-tile.big{padding:8px 12px}
.msx .mm-gate button.mhp-tile.small{padding:6px 4px;min-height:56px}
.msx .mm-gate button.mhp-tile:enabled:active{transform:translateY(3px)}
.msx .mm-gate button.mhp-tile:disabled{filter:grayscale(1);opacity:.55;cursor:default}
.msx .mm-gate .mhp-row{margin-bottom:4px}
.msx .mm-gate .mhp-tile.big .mhp-tile-pic{width:auto;min-width:56px;padding:0 6px}
.msx .mm-pics{display:flex;align-items:flex-end;gap:2px}
@media (max-width:359px){.msx .mm-gate .mhp-tile.small .mhp-tile-text>b{font-size:11px}.msx .mm-pics .mm-art{width:34px!important;height:34px!important}.msx .mm-gate .mhp-tile.big .mhp-tile-pic{min-width:44px;padding:0 4px}}
.msx .mm-memo{font-size:10.5px;color:#cbd5e1;font-weight:700;line-height:1.5}
.msx .mm-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;margin-top:6px}
.msx .mm-tabs button{min-height:44px;border-radius:12px;background:#1e1a36;border:1.5px solid #4a4380;font-size:13px;font-weight:900;text-align:center}
.msx .mm-tabs button.on{background:linear-gradient(90deg,#f472b6,#fb923c);border-color:#fde047}
.msx .mm-seg{display:flex;width:100%;margin-top:6px}.msx .mm-seg>button{font-size:13px;font-weight:900;text-align:center}.msx .mm-seg>button[aria-pressed="true"]:active{transform:translateY(3px)}
.msx .mm-tabs.sm{margin-top:0}.msx .mm-tabs.sm button{font-size:12px;border-radius:10px}
.msx .mm-why{display:flex;align-items:center;gap:8px;margin-top:6px}.msx .mm-why>.mm-hint{flex:1 1 auto;min-width:0;margin-top:0;font-size:13px;color:#e2e8f0}.msx .mm-why>.mhg-chip{flex:none}@media (max-width:359px){.msx .mm-why>.mm-hint{font-size:11px}}
.msx .mm-whyl{margin:8px 0;padding-left:18px;list-style:disc;font-size:13px;font-weight:700;line-height:1.6;color:#e2e8f0}
.msx .mm-hint{font-size:11px;font-weight:800;color:#f9a8d4;margin-top:6px;line-height:1.4}.msx .mm-hint.ok{color:#86efac}
.msx .mm-art{display:block;position:relative}
.msx .mm-gridw{flex:1 1 0;min-height:0;overflow-y:auto;background:#0f0c24;border:1px solid #3b3566;border-radius:14px;padding:8px 6px;margin-top:6px}
.msx .mm-gridw>.msx-note{text-align:center;margin:auto}
.msx .mm-ops{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px}
.msx .mm-ops>.msx-pt{flex:1 1 220px}
.msx .mm-ops .mm-sel{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}
/* 1段目は探す欄と逆順、2段目に並べ替えと表示を同じ幅・同じ高さで並べる(表示だけ2段目に落ちて、ちぐはぐだった。2026-11-21 r1119-033 育-129・157) */
.msx .mm-ops>.msx-pt{flex-basis:100%}.msx .mm-ops .msx-pt-r{font-size:11.5px;border-radius:12px}
.msx .mm-bar{display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap}
.msx .mm-bar .cnt{flex:1;font-size:11px;font-weight:900;color:#e2e8f0;white-space:nowrap}.msx .mm-bar .cnt b{font-size:14px;color:#fde047}
/* 並べ替え・表示は薄い板(黄のふちは選択中の色なのでやめた・ui-rules §8) */
.msx button.mm-sel.mhg-plate{min-height:44px;font-size:13px}
@media (max-width:359px){.msx button.mm-sel.mhg-plate{font-size:11px}}
.msx .mm-opts{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.msx .mm-opts button{min-height:44px;border-radius:12px;background:#1e1a36;border:1.5px solid #4a4380;font-size:13px;font-weight:900;text-align:center}
.msx .mm-opts button.on{border-color:#fde047;background:#3b2f0b}
.msx .mm-byelist{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.msx .mm-byelist span{font-size:11px;font-weight:800;background:#0f172a;border-radius:8px;padding:2px 7px}
.msx .mm-top{display:grid;grid-template-columns:44% 1fr;gap:8px;margin-top:6px}
.msx .mm-l{position:relative;display:flex;flex-direction:column;align-items:center;background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px}
.msx .mm-nm{display:flex;align-items:center;gap:4px;max-width:100%}.msx .mm-nm b{font-size:13.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msx .mm-ed{flex:none;min-width:30px;min-height:30px;border-radius:9px;background:#2b3348;font-size:13px;text-align:center}
.msx .mm-sub{font-size:10.5px;font-weight:800;color:#cbd5e1}
.msx .mm-big{width:100%;aspect-ratio:1;max-height:150px;display:flex;justify-content:center}
.msx .mm-pw{display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:2px 5px;max-width:100%;background:#0f0d24;border-radius:10px;padding:2px 8px}
.msx .mm-pw .gd{font-style:normal;font-size:11px;font-weight:900;color:#fff;background:#7c3aed;border:1.5px solid #fde047;border-radius:8px;padding:0 5px}
.msx .mm-pw small{font-size:10px;color:#cbd5e1;font-weight:800;white-space:nowrap}.msx .mm-pw b{font-size:17px;font-weight:900;color:#fde047}
.msx .mm-fav{flex:none;min-width:30px;min-height:30px;border-radius:9px;background:#0f0d24;font-size:16px;color:#f43f5e;text-align:center}
.msx .mm-r{display:flex;flex-direction:column;gap:6px;min-width:0}
.msx .mm-st{background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px 8px;display:flex;flex-direction:column;gap:5px}
.msx .mm-st .row{display:grid;grid-template-columns:auto 1fr;grid-template-areas:'k v' 'b b';column-gap:6px;font-size:11px;font-weight:900}
.msx .mm-st .k{grid-area:k;white-space:nowrap}.msx .mm-st .v{grid-area:v;text-align:right;color:#fde047}
.msx .mm-st .bar{grid-area:b;height:5px;border-radius:3px;background:#0b0920;overflow:hidden}.msx .mm-st .bar i{display:block;height:100%;background:linear-gradient(90deg,#f472b6,#fb923c)}
.msx .mm-kv{background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px 9px;display:flex;flex-direction:column;gap:4px}
.msx .mm-kv div{display:flex;gap:8px;font-size:11px;font-weight:800;line-height:1.4}.msx .mm-kv b{flex:none;color:#f9a8d4;font-weight:900;min-width:5.5em}.msx .mm-kv span{min-width:0}
.msx .mm-apt{background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;text-align:center}
.msx .mm-apt small{display:block;font-size:10.5px;font-weight:900;color:#cbd5e1}.msx .mm-apt b{font-size:20px;font-weight:900;color:#fde047}
.msx .mm-apt .note{grid-column:1/-1;font-size:10px;color:#cbd5e1;font-weight:700;text-align:left}
/* 下のタブの中身は残りの高さを全部使う札にする(下に空きを残さない・決まりは48pxまで) */
.msx .mm-low{flex:1 1 0;min-height:120px;overflow-y:auto;margin-top:6px;background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px}
.msx .mm-low>.mm-kv{background:none;border:0;padding:0}
.msx .mm-tech{display:grid;grid-template-columns:52% 1fr;gap:6px}
.msx .mm-tg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;align-content:start}
.msx .mm-tg .hd{font-size:10.5px;font-weight:900;text-align:center;border-radius:8px;background:#334155;padding:1px 0}
.msx .mm-tg .tc,.msx .mm-tg .no{aspect-ratio:1;min-height:0;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:16px}
.msx .mm-tg .tc{background:#3b2a6b;border:1.5px solid #a78bfa}.msx .mm-tg .tc.lk{background:#1e293b;border-color:#475569;opacity:.7}
.msx .mm-tg .tc.on{border-color:#fde047;box-shadow:0 0 0 2px #fde047}.msx .mm-tg .no{background:#0f0d24;border:1px dashed #334155}
.msx .mm-td{background:#1e1a36;border:1px solid #3b3566;border-radius:12px;padding:6px 8px;display:flex;flex-direction:column;gap:3px;min-width:0}
.msx .mm-td b{font-size:12.5px;font-weight:900;color:#fde047;line-height:1.3}
.msx .mm-td div{display:flex;justify-content:space-between;gap:4px;font-size:10.5px;font-weight:800}.msx .mm-td em{font-style:normal;color:#fff}
.msx .mm-td .nt{color:#94a3b8;font-size:10.5px}
.msx .msx-md-head{display:flex;gap:4px;margin-bottom:4px}
/* 押す所を 44px にし、何のボタンかを字で添える(2026-11-20 r1119-033 育-151・育-156) */
.msx .msx-md-head button{flex:1 1 0;min-width:44px;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:10px;background:#0f0d24;border:1px solid #4a4380;font-size:17px;line-height:1}
.msx .msx-md-head button small{font-size:9.5px;font-weight:900;color:#cbd5e1;white-space:nowrap}
.msx .msx-md-head .mm-ed{color:#e2e8f0}
.msx .msx-md-grade{font-style:normal;font-size:10px;font-weight:900;color:#fff;background:#7c3aed;border:1.5px solid #fde047;border-radius:8px;padding:0 5px;margin-left:3px}
.msx .mm-acts{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;margin-top:6px}
.msx .mm-acts button{min-height:44px;border-radius:12px;background:#2b3348;font-size:12.5px;font-weight:900;text-align:center}
.msx .mm-acts button:disabled{opacity:.5}
/* お別れは取り返しがつかないので、貸し出すと同じ見た目にしない(2026-11-20 r1119-013 ⑥ API 点検) */
.msx .mm-acts:empty{display:none}
.msx .mm-acts{grid-auto-columns:minmax(0,1fr)}
.msx .mm-bye-row{display:flex;justify-content:flex-end;margin-top:4px}
.msx .mm-bye-sm{min-height:44px;padding:0 6px;font-size:11.5px;font-weight:800;color:#fca5a5;text-decoration:underline;text-underline-offset:3px;background:none}
.msx .mm-bye-sm:disabled{color:#94a3b8;text-decoration:none;opacity:.8}
/* 詳細の下は「貸し出す」「お別れ」「閉じる」の3段で約170pxを使い、アシストの札や技の段が切れていた(API 総点検① 2026-11-23 X4・X9・X10・X12)。
   貸し出すとお別れを1行に並べて2段にし、空いた高さを中身に回す。貸し出すは押せないボタンに見えない色の主ボタンにする */
.msx .msx-md-foot:has(>.mm-acts){display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px;align-items:center}
.msx .msx-md-foot:has(>.mm-acts)>.mm-hint{grid-column:1/-1}
.msx .msx-md-foot:has(>.mm-acts)>.mm-teach{grid-column:1/-1}
.msx .msx-md-foot:has(>.mm-acts)>.mm-acts{margin-top:4px}
.msx .msx-md-foot:has(>.mm-acts)>.mm-bye-row{margin-top:4px}
.msx .mm-acts button{background:linear-gradient(90deg,#fb923c,#f97316);color:#fff;box-shadow:0 2px 0 #9a3412}
`;
const MSX_BOX_HOST = {
  open: null,
  subs: new Set(),
  set(v) {
    this.open = v;
    this.subs.forEach(f => {
      try {
        f(v);
      } catch (e) {}
    });
  }
};
const msxOpenBox = () => {
  if (typeof msxReleased === 'function' && msxReleased()) MSX_BOX_HOST.set({
    at: Date.now()
  });
};
function MonheroSuccessBoxHost({
  callNameOf,
  bondLvOf,
  onOpenChange
}) {
  const [open, setOpen] = useState(MSX_BOX_HOST.open);
  useEffect(() => {
    const f = v => setOpen(v);
    MSX_BOX_HOST.subs.add(f);
    return () => {
      MSX_BOX_HOST.subs.delete(f);
    };
  }, []);
  useEffect(() => {
    try {
      if (onOpenChange) onOpenChange(!!open);
    } catch (e) {}
  }, [!!open]);
  if (!open || typeof msxReleased !== 'function' || !msxReleased()) return null;
  return React.createElement(MonheroSuccessScreen, {
    key: open.at,
    startView: "box",
    onClose: () => MSX_BOX_HOST.set(null),
    callNameOf: callNameOf,
    bondLvOf: bondLvOf
  });
}
const MONSUC_ART_BOX = Object.freeze({
  "images/monsters/ark.png": [1024, 1024, 55, 212, 970, 813],
  "images/monsters/dreamy.png": [640, 916, 0, 0, 640, 915],
  "images/monsters/eiki.png": [1024, 1218, 0, 0, 1024, 1218],
  "images/monsters/ghost.png": [615, 916, 0, 0, 615, 916],
  "images/monsters/golem.png": [1066, 1066, 137, 57, 930, 961],
  "images/monsters/ham.png": [1024, 1024, 248, 54, 776, 969],
  "images/monsters/iblis.png": [570, 570, 31, 30, 515, 449],
  "images/monsters/illumine.png": [792, 916, 0, 1, 792, 916],
  "images/monsters/kenshi-mocchi.png": [1254, 1254, 152, 62, 1103, 1198],
  "images/monsters/kuromy.png": [568, 916, 0, 0, 568, 916],
  "images/monsters/kyubi.png": [789, 916, 1, 0, 789, 916],
  "images/monsters/mel-whip.png": [634, 916, 0, 0, 634, 916],
  "images/monsters/melody.png": [738, 916, 0, 0, 738, 916],
  "images/monsters/mia.PNG": [1024, 1536, 5, 15, 1020, 1462],
  "images/monsters/mitarashi.png": [1000, 1000, 95, 69, 905, 935],
  "images/monsters/mocchi.png": [1024, 1024, 187, 52, 847, 955],
  "images/monsters/monol.png": [1024, 1024, 210, 46, 814, 977],
  "images/monsters/oboro.png": [1024, 1024, 46, 84, 978, 940],
  "images/monsters/orihime.png": [795, 916, 0, 0, 795, 916],
  "images/monsters/pandora.PNG": [1024, 1536, 26, 9, 971, 1476],
  "images/monsters/pixie.png": [1174, 1174, 317, 160, 885, 1113],
  "images/monsters/plant.PNG": [1024, 1024, 51, 142, 973, 882],
  "images/monsters/snegurochka.png": [1024, 1024, 289, 55, 735, 969],
  "images/monsters/spooky.png": [770, 916, 0, 0, 770, 916],
  "images/monsters/suezo.png": [1159, 1159, 282, 261, 878, 1036],
  "images/monsters/tiger.PNG": [1024, 1024, 254, 150, 993, 897],
  "images/monsters/undine.PNG": [1024, 1536, 218, 15, 938, 1505],
  "images/monsters/yaobikuni.PNG": [1024, 1536, 245, 3, 914, 1504],
  "images/monsters/yggdrasil.png": [758, 915, 0, 1, 758, 915],
  "images/monsters/zan.png": [1024, 1024, 77, 50, 947, 974]
});
const MONSUC_ART_ASPECT = Object.freeze({
  s: (1 - 0.06 - 0.05) * (4 / 3) / 0.92,
  m: (1 - 0.06 - 0.22) * (4 / 3) / 0.92,
  l: (1 - 0.06 - 0.22) * (4 / 3) / 0.92
});
const monsucArtFit = (m, sz) => {
  const url = typeof msxMonImg === 'function' && m ? String(msxMonImg(m.species) || '').split('?')[0] : '';
  const b = url && typeof MONSUC_ART_BOX === 'object' ? MONSUC_ART_BOX[url] : null;
  if (!Array.isArray(b) || b.length !== 6 || !b.every(Number.isFinite)) return {
    position: 'absolute',
    inset: 0
  };
  const [iw, ih, x0, y0, x1, y1] = b;
  const cw = x1 - x0;
  const ch = y1 - y0;
  const A = MONSUC_ART_ASPECT[sz] || MONSUC_ART_ASPECT.s;
  if (!(iw > 0 && ih > 0 && cw > 0 && ch > 0)) return {
    position: 'absolute',
    inset: 0
  };
  const k = Math.min(1 / cw, A / ch);
  const pc = x => `${(x * 100).toFixed(2)}%`;
  return {
    position: 'absolute',
    left: pc((1 - cw * k) / 2 - x0 * k),
    top: pc((A - y1 * k) / A),
    width: pc(iw * k),
    height: pc(ih * k / A)
  };
};
const MONSUC_CARD_FRAME = Object.freeze({
  S: '#fde047',
  A: '#f87171',
  B: '#f472b6',
  C: '#4ade80',
  D: '#67e8f9',
  E: '#60a5fa',
  F: '#a78bfa',
  G: '#9ca3af',
  M: '#c084fc'
});
const monsucCardFrame = g => MONSUC_CARD_FRAME[String(g || '').trim().charAt(0).toUpperCase()] || '#6b6597';
function MonsucFitName({
  name
}) {
  const box = React.useRef(null);
  const txt = React.useRef(null);
  const [k, setK] = React.useState(1);
  React.useLayoutEffect(() => {
    const fit = () => {
      const b = box.current;
      const t = txt.current;
      if (!b || !t) return;
      const w = t.scrollWidth;
      const W = b.clientWidth;
      setK(w > W && W > 0 ? Math.max(0.6, W / w) : 1);
    };
    fit();
    if (typeof ResizeObserver !== 'function' || !box.current) return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(box.current);
    if (txt.current) ro.observe(txt.current);
    return () => ro.disconnect();
  }, [name]);
  return React.createElement("span", {
    className: "mcd-nms",
    ref: box
  }, React.createElement("span", {
    className: "mcd-nmt",
    ref: txt,
    style: k < 1 ? {
      transform: `scaleX(${k.toFixed(3)})`
    } : undefined
  }, name));
}
function MonsucMonCard({
  m,
  size = 's',
  tag = null,
  num = null,
  on = false,
  lock = null,
  slot = null,
  note = null,
  onClick = null,
  attrs = null,
  empty = '+'
}) {
  const sz = size === 'l' || size === 'm' ? size : 's';
  const grade = m ? m.grade || m.rank || '' : '';
  const fav = m && Array.isArray(m.fav) ? m.fav.filter(k => typeof MSX_STAT_ICON === 'object' && MSX_STAT_ICON[k]).slice(0, sz === 's' ? 1 : 2) : [];
  const name = m ? m.nick || (typeof msxMonName === 'function' ? msxMonName(m.species) : m.species) : '';
  const lv = m && Number.isFinite(Number(m.lv)) && Number(m.lv) > 0 ? Math.round(Number(m.lv)) : null;
  const inner = React.createElement(React.Fragment, null, React.createElement("span", {
    className: `mcd-f${m ? '' : ' empty'}`,
    style: m ? {
      '--mcd-c': monsucCardFrame(grade)
    } : undefined
  }, m ? React.createElement("span", {
    className: "mcd-art"
  }, typeof MsxMmArt === 'function' ? React.createElement("span", {
    className: "mcd-fit",
    style: monsucArtFit(m, sz)
  }, React.createElement(MsxMmArt, {
    m: m,
    size: "100%",
    thumb: sz === 's'
  })) : null) : React.createElement("span", {
    className: "mcd-plus",
    "aria-hidden": "true"
  }, empty), fav.length ? React.createElement("span", {
    className: "mcd-fav",
    "aria-label": `得意な能力 ${fav.map(k => MSX_STAT_NAME[k] || k).join('・')}`
  }, fav.map(k => React.createElement("i", {
    key: k
  }, MSX_STAT_ICON[k]))) : null, grade ? React.createElement("i", {
    className: "mcd-gd"
  }, grade) : null, m && sz !== 's' ? React.createElement("span", {
    className: "mcd-strip"
  }, React.createElement("b", {
    className: "mcd-nm",
    style: {
      fontSize: `max(10px, min(13cqw, 86cqw / ${Math.max(1, [...name].length)}))`
    }
  }, name)) : null, m && lv && sz !== 's' ? React.createElement("small", {
    className: "mcd-lv"
  }, "Lv.", lv) : null, slot != null && !lock ? React.createElement("i", {
    className: "mcd-slot",
    "aria-label": `編成の${slot}枠目`
  }, slot) : null, note && !lock ? React.createElement("span", {
    className: "mcd-note"
  }, note) : null, lock ? React.createElement("span", {
    className: "mcd-lk"
  }, lock) : null, on ? React.createElement("i", {
    className: "mcd-ck",
    "aria-hidden": "true"
  }, "✓") : null), m && sz === 's' ? React.createElement(MonsucFitName, {
    name: name
  }) : null, tag && tag.text ? React.createElement("span", {
    className: `mcd-tag ${tag.kind || ''}`
  }, tag.text) : null, num != null && num !== '' ? React.createElement("span", {
    className: "mcd-num"
  }, num) : null);
  const cls = `mcd ${sz}${on ? ' on' : ''}${lock ? ' lk' : ''}`;
  return onClick ? React.createElement("button", _extends({
    type: "button",
    className: cls,
    disabled: !!lock,
    onClick: onClick
  }, attrs || {}), React.createElement("style", null, MONSUC_CARD_CSS), inner) : React.createElement("span", _extends({
    className: cls
  }, attrs || {}), React.createElement("style", null, MONSUC_CARD_CSS), inner);
}
function MonsucCardGrid({
  size = 's',
  children
}) {
  return React.createElement("div", {
    className: `mcd-grid ${size === 'm' ? 'm' : 's'}`
  }, React.createElement("style", null, MONSUC_CARD_CSS), children);
}
const MONSUC_CARD_CSS = `
.mcd{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:3px;min-width:0;width:100%;margin:0;padding:0;background:none;border:0;color:#fff;font:inherit;text-align:center;cursor:pointer;container-type:inline-size}
span.mcd{cursor:default}
.mcd:disabled{cursor:default}
.mcd .mcd-f{position:relative;display:block;width:100%;border-radius:8px;overflow:hidden;border:2px solid var(--mcd-c,#6b6597);background:radial-gradient(120% 90% at 50% 30%,#3f3a78 0,#1e1a36 70%);box-shadow:0 2px 0 #0007}
.mcd.s .mcd-f{border-radius:6px}
.mcd.l .mcd-f{border-width:3px;border-radius:12px}
/* 縦長 3:4 はスペーサーで決める(aspect-ratio は対応の弱い端末で高さが付かない) */
.mcd .mcd-f::before{content:'';display:block;padding-top:133.333%}
.mcd .mcd-f.empty{border:0;background:#4a3f2a;box-shadow:inset 0 0 0 2px #0003}
.mcd .mcd-plus{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:28cqw;font-weight:900;color:#fff}
/* 絵は下の帯の上に収める(全身・下合わせ)。帯と重ねないので名前が絵で読めなくならない */
.mcd .mcd-art{position:absolute;left:4%;right:4%;top:6%;bottom:22%}
.mcd .mcd-art .mm-art{display:block;width:100%;height:100%}
.mcd .mcd-fit{display:block}
.mcd .mcd-art img{width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%}
/* 「同じ種類」「育てる種」の札は顔にかぶせず絵の下の端へ(名前の帯がある大きさは帯の上)(育-236・239) */
.mcd:not(.s) .mcd-note{bottom:23%}
.mcd .mcd-strip{position:absolute;left:0;right:0;bottom:0;height:21%;display:flex;align-items:center;justify-content:center;gap:4%;padding:0 5%;background:#0f0d24e6;border-top:1px solid #ffffff22}
/* 字の下限は 10px(横画面の札で 9px になっていた・2026-12-08) */
.mcd .mcd-nm{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:900;font-size:clamp(10px,15cqw,14px);line-height:1.1;letter-spacing:-.02em}
.mcd.s .mcd-art{bottom:5%}
.mcd .mcd-nms{display:block;white-space:nowrap;overflow:hidden;font-weight:900;font-size:11px;line-height:1.25;color:#fff;text-align:center}.mcd .mcd-nmt{display:inline-block;transform-origin:50% 50%;white-space:nowrap}
.mcd .mcd-slot{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;width:clamp(20px,30cqw,34px);height:clamp(20px,30cqw,34px);font-style:normal;font-weight:900;font-size:clamp(11px,17cqw,19px);color:#fff;background:#2563eb;border:2px solid #fff;border-radius:50%;box-shadow:0 2px 4px #0008}
.mcd .mcd-note{position:absolute;z-index:3;left:4%;right:4%;bottom:3%;font-weight:900;font-size:clamp(10px,11cqw,11px);background:#ffffffe6;color:#1e1a36;border-radius:999px;padding:1px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcd .mcd-lv{position:absolute;right:3%;bottom:23%;line-height:1.3;padding:0 .3em;background:#0f0d24d9;border-radius:6px;font-weight:900;font-size:clamp(10px,11cqw,13px);color:#fde68a}
.mcd .mcd-gd{position:absolute;right:3%;top:3%;font-style:normal;font-weight:900;font-size:clamp(10px,14cqw,15px);line-height:1.35;color:#fff;background:#7c3aed;border:1.5px solid #fde047;border-radius:7px;padding:0 .35em}
.mcd .mcd-fav{position:absolute;left:3%;top:3%;display:flex;flex-direction:column;gap:2px}
.mcd .mcd-fav i{display:flex;align-items:center;justify-content:center;width:clamp(15px,22cqw,26px);height:clamp(15px,22cqw,26px);font-style:normal;font-size:clamp(10px,13cqw,15px);background:#0f0d24d9;border:1.5px solid #fde68a;border-radius:6px}
.mcd .mcd-lk{position:absolute;left:6%;right:6%;top:40%;transform:translateY(-50%);font-weight:900;font-size:clamp(10px,12cqw,12px);background:#0f0d24e6;border-radius:6px;padding:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcd.lk .mcd-art{opacity:.45}
.mcd .mcd-ck{position:absolute;left:3%;bottom:24%;display:flex;align-items:center;justify-content:center;width:clamp(18px,24cqw,28px);height:clamp(18px,24cqw,28px);font-style:normal;font-weight:900;font-size:clamp(11px,15cqw,17px);color:#fff;background:#ec4899;border:2px solid #fff;border-radius:50%}
.mcd.on .mcd-f{border-color:#f472b6;box-shadow:0 0 0 3px #f472b6}
.mcd .mcd-tag{display:block;font-weight:900;font-size:clamp(10px,11cqw,12px);line-height:1.6;border-radius:999px;color:#fff;background:#4f46e5}
.mcd .mcd-tag.friend{background:#e11d48}.mcd .mcd-tag.memo{background:#7c3aed}.mcd .mcd-tag.base{background:#475569}.mcd .mcd-tag.box{background:#2563eb}
.mcd .mcd-num{font-weight:900;font-size:clamp(10px,13cqw,12px);color:#fde68a;line-height:1.1}
.mcd .mcd-num .msx-tp-bn{display:inline-block;white-space:nowrap}
.mcd .mcd-num .msx-tp-more{display:inline-block;white-space:nowrap;color:#cbd5e1;font-weight:800}
.mcd .mcd-num .msx-tp-pw{display:block;white-space:nowrap;color:#e2e8f0}
/* 狭いカード(320px 幅の5列など)では能力の名前を省き、絵と数だけにする(育-234) */
.mcd .mcd-num:has(.msx-tp-bn){container-type:inline-size}
@container (max-width:74px){.mcd .mcd-num .msx-tp-bn .n{display:none}}
/* 効果が3つのときは名前を省いて絵と数だけ(3つとも1〜2行に入れる) */
.mcd .mcd-num .msx-tp-bn.ic .n{display:none}
@container (max-width:100px){.mcd .mcd-num .msx-tp-bn.ic{letter-spacing:-.04em;font-size:11px}}
.mcd-grid{display:grid;gap:8px 6px;align-content:start;padding:6px 2px}
.mcd-grid.s{grid-template-columns:repeat(5,minmax(0,1fr))}
.mcd-grid.m{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 8px}
/* 横に並べ増やすのは横向きのスマホ(高さ 520 未満・.msx.land と同じ条件)だけ。PC は遊ぶ欄が縦の幅なので縦と同じ列(育-240・122・123) */
@media (orientation:landscape) and (max-height:519px){.mcd-grid.s{grid-template-columns:repeat(7,minmax(0,1fr))}.mcd-grid.m{grid-template-columns:repeat(6,minmax(0,1fr))}}
`;
const msxAsAT = () => typeof window !== 'undefined' && window.MONHERO_SUCCESS_ASSIST && window.MONHERO_SUCCESS_ASSIST.VERSION === 3 ? window.MONHERO_SUCCESS_ASSIST : null;
const msxAsScene = (AT, sc) => {
  const f = AT && AT.SCENES ? AT.SCENES.find(x => x.key === sc) : null;
  return f ? f.name : '';
};
function MsxAssistCard({
  a,
  n
}) {
  msxAsdEnsureCss();
  const AT = msxAsAT();
  const [open, setOpen] = useState(false);
  if (!AT || !a) return null;
  const note = typeof AT.capNote === 'function' ? AT.capNote(a.id) : '';
  const full = AT.describe(a.id, n);
  const short = note && full.endsWith(note) ? full.slice(0, full.length - note.length) : full;
  const scene = msxAsScene(AT, a.scene);
  const more = false;
  const dots = Math.min(10, a.max);
  const lit = Math.round(n / Math.max(1, a.max) * dots);
  return React.createElement("div", {
    className: `msx-md-ac${a.type === 'battle' || a.scene === 'cup' ? ' gold' : ''}${open ? ' open' : ''}`,
    "data-msx-assist-card": a.id,
    "data-msx-assist-type": a.type || '',
    role: more ? 'button' : undefined,
    tabIndex: more ? 0 : undefined,
    "aria-expanded": more ? open : undefined,
    onClick: more ? () => setOpen(!open) : undefined,
    onKeyDown: more ? e => {
      if (e.key === 'Enter' || e.key === ' ') setOpen(!open);
    } : undefined
  }, React.createElement("span", {
    className: "ic",
    "aria-hidden": "true"
  }, typeof cardIconNode === 'function' ? cardIconNode(a.icon, 28) : a.icon), React.createElement("div", {
    className: "bd"
  }, React.createElement("div", {
    className: "hd"
  }, React.createElement("b", null, a.name), more ? React.createElement("span", {
    className: "mr",
    "aria-hidden": "true"
  }, open ? '▲' : 'ⓘ') : null), React.createElement("div", {
    className: "tx"
  }, short), React.createElement("div", {
    className: "pips",
    "aria-label": `目盛り ${n}/${a.max}`,
    "data-msx-assist-meter": true,
    "data-msx-assist-lit": lit
  }, React.createElement("small", null, "強さの目盛り"), React.createElement("i", null, n), "/", a.max, React.createElement("small", {
    className: "nx"
  }, n < a.max && typeof AT.valueText === 'function' ? `(次の目盛りで ${AT.valueText(a.id, n + 1)})` : '(最大)')), note ? React.createElement("div", {
    className: "sc",
    "data-msx-assist-cap": true
  }, "上限: ", (() => {
    const t = note.replace(/^[(（]|[)）]$/g, '');
    const i = t.lastIndexOf('編成の合計');
    return i >= 0 ? React.createElement(React.Fragment, null, t.slice(0, i), React.createElement("span", {
      style: {
        whiteSpace: 'nowrap'
      }
    }, t.slice(i))) : t;
  })()) : null, scene ? React.createElement("div", {
    className: "sc"
  }, "効く場面: ", scene) : null, open ? React.createElement("div", {
    className: "sc"
  }, "目盛り … 効果の強さ。育て終えたときのアシストポイントで上げる") : null));
}
function MsxAssistDetail({
  rec = null,
  mem,
  name,
  sub,
  kind = 'box',
  dropped = 0,
  droppedNames = [],
  onMore = null,
  onClose
}) {
  msxAsdEnsureCss();
  const AT = msxAsAT();
  const assists = mem && Array.isArray(mem.assists) && mem.assists.length ? mem.assists : rec && Array.isArray(rec.assists) ? rec.assists : [];
  const got = AT ? assists.filter(x => x && AT.BY_ID[x.id]).map(x => ({
    a: AT.BY_ID[x.id],
    n: AT.fromSaved(x)
  })).filter(x => x.n > 0) : [];
  const [tab, setTab] = useState(got.length && kind !== 'base' || dropped > 0 ? 'assist' : 'stat');
  const [kvTip, setKvTip] = useState(null);
  if (!mem) return null;
  const cm = typeof msxTpCardM === 'function' ? msxTpCardM(rec, mem, mem.species) : {
    species: mem.species
  };
  const pow = rec && Number.isFinite(rec.score) ? rec.score : mem.power;
  const role = kind === 'friend' ? 'フレンド' : kind === 'memo' ? 'メモリアルモンスター' : kind === 'base' ? 'ベースモン' : kind === 'team' ? '編成' : 'マスモン';
  const top = Array.isArray(mem.top) ? mem.top.slice(0, 3) : [];
  return React.createElement("div", {
    className: "msx-ov msx-fade msx-asd-ov",
    "data-msx-assist-detail": true,
    role: "dialog",
    "aria-modal": "true",
    onClick: onClose
  }, React.createElement("div", {
    className: "msx-sheet msx-asd",
    onClick: e => e.stopPropagation()
  }, React.createElement("h3", null, "アシスト詳細"), React.createElement("div", {
    className: "msx-asd-top"
  }, React.createElement("div", {
    className: "art nostrip"
  }, React.createElement(MonsucMonCard, {
    m: cm,
    size: "l"
  })), React.createElement("div", {
    className: "inf"
  }, React.createElement("b", {
    className: "nm"
  }, name), React.createElement("small", {
    className: "sub"
  }, sub && String(sub).includes(role) ? sub : [role, sub].filter(Boolean).join('・')), React.createElement("div", {
    className: "kv",
    "data-msx-asd-support": true
  }, [['bond', '初めの親密度', mem.bond0, '育成を始めたときの親密度。'], ['tag', '友情タッグ', `+${Math.round(Number(mem.tag) || 0)}%`, '親密度80から、いっしょのトレーニングの伸びが上がる。'], ['fav', '得意率', `+${Math.round((Number(mem.fav) || 0) * 100)}%${top[0] ? `(${MSX_STAT_ICON[top[0]] || ''}${MSX_STAT_NAME[top[0]] || ''})` : ''}`, '来たとき、1番得意な能力のトレーニングに行く確率。'], kind === 'base' ? null : ['pow', '総合力', msxFmt(pow || 0), '6つの能力から出す強さ。']].filter(Boolean).map(([k, t, v]) => React.createElement("button", {
    type: "button",
    key: k,
    className: kvTip === k ? 'on' : '',
    "aria-expanded": kvTip === k,
    onClick: () => setKvTip(kvTip === k ? null : k),
    "data-msx-asd-kv": k
  }, React.createElement("i", null, t), React.createElement("b", null, v)))), kvTip ? React.createElement("small", {
    className: "asd-kvn",
    "data-msx-asd-kv-tip": true
  }, {
    bond: '初めの親密度 … 育成を始めたときの親密度。',
    tag: '友情タッグ … 親密度80から、いっしょのトレーニングの伸びが上がる。',
    fav: '得意率 … 来たとき、1番得意な能力のトレーニングに行く確率。友情タッグと同じ強さの段で15〜35%(得意率アップで45%まで)。来ないこともあります。',
    pow: '総合力 … 6つの能力から出す強さ。'
  }[kvTip]) : React.createElement("small", {
    className: "asd-kvn"
  }, "数字を押すと説明"), top.length ? React.createElement("div", {
    className: "asd-up",
    "data-msx-asd-up": true
  }, React.createElement("i", null, "伸びが上がる"), top.map(k => React.createElement("span", {
    key: k
  }, MSX_STAT_ICON[k], MSX_STAT_NAME[k], " ", React.createElement("b", null, "+", Math.round(mem.bonus && mem.bonus[k] || 0), "%")))) : null)), React.createElement("div", {
    className: "msx-asd-tabs",
    role: "tablist"
  }, (kind === 'base' ? [] : [['assist', 'アシスト効果'], ['stat', '能力']]).map(([k, t]) => React.createElement("button", {
    type: "button",
    key: k,
    role: "tab",
    "aria-selected": tab === k,
    className: tab === k ? 'on' : '',
    onClick: () => setTab(k),
    "data-msx-asd-tab": k
  }, t)), onMore ? React.createElement("button", {
    type: "button",
    className: "more",
    onClick: onMore,
    "data-msx-asd-more": true
  }, "技・素質") : null), React.createElement("div", {
    className: "msx-dt-body msx-asd-body"
  }, tab === 'assist' ? got.length ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msx-asd-cnt",
    "data-msx-assist-count": true
  }, "持っているアシスト効果 ", got.length, "つ(最大", AT ? AT.MAX_KINDS : 8, "種類)"), got.map(({
    a,
    n
  }) => React.createElement(MsxAssistCard, {
    key: a.id,
    a: a,
    n: n
  }))) : React.createElement("div", {
    className: "msx-note",
    "data-msx-assist-none": true,
    style: {
      padding: 8
    }
  }, kind === 'base' ? 'ベースモンはアシスト効果を持ちません。伸びが上がる能力だけ効きます' : dropped > 0 ? `このモンスターのアシスト効果(${droppedNames.length ? droppedNames.join('・') : `${dropped}つ`})は、能力から取れる強さを超えているため、編成に入れても効きません。伸びが上がる能力だけ効きます` : 'アシスト効果はまだありません') : React.createElement("div", {
    className: "msx-asd-st",
    "data-msx-asd-stats": true
  }, MSX_STATS.map(k => React.createElement("span", {
    key: k
  }, React.createElement("i", null, MSX_STAT_ICON[k], MSX_STAT_NAME[k]), React.createElement("b", null, Math.round(mem.stats && mem.stats[k] || 0)))))), React.createElement("button", {
    type: "button",
    className: "msx-dt-close",
    "data-msx-asd-close": true,
    onClick: onClose
  }, "閉じる")));
}
const MSX_ASD_CSS = `
.msx .msx-asd-ov{z-index:60}
.msx .msx-asd{display:flex;flex-direction:column;max-height:calc(100% - 24px)}
.msx .msx-asd h3{text-align:center}
.msx .msx-asd-top{display:flex;gap:10px;align-items:flex-start;margin-top:4px}
.msx .msx-asd-top .art{flex:0 0 38%;max-width:170px}.msx .msx-asd-top .art.nostrip .mcd-strip,.msx .msx-asd-top .art.nostrip .mcd-lv,.msx .msx-asd-top .art.nostrip .mcd-fav{display:none}
.msx .msx-asd-top .inf{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.msx .msx-asd-top .nm{font-size:16px;font-weight:900;line-height:1.2;overflow-wrap:anywhere}
.msx .msx-asd-top .sub{font-size:11px;color:#cbd5e1;font-weight:800}
.msx .msx-asd-top .kv{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.msx .msx-asd-top .kv button{display:flex;flex-direction:column;align-items:center;background:#0f172a;border:1px solid #4a4380;border-radius:9px;padding:3px 2px;color:#fff;font:inherit;min-height:40px}.msx .msx-asd-top .kv button.on{border-color:#f472b6}
.msx .msx-asd-top .kv i{font-style:normal;font-size:11px;color:#cbd5e1;font-weight:800;white-space:nowrap}
.msx .msx-asd-top .kv b{font-size:15px;color:#fde68a;font-weight:900;line-height:1.2}
.msx .msx-asd-top .asd-up{display:flex;flex-wrap:wrap;gap:3px 8px;font-size:12px;font-weight:800;align-items:center}
.msx .msx-asd-top .asd-up i{font-style:normal;color:#f9a8d4;width:100%}.msx .msx-asd-top .asd-up b{color:#86efac}
.msx .msx-asd-tabs{display:flex;gap:6px;margin:8px 0 4px}
.msx .msx-asd-tabs button{position:relative;flex:1 1 0;height:36px;margin:4px 0;display:flex;align-items:center;justify-content:center;padding:0;border-radius:10px;background:#1e293b;border:1px solid #4a4380;color:#cbd5e1;font:inherit;font-size:12.5px;font-weight:900}
.msx .msx-asd-tabs button::after{content:'';position:absolute;left:0;right:0;top:-4px;bottom:-4px}
/* 選んだ札は決めるボタン(橙)と見分けるよう、控えめな下線にする(窓-48) */
.msx .msx-asd-tabs button.on{background:#2b2350;color:#fde047;border-color:#4a4380;box-shadow:inset 0 -3px 0 #fde047}
.msx .msx-asd-tabs button.more{color:#f9a8d4}
.msx .msx-asd-body{flex:1 1 auto;min-height:0;overflow-y:auto}
.msx .msx-asd-cnt{font-size:11px;font-weight:800;color:#cbd5e1;margin:2px 0}
.msx .msx-asd-st{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:4px}
.msx .msx-asd-st span{display:flex;flex-direction:column;align-items:center;background:#1e1a36;border:1px solid #3b3566;border-radius:10px;padding:5px 2px}
.msx .msx-asd-st i{font-style:normal;font-size:11px;font-weight:800;color:#cbd5e1}.msx .msx-asd-st b{font-size:17px;font-weight:900}
.msx-md-ac[role=button]{cursor:pointer}
.msx-md-ac .pips{display:inline-flex;align-items:center;gap:2px}
.msx-md-ac .hd{flex-direction:column;align-items:flex-start;gap:3px} /* 名前を1行に使い、目盛りは下の行へ(長い名前が途中で折れない) */
.msx .msx-asd .msx-dt-close{flex:none;display:flex;align-items:center;justify-content:center}
.msx-md-ac .pips small{font-size:10px;color:#cbd5e1;margin-right:2px}
.msx-md-ac .pips s{display:inline-block;width:6px;height:6px;border-radius:50%;background:#334155;border:1px solid #64748b;text-decoration:none}
.msx-md-ac .pips s.on{background:#22d3ee;border-color:#a5f3fc}
.msx-md-ac .pips i{margin-left:3px}
.msx .msx-md-ac{position:relative}
.msx .msx-md-ac>.bd>.hd>.mr{position:absolute;right:7px;top:7px;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;margin:0;border-radius:50%;background:#0f172a;border:1px solid #4a4380;color:#f9a8d4;font-size:12px;font-weight:900}
.msx .msx-md-ac>.bd>.hd>b{padding-right:26px}
.msx .msx-asd-top .asd-kvn{font-size:10.5px;color:#cbd5e1;line-height:1.4;word-break:keep-all;overflow-wrap:anywhere}
.msx-md-ac .pips .nx{font-size:10px;color:#94a3b8;font-weight:800;margin-left:4px}
`;
let msxAsdCssDone = false;
const msxAsdEnsureCss = () => {
  if (msxAsdCssDone || typeof document === 'undefined') return;
  msxAsdCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-asd-css', '1');
  el.textContent = MSX_ASD_CSS;
  document.head.appendChild(el);
};
const MSX_ARC_CSS = `
/* 特別演出の待ち(2026-11-20 点検 arc-S5): 押せない間はボタンの形をやめ、理由の字と細い棒だけを出す。棒が満ちたら「次へ」のボタンに替わる */
.msx .v-ft .arc-wait{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:48px;color:#e2e8f0;font-size:14px;font-weight:900}
.msx .v-ft .arc-wait>i{display:block;width:60%;height:4px;border-radius:2px;background:linear-gradient(90deg,#f97316 0 0) no-repeat #33415599;background-size:0 100%;animation:arcWaitFill 5.5s linear forwards}
.msx .v-ft .arc-wait>span{flex:none;background:none;border-radius:0;padding:0;font-size:14px;color:#e2e8f0}
@keyframes arcWaitFill{to{background-size:100% 100%}}
@media (prefers-reduced-motion: reduce){.msx .v-ft .arc-wait>i{animation:none;background-size:50% 100%}}
.msx .r3 .arc-foe{position:absolute;right:8px;top:40px;width:44%;background:#1e1a36ee;border:2px solid #f472b6;border-radius:14px;padding:6px 8px;text-align:center;box-shadow:0 0 16px #f472b666}
.msx .r3 .arc-foe img{height:64px;width:64px;object-fit:contain;display:block;margin:0 auto}
/* 相手の名前は「…」で切らず2行まで出す。組み合わせの理由は見出しと分けて1行に収める(2026-11-20 点検 arc-P2) */
.msx .r3 .arc-foe b{display:block;font-size:13px;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere}
.msx .r3 .arc-foe small{display:block;font-size:10px;color:#fbcfe8;font-weight:800}
.msx .r3 .arc-foe .why{margin-top:3px;font-size:10.5px;color:#fde047;font-weight:900;white-space:nowrap;line-height:1.3}
.msx .r3 .arc-foe .why small{display:block;font-size:10px;color:#e2e8f0;font-weight:800}
/* 会話の高さを絵と分離。横は本文だけを送る。 */
.msx .arc-book{display:flex;flex-direction:column;flex:1 1 0;min-height:0;padding:4px 10px 8px;gap:6px}
.msx .arc-nav{display:grid;grid-template-columns:76px 1fr 76px;gap:6px;align-items:center;text-align:center;color:#ffe29c;font-size:16px}
.msx .arc-nav b{grid-column:2}
.msx .arc-nav button{min-height:44px;background:#2b3348;color:#fff;font-size:13px;font-weight:900;border-radius:12px;border:1px solid #656389;box-shadow:0 2px 0 #0b0920}
.msx .arc-nav button:disabled{visibility:hidden}
.msx .arc-stage{display:flex;flex-direction:column;flex:1 1 0;min-height:0;gap:6px}
.msx .arc-picture{position:relative;flex:1 1 0;min-height:0;overflow:hidden;border-radius:14px;display:flex;flex-direction:column;background:#1e1a36}
.msx .arc-bg{position:absolute;inset:0;height:100%;width:100%;object-fit:cover}
.msx .arc-picture h2{position:relative;flex:none;color:#ffedb8;background:#191432d9;text-align:center;font-size:20px;line-height:1.4;font-weight:900;padding:8px;margin:0}
.msx .arc-picture h2 small{font-size:13px;margin-left:8px;white-space:nowrap}
.msx .arc-pair{flex:1 1 0;min-height:0;position:relative}
.msx .arc-child,.msx .arc-helper{position:absolute;object-fit:contain;filter:drop-shadow(0 4px 4px #10092366)}
.msx .arc-helper{height:94%;width:62%;right:1%;bottom:3%;object-position:center}
.msx .arc-child{z-index:1;left:1%;bottom:21%;height:54%;width:46%}
.msx [data-msx-arc-end="bad"] .arc-child,.msx [data-msx-arc-party] .arc-child{bottom:7%;object-position:center bottom}
.msx .arc-text{display:flex;flex-direction:column;gap:6px;flex:none;max-height:52%}
.msx .arc-dialog{min-height:0;height:146px;overflow-y:auto;overflow-wrap:anywhere;overscroll-behavior:contain;text-align:left;color:#211c41;background:#fffaed;border:2px solid #fb923c;border-radius:14px;padding:8px 12px;font-weight:700;font-size:16px;line-height:1.5}
.msx .arc-dialog b{display:flex;justify-content:space-between;align-items:center;font-weight:900;color:#912d0b;margin-bottom:4px}
.msx .arc-dialog small{font-size:11px;white-space:nowrap}
.msx .arc-text button{text-align:center;flex:none;min-height:50px;border:1px solid #ffe4af;background:linear-gradient(#ffbc64,#ff9d3c);color:#301500;font-size:16px;font-weight:900;box-shadow:0 3px 0 #9a3412;border-radius:12px}
.msx .arc-book button:active{transform:translateY(2px);box-shadow:none}
.msx.s320 .arc-dialog{height:130px;font-size:13px}
.msx.land .arc-stage{flex-direction:row}
.msx.land .arc-text{flex:1 1 0;max-height:none;min-width:0}
.msx.land .arc-dialog{flex:1 1 0;height:auto}
@media(prefers-reduced-motion:no-preference){.msx .arc-pair{animation:arcIn .32s ease-out both}}
@keyframes arcIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.msx .r3 .arc-petal{position:absolute;top:-12%;font-size:20px;animation:arcFall linear infinite;pointer-events:none}
@keyframes arcFall{0%{transform:translateY(0) rotate(0)}100%{transform:translateY(130vh) rotate(540deg)}}
.msx .r3 .arc-photo{position:absolute;left:50%;top:6%;width:72%;transform:translateX(-50%) rotate(-3deg);background:#fff;padding:8px 8px 26px;border-radius:4px;box-shadow:0 10px 30px #000a;animation:arcPhoto 1.2s ease-out both}
.msx .r3 .arc-photo .pic{position:relative;height:170px;overflow:hidden;background:linear-gradient(#fde68a,#f9a8d4)}
.msx .r3 .arc-photo .pic img{position:absolute;bottom:0;object-fit:contain}
.msx .r3 .arc-photo .cap{position:absolute;left:0;right:0;bottom:5px;text-align:center;color:#be185d;font-size:12px;font-weight:900}
@keyframes arcPhoto{0%{opacity:0;transform:translateX(-50%) scale(1.4) rotate(6deg)}60%{opacity:1}100%{opacity:1;transform:translateX(-50%) scale(1) rotate(-3deg)}}
.msx .r3 .arc-flash{position:absolute;inset:0;background:#fff;animation:arcFlash .9s ease-out both;pointer-events:none}
@keyframes arcFlash{0%{opacity:.95}100%{opacity:0}}
.msx .arc-out{display:none}
.msx.land .v-body>.v-talk.arc-out{display:block;position:relative;left:auto;right:auto;bottom:auto;margin-top:16px;grid-column:2}
.msx.land .v-scene .v-talk.arc-in{display:none}
`;
const MSX_ARC_END = Object.freeze({
  bad: {
    name: 'くやしさも、いっしょに',
    sub: 'ヒーローズファイナル出場',
    bg: 'images/story-bg/monhero_plaza_evening.jpg'
  },
  good: {
    name: 'グッドエンディング',
    sub: 'ヒーローズファイナル優勝',
    bg: 'images/success/scenes/venue-summit.png'
  },
  super: {
    name: '超グッドエンディング',
    sub: '最高のチーム',
    bg: 'images/success/scenes/venue-summit.png'
  }
});
const MSX_ARC_PARTY = Object.freeze({
  bad: ['おつかれさま会'],
  good: ['祝勝会', '町のパレード', '助手からの手紙'],
  super: ['町じゅうのお祝い', 'ヒーローの取材', '3人の打ち上げ']
});
const MSX_ARC_PICK_WHY = Object.freeze({
  pop: '人気が1番の相手',
  rival: 'この育成のライバル',
  strong: '1番強い常連',
  champ: '王者',
  reg: '常連'
});
const msxArcLines = (scene, ctx, bondLv, extra) => {
  const se = msxSuc && msxSuc.script;
  try {
    const e = se && typeof se.event === 'function' ? se.event(scene, {
      ...ctx,
      bond: bondLv,
      ...(extra || {})
    }) : null;
    return e && Array.isArray(e.lines) ? e.lines.concat(Array.isArray(e.after) ? e.after : []) : [];
  } catch (e) {
    return [];
  }
};
const msxArcHas = (SUC, aid) => Boolean(SUC && SUC.ARC && SUC.ARC[aid]);
const msxArcFullBody = (aid, ex) => {
  const w = msxWho(aid);
  const f = w && typeof assistantFullBodyImage === 'function' ? typeof msxWearPick === 'function' ? msxWearPick(aid, ex, e => assistantFullBodyImage(w, e)) : assistantFullBodyImage(w, ex) : null;
  return f || msxBody(aid, ex);
};
const msxArcEndingScene = s => s && s.ending && !s.ending.seen ? s.ending.kind === 'bad' ? 'endingBad' : 'ending' : null;
const msxArcAfterOf = (SUC, s, b, won, foe) => b && b.kind === 'summit' && msxArcHas(SUC, s.aid) ? {
  round: b.round,
  won: !!won,
  foe: foe ? foe.name || msxMonName(foe.species) : '',
  species: foe ? foe.species : null,
  turn: s.turn,
  ...(foe && foe.pick ? {
    pick: foe.pick
  } : {})
} : null;
const msxArcScene = (SUC, aid, round, pick, part, ctx, bondLv, extra) => {
  const base = `scn.${aid}.summit.r${round + 1}`;
  const arc = SUC && SUC.ARC && SUC.ARC[aid];
  const wasRival = !!(arc && Array.isArray(arc.summit) && arc.summit[round] === 'rival');
  if (wasRival && pick === 'strong') {
    const l = msxArcLines(`${base}x.${part}`, ctx, bondLv, extra);
    if (l.length) return l;
  }
  return msxArcLines(`${base}.${part}`, ctx, bondLv, extra);
};
function MsxArcTalk({
  run,
  v,
  ev,
  onPause,
  aid,
  lines,
  fallback,
  head,
  bg,
  ex = 'happy',
  dark = false,
  top = null,
  onDone,
  doneText = '次へ ▶',
  mon = true
}) {
  const [page, setPage] = useState(0);
  const all = lines && lines.length ? lines : [{
    who: aid,
    t: fallback || '……'
  }];
  const per = 3;
  const pages = Math.max(1, Math.ceil(all.length / per));
  const shown = all.slice(page * per, page * per + per);
  const lastFace = (shown.slice().reverse().find(l => l.who === aid) || {}).e || ex;
  const who = l => l.who === 'narr' ? null : l.who === 'mon' ? run.nick : msxAidName(l.who);
  const next = () => page + 1 < pages ? setPage(page + 1) : onDone();
  const s = run.s;
  return React.createElement(MsxR3Frame, {
    run: run,
    back: "",
    onBack: onPause,
    right: "",
    body: React.createElement(React.Fragment, null, React.createElement("style", null, MSX_ARC_CSS), React.createElement("div", {
      className: `v-scene ${dark ? 'dk' : ''}`,
      style: {
        flex: '1 1 0',
        minHeight: 300
      },
      "data-msx-arc-talk": true
    }, React.createElement("img", {
      className: "bg",
      src: bg || msxSceneBg(s.turn).bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), mon ? React.createElement(React.Fragment, null, React.createElement("div", {
      className: "gr",
      style: {
        left: '30%',
        bottom: 'calc(34% - 5px)'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        left: '30%',
        bottom: '34%',
        height: '24%'
      },
      live: true
    })) : null, React.createElement("img", {
      src: msxBody(aid, lastFace),
      alt: "",
      style: {
        position: 'absolute',
        right: '-4%',
        bottom: 0,
        height: '70%',
        width: '46%',
        objectFit: 'contain',
        objectPosition: 'right bottom'
      }
    }), top, head ? React.createElement(MsxEvHead, {
      kind: "story",
      title: head
    }) : null, React.createElement("div", {
      className: "v-talk arc-in"
    }, shown.map((l, i) => React.createElement("div", {
      key: `${page}-${i}`
    }, who(l) ? React.createElement("span", {
      className: "who"
    }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)))), React.createElement("div", {
      className: "v-talk arc-out"
    }, shown.map((l, i) => React.createElement("div", {
      key: `o-${page}-${i}`
    }, who(l) ? React.createElement("span", {
      className: "who"
    }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)))),
    foot: React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      onClick: next,
      "data-msx-arc-next": true
    }, page + 1 < pages ? '次へ ▶' : doneText))
  });
}
function MsxArcPick({
  run,
  v,
  ev,
  onPause,
  ctx,
  bondLv,
  opp,
  round,
  onDone
}) {
  const s = run.s;
  const foe = opp ? opp.name || msxMonName(opp.species) : '';
  const lines = msxArcScene(msxSuc.SUC, s.aid, round, opp && opp.pick, 'pick', ctx, bondLv, {
    rival: foe,
    owner: opp && opp.breeder ? opp.breeder : ''
  });
  const SUM = msxSuc.SUC.SUMMIT || [];
  const top = opp ? React.createElement("div", {
    className: "arc-foe",
    "data-msx-arc-foe": true
  }, React.createElement(MsxMonFace, {
    species: opp.species,
    colors: opp.colors,
    style: {
      height: 64,
      width: 64,
      margin: '0 auto'
    }
  }), React.createElement("b", null, foe), React.createElement("small", null, opp.breeder ? `育て手 ${msxBreederLabel(opp.breeder, opp.rivalKind)}` : msxMonName(opp.species)), React.createElement("div", {
    className: "why"
  }, React.createElement("small", null, "対戦するのは"), MSX_ARC_PICK_WHY[opp.pick] || '相手')) : null;
  return React.createElement(MsxArcTalk, {
    run: run,
    v: v,
    ev: ev,
    onPause: onPause,
    aid: s.aid,
    lines: lines,
    head: `${(SUM[round] || {}).name || 'ヒーローズファイナル'}の組み合わせ`,
    bg: "images/success/scenes/venue-summit.png",
    top: top,
    fallback: `${foe}と戦うよ。いってらっしゃい！`,
    doneText: "⚔ 試合へ",
    onDone: onDone
  });
}
function MsxArcBook({
  run,
  lines,
  fallback,
  title,
  bg,
  memory,
  end,
  party,
  bonus,
  doneText = '次へ ▶',
  onDone
}) {
  const aid = run.s.aid;
  const [page, setPage] = useState(0);
  const [art, setArt] = useState(false);
  const all = lines.length ? lines : [{
    who: aid,
    t: fallback
  }];
  const pages = memory ? [memory, ...all] : all;
  const i = Math.min(page, pages.length - 1);
  const line = pages[i];
  const past = memory && i === 0;
  const speech = line.who === 'narr' ? null : line.who === 'mon' ? run.nick : msxAidName(line.who);
  const ex = line.e || (pages.slice(0, i).reverse().find(l => l !== memory && l.who === aid && l.e) || {}).e || (end === 'bad' ? 'troubled' : 'happy');
  const last = i === pages.length - 1;
  return React.createElement("section", {
    className: `arc-book${art ? ' art' : ''}`,
    "data-msx-arc-talk": true,
    "data-msx-arc-end": end,
    "data-msx-arc-party": party
  }, React.createElement("style", null, MSX_ARC_CSS), React.createElement("div", {
    className: "arc-nav"
  }, art ? null : React.createElement("button", {
    type: "button",
    "data-mh-back": i === 0 ? 'off' : '',
    "data-msx-arc-prev": true,
    disabled: i === 0,
    onClick: () => setPage(i - 1)
  }, "前へ"), React.createElement("b", null, msxAidName(aid), "編"), React.createElement("button", {
    type: "button",
    "data-msx-arc-art": true,
    "aria-pressed": art,
    onClick: () => setArt(!art)
  }, art ? '文を戻す' : '絵だけ')), React.createElement("div", {
    className: "arc-stage"
  }, React.createElement("div", {
    className: "arc-picture"
  }, React.createElement("img", {
    className: "arc-bg",
    src: past ? memory.bg : bg,
    alt: ""
  }), !art && React.createElement("h2", null, past ? 'あの日の約束' : title, party && React.createElement("small", null, "全能力 +", bonus)), React.createElement("div", {
    className: "arc-pair"
  }, React.createElement(MsxMonArt, {
    run: run,
    className: "arc-child",
    noPeak: true
  }), React.createElement("img", {
    className: "arc-helper",
    src: msxArcFullBody(aid, ex),
    alt: msxAidName(aid)
  }))), !art && React.createElement("div", {
    className: "arc-text"
  }, React.createElement("div", {
    className: "arc-dialog",
    key: i,
    "aria-live": "polite",
    "aria-atomic": "true"
  }, React.createElement("b", null, speech || (end === 'bad' ? '帰り道' : end ? '表彰台' : title), React.createElement("small", null, i + 1, " / ", pages.length)), React.createElement("div", {
    "data-msx-arc-line": true
  }, line.t)), React.createElement("button", {
    type: "button",
    "data-msx-arc-next": true,
    onClick: () => last ? onDone() : setPage(i + 1)
  }, last ? doneText : '次へ ▶'))));
}
const msxArcMemory = (s, ctx, bondLv) => {
  if (!s.astory || !(s.astory.ep >= 1)) return null;
  const opening = msxArcLines(`scn.${s.aid}.ep1`, ctx, bondLv).filter(l => l.who === s.aid);
  const start = {
    mua: [opening[0], 'images/story-bg/bq0_town_morning.jpg'],
    atsu: [opening[1], 'images/success/arena/arena-hero.png'],
    kiki: [opening[1], 'images/story-bg/bq_great_rock.jpg']
  }[s.aid];
  if (!start || !start[0]) return null;
  const bg = typeof msxStoryPlace === 'function' ? msxStoryPlace(s.aid, 1, 0, 3)[1] : start[1];
  return {
    ...start[0],
    bg
  };
};
function MsxArcAfter({
  run,
  v,
  ev,
  onPause,
  ctx,
  bondLv,
  after,
  onDone
}) {
  const s = run.s;
  const lines = msxArcScene(msxSuc.SUC, s.aid, after.round, after.pick, after.won ? 'win' : 'lose', ctx, bondLv, {
    rival: after.foe
  });
  useSuccessSceneAfterOnce(msxArcEndingScene(s), {
    season: msxCalendar(s.turn).season
  });
  return React.createElement(MsxArcBook, {
    run: run,
    lines: lines,
    title: after.won ? '試合のあとで' : 'くやしい夜',
    bg: after.won ? 'images/success/scenes/venue-summit.png' : 'images/story-bg/monhero_plaza_evening.jpg',
    fallback: after.won ? '勝ったね！' : 'おつかれさま…',
    onDone: onDone
  });
}
function MsxArcSpecial({
  run,
  v,
  ev,
  onPause,
  ctx,
  bondLv,
  onDone
}) {
  const s = run.s;
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 5500);
    return () => clearTimeout(t);
  }, []);
  const lines = msxArcLines(`scn.${s.aid}.fx.super`, ctx, bondLv);
  const [page, setPage] = useState(0);
  const per = 2;
  const pages = Math.max(1, Math.ceil(lines.length / per));
  const shown = lines.slice(page * per, page * per + per);
  const petals = useMemo(() => Array.from({
    length: 16
  }, (_, i) => ({
    left: `${i * 37 % 100}%`,
    dur: `${4 + i % 5}s`,
    delay: `${i % 7 * 0.45}s`,
    ch: i % 3 === 0 ? '🌸' : i % 3 === 1 ? '💖' : '✨'
  })), []);
  const title = msxSuc.SUC.ARC && msxSuc.SUC.ARC[s.aid] && msxSuc.SUC.ARC[s.aid].title || '最高のチーム';
  const who = l => l.who === 'narr' ? null : msxAidName(l.who);
  const next = () => page + 1 < pages ? setPage(page + 1) : onDone();
  return React.createElement(MsxR3Frame, {
    run: run,
    back: "",
    onBack: onPause,
    right: "",
    body: React.createElement(React.Fragment, null, React.createElement("style", null, MSX_ARC_CSS), React.createElement("div", {
      className: "v-scene",
      style: {
        flex: '1 1 0',
        minHeight: 420
      },
      "data-msx-arc-special": true
    }, React.createElement("img", {
      className: "bg",
      src: "images/story-bg/monhero_plaza_evening.jpg",
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "v-burst"
    }), petals.map((p, i) => React.createElement("span", {
      key: i,
      className: "arc-petal",
      style: {
        left: p.left,
        animationDuration: p.dur,
        animationDelay: p.delay
      }
    }, p.ch)), React.createElement("div", {
      className: "arc-photo"
    }, React.createElement("div", {
      className: "pic"
    }, React.createElement("img", {
      src: msxArcFullBody(s.aid, 'excited'),
      alt: "",
      style: {
        right: '2%',
        height: '100%',
        width: '52%'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        left: '32%',
        bottom: '4%',
        height: '58%'
      }
    })), React.createElement("div", {
      className: "cap"
    }, "💖 ", title, " 💖")), React.createElement("div", {
      className: "arc-flash"
    }), React.createElement("div", {
      className: "v-talk arc-in"
    }, shown.map((l, i) => React.createElement("div", {
      key: `${page}-${i}`
    }, who(l) ? React.createElement("span", {
      className: "who"
    }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)))), React.createElement("div", {
      className: "v-talk arc-out"
    }, shown.map((l, i) => React.createElement("div", {
      key: `o-${page}-${i}`
    }, who(l) ? React.createElement("span", {
      className: "who"
    }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)))),
    foot: React.createElement("div", {
      className: "v-ft"
    }, ready || page > 0 ? React.createElement("button", {
      type: "button",
      className: "go",
      onClick: next,
      "data-msx-arc-next": true
    }, page + 1 < pages ? '次へ ▶' : '引退へ ▶') : React.createElement("div", {
      className: "arc-wait",
      role: "status",
      "data-msx-arc-wait": true
    }, React.createElement("span", null, "📸 記念写真を撮っているよ… 少し待ってね"), React.createElement("i", {
      "aria-hidden": "true"
    })))
  });
}
function MsxArcEnding({
  run,
  setRun,
  v,
  ev,
  onPause,
  ctx,
  bondLv
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const end = s.ending;
  const kind = end.kind;
  const [step, setStep] = useState(0);
  useSuccessSceneAfterOnce(msxArcEndingScene(s), {
    season: msxCalendar(s.turn).season
  });
  const parties = Array.isArray(end.parties) ? end.parties : [];
  const finish = () => {
    const r = typeof SUC.endingSeen === 'function' ? SUC.endingSeen(s) : {
      state: {
        ...s,
        ending: {
          ...end,
          seen: true
        }
      }
    };
    setRun({
      ...run,
      s: r.state,
      arcAfter: undefined
    });
  };
  const goNext = () => {
    if (step < parties.length) setStep(step + 1);else if (kind === 'super' && step === parties.length) setStep(step + 1);else finish();
  };
  const E = MSX_ARC_END[kind] || MSX_ARC_END.good;
  if (step === 0) {
    const lines = msxArcLines(`scn.${s.aid}.end.${kind}`, ctx, bondLv);
    const memory = kind === 'super' ? null : msxArcMemory(s, ctx, bondLv);
    return React.createElement(MsxArcBook, {
      run: run,
      lines: lines,
      bg: E.bg,
      end: kind,
      title: E.name,
      memory: memory,
      fallback: "ここまで、ほんとにおつかれさま！",
      doneText: parties.length ? kind === 'bad' ? 'おつかれさま会へ ▶' : 'お祝いへ ▶' : '引退へ ▶',
      onDone: goNext
    });
  }
  if (step <= parties.length) {
    const i = step - 1;
    const n = parties[i];
    const lines = msxArcLines(`scn.${s.aid}.party.${kind}${i + 1}`, ctx, bondLv);
    const title = (MSX_ARC_PARTY[kind] || [])[i] || 'お祝い';
    return React.createElement(MsxArcBook, {
      key: step,
      run: run,
      lines: lines,
      title: title,
      bonus: n,
      party: `${kind}${i + 1}`,
      bg: "images/story-bg/monhero_plaza_evening.jpg",
      fallback: kind === 'bad' ? 'おつかれさま！' : 'おめでとう！',
      doneText: step < parties.length ? '次のお祝い ▶' : kind === 'super' ? '記念写真へ ▶' : '引退へ ▶',
      onDone: goNext
    });
  }
  return React.createElement(MsxArcSpecial, {
    run: run,
    v: v,
    ev: ev,
    onPause: onPause,
    ctx: ctx,
    bondLv: bondLv,
    onDone: finish
  });
}
const MONSUC_LEND_REASON_TEXT = Object.freeze({
  off: 'フレンドからのレンタルは準備中です',
  network: 'つながりませんでした。少し待ってからもう1度ためしてね',
  server: 'サーバーが混んでいるみたい。少し待ってからもう1度ためしてね',
  no_id: 'この端末ではまだ使えません',
  locked: 'この貸し出しは別の端末で作られています',
  mon: 'このマスモンは貸し出せません',
  not_friend: 'フレンドのマスモンだけを借りられます',
  no_lend: 'そのマスモンはもう貸し出されていません',
  streak: '同じフレンドのマスモンは、続けて2回までです。ほかのフレンドのマスモンも借りてみよう',
  self: '自分のマスモンは借りられません',
  lender: 'そのマスモンは借りられません'
});
const monsucLendReasonText = reason => MONSUC_LEND_REASON_TEXT[reason] || MONSUC_LEND_REASON_TEXT.server;
const monsucLendOn = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monheroSuccess === true;
const MONSUC_LEND_STAT_KEYS = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const monsucLendPost = async body => {
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), 12000) : null;
  try {
    const r = await fetch(MASMON_PVP_URL, {
      method: 'POST',
      headers: typeof SB_HEADERS !== 'undefined' ? SB_HEADERS : {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
      signal: ac ? ac.signal : undefined
    });
    let j = null;
    try {
      j = await r.json();
    } catch (_) {
      j = null;
    }
    if (j && j.ok) return j;
    const e = j && typeof j.error === 'string' ? j.error : r.status >= 500 ? 'server' : 'network';
    return {
      ok: false,
      reason: MONSUC_LEND_REASON_TEXT[e] ? e : 'server'
    };
  } catch (_) {
    return {
      ok: false,
      reason: 'network'
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const monsucLendPayloadOf = child => {
  const c = child && typeof child === 'object' ? child : null;
  if (!c || typeof c.species !== 'string') return null;
  const st = c.st && typeof c.st === 'object' ? c.st : c.stats && typeof c.stats === 'object' ? c.stats : null;
  if (!st) return null;
  const stats = {};
  for (const k of MONSUC_LEND_STAT_KEYS) {
    const v = Number(st[k]);
    if (!Number.isFinite(v)) return null;
    stats[k] = Math.max(0, Math.min(99999, Math.round(v)));
  }
  const picks = c.asp && c.asp.picks && typeof c.asp.picks === 'object' && !Array.isArray(c.asp.picks) ? c.asp.picks : {};
  let assists = Object.entries(picks).filter(([, lv]) => Number.isInteger(lv) && lv >= 1 && lv <= 3).slice(0, 4).map(([id, lv]) => ({
    id,
    lv
  }));
  const AT3 = typeof window !== 'undefined' ? window.MONHERO_SUCCESS_ASSIST : null;
  if (!assists.length && Array.isArray(c.assists) && AT3 && AT3.VERSION === 3) assists = c.assists.filter(a => a && AT3.BY_ID[a.id]).slice(0, AT3.MAX_KINDS).map(a => AT3.toSaved(a.id, AT3.fromSaved(a)));
  const nameRaw = typeof c.nick === 'string' && c.nick.trim() ? c.nick : typeof c.name === 'string' ? c.name : '';
  const name = [...nameRaw.trim()].slice(0, 12).join('') || c.species.slice(0, 12);
  const out = {
    species: c.species,
    name,
    stats,
    assists
  };
  const type = Number.isInteger(c.type) ? c.type : Number.isInteger(c.gt) ? c.gt : null;
  if (type != null && type >= 0 && type <= 5) out.type = type;
  if (c.colors && typeof c.colors === 'object') out.colors = c.colors;
  return out;
};
const monsucLendMember = (row, SUC) => {
  const r = row && typeof row === 'object' ? row : null;
  const m = r && r.lend && typeof r.lend === 'object' ? r.lend : null;
  if (!m || !SUC || !Array.isArray(SUC.speciesList) || !SUC.speciesList.includes(m.species)) return null;
  const st = m.stats && typeof m.stats === 'object' ? m.stats : null;
  if (!st) return null;
  const stats = {};
  for (const k of MONSUC_LEND_STAT_KEYS) {
    const v = Number(st[k]);
    if (!Number.isFinite(v)) return null;
    stats[k] = Math.max(0, Math.min(99999, Math.round(v)));
  }
  let assists = [];
  const list = Array.isArray(m.assists) ? m.assists : [];
  const known = SUC.ASSISTS && typeof SUC.ASSISTS === 'object' ? SUC.ASSISTS : {};
  const AT3 = typeof window !== 'undefined' ? window.MONHERO_SUCCESS_ASSIST : null;
  const v3 = !!(AT3 && AT3.VERSION === 3);
  const lvOk = a => v3 ? Number.isInteger(a.lv) && a.lv >= 1 && a.lv <= 25 && (a.n == null || Number.isInteger(a.n) && a.n >= 1 && a.n <= 25) : Number.isInteger(a.lv) && a.lv >= 1 && a.lv <= 3;
  const okShape = list.length <= (v3 ? 8 : 4) && list.every(a => a && known[a.id] && lvOk(a)) && new Set(list.map(a => a.id)).size === list.length;
  if (okShape && list.length) {
    let budget = 0;
    try {
      const allTechs = typeof SUC.techsOf === 'function' ? SUC.techsOf(m.species).filter(Boolean).map(t => t.id) : [];
      const best = SUC.memberOf({
        kind: 'raised',
        species: m.species,
        stats,
        lv: 999,
        loy: 100,
        pop: 100,
        techs: allTechs,
        masteries: allTechs.map(() => 100),
        mast: allTechs.map(() => 100),
        pv: 2
      });
      const pNow = SUC.assistPointsOf(best.power);
      const pOld = Math.min(400, Math.max(20, Math.floor((Number(best.power) || 0) / 50)));
      budget = Math.max(pNow, pOld);
    } catch (_) {
      budget = 0;
    }
    const nOf = a => v3 ? AT3.fromSaved(a) : a.lv;
    const cost = list.reduce((t, a) => t + (Number((known[a.id].cost || [])[nOf(a) - 1]) || 0), 0);
    if (cost <= budget) assists = list.map(a => v3 ? {
      id: a.id,
      lv: a.lv,
      ...(a.n != null ? {
        n: a.n
      } : {})
    } : {
      id: a.id,
      lv: a.lv
    });
  }
  const name = typeof m.name === 'string' && m.name.trim() ? [...m.name.trim()].slice(0, 12).join('') : m.species;
  const colors = Array.isArray(m.colors) ? m.colors.slice(0, 6).map(c => typeof c === 'string' && c.length <= 40 ? c : null) : [];
  return {
    kind: 'raised',
    species: m.species,
    name,
    stats,
    assists,
    colors,
    friend: {
      id: typeof r.friendId === 'string' ? r.friendId : null,
      name: typeof r.name === 'string' ? r.name.slice(0, 40) : ''
    }
  };
};
const monsucLendFriends = async () => {
  if (!monsucLendOn()) return {
    ok: false,
    reason: 'off',
    rows: []
  };
  const self = masmonPvpSafeId(typeof ensureBreederId === 'function' ? await ensureBreederId() : null);
  if (!self || typeof sbFetchFriendRoster !== 'function') return {
    ok: false,
    reason: 'no_id',
    rows: []
  };
  let roster = [];
  try {
    roster = await sbFetchFriendRoster(self);
  } catch (_) {
    return {
      ok: false,
      reason: 'network',
      rows: []
    };
  }
  const ids = roster.map(f => masmonPvpSafeId(f.otherId)).filter(Boolean).slice(0, 100);
  if (!ids.length) return {
    ok: true,
    rows: []
  };
  const got = await masmonPvpRead(`monsuc_lend?select=owner_id,mon,version,updated_at&active=eq.true&owner_id=in.(${ids.join(',')})`);
  if (!got) return {
    ok: false,
    reason: 'network',
    rows: []
  };
  const rows = roster.map(f => {
    const e = got.find(x => x.owner_id === f.otherId);
    if (!e || !e.mon || typeof e.mon !== 'object') return null;
    const mon = e.mon;
    return {
      friendId: f.otherId,
      name: f.userName,
      icon: f.icon ?? null,
      profileFrame: f.profileFrame || null,
      lastSeenAt: f.lastSeenAt || 0,
      lend: {
        species: mon.species,
        name: mon.name,
        colors: Array.isArray(mon.colors) && mon.colors.every(c => typeof c === 'string') ? mon.colors.slice(0, 8) : null,
        type: Number.isInteger(mon.type) ? mon.type : null,
        stats: mon.stats,
        assists: Array.isArray(mon.assists) ? mon.assists : [],
        version: e.version,
        updatedAt: Date.parse(e.updated_at) || 0
      }
    };
  }).filter(Boolean);
  return {
    ok: true,
    rows
  };
};
const monsucLendSet = async (child, {
  userName,
  icon
} = {}) => {
  if (!monsucLendOn()) return {
    ok: false,
    reason: 'off'
  };
  const mon = monsucLendPayloadOf(child);
  if (!mon) return {
    ok: false,
    reason: 'mon'
  };
  const me = await masmonPvpSelf(true);
  if (!me) return {
    ok: false,
    reason: 'no_id'
  };
  const r = await monsucLendPost({
    action: 'lend_set',
    owner: me.owner,
    key: me.key,
    mon,
    name: typeof userName === 'string' ? userName : '',
    icon: typeof icon === 'string' ? icon : null
  });
  return r.ok ? {
    ok: true
  } : {
    ok: false,
    reason: r.reason
  };
};
const monsucLendClear = async () => {
  if (!monsucLendOn()) return {
    ok: false,
    reason: 'off'
  };
  const me = await masmonPvpSelf(false);
  if (!me) return {
    ok: false,
    reason: 'no_id'
  };
  const r = await monsucLendPost({
    action: 'lend_clear',
    owner: me.owner,
    key: me.key
  });
  return r.ok ? {
    ok: true
  } : {
    ok: false,
    reason: r.reason
  };
};
const monsucLendUse = async friendId => {
  if (!monsucLendOn()) return {
    ok: false,
    reason: 'off'
  };
  const lender = masmonPvpSafeId(friendId);
  if (!lender) return {
    ok: false,
    reason: 'lender'
  };
  const me = await masmonPvpSelf(true);
  if (!me) return {
    ok: false,
    reason: 'no_id'
  };
  const r = await monsucLendPost({
    action: 'lend_use',
    owner: me.owner,
    key: me.key,
    lender
  });
  return r.ok ? {
    ok: true
  } : {
    ok: false,
    reason: r.reason
  };
};
const monsucLendClaim = async () => {
  if (!monsucLendOn()) return {
    ok: false,
    reason: 'off',
    n: 0,
    fame: 0
  };
  const me = await masmonPvpSelf(false);
  if (!me) return {
    ok: true,
    n: 0,
    paid: 0,
    fame: 0
  };
  const r = await monsucLendPost({
    action: 'lend_claim',
    owner: me.owner,
    key: me.key
  });
  if (!r.ok) return {
    ok: false,
    reason: r.reason,
    n: 0,
    fame: 0
  };
  const n = Number.isInteger(r.n) && r.n > 0 ? r.n : 0;
  const paid = Number.isInteger(r.paid) && r.paid > 0 ? r.paid : 0;
  const fame = Number.isInteger(r.fame) && r.fame > 0 ? r.fame : 0;
  return {
    ok: true,
    n,
    paid,
    fame
  };
};
const MSX_MANUAL_DIST = ['零', '近', '中', '遠'];
const MSA_TN_CSS = `.msa-tn{display:block;white-space:normal;word-break:keep-all;overflow-wrap:normal;line-height:1.15;min-width:0}.msa-tn-s{white-space:nowrap}.msa-tn-brk .msa-tn-s{white-space:normal;overflow-wrap:anywhere}.msa-tn-tight>.msa-tn-s:first-child{font-size:.78em}`;
const MSX_MANUAL_CSS = `
.msxm{background:#1e1a36;border:1px solid #f472b6aa;border-radius:14px;padding:6px 8px;margin-top:4px;color:#fff;font-weight:700}
.msxm-top{display:flex;align-items:center;gap:8px;font-size:12px;color:#f9a8d4}
.msxm-top b{color:#fff}
.msxm-g{flex:1;height:8px;border-radius:8px;background:#334155;overflow:hidden}.msxm-g i{display:block;height:100%;background:linear-gradient(90deg,#fde047,#facc15)}
.msxm-sec{margin-top:5px}
.msxm-h{font-size:11.5px;color:#cbd5e1;margin-bottom:2px}
.msxm-row{display:flex;flex-wrap:wrap;gap:6px}
.msxm-row.r3{flex-wrap:nowrap;margin-top:5px;gap:5px}.msxm-row.r3 .msxm-btn{flex:1 1 0;min-width:0;text-align:center;padding:4px 3px;font-size:12.5px}.msxm-row.r3 .msxm-btn small .nw{display:inline-block}.msxm-row.r3 .msxm-btn small{font-size:9.5px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;letter-spacing:-.02em;line-height:1.12}
.msxm-row.gc .msxm-btn{text-align:center}
.msxm-btn{flex:1 1 46%;min-height:44px;border-radius:11px;border:1px solid #4c4680;background:#2b2650;color:#fff;font-weight:900;font-size:13px;padding:5px 8px;text-align:left;line-height:1.25}
.msxm-btn small{display:block;font-size:10.5px;color:#cbd5e1;font-weight:700}
/* 詰めた形(look c・2026-11-19 段2): 上の帯(ガッツ)は場の上の帯にあるので出さない。操作は1段に4つ(零では吹き飛ばしを足して5つ) */
.msxm.c{padding:3px 6px 4px;margin-top:0}
.msxm.c .msxm-top{display:none}
.msxm.c .msxm-sec{margin-top:0}
.msxm.c .msxm-h{font-size:11px}
.msxm-row.cc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:4px}
.msxm-row.cc.n5{grid-template-columns:repeat(5,minmax(0,1fr))}
.msxm-row.cc .msxm-btn{min-height:36px;padding:3px 2px;text-align:center;font-size:12px;border-radius:9px}
.msxm-row.cc .msxm-btn small{font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msxm-row.cc.r3{grid-template-columns:repeat(3,minmax(0,1fr))}.msxm-row.cc.r2{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:4px}
.msxm-ops .msxm-row.cc .msxm-btn{min-height:40px;font-size:13px;line-height:1.15}
.msxm-ops .msxm-btn:disabled{opacity:1;background:#1a1828;border-color:transparent;color:#64748b;box-shadow:none}.msxm-ops .msxm-btn:disabled small{color:#64748b}
.msxm-ops .msxm-btn:not(:disabled){box-shadow:0 2px 0 #0006}
.msxm-ops .msxm-row.cc.r2 .msxm-btn{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:6px}
.msxm-ops .msxm-row.cc .msxm-btn small{font-size:11px}
/* 「オートにする」は試合の画面の道具の段(🎮 手動⇄オート)と同じなので、詰めた形では出さない(ミハリ #6883: 縦の手動で場を 420 のまま1画面に) */
.msc-wrap .msxm.c .msxm-foot{display:none}
.msxm-nm{margin-bottom:1px}
${MSA_TN_CSS}
.msxm-btn:disabled{opacity:.38}
.msxm-btn.hint{border-color:#fde047;box-shadow:0 0 0 1px #fde04766 inset}
.msxm-btn.atk{background:#3a2448;border-color:#f472b6aa}
.msxm-btn.far{background:#221d3d;border-style:dashed}
.msxm-btn small.p{color:#fde68a}
.msxm-none{font-size:11px;color:#94a3b8}
.msxm-foot{display:flex;justify-content:space-between;align-items:center;margin-top:4px;gap:8px}
.msxm.busy .msxm-sec{opacity:.5}
.msxm-auto{border-radius:99px;border:1px solid #64748b;background:#0f172a;color:#e2e8f0;font-size:12px;padding:5px 12px;font-weight:900}
.msxm-swap{font-size:11px}
.msxm-all{border-radius:99px;border:1px solid #64748b;background:#0f172a;color:#e2e8f0;font-size:11px;padding:3px 10px;font-weight:900}
`;
const msaTechNameParts = name => {
  const t = String(name || '');
  const cls = ch => /[\u30A0-\u30FF]/.test(ch) ? 'k' : /[\u3040-\u309F]/.test(ch) ? 'h' : /[\u4E00-\u9FFF\u3005]/.test(ch) ? 'c' : /[A-Za-z0-9'’]/.test(ch) ? 'l' : 'o';
  const out = [];
  let cur = '',
    prev = '';
  for (const ch of t) {
    const c = ch === '・' ? 'o' : cls(ch);
    const cut = cur && (prev === '・' || c !== 'o' && prev && cls(prev) !== c && cls(prev) !== 'o' && !(cls(prev) === 'c' && c === 'h'));
    if (cut) {
      out.push(cur);
      cur = '';
    }
    cur += ch;
    prev = ch;
  }
  if (cur) out.push(cur);
  return out;
};
const msaTnEm = str => [...String(str || '')].reduce((n, ch) => n + (/[\x20-\x7E]/.test(ch) ? 0.62 : 1), 0);
const msaTnWidest = (parts, icon) => Math.max(1, ...parts.map((p, i) => msaTnEm(p) + (i === 0 && icon ? 1.3 : 0))) + 0.2;
function MsaTechName({
  name,
  icon = '',
  className = ''
}) {
  const parts = msaTechNameParts(name);
  return React.createElement("span", {
    className: `msa-tn ${className}`,
    "data-msa-tn": true,
    style: {
      '--tnw': msaTnWidest(parts, icon).toFixed(2),
      '--tnt': (parts.reduce((a, p) => a + msaTnEm(p), 0) + (icon ? 1.3 : 0) + 0.2).toFixed(2)
    }
  }, icon ? React.createElement("span", {
    className: "msa-tn-s"
  }, icon) : null, parts.map((p, i) => React.createElement(React.Fragment, {
    key: i
  }, i ? React.createElement("wbr", null) : null, React.createElement("span", {
    className: "msa-tn-s"
  }, p))));
}
const msaFitTechNames = (scope = document) => {
  try {
    if (typeof window !== 'undefined' && !window.__msaFitHooked) {
      window.__msaFitHooked = true;
      if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => msaFitTechNames());
      window.addEventListener('resize', () => msaFitTechNames());
    }
    scope.querySelectorAll('[data-msa-tn]').forEach(el => {
      el.style.fontSize = '';
      el.style.letterSpacing = '';
      el.classList.remove('msa-tn-brk', 'msa-tn-tight');
      const one = !!(el.closest && el.closest('.msa-dc:not(.a)'));
      let fs = parseFloat(getComputedStyle(el).fontSize) || 12,
        n = 0;
      while (el.scrollWidth > el.clientWidth + 0.5 && fs > (one ? 8.5 : 10) && n++ < 16) {
        fs -= 0.5;
        el.style.fontSize = `${fs}px`;
      }
      if (one && el.scrollWidth > el.clientWidth + 0.5) {
        el.classList.add('msa-tn-tight');
        for (let ls = 0.02; el.scrollWidth > el.clientWidth + 0.5 && ls <= 0.121; ls += 0.02) el.style.letterSpacing = `-${ls.toFixed(2)}em`;
      }
      if (!one && el.scrollWidth > el.clientWidth + 0.5) el.classList.add('msa-tn-brk');
    });
  } catch (_) {}
};
const MSA_DC_DIST = ['零', '近', '中', '遠'];
const msaTechsAt = (list, d) => (Array.isArray(list) ? list : []).filter(t => t && Array.isArray(t.dist) && t.dist.includes(d));
const msaRepScore = t => (Number(t.hit) || 0) * (Number(t.power) || 0);
const msaRepOf = (list, d, chosenId) => {
  const at = msaTechsAt(list, d);
  if (!at.length) return null;
  const c = typeof chosenId === 'string' ? at.find(t => t.id === chosenId) : null;
  if (c) return c;
  let best = at[0];
  for (const t of at) {
    const a = msaRepScore(t),
      b = msaRepScore(best);
    if (a > b || a === b && (Number(t.guts) || 0) < (Number(best.guts) || 0)) best = t;
  }
  return best;
};
const msaRepIds = (list, chosen) => [0, 1, 2, 3].map(d => {
  const t = msaRepOf(list, d, Array.isArray(chosen) ? chosen[d] : null);
  return t ? t.id : null;
});
const msaSheetOrder = (list, d, repId) => msaTechsAt(list, d).slice().sort((a, b) => a.id === repId ? -1 : b.id === repId ? 1 : msaRepScore(b) - msaRepScore(a) || a.guts - b.guts);
const MSA_DC_CSS = `
.msa-dc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
/* 幅360未満は2列×2段(1語の長い技名が4列の札に入りきらない。技名は言葉の途中で折らない) */
@media (max-width:359.98px){.msa-dc{grid-template-columns:repeat(2,minmax(0,1fr))}.msa-dc-c{min-height:52px}}
.msa-dc-c{container-type:inline-size;position:relative;overflow:hidden;min-width:0;min-height:58px;border-radius:10px;border:1px solid #4c4680;background:#1b1733;color:#94a3b8;font-weight:800;font-size:10.5px;padding:3px 4px 4px;text-align:left;line-height:1.2;font-family:inherit;display:flex;flex-direction:column;gap:1px}
.msa-dc-c .msa-dc-h{display:flex;align-items:center;gap:3px;font-size:10px;color:#a5b4fc}
.msa-dc-c .msa-dc-h em{font-style:normal;font-size:9px;background:#fde047;color:#422006;border-radius:6px;padding:0 4px;font-weight:900}
.msa-dc-c .msa-dc-h i{font-style:normal;margin-left:auto;font-size:9px;color:#94a3b8}
.msa-dc-c small{display:block;font-size:9.5px;color:#cbd5e1;white-space:nowrap;overflow:hidden}
.msa-dc-c small.p{color:#fde68a;font-weight:900}.msa-dc-c small.p span.hd{display:inline;position:static;margin-left:2px;font-size:.85em}.msa-dc-c small.p span.hd.up{color:#4ade80}.msa-dc-c small.p span.hd.down{color:#f87171}
.msa-dc-c small.mv{color:#7dd3fc;font-size:9.5px;letter-spacing:-.02em;white-space:normal;line-height:1.15}
/* 2026-11-20 API の点検: 札の字が 9〜10px で読めない → 1段上げる。届く技が無い「いま」の札に黄色のふちを付けない(黄色のふちは助手のおすすめと読める) */
.msa-dc-c small{font-size:10.5px}
.msa-dc-c .msa-dc-h{font-size:11px}
.msa-dc-c.now.none{border-color:#475569;box-shadow:none;background:#1b1733;color:#94a3b8}
/* 2026-11-20 再点検 バ-33・37: 札の字は 12px 以上・技名は 14px の太字で1行(長い名前だけ縮める) */
.msa-dc:not(.a) .msa-dc-c{min-height:0;padding:3px 5px 4px;gap:0;line-height:1.25}
.msa-dc:not(.a) .msa-dc-c small{font-size:12px;letter-spacing:-.02em}
.msa-dc:not(.a) .msa-dc-c .msa-dc-h{font-size:12px}
.msa-dc:not(.a) .msa-dc-c .msa-dc-h .mv{font-size:11px;font-weight:900;color:#fff;background:#0284c7;border-radius:5px;padding:0 3px;margin-left:2px;white-space:nowrap}
.msa-dc:not(.a) .msa-dc-c .msa-dc-h .mv.kb{background:#ea580c}
.msa-dc:not(.a) .msa-dc-c .msa-dc-h i{font-size:10.5px}
.msa-dc:not(.a) .msa-dc-c .msa-tn{font-weight:900;color:#fff}
.msa-dc:not(.a) .msa-dc-none{font-size:min(12px,2.8vw);color:#94a3b8;white-space:nowrap}
/* 自分の「いま」の札は水色のふち(黄色のふちは助手のおすすめだけに使う。2026-11-20 API の点検: 2つの意味で黄色が重なっていた) */
.msa-dc-c.now{border-color:#7dd3fc;box-shadow:0 0 0 1px #7dd3fc88 inset}
.msa-dc-c.now .msa-dc-h em{background:#7dd3fc;color:#0c2a3a}
/* 技の札の技名は、一番長い言葉(--tnw 字ぶん)が札の幅に入る大きさまで CSS で縮める(2026-11-15 r1115-049 iPhone で「デュアルスラッ」と切れた。JS の縮め直しより先に効く) */
@supports (width:1cqw){.msa-dc-c .msa-tn{font-size:max(10.5px,min(14px,calc(100cqw / var(--tnw,1))))}}
/* 2026-11-20 再点検 バ-25・37: 4列の札の技名は途中で折らず1行にする(全体の長さ --tnt で縮める。下限 8.5px) */
.msa-dc:not(.a) .msa-dc-c .msa-tn{white-space:nowrap;overflow:hidden}
@supports (width:1cqw){.msa-dc:not(.a) .msa-dc-c .msa-tn{font-size:max(8.5px,min(14px,calc(100cqw / var(--tnt,1))))}}
.msa-dc-c.now{border-color:#fde047;box-shadow:0 0 0 1px #fde04788 inset;background:#2d2650;color:#fff}
.msa-dc-c.far{opacity:.55}
.msa-dc-c.ng small.p{color:#fca5a5}
/* 2026-11-21 相手の技の枠は2行(社長の選択 r1119-061・案 docs/progress/monsuc-bracket-battle-plan/): 1行目に間合いと技名、2行目に命中。
   ダメージは枠を押した窓で見る。枠が低くなったぶん、場が高くなる */
.msa-dc.b2 .msa-dc-c{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:4px;row-gap:0;align-items:baseline;align-content:center}
.msa-dc.b2 .msa-dc-c small.p,.msa-dc.b2 .msa-dc-c small.gu{grid-column:1/-1}
@supports (width:1cqw){.msa-dc.b2 .msa-dc-c .msa-tn{font-size:max(8.5px,min(14px,calc((100cqw - 20px) / var(--tnt,1))))}}
/* 案A(2026-11-15 社長 r1115-074・184・185): 2列×2段の横長の札。左に技の絵、右に技名と性能の2行。モンサクの試合で使う(look="a") */
.msa-dc.a{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.msa-dc.a .msa-dc-c{display:grid;grid-template-columns:34px minmax(0,1fr);column-gap:6px;row-gap:1px;align-items:center;min-height:44px;padding:2px 5px}
.msa-dc.a .msa-dc-c.none{display:block}
.msa-dc.a .msa-dc-ic{grid-row:1/span 4;position:relative;width:34px;height:34px;border-radius:9px;overflow:hidden;align-self:center;box-shadow:0 0 0 2px #f59e0b}
.msa-dc.a .msa-dc-ic.wise{box-shadow:0 0 0 2px #22c55e}
.msa-dc.a .msa-dc-ic .tg-img{width:100%;height:100%;display:block}
.msa-dc.a .msa-dc-ic .k{position:absolute;right:0;bottom:0;font-style:normal;font-size:11px;line-height:1;padding:2px 2px 1px 3px;border-radius:6px 0 0 0;background:#1b1733}
.msa-dc.a .msa-dc-ic .mv{position:absolute;left:0;top:0;font-style:normal;font-size:8.5px;font-weight:900;line-height:1.3;color:#fff;background:#0ea5e9;border-radius:0 0 6px 0;padding:0 3px;white-space:nowrap}
.msa-dc.a .msa-dc-ic .mv.kb{background:#f97316}
.msa-dc.a .msa-dc-h,.msa-dc.a .msa-tn,.msa-dc.a .msa-dc-l{grid-column:2;min-width:0}
.msa-dc.a .msa-tn{font-size:12px;line-height:1.15}
@supports (width:1cqw){.msa-dc.a .msa-dc-c .msa-tn{font-size:max(10px,min(12px,calc((100cqw - 50px) / var(--tnw,1))))}}
.msa-dc.a .msa-dc-l{display:block;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.25;letter-spacing:-.01em;font-size:10px;color:#fde68a;font-weight:900}
.msa-dc.a .msa-dc-l.g{font-size:9.5px;color:#cbd5e1;font-weight:800}
.msa-dc.a .msa-dc-l.g b{color:#fff}
.msa-dc.a .msa-dc-l.g .gi{font-style:normal;white-space:nowrap}
.msa-sub{font-size:.72em;vertical-align:.45em;line-height:0;margin-left:1px;font-weight:900}
.msa-dc.a .msa-dc-c.ng .msa-dc-l{color:#fca5a5}
.msa-dc.a .msa-dc-c.far{opacity:.55}
.msa-dc-c.use{background:#fde047;color:#422006;border-color:#fde047;opacity:1}
.msa-dc-c.use small,.msa-dc-c.use small.p,.msa-dc-c.use .msa-dc-h{color:#422006}
.msa-dc-c.hint{outline:2px solid #fde047;outline-offset:1px}
.msa-dc-c:disabled{opacity:.35}
.msa-dc-none{font-size:10px;color:#64748b}
.msa-sh{position:fixed;inset:0;z-index:9650;background:#000a;display:flex;align-items:flex-end;justify-content:center}
.msa-sh-in{width:100%;max-width:460px;max-height:78vh;overflow-y:auto;background:#1e1a36;border-radius:16px 16px 0 0;padding:12px 12px max(14px,env(safe-area-inset-bottom));color:#fff;font-weight:700}
.msa-sh-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.msa-sh-top b{font-size:14px;min-width:0}
.msa-sh-x{flex:none;border-radius:99px;border:1px solid #64748b;background:#0f172a;color:#e2e8f0;font-size:12px;padding:5px 14px;font-weight:900;font-family:inherit}
.msa-sh-note{font-size:11px;color:#cbd5e1;margin:4px 0 2px}
.msa-sh-row{display:flex;align-items:center;gap:6px;padding:6px 0;border-top:1px dashed rgba(255,255,255,.12)}
.msa-sh-row.rep{background:#fde04712;border-radius:8px}
.msa-sh-use{flex:1;min-width:0;text-align:left;border:1px solid #4c4680;background:#2b2650;color:#fff;border-radius:10px;padding:5px 8px;font-weight:900;font-size:12.5px;font-family:inherit;line-height:1.25}
.msa-sh-use.view{background:transparent;border-color:transparent;padding-left:2px}
.msa-sh-use.hint{border-color:#fde047}
.msa-sh-use:disabled{opacity:.45}
.msa-sh-use.view:disabled{opacity:1}
.msa-sh-use small{display:block;font-size:10.5px;color:#cbd5e1;font-weight:700}
.msa-sh-use small.p{color:#fde68a}
.msa-tg{display:flex;flex-wrap:wrap;gap:3px 8px;margin:2px 0 1px;font-size:10.5px;color:#cbd5e1;font-weight:800}
.msa-tg-i{white-space:nowrap}.msa-tg-i b{display:inline-block;min-width:14px;margin-left:3px;text-align:center;font-weight:900;color:#e2e8f0}
.msa-tg-i b,.msa-dc-c small.dmg b{color:#94a3b8}
.msa-tg-i.gSS b,.msa-dc-c small.dmg b.gSS{background:linear-gradient(90deg,#f472b6,#fde047,#4ade80,#60a5fa,#c084fc);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:0 0 6px #fde04755}
.msa-tg-i.gS b,.msa-dc-c small.dmg b.gS{color:#fde047}.msa-tg-i.gA b,.msa-dc-c small.dmg b.gA{color:#fb923c}.msa-tg-i.gB b,.msa-dc-c small.dmg b.gB{color:#86efac}.msa-tg-i.gC b,.msa-dc-c small.dmg b.gC{color:#e2e8f0}
.msa-dc-c small.dmg b{margin-left:2px}
.msa-hb{display:inline-block;font-size:10px;font-weight:900;border-radius:5px;padding:0 5px;line-height:1.6;white-space:nowrap;background:#334155;color:#e2e8f0}
.msa-dc.a .msa-dc-h .msa-hb{font-size:9px;padding:0 4px;line-height:1.5}
.msa-hb small{font-size:10px;font-weight:700;margin-left:4px;opacity:.85}
.msa-hb.h-heavy{background:#7f1d1d;color:#fecaca}.msa-hb.h-sure{background:#0c4a6e;color:#bae6fd}.msa-hb.h-crit{background:#713f12;color:#fde68a}
.msa-hb.h-drain{background:#3b0764;color:#e9d5ff}.msa-hb.h-eco{background:#14532d;color:#bbf7d0}
.msa-sh-rep{flex:none;border-radius:99px;border:1px solid #a78bfa;background:#1e1b4b;color:#ddd6fe;font-size:11px;padding:5px 9px;font-weight:900;font-family:inherit;white-space:nowrap}
.msa-sh-rep.on{border-color:#fde047;background:#3b2f0b;color:#fde047}
${MSA_TN_CSS}
`;
const MSA_TECH_GRADE_CUTS = Object.freeze({
  power: [8, 11, 16, 21, 26, 33, 39, 51],
  hit: [-21, -18, -12, -8, -2, 2, 8, 13],
  gd: [3, 6, 8, 10, 12, 16, 21, 27],
  crit: [7, 8, 9, 11, 12, 18, 19, 26]
});
const MSA_TECH_GRADES = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
const msaTechGrade = (key, v) => {
  const c = MSA_TECH_GRADE_CUTS[key],
    n = Number(v);
  if (!c || !Number.isFinite(n)) return '';
  if (key === 'gd' && n <= 0) return '−';
  let i = 0;
  while (i < c.length && n >= c[i]) i++;
  return MSA_TECH_GRADES[i];
};
const MSA_TECH_POWER_SUB = Object.freeze({
  G: [6, 7],
  F: [9, 10],
  E: [12, 14],
  D: [17, 19],
  C: [22, 24],
  B: [28, 31],
  A: [35, 37],
  S: [43, 47],
  SS: [56, 62]
});
const msaTechPowerSub = v => {
  const n = Number(v);
  const g = msaTechGrade('power', n);
  const c = MSA_TECH_POWER_SUB[g];
  if (!c || !Number.isFinite(n)) return '';
  return n < c[0] ? '−' : n >= c[1] ? '+' : '';
};
const msaTechGradeTxt = (key, v) => {
  const g = msaTechGrade(key, v);
  return key === 'power' && g && g !== '−' ? g + msaTechPowerSub(v) : g;
};
function MsaGradeTxt({
  k,
  v
}) {
  const g = msaTechGrade(k, v);
  const sub = k === 'power' && g && g !== '−' ? msaTechPowerSub(v) : '';
  return React.createElement(React.Fragment, null, g || '−', sub ? React.createElement("sup", {
    className: "msa-sub"
  }, sub) : null);
}
const MSA_TECH_HABIT = Object.freeze({
  heavy: ['重撃', '威力が高いぶん当たりにくい'],
  sure: ['精密', 'よく当たる'],
  crit: ['会心', 'クリティカルが出やすい'],
  drain: ['削り', '相手のガッツを大きく減らす'],
  eco: ['省エネ', '消費ガッツが軽い']
});
function MsaHabit({
  habit,
  long = false
}) {
  const h = MSA_TECH_HABIT[habit];
  if (!h) return null;
  const pill = React.createElement("span", {
    className: `msa-hb h-${habit}`,
    "data-msa-habit": habit,
    title: h[1]
  }, h[0]);
  return long ? React.createElement(React.Fragment, null, pill, React.createElement("small", {
    className: "msa-hb-note"
  }, h[1])) : pill;
}
const MSA_TECH_GRADE_ROWS = [['power', 'ダメージ'], ['hit', '命中'], ['gd', 'ガッツダウン'], ['crit', 'クリティカル']];
function MsaTechGrades({
  base
}) {
  if (!base) return null;
  return React.createElement("span", {
    className: "msa-tg",
    "data-msa-tg": true
  }, React.createElement(MsaHabit, {
    habit: base.habit
  }), MSA_TECH_GRADE_ROWS.map(([k, label]) => {
    const g = msaTechGrade(k, base[k]);
    return React.createElement("span", {
      key: k,
      className: `msa-tg-i g${g === '−' ? 'x' : g}`
    }, label, React.createElement("b", null, React.createElement(MsaGradeTxt, {
      k: k,
      v: base[k]
    })));
  }));
}
const msaKindIcon = t => t && t.kind === 'pow' ? '🏋️' : '📖';
const MSA_DC_HIT_MEMO = {};
function MsaDistCards({
  list,
  rep,
  dist = null,
  guts = null,
  hitAt = null,
  lastMove = null,
  hintId = null,
  onOpen = null,
  busy = false,
  dataSide = '',
  look = ''
}) {
  const cardsRef = React.useRef(null);
  useEffect(() => {
    const row = cardsRef.current;
    msaFitTechNames(row && row.closest('[data-msc-match], [data-ambb-match]') ? row : document);
  });
  const ids = Array.isArray(rep) && rep.length === 4 ? rep : msaRepIds(list, null);
  const memoOf = d => {
    const m = MSA_DC_HIT_MEMO[`${dataSide}:${d}`];
    return m && Date.now() - m.at < 60000 ? m : null;
  };
  return React.createElement("div", {
    ref: cardsRef,
    className: `msa-dc ${look === 'a' ? 'a' : dataSide === 'B' ? 'b2' : ''}`,
    "data-msa-dc": dataSide || '',
    "data-msa-dc-look": look || ''
  }, React.createElement("style", null, MSA_DC_CSS), [0, 1, 2, 3].map(d => {
    const at = msaTechsAt(list, d);
    const used = lastMove && d === dist ? at.find(t => t.id === lastMove) : null;
    const t = used || at.find(x => x.id === ids[d]) || msaRepOf(list, d, null);
    const now = dist === d,
      hp = t ? hitAt ? hitAt(t, d) : t.hit : null;
    const ng = t && Number.isFinite(guts) && guts < t.guts;
    const cls = `msa-dc-c ${now ? 'now' : dist == null ? '' : 'far'} ${used ? 'use' : ''} ${ng ? 'ng' : ''} ${t && now && hintId && at.some(x => x.id === hintId) ? 'hint' : ''} ${t ? '' : 'none'}`;
    if (look === 'a') {
      const b = t && t.base ? t.base : null;
      const mvTo = t && Number.isInteger(t.moveTo) ? t.moveTo : null;
      const kb = mvTo != null && Array.isArray(t.dist) && t.dist.length && mvTo > Math.min(...t.dist);
      return React.createElement("button", {
        key: d,
        type: "button",
        className: cls,
        "data-msa-dc-card": d,
        "data-msa-dc-rep": t ? t.id : '',
        disabled: !t || busy || !onOpen,
        onClick: () => {
          if (onOpen && t && !busy) onOpen(d);
        }
      }, t ? React.createElement("span", {
        className: `msa-dc-ic ${t.kind === 'wise' ? 'wise' : 'pow'}`,
        "aria-hidden": "true"
      }, typeof MsxSkillArt === 'function' ? React.createElement(MsxSkillArt, {
        t: t,
        uid: `dc${dataSide}${d}`
      }) : null, React.createElement("i", {
        className: "k"
      }, t.kind === 'wise' ? '📖' : '🏋️'), mvTo != null ? React.createElement("i", {
        className: `mv ${kb ? 'kb' : ''}`,
        "data-msa-dc-move": mvTo
      }, kb ? '💨' : '↪', MSA_DC_DIST[mvTo]) : null) : null, React.createElement("span", {
        className: "msa-dc-h"
      }, MSA_DC_DIST[d], now ? React.createElement("em", null, "いま") : null, b && MSA_TECH_HABIT[b.habit] ? React.createElement("span", {
        className: `msa-hb h-${b.habit}`,
        "data-msa-dc-habit": b.habit
      }, MSA_TECH_HABIT[b.habit][0]) : null, React.createElement("i", null, at.length ? `${at.length}技` : '')), t ? React.createElement(MsaTechName, {
        name: t.name
      }) : React.createElement("span", {
        className: "msa-dc-none"
      }, "使える技なし"), t ? React.createElement("span", {
        className: "msa-dc-l",
        "data-msa-dc-l1": true
      }, dist != null && !now ? Array.isArray(t.dist) && t.dist.length === 1 ? `${MSA_DC_DIST[t.dist[0]]}でのみ届く` : `届く間合い: ${(Array.isArray(t.dist) ? t.dist : []).map(x => MSA_DC_DIST[x]).join('・')}` : `命中率${Number.isFinite(hp) ? Math.round(hp) : '—'}%・\u200b消ガ${t.guts}`) : null, b ? React.createElement("span", {
        className: "msa-dc-l g",
        "data-msa-dc-l2": true
      }, React.createElement("i", {
        className: "gi"
      }, "ダメ", React.createElement("b", null, React.createElement(MsaGradeTxt, {
        k: "power",
        v: b.power
      }))), "・", React.createElement("i", {
        className: "gi"
      }, "命", React.createElement("b", null, msaTechGrade('hit', b.hit))), "・", React.createElement("i", {
        className: "gi"
      }, "ガ", React.createElement("b", null, msaTechGrade('gd', b.gd))), "・", React.createElement("i", {
        className: "gi"
      }, "クリ", React.createElement("b", null, msaTechGrade('crit', b.crit)))) : null);
    }
    const mvTo = t && Number.isInteger(t.moveTo) ? t.moveTo : null;
    const kb = mvTo != null && Array.isArray(t.dist) && t.dist.length && mvTo > Math.min(...t.dist);
    return React.createElement("button", {
      key: d,
      type: "button",
      className: cls,
      "data-msa-dc-card": d,
      "data-msa-dc-rep": t ? t.id : '',
      disabled: !t || busy || !onOpen,
      onClick: () => {
        if (onOpen && t && !busy) onOpen(d);
      }
    }, React.createElement("span", {
      className: "msa-dc-h"
    }, MSA_DC_DIST[d], mvTo != null ? React.createElement("span", {
      className: `mv ${kb ? 'kb' : ''}`,
      "data-msa-dc-move": mvTo,
      title: typeof msxTechMoveTxt === 'function' && msxTechMoveTxt(t) ? `使ったあと ${msxTechMoveTxt(t).replace(/\u200b/g, '')}` : undefined
    }, kb ? '💨' : '↪', MSA_DC_DIST[mvTo]) : null, React.createElement("i", null, at.length > 1 ? `ほか${at.length - 1}` : '')), t ? React.createElement(MsaTechName, {
      name: t.name,
      icon: msaKindIcon(t)
    }) : React.createElement("span", {
      className: "msa-dc-none"
    }, "使える技なし"), t ? (() => {
      const v = Number.isFinite(hp) ? Math.round(hp) : null;
      const m = memoOf(d);
      const dir = v == null ? '' : m && m.id === t.id ? v > m.v ? 'up' : v < m.v ? 'down' : m.dir : '';
      MSA_DC_HIT_MEMO[`${dataSide}:${d}`] = {
        id: t.id,
        v,
        dir,
        at: Date.now()
      };
      return React.createElement("small", {
        className: "p",
        "data-msa-dc-hit": dir || undefined,
        title: dir ? 'ガッツが多いほど命中が上がります' : undefined
      }, v != null ? `命中${v}%` : '命中 —', dir ? React.createElement("span", {
        className: `hd ${dir}`
      }, dir === "up" ? "▲" : "▼") : null);
    })() : null, t && dataSide !== 'B' ? React.createElement("small", {
      className: "gu"
    }, "ガッツ−", t.guts) : null, t && t.base && dataSide !== 'B' ? (() => {
      const g = msaTechGrade('power', t.base.power);
      return React.createElement("small", {
        className: "dmg"
      }, "ダメージ", React.createElement("b", {
        className: `g${g}`
      }, React.createElement(MsaGradeTxt, {
        k: "power",
        v: t.base.power
      })));
    })() : null);
  }));
}
function MsaTechSheet({
  title,
  list,
  d = null,
  dist = null,
  rep = null,
  hitAt = null,
  onUse = null,
  usable = null,
  useNote = null,
  onRep = null,
  hintId = null,
  onClose,
  host = '',
  noteText = null,
  gutsOf = null
}) {
  useEffect(() => {
    if (typeof msaFitTechNames === 'function') msaFitTechNames();
  });
  const ids = Array.isArray(rep) && rep.length === 4 ? rep : msaRepIds(list, null);
  const repId = d == null ? null : ids[d];
  const rows = d == null ? (Array.isArray(list) ? list.slice() : []).sort((a, b) => dist != null ? (b.dist.includes(dist) ? 1 : 0) - (a.dist.includes(dist) ? 1 : 0) : 0) : msaSheetOrder(list, d, repId);
  const distOf = t => Array.isArray(t.dist) ? t.dist.map(x => MSA_DC_DIST[x]).join('・') : '';
  const note = noteText ? noteText : d == null ? dist != null ? `いまの間合い: ${MSA_DC_DIST[dist]}・届く技を先に並べています` : 'このモンスターの技' : onUse ? '1番上が代表の技。押した技を使います' : `1番上が代表の技${dist != null && d !== dist ? `(いまの間合いは ${MSA_DC_DIST[dist]})` : ''}`;
  const sheetNode = React.createElement("div", {
    className: "msa-sh",
    "data-msa-sheet": d == null ? 'all' : d,
    "data-msa-sheet-host": host || undefined,
    onClick: onClose
  }, React.createElement("style", null, MSA_DC_CSS), React.createElement("div", {
    className: "msa-sh-in",
    onClick: ev => ev.stopPropagation()
  }, React.createElement("div", {
    className: "msa-sh-top"
  }, React.createElement("b", null, title), React.createElement("button", {
    type: "button",
    className: "msa-sh-x",
    "data-msa-sheet-close": true,
    onClick: onClose
  }, "閉じる")), React.createElement("p", {
    className: "msa-sh-note"
  }, note), rows.map(t => {
    const hd = d == null ? dist != null && t.dist.includes(dist) ? dist : t.dist[0] : d;
    const hp = hitAt ? hitAt(t, hd) : t.hit;
    const can = !!onUse && (!usable || usable(t));
    const isRep = d != null && t.id === repId;
    return React.createElement("div", {
      key: t.id,
      className: `msa-sh-row ${isRep ? 'rep' : ''}`,
      "data-msa-sheet-row": t.id
    }, React.createElement("button", {
      type: "button",
      className: `msa-sh-use ${onUse ? '' : 'view'} ${hintId === t.id ? 'hint' : ''}`,
      disabled: !can,
      "data-msxm-tech": onUse ? t.id : undefined,
      onClick: () => {
        if (can) onUse(t);
      }
    }, React.createElement(MsaTechName, {
      name: t.name,
      icon: `${isRep ? '★ ' : ''}${msaKindIcon(t)}`
    }), React.createElement(MsaTechGrades, {
      base: t.base
    }), React.createElement("small", {
      className: "p"
    }, Number.isFinite(hp) ? `命中 ${Math.round(hp)}%` : '命中 —', "・ガッツ ", gutsOf ? gutsOf(t) : t.guts, t.base && Number.isFinite(t.base.power) ? `・威力 ${t.base.power}` : !t.base && Number.isFinite(t.power) ? `・威力 ${Math.round(t.power)}` : '', onUse && useNote && !can ? useNote(t) : ''), React.createElement("small", null, "届く ", distOf(t), typeof msxTechMoveTxt === 'function' && msxTechMoveTxt(t) ? `・使ったあと ${msxTechMoveTxt(t)}` : '')), onRep && d != null ? isRep ? React.createElement("span", {
      className: "msa-sh-rep on",
      "data-msa-rep-on": t.id
    }, "★ 代表") : React.createElement("button", {
      type: "button",
      className: "msa-sh-rep",
      "data-msa-rep": t.id,
      onClick: () => onRep(d, t.id)
    }, "☆ 代表にする") : null);
  })));
  return typeof ReactDOM !== 'undefined' && ReactDOM.createPortal && typeof document !== 'undefined' && document.body ? ReactDOM.createPortal(sheetNode, document.body) : sheetNode;
}
const msxManualOpen = (engine, input, choices) => {
  if (!engine || typeof engine.createMatch !== 'function' || !input) return null;
  try {
    const inp = {
      ...input,
      control: {
        A: 'human'
      }
    };
    if (Array.isArray(choices) && choices.length && typeof engine.replay === 'function') {
      const r = engine.replay(inp, choices);
      return r && r.match ? r.match : null;
    }
    return engine.createMatch(inp);
  } catch (e) {
    return null;
  }
};
function useMsxManualMatch(engine, input, choices, key) {
  const [match, setMatch] = useState(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setMatch(msxManualOpen(engine, input, choices));
    setTick(0);
  }, [engine, key]);
  const pick = useCallback(c => {
    if (!match) return false;
    const r = match.choose(c);
    if (r && r.ok) setTick(t => t + 1);
    return !!(r && r.ok);
  }, [match]);
  const toAuto = useCallback(() => {
    if (!match) return;
    match.auto('A');
    setTick(t => t + 1);
  }, [match]);
  const log = match ? match.log.slice() : [];
  return {
    match,
    tick,
    log,
    pending: match ? match.pending() : null,
    done: !!(match && match.done()),
    result: match ? match.result() : null,
    choices: match ? match.choices() : [],
    pick,
    toAuto
  };
}
const msxTechItems = opt => (opt && Array.isArray(opt.tech) ? opt.tech : []).map(t => ({
  ...t,
  id: t.key,
  hit: Number.isFinite(t.p) ? t.p : 0,
  power: Number.isFinite(t.power) ? t.power : 1
}));
function MsxManualBar({
  quick = false,
  opt,
  onPick,
  onAuto,
  busy,
  rep = null,
  onRep = null,
  title = '',
  sheetInit = null,
  look = ''
}) {
  const [sheet, setSheet] = useState(sheetInit);
  const barRef = React.useRef(null);
  useEffect(() => {
    if (!barRef.current || !barRef.current.closest('[data-msc-match]')) msaFitTechNames();
  });
  if (!opt) return null;
  const isHint = c => !!(opt.hint && opt.hint.type === c.type && (c.key == null || opt.hint.key === c.key) && (c.step == null || opt.hint.step === c.step) && (c.to == null || opt.hint.to === c.to));
  const go = c => {
    if (!busy && onPick) onPick(c);
  };
  if (opt.kind === 'enter') {
    return React.createElement("div", {
      className: "msxm",
      "data-msxm": "enter"
    }, React.createElement("style", null, MSX_MANUAL_CSS), React.createElement("div", {
      className: "msxm-h"
    }, "次に出すモンスターを選んでください"), React.createElement("div", {
      className: "msxm-row"
    }, opt.enter.map(x => React.createElement("button", {
      key: x.to,
      type: "button",
      className: "msxm-btn",
      disabled: !x.ok || busy,
      onClick: () => go({
        type: 'enter',
        to: x.to
      })
    }, x.name, React.createElement("small", null, "ライフ ", x.hp, "/", x.maxHp)))));
  }
  const items = msxTechItems(opt);
  const ids = msaRepIds(items, rep);
  const hitAt = (t, d) => Array.isArray(t.pd) && Number.isFinite(t.pd[d]) ? t.pd[d] : t.hit;
  const hintId = opt.hint && opt.hint.type === 'tech' ? opt.hint.key : null;
  const reachN = items.filter(t => t.reach).length;
  const sheetOn = sheet != null && (sheet === 'all' || msaTechsAt(items, sheet).length > 0);
  const sd = sheet === 'all' ? null : sheet;
  const useHere = !busy && (sd == null || sd === opt.dist);
  const maStep = !busy && sd != null && Array.isArray(opt.moveAtk) && Math.abs(sd - opt.dist) === 1 ? sd - opt.dist : 0;
  const maOf = t => maStep ? opt.moveAtk.find(x => x.step === maStep && x.key === t.id) || null : null;
  const maPct = v => Math.round((Number(v) || 0) * 100);
  const ready = quick ? items.filter(t => t.reach && t.ok) : [];
  const best = quick ? msaRepOf(ready.length ? ready : items, opt.dist, hintId) : null;
  const distName = MSX_MANUAL_DIST[opt.dist];
  const aim = best && Number.isInteger(best.moveTo) ? MSX_MANUAL_DIST[best.moveTo] : distName;
  const steps = quick && !best && Array.isArray(opt.moveAtk) ? [...new Set(opt.moveAtk.filter(x => x.ok).map(x => x.to))] : [];
  const step = steps.length === 1 ? steps[0] : null;
  const action = step != null ? MSX_MANUAL_DIST[step] + 'への移動攻撃を選ぶ' : !best ? distName + 'には届かない' : reachN > 1 ? '技を選ぶ' : best.name;
  return React.createElement("div", {
    ref: barRef,
    className: `msxm${busy ? ' busy' : ''}${look === 'c' ? ' c' : ''}`,
    "data-msxm": "act"
  }, React.createElement("style", null, MSX_MANUAL_CSS), React.createElement("div", {
    className: "msxm-top"
  }, React.createElement("span", null, busy ? '相手の番…' : 'あなたの番'), React.createElement("b", null, "間合い ", MSX_MANUAL_DIST[opt.dist]), React.createElement("div", {
    className: "msxm-g"
  }, React.createElement("i", {
    style: {
      width: `${Math.max(0, Math.min(100, opt.guts))}%`
    }
  })), React.createElement("b", null, "ガッツ ", Math.round(opt.guts))), quick ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "msxm-hand"
  }, React.createElement(PlateButton, {
    tone: "orange",
    "data-msxm-ready": best ? best.id : '',
    disabled: busy || step == null && (!best || !best.ok && reachN === 1),
    onClick: () => {
      if (step != null) setSheet(step);else if (reachN > 1) setSheet(opt.dist);else if (best && best.ok) go({
        type: 'tech',
        key: best.id
      });
    }
  }, React.createElement("b", null, busy ? '演出中' : action, !busy && best ? reachN > 1 ? `（${reachN}）` : `　命中${Math.round(best.hit)}%` : ''), React.createElement("small", null, busy ? '次の手を待っています' : step != null ? '相手の次の手のあとに攻撃' : !best ? '移動して間合いを変える' : reachN > 1 ? `${distName}で使える技 ${ready.length} / ${reachN}` : best.ok ? `ガッツ ${opt.guts} → ${opt.guts - best.guts}　間合い ${distName} → ${aim}` : `ガッツ あと${best.need}`)), React.createElement(PlateButton, {
    thin: true,
    "data-msxm-all": true,
    disabled: busy || !items.length,
    onClick: () => setSheet('all')
  }, "全部の技")), React.createElement("div", {
    className: "msxm-ranges",
    "data-msa-dc": "manual"
  }, MSX_MANUAL_DIST.map((name, d) => {
    const t = msaRepOf(items, d, ids[d]);
    const now = opt.dist === d;
    const move = t && Array.isArray(opt.moveAtk) && opt.moveAtk.find(x => x.to === d && x.key === t.id);
    return React.createElement("button", {
      type: "button",
      className: now ? 'now' : '',
      key: name,
      "data-msa-dc-card": d,
      "data-msa-dc-rep": t ? t.id : '',
      disabled: busy || !t,
      onClick: () => setSheet(d)
    }, name, now ? '・今' : move ? '・移動攻撃' : '', React.createElement("small", null, !t ? '技なし' : now ? `命中${Math.round(hitAt(t, d))}%` : move ? `命中${Math.round(move.p)}%` : '届く技'), t && now ? React.createElement("small", null, "ガッツ−", t.guts) : null);
  }))) : React.createElement("div", {
    className: "msxm-sec"
  }, React.createElement("div", {
    className: "msxm-h",
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 6
    }
  }, React.createElement("span", null, look === 'c' ? React.createElement(React.Fragment, null, "自分の技", React.createElement("small", {
    className: "msxm-hn",
    style: {
      marginLeft: 6,
      fontSize: 11,
      fontWeight: 400,
      color: '#cbd5e1'
    }
  }, Array.isArray(opt.moveAtk) ? '隣の間合いの枠は移動攻撃' : '命中はガッツで上下(▲▼)')) : `⚔ 攻撃${reachN ? '(技のカードを押して選ぶ)' : '(この間合いの技なし)'}${Array.isArray(opt.moveAtk) ? '・隣の枠は移動攻撃' : ''}`), items.length ? React.createElement("button", {
    type: "button",
    className: "msxm-all",
    "data-msxm-all": true,
    onClick: () => setSheet('all')
  }, "📜 全部の技(", items.length, ")") : null), React.createElement(MsaDistCards, {
    list: items,
    rep: ids,
    dist: opt.dist,
    guts: opt.guts,
    hitAt: hitAt,
    hintId: hintId,
    busy: busy,
    onOpen: d => setSheet(d),
    dataSide: "manual",
    look: look === 'c' ? '' : look
  })), sheetOn ? React.createElement(MsaTechSheet, {
    title: `${title ? `${title} の` : ''}${sd == null ? `技(${items.length})` : `${MSX_MANUAL_DIST[sd]}の技`}`,
    list: items,
    d: sd,
    dist: opt.dist,
    rep: ids,
    hintId: hintId,
    onUse: useHere ? t => {
      setSheet(null);
      go({
        type: 'tech',
        key: t.id
      });
    } : maStep ? t => {
      setSheet(null);
      go({
        type: 'moveAtk',
        step: maStep,
        key: t.id
      });
    } : null,
    usable: maStep ? t => !!(maOf(t) && maOf(t).ok) : t => t.ok,
    useNote: maStep ? t => {
      const m = maOf(t);
      return !m ? '' : m.need > 0 ? `(あと${m.need})` : '(相手の手のあと)';
    } : t => !t.reach ? '(いまは届かない)' : `(あと${t.need})`,
    hitAt: maStep ? (t, dd) => {
      const m = maOf(t);
      return m ? m.p : hitAt(t, dd);
    } : hitAt,
    gutsOf: maStep ? t => {
      const m = maOf(t);
      return m ? `移動${m.moveGuts}＋技${m.techGuts}${quick && m.ok ? `（${opt.guts}→${opt.guts - m.guts}）` : ''}` : t.guts;
    } : quick ? t => t.ok ? `${t.guts}（${opt.guts}→${opt.guts - t.guts}）` : t.guts : null,
    noteText: maStep ? `移動攻撃: ${MSX_MANUAL_DIST[sd]}へ動いてから撃つ(威力${maPct(opt.moveAtkPow)}%・命中−${maPct(opt.moveAtkHit)})` : null,
    onRep: onRep && sd != null ? (d, id) => onRep(d, id) : null,
    onClose: () => setSheet(null),
    host: "manual"
  }) : null, look === 'c' ? (() => {
    const back = opt.move.find(mv => mv.step > 0);
    const fwd = opt.move.find(mv => mv.step < 0);
    const near = !!(opt.blow && opt.blow.near);
    const mvSub = mv => mv.to < 0 || mv.to > 3 ? '行けない' : `${MSX_MANUAL_DIST[mv.to]}へ${Number.isFinite(mv.guts) ? `・ガッツ−${mv.guts}` : ''}`;
    return React.createElement("div", {
      className: "msxm-ops",
      "data-msxm-ops": true
    }, React.createElement("div", {
      className: "msxm-row cc r3"
    }, back ? React.createElement("button", {
      type: "button",
      "data-msxm-move": back.step,
      className: `msxm-btn ${isHint(back) ? 'hint' : ''}`,
      disabled: !back.ok || busy,
      onClick: () => go({
        type: 'move',
        step: back.step
      })
    }, "◀ 後退", React.createElement("small", null, mvSub(back))) : React.createElement("span", null), React.createElement("button", {
      type: "button",
      "data-msxm-blow": near ? '' : 'far',
      className: `msxm-btn ${near && isHint(opt.blow) ? 'hint' : ''}`,
      disabled: !near || !opt.blow.ok || busy,
      onClick: () => {
        if (near) go({
          type: 'blow'
        });
      }
    }, quick ? '吹き飛ばし' : '💨 吹き飛ばし', React.createElement("small", null, !near ? '零の間合いだけ' : opt.blow.wait ? '相手の手のあと' : `遠へ・ガッツ−${opt.blow.guts}`)), fwd ? React.createElement("button", {
      type: "button",
      "data-msxm-move": fwd.step,
      className: `msxm-btn ${isHint(fwd) ? 'hint' : ''}`,
      disabled: !fwd.ok || busy,
      onClick: () => go({
        type: 'move',
        step: fwd.step
      })
    }, "前進 ▶", React.createElement("small", null, mvSub(fwd))) : React.createElement("span", null)), React.createElement("div", {
      className: "msxm-row cc r2"
    }, React.createElement("button", {
      type: "button",
      className: `msxm-btn ${isHint(opt.guard) ? 'hint' : ''}`,
      disabled: busy,
      onClick: () => go({
        type: 'guard'
      })
    }, quick ? 'ガード' : '🛡 ガード', React.createElement("small", null, "次の番まで守る")), React.createElement("button", {
      type: "button",
      className: `msxm-btn ${isHint(opt.charge) ? 'hint' : ''}`,
      disabled: !opt.charge.ok || busy,
      onClick: () => go({
        type: 'charge'
      })
    }, quick ? 'ためる' : '💪 ためる', React.createElement("small", null, opt.charge.ok && Number.isFinite(opt.charge.add) ? `ガッツ +${opt.charge.add}` : opt.charge.ok ? 'ガッツ回復' : 'ためられない'))));
  })() : React.createElement("div", {
    className: "msxm-sec"
  }, React.createElement("div", {
    className: "msxm-h"
  }, "🛡 防御・↔ 移動・💪 ガッツ回復", opt.moveCost ? `(移動 ガッツ${opt.moveCost})` : ''), React.createElement("div", {
    className: "msxm-row gc"
  }, React.createElement("button", {
    type: "button",
    className: `msxm-btn ${isHint(opt.guard) ? 'hint' : ''}`,
    disabled: busy,
    onClick: () => go({
      type: 'guard'
    })
  }, "🛡 ガード", React.createElement("small", null, "次の自分の手番まで守る")), React.createElement("button", {
    type: "button",
    className: `msxm-btn ${isHint(opt.charge) ? 'hint' : ''}`,
    disabled: !opt.charge.ok || busy,
    onClick: () => go({
      type: 'charge'
    })
  }, "💪 ためる", React.createElement("small", null, opt.charge.ok ? Number.isFinite(opt.charge.add) ? `ガッツ +${opt.charge.add}（${Math.round(opt.guts)}→${opt.charge.after}）` : 'この番は合わせて16回復' : 'ガッツは満タン'))), React.createElement("div", {
    className: "msxm-row r3"
  }, (() => {
    const mvBtn = mv => React.createElement("button", {
      key: mv.step,
      type: "button",
      "data-msxm-move": mv.step,
      className: `msxm-btn ${isHint(mv) ? 'hint' : ''}`,
      disabled: !mv.ok || busy,
      onClick: () => go({
        type: 'move',
        step: mv.step
      })
    }, mv.step < 0 ? '前進 ▶' : '◀ 後退', React.createElement("small", null, mv.to < 0 || mv.to > 3 ? 'これ以上行けない' : Number.isFinite(mv.guts) ? `${MSX_MANUAL_DIST[mv.to]}へ・\u200bガッツ${mv.guts}${mv.ok ? '' : '(足りない)'}` : `${MSX_MANUAL_DIST[mv.to]}へ`));
    const back = opt.move.find(mv => mv.step > 0);
    const fwd = opt.move.find(mv => mv.step < 0);
    const near = !!(opt.blow && opt.blow.near);
    const blow = React.createElement("button", {
      key: "blow",
      type: "button",
      "data-msxm-blow": near ? '' : 'far',
      className: `msxm-btn ${near && isHint(opt.blow) ? 'hint' : ''}`,
      disabled: !near || !opt.blow.ok || busy,
      onClick: () => {
        if (near) go({
          type: 'blow'
        });
      }
    }, "💨 吹き飛ばし", React.createElement("small", null, !near ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "nw"
    }, "零の間合いでのみ"), React.createElement("span", {
      className: "nw"
    }, "使える")) : opt.blow.wait ? '相手の次の手のあと' : React.createElement(React.Fragment, null, React.createElement("span", {
      className: "nw"
    }, "相手の手のあと遠へ・"), React.createElement("span", {
      className: "nw"
    }, `ガッツ${opt.blow.guts}${opt.blow.ok ? '' : '(足りない)'}`))));
    return [back ? mvBtn(back) : null, blow, fwd ? mvBtn(fwd) : null];
  })())), opt.swap.length ? React.createElement("div", {
    className: "msxm-sec"
  }, React.createElement("div", {
    className: "msxm-h"
  }, "🔁 交代", opt.swapWait > 0 ? `(あと${opt.swapWait}手番)` : ''), React.createElement("div", {
    className: "msxm-row"
  }, opt.swap.map(s => React.createElement("button", {
    key: s.to,
    type: "button",
    className: `msxm-btn msxm-swap ${isHint(s) ? 'hint' : ''}`,
    disabled: !s.ok || busy,
    onClick: () => go({
      type: 'swap',
      to: s.to
    })
  }, s.name, React.createElement("small", null, "ライフ ", s.hp, "/", s.maxHp))))) : null, React.createElement("div", {
    className: "msxm-foot"
  }, React.createElement("span", {
    className: "msxm-none"
  }, opt.hint ? '黄色のふちは助手のおすすめ' : ''), onAuto ? React.createElement("button", {
    type: "button",
    className: "msxm-auto",
    onClick: () => !busy && onAuto()
  }, "オートにする") : null));
}
