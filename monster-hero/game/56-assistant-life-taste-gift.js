const ASSISTANT_TASTE_GIFT_KEY = 'mh_assistant_life_taste_gift_v1';
const ATG_ITEM_KEY = 'monplush';
const atgOn = () => {
  try {
    return typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.assistantLifeTaste === true;
  } catch (_) {
    return false;
  }
};
const atgIsPlush = kindOrKey => kindOrKey === ATG_ITEM_KEY;
const atgMonOk = m => typeof m === 'string' && /^\w{2,40}$/.test(m) && typeof ALL_PLAYER_MONSTERS !== 'undefined' && !!ALL_PLAYER_MONSTERS[m];
const atgColorIds = () => typeof MASU_COLOR_SWATCH !== 'undefined' && MASU_COLOR_SWATCH ? Object.keys(MASU_COLOR_SWATCH).filter(c => typeof MASU_COLOR_LABELS === 'undefined' || MASU_COLOR_LABELS[c]) : [];
const atgColorOk = c => typeof c === 'string' && atgColorIds().includes(c);
const atgColorName = c => typeof MASU_COLOR_LABELS !== 'undefined' && MASU_COLOR_LABELS[c] || c;
const atgBase = c => String(c || '').replace(/_light$/, '');
const normalizeAssistantTasteGift = raw => {
  const out = {
    v: 1,
    last: {},
    n: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const last = raw.last && typeof raw.last === 'object' && !Array.isArray(raw.last) ? raw.last : {};
  for (const [aid, x] of Object.entries(last).slice(0, 40)) {
    if (!/^[a-z0-9_]{2,24}$/.test(aid) || !x || typeof x !== 'object') continue;
    out.last[aid] = {
      mon: atgMonOk(x.mon) ? x.mon : '',
      color: typeof x.color === 'string' && /^[a-z_]{2,20}$/.test(x.color) ? x.color : '',
      day: typeof x.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.day) ? x.day : ''
    };
  }
  const n = raw.n && typeof raw.n === 'object' && !Array.isArray(raw.n) ? raw.n : {};
  for (const [aid, v] of Object.entries(n).slice(0, 40)) if (/^[a-z0-9_]{2,24}$/.test(aid) && Number.isFinite(Number(v)) && Number(v) > 0) out.n[aid] = Math.min(99999, Math.floor(Number(v)));
  return out;
};
const ATG_STORE = typeof amgpMakeStore === 'function' ? amgpMakeStore(ASSISTANT_TASTE_GIFT_KEY, normalizeAssistantTasteGift) : null;
const ATG_PICK = {
  by: {},
  subs: new Set()
};
const atgSetPick = (aid, patch) => {
  ATG_PICK.by = {
    ...ATG_PICK.by,
    [aid]: {
      ...(ATG_PICK.by[aid] || {}),
      ...patch
    }
  };
  ATG_PICK.subs.forEach(f => {
    try {
      f(ATG_PICK.by);
    } catch (_) {}
  });
};
const atgFavColors = aid => {
  try {
    const p = (typeof ASSISTANT_MASMON_PLAN !== 'undefined' ? ASSISTANT_MASMON_PLAN : []).find(a => a && a.id === aid);
    return (p && Array.isArray(p.favColors) ? p.favColors : []).map(x => x && x.color).filter(c => typeof c === 'string');
  } catch (_) {
    return [];
  }
};
const atgIsFavColor = (aid, c) => !!c && atgFavColors(aid).some(f => atgBase(f) === atgBase(c));
const atgTier = (aid, m) => {
  try {
    const p = typeof assistantMasmonBasePlanOf === 'function' ? assistantMasmonBasePlanOf(aid) : null;
    if (!p) return 'normal';
    const lin = typeof assistantMasmonLineage === 'function' ? assistantMasmonLineage(m) : null;
    const has = (xs, f) => (Array.isArray(xs) ? xs : []).some(x => x && f(x));
    if (has(p.dislikeMon, x => x.monster === m)) return 'dislike';
    if (has(p.likeMon, x => x.monster === m)) return 'like';
    if (lin && has(p.dislikeMon, x => x.lineage === lin)) return 'dislike';
    if (lin && has(p.likeMon, x => x.lineage === lin)) return 'like';
    return 'normal';
  } catch (_) {
    return 'normal';
  }
};
const atgMonList = aid => {
  const all = typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS ? Object.keys(ALL_PLAYER_MONSTERS) : [];
  let mine = [];
  try {
    const p = typeof assistantMasmonPlanOf === 'function' ? assistantMasmonPlanOf(aid) : null;
    mine = [...(p && p.team || []), ...(p && p.extra || [])].map(x => x && x.monster).filter(m => all.includes(m));
  } catch (_) {
    mine = [];
  }
  return [...new Set([...mine, ...all])];
};
const atgPickOf = aid => {
  const now = ATG_PICK.by[aid] || {};
  const last = ATG_STORE && ATG_STORE.loaded ? ATG_STORE.state.last[aid] || {} : {};
  const list = atgMonList(aid);
  const mon = atgMonOk(now.mon) ? now.mon : atgMonOk(last.mon) ? last.mon : list[0] || '';
  const color = atgColorOk(now.color) ? now.color : atgColorOk(last.color) ? last.color : atgColorIds()[0] || '';
  return {
    mon,
    color
  };
};
const atgMonName = m => typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[m] && ALL_PLAYER_MONSTERS[m].name || m;
const atgFace = m => {
  const x = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[m] : null;
  return x ? x.faceIconUrl || x.iconUrl || '' : '';
};
const assistantLifeTasteGiftHidden = g => !!g && atgIsPlush(g.key) && !atgOn();
const assistantLifeTasteGiftApply = async (who, g, out) => {
  try {
    if (!g || !atgIsPlush(g.key) || !who) return out;
    const {
      mon,
      color
    } = atgPickOf(who);
    if (!atgMonOk(mon)) return out;
    const day = typeof assistantLifeDayKey === 'function' ? assistantLifeDayKey() : '';
    try {
      if (typeof AMT_STORE !== 'undefined' && AMT_STORE && !AMT_STORE.loaded) await AMT_STORE.load();
    } catch (_) {}
    const fav = atgIsFavColor(who, color);
    const changes = [];
    if (typeof assistantLifeTasteBump === 'function') {
      changes.push(...(assistantLifeTasteBump(who, mon, 'gift') || []));
      if (fav) changes.push(...(assistantLifeTasteBump(who, mon, 'color') || []));
    }
    if (ATG_STORE) {
      await ATG_STORE.load();
      const st = ATG_STORE.state;
      ATG_STORE.save({
        ...st,
        last: {
          ...st.last,
          [who]: {
            mon,
            color: atgColorOk(color) ? color : '',
            day
          }
        },
        n: {
          ...st.n,
          [who]: (st.n[who] || 0) + 1
        }
      });
    }
    const tier = atgTier(who, mon);
    const like = tier === 'like' ? 'like' : tier === 'dislike' ? 'bad' : 'mid';
    const item = `${atgMonName(mon)}のぬいぐるみ`;
    const temp = typeof ASSISTANT_LIFE_SOLO_TEMP_LINES !== 'undefined' && ASSISTANT_LIFE_SOLO_TEMP_LINES[who] ? ASSISTANT_LIFE_SOLO_TEMP_LINES[who][like] : null;
    const call = typeof assistantPeerPlayerCall === 'function' ? assistantPeerPlayerCall(who) : 'あなた';
    const lines = temp ? [{
      who,
      e: temp.e || 'happy',
      t: String(temp.t).split('{item}').join(item).split('{name}').join(call)
    }] : out && out.lines || [];
    return out ? {
      ...out,
      lines,
      plush: {
        mon,
        color,
        fav,
        tier
      },
      tasteChanges: changes
    } : out;
  } catch (_) {
    return out;
  }
};
function AssistantLifeTasteGiftPicker({
  who,
  nameOf
}) {
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    const f = () => tick(x => x + 1);
    ATG_PICK.subs.add(f);
    let off = null;
    if (ATG_STORE) {
      ATG_STORE.subs.add(f);
      off = () => ATG_STORE.subs.delete(f);
      void ATG_STORE.load();
    }
    return () => {
      ATG_PICK.subs.delete(f);
      if (off) off();
    };
  }, []);
  const [open, setOpen] = React.useState(false);
  if (!who || !atgOn()) return null;
  const {
    mon,
    color
  } = atgPickOf(who);
  const list = atgMonList(who);
  const cols = atgColorIds();
  const fav = atgIsFavColor(who, color);
  const sw = c => typeof MASU_COLOR_SWATCH !== 'undefined' && MASU_COLOR_SWATCH[c] || '#ccc';
  const name = nameOf ? nameOf(who) : who;
  return React.createElement("div", {
    className: "mt-2 rounded-xl border border-pink-300/40 bg-pink-500/10 p-2",
    "data-assistant-life-plush-picker": who
  }, React.createElement("p", {
    className: "text-[11px] font-black text-pink-100"
  }, "🧸 どのモンスターのぬいぐるみにする？"), React.createElement("button", {
    type: "button",
    "data-assistant-life-plush-open": true,
    "aria-expanded": open,
    onClick: () => setOpen(v => !v),
    className: "mt-1 flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-white/15 bg-slate-900/70 px-2 text-left active:scale-[.98]"
  }, atgFace(mon) ? typeof MonsterFaceImage === 'function' ? React.createElement(MonsterFaceImage, {
    baseId: mon,
    src: (ALL_PLAYER_MONSTERS[mon] || {}).imgUrl || '',
    faceSrc: atgFace(mon),
    alt: "",
    className: "h-9 w-9 shrink-0 rounded-full bg-white/10 object-cover"
  }) : React.createElement("img", {
    src: atgFace(mon),
    alt: "",
    className: "h-9 w-9 shrink-0 rounded-full bg-white/10 object-cover"
  }) : React.createElement("span", {
    className: "grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-[18px]",
    "aria-hidden": "true"
  }, "🧸"), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[13px] font-black text-white",
    "data-assistant-life-plush-mon": mon
  }, atgMonName(mon)), React.createElement("span", {
    className: "shrink-0 text-[11px] font-black text-pink-200"
  }, open ? '閉じる' : '選ぶ')), open && React.createElement("div", {
    className: "mt-1 grid max-h-[220px] grid-cols-5 gap-1 overflow-y-auto rounded-xl bg-slate-950/60 p-1",
    "data-assistant-life-plush-list": true
  }, list.map(m => React.createElement("button", {
    key: m,
    type: "button",
    "data-assistant-life-plush-pick": m,
    "aria-pressed": m === mon,
    onClick: () => {
      atgSetPick(who, {
        mon: m
      });
      setOpen(false);
    },
    className: `flex min-h-[56px] flex-col items-center justify-center rounded-lg border px-0.5 active:scale-95 ${m === mon ? 'border-pink-300 bg-pink-400/25' : 'border-white/10 bg-slate-800/60'}`
  }, atgFace(m) ? typeof MonsterFaceImage === 'function' ? React.createElement(MonsterFaceImage, {
    baseId: m,
    src: (ALL_PLAYER_MONSTERS[m] || {}).imgUrl || '',
    faceSrc: atgFace(m),
    alt: "",
    className: "h-8 w-8 rounded-full object-cover"
  }) : React.createElement("img", {
    src: atgFace(m),
    alt: "",
    className: "h-8 w-8 rounded-full object-cover"
  }) : React.createElement("span", {
    className: "text-[18px]",
    "aria-hidden": "true"
  }, "🧸"), React.createElement("span", {
    className: "mt-0.5 block w-full truncate text-center text-[9.5px] font-black leading-tight text-white"
  }, atgMonName(m))))), React.createElement("p", {
    className: "mt-2 text-[11px] font-black text-pink-100"
  }, "🎀 リボンの色 ", React.createElement("span", {
    className: "text-white",
    "data-assistant-life-plush-color": color
  }, atgColorName(color))), React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-1",
    "data-assistant-life-plush-colors": true
  }, cols.map(c => React.createElement("button", {
    key: c,
    type: "button",
    "data-assistant-life-plush-color-pick": c,
    "aria-pressed": c === color,
    "aria-label": `${atgColorName(c)}のリボン`,
    onClick: () => atgSetPick(who, {
      color: c
    }),
    className: `h-8 w-8 rounded-full border-2 active:scale-90 ${c === color ? 'border-white ring-2 ring-pink-300' : 'border-white/20'}`,
    style: {
      background: sw(c)
    }
  }))), React.createElement("p", {
    className: "mt-1.5 text-[11px] font-bold leading-snug text-slate-300",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "贈ると、", name, "がこのモンスターを少し好きになります。", fav ? React.createElement("b", {
    className: "text-pink-200",
    "data-assistant-life-plush-fav": true
  }, "好きな色のリボンなので、もう少し好きになります。") : '好きな色のリボンだと、もう少し好きになります。'));
}
const assistantLifeLikesViewOf = (id, st) => {
  const S = st || (typeof ASSISTANT_LIFE_GIFT_STORE !== 'undefined' ? ASSISTANT_LIFE_GIFT_STORE.state : null);
  const items = [];
  if (!S || typeof assistantLifeGiftShownLike !== 'function') return {
    items,
    known: 0,
    total: 0,
    like: [],
    bad: []
  };
  const soloOn = typeof assistantLifeSoloOn === 'function' && assistantLifeSoloOn();
  const gifts = [...(typeof assistantLifeGiftKinds === 'function' ? assistantLifeGiftKinds() : []), ...(soloOn && typeof assistantLifeSoloDefs === 'function' ? assistantLifeSoloDefs() : [])].filter(g => g && g.key !== 'monplush').map(g => typeof assistantLifeGiftOf === 'function' ? assistantLifeGiftOf(g.kind) : null).filter(Boolean);
  for (const g of gifts) items.push({
    key: g.key,
    kind: 'gift',
    shown: assistantLifeGiftShownLike(id, g.key, S)
  });
  const furnOn = typeof assistantLifeFurnEnabled === 'function' && assistantLifeFurnEnabled();
  if (furnOn && typeof assistantLifeFurnDefs === 'function') for (const f of assistantLifeFurnDefs()) items.push({
    key: f.key,
    kind: 'furn',
    shown: assistantLifeGiftShownLike(id, f.key, S)
  });
  const known = items.filter(x => x.shown !== 'unknown').length;
  return {
    items,
    known,
    total: items.length,
    like: items.filter(x => x.shown === 'like').map(x => x.key),
    bad: items.filter(x => x.shown === 'bad').map(x => x.key)
  };
};
const MONSUC_FUSE_KEY = 'mh_monsuc_fuse_v1';
const MONSUC_FUSE_LOG = 50;
const MONSUC_MEMORY_MAX = 100;
const monsucFuseOn = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monheroSuccess === true;
let monsucFuseCoreCache = null;
const monsucFuseCore = () => {
  if (monsucFuseCoreCache) return monsucFuseCoreCache;
  try {
    const core = typeof globalThis !== 'undefined' ? globalThis.MONHERO_SUCCESS : null;
    if (!core || typeof core.create !== 'function' || typeof MASMON_CALC === 'undefined') return null;
    monsucFuseCoreCache = core.create({
      calc: MASMON_CALC,
      apt: typeof AMG_APT !== 'undefined' ? AMG_APT : {},
      init: typeof AMG_INIT !== 'undefined' ? AMG_INIT : {},
      atkNames: typeof HERO_ATK_NAMES !== 'undefined' ? HERO_ATK_NAMES : null,
      techs: typeof ASSISTANT_MASMON_TECHS !== 'undefined' ? ASSISTANT_MASMON_TECHS : null,
      monsters: typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS : {},
      lineage: typeof MONSTER_LINEAGE_MAP !== 'undefined' ? MONSTER_LINEAGE_MAP : {},
      types: typeof MONSTER_TYPE_OF !== 'undefined' ? MONSTER_TYPE_OF : {},
      assist: typeof globalThis !== 'undefined' ? globalThis.MONHERO_SUCCESS_ASSIST || null : null
    });
  } catch (_) {
    monsucFuseCoreCache = null;
  }
  return monsucFuseCoreCache;
};
const normalizeMonsucFuse = raw => {
  const out = {
    v: 1,
    seq: 0,
    log: []
  };
  if (!raw || typeof raw !== 'object') return out;
  out.seq = Number.isFinite(raw.seq) ? Math.max(0, Math.floor(raw.seq)) : 0;
  for (const x of (Array.isArray(raw.log) ? raw.log : []).slice(-MONSUC_FUSE_LOG)) {
    if (!x || typeof x !== 'object' || typeof x.child !== 'string') continue;
    out.log.push({
      at: typeof x.at === 'string' ? x.at.slice(0, 16) : '',
      child: x.child.slice(0, 40),
      species: typeof x.species === 'string' ? x.species : '',
      parents: Array.isArray(x.parents) ? x.parents.filter(p => p && typeof p === 'object').slice(0, 2) : []
    });
  }
  return out;
};
const monsucFuseNick = m => m && typeof m.nick === 'string' && m.nick || (typeof ALL_PLAYER_MONSTERS !== 'undefined' && m && ALL_PLAYER_MONSTERS[m.species] || {}).name || '';
const monsucFuseSpName = sp => (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[sp] || {}).name || sp || '';
const monsucBoxMons = box => box && Array.isArray(box.mons) ? box.mons.filter(m => m && typeof m === 'object' && typeof m.id === 'string') : [];
const monsucFuseApply = (box, plan, at) => {
  if (!plan || !plan.ok || !box || typeof box !== 'object') return null;
  const mons = monsucBoxMons(box);
  if (mons.some(m => m.id === plan.child.id)) return null;
  const ids = plan.child.parents.slice();
  if (!ids.every(id => mons.some(m => m.id === id))) return null;
  const gone = mons.filter(m => ids.includes(m.id));
  const parentAt = id => gone.find(m => m.id === id) || {};
  const colors = plan.child.species === parentAt(ids[0]).species ? parentAt(ids[0]).colors || null : null;
  const child = {
    ...plan.child,
    colors,
    rank: null,
    score: 0,
    loy: 0,
    pop: 0,
    fav: [],
    coach: null,
    endAt: null,
    paid: false,
    over: null,
    assists: [],
    titles: [],
    from: null,
    bornAt: at || ''
  };
  const memory = [...(Array.isArray(box.memory) ? box.memory : []), ...ids.map(parentAt).map(m => ({
    nick: monsucFuseNick(m),
    species: m.species,
    rank: typeof m.rank === 'string' ? m.rank : null,
    gen: Number.isFinite(m.gen) ? m.gen : 1,
    at: at || ''
  }))].slice(-MONSUC_MEMORY_MAX);
  return {
    ...box,
    mons: [...mons.filter(m => !ids.includes(m.id)), child],
    memory
  };
};
let monsucFuseBusy = false;
const monsucFuse = async ({
  box,
  saveBox: saveBox0,
  onSave,
  readBox,
  mainId,
  matId,
  locked,
  suc,
  at,
  io
}) => {
  const SUC = suc || monsucFuseCore();
  const saveBox = typeof saveBox0 === 'function' ? saveBox0 : onSave;
  if (!SUC || typeof saveBox !== 'function') return 'まだ使えません';
  if (monsucFuseBusy) return '合体しています';
  const lock = new Set(Array.isArray(locked) ? locked : []);
  if (lock.has(mainId) || lock.has(matId)) return '育成中の編成・貸し出し中・育成中のモンスターは合体に使えません';
  const mons = monsucBoxMons(box);
  const main = mons.find(m => m.id === mainId);
  const mat = mons.find(m => m.id === matId);
  const plan = SUC.fusePlan(main, mat);
  if (!plan.ok) return plan.why;
  if (mons.some(m => m.id === plan.child.id)) return 'この2体はもう合体しています';
  const get = io && io.get || (typeof storeGet === 'function' ? storeGet : null);
  const set = io && io.set || (typeof storeSet === 'function' ? storeSet : null);
  if (!get || !set) return 'まだ使えません';
  monsucFuseBusy = true;
  try {
    const day = at || (() => {
      try {
        const d = new Date(Date.now() + 9 * 3600 * 1000);
        return d.toISOString().slice(0, 16).replace('T', ' ');
      } catch (_) {
        return '';
      }
    })();
    let cur = box;
    if (typeof readBox === 'function') {
      try {
        const r = await readBox();
        if (r && typeof r === 'object' && Array.isArray(r.mons)) cur = r;
      } catch (_) {}
    }
    const fresh = monsucBoxMons(cur);
    if (fresh.some(m => m.id === plan.child.id)) return 'この2体はもう合体しています';
    if (![mainId, matId].every(id => fresh.some(m => m.id === id))) return 'マスモンボックスが変わりました。選び直してください';
    const next = monsucFuseApply(cur, plan, day);
    if (!next) return 'この2体はもう合体しています';
    let raw = null;
    try {
      raw = await get(MONSUC_FUSE_KEY, null, false);
    } catch (_) {}
    const fs = normalizeMonsucFuse(raw);
    const rec = {
      at: day,
      child: plan.child.id,
      species: plan.child.species,
      parents: [main, mat].map(m => JSON.parse(JSON.stringify(m)))
    };
    let logged = false;
    try {
      logged = await set(MONSUC_FUSE_KEY, {
        ...fs,
        seq: fs.seq + 1,
        log: [...fs.log, rec].slice(-MONSUC_FUSE_LOG)
      }, false);
    } catch (_) {
      logged = false;
    }
    if (logged !== true) return '保存できませんでした。2体ともそのままです';
    let saved = false;
    try {
      saved = await saveBox(next);
    } catch (_) {
      saved = false;
    }
    if (saved !== true) return '保存できませんでした。2体ともそのままです';
    return true;
  } finally {
    monsucFuseBusy = false;
  }
};
const MONSUC_FUSE_SLOT_CSS = `
[data-monsuc-fuse] .mfz-slots{display:flex;align-items:flex-start;justify-content:center;gap:6px;margin-top:6px;flex:none}
[data-monsuc-fuse] .mfz-slot{width:min(34vw,128px);display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px;border-radius:12px;border:2px solid transparent}
[data-monsuc-fuse] .mfz-slot.now{border-color:#f0abfc;background:#4a044e66}
[data-monsuc-fuse] .mfz-slot .mcd{width:100%}
[data-monsuc-fuse] .mfz-lb{font-size:13px;font-weight:900;color:#f5d0fe}
[data-monsuc-fuse] .mfz-d{font-size:11px;font-weight:800;color:#cbd5e1;text-align:center;line-height:1.3}
[data-monsuc-fuse] .mfz-x{align-self:center;font-size:22px;font-weight:900;color:#f0abfc;margin-top:18px}
[data-monsuc-fuse] .mfz-sm .mfz-slot{width:min(24vw,92px)}[data-monsuc-fuse] .mfz-sm .mfz-x{margin-top:12px}
@media (max-height:520px){[data-monsuc-fuse] .mfz-slot{width:88px}[data-monsuc-fuse] .mfz-d{display:none}}
`;
function MonsucFuseSheet({
  box,
  saveBox,
  onSave,
  readBox,
  locked = [],
  lockWhy = null,
  onDone,
  onClose,
  suc = null,
  keepNote = '',
  keptOf = null,
  onName = null
}) {
  const SUC = suc || monsucFuseCore();
  const [mainId, setMain] = React.useState(null);
  const [matId, setMat] = React.useState(null);
  const [sure, setSure] = React.useState(0);
  const [nm, setNm] = React.useState('');
  const [nmErr, setNmErr] = React.useState('');
  const [named, setNamed] = React.useState(null);
  const [show, setShow] = React.useState(null);
  const [err, setErr] = React.useState('');
  const [done, setDone] = React.useState(null);
  const [ready, setReady] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [fq, setFq] = React.useState('');
  const [fsort, setFsort] = React.useState('new');
  const lock = new Set(Array.isArray(locked) ? locked : []);
  const mons = monsucBoxMons(box);
  const usable = mons.filter(m => m.raised === true && !lock.has(m.id));
  const lockedRaised = mons.filter(m => m.raised === true && lock.has(m.id));
  const lockedEl = lockedRaised.length ? React.createElement("details", {
    className: "mt-2 shrink-0 rounded-xl border border-white/10 bg-slate-800/60 px-2 py-1",
    "data-monsuc-fuse-locked": true
  }, React.createElement("summary", {
    className: "flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 text-[11px] font-black text-slate-300"
  }, React.createElement("span", null, "🔒 いまは合体に使えないモンスター ", lockedRaised.length, "体"), React.createElement("span", {
    className: "text-[10px] text-slate-400"
  }, "わけを見る ▼")), React.createElement("div", {
    style: {
      maxHeight: '28vh',
      overflowY: 'auto',
      overscrollBehavior: 'contain'
    }
  }, lockedRaised.map(m => React.createElement("p", {
    key: m.id,
    className: "mt-0.5 text-[10.5px] font-bold text-slate-400",
    "data-monsuc-fuse-locked-mon": m.id,
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, monsucFuseNick(m), "：", lockWhy && typeof lockWhy[m.id] === 'string' && lockWhy[m.id] || '育成中の編成・貸し出し中のモンスターは使えません')), lockedRaised.some(m => lockWhy && lockWhy[m.id] && lockWhy[m.id].includes('編成')) ? React.createElement("p", {
    className: "mt-0.5 text-[10px] font-bold text-slate-500"
  }, "育成が終わると使えるようになります") : null)) : null;
  const usableF = fq.trim() && typeof msxMatchQ === 'function' ? usable.filter(m => msxMatchQ(fq, monsucFuseNick(m), monsucFuseSpName(m.species))) : usable;
  const usableS = typeof msxMmSorted === 'function' ? msxMmSorted(usableF, fsort) : usableF;
  const main = mons.find(m => m.id === mainId) || null;
  const mat = mons.find(m => m.id === matId) || null;
  const plan = SUC && main && mat ? SUC.fusePlan(main, mat) : null;
  const cardM = m => ({
    species: m.species,
    nick: monsucFuseNick(m),
    colors: Array.isArray(m.colors) ? m.colors : [],
    awake: m.awake,
    lv: m.lv,
    grade: m.grade || m.rank || '',
    fav: Array.isArray(m.fav) ? m.fav : []
  });
  const other = main || null;
  const cands = usableS.filter(m => !(other && m.id === other.id) && !(mat && m.id === mat.id));
  const slot = (k, lb, m, d) => React.createElement("div", {
    className: `mfz-slot${(k === 'main' ? !main : main && !mat) ? ' now' : ''}`,
    key: k
  }, React.createElement("b", {
    className: "mfz-lb"
  }, lb), typeof MonsucMonCard === 'function' ? React.createElement(MonsucMonCard, {
    size: "m",
    m: m ? cardM(m) : null,
    empty: "?",
    onClick: m ? () => {
      if (k === 'main') {
        setMain(null);
        setMat(null);
      } else setMat(null);
      setSure(0);
      setErr('');
    } : null,
    attrs: {
      'data-monsuc-fuse-slot': k,
      'aria-label': m ? `${lb}を選び直す` : `${lb}(まだ選んでいません)`
    }
  }) : null, React.createElement("small", {
    className: "mfz-d"
  }, m ? '押すと選び直す' : d));
  const slots = React.createElement("div", {
    className: "mfz-slots",
    "data-monsuc-fuse-slots": true
  }, React.createElement("style", null, MONSUC_FUSE_SLOT_CSS), slot('main', '主の親', main, '種類・主血統'), React.createElement("span", {
    className: "mfz-x",
    "aria-hidden": "true"
  }, "＋"), slot('mat', '副の親', mat, '副血統'));
  const howTo = React.createElement("div", {
    className: "mt-2 rounded-xl border border-white/15 bg-slate-800/80 p-3 text-[12px] font-bold text-slate-200",
    "data-monsuc-fuse-none": true,
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, React.createElement("p", {
    className: "text-[13px] font-black text-white"
  }, "いま合体に使えるマスモン: ", usable.length, "体"), React.createElement("p", {
    className: "mt-1"
  }, "合体には、育成を最後まで終えたマスモンが2体いります。", lockedRaised.length ? '育成中の編成に入っている・貸し出し中・育成中のモンスターは使えません(下の🔒)。' : ''), React.createElement("p", {
    className: "mt-2 text-[12.5px] font-black text-fuchsia-200"
  }, "合体のしかた"), React.createElement("p", {
    className: "mt-0.5"
  }, "① 主の親を選ぶ(生まれるモンスターの種類と主血統)"), React.createElement("p", null, "② 副の親を選ぶ(副血統)"), React.createElement("p", null, "③ 生まれるモンスターの見通しを見て「合体する」"), React.createElement("p", {
    className: "mt-1 text-slate-300"
  }, "2体はマスモンボックスからいなくなり、まだ育てていない新しいマスモンが1体生まれます"));
  const names = SUC ? SUC.STAT_NAMES : {};
  const keys = SUC ? SUC.KEYS : [];
  const sum = st => keys.reduce((a, k) => a + (Number(st && st[k]) || 0), 0);
  const card = (m, on, tone) => React.createElement("button", {
    key: m.id,
    type: "button",
    onClick: on,
    "data-monsuc-fuse-pick": m.id,
    className: `mt-1.5 flex min-h-[48px] w-full items-center gap-2 rounded-xl border px-2 text-left ${tone}`
  }, typeof amgpMonIcon === 'function' ? amgpMonIcon(m.species) : null, React.createElement("span", {
    className: "min-w-0 flex-1 text-[12px] font-black"
  }, monsucFuseNick(m), " ", React.createElement("small", {
    className: "text-[10px] text-slate-300"
  }, monsucFuseSpName(m.species), m.rank ? ` ・ ランク ${m.rank}` : '', " ・ ", Number.isFinite(m.gen) ? m.gen : 1, "代目"), React.createElement("small", {
    className: "block text-[10px] text-slate-300"
  }, "6能力の合計 ", sum(m.st))));
  const go = async () => {
    if (!ready || busy || !plan || !plan.ok) return;
    if (sure < 1) {
      setSure(1);
      setReady(false);
      setTimeout(() => setReady(true), 800);
      return;
    }
    setBusy(true);
    const r = await monsucFuse({
      box,
      saveBox,
      onSave,
      readBox,
      mainId: main.id,
      matId: mat.id,
      locked,
      suc: SUC
    });
    setBusy(false);
    if (r === true) {
      setShow({
        a: main.species,
        b: mat.species,
        child: plan.child.species,
        name: monsucFuseSpName(plan.child.species)
      });
      setDone({
        child: plan.child,
        lost: [monsucFuseNick(main), monsucFuseNick(mat)]
      });
      setNm(typeof plan.child.nick === 'string' ? plan.child.nick : '');
      setNmErr('');
      setNamed(null);
      setErr('');
      if (typeof onDone === 'function') onDone(plan.child);
    } else {
      setErr(r);
      setSure(0);
    }
  };
  return React.createElement("div", {
    className: "fixed inset-0 z-[90] flex items-end justify-center bg-black/80",
    "data-monsuc-fuse": true
  }, React.createElement("div", {
    className: "w-full max-w-md rounded-t-3xl border-t-2 border-fuchsia-300/70 bg-slate-900 p-3 pb-6 text-white shadow-[0_-10px_36px_rgba(0,0,0,.55)]",
    style: {
      maxHeight: '92dvh',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      paddingBottom: 'max(24px, var(--mh-sa-bottom))'
    }
  }, React.createElement("p", {
    className: "text-[16px] font-black"
  }, "合体する"), show ? React.createElement(MonsucFuseShow, {
    a: show.a,
    b: show.b,
    child: show.child,
    childName: show.name,
    onDone: () => setShow(null)
  }) : null, !SUC ? React.createElement("p", {
    className: "mt-2 text-[11px] font-bold text-slate-400"
  }, "まだ使えません") : done ? React.createElement("div", {
    style: {
      overflowY: 'auto',
      minHeight: 0,
      flex: '1 1 auto'
    }
  }, React.createElement("div", {
    className: "mt-2 rounded-xl bg-fuchsia-950 p-3",
    "data-monsuc-fuse-done": true
  }, React.createElement("p", {
    className: "msx-pop text-center text-[26px] font-black text-fuchsia-200",
    "data-monsuc-fuse-stamp": true
  }, "合体完了!"), React.createElement("p", {
    className: "flex items-center gap-2 text-[14px] font-black"
  }, typeof amgpMonIcon === 'function' ? amgpMonIcon(done.child.species) : null, monsucFuseSpName(done.child.species), "が生まれました(", done.child.gen, "代目)"), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-200"
  }, "マスモンボックスに入りました。まだ育てていないので、このまま育成を始められます"), React.createElement("small", {
    className: "mt-1 block text-[11px] font-bold text-slate-300",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, (() => {
    const k = typeof keptOf === 'function' ? keptOf() : null;
    return k === 0 ? `${done.lost.join('と')}は、メモリアルモンスターがいっぱいなので、メモリアルモンスターには残りませんでした。思い出に名前・ランク・代が残ります` : k === 1 ? `${done.lost.join('と')}のうち1体は、メモリアルモンスターとして残ります。思い出の記録(名前・ランク・代)も残ります` : `${done.lost.join('と')}は、メモリアルモンスターとして残ります。思い出の記録(名前・ランク・代)も残ります`;
  })())), typeof onName === 'function' ? React.createElement("div", {
    className: "mt-2 rounded-xl border border-amber-300/60 bg-amber-950/40 p-3",
    "data-monsuc-fuse-name": true
  }, React.createElement("p", {
    className: "text-[13px] font-black"
  }, "生まれたモンスターに名前をつけましょう"), React.createElement("p", {
    className: "mt-0.5 text-[10.5px] font-bold text-slate-300",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "育成を始めるときも、この名前が入っています。", '\u200b', "そこで変えることもできます"), named ? React.createElement("p", {
    className: "mt-2 text-[13px] font-black text-amber-200",
    "data-monsuc-fuse-named": true
  }, "「", named, "」と名づけました") : React.createElement(React.Fragment, null, React.createElement("input", {
    type: "text",
    value: nm,
    maxLength: 8,
    placeholder: monsucFuseSpName(done.child.species).slice(0, 8),
    onChange: e => {
      setNm(e.target.value.slice(0, 8));
      setNmErr('');
    },
    "data-monsuc-fuse-nameinput": true,
    className: "mt-2 w-full rounded-lg bg-slate-800 px-3 py-2 text-[14px] font-black text-white"
  }), React.createElement("small", {
    className: "mt-0.5 block text-[10px] font-bold text-slate-400"
  }, (nm || '').length, " / 8文字"), nmErr && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-rose-200",
    "data-monsuc-fuse-nameerr": true
  }, nmErr), React.createElement("button", {
    type: "button",
    "data-monsuc-fuse-namego": true,
    onClick: async () => {
      const r = await onName(done.child.id, nm || monsucFuseSpName(done.child.species).slice(0, 8), Array.isArray(done.child.colors) ? done.child.colors : []);
      if (r && r.ok) {
        setNamed(r.mon && r.mon.nick ? r.mon.nick : nm);
        setNmErr('');
      } else setNmErr(r && r.why === 'name' ? 'その名前は使えません。ほかの名前にしてね' : '名前を保存できませんでした');
    },
    className: "mt-2 min-h-[44px] w-full text-center rounded-xl bg-amber-400 text-[14px] font-black text-slate-900"
  }, "この名前にする"))) : null, React.createElement("button", {
    type: "button",
    onClick: onClose,
    "data-mhl-sheet-close": true,
    className: "mt-3 min-h-[44px] w-full text-center rounded-xl bg-slate-700 text-[13px] font-black"
  }, "閉じる")) : !(main && mat) ? React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      flex: '1 1 auto',
      overflowY: 'auto',
      overscrollBehavior: 'contain'
    }
  }, slots, usable.length < 2 ? howTo : React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-1.5 text-[12px] font-bold text-slate-200",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, !main ? '主の親を選んでください。生まれるモンスターの主血統と種類は、主の親で決まります' : '副の親を選んでください。生まれるモンスターの副血統は、副の親で決まります'), typeof MsxPickTools === 'function' ? React.createElement(MsxPickTools, {
    q: fq,
    onQ: setFq,
    sorts: typeof MSX_MM_SORTS !== 'undefined' ? MSX_MM_SORTS : null,
    sort: fsort,
    onSort: setFsort,
    count: cands.length,
    total: usable.length - (other ? 1 : 0)
  }) : null, React.createElement("div", {
    style: {
      flex: '1 0 auto'
    },
    "data-monsuc-fuse-cands": true
  }, typeof MonsucMonCard === 'function' ? React.createElement(MonsucCardGrid, {
    size: "s"
  }, cands.map(m => React.createElement(MonsucMonCard, {
    key: m.id,
    size: "s",
    m: cardM(m),
    onClick: () => main ? setMat(m.id) : setMain(m.id),
    attrs: {
      'data-monsuc-fuse-pick': m.id,
      'aria-label': `${monsucFuseNick(m)}を${main ? '副の親' : '主の親'}にする`
    }
  }))) : cands.map(m => card(m, () => main ? setMat(m.id) : setMain(m.id), 'border-white/15 bg-slate-800')), !cands.length ? React.createElement("p", {
    className: "mt-2 text-[12px] font-bold text-slate-300"
  }, fq.trim() ? '検索に当てはまるモンスターがいません' : 'ほかに選べるモンスターがいません') : null)), lockedEl) : plan && plan.ok ? React.createElement("div", {
    style: {
      overflowY: 'auto',
      minHeight: 0,
      flex: '1 1 auto'
    }
  }, React.createElement("div", {
    className: "mfz-sm"
  }, slots), React.createElement("p", {
    className: "mt-1.5 text-[12px] font-black text-slate-200"
  }, "生まれるモンスターの見通し"), React.createElement("div", {
    className: "mt-1 flex items-center gap-3 rounded-xl border border-amber-300/60 bg-amber-950/40 p-2",
    "data-monsuc-fuse-child": plan.child.species
  }, typeof MonsucMonCard === 'function' ? React.createElement("span", {
    style: {
      width: 'min(30vw,112px)',
      flex: 'none'
    }
  }, React.createElement(MonsucMonCard, {
    size: "m",
    m: {
      species: plan.child.species,
      colors: Array.isArray(plan.child.colors) ? plan.child.colors : []
    }
  })) : typeof amgpMonIcon === 'function' ? amgpMonIcon(plan.child.species) : null, React.createElement("p", {
    className: "text-[16px] font-black text-amber-100",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "新しいマスモンが生まれます", React.createElement("small", {
    className: "block text-[12px] font-bold text-slate-200"
  }, plan.child.gen, "代目・まだ育てていないマスモン"), React.createElement("small", {
    className: "mt-1 block text-[12px] font-bold text-slate-200"
  }, "成長の型: ", typeof MASMON_CALC !== 'undefined' && MASMON_CALC.typeOf ? MASMON_CALC.typeOf(plan.child.gt).name : ''))), React.createElement("div", {
    className: "mt-1 rounded-xl border-2 border-rose-400 bg-rose-950/70 p-2",
    "data-monsuc-fuse-lose": true
  }, React.createElement("p", {
    className: "text-[12px] font-black text-rose-100",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, monsucFuseNick(main), "と", monsucFuseNick(mat), "は、マスモンボックスからいなくなります。", keepNote ? keepNote : '元に戻せません'), !keepNote ? React.createElement("p", {
    className: "mt-0.5 text-[10.5px] font-bold text-rose-200"
  }, "思い出に名前・ランク・代が残ります") : keepNote.includes('思い出') ? null : React.createElement("p", {
    className: "mt-0.5 text-[10.5px] font-bold text-rose-200",
    "data-monsuc-fuse-keep": true
  }, "思い出の記録(名前・ランク・代)もそのまま残ります")), React.createElement("div", {
    className: "mt-1 rounded-xl bg-slate-800 p-2",
    "data-monsuc-fuse-plan": true
  }, React.createElement("p", {
    className: "mb-1 text-[11px] font-bold text-slate-300",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, "初めの能力に上乗せが付きます。2体ともに強いほど大きくなります"), React.createElement("p", {
    className: "flex justify-between text-[10.5px] font-bold text-slate-400"
  }, React.createElement("span", null, "能力"), React.createElement("span", null, "上乗せのあと・上乗せ分")), keys.map(k => React.createElement("p", {
    key: k,
    className: "flex justify-between text-[12px] font-black"
  }, React.createElement("span", null, names[k]), React.createElement("span", null, React.createElement("b", {
    className: "text-amber-200"
  }, plan.child.st[k]), " ", React.createElement("b", {
    className: "ml-1 inline-block min-w-[3.4em] rounded-md bg-fuchsia-500/30 px-1 text-right text-[13px] text-fuchsia-100"
  }, "+", plan.add[k]))))), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-200",
    "data-monsuc-fuse-techs": true
  }, "受け継ぐ技: ", plan.child.techs.length ? plan.child.techs.map(t => {
    const x = SUC.techsOf(plan.child.species).find(y => y.id === t);
    return x ? x.name : t;
  }).join('・') + '(熟練は 0 から)' : 'なし'), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-200",
    "data-monsuc-fuse-apt": true
  }, "受け継ぐ間合い適性: ", Array.isArray(plan.child.aptBase) && plan.child.aptBase.some(n => n > 0) ? plan.child.aptBase.map((n, i) => n > 0 ? `${['零', '近', '中', '遠'][i]} +${n}段` : null).filter(Boolean).join('・') : 'なし'), err && React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-rose-200",
    "data-monsuc-fuse-err": true
  }, err)) : React.createElement("p", {
    className: "mt-2 text-[11px] font-bold text-slate-400",
    "data-monsuc-fuse-err": true
  }, plan && plan.why || 'この2体では合体できません'), !done && SUC && main && mat && plan && plan.ok ? React.createElement("div", {
    className: "mt-2 grid shrink-0 gap-2",
    style: {
      gridTemplateColumns: '1fr 2fr'
    },
    "data-monsuc-fuse-foot": true
  }, React.createElement(PlateButton, {
    thin: true,
    onClick: onClose,
    "data-mhl-sheet-close": true,
    style: {
      minHeight: 48
    }
  }, "キャンセル"), React.createElement(PlateButton, {
    tone: sure ? 'danger' : 'orange',
    onClick: go,
    disabled: !ready || busy,
    "data-monsuc-fuse-go": sure,
    "data-monsuc-fuse-ready": ready ? 1 : 0
  }, busy ? '合体しています…' : sure ? '本当に合体する' : '合体する')) : !done && React.createElement("button", {
    type: "button",
    onClick: onClose,
    "data-mhl-sheet-close": true,
    className: "mt-2 min-h-[44px] w-full text-center rounded-xl bg-slate-700 text-[13px] font-black"
  }, "キャンセル")));
}
const MONSUC_FUSE_STEPS = Object.freeze([1500, 1500, 700]);
const monsucFuseImg = sp => {
  try {
    if (typeof msxMonImg === 'function') {
      const u = msxMonImg(sp);
      if (u) return u;
    }
    const m = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[sp] : null;
    return m && (m.imgUrl || m.iconUrl) || '';
  } catch (e) {
    return '';
  }
};
const monsucFuseCalm = () => {
  try {
    if (typeof msxFxCalm === 'function' && msxFxCalm()) return true;
  } catch (e) {}
  try {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {
    return false;
  }
};
const MONSUC_FUSE_CSS = `
.mf-show{position:fixed;inset:0;z-index:95;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,#4c1d95 0,#1e1b4b 55%,#0b0920 100%);color:#fff}
.mf-show .bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.35}
.mf-head{position:absolute;left:50%;top:9%;transform:translateX(-50%);padding:6px 16px;border-radius:12px;background:rgba(15,23,42,.72);font-weight:900;font-size:16px;text-align:center;max-width:92vw;white-space:nowrap;box-shadow:0 0 0 2px rgba(240,171,252,.8)}
.mf-head small{display:block;font-size:11px;color:#f5d0fe;font-weight:800}
.mf-stage{position:absolute;left:0;right:0;top:20%;bottom:22%}
.mf-mon{position:absolute;bottom:14%;height:58%;max-width:min(40%,260px);object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5));transition:left 1.2s ease-in,right 1.2s ease-in,transform 1.2s ease-in,opacity .5s}
.mf-mon.a{left:max(6%,calc(50% - 300px))}.mf-mon.b{right:max(6%,calc(50% - 300px))}/* 広い画面でも2体を真ん中寄りに(窓-37) */
.mf-show.st0 .mf-mon.a{left:max(6%,calc(50% - 300px));animation:mfBobA 1.1s ease-in-out infinite}.mf-show.st0 .mf-mon.b{right:max(6%,calc(50% - 300px));animation:mfBobB 1.1s ease-in-out infinite}
.mf-show.st1 .mf-mon.a{left:calc(50% - 20%);transform:scale(.35);opacity:.25}.mf-show.st1 .mf-mon.b{right:calc(50% - 20%);transform:scale(.35);opacity:.25}
.mf-show.st2 .mf-mon,.mf-show.st3 .mf-mon{display:none}
.mf-stone{position:absolute;left:50%;bottom:26%;width:44%;max-width:210px;aspect-ratio:1/1;transform:translateX(-50%);animation:mfShake .18s linear infinite}
.mf-stone img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45))}
.mf-stone i{position:absolute;inset:-20%;border-radius:50%;background:radial-gradient(circle,rgba(250,232,255,.95),rgba(232,121,249,.5) 40%,rgba(232,121,249,0) 70%);animation:mfGlow .8s ease-in-out infinite alternate}
.mf-flash{position:absolute;inset:0;z-index:3;background:#fff;animation:mfFlash .7s ease-out forwards;pointer-events:none}
.mf-child{position:absolute;left:50%;bottom:20%;height:48%;max-width:70%;object-fit:contain;transform:translateX(-50%);animation:mfPop .7s cubic-bezier(.2,1.4,.4,1) both;filter:drop-shadow(0 6px 12px rgba(0,0,0,.5))}
.mf-next{position:relative;z-index:2;margin:0 16px 22px;min-height:48px;width:calc(100% - 32px);max-width:380px;border-radius:14px;background:#d946ef;color:#fff;font-size:15px;font-weight:900;display:flex;align-items:center;justify-content:center;text-align:center} /* 字を真ん中に(合体中…が左へ寄っていた・r1115-202) */
.mf-next:disabled{opacity:.4}
.mf-show.calm .mf-stone,.mf-show.calm .mf-stone i,.mf-show.calm .mf-child,.mf-show.calm .mf-mon{animation:none}
@keyframes mfBobA{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
@keyframes mfBobB{0%,100%{transform:translateY(-8px)}50%{transform:translateY(0)}}
@keyframes mfShake{0%{transform:translateX(-50%) rotate(0)}25%{transform:translateX(calc(-50% - 3px)) rotate(-2deg)}75%{transform:translateX(calc(-50% + 3px)) rotate(2deg)}100%{transform:translateX(-50%) rotate(0)}}
@keyframes mfGlow{from{opacity:.55;transform:scale(.92)}to{opacity:1;transform:scale(1.1)}}
@keyframes mfFlash{from{opacity:1}to{opacity:0}}
@keyframes mfPop{from{opacity:0;transform:translateX(-50%) scale(.3)}to{opacity:1;transform:translateX(-50%) scale(1)}}
@media (prefers-reduced-motion: reduce){.mf-stone,.mf-stone i,.mf-child,.mf-mon{animation:none}}
`;
let monsucFuseCssDone = false;
const monsucFuseEnsureCss = () => {
  if (monsucFuseCssDone || typeof document === 'undefined') return;
  monsucFuseCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-monsuc-fuse-css', '1');
  el.textContent = MONSUC_FUSE_CSS;
  document.head.appendChild(el);
};
function MonsucFuseShow({
  a,
  b,
  child,
  childName,
  onDone
}) {
  monsucFuseEnsureCss();
  const calm = monsucFuseCalm();
  const [st, setSt] = React.useState(0);
  React.useEffect(() => {
    if (st >= 3) return undefined;
    const id = setTimeout(() => setSt(n => Math.min(3, n + 1)), calm ? 400 : MONSUC_FUSE_STEPS[st]);
    return () => clearTimeout(id);
  }, [st]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(st === 1 ? [['awQi', 0]] : st === 2 ? [['awFlash', 0]] : st === 3 && !calm ? [['awKira', 0]] : [], [st]);
  const stone = typeof DISC_STONE_BASE === 'string' ? DISC_STONE_BASE : 'images/disc-icons/disc-stone-base.PNG';
  return React.createElement("div", {
    className: `mf-show st${st}${calm ? ' calm' : ''}`,
    "data-monsuc-fuse-show": st,
    onClick: () => {
      if (st < 3) setSt(n => Math.min(3, n + 1));
    }
  }, React.createElement("img", {
    className: "bgimg",
    src: "images/story-bg/monhero_plaza.jpg",
    alt: ""
  }), React.createElement("div", {
    className: "mf-head"
  }, React.createElement("small", null, "合体"), React.createElement("span", {
    style: {
      display: 'block',
      whiteSpace: 'nowrap'
    }
  }, st >= 3 ? `${childName}が生まれた!` : st >= 1 ? '2体の力が円盤石に集まっていく…' : '2体が1つになっていく…')), React.createElement("div", {
    className: "mf-stage"
  }, React.createElement("img", {
    className: "mf-mon a",
    src: monsucFuseImg(a),
    alt: ""
  }), React.createElement("img", {
    className: "mf-mon b",
    src: monsucFuseImg(b),
    alt: ""
  }), st === 1 || st === 2 ? React.createElement("span", {
    className: "mf-stone",
    "aria-hidden": "true"
  }, React.createElement("img", {
    src: stone,
    alt: ""
  }), React.createElement("i", null)) : null, st >= 3 ? React.createElement("img", {
    className: "mf-child",
    src: monsucFuseImg(child),
    alt: ""
  }) : null), st === 2 ? React.createElement("span", {
    className: "mf-flash",
    "aria-hidden": "true"
  }) : null, st >= 3 ? React.createElement("button", {
    type: "button",
    className: "mf-next",
    onClick: e => {
      e.stopPropagation();
      onDone();
    },
    "data-monsuc-fuse-show-next": true
  }, "次へ ▶") : null, typeof MsxFxSkip === 'function' ? React.createElement(MsxFxSkip, {
    show: st < 3,
    onSkip: () => setSt(3),
    attrs: {
      'data-monsuc-fuse-skip': 1
    }
  }) : null);
}
const MONSUC_SHOP_OFFERS = Object.freeze([{
  itemId: 'oil',
  cost: 75
}, {
  itemId: 'herb',
  cost: 75
}, {
  itemId: 'band',
  cost: 225
}, {
  itemId: 'mag',
  cost: 225
}, {
  itemId: 'hachi',
  cost: 225
}, {
  itemId: 'omamori',
  cost: 225
}, {
  itemId: 'grass',
  cost: 225
}, {
  itemId: 'dango',
  cost: 225
}, {
  itemId: 'guide',
  cost: 225
}, {
  itemId: 'juice',
  cost: 300
}, {
  itemId: 'powder',
  cost: 300
}, {
  itemId: 'loupe',
  cost: 300
}, {
  itemId: 'license',
  cost: 300
}, {
  itemId: 'pack',
  cost: 375
}, {
  itemId: 'awakeFruit',
  cost: 450
}, {
  itemId: 'superAwakeFruit',
  cost: 1200
}].map(o => Object.freeze({
  ...o,
  id: `monsuc_${o.itemId}`,
  kind: 'monsuc'
})));
const MONSUC_SHOP_MAX = 999;
const monsucShopOpen = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monheroSuccess === true;
const monsucShopOffer = id => MONSUC_SHOP_OFFERS.find(o => o.id === id) || null;
const monsucShopBuy = async (offerId, quantity = 1) => {
  if (typeof MSX_OMA_TICKET_OFFER !== 'undefined' && offerId === MSX_OMA_TICKET_OFFER.id && typeof msxOmaTicketBuy === 'function') return msxOmaTicketBuy(quantity);
  const offer = monsucShopOffer(offerId);
  if (!offer) return {
    ok: false,
    reason: 'unknown'
  };
  if (!monsucShopOpen()) return {
    ok: false,
    reason: 'soon'
  };
  const q = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
  const cost = offer.cost * q;
  const beforePoints = await loadRhythmEventPoints();
  const stored = await storeGet(MSX_KEYS.meta, null, false);
  const base = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {
    v: 1
  };
  const items = base.items && typeof base.items === 'object' && !Array.isArray(base.items) ? base.items : {};
  const had = Number.isFinite(Number(items[offer.itemId])) ? Math.max(0, Math.floor(Number(items[offer.itemId]))) : 0;
  if (had + q > MONSUC_SHOP_MAX) return {
    ok: false,
    reason: 'max',
    eventPoints: beforePoints
  };
  if (!(beforePoints >= cost)) return {
    ok: false,
    reason: 'points',
    eventPoints: beforePoints,
    cost
  };
  const next = {
    ...base,
    v: 1,
    items: {
      ...items,
      [offer.itemId]: had + q
    }
  };
  const nextPoints = beforePoints - cost;
  const saved = await saveStoredValuesOrRollback([{
    key: RHYTHM_EVENT_POINTS_KEY,
    before: beforePoints,
    next: nextPoints
  }, {
    key: MSX_KEYS.meta,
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
    have: had + q
  };
};
const monsucShopReasonText = r => r === 'points' ? 'ビートPが足りません。' : r === 'omaMax' ? 'おまかせ育成券は99枚まで持てます。' : r === 'max' ? `持てるのは${MONSUC_SHOP_MAX}個までです。` : r === 'soon' ? 'まだ交換できません。' : '交換を保存できませんでした。ビートPと持ちこみの数は変えていません。';
function MonsucShopList({
  points = 0,
  busy = false,
  disabled = false,
  openSheet,
  onExchange
}) {
  const [have, setHave] = React.useState({});
  const [omaTickets, setOmaTickets] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  const reload = React.useCallback(async () => {
    try {
      const m = await storeGet(MSX_KEYS.meta, null, false);
      setHave(m && m.items && typeof m.items === 'object' ? m.items : {});
    } catch (e) {
      setHave({});
    }
    try {
      if (typeof msxOmaRead === 'function') setOmaTickets((await msxOmaRead()).tickets);
    } catch (e) {}
  }, []);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (typeof msxLoad === 'function') await msxLoad();
      } catch (e) {}
      await reload();
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [reload]);
  if (!ready) return React.createElement("p", {
    className: "col-span-full text-center text-[12px] font-bold text-slate-300"
  }, "読み込んでいます…");
  return React.createElement(React.Fragment, null, React.createElement("p", {
    "data-monsuc-shop-note": true,
    className: "col-span-full text-[11px] font-bold leading-snug text-slate-300",
    style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
  }, typeof jaWrap === 'function' ? jaWrap('モンヒロサクセスの育成に持っていくアイテムです。交換した物は、育成を始めるときの「持ちこみ」で選べます') : 'モンヒロサクセスの育成に持っていくアイテムです。交換した物は、育成を始めるときの「持ちこみ」で選べます'), typeof MSX_OMA_TICKET_OFFER !== 'undefined' ? (() => {
    const offer = MSX_OMA_TICKET_OFFER;
    const item = {
      id: offer.id,
      name: 'おまかせ育成券',
      emoji: '🤖',
      type: 'item',
      currency: 'beatPoint',
      cost: offer.cost,
      desc: 'おまかせ育成を1回ふやす券。1日1回の無料の分を使ったあとでも、もう1回おまかせで育てられます'
    };
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-monsuc-shop-offer': offer.itemId
      },
      item: item,
      owned: false,
      comingSoon: false,
      canBuy: points >= offer.cost && !busy && omaTickets < MSX_OMA_TICKET_MAX,
      disabled: disabled,
      onBuy: () => openSheet({
        item,
        stackable: true,
        confirm: async count => {
          const r = onExchange ? await onExchange(offer, count || 1) : false;
          await reload();
          return r;
        }
      }),
      middle: React.createElement("span", {
        "data-monsuc-shop-have": true,
        className: "block px-1 text-center text-[10px] font-bold leading-tight text-slate-300"
      }, `おまかせ育成で使う・持っている数 ${omaTickets.toLocaleString()}`)
    });
  })() : null, MONSUC_SHOP_OFFERS.map(offer => {
    const t = typeof MSX_ITEM_BY_ID !== 'undefined' ? MSX_ITEM_BY_ID[offer.itemId] : null;
    if (!t) return null;
    const n = Math.max(0, Math.floor(Number(have[offer.itemId]) || 0));
    const desc = typeof msxItemDesc === 'function' ? msxItemDesc(offer.itemId) : t.desc;
    const when = offer.itemId === 'pack' ? '持ちこむと中身が使える' : t.when === 'before' ? '始める前に効く' : '育成中にも使える';
    const item = {
      id: offer.id,
      name: t.name,
      emoji: t.e,
      type: 'item',
      currency: 'beatPoint',
      cost: offer.cost,
      desc: `${when}。${desc}`
    };
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-monsuc-shop-offer': offer.itemId
      },
      item: item,
      owned: false,
      comingSoon: false,
      canBuy: points >= offer.cost && !busy && n < MONSUC_SHOP_MAX,
      disabled: disabled,
      onBuy: () => openSheet({
        item,
        stackable: true,
        confirm: async count => {
          const r = onExchange ? await onExchange(offer, count || 1) : false;
          await reload();
          return r;
        }
      }),
      middle: React.createElement("span", {
        "data-monsuc-shop-have": true,
        className: "block px-1 text-center text-[10px] font-bold leading-tight text-slate-300"
      }, when, "・持っている数 ", n.toLocaleString())
    });
  }));
}
function MonsucCarryShop({
  onClose
}) {
  const [points, setPoints] = React.useState(0);
  const [sheet, setSheet] = React.useState(null);
  const [sheetQuantity, setSheetQuantity] = React.useState(1);
  const [sheetPending, setSheetPending] = React.useState(false);
  const [error, setError] = React.useState('');
  const boughtRef = React.useRef(false);
  const busyRef = React.useRef(false);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const p = await loadRhythmEventPoints();
        if (alive) setPoints(Math.max(0, Math.floor(Number(p) || 0)));
      } catch (e) {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  const openSheet = next => {
    setError('');
    setSheetQuantity(1);
    setSheet(next);
  };
  const closeSheet = () => {
    if (!sheetPending) setSheet(null);
  };
  const onExchange = async (offer, count) => {
    if (busyRef.current) return {
      ok: false,
      reason: 'busy'
    };
    busyRef.current = true;
    try {
      const r = await monsucShopBuy(offer.id, count);
      if (r && r.ok) {
        boughtRef.current = true;
        setPoints(r.eventPoints);
      } else setError(monsucShopReasonText(r && r.reason));
      return r;
    } catch (e) {
      setError(monsucShopReasonText('save'));
      return {
        ok: false,
        reason: 'save'
      };
    } finally {
      busyRef.current = false;
    }
  };
  const confirmSheet = async count => {
    if (!sheet || sheetPending) return;
    setSheetPending(true);
    try {
      const result = await sheet.confirm(count);
      if (result === true || result && result.ok) setSheet(null);
    } finally {
      setSheetPending(false);
    }
  };
  return React.createElement("div", {
    className: "fixed inset-0 z-[60] flex flex-col text-white",
    style: {
      background: 'linear-gradient(180deg,#1e1b4b 0%,#0f172a 100%)',
      paddingTop: 'var(--mh-sa-top)',
      paddingBottom: 'var(--mh-sa-bottom)'
    },
    "data-msx-carry-shop": true
  }, React.createElement("div", {
    className: "flex items-center gap-2 px-3 pt-3"
  }, React.createElement("button", {
    type: "button",
    onClick: () => onClose(boughtRef.current),
    className: "rounded-full bg-slate-700/80 px-3 py-1 text-[12px] font-bold"
  }, "← 戻る"), React.createElement("div", {
    className: "text-[13px] font-black text-pink-300"
  }, "🌱 モンヒロサクセス"), React.createElement("div", {
    className: "ml-auto text-[12px] font-black text-violet-200"
  }, "🎟️ ", points.toLocaleString(), " ビートP")), React.createElement("div", {
    className: "px-3 pt-2"
  }, React.createElement("div", {
    className: "text-[18px] font-black"
  }, "🛒 ビートP交換所"), React.createElement("div", {
    className: "text-[11px] text-slate-300 leading-snug"
  }, "持ちこみの品をビートPと交換できます。交換した物は、戻った先の「持ちこみ」でそのまま選べます")), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto px-3 py-2"
  }, React.createElement("div", {
    className: MARKET_GRID_CLASS
  }, React.createElement(MonsucShopList, {
    points: points,
    busy: sheetPending,
    disabled: sheetPending,
    openSheet: openSheet,
    onExchange: onExchange
  }))), sheet && typeof MarketPurchaseSheet === 'function' ? React.createElement(MarketPurchaseSheet, {
    item: sheet.item,
    balance: points,
    stackable: !!sheet.stackable,
    countUnit: sheet.countUnit || '個',
    grantAmount: sheet.grantAmount || 0,
    grantUnit: sheet.grantUnit || '',
    quantity: sheetQuantity,
    onQuantity: setSheetQuantity,
    pending: sheetPending,
    error: error,
    onConfirm: confirmSheet,
    onCancel: closeSheet
  }) : null);
}
const msxB3Row = () => typeof window !== 'undefined' && window.innerHeight < 520 ? 46 : 64;
const msxB3Calm = () => {
  if (typeof msxFxCalm === 'function' && msxFxCalm()) return true;
  try {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {
    return false;
  }
};
function MsxBest3({
  b,
  run
}) {
  msxB3EnsureCss();
  const beta4 = !!(run && run.s && run.s.rankBeta === 4);
  const [book, setBook] = React.useState(false);
  const calm = msxB3Calm();
  const MSX_B3_ROW = msxB3Row();
  const [go, setGo] = React.useState(calm);
  const [cnt, setCnt] = React.useState(calm ? Number(b && b.power) || 0 : 0);
  React.useEffect(() => {
    const to = Number(b && b.power) || 0;
    if (calm || !to) {
      setCnt(to);
      return undefined;
    }
    const t0 = Date.now();
    const D = 900;
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / D);
      setCnt(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p >= 1) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, []);
  React.useEffect(() => {
    if (calm) return undefined;
    const id = setTimeout(() => setGo(true), 250);
    return () => clearTimeout(id);
  }, []);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(go && b.place >= 0 && !calm ? [['awKira', 250]] : [], [go]);
  const next = Array.isArray(b.next) ? b.next : [];
  const prev = Array.isArray(b.prev) ? b.prev : [];
  const inIt = b.place >= 0;
  const startOf = (i, e) => {
    if (!inIt) return 0;
    if (e.id === next[b.place].id) return 0;
    const was = prev.findIndex(x => x.id === e.id);
    return was >= 0 ? (was - i) * MSX_B3_ROW : 0;
  };
  const third = next.length >= 3 ? next[2].power : null;
  const fmt = n => typeof msxFmt === 'function' ? msxFmt(n) : Number(n).toLocaleString();
  const name = e => e.nick || (typeof msxMonName === 'function' ? msxMonName(e.species) : e.species);
  const thumb = sp => typeof msxMonThumb === 'function' ? msxMonThumb(sp) : '';
  const first = inIt && !prev.length;
  return React.createElement(React.Fragment, null, run && typeof MsxMonArt === 'function' ? React.createElement("div", {
    className: "v-scene",
    style: {
      flex: '1 1 0',
      minHeight: 150
    },
    "data-msx-best3-scene": true
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg().bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), inIt ? React.createElement("div", {
    className: "v-burst"
  }) : null, React.createElement("div", {
    className: "gr",
    style: {
      bottom: 'calc(10% - 5px)'
    }
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    style: {
      bottom: '10%',
      height: '70%'
    }
  }), React.createElement("div", {
    className: "v-stamp msx-pop msx-b3-hero",
    "data-msx-best3-hero": true
  }, run.nick || msxMonName(run.s.species), React.createElement("small", null, "総合力 ", React.createElement("b", {
    "data-msx-best3-count": true
  }, fmt(cnt))))) : null, React.createElement("div", {
    className: "v-h msx-b3-head"
  }, React.createElement("div", null, "自分だけのベスト3", React.createElement("small", null, beta4 ? 'β4' : 'β1〜3', "・総合力の上位3体")), React.createElement(PlateButton, {
    thin: true,
    "data-msx-record-open": true,
    "aria-haspopup": "dialog",
    onClick: () => setBook(true)
  }, "記録帳")), book ? React.createElement(MsxRecordBook, {
    beta4: beta4,
    onClose: () => setBook(false)
  }) : null, React.createElement("div", {
    className: `msx-b3${go ? ' go' : ''}${calm ? ' calm' : ''}`,
    "data-msx-best3": inIt ? b.place + 1 : 0,
    style: {
      height: MSX_B3_ROW * 3 + 16
    }
  }, [0, 1, 2].filter(i => !next[i]).map(i => React.createElement("div", {
    key: `slot-${i}`,
    className: "slot",
    style: {
      top: 8 + i * MSX_B3_ROW,
      height: MSX_B3_ROW - 8
    }
  }, React.createElement("b", {
    className: `pl p${i + 1}`
  }, i + 1), React.createElement("span", {
    className: "none"
  }, "まだない"))), next.map((e, i) => {
    const me = inIt && i === b.place;
    return React.createElement("div", {
      key: e.id,
      className: `row${me ? ' me' : ''}`,
      "data-msx-best3-row": i + 1,
      style: {
        top: 8 + i * MSX_B3_ROW,
        height: MSX_B3_ROW - 8,
        transform: go ? 'none' : me ? 'scale(.7)' : `translateY(${startOf(i, e)}px)`,
        opacity: go || !me ? 1 : 0
      }
    }, React.createElement("b", {
      className: `pl p${i + 1}`
    }, i + 1), thumb(e.species) ? React.createElement(MsxMonFace, {
      species: e.species,
      colors: e.colors
    }) : null, me ? React.createElement("span", {
      className: "nm"
    }, React.createElement("small", null, "今回")) : React.createElement("span", {
      className: "nm"
    }, name(e)), React.createElement("span", {
      className: "rk"
    }, e.rank), me ? null : React.createElement("b", {
      className: "pw"
    }, fmt(e.power)));
  })), inIt ? null : React.createElement("div", {
    className: "v-card",
    "data-msx-best3-miss": true
  }, React.createElement("div", {
    className: "v-kv"
  }, React.createElement("b", null, "今回"), React.createElement("span", null, "総合力 ", React.createElement("b", null, fmt(b.power)))), third != null ? React.createElement("div", {
    className: "v-kv"
  }, React.createElement("b", null, "3位まで"), React.createElement("span", null, "あと ", React.createElement("b", {
    className: "yel"
  }, fmt(Math.max(1, third - b.power + 1))))) : null), typeof MsxSay === 'function' && run ? React.createElement(MsxSay, {
    aid: run.s.aid,
    ex: inIt ? 'excited' : 'happy',
    text: inIt ? first ? '「はじめての記録! ここから記録を伸ばしていこうね!」' : b.place === 0 ? '「自己ベスト更新! いちばん強いモンスターが生まれたね!」' : `「ベスト3に入ったよ! ${b.place + 1}番目!」` : '「次はベスト3をめざそ!」'
  }) : null);
}
function MsxRecordBook({
  beta4,
  onClose
}) {
  const [current, setCurrent] = React.useState(beta4);
  return React.createElement(ModalSheet, {
    key: String(current),
    title: "育成の記録帳",
    onClose: onClose,
    bodyClassName: "msx-book",
    dataProps: {
      'data-msx-record': current ? '4' : 'previous'
    }
  }, React.createElement(SegSwitch, {
    "aria-label": "記録の版",
    items: [{
      id: true,
      label: 'β4'
    }, {
      id: false,
      label: 'β1〜3'
    }],
    value: current,
    onChange: setCurrent
  }), React.createElement(MsxBookEntries, {
    beta4: current
  }));
}
function MsxBookEntries({
  beta4
}) {
  const [data, setData] = React.useState(undefined);
  const [count, setCount] = React.useState(20);
  React.useEffect(() => {
    let alive = true;
    msxR3ReadBook(beta4).then(v => {
      if (alive) setData(v);
    }, () => {
      if (alive) setData(null);
    });
    return () => {
      alive = false;
    };
  }, [beta4]);
  if (!data) return React.createElement("p", {
    role: "status"
  }, data === undefined ? '読み込んでいます…' : '記録を読み込めませんでした。');
  const row = (e, mark) => React.createElement("div", {
    key: e.id,
    className: "msx-book-entry"
  }, React.createElement("small", null, mark), React.createElement("span", null, e.nick || msxMonName(e.species)), React.createElement("b", null, e.rank), React.createElement("strong", null, msxFmt(e.power)));
  return React.createElement(React.Fragment, null, React.createElement("h4", null, "総合力ベスト3"), data.best3.length ? data.best3.map((e, i) => row(e, i + 1 + '位')) : React.createElement("p", null, "まだ記録がありません。"), React.createElement("h4", null, "育成履歴 ・ 計", msxFmt(data.total), "体"), data.list.length ? React.createElement("p", null, "新しい順に", data.list.length, "件まで表示") : React.createElement("p", null, "育成が終わったモンスターがここに並びます。"), data.list.slice(0, count).map((e, i) => row(e, msxFmt(data.total - i))), data.list.length > count ? React.createElement(PlateButton, {
    thin: true,
    wide: true,
    onClick: () => setCount(count + 20)
  }, "続きを見る") : null);
}
const MSX_B3_CSS = `
.msx .msx-b3-head{display:flex;justify-content:space-between;align-items:center;gap:4px}
.msx .msx-b3-head button.mhg-plate,.msx-book button.mhg-plate{min-height:44px;font-size:13px;flex:none}
.msx-book{font-size:13px;font-variant-numeric:tabular-nums}
.msx-book .mhg-seg{width:100%}
.msx-book h4{margin:12px 0 4px;font-size:16px}
.msx-book p{color:#cbd5e1;margin:4px 0 8px}
.msx-book-entry{display:grid;align-items:center;grid-template-columns:auto 1fr 3em auto;gap:8px;padding:8px 0;border-bottom:1px solid #475569}
.msx-book-entry small{min-width:3em;font-size:11px;color:#cbd5e1}
.msx-book-entry span{overflow-wrap:anywhere}
.msx-book-entry b{text-align:center;color:#a5f3fc}
.msx-book-entry strong{min-width:4em;text-align:right;color:#fde047}
.msx-book button.mhg-plate{margin-top:8px}
.msx-b3{position:relative;margin:4px 0 6px;overflow:hidden;flex:none} /* 縦の並びの中で縮ませない(3行が必ず入る) */
.msx-b3 .slot{position:absolute;left:0;right:0;border-radius:12px;border:1.5px dashed #47556988;display:flex;align-items:center;gap:8px;padding:0 10px}
.msx-b3 .slot .none{flex:1;text-align:center;color:#94a3b8;font-size:12px;font-weight:800}
.msx-b3 .row{position:absolute;left:0;right:0;border-radius:12px;background:#0f172a;border:1.5px solid #475569;display:flex;align-items:center;gap:8px;padding:0 10px;transition:transform .6s cubic-bezier(.2,1.2,.4,1),opacity .3s}
.msx-b3.calm .row{transition:none}
.msx-b3 .row.me{border-color:#fde047;background:#3b2f0b;box-shadow:0 0 12px #fde04788;z-index:2}
.msx-b3 .pl{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:900;background:#334155;color:#fff;flex:0 0 auto}
.msx-b3 .pl.p1{background:linear-gradient(#fde68a,#d97706);color:#422006}.msx-b3 .pl.p2{background:linear-gradient(#f1f5f9,#94a3b8);color:#1e293b}.msx-b3 .pl.p3{background:linear-gradient(#fdba74,#b45309);color:#431407}
.msx-b3 .row img{width:40px;height:min(40px,100%);object-fit:contain;flex:0 0 auto}
.msx-b3 .row .nm{flex:1;min-width:0;font-size:13px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msx [data-msx-best3-scene]{container:msx-best / size}
.msx .v-stamp.msx-b3-hero{top:4%;font-size:28px;color:#fff;-webkit-text-stroke:0;background:#0f172acc;padding:6px 16px;border-radius:0;transform:none;text-shadow:0 2px 0 #000,0 0 6px #000}.msx .msx-b3-hero small{color:#fff;transform:none}.msx .msx-b3-hero small b{color:#fde047;font-size:1.2em}
/* 低い場面では名前と総合力の帯で顔を隠さないよう横に並べる */
@container msx-best (max-height:360px){
  .msx .v-scene[data-msx-best3-scene] .mon,.msx .v-scene[data-msx-best3-scene] .gr{left:74%;max-width:50%}
  .msx .v-stamp.msx-b3-hero{top:0;bottom:0;right:51%;height:max-content;margin:auto 0;padding:10px 4px;font-size:clamp(15px,5.2cqw,24px);white-space:normal;overflow-wrap:anywhere}
}
.msx-b3 .row .nm small{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:8px;background:#fde047;color:#422006;font-size:10px}
.msx-b3 .row .rk{font-size:13px;font-weight:900;color:#a5f3fc;min-width:26px;text-align:center}
.msx-b3 .row .pw{font-size:16px;font-weight:900;color:#fde047;min-width:62px;text-align:center}
.msx-b3-stamp{align-self:center;margin:2px auto 6px;padding:6px 18px;border-radius:14px;background:linear-gradient(90deg,#f59e0b,#ec4899);color:#fff;font-size:20px;font-weight:900;text-align:center;opacity:0;transform:scale(.6);transition:opacity .4s .6s,transform .5s .6s cubic-bezier(.2,1.6,.4,1)}
.msx-b3-stamp.on{opacity:1;transform:scale(1)}
@media (prefers-reduced-motion: reduce){.msx-b3 .row,.msx-b3-stamp{transition:none}}
`;
let msxB3CssDone = false;
const msxB3EnsureCss = () => {
  if (msxB3CssDone || typeof document === 'undefined') return;
  msxB3CssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-best3-css', '1');
  el.textContent = MSX_B3_CSS;
  document.head.appendChild(el);
};
const MSX_AW_DIST = Object.freeze(['零', '近', '中', '遠']);
const MSX_AW_NAME = Object.freeze({
  1: '覚醒',
  2: '超覚醒'
});
const MSX_AW_STEPS = Object.freeze({
  1: Object.freeze([1400, 2800, 4200]),
  2: Object.freeze([1700, 3500, 5000])
});
const msxKiraOf = awake => Number(awake) >= 2 ? 'rare' : Number(awake) >= 1 ? 'kira' : null;
const msxAwCalm = () => typeof msxFxCalm === 'function' ? Boolean(msxFxCalm()) : false;
function MsxKira({
  kind,
  src = '',
  fill = false,
  small = false,
  className = '',
  style = null,
  children
}) {
  msxAwEnsureCss();
  const box = `msx-kira${fill ? ' fill' : ''}${className ? ` ${className}` : ''}`;
  if (!kind) return fill || className ? React.createElement("span", {
    className: box,
    style: style || undefined
  }, React.createElement("span", {
    className: "msx-kira-in"
  }, children)) : children;
  const rim = kind === 'rare' ? 'mh-rare-rim' : 'mh-kira-rim';
  const aura = !small && !msxAwCalm() && typeof CardKiraAura === 'function';
  return React.createElement("span", {
    className: box,
    style: style || undefined,
    "data-msx-kira": kind
  }, aura ? React.createElement(CardKiraAura, {
    kind: kind,
    src: src,
    layer: "back",
    style: {
      inset: 0
    }
  }) : null, React.createElement("span", {
    className: `msx-kira-in ${rim}`,
    "data-card-kira": kind
  }, children), aura ? React.createElement(CardKiraAura, {
    kind: kind,
    src: src,
    layer: "front",
    style: {
      inset: 0
    }
  }) : null, small ? React.createElement("i", {
    className: `msx-kira-badge ${kind}`,
    "aria-hidden": "true"
  }, kind === 'rare' ? '🌈' : '✨') : null);
}
function MsxOmenFx({
  k
}) {
  if (k !== 1 && k !== 2) return null;
  msxAwEnsureCss();
  return React.createElement("span", {
    className: `msx-omen k${k}${msxAwCalm() ? ' calm' : ''}`,
    "aria-hidden": "true",
    "data-msx-omen": k
  }, React.createElement("i", {
    className: "g"
  }), [0, 1, 2, 3].map(i => React.createElement("i", {
    key: i,
    className: "p",
    style: {
      '--i': i
    }
  })));
}
function MsxPeakFx({
  layer
}) {
  msxAwEnsureCss();
  const calm = msxAwCalm();
  if (layer === 'back') return React.createElement("span", {
    className: `msx-peakfx back${calm ? ' calm' : ''}`,
    "aria-hidden": "true",
    "data-msx-peak": "back"
  }, [0, 1, 2, 3, 4].map(i => React.createElement("i", {
    key: i,
    className: "fl",
    style: {
      '--i': i
    }
  })), React.createElement("i", {
    className: "base"
  }));
  if (calm) return null;
  return React.createElement("span", {
    className: "msx-peakfx front",
    "aria-hidden": "true"
  }, [0, 1, 2, 3, 4, 5].map(i => React.createElement("i", {
    key: i,
    className: "em",
    style: {
      '--i': i
    }
  })));
}
function MsxAwakeShow({
  run,
  fire,
  v,
  ev,
  line
}) {
  msxAwEnsureCss();
  const k = fire && fire.kind === 2 ? 2 : 1;
  const calm = msxAwCalm();
  const [st, setSt] = React.useState(calm ? 3 : 0);
  React.useEffect(() => {
    if (calm || st >= 3) return undefined;
    const id = setTimeout(() => setSt(n => Math.min(3, n + 1)), MSX_AW_STEPS[k][st] - (st ? MSX_AW_STEPS[k][st - 1] : 0));
    return () => clearTimeout(id);
  }, [st]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(st === 1 ? [['awQi', 0]] : st === 2 ? [['awFlash', 0]] : st === 3 && !calm ? [['awKira', 0]] : [], [st]);
  const s = run.s;
  const shown = {
    ...run,
    s: {
      ...s,
      awake: st >= 3 ? k : k - 1,
      omen: null
    }
  };
  const say = line(k === 2 ? 'turn.awake.fire2' : 'turn.awake.fire', k === 2 ? 'うそ…まだ光が強くなっていく！' : 'えっ…この光、なに！？');
  const apt = Array.isArray(fire && fire.apt) ? fire.apt : [];
  const big = st < 2;
  return React.createElement(React.Fragment, null, typeof MsxBand === 'function' ? React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }) : null, React.createElement("div", {
    className: `v-scene msx-aw k${k} st${st}`,
    style: {
      flex: '1 1 0'
    },
    "data-msx-awake": k,
    "data-msx-awake-step": st,
    onClick: () => setSt(n => Math.min(3, n + 1))
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s.turn).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), st < 3 ? React.createElement("span", {
    className: "msx-aw-dim",
    "aria-hidden": "true"
  }) : React.createElement("span", {
    className: "msx-aw-after",
    "aria-hidden": "true"
  }), st === 1 || st === 2 ? React.createElement("span", {
    className: "msx-aw-qi",
    "aria-hidden": "true"
  }, [0, 1, 2, 3, 4, 5, 6, 7].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))) : null, React.createElement("div", {
    className: "gr",
    style: {
      bottom: big ? 'calc(4% - 5px)' : 'calc(16% - 5px)'
    }
  }), React.createElement(MsxMonArt, {
    run: shown,
    className: `mon${big ? ' aw-big' : ''}`,
    style: big ? {
      bottom: '4%',
      height: '78%'
    } : {
      bottom: '16%',
      height: '40%'
    },
    live: st >= 3
  }), st === 1 || st === 2 ? React.createElement("span", {
    className: "msx-aw-slash",
    "aria-hidden": "true"
  }, (k === 2 ? [0, 1, 2] : [0, 1]).map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))) : null, st < 2 ? React.createElement("div", {
    className: `msx-aw-head k${k}`
  }, React.createElement("small", null, "育成イベント"), run.nick, k === 2 ? '超覚醒!!' : '覚醒!!') : null, st === 2 ? React.createElement("span", {
    className: "msx-aw-flash",
    "aria-hidden": "true"
  }) : null, st >= 2 ? React.createElement("div", {
    className: `msx-aw-stamp k${k} msx-pop`
  }, k === 2 ? '超覚醒!!' : '覚醒!', React.createElement("small", null, "全能力 +", fire.add)) : null, !calm && typeof MsxFxSkip === 'function' ? React.createElement(MsxFxSkip, {
    show: st < 3,
    onSkip: () => setSt(3),
    attrs: {
      'data-msx-awake-skip': 1
    }
  }) : null), st >= 2 ? React.createElement(MsxStRow, {
    who: s,
    stats: s.stats,
    ups: fire.ups
  }) : null, React.createElement("div", {
    className: "v-log"
  }, st < 2 ? React.createElement(React.Fragment, null, run.nick, "の体から、", k === 2 ? '虹色の' : 'まばゆい', "気があふれ出す…") : React.createElement(React.Fragment, null, React.createElement("span", {
    className: "hd2"
  }, k === 2 ? '🌈 超覚醒' : '✨ 覚醒'), React.createElement("br", null), "全能力 ", React.createElement("b", {
    className: "gu"
  }, "+", fire.add), apt.map(a => React.createElement("span", {
    key: a.dist
  }, React.createElement("br", null), "📏 「", MSX_AW_DIST[a.dist], "」の間合い適性が ", a.from, " → ", React.createElement("b", {
    className: "ga"
  }, a.to), " に上がった!")), st >= 3 ? React.createElement(React.Fragment, null, React.createElement("br", null), run.nick, "は", k === 2 ? 'レアキラ' : 'キラ', "の光をまとった!") : null)), st >= 1 && say && say.t ? React.createElement(MsxSay, {
    aid: s.aid,
    ex: say.e || 'surprise',
    text: say.t
  }) : null);
}
const MSX_AW_CSS = `
.msx-kira{position:relative;display:inline-flex;align-items:flex-end;justify-content:center;isolation:isolate}
.msx-kira.fill{display:block;width:100%;height:100%}
.msx-kira-in{display:inline-flex;align-items:flex-end;justify-content:center}
.msx-kira.fill>.msx-kira-in{display:block;width:100%;height:100%}
.msx-kira.fill>.msx-kira-in>img{width:100%;height:100%;object-fit:contain}
.msx-kira-badge{position:absolute;right:-5px;top:-5px;font-style:normal;font-size:11px;line-height:1;z-index:3;filter:drop-shadow(0 1px 1px #0009)}
.msx-omen{position:absolute;inset:-14% -14% -4%;pointer-events:none;z-index:3}
.msx-omen>i{position:absolute;font-style:normal}
.msx-omen .g{inset:6% 6% 0;border-radius:50%;mix-blend-mode:screen;animation:msxOmenPulse 2.6s ease-in-out infinite;background:radial-gradient(ellipse 50% 52% at 50% 58%,rgba(255,255,255,.62),rgba(255,255,255,.22) 48%,rgba(255,255,255,0) 72%)}
.msx-omen.k2 .g{background:conic-gradient(from 0deg,rgba(255,110,210,.55),rgba(110,210,255,.55),rgba(255,235,110,.55),rgba(150,255,170,.5),rgba(255,110,210,.55));-webkit-mask:radial-gradient(ellipse 50% 52% at 50% 58%,#000 30%,transparent 72%);mask:radial-gradient(ellipse 50% 52% at 50% 58%,#000 30%,transparent 72%);animation:msxOmenPulse 2.6s ease-in-out infinite,msxOmenSpin 8s linear infinite}
.msx-omen .p{width:6px;height:6px;border-radius:50%;bottom:16%;left:calc(26% + var(--i) * 16%);background:#fff;box-shadow:0 0 6px 2px rgba(255,255,255,.9);opacity:0;animation:msxOmenMote 3s linear infinite;animation-delay:calc(var(--i) * .75s)}
.msx-omen.k2 .p:nth-child(2){background:#ffd6f4;box-shadow:0 0 6px 2px rgba(255,120,220,.9)}
.msx-omen.k2 .p:nth-child(3){background:#d6f4ff;box-shadow:0 0 6px 2px rgba(120,210,255,.9)}
.msx-omen.k2 .p:nth-child(4){background:#fff6c8;box-shadow:0 0 6px 2px rgba(255,214,102,.95)}
.msx-omen.k2 .p:nth-child(5){background:#d9ffe0;box-shadow:0 0 6px 2px rgba(130,255,160,.9)}
.msx-omen-on>.msx-kira{animation:msxOmenShake 4.6s ease-in-out infinite}
.msx-omen-on.k1>.msx-kira>.msx-kira-in{filter:drop-shadow(0 0 4px rgba(255,255,255,.9)) drop-shadow(0 0 10px rgba(255,255,255,.55))}
@keyframes msxOmenPulse{0%,100%{opacity:.45}50%{opacity:.95}}
@keyframes msxOmenSpin{to{transform:rotate(360deg)}}
@keyframes msxOmenMote{0%{opacity:0;transform:translateY(0)}15%{opacity:1}100%{opacity:0;transform:translateY(-120px)}}
@keyframes msxOmenShake{0%,82%,100%{transform:none}84%{transform:translateX(-2px) rotate(-2deg)}86%{transform:translateX(2px) rotate(2deg)}88%{transform:translateX(-2px) rotate(-1.5deg)}90%{transform:translateX(1px) rotate(1deg)}92%{transform:none}}
.msx-omen.calm .g,.msx-omen.calm .p{animation:none}.msx-omen.calm .g{opacity:.7}.msx-omen.calm .p{display:none}
.msx-aw .msx-aw-ray{position:absolute;left:50%;top:-5%;bottom:12%;width:46%;transform:translateX(-50%);pointer-events:none;z-index:3;mix-blend-mode:screen;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,255,255,.55) 40%,rgba(255,250,215,.85));-webkit-mask:linear-gradient(90deg,transparent,#000 30%,#000 70%,transparent);mask:linear-gradient(90deg,transparent,#000 30%,#000 70%,transparent);animation:msxAwRay 1.3s ease-out both}
.msx-aw.k2 .msx-aw-ray{background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,160,230,.5) 30%,rgba(150,220,255,.6) 60%,rgba(255,240,150,.85))}
.msx-aw.st1 .msx-aw-ray,.msx-aw.st2 .msx-aw-ray{animation:msxAwHold2 .8s ease-in-out infinite alternate}
.msx-aw .msx-aw-wrap{position:absolute;left:50%;bottom:8%;width:92%;aspect-ratio:1;transform:translateX(-50%);border-radius:50%;pointer-events:none;z-index:3;mix-blend-mode:screen;animation:msxAwWrap 1.3s ease-out both;background:radial-gradient(circle at 50% 58%,rgba(255,255,255,.95),rgba(255,250,220,.6) 30%,rgba(255,255,255,0) 66%)}
.msx-aw.k2 .msx-aw-wrap{animation-duration:1.6s;z-index:1;mix-blend-mode:normal;background:conic-gradient(rgba(255,80,200,.62),rgba(80,190,255,.62),rgba(255,225,70,.62),rgba(110,240,140,.58),rgba(170,110,255,.62),rgba(255,80,200,.62));-webkit-mask:radial-gradient(circle,transparent 14%,#000 26%,#000 44%,transparent 68%);mask:radial-gradient(circle,transparent 14%,#000 26%,#000 44%,transparent 68%)}
.msx-aw.st1 .msx-aw-wrap,.msx-aw.st2 .msx-aw-wrap{animation:msxAwHold 1s ease-in-out infinite alternate}
.msx-aw.k2.st1 .msx-aw-wrap,.msx-aw.k2.st2 .msx-aw-wrap{animation:msxAwHold 1s ease-in-out infinite alternate,msxOmenSpin 3s linear infinite}
.msx-aw.st0 .mon,.msx-aw.st1 .mon,.msx-aw.st2 .mon{filter:brightness(1.5) drop-shadow(0 0 10px #fff) drop-shadow(0 0 24px rgba(255,255,255,.9))}
.msx-aw.k2.st0 .mon,.msx-aw.k2.st1 .mon,.msx-aw.k2.st2 .mon{filter:brightness(1.12) drop-shadow(0 0 6px #ff7ad9) drop-shadow(0 0 14px rgba(110,200,255,.95)) drop-shadow(0 0 26px rgba(255,220,90,.85))}
.msx-aw .msx-aw-after{position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(circle at 50% 62%,rgba(255,240,200,.35),transparent 60%)}
.msx-aw.k2 .msx-aw-after{background:radial-gradient(circle at 50% 62%,rgba(255,180,240,.32),rgba(150,220,255,.18) 40%,transparent 64%)}
.msx-aw-flash{position:absolute;inset:0;z-index:4;pointer-events:none;background:#fff;animation:msxAwFlash .9s ease-out both}
.msx-aw.k2 .msx-aw-flash{background:linear-gradient(120deg,#ffd1f2,#fff 30%,#d1f1ff 55%,#fff7c2 80%,#d9ffe0)}
.msx-aw-stamp{position:absolute;left:0;right:0;top:9%;z-index:5;text-align:center;white-space:nowrap;font-size:34px;font-weight:900;font-style:italic;color:#fff;-webkit-text-stroke:3px #b45309;paint-order:stroke fill;text-shadow:0 0 14px #fff,0 4px 0 #78350f}
.msx-aw-stamp.k2{font-size:36px;-webkit-text-stroke:3px #9d174d;text-shadow:0 0 14px #fff,0 0 26px rgba(255,120,220,.9),0 4px 0 #581c87}
.msx-aw-stamp small{display:table;margin:2px auto 0;font-size:15px;font-style:normal;-webkit-text-stroke:0;color:#7c2d12;background:#fff;border-radius:999px;padding:1px 12px;text-shadow:none}
.msx .msx-aw .msx-aw-dim{position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(circle at 50% 55%,rgba(15,13,36,0) 30%,rgba(15,13,36,.55))}
.msx .msx-aw.k2 .msx-aw-dim{background:radial-gradient(circle at 50% 55%,rgba(40,10,60,0) 30%,rgba(40,10,60,.65))}
.msx .msx-aw .mon.aw-big{animation:msxAwTame 1.4s ease-out both;z-index:2}
.msx .msx-aw.st1 .mon.aw-big{animation:msxAwShake .12s linear infinite}
.msx .msx-aw-head{position:absolute;left:0;top:10px;z-index:6;padding:4px 18px 5px 12px;font-size:16px;font-weight:900;color:#fff;text-align:left;background:linear-gradient(90deg,#be123c,#e11d48cc 70%,transparent);clip-path:polygon(0 0,100% 0,92% 100%,0 100%);animation:msxAwHead .4s ease-out both}
.msx .msx-aw-head small{display:block;font-size:10px;color:#fecdd3}
.msx .msx-aw-head.k2{background:linear-gradient(90deg,#7c3aed,#db2777 55%,#f59e0bcc 80%,transparent)}
.msx .msx-aw-qi{position:absolute;inset:0;z-index:1;pointer-events:none}
.msx .msx-aw-qi i{position:absolute;left:50%;bottom:8%;width:34%;height:70%;margin-left:-17%;border-radius:50% 50% 40% 40%/70% 70% 30% 30%;transform-origin:50% 100%;transform:rotate(calc((var(--i) - 3.5) * 22deg));background:radial-gradient(ellipse 50% 60% at 50% 70%,rgba(255,255,255,.95),rgba(255,230,140,.75) 35%,rgba(255,170,40,.35) 60%,transparent 78%);mix-blend-mode:screen;animation:msxAwQi .55s ease-out infinite alternate;animation-delay:calc(var(--i) * -.13s)}
.msx .msx-aw.k2 .msx-aw-qi i{background:radial-gradient(ellipse 50% 60% at 50% 70%,rgba(255,255,255,.95),hsla(calc(var(--i) * 45),95%,70%,.85) 35%,hsla(calc(var(--i) * 45 + 40),95%,60%,.4) 62%,transparent 80%)}
.msx .msx-aw-slash{position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden}
.msx .msx-aw-slash i{position:absolute;left:-20%;width:140%;height:7px;top:calc(48% + var(--i) * 14%);border-radius:7px;transform:rotate(-14deg);background:linear-gradient(90deg,transparent,#fff 30%,#fde047 60%,transparent);box-shadow:0 0 14px #fde047;animation:msxAwSlash .5s ease-out both;animation-delay:calc(.15s + var(--i) * .22s)}
.msx .msx-aw.k2 .msx-aw-slash i{background:linear-gradient(90deg,transparent,#fff 20%,#f472b6 45%,#60a5fa 65%,#fde047 80%,transparent);box-shadow:0 0 16px #f472b6}
@keyframes msxAwTame{from{transform:translateX(-50%) scale(.82)}to{transform:translateX(-50%) scale(1)}}
@keyframes msxAwShake{0%{transform:translateX(-50%) translate(0,0)}25%{transform:translateX(-50%) translate(-2px,1px)}50%{transform:translateX(-50%) translate(2px,-1px)}75%{transform:translateX(-50%) translate(-1px,-1px)}100%{transform:translateX(-50%) translate(0,0)}}
@keyframes msxAwHead{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}
@keyframes msxAwQi{from{opacity:.55;transform:rotate(calc((var(--i) - 3.5) * 22deg)) scaleY(.85)}to{opacity:1;transform:rotate(calc((var(--i) - 3.5) * 22deg)) scaleY(1.12)}}
@keyframes msxAwSlash{0%{opacity:0;transform:rotate(-14deg) translateX(-60%)}30%{opacity:1}100%{opacity:0;transform:rotate(-14deg) translateX(40%)}}
@keyframes msxAwWrap{0%{opacity:0;transform:translateX(-50%) scale(.4)}100%{opacity:1;transform:translateX(-50%) scale(1)}}
@keyframes msxAwHold{from{opacity:.75;transform:translateX(-50%) scale(.96)}to{opacity:1;transform:translateX(-50%) scale(1.06)}}
@keyframes msxAwRay{0%{opacity:0;transform:translateX(-50%) scaleX(.2)}100%{opacity:1;transform:translateX(-50%) scaleX(1)}}
@keyframes msxAwHold2{from{opacity:.7}to{opacity:1}}
@keyframes msxAwFlash{0%{opacity:0}12%{opacity:1}100%{opacity:0}}
.msx-peakfx{position:absolute;pointer-events:none}
.msx-peakfx.back{left:-24%;right:-24%;bottom:-6%;height:96%;z-index:0}
.msx-peakfx.front{left:-8%;right:-8%;bottom:0;height:90%;z-index:4}
.msx-peakfx>i{position:absolute;font-style:normal}
.msx-peakfx .base{left:10%;right:10%;bottom:0;height:22%;border-radius:50%;background:radial-gradient(ellipse at 50% 60%,rgba(255,220,90,.85),rgba(255,120,30,.55) 45%,rgba(255,60,0,0) 72%);animation:msxPeakBase 1.2s ease-in-out infinite alternate}
.msx-peakfx .fl{bottom:4%;left:calc(14% + var(--i) * 15%);width:22%;height:72%;border-radius:50% 50% 35% 35% / 70% 70% 30% 30%;transform-origin:50% 100%;background:radial-gradient(ellipse 50% 62% at 50% 74%,rgba(255,250,190,1),rgba(255,180,40,.95) 30%,rgba(255,90,10,.75) 55%,rgba(230,40,0,0) 80%);animation:msxPeakFlame calc(.9s + var(--i) * .13s) ease-in-out infinite alternate;animation-delay:calc(var(--i) * -.37s)}
.msx-peakfx .fl:nth-child(1),.msx-peakfx .fl:nth-child(5){height:52%}
.msx-peakfx .fl:nth-child(2),.msx-peakfx .fl:nth-child(4){height:80%}
.msx-peakfx .fl:nth-child(3){height:100%}
.msx-peakfx .em{bottom:8%;left:calc(10% + var(--i) * 15%);width:5px;height:5px;border-radius:50%;background:#ffe08a;box-shadow:0 0 6px 2px rgba(255,140,30,.95);opacity:0;animation:msxPeakEmber 2.2s linear infinite;animation-delay:calc(var(--i) * .37s)}
.msx-peakfx.calm .fl,.msx-peakfx.calm .base{animation:none}
@keyframes msxPeakFlame{0%{transform:scaleY(.82) scaleX(1.04) skewX(-3deg);opacity:.75}100%{transform:scaleY(1.08) scaleX(.94) skewX(3deg);opacity:1}}
@keyframes msxPeakBase{from{opacity:.7}to{opacity:1}}
@keyframes msxPeakEmber{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(calc((var(--i) - 2.5) * 6px),-150px)}}
.msx-peakon>.msx-kira{position:relative;z-index:1;filter:drop-shadow(0 0 3px rgba(255,170,40,.95)) drop-shadow(0 0 9px rgba(255,90,10,.7))}
.msx-peak-card{position:absolute;left:0;right:0;top:12%;z-index:5;text-align:center;font-size:26px;font-weight:900;font-style:italic;color:#fff7cc;-webkit-text-stroke:3px #c2410c;paint-order:stroke fill;text-shadow:0 0 14px #fb923c,0 3px 0 #7c2d12;white-space:nowrap}
@media (prefers-reduced-motion: reduce){
  .msx .msx-aw-qi,.msx .msx-aw-slash{display:none}.msx .msx-aw .mon.aw-big{animation:none}
  .msx-peakfx .fl,.msx-peakfx .base{animation:none}.msx-peakfx.front{display:none}
  .msx-omen .g,.msx-omen .p,.msx-omen-on>.msx-kira,.msx-aw .msx-aw-wrap,.msx-aw-flash{animation:none}
  .msx-omen .p,.msx-aw-flash{display:none}
  .msx-aw .msx-aw-ray{animation:none}
}
`;
let msxAwCssDone = false;
const msxAwEnsureCss = () => {
  if (msxAwCssDone || typeof document === 'undefined') return;
  msxAwCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-awake-css', '1');
  el.textContent = MSX_AW_CSS;
  document.head.appendChild(el);
};
const MSX_BIRTH_STEPS = Object.freeze([1300, 2500, 3100]);
const msxBirthStone = () => typeof DISC_STONE_BASE === 'string' ? DISC_STONE_BASE : 'images/disc-icons/disc-stone-base.PNG';
const msxBirthCalm = () => {
  if (typeof msxFxCalm === 'function' && msxFxCalm()) return true;
  try {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {
    return false;
  }
};
const MSX_FX_SKIP_CSS = '.msx-fx-skip{position:absolute;right:12px;bottom:12px;z-index:8;min-height:44px;padding:0 18px;border-radius:999px;background:rgba(15,13,36,.82);border:2px solid rgba(255,255,255,.6);color:#fff;font-size:14px;font-weight:900;line-height:1;display:flex;align-items:center;justify-content:center;transition:opacity .45s ease}.msx-fx-skip.off{opacity:0;pointer-events:none}';
function MsxFxSkip({
  show = true,
  onSkip,
  attrs = null
}) {
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_FX_SKIP_CSS), React.createElement("button", _extends({
    type: "button",
    className: `msx-fx-skip${show ? '' : ' off'}`,
    "aria-hidden": show ? undefined : 'true',
    tabIndex: show ? 0 : -1,
    onClick: e => {
      e.stopPropagation();
      if (show && onSkip) onSkip();
    }
  }, show && attrs ? attrs : {}), "スキップ ⏭"));
}
function MsxBirth({
  run,
  v,
  ev,
  onDone
}) {
  msxBirthEnsureCss();
  const calm = msxBirthCalm();
  const [st, setSt] = React.useState(calm ? 3 : 0);
  React.useEffect(() => {
    if (calm || st >= 3) return undefined;
    const id = setTimeout(() => setSt(n => Math.min(3, n + 1)), MSX_BIRTH_STEPS[st] - (st ? MSX_BIRTH_STEPS[st - 1] : 0));
    return () => clearTimeout(id);
  }, [st]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(st === 1 ? [['awQi', 0]] : st === 2 ? [['awFlash', 0]] : st === 3 && !calm ? [['awKira', 0]] : [], [st]);
  const s = run.s;
  const fused = Boolean(run.from && typeof run.from.box === 'string');
  const name = run.nick || (typeof msxMonName === 'function' ? msxMonName(s.species) : '');
  return React.createElement(React.Fragment, null, typeof MsxBand === 'function' ? React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }) : null, React.createElement("div", {
    className: `v-scene msx-birth st${st}${calm ? ' calm' : ''}`,
    style: {
      flex: '1 1 0'
    },
    "data-msx-birth": st,
    onClick: () => setSt(n => Math.min(3, n + 1))
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s.turn).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("span", {
    className: "msx-birth-dim",
    "aria-hidden": "true"
  }), st < 3 ? React.createElement("span", {
    className: "msx-birth-stone",
    "aria-hidden": "true"
  }, React.createElement("img", {
    src: msxBirthStone(),
    alt: ""
  }), st >= 1 ? React.createElement("i", {
    className: "glow"
  }) : null) : null, st === 1 || st === 2 ? React.createElement("span", {
    className: "msx-birth-rays",
    "aria-hidden": "true"
  }, [0, 1, 2, 3, 4, 5, 6, 7].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))) : null, st === 2 ? React.createElement("span", {
    className: "msx-birth-flash",
    "aria-hidden": "true"
  }) : null, st >= 3 ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "gr",
    style: {
      bottom: 'calc(14% - 5px)'
    }
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon msx-birth-mon",
    style: {
      bottom: '14%',
      height: '46%'
    },
    live: true,
    noPeak: true
  })) : null, !calm ? React.createElement(MsxFxSkip, {
    show: st < 3,
    onSkip: () => setSt(3),
    attrs: {
      'data-msx-birth-skip': 1
    }
  }) : null, React.createElement("div", {
    className: "msx-birth-head"
  }, React.createElement("small", null, fused ? '合体円盤石' : 'ベースモンの円盤石'), st >= 3 ? `${name}が生まれた!` : null)), React.createElement("div", {
    className: "v-log"
  }, st >= 3 ? React.createElement(React.Fragment, null, "ここから", React.createElement("b", null, name), "の育成がはじまる。") : React.createElement(React.Fragment, null, "円盤石が、あたたかい光につつまれていく…")), React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    className: "go",
    disabled: st < 3,
    onClick: onDone,
    "data-msx-birth-next": true
  }, "育成を始める ▶")));
}
const MSX_BIRTH_CSS = `
.msx-birth-dim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 55%,rgba(255,255,255,0),rgba(15,23,42,.55));pointer-events:none;transition:opacity .6s}
.msx-birth.st3 .msx-birth-dim{opacity:.35}
.msx-birth-stone{position:absolute;left:50%;bottom:26%;width:46%;max-width:220px;aspect-ratio:1/1;transform:translateX(-50%);animation:msxBirthFloat 2.4s ease-in-out infinite}
.msx-birth-stone img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45))}
.msx-birth-stone .glow{position:absolute;inset:-18%;border-radius:50%;background:radial-gradient(circle,rgba(255,250,220,.95),rgba(253,224,71,.55) 40%,rgba(253,224,71,0) 70%);animation:msxBirthGlow .9s ease-in-out infinite alternate}
.msx-birth.st1 .msx-birth-stone,.msx-birth.st2 .msx-birth-stone{animation:msxBirthShake .18s linear infinite}
.msx-birth-rays{position:absolute;left:50%;bottom:calc(26% + 23%);width:0;height:0;pointer-events:none}
.msx-birth-rays i{position:absolute;left:-3px;bottom:0;width:6px;height:46vmin;max-height:300px;transform-origin:50% 100%;transform:rotate(calc(var(--i) * 45deg));background:linear-gradient(to top,rgba(255,251,235,.95),rgba(253,224,71,0));border-radius:3px;animation:msxBirthRay 1.2s ease-out infinite;animation-delay:calc(var(--i) * .07s)}
.msx-birth-flash{position:absolute;inset:0;background:#fff;animation:msxBirthFlash .6s ease-out forwards;pointer-events:none}
.msx-birth-mon{animation:msxBirthPop .7s cubic-bezier(.2,1.4,.4,1) both}
.msx-birth-head{position:absolute;left:50%;top:7%;transform:translateX(-50%);padding:6px 16px;border-radius:12px;background:rgba(15,23,42,.72);color:#fff;font-weight:900;font-size:17px;text-align:center;white-space:nowrap;box-shadow:0 0 0 2px rgba(253,224,71,.8)}
.msx-birth-head small{display:block;font-size:11px;color:#fde68a;font-weight:800}
.msx-birth.calm .msx-birth-stone,.msx-birth.calm .msx-birth-mon{animation:none}
@keyframes msxBirthFloat{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-8px)}}
@keyframes msxBirthShake{0%{transform:translateX(-50%) rotate(0)}25%{transform:translateX(calc(-50% - 3px)) rotate(-2deg)}75%{transform:translateX(calc(-50% + 3px)) rotate(2deg)}100%{transform:translateX(-50%) rotate(0)}}
@keyframes msxBirthGlow{from{opacity:.55;transform:scale(.92)}to{opacity:1;transform:scale(1.08)}}
@keyframes msxBirthRay{from{opacity:.95;transform:rotate(calc(var(--i) * 45deg)) scaleY(.3)}to{opacity:0;transform:rotate(calc(var(--i) * 45deg)) scaleY(1)}}
@keyframes msxBirthFlash{from{opacity:1}to{opacity:0}}
@keyframes msxBirthPop{from{opacity:0;transform:translateX(-50%) scale(.3)}to{opacity:1;transform:translateX(-50%) scale(1)}}
@media (prefers-reduced-motion: reduce){.msx-birth-stone,.msx-birth-rays i,.msx-birth-mon,.msx-birth-stone .glow{animation:none}}
`;
let msxBirthCssDone = false;
const msxBirthEnsureCss = () => {
  if (msxBirthCssDone || typeof document === 'undefined') return;
  msxBirthCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-birth-css', '1');
  el.textContent = MSX_BIRTH_CSS;
  document.head.appendChild(el);
};
const MSX_IS_STEPS = Object.freeze([1800, 420]);
const MSX_IS_YOSU = Object.freeze({
  sabori: '😪 サボりグセ',
  utsu: '😞 どんより',
  kega: '🤕 けが',
  himan: '🍖 肥満',
  kaze: '🤧 かぜ'
});
const msxIsCalm = () => typeof msxFxCalm === 'function' ? Boolean(msxFxCalm()) : false;
const msxIsJw = t => typeof jaWrap === 'function' ? jaWrap(t) : t;
const MSX_IS_WRAP = typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : {
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere'
};
function msxIssaGainList(before, s, SUC) {
  if (!before || !s) return [];
  const out = [];
  const d = (label, a, b) => {
    const x = Math.round((Number(b) || 0) - (Number(a) || 0));
    if (x) out.push({
      label,
      v: x
    });
  };
  d('🔋 体力の上限', before.hpMax, s.hpMax);
  d('❤️ 体力', before.hp, s.hp);
  if (SUC && typeof SUC.loyalOf === 'function') d('🤝 忠誠度', before.loyal, SUC.loyalOf(s));
  d('⭐ 人気', before.pop, s.pop);
  const had = Array.isArray(before.yosu) ? before.yosu : [];
  Object.keys(s.yosu || {}).filter(k => !had.includes(k)).forEach(k => out.push({
    label: '🔎 ようす',
    text: (MSX_IS_YOSU[k] || '').replace(/^\S+\s/, '') || 'ようすが変わった',
    bad: true
  }));
  return out;
}
function msxIssaLoyalAhead(s, SUC) {
  const half = SUC && SUC.LOYAL && SUC.LOYAL.half || 50;
  if (s && s.yosu && s.yosu.utsu) return '忠誠度は動かない(どんよりのあいだ)';
  const n = Math.max(0, Math.min(8, half - (Number(s && s.ama) || 0))) + Math.max(0, Math.min(7, half - (Number(s && s.fear) || 0)));
  return n > 0 ? `忠誠度 +${n}` : '忠誠度はもう上限';
}
function msxIssaOkText(k, gains) {
  if (!k || k.key !== 'loyal') return k ? k.ok : '';
  const g = (Array.isArray(gains) ? gains : []).find(x => x && x.label === '🤝 忠誠度');
  return g && g.v ? `忠誠度 ${g.v > 0 ? '+' : '−'}${Math.abs(g.v)}` : '忠誠度はもう上限(甘え度・恐れ度が50)';
}
function MsxIssaGains({
  items
}) {
  if (!items || !items.length) return null;
  return React.createElement("div", {
    className: "v-gains",
    "data-msx-issa-gains": true
  }, items.map((x, i) => React.createElement("span", {
    key: i,
    className: x.bad || x.v < 0 ? 'dn' : 'up',
    style: {
      '--i': i
    }
  }, React.createElement("small", null, x.label), React.createElement("b", null, x.text ? x.text : x.v > 0 ? `+${x.v}` : `−${-x.v}`))));
}
function MsxIssa({
  run,
  setRun,
  v,
  ev,
  ctx,
  bondLv,
  onDone
}) {
  msxIsEnsureCss();
  const {
    SUC
  } = msxSuc;
  useEffect(() => {
    if (typeof msxSeenMark === 'function') msxSeenMark('issa');
  }, []);
  const s = run.s;
  const res = run.out && run.out.issa ? run.out.issa : null;
  const choose = pick => {
    if (typeof msxSeenMark === 'function') msxSeenMark('issa', pick);
    const r = SUC.issa(s, pick);
    if (!r.out.ok) {
      onDone(run);
      return;
    }
    const prev = {
      hp: s.hp,
      hpMax: s.hpMax,
      pop: s.pop,
      loyal: typeof SUC.loyalOf === 'function' ? SUC.loyalOf(s) : 0,
      yosu: Object.keys(s.yosu || {})
    };
    setRun({
      ...run,
      s: r.state,
      out: {
        issa: r.out,
        before: s.stats,
        prev
      },
      log: [...(run.log || []), {
        turn: s.turn,
        t: `イッサ博士: ${pick === 'none' ? 'ことわった' : r.out.win ? '成功' : '失敗'}`
      }].slice(-20)
    });
  };
  if (res) return React.createElement(MsxIssaResult, {
    key: `is-${s.turn}`,
    run: run,
    res: res,
    v: v,
    ev: ev,
    ctx: ctx,
    onNext: () => onDone({
      ...run,
      out: null
    })
  });
  return React.createElement(MsxIssaMeet, {
    run: run,
    v: v,
    ev: ev,
    ctx: ctx,
    onChoose: choose
  });
}
const MSX_ISSA_VID = Object.freeze({
  alpha: 'images/success/issa-entrance-alpha.webm',
  bg: 'images/success/issa-entrance-bg.mp4'
});
const msxIssaVidKind = () => {
  try {
    if (typeof document === 'undefined' || typeof navigator === 'undefined') return null;
    if (typeof window !== 'undefined' && (window.__msxIssaVidForce === 'alpha' || window.__msxIssaVidForce === 'bg')) return window.__msxIssaVidForce;
    const v = document.createElement('video');
    if (!v || typeof v.canPlayType !== 'function') return null;
    const ua = String(navigator.userAgent || '');
    const ios = /iPad|iPhone|iPod/.test(ua) || navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints) > 1;
    const appleWebkit = ios || /AppleWebKit/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/.test(ua);
    if (!appleWebkit && v.canPlayType('video/webm; codecs="vp9"')) return 'alpha';
    if (v.canPlayType('video/mp4; codecs="avc1.64001F"') || v.canPlayType('video/mp4')) return 'bg';
    return null;
  } catch (e) {
    return null;
  }
};
function MsxIssaVid({
  kind,
  out = false,
  onEnd
}) {
  const ref = useRef(null);
  const on = useRef(false);
  const done = useRef(false);
  const end = () => {
    if (!done.current) {
      done.current = true;
      onEnd();
    }
  };
  useEffect(() => {
    const v = ref.current;
    if (!v) {
      end();
      return undefined;
    }
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    if (typeof window !== 'undefined' && Number(window.__msxIssaVidRate) > 0) v.playbackRate = Number(window.__msxIssaVidRate);
    const t = setTimeout(() => {
      if (!on.current) end();
    }, 2500);
    try {
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(end);
    } catch (e) {
      end();
    }
    return () => clearTimeout(t);
  }, []);
  const props = {
    ref,
    src: MSX_ISSA_VID[kind],
    muted: true,
    playsInline: true,
    'webkit-playsinline': 'true',
    preload: 'auto',
    disablePictureInPicture: true,
    controls: false,
    onPlaying: () => {
      on.current = true;
    },
    onEnded: end,
    onError: end,
    'aria-hidden': 'true',
    'data-msx-issa-vid': kind
  };
  return kind === 'alpha' ? React.createElement("div", {
    className: "msx-is-vw"
  }, React.createElement("video", _extends({
    className: "msx-is-vid"
  }, props))) : React.createElement("video", _extends({
    className: `msx-is-vbg${out ? ' out' : ''}`
  }, props));
}
function MsxIssaMeet({
  run,
  v,
  ev,
  ctx,
  onChoose
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const calm = msxIsCalm();
  const [pick, setPick] = useState('hp');
  const meet = msxPickLine(ctx, s.issaMet > 0 ? 'issa.meet.again' : 'issa.meet.first', {
    who: 'issa'
  });
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(calm ? [] : [['issaIn', 120]], []);
  const sel = MSX_ISSA_KEYS.find(x => x.key === pick);
  const [vid, setVid] = useState(() => calm ? null : msxIssaVidKind());
  const [vOut, setVOut] = useState(false);
  const usedVid = useRef(Boolean(vid));
  const vidEnd = () => {
    if (vid === 'bg') {
      setVOut(true);
      setTimeout(() => setVid(null), 300);
    } else setVid(null);
  };
  return React.createElement(React.Fragment, null, React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: `v-scene msx-is meet${calm ? ' calm' : ''}`,
    style: {
      flex: '1 1 0'
    },
    "data-msx-issa": "meet"
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/monhero_night.jpg",
    alt: ""
  }), React.createElement("div", {
    className: "sh",
    style: {
      background: '#0f0d2466'
    }
  }), usedVid.current ? null : React.createElement(React.Fragment, null, React.createElement("span", {
    className: "msx-is-ring",
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "msx-is-spark",
    "aria-hidden": "true"
  }, [0, 1, 2, 3, 4, 5].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  })))), vid === 'alpha' ? React.createElement(MsxIssaVid, {
    kind: "alpha",
    onEnd: vidEnd
  }) : React.createElement("img", {
    className: `v-issa${usedVid.current ? '' : ' msx-is-in'}`,
    src: MSX_ISSA_ART,
    alt: "イッサ博士",
    "data-msx-issa-still": true
  }), React.createElement("div", {
    className: "v-machine msx-is-mc"
  }, "⚙️💡", React.createElement("small", null, "のびのび装置"), React.createElement(MsxMonArt, {
    run: run,
    style: {
      height: '46%',
      aspectRatio: '1',
      objectFit: 'contain'
    }
  })), React.createElement(MsxEvHead, {
    kind: "issa",
    className: "msx-is-band",
    style: {
      top: 'auto',
      bottom: 8,
      borderRadius: '0 99px 99px 0'
    },
    title: "イッサ博士があらわれた!"
  }), vid ? null : React.createElement("div", {
    className: "v-ibub msx-is-bub",
    style: MSX_IS_WRAP
  }, msxIsJw(`「${meet ? meet.t : 'やっほー! ちょっと強くなってみない?'}」`)), vid === 'bg' ? React.createElement(MsxIssaVid, {
    kind: "bg",
    out: vOut,
    onEnd: vidEnd
  }) : null, usedVid.current && typeof MsxFxSkip === 'function' ? React.createElement(MsxFxSkip, {
    show: Boolean(vid) && !vOut,
    onSkip: vidEnd,
    attrs: {
      'data-msx-issa-skip': 1
    }
  }) : null), React.createElement("div", {
    className: "v-six msx-is-six"
  }, MSX_ISSA_KEYS.map((x, i) => {
    const p = SUC.issaRate(s, x.key);
    const dots = Math.max(1, Math.min(4, Math.round(p * 4)));
    return React.createElement("button", {
      type: "button",
      key: x.key,
      className: `v-ix${pick === x.key ? ' sel' : ''}`,
      style: {
        '--i': i
      },
      onClick: () => setPick(x.key)
    }, cardIconNode(x.icon, 16), " ", x.name, React.createElement("span", {
      className: "pr"
    }, "成功", [0, 1, 2, 3].map(j => React.createElement("i", {
      key: j,
      className: j < dots ? 'on' : ''
    }))), React.createElement("span", {
      className: "ok"
    }, "⭕ ", x.key === 'loyal' ? msxIssaLoyalAhead(s, SUC) : x.ok), React.createElement("span", {
      className: "ng"
    }, "❌ ", x.ng));
  }), React.createElement("button", {
    type: "button",
    className: `v-ix no${pick === 'none' ? ' sel' : ''}`,
    style: {
      '--i': MSX_ISSA_KEYS.length
    },
    onClick: () => setPick('none')
  }, "🙅 何もしない", React.createElement("span", {
    className: "ok",
    style: {
      color: '#cbd5e1'
    }
  }, "ことわる。損はない"), React.createElement("span", {
    className: "ng",
    style: {
      color: '#94a3b8'
    }
  }, "「えー、ノリ悪いなぁ」"))), React.createElement("div", {
    className: "v-ft",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => onChoose(pick),
    "data-msx-issa-go": true
  }, pick === 'none' ? 'ことわる' : `${sel ? sel.icon : ''} ${sel ? sel.name : ''}に賭ける ▶`)));
}
function MsxIssaResult({
  run,
  res,
  v,
  ev,
  ctx,
  onNext
}) {
  const s = run.s;
  const calm = msxIsCalm();
  const k = MSX_ISSA_KEYS.find(x => x.key === res.choice);
  const none = !k;
  const win = Boolean(k && res.win);
  const [st, setSt] = useState(none || calm ? 2 : 0);
  useEffect(() => {
    if (st >= 2) return undefined;
    const id = setTimeout(() => setSt(n => Math.min(2, n + 1)), MSX_IS_STEPS[st]);
    return () => clearTimeout(id);
  }, [st]);
  const drum = [0, 380, 700, 960, 1170, 1340, 1480, 1590, 1680].map(ms => ['issaDrum', ms]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(st === 0 ? drum : st === 1 ? [[win ? 'issaZap' : 'issaPuff', 0]] : st === 2 && !none ? win ? [['issaWin', 0], ['issaWin2', 260]] : [['issaLose', 0]] : [], [st]);
  const said = k ? msxPickLine(ctx, `issa.${win ? 'ok' : 'ng'}.${k.line}`, {
    who: 'issa'
  }) : msxPickLine(ctx, 'issa.bye', {
    who: 'issa'
  });
  const ups = {};
  if (run.out.before) MSX_STATS.forEach(x => {
    const d = s.stats[x] - run.out.before[x];
    if (d) ups[x] = d;
  });
  const hasUps = Object.keys(ups).length > 0;
  const gains = msxIssaGainList(run.out.prev, s, msxSuc.SUC);
  const tone = none ? 'none' : win ? 'win' : 'lose';
  const done = st >= 2;
  return React.createElement(React.Fragment, null, React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: `v-scene msx-is res st${st} ${tone}${calm ? ' calm' : ''}`,
    style: {
      flex: '1 1 0'
    },
    "data-msx-issa": done ? tone : 'drum'
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/monhero_night.jpg",
    alt: ""
  }), React.createElement("div", {
    className: "sh",
    style: {
      background: '#0f0d2466'
    }
  }), done && win ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "v-burst msx-is-rays",
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "msx-is-conf",
    "aria-hidden": "true"
  }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  })))) : null, st < 2 ? React.createElement("span", {
    className: "msx-is-dim",
    "aria-hidden": "true"
  }) : null, React.createElement("img", {
    className: `v-issa${done && !win && !none ? ' sad' : ''}${st === 0 ? ' back' : ''}`,
    src: MSX_ISSA_ART,
    alt: "イッサ博士"
  }), st < 2 ? React.createElement("div", {
    className: "v-machine msx-is-go"
  }, "⚙️💡", React.createElement("small", null, "のびのび装置"), React.createElement(MsxMonArt, {
    run: run,
    style: {
      height: '46%',
      aspectRatio: '1',
      objectFit: 'contain'
    }
  }), React.createElement("span", {
    className: "msx-is-lamp",
    "aria-hidden": "true"
  }, [0, 1, 2].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  })))) : React.createElement(MsxMonArt, {
    run: run,
    className: `mon msx-is-mon ${tone}`,
    style: {
      left: '70%',
      bottom: '12%',
      height: '44%'
    },
    live: win
  }), st === 0 ? React.createElement("div", {
    className: "msx-is-chip"
  }, k ? `${k.icon} ${k.name}に賭けた!` : '', React.createElement("small", null, "装置が うなりを上げている…")) : null, st === 1 ? React.createElement("span", {
    className: `msx-is-flash ${win ? 'w' : 'g'}`,
    "aria-hidden": "true"
  }) : null, st === 1 && !win ? React.createElement("span", {
    className: "msx-is-smoke",
    "aria-hidden": "true"
  }, [0, 1, 2, 3, 4].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))) : null, done && !win && !none ? React.createElement("span", {
    className: "msx-is-smoke after",
    "aria-hidden": "true"
  }, [0, 1, 2].map(i => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }))) : null, done && k ? React.createElement("div", {
    className: `v-stamp msx-pop ${win ? 'msx-is-win' : 'ng'}`,
    style: {
      top: '3%',
      fontSize: win ? 46 : 40
    }
  }, win ? '大成功!' : '失敗…', React.createElement("small", null, win ? '装置がぴかーっと光った' : '装置から煙が…')) : null, st === 0 ? React.createElement("div", {
    className: "v-ibub",
    style: {
      top: 'auto',
      bottom: 8,
      left: 8,
      right: '44%',
      ...MSX_IS_WRAP
    }
  }, msxIsJw('「スイッチ、オン! …どうなるかな〜?」')) : null, done && said ? React.createElement("div", {
    className: "v-ibub msx-is-bub2",
    style: {
      top: 'auto',
      bottom: 8,
      left: 8,
      right: '44%',
      ...MSX_IS_WRAP
    }
  }, msxIsJw(`「${said.t}」`)) : null, st < 2 && !calm ? React.createElement("div", {
    className: "msx-is-ctl"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setSt(2),
    "data-msx-issa-skip": true
  }, "スキップ ⏭")) : null), done ? React.createElement(React.Fragment, null, hasUps ? React.createElement(MsxStRow, {
    who: s,
    stats: s.stats,
    ups: ups
  }) : null, React.createElement(MsxIssaGains, {
    items: gains
  }), React.createElement("div", {
    className: "v-log"
  }, React.createElement("span", {
    className: "hd2"
  }, k ? `${k.icon} ${k.name}` : '🙅 何もしない'), React.createElement("br", null), k ? win ? `⭕ ${msxIssaOkText(k, gains)}` : `❌ ${k.ng}` : 'ことわった。何も変わらない', !none && !hasUps && !gains.length ? '(変化なし)' : ''), React.createElement("div", {
    className: "v-ft",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: onNext,
    "data-msx-issa-next": true
  }, "次へ ▶"))) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "v-log",
    style: MSX_IS_WRAP
  }, msxIsJw(`${k ? `${k.icon} ${k.name}に賭けた。` : ''}のびのび装置が、ガタガタと震えている…`)), React.createElement("div", {
    className: "v-ft",
    style: {
      marginTop: 6
    }
  }, React.createElement("button", {
    type: "button",
    className: "go",
    disabled: true
  }, "…"))));
}
const MSX_IS_CSS = `
.msx .msx-is .v-issa{transition:filter .4s,transform .4s}
.msx .msx-is .v-issa.back{transform:translateX(-14%) scale(.92);filter:brightness(.8) drop-shadow(0 6px 6px #000a)}
.msx .msx-is .v-issa.sad{filter:grayscale(.45) brightness(.82) drop-shadow(0 6px 6px #000a)}
.msx .msx-is-vw{position:absolute;left:2%;bottom:-58%;height:150%;aspect-ratio:305/900;pointer-events:none}
.msx .msx-is-vw video{position:absolute;left:-43.4%;top:-6.97%;width:187.3%;height:112.9%;max-width:none;max-height:none;object-fit:fill;filter:drop-shadow(0 6px 6px #000a)}
.msx .msx-is-vbg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 6%;z-index:7;background:#0b1030;transition:opacity .3s;pointer-events:none}
.msx .msx-is-vbg.out{opacity:0}
.msx .msx-is.meet .msx-is-in{animation:msxIsIn .62s cubic-bezier(.2,1.25,.4,1) both}
.msx .msx-is.meet .msx-is-mc{animation:msxIsUp .45s ease-out .35s both}
.msx .msx-is.meet .msx-is-band{animation:msxIsBand .4s cubic-bezier(.2,1.3,.4,1) .45s both}
.msx .msx-is.meet .msx-is-bub{animation:msxIsPop .35s cubic-bezier(.2,1.4,.4,1) .8s both;transform-origin:0 100%}
.msx .msx-is-six .v-ix{animation:msxIsUp .3s ease-out both;animation-delay:calc(1s + var(--i) * 60ms)}
.msx .msx-is-ring{position:absolute;left:30%;top:46%;width:10px;height:10px;margin:-5px;border-radius:50%;border:3px solid #fde047;opacity:0;animation:msxIsRing .7s ease-out .05s both;pointer-events:none}
.msx .msx-is-spark i{position:absolute;left:30%;top:42%;width:8px;height:8px;border-radius:2px;background:#fde68a;box-shadow:0 0 8px #fde047;opacity:0;transform:rotate(calc(var(--i) * 60deg)) translateY(0);animation:msxIsSpark .7s ease-out .1s both;pointer-events:none}
.msx .msx-is-dim{position:absolute;inset:0;background:radial-gradient(circle at 70% 55%,#0000 0 22%,#000a 60%);pointer-events:none}
.msx .msx-is .v-machine.msx-is-go{left:50%;right:auto;bottom:16%;width:46%;margin:0;transform:translateX(-50%);animation:msxIsShake .14s linear infinite;box-shadow:0 0 40px #22d3eecc,inset 0 0 18px #22d3ee88;z-index:2}
.msx .msx-is.st0 .v-machine.msx-is-go{animation:msxIsShake .14s linear infinite,msxIsGlow .5s ease-in-out infinite alternate}
.msx .msx-is-lamp{position:absolute;top:6px;right:8px;display:flex;gap:4px}
.msx .msx-is-lamp i{width:8px;height:8px;border-radius:50%;background:#f87171;box-shadow:0 0 6px #f87171;animation:msxIsLamp .36s steps(1) infinite;animation-delay:calc(var(--i) * .12s)}
.msx .msx-is-chip{position:absolute;left:0;right:0;margin:0 auto;width:max-content;max-width:92%;top:5%;background:#1e1a36ee;border:1.5px solid #fde047;border-radius:14px;padding:6px 14px;color:#fde047;font-weight:900;font-size:15px;text-align:center;white-space:nowrap;z-index:3;animation:msxIsPop .3s cubic-bezier(.2,1.4,.4,1) both}
.msx .msx-is-chip small{display:block;font-size:11px;color:#e2e8f0;font-weight:800;animation:msxIsBlink .8s ease-in-out infinite alternate}
.msx .msx-is-flash{position:absolute;inset:0;z-index:4;pointer-events:none;animation:msxIsFlash .42s ease-out both}
.msx .msx-is-flash.w{background:radial-gradient(circle at 50% 55%,#fff 0 30%,#fef9c3 60%,#fde04700)}
.msx .msx-is-flash.g{background:radial-gradient(circle at 50% 60%,#94a3b8cc 0 30%,#33415500 75%)}
.msx .msx-is-smoke{position:absolute;left:30%;right:10%;bottom:20%;height:50%;pointer-events:none;z-index:3}
.msx .msx-is-smoke i{position:absolute;left:calc(var(--i) * 18%);bottom:0;width:38%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#cbd5e1 0 40%,#64748b00 70%);opacity:0;animation:msxIsSmoke 1.4s ease-out both;animation-delay:calc(var(--i) * 70ms)}
.msx .msx-is-smoke.after i{animation:msxIsSmoke 2.4s ease-out infinite;animation-delay:calc(var(--i) * .7s)}
.msx .msx-is-rays{animation:msxIsSpin 9s linear infinite;transform-origin:50% 42%;inset:-30%}
.msx .msx-is-conf i{position:absolute;top:-6%;left:calc(4% + var(--i) * 8%);width:7px;height:12px;border-radius:2px;background:hsl(calc(var(--i) * 37deg),90%,62%);animation:msxIsConf 2.2s linear both;animation-delay:calc(var(--i) * 90ms);pointer-events:none;z-index:2}
.msx .msx-is-win{animation:msxIsWin .55s cubic-bezier(.2,1.5,.35,1) both!important;text-shadow:0 4px 0 #9a3412,0 0 30px #fde047,0 0 60px #fb923c}
.msx .msx-is-mon.win{animation:msxIsHop .5s ease-out .15s 2}
.msx .msx-is-mon.lose{filter:grayscale(.3) brightness(.9)}
.msx .msx-is-bub2{animation:msxIsPop .35s cubic-bezier(.2,1.4,.4,1) .35s both;transform-origin:0 100%}
.msx .msx-is-ctl{position:absolute;right:8px;bottom:8px;z-index:5}
.msx .msx-is-ctl button{min-height:44px;min-width:76px;padding:0 12px;border-radius:99px;background:#0f0d24cc;border:1.5px solid #94a3b8;color:#e2e8f0;font-weight:900;font-size:12px}
.msx .v-gains{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;margin-top:6px}
.msx .v-gains span{display:flex;flex-direction:column;align-items:center;min-width:76px;padding:4px 10px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;text-align:center;animation:msxIsUp .3s ease-out both;animation-delay:calc(.15s + var(--i) * 80ms)}
.msx .v-gains small{font-size:10.5px;font-weight:800;color:#cbd5e1;white-space:nowrap}
.msx .v-gains b{font-size:16px;font-weight:900;line-height:1.2;white-space:nowrap}
.msx .v-gains .up{border-color:#fde04788}.msx .v-gains .up b{color:#fde047}
.msx .v-gains .dn{border-color:#f8717188}.msx .v-gains .dn b{color:#f87171}
.msx .msx-is.calm *,.msx .msx-is-six.calm *{animation:none!important}
@media (prefers-reduced-motion:reduce){.msx .msx-is *,.msx .msx-is-six .v-ix,.msx .v-gains span{animation:none!important}}
@keyframes msxIsIn{0%{transform:translateX(70%) rotate(8deg);opacity:0}70%{opacity:1}100%{transform:none;opacity:1}}
@keyframes msxIsUp{0%{transform:translateY(14px);opacity:0}100%{transform:none;opacity:1}}
@keyframes msxIsBand{0%{transform:translateX(-100%)}100%{transform:none}}
@keyframes msxIsPop{0%{transform:scale(.4);opacity:0}100%{transform:none;opacity:1}}
@keyframes msxIsRing{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(26)}}
@keyframes msxIsSpark{0%{opacity:1}100%{opacity:0;transform:rotate(calc(var(--i) * 60deg)) translateY(-120px)}}
@keyframes msxIsShake{0%{transform:translateX(-50%) rotate(0)}25%{transform:translateX(calc(-50% - 2px)) rotate(-1.2deg)}75%{transform:translateX(calc(-50% + 2px)) rotate(1.2deg)}100%{transform:translateX(-50%) rotate(0)}}
@keyframes msxIsGlow{0%{filter:brightness(1)}100%{filter:brightness(1.35)}}
@keyframes msxIsLamp{0%{opacity:1}50%{opacity:.25}}
@keyframes msxIsBlink{0%{opacity:.55}100%{opacity:1}}
@keyframes msxIsFlash{0%{opacity:0}25%{opacity:1}100%{opacity:0}}
@keyframes msxIsSmoke{0%{opacity:0;transform:translateY(0) scale(.5)}25%{opacity:.85}100%{opacity:0;transform:translateY(-90%) scale(1.4)}}
@keyframes msxIsSpin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}
@keyframes msxIsConf{0%{transform:translateY(0) rotate(0);opacity:1}100%{transform:translateY(560%) rotate(540deg);opacity:0}}
@keyframes msxIsWin{0%{transform:scale(2.6) rotate(-8deg);opacity:0}100%{transform:none;opacity:1}}
@keyframes msxIsHop{0%,100%{transform:translateY(0)}40%{transform:translateY(-12%)}}
`;
let msxIsCssDone = false;
const msxIsEnsureCss = () => {
  if (msxIsCssDone || typeof document === 'undefined') return;
  msxIsCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-issa-css', '1');
  el.textContent = MSX_IS_CSS;
  document.head.appendChild(el);
};
const MSX_SEEN_KEY = 'mh_monsuc_event_seen_v1';
const MSX_SEEN_MAX = 4000;
const msxSeenId = k => typeof k === 'string' && k.length > 0 && k.length <= 72 && /^[A-Za-z0-9._-]+$/.test(k);
const msxSeenEndId = k => msxSeenId(k) && /^story\.[A-Za-z0-9_-]+\.ep4\.(good|bitter)$/.test(k);
const msxSeenNorm = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const map = m => {
    const out = {};
    if (m && typeof m === 'object' && !Array.isArray(m)) Object.keys(m).slice(0, MSX_SEEN_MAX).forEach(k => {
      if (msxSeenId(k) && m[k]) out[k] = 1;
    });
    return out;
  };
  const ends = {};
  if (o.ends && typeof o.ends === 'object' && !Array.isArray(o.ends)) {
    Object.keys(o.ends).slice(0, MSX_SEEN_MAX).forEach(k => {
      if (msxSeenEndId(k) && o.ends[k] === 1) ends[k] = 1;
    });
  }
  return {
    ...o,
    v: 1,
    ch: map(o.ch),
    ev: map(o.ev),
    ends
  };
};
let msxSeenCache = null;
let msxSeenLoading = null;
const msxSeenSubs = new Set();
const msxSeenNotify = () => msxSeenSubs.forEach(f => {
  try {
    f(n => n + 1);
  } catch (e) {}
});
const msxSeenLoad = () => {
  if (msxSeenLoading) return msxSeenLoading;
  msxSeenLoading = Promise.resolve(typeof storeGet === 'function' ? storeGet(MSX_SEEN_KEY, null) : null).catch(() => null).then(raw => {
    msxSeenCache = msxSeenNorm(raw);
    msxSeenNotify();
    return msxSeenCache;
  });
  return msxSeenLoading;
};
let msxSeenWriting = Promise.resolve();
const msxSeenMark = (evId, c = null, end = null) => {
  if (!msxSeenId(evId)) return;
  if (!msxSeenCache) {
    msxSeenLoad().then(() => msxSeenMark(evId, c, end));
    return;
  }
  const chId = c != null && c !== '' ? `${evId}.${c}` : null;
  const addEv = !msxSeenCache.ev[evId];
  const addCh = chId && msxSeenId(chId) && !msxSeenCache.ch[chId];
  const endId = end === 'good' || end === 'bitter' ? `${evId}.${end}` : null;
  const addEnd = msxSeenEndId(endId) && !msxSeenCache.ends[endId];
  if (!addEv && !addCh && !addEnd) return;
  const next = {
    ...msxSeenCache
  };
  if (addEv) next.ev = {
    ...next.ev,
    [evId]: 1
  };
  if (addCh) next.ch = {
    ...next.ch,
    [chId]: 1
  };
  if (addEnd) next.ends = {
    ...next.ends,
    [endId]: 1
  };
  msxSeenCache = next;
  if (typeof storeSet === 'function') msxSeenWriting = msxSeenWriting.then(() => storeSet(MSX_SEEN_KEY, next)).catch(() => {});
  msxSeenNotify();
};
const useMsxSeen = () => {
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    msxSeenSubs.add(tick);
    msxSeenLoad();
    return () => {
      msxSeenSubs.delete(tick);
    };
  }, []);
  return msxSeenCache || msxSeenNorm(null);
};
const msxFxStatRange = size => {
  try {
    const SUC = msxSuc.SUC;
    const C = typeof MASMON_CALC !== 'undefined' ? MASMON_CALC : null;
    if (!SUC || !SUC.BASE || !C) return '';
    const type = 2;
    const v = [];
    for (let i = 0; i < 10; i++) v.push(SUC.BASE.light * (Number(size) || 0) * C.ageMult(type, i / 10 + 0.01));
    const lo = Math.max(1, Math.round(Math.min(...v)));
    const hi = Math.max(lo, Math.round(Math.max(...v)));
    return lo === hi ? `+${lo}` : `+${lo}〜${hi}`;
  } catch (e) {
    return '';
  }
};
const MSX_FX_NOTE = '能力の上がり幅は、型「普通」・素質Cのモンスターの目安(育成の時期で変わります)';
const MSX_FX_SIZE = n => n >= 2 ? '大' : n >= 1 ? '中' : '小';
const MSX_FX_TARGET = Object.freeze({
  main: '得意の能力',
  all: '全能力',
  rand: 'どれかの能力',
  cheer: '編成のモンスターの得意な能力',
  type: 'タイプの得意な能力'
});
const MSX_FX_FLAG = Object.freeze({
  guts: '次の大会でガッツ +',
  goalPlus: '期の目標のごほうびアップ',
  baseBoost: 'ベースモンの効きアップ',
  injRisk: 'けがをしやすくなる',
  fav: '好きなトレーニングができる',
  tagSeen: '友情タッグに目ざめる'
});
const MSX_FX_GOAL = Object.freeze({
  star: '目標「スター」',
  toku: '目標「得意をのばす」',
  naka: '目標「みんなと仲良く」'
});
const msxSigned = n => n > 0 ? `+${n}` : `−${Math.abs(n)}`;
const msxFxText = f => {
  if (!Array.isArray(f)) return '';
  const [k, a, b] = f;
  const BUFFS = msxSuc && msxSuc.SUC && msxSuc.SUC.events ? msxSuc.SUC.events.BUFFS || {} : {};
  if (k === 'st') {
    const r = msxFxStatRange(b);
    return `${typeof MSX_STAT_NAME !== 'undefined' && MSX_STAT_NAME[a] || MSX_FX_TARGET[a] || '能力'} ${r || `${MSX_FX_SIZE(Number(b) || 0)}アップ`}`;
  }
  if (k === 'loy') return `忠誠度 ${msxSigned(Number(a) || 0)}`;
  if (k === 'ama') return `甘え度 ${msxSigned(Number(a) || 0)}`;
  if (k === 'fear') return `恐れ度 ${msxSigned(Number(a) || 0)}`;
  if (k === 'pop') return `人気 ${msxSigned(a)}`;
  if (k === 'popHi') return `人気 ${msxSigned(a)}(人気60〜のとき)`;
  if (k === 'hp') return `体力 ${msxSigned(a)}%(最大の)`;
  if (k === 'str') return `ストレス ${msxSigned(a)}`;
  if (k === 'bond') return `${a === 'aid' ? '助手' : a === 'team' ? '編成みんな' : '編成のモンスター'}の親密度 ${msxSigned(b)}`;
  if (k === 'buff') return BUFFS[a] ? typeof msxBuffGrantText === 'function' ? msxBuffGrantText(a) : `${BUFFS[a].icon} ${BUFFS[a].name}` : 'いい調子になる';
  if (k === 'fame') return `賞金 ${msxSigned(a)}G`;
  if (k === 'pts') return `能力ポイント ${msxSigned(a)}`;
  if (k === 'mas') return `技の熟練 ${msxSigned(Number(a) || 0)}`;
  if (k === 'flag') return MSX_FX_FLAG[a] || 'いいことがある';
  if (k === 'goal') return MSX_FX_GOAL[a] || '期の目標を決める';
  if (k === 'apt') return a === 'low' ? '1番低い間合い適性 +1段' : '1番高い間合い適性 +1段';
  return '';
};
const msxFxLine = list => {
  const t = (Array.isArray(list) ? list : []).map(msxFxText).filter(Boolean);
  return t.length ? t.join('・') : 'なにも変わらない';
};
const msxChoiceLines = ch => {
  if (!ch || typeof ch !== 'object') return ['お話の続きが変わる'];
  const out = [];
  if (ch.need && ch.need.fame) out.push(`賞金 ${ch.need.fame}G が要る`);
  if (ch.pay) out.push(`賞金 −${ch.pay}G`);
  if (ch.lottery) out.push('おみくじを引く(大吉・吉・…)');
  if (ch.p) {
    out.push(`成功 ${Math.round(ch.p * 100)}%: ${msxFxLine(ch.ok)}`);
    out.push(`失敗: ${msxFxLine(ch.ng)}`);
  } else if (ch.fx) out.push(msxFxLine(ch.fx));
  return out.length ? out : ['なにも変わらない'];
};
const msxEvChoice = (evId, c) => {
  const E = msxSuc && msxSuc.SUC && msxSuc.SUC.events;
  const e = E && E.BY_ID ? E.BY_ID[evId] : null;
  return e && e.ch ? e.ch[c] || (c === 'a' && e.ch.fx ? e.ch : null) : null;
};
const msxChoiceNoteSrc = (open, ev0, chOf) => chOf(open).map(c => open.ep != null || String(open.id).startsWith('story.') || open.id === 'issa' ? '' : msxChoiceLines(msxEvChoice(open.id, c)).join(' ')).join(' ');
function MsxChoiceInfo({
  evId,
  c,
  open
}) {
  msxDexEnsureCss();
  const seen = useMsxSeen();
  if (!open) return null;
  const known = Boolean(seen.ch[`${evId}.${c}`]);
  const lines = known ? String(evId).startsWith('story.') ? ['お話の続きが変わる'] : msxChoiceLines(msxEvChoice(evId, c)) : ['？？？'];
  return React.createElement("div", {
    className: "msx-chinfo",
    "data-msx-chinfo": known ? 'known' : 'unknown'
  }, lines.map((l, i) => React.createElement("div", {
    key: i
  }, l)), known ? null : React.createElement("small", null, "1度選ぶと、効果が分かるようになる"), known && lines.some(l => /\+\d+〜?\d*/.test(l) && /(ライフ|ちから|かしこさ|命中|回避|丈夫さ|能力)/.test(l)) ? React.createElement("small", null, MSX_FX_NOTE) : null);
}
const MSX_EV_TITLE = Object.freeze({
  'ev.daily.nut': '道ばたの木の実',
  'ev.daily.rain': '雨の日のトレーニング',
  'ev.daily.night': '星のきれいな夜',
  'ev.daily.kids': '子どもたちが集まってきた',
  'ev.daily.sweets': '新作スイーツ',
  'ev.daily.book': '古い本',
  'ev.daily.chase': '追いかけっこ',
  'ev.daily.juggler': '大道芸人',
  'ev.daily.arm': '腕ずもう',
  'ev.daily.dream': 'こわい夢',
  'ev.daily.picky': '好ききらい',
  'ev.daily.mirror': '鏡の前の決めポーズ',
  'ev.daily.lost': '迷子',
  'ev.daily.range': 'ひとりで間合いの稽古',
  'ev.daily.map': '宝の地図',
  'ev.daily.gift': 'ファンからの贈り物',
  'ev.daily.alone': 'ひとりで自主練',
  'ev.small.omikuji': 'おみくじ',
  'ev.small.nut': 'あやしい木の実',
  'ev.team.selfdrill': '編成のモンスターの自主練',
  'ev.team.senpai': '先輩の背中',
  'ev.team.fight': '編成どうしのケンカ',
  'ev.team.base': 'ベースモンのがんばり',
  'ev.team.friend': 'フレンドのモンスターが来た',
  'ev.team.typeskill': '得意技を教わる',
  'ev.team.sync': '息ぴったり',
  'ev.team.tagwake': '心がつながった',
  'ev.self.anniv': '初めての育成記念日',
  'ev.self.peakin': '伸びどきが来た',
  'ev.self.peakout': '落ち着いてきた',
  'ev.self.slump': 'スランプ',
  'ev.self.favtrain': '好きなトレーニング',
  'ev.self.selfish': 'ご機嫌ななめ',
  'ev.self.clingy': '甘えんぼ',
  'ev.goal.pick': '期の目標を決める',
  'ev.goal.done': '目標達成',
  'ev.goal.miss': '目標に届かなかった',
  'ev.body.injury': 'けがの手前',
  'ev.body.runaway': '元気がない',
  'ev.body.healed': '治った',
  'ev.body.home': '帰ってきた',
  'ev.season.jan1': '初もうで',
  'ev.season.jan2': '書きぞめ',
  'ev.season.jan3': '新年の願い事',
  'ev.season.apr1': 'お花見',
  'ev.season.apr2': '春の町',
  'ev.season.apr3': '1年前の写真',
  'ev.season.aug1': '夏祭りの金魚すくい',
  'ev.season.aug2': '夏祭りの力くらべ',
  'ev.season.aug3': '花火',
  'ev.season.oct1': 'ハロウィンの仮装',
  'ev.season.oct2': 'ハロウィンのお菓子',
  'ev.season.oct3': 'ハロウィンのきもだめし',
  'ev.season.dec1': '大そうじ',
  'ev.season.dec2': '1年のふりかえり',
  'ev.season.dec3': '最後の年に向けて',
  'ev.season.xmas1': 'クリスマスの飾りつけ',
  'ev.season.xmas2': 'サンタのお手伝い',
  'ev.season.xmas3': 'みんなのクリスマスパーティー',
  'ev.season.pfeb1': '初めてのチョコ作り',
  'ev.season.pfeb2': 'チョコのおすそわけ',
  'ev.season.pfeb3': 'モンスターからのチョコ',
  'ev.season.pjul1': '七夕の短冊',
  'ev.season.pjul2': '天の川の星さがし',
  'ev.season.pjul3': '笹舟流し',
  'ev.season.poct1': 'かぼちゃのお菓子作り',
  'ev.season.poct2': 'ハロウィンのかくれんぼ',
  'ev.season.poct3': 'お菓子の宝さがし',
  'ev.season.pdec1': '初めての雪あそび',
  'ev.season.pdec2': 'プレゼント選び',
  'ev.season.pdec3': '広場のスケートリンク',
  'ev.season.finaljan': '最後のお正月',
  'ev.season.finalapr': '最後のお花見',
  'ev.cup.eve': '大会の前の晩',
  'ev.cup.interview': '取材',
  'ev.cup.after': '負けたあと',
  issa: 'イッサ博士があらわれた',
  'aw.awake': '覚醒',
  'aw.super': '超覚醒'
});
const MSX_DEX_TABS = Object.freeze([{
  key: 'story',
  tab: 'メイン',
  name: 'メインストーリー',
  short: ['メイン', 'ストーリー']
}, {
  key: 'daily',
  tab: 'ふだん',
  name: 'ふだん',
  short: ['ふだん'],
  kinds: ['daily', 'small']
}, {
  key: 'team',
  tab: '編成',
  name: '編成のモンスター',
  short: ['編成の', 'モンスター'],
  kinds: ['team']
}, {
  key: 'self',
  tab: '育成',
  name: '育成モンスター',
  short: ['育成', 'モンスター'],
  kinds: ['self', 'body', 'goal']
}, {
  key: 'season',
  tab: '季節',
  name: '季節の行事',
  short: ['季節の', '行事'],
  kinds: ['season']
}, {
  key: 'cup',
  tab: '大会',
  name: '大会まわり',
  short: ['大会', 'まわり'],
  kinds: ['cup']
}, {
  key: 'issa',
  tab: '博士',
  name: 'イッサ博士',
  short: ['イッサ', '博士']
}, {
  key: 'awake',
  tab: '覚醒',
  name: '覚醒・超覚醒',
  short: ['覚醒・', '超覚醒']
}]);
const msxDexList = () => {
  const SUC = msxSuc && msxSuc.SUC;
  const E = SUC && SUC.events;
  const out = {};
  MSX_DEX_TABS.forEach(t => {
    out[t.key] = [];
  });
  if (E && Array.isArray(E.LIST)) E.LIST.forEach(e => {
    const t = MSX_DEX_TABS.find(x => x.kinds && x.kinds.includes(e.kind));
    if (t) out[t.key].push({
      id: e.id,
      title: MSX_EV_TITLE[e.id] || '出来事',
      scene: e.id
    });
  });
  const aids = SUC && Array.isArray(SUC.AIDS) ? SUC.AIDS : [];
  aids.forEach(aid => {
    [1, 2, 3, 4].forEach(n => out.story.push({
      id: `story.${aid}.ep${n}`,
      aid,
      title: `第${n}話`,
      ep: n
    }));
    out.story.push({
      id: `story.${aid}.special`,
      aid,
      title: '特別な1話',
      ep: 'special'
    });
    (E && Array.isArray(E.UNIQ) ? E.UNIQ : []).filter(u => u.aid === aid).forEach((u, i) => out.story.push({
      id: u.id,
      aid,
      title: `日々 その${i + 1}「${u.title || 'お話'}」`,
      scene: u.id
    }));
  });
  out.issa.push({
    id: 'issa',
    title: MSX_EV_TITLE.issa,
    scene: 'issa'
  });
  out.awake.push({
    id: 'aw.awake',
    title: '覚醒',
    scene: 'turn.awake.fire',
    awake: 1
  }, {
    id: 'aw.super',
    title: '超覚醒',
    scene: 'turn.awake.fire2',
    awake: 2
  });
  return out;
};
function MsxDexEnding({
  open,
  seen,
  se,
  scene,
  ctx,
  who
}) {
  const [picked, setPicked] = React.useState(null);
  const labels = {
    good: 'いい結末',
    bitter: 'ほろ苦い結末'
  };
  const available = Object.keys(labels).filter(k => seen.ends[`${open.id}.${k}`] || k === 'good' && seen.ev[`story.${open.aid}.special`]);
  const active = available.includes(picked) ? picked : available[0];
  if (!active) return React.createElement("div", {
    className: "ln",
    "data-msx-dex-missing": true
  }, "結末の記録がないため、ここまで読めます。");
  let ending = null;
  try {
    if (se && typeof se.event === 'function') ending = se.event(`${scene}.${active}`, ctx);
  } catch (e) {}
  return React.createElement(React.Fragment, null, available.length > 1 ? React.createElement("div", {
    className: "mdx-tabs mdx-ends",
    role: "group",
    "aria-label": "第4話の結末"
  }, available.map(k => React.createElement("button", {
    key: k,
    type: "button",
    className: active === k ? 'on' : '',
    "aria-pressed": active === k,
    onClick: () => setPicked(k),
    "data-msx-dex-end": k
  }, labels[k]))) : React.createElement("div", {
    className: "ln msx-dex-picked"
  }, labels[active]), React.createElement("div", {
    "aria-live": "polite",
    "data-msx-dex-ending": active
  }, ending && ending.lines.length ? ending.lines.map(l => React.createElement("div", {
    key: l.id,
    className: "ln"
  }, who(l) ? React.createElement("span", {
    className: "who"
  }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)) : React.createElement("div", {
    className: "ln"
  }, "結末を読み込めません。もう一度開いてください。")));
}
function MsxDex({
  aid = 'mua',
  nick = '',
  onClose
}) {
  msxDexEnsureCss();
  const seen = useMsxSeen();
  const list = React.useMemo(() => msxDexList(), []);
  const [tab, setTab] = React.useState('story');
  const [pickAid, setPickAid] = React.useState(aid);
  const [open, setOpen] = React.useState(null);
  const [chosen, setChosen] = React.useState(null);
  React.useEffect(() => {
    setChosen(null);
  }, [open]);
  const [, setTick] = React.useState(0);
  const all = Object.values(list).flat();
  const got = all.filter(x => seen.ev[x.id]).length;
  const rows = tab === 'story' ? list.story.filter(x => x.aid === pickAid) : list[tab] || [];
  const readAid = open && open.aid ? open.aid : aid;
  React.useEffect(() => {
    if (typeof msxScriptLoad === 'function') {
      let alive = true;
      msxScriptLoad(readAid).then(() => {
        if (alive) setTick(n => n + 1);
      });
      return () => {
        alive = false;
      };
    }
    return undefined;
  }, [readAid]);
  const se = msxSuc && msxSuc.script;
  const scene = open ? open.ep != null ? se && se.SCENE ? se.SCENE.story(open.aid, open.ep) : `scn.${open.aid}.ep${open.ep}` : open.scene : null;
  const c2 = {
    aid: readAid,
    mon: nick || 'モンスター',
    name: 'あなた',
    callName: '',
    bond: 10,
    cheer: '編成のモンスター',
    cheer2: '編成のモンスター',
    train: 'トレーニング',
    id: 'dex',
    turn: 10
  };
  let ev0 = null;
  try {
    ev0 = open && se && typeof se.event === 'function' && !open.awake ? se.event(scene, c2) : null;
  } catch (e) {
    ev0 = null;
  }
  let cont = null;
  try {
    cont = open && chosen && se && typeof se.event === 'function' && !open.awake && open.id !== 'issa' ? se.event(`${scene}.${chosen}`, c2) : null;
  } catch (e) {
    cont = null;
  }
  const aw = open && open.awake && typeof msxPickLine === 'function' ? msxPickLine({
    ...c2
  }, scene, {
    bondLv: 10
  }) : null;
  const who = l => l.who === 'narr' ? null : l.who === 'issa' ? 'イッサ博士' : l.who === 'mon' ? nick || 'モンスター' : typeof msxAidName === 'function' ? msxAidName(l.who) : l.who;
  const chOf = x => {
    if (x.ep != null) return ev0 && Array.isArray(ev0.choices) ? ev0.choices.map(ch => ch.c) : [];
    const E = msxSuc && msxSuc.SUC && msxSuc.SUC.events;
    const e = E && E.BY_ID ? E.BY_ID[x.id] : null;
    return e && e.ch && (e.ch.a || e.ch.b) ? Object.keys(e.ch) : x.id === 'issa' && typeof MSX_ISSA_KEYS !== 'undefined' ? MSX_ISSA_KEYS.map(k => k.key) : [];
  };
  const aidOpen = a => typeof msxBetaAidOk !== 'function' || msxBetaAidOk(a) || a === aid;
  const eps = msxSuc && msxSuc.SUC && msxSuc.SUC.ASTORY ? msxSuc.SUC.ASTORY.eps : [];
  const subOf = x => {
    if (x.ep === 'special') return '最後の期・仲良し度 Lv5 から';
    const e = Number.isInteger(x.ep) ? eps[x.ep - 1] : null;
    if (e && typeof msxSuc.SUC.periodOf === 'function') return `${msxSuc.SUC.periodOf(e.turn).name}・${e.turn}ターン目`;
    return x.aid && /\.uq\./.test(x.id) ? '助手の日々' : '';
  };
  const aids = [...new Set(list.story.map(x => x.aid))];
  return (React.createElement(ModalSheet, {
      title: React.createElement("span", {
        className: "mdx-ttl"
      }, open ? React.createElement("button", {
        type: "button",
        className: "mdx-hbk",
        "data-mh-back": true,
        onClick: e => {
          e.stopPropagation();
          if (chosen) setChosen(null);else setOpen(null);
        },
        "data-msx-dex-back": true
      }, "← 戻る") : null, "イベント図鑑", React.createElement("b", null, got, React.createElement("small", null, " / ", all.length))),
      label: "イベント図鑑",
      onClose: onClose,
      dataProps: {
        'data-msx-dex': ''
      },
      bodyClassName: "mdx"
    }, open ? null : React.createElement("div", {
      className: "mdx-bar"
    }, React.createElement("i", {
      style: {
        width: `${all.length ? got / all.length * 100 : 0}%`
      }
    })), open ? null : React.createElement("div", {
      className: "mdx-tabs",
      role: "tablist"
    }, MSX_DEX_TABS.map(tb => {
      const L = list[tb.key] || [];
      const n = L.filter(x => seen.ev[x.id]).length;
      return React.createElement("button", {
        type: "button",
        role: "tab",
        "aria-selected": tb.key === tab,
        key: tb.key,
        className: tb.key === tab ? 'on' : '',
        "aria-label": tb.name,
        onClick: () => {
          setTab(tb.key);
          setOpen(null);
        },
        "data-msx-dex-tab": tb.key
      }, React.createElement("span", {
        className: "n"
      }, tb.tab || tb.name), React.createElement("small", null, n, "/", L.length));
    })), tab === 'story' && !open ? React.createElement("div", {
      className: "mdx-aids",
      style: {
        gridTemplateColumns: `repeat(${Math.max(1, Math.min(5, aids.length))},minmax(0,1fr))`
      }
    }, aids.map(a => {
      const L = list.story.filter(x => x.aid === a);
      const op = aidOpen(a);
      return React.createElement("button", {
        type: "button",
        key: a,
        className: `${a === pickAid ? 'on' : ''}${op ? '' : ' lock'}`,
        onClick: () => {
          setPickAid(a);
          setOpen(null);
        },
        "data-msx-dex-aid": a
      }, React.createElement("span", {
        className: "f"
      }, typeof msxFace === 'function' ? React.createElement("img", {
        src: msxFace(a, 'normal'),
        alt: ""
      }) : null, op ? null : React.createElement("em", null, "🔒")), React.createElement("b", null, typeof msxAidName === 'function' ? msxAidName(a) : a), React.createElement("small", null, op ? `${L.filter(x => seen.ev[x.id]).length}/${L.length}` : '近日'));
    })) : null, open ? React.createElement("div", {
      className: "mdx-read msx-dex-read",
      "data-msx-dex-read": open.id
    }, React.createElement("div", {
      className: "h"
    }, React.createElement("b", null, open.title)), open.awake ? React.createElement("div", {
      className: "ln"
    }, open.awake === 2 ? '覚醒したあと、さらに虹色の光に包まれて、全能力 +40・間合い適性が2つ上がった。' : 'まぶしい光に包まれて、全能力 +30・1番高い間合い適性が上がった。') : null, aw && aw.t ? React.createElement("div", {
      className: "ln"
    }, React.createElement("span", {
      className: "who"
    }, typeof msxAidName === 'function' ? msxAidName(readAid) : ''), "「", aw.t, "」") : null, open.id === 'issa' ? React.createElement("div", {
      className: "ln"
    }, "夜の町に、のびのび装置を持ったイッサ博士があらわれた。成功すれば大きく強くなれるが、失敗すると…。") : null, chosen && cont ? React.createElement(React.Fragment, null, React.createElement("div", {
      className: "ln msx-dex-picked",
      "data-msx-dex-picked": chosen
    }, "▶ ", (ev0 && ev0.choices ? (ev0.choices.find(x => x.c === chosen) || {}).t : '') || '選んだ'), cont.lines.slice(0, 8).map((l, i) => React.createElement("div", {
      key: `c${i}`,
      className: "ln"
    }, who(l) ? React.createElement("span", {
      className: "who"
    }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)), ev0 && Array.isArray(ev0.after) ? ev0.after.slice(0, 4).map((l, i) => React.createElement("div", {
      key: `a${i}`,
      className: "ln"
    }, who(l) ? React.createElement("span", {
      className: "who"
    }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)) : null) : null, chosen && cont ? null : ev0 ? ev0.lines.map((l, i) => React.createElement("div", {
      key: i,
      className: "ln"
    }, who(l) ? React.createElement("span", {
      className: "who"
    }, who(l)) : null, who(l) ? `「${l.t}」` : l.t)) : null, open.ep && !(ev0 && ev0.lines.length) ? React.createElement("div", {
      className: "ln"
    }, "お話を読み込めません。もう一度開いてください。") : null, open.ep === 4 && ev0 && ev0.lines.length > 0 ? React.createElement(MsxDexEnding, {
      key: open.id,
      open: open,
      seen: seen,
      se: se,
      scene: scene,
      ctx: c2,
      who: who
    }) : null, chosen && cont ? null : chOf(open).length ? React.createElement("div", {
      className: "chs"
    }, chOf(open).map(c => {
      const t = ev0 && ev0.choices ? (ev0.choices.find(x => x.c === c) || {}).t : open.id === 'issa' ? (MSX_ISSA_KEYS.find(k => k.key === c) || {}).name || c : c;
      const known = Boolean(seen.ch[`${open.id}.${c}`]);
      return React.createElement("div", _extends({
        key: c,
        className: `ch${known && ev0 && ev0.choices && open.id !== 'issa' ? ' tap mhg-tap' : ''}`
      }, known && ev0 && ev0.choices && open.id !== 'issa' ? {
        role: 'button',
        tabIndex: 0,
        onClick: () => setChosen(c),
        'data-msx-dex-ch': c
      } : {}), React.createElement("b", null, known ? t : '？？？'), React.createElement("span", null, known ? open.id === 'issa' ? (() => {
        const k = MSX_ISSA_KEYS.find(x => x.key === c) || {};
        return `⭕ ${k.ok} / ❌ ${k.ng}`;
      })() : open.ep != null ? 'お話の続きが変わる' : msxChoiceLines(msxEvChoice(open.id, c)).join(' / ') : 'まだ選んだことがない'));
    })) : null, chOf(open).length && /\+\d+〜\d+/.test(String(msxChoiceNoteSrc(open, ev0, chOf))) ? React.createElement("div", {
      className: "msx-note",
      style: {
        fontSize: 10
      }
    }, MSX_FX_NOTE) : null) : React.createElement("div", {
      className: "mdx-list"
    }, rows.length ? rows.map(x => {
      const known = Boolean(seen.ev[x.id]);
      const lock = x.aid && !aidOpen(x.aid);
      const st = known ? 'got' : lock ? 'lock' : 'no';
      const sub = subOf(x);
      return React.createElement("button", {
        type: "button",
        key: x.id,
        className: `mdx-row ${st}${st === 'got' ? ' mhg-tap' : ''}`,
        disabled: !known,
        onClick: () => setOpen(x),
        "data-msx-dex-row": x.id
      }, x.aid && typeof msxFace === 'function' ? React.createElement("span", {
        className: "ic"
      }, st === 'got' ? React.createElement("img", {
        src: msxFace(x.aid, 'happy'),
        alt: ""
      }) : st === 'lock' ? '🔒' : '？') : null, React.createElement("span", {
        className: "tx"
      }, React.createElement("b", null, known ? x.title : x.ep ? x.title : '？？？'), sub ? React.createElement("small", null, sub) : null), st === 'got' ? null : React.createElement("em", null, st === 'lock' ? '近日追加' : '未発見'));
    }) : React.createElement("div", {
      className: "mdx-none"
    }, "まだありません")))
  );
}
const MSX_DEX_CSS = `
.mdx-ttl{display:flex;align-items:baseline;gap:10px;width:100%}
.mdx-hbk{flex:none;align-self:center;min-height:44px;padding:0 10px;border-radius:99px;background:#334155;border:1px solid #ffffff33;font-size:12px;font-weight:900;color:#e0f2fe;white-space:nowrap}
.mdx-ttl b{margin-left:auto;font-size:17px;color:#fde047}.mdx-ttl b small{font-size:12px;color:#cbd5e1}
.mdx{display:flex;flex-direction:column;gap:8px;color:#f1f5f9}
.mdx-bar{height:7px;border-radius:9px;background:#1e293b;overflow:hidden;flex:none}
.mdx-bar i{display:block;height:100%;background:#fde047}
.mdx-tabs{display:flex;gap:2px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;scrollbar-width:none;border-bottom:2px solid #334155;flex:none;margin:0 -2px}
.mdx-tabs::-webkit-scrollbar{display:none}
.msx-dex .mdx-tabs,.mdx .mdx-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));overflow:visible;touch-action:auto}
.mdx .mdx-tabs button{min-width:0;padding:5px 2px 4px}
.mdx .mdx-tabs button .n{font-size:13px;line-height:1.3;white-space:nowrap;text-align:center}
.mdx .mdx-tabs{row-gap:5px;column-gap:4px;border-bottom:0;margin:0}
/* 選んでいない札にも枠を付け、押して切り替える物と分かるようにする。数は明るく */
/* 分類の札は薄い板・選んだ札は押し込まれて黄(ui-rules §3-3。絵文字と橙のぼかしはやめた・r1205-045) */
.mdx .mdx-tabs button{min-height:48px;justify-content:center;border:1px solid #55618a;border-radius:12px;margin:0 0 3px;background:#2a3350;color:#e2e8f0;padding:3px 2px;box-shadow:0 3px 0 #0c1020}
.mdx .mdx-tabs button.on{border:2px solid #fde047;background:#151b30;color:#fde047;transform:translateY(3px);box-shadow:inset 0 2px 0 #0008}.mdx .mdx-tabs button.on small{color:#fde047}
.mdx .mdx-tabs.mdx-ends{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.mdx .mdx-ends button{font-size:13px;line-height:1.4}
.mdx .mdx-read .ln{font-size:13px;line-height:1.6;overflow-wrap:anywhere}
.mdx .mdx-read .h{font-size:16px}
.mdx .mdx-tabs button .i{font-size:15px}.mdx .mdx-tabs button small{font-size:11px;color:#cbd5e1}
/* キャラは顔を小さくして1行に全員(一覧に高さを回す) */
.mdx .mdx-aids{gap:2px}
.mdx .mdx-aids .f{width:min(38px,100%);height:auto;aspect-ratio:1}
/* 助手は5人ずつの段に(9人を1段に詰めて名前が切れていた・ui-rules §9) */
.mdx .mdx-aids b{font-size:11px;overflow:hidden;text-overflow:clip}.mdx .mdx-aids small{font-size:10.5px;color:#cbd5e1;white-space:nowrap}
.mdx-row .tx small{color:#cbd5e1}
.mdx-tabs button{flex:0 0 auto;min-width:74px;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 8px 5px;background:none;border:0;border-bottom:3px solid transparent;margin-bottom:-2px;color:#94a3b8;font-weight:900}
.mdx-tabs button .i{font-size:17px;line-height:1}.mdx-tabs button .n{font-size:12px;white-space:nowrap}.mdx-tabs button small{font-size:10px;color:#64748b}
.mdx-tabs button.on{color:#fff;border-bottom-color:#fb923c;background:linear-gradient(180deg,#0000,#fb923c22)}
.mdx-tabs button.on small{color:#fdba74}
.mdx-aids{display:grid;gap:6px 2px;padding:2px 2px 4px;flex:none}
.mdx-aids::-webkit-scrollbar{display:none}
.mdx-aids button{min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:0;background:none;border:0;color:#e2e8f0}
.mdx-aids .f{position:relative;width:52px;height:52px;border-radius:50%;overflow:hidden;background:#1e1a36;border:3px solid #334155;box-sizing:border-box}
.mdx-aids .f img{width:100%;height:100%;object-fit:cover}
.mdx-aids .f em{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#0f172acc;font-style:normal;font-size:18px}
.mdx-aids b{font-size:11.5px;font-weight:900;white-space:nowrap;max-width:100%}.mdx-aids small{font-size:10px;color:#94a3b8}
.mdx-aids button.on .f{border-color:#fde047;box-shadow:0 0 0 2px #fde04755,0 4px 10px #0008}
.mdx-aids button.on b{color:#fde047}
.mdx-aids button.lock b{color:#64748b}
.mdx-list,.mdx-read{display:flex;flex-direction:column;gap:6px}
.mdx-row{display:flex;align-items:center;gap:10px;min-height:52px;padding:8px 10px;border-radius:12px;background:#1e1a36;border:1.5px solid #475569;text-align:left;color:#fff}
.mdx-row .ic{flex:none;width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:900;background:#0f172a;overflow:hidden}
.mdx-row .ic img{width:100%;height:100%;object-fit:cover}
.mdx-row .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.mdx-row .tx b{font-size:13px;font-weight:900;line-height:1.3}.mdx-row .tx small{font-size:10.5px;color:#94a3b8;font-weight:800}
.mdx-row em{flex:none;font-style:normal;font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px}
/* 読める行は押せる札(右下の角の印 + 下の影 + 押すと沈む)。「読む ›」の字と紫のぼかしはやめた。まだの行は平らで暗い */
.mdx-row.got{border:1px solid #55618a;background:#232b46;box-shadow:0 3px 0 #0c1020;padding-right:22px}.mdx-row.got:active{transform:translateY(2px);box-shadow:0 1px 0 #0c1020}
.mdx-row.no{opacity:.85;background:#14182a;border:1px solid #2a3148}.mdx-row.no .ic{color:#64748b;border:1px solid #475569}.mdx-row.no .tx b{color:#94a3b8}.mdx-row.no em{background:none;padding:0;color:#94a3b8}
.mdx-row.lock{opacity:.6;background:#14182a;border:1px solid #2a3148}.mdx-row.lock em{background:none;padding:0;color:#94a3b8}
.mdx-none{font-size:12px;color:#94a3b8;text-align:center;padding:12px}
.mdx-read .h{display:flex;justify-content:space-between;align-items:center;font-size:14px;gap:8px}
.mdx-read .h .chip{flex:none;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:900;border:1.5px solid #475569;background:#1e1a36;color:#fff}
.mdx-read .ln{font-size:12.5px;line-height:1.6;font-weight:700;color:#e2e8f0}
.mdx-read .who{color:#f9a8d4;font-weight:900;margin-right:2px}
.mdx-read .chs{display:grid;gap:4px;margin-top:4px}
.mdx-read .ch{padding:6px 10px;border-radius:10px;background:#0f172a;border:1px solid #334155;font-size:11.5px;line-height:1.45}
.mdx-read .ch b{display:block;color:#fde047}.mdx-read .ch span{color:#cbd5e1;font-weight:700}
.mdx-read .ch.tap{border-color:#55618a;background:#232b46;box-shadow:0 3px 0 #0c1020;padding-right:22px;cursor:pointer}.mdx-read .ch.tap:active{transform:translateY(2px);box-shadow:0 1px 0 #0c1020}.mdx-read .ch .msx-dex-go{color:#7dd3fc;font-size:10px;font-weight:800}
.mdx-read .msx-dex-picked{color:#fde047;font-weight:900}
.mdx .msx-note{font-size:11px;color:#94a3b8}
.mh-msheet-bd.mdx{height:min(72vh,640px);min-height:0}
@media (max-height:460px){
.mh-msheet-bd.mdx{height:auto}.mdx{gap:5px}
.mdx-bar{display:none}
.mdx-tabs button{flex-direction:row;gap:4px;min-width:0;padding:4px 9px 4px}
.mdx-tabs button .i{font-size:14px}.mdx-tabs button small{margin-left:2px}
.mdx-aids{gap:6px;padding:0 2px 2px}
.mdx-aids button{flex:0 0 auto;flex-direction:row;gap:4px;padding:2px 8px 2px 2px;border-radius:999px;border:1.5px solid #334155}
.mdx-aids .f{width:30px;height:30px;border-width:2px}
.mdx-aids .f em{font-size:12px}
.mdx-aids button.on{border-color:#fde047;background:#3f3a0a}
.mdx-aids button.on .f{box-shadow:none}
.mdx-row{padding:5px 9px}.mdx-row .ic{width:28px;height:28px}
}
.msx .msx-optrow{display:flex;gap:6px;align-items:stretch}
.msx .msx-optrow>.v-opt{flex:1;min-width:0}
.msx .msx-info{flex:none;width:38px;border-radius:13px;background:#1e1a36;border:1.5px solid #7dd3fc;border-bottom-width:3px;color:#7dd3fc;font-size:16px;font-weight:900}
.msx .msx-info.on{background:#0c4a6e;color:#fff}
.msx .msx-chinfo{margin:-2px 2px 2px;padding:6px 10px;border-radius:10px;background:#0f172acc;border:1px solid #334155;font-size:11.5px;font-weight:800;line-height:1.5;color:#e0f2fe}
.msx .msx-chinfo small{display:block;color:#94a3b8;font-size:10px}
.msx .msx-dex .msx-sheet{max-height:92vh;display:flex;flex-direction:column}
.msx .msx-dex h3{display:flex;align-items:center;justify-content:space-between}
.msx .msx-dex-all{font-size:15px;color:#fde047}
.msx .msx-dex-bar{height:7px;border-radius:9px;background:#1e293b;overflow:hidden;margin:4px 0 8px}
.msx .msx-dex-bar i{display:block;height:100%;background:linear-gradient(90deg,#f472b6,#fde047)}
.msx .msx-dex-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}
.msx .msx-dex-tabs button,.msx .msx-dex-aids button{border-radius:999px;padding:3px 9px;font-size:11px;font-weight:900;background:#1e1a36;border:1.5px solid #475569;color:#e2e8f0}
.msx .msx-dex-tabs button small,.msx .msx-dex-aids button small{margin-left:4px;color:#94a3b8;font-size:10px}
.msx .msx-dex-tabs button.on,.msx .msx-dex-aids button.on{border-color:#f472b6;background:#3b0d2e;color:#fff}
.msx .msx-dex-aids{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}
.msx .msx-dex-aids img{width:18px;height:18px;border-radius:50%;margin-right:3px;vertical-align:-4px;object-fit:cover}
.msx .msx-dex-list,.msx .msx-dex-read{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:5px}
.msx .msx-dex-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border-radius:11px;background:#1e1a36;border:1.5px solid #6d28d9;font-size:12.5px;font-weight:900;text-align:left;color:#fff}
.msx .msx-dex-row small{color:#c4b5fd;font-size:10.5px;flex:none}
.msx .msx-dex-row.no{border-color:#334155;color:#64748b}
.msx .msx-dex-row.no small{color:#475569}
.msx .msx-dex-read .h{display:flex;justify-content:space-between;align-items:center;font-size:14px}
.msx .msx-dex-read .ln{font-size:12px;line-height:1.55;font-weight:700;color:#e2e8f0}
.msx .msx-dex-read .who{color:#f9a8d4;font-weight:900;margin-right:2px}
.msx .msx-dex-read .chs{display:grid;gap:4px;margin-top:4px}
.msx .msx-dex-read .ch{padding:5px 9px;border-radius:10px;background:#0f172a;border:1px solid #334155;font-size:11.5px;line-height:1.45}
.msx .msx-dex-read .ch b{display:block;color:#fde047}
.msx .msx-dex-read .ch.tap{border-color:#7dd3fc;cursor:pointer}.msx .msx-dex-read .ch .msx-dex-go{color:#7dd3fc;font-size:10px;font-weight:800}
.msx .msx-dex-read .msx-dex-picked{color:#fde047;font-weight:900}
.msx .msx-dex-read .ch span{color:#cbd5e1;font-weight:700}
.msx .msx-dex .msx-sheet>.msx-btn{display:block;width:100%;border-radius:12px;padding:10px;font-size:13px;font-weight:900;text-align:center;background:#2b3348;margin-top:6px}
.msx .msx-dex-read .h .chip{border-radius:999px;padding:3px 10px;font-size:11px;font-weight:900;border:1.5px solid #475569;background:#1e1a36}
`;
let msxDexCssDone = false;
const msxDexEnsureCss = () => {
  if (msxDexCssDone || typeof document === 'undefined') return;
  msxDexCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-dex-css', '1');
  el.textContent = MSX_DEX_CSS;
  document.head.appendChild(el);
};
const msxEvSigned = n => n > 0 ? `+${n}` : `−${Math.abs(n)}`;
const msxEvDeltaChips = d => {
  if (!d || typeof d !== 'object') return [];
  const out = [];
  const num = (k, name, up = true, unit = '') => {
    const n = Math.round(Number(d[k]));
    if (Number.isFinite(n) && n) out.push({
      k,
      name,
      val: `${msxEvSigned(n)}${unit}`,
      good: up ? n > 0 : n < 0
    });
  };
  num('hp', '体力');
  num('stress', 'ストレス', false);
  num('pop', '人気');
  num('loyal', '忠誠');
  num('bond', '親密度');
  num('fame', '賞金', true, 'G');
  num('pts', '能力ポイント');
  num('mastery', '技の熟練');
  const BUFFS = typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && msxSuc.SUC.events ? msxSuc.SUC.events.BUFFS || {} : {};
  (Array.isArray(d.buffs) ? d.buffs : []).forEach(b => {
    const x = BUFFS[b];
    out.push({
      k: `buff-${b}`,
      name: x ? `${x.icon} ${x.name}になった` : 'いい調子になった',
      good: x ? x.good !== false : true,
      buff: b
    });
  });
  const FLAG = typeof MSX_FX_FLAG !== 'undefined' ? MSX_FX_FLAG : {};
  ['guts', 'goalPlus', 'boost', 'fav', 'tagSeen', 'injRisk'].forEach(k => {
    if (d[k]) out.push({
      k,
      name: FLAG[k === 'boost' ? 'baseBoost' : k] || 'いいことがある',
      good: k !== 'injRisk'
    });
  });
  if (d.goal) out.push({
    k: 'goal',
    name: typeof MSX_FX_GOAL !== 'undefined' && MSX_FX_GOAL[d.goal] || '期の目標が決まった',
    good: true
  });
  return out;
};
function MsxEvResult({
  delta,
  hasStats,
  skip = null
}) {
  const all = msxEvDeltaChips(delta);
  const chips = all.filter(c => !(Array.isArray(skip) && skip.includes(c.k)));
  if (!chips.length && (hasStats || all.length)) return null;
  const grant = typeof msxBuffGrantText === 'function';
  const row = chips.filter(c => !(c.buff && grant));
  const bufs = chips.filter(c => c.buff && grant);
  return React.createElement("div", {
    className: "v-log",
    "data-msx-ev-res": chips.length
  }, React.createElement("span", {
    className: "hd2"
  }, "📋 結果"), React.createElement("br", null), row.length ? row.map((c, i) => React.createElement("span", {
    key: c.k,
    "data-msx-ev-chip": c.k
  }, i ? '・' : '', c.name, c.val ? React.createElement(React.Fragment, null, " ", React.createElement("b", {
    className: c.good ? 'gu' : '',
    style: c.good ? undefined : {
      color: '#dc2626'
    }
  }, c.val)) : null)) : bufs.length ? null : React.createElement("span", {
    "data-msx-ev-none": true
  }, "変わったことはなかった"), bufs.map(c => {
    const d = typeof msxBuffDef === 'function' ? msxBuffDef(c.buff) : null;
    return React.createElement("div", {
      key: `bl-${c.buff}`,
      className: "msx-ev-bfl",
      "data-msx-ev-chip": c.k,
      "data-msx-ev-buff": c.buff,
      style: {
        marginTop: row.length ? 4 : 0,
        fontSize: 12,
        fontWeight: 800,
        color: c.good ? '#166534' : '#b91c1c',
        textAlign: 'left',
        lineHeight: 1.45
      }
    }, d ? React.createElement(React.Fragment, null, React.createElement("b", {
      style: {
        fontWeight: 900
      }
    }, cardIconNode(d.icon, 14), " ", d.name, "になった(", d.dur, ")"), React.createElement("br", null), String(d.text).split('・').map((t, i) => React.createElement("span", {
      key: i,
      style: {
        display: 'inline-block',
        whiteSpace: 'nowrap'
      }
    }, i ? '・' : '', t))) : msxBuffGrantText(c.buff, true));
  }));
}
const MSX_BUFF_KOTSU = Object.freeze({
  k: 'kotsu',
  icon: '💡',
  name: 'コツをつかんだ',
  good: true,
  text: '次のトレーニングの大成功 +10%',
  long: '次にトレーニングをしたとき、大成功が出る確率が 10% 上がります。トレーニングをすると消えます(ターンでは消えません)。',
  dur: '次のトレーニングまで'
});
const msxBuffTable = () => {
  const E = typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC ? msxSuc.SUC.events : null;
  return E && E.BUFFS || {};
};
const msxBuffDef = k => {
  if (k === 'kotsu') return MSX_BUFF_KOTSU;
  const B = msxBuffTable()[k];
  if (!B) return null;
  return {
    k,
    icon: B.icon,
    name: B.name,
    text: B.text,
    long: B.long || B.text,
    good: B.good !== false,
    dur: B.left > 0 ? `${B.left}ターン` : '次の修行まで'
  };
};
const msxBuffGrantText = (k, got = false) => {
  const d = msxBuffDef(k);
  return d ? `${d.icon} ${d.name}${got ? 'になった' : ''}(${d.dur}): ${d.text}` : '';
};
const msxBuffNow = s => {
  const out = [];
  const E = typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC ? msxSuc.SUC.events : null;
  const list = E && typeof E.buffs === 'function' ? E.buffs(s) : [];
  list.slice(0, 2).forEach(b => {
    const d = msxBuffDef(b.k);
    if (!d) return;
    const x = {
      ...d,
      left: Number.isFinite(b.left) ? `あと${b.left}ターン` : d.dur
    };
    const m = b.k === 'iki' && Number.isInteger(b.with) && s && Array.isArray(s.team) ? s.team[b.with] : null;
    if (m && typeof msxMemberName === 'function') x.long = `${msxMemberName(m)}と息が合っています。${d.long}`;
    out.push(x);
  });
  if (s && s.hirameki === true) out.push({
    ...MSX_BUFF_KOTSU,
    left: MSX_BUFF_KOTSU.dur
  });
  return out;
};
const msxBuffMemo = {
  id: null,
  turn: null,
  ks: [],
  gone: []
};
const msxBuffGone = s => {
  if (!s) return [];
  const ks = msxBuffNow(s).map(b => b.k);
  const m = msxBuffMemo;
  if (m.id === s.id && m.turn === s.turn) {
    m.ks = ks;
    return m.gone.filter(k => !ks.includes(k));
  }
  const gone = m.id === s.id && Number.isInteger(m.turn) && s.turn === m.turn + 1 ? m.ks.filter(k => !ks.includes(k)) : [];
  m.id = s.id;
  m.turn = s.turn;
  m.ks = ks;
  m.gone = gone;
  return gone;
};
const MSX_BUFF_CSS = `
.msx .v-chip.msx-bf{cursor:pointer;font:inherit;font-size:10.5px;font-weight:900;color:inherit;display:inline-flex;align-items:center;gap:3px;min-height:26px;position:relative}
.msx .v-chip.msx-bf::after{content:'';position:absolute;inset:-6px -4px}
.msx .v-chip.msx-bf.g{background:#14532d;border-color:#86efac;color:#dcfce7}
.msx .v-chip.msx-bf.b{background:#7f1d1d;border-color:#fca5a5;color:#fee2e2}
.msx .v-chip.msx-bf.end{background:#1f2937e0;border-color:#64748b;color:#cbd5e1;font-weight:800}
.msx .v-chip.msx-bf small{font-size:10px;font-weight:800;opacity:.9}
.msx-bf-pop{position:fixed;inset:0;z-index:9500;background:#0009;display:flex;align-items:center;justify-content:center;padding:16px}
.msx-bf-pop .bx{width:min(340px,100%);background:#1e1a36;border:2px solid #86efac;border-radius:14px;padding:12px;color:#f1f5f9;font-family:inherit;box-shadow:0 8px 24px #000a}
.msx-bf-pop .bx.b{border-color:#fca5a5}
.msx-bf-pop .hd{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:900}
.msx-bf-pop .tg{margin-left:auto;font-size:10.5px;font-weight:900;border-radius:99px;padding:2px 8px;background:#14532d;color:#dcfce7;white-space:nowrap}
.msx-bf-pop .bx.b .tg{background:#7f1d1d;color:#fee2e2}
.msx-bf-pop .lf{margin-top:6px;font-size:12px;font-weight:900;color:#fde047}
.msx-bf-pop .ln{margin-top:6px;font-size:12.5px;line-height:1.6;word-break:auto-phrase}
.msx-bf-pop .nt{margin-top:6px;font-size:10.5px;color:#94a3b8;line-height:1.5;word-break:auto-phrase}
.msx-bf-pop button{display:block;width:100%;min-height:44px;margin-top:10px;border:0;border-radius:12px;background:#2b3348;color:#f1f5f9;font:inherit;font-size:13px;font-weight:900;cursor:pointer}
`;
let msxBuffCssDone = false;
const msxBuffEnsureCss = () => {
  if (msxBuffCssDone || typeof document === 'undefined') return;
  msxBuffCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-buff-css', '1');
  el.textContent = MSX_BUFF_CSS;
  document.head.appendChild(el);
};
function MsxBuffPop({
  b,
  onClose
}) {
  if (!b) return null;
  const node = React.createElement("div", {
    className: "msx-bf-pop",
    "data-msx-buff-pop": b.k,
    onClick: onClose
  }, React.createElement("div", {
    className: `bx${b.good ? '' : ' b'}`,
    onClick: e => e.stopPropagation(),
    role: "dialog",
    "aria-label": b.name
  }, React.createElement("div", {
    className: "hd"
  }, cardIconNode(b.icon, 20), " ", b.name, React.createElement("span", {
    className: "tg"
  }, b.good ? '良い状態' : '悪い状態')), React.createElement("div", {
    className: "lf"
  }, b.ended ? 'このターンで切れました' : b.left), React.createElement("div", {
    className: "ln"
  }, b.long), b.k === 'kotsu' ? null : React.createElement("div", {
    className: "nt"
  }, "ひとときの状態は、同時に2つまで付きます。3つ目が付くと、古いほうが消えます。"), React.createElement("button", {
    type: "button",
    onClick: onClose,
    "data-msx-buff-close": true
  }, "閉じる")));
  return typeof document !== 'undefined' && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, document.body) : node;
}
function MsxAutoNext({
  ms = 1500,
  onGo
}) {
  const done = React.useRef(false);
  React.useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.webdriver) return undefined;
    const id = setTimeout(() => {
      if (done.current) return;
      done.current = true;
      onGo();
    }, ms);
    return () => {
      done.current = true;
      clearTimeout(id);
    };
  }, []);
  return null;
}
const MSX_YOSU_TIP = {
  sabori: ['😪', 'サボりグセ', 'トレーニングの失敗率が +5%。治るまで続く。通院で治る(1回目は70%・2回目は必ず)'],
  utsu: ['😢', 'どんより', '忠誠度(甘え・恐れ)が動かなくなる。治るまで続く。遊ぶか通院で治る']
};
function MsxYosuChips({
  s
}) {
  const [tip, setTip] = useState(null);
  const keys = ['sabori', 'utsu'].filter(k => s && s.yosu && s.yosu[k]);
  if (!keys.length) return null;
  return React.createElement(React.Fragment, null, keys.map(k => {
    const [ic, nm] = MSX_YOSU_TIP[k];
    return React.createElement("button", {
      type: "button",
      key: k,
      className: `v-chip bad msx-yosu-chip${tip === k ? ' on' : ''}`,
      "aria-expanded": tip === k,
      "data-msx-yosu": k,
      onClick: () => setTip(tip === k ? null : k)
    }, ic, " ようす: ", nm, React.createElement("small", {
      className: "v-chip-sub"
    }, tip === k ? MSX_YOSU_TIP[k][2] : '押すと効き目'));
  }));
}
function MsxBuffChips({
  s
}) {
  msxBuffEnsureCss();
  const [open, setOpen] = useState(null);
  const now = msxBuffNow(s);
  const gone = msxBuffGone(s).map(k => msxBuffDef(k)).filter(Boolean);
  if (!now.length && !gone.length) return null;
  return React.createElement(React.Fragment, null, now.map(b => React.createElement("button", {
    type: "button",
    key: b.k,
    className: `v-chip msx-bf ${b.good ? 'g' : 'b'}`,
    "data-msx-buff-chip": b.k,
    onClick: () => setOpen(b)
  }, cardIconNode(b.icon, 14), " ", b.name, " ", React.createElement("small", null, b.left))), gone.map(b => React.createElement("button", {
    type: "button",
    key: `end-${b.k}`,
    className: "v-chip msx-bf end",
    "data-msx-buff-end": b.k,
    onClick: () => setOpen({
      ...b,
      ended: true
    })
  }, cardIconNode(b.icon, 14), " ", b.name, " ", React.createElement("small", null, "が切れた"))), React.createElement(MsxBuffPop, {
    b: open,
    onClose: () => setOpen(null)
  }));
}
const MSX_BETA_KEY = 'mh_monsuc_beta_v1';
const MSX_BETA_AIDS = Object.freeze(['mua']);
const MSX_DBG_KIKI_KEY = 'mh_monsuc_dbg_kiki_v1';
const msxDbgKikiRead = () => {
  try {
    return localStorage.getItem(MSX_DBG_KIKI_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const msxDbgKikiWrite = on => {
  try {
    if (on) localStorage.setItem(MSX_DBG_KIKI_KEY, '1');else localStorage.removeItem(MSX_DBG_KIKI_KEY);
  } catch (_) {}
};
const MSX_BETA3_AIDS = Object.freeze(['atsu', 'kiki']);
const msxBeta3Rel = () => {
  try {
    return typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monsucBeta3 === true;
  } catch (_) {
    return false;
  }
};
const msxBeta4Rel = () => msxBeta3Rel();
const msxBeta3On = (dbg = false) => msxBeta3Rel() || dbg === true && msxDbgKikiRead();
const msxRunIsB3 = run => !!(run && run.s && (run.s.rankBeta === 3 || run.s.rankBeta === 4));
const msxBetaAidOk = (aid, dbg = false) => MSX_BETA_AIDS.includes(aid) || MSX_BETA3_AIDS.includes(aid) && msxBeta3On(dbg);
const MSX_WEAR_LACK = Object.freeze({
  sorashido_hosei_v1: Object.freeze(['sleep']),
  erubin_sekiyuou_v1: Object.freeze(['sleep'])
});
const MSX_WEAR_NEAR = Object.freeze({
  sleep: ['normal'],
  excited: ['happy', 'wink'],
  wink: ['happy', 'excited'],
  happy: ['wink', 'excited'],
  surprise: ['troubled', 'normal'],
  troubled: ['surprise', 'crying'],
  crying: ['troubled'],
  angry: ['troubled']
});
const msxWearCostume = id => typeof id === 'string' && id && typeof ASSISTANT_COSTUMES !== 'undefined' && Array.isArray(ASSISTANT_COSTUMES) ? ASSISTANT_COSTUMES.find(c => c && c.id === id) || null : null;
const msxWearNorm = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.aid !== 'string' || !raw.aid || raw.aid.length > 24) return null;
  const c = typeof raw.c === 'string' && raw.c.length <= 64 ? raw.c : '';
  return {
    aid: raw.aid,
    c
  };
};
const msxWearLiveOf = aid => {
  try {
    const id = typeof ASSISTANT_COSTUME_WORN_NOW !== 'undefined' && ASSISTANT_COSTUME_WORN_NOW ? ASSISTANT_COSTUME_WORN_NOW[aid] : null;
    const c = typeof assistantCostumeById === 'function' ? assistantCostumeById(id) : null;
    return c && c.assistantId === aid ? c.id : '';
  } catch (_) {
    return '';
  }
};
const msxWearAtStart = aid => ({
  aid: String(aid || ''),
  c: msxWearLiveOf(aid)
});
let msxWearNow = null;
const msxWearSet = w => {
  msxWearNow = w && typeof w === 'object' ? w : null;
};
const msxWearFor = aid => {
  const w = msxWearNow;
  if (!w || !aid) return undefined;
  if (w.live === true) return msxWearLiveOf(aid);
  return w.aid === aid ? typeof w.c === 'string' ? w.c : '' : undefined;
};
const msxWearEx = (cid, ex) => {
  const lack = MSX_WEAR_LACK[cid];
  if (!lack || !lack.includes(ex)) return ex;
  const near = (MSX_WEAR_NEAR[ex] || []).find(e => !lack.includes(e));
  return near || 'normal';
};
const msxWearDraw = (aid, ex, draw) => {
  const cid = msxWearFor(aid);
  if (cid === undefined || typeof setAssistantCostumeWornNow !== 'function' || typeof ASSISTANT_COSTUME_WORN_NOW === 'undefined') return draw(ex);
  const prev = ASSISTANT_COSTUME_WORN_NOW;
  const next = {
    ...(prev && typeof prev === 'object' ? prev : {})
  };
  if (cid && msxWearCostume(cid)) next[aid] = cid;else delete next[aid];
  setAssistantCostumeWornNow(next);
  try {
    return draw(next[aid] ? msxWearEx(cid, ex) : ex);
  } finally {
    setAssistantCostumeWornNow(prev);
  }
};
const MSX_BETA_TUT = Object.freeze(['scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire']);
const MSX_BETA_STORY = Object.freeze(['open', 'firstend', 'start']);
const msxBetaScene = k => MSX_BETA_STORY.includes(k) ? `scn.mua.beta.${k}` : `tut.${k}`;
const msxBetaKnown = k => MSX_BETA_TUT.includes(k) || MSX_BETA_STORY.includes(k);
const msxBetaNorm = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const src = o.seen && typeof o.seen === 'object' && !Array.isArray(o.seen) ? o.seen : {};
  const seen = {};
  Object.keys(src).forEach(k => {
    if (msxBetaKnown(k) && src[k]) seen[k] = 1;
  });
  return {
    v: 1,
    seen
  };
};
let msxBetaCache = null;
let msxBetaLoading = null;
const msxBetaSubs = new Set();
const msxBetaNotify = () => msxBetaSubs.forEach(f => {
  try {
    f(n => n + 1);
  } catch (e) {}
});
const msxBetaLoad = () => {
  if (msxBetaLoading) return msxBetaLoading;
  msxBetaLoading = Promise.resolve(typeof storeGet === 'function' ? storeGet(MSX_BETA_KEY, null) : null).catch(() => null).then(raw => {
    msxBetaCache = msxBetaNorm(raw);
    msxBetaNotify();
    return msxBetaCache;
  });
  return msxBetaLoading;
};
const msxBetaSeen = k => !!(msxBetaCache && msxBetaCache.seen[k]);
const msxBetaMark = k => {
  if (!msxBetaKnown(k)) return;
  if (!msxBetaCache) {
    msxBetaLoad().then(() => msxBetaMark(k));
    return;
  }
  if (msxBetaCache.seen[k]) return;
  msxBetaCache = {
    v: 1,
    seen: {
      ...msxBetaCache.seen,
      [k]: 1
    }
  };
  try {
    if (typeof storeSet === 'function') Promise.resolve(storeSet(MSX_BETA_KEY, msxBetaCache)).catch(() => {});
  } catch (e) {}
  msxBetaNotify();
};
const useMsxBeta = () => {
  const [, setTick] = useState(0);
  useEffect(() => {
    msxBetaSubs.add(setTick);
    msxBetaLoad();
    return () => {
      msxBetaSubs.delete(setTick);
    };
  }, []);
  return msxBetaCache;
};
function MsxBetaTalk({
  keys,
  ctx = {},
  always = false,
  onDone
}) {
  const beta = useMsxBeta();
  const k = (Array.isArray(keys) ? keys : [keys]).filter(Boolean).find(x => always || beta && !beta.seen[x]) || null;
  const [loaded, setLoaded] = useState(false);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  useEffect(() => {
    let alive = true;
    if (typeof msxScriptLoad === 'function') msxScriptLoad('mua').then(() => {
      if (alive) setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    setI(0);
    setPicked(null);
  }, [k]);
  if (!k || !always && !beta || !loaded) return null;
  const se = msxSuc && msxSuc.script;
  const c = {
    ...ctx,
    aid: 'mua'
  };
  const evOf = sc => {
    try {
      return se && typeof se.event === 'function' ? se.event(sc, c) : null;
    } catch (e) {
      return null;
    }
  };
  const main = evOf(msxBetaScene(k));
  if (!main || !main.lines || !main.lines.length) return null;
  const tail = picked ? evOf(`${msxBetaScene(k)}.${picked}`) : null;
  const lines = main.lines.concat(tail ? tail.lines : [], main.after || []);
  const choices = Array.isArray(main.choices) ? main.choices : [];
  const maxTail = choices.reduce((m, ch) => {
    const e = evOf(`${msxBetaScene(k)}.${ch.c}`);
    return Math.max(m, e && e.lines ? e.lines.length : 0);
  }, 0);
  const total = picked ? Math.max(lines.length, main.lines.length + maxTail + (main.after || []).length) : main.lines.length + maxTail + (main.after || []).length;
  const atChoice = !picked && choices.length > 0 && i >= main.lines.length - 1;
  const l = lines[Math.min(i, lines.length - 1)];
  const close = () => {
    if (!always) msxBetaMark(k);
    if (onDone) onDone(k);
  };
  const next = () => {
    if (i + 1 >= lines.length) close();else setI(i + 1);
  };
  const choose = cc => {
    setPicked(cc);
    setI(main.lines.length);
  };
  const narr = l.who === 'narr';
  return React.createElement("div", {
    className: "msx-ov msx-fade msx-beta-ov",
    "data-msx-beta": k,
    onClick: atChoice ? undefined : next
  }, React.createElement("div", {
    className: "msx-beta-card",
    onClick: e => {
      e.stopPropagation();
      if (!atChoice) next();
    }
  }, React.createElement("div", {
    className: "msx-beta-tag"
  }, MSX_BETA_STORY.includes(k) ? 'β版のお話' : 'みゅあ'), narr ? React.createElement("div", {
    className: "msx-beta-narr"
  }, l.t) : React.createElement("div", {
    className: "msx-beta-say"
  }, React.createElement("img", {
    className: "fc",
    src: msxFace('mua', l.e || 'happy'),
    alt: ""
  }), React.createElement("div", {
    className: "bub"
  }, l.t)), atChoice ? React.createElement("div", {
    className: "msx-beta-opts"
  }, choices.map(ch => React.createElement("button", {
    type: "button",
    key: ch.c,
    className: "msx-btn go",
    onClick: e => {
      e.stopPropagation();
      choose(ch.c);
    }
  }, ch.t))) : React.createElement("div", {
    className: "msx-beta-nx"
  }, i + 1 >= lines.length ? '閉じる ▶' : '次へ ▶', React.createElement("small", null, Math.min(i, lines.length - 1) + 1, "/", Math.max(total, lines.length)))));
}
function MsxBetaMark() {
  return React.createElement("span", {
    className: "msx-beta-mk",
    "data-msx-beta-mark": true
  }, msxBeta4Rel() ? 'β4' : 'β');
}
const MSX_BETA_CSS = `
.msx .msx-beta-mk{display:inline-block;margin-left:5px;padding:0 6px;border-radius:6px;background:#9d174d;color:#fff;font-size:12px;font-weight:900;line-height:18px;vertical-align:2px;letter-spacing:0}
.msx .msx-beta-ov{z-index:60;align-items:flex-end;padding:14px 12px 22px;background:#0b092073}
/* ストーリー選択の説明は「ストーリー詳細」のボタンを指すので、箱を上に出し、ボタンを光らせる(箱の下に隠れていた。r1119-033 窓-13) */
.msx .msx-beta-ov[data-msx-beta="scn"]{align-items:flex-start;padding-top:calc(14px + var(--mh-sa-top,0px))}
@keyframes msxBetaPoint{0%,100%{box-shadow:0 0 0 2px #fde047,0 0 10px #fde047aa}50%{box-shadow:0 0 0 4px #fde047,0 0 22px #fde047}}
.msx:has([data-msx-beta="scn"]) [data-msx-scenario-detail]{position:relative;z-index:61;animation:msxBetaPoint 1.1s ease-in-out infinite}
/* 下に決める・進むボタンの帯(.v-ft)がある画面では、その上に出す(帯のボタンに重ねない。r1120 ミハリ・Q-3-1) */
.msx:has(>.v-ft) .msx-beta-ov,.msx:has(.v-ft) .msx-beta-ov{padding-bottom:calc(var(--msx-ft-h,64px) + 14px)}
.msx .msx-beta-card{width:100%;max-width:420px;background:#1e1b3a;border:2px solid #f9a8d4;border-radius:14px;padding:10px 12px 8px;box-shadow:0 6px 24px #0008;cursor:pointer}
.msx .msx-beta-tag{display:inline-block;font-size:10px;font-weight:900;color:#1e1b3a;background:#f9a8d4;border-radius:5px;padding:1px 7px;margin-bottom:6px}
.msx .msx-beta-say{display:flex;gap:8px;align-items:flex-start}
.msx .msx-beta-say .fc{width:52px;height:52px;border-radius:50%;object-fit:cover;background:#fff2;flex:0 0 auto}
.msx .msx-beta-say .bub{flex:1 1 0;font-size:13px;font-weight:700;line-height:1.6;text-align:left}
.msx .msx-beta-say .who{display:block;font-size:10px;color:#f9a8d4;font-weight:900}
.msx .msx-beta-narr{font-size:13px;line-height:1.7;color:#e9e5ff;text-align:left;padding:4px 2px}
.msx .msx-beta-nx{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:6px;font-size:12px;font-weight:900;color:#fde68a}
.msx .msx-beta-nx small{color:#a5a3c8;font-weight:700;font-size:12px}
.msx .msx-beta-opts{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.msx .msx-beta-opts .msx-btn{text-align:center}
.msx .v-faces .lk.soon{position:relative}
.msx .v-faces .lk.soon b{position:absolute;left:0;right:0;bottom:-3px;font-size:10px;color:#fde68a;text-align:center;font-weight:900}
`;
const MSX_DBG_AIDLOOK_KEY = 'mh_monsuc_dbg_aidlook_v1';
const msxDbgAidLookRead = () => {
  try {
    return localStorage.getItem(MSX_DBG_AIDLOOK_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const msxDbgAidLookWrite = on => {
  try {
    if (on) localStorage.setItem(MSX_DBG_AIDLOOK_KEY, '1');else localStorage.removeItem(MSX_DBG_AIDLOOK_KEY);
  } catch (_) {}
};
const MSX_AIDX_UI = {};
const MSX_AIDLOOK = Object.freeze({
  mua: Object.freeze({
    name: 'みゅあ',
    icon: '✨',
    main: '#ff4fa3',
    sub: '#ff9a3c',
    deep: '#3d1036',
    glow: 'rgba(255,79,163,.6)',
    bg: 'radial-gradient(circle at 12% 18%,rgba(255,226,90,.55) 0 2px,transparent 3px),radial-gradient(circle at 70% 8%,rgba(255,255,255,.5) 0 1.5px,transparent 2.5px),radial-gradient(circle at 40% 60%,rgba(255,120,190,.45) 0 2px,transparent 3px),radial-gradient(circle at 88% 70%,rgba(255,226,90,.5) 0 2px,transparent 3px)',
    size: '90px 90px',
    tint: 'radial-gradient(ellipse at 50% 0%,rgba(255,120,190,.30),transparent 60%)'
  }),
  atsu: Object.freeze({
    name: 'あつ',
    icon: '🔀',
    main: '#f07b12',
    sub: '#1f86d1',
    deep: '#2a1a0a',
    glow: 'rgba(240,123,18,.55)',
    bg: 'repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 24px),repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,transparent 1px 24px)',
    size: 'auto',
    tint: 'linear-gradient(180deg,rgba(240,123,18,.18),transparent 45%)'
  }),
  kiki: Object.freeze({
    name: 'きき',
    icon: '🔥',
    main: '#e0332b',
    sub: '#7a0f12',
    deep: '#141018',
    glow: 'rgba(224,51,43,.6)',
    bg: 'repeating-linear-gradient(135deg,rgba(255,255,255,.045) 0 2px,transparent 2px 12px)',
    size: 'auto',
    tint: 'radial-gradient(ellipse at 50% 55%,transparent 45%,rgba(0,0,0,.45) 100%)'
  })
});
const msxAidLookAid = (run, debug) => {
  const relOn = typeof msxBeta3Rel === 'function' && msxBeta3Rel() && typeof msxRunIsB3 === 'function' && msxRunIsB3(run);
  if (!relOn && (debug !== true || !msxDbgAidLookRead())) return null;
  const aid = run && run.s && typeof run.s.aid === 'string' ? run.s.aid : null;
  return aid && Object.prototype.hasOwnProperty.call(MSX_AIDLOOK, aid) ? aid : null;
};
let msxAidLookCur = null;
const msxAidLookCss = aid => {
  const t = MSX_AIDLOOK[aid];
  if (!t) return '';
  return `
.msx.lk{background:${t.bg},linear-gradient(180deg,${t.deep},#0f0c1d)!important;background-size:${t.size},auto!important;box-shadow:inset 0 0 0 3px ${t.main}}
.msx.lk .v-band{border-color:${t.main}!important;box-shadow:0 0 0 1px ${t.main}66,0 0 14px ${t.glow}!important}
.msx.lk .v-p.main,.msx.lk .v-ft button.go:not(.mhg-plate){background:linear-gradient(135deg,${t.main},${t.sub})!important;box-shadow:0 0 12px ${t.glow}!important}
.msx.lk .v-tr.sel .o{box-shadow:0 0 0 3px ${t.main},0 0 14px ${t.glow}!important}
.msx.lk .v-scene.lk-sc{position:relative}
.msx.lk .v-scene.lk-sc::after{content:'';position:absolute;inset:0;background:${t.tint};pointer-events:none;z-index:2;border-radius:inherit}
.msx.lk .lk-name{position:absolute;left:8px;top:6px;z-index:5;display:flex;align-items:center;gap:4px;padding:2px 10px 2px 2px;border-radius:999px;background:${t.main};color:#fff;font-size:11px;font-weight:900;pointer-events:none;white-space:nowrap}
.msx.lk .lk-name img{width:22px;height:22px;border-radius:50%;background:#fff;object-fit:cover;object-position:50% 15%}
.msx.lk .v-scene[data-msx-train-swipe] .v-chips{top:36px!important}
.msx.lk .lk-strip{display:flex;align-items:center;gap:6px;margin:6px 0 0;padding:0 10px;min-height:32px;border-radius:10px;font-size:12px;font-weight:800;color:#fff;box-sizing:border-box;flex:0 0 auto;background:linear-gradient(90deg,${t.main}40,${t.main}b0);border:1.5px solid ${t.main};box-shadow:0 0 12px ${t.glow}}
.msx.lk .lk-strip .lk-ic{font-size:16px}.msx.lk .lk-strip .lk-lb{white-space:nowrap}.msx.lk .lk-strip .lk-n{margin-left:auto;font-size:11px;white-space:nowrap}
.msx.lk .lk-pips{display:flex;gap:2px}.msx.lk .lk-pips i{font-style:normal;font-size:14px;opacity:.28}.msx.lk .lk-pips i.on{opacity:1;color:#ffe25a;text-shadow:0 0 6px ${t.glow}}
.msx.lk .lk-pips i.tk{filter:grayscale(1)}.msx.lk .lk-pips i.tk.on{filter:none}
.msx.lk .lk-bar{position:relative;flex:1 1 auto;min-width:50px;height:11px;border-radius:2px;background:#000b;overflow:hidden;transform:skewX(-20deg);box-shadow:0 0 0 1px #fff4}
.msx.lk .lk-bar b{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#ff9a3c,${t.main})}
.msx.lk .lk-bar em{position:absolute;top:-2px;bottom:-2px;width:2px;background:#fff}
.msx.lk .lk-mini{display:none;order:9;margin-left:auto;align-items:center;gap:3px;padding:1px 8px;border-radius:999px;border:1.5px solid ${t.main};background:${t.main}33;font-size:12px;white-space:nowrap}
.msx.lk .lk-mini .lk-pips i{font-size:11px}.msx.lk .lk-mini .lk-mn{font-size:11px;font-weight:900;color:#cbd5e1}.msx.lk .lk-mini .lk-bar{width:46px;min-width:46px;flex:0 0 auto;height:8px}
.msx.lk .v-ft .lk-sp{flex:0 0 auto;display:flex;align-items:center;justify-content:center;text-align:center;min-height:48px;min-width:84px;padding:0 10px;border-radius:14px;font-weight:900;font-size:12px;color:#fff;border:2px solid #fff8;background:linear-gradient(135deg,${t.main},${t.sub});box-shadow:0 0 10px ${t.glow};white-space:nowrap}
.msx.lk .v-ft .lk-sp.on{border-color:#fde047;box-shadow:0 0 0 2px #fde047,0 0 12px ${t.glow}}
.msx.lk .v-ft .lk-sp:disabled{opacity:.45;box-shadow:none}
.msx.lk .lk-strip.wait .lk-ic,.msx.lk .lk-mini.wait .lk-ic{filter:grayscale(1);opacity:.45}
.msx.lk .lk-strip.ready .lk-ic,.msx.lk .lk-mini.ready .lk-ic{filter:drop-shadow(0 0 4px #ffd23f) drop-shadow(0 0 8px ${t.main});animation:lkLit 1.4s ease-in-out infinite}
.msx.lk .lk-strip.ready .lk-n{color:#ffe25a;text-shadow:0 0 6px ${t.glow}}
@keyframes lkLit{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
@media (prefers-reduced-motion:reduce){.msx.lk .lk-ic{animation:none!important}}
@media (max-height:700px){.msx.lk .lk-strip,.msx.lk .lk-name{display:none}.msx.lk .lk-mini{display:inline-flex}}
`;
};
const msxAidGaugeOf = (aid, s, v) => {
  const ui = MSX_AIDX_UI[aid];
  if (!ui || typeof ui.gauge !== 'function') return null;
  let g = null;
  try {
    g = ui.gauge(s, v);
  } catch (_) {
    g = null;
  }
  if (!g || typeof g !== 'object') return null;
  const kind = g.kind === 'tickets' || g.kind === 'bar' ? g.kind : 'pips';
  const max = Math.max(1, Math.min(kind === 'bar' ? 99999 : 10, Math.round(Number(g.max) || 0)));
  const n = Math.max(0, Math.min(max, Number(g.n) || 0));
  const line = Number.isFinite(Number(g.line)) ? Math.max(0, Math.min(1, Number(g.line))) : null;
  const ready = g.ready === true ? true : g.ready === false ? false : null;
  return {
    kind,
    n,
    max,
    line,
    ready,
    label: typeof g.label === 'string' ? g.label.slice(0, 6) : '',
    note: typeof g.note === 'string' ? g.note.slice(0, 12) : '',
    mini: typeof g.mini === 'string' ? g.mini.slice(0, 6) : ''
  };
};
const MsxAidGaugeBody = ({
  g
}) => {
  if (g.kind === 'bar') {
    return React.createElement("span", {
      className: "lk-bar"
    }, React.createElement("b", {
      style: {
        width: `${Math.round(g.n / g.max * 100)}%`
      }
    }), g.line != null ? React.createElement("em", {
      style: {
        left: `${Math.round(g.line * 100)}%`
      }
    }) : null);
  }
  const tk = g.kind === 'tickets';
  return React.createElement("span", {
    className: "lk-pips"
  }, Array.from({
    length: g.max
  }, (_, i) => React.createElement("i", {
    key: i,
    className: `${tk ? 'tk' : ''}${i < g.n ? ' on' : ''}`
  }, tk ? '🎫' : '★')));
};
function MsxAidStrip({
  s,
  v
}) {
  const aid = msxAidLookCur;
  if (!aid || !s || s.aid !== aid) return null;
  const t = MSX_AIDLOOK[aid];
  const g = msxAidGaugeOf(aid, s, v);
  return React.createElement(React.Fragment, null, React.createElement("style", null, msxAidLookCss(aid)), g ? React.createElement("div", {
    className: `lk-strip${g.ready === true ? ' ready' : g.ready === false ? ' wait' : ''}`,
    "data-msx-aidx-gauge": aid,
    "data-msx-aidx-ready": g.ready == null ? undefined : String(g.ready)
  }, React.createElement("span", {
    className: "lk-ic"
  }, cardIconNode(t.icon, 16)), g.label ? React.createElement("span", {
    className: "lk-lb"
  }, g.label) : null, React.createElement(MsxAidGaugeBody, {
    g: g
  }), g.note ? React.createElement("span", {
    className: "lk-n"
  }, g.note) : null) : null);
}
function MsxAidMini({
  s
}) {
  const aid = msxAidLookCur;
  if (!aid || !s || s.aid !== aid) return null;
  const g = msxAidGaugeOf(aid, s, null);
  if (!g) return null;
  return React.createElement("span", {
    className: `lk-mini${g.ready === true ? ' ready' : g.ready === false ? ' wait' : ''}`,
    "data-msx-aidx-mini": aid
  }, React.createElement("span", {
    className: "lk-ic"
  }, MSX_AIDLOOK[aid].icon), g.mini && g.n <= 0 ? React.createElement("span", {
    className: "lk-mn"
  }, g.mini) : React.createElement(MsxAidGaugeBody, {
    g: g
  }));
}
function MsxAidName({
  s
}) {
  const aid = msxAidLookCur;
  if (!aid || !s || s.aid !== aid) return null;
  const t = MSX_AIDLOOK[aid];
  const face = typeof msxFace === 'function' ? msxFace(aid, 'normal') : null;
  return React.createElement("div", {
    className: "lk-name",
    "data-msx-aidx-name": aid
  }, face ? React.createElement("img", {
    src: face,
    alt: ""
  }) : null, cardIconNode(t.icon, 16), " ", t.name, "の特訓");
}
function MsxAidSpBtn({
  s,
  v,
  ctx
}) {
  const aid = msxAidLookCur;
  if (!aid || !s || s.aid !== aid) return null;
  const ui = MSX_AIDX_UI[aid];
  if (!ui || typeof ui.button !== 'function') return null;
  let b = null;
  try {
    b = ui.button(s, v, ctx || {});
  } catch (_) {
    b = null;
  }
  if (!b || typeof b !== 'object' || typeof b.label !== 'string') return null;
  const press = () => {
    if (typeof b.onPress === 'function') b.onPress();
  };
  if (typeof StampToggle === 'function' && typeof b.name === 'string' && b.name) {
    const face = typeof msxFace === 'function' ? msxFace(aid, 'normal') : null;
    return React.createElement(StampToggle, {
      on: !!b.on,
      onChange: press,
      disabled: !!b.disabled,
      label: b.name,
      sub: typeof b.sub === 'string' ? b.sub : '',
      mark: typeof b.mark === 'string' && b.mark ? b.mark : '済',
      icon: face && typeof GameIcon === 'function' ? React.createElement(GameIcon, {
        src: face,
        size: 28,
        round: true
      }) : null,
      "data-msx-aidx-btn": aid
    });
  }
  return React.createElement("button", {
    type: "button",
    className: `lk-sp${b.on ? ' on' : ''}`,
    disabled: !!b.disabled,
    "data-msx-aidx-btn": aid,
    onClick: press
  }, b.label);
}
function MsxDbgAidLookToggle() {
  const [on, setOn] = useState(msxDbgAidLookRead);
  return React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    "data-msx-dbg-aidlook": on ? 'on' : 'off',
    onClick: () => {
      msxDbgAidLookWrite(!on);
      setOn(!on);
    }
  }, on ? '✅' : '⬜', " 助手ごとの育成画面の見た目(β3の試し・案B・見た目だけ・すぐ効く)");
}
const MSX_STORIES = Object.freeze([Object.freeze({
  id: 'hero',
  name: 'ヒーローへの道',
  en: 'ROAD TO HERO',
  badge: 'ヒーローズファイナル',
  lead: ['町の育成場で、きみと1体のモンスターの物語が始まる。', '大会で勝ち、修行で技を覚え、仲間と強くなろう。', 'めざすはヒーローズファイナル——ヒーローと呼ばれる日まで。'],
  about: 'デビュー戦から始まり、ジュニア・ミドル・プロの3つの期を経て、最後は「ヒーローズファイナル」に挑む、モンヒロサクセスのいちばん最初のお話。',
  rows: Object.freeze([['📅', '流れ', 'デビュー期 → ジュニア期 → ミドル期 → プロ期 → ヒーローズファイナル(3戦)'], ['🏆', '大会', 'モンスターダービー/四大大会/季節の賞 ほか。賞金ランクは ルーキー〜ヒーローの9段'], ['👥', '登場人物', '助手(いまはみゅあ)・イッサ博士・ライバルたち'], ['🎯', '目指すもの', 'ヒーローズファイナルの決勝に勝って「ヒーロー」に。']]),
  cast: Object.freeze({
    left: 'Suezo',
    center: 'Mocchi',
    right: 'Ark'
  })
})]);
const msxScenarioId = id => MSX_STORIES.some(x => x.id === id) ? id : 'hero';
const msxScenarioOf = id => MSX_STORIES.find(x => x.id === msxScenarioId(id)) || MSX_STORIES[0];
const MSX_SCN_CSS = `
.msx .scn{position:relative;display:flex;flex-direction:column;flex:1 1 0;min-height:0;overflow:hidden;background:#1e1b4b}
.msx .scn-hd{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#2a2118;color:#fde68a;font-weight:900;font-size:16px;flex:none}
.msx .scn-hd small{font-size:13px;color:#fde68a}
.msx .scn-sc{position:relative;flex:1 1 0;min-height:0;overflow:hidden}
.msx .scn-sc>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.msx .scn-sc .who{position:absolute;object-fit:contain;pointer-events:none;filter:drop-shadow(0 3px 3px #1a2e05aa)}
/* モンスターはファーム背景の中央の草地に立てる。足元は手前の柵より奥(下から約1/4)、左右は少し奥で小さめ(遠近) */
.msx .scn-sc .who.l{left:3%;bottom:20%;height:30%;z-index:2}
.msx .scn-sc .who.r{right:2%;bottom:19%;height:32%;z-index:2}
/* 2026-12-05 r1205-045(AIっぽさをなくす手本): 下の紫の箱(4行の説明)をやめたぶん、モンスターを大きく手前へ。主役は場面の絵とモンスター */
.msx .scn-sc .who.c{left:50%;transform:translateX(-50%);bottom:11%;height:46%;z-index:1;animation:msxScnBob 3.2s ease-in-out infinite}
@keyframes msxScnBob{0%,100%{transform:translateX(-50%) translateY(0)}50%{transform:translateX(-50%) translateY(-6px)}}
/* 題は縁取りの字(モンサクの判子の字 .v-stamp と同じ手作りの味)。ぼかした光・グラデーションの字にしない。空の上に置き、モンスターに重ねない。
   題の下は「めざす物」の1行だけ(濃い帯の上)。長い紹介は「ストーリー詳細」の窓へ */
.msx .scn-tx{position:absolute;z-index:3;left:0;right:0;top:5%;display:flex;flex-direction:column;align-items:center;gap:10px}
.msx .scn-ti{text-align:center}
.msx .scn-ti b{position:relative;z-index:0;display:block;font-size:clamp(34px,11vw,46px);font-weight:900;letter-spacing:1px;line-height:1.1;white-space:nowrap;color:#fde047;transform:rotate(-3deg)}
/* 縁取りは後ろに同じ字をもう1枚(太い線)。字そのものに線を引くと、細い書体では線が地の色を食って黄が見えなくなる */
.msx .scn-ti b::before{content:attr(data-t);position:absolute;left:0;right:0;top:0;z-index:-1;color:#9a3412;-webkit-text-stroke:7px #9a3412;text-shadow:0 5px 0 #7c2d12}
.msx .scn-goal{padding:3px 12px;border-radius:8px;background:#0b0920cc;color:#fff;font-size:13px;font-weight:900;line-height:1.5;white-space:nowrap}
.msx .scn-goal b{color:#fde047}
.msx .scn-dt{position:absolute;z-index:3;left:0;right:0;bottom:8px;text-align:center;color:#fff;font-size:11px;font-weight:700}
.msx .scn-note{display:inline-block;background:#0b0920cc;border-radius:8px;padding:2px 10px;color:#e2e8f0}
.msx .scn-dt i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#fff;margin:0 3px 4px}
.msx .scn-dt i.off{width:4px;height:4px;opacity:.6}
/* 下の列: 副(薄い板・左)と主(橙の板・右)。同じ幅・同じ高さ(ui-rules §3)。白いふちの白いボタンが主より目立っていたのをやめた。地は見出しと同じ木の茶 */
.msx .scn-ft{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:center;padding:10px 12px calc(6px + env(safe-area-inset-bottom));background:#2a2118;flex:none}
.msx .scn-ft .mhg-plate{min-height:48px;width:100%}
/* 戻るはほかのモンサクの画面と同じ丸い形にそろえる(金色の四角だった。r1119-049 窓-33) */
.msx .scn-hd .bk{flex:none;display:inline-flex;align-items:center;min-height:36px;background:#2b3348;color:#fff;border:0;border-radius:99px;font-weight:900;font-size:11px;padding:4px 10px;margin-right:10px}
.msx .land .scn-tx,.msx.land .scn-tx{right:42%}
.msx .land .scn-sc>.bg,.msx.land .scn-sc>.bg{object-position:center 68%}
.msx .land .scn-sc .who.c,.msx.land .scn-sc .who.c{left:auto;right:19%;transform:none;bottom:2%;height:84%;animation:none}
.msx .land .scn-sc .who.r,.msx.land .scn-sc .who.r{right:1%;bottom:2%;height:64%}
.msx .land .scn-sc .who.l,.msx.land .scn-sc .who.l{display:none}
@media (orientation:landscape) and (max-height:520px){
.msx .scn-tx{right:42%}
.msx .scn-sc>.bg{object-position:center 68%}
.msx .scn-sc .who.c{left:auto;right:19%;transform:none;bottom:2%;height:84%;animation:none}
.msx .scn-sc .who.r{right:1%;bottom:2%;height:64%}
.msx .scn-sc .who.l{display:none}
}
.msx .scn-win{position:absolute;inset:0;z-index:30;background:#0008;display:flex;align-items:center;justify-content:center;padding:28px 18px}
/* 窓は「題 → 中身(ここだけ送る)→ 足の閉じる」(ui-rules §14)。閉じるが中身の下にあって、送らないと見えなかった */
.msx .scn-win .in{display:flex;flex-direction:column;width:100%;max-height:100%;overflow:hidden;background:#fffbeb;border:4px solid #c2410c;border-radius:14px;color:#1f2937}
.msx .scn-win .in-b{flex:1 1 auto;min-height:0;overflow-y:auto;padding:0 16px 4px}
.msx .scn-win .in-f{flex:none;padding:8px 16px 10px;border-top:1px solid #e7d7b5}
.msx .scn-win h3{flex:none;margin:0;padding:12px 16px 8px;text-align:center;font-size:20px;font-weight:900;color:#9a3412}
.msx .scn-win p{margin:0 0 10px;font-size:13px;line-height:1.7}
.msx .scn-win .k{font-size:13px;font-weight:900;color:#c2410c;margin-top:4px}
.msx .scn-win .v{font-size:13px;line-height:1.6;margin-bottom:8px}

`;
function MsxScenarioSelect({
  value,
  onBack,
  onNext,
  ctx
}) {
  const [idx, setIdx] = useState(() => Math.max(0, MSX_STORIES.findIndex(x => x.id === msxScenarioId(value))));
  const [detail, setDetail] = useState(false);
  const sc = MSX_STORIES[idx] || MSX_STORIES[0];
  const n = MSX_STORIES.length;
  const mon = mid => typeof msxMonImg === 'function' ? msxMonImg(mid) : '';
  const many = n > 1;
  return React.createElement("div", {
    className: "scn",
    "data-msx-scenario": sc.id
  }, React.createElement("style", null, MSX_SCN_CSS), React.createElement("div", {
    className: "scn-hd"
  }, React.createElement("button", {
    type: "button",
    className: "bk",
    "data-mh-back": true,
    onClick: onBack
  }, "← 戻る"), React.createElement("span", null, "ストーリー選択"), many ? React.createElement("small", null, "ストーリー ", idx + 1, "/", n) : null), React.createElement("div", {
    className: "scn-sc"
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/monsuc_farm.webp",
    alt: ""
  }), sc.cast.left ? React.createElement("img", {
    className: "who l",
    src: mon(sc.cast.left),
    alt: ""
  }) : null, sc.cast.right ? React.createElement("img", {
    className: "who r",
    src: mon(sc.cast.right),
    alt: ""
  }) : null, sc.cast.center ? React.createElement("img", {
    className: "who c",
    src: mon(sc.cast.center),
    alt: ""
  }) : null, React.createElement("div", {
    className: "scn-tx"
  }, React.createElement("div", {
    className: "scn-ti"
  }, React.createElement("b", {
    "data-t": sc.name
  }, sc.name)), React.createElement("div", {
    className: "scn-goal"
  }, "目指すは ", React.createElement("b", null, sc.badge))), React.createElement("div", {
    className: "scn-dt"
  }, many ? React.createElement("div", null, MSX_STORIES.map((x, i) => React.createElement("i", {
    key: x.id,
    className: i === idx ? '' : 'off'
  }))) : null, many ? null : React.createElement("span", {
    className: "scn-note"
  }, "ほかのストーリーは準備中です")), many ? React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "aria-label": "前のストーリー",
    onClick: () => setIdx(i => (i + n - 1) % n),
    style: {
      position: 'absolute',
      left: 4,
      top: '44%',
      background: 'none',
      border: 0,
      color: '#fff',
      fontSize: 28,
      opacity: 0.8
    }
  }, "◀"), React.createElement("button", {
    type: "button",
    "aria-label": "次のストーリー",
    onClick: () => setIdx(i => (i + 1) % n),
    style: {
      position: 'absolute',
      right: 4,
      top: '44%',
      background: 'none',
      border: 0,
      color: '#fff',
      fontSize: 28,
      opacity: 0.8
    }
  }, "▶")) : null), React.createElement("div", {
    className: "scn-ft"
  }, React.createElement(PlateButton, {
    thin: true,
    onClick: () => setDetail(true),
    "data-msx-scenario-detail": true
  }, "ストーリー詳細"), React.createElement(PlateButton, {
    tone: "orange",
    onClick: () => onNext(sc.id),
    "data-msx-scenario-next": true
  }, "次へ ▶")), detail ? React.createElement("div", {
    className: "scn-win",
    onClick: () => setDetail(false)
  }, React.createElement("div", {
    className: "in",
    onClick: e => e.stopPropagation()
  }, React.createElement("h3", null, sc.name), React.createElement("div", {
    className: "in-b"
  }, React.createElement("p", {
    style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
  }, sc.lead.map((t, i) => React.createElement(React.Fragment, {
    key: i
  }, i ? React.createElement("br", null) : null, typeof jaWrap === 'function' ? jaWrap(t) : t))), React.createElement("p", null, sc.about), sc.rows.map(([, k, v]) => React.createElement(React.Fragment, {
    key: k
  }, React.createElement("div", {
    className: "k"
  }, k), React.createElement("div", {
    className: "v"
  }, v)))), React.createElement("div", {
    className: "in-f"
  }, React.createElement(PlateButton, {
    thin: true,
    wide: true,
    onClick: () => setDetail(false)
  }, "閉じる")))) : null, typeof MsxBetaTalk === 'function' ? React.createElement(MsxBetaTalk, {
    keys: ['scn'],
    ctx: ctx
  }) : null);
}
const MSX_TEV_STYLE = 'b';
const MSX_TEV_LOT = Object.freeze({
  self: 'drill',
  rest: 'rest',
  talk: 'chat',
  tip: 'tip',
  pal: 'friend',
  friend: 'friend'
});
const MSX_TEV_LOT_NAME = Object.freeze({
  self: 'いっしょに自主練',
  rest: 'ひと休み',
  talk: 'おしゃべり',
  tip: 'コツを教わる',
  pal: 'なかよし',
  friend: 'なかよし'
});
const MSX_LIN_EV_TITLE = Object.freeze({
  mocchi: ['もちもち体操', 'どこでも練習', 'モッチー流の極意'],
  suezo: ['にらめっこ勝負', '遠くを見る目', 'ひらめきの舌'],
  golem: ['岩運び', '大岩割り', '静かな一撃'],
  tiger: ['いっしょに駆ける', '主人を守る', '疾風の連携'],
  ham: ['ハム拳法の型', '急所を見抜く', '祖先の拳'],
  pixie: ['おしゃれごっこ', '魔法の練習', '素直なひと言'],
  monol: ['静かな瞑想', '動かざること', 'ありがたいお告げ'],
  plant: ['日なたぼっこ', 'つるの練習', '根っこの力'],
  zan: ['かけっこ', '見えない斬撃', '封印の剣'],
  ark: ['変身ごっこ', 'なりたい姿', '天使へのあこがれ'],
  undine: ['水辺のひと休み', '深海の静けさ', '秘めた力'],
  yggdrasil: ['森のおさんぽ', 'ふたりの息', '大樹のめぐみ'],
  ghost: ['びっくり手品', '消える練習', 'シルクハットの秘密'],
  illumine: ['月夜の見張り', '影にひそむ', 'ボディーガードの心得'],
  kyubi: ['しっぽのお手入れ', '神獣の祈り', '九つの尾の舞']
});
const MSX_LIN_BUFF_NAME = Object.freeze({
  yaruki: '🔥 やる気満々(3ターン)',
  iki: '🤝 息ぴったり(3ターン)'
});
const MSX_TEV_TEACH_WHY = Object.freeze({
  base: 'ベースモンは技を教えない',
  full: '技がいっぱい',
  known: 'もう覚えている技',
  none: '教えられる技が無い'
});
const msxTevTechName = (s, id) => {
  const SUC = msxSuc && msxSuc.SUC;
  const t = SUC && (typeof SUC.techOfRun === 'function' ? SUC.techOfRun(s, id) : (SUC.techsOf(s.species) || []).find(x => x.id === id));
  if (t) return t.name;
  return '新しい技';
};
const msxTevTeachLines = (s, o) => {
  const tc = o && o.teach && typeof o.teach === 'object' ? o.teach : null;
  if (o && o.taught) {
    const nm = msxTevTechName(s, o.taught);
    if (!tc) return [`⚔ 技「${nm}」を覚えた!`];
    const who = typeof msxMonName === 'function' ? msxMonName(tc.from) : tc.from;
    return [`⚔ ${who}の技「${nm}」を受け継いだ!`];
  }
  if (!tc) return ['⚔ 技の熟練 +10'];
  const why = MSX_TEV_TEACH_WHY[tc.why] || '';
  return [`⚔ 技の熟練 +10${why ? `(${why})` : ''}`];
};
const msxTevChanges = (s, o) => {
  const e = o && o.event;
  if (!e) return [];
  if (e.d && typeof e.d === 'object') {
    const d = e.d;
    const out = [];
    const sg = n => n > 0 ? `+${n}` : `−${Math.abs(n)}`;
    if (d.bond) out.push(`🤝 親密度 ${sg(d.bond)}`);
    if (d.hp) out.push(`❤️ 体力 ${sg(d.hp)}`);
    if (d.stress) out.push(`💢 ストレス ${sg(d.stress)}`);
    if (Array.isArray(d.apt)) d.apt.forEach(a => out.push(`📏 間合い適性「${['零', '近', '中', '遠'][a.dist]}」${a.from} → ${a.grade}`));
    if (d.pop) out.push(`⭐ 人気 ${sg(d.pop)}`);
    if (d.loy) out.push(`🤝 忠誠度 ${sg(d.loy)}`);
    if (d.mas) out.push(`⚔ 技の熟練 ${sg(d.mas)}`);
    if (Array.isArray(d.buffs)) d.buffs.forEach(k => {
      if (MSX_LIN_BUFF_NAME[k]) out.push(MSX_LIN_BUFF_NAME[k]);
    });
    const SUC = msxSuc && msxSuc.SUC;
    if (e.story === 3) msxTevTeachLines(s, o).forEach(t => out.push(t));
    if (e.lottery === 'tip') out.push('💡 コツをつかんだ(次のトレーニングの大成功 +10%)');
    return out;
  }
  const SUC = msxSuc && msxSuc.SUC;
  const m = s.team[e.who];
  const fk = m && Array.isArray(m.top) ? m.top[0] : null;
  const stat = fk && typeof MSX_STAT_NAME !== 'undefined' ? MSX_STAT_NAME[fk] : '能力';
  const out = [];
  if (e.story) {
    const st = SUC && SUC.STORY ? SUC.STORY[e.story - 1] : null;
    out.push(`🤝 親密度 +${st ? st.bond : 10}`);
    if (e.story === 1) out.push(`${stat} 小アップ`);else if (e.story === 2) {
      out.push(`${stat} 中アップ`);
      out.push('❤️ 体力 −10');
    } else {
      out.push(`${stat} 中アップ`);
      msxTevTeachLines(s, o).forEach(t => out.push(t));
    }
  } else {
    const k = e.lottery;
    if (k === 'self') {
      out.push(`${stat} 小アップ`);
      out.push('🤝 親密度 +5');
    } else if (k === 'rest') out.push('❤️ 体力 +10');else if (k === 'talk') {
      out.push('💢 ストレス −10');
      out.push('🤝 親密度 +5');
    } else if (k === 'tip') out.push('💡 コツをつかんだ(次のトレーニングの大成功 +10%)');else out.push('🤝 親密度 +10');
  }
  return out;
};
const MSX_CHEER_TYPE = Object.freeze({
  pow: 'attacker',
  tough: 'tank',
  life: 'healer',
  wise: 'supporter',
  hit: 'shadow',
  eva: 'shadow'
});
const msxCheerType = m => {
  const top = m && Array.isArray(m.top) ? m.top[0] : null;
  if (top && MSX_CHEER_TYPE[top]) return MSX_CHEER_TYPE[top];
  const k = String(m && m.species || '');
  let h = 0;
  for (let i = 0; i < k.length; i++) h = h * 31 + k.charCodeAt(i) >>> 0;
  return ['attacker', 'tank', 'supporter', 'healer', 'shadow'][h % 5];
};
const MSX_TEV_RES = Object.freeze({
  self: n => `${n}といっしょに、夢中で体を動かした。`,
  rest: n => `${n}とゆっくり休んで、元気が出た。`,
  talk: n => `${n}とたくさん話して、気持ちが軽くなった。`,
  tip: n => `${n}に教わったコツが、体に入ってきた。`,
  pal: n => `${n}と、ますます なかよくなった。`,
  friend: n => `${n}と、ますます なかよくなった。`
});
const MSX_TEV_WAIT = Object.freeze({
  in: 1300,
  scene: 900
});
const msxTevSplit = t => {
  const s = String(t || '').trim();
  if (!s) return [];
  const parts = s.match(/[^。！？!?…]+[。！？!?…]*[」』）)]?/g) || [s];
  const out = [];
  let cur = '';
  for (const p of parts) {
    if (cur && (cur + p).length > 30 && !(p.length < 10 && (cur + p).length <= 44)) {
      out.push(cur);
      cur = p;
    } else cur += p;
  }
  if (cur) out.push(cur);
  return out;
};
const msxTevSteps = (run, o, ctx) => {
  const s = run.s;
  const e = o.event;
  const m = s.team[e.who];
  const name = typeof msxMemberName === 'function' ? msxMemberName(m) : '編成のモンスター';
  const se = msxSuc && msxSuc.script;
  const c = {
    ...ctx,
    cheer: name
  };
  const take = ev => ({
    narr: (ev.lines || []).filter(r => r && r.t && r.who === 'narr'),
    talk: [...(ev.lines || []), ...(ev.after || [])].filter(r => r && r.t && r.who !== 'narr')
  });
  let got = {
    narr: [],
    talk: []
  };
  try {
    if (e.story && se && typeof se.event === 'function') {
      got = take(se.event(`cheer.${msxCheerType(m)}.ep${e.story}`, c));
      if (!got.narr.length) got = take(se.event(`cheer.base.ep${e.story}`, c));
      if (e.lin) {
        const ln = take(se.event(`cheer.lin.${e.lin}.ep${e.story}`, c));
        if (ln.narr.length) got = {
          narr: ln.narr,
          talk: got.talk
        };
      }
    } else if (se && typeof se.event === 'function') got = take(se.event(`cheer.lot.${MSX_TEV_LOT[e.lottery] || 'friend'}`, c));
  } catch (er) {
    got = {
      narr: [],
      talk: []
    };
  }
  const narr = got.narr;
  const talk = got.talk;
  if (!narr.length) narr.push({
    who: 'narr',
    t: `${name}と、すこし特別な時間をすごした。`
  });
  const steps = e.story ? [{
    b: 1
  }, {
    b: 2
  }] : [{
    b: 1
  }];
  narr.forEach(r => msxTevSplit(r.t).forEach(t => steps.push({
    b: 3,
    who: 'narr',
    t
  })));
  talk.forEach(r => msxTevSplit(r.t).forEach(t => steps.push({
    b: 4,
    who: r.who,
    e: r.e,
    t
  })));
  const pops = msxTevPops(s, o);
  const bFrom = e.d && Number.isFinite(e.d.bondFrom) ? e.d.bondFrom : s.bond[e.who];
  if (pops.length) steps.push({
    b: 5
  });
  if (bFrom !== s.bond[e.who]) steps.push({
    b: 5,
    k: 'bond'
  });
  if (!pops.length && bFrom === s.bond[e.who]) steps.push({
    b: 5
  });
  if (msxTevNextText(run, o)) steps.push({
    b: 6
  });
  return steps;
};
const msxTevPops = (s, o) => {
  const e = o.event;
  const d = e.d && typeof e.d === 'object' ? e.d : null;
  const out = [];
  if (d && d.ups && typeof d.ups === 'object') Object.entries(d.ups).forEach(([k, n]) => {
    if (n > 0) out.push({
      k: 'st',
      t: `${MSX_STAT_NAME[k] || '能力'} +${n}`
    });
  });else if (d && d.stat && Number(d.up) > 0) out.push({
    k: 'st',
    t: `${MSX_STAT_NAME[d.stat] || '能力'} +${d.up}`
  });
  const fromTo = (now, dv, max) => Number.isFinite(now) && Number.isFinite(dv) && dv ? `(${Math.max(0, Math.min(max, Math.round(now - dv)))}→${Math.round(now)})` : '';
  msxTevChanges(s, o).filter(t => !/親密度/.test(t)).forEach(t => {
    const tx = t.replace(/^[^ぁ-んァ-ヶ一-龠A-Za-z0-9]+\s*/, '');
    const sub = d && /^体力/.test(tx) ? fromTo(s.hp, d.hp, s.hpMax) : d && /^ストレス/.test(tx) ? fromTo(s.stress, d.stress, 100) : '';
    const g = d && /^体力/.test(tx) && d.hp ? {
      lb: '体力',
      to: s.hp,
      from: s.hp - d.hp,
      max: s.hpMax
    } : d && /^ストレス/.test(tx) && d.stress ? {
      lb: 'ストレス',
      to: s.stress,
      from: s.stress - d.stress,
      max: 100
    } : null;
    out.push({
      k: o.teach && /^⚔/.test(t) ? 'uk3t' : /−/.test(t) && !/ストレス/.test(t) ? 'dn' : /ストレス|体力/.test(tx) ? 'gd' : 'up',
      t: tx,
      sub,
      g
    });
  });
  return out;
};
const msxTevNextText = (run, o) => {
  const s = run.s;
  const e = o.event;
  const m = s.team[e.who];
  const ST = msxSuc && msxSuc.SUC && msxSuc.SUC.STORY;
  if (!e.story || e.story >= 3 || !ST || !ST[e.story]) return '';
  const name = typeof msxMemberName === 'function' ? msxMemberName(m) : '編成のモンスター';
  return s.bond[e.who] >= ST[e.story].need ? `その${e.story + 1}は、${name}の顔が出ている\nトレーニングをまた選んだとき` : `その${e.story + 1}は、${name}との\n親密度が ${ST[e.story].need} になったら`;
};
function MsxTevGauge({
  g,
  t,
  delay = 0,
  kind = '',
  children = null
}) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setOn(true), delay * 1000 + 250);
    return () => clearTimeout(id);
  }, []);
  const v = on ? g.to : g.from;
  const max = Math.max(1, g.max);
  return React.createElement("div", {
    className: `tev-gauge${kind ? ` ${kind}` : ''}`,
    style: {
      animationDelay: `${delay}s`
    },
    "data-msx-tev-gauge": kind || g.lb
  }, React.createElement("span", null, t), React.createElement("i", null, React.createElement("b", {
    style: {
      width: `${Math.max(0, Math.min(100, v / max * 100))}%`
    }
  })), React.createElement("em", null, React.createElement("small", null, Math.round(g.from), " → "), Math.round(v), React.createElement("small", null, "/", Math.round(max))), on ? children : null);
}
function MsxTevMini({
  s,
  v
}) {
  const cal = typeof msxCalendar === 'function' ? msxCalendar(s.turn) : null;
  return React.createElement("div", {
    className: "tev-mini",
    "data-msx-tev-mini": true
  }, React.createElement("b", null, v && v.period ? v.period.name : ''), cal ? React.createElement("span", null, cal.year, "年目 ", cal.month, "月") : null, React.createElement("span", null, "体力 ", Math.max(0, Math.round(s.hp)), "/", Math.max(1, Math.round(s.hpMax))));
}
function MsxTrainEvent({
  run,
  o,
  ctx,
  at = 0,
  go = null,
  onNext = null,
  style = MSX_TEV_STYLE
}) {
  msxTevEnsureCss();
  const s = run.s;
  const e = o.event;
  const m = s.team[e.who];
  const name = typeof msxMemberName === 'function' ? msxMemberName(m) : '編成のモンスター';
  const title = e.story ? `${name}との出来事` : `${name}と${MSX_TEV_LOT_NAME[e.lottery] || '小さな出来事'}`;
  const linT = e.story && e.lin && MSX_LIN_EV_TITLE[e.lin] ? MSX_LIN_EV_TITLE[e.lin][e.story - 1] : null;
  const steps = React.useMemo(() => msxTevSteps(run, o, ctx), [s.turn, e.who, e.story, e.lottery]);
  const firstNarr = steps.find(x => x.b === 3);
  const surprise = !!(e.story && firstNarr && /[!！?？]|気づ|いつの間/.test(firstNarr.t));
  const sum = at < 0;
  const i = sum ? steps.length - 1 : Math.max(0, Math.min(steps.length - 1, at));
  const st = steps[i];
  const b = sum ? 7 : st.b;
  const calm = typeof msxFxCalm === 'function' && msxFxCalm();
  const pops = msxTevPops(s, o);
  const bondNow = s.bond[e.who];
  const bondFrom = e.d && Number.isFinite(e.d.bondFrom) ? e.d.bondFrom : bondNow;
  const bondUp = bondNow !== bondFrom || e.d && e.d.bond;
  const bk = !sum && st.k === 'bond';
  const bondAt = 500;
  const [bondOn, setBondOn] = useState(false);
  const next = () => {
    if (!go) return;
    if (i < steps.length - 1 && !sum) go(i + 1);else if (onNext) onNext();
  };
  useEffect(() => {
    setBondOn(calm || sum || b > 5);
    if (sum) return undefined;
    const ids = [];
    if (b === 1) ids.push(setTimeout(next, calm ? 300 : MSX_TEV_WAIT.in));
    if (b === 2) ids.push(setTimeout(next, MSX_TEV_WAIT.scene));
    if (b === 5) {
      if (bk) ids.push(setTimeout(() => setBondOn(true), calm ? 0 : bondAt));
      if (i < lastI) ids.push(setTimeout(next, bk ? 2400 : 600 + pops.length * 700 + 900));
    }
    return () => ids.forEach(clearTimeout);
  }, [i, sum]);
  msxUseTimedSe(sum ? [] : b === 1 ? [['actTag', 0]] : surprise && b === 3 && steps[i - 1] && steps[i - 1].b === 2 ? [['actIdea', 80]] : b === 5 ? bk ? [['itemBond', bondAt]] : pops.map((p, k) => ['actTagSpark', 300 + k * 700]) : [], [i, sum]);
  const bondShow = b >= 5 && bondOn || sum ? bondNow : bondFrom;
  const linUps = e.d && e.d.ups && typeof e.d.ups === 'object' && Object.keys(e.d.ups).length ? e.d.ups : null;
  const ups = linUps || (e.d && e.d.up > 0 && e.d.stat ? {
    [e.d.stat]: e.d.up
  } : null);
  const shown = b >= 5 || !ups ? s.stats : Object.fromEntries(Object.entries(s.stats).map(([k, v]) => [k, v - (ups[k] || 0)]));
  const palOn = b >= 3;
  const pair = b >= 3;
  const peakOn = !!(msxSuc && typeof msxSuc.SUC.peakInfo === 'function' && run.s && !run.s.over && msxSuc.SUC.peakInfo(run.s).state === 'in');
  const nx = msxTevNextText(run, o);
  const lastI = steps.length - 1;
  const talk = st && (st.b === 3 || st.b === 4) && !sum ? st : null;
  const aidWho = talk && talk.who !== 'narr' && talk.who !== 'mon' ? talk.who : null;
  const palImg = m ? m.colors && m.colors.some && m.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? React.createElement(DyedMonsterImage, {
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
    src: msxMonImg(m.species),
    alt: "",
    style: {
      width: '100%',
      height: '100%',
      objectFit: 'contain'
    }
  }) : null;
  return React.createElement(React.Fragment, null, React.createElement("div", {
    className: `v-scene msx-tev s-${style} tb${b}${bk ? ' bondb' : ''}${surprise ? ' wow' : ''}${calm ? ' calm' : ''}`,
    style: {
      flex: '1 1 0'
    },
    "data-msx-tev": style,
    "data-msx-tev-beat": sum ? 'sum' : b,
    onClick: sum ? undefined : next
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(s.turn).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: `tev-who me${pair ? ' pair' : ''}`
  }, React.createElement("div", {
    className: "gr"
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "tev-art",
    style: {},
    live: true
  }), surprise && b === 3 && steps[i - 1] && steps[i - 1].b === 2 ? React.createElement("span", {
    className: "tev-bang",
    "aria-hidden": "true"
  }, "!!") : null, b === 2 && surprise ? React.createElement("span", {
    className: "tev-q",
    "aria-hidden": "true"
  }, "?") : null), m ? React.createElement("div", {
    className: `tev-who pal${palOn ? ' on' : ''}${talk && /影/.test(talk.t) ? ' tsh' : ''}${surprise && b === 3 && steps[i - 1] && steps[i - 1].b === 2 ? ' back' : ''}${b === 6 ? ' bye' : ''}${b === 4 ? ' wag' : ''}`
  }, React.createElement("div", {
    className: "gr"
  }), React.createElement("div", {
    className: "tev-art"
  }, palImg)) : null, peakOn && b >= 2 && b !== 6 ? React.createElement("span", {
    className: `tev-pk${pair ? ' pair' : ''}`,
    "data-msx-tev-peak": true
  }, "🔥 ピーク中") : null, pair && b !== 6 ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "tev-nm me"
  }, run.nick || ''), m ? React.createElement("span", {
    className: `tev-nm pal${talk && /影/.test(talk.t) ? ' dim' : ''}`
  }, name) : null) : null, b === 5 && !bk && !calm ? React.createElement("div", {
    className: "tev-dust",
    "aria-hidden": "true"
  }, [0, 1, 2, 3, 4, 5].map(k => React.createElement("i", {
    key: k,
    style: {
      animationDelay: `${k * 0.07}s`,
      top: `${44 + k % 3 * 6}%`
    }
  }))) : null, b >= 2 ? React.createElement(MsxEvHead, {
    kind: "team",
    label: e.story ? `編成のモンスターのイベント その${e.story}` : undefined,
    title: linT ? `${name}「${linT}」` : title
  }) : null, b === 5 && bk && bondUp ? React.createElement("div", {
    className: "tev-pops",
    "data-msx-tev-bond-row": true
  }, React.createElement(MsxTevGauge, {
    g: {
      lb: '親密度',
      from: bondFrom,
      to: bondNow,
      max: 100
    },
    t: `💗 ${name}との親密度 ${bondNow - bondFrom > 0 ? '+' : ''}${bondNow - bondFrom}`,
    kind: `bd${bondNow >= 100 ? ' max' : ''}`,
    delay: 0.2
  }, bondNow >= 100 ? React.createElement(React.Fragment, null, React.createElement("strong", {
    className: "mx"
  }, "MAX!"), React.createElement("small", {
    className: "cap"
  }, "これ以上は上がりません")) : null)) : null, b === 5 && bk && !calm ? React.createElement("div", {
    className: "tev-hearts",
    "aria-hidden": "true"
  }, [0, 1, 2, 3, 4].map(k => React.createElement("i", {
    key: k,
    style: {
      left: `${36 + k * 7}%`,
      animationDelay: `${0.5 + k * 0.12}s`
    }
  }, "♥"))) : null, b === 5 && !bk ? React.createElement("div", {
    className: "tev-pops",
    "data-msx-tev-pops": true
  }, pops.map((p, k) => p.g ? React.createElement(MsxTevGauge, {
    key: k,
    g: p.g,
    t: p.t,
    kind: /ストレス/.test(p.g.lb) ? 'st' : 'hp',
    delay: 0.3 + k * 0.7
  }) : React.createElement("b", {
    key: k,
    className: `tev-pop ${p.k}`,
    style: {
      animationDelay: `${0.3 + k * 0.7}s`
    }
  }, p.t, p.sub ? React.createElement("small", null, p.sub) : null))) : null, talk ? React.createElement("div", {
    className: `v-talk tev-talk${aidWho ? ' say' : ' narr'}`,
    style: JA_LABEL_STYLE,
    key: i,
    "data-msx-tev-talk": aidWho ? 'say' : 'narr'
  }, aidWho ? React.createElement(React.Fragment, null, React.createElement("img", {
    className: "fc",
    src: msxFace(aidWho, talk.e || 'happy'),
    alt: ""
  }), React.createElement("span", {
    className: "who"
  }, msxAidName(aidWho))) : null, React.createElement("div", null, jaWrap(talk.t)), go ? React.createElement("span", {
    className: "tev-tap",
    "aria-hidden": "true"
  }, "▼") : null) : null, b === 5 ? React.createElement("div", {
    className: "v-talk tev-talk narr",
    style: JA_LABEL_STYLE,
    key: `res${i}`,
    "data-msx-tev-talk": "res"
  }, React.createElement("div", null, jaWrap(bk ? bondNow >= 100 ? `${name}と、すっかり なかよしになった!` : `${name}との距離が、ぐっと縮まった。` : (MSX_TEV_RES[e.story ? 'self' : e.lottery] || MSX_TEV_RES.self)(name)))) : null, b === 6 && nx ? React.createElement("div", {
    className: "tev-next",
    "data-msx-ev-next": true
  }, React.createElement("b", null, "つづく"), React.createElement("span", {
    style: JA_WRAP_STYLE
  }, nx.split('\n').map((t, k) => React.createElement(React.Fragment, {
    key: k
  }, k ? React.createElement("br", null) : null, jaWrap(t))))) : null, sum ? React.createElement("div", {
    className: "tev-sum",
    "data-msx-tev-sum": true
  }, bondUp ? React.createElement("div", {
    className: "r bd"
  }, "💗 ", name, "との親密度", bondNow >= 100 ? ' MAX!' : ` +${bondNow - bondFrom}`, React.createElement("small", {
    style: {
      display: 'block'
    }
  }, bondFrom, " → ", bondNow, bondNow >= 100 ? '(これ以上は上がりません)' : '')) : null, pops.map((p, k) => React.createElement("div", {
    key: k,
    className: `r ${p.k}`
  }, p.t, p.sub ? React.createElement("small", null, " ", p.sub) : p.k === 'st' && ups && !linUps ? React.createElement("small", null, " (", s.stats[e.d.stat] - e.d.up, " → ", s.stats[e.d.stat], ")") : null)), nx ? React.createElement("div", {
    className: "nx"
  }, React.createElement("b", null, "つづく"), React.createElement("span", {
    style: JA_WRAP_STYLE
  }, nx.split('\n').map((t, k) => React.createElement(React.Fragment, {
    key: k
  }, k ? React.createElement("br", null) : null, jaWrap(t))))) : null) : null, style === 'b' && b === 1 ? React.createElement("div", {
    className: "tev-in-b",
    "aria-hidden": "true"
  }, React.createElement("div", {
    className: "band"
  }, typeof MsxMonFace === 'function' ? React.createElement(MsxMonFace, {
    species: s.species,
    colors: run.colors
  }) : React.createElement("img", {
    src: msxMonThumb(s.species),
    alt: ""
  }), React.createElement("b", null, title, "!"), m && typeof MsxMonFace === 'function' ? React.createElement(MsxMonFace, {
    species: m.species,
    colors: m.colors
  }) : React.createElement("img", {
    src: m ? msxMonThumb(m.species) : '',
    alt: ""
  }))) : null), ups ? React.createElement(MsxStRow, {
    who: s,
    stats: shown,
    ups: b >= 5 && !sum ? ups : null
  }) : null);
}
const MSX_TEV_CSS = `
.msx .msx-tev{cursor:pointer;-webkit-tap-highlight-color:transparent}
.msx .msx-tev .sh{transition:background .5s}
.msx .msx-tev.tb1 .sh{background:#000d}
.msx .msx-tev.tb6 .sh{background:linear-gradient(180deg,#0006,#000a)}
.msx .msx-tev .tev-who{position:absolute;bottom:24%;height:40%;aspect-ratio:1;transform:translateX(-50%);transition:left .6s cubic-bezier(.3,1,.4,1),height .6s,opacity .5s,filter .5s;z-index:2}
.msx .msx-tev.tb1 .tev-who{opacity:0}
.msx .msx-tev .tev-who.me{left:50%}
.msx .msx-tev .tev-who.me.pair{left:29%;height:33%}
.msx .msx-tev .tev-who.pal{left:31%;height:35%;opacity:0;filter:brightness(0);z-index:1}
.msx .msx-tev .tev-who.pal.on{left:71%;opacity:1;filter:none}
.msx .msx-tev .tev-who.pal.on.back{left:52%;z-index:1}
.msx .msx-tev .tev-who.pal.bye{left:76%}
.msx .msx-tev .tev-who .tev-art{position:absolute;inset:0;display:block;width:100%;height:100%;filter:drop-shadow(0 8px 5px #0009)}
.msx .msx-tev .tev-who.pal .tev-art{transform:scaleX(-1)}
.msx .msx-tev .tev-who.pal.bye .tev-art{transform:none}
.msx .msx-tev .tev-who .gr{left:50%;bottom:-3%;width:70%;height:10%}
.msx .msx-tev.tb2 .tev-who.me{animation:tevWob 1.1s ease-in-out infinite}
@keyframes tevWob{0%,100%{rotate:-3deg}50%{rotate:3deg}}
.msx .msx-tev .tev-q{position:absolute;right:20%;top:2%;font-size:26px;font-weight:900;color:#e0e7ff;-webkit-text-stroke:2px #312e81;paint-order:stroke fill;animation:tevBang .5s .3s cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-tev .tev-bang{position:absolute;right:0;top:-8%;font-size:36px;font-weight:900;font-style:italic;color:#fde047;-webkit-text-stroke:3px #7c2d12;paint-order:stroke fill;animation:tevBang .5s cubic-bezier(.2,1.6,.4,1) both}
@keyframes tevBang{from{opacity:0;scale:.3}to{opacity:1;scale:1}}
.msx .msx-tev.wow.tb3{animation:tevShake .42s .1s ease-out both}
@keyframes tevShake{0%,100%{translate:0}20%{translate:-6px 2px}40%{translate:5px -2px}60%{translate:-3px 1px}80%{translate:2px 0}}
.msx .msx-tev.wow.tb3 .tev-who.me .tev-art{animation:tevHop .5s .1s ease-out both}
@keyframes tevHop{0%,100%{translate:0}40%{translate:0 -18%}}
.msx .msx-tev .tev-who.pal.wag{animation:tevWag .9s ease-in-out 2}
@keyframes tevWag{0%,100%{rotate:0deg}25%{rotate:-5deg}75%{rotate:5deg}}
.msx .msx-tev .tev-talk{bottom:8px;z-index:4;min-height:54px;animation:tevUp .3s ease-out both}
.msx .msx-tev .tev-talk.narr{background:#0f0d24eb;color:#f8fafc;border:1px solid #a5b4fc66;padding:10px 26px 10px 14px;font-size:13.5px;line-height:1.65}
.msx .msx-tev .tev-talk.say{padding:14px 26px 10px 64px;font-size:13.5px;line-height:1.65}
.msx .msx-tev .tev-talk.say .who{left:64px}
.msx .msx-tev .tev-talk .fc{position:absolute;left:8px;bottom:8px;width:48px;height:48px;border-radius:50%;object-fit:cover;object-position:top;background:#fde68a;border:2px solid #fb923c}
.msx .msx-tev .tev-tap{position:absolute;right:10px;bottom:6px;font-size:10px;color:#fb923c;animation:tevTap 1s ease-in-out infinite}
.msx .msx-tev .tev-talk.narr .tev-tap{color:#a5b4fc}
@keyframes tevTap{0%,100%{translate:0;opacity:.5}50%{translate:0 3px;opacity:1}}
@keyframes tevUp{from{opacity:0;translate:0 10px}to{opacity:1;translate:0}}
.msx .msx-tev .tev-bond{position:absolute;left:8px;right:8px;top:50px;display:flex;align-items:center;gap:6px;font-size:11px;font-weight:900;color:#fbcfe8;background:#0f0d24d9;border-radius:999px;padding:4px 10px;z-index:3;animation:tevUp .3s ease-out both}
.msx .msx-tev .tev-bond i{flex:1;height:8px;border-radius:6px;background:#334155;overflow:hidden}
.msx .msx-tev .tev-bond i b{display:block;height:100%;background:linear-gradient(90deg,#f472b6,#fb7185);transition:width .9s ease-out}
.msx .msx-tev .tev-bond em{font-style:normal;color:#fff;font-size:12px}
.msx .msx-tev .tev-bond em small{font-size:10px;color:#fbcfe8}
.msx .msx-tev .tev-bond.max{box-shadow:0 0 0 2px #fde047,0 0 16px #f472b6}
.msx .msx-tev .tev-bond .mx{color:#fde047;font-size:12px;font-style:italic;animation:tevBang .45s cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-tev .tev-pops{position:absolute;left:0;right:0;top:24%;display:flex;flex-direction:column;align-items:center;gap:4px;z-index:5;pointer-events:none}
.msx .msx-tev .tev-pop{max-width:92%;text-align:center;line-height:1.2;font-size:21px;font-weight:900;color:#fff;-webkit-text-stroke:3px #9d174d;paint-order:stroke fill;text-shadow:0 0 14px #f9a8d4;animation:tevPop .6s cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-tev .tev-pop small{display:block;font-size:14px;font-style:normal;-webkit-text-stroke-width:2px}
.msx .msx-tev .tev-bond em small.dl{color:#fde047;font-size:11px}
.msx .msx-tev .tev-bond.big em small.dl{font-size:17px}
.msx .msx-tev .tev-sum .r small{font-size:12px;color:#cbd5e1}
.msx .msx-tev .tev-sum .nx{display:flex;gap:8px;align-items:baseline}
.msx .msx-tev .tev-pop.st{animation:tevPop .6s cubic-bezier(.2,1.6,.4,1) both,tevToRow .7s 1.5s ease-in forwards;font-size:38px;font-style:italic;color:#fef08a;-webkit-text-stroke-color:#a16207;text-shadow:0 0 18px #fde047}
.msx .msx-tev .tev-pop.gd{-webkit-text-stroke-color:#0f766e;text-shadow:0 0 14px #5eead4}
.msx .msx-tev .tev-who.pal.on.tsh{opacity:.45}
.msx .msx-tev .tev-bond.big{top:58px;left:12%;right:12%;flex-wrap:wrap;justify-content:center;padding:10px 14px;border-radius:16px;font-size:13px;background:#1f0f2ee6;border:2px solid #f472b6}
.msx .msx-tev .tev-bond.big i{flex:1 1 100%;height:12px}
.msx .msx-tev .tev-bond.big em{font-size:18px}
.msx .msx-tev .tev-bond.big .cap{flex:1 1 100%;text-align:center;font-size:11px;color:#e9d5ff;font-weight:800}
.msx .msx-tev .tev-bond.big .mx{font-size:22px}
.msx .msx-tev .tev-sum .r.bd{color:#fbcfe8;font-size:19px}
.msx .msx-tev .tev-pop.dn{-webkit-text-stroke-color:#1e3a8a;text-shadow:none}
@keyframes tevToRow{to{opacity:0;scale:.35;translate:0 260px}}
@keyframes tevPop{0%{opacity:0;scale:.2;translate:0 30px}60%{opacity:1;scale:1.15}100%{opacity:1;scale:1;translate:0}}
.msx .msx-tev .tev-dust{position:absolute;inset:0;z-index:3;pointer-events:none}
.msx .msx-tev .tev-dust i{position:absolute;left:70%;width:9px;height:9px;border-radius:50%;background:#fef9c3;box-shadow:0 0 10px #fde047,0 0 4px #fff;animation:tevDust .75s ease-in both}
@keyframes tevDust{0%{left:70%;opacity:0}20%{opacity:1}100%{left:30%;opacity:0;scale:.4}}
.msx .msx-tev .tev-pops:has(.tev-gauge){top:56px}
.msx .msx-tev .tev-gauge{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;width:78%;padding:10px 14px;border-radius:16px;background:#0f0d24eb;border:2px solid #5eead4;color:#fff;font-weight:900;animation:tevPop .6s cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-tev .tev-gauge>span{flex:1 1 100%;text-align:center;font-size:19px;color:#f1f5f9}
.msx .msx-tev .tev-gauge i{flex:1;height:12px;border-radius:8px;background:#334155;overflow:hidden}
.msx .msx-tev .tev-gauge i b{display:block;height:100%;background:linear-gradient(90deg,#2dd4bf,#5eead4);transition:width .9s ease-out}
.msx .msx-tev .tev-gauge.st i b{background:linear-gradient(90deg,#a78bfa,#c084fc)}
.msx .msx-tev .tev-gauge.bd{border-color:#f472b6}
.msx .msx-tev .tev-gauge.bd i b{background:linear-gradient(90deg,#f472b6,#fb7185)}
.msx .msx-tev .tev-gauge.bd.max{box-shadow:0 0 0 2px #fde047,0 0 18px #f472b6}
.msx .msx-tev .tev-gauge em{font-style:normal;font-size:18px;white-space:nowrap}
.msx .msx-tev .tev-gauge em small{font-size:12px;color:#cbd5e1}
.msx .msx-tev .tev-gauge .mx{flex:1 1 100%;text-align:center;color:#fde047;font-size:22px;font-style:italic;animation:tevBang .45s cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-tev .tev-gauge .cap{flex:1 1 100%;text-align:center;font-size:11px;color:#e9d5ff;font-weight:800}
.msx .msx-tev .tev-hearts{position:absolute;inset:0;z-index:3;pointer-events:none}
.msx .msx-tev .tev-hearts i{position:absolute;bottom:52%;font-style:normal;font-size:22px;color:#f472b6;text-shadow:0 0 8px #fff;animation:tevHeart 1.4s ease-out both}
@keyframes tevHeart{0%{opacity:0;translate:0 20px;scale:.5}30%{opacity:1;scale:1.1}100%{opacity:0;translate:0 -70px;scale:1}}
.msx .msx-tev.bondb .tev-who .tev-art{animation:tevHop .5s .5s ease-out 2 both}
.msx .msx-tev .tev-nm{position:absolute;bottom:calc(24% - 28px);transform:translateX(-50%);z-index:3;padding:2px 11px;border-radius:999px;background:#fffdf5;color:#1e1b4b;border:2px solid #fb923c;font-size:12px;font-weight:900;white-space:nowrap;transition:left .6s cubic-bezier(.3,1,.4,1),opacity .5s;animation:tevUp .4s .3s ease-out both}
.msx .msx-tev .tev-nm.me{left:29%}
.msx .msx-tev .tev-pk{position:absolute;left:50%;bottom:calc(24% - 30px);transform:translateX(-50%);z-index:3;padding:2px 10px;border-radius:999px;background:linear-gradient(90deg,#c2410c,#f97316);color:#fff;border:1.5px solid #fde047;font-size:12px;font-weight:900;white-space:nowrap;box-shadow:0 2px 0 #0006}
.msx .msx-tev .tev-pk.pair{left:29%;bottom:calc(24% - 56px)}
.msx .msx-tev .tev-nm.pal{left:71%;border-color:#a78bfa}
.msx .msx-tev .tev-nm.dim{opacity:.45}
.msx .msx-tev .tev-next{position:absolute;left:8px;right:8px;bottom:8px;z-index:4;padding:8px 12px;border-radius:10px;background:#0f0d24d9;color:#e2e8f0;font-size:12.5px;font-weight:800;line-height:1.55;display:flex;gap:8px;align-items:baseline;text-align:left;animation:tevUp .5s ease-out both}
.msx .msx-tev .tev-next b{color:#94a3b8;white-space:nowrap;font-size:12px}
.msx .msx-tev .tev-sum{position:absolute;left:8px;right:8px;top:58px;z-index:5;background:#0f0d24eb;border:1px solid #f472b6;border-radius:14px;padding:12px 14px;color:#fff;display:flex;flex-direction:column;gap:6px;text-align:center;cursor:default}
.msx .msx-tev .tev-sum .h{font-size:12.5px;color:#fbcfe8;font-weight:900}
.msx .msx-tev .tev-sum .r{font-size:17px;font-weight:900}
.msx .msx-tev .tev-sum .r.st{color:#fef08a;font-size:22px}
.msx .msx-tev .tev-sum .r.dn{color:#93c5fd}
/* 第3話「技を覚えた!」の行(印 up): 共通の .msx .up(位置を絶対・折り返さない)が効いて親密度の行に重なっていた。出来事の札の中では流れに置く */
.msx .msx-tev .tev-sum .r.up{position:static;white-space:normal;color:#fde047;font-size:16px;line-height:1.45;text-shadow:none}
.msx .msx-tev .tev-pop.up{position:static;white-space:normal}
.msx .msx-tev .tev-sum .r.uk3t{color:#fde047;font-size:16px;line-height:1.45}
.msx .msx-tev .tev-sum .nx{margin-top:2px;font-size:11.5px;font-weight:800;color:#cbd5e1;text-align:left;line-height:1.5}
.msx .msx-tev .tev-sum .nx b{color:#fdba74}
.msx .tev-mini{flex:none;display:flex;gap:10px;align-items:center;margin-top:5px;padding:3px 12px;border-radius:999px;background:#1d1740;border:1px solid #3b3566;font-size:11px;font-weight:800;color:#cbd5e1}
.msx .tev-mini b{color:#fff}
.msx .tev-in-b{position:absolute;inset:0;z-index:6;pointer-events:none;display:flex;align-items:center;animation:tevBfade 1.4s ease-in both}
.msx .tev-in-b .band{width:120%;margin-left:-10%;transform:skewY(-6deg);display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 0;background:linear-gradient(90deg,#db2777,#f472b6 30%,#fbcfe8 50%,#f472b6 70%,#db2777);box-shadow:0 0 0 3px #fff,0 0 30px #f472b6;animation:tevBand 1.4s cubic-bezier(.2,.9,.3,1) both}
.msx .tev-in-b .band img{width:54px;height:54px;border-radius:50%;background:#fff;border:3px solid #fff;object-fit:contain}
.msx .tev-in-b .band b{font-size:20px;font-weight:900;font-style:italic;color:#fff;-webkit-text-stroke:2px #9d174d;paint-order:stroke fill;white-space:nowrap}
@keyframes tevBand{0%{transform:skewY(-6deg) translateX(110%)}25%,75%{transform:skewY(-6deg) translateX(0)}100%{transform:skewY(-6deg) translateX(-110%)}}
@keyframes tevBfade{0%,80%{opacity:1}100%{opacity:0}}
.msx .msx-tev.calm,.msx .msx-tev.calm *{animation:none!important;transition:none!important}
.msx .msx-tev.calm .tev-in-b{display:none}
@media (prefers-reduced-motion: reduce){.msx .tev-in-b{display:none}.msx .msx-tev,.msx .msx-tev *{animation:none!important}}
`;
let msxTevCssDone = false;
const msxTevEnsureCss = () => {
  if (msxTevCssDone || typeof document === 'undefined') return;
  msxTevCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-tev-css', '1');
  el.textContent = MSX_TEV_CSS;
  document.head.appendChild(el);
};
const MSX_ACT_MS = 2000;
const MSX_ACT_MOVE = Object.freeze({
  life: 1,
  pow: 1,
  wise: 1,
  hit: 1,
  eva: 1,
  tough: 1
});
const MSX_QSTAGE_MOVE = Object.freeze({
  fire: ['strike', 'slam'],
  ice: ['slam', 'strike'],
  wind: ['spin', 'strike'],
  star: ['float', 'slam']
});
const MSX_QSTAGE_BG = Object.freeze({
  fire: [['forest_evening', 'rgba(255,90,20,.35)'], ['desert_oilfield', 'rgba(255,40,0,.38)']],
  ice: [['forest_morning', 'rgba(120,200,255,.35)'], ['forest_night', 'rgba(150,220,255,.4)']],
  wind: [['forest_deep', 'rgba(120,255,170,.25)'], ['desert_hall', 'rgba(200,255,220,.25)']],
  star: [['monhero_night', 'rgba(150,120,255,.3)'], ['dark_void', 'rgba(200,170,255,.3)']]
});
const MSX_QSTAGE_PT = Object.freeze({
  fire: '🔥',
  ice: '❄️',
  wind: '🍃',
  star: '✨'
});
const MSX_ACT_SE = Object.freeze({
  life: [150, 420, 690, 960, 1230, 1500].map(t => ['actStep', t]),
  pow: [['actLeap', 380], ['actHit', 740]],
  wise: [150, 330, 510, 690, 870].map(t => ['actBlock', t]).concat([['actIdea', 1100]]),
  hit: [['actThrow', 350], ['actHit', 740]],
  eva: [['actDodge', 250], ['actDodge', 900], ['actDodge', 1420]],
  tough: [['actDrop', 100], ['actGuard', 620]]
});
const MSX_QSTAGE_SE = Object.freeze({
  strike: [['qStage', 0], ['qCharge', 150], ['qStrike', 720]],
  slam: [['qStage', 0], ['qLeap', 450], ['qSlam', 780]],
  spin: [['qStage', 0], ['qLeap', 300], ['qStrike', 620], ['qStrike', 900]],
  float: [['qStage', 0], ['qCharge', 150], ['qShine', 760]]
});
const msxUseTimedSe = (list, deps) => {
  React.useEffect(() => {
    if (!Array.isArray(list) || !list.length || typeof SuccessSound === 'undefined' || !SuccessSound.isActive()) return undefined;
    const ids = list.map(([id, ms]) => setTimeout(() => {
      try {
        SuccessSound.se(id);
      } catch (e) {}
    }, Math.max(0, Number(ms) || 0)));
    return () => ids.forEach(clearTimeout);
  }, deps);
};
const msxActCalm = () => typeof msxFxCalm === 'function' && msxFxCalm();
const msxQstageBgUrl = name => 'images/story-bg/' + String(name || 'forest_evening') + '.jpg';
function MsxTrainAct({
  run,
  o,
  onDone
}) {
  msxActEnsureCss();
  const k = o && o.card && MSX_TRAIN_LV[o.card.stat] ? o.card.stat : 'pow';
  const lv = msxTrainLvAt(o && Number.isFinite(o.trainLv) ? o.trainLv - (o.lvUp ? 1 : 0) : 1);
  const done = React.useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  React.useEffect(() => {
    if (msxActCalm()) {
      finish();
      return undefined;
    }
    const id = setTimeout(finish, typeof msxTfxMs === 'function' ? msxTfxMs(o) : MSX_ACT_MS);
    return () => clearTimeout(id);
  }, []);
  msxUseTimedSe(msxActCalm() ? [] : (MSX_ACT_SE[k] || []).concat(lv === 5 ? [['actFlash', 600]] : []), []);
  if (msxActCalm()) return null;
  const n = c => Array.from({
    length: c
  }, (_, i) => i);
  let prop = null;
  if (k === 'pow') {
    prop = lv <= 2 ? React.createElement("div", {
      className: "pr logs"
    }, n(lv === 1 ? 3 : 4).map(i => React.createElement("i", {
      key: i,
      style: {
        '--i': i
      }
    }, React.createElement("b", null))), React.createElement("em", {
      className: "boom"
    }, "💥")) : React.createElement("div", {
      className: `pr hard v${lv}`
    }, React.createElement("i", {
      className: "obj"
    }, lv === 5 ? '' : '🪨'), lv === 4 ? React.createElement("i", {
      className: "obj b"
    }, "🪨") : null, React.createElement("em", {
      className: "boom"
    }, "💥"), n(lv + 2).map(i => React.createElement("em", {
      key: i,
      className: "chip",
      style: {
        '--a': `${i * (360 / (lv + 2))}deg`
      }
    })));
  } else if (k === 'tough') {
    prop = lv === 3 ? React.createElement("div", {
      className: "pr fall"
    }, React.createElement("span", {
      className: "water"
    }), n(6).map(i => React.createElement("i", {
      key: i,
      className: "drop",
      style: {
        '--i': i
      }
    }, "💧"))) : React.createElement("div", {
      className: `pr rock v${lv}`
    }, n(lv === 4 ? 3 : 1).map(i => React.createElement("i", {
      key: i,
      style: {
        '--i': i
      }
    }, lv === 5 ? '☄️' : '🪨')), React.createElement("em", {
      className: "ring"
    }));
  } else if (k === 'hit') {
    prop = React.createElement("div", {
      className: `pr tgt v${lv}`
    }, n(lv === 4 ? 3 : 1).map(i => React.createElement("i", {
      key: i,
      className: "t",
      style: lv === 4 ? {
        top: `${14 + i * 20}%`,
        right: `${i === 1 ? 20 : 5}%`
      } : undefined
    })), n(lv === 4 ? 3 : 1).map(i => React.createElement("em", {
      key: i,
      className: "shot",
      style: {
        '--i': i
      }
    }, lv === 5 ? '🌠' : '⭐')), React.createElement("em", {
      className: "boom"
    }, "💥"));
  } else if (k === 'eva') {
    const it = [['🍂', '🍃'], ['🌰', '🍂'], ['❄️', '⚪'], ['🪨', '🪨'], ['🌠', '✨']][lv - 1];
    prop = React.createElement("div", {
      className: `pr leaves v${lv}`
    }, n(6 + lv * 2).map(i => React.createElement("i", {
      key: i,
      style: {
        '--i': i
      }
    }, it[i % 2])));
  } else if (k === 'wise') {
    prop = lv === 1 ? React.createElement("div", {
      className: "pr blocks"
    }, n(5).map(i => React.createElement("i", {
      key: i,
      style: {
        '--i': i
      }
    })), React.createElement("em", {
      className: "idea"
    }, "💡")) : React.createElement("div", {
      className: `pr think v${lv}`
    }, React.createElement("span", {
      className: "board"
    }, lv === 2 ? n(4).map(i => React.createElement("i", {
      key: i,
      style: {
        '--i': i,
        left: `${8 + i % 2 * 46}%`,
        top: `${10 + Math.floor(i / 2) * 42}%`
      }
    }, "🧩")) : lv === 3 ? React.createElement("b", {
      className: "maze"
    }) : lv === 4 ? n(7).map(i => React.createElement("i", {
      key: i,
      className: "star",
      style: {
        '--i': i,
        left: `${8 + i * 12}%`,
        top: `${[20, 58, 34, 72, 26, 52, 40][i]}%`
      }
    }, "✦")) : React.createElement("i", {
      className: "scroll"
    }, "📜")), React.createElement("em", {
      className: "idea"
    }, "💡"));
  } else {
    prop = React.createElement("div", {
      className: `pr run v${lv}`
    }, React.createElement("span", {
      className: "land"
    }), lv >= 4 ? n(8).map(i => React.createElement("i", {
      key: `f${i}`,
      className: "fx",
      style: {
        '--i': i
      }
    }, lv === 5 ? '🔥' : '❄️')) : null, n(3).map(i => React.createElement("i", {
      key: i,
      style: {
        '--i': i
      }
    }, "💨")));
  }
  const front = k === 'tough' || k === 'eva';
  const mv = !!MSX_ACT_MOVE[k];
  const tfx = typeof msxTfxActProps === 'function' ? msxTfxActProps(o) : {
    cls: '',
    style: undefined
  };
  return React.createElement("div", {
    className: `msx-act t-${k} lv${lv}${mv ? ' mv-on' : ''}${o && o.card && Array.isArray(o.card.tags) && o.card.tags.length ? ' tagx' : ''}${tfx.cls}`,
    style: tfx.style,
    onClick: finish,
    "data-msx-act": k,
    "data-msx-act-lv": lv
  }, React.createElement("span", {
    className: k === 'life' ? 'lines h' : 'lines',
    "aria-hidden": "true"
  }), mv && k === 'life' ? React.createElement("span", {
    className: "road",
    "aria-hidden": "true"
  }) : null, typeof MsxActCrew === 'function' ? React.createElement(MsxActCrew, {
    run: run,
    o: o
  }) : null, front ? null : prop, mv && k === 'eva' ? [2, 1].map(g => React.createElement("div", {
    key: g,
    className: `me gh g${g}`,
    "aria-hidden": "true"
  }, React.createElement("div", {
    className: "mv"
  }, React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    noPeak: true
  })))) : null, React.createElement("div", {
    className: "me"
  }, mv ? React.createElement("div", {
    className: "mv"
  }, React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    live: true,
    noPeak: true
  }), k === 'life' ? React.createElement("i", {
    className: "sweat"
  }, "💦") : null) : React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    live: true,
    noPeak: true
  })), front ? prop : null, lv === 5 ? React.createElement("span", {
    className: "flash5",
    "aria-hidden": "true"
  }) : null, typeof MsxTrainFinish === 'function' ? React.createElement(MsxTrainFinish, {
    run: run,
    o: o
  }) : null, React.createElement("div", {
    className: "ban"
  }, React.createElement("small", null, MSX_STAT_NAME[k], "のトレーニング ", React.createElement("b", null, "Lv.", lv)), msxTrainIcon(k, lv), " ", msxTrainName(k, lv), "!"));
}
const MSX_QFX_COLORS = Object.freeze(['#38bdf8', '#a78bfa', '#f472b6', '#34d399', '#fb7185', '#facc15']);
const MSX_QFX_MS = Object.freeze({
  say: 1000,
  stage: 2600,
  team: 2400,
  lot: 2800
});
function MsxQfxRows({
  run,
  o,
  keys
}) {
  const s = run.s;
  const P = o.parts || {};
  const gain = o.gain || {};
  const rows = keys.filter(k => gain[k] > 0);
  const maxG = Math.max(1, ...rows.map(k => gain[k]));
  if (!rows.length) return React.createElement("div", {
    className: "qg"
  }, React.createElement("div", {
    className: "qg-none"
  }, "この段の能力は、もう上がりきっている"));
  let d = 0;
  return React.createElement("div", {
    className: "qg",
    "data-msx-qg": true
  }, rows.map(k => {
    const parts = P[k] || [{
      src: 'course',
      v: gain[k]
    }];
    const after = Math.round((s.stats || {})[k] || 0);
    const before = after - gain[k];
    let acc = 0;
    const d0 = d;
    d += parts.length;
    return React.createElement("div", {
      key: k,
      className: "qg-row",
      "data-msx-qg-row": k
    }, React.createElement("span", {
      className: "qg-k"
    }, MSX_STAT_ICON[k], " ", MSX_STAT_NAME[k]), React.createElement("span", {
      className: "qg-bar"
    }, React.createElement("i", {
      className: "qg-base"
    }), parts.map((x, n) => {
      const w = x.v / maxG * 42;
      const l = 52 + acc;
      acc += w;
      return React.createElement("i", {
        key: n,
        className: "qg-seg",
        style: {
          left: `${l}%`,
          width: `${w}%`,
          background: x.src === 'course' ? '#f59e0b' : MSX_QFX_COLORS[x.i % MSX_QFX_COLORS.length],
          '--d': `${0.35 + (d0 + n) * 0.3}s`
        }
      });
    })), React.createElement("span", {
      className: "qg-v"
    }, React.createElement("small", null, msxFmt(before)), React.createElement("b", {
      style: {
        '--d': `${0.45 + (d0 + parts.length - 1) * 0.3}s`
      }
    }, "→", msxFmt(after))), React.createElement("span", {
      className: "qg-parts"
    }, parts.map((x, n) => {
      const m = x.src === 'team' ? (s.team || [])[x.i] : null;
      return React.createElement("span", {
        key: n,
        className: `qg-p ${x.src}`,
        style: {
          '--d': `${0.3 + (d0 + n) * 0.3}s`,
          '--c': x.src === 'course' ? '#f59e0b' : MSX_QFX_COLORS[x.i % MSX_QFX_COLORS.length]
        },
        "data-msx-qg-part": x.src
      }, m ? React.createElement(MsxMonFace, {
        species: m.species,
        colors: m.colors
      }) : React.createElement("em", null, "⛰️"), React.createElement("b", null, "+", x.v), m ? React.createElement("small", null, typeof msxMemberName === 'function' ? msxMemberName(m) : '編成') : React.createElement("small", null, "行き先"), React.createElement("i", {
        className: "fly",
        "aria-hidden": "true"
      }, "+", x.v));
    })));
  }));
}
function MsxShugyoStages({
  run,
  o,
  line,
  onDone
}) {
  msxActEnsureCss();
  const SUC = msxSuc && msxSuc.SUC ? msxSuc.SUC : {};
  const SH = SUC.SHUGYO || null;
  const course = SH && SH.courses ? SH.courses[o.course] : null;
  const stages = course && Array.isArray(course.stages) ? course.stages : [];
  const bgs = MSX_QSTAGE_BG[o.course] || MSX_QSTAGE_BG.fire;
  const inCourse = stages.flat();
  const teamOnly = Object.keys(o.gain || {}).filter(k => !inCourse.includes(k) && o.gain[k] > 0);
  const all = typeof SUC.techsOf === 'function' ? SUC.techsOf(run.s.species) : [];
  const tries = (o.tries || []).map(x => ({
    ...x,
    t: all.find(y => y.id === x.id)
  })).filter(x => x.t);
  const seq = [0, ...stages.map((_, i) => i + 1), ...(teamOnly.length ? ['team'] : []), ...(tries.length ? ['lot'] : [])];
  const [n, setN] = React.useState(0);
  const st = seq[n];
  const done = React.useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };
  React.useEffect(() => {
    if (msxActCalm()) {
      finish();
      return undefined;
    }
    let t = 0;
    const ids = seq.map((x, i) => {
      t += x === 0 ? MSX_QFX_MS.say : x === 'team' ? MSX_QFX_MS.team : x === 'lot' ? MSX_QFX_MS.lot : MSX_QFX_MS.stage;
      return setTimeout(() => i === seq.length - 1 ? finish() : setN(i + 1), t);
    });
    return () => ids.forEach(clearTimeout);
  }, []);
  const mvs = MSX_QSTAGE_MOVE[o.course] || MSX_QSTAGE_MOVE.fire;
  const num = typeof st === 'number' ? st : 0;
  const qmv = num ? mvs[num - 1] : null;
  msxUseTimedSe(msxActCalm() || !qmv ? [] : MSX_QSTAGE_SE[qmv] || [], [n]);
  if (msxActCalm()) return null;
  const s = run.s;
  const say = line ? line('turn.drill.start', 'よし、集中していこう！') : {
    t: 'よし、集中していこう！'
  };
  const pair = num ? stages[num - 1] || [] : [];
  const [bg, tint] = bgs[Math.max(0, Math.min(bgs.length - 1, (num || stages.length) - 1))] || bgs[0];
  const sup = !!o.super;
  return React.createElement("div", {
    className: `msx-qst qs${typeof st === 'number' ? st : 'x'} c-${o.course || 'fire'}${st === 'team' ? ' st-team' : ''}${st === 'lot' ? ' st-lot' : ''}`,
    onClick: finish,
    "data-msx-qstage": st
  }, React.createElement("img", {
    key: `bg${num}`,
    className: "bg",
    src: msxQstageBgUrl(bg),
    alt: ""
  }), React.createElement("span", {
    className: "tint",
    style: {
      background: st === 0 ? 'rgba(15,13,36,.55)' : tint
    }
  }), st === 0 ? React.createElement("div", {
    className: "say"
  }, typeof msxFace === 'function' ? React.createElement("img", {
    className: "fc",
    src: msxFace(s.aid, 'excited'),
    alt: ""
  }) : null, React.createElement("div", {
    className: "bub"
  }, React.createElement("b", null, course ? `${course.name}の修行${sup ? '(超修行)' : ''}` : '修行'), say && say.t, React.createElement("span", {
    className: "plan"
  }, stages.map((p, i) => `第${i + 1}段 ${p.map(x => MSX_STAT_NAME[x]).join('&')}`).join(' → '), tries.length ? ' → 技を覚える' : ''))) : typeof st === 'number' ? React.createElement(React.Fragment, null, React.createElement("div", {
    key: `ban${n}`,
    className: "ban q2"
  }, React.createElement("small", null, "STAGE ", num), pair.map(x => `${MSX_STAT_ICON[x]} ${MSX_STAT_NAME[x]}`).join(' & '), React.createElement("em", null, course ? `${course.name}で鍛える2つの能力` : '行き先で鍛える2つの能力', sup ? '(超修行は2回分)' : '')), React.createElement("div", {
    key: `pt${n}`,
    className: "pts",
    "aria-hidden": "true"
  }, Array.from({
    length: 10
  }, (_, i) => React.createElement("i", {
    key: i,
    style: {
      '--i': i
    }
  }, MSX_QSTAGE_PT[o.course] || '✨'))), React.createElement("div", {
    key: `me${n}`,
    className: `me q-${qmv}`
  }, React.createElement("span", {
    className: "aura",
    "aria-hidden": "true"
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    live: true,
    noPeak: true
  })), qmv === 'float' ? null : React.createElement("span", {
    key: `sl${n}`,
    className: `slash ${qmv === 'slam' ? 's2' : 's1'}${qmv === 'spin' ? ' sp' : ''}`,
    "aria-hidden": "true"
  }), React.createElement("span", {
    key: `fl${n}`,
    className: "qflash",
    "aria-hidden": "true"
  }), React.createElement(MsxQfxRows, {
    key: `qg${n}`,
    run: run,
    o: o,
    keys: pair
  }), React.createElement("div", {
    className: "qg-cap"
  }, "⛰️ 行き先の分 + 👥 編成のモンスターの得意の分")) : st === 'team' ? React.createElement(React.Fragment, null, React.createElement("div", {
    key: "banT",
    className: "ban q2"
  }, React.createElement("small", null, "BONUS"), "👥 編成のおかげ", React.createElement("em", null, "いっしょに修行したモンスターの得意な能力も上がる")), React.createElement("div", {
    key: "meT",
    className: "me q-float"
  }, React.createElement("span", {
    className: "aura",
    "aria-hidden": "true"
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    live: true,
    noPeak: true
  })), React.createElement(MsxQfxRows, {
    key: "qgT",
    run: run,
    o: o,
    keys: teamOnly
  }), React.createElement("div", {
    className: "qg-cap"
  }, "編成を替えると、ここで上がる能力と数が変わる")) : React.createElement(React.Fragment, null, React.createElement("div", {
    key: "banL",
    className: "ban q2"
  }, React.createElement("small", null, "LAST"), "✨ 技を覚える", React.createElement("em", null, sup ? '超修行: 2つとも覚えることがある' : '選んだ技の覚える率で抽選')), React.createElement("div", {
    key: "meL",
    className: "me q-float"
  }, React.createElement("span", {
    className: "aura",
    "aria-hidden": "true"
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    live: true,
    noPeak: true
  })), React.createElement("div", {
    className: "qlot",
    "data-msx-qlot": true
  }, tries.map((x, i) => {
    const r = Math.round((x.rate || 0) * 100);
    const stop = x.hit ? Math.max(3, r * 0.45) : Math.min(97, r + (100 - r) * 0.5);
    return React.createElement("div", {
      key: x.id,
      className: `ql ${x.hit ? 'hit' : 'miss'}`,
      style: {
        '--d': `${0.2 + i * 0.5}s`,
        '--stop': `${stop}%`
      },
      "data-msx-qlot-row": x.hit ? 'hit' : 'miss'
    }, React.createElement("span", {
      className: "ti",
      "aria-hidden": "true"
    }, React.createElement(MsxSkillArt, {
      t: x.t,
      uid: `ql${x.id}`
    })), React.createElement("span", {
      className: "nm"
    }, React.createElement("b", null, x.t.name), React.createElement("small", null, "覚える率 ", r, "%")), React.createElement("span", {
      className: "lb"
    }, React.createElement("i", {
      className: "zone",
      style: {
        width: `${r}%`
      }
    }), React.createElement("i", {
      className: "ndl"
    })), React.createElement("span", {
      className: "rs"
    }, x.hit ? '覚えた!' : '覚えられなかった'));
  }))), React.createElement("div", {
    className: "skip"
  }, "タップで結果へ"));
}
const MSX_ACT_CSS = `
.msx .msx-act .ban small b{display:inline-block;margin-left:4px;padding:0 6px;border-radius:8px;background:#fde047;color:#7c2d12;font-size:11px;font-style:normal}
.msx .msx-act.lv3 .ban{background:linear-gradient(90deg,transparent,#1e3a8acc 18%,#1e3a8acc 82%,transparent);-webkit-text-stroke-color:#1e3a8a;text-shadow:0 3px 0 #1e3a8a}
.msx .msx-act.lv4 .ban{background:linear-gradient(90deg,transparent,#6d28d9cc 18%,#6d28d9cc 82%,transparent);-webkit-text-stroke-color:#4c1d95;text-shadow:0 3px 0 #4c1d95,0 0 14px #c4b5fd}
.msx .msx-act.lv5 .ban{background:linear-gradient(90deg,transparent,#b45309dd 15%,#f59e0bdd 50%,#b45309dd 85%,transparent);color:#fff7c2;-webkit-text-stroke-color:#7c2d12;text-shadow:0 3px 0 #7c2d12,0 0 18px #fde047}
.msx .msx-act.lv4 .lines,.msx .msx-act.lv5 .lines{background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(255,255,255,.7) 0 1.6deg,transparent 1.6deg 7deg)}
.msx .msx-act.lv5 .lines:not(.h){background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(253,224,71,.8) 0 1.6deg,transparent 1.6deg 7deg)}
.msx .msx-act .flash5{position:absolute;inset:0;z-index:5;pointer-events:none;background:radial-gradient(circle at 50% 50%,#fff,#fde04700 60%);opacity:0;animation:msxActFlash .5s ease-out .6s both}
.msx .msx-act .hard .obj{position:absolute;left:4%;bottom:18%;font-style:normal;font-size:110px;line-height:1;animation:msxActCrack .45s ease-in .7s both}
.msx .msx-act .hard.v4 .obj{font-size:130px}.msx .msx-act .hard.v4 .obj.b{left:22%;bottom:30%;font-size:90px}
.msx .msx-act .hard.v5 .obj{width:120px;height:120px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#94a3b8,#334155 45%,#0f172a 80%);box-shadow:0 8px 12px #0009,inset -8px -10px 0 #0006}
.msx .msx-act .hard .boom{left:22%;top:30%;font-size:70px;animation:msxActHit .5s ease-out .55s both}
.msx .msx-act .hard.v5 .boom{font-size:96px}
.msx .msx-act .hard .chip{left:20%;top:50%;width:10px;height:10px;border-radius:2px;background:#d6d3d1;box-shadow:0 0 0 1px #57534e;animation:msxActChip .6s ease-out .6s both}
.msx .msx-act .hard.v5 .chip{background:#64748b;box-shadow:0 0 6px #fde047}
.msx .msx-act .rock.v2 i{font-size:170px}
.msx .msx-act .rock.v4 i{font-size:90px;left:calc(28% + var(--i) * 22%);animation-delay:calc(.05s + var(--i) * .12s)}
.msx .msx-act .rock.v5 i{font-size:150px;filter:drop-shadow(0 0 14px #f97316) drop-shadow(0 0 30px #fde047)}
.msx .msx-act .fall .water{position:absolute;left:30%;right:30%;top:0;bottom:30%;background:repeating-linear-gradient(90deg,#bae6fdcc 0 6px,#38bdf8aa 6px 14px,#e0f2fecc 14px 18px);opacity:.85;animation:msxActWater .25s linear infinite;-webkit-mask:linear-gradient(180deg,#000 70%,transparent);mask:linear-gradient(180deg,#000 70%,transparent)}
.msx .msx-act .fall .drop{position:absolute;font-style:normal;font-size:24px;left:calc(26% + var(--i) * 9%);top:52%;animation:msxActPuff2 .6s ease-out infinite;animation-delay:calc(var(--i) * .1s)}
.msx .msx-act .tgt.v2 .t{transform:scale(.7);right:3%;top:24%}
.msx .msx-act .tgt.v3 .t{animation:msxActMove .7s ease-in-out infinite alternate}
.msx .msx-act .tgt .t{position:absolute;right:6%;top:30%;width:96px;height:96px;border-radius:50%;background:radial-gradient(circle,#dc2626 0 12%,#fff 12% 26%,#dc2626 26% 40%,#fff 40% 55%,#dc2626 55% 70%,#fff 70%);border:3px solid #7f1d1d;box-shadow:0 6px 0 #0006}
.msx .msx-act .tgt.v4 .t{width:64px;height:64px}
.msx .msx-act .tgt.v5 .t{background:radial-gradient(circle,#f59e0b 0 12%,#fff7c2 12% 26%,#f59e0b 26% 40%,#fff7c2 40% 55%,#f59e0b 55% 70%,#fff7c2 70%);border-color:#92400e;box-shadow:0 0 18px #fde047}
.msx .msx-act .tgt.v4 .shot{animation-delay:calc(.3s + var(--i) * .12s)}
.msx .msx-act .tgt.v5 .shot{font-size:44px;filter:drop-shadow(0 0 10px #fde047)}
.msx .msx-act .leaves.v3 i,.msx .msx-act .leaves.v4 i{font-size:26px}
.msx .msx-act .leaves.v5 i{filter:drop-shadow(0 0 8px #fde047)}
.msx .msx-act .think .board{position:absolute;left:4%;bottom:16%;width:38%;height:44%;border-radius:12px;background:#1e1b4bcc;border:2px solid #a5b4fc;box-shadow:0 0 16px #818cf855;animation:msxActBlock .3s ease-out .1s both}
.msx .msx-act .think .board i{position:absolute;font-style:normal;font-size:34px;animation:msxActBlock .28s cubic-bezier(.3,1.5,.6,1) both;animation-delay:calc(.3s + var(--i) * .16s)}
.msx .msx-act .think .maze{position:absolute;inset:12%;border:3px solid #fde68a;background:repeating-linear-gradient(90deg,transparent 0 14px,#fde68a 14px 17px),repeating-linear-gradient(0deg,transparent 0 22px,#fde68a 22px 25px);-webkit-mask:linear-gradient(90deg,#000 0 40%,transparent 40% 48%,#000 48%);mask:linear-gradient(90deg,#000 0 40%,transparent 40% 48%,#000 48%);animation:msxActOn .05s linear .3s both}
.msx .msx-act .think .star{color:#fde047;font-size:22px!important;text-shadow:0 0 8px #fde047}
.msx .msx-act .think .scroll{left:14%!important;top:14%!important;font-size:80px!important;filter:drop-shadow(0 0 14px #fde047)}
.msx .msx-act .think .idea{left:56%;top:12%;font-size:46px;animation:msxActHit .6s ease-out 1.1s both}
.msx .msx-act .run .land{position:absolute;left:-10%;right:-10%;bottom:0;height:22%;border-radius:50% 50% 0 0;background:#4d7c0f;opacity:.0}
.msx .msx-act .run.v2 .land{opacity:.8;height:34%;background:radial-gradient(ellipse 70% 100% at 30% 100%,#65a30d 60%,transparent 61%)}
.msx .msx-act .run.v3 .land{opacity:.8;height:30%;border-radius:0;background:linear-gradient(160deg,transparent 40%,#78716c 40%)}
.msx .msx-act .run.v4 .land{opacity:.9;height:30%;border-radius:0;background:linear-gradient(160deg,transparent 40%,#f1f5f9 40%)}
.msx .msx-act .run.v5 .land{opacity:.9;height:32%;border-radius:0;background:linear-gradient(160deg,transparent 40%,#7f1d1d 40%,#b91c1c)}
.msx .msx-act.t-life.lv4{background:radial-gradient(circle at 50% 55%,rgba(255,255,255,.12),rgba(30,58,138,.6))}
.msx .msx-act.t-life.lv5{background:radial-gradient(circle at 50% 55%,rgba(255,200,120,.1),rgba(127,29,29,.7))}
.msx .msx-act .run .fx{position:absolute;font-style:normal;font-size:20px;left:calc(var(--i) * 13%);top:-8%;animation:msxActLeaf 1.2s linear both;animation-delay:calc(var(--i) * .1s)}
.msx .msx-act .run.v5 .fx{top:auto;bottom:-6%;animation-name:msxActRise}
@keyframes msxActFlash{0%{opacity:0}30%{opacity:.85}100%{opacity:0}}
@keyframes msxActCrack{0%{transform:none}30%{transform:translateX(-4px) rotate(-3deg)}100%{opacity:0;transform:scale(1.15) rotate(8deg);filter:brightness(1.6)}}
@keyframes msxActChip{from{opacity:1;transform:none}to{opacity:0;transform:rotate(var(--a)) translateY(-80px)}}
@keyframes msxActWater{to{background-position:0 18px}}
@keyframes msxActPuff2{0%{opacity:0;transform:none}30%{opacity:1}100%{opacity:0;transform:translate(calc((var(--i) - 2.5) * 14px),40px)}}
@keyframes msxActMove{from{transform:translateY(-30px)}to{transform:translateY(40px)}}
@keyframes msxActRise{from{transform:translate(0,0)}to{transform:translate(-20px,-640px)}}
.msx .msx-act{position:absolute;inset:0;z-index:8;overflow:hidden;cursor:pointer;background:radial-gradient(circle at 50% 55%,rgba(255,255,255,.05),rgba(10,8,30,.72))}
.msx .msx-act .lines{position:absolute;inset:-20%;background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(255,255,255,.5) 0 1.2deg,transparent 1.2deg 9deg);-webkit-mask:radial-gradient(circle at 50% 55%,transparent 26%,#000 48%);mask:radial-gradient(circle at 50% 55%,transparent 26%,#000 48%);animation:msxActLines .35s linear infinite}
.msx .msx-act .lines.h{inset:0;background:repeating-linear-gradient(180deg,transparent 0 13px,rgba(255,255,255,.45) 13px 15px,transparent 15px 31px);-webkit-mask:linear-gradient(90deg,#000,transparent 30%,transparent 70%,#000);mask:linear-gradient(90deg,#000,transparent 30%,transparent 70%,#000);animation:msxActRunL .25s linear infinite}
.msx .msx-act .me{position:absolute;inset:0;z-index:2}
.msx .msx-act .me .mon{left:50%;bottom:12%;height:56%}
.msx .msx-act .ban{position:absolute;left:0;right:0;bottom:4%;z-index:6;text-align:center;font-size:28px;font-weight:900;font-style:italic;color:#fff;-webkit-text-stroke:2px #7c2d12;paint-order:stroke fill;text-shadow:0 3px 0 #7c2d12;background:linear-gradient(90deg,transparent,#7c2d12cc 18%,#7c2d12cc 82%,transparent);padding:2px 0 4px;animation:msxActBan .4s cubic-bezier(.2,1.4,.4,1) both}
.msx .msx-act .ban small{display:block;font-size:12px;font-style:normal;-webkit-text-stroke:0;text-shadow:0 1px 0 #000;color:#fde68a}
.msx .msx-act .pr{position:absolute;inset:0;z-index:3;pointer-events:none}
.msx .msx-act .pr em{position:absolute;font-style:normal}
.msx .msx-act.t-pow .me{animation:msxActLunge .7s cubic-bezier(.3,1.4,.5,1) .3s both}
.msx .msx-act.t-pow .me .mon{left:70%}
.msx .msx-act .logs{left:3%;right:auto;width:33%;top:auto;bottom:16%;height:50%;display:flex;gap:4px;align-items:flex-end}
.msx .msx-act .logs i{position:relative;flex:1;height:100%;border-radius:6px;background:repeating-linear-gradient(90deg,#b45309 0 3px,#d97706 3px 9px,#c2410c 9px 11px);border:2px solid #78350f;box-shadow:inset 0 0 0 2px #f59e0b55;animation:msxActLog .6s ease-in .75s both;--dx:calc((var(--i) - 1) * 40px)}
.msx .msx-act .logs i b{position:absolute;left:10%;right:10%;top:20%;bottom:20%;opacity:0;background:linear-gradient(115deg,transparent 46%,#1c0a00 47% 50%,transparent 51%),linear-gradient(65deg,transparent 46%,#1c0a00 47% 50%,transparent 51%);animation:msxActOn .05s linear .55s both}
.msx .msx-act .logs .boom{left:70%;top:24%;font-size:56px;animation:msxActHit .5s ease-out .52s both}
.msx .msx-act.t-tough .me{animation:msxActSquash .5s ease-out .55s both}
.msx .msx-act .rock i{position:absolute;left:50%;top:6%;font-style:normal;font-size:130px;line-height:1;transform:translateX(-50%);animation:msxActDrop .55s cubic-bezier(.5,0,1,.6) .1s both;filter:drop-shadow(0 8px 6px #0008)}
.msx .msx-act .rock .ring{left:50%;top:22%;width:60%;height:14%;margin-left:-30%;border:4px solid #fde68a;border-radius:50%;opacity:0;animation:msxActRing .5s ease-out .62s both}
.msx .msx-act.t-tough .lines{animation:msxActLines .35s linear infinite,msxActShake .3s linear .62s 1}
.msx .msx-act.t-hit .me .mon{left:32%}
.msx .msx-act .tgt .shot{left:36%;top:46%;font-size:34px;animation:msxActShot .4s cubic-bezier(.4,0,.8,.6) .35s both}
.msx .msx-act .tgt .boom{right:9%;top:32%;font-size:48px;animation:msxActHit .5s ease-out .74s both}
.msx .msx-act.t-eva .me{animation:msxActDodge .9s ease-in-out .2s both}
.msx .msx-act .leaves i{position:absolute;font-style:normal;font-size:30px;top:-12%;left:calc(4% + var(--i) * 12%);animation:msxActLeaf 1.1s linear both;animation-delay:calc(var(--i) * .09s)}
.msx .msx-act.t-wise .me .mon{left:64%}
.msx .msx-act .blocks i{position:absolute;left:12%;width:52px;height:40px;border-radius:6px;border:2px solid #0006;bottom:calc(14% + var(--i) * 40px);background:hsl(calc(var(--i) * 62 + 10),85%,60%);box-shadow:inset 0 -6px 0 #0002;animation:msxActBlock .28s cubic-bezier(.3,1.5,.6,1) both;animation-delay:calc(.15s + var(--i) * .18s)}
.msx .msx-act .blocks .idea{left:56%;top:12%;font-size:46px;animation:msxActHit .6s ease-out 1.1s both}
.msx .msx-act.t-life .me{animation:msxActBob .22s ease-in-out infinite alternate}
.msx .msx-act .run i{position:absolute;font-style:normal;font-size:34px;left:56%;bottom:12%;animation:msxActPuff .5s linear infinite;animation-delay:calc(var(--i) * .17s)}
@keyframes msxActLines{to{transform:rotate(9deg)}}
@keyframes msxActRunL{to{background-position:0 31px}}
@keyframes msxActOn{to{opacity:1}}
@keyframes msxActHit{0%{opacity:0;transform:scale(.3)}35%{opacity:1;transform:scale(1.35)}100%{opacity:0;transform:scale(1.1)}}
@keyframes msxActLunge{0%{transform:none}35%{transform:translateX(-22%)}60%{transform:translateX(-18%)}100%{transform:translateX(-6%)}}
@keyframes msxActLog{to{opacity:0;transform:translate(var(--dx),40px) rotate(calc((var(--i) - 1) * 35deg))}}
@keyframes msxActDrop{from{transform:translate(-50%,-140%)}to{transform:translate(-50%,0)}}
@keyframes msxActSquash{0%{transform:none}30%{transform:translateY(4%) scaleY(.92)}100%{transform:none}}
@keyframes msxActRing{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.6)}}
@keyframes msxActShake{25%{transform:translate(-6px,3px)}50%{transform:translate(6px,-3px)}75%{transform:translate(-3px,2px)}}
@keyframes msxActShot{from{transform:none;opacity:1}to{transform:translate(170px,-24px) rotate(360deg);opacity:.9}}
@keyframes msxActTgt{0%{transform:none}40%{transform:scale(1.15)}100%{transform:none}}
@keyframes msxActDodge{0%,100%{transform:none}25%{transform:translateX(-18%)}55%{transform:translateX(16%)}80%{transform:translateX(-8%)}}
@keyframes msxActLeaf{from{transform:translate(0,0) rotate(0)}to{transform:translate(70px,620px) rotate(320deg)}}
@keyframes msxActBlock{from{opacity:0;transform:translateY(-60px)}to{opacity:1;transform:none}}
@keyframes msxActBob{from{transform:translateY(0)}to{transform:translateY(-3%)}}
@keyframes msxActPuff{0%{opacity:0;transform:translateX(0) scale(.6)}20%{opacity:1}100%{opacity:0;transform:translateX(-170px) scale(1.3)}}
@keyframes msxActBan{from{opacity:0;transform:translateY(-14px) scale(.8)}to{opacity:1;transform:none}}
.msx .msx-qst{position:absolute;inset:0;z-index:9;overflow:hidden;cursor:pointer;background:#0f0d24}
.msx .msx-qst .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:msxQbg .5s ease-out both}
.msx .msx-qst .tint{position:absolute;inset:0;mix-blend-mode:multiply}
.msx .msx-qst.qs0 .tint{mix-blend-mode:normal}
.msx .msx-qst .say{position:absolute;left:12px;right:12px;bottom:18%;display:flex;gap:8px;align-items:flex-end;animation:msxActBan .4s ease-out both}
.msx .msx-qst .say .fc{width:64px;height:64px;border-radius:50%;border:3px solid #fff;object-fit:cover;background:#fff}
.msx .msx-qst .say .bub{flex:1;background:#fffdf5;color:#1e1b4b;border:2px solid #fb923c;border-radius:14px;padding:8px 12px;font-size:13px;font-weight:800;line-height:1.5;text-align:left}
.msx .msx-qst .say .bub b{display:block;color:#c2410c;font-size:12px}
.msx .msx-qst .ban{position:absolute;left:0;right:0;top:10%;text-align:center;font-size:20px;font-weight:900;color:#fff;-webkit-text-stroke:2px #1e1b4b;paint-order:stroke fill;text-shadow:0 3px 0 #1e1b4b;background:linear-gradient(90deg,transparent,#0f0d24cc 15%,#0f0d24cc 85%,transparent);padding:6px 0;animation:msxQban .45s cubic-bezier(.2,1.2,.3,1) both}
.msx .msx-qst .ban small{display:block;font-size:30px;font-style:italic;letter-spacing:.12em;color:#fde047;-webkit-text-stroke:2px #92400e}
.msx .msx-qst .me{position:absolute;inset:0}
.msx .msx-qst .me .mon{left:50%;bottom:18%;height:40%}
.msx .msx-qst .faces{position:absolute;left:0;right:0;bottom:6%;display:flex;justify-content:center;align-items:center;gap:6px}
.msx .msx-qst .faces img{width:40px;height:40px;border-radius:50%;background:#fff;border:2px solid #fde047;object-fit:contain;animation:msxActBan .4s ease-out both}
.msx .msx-qst .faces small{font-size:11px;font-weight:900;color:#fff;text-shadow:0 1px 2px #000}
.msx .msx-qst .say .bub .plan{display:block;margin-top:4px;font-size:11px;color:#9a3412}
.msx .msx-qst .ban.q2{top:3%;font-size:16px;padding:3px 0 5px}.msx .msx-qst .ban.q2 small{font-size:22px}.msx .msx-qst .ban.q2 em{display:block;font-style:normal;font-size:11px;-webkit-text-stroke:0;text-shadow:0 1px 2px #000;color:#fde68a;margin-top:2px}
.msx .msx-qst:not(.qs0) .me .mon{bottom:47%;height:27%}
.msx .msx-qst .qg{position:absolute;left:8px;right:8px;bottom:22px;display:grid;gap:5px;z-index:4}
.msx .msx-qst .qg-none{background:#0f172add;border-radius:10px;padding:8px;color:#e2e8f0;font-size:12px;font-weight:800;text-align:center}
.msx .msx-qst .qg-row{display:grid;grid-template-columns:76px minmax(0,1fr) 74px;grid-template-areas:"k bar v" "p p p";align-items:center;column-gap:6px;row-gap:3px;background:#0f172ad9;border:1px solid #475569;border-radius:12px;padding:5px 8px;animation:msxActBan .3s ease-out both}
.msx .msx-qst .qg-k{grid-area:k;font-size:12px;font-weight:900;color:#fff;white-space:nowrap}
.msx .msx-qst .qg-bar{grid-area:bar;position:relative;height:12px;border-radius:99px;background:#1e293b;border:1px solid #64748b;overflow:hidden}
.msx .msx-qst .qg-base{position:absolute;left:0;top:0;bottom:0;width:52%;background:linear-gradient(90deg,#64748b,#94a3b8)}
.msx .msx-qst .qg-seg{position:absolute;top:0;bottom:0;transform-origin:0 50%;transform:scaleX(0);animation:msxQgGrow .3s ease-out var(--d) both;box-shadow:inset -1px 0 0 #0006}
.msx .msx-qst .qg-v{grid-area:v;text-align:right;white-space:nowrap;font-weight:900;color:#fff}.msx .msx-qst .qg-v small{font-size:10.5px;color:#cbd5e1}.msx .msx-qst .qg-v b{display:inline-block;font-size:15px;color:#fde047;animation:msxQgPop .35s cubic-bezier(.3,1.6,.6,1) var(--d) both}
.msx .msx-qst .qg-parts{grid-area:p;display:flex;flex-wrap:wrap;gap:4px}
.msx .msx-qst .qg-p{position:relative;display:inline-flex;align-items:center;gap:3px;padding:1px 6px 1px 2px;border-radius:99px;background:#1e293b;border:1.5px solid var(--c);animation:msxQgIn .3s ease-out var(--d) both}
.msx .msx-qst .qg-p img{width:22px;height:22px;border-radius:50%;background:#fff;object-fit:contain}.msx .msx-qst .qg-p em{font-style:normal;font-size:15px;width:22px;text-align:center}
.msx .msx-qst .qg-p b{font-size:12.5px;font-weight:900;color:var(--c)}.msx .msx-qst .qg-p small{font-size:9.5px;font-weight:800;color:#cbd5e1}
.msx .msx-qst .qg-p .fly{position:absolute;left:auto;right:-6px;top:-18px;font-style:normal;font-size:16px;font-weight:900;color:var(--c);text-shadow:0 1px 0 #000,0 0 6px #000;pointer-events:none;opacity:0;animation:msxQgFly .7s ease-out var(--d) both}
.msx .msx-qst .qg-cap{position:absolute;left:8px;right:8px;bottom:8px;text-align:center;font-size:11.5px;font-weight:800;color:#f8fafc;text-shadow:0 1px 2px #000;z-index:4;background:#0b0920a6;border-radius:8px;padding:3px 6px}
.msx .msx-qst .qlot{position:absolute;left:8px;right:8px;bottom:24px;display:grid;gap:6px;z-index:4}
.msx .msx-qst .ql{display:grid;grid-template-columns:40px minmax(0,1fr) auto;grid-template-areas:"ti nm rs" "lb lb lb";column-gap:8px;row-gap:5px;align-items:center;background:#0f172ae6;border:2px solid #64748b;border-radius:12px;padding:6px 9px;animation:msxActBan .3s ease-out var(--d) both}
.msx .msx-qst .ql .ti{grid-area:ti;width:40px;height:40px;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#1e293b}.msx .msx-qst .ql .ti svg,.msx .msx-qst .ql .ti img{width:100%;height:100%}
.msx .msx-qst .ql .nm{grid-area:nm;display:grid;min-width:0}.msx .msx-qst .ql .nm b{font-size:14px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.msx .msx-qst .ql .nm small{font-size:11px;font-weight:800;color:#86efac}
.msx .msx-qst .ql .lb{grid-area:lb;position:relative;height:14px;border-radius:99px;background:#7f1d1d;border:1px solid #94a3b8;overflow:hidden}
.msx .msx-qst .ql .lb .zone{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#16a34a,#4ade80)}
.msx .msx-qst .ql .lb .ndl{position:absolute;top:-2px;bottom:-2px;width:4px;margin-left:-2px;background:#fff;box-shadow:0 0 6px #fff;left:var(--stop);animation:msxQlSweep 1.2s cubic-bezier(.2,.7,.3,1) var(--d) both}
.msx .msx-qst .ql .rs{grid-area:rs;font-size:14px;font-weight:900;white-space:nowrap;opacity:0;animation:msxQgPop .4s cubic-bezier(.3,1.6,.6,1) calc(var(--d) + 1.3s) both}
.msx .msx-qst .ql.hit .rs{color:#fde047;font-size:18px;text-shadow:0 0 8px #f59e0b}.msx .msx-qst .ql.miss .rs{color:#cbd5e1}
.msx .msx-qst .ql.hit{animation:msxActBan .3s ease-out var(--d) both,msxQlWin .5s ease-out calc(var(--d) + 1.3s) both}
@media (max-height:700px){.msx .msx-qst .ban.q2{font-size:14px;padding:2px 0 3px}.msx .msx-qst .ban.q2 small{font-size:17px}.msx .msx-qst .ban.q2 em{font-size:10px;margin-top:0}
  .msx .msx-qst .qg{gap:3px;bottom:18px}.msx .msx-qst .qg-row{padding:3px 7px;row-gap:2px}.msx .msx-qst .qg-p img{width:18px;height:18px}.msx .msx-qst .qg-p b{font-size:11.5px}.msx .msx-qst .qg-p small{display:none}
  .msx .msx-qst .qg-cap{bottom:6px;font-size:10.5px}.msx .msx-qst .qlot{bottom:18px;gap:4px}.msx .msx-qst .ql{padding:4px 8px;row-gap:3px}.msx .msx-qst .skip{display:none}}
@keyframes msxQgGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes msxQgPop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:none}}
@keyframes msxQgIn{from{opacity:0;transform:translateY(8px) scale(.8)}to{opacity:1;transform:none}}
@keyframes msxQgFly{0%{opacity:0;transform:translateY(6px)}25%{opacity:1}100%{opacity:0;transform:translateY(-30px)}}
@keyframes msxQlSweep{0%{left:0}35%{left:100%}70%{left:20%}100%{left:var(--stop)}}
@keyframes msxQlWin{from{border-color:#64748b;box-shadow:none}to{border-color:#facc15;box-shadow:0 0 16px #facc15aa}}
.msx .msx-qst .skip{display:none} /* 修行は下の「結果へ」ボタン1つで進む(題の帯に重なって読めず、同じ働きが2つあった。育-186) */
@keyframes msxQbg{from{opacity:0;transform:scale(1.08)}to{opacity:1;transform:none}}
@keyframes msxQban{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:none}}
/* ---- その動きをしているトレーニング(mv-on)・修行の技の動き(2026-11-14) ---- */
.msx .msx-act.mv-on .me{animation:none}
.msx .msx-act .mv{position:absolute;inset:0}
.msx .v-scene:has(.msx-act) .msx-peakfx,.msx .v-scene:has(.msx-qst) .msx-peakfx{display:none}
.msx .msx-act.t-life .mv{transform-origin:50% 88%;animation:msxMvRun .26s ease-in-out infinite alternate}
.msx .msx-act.t-life .mv .sweat{position:absolute;left:58%;bottom:60%;font-style:normal;font-size:26px;animation:msxMvSweat .5s ease-out .9s both}
.msx .msx-act .road{position:absolute;left:-30%;right:-30%;bottom:-6%;height:26%;z-index:1;transform:rotate(-7deg);background:repeating-linear-gradient(90deg,#65a30d 0 36px,#4d7c0f 36px 42px);box-shadow:0 -4px 0 #a3e635aa;animation:msxMvRoad .3s linear infinite}
.msx .msx-act.lv3 .road{background:repeating-linear-gradient(90deg,#78716c 0 36px,#57534e 36px 42px);box-shadow:0 -4px 0 #d6d3d1aa}
.msx .msx-act.lv4 .road{background:repeating-linear-gradient(90deg,#f1f5f9 0 36px,#cbd5e1 36px 42px);box-shadow:0 -4px 0 #fff}
.msx .msx-act.lv5 .road{background:repeating-linear-gradient(90deg,#b91c1c 0 36px,#7f1d1d 36px 42px);box-shadow:0 -4px 0 #f97316,0 -10px 18px #f9731688}
.msx .msx-act.t-life.mv-on .run .land{display:none}
.msx .msx-act.t-pow .mv{transform-origin:70% 88%;animation:msxMvChop 1.3s cubic-bezier(.35,.1,.3,1) .1s both}
.msx .msx-act.t-pow.mv-on{animation:msxActShake .3s linear .78s 1}
.msx .msx-act.t-pow.mv-on .logs .boom,.msx .msx-act.t-pow.mv-on .hard .boom{animation-delay:.74s}
.msx .msx-act.t-pow.mv-on .logs i{animation-delay:.84s}
.msx .msx-act.t-pow.mv-on .logs i b{animation-delay:.74s}
.msx .msx-act.t-pow.mv-on .hard .obj{animation-delay:.84s}
.msx .msx-act.t-pow.mv-on .hard .chip{animation-delay:.8s}
.msx .msx-act.t-eva .mv{transform-origin:50% 88%;animation:msxMvDodge 1.7s ease-in-out .1s both}
.msx .msx-act.t-eva .gh{opacity:.32;filter:saturate(.3) brightness(1.4)}
.msx .msx-act.t-eva .gh.g1 .mv{animation-delay:.16s}
.msx .msx-act.t-eva .gh.g2 .mv{animation-delay:.22s;opacity:.6}
.msx .msx-act.t-hit .mv{transform-origin:32% 88%;animation:msxMvThrow 1.4s ease-out .02s both}
.msx .msx-act.t-tough .mv{transform-origin:50% 88%;animation:msxMvBrace 1.5s ease-out 0s both}
.msx .msx-act.t-wise .mv{transform-origin:64% 88%;animation:msxMvThink 1.6s ease-in-out 0s both}
.msx .msx-act.t-tough.mv-on .lines{animation:msxActLines .35s linear infinite,msxActShake .3s linear .62s 1}
@keyframes msxMvThrow{0%{transform:none}15%{transform:translate(-4%,1%) rotate(10deg) scale(.96,1.04)}25%{transform:translate(8%,0) rotate(-12deg) scale(1.06,.94)}40%{transform:translate(6%,0) rotate(-6deg)}55%{transform:translate(4%,-9%) rotate(0)}66%{transform:translate(4%,0) scale(1.04,.95)}100%{transform:translate(2%,0)}}
@keyframes msxMvBrace{0%{transform:none}25%{transform:scale(1.06,.92)}41%{transform:translateY(4%) scale(1.16,.78)}48%{transform:translate(-2%,4%) scale(1.14,.8)}55%{transform:translate(2%,4%) scale(1.14,.8)}62%{transform:translateY(3%) scale(1.12,.84)}78%{transform:translateY(-5%) scale(.95,1.07)}100%{transform:none}}
@keyframes msxMvThink{0%{transform:none}12%{transform:rotate(-6deg)}24%{transform:rotate(5deg)}36%{transform:rotate(-6deg)}48%{transform:rotate(5deg)}60%{transform:translateX(-3%)}68%{transform:translate(-3%,2%) scale(1.05,.92)}76%{transform:translate(-3%,-16%) scale(.96,1.05)}86%{transform:translate(-3%,0) scale(1.04,.95)}100%{transform:translateX(-2%)}}
@keyframes msxMvRun{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-7%) rotate(-11deg) scaleX(.97)}}
@keyframes msxMvRoad{to{background-position:-42px 0}}
@keyframes msxMvSweat{0%{opacity:0;transform:none}30%{opacity:1}100%{opacity:0;transform:translate(26px,-30px)}}
@keyframes msxMvChop{0%{transform:none}22%{transform:translateY(3%) scale(1.05,.88)}42%{transform:translate(-26%,-36%) rotate(-18deg)}50%{transform:translate(-36%,-6%) rotate(10deg)}55%{transform:translate(-36%,0) rotate(8deg) scale(1.1,.86)}75%{transform:translate(-33%,0) rotate(0) scale(1)}86%{transform:translate(-33%,-6%)}100%{transform:translate(-30%,0)}}
@keyframes msxMvDodge{0%{transform:none}12%{transform:translateX(-22%) rotate(-10deg)}24%{transform:translate(-22%,-20%) rotate(-4deg)}36%{transform:translateX(-4%)}50%{transform:translateX(20%) rotate(9deg) scale(1.06,.82)}64%{transform:translate(12%,-16%) rotate(4deg)}78%{transform:translateX(-14%) rotate(-8deg)}90%{transform:translateX(0) scale(1.04,.92)}100%{transform:none}}
.msx .msx-qst .pts{position:absolute;inset:0;pointer-events:none}
.msx .msx-qst .pts i{position:absolute;font-style:normal;font-size:22px;left:calc(var(--i) * 8.5%);bottom:-8%;animation:msxQup 1.3s linear both;animation-delay:calc(var(--i) * .07s)}
.msx .msx-qst.c-ice .pts i{bottom:auto;top:-8%;animation-name:msxQdown}
.msx .msx-qst.c-wind .pts i{left:-10%;bottom:calc(10% + var(--i) * 7%);animation-name:msxQside}
.msx .msx-qst.c-star .pts i{bottom:calc(8% + (var(--i) * 37 % 80) * 1%);animation-name:msxQtw}
.msx .msx-qst .me .aura{position:absolute;left:50%;bottom:16%;width:60%;height:46%;margin-left:-30%;border-radius:50%;background:radial-gradient(circle,#fde04799,#f9731655 45%,transparent 70%);opacity:0;animation:msxQaura 1.2s ease-out both}
.msx .msx-qst.c-ice .me .aura{background:radial-gradient(circle,#e0f2fecc,#38bdf866 45%,transparent 70%)}
.msx .msx-qst.c-wind .me .aura{background:radial-gradient(circle,#dcfce7cc,#4ade8066 45%,transparent 70%)}
.msx .msx-qst.c-star .me .aura{background:radial-gradient(circle,#f5f3ffcc,#a78bfa77 45%,transparent 70%)}
.msx .msx-qst .me.q-strike{transform-origin:50% 82%;animation:msxQstrike 1.2s cubic-bezier(.4,.1,.3,1) .15s both}
.msx .msx-qst .me.q-slam{transform-origin:50% 82%;animation:msxQslam 1.2s cubic-bezier(.4,.1,.3,1) .15s both}
.msx .msx-qst .me.q-spin{transform-origin:50% 82%;animation:msxQspin 1.1s ease-in-out .15s both}
.msx .msx-qst .me.q-float{transform-origin:50% 82%;animation:msxQfloat 1.2s ease-in-out .1s both}
.msx .msx-qst .me.q-float .aura{animation-duration:1.4s;width:80%;margin-left:-40%}
.msx .msx-qst .slash.sp{animation-delay:.6s}
.msx .msx-qst.c-wind .slash{background:linear-gradient(90deg,transparent,#fff 30%,#86efac 60%,transparent);box-shadow:0 0 16px #4ade80}
.msx .msx-qst.c-star .slash.s2{border-color:#e9d5ff;box-shadow:0 0 20px #a78bfa,inset 0 0 14px #f5f3ff}
@keyframes msxQspin{0%{transform:none}20%{transform:translateY(3%) scale(1.04,.9)}40%{transform:translateY(-26%) scaleX(-1)}55%{transform:translateY(-30%) scaleX(1)}70%{transform:translateY(-18%) scaleX(-1)}85%{transform:translateY(0) scaleX(1) scale(1.06,.92)}100%{transform:none}}
@keyframes msxQfloat{0%{transform:none}35%{transform:translateY(-10%)}55%{transform:translateY(-12%) scale(1.04)}62%{transform:translateY(-12%) scale(1.1);filter:brightness(1.6)}80%{transform:translateY(-6%);filter:none}100%{transform:none}}
.msx .msx-qst .slash{position:absolute;left:8%;top:38%;width:70%;height:12px;border-radius:50%;background:linear-gradient(90deg,transparent,#fff 30%,#fde047 60%,transparent);box-shadow:0 0 16px #fde047;transform:rotate(-24deg) scaleX(0);transform-origin:100% 50%;opacity:0;animation:msxQslash .35s ease-out .72s both}
.msx .msx-qst .slash.s2{left:15%;top:auto;bottom:16%;width:70%;height:22%;border-radius:50%;background:none;border:5px solid #fde047;box-shadow:0 0 20px #f97316,inset 0 0 14px #fde047;transform:scale(.2);transform-origin:50% 50%;animation:msxQring .45s ease-out .78s both}
.msx .msx-qst.c-ice .slash{background:linear-gradient(90deg,transparent,#fff 30%,#7dd3fc 60%,transparent);box-shadow:0 0 16px #38bdf8}
.msx .msx-qst.c-ice .slash.s2{background:none;border-color:#bae6fd;box-shadow:0 0 20px #38bdf8,inset 0 0 14px #e0f2fe}
.msx .msx-qst .qflash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 60%,#fff,#fff0 65%);opacity:0;animation:msxActFlash .45s ease-out .76s both}
.msx .msx-qst.qs1 .ban,.msx .msx-qst.qs2 .ban,.msx .msx-qst.qsx .ban{z-index:3}
@keyframes msxQup{0%{opacity:0;transform:none}15%{opacity:1}100%{opacity:0;transform:translate(calc((var(--i) - 6) * 4px),-420px) scale(1.3)}}
@keyframes msxQdown{0%{opacity:0;transform:none}15%{opacity:1}100%{opacity:0;transform:translate(-40px,420px) rotate(200deg)}}
@keyframes msxQside{0%{opacity:0;transform:none}15%{opacity:1}100%{opacity:0;transform:translate(520px,-40px) rotate(300deg)}}
@keyframes msxQtw{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1.3)}}
@keyframes msxQaura{0%{opacity:0;transform:scale(.6)}40%{opacity:1;transform:scale(1.1)}55%{opacity:.4}100%{opacity:0;transform:scale(1.4)}}
@keyframes msxQstrike{0%{transform:none}30%{transform:translate(4%,2%) scale(.94,1.04)}36%{transform:translate(-2%,2%) scale(.94,1.04)}42%{transform:translate(3%,2%) scale(.94,1.04)}52%{transform:translate(-30%,0) skewX(10deg)}62%{transform:translate(-34%,0)}82%{transform:translate(-12%,0)}100%{transform:none}}
@keyframes msxQslam{0%{transform:none}25%{transform:translateY(3%) scale(1.06,.88)}45%{transform:translateY(-30%) rotate(-12deg)}58%{transform:translateY(-34%) rotate(10deg)}66%{transform:translateY(0) scale(1.1,.86)}80%{transform:translateY(-4%)}100%{transform:none}}
@keyframes msxQslash{0%{opacity:0;transform:rotate(-24deg) scaleX(0)}40%{opacity:1;transform:rotate(-24deg) scaleX(1)}100%{opacity:0;transform:rotate(-24deg) scaleX(1.1)}}
@keyframes msxQring{0%{opacity:1;transform:scale(.2)}100%{opacity:0;transform:scale(1.5)}}
@media (prefers-reduced-motion: reduce){.msx .msx-act,.msx .msx-qst{display:none}}
`;
let msxActCssDone = false;
const msxActEnsureCss = () => {
  if (msxActCssDone || typeof document === 'undefined') return;
  msxActCssDone = true;
  const el = document.createElement('style');
  el.setAttribute('data-msx-act-css', '1');
  el.textContent = MSX_ACT_CSS;
  document.head.appendChild(el);
};
