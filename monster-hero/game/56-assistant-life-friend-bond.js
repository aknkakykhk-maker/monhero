const ALB_KEY = 'mh_assistant_life_friend_bond_v1';
const ALB_FAV_KEY = 'mh_assistant_life_friend_fav_v1';
const ALB_TABLE_LIKES = 'assistant_life_friend_likes';
const ALB_MAX = Object.freeze({
  houses: 3,
  likes: 3,
  friends: 100
});
const ALB_STEPS = Object.freeze([1, 3, 6, 10, 15, 21, 28, 36, 45, 55]);
const ALB_TITLES = Object.freeze(['ごあいさつ', '顔みしり', 'ごきんじょさん', 'お茶のみ友だち', '行きつけ', '通い合う仲', 'いつもの人', '気心の知れた仲', '家族ぐるみ', '心の友', '末長いご縁']);
const ALB_TASKS = Object.freeze([['talk', '💬', '話す'], ['find', '👀', '部屋を見る'], ['note', '✉️', '置き手紙']]);
const ALB_SPOT_RE = /^(h|m:[a-z]{2,20}|f:[a-z]{2,20}:[cwf])$/;
const ALB_SLOT_NAME = Object.freeze({
  c: '天井',
  w: '壁',
  f: '床'
});
const ALB_START = {
  at: Date.parse('2026-11-11T21:09:00+09:00')
};
const albEnabled = () => alfEnabled() && RELEASE_FLAGS.assistantLifeFriendBond === true;
const albLv = st => ALB_STEPS.filter(n => st >= n).length;
const albTitle = st => ALB_TITLES[albLv(st)] || ALB_TITLES[0];
const albNext = st => {
  const lv = albLv(st);
  return lv >= ALB_STEPS.length ? null : {
    need: ALB_STEPS[lv] - st,
    from: lv ? ALB_STEPS[lv - 1] : 0,
    to: ALB_STEPS[lv]
  };
};
const albNormalizeSnap = v => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const fu = {};
  const ms = {};
  for (const id of ALF_IDS) {
    const a = v.fu && typeof v.fu === 'object' ? v.fu[id] : null;
    if (typeof a === 'string') fu[id] = a.slice(0, 200);
    const b = v.ms && typeof v.ms === 'object' ? v.ms[id] : null;
    if (Array.isArray(b)) ms[id] = b.filter(x => typeof x === 'string').map(x => x.slice(0, 60)).slice(0, 8);
  }
  return {
    fu,
    ms,
    ac: Number.isFinite(v.ac) ? v.ac : 0
  };
};
const albDefaultOne = () => ({
  st: 0,
  t: {
    talk: false,
    find: false,
    note: false
  },
  done: false,
  liked: [],
  in: [],
  snap: null
});
const normalizeAssistantLifeFriendBond = v => {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const src = o.f && typeof o.f === 'object' && !Array.isArray(o.f) ? o.f : {};
  const f = {};
  for (const id of Object.keys(src).slice(0, ALB_MAX.friends)) {
    const x = src[id];
    if (!alfSafeOther(id) || !x || typeof x !== 'object') continue;
    const t = x.t && typeof x.t === 'object' ? x.t : {};
    f[id] = {
      st: alfInt(x.st, 0, 9999),
      t: {
        talk: t.talk === true,
        find: t.find === true,
        note: t.note === true
      },
      done: x.done === true,
      liked: (Array.isArray(x.liked) ? x.liked : []).filter(s => typeof s === 'string' && ALB_SPOT_RE.test(s)).slice(0, ALB_MAX.likes),
      in: [...new Set((Array.isArray(x.in) ? x.in : []).filter(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort().slice(-12),
      snap: albNormalizeSnap(x.snap)
    };
  }
  return {
    v: 1,
    day: typeof o.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.day) ? o.day : null,
    houses: alfInt(o.houses, 0, 9),
    f
  };
};
const normalizeAssistantLifeFriendFav = v => {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return {
    v: 1,
    on: o.on !== false,
    a: alfValidId(o.a) ? o.a : null,
    m: o.m && typeof o.m === 'object' && alfValidId(o.m.aid) && typeof o.m.mo === 'string' && o.m.mo ? {
      aid: o.m.aid,
      mo: o.m.mo.slice(0, 40)
    } : null,
    s: typeof o.s === 'string' && o.s.trim() ? alfStr(o.s.trim(), 30) : null,
    fn: o.fn !== false
  };
};
const albRoll = (b, day) => b.day === day ? b : {
  ...b,
  day,
  houses: 0,
  f: Object.fromEntries(Object.entries(b.f).map(([k, x]) => [k, {
    ...x,
    t: {
      talk: false,
      find: false,
      note: false
    },
    done: false,
    liked: []
  }]))
};
let _albLoading = null;
const albLoad = () => {
  if (ALF_STORE.state.bond) return Promise.resolve(ALF_STORE.state.bond);
  if (!_albLoading) _albLoading = (async () => {
    const [a, b] = await Promise.all([ALB_KEY, ALB_FAV_KEY].map(k => storeGet(k, null, false).catch(() => null)));
    ALF_STORE.set({
      bond: albRoll(normalizeAssistantLifeFriendBond(a), alfDay()),
      fav: normalizeAssistantLifeFriendFav(b)
    });
    return ALF_STORE.state.bond;
  })();
  return _albLoading;
};
const albSave = bond => {
  ALF_STORE.set({
    bond
  });
  try {
    storeSet(ALB_KEY, bond, false);
  } catch {}
};
const albSaveFav = patch => {
  const fav = normalizeAssistantLifeFriendFav({
    ...(ALF_STORE.state.fav || {}),
    ...patch
  });
  ALF_STORE.set({
    fav
  });
  try {
    storeSet(ALB_FAV_KEY, fav, false);
  } catch {}
};
const albCur = () => {
  const b = ALF_STORE.state.bond;
  if (!b) return null;
  const r = albRoll(b, alfDay());
  if (r !== b) albSave(r);
  return r;
};
const albOne = (b, id) => b && b.f[id] || albDefaultOne();
const albMark = async (fid, task) => {
  if (!albEnabled() || !alfSafeOther(fid) || !ALB_TASKS.some(t => t[0] === task)) return null;
  await albLoad();
  const b = albCur();
  if (!b) return null;
  const x = albOne(b, fid);
  if (x.t[task]) return null;
  const t = {
    ...x.t,
    [task]: true
  };
  let nx = {
    ...x,
    t
  };
  let stamp = false;
  if (!x.done && t.talk && t.find && t.note && b.houses < ALB_MAX.houses) {
    nx = {
      ...nx,
      st: Math.min(9999, x.st + 1),
      done: true
    };
    stamp = true;
  }
  albSave({
    ...b,
    houses: b.houses + (stamp ? 1 : 0),
    f: {
      ...b.f,
      [fid]: nx
    }
  });
  if (stamp) ALF_STORE.set({
    bondFlash: {
      id: fid,
      lvUp: albLv(nx.st) > albLv(x.st) ? albLv(nx.st) : 0,
      at: Date.now()
    }
  });
  return {
    stamp
  };
};
const albIncoming = pairs => {
  if (!albEnabled()) return [];
  const b0 = albCur();
  if (!b0) return [];
  let b = b0;
  const gained = [];
  for (const [fid, day] of pairs) {
    if (!alfSafeOther(fid) || typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    const x = albOne(b, fid);
    if (x.in.includes(day)) continue;
    b = {
      ...b,
      f: {
        ...b.f,
        [fid]: {
          ...x,
          st: Math.min(9999, x.st + 1),
          in: [...new Set([...x.in, day])].sort().slice(-12)
        }
      }
    };
    gained.push(fid);
  }
  if (b !== b0) albSave(b);
  return gained;
};
const albCountIncoming = async (s = ALF_STORE.state) => {
  if (!albEnabled() || !s.selfId) return [];
  await albLoad();
  const names = new Set((s.roster || []).map(f => f.id));
  const muted = new Set(s.settings.muted);
  return albIncoming((s.visits || []).filter(v => v.host === s.selfId && (v.kind === 'go' || v.kind === 'player') && v.at >= ALB_START.at && names.has(v.visitor) && !muted.has(v.visitor)).map(v => [v.visitor, v.day]));
};
const albPutOf = (h, more, id) => more && more.fu && more.fu[id] ? more.fu[id].p : h.r[id] && h.r[id].fu || {};
const albSnapOf = (h, more) => {
  const fu = {};
  const ms = {};
  for (const id of h.ids) {
    const p = albPutOf(h, more, id) || {};
    fu[id] = ['c', 'w', 'f'].map(k => p[k] || '').join(',');
    ms[id] = (more && more.ms && Array.isArray(more.ms[id]) ? more.ms[id] : []).map(t => `${t.mo}|${t.n || ''}`.slice(0, 60));
  }
  return {
    fu,
    ms,
    ac: more && more.ac && more.ac[0] ? more.ac[0].at : 0
  };
};
const albSpots = (h, more, snap) => {
  const out = [];
  const first = !snap;
  for (const id of h.ids) {
    const p = albPutOf(h, more, id) || {};
    const prev = snap ? String(snap.fu[id] || ',,').split(',') : [];
    ['c', 'w', 'f'].forEach((k, i) => {
      const f = p[k] && typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(p[k]) : null;
      if (!f) return;
      const isNew = !!snap && prev[i] !== p[k];
      if (isNew || first) out.push({
        spot: `f:${id}:${k}`,
        room: id,
        icon: f.emoji,
        text: `${assistantLifeName(id)}の部屋に「${f.name}」`,
        isNew,
        w: isNew ? 3 : 1
      });
    });
    const team = more && more.ms && Array.isArray(more.ms[id]) ? more.ms[id] : [];
    const prevM = snap ? new Set(snap.ms[id] || []) : null;
    for (const t of team) {
      const isNew = !!prevM && !prevM.has(`${t.mo}|${t.n || ''}`.slice(0, 60));
      if (!(isNew || first && t.l)) continue;
      const m = typeof assistantMasmonMon === 'function' ? assistantMasmonMon(t.mo) : null;
      out.push({
        spot: `m:${id}`,
        room: id,
        icon: '🐾',
        text: `${assistantLifeName(id)}のマスモン「${t.n || m && m.name || 'マスモン'}」`,
        isNew,
        w: isNew ? 3 : 1
      });
    }
  }
  const a = more && more.ac && more.ac[0];
  if (a && (!snap || a.at > snap.ac)) out.push({
    spot: 'h',
    room: null,
    icon: ALF_ACT_ICON[a.k] || '✨',
    text: a.x,
    isNew: !!snap,
    w: 2
  });
  const seen = new Set();
  return out.sort((x, y) => y.w - x.w).filter(x => seen.has(x.spot) ? false : (seen.add(x.spot), true)).slice(0, 4);
};
const albSaveSnap = (fid, h, more) => {
  if (!albEnabled() || !alfSafeOther(fid) || !h) return;
  const b = albCur();
  if (!b) return;
  albSave({
    ...b,
    f: {
      ...b.f,
      [fid]: {
        ...albOne(b, fid),
        snap: albSnapOf(h, more)
      }
    }
  });
};
let _albLikesMissing = false;
let _albLikesAt = 0;
const albSendLike = async (hostId, spot) => {
  if (!albEnabled() || _albLikesMissing || !alfSafeOther(hostId) || !ALB_SPOT_RE.test(spot)) return {
    ok: false,
    reason: '「すてき」は、いま準備中です'
  };
  await albLoad();
  const b = albCur();
  const x = albOne(b, hostId);
  if (x.liked.includes(spot)) return {
    ok: true,
    reason: ''
  };
  if (x.liked.length >= ALB_MAX.likes) return {
    ok: false,
    reason: `この家への「すてき」は1日${ALB_MAX.likes}つまでです(朝4時に戻ります)`
  };
  const self = await alfSelf();
  if (!self) return {
    ok: false,
    reason: '通信がうまくいきませんでした(時間をおいてもう1度)'
  };
  try {
    await alfRequest(ALB_TABLE_LIKES, {
      method: 'POST',
      prefer: 'return=minimal',
      soft: true,
      body: {
        visitor_id: self,
        host_id: hostId,
        day: alfDay(),
        spot
      }
    });
  } catch (e) {
    if (e && e.missing) {
      _albLikesMissing = true;
      ALF_STORE.set({
        likesOff: true
      });
      return {
        ok: false,
        reason: '「すてき」は、いま準備中です'
      };
    }
    if (!(e && e.status === 409 || /23505|duplicate/.test(String(e && e.body || '')))) return {
      ok: false,
      reason: alfRefusalText(e).replace(/置き手紙を残せませんでした/, '「すてき」を送れませんでした')
    };
  }
  const b2 = albCur();
  const x2 = albOne(b2, hostId);
  albSave({
    ...b2,
    f: {
      ...b2.f,
      [hostId]: {
        ...x2,
        liked: [...new Set([...x2.liked, spot])].slice(0, ALB_MAX.likes)
      }
    }
  });
  return {
    ok: true,
    reason: ''
  };
};
const albFetchLikes = async (force = false) => {
  if (!albEnabled() || _albLikesMissing || _alfUnavailable) return;
  const mode = await alfLoadMode();
  if (mode === 'off') return;
  const self = await alfSelf();
  if (!self) return;
  if (!force && Date.now() - _albLikesAt < alfLimits().readMs) return;
  try {
    const rows = await alfRequest(`${ALB_TABLE_LIKES}?select=id,visitor_id,host_id,day,spot,created_at&host_id=eq.${self}&day=gte.${alfDayShift(alfDay(), -7)}&order=created_at.desc&limit=60`, {
      soft: true
    });
    _albLikesAt = Date.now();
    ALF_STORE.set({
      likesIn: (Array.isArray(rows) ? rows : []).map(r => r && Number.isFinite(r.id) && alfSafeOther(r.visitor_id) && typeof r.spot === 'string' && ALB_SPOT_RE.test(r.spot) ? {
        id: r.id,
        visitor: r.visitor_id,
        day: String(r.day || '').slice(0, 10),
        spot: r.spot,
        at: Date.parse(r.created_at) || 0
      } : null).filter(Boolean)
    });
  } catch (e) {
    if (e && e.missing) {
      _albLikesMissing = true;
      ALF_STORE.set({
        likesOff: true
      });
    }
  }
};
const albSpotText = spot => {
  if (spot === 'h') return 'この家';
  const p = String(spot).split(':');
  if (!alfValidId(p[1])) return 'この家';
  if (p[0] === 'm') return `${assistantLifeName(p[1])}のマスモン`;
  let f = null;
  try {
    const room = typeof assistantLifeRoomOf === 'function' ? assistantLifeRoomOf(p[1]) : null;
    const key = room && room.put ? room.put[{
      c: 'ceil',
      w: 'wall',
      f: 'floor'
    }[p[2]]] : null;
    f = key && typeof assistantLifeFurnOf === 'function' ? assistantLifeFurnOf(key) : null;
  } catch {}
  return `${assistantLifeName(p[1])}の部屋の${f ? `「${f.name}」` : `${ALB_SLOT_NAME[p[2]] || ''}の家具`}`;
};
const albFavShare = ids => {
  const fav = ALF_STORE.state.fav;
  if (!albEnabled() || !fav || !fav.on) return null;
  const own = (ids || []).filter(alfValidId);
  const out = {};
  if (fav.a && own.includes(fav.a)) out.a = fav.a;
  if (fav.m && own.includes(fav.m.aid)) {
    const t = (alfMasmonShare([fav.m.aid])[fav.m.aid] || []).find(x => x.mo === fav.m.mo);
    if (t) out.m = {
      aid: fav.m.aid,
      mo: t.mo,
      n: t.n,
      c: t.c
    };
  }
  if (fav.s) out.s = fav.s;
  if (fav.fn) {
    const keys = new Set();
    for (const id of own) {
      try {
        const room = typeof assistantLifeRoomOf === 'function' ? assistantLifeRoomOf(id) : null;
        if (!room) continue;
        for (const k of Object.values(room.put || {})) if (typeof k === 'string') keys.add(k);
        for (const k of room.kept || []) if (typeof k === 'string') keys.add(k);
      } catch {}
    }
    if (keys.size) out.fn = Math.min(999, keys.size);
  }
  return Object.keys(out).length ? out : null;
};
const albNormalizeFavShare = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  if (alfValidId(raw.a)) out.a = raw.a;
  const m = raw.m;
  if (m && typeof m === 'object' && alfValidId(m.aid) && typeof m.mo === 'string' && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[m.mo]) out.m = {
    aid: m.aid,
    mo: m.mo,
    n: typeof m.n === 'string' ? alfNoteShow(m.n.slice(0, 16)) : '',
    c: (Array.isArray(m.c) ? m.c : []).slice(0, 5).map(x => typeof x === 'string' && ALF_COLOR_RE.test(x) ? x : null)
  };
  if (typeof raw.s === 'string') {
    const s = alfNoteShow(raw.s.replace(/[{}<>]/g, '').slice(0, 30));
    if (s) out.s = s;
  }
  if (Number.isInteger(raw.fn) && raw.fn > 0 && raw.fn <= 999) out.fn = raw.fn;
  return Object.keys(out).length ? out : null;
};
function AlfBondChip({
  id,
  always = false
}) {
  const s = useAssistantLifeFriendState();
  React.useEffect(() => {
    if (albEnabled()) void albLoad();
  }, []);
  if (!albEnabled() || !s.bond) return null;
  const st = albOne(s.bond, id).st;
  if (!st && !always) return null;
  return React.createElement("span", {
    className: "ml-1 inline-block whitespace-nowrap rounded-full border border-pink-300/60 bg-pink-950/60 px-1.5 text-[9.5px] font-black leading-[15px] text-pink-100",
    "data-alb-chip": id
  }, "🏠 おなじみ度 Lv", albLv(st), " ", albTitle(st));
}
function AlfFavShelf({
  fv
}) {
  if (!fv) return null;
  const mon = fv.m && typeof assistantMasmonMon === 'function' ? assistantMasmonMon(fv.m.mo) : null;
  const cell = (k, icon, label, value) => React.createElement("div", {
    key: k,
    className: "min-w-0 flex-1 rounded-xl border border-amber-200/40 bg-slate-800/80 px-1 py-1 text-center",
    "data-alb-fav": k
  }, React.createElement("p", {
    className: "text-[16px] leading-none"
  }, icon), React.createElement("p", {
    className: "mt-0.5 whitespace-nowrap text-[9.5px] font-bold text-slate-300"
  }, label), React.createElement("p", {
    className: "truncate text-[11px] font-black text-amber-100"
  }, value));
  return React.createElement("div", {
    className: "mt-1 flex gap-1",
    "data-alb-shelf": true
  }, fv.a ? cell('a', '💛', '好きな助手', assistantLifeName(fv.a)) : null, fv.m ? cell('m', '🐾', '自慢のマスモン', fv.m.n || mon && mon.name || 'マスモン') : null, fv.s ? cell('s', '🎵', '好きな曲', fv.s) : null, fv.fn ? cell('fn', '🪑', '集めた家具', `${fv.fn}種`) : null);
}
function AlfBondBar({
  friend,
  more,
  onOpen,
  compact = false
}) {
  const s = useAssistantLifeFriendState();
  const keep = React.useRef({
    h: friend.house,
    more
  });
  keep.current = {
    h: friend.house,
    more
  };
  React.useEffect(() => {
    if (!albEnabled()) return undefined;
    void albLoad();
    return () => {
      try {
        albSaveSnap(friend.id, keep.current.h, keep.current.more);
      } catch {}
    };
  }, [friend.id]);
  if (!albEnabled() || !s.bond) return null;
  const x = albOne(s.bond, friend.id);
  const left = ALB_TASKS.filter(t => !x.t[t[0]]).length;
  const fresh = albSpots(friend.house, more, x.snap).filter(p => p.isNew).length;
  const full = !x.done && s.bond.houses >= ALB_MAX.houses;
  return React.createElement("button", {
    type: "button",
    className: `flex w-full items-center gap-1.5 rounded-xl border border-pink-300/50 bg-slate-950/85 px-2 text-left active:scale-[.99] ${compact ? 'mb-0.5 py-0' : 'mb-1.5 py-1'}`,
    "data-alb-bar": true,
    onClick: onOpen
  }, React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: `block truncate font-black text-pink-100 ${compact ? 'text-[10.5px] leading-[16px]' : 'text-[11.5px]'}`,
    "data-alb-bar-title": true
  }, compact ? `🏠 おなじみ度 Lv${albLv(x.st)} ${albTitle(x.st)}${x.done ? ' ・ 今日 ✔' : full ? '' : ` ・ あと${left}つ`}${fresh ? ` ・ ✨${fresh}` : ''}` : `🏠 おなじみ度 Lv${albLv(x.st)}「${albTitle(x.st)}」`), React.createElement("small", {
    className: `truncate text-[10px] font-bold text-slate-200 ${compact ? 'hidden' : 'block'}`,
    "data-alb-bar-sub": true
  }, x.done ? '今日のスタンプ ✔ もらった' : full ? `今日のスタンプは${ALB_MAX.houses}軒ぶん もらった` : `あと${left}つで 今日のスタンプ`, fresh ? ` ・ ✨ 見どころ ${fresh}` : '')), React.createElement("span", {
    className: "flex shrink-0 gap-0.5",
    "data-alb-bar-tasks": true
  }, ALB_TASKS.map(([k, icon]) => React.createElement("i", {
    key: k,
    className: `flex ${compact ? 'h-4 w-4 text-[10px]' : 'h-6 w-6 text-[12px]'} items-center justify-center rounded-full not-italic ${x.t[k] ? 'border border-pink-300 bg-pink-500/40' : 'border border-dashed border-slate-400/70 opacity-60'}`,
    "data-alb-task": k,
    "data-alb-task-done": x.t[k] ? '1' : '0'
  }, icon))), React.createElement("span", {
    className: "shrink-0 text-[12px] font-black text-pink-200"
  }, "›"));
}
function AlfBondSheet({
  friend,
  more,
  land,
  onClose,
  onRoom
}) {
  const s = useAssistantLifeFriendState();
  const [msg, setMsg] = React.useState('');
  if (!albEnabled() || !s.bond) return null;
  const x = albOne(s.bond, friend.id);
  const nx = albNext(x.st);
  const spots = albSpots(friend.house, more, x.snap);
  const likeOk = !s.likesOff && !_albLikesMissing;
  const like = async spot => {
    const r = await albSendLike(friend.id, spot);
    setMsg(r.ok ? `💗 ${friend.name}さんに「すてき」が届きます` : `⚠️ ${r.reason}`);
  };
  const fv = more && more.fv ? more.fv : null;
  return React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 31
    },
    "data-alb-sheet": true
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-black/55",
    onClick: onClose
  }), React.createElement("div", {
    className: "mhl-sheet",
    style: land ? {
      left: 'auto',
      width: '46%',
      top: 0,
      maxHeight: '100%',
      paddingTop: 14,
      borderRadius: '22px 0 0 22px'
    } : {
      maxHeight: 'calc(100% - 96px)'
    }
  }, React.createElement("p", {
    className: "text-[16px] font-black text-pink-100",
    "data-alb-sheet-title": true
  }, "🏠 ", friend.name, "さんとのおなじみ度 Lv", albLv(x.st)), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-200"
  }, "「", albTitle(x.st), "」 ・ スタンプ ", x.st, "個", nx ? ` ・ あと${nx.need}個で「${ALB_TITLES[albLv(x.st) + 1]}」` : ''), React.createElement("div", {
    className: "mt-1 h-2 overflow-hidden rounded-full bg-white/15"
  }, React.createElement("div", {
    className: "h-full rounded-full bg-gradient-to-r from-pink-400 to-amber-300",
    style: {
      width: `${nx ? Math.round((x.st - nx.from) / Math.max(1, nx.to - nx.from) * 100) : 100}%`
    }
  })), React.createElement("p", {
    className: "mt-2.5 text-[12px] font-black text-amber-200"
  }, "今日のスタンプ", x.done ? ' ✔' : ''), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1",
    "data-alb-tasks": true
  }, ALB_TASKS.map(([k, icon, label]) => React.createElement("div", {
    key: k,
    className: `whitespace-nowrap rounded-xl px-0.5 py-1.5 text-center text-[10.5px] font-black ${x.t[k] ? 'border border-pink-300 bg-pink-500/25 text-pink-50' : 'border border-dashed border-slate-500 text-slate-300'}`
  }, icon, " ", label, x.t[k] ? ' ✔' : ''))), React.createElement("p", {
    className: "mt-1 text-[10px] leading-snug text-slate-300"
  }, "この家で3つすると、今日のスタンプが1個たまります(1軒につき1日1個・1日", ALB_MAX.houses, "軒まで)。", friend.name, "さんにも、あなたが来た日に1個たまります。"), React.createElement("p", {
    className: "mt-2.5 text-[12px] font-black text-amber-200"
  }, "✨ ", x.snap ? '今日の見どころ(前に来たときから)' : 'この家の見どころ'), React.createElement("div", {
    "data-alb-spots": true
  }, spots.length ? spots.map(p => React.createElement("div", {
    key: p.spot,
    className: "mt-1 flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2 py-1",
    "data-alb-spot": p.spot
  }, React.createElement("button", {
    type: "button",
    className: "flex min-w-0 flex-1 items-center gap-1.5 text-left",
    disabled: !p.room,
    onClick: () => p.room && onRoom(p.room)
  }, React.createElement("span", {
    className: "text-[15px]"
  }, cardIconNode(p.icon, 15)), React.createElement("span", {
    className: "min-w-0 flex-1 truncate text-[11.5px] font-bold text-slate-100"
  }, p.text), p.isNew ? React.createElement("span", {
    className: "shrink-0 rounded-full bg-amber-300 px-1.5 text-[9.5px] font-black leading-[15px] text-slate-950"
  }, "NEW") : null), likeOk ? React.createElement("button", {
    type: "button",
    className: "shrink-0 rounded-lg border border-pink-300/70 px-1.5 py-0.5 text-[11px] font-black text-pink-100 disabled:opacity-40",
    "data-alb-like": p.spot,
    disabled: x.liked.includes(p.spot) || x.liked.length >= ALB_MAX.likes,
    onClick: () => like(p.spot)
  }, x.liked.includes(p.spot) ? '💗 送った' : '💗 すてき') : null)) : React.createElement("p", {
    className: "mt-1 text-[11px] text-slate-300",
    "data-alb-spots-none": true
  }, "前に来たときから、変わった所はまだありません。部屋を見て回れます。")), likeOk ? React.createElement("p", {
    className: "mt-1 text-[10px] leading-snug text-slate-300"
  }, "「💗 すてき」を押すと、どこを気に入ったかが", friend.name, "さんに届きます(1軒につき1日", ALB_MAX.likes, "つ・今日 ", x.liked.length, "/", ALB_MAX.likes, ")。") : null, msg ? React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-pink-100",
    "data-alb-msg": true
  }, msg) : null, fv ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: "mt-2.5 text-[12px] font-black text-amber-200"
  }, "🏆 ", friend.name, "さんのお気に入りの棚"), React.createElement(AlfFavShelf, {
    fv: fv
  })) : null, React.createElement("button", {
    type: "button",
    "data-mhl-sheet-close": true,
    className: "mhl-btn mt-3 w-full bg-slate-700",
    onClick: onClose
  }, "閉じる")));
}
function AlfBondView({
  friend,
  more,
  land = false
}) {
  const s = useAssistantLifeFriendState();
  React.useEffect(() => {
    if (albEnabled()) void albLoad();
  }, []);
  if (!albEnabled() || !s.bond) return null;
  const x = albOne(s.bond, friend.id);
  const nx = albNext(x.st);
  const fv = more && more.fv ? more.fv : null;
  const bd = more && more.bd ? more.bd : null;
  const ids = (friend.house && friend.house.ids || []).filter(id => ALF_IDS.includes(id));
  const card = 'rounded-2xl border border-white/10 bg-slate-800/90 px-3 py-2.5';
  const sec = 'mt-3 mb-1 text-[12px] font-black text-amber-200';
  const names = typeof ALF_BOND_TIER_NAMES !== 'undefined' ? ALF_BOND_TIER_NAMES : ['初めのころ', 'なかよし', 'ずっと仲良し'];
  return React.createElement("div", {
    className: "px-3 pb-4 pt-2",
    "data-alf-bond-view": true
  }, React.createElement("div", {
    className: card,
    "data-alf-bond-view-friend": true
  }, React.createElement("p", {
    className: "text-[15px] font-black text-pink-100"
  }, "🏠 ", friend.name, "さんとのおなじみ度 Lv", albLv(x.st)), React.createElement("p", {
    className: "text-[11px] font-bold text-slate-200"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "「", albTitle(x.st), "」"), " ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "スタンプ ", x.st, "個"), nx ? React.createElement(React.Fragment, null, " ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "あと", nx.need, "個で「", ALB_TITLES[albLv(x.st) + 1], "」")) : null), React.createElement("div", {
    className: "mt-1.5 h-2 overflow-hidden rounded-full bg-white/15"
  }, React.createElement("div", {
    className: "h-full rounded-full bg-gradient-to-r from-pink-400 to-amber-300",
    style: {
      width: `${nx ? Math.round((x.st - nx.from) / Math.max(1, nx.to - nx.from) * 100) : 100}%`
    }
  })), React.createElement("p", {
    className: "mt-2 text-[12px] font-black text-amber-200"
  }, "今日のスタンプ", x.done ? ' ✔' : ''), React.createElement("div", {
    className: "mt-1 grid grid-cols-3 gap-1",
    "data-alb-view-tasks": true
  }, ALB_TASKS.map(([k, icon, label]) => React.createElement("div", {
    key: k,
    className: `whitespace-nowrap rounded-xl px-0.5 py-1.5 text-center text-[10.5px] font-black ${x.t[k] ? 'border border-amber-300 bg-amber-300/20 text-amber-100' : 'border border-white/15 bg-white/5 text-slate-300'}`
  }, icon, " ", label, x.t[k] ? ' ✔' : ''))), React.createElement("p", {
    className: "mt-1 text-[10px] leading-snug text-slate-300"
  }, "この家で3つすると、今日のスタンプが1個たまります。")), React.createElement("p", {
    className: sec
  }, "💗 ", friend.name, "さんの助手との仲(段)"), React.createElement("div", {
    className: card,
    "data-alf-bond-view-tiers": true
  }, ids.length ? ids.map(id => {
    const t = bd ? bd[id] : undefined;
    const a = typeof assistantById === 'function' ? assistantById(id) : null;
    return React.createElement("div", {
      key: id,
      className: "flex items-center gap-2 border-b border-slate-700/60 py-1 last:border-0",
      "data-alf-bond-view-tier": id
    }, React.createElement("span", {
      className: "shrink-0"
    }, a && typeof AssistantFace === 'function' ? React.createElement(AssistantFace, {
      who: a,
      size: 30
    }) : null), React.createElement("span", {
      className: "min-w-0 flex-1 truncate text-[12.5px] font-black text-white"
    }, assistantLifeName(id)), React.createElement("span", {
      className: "shrink-0 whitespace-nowrap rounded-full bg-slate-950/80 px-2 py-0.5 text-[11px] font-black text-pink-100"
    }, t === 0 || t === 1 || t === 2 ? `💗 ${names[t]}` : '—'));
  }) : React.createElement("p", {
    className: "text-[11px] text-slate-300"
  }, "まだ会っている助手がいません。"), React.createElement("p", {
    className: "mt-1.5 text-[10px] leading-snug text-slate-300"
  }, friend.name, "さんとそれぞれの助手の仲の段です。くわしい数は出ません。")), fv ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: sec
  }, "🏆 ", friend.name, "さんのお気に入りの棚"), React.createElement(AlfFavShelf, {
    fv: fv
  })) : null);
}
function AlfGuestBook({
  s,
  card,
  sec,
  onVisit
}) {
  React.useEffect(() => {
    if (albEnabled()) void (async () => {
      await albLoad();
      await albCountIncoming();
      await albFetchLikes();
    })();
  }, [s.visits]);
  if (!albEnabled() || !s.bond) return null;
  const names = Object.fromEntries((s.roster || []).map(f => [f.id, f.name]));
  const notes = assistantLifeFriendNotes(s).filter(n => n.dir === 'in');
  const likes = (s.likesIn || []).filter(l => names[l.visitor] && !s.settings.muted.includes(l.visitor));
  const ids = [...new Set([...notes.map(n => n.who), ...likes.map(l => l.visitor)])];
  const houses = alfOpenHouses('look');
  const today = alfDay();
  return React.createElement(React.Fragment, null, React.createElement("p", {
    className: sec
  }, "📖 お客さん帳(この7日)"), React.createElement("div", {
    className: card,
    "data-alb-guests": true
  }, ids.length ? ids.slice(0, 8).map(id => {
    const mine = notes.filter(n => n.who === id);
    const lk = likes.filter(l => l.visitor === id);
    const last = Math.max(0, ...mine.map(n => n.at), ...lk.map(l => l.at));
    const days = new Set([...mine.map(n => n.day), ...lk.map(l => l.day)]).size;
    const did = [];
    const talked = [...new Set(mine.filter(n => n.kind === 'player').flatMap(n => n.ids))];
    if (mine.some(n => n.kind === 'player')) did.push(talked.length ? `${talked.map(assistantLifeName).join('・')}と話した` : '家を見て回った');
    const came = [...new Set(mine.filter(n => n.kind === 'go').flatMap(n => n.ids))];
    if (came.length) did.push(`${came.map(assistantLifeName).join('・')}が遊びに来た`);
    if (mine.some(n => n.kind === 'player')) did.push('置き手紙');
    for (const l of lk.slice(0, 2)) did.push(`${albSpotText(l.spot)}に💗すてき`);
    const x = albOne(s.bond, id);
    const house = houses.find(h => h.id === id);
    return React.createElement("div", {
      key: id,
      className: "border-b border-slate-700/60 py-1 last:border-0",
      "data-alb-guest": id
    }, React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, React.createElement("p", {
      className: "min-w-0 flex-1 truncate text-[11.5px] font-black text-slate-100"
    }, names[id], "さん", !house && React.createElement(AlfBondChip, {
      id: id,
      always: true
    })), React.createElement("span", {
      className: "shrink-0 whitespace-nowrap text-[10px] text-slate-400"
    }, alfAgoText(last), "・", days, "日"), house ? React.createElement("button", {
      type: "button",
      className: "shrink-0 rounded-xl bg-orange-400 px-2 py-1 text-[10.5px] font-black text-slate-950",
      "data-alb-return": id,
      onClick: () => onVisit(house)
    }, "🚶 返しに行く") : null), React.createElement("p", {
      className: "text-[10.5px] leading-snug text-slate-300"
    }, did.map((t, i) => React.createElement(React.Fragment, {
      key: i
    }, i ? React.createElement("wbr", null) : null, React.createElement("span", {
      className: "whitespace-nowrap"
    }, i ? '・' : '', t))), x.in.includes(today) ? React.createElement(React.Fragment, null, React.createElement("wbr", null), React.createElement("span", {
      className: "whitespace-nowrap font-black text-pink-200"
    }, "・🌸 スタンプ +1")) : null));
  }) : React.createElement("p", {
    className: "text-[11px] text-slate-400",
    "data-alb-guests-none": true
  }, "この7日、来てくれたフレンドはまだいません。あなたが訪ねて置き手紙を残すと、相手のお客さん帳に載ります。"), React.createElement("p", {
    className: "mt-1 text-[10px] leading-snug text-slate-400"
  }, "フレンドか、フレンドの助手が来てくれた日は、その人とのおなじみ度のスタンプが1個たまります(1人につき1日1個)。")));
}
function AlfFavEditor({
  s,
  card,
  sec
}) {
  const [songs, setSongs] = React.useState([]);
  React.useEffect(() => {
    let alive = true;
    if (albEnabled()) void (async () => {
      await albLoad();
      try {
        const a = normalizeAlfActivity(await storeGet(ALF_ACT_KEY, []));
        if (alive) setSongs(a.map(x => x.x));
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  if (!albEnabled() || !s.fav) return null;
  const fav = s.fav;
  const own = ALF_IDS.filter(id => {
    try {
      return typeof assistantLifeRoomOf !== 'function' || !!assistantLifeRoomOf(id);
    } catch {
      return false;
    }
  });
  const team = alfMasmonShare(own);
  const mons = own.flatMap(id => (team[id] || []).map(t => {
    const m = typeof assistantMasmonMon === 'function' ? assistantMasmonMon(t.mo) : null;
    return {
      v: `${id}|${t.mo}`,
      label: `${t.n || m && m.name || 'マスモン'}(${assistantLifeName(id)})`
    };
  }));
  const songList = [...new Set([...(fav.s ? [fav.s] : []), ...songs])];
  const sel = 'mt-0.5 w-full rounded-lg border border-slate-500 bg-slate-800 px-1.5 py-1 text-[11.5px] text-slate-100';
  const row = (k, label, value, opts, onChange) => React.createElement("label", {
    className: "mt-1 block text-[10.5px] font-bold text-slate-300",
    "data-alb-fav-row": k
  }, label, React.createElement("select", {
    className: sel,
    value: value,
    onChange: e => onChange(e.target.value)
  }, React.createElement("option", {
    value: ""
  }, "選ばない"), opts.map(o => React.createElement("option", {
    key: o.v,
    value: o.v
  }, o.label))));
  return React.createElement(React.Fragment, null, React.createElement("p", {
    className: sec
  }, "🏆 お気に入りの棚"), React.createElement("div", {
    className: card,
    "data-alb-fav-editor": true
  }, React.createElement("label", {
    className: "flex items-center justify-between gap-2 text-[11.5px] text-slate-100"
  }, React.createElement("span", null, "訪ねてきたフレンドに見せる"), React.createElement("input", {
    type: "checkbox",
    checked: fav.on,
    "data-alb-fav-on": true,
    onChange: e => albSaveFav({
      on: e.target.checked
    })
  })), fav.on ? React.createElement(React.Fragment, null, row('a', '💛 好きな助手', fav.a || '', own.map(id => ({
    v: id,
    label: assistantLifeName(id)
  })), v => albSaveFav({
    a: v || null
  })), row('m', '🐾 自慢のマスモン', fav.m ? `${fav.m.aid}|${fav.m.mo}` : '', mons, v => {
    const [aid, mo] = String(v).split('|');
    albSaveFav({
      m: v ? {
        aid,
        mo
      } : null
    });
  }), row('s', '🎵 好きな曲(最近モンヒロビートで遊んだ曲から)', fav.s || '', songList.map(x => ({
    v: x,
    label: x
  })), v => albSaveFav({
    s: v || null
  })), React.createElement("label", {
    className: "mt-1.5 flex items-center justify-between gap-2 text-[11.5px] text-slate-100"
  }, React.createElement("span", null, "🪑 集めた家具の数を見せる"), React.createElement("input", {
    type: "checkbox",
    checked: fav.fn,
    "data-alb-fav-fn": true,
    onChange: e => albSaveFav({
      fn: e.target.checked
    })
  })), React.createElement("p", {
    className: "mt-1 text-[10px] leading-snug text-slate-400"
  }, "選んだ物は、フレンドがあなたの家を訪ねたときに「おなじみ度」の中に出ます。次に助手ライフを開いたときの控えから変わります。文字を自由に書く所はありません。")) : null));
}
const ALF_SENT_KEY = 'mh_alf_sent_notes_v1';
const ALF_SENT_MAX = Object.freeze({
  days: 30,
  count: 50
});
const normalizeAlfSentNotes = (raw, now = Date.now()) => {
  if (!Array.isArray(raw)) return [];
  const from = now - ALF_SENT_MAX.days * 86400000;
  const out = [];
  const seen = new Set();
  for (const v of raw) {
    if (!v || typeof v !== 'object') continue;
    const host = typeof v.host === 'string' && alfSafeOther(v.host) ? v.host : null;
    const at = Number.isFinite(v.at) ? v.at : 0;
    if (!host || at < from || at > now + 86400000) continue;
    const day = typeof v.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.day) ? v.day : alfDay(at);
    const k = `${host}|${day}`;
    if (seen.has(k)) continue;
    seen.add(k);
    const word = v.word === ALF_WORD_FREE ? ALF_WORD_FREE : alfInt(v.word, 0, ALF_WORDS - 1);
    out.push({
      host,
      day,
      at,
      word,
      name: alfStr(v.name, 20),
      to: alfValidId(v.to) ? v.to : null,
      note: typeof v.note === 'string' ? alfNoteShow(v.note) : ''
    });
  }
  return out.sort((a, b) => b.at - a.at).slice(0, ALF_SENT_MAX.count);
};
let _alfSentLoading = null;
const alfSentLoad = () => {
  if (Array.isArray(ALF_STORE.state.sent)) return Promise.resolve(ALF_STORE.state.sent);
  if (_alfSentLoading) return _alfSentLoading;
  _alfSentLoading = (async () => {
    let raw = null;
    try {
      raw = await storeGet(ALF_SENT_KEY, [], false);
    } catch {
      raw = null;
    }
    const sent = normalizeAlfSentNotes(raw);
    ALF_STORE.set({
      sent
    });
    return sent;
  })();
  return _alfSentLoading;
};
const alfSentRecord = async ({
  host,
  name,
  to = null,
  word = 0,
  note = ''
}) => {
  if (!alfEnabled()) return;
  const cur = await alfSentLoad();
  const at = Date.now();
  const sent = normalizeAlfSentNotes([{
    host,
    name,
    to,
    word,
    note,
    at,
    day: alfDay(at)
  }, ...cur], at);
  ALF_STORE.set({
    sent
  });
  try {
    storeSet(ALF_SENT_KEY, sent, false);
  } catch {}
};
const alfSentList = (s = ALF_STORE.state, hostId = null) => {
  const self = s.selfId;
  const names = Object.fromEntries((s.roster || []).map(f => [f.id, f.name]));
  const rows = (s.visits || []).filter(v => self && v.visitor === self && v.kind === 'player');
  const byKey = new Map();
  for (const v of rows) byKey.set(`${v.host}|${v.day}`, {
    host: v.host,
    day: v.day,
    at: v.at,
    word: v.word,
    to: v.noteTo,
    note: v.note,
    thanks: v.thanks,
    name: ''
  });
  for (const v of Array.isArray(s.sent) ? s.sent : []) {
    const k = `${v.host}|${v.day}`;
    const row = byKey.get(k);
    byKey.set(k, row ? {
      ...v,
      thanks: row.thanks
    } : {
      ...v,
      thanks: null
    });
  }
  return [...byKey.values()].filter(v => names[v.host] && (!hostId || v.host === hostId)).map(v => ({
    ...v,
    name: names[v.host]
  })).sort((a, b) => b.at - a.at).slice(0, ALF_SENT_MAX.count);
};
function AlfSentRow({
  n,
  inHouse = false
}) {
  return React.createElement(React.Fragment, null, React.createElement("p", {
    className: "text-[11px] leading-snug text-slate-100"
  }, React.createElement("span", {
    className: "whitespace-nowrap text-slate-400"
  }, alfAgoText(n.at)), ' ', inHouse ? null : React.createElement("span", {
    className: "whitespace-nowrap font-bold"
  }, n.name, "さんの家"), React.createElement("span", {
    className: "whitespace-nowrap"
  }, inHouse ? '' : '・', n.to ? `${assistantLifeName(n.to)}あて` : 'みんなへ'), alfWordQuote(n.word)), n.note ? React.createElement("p", {
    className: "mt-0.5 rounded border-l-2 border-pink-300 bg-pink-950/30 px-1.5 py-0.5 text-[11px] text-pink-50",
    "data-alf-sent-text": true
  }, "✏️ ", n.note) : null, n.thanks != null && ALF_THANKS_TEXTS[n.thanks] ? React.createElement("p", {
    className: "mt-0.5 text-[10px] text-amber-200",
    "data-alf-sent-thanks": true
  }, "💌 お礼「", ALF_THANKS_TEXTS[n.thanks], "」が届きました") : null);
}
function AlfSentNotes({
  s,
  card,
  sec,
  onVisit
}) {
  const [more, setMore] = React.useState(false);
  React.useEffect(() => {
    void alfSentLoad();
  }, []);
  const list = alfSentList(s);
  if (!list.length) return null;
  const houses = alfOpenHouses('look');
  const shown = more ? list : list.slice(0, 5);
  return React.createElement(React.Fragment, null, React.createElement("p", {
    className: sec
  }, "📮 残した置き手紙"), React.createElement("div", {
    className: card,
    "data-alf-sent": true
  }, shown.map(n => {
    const f = houses.find(h => h.id === n.host);
    return React.createElement("button", {
      key: `${n.host}|${n.day}`,
      type: "button",
      disabled: !f,
      className: "block w-full border-b border-slate-700/60 py-1 text-left last:border-0 disabled:opacity-100",
      "data-alf-sent-item": n.host,
      onClick: () => f && onVisit(f)
    }, React.createElement(AlfSentRow, {
      n: n
    }), React.createElement("p", {
      className: "mt-0.5 text-[10px] text-slate-400"
    }, f ? React.createElement("span", {
      className: "text-amber-200"
    }, "🚪 この家へ遊びに行く ›") : 'いまはこの家へ行けません(家がまだ届いていません)'));
  }), list.length > 5 && React.createElement("button", {
    type: "button",
    className: "mt-1 w-full rounded-xl border border-slate-500 py-1 text-[11px] text-slate-200",
    "data-alf-sent-more": true,
    onClick: () => setMore(!more)
  }, more ? '少なく見る' : `全部見る(${list.length}通)`), React.createElement("p", {
    className: "mt-1 text-[9.5px] leading-snug text-slate-400"
  }, "この端末に", ALF_SENT_MAX.days, "日・", ALF_SENT_MAX.count, "通まで残ります(古いものから消えます)")));
}
function AlfSentHere({
  friendId
}) {
  const s = useAssistantLifeFriendState();
  React.useEffect(() => {
    void alfSentLoad();
  }, []);
  const list = alfSentList(s, friendId).slice(0, 3);
  if (!list.length) return null;
  return React.createElement("div", {
    className: "mt-1 rounded-xl bg-slate-950/85 px-2 py-1",
    "data-alf-sent-here": true
  }, React.createElement("p", {
    className: "text-[10px] font-black text-amber-200"
  }, "📮 この家に残した置き手紙"), list.map(n => React.createElement("div", {
    key: n.day,
    className: "mt-0.5"
  }, React.createElement(AlfSentRow, {
    n: n,
    inHouse: true
  }))));
}
function AlfNoteConfirm({
  friend,
  to,
  word,
  note,
  selfName,
  warn,
  busy,
  land,
  onFix,
  onSend,
  onCancel
}) {
  const toText = to ? `${friend.name}さんの家の${assistantLifeName(to)}` : `${friend.name}さんの家のみんな`;
  return React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 32
    },
    "data-alf-note-confirm": true
  }, React.createElement("button", {
    type: "button",
    "aria-label": "直す",
    className: "absolute inset-0 bg-black/60",
    onClick: onFix
  }), React.createElement("div", {
    className: "mhl-sheet",
    style: land ? {
      left: 'auto',
      width: '44%',
      top: 0,
      maxHeight: '100%',
      paddingTop: 92,
      borderRadius: '22px 0 0 22px'
    } : {
      maxHeight: 'calc(100% - 96px)'
    }
  }, React.createElement("p", {
    className: "text-[15px] font-black text-amber-100"
  }, "✉️ この置き手紙を送りますか？"), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold text-slate-200"
  }, "あて先: ", React.createElement("span", {
    className: "text-amber-100",
    "data-alf-note-confirm-to": true
  }, toText)), React.createElement("p", {
    className: "mt-2 text-[10.5px] font-bold text-slate-300"
  }, friend.name, "さんには、こう届きます"), React.createElement("div", {
    className: "mt-1 rounded-xl border border-amber-200/40 bg-slate-900/90 p-2",
    "data-alf-note-confirm-preview": true
  }, React.createElement("p", {
    className: "text-[11px] leading-snug text-slate-100"
  }, React.createElement("span", {
    className: "whitespace-nowrap text-slate-400"
  }, alfAgoText(Date.now())), ' ', React.createElement("span", {
    className: "whitespace-nowrap"
  }, selfName || 'あなた', "さん"), "が", to ? React.createElement("span", {
    className: "whitespace-nowrap"
  }, assistantLifeName(to), "あてに") : '訪ねてくれた', alfWordQuote(word)), React.createElement("p", {
    className: "mt-0.5 rounded border-l-2 border-pink-300 bg-pink-950/30 px-1.5 py-0.5 text-[11px] text-pink-50"
  }, "✏️ ", note)), React.createElement("p", {
    className: "mt-1.5 text-[10px] leading-snug text-slate-300"
  }, "・送ったあとは直せません", React.createElement("br", null), "・この家へは1日1通です。送ると、この家から帰ります(ビートP 50)"), warn ? React.createElement("p", {
    className: "mt-1 text-[10.5px] font-bold text-rose-300",
    "data-alf-note-confirm-warn": true
  }, "⚠️ ", warn) : null, React.createElement("div", {
    className: "mt-2 grid grid-cols-2 gap-2"
  }, React.createElement("button", {
    type: "button",
    className: "mhl-btn bg-slate-700",
    "data-alf-note-confirm-fix": true,
    onClick: onFix
  }, "✏️ 直す"), React.createElement("button", {
    type: "button",
    className: "mhl-btn bg-amber-500 text-slate-950 disabled:opacity-40",
    "data-alf-note-confirm-send": true,
    disabled: busy || !!warn,
    onClick: onSend
  }, busy ? '送っています…' : '✉️ 送る')), React.createElement("button", {
    type: "button",
    "data-mhl-sheet-close": true,
    "data-alf-note-confirm-cancel": true,
    className: "mhl-btn mt-2 w-full bg-slate-800 text-[12px] text-slate-300",
    disabled: busy,
    onClick: onCancel
  }, "キャンセル")));
}
const ALF_MS_TABLE = 'alf_masmon_share';
const ALF_MS_SENT_KEY = 'mh_alf_masmon_share_sent_v1';
const ALF_MS_GAP_MS = 10 * 60 * 1000;
const ALF_MS_MAX_CHARS = 4800;
const ALF_MS_FACES = Object.freeze(['oshi', 'suki', 'sugao']);
const ALF_MS_STATS = Object.freeze(['life', 'pow', 'wise', 'hit', 'eva', 'tough']);
let _alfMsMissing = false;
const alfMsSendOn = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.alfMasmonShareSend === true;
const alfMsMonOk = mo => typeof mo === 'string' && typeof ALL_PLAYER_MONSTERS !== 'undefined' && !!ALL_PLAYER_MONSTERS[mo];
const alfMsDeckMonOk = no => typeof no === 'string' && /^[A-Za-z0-9_-]{1,20}$/.test(no) && !(typeof CARD_BATTLE_DATA !== 'undefined' && CARD_BATTLE_DATA && CARD_BATTLE_DATA.monsters && !CARD_BATTLE_DATA.monsters[no]);
const alfMsCardOk = id => typeof id === 'string' && /^[A-Za-z0-9_:-]{1,40}$/.test(id);
const alfMsText = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u001f{}<>]/g, '').slice(0, max) : '';
const alfMsKind = v => {
  const t = alfMsText(v, 16);
  return t && typeof AMG_POLICY !== 'undefined' && AMG_POLICY && Object.prototype.hasOwnProperty.call(AMG_POLICY, t) ? t : '';
};
const alfMsDay = t => typeof alfDay === 'function' ? alfDay(t) : new Date(Number(t) + 5 * 3600000).toISOString().slice(0, 10);
const alfMsWord = (v, max) => {
  const t = alfMsText(v, max);
  return t && typeof alfNoteShow === 'function' ? alfNoteShow(t) : '';
};
const alfMsPackMon = t => {
  if (!t || !alfMsMonOk(t.monster)) return null;
  const st = t.stats && typeof t.stats === 'object' ? t.stats : null;
  return {
    mo: t.monster,
    n: alfMsWord(t.nick, 16),
    c: (Array.isArray(t.colors) ? t.colors : []).slice(0, 5).map(x => typeof x === 'string' && ALF_COLOR_RE.test(x) ? x : null),
    ...(t.lead ? {
      l: 1
    } : {}),
    ...(Number.isFinite(Number(t.slot)) ? {
      s: alfInt(t.slot, 0, 99)
    } : {}),
    ...(Number.isFinite(Number(t.lv)) ? {
      lv: alfInt(t.lv, 1, 999)
    } : {}),
    ...(alfMsKind(t.grow) ? {
      g: alfMsKind(t.grow)
    } : {}),
    ...(alfMsKind(t.growMine) ? {
      gm: alfMsKind(t.growMine)
    } : {}),
    ...(st ? {
      st: ALF_MS_STATS.map(k => alfInt(st[k], 0, 9999))
    } : {}),
    ...(alfMsWord(t.why, 40) ? {
      w: alfMsWord(t.why, 40)
    } : {})
  };
};
const alfMsPackDeck = (face, d) => {
  if (!d || typeof d !== 'object' || !ALF_MS_FACES.includes(face)) return null;
  const cards = (Array.isArray(d.cards) ? d.cards : []).map(x => Array.isArray(x) && alfMsCardOk(x[0]) ? [x[0], alfInt(x[1], 1, 50, 1)] : null).filter(Boolean).slice(0, 50);
  if (!cards.length) return null;
  return {
    f: face,
    nm: alfMsWord(d.name, 24),
    ...(alfMsWord(d.line, 40) ? {
      ln: alfMsWord(d.line, 40)
    } : {}),
    m: (Array.isArray(d.monsters) ? d.monsters : []).filter(alfMsDeckMonOk).slice(0, 3),
    ...(alfMsText(d.ace, 20) ? {
      a: alfMsText(d.ace, 20)
    } : {}),
    cd: cards
  };
};
const alfMsBuild = aid => {
  let list = [];
  let waiting = 0;
  try {
    const r = typeof assistantLifeMasmonShareOf === 'function' ? assistantLifeMasmonShareOf(aid) : null;
    if (r && Array.isArray(r.list)) {
      list = r.list;
      waiting = alfInt(r.waiting, 0, 20);
    } else if (Array.isArray(r)) list = r;else if (typeof assistantLifeMasmonTeamOf === 'function') list = assistantLifeMasmonTeamOf(aid);
  } catch (_) {
    list = [];
  }
  const ms = list.map(alfMsPackMon).filter(Boolean).slice(0, 8);
  const dk = [];
  for (const f of ALF_MS_FACES) {
    try {
      const d = typeof cardAssistantDeckShareOf === 'function' ? alfMsPackDeck(f, cardAssistantDeckShareOf(aid, f)) : null;
      if (d) dk.push(d);
    } catch (_) {}
  }
  let body = {
    v: 1,
    ms,
    ...(waiting ? {
      wt: waiting
    } : {}),
    ...(dk.length ? {
      dk
    } : {})
  };
  const size = o => JSON.stringify(o).length;
  while (size(body) > ALF_MS_MAX_CHARS && body.dk && body.dk.length) {
    const dk2 = body.dk.slice(0, -1);
    body = {
      ...body,
      ...(dk2.length ? {
        dk: dk2
      } : {})
    };
    if (!dk2.length) delete body.dk;
  }
  return size(body) > ALF_MS_MAX_CHARS ? {
    v: 1,
    ms: ms.slice(0, 5).map(({
      w: _w,
      ...rest
    }) => rest)
  } : body;
};
const alfMsNormalize = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.off === 1) return {
    off: true,
    ms: [],
    dk: [],
    wt: 0
  };
  const ms = (Array.isArray(raw.ms) ? raw.ms : []).slice(0, 8).map(t => {
    if (!t || typeof t !== 'object' || !alfMsMonOk(t.mo)) return null;
    const st = Array.isArray(t.st) && t.st.length === ALF_MS_STATS.length ? Object.fromEntries(ALF_MS_STATS.map((k, i) => [k, alfInt(t.st[i], 0, 9999)])) : null;
    return {
      monster: t.mo,
      nick: alfMsWord(t.n, 16),
      colors: (Array.isArray(t.c) ? t.c : []).slice(0, 5).map(x => typeof x === 'string' && ALF_COLOR_RE.test(x) ? x : null),
      lead: t.l === 1,
      slot: Number.isFinite(Number(t.s)) ? alfInt(t.s, 0, 99) : null,
      lv: Number.isFinite(Number(t.lv)) ? alfInt(t.lv, 1, 999) : null,
      grow: alfMsKind(t.g),
      growMine: alfMsKind(t.gm),
      stats: st,
      why: alfMsWord(t.w, 40)
    };
  }).filter(Boolean);
  const dk = (Array.isArray(raw.dk) ? raw.dk : []).slice(0, 3).map(d => {
    if (!d || typeof d !== 'object' || !ALF_MS_FACES.includes(d.f)) return null;
    const cards = (Array.isArray(d.cd) ? d.cd : []).map(x => Array.isArray(x) && alfMsCardOk(x[0]) ? [x[0], alfInt(x[1], 1, 50, 1)] : null).filter(Boolean).slice(0, 50);
    return cards.length ? {
      face: d.f,
      name: alfMsWord(d.nm, 24),
      line: alfMsWord(d.ln, 40),
      monsters: (Array.isArray(d.m) ? d.m : []).filter(alfMsDeckMonOk).slice(0, 3),
      ace: alfMsText(d.a, 20),
      cards
    } : null;
  }).filter(Boolean);
  return {
    off: false,
    ms,
    dk,
    wt: alfInt(raw.wt, 0, 20)
  };
};
const normalizeAlfMsSent = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const at = {};
  const sig = {};
  for (const id of ALF_IDS) {
    if (o.at && Number.isFinite(Number(o.at[id])) && Number(o.at[id]) > 0) at[id] = Number(o.at[id]);
    if (o.sig && typeof o.sig[id] === 'string' && /^[a-z0-9]{1,16}$/.test(o.sig[id])) sig[id] = o.sig[id];
  }
  return {
    v: 1,
    at,
    sig
  };
};
let _alfMsSent = null;
const alfMsLoadSent = async () => {
  if (_alfMsSent) return _alfMsSent;
  let raw = null;
  try {
    raw = typeof storeGet === 'function' ? await storeGet(ALF_MS_SENT_KEY, null, false) : null;
  } catch (_) {
    raw = null;
  }
  _alfMsSent = normalizeAlfMsSent(raw);
  return _alfMsSent;
};
const alfMsPublish = async (self, ids, show, now = Date.now(), {
  force = false
} = {}) => {
  if (!alfMsSendOn() || _alfMsMissing || !alfSafeOther(self)) return 0;
  const sent = await alfMsLoadSent();
  let n = 0;
  for (const aid of (Array.isArray(ids) ? ids : []).filter(id => ALF_IDS.includes(id))) {
    const body = show ? alfMsBuild(aid) : {
      v: 1,
      off: 1
    };
    if (!body.off && !body.ms.length) continue;
    const sig = alfSig(JSON.stringify(body));
    if (sig === sent.sig[aid] && sent.at[aid] && alfMsDay(sent.at[aid]) === alfMsDay(now)) continue;
    const flip = body.off || sent.sig[aid] === alfSig(JSON.stringify({
      v: 1,
      off: 1
    }));
    if (!force && !flip && sent.at[aid] && now - sent.at[aid] < ALF_MS_GAP_MS) continue;
    try {
      await alfRequest(`${ALF_MS_TABLE}?on_conflict=breeder_id,assistant_id`, {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=minimal',
        body: {
          breeder_id: self,
          assistant_id: aid,
          body
        },
        soft: true
      });
      sent.at[aid] = now;
      sent.sig[aid] = sig;
      n += 1;
    } catch (e) {
      if (e && e.missing) {
        _alfMsMissing = true;
        break;
      }
    }
  }
  if (n) {
    _alfMsSent = sent;
    try {
      if (typeof storeSet === 'function') await storeSet(ALF_MS_SENT_KEY, sent, false);
    } catch (_) {}
  }
  return n;
};
const alfMsFetch = async (hostId, aid) => {
  if (_alfMsMissing || !alfSafeOther(hostId) || !ALF_IDS.includes(aid)) return null;
  try {
    const rows = await alfRequest(`${ALF_MS_TABLE}?select=body,updated_at&breeder_id=eq.${encodeURIComponent(hostId)}&assistant_id=eq.${aid}&limit=1`, {
      soft: true
    });
    return Array.isArray(rows) && rows[0] ? alfMsNormalize(rows[0].body) : null;
  } catch (e) {
    if (e && e.missing) _alfMsMissing = true;
    return null;
  }
};
function AlfMsRoomLink({
  friend,
  aid,
  land = false
}) {
  const [open, setOpen] = React.useState(false);
  const [data, setData] = React.useState(undefined);
  if (!alfMsSendOn() || typeof AssistantMasmonNote !== 'function' || !friend || !alfSafeOther(friend.id) || !ALF_IDS.includes(aid)) return null;
  const go = async () => {
    setOpen(true);
    if (data === undefined) {
      const d = await alfMsFetch(friend.id, aid);
      setData(d || null);
    }
  };
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    className: "mhl-btn mt-2 w-full bg-emerald-700",
    "data-alf-ms-open": aid,
    onClick: () => {
      void go();
    }
  }, "🐾 ", assistantLifeName(aid), "のマスモン ›"), open && alfLayer(React.createElement("div", {
    className: "absolute inset-0",
    style: {
      zIndex: 46
    },
    "data-alf-ms-view": aid
  }, data === undefined ? React.createElement("div", {
    className: "absolute inset-0 flex items-center justify-center bg-black/60"
  }, React.createElement("p", {
    className: "rounded-xl bg-slate-900 px-4 py-2 text-[12px] font-bold text-slate-200"
  }, "読んでいます…")) : React.createElement(AssistantMasmonNote, {
    readOnly: true,
    data: data,
    ownerName: friend.name,
    aid: aid,
    land: land,
    onClose: () => setOpen(false)
  }))));
}
function AlfMsBattleLink({
  friend,
  aid
}) {
  if (typeof ambbPvpRest === 'function' && ambbPvpRest() && friend && alfSafeOther(friend.id) && ALF_IDS.includes(aid)) return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    className: "mhl-btn mt-2 w-full bg-slate-600",
    "data-alf-battle-rest": aid,
    disabled: true
  }, assistantLifeName(aid), "のマスモンに挑む(お休み中)"), React.createElement("p", {
    className: "mt-0.5 text-center text-[10px] text-slate-300"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "フレンド対戦は、いまお休み中です。")));
  if (typeof ambbPvpOn !== 'function' || !ambbPvpOn() || typeof assistantMasmonBattleOpen !== 'function' || !friend || !alfSafeOther(friend.id) || !ALF_IDS.includes(aid)) return null;
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    className: "mhl-btn mt-2 w-full bg-rose-600",
    "data-alf-battle-open": aid,
    onClick: () => {
      assistantMasmonBattleOpen({
        from: 'friend-house',
        friendId: friend.id,
        friendAssistantId: aid
      });
    }
  }, "⚔ ", assistantLifeName(aid), "のマスモンに挑む ›"), React.createElement("p", {
    className: "mt-0.5 text-center text-[10px] text-slate-300"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "相手の登録した編成と対戦します。")));
}
const MASMON_PVP_URL = `${typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : ''}/functions/v1/masmon-pvp`;
const MASMON_PVP_KEY = 'mh_masmon_pvp_owner_key_v1';
const MASMON_PVP_TIMEOUT_MS = 12000;
const MASMON_PVP_PAUSE = {
  on: true
};
const masmonPvpPaused = () => MASMON_PVP_PAUSE.on === true;
const MASMON_PVP_CHALLENGE_DAILY = 20;
const MASMON_PVP_REASON_TEXT = Object.freeze({
  off: 'フレンド対戦は準備中です',
  pause: 'フレンド対戦は、いまお休み中です。再開は更新履歴でお知らせします',
  network: 'つながりませんでした。少し待ってからもう1度ためしてね',
  server: 'サーバーが混んでいるみたい。少し待ってからもう1度ためしてね',
  no_id: 'この端末ではまだ登録できません',
  locked: 'この登録は別の端末で作られています',
  over_cap: '育った量が、日数から考えられる上限を超えています',
  team: '編成の中に、登録できないところがあります',
  no_entry: '先に自分の助手の編成を登録してね',
  no_opponent: 'その助手の編成は、まだ登録されていません',
  not_friend: 'フレンドどうしだけが対戦できます',
  size_short: '編成の体数が足りません',
  limit: '今日の対戦はここまで。また明日ね',
  self: '自分とは対戦できません'
});
const masmonPvpReasonText = reason => MASMON_PVP_REASON_TEXT[reason] || MASMON_PVP_REASON_TEXT.server;
const masmonPvpOn = () => !masmonPvpPaused() && typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.assistantMasmonBattlePvp === true;
const masmonPvpSafeId = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) ? v : null;
const masmonPvpOwnerKey = async (create = false) => {
  let key = null;
  try {
    key = await storeGet(MASMON_PVP_KEY, null, false);
  } catch (_) {
    key = null;
  }
  if (typeof key === 'string' && /^[0-9a-f]{48}$/.test(key)) return key;
  if (!create) return null;
  try {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const made = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
    if (!(await storeSet(MASMON_PVP_KEY, made, false))) return null;
    return made;
  } catch (_) {
    return null;
  }
};
const masmonPvpSelf = async createKey => {
  const owner = masmonPvpSafeId(typeof ensureBreederId === 'function' ? await ensureBreederId() : null);
  const key = owner ? await masmonPvpOwnerKey(createKey) : null;
  return owner && key ? {
    owner,
    key
  } : null;
};
const masmonPvpPost = async body => {
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), MASMON_PVP_TIMEOUT_MS) : null;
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
      reason: MASMON_PVP_REASON_TEXT[e] ? e : 'server',
      detail: j && (j.detail || j.problems) || null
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
const masmonPvpRead = async path => {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: SB_HEADERS,
      cache: 'no-store'
    });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) {
    return null;
  }
};
const masmonPvpRegister = async ({
  assistantId,
  size,
  members,
  plan,
  swapPace,
  tactics,
  userName,
  icon
} = {}) => {
  if (!masmonPvpOn()) return {
    ok: false,
    reason: masmonPvpPaused() ? 'pause' : 'off'
  };
  const me = await masmonPvpSelf(true);
  if (!me) return {
    ok: false,
    reason: 'no_id'
  };
  const n = Math.max(1, Math.min(3, Number.isInteger(size) ? size : 3));
  const list = (Array.isArray(members) ? members : []).slice(0, n);
  const team = {
    tactics: Number.isInteger(tactics) ? Math.max(0, Math.min(100, tactics)) : 0,
    members: list
  };
  if (typeof plan === 'string' && plan) team.plan = plan;
  if (typeof swapPace === 'string' && swapPace) team.swapPace = swapPace;
  const r = await masmonPvpPost({
    action: 'register',
    owner: me.owner,
    key: me.key,
    assistant: assistantId,
    name: typeof userName === 'string' ? userName : '',
    icon: typeof icon === 'string' ? icon : null,
    team
  });
  return r.ok ? {
    ok: true
  } : {
    ok: false,
    reason: r.reason,
    detail: r.detail
  };
};
const masmonPvpUnregister = async ({
  assistantId
} = {}) => {
  if (!masmonPvpOn()) return {
    ok: false,
    reason: masmonPvpPaused() ? 'pause' : 'off'
  };
  const me = await masmonPvpSelf(false);
  if (!me) return {
    ok: false,
    reason: 'no_entry'
  };
  const r = await masmonPvpPost({
    action: 'unregister',
    owner: me.owner,
    key: me.key,
    assistant: assistantId
  });
  return r.ok ? {
    ok: true
  } : {
    ok: false,
    reason: r.reason
  };
};
const masmonPvpEntriesOf = async ownerIds => {
  const ids = (Array.isArray(ownerIds) ? ownerIds : []).map(masmonPvpSafeId).filter(Boolean).slice(0, 100);
  if (!ids.length) return [];
  const rows = await masmonPvpRead(`masmon_pvp_entries?select=owner_id,assistant_id,user_name,icon,team,team_total,updated_at&active=eq.true&owner_id=in.(${ids.join(',')})&order=updated_at.desc`);
  return rows || [];
};
const masmonPvpChallenge = async ({
  assistantId,
  friendId,
  friendAssistantId,
  kind = 'raw',
  size = 3
} = {}) => {
  if (!masmonPvpOn()) return {
    ok: false,
    reason: masmonPvpPaused() ? 'pause' : 'off'
  };
  const me = await masmonPvpSelf(false);
  if (!me) return {
    ok: false,
    reason: 'no_entry'
  };
  const fid = masmonPvpSafeId(friendId);
  if (!fid) return {
    ok: false,
    reason: 'no_opponent'
  };
  let oppAssistant = typeof friendAssistantId === 'string' ? friendAssistantId : null;
  if (!oppAssistant) {
    const rows = await masmonPvpEntriesOf([fid]);
    if (!rows.length) return {
      ok: false,
      reason: 'no_opponent'
    };
    oppAssistant = rows[0].assistant_id;
  }
  const r = await masmonPvpPost({
    action: 'challenge',
    owner: me.owner,
    key: me.key,
    assistant: assistantId,
    opp_owner: fid,
    opp_assistant: oppAssistant,
    division: kind === 'fair' ? 'fair' : 'raw',
    size
  });
  if (!r.ok) return {
    ok: false,
    reason: r.reason
  };
  const m = r.match || {};
  return {
    ok: true,
    id: m.id,
    seed: m.seed,
    teamA: m.teamA,
    teamB: m.teamB,
    engineVersion: m.version,
    techsVersion: m.techVersion,
    balance: m.balance,
    winner: m.winner,
    reason: m.reason,
    rounds: m.rounds,
    digest: m.digest,
    kind: m.division,
    size: m.size,
    rated: !!m.rated,
    rating: m.a || null,
    oppRating: m.b || null,
    remaining: m.remaining
  };
};
const masmonPvpRatings = async ({
  kind = 'raw',
  limit = 50,
  week = null
} = {}) => {
  const div = kind === 'fair' ? 'fair' : 'raw';
  const lim = Math.max(1, Math.min(200, Number(limit) || 50));
  const weekly = typeof week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week);
  const rows = weekly ? await masmonPvpRead(`masmon_pvp_weekly?select=owner_id,assistant_id,points,wins,losses,draws&division=eq.${div}&week=eq.${week}&order=points.desc&limit=${lim}`) : await masmonPvpRead(`masmon_pvp_ratings?select=owner_id,assistant_id,user_name,icon,rating,wins,losses,draws&division=eq.${div}&order=rating.desc,matches.desc&limit=${lim}`);
  if (!rows) return {
    ok: false,
    reason: 'network',
    rows: [],
    mine: null
  };
  const self = masmonPvpSafeId(typeof ensureBreederId === 'function' ? await ensureBreederId() : null);
  const entries = await masmonPvpEntriesOf(rows.map(r => r.owner_id));
  const teamOf = (o, a) => {
    const e = entries.find(x => x.owner_id === o && x.assistant_id === a);
    return e && e.team && Array.isArray(e.team.members) ? e.team.members.map(u => u.species) : [];
  };
  const nameOf = (o, a, r) => r.user_name || (entries.find(x => x.owner_id === o && x.assistant_id === a) || {}).user_name || '名無しのブリーダー';
  const list = rows.map((r, i) => ({
    rank: i + 1,
    name: nameOf(r.owner_id, r.assistant_id, r),
    icon: r.icon ?? null,
    assistantId: r.assistant_id,
    rating: weekly ? r.points : r.rating,
    win: r.wins,
    lose: r.losses,
    draw: r.draws,
    members: teamOf(r.owner_id, r.assistant_id),
    me: !!self && r.owner_id === self
  }));
  return {
    ok: true,
    rows: list,
    mine: list.filter(r => r.me)
  };
};
const masmonPvpFriends = async () => {
  if (!masmonPvpOn()) return {
    ok: false,
    reason: masmonPvpPaused() ? 'pause' : 'off',
    friends: [],
    remaining: 0
  };
  const self = masmonPvpSafeId(typeof ensureBreederId === 'function' ? await ensureBreederId() : null);
  if (!self || typeof sbFetchFriendRoster !== 'function') return {
    ok: false,
    reason: 'no_id',
    friends: [],
    remaining: 0
  };
  let roster = [];
  try {
    roster = await sbFetchFriendRoster(self);
  } catch (_) {
    return {
      ok: false,
      reason: 'network',
      friends: [],
      remaining: 0
    };
  }
  const entries = await masmonPvpEntriesOf(roster.map(f => f.otherId));
  const day = new Date(Date.now() + 9 * 3600000 - 4 * 3600000).toISOString().slice(0, 10);
  const mine = await masmonPvpRead(`masmon_pvp_matches?select=id&a_owner=eq.${self}&day=eq.${day}&limit=100`);
  const remaining = Math.max(0, MASMON_PVP_CHALLENGE_DAILY - (mine ? mine.length : 0));
  const friends = roster.map(f => ({
    friendId: f.otherId,
    name: f.userName,
    icon: f.icon ?? null,
    profileFrame: f.profileFrame || null,
    assistants: entries.filter(e => e.owner_id === f.otherId).map(e => ({
      assistantId: e.assistant_id,
      members: e.team && Array.isArray(e.team.members) ? e.team.members.map(u => ({
        species: u.species,
        name: u.name,
        lv: u.lv
      })) : [],
      total: e.team_total,
      updatedAt: Date.parse(e.updated_at) || 0
    }))
  })).map(f => ({
    ...f,
    registered: f.assistants.length > 0
  }));
  try {
    if (friends.some(f => f.registered) && typeof amgcNoteFriend === 'function') amgcNoteFriend(true);
  } catch (_) {}
  return {
    ok: true,
    friends,
    remaining
  };
};
